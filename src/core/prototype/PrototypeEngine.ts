import {
  CanvasForgeDocument,
  FrameNode,
  SceneNode,
  ComponentNode,
  InstanceNode,
  PrototypeInteraction,
  TriggerType,
  TransitionType,
  TransitionEasing,
} from '../document/types';

export interface PrototypeState {
  currentFrameId: string;
  history: string[];
  activeOverlays: { frameId: string; interaction: PrototypeInteraction }[];
  hotspotHintsVisible: boolean;
  variables?: Record<string, string | number | boolean>;
}

export interface ConnectionCurve {
  from: { x: number; y: number };
  to: { x: number; y: number };
  cp1: { x: number; y: number };
  cp2: { x: number; y: number };
}

export class PrototypeEngine {
  /**
   * Find all Frame nodes on the active page
   */
  static getAllFrames(doc: CanvasForgeDocument): FrameNode[] {
    const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
    if (!activePage) return [];

    const frames: FrameNode[] = [];
    const findFrames = (nodes: SceneNode[]) => {
      for (const node of nodes) {
        if (node.type === 'frame') {
          frames.push(node as FrameNode);
        }
        if (node.children) {
          findFrames(node.children);
        }
      }
    };
    findFrames(activePage.nodes);
    return frames;
  }

  /**
   * Determine the starting frame for prototype playback
   */
  static getStartingFrame(doc: CanvasForgeDocument): FrameNode | null {
    const frames = this.getAllFrames(doc);
    if (frames.length === 0) return null;

    if (doc.startingFrameId) {
      const found = frames.find((f) => f.id === doc.startingFrameId);
      if (found) return found;
    }

    // Default to the first artboard or first frame
    const artboard = frames.find((f) => f.isArtboard);
    return artboard || frames[0];
  }

  /**
   * Find a specific node by ID in a node tree
   */
  static findNodeById(nodes: SceneNode[], id: string): SceneNode | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = this.findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * Find the Frame that either matches the given ID/name or contains the child node with given ID
   */
  static findFrameByIdOrChildId(doc: CanvasForgeDocument, targetIdOrName: string): FrameNode | null {
    if (!targetIdOrName) return null;
    const frames = this.getAllFrames(doc);

    // 1. Direct match by frame ID
    const directMatch = frames.find((f) => f.id === targetIdOrName);
    if (directMatch) return directMatch;

    // 2. Direct match by frame name
    const nameMatch = frames.find((f) => f.name === targetIdOrName);
    if (nameMatch) return nameMatch;

    // 3. Check if targetIdOrName is a child of any frame
    const hasChild = (nodes: SceneNode[], id: string): boolean => {
      for (const n of nodes) {
        if (n.id === id || n.name === id) return true;
        if (n.children && hasChild(n.children, id)) return true;
      }
      return false;
    };

    for (const f of frames) {
      if (f.children && hasChild(f.children, targetIdOrName)) {
        return f;
      }
    }

    return null;
  }

  /**
   * Find a master ComponentNode across all pages in the document by componentId, id, or name
   */
  static findComponentMaster(doc: CanvasForgeDocument, componentIdOrId: string): ComponentNode | null {
    if (!componentIdOrId) return null;
    const cleanSearch = componentIdOrId.replace(/^[❖◇\s]+/, '').trim().toLowerCase();

    for (const page of doc.pages) {
      const search = (nodes: SceneNode[]): ComponentNode | null => {
        for (const n of nodes) {
          if (n.type === 'component') {
            const comp = n as ComponentNode;
            const compClean = (comp.name || '').replace(/^[❖◇\s]+/, '').trim().toLowerCase();
            if (
              comp.componentId === componentIdOrId ||
              comp.id === componentIdOrId ||
              comp.name === componentIdOrId ||
              compClean === cleanSearch ||
              compClean.endsWith(`=${cleanSearch}`) ||
              cleanSearch.endsWith(`=${compClean}`)
            ) {
              return comp;
            }
          }
          if (n.type === 'component-set' || (n as any).type === 'component_set') {
            const setClean = (n.name || '').replace(/^[❖◇\s]+/, '').trim().toLowerCase();
            if (n.id === componentIdOrId || setClean === cleanSearch) {
              // Return first variant if component set matched
              const firstVariant = (n.children || []).find((c) => c.type === 'component') as ComponentNode | undefined;
              if (firstVariant) return firstVariant;
            }
            if (n.children) {
              const found = search(n.children);
              if (found) return found;
            }
          } else if (n.children) {
            const found = search(n.children);
            if (found) return found;
          }
        }
        return null;
      };
      const found = search(page.nodes);
      if (found) return found;
    }

    // Fallback: search across all node types (e.g. frame or group acting as variant)
    for (const page of doc.pages) {
      const searchAny = (nodes: SceneNode[]): ComponentNode | null => {
        for (const n of nodes) {
          const nClean = (n.name || '').replace(/^[❖◇\s]+/, '').trim().toLowerCase();
          if (
            n.id === componentIdOrId ||
            ((n as any).componentId && (n as any).componentId === componentIdOrId) ||
            n.name === componentIdOrId ||
            nClean === cleanSearch ||
            nClean.endsWith(`=${cleanSearch}`) ||
            cleanSearch.endsWith(`=${nClean}`)
          ) {
            return {
              ...n,
              type: 'component',
              componentId: (n as any).componentId || n.id,
              children: n.children || [],
              properties: (n as any).properties || [],
              variants: (n as any).variants || [],
            } as ComponentNode;
          }
          if (n.children) {
            const f = searchAny(n.children);
            if (f) return f;
          }
        }
        return null;
      };
      const foundAny = searchAny(page.nodes);
      if (foundAny) return foundAny;
    }

    return null;
  }

  /**
   * Find enclosing ComponentNode or ComponentSetNode for any SceneNode
   */
  static findEnclosingComponentOrSet(
    nodes: SceneNode[],
    targetId: string
  ): { variant: ComponentNode | null; componentSet: any | null } {
    const findAncestors = (list: SceneNode[], id: string, path: SceneNode[] = []): SceneNode[] | null => {
      for (const item of list) {
        if (item.id === id) return path;
        if (item.children) {
          const res = findAncestors(item.children, id, [...path, item]);
          if (res) return res;
        }
      }
      return null;
    };

    const targetNode = this.findNodeById(nodes, targetId);
    const path = (targetNode ? findAncestors(nodes, targetId) : []) || [];
    const fullChain = targetNode ? [...path, targetNode] : path;

    let variant: ComponentNode | null = null;
    let componentSet: any | null = null;

    for (let i = fullChain.length - 1; i >= 0; i--) {
      const n = fullChain[i];
      if (!variant && (n.type === 'component' || (n as any).componentSetId)) {
        variant = n as ComponentNode;
      }
      if (!componentSet && (n.type === 'component-set' || (n as any).type === 'component_set')) {
        componentSet = n;
      }
    }

    return { variant, componentSet };
  }

  /**
   * Resolve an instance for prototype preview with an active variant override,
   * without mutating the persistent document store.
   */
  static resolvePreviewInstance(
    instance: InstanceNode,
    targetVariantId: string,
    doc: CanvasForgeDocument
  ): InstanceNode {
    const targetVariant = this.findComponentMaster(doc, targetVariantId);
    if (!targetVariant) return instance;

    const currentMaster = instance.componentId ? this.findComponentMaster(doc, instance.componentId) : null;

    const areFillsEqual = (fa?: any[], fb?: any[]): boolean => {
      if (!fa && !fb) return true;
      if (!fa || !fb || fa.length !== fb.length) return false;
      return fa.every((f, i) => f.color === fb[i].color && f.type === fb[i].type && (f.opacity ?? 1) === (fb[i].opacity ?? 1));
    };

    const areStrokesEqual = (sa?: any[], sb?: any[]): boolean => {
      if (!sa && !sb) return true;
      if (!sa || !sb || sa.length !== sb.length) return false;
      return sa.every((s, i) => s.color === sb[i].color && s.width === sb[i].width && s.style === sb[i].style);
    };

    const dx = instance.x - targetVariant.x;
    const dy = instance.y - targetVariant.y;

    const shiftDescendantSubtree = (node: SceneNode, parentId: string, pathPrefix: string): SceneNode => {
      const cleanName = (node.name || 'node').replace(/^[❖◇\s]+/, '').trim();
      const shiftedId = `${pathPrefix}__${cleanName}`;
      const clone: any = {
        ...JSON.parse(JSON.stringify(node)),
        id: shiftedId,
        parentId,
        x: node.x + dx,
        y: node.y + dy,
      };
      if (clone.children && clone.children.length > 0) {
        clone.children = clone.children.map((sub: SceneNode, sIdx: number) =>
          shiftDescendantSubtree(sub, shiftedId, `${shiftedId}_${sIdx}`)
        );
      }
      return clone as SceneNode;
    };

    const clonedChildren: SceneNode[] = (targetVariant.children || []).map((child, idx) => {
      const cleanChildName = (child.name || `child_${idx}`).replace(/^[❖◇\s]+/, '').trim();
      const childId = `${instance.id}__${cleanChildName}_${idx}`;
      const childClone: any = {
        ...JSON.parse(JSON.stringify(child)),
        id: childId,
        parentId: instance.id,
        x: child.x + dx,
        y: child.y + dy,
      };
      if (childClone.children && childClone.children.length > 0) {
        childClone.children = childClone.children.map((sub: SceneNode, sIdx: number) =>
          shiftDescendantSubtree(sub, childId, `${childId}_${sIdx}`)
        );
      }

      const masterChild =
        currentMaster?.children?.find(
          (mc) => (mc.name || '').replace(/^[❖◇\s]+/, '').trim() === cleanChildName
        ) || currentMaster?.children?.[idx];
      const matchingInstChild =
        instance.children?.find(
          (ic) => (ic.name || '').replace(/^[❖◇\s]+/, '').trim() === cleanChildName
        ) || instance.children?.[idx];

      // 1. Explicit instance overrides
      if (instance.overrides) {
        const o = instance.overrides[child.id] || instance.overrides[cleanChildName];
        if (o) {
          if ((o as any).text !== undefined && childClone.type === 'text') childClone.text = (o as any).text;
          if (o.fills !== undefined) childClone.fills = o.fills;
          if (o.strokes !== undefined) childClone.strokes = o.strokes;
          if (o.opacity !== undefined) childClone.opacity = o.opacity;
        }
      }

      // 2. Preserved custom user modifications on instance children (different from original master variant)
      if (matchingInstChild) {
        if (childClone.type === 'text' && (matchingInstChild as any).text !== undefined) {
          if (!masterChild || (matchingInstChild as any).text !== (masterChild as any).text) {
            childClone.text = (matchingInstChild as any).text;
          }
        }
        if (matchingInstChild.fills && matchingInstChild.fills.length > 0) {
          if (masterChild?.fills && !areFillsEqual(matchingInstChild.fills, masterChild.fills)) {
            childClone.fills = JSON.parse(JSON.stringify(matchingInstChild.fills));
          }
        }
        if (matchingInstChild.strokes && matchingInstChild.strokes.length > 0) {
          if (masterChild?.strokes && !areStrokesEqual(matchingInstChild.strokes, masterChild.strokes)) {
            childClone.strokes = JSON.parse(JSON.stringify(matchingInstChild.strokes));
          }
        }
      }

      return childClone as SceneNode;
    });

    const cleanVariantName = targetVariant.name.replace(/^[❖◇]\s*/, '').replace(/\s*Instance$/, '');
    // Heal legacy standalone-wrapped components that duplicated strokes/effects on both outer wrapper and _inner child
    const isWrappedStandalone =
      (targetVariant.fills?.length ?? 0) === 0 &&
      targetVariant.children?.some((c) => c.id?.endsWith('_inner'));

    return {
      ...instance,
      componentId: targetVariant.componentId || targetVariant.id,
      name: `◇ ${cleanVariantName} Instance`,
      variantProperties: { ...(targetVariant.variantProperties || {}) },
      width: targetVariant.width,
      height: targetVariant.height,
      fills: targetVariant.fills ? JSON.parse(JSON.stringify(targetVariant.fills)) : instance.fills,
      strokes: isWrappedStandalone
        ? []
        : targetVariant.strokes
        ? JSON.parse(JSON.stringify(targetVariant.strokes))
        : instance.strokes,
      strokeWeight: (targetVariant as any).strokeWeight ?? (instance as any).strokeWeight,
      strokeAlign: (targetVariant as any).strokeAlign ?? (instance as any).strokeAlign,
      effects: isWrappedStandalone
        ? []
        : targetVariant.effects
        ? JSON.parse(JSON.stringify(targetVariant.effects))
        : instance.effects,
      cornerRadius: (targetVariant as any).cornerRadius ?? (instance as any).cornerRadius,
      opacity: targetVariant.opacity ?? instance.opacity,
      layoutMode: (targetVariant as any).layoutMode ?? (instance as any).layoutMode,
      primaryAxisAlign: (targetVariant as any).primaryAxisAlign ?? (instance as any).primaryAxisAlign,
      counterAxisAlign: (targetVariant as any).counterAxisAlign ?? (instance as any).counterAxisAlign,
      itemSpacing: (targetVariant as any).itemSpacing ?? (instance as any).itemSpacing,
      padding: (targetVariant as any).padding ?? (instance as any).padding,
      children: clonedChildren,
    } as InstanceNode;
  }

  /**
   * Gather all interactions configured across all nodes
   */
  static getAllInteractions(
    nodes: SceneNode[]
  ): { sourceNode: SceneNode; interaction: PrototypeInteraction }[] {
    const results: { sourceNode: SceneNode; interaction: PrototypeInteraction }[] = [];

    const traverse = (list: SceneNode[]) => {
      for (const node of list) {
        if (node.interactions && node.interactions.length > 0) {
          for (const inter of node.interactions) {
            results.push({ sourceNode: node, interaction: inter });
          }
        }
        if (node.children) {
          traverse(node.children);
        }
      }
    };

    traverse(nodes);
    return results;
  }

  /**
   * Calculate a smooth cubic Bézier curve connecting source node to target node or frame
   */
  static calculateConnectionCurve(source: SceneNode, target: SceneNode): ConnectionCurve {
    const sBounds = { x: source.x, y: source.y, width: source.width, height: source.height };
    const tBounds = { x: target.x, y: target.y, width: target.width, height: target.height };

    const sCenterX = sBounds.x + sBounds.width / 2;
    const sCenterY = sBounds.y + sBounds.height / 2;
    const tCenterX = tBounds.x + tBounds.width / 2;
    const tCenterY = tBounds.y + tBounds.height / 2;

    const dx = tCenterX - sCenterX;
    const dy = tCenterY - sCenterY;

    let from: { x: number; y: number };
    let to: { x: number; y: number };
    let fromDir: 'right' | 'left' | 'top' | 'bottom';
    let toDir: 'right' | 'left' | 'top' | 'bottom';

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx >= 0) {
        // Target is primarily to the right
        from = { x: sBounds.x + sBounds.width, y: sBounds.y + sBounds.height / 2 };
        to = { x: tBounds.x, y: tBounds.y + tBounds.height / 2 };
        fromDir = 'right';
        toDir = 'left';
      } else {
        // Target is primarily to the left
        from = { x: sBounds.x, y: sBounds.y + sBounds.height / 2 };
        to = { x: tBounds.x + tBounds.width, y: tBounds.y + tBounds.height / 2 };
        fromDir = 'left';
        toDir = 'right';
      }
    } else {
      if (dy >= 0) {
        // Target is primarily below
        from = { x: sBounds.x + sBounds.width / 2, y: sBounds.y + sBounds.height };
        to = { x: tBounds.x + tBounds.width / 2, y: tBounds.y };
        fromDir = 'bottom';
        toDir = 'top';
      } else {
        // Target is primarily above
        from = { x: sBounds.x + sBounds.width / 2, y: sBounds.y };
        to = { x: tBounds.x + tBounds.width / 2, y: tBounds.y + tBounds.height };
        fromDir = 'top';
        toDir = 'bottom';
      }
    }

    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const offset = Math.max(30, dist * 0.4);

    const cp1 = { x: from.x, y: from.y };
    if (fromDir === 'right') cp1.x += offset;
    else if (fromDir === 'left') cp1.x -= offset;
    else if (fromDir === 'bottom') cp1.y += offset;
    else if (fromDir === 'top') cp1.y -= offset;

    const cp2 = { x: to.x, y: to.y };
    if (toDir === 'right') cp2.x += offset;
    else if (toDir === 'left') cp2.x -= offset;
    else if (toDir === 'bottom') cp2.y += offset;
    else if (toDir === 'top') cp2.y -= offset;

    return { from, to, cp1, cp2 };
  }

  /**
   * Render a single Bézier arrow with anchor circle and arrowhead
   */
  static renderSingleArrow(
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    color: string = '#0c8ce9',
    zoom: number = 1,
    isSelected: boolean = false,
    customCp1?: { x: number; y: number },
    customCp2?: { x: number; y: number },
    label?: string,
    isVariant?: boolean
  ): void {
    let cp1 = customCp1;
    let cp2 = customCp2;
    if (!cp1 || !cp2) {
      const deltaX = Math.abs(to.x - from.x);
      const cpOffset = Math.max(30 / zoom, deltaX * 0.5);
      cp1 = { x: from.x + (to.x >= from.x ? cpOffset : -cpOffset), y: from.y };
      cp2 = { x: to.x - (to.x >= from.x ? cpOffset : -cpOffset), y: to.y };
    }

    ctx.save();

    // 0. Selected wire halo glow
    if (isSelected) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = Math.max(5, Math.round(7 / zoom));
      ctx.stroke();
    }

    // 1. Connection line
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y);
    ctx.strokeStyle = isSelected ? '#38bdf8' : color;
    ctx.lineWidth = Math.max(isSelected ? 2.5 : 1.5, Math.round((isSelected ? 3 : 2) / zoom));
    ctx.stroke();

    // 2. Source circular anchor
    const circleR = Math.max(isSelected ? 4 : 3, Math.round((isSelected ? 5 : 4) / zoom));
    ctx.beginPath();
    ctx.arc(from.x, from.y, circleR, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#38bdf8' : color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, 1.5 / zoom);
    ctx.stroke();

    // 3. Destination arrowhead
    const angle = Math.atan2(to.y - cp2.y, to.x - cp2.x);
    const headLen = Math.max(isSelected ? 8 : 6, Math.round((isSelected ? 10 : 8) / zoom));
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(
      to.x - headLen * Math.cos(angle - Math.PI / 6),
      to.y - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      to.x - headLen * Math.cos(angle + Math.PI / 6),
      to.y - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fillStyle = isSelected ? '#38bdf8' : color;
    ctx.fill();

    // 4. Trigger Label Pill in the middle of the Bézier curve (matches Figma and user reference)
    if (label) {
      // Evaluate Bézier curve midpoint at t = 0.5
      const midX = 0.125 * from.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * to.x;
      const midY = 0.125 * from.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * to.y;

      const fontSize = Math.max(9, Math.round(11 / zoom));
      ctx.font = `600 ${fontSize}px Inter, -apple-system, sans-serif`;
      const textMetrics = ctx.measureText(label);
      const textWidth = textMetrics.width;
      const padX = Math.max(6, Math.round(8 / zoom));
      const padY = Math.max(3, Math.round(4 / zoom));
      const pillWidth = textWidth + padX * 2;
      const pillHeight = fontSize + padY * 2;
      const pillX = midX - pillWidth / 2;
      const pillY = midY - pillHeight / 2;
      const pillRadius = Math.max(3, Math.round(5 / zoom));

      ctx.save();
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(pillX, pillY, pillWidth, pillHeight, pillRadius);
      } else {
        ctx.rect(pillX, pillY, pillWidth, pillHeight);
      }
      ctx.fillStyle = isVariant
        ? isSelected ? '#9333ea' : '#7e22ce'
        : isSelected ? '#0284c7' : '#0369a1';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = Math.max(1, 1 / zoom);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, midX, midY + Math.round(0.5 / zoom));
      ctx.restore();
    }

    ctx.restore();
  }

  static getTriggerLabel(trigger?: TriggerType): string {
    switch (trigger) {
      case 'click':
        return 'On click';
      case 'hover':
        return 'While hovering';
      case 'while-pressing':
        return 'While pressing';
      case 'drag':
        return 'On drag';
      case 'key-press':
        return 'Key / gamepad';
      case 'mouse-enter':
        return 'Mouse enter';
      case 'mouse-leave':
        return 'Mouse leave';
      case 'after-delay':
        return 'After delay';
      default:
        return 'On click';
    }
  }

  /**
   * Render interactive connection noodles (blue / purple Bézier arrows with trigger badges) on Canvas 2D
   */
  static renderConnectionArrows(
    ctx: CanvasRenderingContext2D,
    connections: { source: SceneNode; target: SceneNode; interaction?: PrototypeInteraction; isSelected?: boolean }[],
    zoom: number = 1
  ): void {
    for (const { source, target, interaction, isSelected } of connections) {
      const { from, to, cp1, cp2 } = this.calculateConnectionCurve(source, target);
      const isVariant =
        interaction?.action === 'change-to' ||
        (source.type === 'component' && target.type === 'component');
      const color = isSelected
        ? isVariant ? '#c084fc' : '#38bdf8'
        : isVariant ? '#a855f7' : '#0c8ce9';
      const label = interaction ? this.getTriggerLabel(interaction.trigger) : undefined;
      this.renderSingleArrow(ctx, from, to, color, zoom, isSelected, cp1, cp2, label, isVariant);
    }
  }

  /**
   * Hit test a click point against all active connection wires and trigger pills
   */
  static hitTestWire(
    worldX: number,
    worldY: number,
    connections: { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction }[],
    zoom: number = 1
  ): { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction } | null {
    const threshold = Math.max(8, 12 / zoom);

    for (const conn of connections) {
      const { from, to, cp1, cp2 } = this.calculateConnectionCurve(conn.source, conn.target);

      // Check midpoint trigger badge hit test
      const midX = 0.125 * from.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * to.x;
      const midY = 0.125 * from.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * to.y;
      const pillHalfW = Math.max(35, 45 / zoom);
      const pillHalfH = Math.max(12, 15 / zoom);
      if (
        worldX >= midX - pillHalfW &&
        worldX <= midX + pillHalfW &&
        worldY >= midY - pillHalfH &&
        worldY <= midY + pillHalfH
      ) {
        return conn;
      }

      // Sample 25 points along the cubic Bézier curve
      for (let i = 0; i <= 25; i++) {
        const t = i / 25;
        const mt = 1 - t;
        const x =
          mt * mt * mt * from.x +
          3 * mt * mt * t * cp1.x +
          3 * mt * t * t * cp2.x +
          t * t * t * to.x;
        const y =
          mt * mt * mt * from.y +
          3 * mt * mt * t * cp1.y +
          3 * mt * t * t * cp2.y +
          t * t * t * to.y;

        const dist = Math.hypot(worldX - x, worldY - y);
        if (dist <= threshold) {
          return conn;
        }
      }
    }

    return null;
  }

  /**
   * Initialize prototype execution state
   */
  static initPrototypeState(initialFrameId: string): PrototypeState {
    return {
      currentFrameId: initialFrameId,
      history: [initialFrameId],
      activeOverlays: [],
      hotspotHintsVisible: false,
      variables: {},
    };
  }

  /**
   * Execute an interaction trigger against the current state
   */
  static handleTrigger(
    state: PrototypeState,
    node: SceneNode,
    trigger: TriggerType | string,
    doc?: CanvasForgeDocument,
    eventKey?: string
  ): {
    nextState: PrototypeState;
    transition?: TransitionType;
    duration?: number;
    easing?: TransitionEasing;
    direction?: 'right' | 'left' | 'up' | 'down';
    variantChange?: { instanceId: string; targetVariantId: string };
    scrollToTargetId?: string;
    url?: string;
  } | null {
    let interactions = node.interactions || [];
    let overrideInstanceId: string | undefined = node.id;

    // Interactive Components (Figma Parity):
    // Case 1: Node is an InstanceNode or Component without direct interactions: inherit from master or master's children
    if (interactions.length === 0 && doc) {
      const compId = (node as any).componentId || node.id;
      let master = this.findComponentMaster(doc, compId);

      // If not found by ID, search by variant name (e.g. 'Property 1=Default')
      if (!master && node.name) {
        master = this.findComponentMaster(doc, node.name);
      }

      if (master) {
        if (master.interactions && master.interactions.length > 0) {
          interactions = master.interactions;
        } else if (master.children && master.children.length > 0) {
          for (const c of master.children) {
            if (c.interactions && c.interactions.length > 0) {
              interactions = c.interactions;
              break;
            }
          }
        }
      }
      overrideInstanceId = node.id;
    }

    // Case 2: Node is a child inside an InstanceNode or Component container:
    if (interactions.length === 0 && node.parentId && doc) {
      const findParentInstance = (pages: typeof doc.pages): { instance: SceneNode; master: ComponentNode | null } | null => {
        for (const p of pages) {
          const search = (list: SceneNode[]): { instance: SceneNode; master: ComponentNode | null } | null => {
            for (const item of list) {
              if (
                (item.type === 'instance' || item.type === 'component') &&
                item.children &&
                item.children.some((c) => c.id === node.id)
              ) {
                const master = (item as any).componentId
                  ? this.findComponentMaster(doc, (item as any).componentId)
                  : this.findComponentMaster(doc, item.id) || this.findComponentMaster(doc, item.name);
                return { instance: item, master };
              }
              if (item.children) {
                const found = search(item.children);
                if (found) return found;
              }
            }
            return null;
          };
          const found = search(p.nodes);
          if (found) return found;
        }
        return null;
      };

      const parentInfo = findParentInstance(doc.pages);
      if (parentInfo && parentInfo.master) {
        overrideInstanceId = parentInfo.instance.id;
        if (parentInfo.master.interactions && parentInfo.master.interactions.length > 0) {
          interactions = parentInfo.master.interactions;
        } else if (parentInfo.master.children) {
          const cleanNodeName = (node.name || '').replace(/^[❖◇\s]+/, '').trim();
          const matchChild = parentInfo.master.children.find(
            (mc) => (mc.name || '').replace(/^[❖◇\s]+/, '').trim() === cleanNodeName && mc.interactions && mc.interactions.length > 0
          );
          if (matchChild && matchChild.interactions) {
            interactions = matchChild.interactions;
          } else {
            for (const mc of parentInfo.master.children) {
              if (mc.interactions && mc.interactions.length > 0) {
                interactions = mc.interactions;
                break;
              }
            }
          }
        }
      }
    }

    if (interactions.length === 0) {
      return null;
    }

    // Match trigger with Figma aliases (hover == while-hover, click == on-click, while-pressing == mouse-down)
    const trigStr = trigger as string;
    const normalizeKey = (k: string): string => {
      if (k === ' ' || k.toLowerCase() === 'spacebar') return 'space';
      const trimmed = k.trim();
      return trimmed === '' ? 'space' : trimmed.toLowerCase();
    };

    const matchingInteraction = interactions.find((i) => {
      const iTrig = i.trigger as string;
      let triggerMatches = false;
      if (iTrig === trigStr) {
        triggerMatches = true;
      } else if (
        (trigStr === 'hover' || trigStr === 'while-hover' || trigStr === 'mouse-enter') &&
        (iTrig === 'hover' || iTrig === 'while-hover' || iTrig === 'mouse-enter')
      ) {
        triggerMatches = true;
      } else if (
        (trigStr === 'click' || trigStr === 'on-click') &&
        (iTrig === 'click' || iTrig === 'on-click')
      ) {
        triggerMatches = true;
      } else if (
        (trigStr === 'while-pressing' || trigStr === 'mouse-down' || trigStr === 'press') &&
        (iTrig === 'while-pressing' || iTrig === 'mouse-down' || iTrig === 'press')
      ) {
        triggerMatches = true;
      } else if (
        (trigStr === 'after-delay' || trigStr === 'delay') &&
        (iTrig === 'after-delay' || iTrig === 'delay')
      ) {
        triggerMatches = true;
      } else if (
        (trigStr === 'key-press' || trigStr === 'keydown' || trigStr === 'keyboard') &&
        (iTrig === 'key-press' || iTrig === 'keydown' || iTrig === 'keyboard')
      ) {
        triggerMatches = true;
      } else if (
        (trigStr === 'mouse-leave' || trigStr === 'leave') &&
        (iTrig === 'mouse-leave' || iTrig === 'leave')
      ) {
        triggerMatches = true;
      }

      if (!triggerMatches) return false;

      // For key-press interactions with a configured keyTrigger, require matching eventKey
      if (
        (iTrig === 'key-press' || iTrig === 'keydown' || iTrig === 'keyboard') &&
        i.keyTrigger &&
        i.keyTrigger.trim() !== ''
      ) {
        if (eventKey === undefined) return false;
        if (normalizeKey(eventKey) !== normalizeKey(i.keyTrigger)) return false;
      }

      return true;
    });

    if (!matchingInteraction) {
      return null;
    }

    const { action, targetFrameId, targetNodeId, targetVariantId, transition, duration, easing, direction, url, variableName, variableValue } = matchingInteraction;
    const rawDestId = targetFrameId || targetNodeId || (matchingInteraction as any).destinationFrameId;
    const destFrameId = rawDestId;

    switch (action) {
      case 'navigate': {
        if (!rawDestId) return null;

        // Smart Figma Parity: If the destination is a component or variant in a component set,
        // treat it as an interactive component variant change rather than a frame navigation.
        if (doc) {
          const rawTargetNode = this.findNodeById(
            doc.pages.flatMap((p) => p.nodes),
            targetVariantId || rawDestId
          );
          const isComponentTarget =
            Boolean(targetVariantId) ||
            rawTargetNode?.type === 'component' ||
            rawTargetNode?.type === 'component-set' ||
            (rawTargetNode as any)?.type === 'component_set' ||
            Boolean((rawTargetNode as any)?.componentSetId);

          if (isComponentTarget) {
            const targetVariant = this.findComponentMaster(doc, targetVariantId || rawDestId);
            if (targetVariant) {
              return {
                nextState: state,
                transition: transition || 'smart-animate',
                duration: duration ?? 300,
                easing: easing || 'ease-out',
                direction,
                variantChange: {
                  instanceId: overrideInstanceId || node.id,
                  targetVariantId: targetVariant.id,
                },
              };
            }
          }
        }

        let resolvedDestFrameId = rawDestId;
        if (doc) {
          const destFrame = this.findFrameByIdOrChildId(doc, rawDestId);
          if (destFrame) {
            resolvedDestFrameId = destFrame.id;
          }
        }

        // Compare against resolved current frame ID to prevent no-op self-navigation
        let currentFrameId = state.currentFrameId;
        if (doc) {
          const curFrame = this.findFrameByIdOrChildId(doc, state.currentFrameId);
          if (curFrame) currentFrameId = curFrame.id;
        }

        if (resolvedDestFrameId === currentFrameId) {
          return null;
        }

        const nextState: PrototypeState = {
          ...state,
          currentFrameId: resolvedDestFrameId,
          history: [...state.history, resolvedDestFrameId],
          activeOverlays: [], // Clear overlays on navigation
        };
        return { nextState, transition, duration, easing, direction };
      }

      case 'change-to': {
        const rawVariantId = targetVariantId || targetNodeId || rawDestId;
        let resolvedVariantId = rawVariantId;
        if (doc && rawVariantId) {
          const master = this.findComponentMaster(doc, rawVariantId);
          if (master) resolvedVariantId = master.id;
        }
        return {
          nextState: state,
          transition: transition || 'smart-animate',
          duration: duration ?? 300,
          easing: easing || 'ease-out',
          direction,
          variantChange: resolvedVariantId
            ? { instanceId: overrideInstanceId || node.id, targetVariantId: resolvedVariantId }
            : undefined,
        };
      }

      case 'scroll-to': {
        return {
          nextState: state,
          transition,
          duration,
          easing,
          direction,
          scrollToTargetId: targetNodeId || targetFrameId,
        };
      }

      case 'open-overlay': {
        if (!destFrameId) return null;
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: [
            ...state.activeOverlays,
            { frameId: destFrameId, interaction: matchingInteraction },
          ],
        };
        return { nextState, transition, duration, easing, direction };
      }

      case 'swap-overlay': {
        if (!destFrameId) return null;
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: [
            ...state.activeOverlays.slice(0, -1),
            { frameId: destFrameId, interaction: matchingInteraction },
          ],
        };
        return { nextState, transition, duration, easing, direction };
      }

      case 'close-overlay': {
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: destFrameId
            ? state.activeOverlays.filter((o) => o.frameId !== destFrameId)
            : state.activeOverlays.slice(0, -1),
        };
        return { nextState, transition, duration, easing, direction };
      }

      case 'back': {
        if (state.history.length <= 1) return null;
        const newHistory = state.history.slice(0, -1);
        const prevFrameId = newHistory[newHistory.length - 1];
        const nextState: PrototypeState = {
          ...state,
          currentFrameId: prevFrameId,
          history: newHistory,
          activeOverlays: [],
        };
        return { nextState, transition, duration, easing, direction };
      }

      case 'open-link': {
        if (url && typeof window !== 'undefined') {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        return { nextState: state };
      }

      case 'set-variable': {
        if (!variableName) return null;
        const nextState: PrototypeState = {
          ...state,
          variables: {
            ...state.variables,
            [variableName]: variableValue ?? '',
          },
        };
        return { nextState, transition, duration, easing, direction };
      }

      default:
        return null;
    }
  }
}
