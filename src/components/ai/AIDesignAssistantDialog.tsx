import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Play,
  Check,
  AlertCircle,
  Palette,
  Layout,
  Sliders,
  CheckCircle2,
  Settings,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { AIAssistantEngine } from '../../core/ai/AIAssistantEngine';
import { AIGenerationResult } from '../../core/ai/types';

interface AIDesignAssistantDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIDesignAssistantDialog: React.FC<AIDesignAssistantDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    document: doc,
    selectedIds,
    addNode,
    updateNode,
    commitHistory,
    viewport,
  } = useDocumentStore();

  const aiEngine = AIAssistantEngine.getInstance();

  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<AIGenerationResult | null>(null);
  const [activeTab, setActiveTab] = useState<'generate' | 'settings'>('generate');

  // Provider Settings State
  const [provider, setProvider] = useState(aiEngine.config.provider);
  const [apiKey, setApiKey] = useState(aiEngine.config.apiKey || '');
  const [endpoint, setEndpoint] = useState(aiEngine.config.endpoint || '');
  const [model, setModel] = useState(aiEngine.config.model || 'gpt-4o');

  if (!isOpen) return null;

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const selectedNodes = activePage.nodes.filter((n) => selectedIds.includes(n.id));

  const quickPrompts = [
    'Generate modern SaaS pricing card',
    'Generate E-Commerce wireless headphone product card',
    'Generate high-impact landing page hero section',
    'Generate creator user profile card',
    'Generate dashboard analytics stat card',
    'Generate authentication login modal',
    'Generate desktop navigation header',
    'Generate lo-fi wireframe login screen',
    'Audit selection for accessibility & contrast',
    'Generate cyberpunk neon color palette',
  ];

  const handleGenerate = async (targetPrompt = prompt) => {
    if (!targetPrompt.trim()) return;

    setIsGenerating(true);
    setResult(null);

    // Calculate canvas center
    const centerWorld = {
      x: Math.round((-viewport.panX + 500) / viewport.zoom),
      y: Math.round((-viewport.panY + 300) / viewport.zoom),
    };

    try {
      const res = await aiEngine.processPrompt(targetPrompt, selectedNodes, centerWorld);
      setResult(res);
    } catch (err: any) {
      alert(`Generation failed: ${err?.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyToCanvas = () => {
    if (!result) return;

    commitHistory();

    if (result.intent === 'edit-selection') {
      for (const node of result.generatedNodes) {
        updateNode(node.id, node);
      }
    } else {
      for (const node of result.generatedNodes) {
        addNode(node);
      }
    }

    onClose();
  };

  const handleSaveSettings = () => {
    aiEngine.saveConfig({
      provider,
      apiKey: apiKey.trim() || undefined,
      endpoint: endpoint.trim() || undefined,
      model: model.trim() || undefined,
    });
    alert('AI Provider settings saved successfully.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="bg-ui-panel border border-ui-border rounded-lg shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col text-xs text-ui-text">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-ui-border flex items-center justify-between bg-ui-bg">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">AI Design Assistant</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-ui-panel border border-ui-border text-purple-300 font-mono">
                  {aiEngine.config.provider === 'builtin' ? 'Local Engine (Offline)' : 'External Model'}
                </span>
              </div>
              <p className="text-[11px] text-ui-muted">
                Generate components, wireframes, and palettes from natural language with instant undo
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
            onClick={() => setActiveTab('generate')}
            className={`flex items-center gap-1.5 px-3 py-2 border-b-2 text-xs font-medium transition-colors ${
              activeTab === 'generate'
                ? 'border-purple-500 text-ui-text font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Assistant</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-1.5 px-3 py-2 border-b-2 text-xs font-medium transition-colors ${
              activeTab === 'settings'
                ? 'border-purple-500 text-ui-text font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>AI Model Settings</span>
          </button>
        </div>

        {/* Tab 1: Generate */}
        {activeTab === 'generate' && (
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
            {/* Prompt input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-ui-text">Natural Language Instruction</label>
                {selectedNodes.length > 0 && (
                  <span className="text-[10px] text-purple-400 font-mono">
                    Target: {selectedNodes.length} selected element(s)
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Generate a dark tier pricing card with CTA button..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGenerate();
                  }}
                  className="flex-1 px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs focus:border-purple-500 focus:outline-none"
                />
                <button
                  onClick={() => handleGenerate()}
                  disabled={isGenerating || !prompt.trim()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-medium flex items-center gap-1.5 text-xs transition-colors shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGenerating ? 'Generating...' : 'Generate'}</span>
                </button>
              </div>
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] text-ui-muted uppercase tracking-wider font-semibold">
                Quick Starters
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    onClick={() => {
                      setPrompt(qp);
                      handleGenerate(qp);
                    }}
                    className="px-2.5 py-1 rounded bg-ui-bg border border-ui-border hover:border-purple-500/50 hover:bg-ui-hover text-[11px] text-ui-muted hover:text-ui-text transition-colors text-left"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>

            {/* Result Preview Container */}
            {result && (
              <div className="p-4 rounded-lg bg-ui-bg border border-purple-500/30 flex flex-col gap-3 shadow-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold text-xs text-ui-text">AI Output Preview</span>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-ui-panel border border-ui-border text-purple-400">
                    {result.intent}
                  </span>
                </div>

                <p className="text-[11px] text-ui-muted">{result.description}</p>

                {/* Nodes Tree Preview */}
                {result.generatedNodes.length > 0 && (
                  <div className="p-3 rounded bg-ui-panel border border-ui-border flex flex-col gap-1.5">
                    <span className="text-[10px] text-ui-muted font-semibold uppercase">
                      Elements to insert:
                    </span>
                    {result.generatedNodes.map((n) => (
                      <div key={n.id} className="flex items-center gap-2 font-mono text-[11px] text-ui-text">
                        <Layers className="w-3.5 h-3.5 text-purple-400" />
                        <span>{n.name}</span>
                        <span className="text-ui-muted text-[10px]">
                          ({Math.round(n.width)}x{Math.round(n.height)}px)
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Palette Preview */}
                {result.palette && (
                  <div className="grid grid-cols-5 gap-2">
                    {result.palette.map((c) => (
                      <div key={c.hex} className="flex flex-col items-center gap-1 p-2 rounded bg-ui-panel border border-ui-border">
                        <div
                          className="w-8 h-8 rounded border border-white/20 shadow-sm"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="text-[10px] font-mono text-ui-text">{c.hex}</span>
                        <span className="text-[9px] text-ui-muted text-center truncate w-full">{c.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Audit Checklist */}
                {result.audit && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span>Design Health Score</span>
                      <strong className="text-emerald-400 font-mono text-sm">{result.audit.score}/100</strong>
                    </div>
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                      {result.audit.issues.map((iss, i) => (
                        <div
                          key={i}
                          className="p-2 rounded bg-ui-panel border border-ui-border text-[11px] flex items-start gap-2"
                        >
                          <AlertCircle
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              iss.severity === 'error'
                                ? 'text-red-400'
                                : iss.severity === 'warning'
                                ? 'text-amber-400'
                                : 'text-blue-400'
                            }`}
                          />
                          <div>
                            <div className="text-ui-text">{iss.message}</div>
                            {iss.suggestion && (
                              <div className="text-[10px] text-purple-300 mt-0.5 font-mono">
                                Fix: {iss.suggestion}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Apply Button */}
                {result.generatedNodes.length > 0 && (
                  <div className="pt-2 border-t border-ui-border flex justify-end">
                    <button
                      onClick={handleApplyToCanvas}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium flex items-center gap-1.5 text-xs transition-colors shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Insert into Canvas</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Settings */}
        {activeTab === 'settings' && (
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
            <span className="text-ui-muted text-xs">
              CanvasForge Studio can run with zero external network access using the built-in deterministic design engine, or connect to your custom AI model provider.
            </span>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-ui-muted uppercase font-semibold">AI Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as any)}
                className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs focus:border-purple-500 focus:outline-none"
              >
                <option value="builtin">Built-in Offline Engine (Local, Zero-Config)</option>
                <option value="custom_api">Custom OpenAI / Anthropic Compatible Endpoint</option>
              </select>
            </div>

            {provider === 'custom_api' && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">API Endpoint URL</label>
                  <input
                    type="text"
                    placeholder="https://api.openai.com/v1"
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">API Key</label>
                  <input
                    type="password"
                    placeholder="sk-..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">Model Name</label>
                  <input
                    type="text"
                    placeholder="gpt-4o"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono"
                  />
                </div>
              </>
            )}

            <div className="pt-3 border-t border-ui-border flex justify-end">
              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-medium text-xs transition-colors"
              >
                Save Provider Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
