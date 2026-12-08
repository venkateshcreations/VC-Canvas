import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Image as ImageIcon,
  Layers,
  Plus,
  Trash2,
  Files,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, FrameNode, ExportPreset } from '../../core/document/types';
import { ExportEngine, ExportFormat } from '../../core/export/ExportEngine';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_PRESETS: ExportPreset[] = [
  { id: 'preset-1x', format: 'png', scale: 1, suffix: '' },
  { id: 'preset-2x', format: 'png', scale: 2, suffix: '@2x' },
];

export const ExportDialog: React.FC<ExportDialogProps> = ({ isOpen, onClose }) => {
  const { document: doc, selectedIds, updateNode } = useDocumentStore();

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState<number>(2);
  const [quality, setQuality] = useState<number>(0.92);
  const [transparent, setTransparent] = useState<boolean>(false);
  const [multiMode, setMultiMode] = useState<'combined' | 'individual'>('combined');
  const [batchFormat, setBatchFormat] = useState<'png' | 'svg' | 'pdf'>('png');
  const [presets, setPresets] = useState<ExportPreset[]>(DEFAULT_PRESETS);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  // Find target nodes
  const findNode = (nodes: SceneNode[], id: string): SceneNode | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const selectedNodes = selectedIds
    .map((id) => findNode(activePage.nodes, id))
    .filter((n): n is SceneNode => n !== null);

  const allArtboards = activePage.nodes.filter((n) => n.type === 'frame' && (n as FrameNode).isArtboard);
  const allFrames = allArtboards.length > 0 ? allArtboards : activePage.nodes.filter((n) => n.type === 'frame');
  const isMultiSelection = selectedNodes.length > 1;
  const targetNode = selectedNodes.length === 1 ? selectedNodes[0] : allArtboards[0] || activePage.nodes[0];
  const nodesToExport = selectedNodes.length > 0 ? selectedNodes : targetNode ? [targetNode] : [];

  // Sync presets with selected node's saved exportSettings
  useEffect(() => {
    if (nodesToExport.length === 1 && nodesToExport[0].exportSettings && nodesToExport[0].exportSettings.length > 0) {
      setPresets(nodesToExport[0].exportSettings);
    } else {
      setPresets(DEFAULT_PRESETS);
    }
  }, [targetNode?.id, nodesToExport.length]);

  // Update Live Preview Thumbnail via ExportEngine.renderNodeToCanvas
  useEffect(() => {
    if (!isOpen || nodesToExport.length === 0) {
      setPreviewUrl(null);
      return;
    }

    try {
      let canvas: HTMLCanvasElement;
      if (nodesToExport.length === 1) {
        const node = nodesToExport[0];
        const previewScale = Math.min(1, 320 / Math.max(node.width, node.height, 1));
        canvas = ExportEngine.renderNodeToCanvas(node, previewScale, transparent);
      } else {
        const minX = Math.min(...nodesToExport.map((n) => n.x));
        const minY = Math.min(...nodesToExport.map((n) => n.y));
        const maxX = Math.max(...nodesToExport.map((n) => n.x + n.width));
        const maxY = Math.max(...nodesToExport.map((n) => n.y + n.height));
        const previewScale = Math.min(1, 320 / Math.max(maxX - minX, maxY - minY, 1));
        canvas = ExportEngine.renderNodesToCanvas(nodesToExport, previewScale, transparent);
      }
      setPreviewUrl(canvas.toDataURL('image/png'));
    } catch (e) {
      console.warn('Failed to generate export preview', e);
      setPreviewUrl(null);
    }
  }, [isOpen, selectedIds, transparent, format, targetNode?.id, nodesToExport.length]);

  if (!isOpen) return null;

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const updatePresets = (nextPresets: ExportPreset[]) => {
    setPresets(nextPresets);
    if (nodesToExport.length === 1) {
      updateNode(nodesToExport[0].id, { exportSettings: nextPresets } as Partial<SceneNode>, true);
    }
  };

  const handleAddPreset = () => {
    const usedScales = new Set(presets.map((p) => p.scale));
    const nextScale = [1, 2, 3, 4].find((s) => !usedScales.has(s)) ?? 2;
    const suffix = nextScale === 1 ? '' : `@${nextScale}x`;
    updatePresets([
      ...presets,
      { id: `preset-${Date.now()}`, format: 'png', scale: nextScale, suffix },
    ]);
  };

  const handleUpdatePreset = (id: string, patch: Partial<ExportPreset>) => {
    updatePresets(presets.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleRemovePreset = (id: string) => {
    updatePresets(presets.filter((p) => p.id !== id));
  };

  const exportWithSettings = async (
    targetNodes: SceneNode[],
    fmt: ExportFormat,
    targetScale: number,
    customSuffix?: string
  ) => {
    const resolvedSuffix =
      customSuffix !== undefined
        ? customSuffix
        : fmt === 'svg' || fmt === 'pdf'
          ? ''
          : `@${targetScale}x`;

    if (isMultiSelection && multiMode === 'individual') {
      const results = await ExportEngine.exportBatchNodes(targetNodes, fmt, targetScale, transparent);
      for (let i = 0; i < results.length; i++) {
        const sanitizedName = targetNodes[i].name.replace(/[^a-zA-Z0-9_-]/g, '_');
        triggerDownload(results[i].blob, `${sanitizedName}${resolvedSuffix}.${fmt}`);
      }
      return;
    }

    const baseName =
      targetNodes.length === 1
        ? targetNodes[0].name.replace(/[^a-zA-Z0-9_-]/g, '_')
        : `${doc.name.replace(/\s+/g, '_')}_Selection`;

    if (fmt === 'pdf') {
      const pdfBlob = await ExportEngine.exportToPDF(targetNodes);
      triggerDownload(pdfBlob, `${baseName}${resolvedSuffix}.pdf`);
    } else if (fmt === 'svg') {
      const svgString =
        targetNodes.length === 1
          ? ExportEngine.exportToSVG(targetNodes[0])
          : targetNodes.map((n) => ExportEngine.exportToSVG(n)).join('\n');
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      triggerDownload(svgBlob, `${baseName}${resolvedSuffix}.svg`);
    } else if (fmt === 'jpg') {
      const jpgBlob =
        targetNodes.length === 1
          ? await ExportEngine.exportToJPG(targetNodes[0], targetScale, quality)
          : await ExportEngine.exportNodesToJPG(targetNodes, targetScale, quality);
      triggerDownload(jpgBlob, `${baseName}${resolvedSuffix}.jpg`);
    } else if (fmt === 'webp') {
      const webpBlob = await ExportEngine.exportToWebP(targetNodes[0], targetScale, quality);
      triggerDownload(webpBlob, `${baseName}${resolvedSuffix}.webp`);
    } else {
      const pngBlob =
        targetNodes.length === 1
          ? await ExportEngine.exportToPNG(targetNodes[0], targetScale, transparent)
          : await ExportEngine.exportNodesToPNG(targetNodes, targetScale, transparent);
      triggerDownload(pngBlob, `${baseName}${resolvedSuffix}.png`);
    }
  };

  const handleExport = async () => {
    if (nodesToExport.length === 0) {
      alert('No elements found to export.');
      return;
    }

    setIsExporting(true);
    try {
      await exportWithSettings(nodesToExport, format, scale);
      onClose();
    } catch (err) {
      alert(`Export failed: ${(err as Error).message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllPresets = async () => {
    if (nodesToExport.length === 0 || presets.length === 0) return;

    setIsExporting(true);
    try {
      for (const preset of presets) {
        await exportWithSettings(nodesToExport, preset.format, preset.scale, preset.suffix ?? '');
      }
      onClose();
    } catch (err) {
      alert(`Preset export failed: ${(err as Error).message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleBatchExportAllFrames = async () => {
    if (allFrames.length === 0) {
      alert('No frames found on the active page.');
      return;
    }

    setIsExporting(true);
    try {
      if (batchFormat === 'pdf') {
        const pdfBlob = await ExportEngine.exportAllFramesToPDF(allFrames);
        const docBase = doc.name.replace(/[^a-zA-Z0-9_-]/g, '_');
        triggerDownload(pdfBlob, `${docBase}_All_Frames.pdf`);
      } else {
        const results = await ExportEngine.exportBatchNodes(allFrames, batchFormat, scale, transparent);
        for (const item of results) {
          triggerDownload(item.blob, item.name);
        }
      }
      onClose();
    } catch (err) {
      alert(`Batch frame export failed: ${(err as Error).message}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="glass-floating animate-vc-pop rounded-2xl w-full max-w-lg overflow-hidden flex flex-col text-xs text-zinc-100">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Download className="w-4 h-4 text-blue-400" />
            <span>Export Asset</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10 text-zinc-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
          {/* Multi-selection alert info banner if multiple elements selected */}
          {isMultiSelection && (
            <div className="p-2.5 rounded-lg bg-blue-600/15 border border-blue-500/30 flex flex-col gap-1.5 text-xs">
              <div className="flex items-center gap-2 font-medium text-blue-300">
                <Layers className="w-3.5 h-3.5" />
                <span>Multiple Elements Selected ({selectedNodes.length} layers)</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <button
                  onClick={() => setMultiMode('combined')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    multiMode === 'combined'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/10 text-zinc-300 hover:text-white'
                  }`}
                >
                  Export Combined (1 Image)
                </button>
                <button
                  onClick={() => setMultiMode('individual')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    multiMode === 'individual'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/10 text-zinc-300 hover:text-white'
                  }`}
                >
                  Export Each Individually ({selectedNodes.length} files)
                </button>
              </div>
            </div>
          )}

          {/* Preview Thumbnail */}
          <div className="h-44 bg-[#09090b] border border-white/10 rounded-lg flex items-center justify-center overflow-hidden p-2 relative">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Export Preview"
                className="max-h-full max-w-full object-contain rounded shadow"
              />
            ) : (
              <div className="text-zinc-500 text-center flex flex-col items-center">
                <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                <span>Generating Preview...</span>
              </div>
            )}
            {nodesToExport.length === 1 && (
              <div className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded font-mono border border-white/10">
                {nodesToExport[0].name} ({Math.round(nodesToExport[0].width * scale)}×
                {Math.round(nodesToExport[0].height * scale)}px)
              </div>
            )}
          </div>

          {/* Format selection */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Format</span>
            <div className="grid grid-cols-5 gap-1.5">
              {(['png', 'jpg', 'webp', 'svg', 'pdf'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={`py-1.5 rounded font-medium uppercase text-center transition-colors border ${
                    format === fmt
                      ? 'bg-blue-600 text-white border-blue-500 font-semibold shadow-sm'
                      : 'bg-zinc-800/60 border-white/10 text-zinc-400 hover:text-white hover:bg-zinc-800'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Scale selection (Figma Standard: 0.5x, 1x, 2x, 3x, 4x) */}
          {(format === 'png' || format === 'jpg' || format === 'webp') && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Scale / Resolution
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {[0.5, 1, 2, 3, 4].map((s) => (
                  <button
                    key={s}
                    onClick={() => setScale(s)}
                    className={`py-1.5 rounded font-mono text-center border transition-colors ${
                      scale === s
                        ? 'bg-blue-600 text-white border-blue-500 font-semibold shadow-sm'
                        : 'bg-zinc-800/60 border-white/10 text-zinc-400 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Options: Transparent Background & Quality Slider */}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
            {(format === 'png' || format === 'webp') && (
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                  className="rounded accent-blue-600 cursor-pointer"
                />
                <span>Transparent Background</span>
              </label>
            )}

            {(format === 'jpg' || format === 'webp') && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Quality ({Math.round(quality * 100)}%)</span>
                <input
                  type="range"
                  min="0.5"
                  max="1.0"
                  step="0.05"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-32 accent-blue-600"
                />
              </div>
            )}
          </div>

          {/* Multi-Scale Export Presets */}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Export Presets
              </span>
              <button
                type="button"
                onClick={handleAddPreset}
                className="flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-zinc-200 text-[11px] transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Add Preset</span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5 items-center bg-zinc-900/70 border border-white/10 rounded-lg p-1.5"
                >
                  <select
                    value={preset.scale}
                    onChange={(e) => {
                      const nextScale = Number(e.target.value);
                      const isAutoSuffix = !preset.suffix || /^@\dx$/.test(preset.suffix);
                      handleUpdatePreset(preset.id, {
                        scale: nextScale,
                        ...(isAutoSuffix ? { suffix: nextScale === 1 ? '' : `@${nextScale}x` } : {}),
                      });
                    }}
                    className="bg-zinc-800 border border-white/10 rounded px-2 py-1 text-zinc-100 font-mono text-[11px]"
                  >
                    {[1, 2, 3, 4].map((s) => (
                      <option key={s} value={s}>
                        {s}x
                      </option>
                    ))}
                  </select>

                  <select
                    value={preset.format}
                    onChange={(e) =>
                      handleUpdatePreset(preset.id, { format: e.target.value as ExportFormat })
                    }
                    className="bg-zinc-800 border border-white/10 rounded px-2 py-1 text-zinc-100 uppercase text-[11px]"
                  >
                    {(['png', 'jpg', 'webp', 'svg', 'pdf'] as const).map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt.toUpperCase()}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={preset.suffix ?? ''}
                    placeholder="Suffix (@2x)"
                    onChange={(e) => handleUpdatePreset(preset.id, { suffix: e.target.value })}
                    className="bg-zinc-800 border border-white/10 rounded px-2 py-1 text-zinc-100 font-mono text-[11px] placeholder:text-zinc-500"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemovePreset(preset.id)}
                    title="Remove preset"
                    className="p-1 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportAllPresets}
              disabled={isExporting || nodesToExport.length === 0 || presets.length === 0}
              className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-100 font-medium flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Export All Presets ({presets.length})</span>
            </button>
          </div>

          {/* Batch Export All Frames */}
          {allFrames.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Batch Export All Frames ({allFrames.length})
                </span>
                <div className="flex items-center gap-1">
                  {(['png', 'svg', 'pdf'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setBatchFormat(fmt)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase border transition-colors ${
                        batchFormat === fmt
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-zinc-800/60 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleBatchExportAllFrames}
                disabled={isExporting}
                className="w-full py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-200 font-medium flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
              >
                <Files className="w-3.5 h-3.5" />
                <span>
                  Batch Export All Frames ({allFrames.length} {batchFormat.toUpperCase()})
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#111113] border-t border-white/10 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || nodesToExport.length === 0}
            className="px-4 py-1.5 studio-btn-primary rounded-lg font-medium flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {isExporting
                ? 'Exporting...'
                : `Export ${format.toUpperCase()} ${
                    isMultiSelection && multiMode === 'individual'
                      ? `(${nodesToExport.length} files)`
                      : `@${scale}x`
                  }`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
