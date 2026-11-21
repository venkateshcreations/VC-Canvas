import { SceneNode } from '../document/types';

export interface SnapGuide {
  type: 'vertical' | 'horizontal';
  position: number; // World coordinate of the guide line (X for vertical, Y for horizontal)
  from: number; // Start coordinate along the perpendicular axis
  to: number; // End coordinate along the perpendicular axis
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export class SnappingEngine {
  /**
   * Calculate snapping adjustments and alignment guide lines for a moving/resizing box
   */
  static snap(
    box: { x: number; y: number; width: number; height: number },
    nodes: SceneNode[],
    excludeIds: string[],
    zoom: number,
    thresholdPx: number = 6
  ): SnapResult {
    const threshold = thresholdPx / zoom;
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

    for (const node of nodes) {
      if (!node.visible || excludeIds.includes(node.id)) continue;

      const nodeLeft = node.x;
      const nodeCenterX = node.x + node.width / 2;
      const nodeRight = node.x + node.width;

      const nodeTop = node.y;
      const nodeCenterY = node.y + node.height / 2;
      const nodeBottom = node.y + node.height;

      // X-Axis Snapping Points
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
          };
        }
      }

      // Y-Axis Snapping Points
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

    return { x: snappedX, y: snappedY, guides };
  }
}
