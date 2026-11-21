import React, { useState } from 'react';
import { X, Cpu, Plus, CheckCircle, AlertCircle } from 'lucide-react';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'mcp' | 'general'>('mcp');
  const [servers, setServers] = useState([
    {
      id: 'srv_1',
      name: 'Local Design Assets MCP',
      command: 'node',
      args: ['./mcp-servers/design-assets.js'],
      enabled: true,
      status: 'configured',
    },
  ]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-ui-panel border border-ui-border rounded-lg shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-ui-border">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-ui-accent" />
            <h3 className="font-semibold text-sm text-ui-text">MCP & Preferences</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-ui-border bg-ui-bg text-xs">
          <button
            onClick={() => setActiveTab('mcp')}
            className={`px-4 py-2 font-medium border-b-2 ${
              activeTab === 'mcp'
                ? 'border-ui-accent text-ui-accent bg-ui-panel'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            MCP Servers
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`px-4 py-2 font-medium border-b-2 ${
              activeTab === 'general'
                ? 'border-ui-accent text-ui-accent bg-ui-panel'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            General Preferences
          </button>
        </div>

        <div className="p-4 max-h-[400px] overflow-y-auto text-xs text-ui-text">
          {activeTab === 'mcp' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-ui-text">Model Context Protocol Servers</h4>
                  <p className="text-[11px] text-ui-muted">
                    No artificial call limits. STDIO and HTTP transports supported.
                  </p>
                </div>
                <button className="px-2.5 py-1 bg-ui-accent hover:bg-ui-accent-hover text-white rounded flex items-center gap-1 font-medium text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Server</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 mt-2">
                {servers.map((srv) => (
                  <div key={srv.id} className="p-3 bg-ui-bg border border-ui-border rounded flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ui-text">{srv.name}</span>
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                          <CheckCircle className="w-3 h-3" /> Ready
                        </span>
                      </div>
                      <div className="text-[10px] text-ui-muted font-mono mt-0.5">
                        {srv.command} {srv.args.join(' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'general' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between py-2 border-b border-ui-border">
                <div>
                  <div className="font-medium text-ui-text">Autosave Interval</div>
                  <div className="text-[11px] text-ui-muted">Continuous background saving</div>
                </div>
                <span className="text-ui-accent font-medium">Automatic (Debounced)</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-ui-border">
                <div>
                  <div className="font-medium text-ui-text">Offline Mode</div>
                  <div className="text-[11px] text-ui-muted">100% local project files and metadata</div>
                </div>
                <span className="text-emerald-400 font-medium">Enabled</span>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-ui-border flex justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-ui-accent hover:bg-ui-accent-hover text-white rounded text-xs font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
