import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentEngine } from '../src/core/components/ComponentEngine';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  ComponentNode,
  ComponentSetNode,
  RectangleNode,
} from '../src/core/document/types';

describe('Component Sets & Variant Management', () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState());
  });

  const createDummyRectangle = (id: string, color: string, x: number = 0, y: number = 0): RectangleNode => ({
    id,
    name: `Rect ${id}`,
    type: 'rectangle',
    x,
    y,
    width: 120,
    height: 48,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    cornerRadius: 0,
    fills: [{ id: `f_${id}`, type: 'solid', color, opacity: 1, visible: true }],
    strokes: [],
    effects: [],
  });

  it('creates a ComponentSet from multiple components with dashed container bounds', () => {
    const comp1 = ComponentEngine.createMasterComponent(createDummyRectangle('r1', '#ef4444', 100, 100));
    const comp2 = ComponentEngine.createMasterComponent(createDummyRectangle('r2', '#3b82f6', 100, 180));

    const set = ComponentEngine.createComponentSet([comp1, comp2], 'Primary Button');

    expect(set.type).toBe('component-set');
    expect(set.name).toBe('Primary Button');
    expect(set.children.length).toBe(2);
    // Container should enclose both with 24px padding
    expect(set.x).toBe(100 - 24);
    expect(set.y).toBe(100 - 24);
    expect(set.width).toBeGreaterThanOrEqual(120 + 48);
    expect(set.height).toBeGreaterThanOrEqual(80 + 48 + 48);

    const firstChild = set.children[0] as ComponentNode;
    expect(firstChild.componentSetId).toBe(set.id);
    expect(firstChild.variantProperties).toBeDefined();
    expect(firstChild.variantProperties?.['Property 1']).toBe('Variant 1');
  });

  it('converts a single standalone component into a ComponentSet with 2 variants', () => {
    const master = ComponentEngine.createMasterComponent(createDummyRectangle('r1', '#10b981', 200, 200));
    const { componentSet, newVariant } = ComponentEngine.convertComponentToComponentSet(master);

    expect(componentSet.type).toBe('component-set');
    expect(componentSet.children.length).toBe(2);
    expect(newVariant.variantProperties?.['Property 1']).toBe('Variant 2');
    expect(newVariant.y).toBe(master.y + master.height + 20); // 20px spacing
  });

  it('adds subsequent variants cleanly spaced 20px below lowest variant and auto-expands container', () => {
    const master = ComponentEngine.createMasterComponent(createDummyRectangle('r1', '#6366f1', 50, 50));
    const { componentSet } = ComponentEngine.convertComponentToComponentSet(master);

    const initialHeight = componentSet.height;
    const { updatedSet, newVariant } = ComponentEngine.addVariantToSet(componentSet);

    expect(updatedSet.children.length).toBe(3);
    expect(newVariant.variantProperties?.['Property 1']).toBe('Variant 3');
    expect(updatedSet.height).toBeGreaterThan(initialHeight);
  });

  it('swaps instance between variants in a ComponentSet via DocumentStore', () => {
    const store = useDocumentStore.getState();
    const rect = createDummyRectangle('test_rect', '#8b5cf6');
    store.addNode(rect);
    store.setSelectedIds([rect.id]);

    // Create component from selection
    store.createComponentFromSelection();
    const createdCompId = useDocumentStore.getState().selectedIds[0];
    expect(createdCompId).toBeDefined();

    // Add variant (converts into ComponentSet with 2 variants)
    store.addVariantToSelected();
    const activePage = useDocumentStore.getState().document.pages[0];
    const compSet = activePage.nodes.find((n) => n.type === 'component-set') as ComponentSetNode;
    expect(compSet).toBeDefined();
    expect(compSet.children.length).toBe(2);

    const variant1 = compSet.children[0] as ComponentNode;
    const variant2 = compSet.children[1] as ComponentNode;

    // Insert an instance of variant 1
    store.insertComponentInstance(variant1.componentId);
    const instId = useDocumentStore.getState().selectedIds[0];
    expect(instId).toBeDefined();

    // Swap instance variant to variant 2
    store.swapInstanceVariant(instId, variant2.componentId);

    const updatedInst = useDocumentStore.getState().findNode(instId) as any;
    expect(updatedInst.componentId).toBe(variant2.componentId);
    expect(updatedInst.variantProperties?.['Property 1']).toBe('Variant 2');
  });

  it('updates variant properties and propagates name changes', () => {
    const store = useDocumentStore.getState();
    const rect = createDummyRectangle('r_prop', '#f59e0b');
    store.addNode(rect);
    store.setSelectedIds([rect.id]);
    store.createComponentFromSelection();
    store.addVariantToSelected();

    const activePage = useDocumentStore.getState().document.pages[0];
    const compSet = activePage.nodes.find((n) => n.type === 'component-set') as ComponentSetNode;
    const variant1 = compSet.children[0] as ComponentNode;

    store.updateVariantProperties(variant1.id, { 'State': 'Hover', 'Size': 'Large' });

    const updated = useDocumentStore.getState().findNode(variant1.id) as ComponentNode;
    expect(updated.variantProperties?.['State']).toBe('Hover');
    expect(updated.variantProperties?.['Size']).toBe('Large');
    expect(updated.name).toContain('State=Hover');
  });
});
