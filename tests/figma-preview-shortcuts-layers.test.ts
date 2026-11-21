import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode, SceneNode } from '../src/core/document/types';
import { PrototypeEngine } from '../src/core/prototype/PrototypeEngine';

describe('Figma Experience: Layer Reordering, Selection Stability & Prototype Preview', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Test Project');
  });

  it('layer reordering shortcuts support multi-selection and reorder correctly', () => {
    const store = useDocumentStore.getState();
    const activePage = store.document.pages.find((p) => p.id === store.document.activePageId)!;

    // Create 4 shapes
    const n1: RectangleNode = {
      id: 'rect_1',
      name: 'Layer 1 (Bottom)',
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
      fills: [],
      strokes: [],
      effects: [],
    };
    const n2: RectangleNode = {
      id: 'rect_2',
      name: 'Layer 2',
      type: 'rectangle',
      x: 10,
      y: 10,
      width: 100,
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
    const n3: RectangleNode = {
      id: 'rect_3',
      name: 'Layer 3',
      type: 'rectangle',
      x: 20,
      y: 20,
      width: 100,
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
    const n4: RectangleNode = {
      id: 'rect_4',
      name: 'Layer 4 (Top)',
      type: 'rectangle',
      x: 30,
      y: 30,
      width: 100,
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

    store.addNode(n1);
    store.addNode(n2);
    store.addNode(n3);
    store.addNode(n4);

    // Initial order: rect_1, rect_2, rect_3, rect_4
    let pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    const ids = pageNodes.map((n) => n.id);
    expect(ids.slice(-4)).toEqual(['rect_1', 'rect_2', 'rect_3', 'rect_4']);

    // Select rect_1 and bring forward
    useDocumentStore.getState().setSelectedIds(['rect_1']);
    useDocumentStore.getState().bringForward();

    pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    expect(pageNodes.map((n) => n.id).slice(-4)).toEqual(['rect_2', 'rect_1', 'rect_3', 'rect_4']);

    // Send rect_4 to back
    useDocumentStore.getState().setSelectedIds(['rect_4']);
    useDocumentStore.getState().sendToBack();

    pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    expect(pageNodes.map((n) => n.id)[0]).toBe('rect_4');

    // Bring rect_4 to front
    useDocumentStore.getState().bringToFront();
    pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    expect(pageNodes.map((n) => n.id).slice(-1)[0]).toBe('rect_4');

    // Multi-selection send backward: select rect_3 and rect_4
    useDocumentStore.getState().setSelectedIds(['rect_3', 'rect_4']);
    useDocumentStore.getState().sendBackward();
    pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    // They should move backward together
    const finalIds = pageNodes.map((n) => n.id).slice(-4);
    expect(finalIds.indexOf('rect_3')).toBeLessThan(finalIds.indexOf('rect_4'));
  });

  it('opacity shortcut alters node opacity accurately', () => {
    const store = useDocumentStore.getState();
    const rect: RectangleNode = {
      id: 'opacity_rect',
      name: 'Opacity Test',
      type: 'rectangle',
      x: 50,
      y: 50,
      width: 100,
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
    store.addNode(rect);
    store.setSelectedIds(['opacity_rect']);

    // Opacity 50%
    store.updateNode('opacity_rect', { opacity: 0.5 });
    let node = store.findNode('opacity_rect');
    expect(node?.opacity).toBe(0.5);

    // Opacity 100%
    store.updateNode('opacity_rect', { opacity: 1 });
    node = store.findNode('opacity_rect');
    expect(node?.opacity).toBe(1);
  });

  it('layers inside a frame maintain their parentId and z-index hierarchy', () => {
    const store = useDocumentStore.getState();

    const frame: FrameNode = {
      id: 'test_frame_1',
      name: 'Desktop 1440',
      type: 'frame',
      x: 100,
      y: 100,
      width: 1440,
      height: 900,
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
    store.addNode(frame);

    const child1: RectangleNode = {
      id: 'child_back',
      name: 'Back Card',
      type: 'rectangle',
      x: 150,
      y: 150,
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
      parentId: 'test_frame_1',
    };
    const child2: RectangleNode = {
      id: 'child_front',
      name: 'Front Button',
      type: 'rectangle',
      x: 200,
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
      parentId: 'test_frame_1',
    };

    store.addNode(child1, 'test_frame_1');
    store.addNode(child2, 'test_frame_1');

    const updatedFrame = store.findNode('test_frame_1') as FrameNode;
    expect(updatedFrame.children).toHaveLength(2);
    expect(updatedFrame.children![0].id).toBe('child_back');
    expect(updatedFrame.children![1].id).toBe('child_front');

    // Selecting child_back does NOT change its position or bring it to front
    store.setSelectedIds(['child_back']);
    const frameAfterSelect = store.findNode('test_frame_1') as FrameNode;
    expect(frameAfterSelect.children![0].id).toBe('child_back');
    expect(frameAfterSelect.children![1].id).toBe('child_front');
  });

  it('PrototypeEngine resolves frames properly without empty states', () => {
    const store = useDocumentStore.getState();
    const doc = store.document;
    const allFrames = PrototypeEngine.getAllFrames(doc);
    expect(Array.isArray(allFrames)).toBe(true);

    // If a frame is added, it is properly recognized as starting or playable
    const testFrame: FrameNode = {
      id: 'proto_frame_main',
      name: 'Main Screen',
      type: 'frame',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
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
    store.addNode(testFrame);
    const updatedDoc = useDocumentStore.getState().document;
    const framesAfter = PrototypeEngine.getAllFrames(updatedDoc);
    expect(framesAfter.some((f) => f.id === 'proto_frame_main')).toBe(true);

    const protoState = PrototypeEngine.initPrototypeState('proto_frame_main');
    expect(protoState.currentFrameId).toBe('proto_frame_main');
    expect(protoState.history).toEqual(['proto_frame_main']);
  });

  it('nudgeSelected moves objects by 1px and 10px correctly', () => {
    const store = useDocumentStore.getState();
    const rect: RectangleNode = {
      id: 'arrow_nudge_test',
      name: 'Nudge Test',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 50,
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
    store.setSelectedIds(['arrow_nudge_test']);

    // Nudge right 1px
    store.nudgeSelected(1, 0);
    let n = store.findNode('arrow_nudge_test');
    expect(n?.x).toBe(101);
    expect(n?.y).toBe(100);

    // Nudge down 10px (Shift + ArrowDown)
    store.nudgeSelected(0, 10);
    n = store.findNode('arrow_nudge_test');
    expect(n?.x).toBe(101);
    expect(n?.y).toBe(110);

    // Nudge left 10px and up 1px
    store.nudgeSelected(-10, -1);
    n = store.findNode('arrow_nudge_test');
    expect(n?.x).toBe(91);
    expect(n?.y).toBe(109);
  });

  it('moving a group moves all of its child elements together in lockstep', () => {
    const store = useDocumentStore.getState();

    const item1: RectangleNode = {
      id: 'group_child_1',
      name: 'Box 1',
      type: 'rectangle',
      x: 50,
      y: 50,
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
    };
    const item2: RectangleNode = {
      id: 'group_child_2',
      name: 'Box 2',
      type: 'rectangle',
      x: 100,
      y: 50,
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
    };
    store.addNode(item1);
    store.addNode(item2);

    store.setSelectedIds(['group_child_1', 'group_child_2']);
    store.groupSelected();

    const activePage = useDocumentStore.getState().document.pages.find((p) => p.id === useDocumentStore.getState().document.activePageId)!;
    const groupNode = activePage.nodes.find((n) => n.type === 'group');
    expect(groupNode).toBeDefined();
    expect(groupNode!.children).toHaveLength(2);

    const initialGroupX = groupNode!.x;
    const initialGroupY = groupNode!.y;
    const initialChild1X = groupNode!.children![0].x;
    const initialChild2X = groupNode!.children![1].x;

    // Move group by (dx=30, dy=20)
    store.updateNode(groupNode!.id, { x: initialGroupX + 30, y: initialGroupY + 20 });

    const movedGroup = store.findNode(groupNode!.id);
    expect(movedGroup?.x).toBe(initialGroupX + 30);
    expect(movedGroup?.y).toBe(initialGroupY + 20);

    // All children inside the group MUST shift by (30, 20) in lockstep
    expect(movedGroup?.children?.[0].x).toBe(initialChild1X + 30);
    expect(movedGroup?.children?.[0].y).toBe(50 + 20);
    expect(movedGroup?.children?.[1].x).toBe(initialChild2X + 30);
    expect(movedGroup?.children?.[1].y).toBe(50 + 20);
  });
});
