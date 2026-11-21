import { describe, it, expect, beforeEach } from 'vitest';
import { PrototypeEngine, PrototypeState } from '../src/core/prototype/PrototypeEngine';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  FrameNode,
  RectangleNode,
  PrototypeInteraction,
} from '../src/core/document/types';

describe('Phase 7: Interactive Prototyping', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 7 Test');
  });

  it('determines all frames and the default or configured starting frame', () => {
    const frameA: FrameNode = {
      id: 'frame_home',
      name: 'Home Screen',
      type: 'frame',
      x: 0,
      y: 0,
      width: 393,
      height: 852,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const frameB: FrameNode = {
      id: 'frame_profile',
      name: 'Profile Screen',
      type: 'frame',
      x: 450,
      y: 0,
      width: 393,
      height: 852,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const store = useDocumentStore.getState();
    store.addNode(frameA);
    store.addNode(frameB);

    const doc = useDocumentStore.getState().document;
    const allFrames = PrototypeEngine.getAllFrames(doc);
    expect(allFrames.length).toBeGreaterThanOrEqual(2);

    // Default starting frame should be the first artboard
    const defaultStart = PrototypeEngine.getStartingFrame(doc);
    expect(defaultStart?.id).toBe(allFrames[0].id);

    // Set custom starting frame
    store.setStartingFrame(frameB.id);
    const updatedDoc = useDocumentStore.getState().document;
    const customStart = PrototypeEngine.getStartingFrame(updatedDoc);
    expect(customStart?.id).toBe(frameB.id);
  });

  it('executes Navigate interaction and updates prototype state history', () => {
    const initialState = PrototypeEngine.initPrototypeState('frame_home');
    expect(initialState.currentFrameId).toBe('frame_home');
    expect(initialState.history).toEqual(['frame_home']);

    const navInteraction: PrototypeInteraction = {
      id: 'i_nav',
      trigger: 'click',
      action: 'navigate',
      targetFrameId: 'frame_details',
      transition: 'slide-in',
      duration: 350,
      easing: 'ease-out',
    };

    const buttonNode: RectangleNode = {
      id: 'btn_go',
      name: 'Details Button',
      type: 'rectangle',
      x: 20,
      y: 100,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
      interactions: [navInteraction],
    };

    // Execute click trigger
    const result = PrototypeEngine.handleTrigger(initialState, buttonNode, 'click');
    expect(result).not.toBeNull();
    expect(result?.transition).toBe('slide-in');
    expect(result?.duration).toBe(350);
    expect(result?.easing).toBe('ease-out');

    const nextState = result!.nextState;
    expect(nextState.currentFrameId).toBe('frame_details');
    expect(nextState.history).toEqual(['frame_home', 'frame_details']);
  });

  it('handles Back navigation to previous frame in history', () => {
    const stateWithHistory: PrototypeState = {
      currentFrameId: 'frame_details',
      history: ['frame_home', 'frame_details'],
      activeOverlays: [],
      hotspotHintsVisible: false,
    };

    const backButton: RectangleNode = {
      id: 'btn_back',
      name: 'Back Button',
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
          id: 'i_back',
          trigger: 'click',
          action: 'back',
          transition: 'instant',
          duration: 0,
          easing: 'linear',
        },
      ],
    };

    const result = PrototypeEngine.handleTrigger(stateWithHistory, backButton, 'click');
    expect(result).not.toBeNull();
    expect(result?.nextState.currentFrameId).toBe('frame_home');
    expect(result?.nextState.history).toEqual(['frame_home']);
  });

  it('handles Open and Close Overlay interactions', () => {
    const initialState = PrototypeEngine.initPrototypeState('frame_home');

    const modalButton: RectangleNode = {
      id: 'btn_modal',
      name: 'Open Modal',
      type: 'rectangle',
      x: 50,
      y: 50,
      width: 100,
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
          id: 'i_open_modal',
          trigger: 'click',
          action: 'open-overlay',
          targetFrameId: 'frame_modal',
          transition: 'dissolve',
          duration: 200,
          easing: 'ease-in-out',
          closeOnClickOutside: true,
        },
      ],
    };

    // Open overlay
    const openResult = PrototypeEngine.handleTrigger(initialState, modalButton, 'click');
    expect(openResult).not.toBeNull();
    expect(openResult?.nextState.activeOverlays.length).toBe(1);
    expect(openResult?.nextState.activeOverlays[0].frameId).toBe('frame_modal');
    // Frame itself did not change, overlay is active on top of home
    expect(openResult?.nextState.currentFrameId).toBe('frame_home');

    // Close overlay
    const closeButton: RectangleNode = {
      id: 'btn_close_modal',
      name: 'Close Modal',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 20,
      height: 20,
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
          id: 'i_close',
          trigger: 'click',
          action: 'close-overlay',
          transition: 'instant',
          duration: 0,
          easing: 'linear',
        },
      ],
    };

    const closeResult = PrototypeEngine.handleTrigger(openResult!.nextState, closeButton, 'click');
    expect(closeResult).not.toBeNull();
    expect(closeResult?.nextState.activeOverlays.length).toBe(0);
  });

  it('calculates smooth Bézier connection curves between source and target', () => {
    const sourceNode: RectangleNode = {
      id: 'source_btn',
      name: 'Trigger',
      type: 'rectangle',
      x: 100,
      y: 200,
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
      id: 'target_f',
      name: 'Target Screen',
      type: 'frame',
      x: 500,
      y: 100,
      width: 300,
      height: 600,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const curve = PrototypeEngine.calculateConnectionCurve(sourceNode, targetFrame);

    // Source start anchor: right edge, vertical center: x = 100 + 100 = 200, y = 200 + 25 = 225
    expect(curve.from.x).toBe(200);
    expect(curve.from.y).toBe(225);

    // Target end anchor: left edge, vertical center: x = 500, y = 100 + 300 = 400
    expect(curve.to.x).toBe(500);
    expect(curve.to.y).toBe(400);

    // Control points should form a smooth horizontal S-curve
    expect(curve.cp1.x).toBeGreaterThan(curve.from.x);
    expect(curve.cp2.x).toBeLessThan(curve.to.x);
  });

  it('gathers all configured interactions across the scene tree', () => {
    const childWithInter: RectangleNode = {
      id: 'c_inter',
      name: 'Link',
      type: 'rectangle',
      x: 10,
      y: 10,
      width: 50,
      height: 20,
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
          id: 'int_1',
          trigger: 'click',
          action: 'navigate',
          targetFrameId: 'target_1',
          transition: 'dissolve',
          duration: 300,
          easing: 'ease-out',
        },
      ],
    };

    const parentFrame: FrameNode = {
      id: 'p_frame',
      name: 'Parent Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      children: [childWithInter],
      fills: [],
      strokes: [],
      effects: [],
    };

    const all = PrototypeEngine.getAllInteractions([parentFrame]);
    expect(all.length).toBe(1);
    expect(all[0].sourceNode.id).toBe('c_inter');
    expect(all[0].interaction.id).toBe('int_1');
  });

  it('integrates interaction mutations and prototype player toggle in DocumentStore', () => {
    const store = useDocumentStore.getState();

    // 1. Add interaction via store
    const rect: RectangleNode = {
      id: 'rect_link',
      name: 'Interactive Rectangle',
      type: 'rectangle',
      x: 50,
      y: 50,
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
    store.addNode(rect);

    const testInteraction: PrototypeInteraction = {
      id: 'inter_store_test',
      trigger: 'click',
      action: 'navigate',
      targetFrameId: 'some_frame',
      transition: 'slide-in',
      duration: 300,
      easing: 'ease-out',
    };

    store.addInteraction(rect.id, testInteraction);

    const updatedDoc = useDocumentStore.getState().document;
    const activePage = updatedDoc.pages.find((p) => p.id === updatedDoc.activePageId)!;
    const updatedRect = activePage.nodes.find((n) => n.id === rect.id)!;

    expect(updatedRect.interactions).toBeDefined();
    expect(updatedRect.interactions?.length).toBe(1);
    expect(updatedRect.interactions?.[0].id).toBe('inter_store_test');

    // 2. Remove interaction via store
    store.removeInteraction(rect.id, 'inter_store_test');
    const docAfterRemove = useDocumentStore.getState().document;
    const pageAfterRemove = docAfterRemove.pages.find((p) => p.id === docAfterRemove.activePageId)!;
    const removedRect = pageAfterRemove.nodes.find((n) => n.id === rect.id)!;
    expect(removedRect.interactions?.length).toBe(0);

    // 3. Test openPrototype and closePrototype
    expect(useDocumentStore.getState().isPrototypeOpen).toBe(false);
    store.openPrototype();
    expect(useDocumentStore.getState().isPrototypeOpen).toBe(true);
    store.closePrototype();
    expect(useDocumentStore.getState().isPrototypeOpen).toBe(false);
  });
});
