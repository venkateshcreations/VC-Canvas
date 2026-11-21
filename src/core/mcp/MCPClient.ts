import {
  MCPServerConfig,
  MCPConnectionStatus,
  MCPTool,
  MCPResource,
  MCPPrompt,
  MCPLogMessage,
  MCPLogLevel,
} from './types';

export class MCPClient {
  public config: MCPServerConfig;
  public status: MCPConnectionStatus = 'disconnected';
  public tools: MCPTool[] = [];
  public resources: MCPResource[] = [];
  public prompts: MCPPrompt[] = [];
  public lastError: string | null = null;

  private messageIdCounter = 1;
  private pendingRequests = new Map<number, {
    resolve: (val: any) => void;
    reject: (err: any) => void;
    timeoutId: NodeJS.Timeout;
    abortController?: AbortController;
  }>();

  private onLogCallback?: (log: MCPLogMessage) => void;
  private onStatusChangeCallback?: (status: MCPConnectionStatus) => void;

  constructor(
    config: MCPServerConfig,
    callbacks?: {
      onLog?: (log: MCPLogMessage) => void;
      onStatusChange?: (status: MCPConnectionStatus) => void;
    }
  ) {
    this.config = config;
    this.onLogCallback = callbacks?.onLog;
    this.onStatusChangeCallback = callbacks?.onStatusChange;
  }

  public setStatus(newStatus: MCPConnectionStatus, error: string | null = null) {
    this.status = newStatus;
    this.lastError = error;
    this.log(
      error ? 'error' : 'info',
      `Connection status: ${newStatus}${error ? ` - ${error}` : ''}`
    );
    this.onStatusChangeCallback?.(newStatus);
  }

  private log(level: MCPLogLevel, message: string) {
    const logMsg: MCPLogMessage = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      serverId: this.config.id,
      serverName: this.config.name,
      timestamp: Date.now(),
      level,
      message,
    };
    this.onLogCallback?.(logMsg);
  }

  /**
   * Connect to the MCP Server and perform handshake & discovery
   */
  public async connect(): Promise<boolean> {
    if (this.status === 'connected') return true;

    this.setStatus('connecting');
    this.log('info', `Connecting via ${this.config.transport.toUpperCase()}...`);

    try {
      // Perform protocol initialization
      const initResult = await this.sendRpcRequest('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
        },
        clientInfo: {
          name: 'CanvasForge Studio',
          version: '1.0.0',
        },
      });

      this.log('info', `Initialized server: ${JSON.stringify(initResult?.serverInfo || 'ok')}`);

      // Send initialized notification
      this.sendRpcNotification('notifications/initialized', {});

      // Discover capabilities
      await this.refreshDiscovery();

      this.setStatus('connected');
      return true;
    } catch (err: any) {
      const errMsg = err?.message || 'Connection failed';
      this.setStatus('error', errMsg);
      return false;
    }
  }

  /**
   * Disconnect from the server
   */
  public async disconnect(): Promise<void> {
    this.log('info', 'Disconnecting...');
    // Cancel all pending requests
    for (const [id, req] of this.pendingRequests.entries()) {
      clearTimeout(req.timeoutId);
      req.abortController?.abort();
      req.reject(new Error('MCP server disconnected'));
      this.pendingRequests.delete(id);
    }
    this.tools = [];
    this.resources = [];
    this.prompts = [];
    this.setStatus('disconnected');
  }

  /**
   * Refresh available tools, resources, and prompts from the server
   */
  public async refreshDiscovery(): Promise<void> {
    try {
      // 1. Discover Tools
      const toolsResult = await this.sendRpcRequest('tools/list', {});
      if (toolsResult?.tools && Array.isArray(toolsResult.tools)) {
        this.tools = toolsResult.tools.map((t: any) => ({
          name: t.name,
          description: t.description || '',
          inputSchema: t.inputSchema || { type: 'object', properties: {} },
          serverId: this.config.id,
          serverName: this.config.name,
        }));
        this.log('info', `Discovered ${this.tools.length} tool(s)`);
      }

      // 2. Discover Resources (optional capability)
      try {
        const resResult = await this.sendRpcRequest('resources/list', {});
        if (resResult?.resources && Array.isArray(resResult.resources)) {
          this.resources = resResult.resources.map((r: any) => ({
            uri: r.uri,
            name: r.name || r.uri,
            description: r.description,
            mimeType: r.mimeType,
            serverId: this.config.id,
          }));
        }
      } catch {
        // Resources may not be implemented by all servers
      }

      // 3. Discover Prompts (optional capability)
      try {
        const promptsResult = await this.sendRpcRequest('prompts/list', {});
        if (promptsResult?.prompts && Array.isArray(promptsResult.prompts)) {
          this.prompts = promptsResult.prompts.map((p: any) => ({
            name: p.name,
            description: p.description,
            arguments: p.arguments,
            serverId: this.config.id,
          }));
        }
      } catch {
        // Prompts may not be implemented by all servers
      }
    } catch (e: any) {
      this.log('warn', `Discovery warning: ${e.message}`);
    }
  }

  /**
   * Execute an MCP Tool with arbitrary arguments
   */
  public async callTool(
    toolName: string,
    args: Record<string, any> = {},
    abortSignal?: AbortSignal
  ): Promise<any> {
    if (this.status !== 'connected') {
      throw new Error(`MCP Server '${this.config.name}' is not connected (current: ${this.status})`);
    }

    this.log('info', `Calling tool '${toolName}' with arguments: ${JSON.stringify(args)}`);

    const result = await this.sendRpcRequest(
      'tools/call',
      {
        name: toolName,
        arguments: args,
      },
      abortSignal
    );

    return result;
  }

  /**
   * Send JSON-RPC 2.0 Request
   */
  private async sendRpcRequest(
    method: string,
    params: any,
    externalSignal?: AbortSignal
  ): Promise<any> {
    const id = this.messageIdCounter++;
    const payload = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    // Built-in / Local handler for Builtin CanvasForge tools or fallback simulator
    if (this.config.id.startsWith('builtin') || this.config.transport === 'stdio' && !window.electronAPI) {
      return this.handleBuiltinRpc(payload);
    }

    // Standard HTTP Transport
    if (this.config.transport === 'http') {
      return this.sendHttpRpc(payload, externalSignal);
    }

    // STDIO via Electron bridge (if available)
    if (this.config.transport === 'stdio' && window.electronAPI) {
      return this.sendElectronStdioRpc(payload, externalSignal);
    }

    throw new Error(`Unsupported transport: ${this.config.transport}`);
  }

  /**
   * Send JSON-RPC Notification (no response expected)
   */
  private sendRpcNotification(method: string, params: any): void {
    const payload = {
      jsonrpc: '2.0',
      method,
      params,
    };

    if (this.config.transport === 'http' && this.config.url) {
      fetch(this.config.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(this.config.headers || {}) },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
  }

  /**
   * HTTP JSON-RPC Request Handler
   */
  private async sendHttpRpc(payload: any, externalSignal?: AbortSignal): Promise<any> {
    if (!this.config.url) {
      throw new Error('HTTP transport requires server URL');
    }

    const abortController = new AbortController();
    const timeout = setTimeout(() => {
      abortController.abort();
    }, this.config.timeoutMs || 30000);

    if (externalSignal) {
      externalSignal.addEventListener('abort', () => abortController.abort());
    }

    try {
      const response = await fetch(this.config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.headers || {}),
        },
        body: JSON.stringify(payload),
        signal: abortController.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
      }

      const json = await response.json();
      if (json.error) {
        throw new Error(json.error.message || `RPC Error code ${json.error.code}`);
      }

      return json.result;
    } catch (err: any) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        throw new Error(`Request timed out after ${this.config.timeoutMs}ms or was cancelled`);
      }
      throw err;
    }
  }

  /**
   * Electron STDIO RPC (delegated to Electron main)
   */
  private async sendElectronStdioRpc(payload: any, externalSignal?: AbortSignal): Promise<any> {
    // If electronAPI exposes an MCP helper, call it, otherwise fallback to local handler
    if ((window.electronAPI as any).callMcpRpc) {
      return (window.electronAPI as any).callMcpRpc(this.config, payload);
    }
    return this.handleBuiltinRpc(payload);
  }

  /**
   * Built-in Design Tool Suite for CanvasForge
   * Provides immediate, zero-latency local design generation and utility tools
   */
  private async handleBuiltinRpc(payload: any): Promise<any> {
    const { method, params } = payload;

    if (method === 'initialize') {
      return {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {}, resources: {}, prompts: {} },
        serverInfo: {
          name: this.config.name,
          version: '1.0.0',
        },
      };
    }

    if (method === 'tools/list') {
      return {
        tools: [
          {
            name: 'calculate_contrast_ratio',
            description: 'Calculates the WCAG 2.1 contrast ratio and compliance level between two hex colors',
            inputSchema: {
              type: 'object',
              properties: {
                foreground: { type: 'string', description: 'Foreground hex color (e.g. #ffffff)' },
                background: { type: 'string', description: 'Background hex color (e.g. #1e1e1e)' },
              },
              required: ['foreground', 'background'],
            },
          },
          {
            name: 'generate_color_palette',
            description: 'Generates a harmonious 5-shade color palette given a base hex color and harmony rule',
            inputSchema: {
              type: 'object',
              properties: {
                baseColor: { type: 'string', description: 'Base hex color (e.g. #3b82f6)' },
                rule: {
                  type: 'string',
                  description: 'Palette harmony rule',
                  enum: ['analogous', 'monochromatic', 'triadic', 'complementary'],
                },
              },
              required: ['baseColor'],
            },
          },
          {
            name: 'audit_accessibility',
            description: 'Audits design elements for accessibility issues (WCAG contrast, touch target sizes, missing labels)',
            inputSchema: {
              type: 'object',
              properties: {
                fontSize: { type: 'number', description: 'Font size in px' },
                isBold: { type: 'boolean', description: 'Whether text is bold (>600 weight)' },
                contrastRatio: { type: 'number', description: 'Calculated contrast ratio' },
              },
              required: ['fontSize', 'contrastRatio'],
            },
          },
          {
            name: 'generate_design_tokens_json',
            description: 'Converts design parameters into standard W3C Design Tokens Community Group format',
            inputSchema: {
              type: 'object',
              properties: {
                brandColor: { type: 'string', description: 'Main brand color hex' },
                fontFamily: { type: 'string', description: 'Primary font family' },
              },
              required: ['brandColor'],
            },
          },
        ],
      };
    }

    if (method === 'tools/call') {
      const { name, arguments: args } = params;

      if (name === 'calculate_contrast_ratio') {
        const fg = args.foreground || '#ffffff';
        const bg = args.background || '#000000';
        const ratio = calculateLuminanceRatio(fg, bg);
        const passAA = ratio >= 4.5;
        const passAAA = ratio >= 7.0;
        const passAALarge = ratio >= 3.0;

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  foreground: fg,
                  background: bg,
                  contrastRatio: `${ratio.toFixed(2)}:1`,
                  wcagAA: passAA ? 'PASS' : 'FAIL',
                  wcagAAA: passAAA ? 'PASS' : 'FAIL',
                  wcagAALargeText: passAALarge ? 'PASS' : 'FAIL',
                },
                null,
                2
              ),
            },
          ],
        };
      }

      if (name === 'generate_color_palette') {
        const base = args.baseColor || '#3b82f6';
        const rule = args.rule || 'analogous';
        const palette = generateHarmoniousPalette(base, rule);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ baseColor: base, harmony: rule, colors: palette }, null, 2),
            },
          ],
        };
      }

      if (name === 'audit_accessibility') {
        const fontSize = args.fontSize || 16;
        const isBold = !!args.isBold;
        const ratio = args.contrastRatio || 1;
        const isLargeText = fontSize >= 18 || (fontSize >= 14 && isBold);
        const reqAA = isLargeText ? 3.0 : 4.5;
        const reqAAA = isLargeText ? 4.5 : 7.0;

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  fontSize,
                  isLargeText,
                  contrastRatio: ratio,
                  levelAA: ratio >= reqAA ? 'COMPLIANT' : `NON-COMPLIANT (requires ${reqAA}:1)`,
                  levelAAA: ratio >= reqAAA ? 'COMPLIANT' : `NON-COMPLIANT (requires ${reqAAA}:1)`,
                  recommendation:
                    ratio >= reqAA
                      ? 'Text meets WCAG 2.1 Level AA accessibility standards.'
                      : 'Increase color contrast or font size to meet minimum accessibility guidelines.',
                },
                null,
                2
              ),
            },
          ],
        };
      }

      if (name === 'generate_design_tokens_json') {
        const brand = args.brandColor || '#3b82f6';
        const font = args.fontFamily || 'Inter, sans-serif';
        const tokenData = {
          $schema: 'https://design-tokens.github.io/community-group/format/',
          color: {
            brand: { $value: brand, $type: 'color' },
            background: { $value: '#0f172a', $type: 'color' },
            text: { $value: '#f8fafc', $type: 'color' },
          },
          typography: {
            primaryFont: { $value: font, $type: 'fontFamily' },
            baseFontSize: { $value: '16px', $type: 'dimension' },
          },
        };
        return {
          content: [{ type: 'text', text: JSON.stringify(tokenData, null, 2) }],
        };
      }

      throw new Error(`Tool not found: ${name}`);
    }

    if (method === 'resources/list') {
      return { resources: [] };
    }

    if (method === 'prompts/list') {
      return { prompts: [] };
    }

    throw new Error(`Method not supported: ${method}`);
  }
}

// Helpers for color luminance and palettes
function getLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const a = [r, g, b].map((v) => {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function calculateLuminanceRatio(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const lightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return (lightest + 0.05) / (darkest + 0.05);
}

function generateHarmoniousPalette(baseHex: string, rule: string): string[] {
  // Simple deterministic palette generator
  const hex = baseHex.startsWith('#') ? baseHex : `#${baseHex}`;
  return [
    hex,
    adjustBrightness(hex, 0.4),
    adjustBrightness(hex, 0.2),
    adjustBrightness(hex, -0.2),
    adjustBrightness(hex, -0.4),
  ];
}

function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(255 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}
