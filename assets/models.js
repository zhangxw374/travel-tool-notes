export const MODEL_STORAGE_KEY = 'travel-tool-notes.ai.v1';

// Anthropic 的 max_tokens 是必填项，超过模型自身输出上限才会被拒绝。2048 会在
// 较长的 routeModel 工具参数写到一半时截断；8192 能容纳整段路线模型并给普通
// 回复留出余量，也落在 Claude 3.5 及更新常见模型的输出上限内。调用方仍可通过
// maxTokens 显式覆盖（连接测试使用小值）；用户也可在模型设置中保存 maxTokens
//（旧模型可设为 4096 等更低值），未设置时使用这个默认值。
export const ANTHROPIC_DEFAULT_MAX_TOKENS = 8192;

export const PROTOCOLS = [
  { id: 'openai', label: 'OpenAI 兼容（chat/completions）' },
  { id: 'anthropic', label: 'Anthropic Messages' },
  { id: 'gemini', label: 'Google Gemini（generateContent）' },
  { id: 'azure', label: 'Azure OpenAI（部署名）' },
];

// Model names in the presets are common examples and stay editable; every
// provider with a list endpoint can refresh them from the account itself.
export const PROVIDERS = [
  {
    id: 'macaron-mintcn',
    label: 'Macaron / MintCN（内置中转）',
    shortLabel: 'Macaron',
    group: '内置中转',
    protocol: 'openai',
    baseUrl: 'https://preview-1723e70eb5eef967.up.railway.app/v1',
    defaultModel: 'macaron-v1.1-venti',
    hint: '通过内置中转访问 MintCN，解决官方接口的浏览器跨域限制；API Key 仍填你在 mintcn.macaron.xin 创建的 sk- Key。',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-flash',
    hint: '使用 DeepSeek 开放平台的 API Key；模型名可用「获取模型列表」按当前账号刷新。',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    shortLabel: 'OpenAI',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-5.5',
    hint: '使用 OpenAI Platform 的 API Key；可用模型取决于账号权限与额度。',
  },
  {
    id: 'anthropic',
    label: 'Anthropic（Claude）',
    shortLabel: 'Anthropic',
    group: '主流模型厂商',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-sonnet-5-6',
    hint: '使用 Anthropic Console 的 API Key；浏览器直连会带 Anthropic 要求的直连声明头，部分组织可能禁止浏览器请求。',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    group: '主流模型厂商',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.5-flash',
    hint: '使用 Google AI Studio 的 Gemini API Key；获取模型列表时只保留支持文本生成的模型。',
  },
  {
    id: 'dashscope',
    label: '通义千问 · 阿里云百炼',
    shortLabel: '通义千问',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    hint: '使用百炼中国区的 API Key；国际区可在 Base URL 改用 dashscope-intl.aliyuncs.com/compatible-mode/v1。',
  },
  {
    id: 'moonshot',
    label: 'Kimi · Moonshot',
    shortLabel: 'Kimi',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'kimi-k3',
    hint: '使用 Kimi 开放平台的 API Key；模型名以「获取模型列表」或官方文档为准。',
  },
  {
    id: 'zhipu',
    label: '智谱 GLM',
    shortLabel: '智谱 GLM',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-5.3-flash',
    hint: '使用智谱开放平台的 API Key；可用模型以账号权限和官方控制台为准。',
  },
  {
    id: 'xai',
    label: 'xAI Grok',
    shortLabel: 'xAI',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-4.20',
    hint: '使用 xAI 的 API Key；模型名可用「获取模型列表」确认。',
  },
  {
    id: 'mistral',
    label: 'Mistral AI',
    shortLabel: 'Mistral',
    group: '主流模型厂商',
    protocol: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    hint: '使用 Mistral API Key；可用模型以「获取模型列表」或控制台为准。',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    shortLabel: 'OpenRouter',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-5.5',
    hint: 'OpenRouter 可路由到大量模型；模型名使用「作者/模型」格式，例如 openai/gpt-5.5。',
  },
  {
    id: 'siliconflow',
    label: '硅基流动 SiliconFlow',
    shortLabel: '硅基流动',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V4.1-Flash',
    hint: '使用硅基流动 API Key；模型名使用平台上的完整 ID。',
  },
  {
    id: 'groq',
    label: 'Groq',
    shortLabel: 'Groq',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-120b',
    hint: '使用 GroqCloud API Key；可用模型以「获取模型列表」为准。',
  },
  {
    id: 'together',
    label: 'Together AI',
    shortLabel: 'Together',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    defaultModel: '',
    hint: '使用 Together AI API Key；请填写模型 ID，或先获取模型列表。',
  },
  {
    id: 'fireworks',
    label: 'Fireworks AI',
    shortLabel: 'Fireworks',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    defaultModel: '',
    hint: '使用 Fireworks API Key；模型 ID 通常以 accounts/…/models/ 开头，可用「获取模型列表」确认。',
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    shortLabel: 'Perplexity',
    group: '聚合与托管平台',
    protocol: 'openai',
    baseUrl: 'https://api.perplexity.ai',
    defaultModel: 'sonar',
    hint: '使用 Perplexity API Key；模型名以「获取模型列表」或官方文档为准。',
  },
  {
    id: 'azure',
    label: 'Azure OpenAI（部署名）',
    shortLabel: 'Azure OpenAI',
    group: '云平台',
    protocol: 'azure',
    baseUrl: '',
    defaultModel: '',
    apiVersion: '2024-10-21',
    hint: '填写资源端点和部署名；经典 Azure 接口使用 api-key 头。新版 OpenAI v1 端点可在「自定义」里用 OpenAI 兼容协议接入。',
  },
  {
    id: 'ollama',
    label: 'Ollama（本机）',
    shortLabel: 'Ollama',
    group: '本机与自定义',
    protocol: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: '',
    keyOptional: true,
    hint: '通常无需密钥。需为 Ollama 配置允许此页面的跨域来源（OLLAMA_ORIGINS）；HTTPS 页面访问本机 HTTP 可能被浏览器拦截。',
  },
  {
    id: 'lmstudio',
    label: 'LM Studio（本机）',
    shortLabel: 'LM Studio',
    group: '本机与自定义',
    protocol: 'openai',
    baseUrl: 'http://localhost:1234/v1',
    defaultModel: '',
    keyOptional: true,
    hint: '在 LM Studio 中启动本地服务器并开启跨域；通常无需密钥。',
  },
  {
    id: 'custom',
    label: '自定义 / 自建网关',
    shortLabel: '自定义接口',
    group: '本机与自定义',
    protocol: 'openai',
    baseUrl: '',
    defaultModel: '',
    keyOptional: true,
    hint: '可填写任何 OpenAI 兼容网关（LiteLLM、One API 等），也可以切换协议后填写对应地址。',
  },
];

const PROTOCOL_IDS = new Set(PROTOCOLS.map((item) => item.id));

export function providerById(id) {
  return PROVIDERS.find((provider) => provider.id === id) || null;
}

export function normalizeAiConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const provider = providerById(String(raw.provider || '')) || providerById('custom');
  const protocol = PROTOCOL_IDS.has(raw.protocol) ? raw.protocol : provider.protocol;
  const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const config = {
    provider: provider.id,
    protocol,
    baseUrl: text(raw.baseUrl, 2048),
    model: text(raw.model, 256),
    apiKey: text(raw.apiKey, 8192),
    rememberKey: raw.rememberKey !== false,
    toolsEnabled: raw.toolsEnabled !== false,
    apiVersion: text(raw.apiVersion, 64) || provider.apiVersion || '',
  };
  const maxTokens = typeof raw.maxTokens === 'number'
    ? raw.maxTokens
    : (typeof raw.maxTokens === 'string' && raw.maxTokens.trim() ? Number(raw.maxTokens) : NaN);
  if (Number.isInteger(maxTokens) && maxTokens > 0) config.maxTokens = maxTokens;
  if (typeof raw.keyRequired === 'boolean') config.keyRequired = raw.keyRequired;
  return config;
}

export function requiresApiKey(config) {
  if (!config) return true;
  if (typeof config.keyRequired === 'boolean') return config.keyRequired;
  if (config.protocol === 'openai') {
    const provider = providerById(config.provider);
    return provider?.keyOptional !== true;
  }
  return true;
}

export function aiAvailability(config) {
  if (!config) return { ready: false, reason: 'none' };
  if (!config.baseUrl || !config.model) return { ready: false, reason: 'incomplete' };
  if (requiresApiKey(config) && !config.apiKey) return { ready: false, reason: 'key' };
  return { ready: true, reason: '' };
}

function baseOf(config) {
  return String(config?.baseUrl || '').trim().replace(/\/+$/, '');
}

function openAiBase(config) {
  return baseOf(config).replace(/\/chat\/completions$/i, '');
}

function anthropicBase(config) {
  let base = baseOf(config).replace(/\/messages$/i, '');
  if (!/\/v1$/i.test(base)) base += '/v1';
  return base;
}

function geminiBase(config) {
  let base = baseOf(config);
  if (!/\/v1(?:beta\d*)?$/i.test(base)) base += '/v1beta';
  return base;
}

function azureBase(config) {
  return baseOf(config).replace(/\/openai$/i, '');
}

export function buildChatEndpoint(config, { stream = false } = {}) {
  if (!config || !config.baseUrl) throw new Error('请填写模型接口的 Base URL。');
  if (config.protocol === 'openai') return `${openAiBase(config)}/chat/completions`;
  if (config.protocol === 'anthropic') return `${anthropicBase(config)}/messages`;
  if (config.protocol === 'gemini') {
    if (!config.model) throw new Error('请填写 Gemini 模型名。');
    const model = String(config.model).replace(/^models\//, '');
    return `${geminiBase(config)}/models/${encodeURIComponent(model)}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`;
  }
  if (config.protocol === 'azure') {
    if (!config.model) throw new Error('请填写 Azure 部署名。');
    const version = config.apiVersion || '2024-10-21';
    return `${azureBase(config)}/openai/deployments/${encodeURIComponent(config.model)}/chat/completions?api-version=${encodeURIComponent(version)}`;
  }
  throw new Error('不支持的接口协议。');
}

function authHeaders(config) {
  const headers = { Accept: 'application/json' };
  const key = String(config.apiKey || '').trim();
  if (config.protocol === 'openai') {
    if (key) headers.Authorization = `Bearer ${key}`;
  } else if (config.protocol === 'anthropic') {
    if (key) headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    headers['anthropic-dangerous-direct-browser-access'] = 'true';
  } else if (config.protocol === 'gemini') {
    if (key) headers['x-goog-api-key'] = key;
  } else if (config.protocol === 'azure') {
    if (key) headers['api-key'] = key;
  }
  return headers;
}

export function normalizeChatMessages(messages) {
  const merged = [];
  for (const raw of Array.isArray(messages) ? messages : []) {
    if (!raw || (raw.role !== 'user' && raw.role !== 'assistant')) continue;
    const content = String(raw.content ?? '').trim();
    if (!content) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === raw.role) last.content += `\n\n${content}`;
    else merged.push({ role: raw.role, content });
  }
  while (merged.length > 0 && merged[0].role !== 'user') merged.shift();
  return merged;
}

function sanitizeGeminiParts(parts) {
  const result = [];
  for (const raw of Array.isArray(parts) ? parts : []) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const part = {};
    if (typeof raw.text === 'string' && raw.text) part.text = raw.text;
    if (raw.thought === true) part.thought = true;
    if (typeof raw.thoughtSignature === 'string' && raw.thoughtSignature) {
      part.thoughtSignature = raw.thoughtSignature;
    }
    if (raw.functionCall && typeof raw.functionCall === 'object' && !Array.isArray(raw.functionCall)
      && typeof raw.functionCall.name === 'string' && raw.functionCall.name) {
      const args = raw.functionCall.args;
      part.functionCall = {
        name: raw.functionCall.name,
        args: args && typeof args === 'object' && !Array.isArray(args) ? { ...args } : {},
      };
    }
    if (Object.keys(part).length) result.push(part);
  }
  return result;
}

function normalizeThreadMessages(messages) {
  const merged = [];
  for (const raw of Array.isArray(messages) ? messages : []) {
    if (!raw || !['user', 'assistant', 'tool'].includes(raw.role)) continue;
    if (raw.role === 'tool') {
      const content = String(raw.content ?? '').trim();
      if (!content) continue;
      merged.push({
        role: 'tool',
        toolCallId: String(raw.toolCallId ?? raw.tool_call_id ?? ''),
        name: String(raw.name ?? ''),
        content,
      });
      continue;
    }
    const content = String(raw.content ?? '').trim();
    const toolCalls = Array.isArray(raw.toolCalls) ? raw.toolCalls.filter((call) => call && call.name) : [];
    const geminiParts = raw.role === 'assistant' ? sanitizeGeminiParts(raw.geminiParts) : [];
    const images = raw.role === 'user'
      ? (Array.isArray(raw.images) ? raw.images : [])
        .map((image) => {
          const dataUrl = typeof image === 'string' ? image : image?.dataUrl;
          if (typeof dataUrl !== 'string' || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl)) return null;
          if (dataUrl.length > 6_000_000) return null;
          return { dataUrl, name: String(image?.name || '') };
        })
        .filter(Boolean)
      : [];
    if (!content && !(raw.role === 'assistant' && toolCalls.length) && !images.length && !geminiParts.length) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === raw.role && !last.toolCalls?.length && !toolCalls.length
      && !images.length && !last.images?.length && !last.geminiParts?.length && !geminiParts.length) {
      last.content += `\n\n${content}`;
      continue;
    }
    const item = { role: raw.role, content };
    if (images.length) item.images = images;
    if (raw.role === 'assistant') {
      if (geminiParts.length) item.geminiParts = geminiParts;
      if (toolCalls.length) {
        item.toolCalls = toolCalls.map((call) => {
          const normalizedCall = {
            id: String(call.id ?? ''),
            name: String(call.name ?? ''),
            arguments: typeof call.arguments === 'string' ? call.arguments : JSON.stringify(call.arguments ?? {}),
          };
          // Gemini 把签名挂在这个 functionCall part 上；它是不透明的，只能原样
          // 跟着同一次调用回传，不能复制到并行调用或别的协议请求里。
          if (typeof call.thoughtSignature === 'string' && call.thoughtSignature) {
            normalizedCall.thoughtSignature = call.thoughtSignature;
          }
          return normalizedCall;
        });
      }
      if (typeof raw.reasoning === 'string' && raw.reasoning) item.reasoning = raw.reasoning;
    }
    merged.push(item);
  }
  while (merged.length > 0 && merged[0].role !== 'user') merged.shift();
  return merged;
}

function openAiToolSpec(tool) {
  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description || '',
      parameters: tool.parameters || { type: 'object', properties: {} },
    },
  };
}

function anthropicToolSpec(tool) {
  return {
    name: tool.name,
    description: tool.description || '',
    input_schema: tool.parameters || { type: 'object', properties: {} },
  };
}

function parseImageDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  return { mimeType: match[1].toLowerCase(), data: match[2].replace(/\s+/g, '') };
}

function geminiSchema(value) {
  if (Array.isArray(value)) return value.map(geminiSchema);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (['additionalProperties', '$schema', 'default', 'examples', 'nullable'].includes(key)) continue;
    out[key] = geminiSchema(item);
  }
  return out;
}

function appendRoleBlocks(target, role, blocks) {
  if (!blocks.length) return;
  const last = target[target.length - 1];
  if (last && last.role === role) last.content.push(...blocks);
  else target.push({ role, content: blocks });
}

function toAnthropicMessages(messages) {
  const out = [];
  for (const message of messages) {
    if (message.role === 'user') {
      const blocks = [];
      if (message.content) blocks.push({ type: 'text', text: message.content });
      for (const image of message.images || []) {
        const parsed = parseImageDataUrl(image.dataUrl);
        if (parsed) {
          blocks.push({ type: 'image', source: { type: 'base64', media_type: parsed.mimeType, data: parsed.data } });
        }
      }
      appendRoleBlocks(out, 'user', blocks);
    } else if (message.role === 'assistant') {
      const blocks = [];
      if (message.content) blocks.push({ type: 'text', text: message.content });
      for (const call of message.toolCalls || []) {
        let input = {};
        try { input = JSON.parse(call.arguments || '{}'); } catch { input = {}; }
        blocks.push({
          type: 'tool_use',
          id: call.id,
          name: call.name,
          input: input && typeof input === 'object' && !Array.isArray(input) ? input : {},
        });
      }
      appendRoleBlocks(out, 'assistant', blocks);
    } else if (message.role === 'tool') {
      appendRoleBlocks(out, 'user', [{
        type: 'tool_result',
        tool_use_id: message.toolCallId,
        content: message.content,
      }]);
    }
  }
  return out;
}

function appendRoleParts(target, role, parts) {
  if (!parts.length) return;
  const last = target[target.length - 1];
  if (last && last.role === role) last.parts.push(...parts);
  else target.push({ role, parts });
}

function toGeminiContents(messages) {
  const out = [];
  for (const message of messages) {
    if (message.role === 'user') {
      const parts = [];
      if (message.content) parts.push({ text: message.content });
      for (const image of message.images || []) {
        const parsed = parseImageDataUrl(image.dataUrl);
        if (parsed) parts.push({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
      }
      appendRoleParts(out, 'user', parts);
    } else if (message.role === 'assistant') {
      const parts = [];
      if (Array.isArray(message.geminiParts) && message.geminiParts.length) {
        for (const part of message.geminiParts) {
          parts.push(JSON.parse(JSON.stringify(part)));
        }
      } else {
        if (message.content) parts.push({ text: message.content });
        for (const call of message.toolCalls || []) {
          let args = {};
          try { args = JSON.parse(call.arguments || '{}'); } catch { args = {}; }
          const part = {
            functionCall: {
              name: call.name,
              args: args && typeof args === 'object' && !Array.isArray(args) ? args : {},
            },
          };
          if (typeof call.thoughtSignature === 'string' && call.thoughtSignature) {
            part.thoughtSignature = call.thoughtSignature;
          }
          parts.push(part);
        }
      }
      appendRoleParts(out, 'model', parts);
    } else if (message.role === 'tool') {
      appendRoleParts(out, 'user', [{
        functionResponse: {
          name: message.name,
          response: { result: message.content },
        },
      }]);
    }
  }
  return out;
}

export function buildChatRequest(config, { system = '', messages = [], tools = [], maxTokens, stream = false } = {}) {
  if (!config || !config.model) throw new Error('模型配置不完整。');
  const normalized = normalizeThreadMessages(messages);
  if (!normalized.length) throw new Error('没有可发送给模型的消息。');
  const systemText = String(system || '').trim();
  const toolList = Array.isArray(tools) ? tools.filter((tool) => tool && tool.name) : [];
  const headers = {
    ...authHeaders(config),
    Accept: stream ? 'text/event-stream, application/json' : 'application/json',
    'Content-Type': 'application/json',
  };
  let body;

  if (config.protocol === 'openai' || config.protocol === 'azure') {
    const list = [];
    if (systemText) list.push({ role: 'system', content: systemText });
    for (const message of normalized) {
      if (message.role === 'user') {
        if (message.images?.length) {
          const parts = [];
          if (message.content) parts.push({ type: 'text', text: message.content });
          for (const image of message.images) {
            parts.push({ type: 'image_url', image_url: { url: image.dataUrl } });
          }
          list.push({ role: 'user', content: parts });
        } else {
          list.push({ role: 'user', content: message.content });
        }
      } else if (message.role === 'assistant') {
        const item = { role: 'assistant', content: message.content || '' };
        if (message.toolCalls?.length) {
          item.tool_calls = message.toolCalls.map((call) => ({
            id: call.id,
            type: 'function',
            function: { name: call.name, arguments: call.arguments || '{}' },
          }));
        }
        if (message.reasoning) item.reasoning_content = message.reasoning;
        list.push(item);
      } else if (message.role === 'tool') {
        list.push({ role: 'tool', tool_call_id: message.toolCallId, content: message.content });
      }
    }
    body = { messages: list, stream: Boolean(stream) };
    if (config.protocol === 'openai') body.model = config.model;
    if (toolList.length) {
      body.tools = toolList.map(openAiToolSpec);
      body.tool_choice = 'auto';
    }
  } else if (config.protocol === 'anthropic') {
    const configuredMaxTokens = Number.isInteger(config.maxTokens) && config.maxTokens > 0
      ? config.maxTokens
      : ANTHROPIC_DEFAULT_MAX_TOKENS;
    body = {
      model: config.model,
      max_tokens: Number.isFinite(maxTokens) && maxTokens > 0 ? Math.floor(maxTokens) : configuredMaxTokens,
      messages: toAnthropicMessages(normalized),
      stream: Boolean(stream),
    };
    if (systemText) body.system = systemText;
    if (toolList.length) body.tools = toolList.map(anthropicToolSpec);
  } else if (config.protocol === 'gemini') {
    body = {
      contents: toGeminiContents(normalized),
    };
    if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };
    if (toolList.length) {
      body.tools = [{
        functionDeclarations: toolList.map((tool) => ({
          name: tool.name,
          description: tool.description || '',
          parameters: geminiSchema(tool.parameters || { type: 'object', properties: {} }),
        })),
      }];
    }
  } else {
    throw new Error('不支持的接口协议。');
  }

  return { url: buildChatEndpoint(config, { stream }), headers, body: JSON.stringify(body) };
}

function cleanDetail(text, apiKey) {
  let detail = String(text || '');
  if (apiKey) detail = detail.split(apiKey).join('[密钥已隐藏]');
  detail = detail.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return detail.length > 400 ? `${detail.slice(0, 400)}…` : detail;
}

function detailFrom(data) {
  if (!data || typeof data !== 'object') return '';
  const candidates = [
    typeof data.error === 'string' ? data.error : data.error?.message,
    data.message,
    data.detail,
    data.msg,
    data.error?.code,
  ];
  return candidates.find((item) => typeof item === 'string' && item.trim()) || '';
}

function httpErrorText(status, data, raw, apiKey) {
  let prefix;
  if (status === 400) prefix = '模型服务拒绝了请求（参数或模型可能不兼容）';
  else if (status === 401 || status === 403) prefix = 'API Key 无效或没有访问权限';
  else if (status === 404) prefix = '接口地址或模型名不正确';
  else if (status === 408 || status === 504) prefix = '模型服务响应超时';
  else if (status === 429) prefix = '请求过于频繁或额度不足';
  else if (status >= 500) prefix = '模型服务暂时不可用';
  else prefix = '模型请求失败';
  const detail = cleanDetail(detailFrom(data) || raw, apiKey);
  return `${prefix}（HTTP ${status}）${detail ? `：${detail}` : ''}`;
}

async function requestJson(url, init, config) {
  let response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('请求没有到达模型服务：可能是网络不可达、浏览器跨域（CORS）限制、混合内容拦截，或接口地址不正确。');
  }

  let raw = '';
  try {
    raw = await response.text();
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('读取模型服务响应失败。');
  }

  let data = null;
  if (raw) {
    try { data = JSON.parse(raw); } catch { data = null; }
  }

  if (!response.ok) throw new Error(httpErrorText(response.status, data, raw, config?.apiKey));
  if (!data) throw new Error('模型服务返回了无法解析的响应。');
  return data;
}

function newTurnState() {
  return {
    text: '',
    reasoning: '',
    finishReason: '',
    toolCalls: [],
    openAiToolCalls: [],
    anthropicTools: new Map(),
    geminiParts: [],
  };
}

function appendText(state, piece, onText) {
  if (!piece) return;
  state.text += piece;
  if (onText) onText(piece, state.text);
}

function textFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => {
    if (typeof part === 'string') return part;
    return typeof part?.text === 'string' ? part.text : '';
  }).join('');
}

function consumeOpenAiMessage(state, message, finishReason, onText) {
  if (!message) return;
  if (typeof message.reasoning_content === 'string') state.reasoning += message.reasoning_content;
  if (typeof message.reasoning === 'string') state.reasoning += message.reasoning;
  appendText(state, textFromContent(message.content), onText);
  if (Array.isArray(message.tool_calls)) {
    for (const call of message.tool_calls) {
      state.openAiToolCalls.push({
        id: String(call?.id || ''),
        name: String(call?.function?.name || ''),
        arguments: String(call?.function?.arguments || '{}'),
      });
    }
  }
  if (finishReason) state.finishReason = finishReason;
}

function consumeOpenAiDelta(state, delta, finishReason, onText) {
  if (!delta) return;
  if (typeof delta.reasoning_content === 'string') state.reasoning += delta.reasoning_content;
  if (typeof delta.reasoning === 'string') state.reasoning += delta.reasoning;
  appendText(state, textFromContent(delta.content), onText);
  if (Array.isArray(delta.tool_calls)) {
    for (const call of delta.tool_calls) {
      const index = Number.isInteger(call?.index) ? call.index : 0;
      if (!state.openAiToolCalls[index]) {
        state.openAiToolCalls[index] = { id: '', name: '', arguments: '' };
      }
      const target = state.openAiToolCalls[index];
      if (call.id) target.id = String(call.id);
      if (call.function?.name) target.name = String(call.function.name);
      if (call.function?.arguments) target.arguments += String(call.function.arguments);
    }
  }
  if (finishReason) state.finishReason = finishReason;
}

function consumeAnthropicBlockStart(state, data, onText) {
  const block = data?.content_block;
  if (!block) return;
  if (block.type === 'text') appendText(state, String(block.text || ''), onText);
  else if (block.type === 'tool_use') {
    state.anthropicTools.set(Number.isInteger(data.index) ? data.index : state.anthropicTools.size, {
      id: String(block.id || ''),
      name: String(block.name || ''),
      arguments: '',
    });
  } else if (block.type === 'thinking' && typeof block.thinking === 'string') {
    state.reasoning += block.thinking;
  }
}

function consumeAnthropicEvent(state, data, onText) {
  if (!data) return;
  if (data.type === 'error') {
    throw new Error(cleanDetail(detailFrom(data.error) || 'Anthropic 流式响应错误'));
  }
  if (data.type === 'content_block_start') {
    consumeAnthropicBlockStart(state, data, onText);
  } else if (data.type === 'content_block_delta') {
    const delta = data.delta || {};
    if (delta.type === 'text_delta') appendText(state, String(delta.text || ''), onText);
    else if (delta.type === 'input_json_delta') {
      const tool = state.anthropicTools.get(Number.isInteger(data.index) ? data.index : -1);
      if (tool) tool.arguments += String(delta.partial_json || '');
    } else if (delta.type === 'thinking_delta') {
      state.reasoning += String(delta.thinking || '');
    }
  } else if (data.type === 'message_delta') {
    if (data.delta?.stop_reason) state.finishReason = data.delta.stop_reason;
  }
}

function consumeGeminiChunk(state, data, onText) {
  if (!data) return;
  if (data.error) throw new Error(cleanDetail(detailFrom(data.error) || 'Gemini 响应错误'));
  const candidate = data.candidates?.[0];
  const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  for (const part of parts) {
    const signature = typeof part?.thoughtSignature === 'string' && part.thoughtSignature ? part.thoughtSignature : '';
    if (typeof part?.text === 'string') {
      const thought = part.thought === true;
      if (thought) state.reasoning += part.text;
      else appendText(state, part.text, onText);
      if (part.text) {
        const kind = thought ? 'thought' : 'text';
        const last = state.geminiParts[state.geminiParts.length - 1];
        if (last?.kind === kind) {
          last.text += part.text;
          if (signature) last.signature = signature;
        } else {
          state.geminiParts.push({ kind, text: part.text, signature });
        }
      } else if (signature) {
        const last = state.geminiParts[state.geminiParts.length - 1];
        if (last) last.signature = signature;
        else state.geminiParts.push({ kind: thought ? 'thought' : 'text', text: '', signature });
      }
    } else if (part?.functionCall) {
      const call = {
        id: `gemini-${state.toolCalls.length + 1}`,
        name: String(part.functionCall.name || ''),
        arguments: JSON.stringify(part.functionCall.args || {}),
      };
      if (signature) call.thoughtSignature = signature;
      state.toolCalls.push(call);
      state.geminiParts.push({ kind: 'functionCall', toolIndex: state.toolCalls.length - 1, signature });
    } else if (signature) {
      const last = state.geminiParts[state.geminiParts.length - 1];
      if (last) last.signature = signature;
    }
  }
  if (candidate?.finishReason) state.finishReason = candidate.finishReason;
  else if (data.promptFeedback?.blockReason) state.finishReason = data.promptFeedback.blockReason;
}

function geminiPartsFromState(state) {
  const result = [];
  for (const segment of state.geminiParts) {
    if (segment.kind === 'functionCall') {
      const call = state.toolCalls[segment.toolIndex];
      if (!call?.name) continue;
      let args = {};
      try { args = JSON.parse(call.arguments || '{}'); } catch { args = {}; }
      const part = {
        functionCall: {
          name: call.name,
          args: args && typeof args === 'object' && !Array.isArray(args) ? args : {},
        },
      };
      const signature = segment.signature || call.thoughtSignature;
      if (signature) part.thoughtSignature = signature;
      result.push(part);
    } else {
      const part = { text: segment.text || '' };
      if (segment.kind === 'thought') part.thought = true;
      if (segment.signature) part.thoughtSignature = segment.signature;
      result.push(part);
    }
  }
  return result;
}

function finalizeToolCalls(protocol, state) {
  let calls = [];
  if (protocol === 'openai' || protocol === 'azure') {
    calls = state.openAiToolCalls.filter(Boolean).map((call, index) => ({
      id: call.id || `call-${index + 1}`,
      name: call.name,
      arguments: call.arguments || '{}',
    }));
  } else if (protocol === 'anthropic') {
    calls = [...state.anthropicTools.entries()]
      .sort(([left], [right]) => left - right)
      .map(([, call], index) => ({
        id: call.id || `toolu-${index + 1}`,
        name: call.name,
        arguments: call.arguments || '{}',
      }));
  } else if (protocol === 'gemini') {
    calls = state.toolCalls;
  }
  return calls.filter((call) => call.name).map((call) => ({
    ...call,
    id: call.id || `tool-${Math.random().toString(36).slice(2, 10)}`,
    arguments: typeof call.arguments === 'string' && call.arguments.trim() ? call.arguments : '{}',
  }));
}

async function readSse(response, onPayload) {
  if (!response.body) throw new Error('模型服务没有返回可读取的响应流。');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let dataLines = [];
  const handleLine = (rawLine) => {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    if (line === '') {
      if (dataLines.length) {
        const payload = dataLines.join('\n');
        dataLines = [];
        if (payload.trim() && payload.trim() !== '[DONE]') onPayload(payload);
      }
      return;
    }
    if (line.startsWith(':')) return;
    if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        handleLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
      }
    }
    buffer += decoder.decode();
    if (buffer) handleLine(buffer);
    handleLine('');
  } finally {
    try { reader.releaseLock(); } catch { /* already released */ }
  }
}

function consumeJsonPayload(protocol, data, state, onText) {
  if (!data || typeof data !== 'object') throw new Error('模型服务返回了无法解析的响应。');
  if (protocol === 'openai' || protocol === 'azure') {
    if (data.error) throw new Error(cleanDetail(detailFrom(data.error) || '模型服务返回错误'));
    const choice = data.choices?.[0];
    if (!choice) return;
    consumeOpenAiMessage(state, choice.message, choice.finish_reason || '', onText);
  } else if (protocol === 'anthropic') {
    if (data.type === 'error') {
      throw new Error(cleanDetail(detailFrom(data.error) || 'Anthropic 响应错误'));
    }
    for (const block of Array.isArray(data.content) ? data.content : []) {
      if (!block) continue;
      if (block.type === 'text') appendText(state, String(block.text || ''), onText);
      else if (block.type === 'tool_use') {
        state.anthropicTools.set(state.anthropicTools.size, {
          id: String(block.id || ''),
          name: String(block.name || ''),
          arguments: JSON.stringify(block.input || {}),
        });
      } else if (block.type === 'thinking' && typeof block.thinking === 'string') {
        state.reasoning += block.thinking;
      }
    }
    if (data.stop_reason) state.finishReason = data.stop_reason;
  } else if (protocol === 'gemini') {
    consumeGeminiChunk(state, data, onText);
  }
}

export async function chatTurn(config, {
  system = '',
  messages = [],
  tools = [],
  signal,
  maxTokens,
  onText,
  onActivity,
  stream = true,
} = {}) {
  if (!config || !config.baseUrl || !config.model) throw new Error('模型配置不完整。');
  const request = buildChatRequest(config, { system, messages, tools, maxTokens, stream });
  let response;
  try {
    response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: request.body,
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('请求没有到达模型服务：可能是网络不可达、浏览器跨域（CORS）限制、混合内容拦截，或接口地址不正确。');
  }
  onActivity?.();

  if (!response.ok) {
    let raw = '';
    try { raw = await response.text(); } catch (error) {
      if (error?.name === 'AbortError') throw error;
    }
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
    throw new Error(httpErrorText(response.status, data, raw, config?.apiKey));
  }

  const state = newTurnState();
  const contentType = response.headers.get('content-type') || '';
  if (stream && /text\/event-stream/i.test(contentType)) {
    await readSse(response, (payload) => {
      onActivity?.();
      let data;
      try { data = JSON.parse(payload); } catch { return; }
      if (config.protocol === 'openai' || config.protocol === 'azure') {
        if (data.error) throw new Error(cleanDetail(detailFrom(data.error) || '模型服务返回错误'));
        const choice = data.choices?.[0];
        if (choice) consumeOpenAiDelta(state, choice.delta || {}, choice.finish_reason || '', onText);
      } else if (config.protocol === 'anthropic') {
        consumeAnthropicEvent(state, data, onText);
      } else if (config.protocol === 'gemini') {
        consumeGeminiChunk(state, data, onText);
      }
    });
  } else {
    let raw = '';
    try {
      raw = await response.text();
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new Error('读取模型服务响应失败。');
    }
    onActivity?.();
    let data = null;
    if (raw) {
      try { data = JSON.parse(raw); } catch { data = null; }
    }
    consumeJsonPayload(config.protocol, data, state, onText);
  }

  return {
    text: state.text,
    reasoning: state.reasoning,
    finishReason: state.finishReason,
    toolCalls: finalizeToolCalls(config.protocol, state),
    ...(config.protocol === 'gemini' ? { geminiParts: geminiPartsFromState(state) } : {}),
  };
}

export async function chatCompletion(config, { system = '', messages = [], signal, maxTokens } = {}) {
  if (!config || !config.baseUrl || !config.model) throw new Error('模型配置不完整。');
  const result = await chatTurn(config, { system, messages, signal, maxTokens, stream: false });
  const text = result.text.trim();
  if (!text) {
    throw new Error(`模型没有返回文本内容${result.finishReason ? `（结束原因：${result.finishReason}）` : ''}。`);
  }
  const normalizedFinish = String(result.finishReason || '').toLowerCase();
  const truncated = normalizedFinish === 'length' || normalizedFinish === 'max_tokens' || normalizedFinish === 'max_output_tokens';
  return truncated ? `${text}\n\n（回复达到模型输出上限，可能未完整结束。）` : text;
}

export async function testModelConnection(config, { signal } = {}) {
  return chatCompletion(config, {
    system: '这是一次连接测试。请严格遵守用户的格式要求。',
    messages: [{ role: 'user', content: '请只回复 OK。' }],
    maxTokens: 16,
    signal,
  });
}

export async function testModelTools(config, { signal } = {}) {
  if (!config || !config.baseUrl || !config.model) throw new Error('模型配置不完整。');
  const tool = {
    name: 'travel_planner_probe',
    description: 'A harmless connectivity-check tool. Call it with {"ok": true} to prove tool use works.',
    parameters: {
      type: 'object',
      properties: { ok: { type: 'boolean' } },
      required: ['ok'],
    },
  };
  const result = await chatTurn(config, {
    system: '这是一次工具调用连通性测试。你必须调用提供的 travel_planner_probe 工具，并传入 {"ok": true}。不要只用文字回答。',
    messages: [{ role: 'user', content: '请调用 travel_planner_probe 工具完成连接测试。' }],
    tools: [tool],
    signal,
    stream: false,
    maxTokens: 256,
  });
  const call = (result.toolCalls || []).find((item) => item.name === 'travel_planner_probe');
  if (!call) {
    throw new Error('模型没有发起工具调用；它可能不支持工具，或需要再试一次。');
  }
  let ok = null;
  try { ok = JSON.parse(call.arguments || '{}')?.ok; } catch { ok = null; }
  return { ok: true, tool: call.name, argsOk: ok === true, text: result.text || '' };
}

export async function listModels(config, { signal } = {}) {
  if (!config || !config.baseUrl) throw new Error('请填写 Base URL。');
  let url;
  if (config.protocol === 'openai') url = `${openAiBase(config)}/models`;
  else if (config.protocol === 'anthropic') url = `${anthropicBase(config)}/models?limit=1000`;
  else if (config.protocol === 'gemini') url = `${geminiBase(config)}/models?pageSize=1000`;
  else if (config.protocol === 'azure') {
    throw new Error('Azure OpenAI 请手动填写部署名；这个接口不提供可直接读取的部署列表。');
  } else {
    throw new Error('不支持的接口协议。');
  }

  const data = await requestJson(url, { method: 'GET', headers: authHeaders(config), signal }, config);
  let rows = [];
  if (config.protocol === 'gemini') {
    rows = (Array.isArray(data.models) ? data.models : [])
      .filter((model) => !Array.isArray(model?.supportedGenerationMethods)
        || model.supportedGenerationMethods.includes('generateContent'))
      .map((model) => String(model?.name || '').replace(/^models\//, ''));
  } else {
    rows = Array.isArray(data.data) ? data.data
      : Array.isArray(data.models) ? data.models
        : Array.isArray(data) ? data : [];
    rows = rows.map((item) => (typeof item === 'string' ? item : item?.id || item?.name || ''));
  }
  return [...new Set(rows.filter((item) => typeof item === 'string' && item.trim()))]
    .slice(0, 1000);
}
