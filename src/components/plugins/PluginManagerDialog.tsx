import React, { useState, useEffect } from 'react';
import {
  X,
  Puzzle,
  Play,
  Trash2,
  Power,
  PowerOff,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileCode,
  BookOpen,
} from 'lucide-react';
import { PluginManager } from '../../core/plugins/PluginManager';
import { InstalledPlugin, PluginManifest } from '../../core/plugins/types';

interface PluginManagerDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PluginManagerDialog: React.FC<PluginManagerDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const pluginManager = PluginManager.getInstance();

  const [activeTab, setActiveTab] = useState<'installed' | 'install' | 'docs'>('installed');
  const [plugins, setPlugins] = useState<InstalledPlugin[]>(pluginManager.getPlugins());
  const [manifestJson, setManifestJson] = useState('');
  const [installError, setInstallError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const unsubscribe = pluginManager.subscribe(() => {
      setPlugins(pluginManager.getPlugins());
    });
    return unsubscribe;
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggle = (id: string) => {
    pluginManager.togglePlugin(id);
  };

  const handleRunCommand = async (pluginId: string, commandId: string) => {
    try {
      await pluginManager.executeCommand(pluginId, commandId);
    } catch (err: any) {
      alert(`Plugin command execution failed: ${err.message}`);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to uninstall plugin '${name}'?`)) {
      try {
        pluginManager.uninstallPlugin(id);
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleInstallJson = () => {
    setInstallError(null);
    try {
      const manifest: PluginManifest = JSON.parse(manifestJson);
      pluginManager.installPlugin(manifest);
      setManifestJson('');
      setActiveTab('installed');
    } catch (err: any) {
      setInstallError(err.message || 'Invalid JSON manifest');
    }
  };

  const sampleTemplate: PluginManifest = {
    id: `custom_btn_maker_${Date.now()}`,
    name: 'Quick Pill Button Creator',
    version: '1.0.0',
    description: 'Instantly creates a modern gradient CTA button on the canvas',
    author: 'Studio Creator',
    permissions: ['canvas:read', 'canvas:write'],
    commands: [{ id: 'make_button', label: 'Create Pill Button' }],
    main: `
      const frame = canvasforge.createFrame({
        name: 'CTA Button',
        width: 160,
        height: 44,
        backgroundColor: '#6366f1'
      });
      canvasforge.createText({
        text: 'Get Started Now',
        fontSize: 14,
        fontWeight: 600
      });
      canvasforge.notify('Created custom CTA button!', 'success');
      canvasforge.commit();
    `,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="bg-ui-panel border border-ui-border rounded-lg shadow-2xl w-full max-w-3xl h-[80vh] overflow-hidden flex flex-col text-xs text-ui-text">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-ui-border flex items-center justify-between bg-ui-bg">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-ui-accent/20 border border-ui-accent/40 flex items-center justify-center text-ui-accent">
              <Puzzle className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">Plugin Manager</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-ui-panel border border-ui-border text-ui-muted font-mono">
                  {plugins.length} Installed
                </span>
              </div>
              <p className="text-[11px] text-ui-muted">
                Install, execute, and extend CanvasForge Studio with sandboxed JavaScript plugins
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-ui-hover text-ui-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-ui-border px-5 bg-ui-bg gap-2 pt-1">
          <button
            onClick={() => setActiveTab('installed')}
            className={`flex items-center gap-1.5 px-3 py-2 border-b-2 text-xs font-medium transition-colors ${
              activeTab === 'installed'
                ? 'border-ui-accent text-ui-text font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            <Puzzle className="w-3.5 h-3.5" />
            <span>Installed Plugins</span>
          </button>
          <button
            onClick={() => setActiveTab('install')}
            className={`flex items-center gap-1.5 px-3 py-2 border-b-2 text-xs font-medium transition-colors ${
              activeTab === 'install'
                ? 'border-ui-accent text-ui-text font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Install Custom Plugin</span>
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`flex items-center gap-1.5 px-3 py-2 border-b-2 text-xs font-medium transition-colors ${
              activeTab === 'docs'
                ? 'border-ui-accent text-ui-text font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Plugin API Docs</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: INSTALLED */}
          {activeTab === 'installed' && (
            <div className="flex flex-col gap-3">
              {plugins.map((plugin) => (
                <div
                  key={plugin.manifest.id}
                  className="p-4 rounded-lg bg-ui-bg border border-ui-border flex flex-col gap-3 hover:border-ui-muted transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded bg-ui-panel border border-ui-border flex items-center justify-center shrink-0">
                        <Puzzle className="w-4 h-4 text-ui-accent" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ui-text">{plugin.manifest.name}</span>
                          <span className="text-[10px] text-ui-muted font-mono">v{plugin.manifest.version}</span>
                          {plugin.isBuiltin && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-950/40 border border-purple-500/30 text-purple-300 font-mono">
                              Built-in
                            </span>
                          )}
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                              plugin.enabled
                                ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {plugin.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <p className="text-[11px] text-ui-muted mt-0.5">{plugin.manifest.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggle(plugin.manifest.id)}
                        className={`p-1.5 rounded border transition-colors ${
                          plugin.enabled
                            ? 'text-emerald-400 hover:bg-emerald-950/30 border-emerald-500/20'
                            : 'text-ui-muted hover:bg-ui-hover border-ui-border'
                        }`}
                        title={plugin.enabled ? 'Disable Plugin' : 'Enable Plugin'}
                      >
                        {plugin.enabled ? <Power className="w-3.5 h-3.5" /> : <PowerOff className="w-3.5 h-3.5" />}
                      </button>

                      {!plugin.isBuiltin && (
                        <button
                          onClick={() => handleDelete(plugin.manifest.id, plugin.manifest.name)}
                          className="p-1.5 rounded hover:bg-red-950/40 text-ui-muted hover:text-red-400 border border-ui-border"
                          title="Uninstall Plugin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Commands Bar */}
                  {plugin.enabled && plugin.manifest.commands.length > 0 && (
                    <div className="flex items-center gap-2 pt-2 border-t border-ui-border flex-wrap">
                      <span className="text-[10px] text-ui-muted uppercase font-semibold">Commands:</span>
                      {plugin.manifest.commands.map((cmd) => (
                        <button
                          key={cmd.id}
                          onClick={() => handleRunCommand(plugin.manifest.id, cmd.id)}
                          className="px-2.5 py-1 rounded bg-ui-panel hover:bg-ui-hover border border-ui-border text-[11px] flex items-center gap-1.5 text-ui-text transition-colors shadow-sm"
                        >
                          <Play className="w-2.5 h-2.5 text-ui-accent fill-ui-accent" />
                          <span>{cmd.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: INSTALL */}
          {activeTab === 'install' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-ui-muted text-xs">
                  Paste a JSON plugin manifest to install a custom plugin directly into your workspace.
                </span>
                <button
                  onClick={() => setManifestJson(JSON.stringify(sampleTemplate, null, 2))}
                  className="text-xs text-ui-accent hover:underline flex items-center gap-1 font-mono"
                >
                  <FileCode className="w-3 h-3" />
                  Load Sample Template
                </button>
              </div>

              <textarea
                value={manifestJson}
                onChange={(e) => setManifestJson(e.target.value)}
                placeholder="Paste PluginManifest JSON here..."
                rows={12}
                className="w-full font-mono text-[11px] p-3 rounded bg-ui-bg border border-ui-border focus:border-ui-accent focus:outline-none text-ui-text"
              />

              {installError && (
                <div className="p-3 rounded bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{installError}</span>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-ui-border">
                <button
                  onClick={handleInstallJson}
                  disabled={!manifestJson.trim()}
                  className="px-4 py-2 bg-ui-accent hover:bg-ui-accent-hover text-white rounded font-medium flex items-center gap-1.5 text-xs transition-colors shadow-sm disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Install Plugin</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: DOCS */}
          {activeTab === 'docs' && (
            <div className="flex flex-col gap-4 leading-relaxed text-xs text-ui-muted">
              <div>
                <h4 className="font-semibold text-ui-text text-sm mb-1">CanvasForge Plugin SDK API</h4>
                <p>
                  Plugins run inside a sandboxed execution context with permissions requested upfront in the manifest.
                </p>
              </div>

              <div className="p-3 rounded bg-ui-bg border border-ui-border font-mono text-[11px] text-ui-text flex flex-col gap-2">
                <div>
                  <strong className="text-ui-accent">canvasforge.currentPage.selection</strong>: Get or set selected nodes array
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.createRectangle(options)</strong>: Creates and appends rectangle
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.createText(options)</strong>: Creates and appends text layer
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.createFrame(options)</strong>: Creates container frame
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.notify(msg, type)</strong>: Shows notification toast
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.showUI(html, options)</strong>: Launches custom modal panel
                </div>
                <div>
                  <strong className="text-ui-accent">canvasforge.commit()</strong>: Saves snapshot to undo history
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
