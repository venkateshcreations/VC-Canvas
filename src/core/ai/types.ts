import { SceneNode, PaintStyle, StrokeStyle, DesignTokenLibrary } from '../document/types';

export type AIProviderType = 'builtin' | 'custom_api';

export interface AIProviderConfig {
  provider: AIProviderType;
  endpoint?: string;
  apiKey?: string;
  model?: string;
  temperature?: number;
}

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
