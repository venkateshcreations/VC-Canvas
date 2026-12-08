import { SceneNode } from '../document/types';

export interface SnapGuide {
  type: 'vertical' | 'horizontal';
  position: number; // World coordinate of the guide line (X for vertical, Y for horizontal)
  from: number; // Start coordinate along the perpendicular axis
  to: number; // End coordinate along the perpendicular axis
  kind?: 'alignment' | 'spacing';
  label?: string; // e.g. equal spacing distance
  crossPoint?: { x: number; y: number }; // Intersection 'x' marker
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export interface PointSnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Flatten visible target boxes (including frame/group/section children) excluding `excludeIds`
 */
function collectSnapTargets(nodes: SceneNode[], excludeIds: string[]): BoxRect[] {
  const targets: BoxRect[] = [];
  const visit = (list: SceneNode[]) => {
    for (const node of list) {
      if (!node.visible || excludeIds.includes(node.id)) continue;
      targets.push({ x: node.x, y: node.y, width: node.width, height: node.height });
      if (node.children && node.children.length > 0) {
        visit(node.children);
      }
    }
  };
  visit(nodes);
  return targets;
}

export class SnappingEngine {
  /**
   * Snap a single 2D world point (used when hovering or drawing with a shape/pen tool)
   */
  static snapPoint(
    point: { x: number; y: number },
    nodes: SceneNode[],
    excludeIds: string[],
    zoom: number,
    thresholdPx: number = 6
  ): PointSnapResult {
    const threshold = thresholdPx / Math.max(0.05, zoom);
    const targets = collectSnapTargets(nodes, excludeIds);

    let bestDx = threshold + 1;
    let bestX = point.x;
    let bestGuideX: SnapGuide | null = null;

    let bestDy = threshold + 1;
    let bestY = point.y;
    let bestGuideY: SnapGuide | null = null;

    for (const t of targets) {
      const xCandidates = [t.x, t.x + t.width / 2, t.x + t.width];
      for (const tx of xCandidates) {
        const diff = Math.abs(point.x - tx);
        if (diff < bestDx) {
          bestDx = diff;
          bestX = tx;
          bestGuideX = {
            type: 'vertical',
            position: tx,
            from: Math.min(point.y, t.y) - 24,
            to: Math.max(point.y, t.y + t.height) + 24,
            kind: 'alignment',
            crossPoint: { x: tx, y: point.y },
          };
        }
      }

      const yCandidates = [t.y, t.y + t.height / 2, t.y + t.height];
      for (const ty of yCandidates) {
        const diff = Math.abs(point.y - ty);
        if (diff < bestDy) {
          bestDy = diff;
          bestY = ty;
          bestGuideY = {
            type: 'horizontal',
            position: ty,
            from: Math.min(point.x, t.x) - 24,
            to: Math.max(point.x, t.x + t.width) + 24,
            kind: 'alignment',
            crossPoint: { x: point.x, y: ty },
          };
        }
      }
    }

    const guides: SnapGuide[] = [];
    const snappedX = bestDx <= threshold ? bestX : point.x;
    const snappedY = bestDy <= threshold ? bestY : point.y;

    if (bestDx <= threshold && bestGuideX) {
      bestGuideX.crossPoint = { x: snappedX, y: snappedY };
      guides.push(bestGuideX);
    }
    if (bestDy <= threshold && bestGuideY) {
      bestGuideY.crossPoint = { x: snappedX, y: snappedY };
      guides.push(bestGuideY);
    }

    return { x: snappedX, y: snappedY, guides };
  }

  /**
   * Snap a resizing bounding box's moving edges to nearby targets
   */
  static snapResize(
    box: BoxRect,
    handle: string,
    nodes: SceneNode[],
    excludeIds: string[],
    zoom: number,
    thresholdPx: number = 6
  ): { box: BoxRect; guides: SnapGuide[] } {
    const threshold = thresholdPx / Math.max(0.05, zoom);
    const targets = collectSnapTargets(nodes, excludeIds);
    const guides: SnapGuide[] = [];

    let { x, y, width, height } = box;
    const snapLeft = handle.includes('w');
    const snapRight = handle.includes('e');
    const snapTop = handle.includes('n');
    const snapBottom = handle.includes('s');

    if (snapLeft || snapRight) {
      const edgeX = snapLeft ? x : x + width;
      let bestDiff = threshold + 1;
      let bestTargetX: number | null = null;
      let bestGuide: SnapGuide | null = null;

      for (const t of targets) {
        for (const tx of [t.x, t.x + t.width / 2, t.x + t.width]) {
          const diff = Math.abs(edgeX - tx);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestTargetX = tx;
            bestGuide = {
              type: 'vertical',
              position: tx,
              from: Math.min(y, t.y) - 20,
              to: Math.max(y + height, t.y + t.height) + 20,
              kind: 'alignment',
            };
          }
        }
      }

      if (bestTargetX !== null && bestDiff <= threshold) {
        if (snapLeft) {
          const right = x + width;
          x = Math.min(bestTargetX, right - 1);
          width = right - x;
        } else {
          width = Math.max(1, bestTargetX - x);
        }
        if (bestGuide) guides.push(bestGuide);
      }
    }

    if (snapTop || snapBottom) {
      const edgeY = snapTop ? y : y + height;
      let bestDiff = threshold + 1;
      let bestTargetY: number | null = null;
      let bestGuide: SnapGuide | null = null;

      for (const t of targets) {
        for (const ty of [t.y, t.y + t.height / 2, t.y + t.height]) {
          const diff = Math.abs(edgeY - ty);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestTargetY = ty;
            bestGuide = {
              type: 'horizontal',
              position: ty,
              from: Math.min(x, t.x) - 20,
              to: Math.max(x + width, t.x + t.width) + 20,
              kind: 'alignment',
            };
          }
        }
      }

      if (bestTargetY !== null && bestDiff <= threshold) {
        if (snapTop) {
          const bottom = y + height;
          y = Math.min(bestTargetY, bottom - 1);
          height = bottom - y;
        } else {
          height = Math.max(1, bestTargetY - y);
        }
        if (bestGuide) guides.push(bestGuide);
      }
    }

    return { box: { x, y, width, height }, guides };
  }

  /**
   * Calculate snapping adjustments, alignment guides, and equal-spacing guides for a moving box
   */
  static snap(
    box: BoxRect,
    nodes: SceneNode[],
    excludeIds: string[],
    zoom: number,
    thresholdPx: number = 6
  ): SnapResult {
    const threshold = thresholdPx / Math.max(0.05, zoom);
    const targets = collectSnapTargets(nodes, excludeIds);
    let snappedX = box.x;
    let snappedY = box.y;
    const guides: SnapGuide[] = [];

    const boxLeft = box.x;
    const boxCenterX = box.x + box.width / 2;
    const boxRight = box.x + box.width;

    const boxTop = box.y;
    const boxCenterY = box.y + box.height / 2;
    const boxBottom = box.y + box.height;

    let minDeltaX = threshold + 1;
    let bestSnapX: number | null = null;
    let bestGuideX: SnapGuide | null = null;

    let minDeltaY = threshold + 1;
    let bestSnapY: number | null = null;
    let bestGuideY: SnapGuide | null = null;

    for (const node of targets) {
      const nodeLeft = node.x;
      const nodeCenterX = node.x + node.width / 2;
      const nodeRight = node.x + node.width;

      const nodeTop = node.y;
      const nodeCenterY = node.y + node.height / 2;
      const nodeBottom = node.y + node.height;

      const xChecks = [
        { boxVal: boxLeft, targetVal: nodeLeft, snapOffset: 0 },
        { boxVal: boxLeft, targetVal: nodeCenterX, snapOffset: 0 },
        { boxVal: boxLeft, targetVal: nodeRight, snapOffset: 0 },
        { boxVal: boxCenterX, targetVal: nodeLeft, snapOffset: -box.width / 2 },
        { boxVal: boxCenterX, targetVal: nodeCenterX, snapOffset: -box.width / 2 },
        { boxVal: boxCenterX, targetVal: nodeRight, snapOffset: -box.width / 2 },
        { boxVal: boxRight, targetVal: nodeLeft, snapOffset: -box.width },
        { boxVal: boxRight, targetVal: nodeCenterX, snapOffset: -box.width },
        { boxVal: boxRight, targetVal: nodeRight, snapOffset: -box.width },
      ];

      for (const check of xChecks) {
        const diff = Math.abs(check.boxVal - check.targetVal);
        if (diff < minDeltaX) {
          minDeltaX = diff;
          bestSnapX = check.targetVal + check.snapOffset;
          const minY = Math.min(boxTop, nodeTop);
          const maxY = Math.max(boxBottom, nodeBottom);
          bestGuideX = {
            type: 'vertical',
            position: check.targetVal,
            from: minY - 20,
            to: maxY + 20,
            kind: 'alignment',
          };
        }
      }

      const yChecks = [
        { boxVal: boxTop, targetVal: nodeTop, snapOffset: 0 },
        { boxVal: boxTop, targetVal: nodeCenterY, snapOffset: 0 },
        { boxVal: boxTop, targetVal: nodeBottom, snapOffset: 0 },
        { boxVal: boxCenterY, targetVal: nodeTop, snapOffset: -box.height / 2 },
        { boxVal: boxCenterY, targetVal: nodeCenterY, snapOffset: -box.height / 2 },
        { boxVal: boxCenterY, targetVal: nodeBottom, snapOffset: -box.height / 2 },
        { boxVal: boxBottom, targetVal: nodeTop, snapOffset: -box.height },
        { boxVal: boxBottom, targetVal: nodeCenterY, snapOffset: -box.height },
        { boxVal: boxBottom, targetVal: nodeBottom, snapOffset: -box.height },
      ];

      for (const check of yChecks) {
        const diff = Math.abs(check.boxVal - check.targetVal);
        if (diff < minDeltaY) {
          minDeltaY = diff;
          bestSnapY = check.targetVal + check.snapOffset;
          const minX = Math.min(boxLeft, nodeLeft);
          const maxX = Math.max(boxRight, nodeRight);
          bestGuideY = {
            type: 'horizontal',
            position: check.targetVal,
            from: minX - 20,
            to: maxX + 20,
            kind: 'alignment',
          };
        }
      }
    }

    if (bestSnapX !== null && minDeltaX <= threshold) {
      snappedX = bestSnapX;
      if (bestGuideX) guides.push(bestGuideX);
    }

    if (bestSnapY !== null && minDeltaY <= threshold) {
      snappedY = bestSnapY;
      if (bestGuideY) guides.push(bestGuideY);
    }

    // Equal-spacing detection along horizontal & vertical overlaps
    const finalBox = { x: snappedX, y: snappedY, width: box.width, height: box.height };
    const hSiblings = targets
      .filter((t) => t.y < finalBox.y + finalBox.height && t.y + t.height > finalBox.y)
      .sort((a, b) => a.x - b.x);
    const leftNeighbor = [...hSiblings].reverse().find((t) => t.x + t.width <= finalBox.x);
    const rightNeighbor = hSiblings.find((t) => t.x >= finalBox.x + finalBox.width);
    if (leftNeighbor && rightNeighbor) {
      const gapL = finalBox.x - (leftNeighbor.x + leftNeighbor.width);
      const gapR = rightNeighbor.x - (finalBox.x + finalBox.width);
      if (gapL > 0 && Math.abs(gapL - gapR) <= Math.max(2, threshold)) {
        const midY = finalBox.y + finalBox.height / 2;
        guides.push({
          type: 'horizontal',
          position: midY,
          from: leftNeighbor.x + leftNeighbor.width,
          to: finalBox.x,
          kind: 'spacing',
          label: `${Math.round(gapL)}`,
        });
        guides.push({
          type: 'horizontal',
          position: midY,
          from: finalBox.x + finalBox.width,
          to: rightNeighbor.x,
          kind: 'spacing',
          label: `${Math.round(gapR)}`,
        });
      }
    }

    return { x: snappedX, y: snappedY, guides };
  }
}
