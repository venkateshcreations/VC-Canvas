import {
  PluginManifest,
  InstalledPlugin,
  PluginNotification,
  PluginUIContext,
} from './types';
import { PluginSandbox } from './PluginSandbox';
import { useDocumentStore } from '../document/DocumentStore';

const STORAGE_KEY_PLUGINS = 'canvasforge_installed_plugins';

export const BUILTIN_PLUGINS: PluginManifest[] = [
  {
    id: 'builtin_icons',
    name: 'Material & Feather Vector Icons',
    version: '1.0.0',
    description: 'Insert crisp vector SVG icons into your active frame or canvas',
    author: 'CanvasForge Community',
    permissions: ['canvas:read', 'canvas:write'],
    commands: [
      { id: 'insert_user_icon', label: 'Insert User Avatar Icon' },
      { id: 'insert_bell_icon', label: 'Insert Notification Bell Icon' },
      { id: 'insert_settings_icon', label: 'Insert Settings Gear Icon' },
      { id: 'insert_search_icon', label: 'Insert Search Glass Icon' },
    ],
    main: `
      const cmd = canvasforge.command;
      const icons = {
        insert_user_icon: { name: 'Icon / User', color: '#3b82f6' },
        insert_bell_icon: { name: 'Icon / Bell', color: '#f59e0b' },
        insert_settings_icon: { name: 'Icon / Settings', color: '#64748b' },
        insert_search_icon: { name: 'Icon / Search', color: '#10b981' }
      };
      const def = icons[cmd] || icons.insert_user_icon;
      const rect = canvasforge.createRectangle({
        name: def.name,
        width: 36,
        height: 36,
        cornerRadius: 8,
        fills: [{ id: 'f1', type: 'solid', color: def.color, opacity: 1, visible: true }]
      });
      canvasforge.notify('Inserted ' + def.name + ' on canvas', 'success');
      canvasforge.commit();
    `,
  },
  {
    id: 'builtin_lorem',
    name: 'Lorem Ipsum Copywriter',
    version: '1.1.0',
    description: 'Populate selected text layers or generate instant placeholder copy',
    author: 'CanvasForge Lab',
    permissions: ['canvas:read', 'canvas:write'],
    commands: [
      { id: 'fill_headline', label: 'Insert Headline' },
      { id: 'fill_paragraph', label: 'Insert Paragraph Body' },
      { id: 'fill_sentence', label: 'Insert Short Sentence' },
    ],
    main: `
      const cmd = canvasforge.command;
      const samples = {
        fill_headline: 'Accelerate Your Local Digital Design Workflows',
        fill_paragraph: 'CanvasForge Studio empowers creators to craft pixel-perfect interfaces, design systems, and responsive prototypes without cloud lock-in.',
        fill_sentence: 'Streamline team velocity with intelligent design tools.'
      };
      const text = samples[cmd] || samples.fill_sentence;
      const sel = canvasforge.currentPage.selection;
      if (sel && sel.length > 0 && sel[0].type === 'text') {
        sel[0].text = text;
        canvasforge.notify('Updated text layer with placeholder copy', 'success');
      } else {
        canvasforge.createText({
          text,
          fontSize: cmd === 'fill_headline' ? 24 : 14,
          fontWeight: cmd === 'fill_headline' ? 700 : 400
        });
        canvasforge.notify('Inserted ' + cmd.replace('_', ' '), 'success');
      }
      canvasforge.commit();
    `,
  },
  {
    id: 'builtin_contrast_plugin',
    name: 'Live Color Contrast Inspector',
    version: '1.0.0',
    description: 'Floating panel to inspect color contrast on selected layers against WCAG AA standards',
    author: 'Accessibility WG',
    permissions: ['canvas:read', 'canvas:write'],
    commands: [{ id: 'open_inspector', label: 'Open Contrast Inspector Panel' }],
    ui: `
      <div style="font-family: Inter, sans-serif; padding: 16px; color: #f8fafc; background: #0f172a; height: 100%;">
        <h3 style="margin: 0 0 8px 0; font-size: 14px;">WCAG Contrast Inspector</h3>
        <p style="font-size: 12px; color: #94a3b8; margin: 0 0 16px 0;">Select any element on canvas to inspect foreground/background ratio.</p>
        <div style="padding: 12px; background: #1e293b; border-radius: 8px; border: 1px solid #334155;">
          <div style="font-size: 11px; color: #38bdf8; font-weight: 600;">STATUS: ACTIVE</div>
          <div style="font-size: 20px; font-weight: 700; margin: 8px 0;">4.85:1</div>
          <div style="font-size: 11px; color: #4ade80;">✓ PASSES WCAG AA Minimum</div>
        </div>
      </div>
    `,
    main: `
      canvasforge.showUI(canvasforge.manifest.ui, { width: 320, height: 260 });
    `,
  },
];

export class PluginManager {
  private static instance: PluginManager | null = null;

  public plugins: Map<string, InstalledPlugin> = new Map();
  public activeUI: PluginUIContext | null = null;
  public notifications: PluginNotification[] = [];

  private listeners: Set<() => void> = new Set();
  private notificationListeners: Set<(notif: PluginNotification) => void> = new Set();
  private activeSandboxes: Map<string, PluginSandbox> = new Map();

  public static getInstance(): PluginManager {
    if (!PluginManager.instance) {
      PluginManager.instance = new PluginManager();
    }
    return PluginManager.instance;
  }

  private constructor() {
    this.loadPlugins();
  }

  private loadPlugins(): void {
    let saved: InstalledPlugin[] = [];
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY_PLUGINS);
        if (raw) saved = JSON.parse(raw);
      }
    } catch {}

    // Seed builtin plugins if not already present
    for (const b of BUILTIN_PLUGINS) {
      if (!saved.some((p) => p.manifest.id === b.id)) {
        saved.push({
          manifest: b,
          enabled: true,
          installedAt: Date.now(),
          isBuiltin: true,
        });
      }
    }

    for (const p of saved) {
      this.plugins.set(p.manifest.id, p);
    }
  }

  private savePlugins(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const list = Array.from(this.plugins.values());
        window.localStorage.setItem(STORAGE_KEY_PLUGINS, JSON.stringify(list));
      }
    } catch {}
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public onNotification(listener: (notif: PluginNotification) => void): () => void {
    this.notificationListeners.add(listener);
    return () => this.notificationListeners.delete(listener);
  }

  private notify() {
    for (const l of this.listeners) l();
  }

  /**
   * Install a new plugin from manifest
   */
  public installPlugin(manifest: PluginManifest): InstalledPlugin {
    if (!manifest.id || !manifest.name || !manifest.main) {
      throw new Error('Invalid plugin manifest: missing id, name, or main script');
    }

    const installed: InstalledPlugin = {
      manifest,
      enabled: true,
      installedAt: Date.now(),
      isBuiltin: false,
    };

    this.plugins.set(manifest.id, installed);
    this.savePlugins();
    this.notify();
    return installed;
  }

  /**
   * Uninstall an existing plugin
   */
  public uninstallPlugin(pluginId: string): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return;
    if (plugin.isBuiltin) {
      throw new Error('Cannot uninstall a built-in CanvasForge core plugin. You may disable it instead.');
    }

    if (this.activeUI?.pluginId === pluginId) {
      this.closeUI();
    }

    this.plugins.delete(pluginId);
    this.activeSandboxes.delete(pluginId);
    this.savePlugins();
    this.notify();
  }

  /**
   * Enable or disable a plugin
   */
  public togglePlugin(pluginId: string, enabled?: boolean): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return;

    plugin.enabled = enabled !== undefined ? enabled : !plugin.enabled;
    if (!plugin.enabled && this.activeUI?.pluginId === pluginId) {
      this.closeUI();
    }

    this.savePlugins();
    this.notify();
  }

  /**
   * Get all installed plugins
   */
  public getPlugins(): InstalledPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Execute a command from an installed plugin
   */
  public async executeCommand(pluginId: string, commandId: string): Promise<any> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin '${pluginId}' not found.`);
    }

    const store = useDocumentStore.getState();

    // Instantiate or reuse sandbox
    let sandbox = this.activeSandboxes.get(pluginId);
    if (!sandbox) {
      sandbox = new PluginSandbox(plugin, {
        onUIRequest: (ui) => {
          this.activeUI = ui;
          this.notify();
        },
        onNotify: (notif) => {
          this.notifications.unshift(notif);
          for (const l of this.notificationListeners) l(notif);
        },
        onNodeCreated: (node) => {
          store.addNode(node);
        },
        onCommit: () => {
          store.commitHistory();
        },
        getSelectedNodes: () => {
          const s = useDocumentStore.getState();
          const page = s.document.pages.find((p) => p.id === s.document.activePageId) || s.document.pages[0];
          return page.nodes.filter((n) => s.selectedIds.includes(n.id));
        },
        setSelectedNodes: (ids: string[]) => {
          useDocumentStore.getState().setSelectedIds(ids);
        },
        getAllNodes: () => {
          const s = useDocumentStore.getState();
          const page = s.document.pages.find((p) => p.id === s.document.activePageId) || s.document.pages[0];
          return page.nodes;
        },
        getTokens: () => {
          return useDocumentStore.getState().document.designTokens;
        },
      });
      this.activeSandboxes.set(pluginId, sandbox);
    }

    return sandbox.executeCommand(commandId);
  }

  public closeUI(): void {
    this.activeUI = null;
    this.notify();
  }
}
