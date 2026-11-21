import { SceneNode } from '../document/types';

export type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rot';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HandlePoint {
  type: HandleType;
  x: number;
  y: number;
}

export class TransformManager {
  /**
   * Compute collective bounding box for one or multiple scene nodes
   */
  static getCollectiveBounds(nodes: SceneNode[]): BoundingBox | null {
    if (nodes.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of nodes) {
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + node.width);
      maxY = Math.max(maxY, node.y + node.height);
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  /**
   * Get 8 resize handles + 1 rotation handle for a bounding box
   */
  static getHandles(bounds: BoundingBox, zoom: number): HandlePoint[] {
    const { x, y, width, height } = bounds;
    const rotOffset = 24 / zoom;

    return [
      { type: 'nw', x, y },
      { type: 'n', x: x + width / 2, y },
      { type: 'ne', x: x + width, y },
      { type: 'e', x: x + width, y: y + height / 2 },
      { type: 'se', x: x + width, y: y + height },
      { type: 's', x: x + width / 2, y: y + height },
      { type: 'sw', x, y: y + height },
      { type: 'w', x, y: y + height / 2 },
      // Rotation handle above top center
      { type: 'rot', x: x + width / 2, y: y - rotOffset },
    ];
  }

  /**
   * Hit test a handle given world coordinates, supporting rotated nodes
   */
  static hitTestHandle(
    worldX: number,
    worldY: number,
    bounds: BoundingBox,
    zoom: number,
    handleSizePx: number = 8,
    rotation: number = 0
  ): HandleType | null {
    let testX = worldX;
    let testY = worldY;
    if (rotation) {
      const cx = bounds.x + bounds.width / 2;
      const cy = bounds.y + bounds.height / 2;
      const rad = (-rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const dx = worldX - cx;
      const dy = worldY - cy;
      testX = cx + (dx * cos - dy * sin);
      testY = cy + (dx * sin + dy * cos);
    }

    const handleWorldRadius = (handleSizePx / zoom) * 1.2;
    const handles = this.getHandles(bounds, zoom);

    for (const handle of handles) {
      const dist = Math.hypot(testX - handle.x, testY - handle.y);
      if (dist <= handleWorldRadius) {
        return handle.type;
      }
    }
    return null;
  }

  /**
   * Calculate new bounding box during resize handle dragging
   */
  static calculateResize(
    initialBounds: BoundingBox,
    handle: HandleType,
    deltaX: number,
    deltaY: number,
    lockAspectRatio: boolean = false,
    fromCenter: boolean = false
  ): BoundingBox {
    let { x, y, width, height } = initialBounds;
    const origWidth = width;
    const origHeight = height;
    const origAspect = origWidth / Math.max(1, origHeight);

    if (fromCenter) {
      deltaX *= 2;
      deltaY *= 2;
    }

    switch (handle) {
      case 'se':
        width = Math.max(1, origWidth + deltaX);
        height = Math.max(1, origHeight + deltaY);
        if (lockAspectRatio) {
          if (width / origAspect > height) height = width / origAspect;
          else width = height * origAspect;
        }
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          y = initialBounds.y + (origHeight - height) / 2;
        }
        break;

      case 'e':
        width = Math.max(1, origWidth + deltaX);
        if (lockAspectRatio) height = width / origAspect;
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          if (lockAspectRatio) y = initialBounds.y + (origHeight - height) / 2;
        }
        break;

      case 's':
        height = Math.max(1, origHeight + deltaY);
        if (lockAspectRatio) width = height * origAspect;
        if (fromCenter) {
          y = initialBounds.y + (origHeight - height) / 2;
          if (lockAspectRatio) x = initialBounds.x + (origWidth - width) / 2;
        }
        break;

      case 'nw': {
        const newW = Math.max(1, origWidth - deltaX);
        const newH = Math.max(1, origHeight - deltaY);
        if (lockAspectRatio) {
          const side = Math.max(newW, newH * origAspect);
          width = side;
          height = side / origAspect;
        } else {
          width = newW;
          height = newH;
        }
        x = initialBounds.x + origWidth - width;
        y = initialBounds.y + origHeight - height;
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          y = initialBounds.y + (origHeight - height) / 2;
        }
        break;
      }

      case 'ne': {
        width = Math.max(1, origWidth + deltaX);
        const newH = Math.max(1, origHeight - deltaY);
        if (lockAspectRatio) {
          height = width / origAspect;
        } else {
          height = newH;
        }
        y = initialBounds.y + origHeight - height;
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          y = initialBounds.y + (origHeight - height) / 2;
        }
        break;
      }

      case 'sw': {
        const newW = Math.max(1, origWidth - deltaX);
        height = Math.max(1, origHeight + deltaY);
        if (lockAspectRatio) {
          width = height * origAspect;
        } else {
          width = newW;
        }
        x = initialBounds.x + origWidth - width;
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          y = initialBounds.y + (origHeight - height) / 2;
        }
        break;
      }

      case 'w':
        width = Math.max(1, origWidth - deltaX);
        if (lockAspectRatio) height = width / origAspect;
        x = initialBounds.x + origWidth - width;
        if (fromCenter) {
          x = initialBounds.x + (origWidth - width) / 2;
          if (lockAspectRatio) y = initialBounds.y + (origHeight - height) / 2;
        }
        break;

      case 'n':
        height = Math.max(1, origHeight - deltaY);
        if (lockAspectRatio) width = height * origAspect;
        y = initialBounds.y + origHeight - height;
        if (fromCenter) {
          y = initialBounds.y + (origHeight - height) / 2;
          if (lockAspectRatio) x = initialBounds.x + (origWidth - width) / 2;
        }
        break;
    }

    return { x, y, width, height };
  }

  /**
   * Calculate rotation angle in degrees from center point and pointer position
   */
  static calculateRotationAngle(
    centerX: number,
    centerY: number,
    pointerWorldX: number,
    pointerWorldY: number,
    snapTo15Deg: boolean = false
  ): number {
    // Vector from center to pointer
    const dx = pointerWorldX - centerX;
    const dy = pointerWorldY - centerY;
    // Base angle in radians (offset by 90deg because handle is at top)
    let rad = Math.atan2(dy, dx) + Math.PI / 2;
    let deg = (rad * 180) / Math.PI;

    // Normalize to 0..360
    while (deg < 0) deg += 360;
    while (deg >= 360) deg -= 360;

    if (snapTo15Deg) {
      deg = Math.round(deg / 15) * 15;
      if (deg === 360) deg = 0;
    }

    return Math.round(deg);
  }

  /**
   * Get CSS cursor for a given handle
   */
  static getCursorForHandle(handle: HandleType): string {
    switch (handle) {
      case 'nw':
      case 'se':
        return 'nwse-resize';
      case 'ne':
      case 'sw':
        return 'nesw-resize';
      case 'n':
      case 's':
        return 'ns-resize';
      case 'w':
      case 'e':
        return 'ew-resize';
      case 'rot':
        return 'crosshair';
      default:
        return 'default';
    }
  }
}
