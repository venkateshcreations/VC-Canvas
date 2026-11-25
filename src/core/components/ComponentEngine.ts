import {
  ComponentNode,
  ComponentSetNode,
  InstanceNode,
  SceneNode,
  FrameNode,
  ComponentProperty,
  ComponentVariant,
} from '../document/types';

export class ComponentEngine {
  /**
   * Convert any SceneNode into a Master Component
   */
  static createMasterComponent(node: SceneNode): ComponentNode {
    const componentId = `comp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const componentName = node.name.startsWith('❖') ? node.name : `❖ ${node.name}`;

    // If node already has children (Frame or Group), preserve them with parentId set to the new component
    let children: SceneNode[] = [];
    let containerFills = node.fills || [];
    let containerBgColor = (node as any).backgroundColor || 'transparent';

    if (node.children && node.children.length > 0) {
      children = node.children.map((child) => ({
        ...child,
        parentId: node.id,
      }));
    } else {
      // For a standalone shape/text, wrap it as the primary child inside a transparent component container
      const childClone: SceneNode = JSON.parse(JSON.stringify(node));
      childClone.id = `${node.id}_inner`;
      childClone.parentId = node.id;
      children = [childClone];
      // The component container should be transparent so it doesn't draw an opaque background behind text/shapes
      containerFills = [];
      containerBgColor = 'transparent';
    }

    const masterComponent: ComponentNode = {
      ...node,
      id: node.id,
      componentId,
      name: componentName,
      type: 'component',
      fills: containerFills,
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

    // Clone master children and shift their coordinates to match instance position
    const clonedChildren: SceneNode[] = master.children.map((child) => {
      const childClone: SceneNode = JSON.parse(JSON.stringify(child));
      childClone.x += deltaX;
      childClone.y += deltaY;
      childClone.parentId = instanceId;
      return childClone;
    });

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
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const v of allVariants) {
      minX = Math.min(minX, v.x);
      minY = Math.min(minY, v.y);
      maxX = Math.max(maxX, v.x + v.width);
      maxY = Math.max(maxY, v.y + v.height);
    }

    const padding = 24;
    const updatedSet: ComponentSetNode = {
      ...componentSet,
      x: Math.round(minX - padding),
      y: Math.round(minY - padding),
      width: Math.round(maxX - minX + padding * 2),
      height: Math.round(maxY - minY + padding * 2),
      children: allVariants,
    };

    return { updatedSet, newVariant };
  }
}
