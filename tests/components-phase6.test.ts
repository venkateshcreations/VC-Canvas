import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentEngine } from '../src/core/components/ComponentEngine';
import { TokenManager, DEFAULT_DESIGN_TOKENS } from '../src/core/tokens/TokenManager';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  FrameNode,
  RectangleNode,
  TextNode,
  ComponentNode,
  InstanceNode,
  ComponentProperty,
  SceneNode,
} from '../src/core/document/types';

describe('Phase 6: Components and Design Systems', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 6 Test Project');
  });

  it('creates a master component from a node or frame', () => {
    const frame: FrameNode = {
      id: 'f_btn',
      name: 'Primary Button',
      type: 'frame',
      x: 100,
      y: 100,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#0d99ff',
      clipContent: true,
      children: [
        {
          id: 'btn_label',
          name: 'Label',
          type: 'text',
          x: 120,
          y: 114,
          width: 80,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Click Me',
          fontSize: 14,
          fontFamily: 'Inter, sans-serif',
          fontWeight: 600,
          textAlign: 'center',
          letterSpacing: 0,
          lineHeight: 20,
          fills: [{ id: 'f_lbl', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        },
      ],
      fills: [{ id: 'f_btn_bg', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const master = ComponentEngine.createMasterComponent(frame);

    expect(master.type).toBe('component');
    expect(master.componentId).toBeDefined();
    expect(master.name).toContain('Primary Button');
    expect(master.children.length).toBe(1);
    expect(master.children[0].id).toBe('btn_label');
  });

  it('creates an instance linked to the master component', () => {
    const master: ComponentNode = {
      id: 'master_1',
      componentId: 'comp_test_123',
      name: '❖ Card',
      type: 'component',
      x: 200,
      y: 200,
      width: 300,
      height: 180,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [
        {
          id: 'card_bg',
          name: 'Background',
          type: 'rectangle',
          x: 200,
          y: 200,
          width: 300,
          height: 180,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 12,
          fills: [{ id: 'f1', type: 'solid', color: '#1e1e1e', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const instance = ComponentEngine.createInstance(master, { x: 600, y: 300 });

    expect(instance.type).toBe('instance');
    expect(instance.componentId).toBe(master.componentId);
    expect(instance.x).toBe(600);
    expect(instance.y).toBe(300);
    expect(instance.children.length).toBe(1);
    // Relative position shifted by +400, +100
    expect(instance.children[0].x).toBe(600);
    expect(instance.children[0].y).toBe(300);
  });

  it('updates linked instances when the master component is modified while preserving overrides', () => {
    // Acceptance criteria: Editing a component updates its linked instances according to the component override rules
    const master: ComponentNode = {
      id: 'master_btn',
      componentId: 'comp_btn_001',
      name: '❖ Master Button',
      type: 'component',
      x: 0,
      y: 0,
      width: 160,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [
        {
          id: 'child_text',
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
          fontFamily: 'Inter, sans-serif',
          fontWeight: 500,
          textAlign: 'left',
          letterSpacing: 0,
          lineHeight: 20,
          fills: [{ id: 'f_white', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        },
      ],
      fills: [{ id: 'f_blue', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const instance1 = ComponentEngine.createInstance(master, { x: 300, y: 100 });
    const instance2 = ComponentEngine.createInstance(master, { x: 500, y: 100 });

    // Instance 2 overrides its button label text to "Submit Form"
    const overriddenInstance2 = ComponentEngine.setInstanceOverride(instance2, 'child_text', {
      text: 'Submit Form',
    });

    expect((overriddenInstance2.children[0] as TextNode).text).toBe('Submit Form');

    // Now edit the Master Component:
    // 1. Change master font size to 18
    // 2. Change master button width to 200
    // 3. Change master fill color to purple '#8b5cf6'
    const updatedMaster: ComponentNode = {
      ...master,
      width: 200,
      fills: [{ id: 'f_purple', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
      children: [
        {
          ...master.children[0],
          fontSize: 18,
        } as TextNode,
      ],
    };

    const sceneTree = [updatedMaster, instance1, overriddenInstance2];
    const syncedTree = ComponentEngine.syncAllInstances(sceneTree, updatedMaster);

    const syncedInst1 = syncedTree[1] as InstanceNode;
    const syncedInst2 = syncedTree[2] as InstanceNode;

    // Instance 1 (no overrides):
    // Receives updated width (200), updated fill (purple), updated fontSize (18), and keeps default label
    expect(syncedInst1.width).toBe(200);
    expect(syncedInst1.fills[0].color).toBe('#8b5cf6');
    expect((syncedInst1.children[0] as TextNode).fontSize).toBe(18);
    expect((syncedInst1.children[0] as TextNode).text).toBe('Default Label');

    // Instance 2 (with text override):
    // Receives updated width (200), updated fill (purple), updated fontSize (18), BUT PRESERVES overridden text!
    expect(syncedInst2.width).toBe(200);
    expect(syncedInst2.fills[0].color).toBe('#8b5cf6');
    expect((syncedInst2.children[0] as TextNode).fontSize).toBe(18);
    expect((syncedInst2.children[0] as TextNode).text).toBe('Submit Form');
  });

  it('detaches an instance into a plain frame', () => {
    const master: ComponentNode = {
      id: 'm1',
      componentId: 'comp_detach_test',
      name: '❖ Widget',
      type: 'component',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const instance = ComponentEngine.createInstance(master, { x: 200, y: 200 });
    const detached = ComponentEngine.detachInstance(instance);

    expect(detached.type).toBe('frame');
    expect((detached as any).componentId).toBeUndefined();
    expect(detached.name).toContain('Widget');
  });

  it('supports component properties (text and boolean visibility bindings)', () => {
    const textProp: ComponentProperty = {
      id: 'prop_label',
      name: 'Label Text',
      type: 'text',
      defaultValue: 'Default Button',
      nodeTargetId: 'target_text',
      nodeTargetField: 'text',
    };

    const boolProp: ComponentProperty = {
      id: 'prop_icon',
      name: 'Show Icon',
      type: 'boolean',
      defaultValue: true,
      nodeTargetId: 'target_icon',
      nodeTargetField: 'visible',
    };

    const master: ComponentNode = {
      id: 'm_prop',
      componentId: 'comp_prop_01',
      name: '❖ Custom Button',
      type: 'component',
      x: 0,
      y: 0,
      width: 150,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      properties: [textProp, boolProp],
      children: [
        {
          id: 'target_icon',
          name: 'Icon',
          type: 'rectangle',
          x: 10,
          y: 10,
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
        },
        {
          id: 'target_text',
          name: 'Label',
          type: 'text',
          x: 40,
          y: 10,
          width: 80,
          height: 20,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Default Button',
          fontSize: 14,
          fontFamily: 'Inter, sans-serif',
          fontWeight: 400,
          textAlign: 'left',
          letterSpacing: 0,
          lineHeight: 20,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const instance = ComponentEngine.createInstance(master, { x: 300, y: 100 });

    // Modify bound property values on the instance
    const modifiedInstance: InstanceNode = {
      ...instance,
      propertyValues: {
        'Label Text': 'Get Started Now',
        'Show Icon': false,
      },
    };

    const resolved = ComponentEngine.resolveInstance(modifiedInstance, master);

    // Text child should reflect the text property
    const labelChild = resolved.children.find((c) => c.name === 'Label') as TextNode;
    expect(labelChild.text).toBe('Get Started Now');

    // Icon child should reflect the boolean visibility property
    const iconChild = resolved.children.find((c) => c.name === 'Icon');
    expect(iconChild?.visible).toBe(false);
  });

  it('supports component variants and variant switching', () => {
    const primarySnapshot: SceneNode = {
      id: 'snap_primary',
      name: 'Primary Button',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 6,
      fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const dangerSnapshot: SceneNode = {
      id: 'snap_danger',
      name: 'Danger Button',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 6,
      fills: [{ id: 'f2', type: 'solid', color: '#ef4444', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    let master: ComponentNode = {
      id: 'm_variants',
      componentId: 'comp_variants_01',
      name: '❖ Variant Button',
      type: 'component',
      x: 0,
      y: 0,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [primarySnapshot],
      fills: [],
      strokes: [],
      effects: [],
    };

    master = ComponentEngine.addVariant(master, 'Primary', { Variant: 'Primary' }, {
      ...primarySnapshot,
      children: [primarySnapshot],
    });
    master = ComponentEngine.addVariant(master, 'Danger', { Variant: 'Danger' }, {
      ...dangerSnapshot,
      children: [dangerSnapshot],
    });

    expect(master.variants?.length).toBe(2);

    const instance = ComponentEngine.createInstance(master, { x: 200, y: 100 });

    // Switch variant to Danger
    const switched = ComponentEngine.switchVariant(instance, master, { Variant: 'Danger' });
    expect(switched.variantProperties?.['Variant']).toBe('Danger');
    expect(switched.children[0].fills[0].color).toBe('#ef4444');
  });

  it('manages design tokens and exports/imports token libraries', () => {
    let tokens = DEFAULT_DESIGN_TOKENS;
    expect(tokens.colors.length).toBeGreaterThan(5);
    expect(tokens.typography.length).toBeGreaterThan(4);
    expect(tokens.spacing.length).toBeGreaterThan(4);
    expect(tokens.radii.length).toBeGreaterThan(3);

    // Add a custom color token
    tokens = TokenManager.addColorToken(tokens, 'Brand Accent 700', '#4f46e5');
    const addedColor = tokens.colors.find((c) => c.name === 'Brand Accent 700');
    expect(addedColor).toBeDefined();
    expect(addedColor?.value).toBe('#4f46e5');

    // Add spacing token
    tokens = TokenManager.addSpacingToken(tokens, 'Space Super Giant', 128);
    expect(tokens.spacing.some((s) => s.value === 128)).toBe(true);

    // Export to JSON string
    const jsonString = TokenManager.exportTokensToJSON(tokens);
    expect(typeof jsonString).toBe('string');
    expect(jsonString).toContain('#4f46e5');

    // Import from JSON string
    const importResult = TokenManager.importTokensFromJSON(jsonString);
    expect(importResult.success).toBe(true);
    expect(importResult.tokens?.colors.length).toBe(tokens.colors.length);
  });

  it('integrates component creation and instance syncing with DocumentStore', () => {
    const store = useDocumentStore.getState();

    // 1. Add a test shape to the canvas
    const rect: RectangleNode = {
      id: 'rect_to_comp',
      name: 'Action Box',
      type: 'rectangle',
      x: 150,
      y: 150,
      width: 120,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 8,
      fills: [{ id: 'f_test', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    store.addNode(rect);
    store.setSelectedIds([rect.id]);

    // 2. Convert to component via DocumentStore action
    store.createComponentFromSelection();

    const docAfterComp = useDocumentStore.getState().document;
    const activePage = docAfterComp.pages.find((p) => p.id === docAfterComp.activePageId)!;
    const compNode = activePage.nodes.find((n) => n.id === rect.id) as ComponentNode;

    expect(compNode).toBeDefined();
    expect(compNode.type).toBe('component');
    expect(compNode.componentId).toBeDefined();

    // 3. Insert an instance of this component
    store.insertComponentInstance(compNode.componentId, { x: 400, y: 150 });

    const docAfterInst = useDocumentStore.getState().document;
    const pageAfterInst = docAfterInst.pages.find((p) => p.id === docAfterInst.activePageId)!;
    const instanceNode = pageAfterInst.nodes.find((n) => n.type === 'instance') as InstanceNode;

    expect(instanceNode).toBeDefined();
    expect(instanceNode.componentId).toBe(compNode.componentId);

    // 4. Update the master component in the store and verify automatic sync to instance
    store.updateNode(compNode.id, {
      width: 250,
    });

    const docAfterUpdate = useDocumentStore.getState().document;
    const pageAfterUpdate = docAfterUpdate.pages.find((p) => p.id === docAfterUpdate.activePageId)!;
    const syncedInstance = pageAfterUpdate.nodes.find((n) => n.id === instanceNode.id) as InstanceNode;

    // Instance width is automatically updated from 120 to 250!
    expect(syncedInstance.width).toBe(250);
  });
});
