import {
  SceneNode,
  RectangleNode,
  TextNode,
  FrameNode,
  DesignTokenLibrary,
} from '../document/types';
import { InstalledPlugin, PluginUIContext, PluginNotification } from './types';

export class PluginSandbox {
  private plugin: InstalledPlugin;
  private onUIRequest?: (ui: PluginUIContext | null) => void;
  private onNotify?: (notif: PluginNotification) => void;
  private onNodeCreated?: (node: SceneNode) => void;
  private onCommit?: () => void;
  private getSelectedNodes: () => SceneNode[];
  private setSelectedNodes: (ids: string[]) => void;
  private getAllNodes: () => SceneNode[];
  private getTokens: () => DesignTokenLibrary | undefined;

  private uiMessageHandlers: ((msg: any) => void)[] = [];

  constructor(
    plugin: InstalledPlugin,
    handlers: {
      onUIRequest?: (ui: PluginUIContext | null) => void;
      onNotify?: (notif: PluginNotification) => void;
      onNodeCreated?: (node: SceneNode) => void;
      onCommit?: () => void;
      getSelectedNodes: () => SceneNode[];
      setSelectedNodes: (ids: string[]) => void;
      getAllNodes: () => SceneNode[];
      getTokens: () => DesignTokenLibrary | undefined;
    }
  ) {
    this.plugin = plugin;
    this.onUIRequest = handlers.onUIRequest;
    this.onNotify = handlers.onNotify;
    this.onNodeCreated = handlers.onNodeCreated;
    this.onCommit = handlers.onCommit;
    this.getSelectedNodes = handlers.getSelectedNodes;
    this.setSelectedNodes = handlers.setSelectedNodes;
    this.getAllNodes = handlers.getAllNodes;
    this.getTokens = handlers.getTokens;
  }

  /**
   * Run a plugin command in an isolated execution sandbox
   */
  public async executeCommand(commandId: string): Promise<any> {
    if (!this.plugin.enabled) {
      throw new Error(`Plugin '${this.plugin.manifest.name}' is currently disabled.`);
    }

    const permissions = this.plugin.manifest.permissions || [];
    const canReadCanvas = permissions.includes('canvas:read');
    const canWriteCanvas = permissions.includes('canvas:write');
    const canReadTokens = permissions.includes('tokens');

    // Build standard CanvasForge Plugin API object
    const canvasforgeAPI: any = {
      command: commandId,
      manifest: this.plugin.manifest,

      // Page & Selection API
      currentPage: {
        get selection() {
          if (!canReadCanvas) throw new Error('Plugin lacks canvas:read permission');
          return this._getSelected();
        },
        set selection(nodes: SceneNode[]) {
          if (!canWriteCanvas) throw new Error('Plugin lacks canvas:write permission');
          this._setSelected(nodes.map((n) => n.id));
        },
        get children() {
          if (!canReadCanvas) throw new Error('Plugin lacks canvas:read permission');
          return this._getAll();
        },
        appendChild: (node: SceneNode) => {
          if (!canWriteCanvas) throw new Error('Plugin lacks canvas:write permission');
          this.onNodeCreated?.(node);
        },
        _getSelected: () => this.getSelectedNodes(),
        _setSelected: (ids: string[]) => this.setSelectedNodes(ids),
        _getAll: () => this.getAllNodes(),
      },

      // Node Factories
      createRectangle: (opts: Partial<RectangleNode> = {}): RectangleNode => {
        if (!canWriteCanvas) throw new Error('Plugin lacks canvas:write permission');
        const node: RectangleNode = {
          id: `rect_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: opts.name || 'Rectangle',
          type: 'rectangle',
          x: opts.x ?? 100,
          y: opts.y ?? 100,
          width: opts.width ?? 100,
          height: opts.height ?? 100,
          rotation: opts.rotation ?? 0,
          opacity: opts.opacity ?? 1,
          visible: opts.visible ?? true,
          locked: opts.locked ?? false,
          cornerRadius: opts.cornerRadius ?? 0,
          fills: opts.fills ?? [{ id: 'f1', type: 'solid', color: '#3b82f6', opacity: 1, visible: true }],
          strokes: opts.strokes ?? [],
          effects: opts.effects ?? [],
        };
        this.onNodeCreated?.(node);
        return node;
      },

      createText: (opts: Partial<TextNode> = {}): TextNode => {
        if (!canWriteCanvas) throw new Error('Plugin lacks canvas:write permission');
        const text = opts.text || 'Text Layer';
        const node: TextNode = {
          id: `txt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: opts.name || text,
          type: 'text',
          x: opts.x ?? 100,
          y: opts.y ?? 100,
          width: opts.width ?? Math.max(80, text.length * 10),
          height: opts.height ?? 24,
          rotation: opts.rotation ?? 0,
          opacity: opts.opacity ?? 1,
          visible: opts.visible ?? true,
          locked: opts.locked ?? false,
          text,
          fontSize: opts.fontSize ?? 16,
          fontFamily: opts.fontFamily ?? 'Inter',
          fontWeight: opts.fontWeight ?? 400,
          textAlign: opts.textAlign ?? 'left',
          letterSpacing: opts.letterSpacing ?? 0,
          lineHeight: opts.lineHeight ?? 1.2,
          fills: opts.fills ?? [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
          strokes: opts.strokes ?? [],
          effects: opts.effects ?? [],
        };
        this.onNodeCreated?.(node);
        return node;
      },

      createFrame: (opts: Partial<FrameNode> = {}): FrameNode => {
        if (!canWriteCanvas) throw new Error('Plugin lacks canvas:write permission');
        const node: FrameNode = {
          id: `frame_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: opts.name || 'Frame',
          type: 'frame',
          x: opts.x ?? 100,
          y: opts.y ?? 100,
          width: opts.width ?? 300,
          height: opts.height ?? 200,
          rotation: opts.rotation ?? 0,
          opacity: opts.opacity ?? 1,
          visible: opts.visible ?? true,
          locked: opts.locked ?? false,
          backgroundColor: opts.backgroundColor ?? '#1e293b',
          clipContent: opts.clipContent ?? true,
          children: opts.children ?? [],
          fills: opts.fills ?? [],
          strokes: opts.strokes ?? [],
          effects: opts.effects ?? [],
        };
        this.onNodeCreated?.(node);
        return node;
      },

      // Notifications
      notify: (message: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
        this.onNotify?.({
          id: `notif_${Date.now()}`,
          message,
          type,
          timestamp: Date.now(),
        });
      },

      // Tokens API
      tokens: {
        getTokens: () => {
          if (!canReadTokens) throw new Error('Plugin lacks tokens permission');
          return this.getTokens();
        },
      },

      // UI Lifecycle API
      showUI: (html: string, options: { width?: number; height?: number } = {}) => {
        this.onUIRequest?.({
          pluginId: this.plugin.manifest.id,
          pluginName: this.plugin.manifest.name,
          html,
          width: options.width || 320,
          height: options.height || 420,
        });
      },

      closePlugin: () => {
        this.onUIRequest?.(null);
      },

      ui: {
        postMessage: (msg: any) => {
          for (const h of this.uiMessageHandlers) h(msg);
        },
        onMessage: (callback: (msg: any) => void) => {
          this.uiMessageHandlers.push(callback);
        },
      },

      commit: () => {
        this.onCommit?.();
      },
    };

    // Construct isolated function scope
    try {
      const runner = new Function(
        'canvasforge',
        `"use strict";
        try {
          ${this.plugin.manifest.main}
        } catch (err) {
          throw err;
        }`
      );
      const res = runner(canvasforgeAPI);
      return res;
    } catch (err: any) {
      console.error(`Error executing plugin ${this.plugin.manifest.name}:`, err);
      throw err;
    }
  }

  public deliverUIMessage(message: any): void {
    for (const h of this.uiMessageHandlers) {
      try {
        h(message);
      } catch (e) {
        console.error('Error in plugin UI message handler:', e);
      }
    }
  }
}
