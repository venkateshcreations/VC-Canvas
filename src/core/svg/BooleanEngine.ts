import {
  SceneNode,
  PathNode,
  RectangleNode,
  PolygonNode,
  StarNode,
} from '../document/types';

export type BooleanOpType = 'union' | 'subtract' | 'intersect' | 'exclude';

export interface Point2D {
  x: number;
  y: number;
}

export type Ring2D = Point2D[];

interface DirectedEdge {
  from: Point2D;
  to: Point2D;
  fromKey: string;
  toKey: string;
  used: boolean;
}

const EPS = 1e-6;
const SNAP_SCALE = 1e4; // 0.0001px precision for vertex keys

export class BooleanEngine {
  /**
   * Perform a 2D boolean operation on 2 or more SceneNodes.
   * Returns a normalized PathNode in world coordinates, or null if result is empty.
   */
  static performBoolean(nodes: SceneNode[], op: BooleanOpType): PathNode | null {
    if (!nodes || nodes.length < 2) return null;

    let accRings = this.nodeToRings(nodes[0]);
    if (accRings.length === 0) return null;

    for (let i = 1; i < nodes.length; i++) {
      const nextRings = this.nodeToRings(nodes[i]);
      if (nextRings.length === 0) {
        if (op === 'intersect') return null;
        continue;
      }
      accRings = this.booleanRings(accRings, nextRings, op);
      if (accRings.length === 0 && op === 'intersect') {
        return null;
      }
    }

    if (accRings.length === 0) return null;

    const first = nodes[0];
    const opLabel = op.charAt(0).toUpperCase() + op.slice(1);
    return this.ringsToPathNode(accRings, {
      name: opLabel,
      parentId: first.parentId,
      fills: first.fills ? JSON.parse(JSON.stringify(first.fills)) : [],
      strokes: first.strokes ? JSON.parse(JSON.stringify(first.strokes)) : [],
      effects: first.effects ? JSON.parse(JSON.stringify(first.effects)) : [],
      opacity: first.opacity ?? 1,
      blendMode: first.blendMode,
    });
  }

  /**
   * Convert a stroked shape or line into a filled outline PathNode.
   */
  static outlineStroke(node: SceneNode): PathNode | null {
    const stroke = node.strokes?.find((s) => s.visible && s.width > 0);
    if (!stroke) return null;

    const halfW = stroke.width / 2;
    const isOpen =
      node.type === 'line' ||
      node.type === 'arrow' ||
      (node.type === 'path' && (node as PathNode).isClosed === false);

    let outlineRings: Ring2D[] = [];

    if (isOpen) {
      const polylines = this.nodeToOpenPolylines(node);
      for (const poly of polylines) {
        if (poly.length < 2) continue;
        const ring = this.offsetOpenPolyline(poly, halfW);
        if (ring.length >= 3) {
          outlineRings.push(ring);
        }
      }
    } else {
      const rings = this.nodeToRings(node);
      for (const rawRing of rings) {
        const ring = this.ensureCCW(this.cleanRing(rawRing));
        if (ring.length < 3) continue;

        let outerDist = halfW;
        let innerDist = -halfW;
        if (stroke.align === 'inside') {
          outerDist = 0;
          innerDist = -stroke.width;
        } else if (stroke.align === 'outside') {
          outerDist = stroke.width;
          innerDist = 0;
        }

        const outer = outerDist === 0 ? ring : this.offsetClosedRing(ring, outerDist);
        const inner = innerDist === 0 ? ring : this.offsetClosedRing(ring, innerDist);

        if (outer.length >= 3) {
          outlineRings.push(this.ensureCCW(outer));
        }
        if (inner.length >= 3) {
          // Reverse inner ring so it acts as a cutout hole
          outlineRings.push([...this.ensureCCW(inner)].reverse());
        }
      }
    }

    if (outlineRings.length === 0) return null;

    return this.ringsToPathNode(outlineRings, {
      name: `${node.name} (Outlined)`,
      parentId: node.parentId,
      fills: [
        {
          id: `f_outline_${Date.now()}`,
          type: 'solid',
          color: stroke.color,
          opacity: stroke.opacity ?? 1,
          visible: true,
        },
      ],
      strokes: [],
      effects: node.effects ? JSON.parse(JSON.stringify(node.effects)) : [],
      opacity: node.opacity ?? 1,
      blendMode: node.blendMode,
    });
  }

  /**
   * Convert a SceneNode into closed 2D polygon rings in world space.
   */
  static nodeToRings(node: SceneNode): Ring2D[] {
    let rings: Ring2D[] = [];

    switch (node.type) {
      case 'rectangle': {
        rings = [this.sampleRectangle(node as RectangleNode)];
        break;
      }
      case 'ellipse': {
        rings = [this.sampleEllipse(node.x, node.y, node.width, node.height, 64)];
        break;
      }
      case 'polygon': {
        rings = [this.samplePolygon(node as PolygonNode)];
        break;
      }
      case 'star': {
        rings = [this.sampleStar(node as StarNode)];
        break;
      }
      case 'path': {
        const pn = node as PathNode;
        if (pn.pathData) {
          rings = this.sampleSvgPath(pn.pathData, pn.x, pn.y, true);
        } else if (pn.points && pn.points.length >= 3) {
          rings = [pn.points.map((p) => ({ x: pn.x + p.x, y: pn.y + p.y }))];
        }
        break;
      }
      default: {
        if (node.width > 0 && node.height > 0) {
          rings = [
            [
              { x: node.x, y: node.y },
              { x: node.x + node.width, y: node.y },
              { x: node.x + node.width, y: node.y + node.height },
              { x: node.x, y: node.y + node.height },
            ],
          ];
        }
        break;
      }
    }

    if (node.rotation && Math.abs(node.rotation) > 1e-6) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      const rad = (node.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      rings = rings.map((ring) =>
        ring.map((p) => {
          const dx = p.x - cx;
          const dy = p.y - cy;
          return {
            x: cx + dx * cos - dy * sin,
            y: cy + dx * sin + dy * cos,
          };
        })
      );
    }

    return rings.map((r) => this.cleanRing(r)).filter((r) => r.length >= 3);
  }

  private static nodeToOpenPolylines(node: SceneNode): Point2D[][] {
    let polylines: Point2D[][] = [];

    if (node.type === 'line' || node.type === 'arrow') {
      polylines = [
        [
          { x: node.x, y: node.y },
          { x: node.x + node.width, y: node.y + node.height },
        ],
      ];
    } else if (node.type === 'path') {
      const pn = node as PathNode;
      if (pn.pathData) {
        polylines = this.sampleSvgPath(pn.pathData, pn.x, pn.y, false);
      } else if (pn.points && pn.points.length >= 2) {
        polylines = [pn.points.map((p) => ({ x: pn.x + p.x, y: pn.y + p.y }))];
      }
    }

    if (node.rotation && Math.abs(node.rotation) > 1e-6) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      const rad = (node.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      polylines = polylines.map((poly) =>
        poly.map((p) => {
          const dx = p.x - cx;
          const dy = p.y - cy;
          return {
            x: cx + dx * cos - dy * sin,
            y: cy + dx * sin + dy * cos,
          };
        })
      );
    }

    return polylines;
  }

  private static sampleRectangle(node: RectangleNode): Ring2D {
    const { x, y, width: w, height: h } = node;
    const rawR = node.cornerRadius ?? 0;
    const [rTL, rTR, rBR, rBL] = Array.isArray(rawR)
      ? rawR
      : [rawR, rawR, rawR, rawR];

    const maxR = Math.min(w / 2, h / 2);
    const tl = Math.max(0, Math.min(rTL, maxR));
    const tr = Math.max(0, Math.min(rTR, maxR));
    const br = Math.max(0, Math.min(rBR, maxR));
    const bl = Math.max(0, Math.min(rBL, maxR));

    if (tl === 0 && tr === 0 && br === 0 && bl === 0) {
      return [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ];
    }

    const pts: Ring2D = [];
    const arcSteps = 8;

    const pushArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
      if (r <= 0) {
        pts.push({ x: cx, y: cy });
        return;
      }
      for (let i = 0; i <= arcSteps; i++) {
        const a = startAngle + ((endAngle - startAngle) * i) / arcSteps;
        pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
      }
    };

    // Top-left -> Top-right -> Bottom-right -> Bottom-left (clockwise in screen space)
    pushArc(x + tl, y + tl, tl, Math.PI, Math.PI * 1.5);
    pushArc(x + w - tr, y + tr, tr, Math.PI * 1.5, Math.PI * 2);
    pushArc(x + w - br, y + h - br, br, 0, Math.PI * 0.5);
    pushArc(x + bl, y + h - bl, bl, Math.PI * 0.5, Math.PI);

    return pts;
  }

  private static sampleEllipse(x: number, y: number, w: number, h: number, segments: number): Ring2D {
    const rx = w / 2;
    const ry = h / 2;
    const cx = x + rx;
    const cy = y + ry;
    const pts: Ring2D = [];
    for (let i = 0; i < segments; i++) {
      const a = (i * 2 * Math.PI) / segments;
      pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
    }
    return pts;
  }

  private static samplePolygon(node: PolygonNode): Ring2D {
    const sides = Math.max(3, node.sides || 3);
    const rx = node.width / 2;
    const ry = node.height / 2;
    const cx = node.x + rx;
    const cy = node.y + ry;
    const pts: Ring2D = [];
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
      pts.push({ x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) });
    }
    return pts;
  }

  private static sampleStar(node: StarNode): Ring2D {
    const points = Math.max(3, node.points || 5);
    const innerRatio = Math.max(0.1, Math.min(0.9, node.innerRadiusRatio ?? 0.38));
    const rx = node.width / 2;
    const ry = node.height / 2;
    const innerRx = rx * innerRatio;
    const innerRy = ry * innerRatio;
    const cx = node.x + rx;
    const cy = node.y + ry;
    const total = points * 2;
    const pts: Ring2D = [];
    for (let i = 0; i < total; i++) {
      const isOuter = i % 2 === 0;
      const crx = isOuter ? rx : innerRx;
      const cry = isOuter ? ry : innerRy;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      pts.push({ x: cx + crx * Math.cos(angle), y: cy + cry * Math.sin(angle) });
    }
    return pts;
  }

  /**
   * Parse and sample SVG pathData (M/L/H/V/C/S/Q/T/A/Z) into polygon rings.
   */
  private static sampleSvgPath(
    d: string,
    offsetX: number,
    offsetY: number,
    closedOnly: boolean
  ): Point2D[][] {
    const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
    if (!tokens) return [];

    const rings: Point2D[][] = [];
    let current: Point2D[] = [];
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    let lastCtrlX = 0;
    let lastCtrlY = 0;
    let lastCmd = '';
    let i = 0;

    const isCmd = (tok: string) => /^[a-zA-Z]$/.test(tok);
    const num = () => parseFloat(tokens[i++] || '0');

    const pushPt = (x: number, y: number) => {
      current.push({ x: offsetX + x, y: offsetY + y });
    };

    const flushCurrent = () => {
      if (current.length >= (closedOnly ? 3 : 2)) {
        rings.push(current);
      }
      current = [];
    };

    while (i < tokens.length) {
      let cmd = tokens[i];
      if (isCmd(cmd)) {
        i++;
      } else {
        cmd = lastCmd === 'M' ? 'L' : lastCmd === 'm' ? 'l' : lastCmd;
      }

      switch (cmd) {
        case 'M':
        case 'm': {
          flushCurrent();
          const nx = num() + (cmd === 'm' ? cx : 0);
          const ny = num() + (cmd === 'm' ? cy : 0);
          cx = nx;
          cy = ny;
          sx = nx;
          sy = ny;
          pushPt(cx, cy);
          lastCmd = cmd;
          break;
        }
        case 'L':
        case 'l': {
          const nx = num() + (cmd === 'l' ? cx : 0);
          const ny = num() + (cmd === 'l' ? cy : 0);
          cx = nx;
          cy = ny;
          pushPt(cx, cy);
          lastCmd = cmd;
          break;
        }
        case 'H':
        case 'h': {
          const nx = num() + (cmd === 'h' ? cx : 0);
          cx = nx;
          pushPt(cx, cy);
          lastCmd = cmd;
          break;
        }
        case 'V':
        case 'v': {
          const ny = num() + (cmd === 'v' ? cy : 0);
          cy = ny;
          pushPt(cx, cy);
          lastCmd = cmd;
          break;
        }
        case 'C':
        case 'c': {
          const rel = cmd === 'c';
          const x1 = num() + (rel ? cx : 0);
          const y1 = num() + (rel ? cy : 0);
          const x2 = num() + (rel ? cx : 0);
          const y2 = num() + (rel ? cy : 0);
          const x = num() + (rel ? cx : 0);
          const y = num() + (rel ? cy : 0);
          const steps = 16;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const mt = 1 - t;
            const px =
              mt * mt * mt * cx +
              3 * mt * mt * t * x1 +
              3 * mt * t * t * x2 +
              t * t * t * x;
            const py =
              mt * mt * mt * cy +
              3 * mt * mt * t * y1 +
              3 * mt * t * t * y2 +
              t * t * t * y;
            pushPt(px, py);
          }
          lastCtrlX = x2;
          lastCtrlY = y2;
          cx = x;
          cy = y;
          lastCmd = cmd;
          break;
        }
        case 'S':
        case 's': {
          const rel = cmd === 's';
          const x1 =
            lastCmd === 'C' || lastCmd === 'c' || lastCmd === 'S' || lastCmd === 's'
              ? 2 * cx - lastCtrlX
              : cx;
          const y1 =
            lastCmd === 'C' || lastCmd === 'c' || lastCmd === 'S' || lastCmd === 's'
              ? 2 * cy - lastCtrlY
              : cy;
          const x2 = num() + (rel ? cx : 0);
          const y2 = num() + (rel ? cy : 0);
          const x = num() + (rel ? cx : 0);
          const y = num() + (rel ? cy : 0);
          const steps = 16;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const mt = 1 - t;
            const px =
              mt * mt * mt * cx +
              3 * mt * mt * t * x1 +
              3 * mt * t * t * x2 +
              t * t * t * x;
            const py =
              mt * mt * mt * cy +
              3 * mt * mt * t * y1 +
              3 * mt * t * t * y2 +
              t * t * t * y;
            pushPt(px, py);
          }
          lastCtrlX = x2;
          lastCtrlY = y2;
          cx = x;
          cy = y;
          lastCmd = cmd;
          break;
        }
        case 'Q':
        case 'q': {
          const rel = cmd === 'q';
          const x1 = num() + (rel ? cx : 0);
          const y1 = num() + (rel ? cy : 0);
          const x = num() + (rel ? cx : 0);
          const y = num() + (rel ? cy : 0);
          const steps = 12;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const mt = 1 - t;
            const px = mt * mt * cx + 2 * mt * t * x1 + t * t * x;
            const py = mt * mt * cy + 2 * mt * t * y1 + t * t * y;
            pushPt(px, py);
          }
          lastCtrlX = x1;
          lastCtrlY = y1;
          cx = x;
          cy = y;
          lastCmd = cmd;
          break;
        }
        case 'T':
        case 't': {
          const rel = cmd === 't';
          const x1 =
            lastCmd === 'Q' || lastCmd === 'q' || lastCmd === 'T' || lastCmd === 't'
              ? 2 * cx - lastCtrlX
              : cx;
          const y1 =
            lastCmd === 'Q' || lastCmd === 'q' || lastCmd === 'T' || lastCmd === 't'
              ? 2 * cy - lastCtrlY
              : cy;
          const x = num() + (rel ? cx : 0);
          const y = num() + (rel ? cy : 0);
          const steps = 12;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const mt = 1 - t;
            const px = mt * mt * cx + 2 * mt * t * x1 + t * t * x;
            const py = mt * mt * cy + 2 * mt * t * y1 + t * t * y;
            pushPt(px, py);
          }
          lastCtrlX = x1;
          lastCtrlY = y1;
          cx = x;
          cy = y;
          lastCmd = cmd;
          break;
        }
        case 'A':
        case 'a': {
          const rel = cmd === 'a';
          const rxIn = Math.abs(num());
          const ryIn = Math.abs(num());
          const rot = (num() * Math.PI) / 180;
          const largeArc = num() !== 0;
          const sweep = num() !== 0;
          const x = num() + (rel ? cx : 0);
          const y = num() + (rel ? cy : 0);
          const arcPts = this.sampleSvgArc(cx, cy, rxIn, ryIn, rot, largeArc, sweep, x, y, 16);
          for (const pt of arcPts) {
            pushPt(pt.x, pt.y);
          }
          cx = x;
          cy = y;
          lastCmd = cmd;
          break;
        }
        case 'Z':
        case 'z': {
          cx = sx;
          cy = sy;
          flushCurrent();
          lastCmd = cmd;
          break;
        }
        default: {
          i++;
          break;
        }
      }
    }

    flushCurrent();
    return rings;
  }

  private static sampleSvgArc(
    x1: number,
    y1: number,
    rx0: number,
    ry0: number,
    phi: number,
    largeArc: boolean,
    sweep: boolean,
    x2: number,
    y2: number,
    steps: number
  ): Point2D[] {
    if (rx0 === 0 || ry0 === 0 || (Math.abs(x1 - x2) < EPS && Math.abs(y1 - y2) < EPS)) {
      return [{ x: x2, y: y2 }];
    }

    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dx2 = (x1 - x2) / 2;
    const dy2 = (y1 - y2) / 2;
    const x1p = cosPhi * dx2 + sinPhi * dy2;
    const y1p = -sinPhi * dx2 + cosPhi * dy2;

    let rx = rx0;
    let ry = ry0;
    const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lambda > 1) {
      const s = Math.sqrt(lambda);
      rx *= s;
      ry *= s;
    }

    const rx2 = rx * rx;
    const ry2 = ry * ry;
    const x1p2 = x1p * x1p;
    const y1p2 = y1p * y1p;
    const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
    const den = rx2 * y1p2 + ry2 * x1p2;
    const factor = den > EPS ? Math.sqrt(num / den) * (largeArc === sweep ? -1 : 1) : 0;

    const cxp = factor * ((rx * y1p) / ry);
    const cyp = factor * (-(ry * x1p) / rx);

    const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
    const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

    const vecAngle = (ux: number, uy: number, vx: number, vy: number) => {
      const sign = ux * vy - uy * vx < 0 ? -1 : 1;
      const dot = ux * vx + uy * vy;
      const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
      return sign * Math.acos(Math.max(-1, Math.min(1, dot / Math.max(EPS, len))));
    };

    const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dTheta = vecAngle(
      (x1p - cxp) / rx,
      (y1p - cyp) / ry,
      (-x1p - cxp) / rx,
      (-y1p - cyp) / ry
    );

    if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
    if (sweep && dTheta < 0) dTheta += 2 * Math.PI;

    const pts: Point2D[] = [];
    for (let s = 1; s <= steps; s++) {
      const t = theta1 + (dTheta * s) / steps;
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      pts.push({
        x: cx + cosPhi * rx * cosT - sinPhi * ry * sinT,
        y: cy + sinPhi * rx * cosT + cosPhi * ry * sinT,
      });
    }
    return pts;
  }

  /**
   * Exact 2D polygon boolean clipping via segment arrangement + winding-number classification.
   */
  private static booleanRings(ringsA: Ring2D[], ringsB: Ring2D[], op: BooleanOpType): Ring2D[] {
    interface RawSeg {
      a: Point2D;
      b: Point2D;
    }

    const segsA: RawSeg[] = [];
    const segsB: RawSeg[] = [];

    for (const r of ringsA) {
      for (let i = 0; i < r.length; i++) {
        segsA.push({ a: r[i], b: r[(i + 1) % r.length] });
      }
    }
    for (const r of ringsB) {
      for (let i = 0; i < r.length; i++) {
        segsB.push({ a: r[i], b: r[(i + 1) % r.length] });
      }
    }

    const allSegs = [...segsA, ...segsB];
    const atomicUndirected = new Map<string, { u: Point2D; v: Point2D }>();

    // Subdivide every segment at all intersection & collinear-overlap points
    for (let i = 0; i < allSegs.length; i++) {
      const s1 = allSegs[i];
      const ts: number[] = [0, 1];

      for (let j = 0; j < allSegs.length; j++) {
        if (i === j) continue;
        const s2 = allSegs[j];
        const hits = this.segmentIntersectionParams(s1.a, s1.b, s2.a, s2.b);
        for (const t of hits) {
          if (t > EPS && t < 1 - EPS) {
            ts.push(t);
          }
        }
      }

      ts.sort((x, y) => x - y);
      const uniqueTs: number[] = [ts[0]];
      for (let k = 1; k < ts.length; k++) {
        if (ts[k] - uniqueTs[uniqueTs.length - 1] > EPS) {
          uniqueTs.push(ts[k]);
        }
      }

      for (let k = 0; k < uniqueTs.length - 1; k++) {
        const t0 = uniqueTs[k];
        const t1 = uniqueTs[k + 1];
        const p0 = {
          x: s1.a.x + (s1.b.x - s1.a.x) * t0,
          y: s1.a.y + (s1.b.y - s1.a.y) * t0,
        };
        const p1 = {
          x: s1.a.x + (s1.b.x - s1.a.x) * t1,
          y: s1.a.y + (s1.b.y - s1.a.y) * t1,
        };

        const k0 = this.pointKey(p0);
        const k1 = this.pointKey(p1);
        if (k0 === k1) continue;

        const edgeKey = k0 < k1 ? `${k0}|${k1}` : `${k1}|${k0}`;
        if (!atomicUndirected.has(edgeKey)) {
          atomicUndirected.set(edgeKey, k0 < k1 ? { u: p0, v: p1 } : { u: p1, v: p0 });
        }
      }
    }

    const evalOp = (inA: boolean, inB: boolean): boolean => {
      switch (op) {
        case 'union':
          return inA || inB;
        case 'subtract':
          return inA && !inB;
        case 'intersect':
          return inA && inB;
        case 'exclude':
          return inA !== inB;
      }
    };

    const directedEdges: DirectedEdge[] = [];

    for (const { u, v } of atomicUndirected.values()) {
      const dx = v.x - u.x;
      const dy = v.y - u.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-5) continue;

      const mx = (u.x + v.x) / 2;
      const my = (u.y + v.y) / 2;
      const nx = -dy / len;
      const ny = dx / len;

      const probe = Math.max(1e-5, Math.min(1e-3, len * 0.05));
      const leftPt = { x: mx + nx * probe, y: my + ny * probe };
      const rightPt = { x: mx - nx * probe, y: my - ny * probe };

      const keepLeft = evalOp(
        this.pointInRings(leftPt, ringsA),
        this.pointInRings(leftPt, ringsB)
      );
      const keepRight = evalOp(
        this.pointInRings(rightPt, ringsA),
        this.pointInRings(rightPt, ringsB)
      );

      if (keepLeft !== keepRight) {
        const from = keepLeft ? u : v;
        const to = keepLeft ? v : u;
        directedEdges.push({
          from,
          to,
          fromKey: this.pointKey(from),
          toKey: this.pointKey(to),
          used: false,
        });
      }
    }

    return this.chainDirectedEdges(directedEdges);
  }

  private static chainDirectedEdges(edges: DirectedEdge[]): Ring2D[] {
    const outgoing = new Map<string, DirectedEdge[]>();
    for (const e of edges) {
      const list = outgoing.get(e.fromKey);
      if (list) list.push(e);
      else outgoing.set(e.fromKey, [e]);
    }

    const rings: Ring2D[] = [];

    for (const startEdge of edges) {
      if (startEdge.used) continue;

      const ring: Ring2D = [];
      let curr: DirectedEdge | undefined = startEdge;
      const startKey = startEdge.fromKey;
      let guard = 0;

      while (curr && !curr.used && guard < edges.length + 2) {
        guard++;
        curr.used = true;
        ring.push(curr.from);

        if (curr.toKey === startKey) {
          break;
        }

        const candidates: typeof edges = (outgoing.get(curr.toKey) || []).filter((e) => !e.used);
        if (candidates.length === 0) {
          break;
        }
        if (candidates.length === 1) {
          curr = candidates[0];
        } else {
          // Pick sharpest right/left turn deterministically to avoid crossing at pinch vertices
          const inAngle = Math.atan2(curr.to.y - curr.from.y, curr.to.x - curr.from.x);
          let best = candidates[0];
          let bestTurn = Infinity;
          for (const cand of candidates) {
            const outAngle = Math.atan2(cand.to.y - cand.from.y, cand.to.x - cand.from.x);
            let turn = outAngle - (inAngle + Math.PI);
            while (turn <= -Math.PI) turn += 2 * Math.PI;
            while (turn > Math.PI) turn -= 2 * Math.PI;
            if (turn < bestTurn) {
              bestTurn = turn;
              best = cand;
            }
          }
          curr = best;
        }
      }

      const cleaned = this.cleanRing(ring);
      if (cleaned.length >= 3 && Math.abs(this.signedArea(cleaned)) > 1e-2) {
        rings.push(cleaned);
      }
    }

    return rings;
  }

  /**
   * Returns all parameter values t in [0, 1] along segment (a1 -> a2) where it
   * intersects or overlaps with segment (b1 -> b2).
   */
  private static segmentIntersectionParams(
    a1: Point2D,
    a2: Point2D,
    b1: Point2D,
    b2: Point2D
  ): number[] {
    const rX = a2.x - a1.x;
    const rY = a2.y - a1.y;
    const sX = b2.x - b1.x;
    const sY = b2.y - b1.y;

    const rxs = rX * sY - rY * sX;
    const qpx = b1.x - a1.x;
    const qpy = b1.y - a1.y;
    const qpxr = qpx * rY - qpy * rX;

    // Collinear case
    if (Math.abs(rxs) < 1e-9 && Math.abs(qpxr) < 1e-6) {
      const rLen2 = rX * rX + rY * rY;
      if (rLen2 < EPS) return [];
      const t0 = ((b1.x - a1.x) * rX + (b1.y - a1.y) * rY) / rLen2;
      const t1 = ((b2.x - a1.x) * rX + (b2.y - a1.y) * rY) / rLen2;
      const hits: number[] = [];
      if (t0 > EPS && t0 < 1 - EPS) hits.push(t0);
      if (t1 > EPS && t1 < 1 - EPS) hits.push(t1);
      return hits;
    }

    if (Math.abs(rxs) < 1e-9) return [];

    const t = (qpx * sY - qpy * sX) / rxs;
    const u = (qpx * rY - qpy * rX) / rxs;

    if (t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS) {
      return [Math.max(0, Math.min(1, t))];
    }
    return [];
  }

  private static pointInRings(pt: Point2D, rings: Ring2D[]): boolean {
    let inside = false;
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i].x;
        const yi = ring[i].y;
        const xj = ring[j].x;
        const yj = ring[j].y;

        const intersect =
          yi > pt.y !== yj > pt.y &&
          pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
      }
    }
    return inside;
  }

  private static pointKey(p: Point2D): string {
    return `${Math.round(p.x * SNAP_SCALE)},${Math.round(p.y * SNAP_SCALE)}`;
  }

  private static cleanRing(ring: Ring2D): Ring2D {
    if (ring.length < 3) return ring;

    // Remove consecutive duplicate points
    const deduped: Ring2D = [];
    for (const p of ring) {
      const prev = deduped[deduped.length - 1];
      if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
        deduped.push(p);
      }
    }
    if (
      deduped.length > 1 &&
      Math.hypot(deduped[0].x - deduped[deduped.length - 1].x, deduped[0].y - deduped[deduped.length - 1].y) <= 1e-4
    ) {
      deduped.pop();
    }
    if (deduped.length < 3) return deduped;

    // Remove collinear middle vertices
    const simplified: Ring2D = [];
    const n = deduped.length;
    for (let i = 0; i < n; i++) {
      const prev = deduped[(i - 1 + n) % n];
      const curr = deduped[i];
      const next = deduped[(i + 1) % n];
      const cross =
        (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);
      if (Math.abs(cross) > 1e-4) {
        simplified.push(curr);
      }
    }
    return simplified;
  }

  private static signedArea(ring: Ring2D): number {
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      area += a.x * b.y - b.x * a.y;
    }
    return area / 2;
  }

  private static ensureCCW(ring: Ring2D): Ring2D {
    return this.signedArea(ring) < 0 ? [...ring].reverse() : ring;
  }

  private static offsetClosedRing(ring: Ring2D, offset: number): Ring2D {
    const n = ring.length;
    if (n < 3) return [];
    const out: Ring2D = [];

    for (let i = 0; i < n; i++) {
      const p0 = ring[(i - 1 + n) % n];
      const p1 = ring[i];
      const p2 = ring[(i + 1) % n];

      const dx1 = p1.x - p0.x;
      const dy1 = p1.y - p0.y;
      const len1 = Math.hypot(dx1, dy1) || 1;
      // Right-hand outward normal for CCW ring in Y-down screen space
      const n1x = dy1 / len1;
      const n1y = -dx1 / len1;

      const dx2 = p2.x - p1.x;
      const dy2 = p2.y - p1.y;
      const len2 = Math.hypot(dx2, dy2) || 1;
      const n2x = dy2 / len2;
      const n2y = -dx2 / len2;

      const bx = n1x + n2x;
      const by = n1y + n2y;
      const bLen2 = bx * bx + by * by;

      if (bLen2 < 1e-6) {
        out.push({ x: p1.x + n1x * offset, y: p1.y + n1y * offset });
      } else {
        const dot = n1x * (bx / Math.sqrt(bLen2)) + n1y * (by / Math.sqrt(bLen2));
        const miterScale = Math.min(4, 1 / Math.max(0.25, dot));
        const bLen = Math.sqrt(bLen2);
        out.push({
          x: p1.x + (bx / bLen) * offset * miterScale,
          y: p1.y + (by / bLen) * offset * miterScale,
        });
      }
    }

    return this.cleanRing(out);
  }

  private static offsetOpenPolyline(poly: Point2D[], halfW: number): Ring2D {
    if (poly.length < 2) return [];
    const leftSide: Point2D[] = [];
    const rightSide: Point2D[] = [];

    for (let i = 0; i < poly.length; i++) {
      let nx = 0;
      let ny = 0;

      if (i === 0) {
        const dx = poly[1].x - poly[0].x;
        const dy = poly[1].y - poly[0].y;
        const len = Math.hypot(dx, dy) || 1;
        nx = -dy / len;
        ny = dx / len;
      } else if (i === poly.length - 1) {
        const dx = poly[i].x - poly[i - 1].x;
        const dy = poly[i].y - poly[i - 1].y;
        const len = Math.hypot(dx, dy) || 1;
        nx = -dy / len;
        ny = dx / len;
      } else {
        const dx1 = poly[i].x - poly[i - 1].x;
        const dy1 = poly[i].y - poly[i - 1].y;
        const len1 = Math.hypot(dx1, dy1) || 1;
        const dx2 = poly[i + 1].x - poly[i].x;
        const dy2 = poly[i + 1].y - poly[i].y;
        const len2 = Math.hypot(dx2, dy2) || 1;
        const n1x = -dy1 / len1;
        const n1y = dx1 / len1;
        const n2x = -dy2 / len2;
        const n2y = dx2 / len2;
        const bx = n1x + n2x;
        const by = n1y + n2y;
        const bLen = Math.hypot(bx, by) || 1;
        const dot = n1x * (bx / bLen) + n1y * (by / bLen);
        const scale = Math.min(4, 1 / Math.max(0.25, dot));
        nx = (bx / bLen) * scale;
        ny = (by / bLen) * scale;
      }

      leftSide.push({ x: poly[i].x + nx * halfW, y: poly[i].y + ny * halfW });
      rightSide.push({ x: poly[i].x - nx * halfW, y: poly[i].y - ny * halfW });
    }

    return [...leftSide, ...rightSide.reverse()];
  }

  private static ringsToPathNode(
    rings: Ring2D[],
    meta: {
      name: string;
      parentId?: string;
      fills: PathNode['fills'];
      strokes: PathNode['strokes'];
      effects: PathNode['effects'];
      opacity: number;
      blendMode?: PathNode['blendMode'];
    }
  ): PathNode | null {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const ring of rings) {
      for (const p of ring) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }

    if (!isFinite(minX) || !isFinite(minY)) return null;

    const fmt = (v: number) => Number(v.toFixed(2));
    const segments: string[] = [];

    for (const ring of rings) {
      if (ring.length < 3) continue;
      const cmds = ring.map((p, idx) => {
        const lx = fmt(p.x - minX);
        const ly = fmt(p.y - minY);
        return `${idx === 0 ? 'M' : 'L'} ${lx} ${ly}`;
      });
      cmds.push('Z');
      segments.push(cmds.join(' '));
    }

    if (segments.length === 0) return null;

    return {
      id: `bool_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: meta.name,
      type: 'path',
      parentId: meta.parentId,
      x: fmt(minX),
      y: fmt(minY),
      width: Math.max(1, fmt(maxX - minX)),
      height: Math.max(1, fmt(maxY - minY)),
      rotation: 0,
      opacity: meta.opacity,
      blendMode: meta.blendMode,
      visible: true,
      locked: false,
      pathData: segments.join(' '),
      isClosed: true,
      fills: meta.fills,
      strokes: meta.strokes,
      effects: meta.effects,
    };
  }
}
