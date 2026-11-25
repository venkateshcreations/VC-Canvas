import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { PrototypeEngine, PrototypeState } from '../src/core/prototype/PrototypeEngine';
import {
  FrameNode,
  RectangleNode,
  PrototypeInteraction,
  ComponentNode,
} from '../src/core/document/types';

describe('Deep Prototyping Interactivity & Connection Suite', () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState());
  });

  it('manages activeInspectorTab and activeInteractionModal in DocumentStore', () => {
    const store = useDocumentStore.getState();
    expect(store.activeInspectorTab).toBe('design');
    expect(store.activeInteractionModal).toBeNull();

    // Switch to prototype tab
    store.setActiveInspectorTab('prototype');
    expect(useDocumentStore.getState().activeInspectorTab).toBe('prototype');

    // Open interaction modal
    store.setActiveInteractionModal({
      sourceNodeId: 'rect_1',
      interactionId: 'inter_1',
      screenX: 450,
      screenY: 200,
    });

    const activeModal = useDocumentStore.getState().activeInteractionModal;
    expect(activeModal).not.toBeNull();
    expect(activeModal?.sourceNodeId).toBe('rect_1');
    expect(activeModal?.interactionId).toBe('inter_1');
    expect(activeModal?.screenX).toBe(450);

    // Close modal
    store.setActiveInteractionModal(null);
    expect(useDocumentStore.getState().activeInteractionModal).toBeNull();
  });

  it('adds, updates, and deletes prototype interactions on nodes', () => {
    const store = useDocumentStore.getState();
    const frameId = store.document.pages[0].nodes[0]?.id || 'frame_1';

    // Add rectangle node to page
    store.addNode({
      id: 'rect_test_1',
      name: 'Rectangle 1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    });

    const rect = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === 'rect_test_1');
    expect(rect).toBeDefined();

    const interaction: PrototypeInteraction = {
      id: 'inter_test_1',
      trigger: 'click',
      action: 'navigate',
      targetFrameId: frameId,
      transition: 'smart-animate',
      duration: 400,
      easing: 'ease-out',
    };

    store.addInteraction(rect!.id, interaction);

    let updatedNode = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === rect!.id);
    expect(updatedNode?.interactions?.length).toBe(1);
    expect(updatedNode?.interactions?.[0].transition).toBe('smart-animate');

    // Update interaction
    store.updateInteraction(rect!.id, 'inter_test_1', {
      trigger: 'hover',
      duration: 250,
    });

    updatedNode = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === rect!.id);
    expect(updatedNode?.interactions?.[0].trigger).toBe('hover');
    expect(updatedNode?.interactions?.[0].duration).toBe(250);

    // Remove interaction
    store.removeInteraction(rect!.id, 'inter_test_1');
    updatedNode = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === rect!.id);
    expect(updatedNode?.interactions?.length).toBe(0);
  });

  it('executes change-to variant swapping in PrototypeEngine', () => {
    const protoState = PrototypeEngine.initPrototypeState('frame_home');

    const componentNode: ComponentNode = {
      id: 'btn_default',
      componentId: 'btn_component_master',
      name: 'Button/Primary',
      type: 'component',
      x: 50,
      y: 50,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'inter_variant_swap',
          trigger: 'click',
          action: 'change-to',
          targetVariantId: 'btn_hovered',
          transition: 'smart-animate',
          duration: 200,
          easing: 'ease-out',
        },
      ],
    };

    const result = PrototypeEngine.handleTrigger(protoState, componentNode, 'click');
    expect(result).not.toBeNull();
    expect(result?.variantChange).toEqual({
      instanceId: 'btn_default',
      targetVariantId: 'btn_hovered',
    });
    expect(result?.transition).toBe('smart-animate');
    expect(result?.duration).toBe(200);
  });

  it('executes scroll-to, open-overlay, close-overlay, and back triggers in PrototypeEngine', () => {
    let state = PrototypeEngine.initPrototypeState('frame_1');

    // 1. Scroll-to action
    const scrollNode: RectangleNode = {
      id: 'scroll_trigger',
      name: 'Scroll CTA',
      type: 'rectangle',
      x: 10,
      y: 10,
      width: 80,
      height: 30,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'i_scroll',
          trigger: 'click',
          action: 'scroll-to',
          targetNodeId: 'target_section_footer',
          transition: 'smart-animate',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const scrollResult = PrototypeEngine.handleTrigger(state, scrollNode, 'click');
    expect(scrollResult?.scrollToTargetId).toBe('target_section_footer');

    // 2. Open-overlay action
    const overlayNode: RectangleNode = {
      id: 'overlay_trigger',
      name: 'Menu Button',
      type: 'rectangle',
      x: 10,
      y: 10,
      width: 40,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'i_overlay',
          trigger: 'click',
          action: 'open-overlay',
          targetFrameId: 'frame_drawer_menu',
          transition: 'dissolve',
          duration: 200,
          easing: 'ease-out',
        },
      ],
    };

    const overlayResult = PrototypeEngine.handleTrigger(state, overlayNode, 'click');
    expect(overlayResult?.nextState.activeOverlays.length).toBe(1);
    expect(overlayResult?.nextState.activeOverlays[0].frameId).toBe('frame_drawer_menu');

    // 3. Close-overlay action
    state = overlayResult!.nextState;
    const closeOverlayNode: RectangleNode = {
      id: 'close_overlay_trigger',
      name: 'Close Icon',
      type: 'rectangle',
      x: 10,
      y: 10,
      width: 30,
      height: 30,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'i_close_overlay',
          trigger: 'click',
          action: 'close-overlay',
          targetFrameId: 'frame_drawer_menu',
          transition: 'dissolve',
          duration: 200,
          easing: 'ease-out',
        },
      ],
    };

    const closeResult = PrototypeEngine.handleTrigger(state, closeOverlayNode, 'click');
    expect(closeResult?.nextState.activeOverlays.length).toBe(0);

    // 4. Back navigation action
    const stateWithHistory: PrototypeState = {
      currentFrameId: 'frame_checkout',
      history: ['frame_home', 'frame_cart', 'frame_checkout'],
      activeOverlays: [],
      hotspotHintsVisible: false,
    };

    const backNode: RectangleNode = {
      id: 'back_btn',
      name: 'Back Button',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 50,
      height: 30,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [
        {
          id: 'i_back',
          trigger: 'click',
          action: 'back',
          transition: 'slide-out',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const backResult = PrototypeEngine.handleTrigger(stateWithHistory, backNode, 'click');
    expect(backResult?.nextState.currentFrameId).toBe('frame_cart');
    expect(backResult?.nextState.history).toEqual(['frame_home', 'frame_cart']);
  });

  it('calculates smooth connection Bézier curves and wire vectors between nodes', () => {
    const sourceNode: RectangleNode = {
      id: 'source_1',
      name: 'Card',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    const targetFrame: FrameNode = {
      id: 'target_1',
      name: 'Detail Frame',
      type: 'frame',
      x: 500,
      y: 150,
      width: 400,
      height: 600,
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

    const curve = PrototypeEngine.calculateConnectionCurve(sourceNode, targetFrame);
    expect(curve).toBeDefined();
    // Start should be on right edge of source
    expect(curve.from.x).toBe(300); // 100 + 200
    expect(curve.from.y).toBe(150); // 100 + 100/2
    // End should be on left edge of target
    expect(curve.to.x).toBe(500);
    expect(curve.to.y).toBe(450); // 150 + 600/2
    // Control points should form an S-curve
    expect(curve.cp1.x).toBeGreaterThan(curve.from.x);
    expect(curve.cp2.x).toBeLessThan(curve.to.x);

    // Test vertical arrangement: target is below source
    const targetBelow: FrameNode = {
      ...targetFrame,
      x: 100,
      y: 400,
    };
    const vertCurve = PrototypeEngine.calculateConnectionCurve(sourceNode, targetBelow);
    expect(vertCurve.from.x).toBe(200); // 100 + 200/2
    expect(vertCurve.from.y).toBe(200); // 100 + 100
    expect(vertCurve.to.x).toBe(300); // 100 + 400/2
    expect(vertCurve.to.y).toBe(400); // target top

    // Test overlapping or close horizontal arrangement: ensures robust right-to-left routing
    const targetClose: FrameNode = {
      ...targetFrame,
      x: 250, // overlaps width but center is to the right
      y: 100,
    };
    const overlapCurve = PrototypeEngine.calculateConnectionCurve(sourceNode, targetClose);
    expect(overlapCurve.from.x).toBe(300); // right edge of source
    expect(overlapCurve.to.x).toBe(250); // left edge of target
  });

  it('accurately hit-tests prototype connection wires with hitTestWire', () => {
    const sourceNode: RectangleNode = {
      id: 'source_btn',
      name: 'Button',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 100,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    const targetFrame: FrameNode = {
      id: 'target_screen',
      name: 'Screen 2',
      type: 'frame',
      x: 500,
      y: 100,
      width: 300,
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

    const interaction: PrototypeInteraction = {
      id: 'wire_1',
      trigger: 'click',
      action: 'navigate',
      targetFrameId: targetFrame.id,
      transition: 'smart-animate',
      duration: 300,
      easing: 'ease-out',
    };

    const connections = [{ source: sourceNode, target: targetFrame, interaction }];

    // Near start of wire: (200, 125)
    const hitNearStart = PrototypeEngine.hitTestWire(202, 126, connections, 1);
    expect(hitNearStart).not.toBeNull();
    expect(hitNearStart?.interaction.id).toBe('wire_1');

    // Near destination of wire: (500, 300)
    const hitNearEnd = PrototypeEngine.hitTestWire(498, 298, connections, 1);
    expect(hitNearEnd).not.toBeNull();
    expect(hitNearEnd?.interaction.id).toBe('wire_1');

    // Far away from wire: (200, 900)
    const hitFar = PrototypeEngine.hitTestWire(200, 900, connections, 1);
    expect(hitFar).toBeNull();
  });

  it('deletes selected interaction wire on deleteSelected()', () => {
    const store = useDocumentStore.getState();
    const sourceNode: RectangleNode = {
      id: 'btn_delete_test',
      name: 'Button',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 100,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };
    store.addNode(sourceNode);

    const interaction: PrototypeInteraction = {
      id: 'interaction_to_delete',
      trigger: 'click',
      action: 'navigate',
      targetFrameId: 'frame_some_target',
      transition: 'smart-animate',
      duration: 300,
      easing: 'ease-out',
    };
    store.addInteraction('btn_delete_test', interaction);

    let node = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === 'btn_delete_test');
    expect(node?.interactions?.length).toBe(1);

    // Select the interaction wire
    store.setSelectedInteraction({ sourceNodeId: 'btn_delete_test', interactionId: 'interaction_to_delete' });
    expect(useDocumentStore.getState().selectedInteraction?.interactionId).toBe('interaction_to_delete');

    // Press Delete (calls deleteSelected())
    store.deleteSelected();

    // Verify interaction is removed and selectedInteraction is cleared
    node = useDocumentStore.getState().document.pages[0].nodes.find(n => n.id === 'btn_delete_test');
    expect(node?.interactions?.length).toBe(0);
    expect(useDocumentStore.getState().selectedInteraction).toBeNull();
    expect(useDocumentStore.getState().activeInteractionModal).toBeNull();
  });

  it('resolves destination frame robustly via findFrameByIdOrChildId', () => {
    const store = useDocumentStore.getState();
    const frame1: FrameNode = {
      id: 'frame_screen_1',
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
      backgroundColor: '#1e1e1e',
      clipContent: true,
      children: [
        {
          id: 'btn_hero',
          name: 'Hero Button',
          type: 'rectangle',
          x: 100,
          y: 200,
          width: 170,
          height: 48,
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
              id: 'inter_to_child',
              trigger: 'click',
              action: 'navigate',
              targetNodeId: 'text_inside_screen_2', // Wire dropped on text inside screen 2
              transition: 'smart-animate',
              duration: 300,
              easing: 'ease-out',
            },
          ],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const frame2: FrameNode = {
      id: 'frame_screen_2',
      name: 'Desktop — 1440 Copy',
      type: 'frame',
      x: 1600,
      y: 0,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#1e1e1e',
      clipContent: true,
      children: [
        {
          id: 'text_inside_screen_2',
          name: 'Screen 2 Title',
          type: 'text',
          x: 1700,
          y: 200,
          width: 200,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Screen 2 Title',
          fontSize: 24,
          fontFamily: 'Inter',
          fontWeight: 600,
          lineHeight: 32,
          letterSpacing: 0,
          textAlign: 'left',
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame1);
    store.addNode(frame2);

    const doc = useDocumentStore.getState().document;

    // Test findFrameByIdOrChildId
    const resolvedDirect = PrototypeEngine.findFrameByIdOrChildId(doc, 'frame_screen_2');
    expect(resolvedDirect?.id).toBe('frame_screen_2');

    const resolvedByName = PrototypeEngine.findFrameByIdOrChildId(doc, 'Desktop — 1440 Copy');
    expect(resolvedByName?.id).toBe('frame_screen_2');

    const resolvedByChild = PrototypeEngine.findFrameByIdOrChildId(doc, 'text_inside_screen_2');
    expect(resolvedByChild?.id).toBe('frame_screen_2');

    // Test handleTrigger with destination resolution
    const state = PrototypeEngine.initPrototypeState('frame_screen_1');
    const heroBtn = frame1.children[0];
    const triggerResult = PrototypeEngine.handleTrigger(state, heroBtn, 'click', doc);

    expect(triggerResult).not.toBeNull();
    // Must navigate to the containing frame ID ('frame_screen_2') instead of remaining stuck on child ID!
    expect(triggerResult?.nextState.currentFrameId).toBe('frame_screen_2');
  });
});
