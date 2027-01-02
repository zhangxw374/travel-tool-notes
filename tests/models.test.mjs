import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANTHROPIC_DEFAULT_MAX_TOKENS,
  buildChatRequest,
  chatTurn,
  normalizeAiConfig,
  testModelConnection,
  testModelTools,
} from '../assets/models.js';

const anthropic = {
  provider: 'anthropic',
  protocol: 'anthropic',
  baseUrl: 'https://api.anthropic.com',
  model: 'claude-sonnet-5-6',
  apiKey: 'test-anthropic-key',
};

const gemini = {
  provider: 'gemini',
  protocol: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com',
  model: 'gemini-3.5-flash',
  apiKey: 'test-gemini-key',
};

const openai = {
  provider: 'openai',
  protocol: 'openai',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-5.5',
  apiKey: 'test-openai-key',
};

const weatherTool = {
  name: 'get_weather',
  description: 'Get the weather for a city.',
  parameters: {
    type: 'object',
    properties: { city: { type: 'string' } },
    required: ['city'],
  },
};

const routeTool = {
  name: 'apply_route_model',
  description: 'Apply a complete route model.',
  parameters: {
    type: 'object',
    properties: { routeModel: { type: 'object' } },
    required: ['routeModel'],
  },
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function sseResponse(events, chunkSize = 64) {
  const payload = events
    .map((event) => `data: ${typeof event === 'string' ? event : JSON.stringify(event)}\n\n`)
    .join('');
  const bytes = new TextEncoder().encode(payload);
  const stream = new ReadableStream({
    start(controller) {
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        controller.enqueue(bytes.slice(offset, offset + chunkSize));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
}

function installFetch(t, reply) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const entry = {
      url: String(url),
      init,
      headers: init.headers,
      body: JSON.parse(init.body || 'null'),
    };
    calls.push(entry);
    return reply(entry, calls.length - 1);
  };
  t.after(() => {
    globalThis.fetch = original;
  });
  return calls;
}

test('Anthropic requests default to a full tool/chat output budget', () => {
  assert.equal(ANTHROPIC_DEFAULT_MAX_TOKENS, 8192);
  const chatBody = JSON.parse(buildChatRequest(anthropic, {
    messages: [{ role: 'user', content: '你好' }],
  }).body);
  assert.equal(chatBody.max_tokens, ANTHROPIC_DEFAULT_MAX_TOKENS);
  assert.ok(chatBody.max_tokens > 2048);

  const toolBody = JSON.parse(buildChatRequest(anthropic, {
    messages: [{ role: 'user', content: '请规划澳门路线' }],
    tools: [routeTool],
  }).body);
  assert.equal(toolBody.max_tokens, 8192);
  assert.equal(toolBody.tools[0].name, 'apply_route_model');
});

test('chatTurn sends the Anthropic default budget and lets explicit maxTokens override it', async (t) => {
  const calls = installFetch(t, () => jsonResponse({
    content: [{ type: 'text', text: 'OK' }],
    stop_reason: 'end_turn',
  }));

  await chatTurn(anthropic, {
    messages: [{ role: 'user', content: '你好' }],
    stream: false,
  });
  await chatTurn(anthropic, {
    messages: [{ role: 'user', content: '你好' }],
    stream: false,
    maxTokens: 17,
  });
  await chatTurn(anthropic, {
    messages: [{ role: 'user', content: '你好' }],
    stream: false,
    maxTokens: 16000,
  });

  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/messages');
  assert.deepEqual(
    calls.map((call) => call.body.max_tokens),
    [ANTHROPIC_DEFAULT_MAX_TOKENS, 17, 16000],
  );
});

test('Anthropic output budget can be configured without weakening explicit probe budgets', () => {
  const configured = normalizeAiConfig({
    provider: 'anthropic',
    protocol: 'anthropic',
    baseUrl: anthropic.baseUrl,
    model: anthropic.model,
    apiKey: 'test-key',
    maxTokens: '4096',
  });
  assert.equal(configured.maxTokens, 4096);
  const configuredBody = JSON.parse(buildChatRequest(configured, {
    messages: [{ role: 'user', content: '你好' }],
  }).body);
  assert.equal(configuredBody.max_tokens, 4096);
  const probeBody = JSON.parse(buildChatRequest(configured, {
    messages: [{ role: 'user', content: '你好' }],
    maxTokens: 16,
  }).body);
  assert.equal(probeBody.max_tokens, 16);

  const invalid = normalizeAiConfig({
    provider: 'anthropic',
    protocol: 'anthropic',
    baseUrl: anthropic.baseUrl,
    model: anthropic.model,
    maxTokens: '0',
  });
  assert.equal(Object.hasOwn(invalid, 'maxTokens'), false);
  const invalidBody = JSON.parse(buildChatRequest(invalid, {
    messages: [{ role: 'user', content: '你好' }],
  }).body);
  assert.equal(invalidBody.max_tokens, ANTHROPIC_DEFAULT_MAX_TOKENS);
});

test('Anthropic connection probes keep their explicit small output budgets', async (t) => {
  const calls = installFetch(t, (entry) => {
    if (entry.body.tools?.length) {
      return jsonResponse({
        content: [{
          type: 'tool_use',
          id: 'toolu_probe',
          name: 'travel_planner_probe',
          input: { ok: true },
        }],
        stop_reason: 'tool_use',
      });
    }
    return jsonResponse({
      content: [{ type: 'text', text: 'OK' }],
      stop_reason: 'end_turn',
    });
  });

  assert.equal(await testModelConnection(anthropic), 'OK');
  const probe = await testModelTools(anthropic);
  assert.equal(probe.ok, true);
  assert.equal(probe.argsOk, true);
  assert.deepEqual(calls.map((call) => call.body.max_tokens), [16, 256]);
});

test('Gemini non-streaming responses keep thoughtSignature on its functionCall part for the next request', async (t) => {
  const signature = 'c2lnbmF0dXJlLW5vbi1zdHJlYW0+/=';
  const calls = installFetch(t, () => jsonResponse({
    candidates: [{
      content: {
        role: 'model',
        parts: [{
          functionCall: { name: 'get_weather', args: { city: 'Macau' } },
          thoughtSignature: signature,
        }],
      },
      finishReason: 'STOP',
    }],
  }));

  const firstMessages = [{ role: 'user', content: '查澳门天气' }];
  const result = await chatTurn(gemini, {
    messages: firstMessages,
    tools: [weatherTool],
    stream: false,
  });

  assert.equal(
    calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent',
  );
  assert.equal(result.toolCalls.length, 1);
  assert.equal(result.toolCalls[0].name, 'get_weather');
  assert.equal(result.toolCalls[0].thoughtSignature, signature);
  assert.deepEqual(JSON.parse(result.toolCalls[0].arguments), { city: 'Macau' });

  const toolResult = JSON.stringify({ ok: true, temperatureC: 26 });
  const nextMessages = [
    ...firstMessages,
    {
      role: 'assistant',
      content: result.text || '',
      toolCalls: result.toolCalls,
      reasoning: result.reasoning || '',
    },
    {
      role: 'tool',
      toolCallId: result.toolCalls[0].id,
      name: 'get_weather',
      content: toolResult,
    },
  ];
  const body = JSON.parse(buildChatRequest(gemini, {
    messages: nextMessages,
    tools: [weatherTool],
  }).body);

  const modelContent = body.contents.find((content) => content.role === 'model');
  assert.deepEqual(modelContent.parts, [{
    functionCall: { name: 'get_weather', args: { city: 'Macau' } },
    thoughtSignature: signature,
  }]);
  assert.equal('thoughtSignature' in modelContent.parts[0].functionCall, false);

  const toolContent = body.contents[body.contents.length - 1];
  assert.equal(toolContent.role, 'user');
  assert.deepEqual(toolContent.parts, [{
    functionResponse: {
      name: 'get_weather',
      response: { result: toolResult },
    },
  }]);
});

test('Gemini streaming responses preserve signatures per part and never copy them to parallel calls', async (t) => {
  const signature = 'c2lnbmF0dXJlLXN0cmVhbS1wYXJhbGxlbA==';
  const calls = installFetch(t, () => sseResponse([
    {
      candidates: [{
        content: {
          role: 'model',
          parts: [
            { text: '我先查这两座城市。' },
            {
              functionCall: { name: 'get_weather', args: { city: 'Paris' } },
              thoughtSignature: signature,
            },
            { functionCall: { name: 'get_weather', args: { city: 'London' } } },
          ],
        },
      }],
    },
    {
      candidates: [{
        content: { role: 'model', parts: [] },
        finishReason: 'STOP',
      }],
    },
  ], 11));

  const firstMessages = [{ role: 'user', content: '同时查巴黎和伦敦天气' }];
  const result = await chatTurn(gemini, {
    messages: firstMessages,
    tools: [weatherTool],
    stream: true,
  });

  assert.equal(
    calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:streamGenerateContent?alt=sse',
  );
  assert.equal(result.text, '我先查这两座城市。');
  assert.equal(result.finishReason, 'STOP');
  assert.equal(result.toolCalls.length, 2);
  assert.equal(result.toolCalls[0].thoughtSignature, signature);
  assert.equal(Object.hasOwn(result.toolCalls[1], 'thoughtSignature'), false);

  const nextMessages = [
    ...firstMessages,
    {
      role: 'assistant',
      content: result.text,
      toolCalls: result.toolCalls,
    },
    {
      role: 'tool',
      toolCallId: result.toolCalls[0].id,
      name: 'get_weather',
      content: JSON.stringify({ result: '15C' }),
    },
    {
      role: 'tool',
      toolCallId: result.toolCalls[1].id,
      name: 'get_weather',
      content: JSON.stringify({ result: '12C' }),
    },
  ];
  const body = JSON.parse(buildChatRequest(gemini, {
    messages: nextMessages,
    tools: [weatherTool],
  }).body);

  const modelContent = body.contents.find((content) => content.role === 'model');
  assert.deepEqual(modelContent.parts, [
    { text: '我先查这两座城市。' },
    {
      functionCall: { name: 'get_weather', args: { city: 'Paris' } },
      thoughtSignature: signature,
    },
    { functionCall: { name: 'get_weather', args: { city: 'London' } } },
  ]);
  assert.equal(Object.hasOwn(modelContent.parts[2], 'thoughtSignature'), false);

  const toolContents = body.contents.filter((content) => content.parts.some((part) => part.functionResponse));
  assert.equal(toolContents.length, 1);
  assert.deepEqual(
    toolContents[0].parts.map((part) => part.functionResponse.name),
    ['get_weather', 'get_weather'],
  );
});

test('Gemini preserves signed thought and text parts for replay', async (t) => {
  const thoughtSignature = 'gemini-thought-signature';
  const textSignature = 'gemini-text-signature';
  const callSignature = 'gemini-call-signature';
  installFetch(t, () => jsonResponse({
    candidates: [{
      content: {
        role: 'model',
        parts: [
          { text: '先分析天气风险。', thought: true, thoughtSignature },
          { text: '我来查一下成都天气。', thoughtSignature: textSignature },
          {
            functionCall: { name: 'get_weather', args: { city: '成都' } },
            thoughtSignature: callSignature,
          },
        ],
      },
      finishReason: 'STOP',
    }],
  }));

  const user = [{ role: 'user', content: '请查成都天气' }];
  const result = await chatTurn(gemini, { messages: user, tools: [weatherTool], stream: false });
  assert.equal(result.reasoning, '先分析天气风险。');
  assert.equal(result.text, '我来查一下成都天气。');
  assert.equal(result.toolCalls[0].thoughtSignature, callSignature);
  assert.deepEqual(result.geminiParts, [
    { text: '先分析天气风险。', thought: true, thoughtSignature },
    { text: '我来查一下成都天气。', thoughtSignature: textSignature },
    {
      functionCall: { name: 'get_weather', args: { city: '成都' } },
      thoughtSignature: callSignature,
    },
  ]);

  const after = [
    ...user,
    {
      role: 'assistant',
      content: result.text,
      reasoning: result.reasoning,
      toolCalls: result.toolCalls,
      geminiParts: result.geminiParts,
    },
    {
      role: 'tool',
      toolCallId: result.toolCalls[0].id,
      name: 'get_weather',
      content: JSON.stringify({ result: '15C' }),
    },
  ];
  const geminiBody = JSON.parse(buildChatRequest(gemini, { messages: after, tools: [weatherTool] }).body);
  const modelPart = geminiBody.contents.find((content) => content.role === 'model');
  assert.deepEqual(modelPart.parts, result.geminiParts);

  const openAiBody = JSON.stringify(buildChatRequest(openai, { messages: after }).body);
  const anthropicBody = JSON.stringify(buildChatRequest(anthropic, { messages: after }).body);
  for (const body of [openAiBody, anthropicBody]) {
    assert.equal(body.includes('thoughtSignature'), false);
    assert.equal(body.includes('geminiParts'), false);
    assert.equal(body.includes(thoughtSignature), false);
    assert.equal(body.includes(textSignature), false);
    assert.equal(body.includes(callSignature), false);
  }
});

test('Gemini streamed text and thought signatures are accumulated and replayed', async (t) => {
  const thoughtSignature = 'stream-thought-signature';
  const textSignature = 'stream-text-signature';
  const callSignature = 'stream-call-signature';
  installFetch(t, () => sseResponse([
    {
      candidates: [{
        content: {
          role: 'model',
          parts: [{ text: '想', thought: true, thoughtSignature }],
        },
      }],
    },
    {
      candidates: [{
        content: { role: 'model', parts: [{ text: '一想', thought: true }] },
      }],
    },
    {
      candidates: [{
        content: {
          role: 'model',
          parts: [{ text: '答', thoughtSignature: textSignature }],
        },
      }],
    },
    {
      candidates: [{
        content: { role: 'model', parts: [{ text: '案' }] },
      }],
    },
    {
      candidates: [{
        content: {
          role: 'model',
          parts: [{
            functionCall: { name: 'get_weather', args: { city: '成都' } },
            thoughtSignature: callSignature,
          }],
        },
      }],
    },
    {
      candidates: [{
        content: { role: 'model', parts: [] },
        finishReason: 'STOP',
      }],
    },
  ], 11));

  const user = [{ role: 'user', content: '请查成都天气' }];
  const result = await chatTurn(gemini, { messages: user, tools: [weatherTool], stream: true });
  assert.equal(result.reasoning, '想一想');
  assert.equal(result.text, '答案');
  assert.deepEqual(result.geminiParts, [
    { text: '想一想', thought: true, thoughtSignature },
    { text: '答案', thoughtSignature: textSignature },
    {
      functionCall: { name: 'get_weather', args: { city: '成都' } },
      thoughtSignature: callSignature,
    },
  ]);

  const after = [
    ...user,
    {
      role: 'assistant',
      content: result.text,
      reasoning: result.reasoning,
      toolCalls: result.toolCalls,
      geminiParts: result.geminiParts,
    },
  ];
  const geminiBody = JSON.parse(buildChatRequest(gemini, { messages: after, tools: [weatherTool] }).body);
  const modelPart = geminiBody.contents.find((content) => content.role === 'model');
  assert.deepEqual(modelPart.parts, result.geminiParts);
});

test('Gemini signatures survive multiple sequential chatTurn tool rounds', async (t) => {
  const signatureA = 'c2lnbmF0dXJlLXN0ZXAtQQ==';
  const signatureB = 'c2lnbmF0dXJlLXN0ZXAtQg==';
  const calls = installFetch(t, (entry, index) => {
    if (index === 0) {
      return sseResponse([
        {
          candidates: [{
            content: {
              role: 'model',
              parts: [{
                functionCall: { name: 'get_weather', args: { city: 'Macau' } },
                thoughtSignature: signatureA,
              }],
            },
          }],
        },
        {
          candidates: [{
            content: { role: 'model', parts: [] },
            finishReason: 'STOP',
          }],
        },
      ], 9);
    }
    return jsonResponse({
      candidates: [{
        content: {
          role: 'model',
          parts: [{
            functionCall: { name: 'get_weather', args: { city: 'Tokyo' } },
            thoughtSignature: signatureB,
          }],
        },
        finishReason: 'STOP',
      }],
    });
  });

  const firstUser = [{ role: 'user', content: '先查澳门，再查东京' }];
  const first = await chatTurn(gemini, {
    messages: firstUser,
    tools: [weatherTool],
    stream: true,
  });
  assert.equal(first.toolCalls[0].thoughtSignature, signatureA);

  const afterFirst = [
    ...firstUser,
    {
      role: 'assistant',
      content: first.text || '',
      toolCalls: first.toolCalls,
      reasoning: first.reasoning || '',
    },
    {
      role: 'tool',
      toolCallId: first.toolCalls[0].id,
      name: 'get_weather',
      content: JSON.stringify({ result: '26C' }),
    },
  ];
  const second = await chatTurn(gemini, {
    messages: afterFirst,
    tools: [weatherTool],
    stream: false,
  });
  assert.equal(second.toolCalls[0].thoughtSignature, signatureB);

  // The request sent to start round 2 already replays round 1's signature.
  const secondRequestModel = calls[1].body.contents.find((content) => content.role === 'model');
  assert.equal(
    secondRequestModel.parts.find((part) => part.functionCall).thoughtSignature,
    signatureA,
  );

  const afterSecond = [
    ...afterFirst,
    {
      role: 'assistant',
      content: second.text || '',
      toolCalls: second.toolCalls,
      reasoning: second.reasoning || '',
    },
    {
      role: 'tool',
      toolCallId: second.toolCalls[0].id,
      name: 'get_weather',
      content: JSON.stringify({ result: '15C' }),
    },
  ];
  const thirdBody = JSON.parse(buildChatRequest(gemini, {
    messages: afterSecond,
    tools: [weatherTool],
  }).body);
  const modelContents = thirdBody.contents.filter((content) => content.role === 'model');
  assert.equal(modelContents.length, 2);
  assert.deepEqual(modelContents[0].parts, [{
    functionCall: { name: 'get_weather', args: { city: 'Macau' } },
    thoughtSignature: signatureA,
  }]);
  assert.deepEqual(modelContents[1].parts, [{
    functionCall: { name: 'get_weather', args: { city: 'Tokyo' } },
    thoughtSignature: signatureB,
  }]);
});

test('Gemini signatures do not change OpenAI or Anthropic tool request bodies', () => {
  const messages = [
    { role: 'user', content: '查天气' },
    {
      role: 'assistant',
      content: '',
      toolCalls: [{
        id: 'call-1',
        name: 'get_weather',
        arguments: '{"city":"Paris"}',
        thoughtSignature: 'opaque-gemini-signature',
      }],
    },
    {
      role: 'tool',
      toolCallId: 'call-1',
      name: 'get_weather',
      content: '{"result":"15C"}',
    },
  ];

  const openAiBody = JSON.parse(buildChatRequest(openai, { messages }).body);
  assert.deepEqual(openAiBody.messages[1], {
    role: 'assistant',
    content: '',
    tool_calls: [{
      id: 'call-1',
      type: 'function',
      function: { name: 'get_weather', arguments: '{"city":"Paris"}' },
    }],
  });
  assert.deepEqual(openAiBody.messages[2], {
    role: 'tool',
    tool_call_id: 'call-1',
    content: '{"result":"15C"}',
  });

  const anthropicBody = JSON.parse(buildChatRequest(anthropic, { messages }).body);
  assert.deepEqual(anthropicBody.messages[1], {
    role: 'assistant',
    content: [{
      type: 'tool_use',
      id: 'call-1',
      name: 'get_weather',
      input: { city: 'Paris' },
    }],
  });
  assert.deepEqual(anthropicBody.messages[2], {
    role: 'user',
    content: [{
      type: 'tool_result',
      tool_use_id: 'call-1',
      content: '{"result":"15C"}',
    }],
  });
  assert.equal(anthropicBody.max_tokens, ANTHROPIC_DEFAULT_MAX_TOKENS);
  assert.equal(JSON.stringify(openAiBody).includes('thoughtSignature'), false);
  assert.equal(JSON.stringify(anthropicBody).includes('thoughtSignature'), false);
});

test('chatTurn reports response and SSE activity even without visible text', async (t) => {
  let activity = 0;
  installFetch(t, () => sseResponse([
    { choices: [{ delta: { tool_calls: [{ index: 0, id: 'call-1', function: { name: 'get_weather', arguments: '{"city"' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: ':"Paris"}' } }] }, finish_reason: 'tool_calls' }] },
    '[DONE]',
  ]));
  const result = await chatTurn(openai, {
    messages: [{ role: 'user', content: '查天气' }],
    tools: [weatherTool],
    onActivity: () => { activity += 1; },
  });
  assert.equal(result.toolCalls[0].name, 'get_weather');
  assert.ok(activity >= 3, `expected response plus SSE activity, got ${activity}`);
});
