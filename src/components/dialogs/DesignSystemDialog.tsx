import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  Type,
  Box,
  Layers,
  Download,
  Check,
  Sparkles,
  FileCode,
  Globe,
  Sliders,
  Plus,
  Wand2,
  Sun,
  Moon,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { TokenManager, DEFAULT_DESIGN_TOKENS, VariableModeLibrary } from '../../core/tokens/TokenManager';
import { SceneNode } from '../../core/document/types';
import { ExportEngine } from '../../core/export/ExportEngine';

interface DesignSystemDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const findNodesByIds = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
  const result: SceneNode[] = [];
  for (const node of nodes) {
    if (ids.includes(node.id)) result.push(node);
    if (node.children && node.children.length > 0) {
      result.push(...findNodesByIds(node.children, ids));
    }
  }
  return result;
};

export const DesignSystemDialog: React.FC<DesignSystemDialogProps> = ({ isOpen, onClose }) => {
  const { document: doc, selectedIds, updateDesignTokens, updateNode } = useDocumentStore();
  const [activeTab, setActiveTab] = useState<'colors' | 'typography' | 'spacing' | 'components' | 'export'>('colors');
  const [tokens, setTokens] = useState<VariableModeLibrary>(
    () => (doc.designTokens as VariableModeLibrary) || DEFAULT_DESIGN_TOKENS
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [newModeName, setNewModeName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTokens((doc.designTokens as VariableModeLibrary) || DEFAULT_DESIGN_TOKENS);
    }
  }, [isOpen, doc.designTokens]);

  if (!isOpen) return null;

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const modes = tokens.modes && tokens.modes.length > 0 ? tokens.modes : ['Light', 'Dark'];
  const activeMode = tokens.activeMode || modes[0] || 'Light';

  const showStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2400);
  };

  const getResolvedColor = (tokenId: string, fallback: string): string => {
    return String(TokenManager.getTokenValueForMode(tokenId, fallback, activeMode, tokens.modeValues));
  };

  const handleCopyCode = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleApplyPreset = (presetName: string) => {
    let newTokens = { ...tokens };
    if (presetName === 'saas') {
      newTokens.colors = [
        { id: 'tok_p1', name: 'Primary / Indigo 500', value: '#6366f1', description: 'Brand primary color' },
        { id: 'tok_p2', name: 'Primary / Hover 600', value: '#4f46e5', description: 'Interactive button hover' },
        { id: 'tok_p3', name: 'Success / Emerald 500', value: '#10b981', description: 'Positive feedback' },
        { id: 'tok_p4', name: 'Danger / Rose 500', value: '#f43f5e', description: 'Error & destructive actions' },
        { id: 'tok_p5', name: 'Surface / Background', value: '#0f172a', description: 'Slate dark background' },
        { id: 'tok_p6', name: 'Surface / Card', value: '#1e293b', description: 'Slate elevated card' },
      ];
    } else if (presetName === 'minimal') {
      newTokens.colors = [
        { id: 'tok_m1', name: 'Primary / Pure White', value: '#ffffff', description: 'High-contrast monochrome' },
        { id: 'tok_m2', name: 'Accent / Neon Cyan', value: '#38bdf8', description: 'Focal interactive accent' },
        { id: 'tok_m3', name: 'Success / Mint', value: '#34d399', description: 'Clean mint status' },
        { id: 'tok_m4', name: 'Surface / Pitch Dark', value: '#09090b', description: 'Deep dark zinc canvas' },
        { id: 'tok_m5', name: 'Surface / Raised Zinc', value: '#18181b', description: 'Card and dialog container' },
      ];
    } else if (presetName === 'ios') {
      newTokens.colors = [
        { id: 'tok_ios1', name: 'System / Apple Blue', value: '#007aff', description: 'Cupertino action blue' },
        { id: 'tok_ios2', name: 'System / Apple Purple', value: '#af52de', description: 'Cupertino accent' },
        { id: 'tok_ios3', name: 'System / Green', value: '#34c759', description: 'Cupertino active' },
        { id: 'tok_ios4', name: 'Background / Secondary', value: '#1c1c1e', description: 'iOS dark background' },
        { id: 'tok_ios5', name: 'Background / Tertiary', value: '#2c2c2e', description: 'iOS elevated surface' },
      ];
    } else if (presetName === 'cyberpunk') {
      newTokens.colors = [
        { id: 'tok_c1', name: 'Neon / Electric Violet', value: '#a855f7', description: 'High-energy primary' },
        { id: 'tok_c2', name: 'Neon / Acid Cyan', value: '#06b6d4', description: 'Vibrant secondary' },
        { id: 'tok_c3', name: 'Neon / Hot Pink', value: '#ec4899', description: 'Accent focal point' },
        { id: 'tok_c4', name: 'Surface / Void Dark', value: '#030712', description: 'Deep void canvas' },
      ];
    }
    setTokens(newTokens);
    updateDesignTokens(newTokens);
    setApplySuccess(true);
    setTimeout(() => setApplySuccess(false), 2500);
  };

  const handleApplyToProject = () => {
    updateDesignTokens(tokens);
    setApplySuccess(true);
    setTimeout(() => setApplySuccess(false), 2500);
  };

  const handleSwitchMode = (mode: string) => {
    const next = TokenManager.switchDesignSystemMode(tokens, mode);
    setTokens(next);
    updateDesignTokens(next);
    showStatus(`Switched to ${mode} mode`);
  };

  const handleAddMode = () => {
    const trimmed = newModeName.trim();
    if (!trimmed) return;
    const next = TokenManager.switchDesignSystemMode(tokens, trimmed);
    setTokens(next);
    updateDesignTokens(next);
    setNewModeName('');
    setIsAddingMode(false);
    showStatus(`Added "${trimmed}" mode`);
  };

  const handleColorModeValueChange = (tokenId: string, newColor: string) => {
    const next = TokenManager.setTokenModeValue(tokens, activeMode, tokenId, newColor);
    setTokens(next);
    updateDesignTokens(next);
  };

  const handleApplyModeToCanvas = () => {
    if (!activePage) return;
    // Build a lookup from any known mode/base hex (lowercase) -> active mode's resolved color
    const colorMap = new Map<string, string>();
    tokens.colors.forEach((c) => {
      const targetVal = getResolvedColor(c.id, c.value);
      colorMap.set(c.value.trim().toLowerCase(), targetVal);
      if (tokens.modeValues) {
        Object.values(tokens.modeValues).forEach((m) => {
          const v = m[c.id];
          if (typeof v === 'string') {
            colorMap.set(v.trim().toLowerCase(), targetVal);
          }
        });
      }
    });

    let updatedCount = 0;
    const walkAndApply = (nodes: SceneNode[]) => {
      for (const node of nodes) {
        let changed = false;
        const updates: Partial<SceneNode> = {};

        if (Array.isArray(node.fills) && node.fills.length > 0) {
          const nextFills = node.fills.map((f) => {
            if (f.type === 'solid' && f.color) {
              const mapped = colorMap.get(f.color.trim().toLowerCase());
              if (mapped && mapped.toLowerCase() !== f.color.trim().toLowerCase()) {
                changed = true;
                return { ...f, color: mapped };
              }
            }
            return f;
          });
          if (changed) updates.fills = nextFills;
        }

        if (node.type === 'frame' && node.backgroundColor) {
          const mappedBg = colorMap.get(node.backgroundColor.trim().toLowerCase());
          if (mappedBg && mappedBg.toLowerCase() !== node.backgroundColor.trim().toLowerCase()) {
            (updates as any).backgroundColor = mappedBg;
            changed = true;
          }
        }

        if (changed) {
          updateNode(node.id, updates);
          updatedCount++;
        }

        if (node.children && node.children.length > 0) {
          walkAndApply(node.children);
        }
      }
    };

    walkAndApply(activePage.nodes);
    showStatus(
      updatedCount > 0
        ? `Applied ${activeMode} mode to ${updatedCount} node${updatedCount === 1 ? '' : 's'}`
        : `No matching canvas nodes for ${activeMode} mode`
    );
  };

  const handleExtractFromCanvas = () => {
    if (!activePage) return;
    const prevCount = tokens.colors.length + tokens.typography.length + tokens.radii.length;
    const extracted = TokenManager.extractDesignSystemFromNodes(activePage.nodes, tokens);
    const nextCount = extracted.colors.length + extracted.typography.length + extracted.radii.length;
    const added = nextCount - prevCount;
    setTokens(extracted);
    updateDesignTokens(extracted);
    showStatus(added > 0 ? `Extracted ${added} new token${added === 1 ? '' : 's'} from canvas` : 'Canvas tokens already up to date');
  };

  const handleApplyColorToSelection = (colorHex: string, tokenName: string) => {
    if (!activePage || selectedIds.length === 0) {
      showStatus('Select node(s) on canvas first');
      return;
    }
    const selectedNodes = findNodesByIds(activePage.nodes, selectedIds);
    selectedNodes.forEach((node) => {
      updateNode(node.id, TokenManager.applyColorToNodeUpdates(node, colorHex));
    });
    showStatus(`Applied "${tokenName}" to ${selectedNodes.length} node${selectedNodes.length === 1 ? '' : 's'}`);
  };

  const handleApplyTypographyToSelection = (typo: {
    name: string;
    fontFamily: string;
    fontSize: number;
    fontWeight: number | string;
    lineHeight: number;
  }) => {
    if (!activePage || selectedIds.length === 0) {
      showStatus('Select text node(s) on canvas first');
      return;
    }
    const textNodes = findNodesByIds(activePage.nodes, selectedIds).filter((n) => n.type === 'text');
    if (textNodes.length === 0) {
      showStatus('Select at least one Text node');
      return;
    }
    textNodes.forEach((node) => {
      updateNode(node.id, {
        fontFamily: typo.fontFamily,
        fontSize: typo.fontSize,
        fontWeight: typo.fontWeight,
        lineHeight: typo.lineHeight,
      } as Partial<SceneNode>);
    });
    showStatus(`Applied "${typo.name}" to ${textNodes.length} text node${textNodes.length === 1 ? '' : 's'}`);
  };

  const handleApplySpacingToSelection = (value: number, name: string) => {
    if (!activePage || selectedIds.length === 0) {
      showStatus('Select auto-layout frame(s) first');
      return;
    }
    const autoLayoutFrames = findNodesByIds(activePage.nodes, selectedIds).filter(
      (n) => n.type === 'frame' && n.layoutMode && n.layoutMode !== 'none'
    );
    if (autoLayoutFrames.length === 0) {
      showStatus('Select an Auto-Layout frame');
      return;
    }
    autoLayoutFrames.forEach((node) => {
      updateNode(node.id, { itemSpacing: value } as Partial<SceneNode>);
    });
    showStatus(`Applied ${name} (${value}px) to ${autoLayoutFrames.length} frame${autoLayoutFrames.length === 1 ? '' : 's'}`);
  };

  const handleApplyRadiusToSelection = (value: number, name: string) => {
    if (!activePage || selectedIds.length === 0) {
      showStatus('Select shape or frame node(s) first');
      return;
    }
    const targetNodes = findNodesByIds(activePage.nodes, selectedIds).filter(
      (n) => n.type === 'rectangle' || n.type === 'frame'
    );
    if (targetNodes.length === 0) {
      showStatus('Select a Rectangle or Frame');
      return;
    }
    targetNodes.forEach((node) => {
      updateNode(node.id, { cornerRadius: value } as Partial<SceneNode>);
    });
    showStatus(`Applied ${name} (${value}px) to ${targetNodes.length} node${targetNodes.length === 1 ? '' : 's'}`);
  };

  // Generate Dev Documentation
  const generateMarkdownGuide = (): string => {
    return `# ${doc.name} · Design System Specification
Generated by VC-Canvas Studio Engine

## 1. Color Palette Tokens
| Token Name | Hex Value | Usage / Role |
| :--- | :--- | :--- |
${tokens.colors.map((c) => `| **${c.name}** | \`${c.value}\` | ${c.description || 'Color style token'} |`).join('\n')}

## 2. Typography Scale
| Token | Font Family | Size | Weight | Line Height |
| :--- | :--- | :--- | :--- | :--- |
${tokens.typography.map((t) => `| **${t.name}** | \`${t.fontFamily}\` | ${t.fontSize}px | ${t.fontWeight} | ${t.lineHeight}px |`).join('\n')}

## 3. Spacing & Grid System
- Base Grid: **4px / 8px**
${tokens.spacing.map((s) => `- \`--spacing-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}\`: **${s.value}px**`).join('\n')}

## 4. Corner Radii
${tokens.radii.map((r) => `- \`--radius-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}\`: **${r.value}px**`).join('\n')}

## 5. Developer Installation & Handoff
Import CSS variables into your root stylesheet:
\`\`\`css
${ExportEngine.exportTokensToCSS(tokens)}
\`\`\`

Or include in your \`tailwind.config.js\`:
\`\`\`js
${ExportEngine.exportTokensToTailwind(tokens)}
\`\`\`
`;
  };

  const generateInteractiveHTML = (): string => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${doc.name} - Design System Spec</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    ${ExportEngine.exportTokensToCSS(tokens)}
    body {
      margin: 0;
      font-family: Inter, -apple-system, sans-serif;
      background: #0f172a;
      color: #f8fafc;
      padding: 40px 24px;
    }
    .container { max-width: 1040px; margin: 0 auto; }
    h1 { font-size: 32px; font-weight: 800; margin-bottom: 8px; color: #ffffff; }
    p.lead { color: #94a3b8; font-size: 16px; margin-bottom: 32px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; margin-bottom: 40px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 16px; }
    .swatch { height: 72px; border-radius: 8px; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.1); }
    .btn { display: inline-flex; align-items: center; justify-content: center; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; cursor: pointer; }
    .btn-primary { background: ${tokens.colors[0]?.value || '#6366f1'}; color: #ffffff; }
    code { font-family: monospace; background: #020617; padding: 2px 6px; border-radius: 4px; font-size: 12px; color: #38bdf8; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${doc.name} · Design System Spec</h1>
    <p class="lead">Interactive developer reference generated directly from VC-Canvas Studio.</p>

    <h2>Color Tokens</h2>
    <div class="grid">
      ${tokens.colors
        .map(
          (c) => `
        <div class="card">
          <div class="swatch" style="background-color: ${c.value}"></div>
          <div style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">${c.name}</div>
          <code>${c.value}</code>
        </div>
      `
        )
        .join('')}
    </div>

    <h2>Sample Components</h2>
    <div class="card" style="display: flex; gap: 12px; align-items: center; margin-bottom: 40px;">
      <button class="btn btn-primary">Primary Button</button>
      <button class="btn" style="background: #334155; color: #fff;">Secondary Button</button>
    </div>
  </div>
</body>
</html>`;
  };

  const handleDownloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md bg-black/60 p-4 animate-in fade-in duration-150">
      <div className="glass-floating animate-vc-pop rounded-2xl w-full max-w-4xl h-[620px] flex flex-col overflow-hidden select-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#202024]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">Design System Control Panel</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Core Local Engine
                </span>
              </div>
              <p className="text-xs text-zinc-400">Project design tokens, component architecture & developer handoff</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {statusMessage && (
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {statusMessage}
              </span>
            )}
            <button
              onClick={handleExtractFromCanvas}
              title="Scan canvas layers for colors, typography, and corner radii"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-white/10 transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5 text-purple-400" />
              <span>Extract from Canvas</span>
            </button>
            <button
              onClick={handleApplyToProject}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                applySuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0c8ce9] hover:bg-[#0b7cd0] text-white'
              }`}
            >
              {applySuccess ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{applySuccess ? 'Applied to Canvas!' : 'Apply to Project'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Presets Bar */}
        <div className="px-5 py-2 bg-[#141416] border-b border-white/10 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
          <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider shrink-0 mr-1">Presets:</span>
          <button
            onClick={() => handleApplyPreset('saas')}
            className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-indigo-600 hover:text-white border border-white/10 text-zinc-200 transition-colors flex items-center gap-1.5 shrink-0"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            <span>Modern SaaS</span>
          </button>
          <button
            onClick={() => handleApplyPreset('minimal')}
            className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 hover:text-white border border-white/10 text-zinc-200 transition-colors flex items-center gap-1.5 shrink-0"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-white" />
            <span>Minimal Dark</span>
          </button>
          <button
            onClick={() => handleApplyPreset('ios')}
            className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-blue-600 hover:text-white border border-white/10 text-zinc-200 transition-colors flex items-center gap-1.5 shrink-0"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>iOS Human Interface</span>
          </button>
          <button
            onClick={() => handleApplyPreset('cyberpunk')}
            className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-purple-600 hover:text-white border border-white/10 text-zinc-200 transition-colors flex items-center gap-1.5 shrink-0"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-pink-500" />
            <span>Cyberpunk Neon</span>
          </button>
        </div>

        {/* Variable Modes Bar */}
        <div className="px-5 py-2 bg-[#16161a] border-b border-white/10 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider shrink-0">
              Variable Modes:
            </span>
            {modes.map((mode) => {
              const isModeActive = activeMode === mode;
              return (
                <button
                  key={mode}
                  onClick={() => handleSwitchMode(mode)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 border transition-colors shrink-0 ${
                    isModeActive
                      ? 'bg-purple-600/25 border-purple-500/60 text-purple-200'
                      : 'bg-zinc-800/80 border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-700'
                  }`}
                >
                  {mode.toLowerCase() === 'light' && <Sun className="w-3 h-3 text-amber-400" />}
                  {mode.toLowerCase() === 'dark' && <Moon className="w-3 h-3 text-indigo-300" />}
                  <span>{mode}</span>
                </button>
              );
            })}
            {isAddingMode ? (
              <div className="flex items-center gap-1 shrink-0">
                <input
                  type="text"
                  value={newModeName}
                  onChange={(e) => setNewModeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddMode();
                    if (e.key === 'Escape') {
                      setIsAddingMode(false);
                      setNewModeName('');
                    }
                  }}
                  placeholder="Mode name..."
                  autoFocus
                  className="px-2 py-0.5 w-28 rounded bg-zinc-900 border border-purple-500/60 text-xs text-white focus:outline-none"
                />
                <button
                  onClick={handleAddMode}
                  className="px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-medium"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAddingMode(true)}
                className="px-2 py-1 rounded-md bg-zinc-800/60 hover:bg-zinc-700 border border-dashed border-white/15 text-zinc-300 text-xs flex items-center gap-1 transition-colors shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Add Mode</span>
              </button>
            )}
          </div>

          <button
            onClick={handleApplyModeToCanvas}
            title="Update matching canvas node colors to the active mode"
            className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-purple-600 hover:text-white border border-white/10 text-zinc-200 text-[11px] font-medium transition-colors shrink-0"
          >
            Apply Mode to Canvas
          </button>
        </div>

        {/* Content Tabs Navigation */}
        <div className="flex border-b border-white/10 bg-[#1a1a1d] px-5 shrink-0">
          {[
            { id: 'colors', label: 'Color Tokens', icon: Palette },
            { id: 'typography', label: 'Typography Scale', icon: Type },
            { id: 'spacing', label: 'Spacing & Radii', icon: Box },
            { id: 'components', label: 'Component Specs', icon: Layers },
            { id: 'export', label: 'Dev Handoff & Guide', icon: FileCode },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#0c8ce9] text-white bg-white/5'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#121214]">
          {/* 1. COLOR TOKENS */}
          {activeTab === 'colors' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Semantic Color Tokens{' '}
                    <span className="text-xs font-normal text-purple-300">({activeMode} mode)</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    WCAG compliant interactive palettes · Click swatch to edit in {activeMode} mode or apply to selection
                  </p>
                </div>
                <span className="text-[11px] text-zinc-400">
                  {selectedIds.length} node{selectedIds.length === 1 ? '' : 's'} selected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tokens.colors.map((color) => {
                  const resolvedHex = getResolvedColor(color.id, color.value);
                  return (
                    <div
                      key={color.id}
                      className="p-3 bg-zinc-800/60 border border-white/10 rounded-xl flex flex-col justify-between hover:border-white/20 transition-all group gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <label
                          className="relative w-10 h-10 rounded-lg border border-white/20 shadow-inner shrink-0 cursor-pointer overflow-hidden"
                          style={{ backgroundColor: resolvedHex }}
                          title={`Edit ${color.name} for ${activeMode} mode`}
                        >
                          <input
                            type="color"
                            value={/^#[0-9a-f]{6}$/i.test(resolvedHex) ? resolvedHex : '#000000'}
                            onChange={(e) => handleColorModeValueChange(color.id, e.target.value)}
                            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                          />
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleCopyCode(resolvedHex, color.id)}
                            className="text-[10px] text-zinc-400 hover:text-white px-2 py-1 rounded bg-zinc-700/60 transition-colors"
                          >
                            {copiedKey === color.id ? 'Copied!' : 'Copy'}
                          </button>
                          <button
                            onClick={() => handleApplyColorToSelection(resolvedHex, color.name)}
                            className="text-[10px] text-white px-2 py-1 rounded bg-[#0c8ce9] hover:bg-[#0b7cd0] font-medium transition-colors"
                            title="Apply color as primary fill of selected nodes"
                          >
                            Apply to Selection
                          </button>
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-white truncate">{color.name}</div>
                        <div className="text-[11px] font-mono text-zinc-400">{resolvedHex}</div>
                        {color.description && (
                          <div className="text-[10px] text-zinc-500 mt-0.5 truncate">{color.description}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. TYPOGRAPHY SCALE */}
          {activeTab === 'typography' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Typography Scale Specimen</h3>
                  <p className="text-xs text-zinc-400">Harmonic modular scale for headings, body copy, and UI captions</p>
                </div>
                <span className="text-[11px] text-zinc-400">
                  {selectedIds.length} node{selectedIds.length === 1 ? '' : 's'} selected
                </span>
              </div>

              <div className="space-y-3">
                {tokens.typography.map((typo) => (
                  <div
                    key={typo.id}
                    className="p-3 bg-zinc-800/60 border border-white/10 rounded-xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        style={{
                          fontSize: `${Math.min(24, typo.fontSize)}px`,
                          fontWeight: typo.fontWeight,
                          lineHeight: 1.2,
                        }}
                        className="text-white truncate font-sans"
                      >
                        {typo.name} · The quick brown fox jumps
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-1">
                        Size: <span className="text-white font-mono">{typo.fontSize}px</span> · Weight:{' '}
                        <span className="text-white font-mono">{typo.fontWeight}</span> · Line Height:{' '}
                        <span className="text-white font-mono">{typo.lineHeight}px</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-zinc-400">{typo.fontSize}px</span>
                      <button
                        onClick={() => handleApplyTypographyToSelection(typo)}
                        className="text-[10px] text-white px-2.5 py-1 rounded bg-[#0c8ce9] hover:bg-[#0b7cd0] font-medium transition-colors"
                        title="Apply font family, size, and weight to selected text nodes"
                      >
                        Apply to Selection
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. SPACING & RADII */}
          {activeTab === 'spacing' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">4px / 8px Spacing Grid Scale</h3>
                  <span className="text-[11px] text-zinc-400">Applies itemSpacing to selected Auto-Layout frames</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
                  {tokens.spacing.map((s) => (
                    <div key={s.id} className="p-2.5 bg-zinc-800/60 border border-white/10 rounded-xl flex flex-col items-center gap-1.5">
                      <div className="text-[10px] text-zinc-400">{s.name}</div>
                      <div className="text-sm font-bold font-mono text-[#38bdf8]">{s.value}px</div>
                      <div className="h-1.5 bg-blue-500/30 rounded-full mx-auto" style={{ width: `${Math.min(100, s.value * 2)}%` }} />
                      <button
                        onClick={() => handleApplySpacingToSelection(s.value, s.name)}
                        className="mt-1 w-full text-[10px] text-white px-2 py-1 rounded bg-[#0c8ce9] hover:bg-[#0b7cd0] font-medium transition-colors"
                      >
                        Apply to Selection
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Corner Radii Tokens</h3>
                  <span className="text-[11px] text-zinc-400">Applies cornerRadius to selected shapes/frames</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                  {tokens.radii.map((r) => (
                    <div key={r.id} className="p-3 bg-zinc-800/60 border border-white/10 rounded-xl flex flex-col items-center gap-1.5">
                      <div
                        className="w-12 h-12 bg-purple-600/30 border-2 border-purple-400"
                        style={{ borderRadius: `${Math.min(24, r.value)}px` }}
                      />
                      <div className="text-xs font-semibold text-white">{r.name}</div>
                      <div className="text-[10px] font-mono text-zinc-400">{r.value}px</div>
                      <button
                        onClick={() => handleApplyRadiusToSelection(r.value, r.name)}
                        className="mt-1 w-full text-[10px] text-white px-2 py-1 rounded bg-[#0c8ce9] hover:bg-[#0b7cd0] font-medium transition-colors"
                      >
                        Apply to Selection
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. COMPONENT SPECS */}
          {activeTab === 'components' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Live Design System Component Preview</h3>
                <p className="text-xs text-zinc-400">Tokens applied directly to core UI controls</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Button Showcase */}
                <div className="p-4 bg-zinc-800/60 border border-white/10 rounded-xl space-y-3">
                  <div className="text-xs font-semibold text-zinc-300">Buttons & Actions</div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      style={{ backgroundColor: tokens.colors[0]?.value || '#0c8ce9' }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-md hover:opacity-90"
                    >
                      Primary Button
                    </button>
                    <button className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-zinc-700 hover:bg-zinc-600">
                      Secondary
                    </button>
                    <button className="px-4 py-2 rounded-lg text-xs font-semibold text-zinc-400 border border-white/10 hover:text-white">
                      Outline
                    </button>
                  </div>
                </div>

                {/* Input Showcase */}
                <div className="p-4 bg-zinc-800/60 border border-white/10 rounded-xl space-y-3">
                  <div className="text-xs font-semibold text-zinc-300">Input Fields & Selectors</div>
                  <input
                    type="text"
                    readOnly
                    value="Input field with active token styles"
                    className="w-full px-3 py-2 bg-zinc-900 border border-white/20 rounded-lg text-xs text-zinc-100 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. DEV HANDOFF & EXPORTS */}
          {activeTab === 'export' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-white">Engineering Handoff & Downloads</h3>
                <p className="text-xs text-zinc-400">Share complete design tokens and specs directly with development teams</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => handleDownloadFile(JSON.stringify(tokens, null, 2), `${doc.name.toLowerCase()}_tokens.json`, 'application/json')}
                  className="p-3 bg-zinc-800 border border-white/10 hover:border-purple-500 rounded-xl flex flex-col items-center gap-2 text-center transition-all group"
                >
                  <Download className="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-white">tokens.json</span>
                  <span className="text-[10px] text-zinc-400">W3C / Tokens Studio</span>
                </button>

                <button
                  onClick={() => handleDownloadFile(ExportEngine.exportTokensToCSS(tokens), 'variables.css', 'text/css')}
                  className="p-3 bg-zinc-800 border border-white/10 hover:border-blue-500 rounded-xl flex flex-col items-center gap-2 text-center transition-all group"
                >
                  <FileCode className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-white">variables.css</span>
                  <span className="text-[10px] text-zinc-400">CSS Custom Properties</span>
                </button>

                <button
                  onClick={() => handleDownloadFile(ExportEngine.exportTokensToTailwind(tokens), 'tailwind.config.js', 'text/javascript')}
                  className="p-3 bg-zinc-800 border border-white/10 hover:border-cyan-500 rounded-xl flex flex-col items-center gap-2 text-center transition-all group"
                >
                  <FileCode className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-white">tailwind.config.js</span>
                  <span className="text-[10px] text-zinc-400">Tailwind Theme Extend</span>
                </button>

                <button
                  onClick={() => handleDownloadFile(generateInteractiveHTML(), 'DesignSystemSpec.html', 'text/html')}
                  className="p-3 bg-zinc-800 border border-white/10 hover:border-emerald-500 rounded-xl flex flex-col items-center gap-2 text-center transition-all group"
                >
                  <Globe className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-white">DesignSystemSpec.html</span>
                  <span className="text-[10px] text-zinc-400">Interactive Web Guide</span>
                </button>
              </div>

              {/* Markdown Guide Preview & Download */}
              <div className="p-4 bg-zinc-900 border border-white/10 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">DESIGN_SYSTEM.md Guide</span>
                  <button
                    onClick={() => handleDownloadFile(generateMarkdownGuide(), 'DESIGN_SYSTEM.md', 'text/markdown')}
                    className="px-2.5 py-1 rounded-lg studio-btn-primary text-xs font-medium flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Guide</span>
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-zinc-400 overflow-x-auto max-h-40 p-2 bg-black/50 rounded border border-white/5 select-text">
                  {generateMarkdownGuide()}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
