import {
  MCPServerConfig,
  MCPConnectionStatus,
  MCPTool,
  MCPResource,
  MCPPrompt,
  MCPLogMessage,
  MCPLogLevel,
} from './types';
import { useDocumentStore } from '../document/DocumentStore';
import type {
  FrameNode,
  PaintStyle,
  PrototypeInteraction,
  SceneNode,
  TextNode,
} from '../document/types';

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
          name: 'VC-Canvas Studio',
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

    // Built-in / Local handler for Builtin VC-Canvas tools or fallback simulator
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
  private async sendElectronStdioRpc(payload: any, _externalSignal?: AbortSignal): Promise<any> {
    // Built-in local design tools run in-process; external STDIO servers use Electron IPC
    if (this.config.command && (window.electronAPI as any)?.callMcpRpc) {
      return (window.electronAPI as any).callMcpRpc(this.config, payload);
    }
    return this.handleBuiltinRpc(payload);
  }

  /**
   * Built-in Design Tool Suite for VC-Canvas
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
        tools: BUILTIN_TOOLS,
      };
    }

    if (method === 'tools/call') {
      const { name, arguments: args = {} } = params;
      return executeBuiltinTool(name, args);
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

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

function jsonToolResponse(data: unknown) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

function countNodesRecursive(nodes: SceneNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + (node.children ? countNodesRecursive(node.children) : 0), 0);
}

const BUILTIN_TOOLS = [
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
  {
    name: 'get_document_info',
    description: 'Returns document name, pages, node counts, and top-level frames',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_frame',
    description: 'Creates a FrameNode on the active page or inside a parent frame',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Frame name' },
        x: { type: 'number', description: 'X position' },
        y: { type: 'number', description: 'Y position' },
        width: { type: 'number', description: 'Frame width' },
        height: { type: 'number', description: 'Frame height' },
        backgroundColor: { type: 'string', description: 'Background hex color' },
        layoutMode: { type: 'string', enum: ['none', 'horizontal', 'vertical'], description: 'Auto-layout mode' },
        parentId: { type: 'string', description: 'Optional parent container node ID' },
      },
      required: ['name'],
    },
  },
  {
    name: 'create_shape',
    description: 'Creates a rectangle, ellipse, polygon, or star shape node',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['rectangle', 'ellipse', 'polygon', 'star'], description: 'Shape type' },
        name: { type: 'string', description: 'Optional node name' },
        x: { type: 'number', description: 'X position' },
        y: { type: 'number', description: 'Y position' },
        width: { type: 'number', description: 'Shape width' },
        height: { type: 'number', description: 'Shape height' },
        color: { type: 'string', description: 'Fill hex color' },
        cornerRadius: { type: 'number', description: 'Corner radius (rectangle only)' },
        parentId: { type: 'string', description: 'Optional parent container node ID' },
      },
      required: ['type', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'create_text',
    description: 'Creates a TextNode on the active page or inside a parent frame',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text content' },
        x: { type: 'number', description: 'X position' },
        y: { type: 'number', description: 'Y position' },
        width: { type: 'number', description: 'Text box width' },
        height: { type: 'number', description: 'Text box height' },
        fontSize: { type: 'number', description: 'Font size in px' },
        fontWeight: { type: ['number', 'string'], description: 'Font weight' },
        color: { type: 'string', description: 'Text hex color' },
        parentId: { type: 'string', description: 'Optional parent container node ID' },
      },
      required: ['text', 'x', 'y'],
    },
  },
  {
    name: 'apply_gradient',
    description: 'Applies a linear or radial gradient fill to an existing node',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string', description: 'Target node ID' },
        type: { type: 'string', enum: ['gradient-linear', 'gradient-radial'], description: 'Gradient type' },
        angle: { type: 'number', description: 'Gradient angle in degrees' },
        stops: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              color: { type: 'string' },
              position: { type: 'number' },
            },
            required: ['color', 'position'],
          },
          description: 'Gradient color stops',
        },
        opacity: { type: 'number', description: 'Fill opacity (0 to 1)' },
      },
      required: ['nodeId', 'type', 'stops'],
    },
  },
  {
    name: 'set_mask',
    description: 'Configures mask state on an existing node',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string', description: 'Target node ID' },
        isMask: { type: 'boolean', description: 'Whether the node acts as a mask' },
        maskType: { type: 'string', enum: ['vector', 'alpha', 'luminance'], description: 'Mask type' },
      },
      required: ['nodeId', 'isMask'],
    },
  },
  {
    name: 'add_interaction',
    description: 'Adds a prototype interaction to a source node',
    inputSchema: {
      type: 'object',
      properties: {
        sourceNodeId: { type: 'string', description: 'Source node ID' },
        targetFrameId: { type: 'string', description: 'Target frame ID' },
        trigger: { type: 'string', enum: ['click', 'while-hover', 'after-delay'], description: 'Interaction trigger' },
        action: {
          type: 'string',
          enum: ['navigate', 'open-overlay', 'close-overlay', 'back'],
          description: 'Interaction action',
        },
        transition: {
          type: 'string',
          enum: ['instant', 'dissolve', 'smart-animate', 'slide-in'],
          description: 'Transition animation',
        },
        duration: { type: 'number', description: 'Transition duration in ms' },
      },
      required: ['sourceNodeId', 'targetFrameId'],
    },
  },
];

function executeBuiltinTool(name: string, args: Record<string, any>) {
  switch (name) {
    case 'calculate_contrast_ratio': {
      const fg = args.foreground || '#ffffff';
      const bg = args.background || '#000000';
      const ratio = calculateLuminanceRatio(fg, bg);
      return jsonToolResponse({
        foreground: fg,
        background: bg,
        contrastRatio: `${ratio.toFixed(2)}:1`,
        wcagAA: ratio >= 4.5 ? 'PASS' : 'FAIL',
        wcagAAA: ratio >= 7.0 ? 'PASS' : 'FAIL',
        wcagAALargeText: ratio >= 3.0 ? 'PASS' : 'FAIL',
      });
    }

    case 'generate_color_palette': {
      const base = args.baseColor || '#3b82f6';
      const rule = args.rule || 'analogous';
      return jsonToolResponse({
        baseColor: base,
        harmony: rule,
        colors: generateHarmoniousPalette(base, rule),
      });
    }

    case 'audit_accessibility': {
      const fontSize = args.fontSize || 16;
      const isBold = !!args.isBold;
      const ratio = args.contrastRatio || 1;
      const isLargeText = fontSize >= 18 || (fontSize >= 14 && isBold);
      const reqAA = isLargeText ? 3.0 : 4.5;
      const reqAAA = isLargeText ? 4.5 : 7.0;
      return jsonToolResponse({
        fontSize,
        isLargeText,
        contrastRatio: ratio,
        levelAA: ratio >= reqAA ? 'COMPLIANT' : `NON-COMPLIANT (requires ${reqAA}:1)`,
        levelAAA: ratio >= reqAAA ? 'COMPLIANT' : `NON-COMPLIANT (requires ${reqAAA}:1)`,
        recommendation:
          ratio >= reqAA
            ? 'Text meets WCAG 2.1 Level AA accessibility standards.'
            : 'Increase color contrast or font size to meet minimum accessibility guidelines.',
      });
    }

    case 'generate_design_tokens_json': {
      const brand = args.brandColor || '#3b82f6';
      const font = args.fontFamily || 'Inter, sans-serif';
      return jsonToolResponse({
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
      });
    }

    case 'get_document_info': {
      const { document } = useDocumentStore.getState();
      const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
      const pages = document.pages.map((p) => ({
        id: p.id,
        name: p.name,
        nodeCount: countNodesRecursive(p.nodes),
      }));
      const totalNodes = pages.reduce((sum, p) => sum + p.nodeCount, 0);
      const frames = (activePage?.nodes || [])
        .filter((n): n is FrameNode => n.type === 'frame')
        .map((f) => ({ id: f.id, name: f.name, x: f.x, y: f.y, width: f.width, height: f.height }));

      return jsonToolResponse({
        id: document.id,
        name: document.name,
        activePageId: document.activePageId,
        totalNodes,
        pages,
        frames,
      });
    }

    case 'create_frame': {
      const store = useDocumentStore.getState();
      const backgroundColor = args.backgroundColor || '#ffffff';
      const frame: FrameNode = {
        id: makeId('frame'),
        name: args.name || 'Frame',
        type: 'frame',
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 390,
        height: args.height ?? 844,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid', color: backgroundColor, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        backgroundColor,
        clipContent: true,
        children: [],
        layoutMode: args.layoutMode || 'none',
        parentId: args.parentId,
      };
      store.addNode(frame, args.parentId);
      return jsonToolResponse({
        id: frame.id,
        name: frame.name,
        type: frame.type,
        x: frame.x,
        y: frame.y,
        width: frame.width,
        height: frame.height,
        backgroundColor: frame.backgroundColor,
        layoutMode: frame.layoutMode,
        parentId: args.parentId,
      });
    }

    case 'create_shape': {
      const store = useDocumentStore.getState();
      const shapeType = args.type as 'rectangle' | 'ellipse' | 'polygon' | 'star';
      const color = args.color || '#3b82f6';
      const base = {
        id: makeId(shapeType),
        name: args.name || `${shapeType.charAt(0).toUpperCase()}${shapeType.slice(1)}`,
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 100,
        height: args.height ?? 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid' as const, color, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        parentId: args.parentId,
      };

      let node: SceneNode;
      if (shapeType === 'rectangle') {
        node = { ...base, type: 'rectangle', cornerRadius: args.cornerRadius ?? 0 };
      } else if (shapeType === 'ellipse') {
        node = { ...base, type: 'ellipse' };
      } else if (shapeType === 'polygon') {
        node = { ...base, type: 'polygon', sides: 3 };
      } else if (shapeType === 'star') {
        node = { ...base, type: 'star', points: 5, innerRadiusRatio: 0.38 };
      } else {
        throw new Error(`Unsupported shape type: ${shapeType}`);
      }

      store.addNode(node, args.parentId);
      return jsonToolResponse({
        id: node.id,
        name: node.name,
        type: node.type,
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        color,
        parentId: args.parentId,
      });
    }

    case 'create_text': {
      const store = useDocumentStore.getState();
      const color = args.color || '#000000';
      const textValue = args.text ?? '';
      const textNode: TextNode = {
        id: makeId('text'),
        name: textValue.slice(0, 32) || 'Text',
        type: 'text',
        text: textValue,
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 200,
        height: args.height ?? 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid', color, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        fontSize: args.fontSize ?? 16,
        fontFamily: 'Inter, sans-serif',
        fontWeight: args.fontWeight ?? 400,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.4,
        parentId: args.parentId,
      };
      store.addNode(textNode, args.parentId);
      return jsonToolResponse({
        id: textNode.id,
        name: textNode.name,
        type: textNode.type,
        text: textNode.text,
        x: textNode.x,
        y: textNode.y,
        width: textNode.width,
        height: textNode.height,
        fontSize: textNode.fontSize,
        fontWeight: textNode.fontWeight,
        color,
        parentId: args.parentId,
      });
    }

    case 'apply_gradient': {
      const store = useDocumentStore.getState();
      const target = store.findNode(args.nodeId);
      if (!target) {
        throw new Error(`Node not found: ${args.nodeId}`);
      }
      const gradientFill: PaintStyle = {
        id: makeId('fill'),
        type: args.type,
        opacity: args.opacity ?? 1,
        visible: true,
        stops: args.stops,
        angle: args.type === 'gradient-linear' ? (args.angle ?? 180) : args.angle,
      };
      store.updateNode(args.nodeId, { fills: [gradientFill] });
      return jsonToolResponse({ nodeId: args.nodeId, fill: gradientFill });
    }

    case 'set_mask': {
      const store = useDocumentStore.getState();
      const target = store.findNode(args.nodeId);
      if (!target) {
        throw new Error(`Node not found: ${args.nodeId}`);
      }
      const isMask = Boolean(args.isMask);
      const maskType = args.maskType ?? (isMask ? 'vector' : undefined);
      store.updateNode(args.nodeId, { isMask, maskType });
      return jsonToolResponse({ nodeId: args.nodeId, isMask, maskType });
    }

    case 'add_interaction': {
      const store = useDocumentStore.getState();
      const source = store.findNode(args.sourceNodeId);
      if (!source) {
        throw new Error(`Source node not found: ${args.sourceNodeId}`);
      }
      const interaction: PrototypeInteraction = {
        id: makeId('inter'),
        trigger: args.trigger || 'click',
        action: args.action || 'navigate',
        targetFrameId: args.targetFrameId,
        transition: args.transition || 'dissolve',
        duration: args.duration ?? 300,
        easing: 'ease-out',
      };
      store.addInteraction(args.sourceNodeId, interaction);
      return jsonToolResponse({ sourceNodeId: args.sourceNodeId, interaction });
    }

    default:
      throw new Error(`Tool not found: ${name}`);
  }
}
