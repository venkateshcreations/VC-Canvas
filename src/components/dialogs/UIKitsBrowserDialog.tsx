import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Download,
  Plus,
  Check,
  Smartphone,
  Globe,
  Layers,
  Sparkles,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { UIKitsLibrary, UIKitDefinition, UIKitComponentItem } from '../../core/uikits/UIKitsLibrary';
import { CoordinateTransform } from '../../core/canvas/CoordinateTransform';

interface UIKitsBrowserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialKitId?: string | null;
}

export const UIKitsBrowserDialog: React.FC<UIKitsBrowserDialogProps> = ({ isOpen, onClose, initialKitId = null }) => {
  const { document: doc, addNode, viewport, setSelectedIds } = useDocumentStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'ios' | 'android' | 'web' | 'system' | 'wireframe'>('all');
  const [activeKitId, setActiveKitId] = useState<string | null>(initialKitId);
  const [installedKits, setInstalledKits] = useState<Set<string>>(new Set());
  const [addedComponentId, setAddedComponentId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveKitId(initialKitId ?? null);
    }
  }, [isOpen, initialKitId]);

  if (!isOpen) return null;

  const allKits = UIKitsLibrary.getAllKits();

  const filteredKits = allKits.filter((kit) => {
    if (selectedCategory !== 'all' && kit.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchKit = kit.name.toLowerCase().includes(q) || kit.author.toLowerCase().includes(q) || kit.description.toLowerCase().includes(q);
      const matchComp = kit.components.some((c) => c.name.toLowerCase().includes(q) || c.tags.some((t) => t.includes(q)));
      return matchKit || matchComp;
    }
    return true;
  });

  const handleAddComponentToCanvas = (comp: UIKitComponentItem) => {
    // Place in center of current viewport
    const centerX = -viewport.panX / viewport.zoom + 300;
    const centerY = -viewport.panY / viewport.zoom + 200;

    const node = comp.createNode(Math.round(centerX), Math.round(centerY));
    addNode(node);
    setSelectedIds([node.id]);

    setAddedComponentId(comp.id);
    setTimeout(() => setAddedComponentId(null), 1500);
  };

  const handleInstallKit = (kit: UIKitDefinition) => {
    // Add all kit components neatly spaced on canvas
    let currentX = -viewport.panX / viewport.zoom + 100;
    let currentY = -viewport.panY / viewport.zoom + 100;

    const addedIds: string[] = [];
    for (const comp of kit.components) {
      const node = comp.createNode(Math.round(currentX), Math.round(currentY));
      addNode(node);
      addedIds.push(node.id);
      currentX += comp.width + 40;
    }

    if (addedIds.length > 0) {
      setSelectedIds(addedIds);
    }

    setInstalledKits((prev) => new Set([...prev, kit.id]));
  };

  const activeKit = activeKitId ? UIKitsLibrary.getKitById(activeKitId) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-[#18181b] border border-white/20 rounded-2xl w-full max-w-4xl h-[640px] flex flex-col shadow-2xl overflow-hidden select-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#202024]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">Free UI Kits & Online Libraries</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Free Download
                </span>
              </div>
              <p className="text-xs text-zinc-400">Official iOS, Android Material 3, Web SaaS & Wireframe libraries</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-5 py-3 border-b border-white/10 bg-[#141416] flex flex-col sm:flex-row items-center gap-3 shrink-0">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search all libraries & components (e.g. iOS, Android, button, nav, card)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-zinc-800/80 border border-white/10 rounded-lg text-xs text-white placeholder-zinc-500 outline-none focus:border-[#0c8ce9]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto shrink-0 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'ios', label: 'iOS' },
              { id: 'android', label: 'Android' },
              { id: 'web', label: 'Web' },
              { id: 'system', label: 'System' },
              { id: 'wireframe', label: 'Wireframe' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id as any);
                  setActiveKitId(null);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150 active:scale-[0.98] shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-[#0c8ce9] text-white shadow-sm'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#121214]">
          {activeKit ? (
            /* Detailed Kit Components View */
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveKitId(null)}
                    className="text-xs text-[#0c8ce9] hover:underline flex items-center gap-1 font-medium"
                  >
                    ‹ All Kits
                  </button>
                  <h3 className="text-sm font-bold text-white">{activeKit.name}</h3>
                  <span className="text-xs text-zinc-400">({activeKit.components.length} components available)</span>
                </div>

                <button
                  onClick={() => handleInstallKit(activeKit)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    installedKits.has(activeKit.id)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-purple-600 hover:bg-purple-500 text-white'
                  }`}
                >
                  {installedKits.has(activeKit.id) ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{installedKits.has(activeKit.id) ? 'Installed on Canvas' : 'Install Entire Kit'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeKit.components.map((comp) => (
                  <div
                    key={comp.id}
                    className="p-4 bg-zinc-800/60 border border-white/10 rounded-xl flex flex-col justify-between hover:border-white/25 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-150 group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400">
                          {comp.category}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {comp.width} × {comp.height}px
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white mb-1">{comp.name}</div>
                      <div className="flex flex-wrap gap-1 mb-4">
                        {comp.tags.map((t) => (
                          <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400">
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                      <span className="text-[10px] text-zinc-500">Click or Drag to Canvas</span>
                      <button
                        onClick={() => handleAddComponentToCanvas(comp)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all duration-150 active:scale-[0.98] ${
                          addedComponentId === comp.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#0c8ce9] hover:bg-[#0b7cd0] text-white'
                        }`}
                      >
                        {addedComponentId === comp.id ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{addedComponentId === comp.id ? 'Added!' : '+ Add to Canvas'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* UI Kits Grid (matches attached user screenshot) */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredKits.map((kit) => {
                const isInstalled = installedKits.has(kit.id);
                return (
                  <div
                    key={kit.id}
                    className="bg-zinc-800/60 border border-white/10 rounded-2xl overflow-hidden hover:border-white/25 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between group"
                  >
                    {/* Banner Card Header */}
                    <div
                      style={{ background: kit.bannerGradient }}
                      className="h-28 p-4 flex flex-col justify-between relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between z-10">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/40 text-white backdrop-blur-md">
                          {kit.badge}
                        </span>
                        <span className="text-[10px] font-semibold text-white/90 drop-shadow">
                          {kit.components.length} components
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-white drop-shadow-md z-10 leading-tight">
                        {kit.name}
                      </h4>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] font-medium text-zinc-400 mb-1">{kit.author}</div>
                        <p className="text-xs text-zinc-300 line-clamp-2 mb-3 leading-relaxed">
                          {kit.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                        <button
                          onClick={() => setActiveKitId(kit.id)}
                          className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-zinc-700/80 hover:bg-zinc-600 text-white transition-all duration-150 active:scale-[0.98] text-center"
                        >
                          Browse Components
                        </button>

                        <button
                          onClick={() => handleInstallKit(kit)}
                          title="Install all components onto canvas"
                          className={`p-1.5 rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                            isInstalled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0c8ce9] hover:bg-[#0b7cd0] text-white'
                          }`}
                        >
                          {isInstalled ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
