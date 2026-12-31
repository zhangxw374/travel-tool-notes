export const MODEL_STORAGE_KEY = 'travel-tool-notes.ai.v1';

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
    apiVersion: text(raw.apiVersion, 64) || provider.apiVersion || '',
  };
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

export function buildChatEndpoint(config) {
  if (!config || !config.baseUrl) throw new Error('请填写模型接口的 Base URL。');
  if (config.protocol === 'openai') return `${openAiBase(config)}/chat/completions`;
  if (config.protocol === 'anthropic') return `${anthropicBase(config)}/messages`;
  if (config.protocol === 'gemini') {
    if (!config.model) throw new Error('请填写 Gemini 模型名。');
    const model = String(config.model).replace(/^models\//, '');
    return `${geminiBase(config)}/models/${encodeURIComponent(model)}:generateContent`;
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

export function buildChatRequest(config, { system = '', messages = [], maxTokens } = {}) {
  if (!config || !config.model) throw new Error('模型配置不完整。');
  const normalized = normalizeChatMessages(messages);
  if (!normalized.length) throw new Error('没有可发送给模型的消息。');
  const systemText = String(system || '').trim();
  const headers = { ...authHeaders(config), 'Content-Type': 'application/json' };
  let body;

  if (config.protocol === 'openai' || config.protocol === 'azure') {
    const list = [];
    if (systemText) list.push({ role: 'system', content: systemText });
    list.push(...normalized);
    body = { messages: list };
    if (config.protocol === 'openai') body.model = config.model;
  } else if (config.protocol === 'anthropic') {
    body = {
      model: config.model,
      max_tokens: Number.isFinite(maxTokens) && maxTokens > 0 ? Math.floor(maxTokens) : 2048,
      messages: normalized,
    };
    if (systemText) body.system = systemText;
  } else if (config.protocol === 'gemini') {
    body = {
      contents: normalized.map((message) => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: message.content }],
      })),
    };
    if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };
  } else {
    throw new Error('不支持的接口协议。');
  }

  return { url: buildChatEndpoint(config), headers, body: JSON.stringify(body) };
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

function extractText(protocol, data) {
  if (protocol === 'openai' || protocol === 'azure') {
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;
    let text = '';
    if (typeof content === 'string') text = content;
    else if (Array.isArray(content)) {
      text = content.map((part) => {
        if (typeof part === 'string') return part;
        return typeof part?.text === 'string' ? part.text : '';
      }).join('');
    }
    return { text: text.trim(), finishReason: choice?.finish_reason || '' };
  }

  if (protocol === 'anthropic') {
    const parts = Array.isArray(data?.content) ? data.content : [];
    const text = parts
      .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('');
    return { text: text.trim(), finishReason: data?.stop_reason || '' };
  }

  if (protocol === 'gemini') {
    const candidate = data?.candidates?.[0];
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    const visible = parts.filter((part) => typeof part?.text === 'string' && part.thought !== true);
    const fallback = visible.length > 0 ? visible : parts.filter((part) => typeof part?.text === 'string');
    const text = fallback.map((part) => part.text).join('');
    const finishReason = candidate?.finishReason || data?.promptFeedback?.blockReason || '';
    return { text: text.trim(), finishReason };
  }

  return { text: '', finishReason: '' };
}

export async function chatCompletion(config, { system = '', messages = [], signal, maxTokens } = {}) {
  if (!config || !config.baseUrl || !config.model) throw new Error('模型配置不完整。');
  const request = buildChatRequest(config, { system, messages, maxTokens });
  const data = await requestJson(request.url, {
    method: 'POST',
    headers: request.headers,
    body: request.body,
    signal,
  }, config);
  const { text, finishReason } = extractText(config.protocol, data);
  if (!text) {
    throw new Error(`模型没有返回文本内容${finishReason ? `（结束原因：${finishReason}）` : ''}。`);
  }
  const normalizedFinish = String(finishReason || '').toLowerCase();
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
