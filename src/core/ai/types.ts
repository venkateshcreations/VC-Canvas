import { SceneNode, PaintStyle, StrokeStyle, DesignTokenLibrary } from '../document/types';

export type AIProviderType =
  | 'builtin'
  | 'ollama'
  | 'lmstudio'
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'custom_api';

export interface AIProviderConfig {
  provider: AIProviderType;
  endpoint?: string;
  apiKey?: string;
  model?: string;
  temperature?: number;
}

export interface AIProviderPreset {
  id: AIProviderType;
  label: string;
  category: 'local' | 'cloud' | 'custom';
  description: string;
  defaultEndpoint: string;
  defaultModel: string;
  recommendedModels: string[];
  requiresApiKey: boolean;
  placeholderKey?: string;
}

export interface AIConnectionTestResult {
  ok: boolean;
  message: string;
  models?: string[];
}

export const AI_PROVIDER_PRESETS: Record<AIProviderType, AIProviderPreset> = {
  builtin: {
    id: 'builtin',
    label: 'Built-in Offline Engine (Local, Zero-Config)',
    category: 'local',
    description: 'Deterministic design engine running 100% locally with zero network access.',
    defaultEndpoint: '',
    defaultModel: '',
    recommendedModels: [],
    requiresApiKey: false,
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama (Local)',
    category: 'local',
    description: 'Connect to local Ollama models via OpenAI-compatible API.',
    defaultEndpoint: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    recommendedModels: ['llama3.2', 'qwen2.5-coder', 'mistral', 'deepseek-r1'],
    requiresApiKey: false,
  },
  lmstudio: {
    id: 'lmstudio',
    label: 'LM Studio (Local)',
    category: 'local',
    description: 'Connect to LM Studio local inference server.',
    defaultEndpoint: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    recommendedModels: ['local-model'],
    requiresApiKey: false,
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    category: 'cloud',
    description: 'OpenAI GPT models via api.openai.com.',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    recommendedModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    requiresApiKey: true,
    placeholderKey: 'sk-...',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    category: 'cloud',
    description: 'Anthropic Claude models via Messages API.',
    defaultEndpoint: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    recommendedModels: ['claude-sonnet-4-5', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    requiresApiKey: true,
    placeholderKey: 'sk-ant-...',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    category: 'cloud',
    description: 'Google Gemini models via OpenAI-compatible endpoint.',
    defaultEndpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    defaultModel: 'gemini-2.5-flash',
    recommendedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    requiresApiKey: true,
    placeholderKey: 'AIza...',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    category: 'cloud',
    description: 'Unified gateway to 100+ cloud & open-weights models.',
    defaultEndpoint: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    recommendedModels: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o-mini', 'google/gemini-2.5-flash'],
    requiresApiKey: true,
    placeholderKey: 'sk-or-...',
  },
  custom_api: {
    id: 'custom_api',
    label: 'Custom OpenAI / Anthropic Compatible Endpoint',
    category: 'custom',
    description: 'Any custom self-hosted or enterprise LLM gateway.',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o',
    recommendedModels: [],
    requiresApiKey: true,
    placeholderKey: 'sk-...',
  },
};

export type AIDesignIntent =
  | 'generate-ui'
  | 'generate-wireframe'
  | 'improve-layout'
  | 'generate-palette'
  | 'generate-design-system'
  | 'audit-design'
  | 'edit-selection';

export interface AIDesignAuditResult {
  score: number; // 0 to 100
  passedChecks: number;
  totalChecks: number;
  issues: {
    severity: 'info' | 'warning' | 'error';
    category: 'contrast' | 'typography' | 'spacing' | 'layout' | 'naming';
    message: string;
    nodeId?: string;
    suggestion?: string;
  }[];
  summary: string;
}

export interface AIGenerationResult {
  intent: AIDesignIntent;
  prompt: string;
  generatedNodes: SceneNode[];
  palette?: { name: string; hex: string }[];
  audit?: AIDesignAuditResult;
  tokens?: Partial<DesignTokenLibrary>;
  description: string;
}
