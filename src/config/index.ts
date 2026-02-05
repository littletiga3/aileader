// 默认模型配置
export const DEFAULT_MODEL_CONFIG = {
  provider: 'ollama',
  baseUrl: 'http://localhost:11434',
  model: 'qwen3:8b'
} as const;

// 支持的模型提供商
export const SUPPORTED_PROVIDERS = [
  { id: 'ollama', name: 'Ollama', description: '本地AI模型服务' },
  { id: 'openai', name: 'OpenAI', description: '云端AI服务' },
  { id: 'custom', name: '自定义', description: '自定义API端点' }
] as const;

// 常用模型预设
export const MODEL_PRESETS = {
  'qwen3-8b': {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'qwen3:8b',
    displayName: 'Qwen3 8B (本地)'
  },
  'llama2': {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'llama2',
    displayName: 'Llama2 (本地)'
  },
  'mistral': {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'mistral',
    displayName: 'Mistral (本地)'
  },
  'gpt-3.5': {
    provider: 'openai',
    baseUrl: 'https://api.openai.com',
    model: 'gpt-3.5-turbo',
    displayName: 'GPT-3.5 Turbo (云端)'
  },
  'gpt-4': {
    provider: 'openai',
    baseUrl: 'https://api.openai.com',
    model: 'gpt-4',
    displayName: 'GPT-4 (云端)'
  }
} as const;

// 应用配置
export const APP_CONFIG = {
  // 本地存储键名
  STORAGE_KEYS: {
    CONVERSATIONS: 'conversations',
    CURRENT_CONVERSATION: 'currentConversationId',
    MODEL_CONFIG: 'modelConfig'
  },
  
  // 默认超时设置
  TIMEOUTS: {
    CONNECTION_TEST: 5000,
    MODEL_REQUEST: 30000,
    STREAM_CHUNK: 10000
  },
  
  // 重试配置
  RETRY: {
    MAX_ATTEMPTS: 3,
    DELAY: 1000
  }
} as const;