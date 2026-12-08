import { describe, it, expect } from 'vitest';
import { FONT_CATALOG, FONT_GROUPS } from '../src/core/fonts/FontLibrary';
import { CanvasEngine } from '../src/core/canvas/CanvasEngine';
import { TransformManager } from '../src/core/canvas/TransformManager';
import { BooleanEngine } from '../src/core/svg/BooleanEngine';
import { ComponentEngine } from '../src/core/components/ComponentEngine';
import { TokenManager, DEFAULT_DESIGN_TOKENS } from '../src/core/tokens/TokenManager';
import { ANIMATION_PRESETS, springToBezier } from '../src/core/prototype/AnimationPresets';
import { PrototypeEngine } from '../src/core/prototype/PrototypeEngine';
import {
  getCssEasing,
  getFrameOverflowStyle,
  getOverlayLayoutProps,
  getFrameTransitionProps,
} from '../src/components/prototype/PrototypeNodeRenderer';
import { VectorShapeRenderer } from '../src/core/canvas/VectorShapeRenderer';
import { ReadyComponentsCatalog } from '../src/core/components/ReadyComponentsCatalog';
import { FrameNode, RectangleNode } from '../src/core/document/types';

describe('Figma A-to-Z Interactions, Tooling & Micro-Interactions', () => {
  it('FontLibrary provides 60+ categorized Figma fonts across 5 groups', () => {
    expect(FONT_CATALOG.length).toBeGreaterThanOrEqual(60);
    expect(FONT_GROUPS.map((g) => g.category)).toEqual([
      'sans-serif',
      'serif',
      'display',
      'monospace',
      'handwriting',
    ]);
    for (const g of FONT_GROUPS) {
      expect(g.fonts.length).toBeGreaterThan(0);
    }
  });

  it('CanvasEngine.getCornerRadiusHandles computes 4 corner handles for rectangles/frames >= 24px', () => {
    const rect: RectangleNode = {
      id: 'r_corner',
      name: 'Rounded Rect',
      type: 'rectangle',
      x: 100,
      y: 200,
      width: 120,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: [8, 16, 12, 4],
      fills: [],
      strokes: [],
      effects: [],
    };
    const handles = CanvasEngine.getCornerRadiusHandles(rect, 1);
    expect(handles).toHaveLength(4);
    expect(handles.map((h) => h.index)).toEqual([0, 1, 2, 3]);

    const tinyRect: RectangleNode = { ...rect, id: 'r_tiny', width: 16, height: 16 };
    expect(CanvasEngine.getCornerRadiusHandles(tinyRect, 1)).toEqual([]);
  });

  it('PrototypeEngine.handleTrigger filters key-press by keyTrigger and handles Space alias', () => {
    const state = PrototypeEngine.initPrototypeState('f1');
    const node: RectangleNode = {
      id: 'btn_key',
      name: 'Key Button',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'int_key',
          trigger: 'key-press',
          keyTrigger: 'Space',
          action: 'navigate',
          targetFrameId: 'f2',
          transition: 'smart-animate',
          duration: 300,
          easing: 'bouncy',
        },
      ],
    };

    expect(PrototypeEngine.handleTrigger(state, node, 'key-press', undefined, 'Enter')).toBeNull();
    const res = PrototypeEngine.handleTrigger(state, node, 'key-press', undefined, ' ');
    expect(res).not.toBeNull();
    expect(res!.nextState.currentFrameId).toBe('f2');
    expect(res!.easing).toBe('bouncy');
  });

  it('PrototypeEngine.handleTrigger executes set-variable without mutating prior state', () => {
    const state = PrototypeEngine.initPrototypeState('f1');
    const node: RectangleNode = {
      id: 'btn_var',
      name: 'Var Button',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'int_var',
          trigger: 'click',
          action: 'set-variable',
          variableName: 'isLoggedIn',
          variableValue: true,
          transition: 'instant',
          duration: 0,
          easing: 'linear',
        },
      ],
    };

    const res = PrototypeEngine.handleTrigger(state, node, 'click');
    expect(res).not.toBeNull();
    expect(res!.nextState.variables?.isLoggedIn).toBe(true);
    expect(state.variables?.isLoggedIn).toBeUndefined();
  });

  it('PrototypeNodeRenderer helpers support all 8 Figma easings, overflowScrolling, overlays, and move-in', () => {
    const easings = ['linear', 'ease-in', 'ease-out', 'ease-in-out', 'gentle', 'quick', 'bouncy', 'slow'];
    for (const e of easings) {
      expect(getCssEasing(e)).toBeTruthy();
    }

    const frame: Partial<FrameNode> = { overflowScrolling: 'vertical', clipContent: true };
    const overflow = getFrameOverflowStyle(frame as FrameNode);
    expect(overflow.overflowY).toBe('auto');
    expect(overflow.overflowX).toBe('hidden');

    const overlay = getOverlayLayoutProps({
      id: 'ov',
      trigger: 'click',
      action: 'open-overlay',
      transition: 'dissolve',
      duration: 200,
      easing: 'ease-out',
      overlayPosition: 'top-right',
      overlayBackdropOpacity: 0.6,
    });
    expect(overlay.backdropStyle.backgroundColor).toBe('rgba(0, 0, 0, 0.6)');
    expect(overlay.containerClass).toContain('items-start');
    expect(overlay.containerClass).toContain('justify-end');

    const moveIn = getFrameTransitionProps(true, 'move-in', 350, 'gentle', 'left');
    expect(moveIn.incomingStyle.animation).toContain('350ms');
  });

  it('TransformManager.hitTestHandle detects both top rotation handle and Figma corner rotation zones', () => {
    const bounds = { x: 100, y: 100, width: 200, height: 120 };
    // Top rotation handle (x + width/2, y - 24)
    expect(TransformManager.hitTestHandle(200, 76, bounds, 1, 8, 0)).toBe('rot');
    // Outer corner rotation zones (just outside nw, ne, se, sw corners)
    expect(TransformManager.hitTestHandle(86, 86, bounds, 1, 8, 0)).toBe('rot');
    expect(TransformManager.hitTestHandle(314, 86, bounds, 1, 8, 0)).toBe('rot');
    expect(TransformManager.hitTestHandle(314, 234, bounds, 1, 8, 0)).toBe('rot');
    expect(TransformManager.hitTestHandle(86, 234, bounds, 1, 8, 0)).toBe('rot');
    // Directly above/beside corners just outside the box
    expect(TransformManager.hitTestHandle(102, 85, bounds, 1, 8, 0)).toBe('rot');
    expect(TransformManager.hitTestHandle(85, 102, bounds, 1, 8, 0)).toBe('rot');
    expect(TransformManager.getCursorForHandle('rot')).toContain('data:image/svg+xml');
  });

  it('BooleanEngine performs union, subtract, intersect, exclude and outlineStroke cleanly', () => {
    const r1: RectangleNode = {
      id: 'b1',
      name: 'Rect 1',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    const r2: RectangleNode = { ...r1, id: 'b2', name: 'Rect 2', x: 50, y: 0 };

    const unionPath = BooleanEngine.performBoolean([r1, r2], 'union');
    expect(unionPath).not.toBeNull();
    expect(unionPath!.type).toBe('path');
    expect(unionPath!.width).toBeCloseTo(150, 0);
    expect(unionPath!.height).toBeCloseTo(100, 0);

    const subPath = BooleanEngine.performBoolean([r1, r2], 'subtract');
    expect(subPath).not.toBeNull();
    expect(subPath!.width).toBeCloseTo(50, 0);

    const interPath = BooleanEngine.performBoolean([r1, r2], 'intersect');
    expect(interPath).not.toBeNull();
    expect(interPath!.x).toBeCloseTo(50, 0);
    expect(interPath!.width).toBeCloseTo(50, 0);

    const exclPath = BooleanEngine.performBoolean([r1, r2], 'exclude');
    expect(exclPath).not.toBeNull();
    expect(exclPath!.pathData.length).toBeGreaterThan(0);

    const outlined = BooleanEngine.outlineStroke({
      ...r1,
      strokes: [{ id: 's1', color: '#ffffff', width: 4, align: 'center', style: 'solid', opacity: 1, visible: true }],
    });
    expect(outlined).not.toBeNull();
    expect(outlined!.type).toBe('path');
  });

  it('ComponentEngine supports resetInstanceOverrides, pushOverridesToMain, and swapInstanceComponent', () => {
    const rect: RectangleNode = {
      id: 'btn_bg',
      name: 'Background',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 8,
      fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    const masterA = ComponentEngine.createMasterComponent(rect);
    const masterB = ComponentEngine.createMasterComponent({ ...rect, id: 'btn_bg_b', width: 160 });
    const inst = ComponentEngine.createInstance(masterA, { x: 200, y: 200 });
    const modifiedInst = {
      ...inst,
      fills: [{ id: 'f_ov', type: 'solid' as const, color: '#ef4444', opacity: 1, visible: true }],
      overrides: { [inst.id]: { fills: [{ id: 'f_ov', type: 'solid' as const, color: '#ef4444', opacity: 1, visible: true }] } },
    };

    const pushedMaster = ComponentEngine.pushOverridesToMain(modifiedInst, masterA);
    expect(pushedMaster.fills[0].color).toBe('#ef4444');

    const resetInst = ComponentEngine.resetInstanceOverrides(modifiedInst, masterA);
    expect(resetInst.overrides).toEqual({});

    const swapped = ComponentEngine.swapInstanceComponent(inst, masterB);
    expect(swapped.componentId).toBe(masterB.componentId || masterB.id);
    expect(swapped.width).toBe(160);
  });

  it('TokenManager extracts design system tokens and resolves variable modes', () => {
    const rect: RectangleNode = {
      id: 'tok_r',
      name: 'Card',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 24,
      fills: [{ id: 'f_custom', type: 'solid', color: '#ff00aa', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    const extracted = TokenManager.extractDesignSystemFromNodes([rect], DEFAULT_DESIGN_TOKENS);
    expect(extracted.colors.some((c) => c.value.toLowerCase() === '#ff00aa')).toBe(true);
    expect(extracted.radii.some((r) => r.value === 24)).toBe(true);

    const switched = TokenManager.switchDesignSystemMode(DEFAULT_DESIGN_TOKENS, 'Dark');
    expect(switched.activeMode).toBe('Dark');
  });

  it('AnimationPresets & springToBezier provide curated Figma animation presets and spring curves', () => {
    expect(ANIMATION_PRESETS.length).toBe(8);
    const spring = springToBezier(300, 20, 1);
    expect(spring.duration).toBeGreaterThan(0);
    expect(spring.cssEasing).toContain('cubic-bezier');
    expect(spring.previewPoints.length).toBeGreaterThan(10);
  });

  it('ComponentEngine.createMasterComponent clears outer strokes on standalone shapes and resolvePreviewInstance shifts nested subtrees', () => {
    const strokedCard: RectangleNode = {
      id: 'card_1',
      name: 'Card',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 16,
      fills: [{ id: 'f1', type: 'solid', color: '#111827', opacity: 1, visible: true }],
      strokes: [{ id: 's1', color: '#ffffff', width: 2, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      effects: [],
    };
    const master = ComponentEngine.createMasterComponent(strokedCard);
    expect(master.fills).toEqual([]);
    expect(master.strokes).toEqual([]);
    expect(master.children[0].strokes).toHaveLength(1);

    const nestedVariant: any = {
      ...master,
      id: 'var_2',
      x: 1000,
      y: 1000,
      children: [
        {
          id: 'grp_1',
          name: 'Group',
          type: 'group',
          x: 1010,
          y: 1010,
          width: 180,
          height: 60,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [],
          strokes: [],
          effects: [],
          children: [
            {
              id: 'leaf_1',
              name: 'Leaf',
              type: 'rectangle',
              x: 1025,
              y: 1020,
              width: 40,
              height: 40,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              cornerRadius: 8,
              fills: [],
              strokes: [],
              effects: [],
            },
          ],
        },
      ],
    };

    const inst = ComponentEngine.createInstance(master, { x: 200, y: 300 });
    const fakeDoc: any = {
      activePageId: 'p1',
      pages: [{ id: 'p1', name: 'Page 1', nodes: [master, nestedVariant, inst], backgroundColor: '#1e1e1e' }],
    };
    const resolved = PrototypeEngine.resolvePreviewInstance(inst, 'var_2', fakeDoc);
    expect(resolved.children[0].x).toBe(210);
    expect(resolved.children[0].y).toBe(310);
    expect(resolved.children[0].children![0].x).toBe(225);
    expect(resolved.children[0].children![0].y).toBe(320);
  });

  it('ReadyComponentsCatalog provides 10 categories and 82 Auto-Layout components with fresh unique IDs', () => {
    const categories = ReadyComponentsCatalog.getCategories();
    expect(categories.length).toBe(10);

    const all = ReadyComponentsCatalog.getAllComponents();
    expect(all.length).toBe(82);

    for (const item of all) {
      const nodeA = item.createNode(100, 200);
      const nodeB = item.createNode(100, 200);
      expect(nodeA.type).toBe('frame');
      expect(nodeA.x).toBe(100);
      expect(nodeA.y).toBe(200);
      expect(['horizontal', 'vertical']).toContain(nodeA.layoutMode);
      expect(nodeA.width).toBeGreaterThan(0);
      expect(nodeA.height).toBeGreaterThan(0);
      expect(nodeA.children.length).toBeGreaterThan(0);
      expect(nodeA.id).not.toBe(nodeB.id);
    }

    expect(ReadyComponentsCatalog.getComponentById(all[0].id)?.id).toBe(all[0].id);
    expect(ReadyComponentsCatalog.getComponentById('nonexistent_component_id')).toBeUndefined();
    expect(ReadyComponentsCatalog.search('button').length).toBeGreaterThanOrEqual(8);
  });
});
