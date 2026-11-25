import {
  CanvasForgeDocument,
  FrameNode,
  SceneNode,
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
    };
  }

  /**
   * Execute an interaction trigger against the current state
   */
  static handleTrigger(
    state: PrototypeState,
    node: SceneNode,
    trigger: TriggerType,
    doc?: CanvasForgeDocument
  ): {
    nextState: PrototypeState;
    transition?: TransitionType;
    duration?: number;
    easing?: TransitionEasing;
    variantChange?: { instanceId: string; targetVariantId: string };
    scrollToTargetId?: string;
    url?: string;
  } | null {
    if (!node.interactions || node.interactions.length === 0) {
      return null;
    }

    const matchingInteraction = node.interactions.find((i) => i.trigger === trigger);
    if (!matchingInteraction) {
      return null;
    }

    const { action, targetFrameId, targetNodeId, targetVariantId, transition, duration, easing, url } = matchingInteraction;
    const rawDestId = targetFrameId || targetNodeId || (matchingInteraction as any).destinationFrameId;
    const destFrameId = rawDestId;

    switch (action) {
      case 'navigate': {
        if (!rawDestId) return null;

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
        return { nextState, transition, duration, easing };
      }

      case 'change-to': {
        const variantId = targetVariantId || targetNodeId;
        return {
          nextState: state,
          transition,
          duration,
          easing,
          variantChange: variantId ? { instanceId: node.id, targetVariantId: variantId } : undefined,
        };
      }

      case 'scroll-to': {
        return {
          nextState: state,
          transition,
          duration,
          easing,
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
        return { nextState, transition, duration, easing };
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
        return { nextState, transition, duration, easing };
      }

      case 'close-overlay': {
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: destFrameId
            ? state.activeOverlays.filter((o) => o.frameId !== destFrameId)
            : state.activeOverlays.slice(0, -1),
        };
        return { nextState, transition, duration, easing };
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
        return { nextState, transition, duration, easing };
      }

      case 'open-link': {
        if (url && typeof window !== 'undefined') {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        return { nextState: state };
      }

      default:
        return null;
    }
  }
}
