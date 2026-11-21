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
   * Calculate a smooth cubic Bézier curve connecting source node to target frame
   */
  static calculateConnectionCurve(source: SceneNode, target: FrameNode): ConnectionCurve {
    const from = {
      x: source.x + source.width,
      y: source.y + source.height / 2,
    };
    const to = {
      x: target.x,
      y: target.y + target.height / 2,
    };

    const deltaX = Math.abs(to.x - from.x);
    const cpOffset = Math.max(40, deltaX * 0.5);

    const cp1 = { x: from.x + cpOffset, y: from.y };
    const cp2 = { x: to.x - cpOffset, y: to.y };

    return { from, to, cp1, cp2 };
  }

  /**
   * Render interactive connection noodles (blue Bézier arrows) on Canvas 2D
   */
  static renderConnectionArrows(
    ctx: CanvasRenderingContext2D,
    connections: { source: SceneNode; target: FrameNode }[]
  ): void {
    ctx.save();

    for (const { source, target } of connections) {
      const { from, to, cp1, cp2 } = this.calculateConnectionCurve(source, target);

      // 1. Connection line
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y);
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2. Source circular anchor
      ctx.beginPath();
      ctx.arc(from.x, from.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0d99ff';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3. Destination arrowhead
      const angle = Math.atan2(to.y - cp2.y, to.x - cp2.x);
      const headLen = 8;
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
      ctx.fillStyle = '#0d99ff';
      ctx.fill();
    }

    ctx.restore();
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
    trigger: TriggerType
  ): {
    nextState: PrototypeState;
    transition?: TransitionType;
    duration?: number;
    easing?: TransitionEasing;
  } | null {
    if (!node.interactions || node.interactions.length === 0) {
      return null;
    }

    const matchingInteraction = node.interactions.find((i) => i.trigger === trigger);
    if (!matchingInteraction) {
      return null;
    }

    const { action, targetFrameId, transition, duration, easing } = matchingInteraction;

    switch (action) {
      case 'navigate': {
        if (!targetFrameId || targetFrameId === state.currentFrameId) {
          return null;
        }
        const nextState: PrototypeState = {
          ...state,
          currentFrameId: targetFrameId,
          history: [...state.history, targetFrameId],
          activeOverlays: [], // Clear overlays on navigation
        };
        return { nextState, transition, duration, easing };
      }

      case 'open-overlay': {
        if (!targetFrameId) return null;
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: [
            ...state.activeOverlays,
            { frameId: targetFrameId, interaction: matchingInteraction },
          ],
        };
        return { nextState, transition, duration, easing };
      }

      case 'close-overlay': {
        const nextState: PrototypeState = {
          ...state,
          activeOverlays: targetFrameId
            ? state.activeOverlays.filter((o) => o.frameId !== targetFrameId)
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

      default:
        return null;
    }
  }
}
