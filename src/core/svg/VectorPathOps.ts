import { PathNode, SceneNode, VectorPoint } from '../document/types';
import { VectorShapeRenderer } from '../canvas/VectorShapeRenderer';
import { BooleanEngine } from './BooleanEngine';

const SUPPORTED_OUTLINE_TYPES = new Set<SceneNode['type']>([
  'rectangle',
  'ellipse',
  'line',
  'path',
]);

function clonePoint(pt: VectorPoint): VectorPoint {
  return {
    x: pt.x,
    y: pt.y,
    handleIn: pt.handleIn ? { ...pt.handleIn } : undefined,
    handleOut: pt.handleOut ? { ...pt.handleOut } : undefined,
  };
}

function perpendicularDistance(
  point: VectorPoint,
  lineStart: VectorPoint,
  lineEnd: VectorPoint
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) {
    return Math.hypot(point.x - lineStart.x, point.y - lineStart.y);
  }
  return Math.abs(dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x) / len;
}

function rdpSimplify(points: VectorPoint[], tolerance: number): VectorPoint[] {
  if (points.length <= 2) {
    return points.map(clonePoint);
  }

  const first = points[0];
  const last = points[points.length - 1];
  let maxDist = 0;
  let maxIndex = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(points[i], first, last);
    if (dist > maxDist) {
      maxDist = dist;
      maxIndex = i;
    }
  }

  if (maxDist > tolerance) {
    const left = rdpSimplify(points.slice(0, maxIndex + 1), tolerance);
    const right = rdpSimplify(points.slice(maxIndex), tolerance);
    return [...left.slice(0, -1), ...right];
  }

  return [clonePoint(first), clonePoint(last)];
}

/**
 * Convert an array of VectorPoints to an SVG path `d` string.
 */
export function pointsToSvgPath(points: VectorPoint[], closed: boolean = false): string {
  return VectorShapeRenderer.pointsToSvgPath(points, closed);
}

/**
 * Simplify a sequence of VectorPoints using Ramer-Douglas-Peucker,
 * preserving endpoints and bezier handles on kept points.
 */
export function simplifyPoints(points: VectorPoint[], tolerance: number = 2): VectorPoint[] {
  if (points.length <= 2) {
    return points.map(clonePoint);
  }
  return rdpSimplify(points, Math.max(0, tolerance));
}

/**
 * Reverse the order of VectorPoints and swap `handleIn`/`handleOut` on each point.
 */
export function reversePoints(points: VectorPoint[]): VectorPoint[] {
  return [...points].reverse().map((pt) => ({
    x: pt.x,
    y: pt.y,
    handleIn: pt.handleOut ? { ...pt.handleOut } : undefined,
    handleOut: pt.handleIn ? { ...pt.handleIn } : undefined,
  }));
}

/**
 * Convert the first visible stroke of a supported shape (`rectangle`, `ellipse`, `line`, `path`)
 * into a closed/filled `PathNode`, or return `null` if no visible stroke exists.
 */
export function outlineStrokeToPath(node: SceneNode): PathNode | null {
  if (!SUPPORTED_OUTLINE_TYPES.has(node.type)) {
    return null;
  }
  return BooleanEngine.outlineStroke(node);
}

export class VectorPathOps {
  static pointsToSvgPath = pointsToSvgPath;
  static simplifyPoints = simplifyPoints;
  static reversePoints = reversePoints;
  static outlineStrokeToPath = outlineStrokeToPath;
}
