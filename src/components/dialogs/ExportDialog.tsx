import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  Image as ImageIcon,
  FileText,
  Sliders,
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
  const [scope, setScope] = useState<'selected' | 'artboard' | 'page' | 'all'>('selected');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  // Find target node to export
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

  const selectedNode = selectedIds.length === 1 ? findNode(activePage.nodes, selectedIds[0]) : null;
  const allArtboards = activePage.nodes.filter((n) => n.type === 'frame' && (n as FrameNode).isArtboard);
  const targetNode = selectedNode || allArtboards[0] || activePage.nodes[0];

  // Update preview image
  useEffect(() => {
    if (!isOpen || !targetNode) {
      setPreviewUrl(null);
      return;
    }

    let active = true;
    const generatePreview = async () => {
      try {
        const blob = await ExportEngine.exportToPNG(targetNode, 1, transparent);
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
  }, [isOpen, targetNode, transparent, format]);

  if (!isOpen) return null;

  const handleExport = async () => {
    if (!targetNode && scope !== 'all') {
      alert('No target element found to export.');
      return;
    }

    setIsExporting(true);
    try {
      if (format === 'pdf') {
        const nodesToExport = scope === 'all' && allArtboards.length > 0 ? allArtboards : [targetNode];
        const pdfBlob = await ExportEngine.exportToPDF(nodesToExport);
        triggerDownload(pdfBlob, `${doc.name.replace(/\s+/g, '_')}.pdf`);
      } else if (format === 'svg') {
        const svgString = ExportEngine.exportToSVG(targetNode);
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        triggerDownload(svgBlob, `${targetNode.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`);
      } else if (format === 'jpg') {
        const jpgBlob = await ExportEngine.exportToJPG(targetNode, scale, quality);
        triggerDownload(jpgBlob, `${targetNode.name.replace(/[^a-zA-Z0-9_-]/g, '_')}@${scale}x.jpg`);
      } else if (format === 'webp') {
        const webpBlob = await ExportEngine.exportToWebP(targetNode, scale, quality);
        triggerDownload(webpBlob, `${targetNode.name.replace(/[^a-zA-Z0-9_-]/g, '_')}@${scale}x.webp`);
      } else {
        // PNG
        const pngBlob = await ExportEngine.exportToPNG(targetNode, scale, transparent);
        triggerDownload(pngBlob, `${targetNode.name.replace(/[^a-zA-Z0-9_-]/g, '_')}@${scale}x.png`);
      }
      onClose();
    } catch (err) {
      alert(`Export failed: ${(err as Error).message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="bg-ui-panel border border-ui-border rounded-lg shadow-2xl w-full max-w-lg overflow-hidden flex flex-col text-xs text-ui-text">
        {/* Header */}
        <div className="px-4 py-3 border-b border-ui-border flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Download className="w-4 h-4 text-ui-accent" />
            <span>Export Asset</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-ui-hover text-ui-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col gap-4">
          {/* Preview Thumbnail */}
          <div className="h-44 bg-ui-bg border border-ui-border rounded flex items-center justify-center overflow-hidden p-2 relative">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Export Preview"
                className="max-h-full max-w-full object-contain rounded shadow"
              />
            ) : (
              <div className="text-ui-muted text-center flex flex-col items-center">
                <ImageIcon className="w-8 h-8 mb-1 opacity-40" />
                <span>Generating Preview...</span>
              </div>
            )}
            {targetNode && (
              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded font-mono">
                {targetNode.name} ({Math.round(targetNode.width * scale)}x{Math.round(targetNode.height * scale)}px)
              </div>
            )}
          </div>

          {/* Format selection */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-ui-muted uppercase tracking-wider">Format</span>
            <div className="grid grid-cols-5 gap-1.5">
              {(['png', 'jpg', 'webp', 'svg', 'pdf'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={`py-1.5 rounded font-medium uppercase text-center transition-colors border ${
                    format === fmt
                      ? 'bg-ui-accent text-white border-ui-accent'
                      : 'bg-ui-bg border-ui-border text-ui-muted hover:text-ui-text hover:bg-ui-hover'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Scale selection (for raster formats) */}
          {(format === 'png' || format === 'jpg' || format === 'webp') && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-ui-muted uppercase tracking-wider">Scale / Resolution</span>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((s) => (
                  <button
                    key={s}
                    onClick={() => setScale(s)}
                    className={`py-1.5 rounded font-mono text-center border transition-colors ${
                      scale === s
                        ? 'bg-ui-active text-white border-ui-accent font-semibold'
                        : 'bg-ui-bg border-ui-border text-ui-muted hover:text-ui-text hover:bg-ui-hover'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Options: Transparent Background & Quality Slider */}
          <div className="flex flex-col gap-2 pt-2 border-t border-ui-border">
            {(format === 'png' || format === 'webp') && (
              <label className="flex items-center gap-2 cursor-pointer text-ui-text">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                  className="rounded accent-ui-accent cursor-pointer"
                />
                <span>Transparent Background</span>
              </label>
            )}

            {(format === 'jpg' || format === 'webp') && (
              <div className="flex items-center justify-between">
                <span className="text-ui-muted">Quality ({Math.round(quality * 100)}%)</span>
                <input
                  type="range"
                  min="0.5"
                  max="1.0"
                  step="0.05"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-32 accent-ui-accent"
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-ui-bg border-t border-ui-border flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || !targetNode}
            className="px-4 py-1.5 bg-ui-accent hover:bg-ui-accent-hover text-white rounded font-medium flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Exporting...' : `Export ${format.toUpperCase()}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
