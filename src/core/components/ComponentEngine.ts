import {
  ComponentNode,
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
    if (node.children && node.children.length > 0) {
      children = node.children.map((child) => ({
        ...child,
        parentId: node.id,
      }));
    } else {
      // For a standalone shape/text, wrap it as the primary child
      const childClone: SceneNode = JSON.parse(JSON.stringify(node));
      childClone.id = `${node.id}_inner`;
      childClone.parentId = node.id;
      children = [childClone];
    }

    const masterComponent: ComponentNode = {
      ...node,
      id: node.id,
      componentId,
      name: componentName,
      type: 'component',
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
   * Switch an instance to a different variant
   */
  static switchVariant(
    instance: InstanceNode,
    master: ComponentNode,
    variantProperties: Record<string, string>
  ): InstanceNode {
    const updatedInstance: InstanceNode = {
      ...instance,
      variantProperties: {
        ...(instance.variantProperties || {}),
        ...variantProperties,
      },
    };

    return this.resolveInstance(updatedInstance, master);
  }
}
