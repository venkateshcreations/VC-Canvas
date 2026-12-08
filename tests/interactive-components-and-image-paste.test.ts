import { describe, it, expect, beforeEach } from 'vitest';
import { PrototypeEngine, PrototypeState } from '../src/core/prototype/PrototypeEngine';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  CanvasForgeDocument,
  FrameNode,
  ComponentNode,
  InstanceNode,
} from '../src/core/document/types';

describe('Interactive Components & Variant Prototype Interactions', () => {
  beforeEach(() => {
    // Reset document store
    useDocumentStore.setState({
      document: {
        id: 'doc_test',
        name: 'Interactive Test Doc',
        version: '1.0.0',
        activePageId: 'page_1',
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            backgroundColor: '#1e1e1e',
            nodes: [],
          },
        ],
        metadata: { canvasforgeVersion: '1.0.0' },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      selectedIds: [],
      clipboard: [],
    });
  });

  it('inherits variant change-to hover interaction from master component for an instance', () => {
    // 1. Create Component Set with Variant 1 (Default) and Variant 2 (Hover)
    const variant1: ComponentNode = {
      id: 'var_default',
      componentId: 'comp_default',
      name: 'Property 1=Default',
      type: 'component',
      x: 100,
      y: 100,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f1', type: 'solid', color: '#1f2937', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'child_dot_1',
          name: 'Visual Action',
          type: 'ellipse',
          x: 140,
          y: 140,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_dot_1', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
      interactions: [
        {
          id: 'inter_hover',
          trigger: 'hover',
          action: 'change-to',
          targetVariantId: 'var_hover',
          transition: 'instant',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const variant2: ComponentNode = {
      id: 'var_hover',
      componentId: 'comp_hover',
      name: 'Property 1=Variant 2',
      type: 'component',
      x: 300,
      y: 100,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f2', type: 'solid', color: '#0ea5e9', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'child_dot_2',
          name: 'Visual Action',
          type: 'ellipse',
          x: 340,
          y: 140,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_dot_2', type: 'solid', color: '#ffffff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
      interactions: [],
    };

    // 2. Create a Frame and place an Instance of Variant 1 inside it
    const instance: InstanceNode = {
      id: 'inst_card_1',
      name: 'Property 1=Default instance',
      type: 'instance',
      componentId: 'comp_default',
      x: 50,
      y: 50,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_inst_1', type: 'solid', color: '#1f2937', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'inst_child_dot',
          name: 'Visual Action',
          type: 'ellipse',
          parentId: 'inst_card_1',
          x: 90,
          y: 90,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_inst_dot', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    const mainFrame: FrameNode = {
      id: 'frame_desktop',
      name: 'Desktop — 1440',
      type: 'frame',
      x: 500,
      y: 500,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_frame', type: 'solid', color: '#09090b', visible: true, opacity: 1 }],
      backgroundColor: '#09090b',
      clipContent: true,
      strokes: [],
      effects: [],
      children: [instance],
    };

    const testDoc: CanvasForgeDocument = {
      id: 'doc_1',
      name: 'Test Doc',
      version: '1.0.0',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [variant1, variant2, mainFrame],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const protoState: PrototypeState = {
      currentFrameId: 'frame_desktop',
      history: ['frame_desktop'],
      activeOverlays: [],
      hotspotHintsVisible: false,
    };

    // Test: PrototypeEngine.handleTrigger on the INSTANCE node should inherit master's hover interaction!
    const res = PrototypeEngine.handleTrigger(protoState, instance, 'hover', testDoc);
    expect(res).not.toBeNull();
    expect(res?.variantChange).toBeDefined();
    // Must target this specific instance on the canvas!
    expect(res?.variantChange?.instanceId).toBe('inst_card_1');
    expect(res?.variantChange?.targetVariantId).toBe('var_hover');

    // Test: Works with while-hover alias as well
    const resWhileHover = PrototypeEngine.handleTrigger(protoState, instance, 'while-hover', testDoc);
    expect(resWhileHover).not.toBeNull();
    expect(resWhileHover?.variantChange?.targetVariantId).toBe('var_hover');
  });

  it('swapInstanceVariant deep copies visual fills, strokes, effects, and cornerRadius to instance', () => {
    const store = useDocumentStore.getState();

    const variantDefault: ComponentNode = {
      id: 'var_1',
      componentId: 'comp_1',
      name: 'Property 1=Default',
      type: 'component',
      x: 0,
      y: 0,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_def', type: 'solid', color: '#1f2937', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };
    (variantDefault as any).cornerRadius = 6;

    const variantBlue: ComponentNode = {
      id: 'var_2',
      componentId: 'comp_2',
      name: 'Property 1=Variant 2',
      type: 'component',
      x: 200,
      y: 0,
      width: 140,
      height: 140,
      rotation: 0,
      opacity: 0.9,
      visible: true,
      locked: false,
      fills: [{ id: 'f_blue', type: 'solid', color: '#0ea5e9', visible: true, opacity: 1 }],
      strokes: [{ id: 's1', color: '#38bdf8', width: 2, style: 'solid', visible: true, align: 'inside', opacity: 1 }],
      effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(14,165,233,0.5)', x: 0, y: 8, blur: 16, visible: true, spread: 0 }],
      children: [
        {
          id: 'child_circle',
          name: 'White Circle',
          type: 'ellipse',
          x: 245,
          y: 45,
          width: 50,
          height: 50,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_circle', type: 'solid', color: '#ffffff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };
    (variantBlue as any).cornerRadius = 24;

    const instanceNode: InstanceNode = {
      id: 'inst_test',
      name: '◇ Property 1=Default Instance',
      type: 'instance',
      componentId: 'comp_1',
      x: 500,
      y: 500,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_inst_init', type: 'solid', color: '#1f2937', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };
    (instanceNode as any).cornerRadius = 6;

    store.document.pages[0].nodes = [variantDefault, variantBlue, instanceNode];

    // Swap instance to variant 2
    store.swapInstanceVariant('inst_test', 'var_2');

    const updatedDoc = useDocumentStore.getState().document;
    const updatedInstance = updatedDoc.pages[0].nodes.find((n) => n.id === 'inst_test') as InstanceNode;

    expect(updatedInstance).toBeDefined();
    expect(updatedInstance.componentId).toBe('comp_2');
    expect(updatedInstance.fills[0].color).toBe('#0ea5e9'); // Outer card is now bright blue!
    expect((updatedInstance as any).cornerRadius).toBe(24); // Adopts 24px corner radius!
    expect(updatedInstance.strokes[0].color).toBe('#38bdf8'); // Has stroke!
    expect(updatedInstance.effects.length).toBe(1); // Has drop shadow!
    expect(updatedInstance.children.length).toBe(1); // Has white circle child!
    expect(updatedInstance.children[0].name).toBe('White Circle');
  });

  it('reverts variant on mouse leave back to original variant', () => {
    const store = useDocumentStore.getState();

    const varA: ComponentNode = {
      id: 'var_a',
      componentId: 'comp_a',
      name: 'Button=Default',
      type: 'component',
      x: 0,
      y: 0,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_a', type: 'solid', color: '#3b82f6', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    const varB: ComponentNode = {
      id: 'var_b',
      componentId: 'comp_b',
      name: 'Button=Hovered',
      type: 'component',
      x: 120,
      y: 0,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_b', type: 'solid', color: '#1d4ed8', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    const inst: InstanceNode = {
      id: 'inst_btn',
      name: '◇ Button=Default Instance',
      type: 'instance',
      componentId: 'comp_a',
      x: 50,
      y: 50,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_btn', type: 'solid', color: '#3b82f6', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    store.document.pages[0].nodes = [varA, varB, inst];

    // Simulate Hover (swap to var_b)
    store.swapInstanceVariant('inst_btn', 'var_b');
    let currentInst = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'inst_btn') as InstanceNode;
    expect(currentInst.fills[0].color).toBe('#1d4ed8');

    // Simulate Mouse Leave (revert to var_a)
    store.swapInstanceVariant('inst_btn', 'var_a');
    currentInst = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'inst_btn') as InstanceNode;
    expect(currentInst.fills[0].color).toBe('#3b82f6');
  });

  it('preserves user text and fill overrides on instance children across variant swap', () => {
    const store = useDocumentStore.getState();

    const varDefault: ComponentNode = {
      id: 'var_btn_default',
      componentId: 'comp_btn_default',
      name: 'Property 1=Default',
      type: 'component',
      x: 0,
      y: 0,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_btn_1', type: 'solid', color: '#2563eb', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'label_1',
          name: 'Button Label',
          type: 'text',
          x: 20,
          y: 14,
          width: 100,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Default Label',
          fontSize: 14,
          fontFamily: 'Inter',
          fills: [{ id: 'tf_1', type: 'solid', color: '#ffffff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    const varHover: ComponentNode = {
      id: 'var_btn_hover',
      componentId: 'comp_btn_hover',
      name: 'Property 1=Hover',
      type: 'component',
      x: 200,
      y: 0,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_btn_2', type: 'solid', color: '#1d4ed8', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'label_2',
          name: 'Button Label',
          type: 'text',
          x: 20,
          y: 14,
          width: 100,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Default Label',
          fontSize: 14,
          fontFamily: 'Inter',
          fills: [{ id: 'tf_2', type: 'solid', color: '#e0e7ff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    // User creates instance and customizes text label to "Get Started Now!"
    const instance: InstanceNode = {
      id: 'inst_cta',
      name: '◇ Property 1=Default Instance',
      type: 'instance',
      componentId: 'comp_btn_default',
      x: 50,
      y: 50,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_inst_b', type: 'solid', color: '#2563eb', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'inst_label',
          name: 'Button Label',
          type: 'text',
          parentId: 'inst_cta',
          x: 70,
          y: 64,
          width: 100,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Get Started Now!', // User Override!
          fontSize: 14,
          fontFamily: 'Inter',
          fills: [{ id: 'tf_custom', type: 'solid', color: '#fef08a', visible: true, opacity: 1 }], // Custom yellow fill!
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    store.document.pages[0].nodes = [varDefault, varHover, instance];

    // Swap instance variant to Hover state
    store.swapInstanceVariant('inst_cta', 'var_btn_hover');

    const updatedInstance = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'inst_cta') as InstanceNode;
    expect(updatedInstance).toBeDefined();
    expect(updatedInstance.componentId).toBe('comp_btn_hover');
    expect(updatedInstance.fills[0].color).toBe('#1d4ed8'); // Swapped to hover background!

    // Verify user override on the child text label was PRESERVED!
    const updatedChild = updatedInstance.children.find((c) => c.name === 'Button Label') as any;
    expect(updatedChild).toBeDefined();
    expect(updatedChild.text).toBe('Get Started Now!');
    expect(updatedChild.fills[0].color).toBe('#fef08a');
  });

  it('inherits interactions when hover is triggered on a child element inside an instance', () => {
    const varDot: ComponentNode = {
      id: 'var_card_default',
      componentId: 'comp_card_default',
      name: 'Property 1=Default',
      type: 'component',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'master_dot',
          name: 'Dot Icon',
          type: 'ellipse',
          x: 20,
          y: 20,
          width: 20,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_dot', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
          interactions: [
            {
              id: 'inter_dot',
              trigger: 'hover',
              action: 'change-to',
              targetVariantId: 'var_card_variant2',
              transition: 'instant',
            },
          ],
        } as any,
      ],
    };

    const instChild = {
      id: 'inst_dot_child',
      name: 'Dot Icon',
      type: 'ellipse',
      parentId: 'inst_card_node',
      x: 70,
      y: 70,
      width: 20,
      height: 20,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_dot_c', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
    };

    const instNode: InstanceNode = {
      id: 'inst_card_node',
      name: '◇ Property 1=Default Instance',
      type: 'instance',
      componentId: 'comp_card_default',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: [instChild as any],
    };

    const doc: CanvasForgeDocument = {
      id: 'doc_2',
      name: 'Test Doc 2',
      version: '1.0.0',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [varDot, instNode],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const state = PrototypeEngine.initPrototypeState('frame_1');
    const result = PrototypeEngine.handleTrigger(state, instChild as any, 'hover', doc);

    expect(result).not.toBeNull();
    expect(result?.variantChange?.instanceId).toBe('inst_card_node');
    expect(result?.variantChange?.targetVariantId).toBe('var_card_variant2');
  });

  it('PrototypeEngine handles after-delay and key-press triggers correctly', () => {
    const frameA: FrameNode = {
      id: 'frame_splash',
      name: 'Splash Screen',
      type: 'frame',
      x: 0,
      y: 0,
      width: 400,
      height: 800,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#000000',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'int_delay',
          trigger: 'after-delay',
          action: 'navigate',
          targetFrameId: 'frame_home',
          transition: 'dissolve',
          duration: 500,
          easing: 'ease-out',
        },
        {
          id: 'int_key',
          trigger: 'key-press',
          action: 'navigate',
          targetFrameId: 'frame_home',
          transition: 'smart-animate',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const frameB: FrameNode = {
      id: 'frame_home',
      name: 'Home Screen',
      type: 'frame',
      x: 500,
      y: 0,
      width: 400,
      height: 800,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const doc: CanvasForgeDocument = {
      id: 'doc_3',
      name: 'Test Doc 3',
      version: '1.0.0',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [frameA, frameB],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const state = PrototypeEngine.initPrototypeState('frame_splash');

    // Test after-delay
    const delayRes = PrototypeEngine.handleTrigger(state, frameA, 'after-delay', doc);
    expect(delayRes).not.toBeNull();
    expect(delayRes?.nextState.currentFrameId).toBe('frame_home');
    expect(delayRes?.transition).toBe('dissolve');

    // Test key-press
    const keyRes = PrototypeEngine.handleTrigger(state, frameA, 'key-press', doc);
    expect(keyRes).not.toBeNull();
    expect(keyRes?.nextState.currentFrameId).toBe('frame_home');
    expect(keyRes?.transition).toBe('smart-animate');
  });

  it('addNode correctly embeds into parent frame when node.parentId is set', () => {
    const store = useDocumentStore.getState();

    const parentFrame: FrameNode = {
      id: 'parent_frame_1',
      name: 'Container Frame',
      type: 'frame',
      x: 100,
      y: 100,
      width: 600,
      height: 400,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.document.pages[0].nodes = [parentFrame];

    const childImage = {
      id: 'img_test_drop',
      name: 'Dropped Photo',
      type: 'image' as const,
      parentId: 'parent_frame_1',
      x: 150,
      y: 150,
      width: 200,
      height: 150,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      fills: [],
      strokes: [],
      effects: [],
    };

    // Call addNode without passing second argument, relying on childImage.parentId
    store.addNode(childImage);

    const updatedFrame = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'parent_frame_1') as FrameNode;
    expect(updatedFrame).toBeDefined();
    expect(updatedFrame.children.length).toBe(1);
    expect(updatedFrame.children[0].id).toBe('img_test_drop');
    expect(updatedFrame.children[0].parentId).toBe('parent_frame_1');
  });

  it('PrototypeEngine.resolvePreviewInstance non-destructively overrides variant attributes in preview', () => {
    const varDefault: ComponentNode = {
      id: 'var_def',
      componentId: 'comp_def',
      name: 'Property 1=Default',
      type: 'component',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_d', type: 'solid', color: '#111827', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    const varHover: ComponentNode = {
      id: 'var_hov',
      componentId: 'comp_hov',
      name: 'Property 1=Variant 2',
      type: 'component',
      x: 200,
      y: 0,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_h', type: 'solid', color: '#3b82f6', visible: true, opacity: 1 }],
      strokes: [{ id: 's_h', color: '#60a5fa', width: 2, style: 'solid', visible: true, align: 'inside', opacity: 1 }],
      effects: [],
      children: [
        {
          id: 'hov_inner_dot',
          name: 'Visual Action',
          type: 'ellipse',
          x: 240,
          y: 40,
          width: 30,
          height: 30,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_dot_white', type: 'solid', color: '#ffffff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    const doc: CanvasForgeDocument = {
      id: 'doc_preview_test',
      name: 'Preview Doc',
      version: '1.0.0',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [varDefault, varHover],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const instance: InstanceNode = {
      id: 'inst_test_preview',
      name: 'Property 1=Default instance',
      type: 'instance',
      componentId: 'comp_def',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_d', type: 'solid', color: '#111827', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    // Non-destructive preview resolution
    const resolved = PrototypeEngine.resolvePreviewInstance(instance, 'var_hov', doc);
    expect(resolved).toBeDefined();
    expect(resolved.id).toBe('inst_test_preview');
    expect(resolved.width).toBe(120);
    expect(resolved.height).toBe(120);
    expect(resolved.fills?.[0]?.color).toBe('#3b82f6');
    expect(resolved.strokes?.length).toBe(1);
    expect(resolved.children.length).toBe(1);
    // Repositioned in instance space: child.x + (instance.x - targetVariant.x) = 240 + (50 - 200) = 90
    expect(resolved.children[0].x).toBe(90);
    expect(resolved.children[0].y).toBe(90);
    // Original instance was untouched
    expect(instance.fills?.[0]?.color).toBe('#111827');
  });

  it('pastes a master component as an InstanceNode when copied and pasted', () => {
    const store = useDocumentStore.getState();
    const masterComp: ComponentNode = {
      id: 'comp_master_card',
      componentId: 'comp_master_card',
      name: '❖ Feature Card',
      type: 'component',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_mc', type: 'solid', color: '#18181b', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    useDocumentStore.setState({
      clipboard: [masterComp],
      document: {
        ...store.document,
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            backgroundColor: '#1e1e1e',
            nodes: [masterComp],
          },
        ],
      },
    });

    useDocumentStore.getState().pasteAt(300, 300);

    const updatedPage = useDocumentStore.getState().document.pages[0];
    const pastedNode = updatedPage.nodes.find((n) => n.id.startsWith('inst_'));
    expect(pastedNode).toBeDefined();
    expect(pastedNode?.type).toBe('instance');
    expect((pastedNode as any)?.componentId).toBe('comp_master_card');
  });

  it('duplicates a component as an InstanceNode instead of a second master component', () => {
    const masterComp: ComponentNode = {
      id: 'comp_button_primary',
      componentId: 'comp_button_primary',
      name: '❖ Primary Button',
      type: 'component',
      x: 50,
      y: 50,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_btn', type: 'solid', color: '#3b82f6', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [],
    };

    useDocumentStore.setState({
      selectedIds: ['comp_button_primary'],
      document: {
        id: 'doc_dup',
        name: 'Dup Doc',
        version: '1.0.0',
        activePageId: 'page_1',
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            backgroundColor: '#1e1e1e',
            nodes: [masterComp],
          },
        ],
        metadata: { canvasforgeVersion: '1.0.0' },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    });

    const newIds = useDocumentStore.getState().duplicateSelected();
    expect(newIds.length).toBe(1);

    const updatedPage = useDocumentStore.getState().document.pages[0];
    const duplicatedNode = updatedPage.nodes.find((n) => n.id === newIds[0]);
    expect(duplicatedNode).toBeDefined();
    expect(duplicatedNode?.type).toBe('instance');
    expect((duplicatedNode as any)?.componentId).toBe('comp_button_primary');
  });

  it('resolves interactive component variant swap when variants are enclosed inside a group like Group 557', () => {
    // Exact user scenario from Image 2: Group 557 containing Property 1=Default and Property 1=Variant 2
    const var1: ComponentNode = {
      id: 'comp_default_557',
      componentId: 'comp_default_557',
      name: 'Property 1=Default',
      type: 'component',
      x: 600,
      y: 600,
      width: 140,
      height: 140,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_def', type: 'solid', color: '#18181b', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'dot_green',
          name: 'Visual Action',
          type: 'ellipse',
          x: 650,
          y: 650,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_green', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
      interactions: [
        {
          id: 'wire_hover_to_v2',
          trigger: 'while-hover',
          action: 'change-to',
          targetVariantId: 'comp_variant2_557',
          transition: 'instant',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const var2: ComponentNode = {
      id: 'comp_variant2_557',
      componentId: 'comp_variant2_557',
      name: 'Property 1=Variant 2',
      type: 'component',
      x: 600,
      y: 780,
      width: 140,
      height: 140,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_v2', type: 'solid', color: '#0ea5e9', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'dot_white',
          name: 'Visual Action',
          type: 'ellipse',
          x: 650,
          y: 830,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_white', type: 'solid', color: '#ffffff', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    const group557: any = {
      id: 'group_557',
      name: '❖ Group 557',
      type: 'group',
      x: 600,
      y: 600,
      width: 140,
      height: 320,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: [var1, var2],
    };

    const instanceInDesktop: InstanceNode = {
      id: 'inst_desktop_card',
      componentId: 'comp_default_557',
      name: '◇ Property 1=Default Instance',
      type: 'instance',
      x: 700,
      y: 350,
      width: 140,
      height: 140,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f_inst', type: 'solid', color: '#18181b', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'inst_desktop_card__VisualAction_0',
          name: 'Visual Action',
          type: 'ellipse',
          x: 750,
          y: 400,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f_green_inst', type: 'solid', color: '#10b981', visible: true, opacity: 1 }],
          strokes: [],
          effects: [],
        } as any,
      ],
    };

    const desktopFrame: FrameNode = {
      id: 'frame_desktop_1440',
      name: 'Desktop — 1440',
      type: 'frame',
      x: 0,
      y: 0,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#09090b',
      clipContent: true,
      fills: [{ id: 'f_bg', type: 'solid', color: '#09090b', visible: true, opacity: 1 }],
      strokes: [],
      effects: [],
      children: [instanceInDesktop],
    };

    const doc: CanvasForgeDocument = {
      id: 'doc_user_repro',
      name: 'User Repro Doc',
      version: '1.0.0',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [group557, desktopFrame],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const protoState: PrototypeState = {
      currentFrameId: 'frame_desktop_1440',
      history: ['frame_desktop_1440'],
      activeOverlays: [],
      hotspotHintsVisible: false,
    };

    // 1. PrototypeEngine.handleTrigger on instance triggers while-hover variant swap to comp_variant2_557
    const triggerRes = PrototypeEngine.handleTrigger(protoState, instanceInDesktop, 'while-hover', doc);
    expect(triggerRes).not.toBeNull();
    expect(triggerRes?.variantChange?.instanceId).toBe('inst_desktop_card');
    expect(triggerRes?.variantChange?.targetVariantId).toBe('comp_variant2_557');

    // 2. resolvePreviewInstance correctly generates the variant preview state with Variant 2 visual properties and blue background
    const resolvedInstance = PrototypeEngine.resolvePreviewInstance(instanceInDesktop, triggerRes!.variantChange!.targetVariantId, doc);
    expect(resolvedInstance).toBeDefined();
    expect(resolvedInstance.fills[0].color).toBe('#0ea5e9'); // Blue color from Variant 2
    expect(resolvedInstance.name).toContain('Property 1=Variant 2');
    expect(resolvedInstance.children.length).toBe(1);
    expect((resolvedInstance.children[0] as any).fills[0].color).toBe('#ffffff'); // White dot from Variant 2
  });
});
