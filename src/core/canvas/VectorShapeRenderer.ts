import { VectorPoint, PolygonNode, StarNode, ArrowNode, PathNode, ImageNode } from '../document/types';
import { PaintEffectsEngine } from './PaintEffectsEngine';

const imageCache: Map<string, HTMLImageElement> = new Map();

export class VectorShapeRenderer {
  public static onImageLoaded?: () => void;

  /**
   * Preload an image URL or data URL and store in cache
   */
  public static preloadImage(src: string, callback?: (img: HTMLImageElement) => void): HTMLImageElement {
    let img = imageCache.get(src);
    if (!img) {
      img = new Image();
      img.onload = () => {
        VectorShapeRenderer.onImageLoaded?.();
        callback?.(img!);
      };
      img.onerror = (e) => {
        console.warn('VectorShapeRenderer: Failed to load image', src, e);
      };
      img.src = src;
      imageCache.set(src, img);
    } else if (img.complete && img.naturalWidth > 0) {
      callback?.(img);
    }
    return img;
  }

  /**
   * Draw an image fill clipped to the currently active Canvas2D path (object-fit: cover)
   */
  public static drawImageFill(
    ctx: CanvasRenderingContext2D,
    imageUrl: string,
    x: number,
    y: number,
    width: number,
    height: number,
    opacity: number = 1
  ): void {
    if (!imageUrl || width <= 0 || height <= 0) return;
    const img = this.preloadImage(imageUrl);
    if (!img.complete || img.naturalWidth <= 0) return;

    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = x + (width - dw) / 2;
    const dy = y + (height - dh) / 2;

    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * opacity;
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }
  /**
   * Draw regular polygon (e.g. 3 sides = triangle, 5 sides = pentagon, 6 sides = hexagon)
   */
  static drawPolygon(
    ctx: CanvasRenderingContext2D,
    node: PolygonNode
  ) {
    const sides = Math.max(3, node.sides || 3);
    const rx = node.width / 2;
    const ry = node.height / 2;
    const cx = node.x + rx;
    const cy = node.y + ry;

    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
      const px = cx + rx * Math.cos(angle);
      const py = cy + ry * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      if (fill.type === 'image' && fill.imageUrl) {
        VectorShapeRenderer.drawImageFill(ctx, fill.imageUrl, node.x, node.y, node.width, node.height, fill.opacity ?? 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * (fill.opacity ?? 1);
      ctx.fillStyle = PaintEffectsEngine.getFillStyle(
        ctx,
        fill,
        node.x,
        node.y,
        node.width,
        node.height
      );
      ctx.fill();
      ctx.restore();
    }

    for (const stroke of node.strokes) {
      if (!stroke.visible) continue;
      PaintEffectsEngine.applyStroke(ctx, stroke);
      ctx.stroke();
    }
  }

  /**
   * Draw Star shape with configurable points and inner radius ratio
   */
  static drawStar(
    ctx: CanvasRenderingContext2D,
    node: StarNode
  ) {
    const points = Math.max(3, node.points || 5);
    const innerRatio = Math.max(0.1, Math.min(0.9, node.innerRadiusRatio ?? 0.38));
    const rx = node.width / 2;
    const ry = node.height / 2;
    const innerRx = rx * innerRatio;
    const innerRy = ry * innerRatio;
    const cx = node.x + rx;
    const cy = node.y + ry;

    const totalVertices = points * 2;
    ctx.beginPath();
    for (let i = 0; i < totalVertices; i++) {
      const isOuter = i % 2 === 0;
      const currentRx = isOuter ? rx : innerRx;
      const currentRy = isOuter ? ry : innerRy;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + currentRx * Math.cos(angle);
      const py = cy + currentRy * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      if (fill.type === 'image' && fill.imageUrl) {
        VectorShapeRenderer.drawImageFill(ctx, fill.imageUrl, node.x, node.y, node.width, node.height, fill.opacity ?? 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * (fill.opacity ?? 1);
      ctx.fillStyle = PaintEffectsEngine.getFillStyle(
        ctx,
        fill,
        node.x,
        node.y,
        node.width,
        node.height
      );
      ctx.fill();
      ctx.restore();
    }

    for (const stroke of node.strokes) {
      if (!stroke.visible) continue;
      PaintEffectsEngine.applyStroke(ctx, stroke);
      ctx.stroke();
    }
  }

  /**
   * Draw Arrow with directional arrowhead
   */
  static drawArrow(
    ctx: CanvasRenderingContext2D,
    node: ArrowNode
  ) {
    const x1 = node.x;
    const y1 = node.y;
    const x2 = node.x + node.width;
    const y2 = node.y + node.height;
    const arrowSize = node.arrowSize || 14;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const angle = Math.atan2(dy, dx);

    const stroke = node.strokes.find((s) => s.visible);
    const strokeColor = stroke ? stroke.color : '#ffffff';
    const strokeWidth = stroke ? stroke.width : 2;

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = strokeWidth;

    // Line shaft
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Arrowhead at (x2, y2)
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - arrowSize * Math.cos(angle - Math.PI / 6),
      y2 - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x2 - arrowSize * Math.cos(angle + Math.PI / 6),
      y2 - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw Vector Path (SVG PathData or Bezier Anchor Points)
   */
  static drawPath(
    ctx: CanvasRenderingContext2D,
    node: PathNode
  ) {
    ctx.save();

    // Determine offset translation so path always moves in sync with node.x and node.y
    let offsetX = node.x;
    let offsetY = node.y;

    if (node.points && node.points.length > 0) {
      let minPtX = Infinity;
      let minPtY = Infinity;
      for (const p of node.points) {
        if (p.x < minPtX) minPtX = p.x;
        if (p.y < minPtY) minPtY = p.y;
      }
      if (minPtX > 5 || minPtY > 5) {
        // Absolute coordinates path: offset by delta between current node position and original points
        offsetX = node.x - minPtX;
        offsetY = node.y - minPtY;
      }
    }

    ctx.translate(offsetX, offsetY);

    let path2d: Path2D | null = null;
    if (typeof Path2D !== 'undefined' && node.pathData) {
      try {
        path2d = new Path2D(node.pathData);
      } catch (e) {
        path2d = null;
      }
    }

    if (path2d) {
      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.save();
        ctx.globalAlpha = ctx.globalAlpha * (fill.opacity ?? 1);
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          0,
          0,
          node.width,
          node.height
        );
        ctx.fill(path2d);
        ctx.restore();
      }
      for (const stroke of node.strokes) {
        if (!stroke.visible) continue;
        PaintEffectsEngine.applyStroke(ctx, stroke);
        ctx.stroke(path2d);
      }
    } else if (node.points && node.points.length > 0) {
      ctx.beginPath();
      const pts = node.points;
      ctx.moveTo(pts[0].x, pts[0].y);

      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        if (prev.handleOut && curr.handleIn) {
          ctx.bezierCurveTo(
            prev.handleOut.x,
            prev.handleOut.y,
            curr.handleIn.x,
            curr.handleIn.y,
            curr.x,
            curr.y
          );
        } else if (prev.handleOut) {
          ctx.quadraticCurveTo(prev.handleOut.x, prev.handleOut.y, curr.x, curr.y);
        } else if (curr.handleIn) {
          ctx.quadraticCurveTo(curr.handleIn.x, curr.handleIn.y, curr.x, curr.y);
        } else {
          ctx.lineTo(curr.x, curr.y);
        }
      }

      if (node.isClosed) {
        ctx.closePath();
      }

      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          0,
          0,
          node.width,
          node.height
        );
        ctx.fill();
      }

      for (const stroke of node.strokes) {
        if (!stroke.visible) continue;
        PaintEffectsEngine.applyStroke(ctx, stroke);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Draw Image Node with optional cropping & masking
   */
  static drawImage(
    ctx: CanvasRenderingContext2D,
    node: ImageNode
  ) {
    if (!node.src) return;

    let img = imageCache.get(node.src);
    if (!img) {
      img = new Image();
      img.src = node.src;
      img.onload = () => {
        VectorShapeRenderer.onImageLoaded?.();
      };
      imageCache.set(node.src, img);
    }

    if (!img.complete || img.naturalWidth === 0) return;

    ctx.save();

    if (node.crop) {
      ctx.drawImage(
        img,
        node.crop.x,
        node.crop.y,
        node.crop.width,
        node.crop.height,
        node.x,
        node.y,
        node.width,
        node.height
      );
    } else {
      ctx.drawImage(img, node.x, node.y, node.width, node.height);
    }

    // Apply optional border stroke
    for (const stroke of node.strokes) {
      if (!stroke.visible) continue;
      PaintEffectsEngine.applyStroke(ctx, stroke);
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

    ctx.restore();
  }

  /**
   * Convert array of VectorPoints to SVG path d-string
   */
  static pointsToSvgPath(points: VectorPoint[], isClosed: boolean = false): string {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      if (prev.handleOut && curr.handleIn) {
        d += ` C ${prev.handleOut.x} ${prev.handleOut.y}, ${curr.handleIn.x} ${curr.handleIn.y}, ${curr.x} ${curr.y}`;
      } else if (prev.handleOut) {
        d += ` Q ${prev.handleOut.x} ${prev.handleOut.y}, ${curr.x} ${curr.y}`;
      } else if (curr.handleIn) {
        d += ` Q ${curr.handleIn.x} ${curr.handleIn.y}, ${curr.x} ${curr.y}`;
      } else {
        d += ` L ${curr.x} ${curr.y}`;
      }
    }

    if (isClosed) {
      d += ' Z';
    }
    return d;
  }

  /**
   * Convert raw freehand points from Pencil tool into a smooth SVG bezier path
   */
  static smoothPointsToSvgPath(rawPoints: { x: number; y: number }[]): string {
    if (rawPoints.length === 0) return '';
    if (rawPoints.length === 1) return `M ${rawPoints[0].x} ${rawPoints[0].y} L ${rawPoints[0].x} ${rawPoints[0].y}`;
    if (rawPoints.length === 2) return `M ${rawPoints[0].x} ${rawPoints[0].y} L ${rawPoints[1].x} ${rawPoints[1].y}`;

    let d = `M ${rawPoints[0].x} ${rawPoints[0].y}`;
    for (let i = 1; i < rawPoints.length - 1; i++) {
      const xc = (rawPoints[i].x + rawPoints[i + 1].x) / 2;
      const yc = (rawPoints[i].y + rawPoints[i + 1].y) / 2;
      d += ` Q ${rawPoints[i].x} ${rawPoints[i].y}, ${xc} ${yc}`;
    }
    const last = rawPoints[rawPoints.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  }

  /**
   * Translate an array of VectorPoints (including bezier handles) by (dx, dy)
   */
  static translatePoints(points: VectorPoint[], dx: number, dy: number): VectorPoint[] {
    if (!points || (dx === 0 && dy === 0)) return points;
    return points.map((pt) => ({
      ...pt,
      x: pt.x + dx,
      y: pt.y + dy,
      ...(pt.handleIn ? { handleIn: { x: pt.handleIn.x + dx, y: pt.handleIn.y + dy } } : {}),
      ...(pt.handleOut ? { handleOut: { x: pt.handleOut.x + dx, y: pt.handleOut.y + dy } } : {}),
    }));
  }

  /**
   * Translate all absolute coordinates in an SVG path d-string by (dx, dy)
   */
  static translateSvgPath(d: string, dx: number, dy: number): string {
    if (!d || (dx === 0 && dy === 0)) return d;
    return d
      .replace(/([a-df-z])([^a-df-z]*)/gi, (match, cmd, argsStr) => {
        const isUpper = cmd === cmd.toUpperCase();
        if (!isUpper || cmd.toLowerCase() === 'z') {
          return match;
        }
        const numbers = argsStr
          .trim()
          .split(/[\s,]+/)
          .filter((s: string) => s.length > 0)
          .map(Number);
        if (numbers.length === 0 || numbers.some(isNaN)) return match;

        if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
          for (let i = 0; i < numbers.length; i += 2) {
            if (i + 1 < numbers.length) {
              numbers[i] += dx;
              numbers[i + 1] += dy;
            }
          }
        } else if (cmd === 'H') {
          for (let i = 0; i < numbers.length; i++) {
            numbers[i] += dx;
          }
        } else if (cmd === 'V') {
          for (let i = 0; i < numbers.length; i++) {
            numbers[i] += dy;
          }
        } else if (cmd === 'C') {
          for (let i = 0; i < numbers.length; i += 6) {
            if (i + 5 < numbers.length) {
              numbers[i] += dx;
              numbers[i + 1] += dy;
              numbers[i + 2] += dx;
              numbers[i + 3] += dy;
              numbers[i + 4] += dx;
              numbers[i + 5] += dy;
            }
          }
        } else if (cmd === 'S' || cmd === 'Q') {
          for (let i = 0; i < numbers.length; i += 4) {
            if (i + 3 < numbers.length) {
              numbers[i] += dx;
              numbers[i + 1] += dy;
              numbers[i + 2] += dx;
              numbers[i + 3] += dy;
            }
          }
        } else if (cmd === 'A') {
          for (let i = 0; i < numbers.length; i += 7) {
            if (i + 6 < numbers.length) {
              numbers[i + 5] += dx;
              numbers[i + 6] += dy;
            }
          }
        }

        return `${cmd} ${numbers.join(' ')} `;
      })
      .trim();
  }
}
