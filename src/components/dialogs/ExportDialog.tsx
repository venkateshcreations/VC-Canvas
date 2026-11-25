import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Image as ImageIcon,
  Layers,
  Check,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, FrameNode } from '../../core/document/types';
import { ExportEngine, ExportFormat } from '../../core/export/ExportEngine';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({ isOpen, onClose }) => {
  const { document: doc, selectedIds } = useDocumentStore();

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState<number>(2);
  const [quality, setQuality] = useState<number>(0.92);
  const [transparent, setTransparent] = useState<boolean>(false);
  const [multiMode, setMultiMode] = useState<'combined' | 'individual'>('combined');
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
  const isMultiSelection = selectedNodes.length > 1;
  const targetNode = selectedNodes.length === 1 ? selectedNodes[0] : allArtboards[0] || activePage.nodes[0];
  const nodesToExport = selectedNodes.length > 0 ? selectedNodes : targetNode ? [targetNode] : [];

  // Update preview image
  useEffect(() => {
    if (!isOpen || nodesToExport.length === 0) {
      setPreviewUrl(null);
      return;
    }

    let active = true;
    const generatePreview = async () => {
      try {
        let blob: Blob;
        if (nodesToExport.length === 1) {
          blob = await ExportEngine.exportToPNG(nodesToExport[0], 1, transparent);
        } else {
          blob = await ExportEngine.exportNodesToPNG(nodesToExport, 1, transparent);
        }
        if (active) {
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
        }
      } catch (e) {
        console.warn('Failed to generate export preview', e);
      }
    };

    generatePreview();
    return () => {
      active = false;
    };
  }, [isOpen, selectedIds, transparent, format, nodesToExport.length]);

  if (!isOpen) return null;

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (nodesToExport.length === 0) {
      alert('No elements found to export.');
      return;
    }

    setIsExporting(true);
    try {
      if (isMultiSelection && multiMode === 'individual') {
        // Export each selected layer / frame / group individually
        for (const node of nodesToExport) {
          const sanitizedName = node.name.replace(/[^a-zA-Z0-9_-]/g, '_');
          if (format === 'svg') {
            const svgString = ExportEngine.exportToSVG(node);
            const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
            triggerDownload(svgBlob, `${sanitizedName}.svg`);
          } else if (format === 'jpg') {
            const jpgBlob = await ExportEngine.exportToJPG(node, scale, quality);
            triggerDownload(jpgBlob, `${sanitizedName}@${scale}x.jpg`);
          } else if (format === 'webp') {
            const webpBlob = await ExportEngine.exportToWebP(node, scale, quality);
            triggerDownload(webpBlob, `${sanitizedName}@${scale}x.webp`);
          } else if (format === 'pdf') {
            const pdfBlob = await ExportEngine.exportToPDF([node]);
            triggerDownload(pdfBlob, `${sanitizedName}.pdf`);
          } else {
            const pngBlob = await ExportEngine.exportToPNG(node, scale, transparent);
            triggerDownload(pngBlob, `${sanitizedName}@${scale}x.png`);
          }
        }
      } else {
        // Combined or single node export
        const baseName =
          nodesToExport.length === 1
            ? nodesToExport[0].name.replace(/[^a-zA-Z0-9_-]/g, '_')
            : `${doc.name.replace(/\s+/g, '_')}_Selection`;

        if (format === 'pdf') {
          const pdfBlob = await ExportEngine.exportToPDF(nodesToExport);
          triggerDownload(pdfBlob, `${baseName}.pdf`);
        } else if (format === 'svg') {
          if (nodesToExport.length === 1) {
            const svgString = ExportEngine.exportToSVG(nodesToExport[0]);
            const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
            triggerDownload(svgBlob, `${baseName}.svg`);
          } else {
            // Group SVG
            const w = Math.max(...nodesToExport.map((n) => n.x + n.width)) - Math.min(...nodesToExport.map((n) => n.x));
            const h = Math.max(...nodesToExport.map((n) => n.y + n.height)) - Math.min(...nodesToExport.map((n) => n.y));
            const svgs = nodesToExport.map((n) => ExportEngine.exportToSVG(n)).join('\n');
            const svgBlob = new Blob([svgs], { type: 'image/svg+xml;charset=utf-8' });
            triggerDownload(svgBlob, `${baseName}.svg`);
          }
        } else if (format === 'jpg') {
          let jpgBlob: Blob;
          if (nodesToExport.length === 1) {
            jpgBlob = await ExportEngine.exportToJPG(nodesToExport[0], scale, quality);
          } else {
            jpgBlob = await ExportEngine.exportNodesToJPG(nodesToExport, scale, quality);
          }
          triggerDownload(jpgBlob, `${baseName}@${scale}x.jpg`);
        } else if (format === 'webp') {
          const webpBlob = await ExportEngine.exportToWebP(nodesToExport[0], scale, quality);
          triggerDownload(webpBlob, `${baseName}@${scale}x.webp`);
        } else {
          // PNG
          let pngBlob: Blob;
          if (nodesToExport.length === 1) {
            pngBlob = await ExportEngine.exportToPNG(nodesToExport[0], scale, transparent);
          } else {
            pngBlob = await ExportEngine.exportNodesToPNG(nodesToExport, scale, transparent);
          }
          triggerDownload(pngBlob, `${baseName}@${scale}x.png`);
        }
      }
      onClose();
    } catch (err) {
      alert(`Export failed: ${(err as Error).message}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="bg-[#18181b] border border-white/10 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col text-xs text-zinc-100">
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
        <div className="p-4 flex flex-col gap-4">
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
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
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
