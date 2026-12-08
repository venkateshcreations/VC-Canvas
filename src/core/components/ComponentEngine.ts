import {
  ComponentNode,
  ComponentSetNode,
  InstanceNode,
  SceneNode,
  FrameNode,
  ComponentProperty,
  ComponentVariant,
} from '../document/types';

export interface ComponentPropertyInput {
  id?: string;
  name: string;
  type: ComponentProperty['type'] | 'instance-swap';
  defaultValue: string | boolean;
  options?: string[];
  nodeTargetId?: string;
  nodeTargetField?: 'text' | 'visible';
}

export class ComponentEngine {
  /**
   * Convert any SceneNode into a Master Component
   */
  static createMasterComponent(node: SceneNode): ComponentNode {
    const componentId = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const componentName = node.name.startsWith('❖') ? node.name : `❖ ${node.name}`;

    // If node already has children (Frame or Group), preserve them with parentId set to the new component
    let children: SceneNode[] = [];
    let containerFills: any[] = [];
    let containerStrokes: any[] = [];
    let containerEffects: any[] = [];
    let containerBgColor = 'transparent';

    if (node.children && node.children.length > 0) {
      children = node.children.map((child) => ({
        ...child,
        parentId: node.id,
      }));
      // Only existing Frame containers retain their own container fills/strokes/effects; groups and other wrappers remain transparent
      const keepContainerStyles = node.type === 'frame';
      containerFills = keepContainerStyles ? (node.fills || []) : [];
      containerStrokes = keepContainerStyles ? (node.strokes || []) : [];
      containerEffects = keepContainerStyles ? (node.effects || []) : [];
      containerBgColor = keepContainerStyles ? ((node as any).backgroundColor || 'transparent') : 'transparent';
    } else {
      // For a standalone shape/text, wrap it as the primary child inside a transparent component container
      const childClone: SceneNode = JSON.parse(JSON.stringify(node));
      childClone.id = `${node.id}_inner`;
      childClone.parentId = node.id;
      // Coordinates remain in world space matching CanvasForge architecture
      childClone.x = node.x;
      childClone.y = node.y;
      children = [childClone];
      // The component container MUST be transparent with no duplicate strokes/effects
      containerFills = [];
      containerStrokes = [];
      containerEffects = [];
      containerBgColor = 'transparent';
    }

    const masterComponent: ComponentNode = {
      ...node,
      id: node.id,
      componentId,
      name: componentName,
      type: 'component',
      fills: containerFills,
      strokes: containerStrokes,
      effects: containerEffects,
      backgroundColor: containerBgColor,
      children,
      properties: [],
      variants: [],
      currentVariantId: undefined,
    };

    return masterComponent;
  }

  /**
   * Create an Instance linked to a Master Component
   */
  static createInstance(
    master: ComponentNode,
    pos?: { x: number; y: number }
  ): InstanceNode {
    const instanceId = `inst_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const cleanMasterName = master.name.replace(/^❖\s*/, '');
    const instanceName = `◇ ${cleanMasterName} Instance`;

    const targetX = pos ? Math.round(pos.x) : master.x + 40;
    const targetY = pos ? Math.round(pos.y) : master.y + 40;

    const deltaX = targetX - master.x;
    const deltaY = targetY - master.y;

    // Clone master children and recursively shift their coordinates to match instance position
    const shiftChildSubtree = (node: SceneNode, parentId: string): SceneNode => {
      const clone: SceneNode = JSON.parse(JSON.stringify(node));
      clone.x += deltaX;
      clone.y += deltaY;
      clone.parentId = parentId;
      if (clone.children && clone.children.length > 0) {
        clone.children = clone.children.map((c) => shiftChildSubtree(c, clone.id));
      }
      return clone;
    };
    const clonedChildren: SceneNode[] = master.children.map((child) =>
      shiftChildSubtree(child, instanceId)
    );

    // Initialize default property values from master properties
    const propertyValues: Record<string, string | boolean> = {};
    if (master.properties) {
      for (const prop of master.properties) {
        propertyValues[prop.name] = prop.defaultValue;
      }
    }

    const instance: InstanceNode = {
      ...JSON.parse(JSON.stringify(master)),
      id: instanceId,
      type: 'instance',
      componentId: master.componentId,
      name: instanceName,
      x: targetX,
      y: targetY,
      children: clonedChildren,
      propertyValues,
      variantProperties: {},
      overrides: {},
    };

    return instance;
  }

  /**
   * Detach an instance into a plain FrameNode, breaking the component link
   */
  static detachInstance(instance: InstanceNode): FrameNode {
    const cleanName = instance.name.replace(/^[◇❖]\s*/, '').replace(/\s*Instance$/, '');
    const detachedFrame: FrameNode = {
      ...JSON.parse(JSON.stringify(instance)),
      type: 'frame',
      name: `${cleanName} (Detached)`,
      backgroundColor: (instance as any).backgroundColor || '#ffffff',
      clipContent: (instance as any).clipContent ?? true,
      children: instance.children.map((child) => ({
        ...child,
        parentId: instance.id,
      })),
    };

    delete (detachedFrame as any).componentId;
    delete (detachedFrame as any).overrides;
    delete (detachedFrame as any).propertyValues;
    delete (detachedFrame as any).variantProperties;

    return detachedFrame;
  }

  /**
   * Resolve an instance against the master component, applying overrides and property bindings
   */
  static resolveInstance(
    instance: InstanceNode,
    master: ComponentNode
  ): InstanceNode {
    if (instance.componentId !== master.componentId) {
      return instance;
    }

    const deltaX = instance.x - master.x;
    const deltaY = instance.y - master.y;

    // Choose base children from matching variant if specified, or default master children
    let baseChildren = master.children;
    if (instance.variantProperties && master.variants && master.variants.length > 0) {
      const matchingVariant = master.variants.find((v) => {
        return Object.entries(instance.variantProperties || {}).every(
          ([key, val]) => v.properties[key] === val
        );
      });
      if (matchingVariant && matchingVariant.nodeSnapshot.children) {
        baseChildren = matchingVariant.nodeSnapshot.children;
      }
    }

    const overrides = instance.overrides || {};
    const propertyValues = instance.propertyValues || {};

    const resolveChild = (masterChild: SceneNode): SceneNode => {
      let resolved: SceneNode = JSON.parse(JSON.stringify(masterChild));

      // Translate master position to instance space
      resolved.x = masterChild.x + deltaX;
      resolved.y = masterChild.y + deltaY;
      resolved.parentId = instance.id;

      // Apply bound component properties (Text / Boolean)
      if (master.properties) {
        for (const prop of master.properties) {
          const boundVal = propertyValues[prop.name];
          if (boundVal !== undefined && prop.nodeTargetId === masterChild.id) {
            if (prop.type === 'text' && resolved.type === 'text') {
              (resolved as any).text = String(boundVal);
            } else if (prop.type === 'boolean') {
              resolved.visible = Boolean(boundVal);
            }
          }
        }
      }

      // Apply direct child overrides if present
      const childOverride = overrides[masterChild.id];
      if (childOverride) {
        // Deep copy non-position overrides
        const { x, y, ...styleOverrides } = childOverride;
        resolved = {
          ...resolved,
          ...styleOverrides,
          // If relative position override exists, keep relative offset
          x: x !== undefined ? instance.x + (x - master.x) : resolved.x,
          y: y !== undefined ? instance.y + (y - master.y) : resolved.y,
        } as SceneNode;
      }

      // If this child is itself a nested instance, recursively resolve it if master is available
      if (resolved.children && resolved.children.length > 0) {
        resolved.children = resolved.children.map((subChild) => resolveChild(subChild));
      }

      return resolved;
    };

    const updatedChildren = baseChildren.map((c) => resolveChild(c));

    return {
      ...instance,
      width: master.width,
      height: master.height,
      fills: overrides[instance.id]?.fills || master.fills,
      strokes: overrides[instance.id]?.strokes || master.strokes,
      effects: overrides[instance.id]?.effects || master.effects,
      children: updatedChildren,
    };
  }

  /**
   * Recursively sync all instances of a Master Component across all nodes in the document
   */
  static syncAllInstances(nodes: SceneNode[], master: ComponentNode): SceneNode[] {
    return nodes.map((node) => {
      let current = node;
      if (current.type === 'instance' && (current as InstanceNode).componentId === master.componentId) {
        current = this.resolveInstance(current as InstanceNode, master);
      }

      if (current.children && current.children.length > 0) {
        return {
          ...current,
          children: this.syncAllInstances(current.children, master),
        };
      }

      return current;
    });
  }

  /**
   * Set an override for a specific child node in an instance
   */
  static setInstanceOverride(
    instance: InstanceNode,
    targetNodeId: string,
    updates: Partial<SceneNode>
  ): InstanceNode {
    const updatedOverrides: Record<string, any> = {
      ...(instance.overrides || {}),
      [targetNodeId]: {
        ...((instance.overrides || {})[targetNodeId] || {}),
        ...updates,
      },
    };

    // Apply immediate local update to the matching child in instance.children
    const applyToChild = (children: SceneNode[]): SceneNode[] => {
      return children.map((child) => {
        if (child.id === targetNodeId || child.id === `${targetNodeId}_inner`) {
          return { ...child, ...updates } as SceneNode;
        }
        if (child.children) {
          return { ...child, children: applyToChild(child.children) };
        }
        return child;
      });
    };

    return {
      ...instance,
      overrides: updatedOverrides,
      children: applyToChild(instance.children),
    };
  }

  /**
   * Reset all overrides on an instance and restore geometry, styles, and children from the master component
   */
  static resetInstanceOverrides(
    instance: InstanceNode,
    master: ComponentNode
  ): InstanceNode {
    const defaultPropertyValues: Record<string, string | boolean> = {};
    if (master.properties) {
      for (const prop of master.properties) {
        defaultPropertyValues[prop.name] = prop.defaultValue;
      }
    }

    const cleared: InstanceNode = {
      ...instance,
      width: master.width,
      height: master.height,
      fills: JSON.parse(JSON.stringify(master.fills || [])),
      strokes: JSON.parse(JSON.stringify(master.strokes || [])),
      effects: JSON.parse(JSON.stringify(master.effects || [])),
      overrides: {},
      propertyValues: defaultPropertyValues,
    };

    if ((master as any).cornerRadius !== undefined) {
      (cleared as any).cornerRadius = JSON.parse(JSON.stringify((master as any).cornerRadius));
    } else {
      delete (cleared as any).cornerRadius;
    }

    return this.resolveInstance(cleared, master);
  }

  /**
   * Push an instance's visual and child overrides back onto the Master Component
   */
  static pushOverridesToMain(
    instance: InstanceNode,
    master: ComponentNode
  ): ComponentNode {
    const deltaX = master.x - instance.x;
    const deltaY = master.y - instance.y;
    const overrides = instance.overrides || {};

    const syncChildToMaster = (
      masterChild: SceneNode,
      instChildren: SceneNode[],
      index: number
    ): SceneNode => {
      const matchingInstChild =
        instChildren.find(
          (c) => c.id === masterChild.id || c.id === `${masterChild.id}_inner`
        ) || instChildren[index];

      const childOverride = overrides[masterChild.id];
      let updated: SceneNode = JSON.parse(JSON.stringify(masterChild));

      if (matchingInstChild) {
        const clonedInst: SceneNode = JSON.parse(JSON.stringify(matchingInstChild));
        updated = {
          ...updated,
          ...clonedInst,
          id: masterChild.id,
          parentId: master.id,
          x: clonedInst.x + deltaX,
          y: clonedInst.y + deltaY,
        } as SceneNode;

        if (masterChild.children && clonedInst.children) {
          updated.children = masterChild.children.map((subMaster, subIdx) =>
            syncChildToMaster(subMaster, clonedInst.children || [], subIdx)
          );
        }
      } else if (childOverride) {
        const { x, y, ...styleOverrides } = childOverride;
        updated = {
          ...updated,
          ...JSON.parse(JSON.stringify(styleOverrides)),
        } as SceneNode;
      }

      return updated;
    };

    const updatedChildren = (master.children || []).map((mc, idx) =>
      syncChildToMaster(mc, instance.children || [], idx)
    );

    const instRootOverride = overrides[instance.id];
    const updatedMaster: ComponentNode = {
      ...master,
      width: instance.width,
      height: instance.height,
      fills: JSON.parse(JSON.stringify(instRootOverride?.fills || instance.fills || master.fills || [])),
      strokes: JSON.parse(JSON.stringify(instRootOverride?.strokes || instance.strokes || master.strokes || [])),
      effects: JSON.parse(JSON.stringify(instRootOverride?.effects || instance.effects || master.effects || [])),
      children: updatedChildren,
    };

    if ((instance as any).cornerRadius !== undefined) {
      (updatedMaster as any).cornerRadius = JSON.parse(
        JSON.stringify((instance as any).cornerRadius)
      );
    }

    return updatedMaster;
  }

  /**
   * Swap an instance to a different Master Component while preserving matching text and fill overrides
   */
  static swapInstanceComponent(
    instance: InstanceNode,
    newMaster: ComponentNode
  ): InstanceNode {
    const cleanNewName = newMaster.name.replace(/^❖\s*/, '');
    const preservedOverrides: Record<string, Partial<SceneNode>> = {};

    // Collect existing text & fill overrides from instance children by name and type
    const flatInstChildren: SceneNode[] = [];
    const collect = (list: SceneNode[]) => {
      for (const c of list) {
        flatInstChildren.push(c);
        if (c.children) collect(c.children);
      }
    };
    collect(instance.children || []);

    const matchChildren = (masterChildren: SceneNode[]) => {
      for (const mc of masterChildren) {
        const match =
          flatInstChildren.find(
            (ic) => ic.type === mc.type && ic.name === mc.name
          ) ||
          flatInstChildren.find((ic) => ic.type === mc.type);

        if (match) {
          const ov: Partial<SceneNode> = {};
          if (mc.type === 'text' && match.type === 'text') {
            (ov as any).text = (match as any).text;
          }
          if (match.fills && match.fills.length > 0) {
            ov.fills = JSON.parse(JSON.stringify(match.fills));
          }
          if (Object.keys(ov).length > 0) {
            preservedOverrides[mc.id] = ov;
          }
        }
        if (mc.children) matchChildren(mc.children);
      }
    };
    matchChildren(newMaster.children || []);

    // Preserve matching propertyValues
    const nextPropertyValues: Record<string, string | boolean> = {};
    if (newMaster.properties) {
      for (const prop of newMaster.properties) {
        const prevVal = instance.propertyValues?.[prop.name];
        nextPropertyValues[prop.name] =
          prevVal !== undefined ? prevVal : prop.defaultValue;
      }
    }

    const swappedBase: InstanceNode = {
      ...instance,
      componentId: newMaster.componentId || newMaster.id,
      name: instance.name.startsWith('◇')
        ? `◇ ${cleanNewName} Instance`
        : instance.name,
      width: newMaster.width,
      height: newMaster.height,
      fills: JSON.parse(JSON.stringify(newMaster.fills || [])),
      strokes: JSON.parse(JSON.stringify(newMaster.strokes || [])),
      effects: JSON.parse(JSON.stringify(newMaster.effects || [])),
      propertyValues: nextPropertyValues,
      variantProperties: newMaster.variantProperties
        ? { ...newMaster.variantProperties }
        : {},
      overrides: preservedOverrides,
    };

    if ((newMaster as any).cornerRadius !== undefined) {
      (swappedBase as any).cornerRadius = JSON.parse(
        JSON.stringify((newMaster as any).cornerRadius)
      );
    }

    return this.resolveInstance(swappedBase, newMaster);
  }

  /**
   * Add a variant to a Master Component
   */
  static addVariant(
    master: ComponentNode,
    variantName: string,
    properties: Record<string, string>,
    snapshot: SceneNode
  ): ComponentNode {
    const variantId = `var_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newVariant: ComponentVariant = {
      id: variantId,
      name: variantName,
      properties,
      nodeSnapshot: JSON.parse(JSON.stringify(snapshot)),
    };

    return {
      ...master,
      variants: [...(master.variants || []), newVariant],
    };
  }

  /**
   * Switch the active variant on an instance given target variant properties
   */
  static switchVariant(
    instance: InstanceNode,
    master: ComponentNode,
    targetProperties: Record<string, string>
  ): InstanceNode {
    const updatedInstance: InstanceNode = {
      ...instance,
      variantProperties: {
        ...(instance.variantProperties || {}),
        ...targetProperties,
      },
    };

    return this.resolveInstance(updatedInstance, master);
  }

  /**
   * Create a ComponentSet enclosing one or more ComponentNodes
   */
  static createComponentSet(
    components: ComponentNode[],
    name?: string
  ): ComponentSetNode {
    const setId = `compset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const cleanName = (name || components[0]?.name || 'Component Set')
      .replace(/^[❖◇\s]+/, '')
      .replace(/\s*Instance$/, '');

    // Calculate bounding box enclosing all components
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const c of components) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + c.width);
      maxY = Math.max(maxY, c.y + c.height);
    }

    if (minX === Infinity) {
      minX = 100;
      minY = 100;
      maxX = 400;
      maxY = 400;
    }

    const padding = 24;
    const setX = Math.round(minX - padding);
    const setY = Math.round(minY - padding);
    const setWidth = Math.round(maxX - minX + padding * 2);
    const setHeight = Math.round(maxY - minY + padding * 2);

    // Update components with componentSetId and variant properties
    const updatedVariants: SceneNode[] = components.map((c, idx) => ({
      ...c,
      parentId: setId,
      componentSetId: setId,
      variantProperties: c.variantProperties || { 'Property 1': `Variant ${idx + 1}` },
      name: c.name.startsWith('Property 1=') ? c.name : `Property 1=Variant ${idx + 1}`,
    }));

    const componentSet: ComponentSetNode = {
      id: setId,
      componentSetId: setId,
      name: cleanName,
      type: 'component-set',
      x: setX,
      y: setY,
      width: setWidth,
      height: setHeight,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [
        {
          id: `s_${Date.now()}`,
          color: '#a855f7',
          width: 1,
          align: 'inside',
          style: 'dashed',
          opacity: 0.8,
          visible: true,
        },
      ],
      effects: [],
      properties: [
        {
          id: 'prop_1',
          name: 'Property 1',
          type: 'variant',
          defaultValue: 'Variant 1',
          options: updatedVariants.map((_, i) => `Variant ${i + 1}`),
        },
      ],
      children: updatedVariants,
    };

    return componentSet;
  }

  /**
   * Convert a single master component into a ComponentSet with an initial variant
   */
  static convertComponentToComponentSet(
    component: ComponentNode
  ): { componentSet: ComponentSetNode; newVariant: ComponentNode } {
    const cleanName = component.name.replace(/^[❖◇\s]+/, '');
    const firstVariant: ComponentNode = {
      ...component,
      name: 'Property 1=Default',
      variantProperties: { 'Property 1': 'Default' },
    };

    // Create the second variant neatly positioned below
    const spacing = 20;
    const newVariantId = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const clonedChildren: SceneNode[] = component.children.map((child) => ({
      ...JSON.parse(JSON.stringify(child)),
      id: `${child.id}_v2_${Date.now()}`,
      parentId: newVariantId,
      y: child.y + component.height + spacing,
    }));

    const newVariant: ComponentNode = {
      ...JSON.parse(JSON.stringify(component)),
      id: newVariantId,
      componentId: newVariantId,
      name: 'Property 1=Variant 2',
      variantProperties: { 'Property 1': 'Variant 2' },
      x: component.x,
      y: component.y + component.height + spacing,
      children: clonedChildren,
    };

    const componentSet = this.createComponentSet([firstVariant, newVariant], cleanName);
    return { componentSet, newVariant };
  }

  /**
   * Add a new variant to an existing ComponentSet
   */
  static addVariantToSet(
    componentSet: ComponentSetNode,
    sourceVariantId?: string
  ): { updatedSet: ComponentSetNode; newVariant: ComponentNode } {
    const variants = (componentSet.children || []).filter(
      (c) => c.type === 'component'
    ) as ComponentNode[];

    const source =
      variants.find((v) => v.id === sourceVariantId) ||
      variants[variants.length - 1] ||
      ({
        id: `comp_base_${Date.now()}`,
        componentId: `comp_base_${Date.now()}`,
        name: 'Variant Base',
        type: 'component',
        x: componentSet.x + 24,
        y: componentSet.y + 24,
        width: 120,
        height: 48,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: 'f_def', type: 'solid', color: '#a855f7', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        children: [],
      } as ComponentNode);

    const variantIndex = variants.length + 1;
    const variantName = `Property 1=Variant ${variantIndex}`;
    const newVariantId = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Position neatly below the lowest existing variant with 20px spacing
    let lowestBottom = componentSet.y + 24;
    for (const v of variants) {
      lowestBottom = Math.max(lowestBottom, v.y + v.height);
    }
    const newY = lowestBottom + 20;
    const newX = source.x;

    const deltaY = newY - source.y;
    const deltaX = newX - source.x;

    const clonedChildren: SceneNode[] = (source.children || []).map((child) => {
      const clone: SceneNode = JSON.parse(JSON.stringify(child));
      clone.id = `${child.id}_v${variantIndex}_${Date.now()}`;
      clone.parentId = newVariantId;
      clone.x += deltaX;
      clone.y += deltaY;
      return clone;
    });

    const newVariant: ComponentNode = {
      ...JSON.parse(JSON.stringify(source)),
      id: newVariantId,
      componentId: newVariantId,
      componentSetId: componentSet.id,
      parentId: componentSet.id,
      name: variantName,
      variantProperties: { 'Property 1': `Variant ${variantIndex}` },
      x: newX,
      y: newY,
      width: source.width,
      height: source.height,
      children: clonedChildren,
    };

    // Calculate new container dimensions with 24px padding around all variants
    const allVariants = [...variants, newVariant];
    const bounds = this.computeComponentSetBounds(allVariants);
    const updatedSet: ComponentSetNode = {
      ...componentSet,
      ...bounds,
      children: allVariants,
    };

    return { updatedSet, newVariant };
  }

  /**
   * Compute bounding box with 24px padding around a list of variant ComponentNodes
   */
  private static computeComponentSetBounds(
    variants: ComponentNode[]
  ): { x: number; y: number; width: number; height: number } {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const v of variants) {
      minX = Math.min(minX, v.x);
      minY = Math.min(minY, v.y);
      maxX = Math.max(maxX, v.x + v.width);
      maxY = Math.max(maxY, v.y + v.height);
    }

    if (minX === Infinity) {
      minX = 100;
      minY = 100;
      maxX = 400;
      maxY = 400;
    }

    const padding = 24;
    return {
      x: Math.round(minX - padding),
      y: Math.round(minY - padding),
      width: Math.round(maxX - minX + padding * 2),
      height: Math.round(maxY - minY + padding * 2),
    };
  }

  /**
   * Add a component property (boolean, text, instance-swap, or variant) to a ComponentNode or ComponentSetNode
   */
  static addComponentProperty<T extends ComponentNode | ComponentSetNode>(
    component: T,
    prop: ComponentPropertyInput
  ): T {
    const existingProps = component.properties || [];
    const newProp: ComponentProperty = {
      id: prop.id || `prop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: prop.name,
      type: prop.type as ComponentProperty['type'],
      defaultValue: prop.defaultValue,
      ...(prop.options ? { options: prop.options } : {}),
      ...(prop.nodeTargetId ? { nodeTargetId: prop.nodeTargetId } : {}),
      ...(prop.nodeTargetField ? { nodeTargetField: prop.nodeTargetField } : {}),
    };

    const existingIdx = existingProps.findIndex(
      (p) => p.id === newProp.id || p.name === newProp.name
    );
    const updatedProps = [...existingProps];
    if (existingIdx >= 0) {
      updatedProps[existingIdx] = newProp;
    } else {
      updatedProps.push(newProp);
    }

    return {
      ...component,
      properties: updatedProps,
    };
  }

  /**
   * Delete a component property by name from a ComponentNode or ComponentSetNode
   */
  static deleteComponentProperty<T extends ComponentNode | ComponentSetNode>(
    component: T,
    propName: string
  ): T {
    const existingProps = component.properties || [];
    return {
      ...component,
      properties: existingProps.filter((p) => p.name !== propName),
    };
  }

  /**
   * Clone an existing variant inside its ComponentSetNode with an incremented variant value
   */
  static duplicateVariantInSet(
    componentSet: ComponentSetNode,
    variantId: string
  ): { updatedSet: ComponentSetNode; newVariant: ComponentNode } | null {
    const variants = (componentSet.children || []).filter(
      (c) => c.type === 'component'
    ) as ComponentNode[];

    const source = variants.find((v) => v.id === variantId);
    if (!source) return null;

    const newVariantId = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const sourceProps = { ...(source.variantProperties || {}) };
    const propKeys = Object.keys(sourceProps);
    const primaryKey = propKeys[0] || 'Property 1';
    const baseVal = sourceProps[primaryKey] || 'Variant 1';

    // Increment trailing number if present, otherwise append ' 2', ensuring uniqueness in set
    const incrementValue = (val: string): string => {
      const match = val.match(/^(.*?)(\d+)$/);
      let prefix = match ? match[1] : `${val} `;
      let num = match ? parseInt(match[2], 10) + 1 : 2;
      let candidate = `${prefix}${num}`;
      const existingValues = new Set(
        variants.map((v) => v.variantProperties?.[primaryKey]).filter(Boolean)
      );
      while (existingValues.has(candidate)) {
        num += 1;
        candidate = `${prefix}${num}`;
      }
      return candidate;
    };

    const nextVal = incrementValue(baseVal);
    const nextVariantProps: Record<string, string> = {
      ...sourceProps,
      [primaryKey]: nextVal,
    };
    const nextName = Object.entries(nextVariantProps)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');

    let lowestBottom = componentSet.y + 24;
    for (const v of variants) {
      lowestBottom = Math.max(lowestBottom, v.y + v.height);
    }
    const newX = source.x;
    const newY = lowestBottom + 20;
    const deltaX = newX - source.x;
    const deltaY = newY - source.y;

    const cloneChildSubtree = (node: SceneNode, parentId: string): SceneNode => {
      const clone: SceneNode = JSON.parse(JSON.stringify(node));
      clone.id = `${node.id}_dup_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
      clone.parentId = parentId;
      clone.x += deltaX;
      clone.y += deltaY;
      if (clone.children && clone.children.length > 0) {
        clone.children = clone.children.map((c) => cloneChildSubtree(c, clone.id));
      }
      return clone;
    };

    const clonedChildren = (source.children || []).map((c) =>
      cloneChildSubtree(c, newVariantId)
    );

    const newVariant: ComponentNode = {
      ...JSON.parse(JSON.stringify(source)),
      id: newVariantId,
      componentId: newVariantId,
      componentSetId: componentSet.id,
      parentId: componentSet.id,
      name: nextName,
      variantProperties: nextVariantProps,
      x: newX,
      y: newY,
      children: clonedChildren,
    };

    const allVariants = [...variants, newVariant];
    const bounds = this.computeComponentSetBounds(allVariants);
    const updatedProperties = (componentSet.properties || []).map((p) => {
      if (p.name === primaryKey && p.type === 'variant') {
        const opts = new Set(p.options || []);
        opts.add(nextVal);
        return { ...p, options: Array.from(opts) };
      }
      return p;
    });

    const updatedSet: ComponentSetNode = {
      ...componentSet,
      ...bounds,
      properties: updatedProperties,
      children: allVariants,
    };

    return { updatedSet, newVariant };
  }

  /**
   * Delete a variant from its ComponentSetNode if at least 2 variants remain after deletion
   */
  static deleteVariantFromSet(
    componentSet: ComponentSetNode,
    variantId: string
  ): ComponentSetNode | null {
    const variants = (componentSet.children || []).filter(
      (c) => c.type === 'component'
    ) as ComponentNode[];

    if (variants.length <= 2) return null;
    const exists = variants.some((v) => v.id === variantId);
    if (!exists) return null;

    const remaining = variants.filter((v) => v.id !== variantId);
    const bounds = this.computeComponentSetBounds(remaining);

    const updatedProperties = (componentSet.properties || []).map((p) => {
      if (p.type === 'variant') {
        const remainingOpts = Array.from(
          new Set(
            remaining
              .map((v) => v.variantProperties?.[p.name])
              .filter((val): val is string => Boolean(val))
          )
        );
        return {
          ...p,
          options: remainingOpts,
          defaultValue: remainingOpts[0] ?? p.defaultValue,
        };
      }
      return p;
    });

    return {
      ...componentSet,
      ...bounds,
      properties: updatedProperties,
      children: remaining,
    };
  }

  /**
   * Rename a variant property key across a ComponentSetNode and all its variant children
   */
  static renameVariantPropertyInSet(
    componentSet: ComponentSetNode,
    oldKey: string,
    newKey: string
  ): ComponentSetNode {
    const trimmedNew = newKey.trim();
    if (!trimmedNew || oldKey === trimmedNew) return componentSet;

    const updatedProperties = (componentSet.properties || []).map((p) =>
      p.name === oldKey ? { ...p, name: trimmedNew } : p
    );

    const updatedChildren = (componentSet.children || []).map((child) => {
      if (child.type !== 'component') return child;
      const comp = child as ComponentNode;
      const prevProps = comp.variantProperties || {};
      const nextProps: Record<string, string> = {};
      for (const [k, v] of Object.entries(prevProps)) {
        nextProps[k === oldKey ? trimmedNew : k] = v;
      }
      const nextName =
        Object.entries(nextProps)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ') || comp.name;
      return {
        ...comp,
        variantProperties: nextProps,
        name: nextName,
      };
    });

    return {
      ...componentSet,
      properties: updatedProperties,
      children: updatedChildren,
    };
  }

  /**
   * Remove a variant property key from a ComponentSetNode and all its variant children
   */
  static removeVariantPropertyFromSet(
    componentSet: ComponentSetNode,
    propKey: string
  ): ComponentSetNode {
    const updatedProperties = (componentSet.properties || []).filter(
      (p) => p.name !== propKey
    );

    const updatedChildren = (componentSet.children || []).map((child) => {
      if (child.type !== 'component') return child;
      const comp = child as ComponentNode;
      const nextProps: Record<string, string> = { ...(comp.variantProperties || {}) };
      delete nextProps[propKey];
      const nextName =
        Object.entries(nextProps)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ') || comp.name;
      return {
        ...comp,
        variantProperties: nextProps,
        name: nextName,
      };
    });

    return {
      ...componentSet,
      properties: updatedProperties,
      children: updatedChildren,
    };
  }
}
