import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode } from '../src/core/document/types';
import { PrototypeEngine } from '../src/core/prototype/PrototypeEngine';

describe('Figma Present & Preview Options', () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState());
  });

  it('manages presentationMode between present and preview', () => {
    const store = useDocumentStore.getState();
    expect(store.presentationMode).toBe('present');
    expect(store.isPreviewOpen).toBe(false);
    expect(store.isPrototypeOpen).toBe(false);

    // Switch to preview mode
    store.setPresentationMode('preview');
    expect(useDocumentStore.getState().presentationMode).toBe('preview');

    // Open preview
    store.openPreview();
    expect(useDocumentStore.getState().isPreviewOpen).toBe(true);

    // Toggle preview closes it
    store.togglePreview();
    expect(useDocumentStore.getState().isPreviewOpen).toBe(false);

    // Open prototype (Present)
    store.setPresentationMode('present');
    store.openPrototype();
    expect(useDocumentStore.getState().isPrototypeOpen).toBe(true);

    store.closePrototype();
    expect(useDocumentStore.getState().isPrototypeOpen).toBe(false);
  });

  it('resolves active frames for preview and prototype navigation', () => {
    const store = useDocumentStore.getState();

    const f1: FrameNode = {
      id: 'frame_mobile',
      name: 'Mobile 390',
      type: 'frame',
      x: 0,
      y: 0,
      width: 390,
      height: 844,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const f2: FrameNode = {
      id: 'frame_desktop',
      name: 'Desktop 1440',
      type: 'frame',
      x: 500,
      y: 0,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#f5f5f5',
      clipContent: true,
      children: [],
      fills: [{ id: 'f2', type: 'solid', color: '#f5f5f5', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.document.pages[0].nodes = [f1, f2];

    const allFrames = PrototypeEngine.getAllFrames(store.document);
    expect(allFrames.length).toBe(2);
    expect(allFrames[0].id).toBe('frame_mobile');
    expect(allFrames[1].id).toBe('frame_desktop');

    // Init prototype state from starting frame
    const protoState = PrototypeEngine.initPrototypeState('frame_mobile');
    expect(protoState.currentFrameId).toBe('frame_mobile');
    expect(protoState.history).toEqual(['frame_mobile']);
  });
});
