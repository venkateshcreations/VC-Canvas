import React, { useState } from 'react';
import {
  Sliders,
  Type,
  Palette,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  RotateCw,
  Sparkles,
  Layers,
  Underline,
  Strikethrough,
  ArrowRight,
  ArrowDown,
  Maximize2,
  Minimize2,
  Rows,
  Columns,
  Box,
  SlidersHorizontal,
  PlayCircle,
  Zap,
  Play,
  Code as CodeIcon,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { CodeGenerator, CodeExportFormat } from '../../core/code/CodeGenerator';
import { AccessibilityEngine } from '../../core/a11y/AccessibilityEngine';
import {
  SceneNode,
  RectangleNode,
  PolygonNode,
  StarNode,
  ArrowNode,
  TextNode,
  ImageNode,
  FrameNode,
  ComponentNode,
  InstanceNode,
  ComponentProperty,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
  BlendMode,
  LayoutMode,
  PrimaryAxisAlign,
  CounterAxisAlign,
  SizingMode,
  Constraints,
  PrototypeInteraction,
  TriggerType,
  ActionType,
  TransitionType,
  TransitionEasing,
} from '../../core/document/types';
import { FRAME_PRESETS } from '../../core/layout/framePresets';
import { PrototypeEngine } from '../../core/prototype/PrototypeEngine';

export const RightInspector: React.FC = () => {
  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    updateNode,
    insertComponentInstance,
    detachSelectedInstance,
    updateComponentProperty,
    openPrototype,
    addInteraction,
    removeInteraction,
    setStartingFrame,
  } = useDocumentStore();

  const [inspectorTab, setInspectorTab] = useState<'design' | 'prototype' | 'code' | 'a11y'>('design');
  const [codeFormat, setCodeFormat] = useState<CodeExportFormat>('tailwind');
  const [copiedCode, setCopiedCode] = useState(false);
  const [simulateFocus, setSimulateFocus] = useState(false);
  const [expandedRadii, setExpandedRadii] = useState(false);
  const [expandedPadding, setExpandedPadding] = useState(false);

  const allFrames = PrototypeEngine.getAllFrames(doc);

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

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

  if (!selectedNode) {
    return (
      <aside className="w-72 bg-ui-panel border-l border-ui-border flex flex-col select-none text-xs text-ui-text z-30">
        {/* Tab Headers */}
        <div className="flex border-b border-ui-border bg-ui-bg text-xs">
          {(['design', 'prototype', 'code', 'a11y'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setInspectorTab(tab)}
              className={`flex-1 py-2 font-medium capitalize text-center border-b-2 transition-colors ${
                inspectorTab === tab
                  ? 'border-ui-accent text-ui-accent bg-ui-panel font-semibold'
                  : 'border-transparent text-ui-muted hover:text-ui-text'
              }`}
            >
              {tab === 'a11y' ? 'A11y' : tab}
            </button>
          ))}
        </div>

        <div className="p-3 flex-1 overflow-y-auto">
          {inspectorTab === 'design' ? (
            <div>
              <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">PAGE PROPERTIES</div>
              <div className="p-2.5 rounded bg-ui-bg border border-ui-border flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-ui-muted">Background</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded border border-ui-border bg-[#1e1e1e]" />
                    <span className="font-mono text-[11px]">#1E1E1E</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 text-center text-ui-muted text-xs">
                Select an object on the canvas to inspect and edit its properties.
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="text-[11px] font-semibold text-ui-muted tracking-wider">PROTOTYPE SETTINGS</div>
              <div className="p-2.5 rounded bg-ui-bg border border-ui-border flex flex-col gap-2">
                <span className="text-ui-muted text-[10px]">Starting Frame</span>
                <select
                  value={doc.startingFrameId || allFrames[0]?.id || ''}
                  onChange={(e) => setStartingFrame(e.target.value)}
                  className="bg-ui-panel border border-ui-border rounded px-2 py-1 text-xs text-ui-text outline-none"
                >
                  {allFrames.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={openPrototype}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium flex items-center justify-center gap-2 text-xs transition-colors shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Present Prototype</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    );
  }

  const isRect = selectedNode.type === 'rectangle';
  const isPoly = selectedNode.type === 'polygon';
  const isStar = selectedNode.type === 'star';
  const isArrow = selectedNode.type === 'arrow';
  const isText = selectedNode.type === 'text';
  const isImage = selectedNode.type === 'image';
  const isFrame = selectedNode.type === 'frame';
  const isComp = selectedNode.type === 'component';
  const isInst = selectedNode.type === 'instance';

  const findMasterComponent = (nodes: SceneNode[], compId: string): ComponentNode | null => {
    for (const n of nodes) {
      if (n.type === 'component' && (n as ComponentNode).componentId === compId) {
        return n as ComponentNode;
      }
      if (n.children) {
        const res = findMasterComponent(n.children, compId);
        if (res) return res;
      }
    }
    return null;
  };

  const masterComp = isInst
    ? doc.pages.reduce<ComponentNode | null>(
        (found, p) => found || findMasterComponent(p.nodes, (selectedNode as InstanceNode).componentId),
        null
      )
    : null;

  const getFramePadding = (): [number, number, number, number] => {
    if (selectedNode.type !== 'frame') return [0, 0, 0, 0];
    const pad = (selectedNode as FrameNode).padding;
    if (!pad) return [0, 0, 0, 0];
    if (Array.isArray(pad)) return pad;
    return [pad, pad, pad, pad];
  };

  const setUnifiedPadding = (val: number) => {
    updateNode(selectedNode.id, { padding: [val, val, val, val] });
  };

  const setIndividualPadding = (idx: 0 | 1 | 2 | 3, val: number) => {
    const current = [...getFramePadding()] as [number, number, number, number];
    current[idx] = Math.max(0, val);
    updateNode(selectedNode.id, { padding: current });
  };

  const getConstraints = (): Constraints => {
    return selectedNode.constraints || { horizontal: 'left', vertical: 'top' };
  };

  const updateConstraints = (updates: Partial<Constraints>) => {
    updateNode(selectedNode.id, {
      constraints: { ...getConstraints(), ...updates },
    });
  };

  // Helper for Fills
  const addFill = () => {
    const newFill: PaintStyle = {
      id: `f_${Date.now()}`,
      type: 'solid',
      color: '#0d99ff',
      opacity: 1,
      visible: true,
    };
    updateNode(selectedNode.id, { fills: [...(selectedNode.fills || []), newFill] });
  };

  const updateFill = (index: number, updates: Partial<PaintStyle>) => {
    const fills = [...(selectedNode.fills || [])];
    fills[index] = { ...fills[index], ...updates };
    updateNode(selectedNode.id, { fills });
  };

  const removeFill = (index: number) => {
    const fills = selectedNode.fills.filter((_, i) => i !== index);
    updateNode(selectedNode.id, { fills });
  };

  // Helper for Strokes
  const addStroke = () => {
    const newStroke: StrokeStyle = {
      id: `s_${Date.now()}`,
      color: '#000000',
      width: 1,
      align: 'inside',
      style: 'solid',
      opacity: 1,
      visible: true,
    };
    updateNode(selectedNode.id, { strokes: [...(selectedNode.strokes || []), newStroke] });
  };

  const updateStroke = (index: number, updates: Partial<StrokeStyle>) => {
    const strokes = [...(selectedNode.strokes || [])];
    strokes[index] = { ...strokes[index], ...updates };
    updateNode(selectedNode.id, { strokes });
  };

  const removeStroke = (index: number) => {
    const strokes = selectedNode.strokes.filter((_, i) => i !== index);
    updateNode(selectedNode.id, { strokes });
  };

  // Helper for Effects
  const addEffect = (type: 'drop-shadow' | 'layer-blur' = 'drop-shadow') => {
    const newEffect: EffectStyle = {
      id: `eff_${Date.now()}`,
      type,
      color: 'rgba(0, 0, 0, 0.4)',
      x: 0,
      y: 4,
      blur: 12,
      spread: 0,
      visible: true,
    };
    updateNode(selectedNode.id, { effects: [...(selectedNode.effects || []), newEffect] });
  };

  const updateEffect = (index: number, updates: Partial<EffectStyle>) => {
    const effects = [...(selectedNode.effects || [])];
    effects[index] = { ...effects[index], ...updates };
    updateNode(selectedNode.id, { effects });
  };

  const removeEffect = (index: number) => {
    const effects = selectedNode.effects.filter((_, i) => i !== index);
    updateNode(selectedNode.id, { effects });
  };

  // Corner radii handling
  const getCornerRadii = (): [number, number, number, number] => {
    if (!isRect) return [0, 0, 0, 0];
    const r = (selectedNode as RectangleNode).cornerRadius;
    if (Array.isArray(r)) return r;
    const n = Number(r || 0);
    return [n, n, n, n];
  };

  const setUnifiedRadius = (val: number) => {
    updateNode(selectedNode.id, { cornerRadius: Math.max(0, val) });
  };

  const setIndividualRadius = (index: 0 | 1 | 2 | 3, val: number) => {
    const current = [...getCornerRadii()] as [number, number, number, number];
    current[index] = Math.max(0, val);
    updateNode(selectedNode.id, { cornerRadius: current });
  };

  const blendModes: BlendMode[] = [
    'normal',
    'multiply',
    'screen',
    'overlay',
    'darken',
    'lighten',
    'color-dodge',
    'color-burn',
    'hard-light',
    'soft-light',
    'difference',
  ];

  return (
    <aside className="w-72 bg-ui-panel border-l border-ui-border flex flex-col select-none text-xs text-ui-text z-30 overflow-y-auto">
      {/* Top Tab Bar: Design | Prototype | Code | A11y */}
      <div className="flex border-b border-ui-border bg-ui-bg text-xs shrink-0">
        {(['design', 'prototype', 'code', 'a11y'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setInspectorTab(tab)}
            className={`flex-1 py-2 font-medium capitalize text-center border-b-2 transition-colors ${
              inspectorTab === tab
                ? 'border-ui-accent text-ui-accent bg-ui-panel font-semibold'
                : 'border-transparent text-ui-muted hover:text-ui-text'
            }`}
          >
            {tab === 'a11y' ? 'A11y' : tab}
          </button>
        ))}
      </div>

      {/* Header */}
      <div className="p-3 border-b border-ui-border font-semibold flex items-center justify-between">
        <span className="truncate">{selectedNode.name}</span>
        <span className="text-[10px] text-ui-accent uppercase font-mono px-1.5 py-0.5 rounded bg-ui-hover">
          {selectedNode.type}
        </span>
      </div>

      {inspectorTab === 'prototype' ? (
        <div className="p-3 flex flex-col gap-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted tracking-wider">
            <span>INTERACTIONS</span>
            <button
              onClick={() => {
                const newInteraction: PrototypeInteraction = {
                  id: `inter_${Date.now()}`,
                  trigger: 'click',
                  action: 'navigate',
                  targetFrameId: allFrames[0]?.id,
                  transition: 'dissolve',
                  duration: 300,
                  easing: 'ease-out',
                };
                addInteraction(selectedNode.id, newInteraction);
              }}
              title="Add Interaction"
              className="px-2 py-0.5 rounded bg-ui-accent hover:bg-ui-accent-hover text-white transition-colors flex items-center gap-1 text-[10px] font-medium"
            >
              <Plus className="w-3 h-3" />
              <span>Interaction</span>
            </button>
          </div>

          {(!selectedNode.interactions || selectedNode.interactions.length === 0) ? (
            <div className="p-4 rounded bg-ui-bg border border-ui-border text-center text-ui-muted text-xs">
              <PlayCircle className="w-6 h-6 mx-auto mb-1 text-ui-muted opacity-50" />
              <p className="font-medium text-ui-text text-[11px]">No Interactions</p>
              <p className="text-[10px] mt-0.5">Click "+ Interaction" to connect frames, add triggers and animations.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {selectedNode.interactions.map((interaction, idx) => (
                <div
                  key={interaction.id}
                  className="p-2.5 rounded bg-ui-bg border border-ui-border flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ui-accent text-[11px]">
                      Interaction {idx + 1}
                    </span>
                    <button
                      onClick={() => removeInteraction(selectedNode.id, interaction.id)}
                      title="Remove Interaction"
                      className="p-0.5 rounded text-ui-muted hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Trigger selector */}
                  <div className="flex items-center justify-between">
                    <span className="text-ui-muted text-[10px]">Trigger</span>
                    <select
                      value={interaction.trigger}
                      onChange={(e) => {
                        const updated = { ...interaction, trigger: e.target.value as TriggerType };
                        const current = [...(selectedNode.interactions || [])];
                        current[idx] = updated;
                        updateNode(selectedNode.id, { interactions: current });
                      }}
                      className="bg-ui-panel border border-ui-border rounded px-1.5 py-0.5 text-[11px] text-ui-text outline-none"
                    >
                      <option value="click">On Click</option>
                      <option value="hover">On Hover</option>
                      <option value="drag">On Drag</option>
                      <option value="mouse-enter">Mouse Enter</option>
                      <option value="mouse-leave">Mouse Leave</option>
                    </select>
                  </div>

                  {/* Action selector */}
                  <div className="flex items-center justify-between">
                    <span className="text-ui-muted text-[10px]">Action</span>
                    <select
                      value={interaction.action}
                      onChange={(e) => {
                        const updated = { ...interaction, action: e.target.value as ActionType };
                        const current = [...(selectedNode.interactions || [])];
                        current[idx] = updated;
                        updateNode(selectedNode.id, { interactions: current });
                      }}
                      className="bg-ui-panel border border-ui-border rounded px-1.5 py-0.5 text-[11px] text-ui-text outline-none"
                    >
                      <option value="navigate">Navigate To</option>
                      <option value="open-overlay">Open Overlay</option>
                      <option value="close-overlay">Close Overlay</option>
                      <option value="back">Go Back</option>
                    </select>
                  </div>

                  {/* Destination Target Frame */}
                  {(interaction.action === 'navigate' || interaction.action === 'open-overlay') && (
                    <div className="flex items-center justify-between">
                      <span className="text-ui-muted text-[10px]">Destination</span>
                      <select
                        value={interaction.targetFrameId || ''}
                        onChange={(e) => {
                          const updated = { ...interaction, targetFrameId: e.target.value };
                          const current = [...(selectedNode.interactions || [])];
                          current[idx] = updated;
                          updateNode(selectedNode.id, { interactions: current });
                        }}
                        className="bg-ui-panel border border-ui-border rounded px-1.5 py-0.5 text-[11px] text-ui-text outline-none max-w-[130px] truncate"
                      >
                        <option value="" disabled>Choose Frame...</option>
                        {allFrames.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Animation / Transition */}
                  <div className="flex items-center justify-between">
                    <span className="text-ui-muted text-[10px]">Animation</span>
                    <select
                      value={interaction.transition}
                      onChange={(e) => {
                        const updated = { ...interaction, transition: e.target.value as TransitionType };
                        const current = [...(selectedNode.interactions || [])];
                        current[idx] = updated;
                        updateNode(selectedNode.id, { interactions: current });
                      }}
                      className="bg-ui-panel border border-ui-border rounded px-1.5 py-0.5 text-[11px] text-ui-text outline-none"
                    >
                      <option value="instant">Instant</option>
                      <option value="dissolve">Dissolve</option>
                      <option value="slide-in">Slide In</option>
                      <option value="slide-out">Slide Out</option>
                      <option value="smart-animate">Smart Animate</option>
                    </select>
                  </div>

                  {/* Duration */}
                  {interaction.transition !== 'instant' && (
                    <div className="flex items-center justify-between">
                      <span className="text-ui-muted text-[10px]">Duration</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="50"
                          max="3000"
                          step="50"
                          value={interaction.duration || 300}
                          onChange={(e) => {
                            const updated = { ...interaction, duration: Number(e.target.value) };
                            const current = [...(selectedNode.interactions || [])];
                            current[idx] = updated;
                            updateNode(selectedNode.id, { interactions: current });
                          }}
                          className="w-16 bg-ui-panel border border-ui-border rounded px-1 py-0.5 text-right font-mono text-[10px] text-ui-text outline-none"
                        />
                        <span className="text-[10px] text-ui-muted">ms</span>
                      </div>
                    </div>
                  )}

                  {/* Easing */}
                  {interaction.transition !== 'instant' && (
                    <div className="flex items-center justify-between">
                      <span className="text-ui-muted text-[10px]">Easing</span>
                      <select
                        value={interaction.easing || 'ease-out'}
                        onChange={(e) => {
                          const updated = { ...interaction, easing: e.target.value as TransitionEasing };
                          const current = [...(selectedNode.interactions || [])];
                          current[idx] = updated;
                          updateNode(selectedNode.id, { interactions: current });
                        }}
                        className="bg-ui-panel border border-ui-border rounded px-1.5 py-0.5 text-[11px] text-ui-text outline-none"
                      >
                        <option value="linear">Linear</option>
                        <option value="ease-in">Ease In</option>
                        <option value="ease-out">Ease Out</option>
                        <option value="ease-in-out">Ease In Out</option>
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-3 flex flex-col gap-4">
        {/* Master Component Controls */}
        {isComp && (
          <div className="p-2.5 rounded bg-purple-950/30 border border-purple-500/40 flex flex-col gap-2">
            <div className="flex items-center justify-between text-purple-400 font-semibold text-[11px]">
              <span className="flex items-center gap-1">
                <span>❖</span> MASTER COMPONENT
              </span>
              <button
                onClick={() => insertComponentInstance((selectedNode as ComponentNode).componentId)}
                className="text-[10px] bg-purple-600 hover:bg-purple-700 text-white px-2 py-0.5 rounded transition-colors"
              >
                + Instance
              </button>
            </div>
            <p className="text-[10px] text-ui-muted">
              Editing this component automatically updates all linked instances across the project.
            </p>

            {/* Exposed Component Properties */}
            <div className="border-t border-purple-500/20 pt-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] text-ui-muted font-medium">
                <span>EXPOSED PROPERTIES</span>
                <button
                  onClick={() => {
                    const propName = prompt('Enter text property name (e.g., Label):');
                    if (!propName) return;
                    const textChild = (selectedNode as ComponentNode).children.find((c) => c.type === 'text');
                    const newProp: ComponentProperty = {
                      id: `prop_${Date.now()}`,
                      name: propName,
                      type: 'text',
                      defaultValue: textChild ? (textChild as any).text : 'Sample',
                      nodeTargetId: textChild?.id,
                      nodeTargetField: 'text',
                    };
                    updateComponentProperty((selectedNode as ComponentNode).componentId, newProp);
                  }}
                  className="text-purple-400 hover:underline text-[10px]"
                >
                  + Add Property
                </button>
              </div>

              {((selectedNode as ComponentNode).properties || []).map((prop) => (
                <div key={prop.id} className="flex items-center justify-between bg-ui-bg/70 px-2 py-1 rounded text-[11px]">
                  <span className="text-ui-text font-mono">{prop.name}</span>
                  <span className="text-[10px] text-ui-muted capitalize">{prop.type}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Component Instance Controls */}
        {isInst && (
          <div className="p-2.5 rounded bg-cyan-950/30 border border-cyan-500/40 flex flex-col gap-2">
            <div className="flex items-center justify-between text-cyan-400 font-semibold text-[11px]">
              <span className="flex items-center gap-1">
                <span>◇</span> INSTANCE
              </span>
              <button
                onClick={detachSelectedInstance}
                className="text-[10px] bg-ui-hover hover:bg-red-500/80 hover:text-white text-ui-text px-2 py-0.5 rounded transition-colors border border-ui-border"
              >
                Detach
              </button>
            </div>
            <div className="text-[10px] text-ui-muted flex items-center justify-between">
              <span>Main: {masterComp ? masterComp.name.replace(/^❖\s*/, '') : 'Linked Component'}</span>
              {masterComp && (
                <button
                  onClick={() => setSelectedIds([masterComp.id])}
                  className="text-cyan-400 hover:underline"
                >
                  Go to Main
                </button>
              )}
            </div>

            {/* Overrides and Property Values */}
            {masterComp && masterComp.properties && masterComp.properties.length > 0 && (
              <div className="border-t border-cyan-500/20 pt-2 flex flex-col gap-2">
                <span className="text-[10px] text-ui-muted font-medium">COMPONENT VALUES</span>
                {masterComp.properties.map((prop) => {
                  const currentVal =
                    (selectedNode as InstanceNode).propertyValues?.[prop.name] ?? prop.defaultValue;

                  if (prop.type === 'text') {
                    return (
                      <div key={prop.id} className="flex flex-col gap-1">
                        <span className="text-[10px] text-ui-muted">{prop.name}</span>
                        <input
                          type="text"
                          value={String(currentVal)}
                          onChange={(e) => {
                            const updatedVals = {
                              ...((selectedNode as InstanceNode).propertyValues || {}),
                              [prop.name]: e.target.value,
                            };
                            updateNode(selectedNode.id, { propertyValues: updatedVals });
                          }}
                          className="bg-ui-bg border border-ui-border rounded px-2 py-1 text-xs text-ui-text outline-none"
                        />
                      </div>
                    );
                  }

                  if (prop.type === 'boolean') {
                    return (
                      <div key={prop.id} className="flex items-center justify-between">
                        <span className="text-[11px] text-ui-text">{prop.name}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(currentVal)}
                          onChange={(e) => {
                            const updatedVals = {
                              ...((selectedNode as InstanceNode).propertyValues || {}),
                              [prop.name]: e.target.checked,
                            };
                            updateNode(selectedNode.id, { propertyValues: updatedVals });
                          }}
                          className="rounded accent-cyan-400 cursor-pointer"
                        />
                      </div>
                    );
                  }

                  return null;
                })}
              </div>
            )}
          </div>
        )}

        {/* Transform / Geometry */}
        <div>
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">LAYOUT & POSITION</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">X</span>
              <input
                type="number"
                value={Math.round(selectedNode.x)}
                onChange={(e) => updateNode(selectedNode.id, { x: Number(e.target.value) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">Y</span>
              <input
                type="number"
                value={Math.round(selectedNode.y)}
                onChange={(e) => updateNode(selectedNode.id, { y: Number(e.target.value) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">W</span>
              <input
                type="number"
                value={Math.round(selectedNode.width)}
                onChange={(e) => updateNode(selectedNode.id, { width: Math.max(1, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">H</span>
              <input
                type="number"
                value={Math.round(selectedNode.height)}
                onChange={(e) => updateNode(selectedNode.id, { height: Math.max(1, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
          </div>

          {/* Rotation & Blend Mode */}
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted text-[11px] w-12 flex items-center gap-1">
                <RotateCw className="w-3 h-3" />
              </span>
              <input
                type="number"
                value={Math.round(selectedNode.rotation || 0)}
                onChange={(e) => updateNode(selectedNode.id, { rotation: Number(e.target.value) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
              <span className="text-ui-muted text-[10px] ml-0.5">°</span>
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <select
                value={selectedNode.blendMode || 'normal'}
                onChange={(e) => updateNode(selectedNode.id, { blendMode: e.target.value as BlendMode })}
                className="w-full bg-transparent outline-none capitalize text-ui-text text-[11px]"
              >
                {blendModes.map((bm) => (
                  <option key={bm} value={bm} className="bg-ui-panel text-ui-text">
                    {bm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Corner radius for rectangles */}
          {isRect && (
            <div className="mt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-ui-muted text-[11px]">Corner Radius</span>
                <button
                  onClick={() => setExpandedRadii(!expandedRadii)}
                  className="text-[10px] text-ui-accent hover:underline"
                >
                  {expandedRadii ? 'Unified' : 'Individual'}
                </button>
              </div>

              {!expandedRadii ? (
                <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                  <span className="text-ui-muted text-[11px] w-16">All</span>
                  <input
                    type="number"
                    value={getCornerRadii()[0]}
                    onChange={(e) => setUnifiedRadius(Number(e.target.value))}
                    className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1">
                  {(['TL', 'TR', 'BR', 'BL'] as const).map((lbl, idx) => (
                    <div key={lbl} className="flex flex-col bg-ui-bg border border-ui-border rounded p-1">
                      <span className="text-[9px] text-ui-muted text-center">{lbl}</span>
                      <input
                        type="number"
                        value={getCornerRadii()[idx as 0 | 1 | 2 | 3]}
                        onChange={(e) => setIndividualRadius(idx as 0 | 1 | 2 | 3, Number(e.target.value))}
                        className="w-full bg-transparent text-center outline-none font-mono text-ui-text text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Polygon sides */}
          {isPoly && (
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1 mt-2">
              <span className="text-ui-muted text-[11px] w-20">Sides</span>
              <input
                type="number"
                min="3"
                max="24"
                value={(selectedNode as PolygonNode).sides || 3}
                onChange={(e) => updateNode(selectedNode.id, { sides: Math.max(3, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
          )}

          {/* Star points and ratio */}
          {isStar && (
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                <span className="text-ui-muted text-[11px] w-20">Points</span>
                <input
                  type="number"
                  min="3"
                  max="32"
                  value={(selectedNode as StarNode).points || 5}
                  onChange={(e) => updateNode(selectedNode.id, { points: Math.max(3, Number(e.target.value)) })}
                  className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                />
              </div>
              <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                <span className="text-ui-muted text-[11px] w-20">Inner %</span>
                <input
                  type="number"
                  min="10"
                  max="90"
                  value={Math.round(((selectedNode as StarNode).innerRadiusRatio ?? 0.38) * 100)}
                  onChange={(e) =>
                    updateNode(selectedNode.id, {
                      innerRadiusRatio: Math.max(0.1, Number(e.target.value) / 100),
                    })
                  }
                  className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                />
              </div>
            </div>
          )}

          {/* Arrow size */}
          {isArrow && (
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1 mt-2">
              <span className="text-ui-muted text-[11px] w-20">Head Size</span>
              <input
                type="number"
                min="6"
                max="40"
                value={(selectedNode as ArrowNode).arrowSize || 14}
                onChange={(e) => updateNode(selectedNode.id, { arrowSize: Math.max(6, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
          )}
        </div>

        {/* Frame & Auto Layout Panel */}
        {isFrame && (
          <div className="flex flex-col gap-3 border-t border-ui-border pt-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-ui-muted tracking-wider">FRAME PRESETS</span>
            </div>
            {/* Device Frame Presets Dropdown */}
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted text-[11px] w-14">Preset</span>
              <select
                onChange={(e) => {
                  const p = FRAME_PRESETS.find((preset) => preset.id === e.target.value);
                  if (p) {
                    updateNode(selectedNode.id, { width: p.width, height: p.height, name: p.name });
                  }
                }}
                defaultValue=""
                className="w-full bg-transparent outline-none text-ui-text text-[11px]"
              >
                <option value="" disabled className="bg-ui-panel">Choose Preset...</option>
                <optgroup label="Desktop" className="bg-ui-panel">
                  {FRAME_PRESETS.filter((p) => p.category === 'Desktop').map((p) => (
                    <option key={p.id} value={p.id} className="bg-ui-panel">
                      {p.name} ({p.width}x{p.height})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Tablet" className="bg-ui-panel">
                  {FRAME_PRESETS.filter((p) => p.category === 'Tablet').map((p) => (
                    <option key={p.id} value={p.id} className="bg-ui-panel">
                      {p.name} ({p.width}x{p.height})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Mobile" className="bg-ui-panel">
                  {FRAME_PRESETS.filter((p) => p.category === 'Mobile').map((p) => (
                    <option key={p.id} value={p.id} className="bg-ui-panel">
                      {p.name} ({p.width}x{p.height})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Social" className="bg-ui-panel">
                  {FRAME_PRESETS.filter((p) => p.category === 'Social').map((p) => (
                    <option key={p.id} value={p.id} className="bg-ui-panel">
                      {p.name} ({p.width}x{p.height})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Clip Content Toggle */}
            <div className="flex items-center justify-between">
              <span className="text-ui-muted text-[11px]">Clip Content</span>
              <input
                type="checkbox"
                checked={(selectedNode as FrameNode).clipContent ?? true}
                onChange={(e) => updateNode(selectedNode.id, { clipContent: e.target.checked })}
                className="rounded accent-ui-accent cursor-pointer"
              />
            </div>

            {/* Auto Layout Controls */}
            <div className="border-t border-ui-border/60 pt-2 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-ui-muted tracking-wider">AUTO LAYOUT</span>
              </div>

              {/* Layout Direction */}
              <div className="flex items-center bg-ui-bg border border-ui-border rounded p-0.5">
                {(
                  [
                    { mode: 'none', label: 'None' },
                    { mode: 'horizontal', label: 'Horizontal →' },
                    { mode: 'vertical', label: 'Vertical ↓' },
                  ] as const
                ).map(({ mode, label }) => {
                  const isActive = ((selectedNode as FrameNode).layoutMode || 'none') === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => updateNode(selectedNode.id, { layoutMode: mode })}
                      className={`flex-1 py-1 rounded text-center text-[10px] transition-colors ${
                        isActive ? 'bg-ui-active text-white font-medium shadow-sm' : 'text-ui-muted hover:text-ui-text'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* When Auto Layout is active */}
              {((selectedNode as FrameNode).layoutMode && (selectedNode as FrameNode).layoutMode !== 'none') && (
                <div className="flex flex-col gap-2 mt-1">
                  {/* Wrap Toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-ui-muted text-[11px]">Wrap Content</span>
                    <input
                      type="checkbox"
                      checked={Boolean((selectedNode as FrameNode).layoutWrap)}
                      onChange={(e) => updateNode(selectedNode.id, { layoutWrap: e.target.checked })}
                      className="rounded accent-ui-accent cursor-pointer"
                    />
                  </div>

                  {/* Gap / Item Spacing */}
                  <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                    <span className="text-ui-muted text-[11px] w-20">Item Gap</span>
                    <input
                      type="number"
                      min="0"
                      value={(selectedNode as FrameNode).itemSpacing ?? 8}
                      onChange={(e) => updateNode(selectedNode.id, { itemSpacing: Math.max(0, Number(e.target.value)) })}
                      className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                    />
                    <span className="text-ui-muted text-[10px] ml-1">px</span>
                  </div>

                  {/* Padding */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-ui-muted text-[11px]">Padding</span>
                      <button
                        onClick={() => setExpandedPadding(!expandedPadding)}
                        className="text-[10px] text-ui-accent hover:underline"
                      >
                        {expandedPadding ? 'Unified' : 'Individual'}
                      </button>
                    </div>

                    {!expandedPadding ? (
                      <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                        <span className="text-ui-muted text-[11px] w-16">All</span>
                        <input
                          type="number"
                          min="0"
                          value={getFramePadding()[0]}
                          onChange={(e) => setUnifiedPadding(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                        />
                        <span className="text-ui-muted text-[10px] ml-1">px</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-1">
                        {(['Top', 'Right', 'Bottom', 'Left'] as const).map((lbl, idx) => (
                          <div key={lbl} className="flex flex-col bg-ui-bg border border-ui-border rounded p-1">
                            <span className="text-[9px] text-ui-muted text-center">{lbl[0]}</span>
                            <input
                              type="number"
                              min="0"
                              value={getFramePadding()[idx as 0 | 1 | 2 | 3]}
                              onChange={(e) => setIndividualPadding(idx as 0 | 1 | 2 | 3, Number(e.target.value))}
                              className="w-full bg-transparent text-center outline-none font-mono text-ui-text text-[11px]"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Primary Axis Alignment & Distribution */}
                  <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                    <span className="text-ui-muted text-[11px] w-20">Distribution</span>
                    <select
                      value={(selectedNode as FrameNode).primaryAxisAlign || 'start'}
                      onChange={(e) => updateNode(selectedNode.id, { primaryAxisAlign: e.target.value as PrimaryAxisAlign })}
                      className="w-full bg-transparent outline-none text-ui-text text-[11px]"
                    >
                      <option value="start" className="bg-ui-panel">Start</option>
                      <option value="center" className="bg-ui-panel">Center</option>
                      <option value="end" className="bg-ui-panel">End</option>
                      <option value="space-between" className="bg-ui-panel">Space Between</option>
                    </select>
                  </div>

                  {/* Counter Axis Alignment */}
                  <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                    <span className="text-ui-muted text-[11px] w-20">Align</span>
                    <select
                      value={(selectedNode as FrameNode).counterAxisAlign || 'start'}
                      onChange={(e) => updateNode(selectedNode.id, { counterAxisAlign: e.target.value as CounterAxisAlign })}
                      className="w-full bg-transparent outline-none text-ui-text text-[11px]"
                    >
                      <option value="start" className="bg-ui-panel">Start</option>
                      <option value="center" className="bg-ui-panel">Center</option>
                      <option value="end" className="bg-ui-panel">End</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Responsive Sizing, Constraints & Min/Max */}
        <div className="border-t border-ui-border pt-3 flex flex-col gap-2">
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider">RESPONSIVE & SIZING</div>
          
          {/* Horizontal Sizing Mode */}
          <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
            <span className="text-ui-muted text-[11px] w-20">Width</span>
            <select
              value={selectedNode.layoutSizingHorizontal || 'fixed'}
              onChange={(e) => updateNode(selectedNode.id, { layoutSizingHorizontal: e.target.value as SizingMode })}
              className="w-full bg-transparent outline-none capitalize text-ui-text text-[11px]"
            >
              <option value="fixed" className="bg-ui-panel">Fixed Width</option>
              {isFrame && <option value="hug" className="bg-ui-panel">Hug Contents</option>}
              <option value="fill" className="bg-ui-panel">Fill Container</option>
            </select>
          </div>

          {/* Vertical Sizing Mode */}
          <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
            <span className="text-ui-muted text-[11px] w-20">Height</span>
            <select
              value={selectedNode.layoutSizingVertical || 'fixed'}
              onChange={(e) => updateNode(selectedNode.id, { layoutSizingVertical: e.target.value as SizingMode })}
              className="w-full bg-transparent outline-none capitalize text-ui-text text-[11px]"
            >
              <option value="fixed" className="bg-ui-panel">Fixed Height</option>
              {isFrame && <option value="hug" className="bg-ui-panel">Hug Contents</option>}
              <option value="fill" className="bg-ui-panel">Fill Container</option>
            </select>
          </div>

          {/* Constraints (for children inside frames or artboards) */}
          <div className="grid grid-cols-2 gap-2 mt-1">
            <div className="flex flex-col bg-ui-bg border border-ui-border rounded p-1.5">
              <span className="text-[10px] text-ui-muted mb-1">H-Constraint</span>
              <select
                value={getConstraints().horizontal}
                onChange={(e) => updateConstraints({ horizontal: e.target.value as any })}
                className="bg-transparent outline-none capitalize text-ui-text text-[11px]"
              >
                <option value="left" className="bg-ui-panel">Left</option>
                <option value="center" className="bg-ui-panel">Center</option>
                <option value="right" className="bg-ui-panel">Right</option>
                <option value="scale" className="bg-ui-panel">Scale</option>
                <option value="left-right" className="bg-ui-panel">Left & Right</option>
              </select>
            </div>

            <div className="flex flex-col bg-ui-bg border border-ui-border rounded p-1.5">
              <span className="text-[10px] text-ui-muted mb-1">V-Constraint</span>
              <select
                value={getConstraints().vertical}
                onChange={(e) => updateConstraints({ vertical: e.target.value as any })}
                className="bg-transparent outline-none capitalize text-ui-text text-[11px]"
              >
                <option value="top" className="bg-ui-panel">Top</option>
                <option value="center" className="bg-ui-panel">Center</option>
                <option value="bottom" className="bg-ui-panel">Bottom</option>
                <option value="scale" className="bg-ui-panel">Scale</option>
                <option value="top-bottom" className="bg-ui-panel">Top & Bottom</option>
              </select>
            </div>
          </div>

          {/* Min / Max Dimensions */}
          <div className="grid grid-cols-2 gap-2 mt-1">
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-10 text-[10px]">Min W</span>
              <input
                type="number"
                placeholder="None"
                value={selectedNode.minWidth ?? ''}
                onChange={(e) => updateNode(selectedNode.id, { minWidth: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text text-[11px]"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-10 text-[10px]">Max W</span>
              <input
                type="number"
                placeholder="None"
                value={selectedNode.maxWidth ?? ''}
                onChange={(e) => updateNode(selectedNode.id, { maxWidth: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text text-[11px]"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-10 text-[10px]">Min H</span>
              <input
                type="number"
                placeholder="None"
                value={selectedNode.minHeight ?? ''}
                onChange={(e) => updateNode(selectedNode.id, { minHeight: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text text-[11px]"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-10 text-[10px]">Max H</span>
              <input
                type="number"
                placeholder="None"
                value={selectedNode.maxHeight ?? ''}
                onChange={(e) => updateNode(selectedNode.id, { maxHeight: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* Typography */}
        {isText && (
          <div>
            <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">TYPOGRAPHY</div>
            <div className="flex flex-col gap-2">
              <textarea
                value={(selectedNode as TextNode).text}
                onChange={(e) => updateNode(selectedNode.id, { text: e.target.value })}
                rows={2}
                className="w-full bg-ui-bg border border-ui-border rounded p-1.5 text-xs text-ui-text outline-none resize-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                  <span className="text-ui-muted text-[11px] w-12">Font</span>
                  <select
                    value={(selectedNode as TextNode).fontFamily || 'Inter, sans-serif'}
                    onChange={(e) => updateNode(selectedNode.id, { fontFamily: e.target.value })}
                    className="w-full bg-transparent outline-none text-ui-text text-[11px]"
                  >
                    <option value="Inter, sans-serif" className="bg-ui-panel">Inter</option>
                    <option value="Roboto, sans-serif" className="bg-ui-panel">Roboto</option>
                    <option value="Helvetica, Arial, sans-serif" className="bg-ui-panel">Helvetica</option>
                    <option value="Georgia, serif" className="bg-ui-panel">Georgia</option>
                    <option value="monospace" className="bg-ui-panel">Monospace</option>
                  </select>
                </div>
                <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                  <span className="text-ui-muted text-[11px] w-10">Size</span>
                  <input
                    type="number"
                    value={(selectedNode as TextNode).fontSize || 16}
                    onChange={(e) => updateNode(selectedNode.id, { fontSize: Math.max(8, Number(e.target.value)) })}
                    className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                  <span className="text-ui-muted text-[11px] w-14">Weight</span>
                  <select
                    value={(selectedNode as TextNode).fontWeight || 400}
                    onChange={(e) => updateNode(selectedNode.id, { fontWeight: Number(e.target.value) })}
                    className="w-full bg-transparent outline-none text-ui-text text-[11px]"
                  >
                    <option value={300} className="bg-ui-panel">300 (Light)</option>
                    <option value={400} className="bg-ui-panel">400 (Regular)</option>
                    <option value={500} className="bg-ui-panel">500 (Medium)</option>
                    <option value={600} className="bg-ui-panel">600 (Semi-Bold)</option>
                    <option value={700} className="bg-ui-panel">700 (Bold)</option>
                  </select>
                </div>
                <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                  <span className="text-ui-muted text-[11px] w-12">Height</span>
                  <input
                    type="number"
                    value={Math.round((selectedNode as TextNode).lineHeight || 20)}
                    onChange={(e) => updateNode(selectedNode.id, { lineHeight: Math.max(8, Number(e.target.value)) })}
                    className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                  />
                </div>
              </div>

              {/* Text align and decorations */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center bg-ui-bg border border-ui-border rounded p-0.5 flex-1">
                  <button
                    onClick={() => updateNode(selectedNode.id, { textAlign: 'left' })}
                    className={`flex-1 py-1 rounded text-center text-[10px] ${
                      (selectedNode as TextNode).textAlign === 'left' ? 'bg-ui-active text-white font-medium' : 'text-ui-muted'
                    }`}
                  >
                    Left
                  </button>
                  <button
                    onClick={() => updateNode(selectedNode.id, { textAlign: 'center' })}
                    className={`flex-1 py-1 rounded text-center text-[10px] ${
                      (selectedNode as TextNode).textAlign === 'center' ? 'bg-ui-active text-white font-medium' : 'text-ui-muted'
                    }`}
                  >
                    Center
                  </button>
                  <button
                    onClick={() => updateNode(selectedNode.id, { textAlign: 'right' })}
                    className={`flex-1 py-1 rounded text-center text-[10px] ${
                      (selectedNode as TextNode).textAlign === 'right' ? 'bg-ui-active text-white font-medium' : 'text-ui-muted'
                    }`}
                  >
                    Right
                  </button>
                </div>
                <div className="flex items-center bg-ui-bg border border-ui-border rounded p-0.5">
                  <button
                    onClick={() =>
                      updateNode(selectedNode.id, {
                        textDecoration: (selectedNode as TextNode).textDecoration === 'underline' ? 'none' : 'underline',
                      })
                    }
                    className={`p-1 rounded ${
                      (selectedNode as TextNode).textDecoration === 'underline' ? 'bg-ui-active text-white' : 'text-ui-muted'
                    }`}
                  >
                    <Underline className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() =>
                      updateNode(selectedNode.id, {
                        textDecoration: (selectedNode as TextNode).textDecoration === 'line-through' ? 'none' : 'line-through',
                      })
                    }
                    className={`p-1 rounded ${
                      (selectedNode as TextNode).textDecoration === 'line-through' ? 'bg-ui-active text-white' : 'text-ui-muted'
                    }`}
                  >
                    <Strikethrough className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FILLS SECTION (Multiple Fills & Gradients) */}
        {!isImage && (
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted tracking-wider mb-2">
              <span>FILLS ({selectedNode.fills?.length || 0})</span>
              <button
                onClick={addFill}
                title="Add Fill"
                className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {(selectedNode.fills || []).map((fill, idx) => (
                <div key={fill.id || idx} className="p-2 bg-ui-bg border border-ui-border rounded flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <select
                        value={fill.type}
                        onChange={(e) => updateFill(idx, { type: e.target.value as any })}
                        className="bg-transparent text-[11px] text-ui-text font-medium outline-none"
                      >
                        <option value="solid" className="bg-ui-panel">Solid</option>
                        <option value="gradient-linear" className="bg-ui-panel">Linear Gradient</option>
                        <option value="gradient-radial" className="bg-ui-panel">Radial Gradient</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateFill(idx, { visible: !fill.visible })}
                        className="p-0.5 text-ui-muted hover:text-ui-text"
                      >
                        {fill.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-ui-danger" />}
                      </button>
                      <button
                        onClick={() => removeFill(idx)}
                        className="p-0.5 text-ui-muted hover:text-ui-danger"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Fill Details */}
                  {fill.type === 'solid' && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={fill.color?.startsWith('#') ? fill.color : '#3b82f6'}
                          onChange={(e) => updateFill(idx, { color: e.target.value })}
                          className="w-5 h-5 rounded border-0 cursor-pointer p-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] uppercase">{fill.color || '#3b82f6'}</span>
                      </div>
                      <span className="text-ui-muted text-[10px] font-mono">100%</span>
                    </div>
                  )}

                  {fill.type === 'gradient-linear' && (
                    <div className="flex flex-col gap-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-ui-muted">Stops</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={fill.stops?.[0]?.color || '#3b82f6'}
                            onChange={(e) =>
                              updateFill(idx, {
                                stops: [
                                  { color: e.target.value, position: 0 },
                                  { color: fill.stops?.[1]?.color || '#8b5cf6', position: 1 },
                                ],
                              })
                            }
                            className="w-4 h-4 rounded border-0 cursor-pointer p-0 bg-transparent"
                          />
                          <span className="text-ui-muted">→</span>
                          <input
                            type="color"
                            value={fill.stops?.[1]?.color || '#8b5cf6'}
                            onChange={(e) =>
                              updateFill(idx, {
                                stops: [
                                  { color: fill.stops?.[0]?.color || '#3b82f6', position: 0 },
                                  { color: e.target.value, position: 1 },
                                ],
                              })
                            }
                            className="w-4 h-4 rounded border-0 cursor-pointer p-0 bg-transparent"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-ui-muted">Angle</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="360"
                            value={fill.angle ?? 180}
                            onChange={(e) => updateFill(idx, { angle: Number(e.target.value) })}
                            className="w-12 bg-ui-panel border border-ui-border rounded px-1 text-right font-mono text-[10px]"
                          />
                          <span>°</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {fill.type === 'gradient-radial' && (
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ui-muted">Radial Colors</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={fill.stops?.[0]?.color || '#ffffff'}
                          onChange={(e) =>
                            updateFill(idx, {
                              stops: [
                                { color: e.target.value, position: 0 },
                                { color: fill.stops?.[1]?.color || '#3b82f6', position: 1 },
                              ],
                            })
                          }
                          className="w-4 h-4 rounded border-0 cursor-pointer p-0 bg-transparent"
                        />
                        <span className="text-ui-muted">→</span>
                        <input
                          type="color"
                          value={fill.stops?.[1]?.color || '#3b82f6'}
                          onChange={(e) =>
                            updateFill(idx, {
                              stops: [
                                { color: fill.stops?.[0]?.color || '#ffffff', position: 0 },
                                { color: e.target.value, position: 1 },
                              ],
                            })
                          }
                          className="w-4 h-4 rounded border-0 cursor-pointer p-0 bg-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STROKES SECTION (Multiple Strokes & Dash Styles) */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted tracking-wider mb-2">
            <span>STROKES ({selectedNode.strokes?.length || 0})</span>
            <button
              onClick={addStroke}
              title="Add Stroke"
              className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {(selectedNode.strokes || []).map((stroke, idx) => (
              <div key={stroke.id || idx} className="p-2 bg-ui-bg border border-ui-border rounded flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={stroke.color?.startsWith('#') ? stroke.color : '#000000'}
                      onChange={(e) => updateStroke(idx, { color: e.target.value })}
                      className="w-5 h-5 rounded border-0 cursor-pointer p-0 bg-transparent"
                    />
                    <span className="font-mono text-[11px] uppercase">{stroke.color}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateStroke(idx, { visible: !stroke.visible })}
                      className="p-0.5 text-ui-muted hover:text-ui-text"
                    >
                      {stroke.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-ui-danger" />}
                    </button>
                    <button
                      onClick={() => removeStroke(idx)}
                      className="p-0.5 text-ui-muted hover:text-ui-danger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center bg-ui-panel border border-ui-border rounded px-1.5 py-0.5">
                    <span className="text-ui-muted text-[10px] w-10">Width</span>
                    <input
                      type="number"
                      min="0"
                      max="64"
                      value={stroke.width || 1}
                      onChange={(e) => updateStroke(idx, { width: Math.max(0, Number(e.target.value)) })}
                      className="w-full bg-transparent text-right outline-none font-mono text-ui-text text-[11px]"
                    />
                  </div>
                  <div className="flex items-center bg-ui-panel border border-ui-border rounded px-1.5 py-0.5">
                    <select
                      value={stroke.style || 'solid'}
                      onChange={(e) => updateStroke(idx, { style: e.target.value as any })}
                      className="w-full bg-transparent outline-none capitalize text-ui-text text-[11px]"
                    >
                      <option value="solid" className="bg-ui-panel">Solid</option>
                      <option value="dashed" className="bg-ui-panel">Dashed</option>
                      <option value="dotted" className="bg-ui-panel">Dotted</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EFFECTS SECTION (Drop Shadows & Layer Blurs) */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted tracking-wider mb-2">
            <span>EFFECTS ({selectedNode.effects?.length || 0})</span>
            <button
              onClick={() => addEffect('drop-shadow')}
              title="Add Drop Shadow"
              className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {(selectedNode.effects || []).map((eff, idx) => (
              <div key={eff.id || idx} className="p-2 bg-ui-bg border border-ui-border rounded flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <select
                    value={eff.type}
                    onChange={(e) => updateEffect(idx, { type: e.target.value as any })}
                    className="bg-transparent text-[11px] text-ui-text font-medium outline-none capitalize"
                  >
                    <option value="drop-shadow" className="bg-ui-panel">Drop Shadow</option>
                    <option value="layer-blur" className="bg-ui-panel">Layer Blur</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateEffect(idx, { visible: !eff.visible })}
                      className="p-0.5 text-ui-muted hover:text-ui-text"
                    >
                      {eff.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-ui-danger" />}
                    </button>
                    <button
                      onClick={() => removeEffect(idx)}
                      className="p-0.5 text-ui-muted hover:text-ui-danger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {eff.type === 'drop-shadow' && (
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="flex items-center bg-ui-panel border border-ui-border rounded px-1.5 py-0.5">
                      <span className="text-ui-muted">X</span>
                      <input
                        type="number"
                        value={eff.x ?? 0}
                        onChange={(e) => updateEffect(idx, { x: Number(e.target.value) })}
                        className="w-full bg-transparent text-right outline-none font-mono"
                      />
                    </div>
                    <div className="flex items-center bg-ui-panel border border-ui-border rounded px-1.5 py-0.5">
                      <span className="text-ui-muted">Y</span>
                      <input
                        type="number"
                        value={eff.y ?? 4}
                        onChange={(e) => updateEffect(idx, { y: Number(e.target.value) })}
                        className="w-full bg-transparent text-right outline-none font-mono"
                      />
                    </div>
                    <div className="flex items-center bg-ui-panel border border-ui-border rounded px-1.5 py-0.5">
                      <span className="text-ui-muted">Blur</span>
                      <input
                        type="number"
                        min="0"
                        value={eff.blur ?? 12}
                        onChange={(e) => updateEffect(idx, { blur: Math.max(0, Number(e.target.value)) })}
                        className="w-full bg-transparent text-right outline-none font-mono"
                      />
                    </div>
                  </div>
                )}

                {eff.type === 'layer-blur' && (
                  <div className="flex items-center bg-ui-panel border border-ui-border rounded px-2 py-1 text-[11px]">
                    <span className="text-ui-muted w-16">Radius</span>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={eff.blur ?? 8}
                      onChange={(e) => updateEffect(idx, { blur: Math.max(1, Number(e.target.value)) })}
                      className="w-full bg-transparent text-right outline-none font-mono"
                    />
                    <span className="text-ui-muted text-[10px] ml-1">px</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* LAYER OPACITY */}
        <div>
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">LAYER OPACITY</div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedNode.opacity ?? 1}
              onChange={(e) => updateNode(selectedNode.id, { opacity: Number(e.target.value) })}
              className="flex-1 accent-ui-accent"
            />
            <span className="w-10 text-right font-mono text-[11px] text-ui-text">
              {Math.round((selectedNode.opacity ?? 1) * 100)}%
            </span>
          </div>
        </div>
      </div>
      )}

      {/* CODE GENERATOR TAB */}
      {inspectorTab === 'code' && (
        <div className="p-3 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-ui-muted uppercase font-semibold">Target Format</span>
              <button
                onClick={() => {
                  const code = CodeGenerator.generateCode(selectedNode, codeFormat);
                  navigator.clipboard.writeText(code);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="flex items-center gap-1 text-[11px] text-ui-accent hover:underline font-medium"
              >
                {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['tailwind', 'react', 'html_css'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setCodeFormat(fmt)}
                  className={`py-1 rounded text-center text-[10px] uppercase font-mono border transition-colors ${
                    codeFormat === fmt
                      ? 'bg-ui-accent text-white border-ui-accent font-semibold'
                      : 'bg-ui-bg border-ui-border text-ui-muted hover:text-ui-text'
                  }`}
                >
                  {fmt === 'html_css' ? 'HTML/CSS' : fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-ui-muted uppercase font-semibold">Export Preview</span>
            <pre className="p-2.5 rounded bg-black/60 border border-ui-border font-mono text-[10px] text-emerald-300 overflow-x-auto max-h-[500px] leading-relaxed">
              {CodeGenerator.generateCode(selectedNode, codeFormat)}
            </pre>
          </div>
        </div>
      )}

      {/* ACCESSIBILITY AUDIT TAB */}
      {inspectorTab === 'a11y' && (() => {
        const audit = AccessibilityEngine.runAudit([selectedNode]);
        return (
          <div className="p-3 flex flex-col gap-3">
            <div className="p-3 rounded bg-ui-bg border border-ui-border flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="font-semibold text-xs text-ui-text">WCAG 2.1 Audit</div>
                  <div className="text-[10px] text-ui-muted">
                    {audit.passedChecks} of {audit.totalChecks} checks passed
                  </div>
                </div>
              </div>
              <span
                className={`text-sm font-mono font-bold px-2.5 py-1 rounded ${
                  audit.score >= 80
                    ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/30'
                    : audit.score >= 50
                    ? 'bg-amber-950/40 text-amber-400 border border-amber-500/30'
                    : 'bg-red-950/40 text-red-400 border border-red-500/30'
                }`}
              >
                {audit.score}%
              </span>
            </div>

            <label className="flex items-center justify-between p-2 rounded bg-ui-bg border border-ui-border cursor-pointer">
              <span className="text-[11px] text-ui-text">Focus Ring Simulation</span>
              <input
                type="checkbox"
                checked={simulateFocus}
                onChange={(e) => setSimulateFocus(e.target.checked)}
                className="accent-ui-accent rounded"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] text-ui-muted uppercase font-semibold">
                Findings ({audit.issues.length})
              </span>
              {audit.issues.length === 0 ? (
                <div className="p-3 rounded bg-emerald-950/30 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>No accessibility violations detected on this layer!</span>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-80 overflow-y-auto">
                  {audit.issues.map((iss) => (
                    <div
                      key={iss.id}
                      className="p-2.5 rounded bg-ui-bg border border-ui-border text-[11px] flex flex-col gap-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-ui-text">
                        <AlertCircle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            iss.severity === 'error' ? 'text-red-400' : 'text-amber-400'
                          }`}
                        />
                        <span className="uppercase text-[9px] font-mono text-ui-muted">
                          [{iss.wcagCriterion}]
                        </span>
                      </div>
                      <div className="text-ui-text">{iss.message}</div>
                      <div className="text-[10px] text-ui-accent font-mono mt-0.5">
                        Fix: {iss.recommendation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </aside>
  );
};
