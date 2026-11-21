import React, { useState } from 'react';
import { X, Play, Clock, Check, AlertCircle, Copy, Terminal } from 'lucide-react';
import { MCPTool } from '../../core/mcp/types';
import { MCPManager } from '../../core/mcp/MCPManager';

interface MCPToolExecutionModalProps {
  tool: MCPTool;
  isOpen: boolean;
  onClose: () => void;
}

export const MCPToolExecutionModal: React.FC<MCPToolExecutionModalProps> = ({
  tool,
  isOpen,
  onClose,
}) => {
  const mcpManager = MCPManager.getInstance();

  // Initialize argument values based on schema
  const initialArgs: Record<string, any> = {};
  if (tool.inputSchema?.properties) {
    for (const [key, prop] of Object.entries(tool.inputSchema.properties)) {
      if (prop.default !== undefined) {
        initialArgs[key] = prop.default;
      } else if (prop.type === 'number') {
        initialArgs[key] = 0;
      } else if (prop.type === 'boolean') {
        initialArgs[key] = false;
      } else {
        initialArgs[key] = '';
      }
    }
  }

  const [argsJson, setArgsJson] = useState<string>(
    JSON.stringify(initialArgs, null, 2)
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleExecute = async () => {
    setIsExecuting(true);
    setError(null);
    setResult(null);
    setDuration(null);

    let parsedArgs = {};
    try {
      parsedArgs = JSON.parse(argsJson);
    } catch (e: any) {
      setError(`Invalid JSON arguments: ${e.message}`);
      setIsExecuting(false);
      return;
    }

    const start = performance.now();
    try {
      const res = await mcpManager.executeTool(tool.serverId, tool.name, parsedArgs);
      setDuration(Math.round(performance.now() - start));
      setResult(res);
    } catch (err: any) {
      setDuration(Math.round(performance.now() - start));
      setError(err?.message || 'Tool execution failed');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCopy = () => {
    const textToCopy =
      typeof result === 'string' ? result : JSON.stringify(result, null, 2);
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="bg-ui-panel border border-ui-border rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col text-xs text-ui-text max-h-[85vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-ui-border flex items-center justify-between bg-ui-bg">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-ui-accent" />
            <div>
              <span className="font-semibold text-sm">{tool.name}</span>
              <span className="ml-2 text-[10px] text-ui-muted font-mono">
                [{tool.serverName}]
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-ui-hover text-ui-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
          {tool.description && (
            <p className="text-ui-muted text-[11px] leading-relaxed">
              {tool.description}
            </p>
          )}

          {/* Arguments Editor */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-ui-text">
                Tool Parameters (JSON Schema)
              </span>
              <span className="text-[10px] text-ui-muted">
                Required:{' '}
                {tool.inputSchema?.required?.join(', ') || 'none'}
              </span>
            </div>
            <textarea
              value={argsJson}
              onChange={(e) => setArgsJson(e.target.value)}
              rows={6}
              className="font-mono text-[11px] p-2.5 rounded bg-ui-bg border border-ui-border focus:border-ui-accent focus:outline-none text-ui-text"
            />
          </div>

          {/* Execution Controls & Status */}
          <div className="flex items-center justify-between pt-2 border-t border-ui-border">
            <button
              onClick={handleExecute}
              disabled={isExecuting}
              className="px-4 py-2 bg-ui-accent hover:bg-ui-accent-hover text-white rounded font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isExecuting ? 'Executing...' : 'Run Tool'}</span>
            </button>

            {duration !== null && (
              <div className="flex items-center gap-1.5 text-ui-muted font-mono text-[11px]">
                <Clock className="w-3.5 h-3.5" />
                <span>{duration}ms</span>
              </div>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 rounded bg-red-950/40 border border-red-500/30 text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="font-mono text-[11px] break-all">{error}</div>
            </div>
          )}

          {/* Result Output */}
          {result && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Result Output
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-[11px] text-ui-muted hover:text-ui-text px-2 py-0.5 rounded hover:bg-ui-hover"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 rounded bg-black/50 border border-ui-border font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-56">
                {typeof result === 'string'
                  ? result
                  : JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
