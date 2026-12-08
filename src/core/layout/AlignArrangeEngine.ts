import { SceneNode } from '../document/types';

export type AlignmentType = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';
export type DistributeAxis = 'horizontal' | 'vertical';

export interface NodePosition {
  x: number;
  y: number;
}

export interface RoundedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function getCollectiveBounds(nodes: SceneNode[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    if (node.x < minX) minX = node.x;
    if (node.y < minY) minY = node.y;
    if (node.x + node.width > maxX) maxX = node.x + node.width;
    if (node.y + node.height > maxY) maxY = node.y + node.height;
  }

  return { minX, minY, maxX, maxY };
}

function getAlignedPosition(node: SceneNode, bounds: Bounds, alignment: AlignmentType): NodePosition {
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  switch (alignment) {
    case 'left':
      return { x: bounds.minX, y: node.y };
    case 'hcenter':
      return { x: centerX - node.width / 2, y: node.y };
    case 'right':
      return { x: bounds.maxX - node.width, y: node.y };
    case 'top':
      return { x: node.x, y: bounds.minY };
    case 'vcenter':
      return { x: node.x, y: centerY - node.height / 2 };
    case 'bottom':
      return { x: node.x, y: bounds.maxY - node.height };
  }
}

/**
 * Aligns nodes relative to their collective bounding box (when 2+ nodes are provided)
 * or relative to a parent container's world-coordinate bounds (when 1 node and parentNode are provided).
 */
export function alignNodes(
  nodes: SceneNode[],
  alignment: AlignmentType,
  parentNode?: SceneNode | null
): Map<string, NodePosition> {
  const result = new Map<string, NodePosition>();
  if (nodes.length === 0) return result;

  if (nodes.length === 1) {
    if (!parentNode) return result;
    const parentBounds: Bounds = {
      minX: parentNode.x,
      minY: parentNode.y,
      maxX: parentNode.x + parentNode.width,
      maxY: parentNode.y + parentNode.height,
    };
    result.set(nodes[0].id, getAlignedPosition(nodes[0], parentBounds, alignment));
    return result;
  }

  const bounds = getCollectiveBounds(nodes);
  for (const node of nodes) {
    result.set(node.id, getAlignedPosition(node, bounds, alignment));
  }

  return result;
}

/**
 * Distributes 3+ nodes with equal gaps between their outer bounding edges along the specified axis.
 */
export function distributeNodes(
  nodes: SceneNode[],
  axis: DistributeAxis
): Map<string, NodePosition> {
  const result = new Map<string, NodePosition>();
  if (nodes.length < 3) return result;

  if (axis === 'horizontal') {
    const sorted = [...nodes].sort((a, b) => a.x - b.x || a.y - b.y);
    const outerMin = sorted[0].x;
    const outerMax = Math.max(...sorted.map((n) => n.x + n.width));
    const totalWidth = sorted.reduce((sum, n) => sum + n.width, 0);
    const gap = (outerMax - outerMin - totalWidth) / (sorted.length - 1);

    let curX = outerMin;
    for (const node of sorted) {
      result.set(node.id, { x: curX, y: node.y });
      curX += node.width + gap;
    }
  } else {
    const sorted = [...nodes].sort((a, b) => a.y - b.y || a.x - b.x);
    const outerMin = sorted[0].y;
    const outerMax = Math.max(...sorted.map((n) => n.y + n.height));
    const totalHeight = sorted.reduce((sum, n) => sum + n.height, 0);
    const gap = (outerMax - outerMin - totalHeight) / (sorted.length - 1);

    let curY = outerMin;
    for (const node of sorted) {
      result.set(node.id, { x: node.x, y: curY });
      curY += node.height + gap;
    }
  }

  return result;
}

function computeDefaultGap(gaps: number[], fallback: number = 16): number {
  const positiveGaps = gaps.filter((g) => g > 0);
  if (positiveGaps.length === 0) return fallback;
  const avg = positiveGaps.reduce((sum, g) => sum + g, 0) / positiveGaps.length;
  return Math.round(avg);
}

/**
 * Detects row, column, or grid arrangement for 2+ nodes and spaces them evenly.
 */
export function tidyUpNodes(
  nodes: SceneNode[],
  spacing?: number
): Map<string, NodePosition> {
  const result = new Map<string, NodePosition>();
  if (nodes.length < 2) return result;

  const bounds = getCollectiveBounds(nodes);
  const byY = [...nodes].sort((a, b) => a.y - b.y || a.x - b.x);

  // Cluster nodes into horizontal rows based on vertical center proximity / overlap
  const rows: SceneNode[][] = [];
  for (const node of byY) {
    const nodeCenterY = node.y + node.height / 2;
    const lastRow = rows[rows.length - 1];

    if (!lastRow) {
      rows.push([node]);
      continue;
    }

    const rowCenterY =
      lastRow.reduce((sum, n) => sum + n.y + n.height / 2, 0) / lastRow.length;
    const rowAvgHeight =
      lastRow.reduce((sum, n) => sum + n.height, 0) / lastRow.length;
    const tolerance = Math.max(16, Math.min(rowAvgHeight, node.height) * 0.5);

    if (Math.abs(nodeCenterY - rowCenterY) <= tolerance) {
      lastRow.push(node);
    } else {
      rows.push([node]);
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.x - b.x || a.y - b.y);
  }

  // Single row: arrange horizontally
  if (rows.length === 1) {
    const row = rows[0];
    const hGaps: number[] = [];
    for (let i = 1; i < row.length; i++) {
      hGaps.push(row[i].x - (row[i - 1].x + row[i - 1].width));
    }
    const gap = spacing ?? computeDefaultGap(hGaps);

    let curX = bounds.minX;
    for (const node of row) {
      result.set(node.id, { x: Math.round(curX), y: Math.round(bounds.minY) });
      curX += node.width + gap;
    }
    return result;
  }

  // Single column: every row has 1 node
  if (rows.every((r) => r.length === 1)) {
    const col = rows.map((r) => r[0]);
    const vGaps: number[] = [];
    for (let i = 1; i < col.length; i++) {
      vGaps.push(col[i].y - (col[i - 1].y + col[i - 1].height));
    }
    const gap = spacing ?? computeDefaultGap(vGaps);

    let curY = bounds.minY;
    for (const node of col) {
      result.set(node.id, { x: Math.round(bounds.minX), y: Math.round(curY) });
      curY += node.height + gap;
    }
    return result;
  }

  // Grid arrangement
  const gridGaps: number[] = [];
  for (const row of rows) {
    for (let i = 1; i < row.length; i++) {
      gridGaps.push(row[i].x - (row[i - 1].x + row[i - 1].width));
    }
  }
  const gap = spacing ?? computeDefaultGap(gridGaps);

  let curY = bounds.minY;
  for (const row of rows) {
    let curX = bounds.minX;
    let rowMaxH = 0;
    for (const node of row) {
      result.set(node.id, { x: Math.round(curX), y: Math.round(curY) });
      curX += node.width + gap;
      if (node.height > rowMaxH) rowMaxH = node.height;
    }
    curY += rowMaxH + gap;
  }

  return result;
}

/**
 * Rounds node coordinates and dimensions to the nearest integer pixel.
 */
export function roundToPixels(nodes: SceneNode[]): Map<string, RoundedRect> {
  const result = new Map<string, RoundedRect>();
  for (const node of nodes) {
    result.set(node.id, {
      x: Math.round(node.x),
      y: Math.round(node.y),
      width: Math.round(node.width),
      height: Math.round(node.height),
    });
  }
  return result;
}

export const AlignArrangeEngine = {
  alignNodes,
  distributeNodes,
  tidyUpNodes,
  roundToPixels,
};
