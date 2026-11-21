import React from 'react';
import { X, Puzzle } from 'lucide-react';
import { PluginManager } from '../../core/plugins/PluginManager';

export const PluginPanelModal: React.FC = () => {
  const pluginManager = PluginManager.getInstance();
  const activeUI = pluginManager.activeUI;

  if (!activeUI) return null;

  return (
    <div
      style={{
        width: `${activeUI.width || 340}px`,
        height: `${activeUI.height || 400}px`,
      }}
      className="fixed bottom-10 right-10 z-50 bg-ui-panel border border-ui-border rounded-lg shadow-2xl overflow-hidden flex flex-col text-xs text-ui-text"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-ui-border flex items-center justify-between bg-ui-bg select-none">
        <div className="flex items-center gap-2">
          <Puzzle className="w-3.5 h-3.5 text-ui-accent" />
          <span className="font-semibold text-xs text-ui-text">{activeUI.pluginName}</span>
        </div>
        <button
          onClick={() => pluginManager.closeUI()}
          className="p-1 rounded hover:bg-ui-hover text-ui-muted"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Plugin UI Content Frame */}
      <div className="flex-1 w-full h-full bg-ui-bg overflow-auto">
        <iframe
          title={activeUI.pluginName}
          srcDoc={activeUI.html}
          sandbox="allow-scripts"
          className="w-full h-full border-none"
        />
      </div>
    </div>
  );
};
