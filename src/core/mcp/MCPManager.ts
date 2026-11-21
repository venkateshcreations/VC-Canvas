import {
  MCPServerConfig,
  MCPTool,
  MCPResource,
  MCPPrompt,
  MCPLogMessage,
  MCPToolCallRecord,
  MCPPermissionPolicy,
  MCPConnectionStatus,
} from './types';
import { MCPClient } from './MCPClient';

const STORAGE_KEY_SERVERS = 'canvasforge_mcp_servers';
const STORAGE_KEY_PERMISSIONS = 'canvasforge_mcp_permissions';

export const DEFAULT_SERVERS: MCPServerConfig[] = [
  {
    id: 'builtin_design_tools',
    name: 'CanvasForge Design Engine',
    description: 'Built-in local MCP server for color harmony, WCAG contrast calculation, and token generation',
    transport: 'stdio',
    enabled: true,
    autoConnect: true,
    timeoutMs: 30000,
  },
  {
    id: 'local_sqlite_mcp',
    name: 'Local Design Assets DB',
    description: 'Local STDIO database connector for cached design components and styles',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-sqlite', '--db', './design_assets.db'],
    enabled: false,
    autoConnect: false,
    timeoutMs: 30000,
  },
  {
    id: 'figma_remote_mcp',
    name: 'Remote Design Tokens API',
    description: 'HTTP streamable endpoint for enterprise design systems',
    transport: 'http',
    url: 'https://mcp.canvasforge.local/api/tokens',
    enabled: false,
    autoConnect: false,
    timeoutMs: 30000,
  },
];

export class MCPManager {
  private static instance: MCPManager | null = null;

  public clients: Map<string, MCPClient> = new Map();
  public history: MCPToolCallRecord[] = [];
  public logs: MCPLogMessage[] = [];
  public permissionPolicy: MCPPermissionPolicy = {
    allowAllTools: true, // Zero artificial quotas
    approvedTools: {},
  };

  private logListeners: Set<(log: MCPLogMessage) => void> = new Set();
  private stateChangeListeners: Set<() => void> = new Set();

  public static getInstance(): MCPManager {
    if (!MCPManager.instance) {
      MCPManager.instance = new MCPManager();
    }
    return MCPManager.instance;
  }

  private constructor() {
    this.loadState();
  }

  /**
   * Initialize and connect enabled auto-connect servers
   */
  public async init(): Promise<void> {
    for (const client of this.clients.values()) {
      if (client.config.enabled && client.config.autoConnect) {
        client.connect().catch((e) => {
          console.warn(`Failed auto-connecting MCP server ${client.config.name}:`, e);
        });
      }
    }
  }

  /**
   * Load server configs from storage
   */
  private loadState(): void {
    let configs: MCPServerConfig[] = [];
    try {
      const raw = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(STORAGE_KEY_SERVERS) : null;
      if (raw) {
        configs = JSON.parse(raw);
      }
    } catch {
      // fallback
    }

    if (!configs || configs.length === 0) {
      configs = [...DEFAULT_SERVERS];
    }

    for (const conf of configs) {
      this.registerClient(conf);
    }

    try {
      const rawPerms = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(STORAGE_KEY_PERMISSIONS) : null;
      if (rawPerms) {
        this.permissionPolicy = JSON.parse(rawPerms);
      }
    } catch {}
  }

  /**
   * Persist server configs to storage
   */
  private saveState(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const configs = Array.from(this.clients.values()).map((c) => c.config);
        window.localStorage.setItem(STORAGE_KEY_SERVERS, JSON.stringify(configs));
        window.localStorage.setItem(STORAGE_KEY_PERMISSIONS, JSON.stringify(this.permissionPolicy));
      }
    } catch {}
  }

  private registerClient(config: MCPServerConfig): MCPClient {
    const client = new MCPClient(config, {
      onLog: (log) => {
        this.logs.unshift(log);
        if (this.logs.length > 500) this.logs.pop();
        for (const l of this.logListeners) l(log);
      },
      onStatusChange: () => {
        this.notifyStateChange();
      },
    });

    this.clients.set(config.id, client);
    return client;
  }

  public notifyStateChange() {
    for (const l of this.stateChangeListeners) l();
  }

  public subscribe(listener: () => void): () => void {
    this.stateChangeListeners.add(listener);
    return () => this.stateChangeListeners.delete(listener);
  }

  public onLog(listener: (log: MCPLogMessage) => void): () => void {
    this.logListeners.add(listener);
    return () => this.logListeners.delete(listener);
  }

  /**
   * Add a new server configuration
   */
  public addServer(config: Omit<MCPServerConfig, 'id'>): MCPServerConfig {
    const id = `server_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const fullConfig: MCPServerConfig = { ...config, id };
    const client = this.registerClient(fullConfig);
    this.saveState();
    this.notifyStateChange();

    if (fullConfig.enabled && fullConfig.autoConnect) {
      client.connect();
    }

    return fullConfig;
  }

  /**
   * Update server configuration
   */
  public updateServer(id: string, updates: Partial<MCPServerConfig>): void {
    const client = this.clients.get(id);
    if (!client) return;

    const wasConnected = client.status === 'connected';
    client.config = { ...client.config, ...updates };

    this.saveState();
    this.notifyStateChange();

    if (updates.enabled === false && wasConnected) {
      client.disconnect();
    } else if (updates.enabled === true && client.status === 'disconnected') {
      client.connect();
    }
  }

  /**
   * Remove a server
   */
  public async removeServer(id: string): Promise<void> {
    const client = this.clients.get(id);
    if (client) {
      await client.disconnect();
      this.clients.delete(id);
      this.saveState();
      this.notifyStateChange();
    }
  }

  /**
   * Connect to a specific server
   */
  public async connectServer(id: string): Promise<boolean> {
    const client = this.clients.get(id);
    if (!client) return false;
    const success = await client.connect();
    this.notifyStateChange();
    return success;
  }

  /**
   * Disconnect from a specific server
   */
  public async disconnectServer(id: string): Promise<void> {
    const client = this.clients.get(id);
    if (!client) return;
    await client.disconnect();
    this.notifyStateChange();
  }

  /**
   * Get all servers
   */
  public getServers(): { config: MCPServerConfig; status: MCPConnectionStatus; toolCount: number }[] {
    return Array.from(this.clients.values()).map((c) => ({
      config: c.config,
      status: c.status,
      toolCount: c.tools.length,
    }));
  }

  /**
   * Get all tools aggregated across all connected servers
   */
  public getAllTools(): MCPTool[] {
    const list: MCPTool[] = [];
    for (const client of this.clients.values()) {
      if (client.status === 'connected') {
        list.push(...client.tools);
      }
    }
    return list;
  }

  /**
   * Get all resources across all connected servers
   */
  public getAllResources(): MCPResource[] {
    const list: MCPResource[] = [];
    for (const client of this.clients.values()) {
      if (client.status === 'connected') {
        list.push(...client.resources);
      }
    }
    return list;
  }

  /**
   * Get all prompts across all connected servers
   */
  public getAllPrompts(): MCPPrompt[] {
    const list: MCPPrompt[] = [];
    for (const client of this.clients.values()) {
      if (client.status === 'connected') {
        list.push(...client.prompts);
      }
    }
    return list;
  }

  /**
   * Execute an MCP tool with full execution recording, timeout, and cancellation
   * NO ARTIFICIAL CALL QUOTAS.
   */
  public async executeTool(
    serverId: string,
    toolName: string,
    args: Record<string, any> = {},
    abortSignal?: AbortSignal
  ): Promise<any> {
    const client = this.clients.get(serverId);
    if (!client) {
      throw new Error(`MCP Server with id '${serverId}' not found`);
    }

    // Permission check
    const permKey = `${serverId}:${toolName}`;
    if (!this.permissionPolicy.allowAllTools && !this.permissionPolicy.approvedTools[permKey]) {
      throw new Error(`Permission denied for tool '${toolName}'. User authorization required.`);
    }

    const callRecord: MCPToolCallRecord = {
      id: `call_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      serverId,
      serverName: client.config.name,
      toolName,
      arguments: args,
      timestamp: Date.now(),
      durationMs: 0,
      status: 'running',
    };

    this.history.unshift(callRecord);
    if (this.history.length > 100) this.history.pop();
    this.notifyStateChange();

    const startTime = Date.now();

    try {
      const result = await client.callTool(toolName, args, abortSignal);
      callRecord.durationMs = Date.now() - startTime;
      callRecord.status = 'success';
      callRecord.result = result;
      this.notifyStateChange();
      return result;
    } catch (err: any) {
      callRecord.durationMs = Date.now() - startTime;
      callRecord.status = abortSignal?.aborted ? 'cancelled' : 'error';
      callRecord.error = err?.message || 'Execution failed';
      this.notifyStateChange();
      throw err;
    }
  }

  /**
   * Clear execution history
   */
  public clearHistory(): void {
    this.history = [];
    this.notifyStateChange();
  }

  /**
   * Clear logs
   */
  public clearLogs(): void {
    this.logs = [];
    this.notifyStateChange();
  }
}
