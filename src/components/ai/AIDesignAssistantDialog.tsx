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
  Wifi,
  RefreshCw,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { AIAssistantEngine } from '../../core/ai/AIAssistantEngine';
import {
  AIGenerationResult,
  AIProviderType,
  AIConnectionTestResult,
  AI_PROVIDER_PRESETS,
} from '../../core/ai/types';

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
  const [provider, setProvider] = useState<AIProviderType>(aiEngine.config.provider);
  const [apiKey, setApiKey] = useState(aiEngine.config.apiKey || '');
  const [endpoint, setEndpoint] = useState(aiEngine.config.endpoint || '');
  const [model, setModel] = useState(aiEngine.config.model || '');
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<AIConnectionTestResult | null>(null);

  if (!isOpen) return null;

  const activePreset = AI_PROVIDER_PRESETS[provider] || AI_PROVIDER_PRESETS.builtin;
  const savedPreset = AI_PROVIDER_PRESETS[aiEngine.config.provider] || AI_PROVIDER_PRESETS.builtin;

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

  const handleProviderChange = (nextProvider: AIProviderType) => {
    const preset = AI_PROVIDER_PRESETS[nextProvider];
    setProvider(nextProvider);
    setEndpoint(preset.defaultEndpoint);
    setModel(preset.defaultModel);
    setTestStatus(null);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestStatus(null);
    try {
      const res = await aiEngine.testConnection({
        provider,
        endpoint: endpoint.trim() || undefined,
        apiKey: apiKey.trim() || undefined,
        model: model.trim() || undefined,
      });
      setTestStatus(res);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveSettings = () => {
    aiEngine.saveConfig({
      provider,
      apiKey: apiKey.trim() || undefined,
      endpoint: endpoint.trim() || undefined,
      model: model.trim() || undefined,
    });
    setTestStatus({ ok: true, message: `Saved ${activePreset.label} settings.` });
  };

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="glass-floating animate-vc-pop rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col text-xs text-ui-text">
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
                  {aiEngine.config.provider === 'builtin'
                    ? 'Local Engine (Offline)'
                    : `${savedPreset.label}${aiEngine.config.model ? ` • ${aiEngine.config.model}` : ''}`}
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
                  className="px-4 py-2 studio-btn-primary rounded-lg font-medium flex items-center gap-1.5 text-xs disabled:opacity-50"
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
              VC-Canvas Studio runs offline with zero config by default, or connects to local (Ollama, LM Studio) and cloud (OpenAI, Claude, Gemini, OpenRouter) models.
            </span>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-ui-muted uppercase font-semibold">AI Provider</label>
              <select
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as AIProviderType)}
                className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs focus:border-purple-500 focus:outline-none"
              >
                <optgroup label="Local (Zero-Config / Self-Hosted)">
                  <option value="builtin">{AI_PROVIDER_PRESETS.builtin.label}</option>
                  <option value="ollama">{AI_PROVIDER_PRESETS.ollama.label}</option>
                  <option value="lmstudio">{AI_PROVIDER_PRESETS.lmstudio.label}</option>
                </optgroup>
                <optgroup label="Cloud Providers">
                  <option value="openai">{AI_PROVIDER_PRESETS.openai.label}</option>
                  <option value="anthropic">{AI_PROVIDER_PRESETS.anthropic.label}</option>
                  <option value="gemini">{AI_PROVIDER_PRESETS.gemini.label}</option>
                  <option value="openrouter">{AI_PROVIDER_PRESETS.openrouter.label}</option>
                </optgroup>
                <optgroup label="Custom">
                  <option value="custom_api">{AI_PROVIDER_PRESETS.custom_api.label}</option>
                </optgroup>
              </select>
              <span className="text-[11px] text-ui-muted">{activePreset.description}</span>
            </div>

            {provider !== 'builtin' && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">API Endpoint URL</label>
                  <input
                    type="text"
                    placeholder={activePreset.defaultEndpoint || 'https://api.openai.com/v1'}
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">
                    API Key {!activePreset.requiresApiKey && <span className="text-ui-muted normal-case">(Optional for local servers)</span>}
                  </label>
                  <input
                    type="password"
                    placeholder={activePreset.placeholderKey || (activePreset.requiresApiKey ? 'sk-...' : 'Not required for local')}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-ui-muted uppercase font-semibold">Model Name</label>
                  <input
                    type="text"
                    placeholder={activePreset.defaultModel || 'gpt-4o-mini'}
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="px-3 py-2 rounded bg-ui-bg border border-ui-border text-xs font-mono focus:border-purple-500 focus:outline-none"
                  />
                  {activePreset.recommendedModels.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] text-ui-muted">Recommended:</span>
                      {activePreset.recommendedModels.map((rec) => (
                        <button
                          key={rec}
                          type="button"
                          onClick={() => setModel(rec)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                            model === rec
                              ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                              : 'bg-ui-panel border-ui-border text-ui-muted hover:text-ui-text'
                          }`}
                        >
                          {rec}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Connection Test Status */}
            {testStatus && (
              <div
                className={`p-3 rounded-lg border text-[11px] flex flex-col gap-2 ${
                  testStatus.ok
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-950/30 border-red-500/30 text-red-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {testStatus.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  )}
                  <span>{testStatus.message}</span>
                </div>
                {testStatus.models && testStatus.models.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-emerald-500/20">
                    {testStatus.models.slice(0, 8).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModel(m)}
                        className="px-1.5 py-0.5 rounded bg-black/30 border border-emerald-500/30 text-[10px] font-mono hover:bg-emerald-500/20"
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-ui-border flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="px-3.5 py-2 rounded-lg bg-ui-bg border border-ui-border hover:border-purple-500/50 text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
              >
                {isTesting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-400" />
                ) : (
                  <Wifi className="w-3.5 h-3.5 text-purple-400" />
                )}
                <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
              </button>

              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 studio-btn-primary rounded-lg font-medium text-xs"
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
