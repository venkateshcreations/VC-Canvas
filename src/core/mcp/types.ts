export type MCPTransportType = 'stdio' | 'http';

export type MCPConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface MCPServerConfig {
  id: string;
  name: string;
  description?: string;
  transport: MCPTransportType;
  // STDIO options
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  cwd?: string;
  // HTTP options
  url?: string;
  headers?: Record<string, string>;
  // Flags & Options
  enabled: boolean;
  autoConnect: boolean;
  timeoutMs: number; // default: 30000
}

export interface MCPToolInputProperty {
  type: string;
  description?: string;
  enum?: string[];
  default?: any;
}

export interface MCPToolInputSchema {
  type: 'object';
  properties?: Record<string, MCPToolInputProperty>;
  required?: string[];
}

export interface MCPTool {
  name: string;
  description?: string;
  inputSchema: MCPToolInputSchema;
  serverId: string;
  serverName: string;
}

export interface MCPResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
  serverId: string;
}

export interface MCPPromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

export interface MCPPrompt {
  name: string;
  description?: string;
  arguments?: MCPPromptArgument[];
  serverId: string;
}

export type MCPLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface MCPLogMessage {
  id: string;
  serverId: string;
  serverName: string;
  timestamp: number;
  level: MCPLogLevel;
  message: string;
}

export type MCPExecutionStatus = 'running' | 'success' | 'error' | 'cancelled';

export interface MCPToolCallRecord {
  id: string;
  serverId: string;
  serverName: string;
  toolName: string;
  arguments: Record<string, any>;
  timestamp: number;
  durationMs: number;
  status: MCPExecutionStatus;
  result?: any;
  error?: string;
}

export interface MCPPermissionPolicy {
  allowAllTools: boolean;
  approvedTools: Record<string, boolean>; // key: `${serverId}:${toolName}`
}
