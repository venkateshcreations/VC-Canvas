import React from 'react';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';
import { loadFont } from '../../core/fonts/FontLibrary';
import {
  SceneNode,
  FrameNode,
  RectangleNode,
  PolygonNode,
  StarNode,
  LineNode,
  ArrowNode,
  TextNode,
  ImageNode,
  PathNode,
  PaintStyle,
  TransitionType,
  TransitionEasing,
  PrototypeInteraction,
} from '../../core/document/types';

/**
 * Apply a 0..1 opacity multiplier to a CSS color (hex, rgb, rgba).
 */
export function applyOpacityToColor(color: string, opacity: number = 1): string {
  const clamped = Math.max(0, Math.min(1, opacity));
  if (clamped >= 1 || !color) return color;

  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 1;
    if (hex.length === 3 || hex.length === 4) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
      if (hex.length === 4) {
        a = parseInt(hex[3] + hex[3], 16) / 255;
      }
    } else if (hex.length === 6 || hex.length === 8) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
      if (hex.length === 8) {
        a = parseInt(hex.slice(6, 8), 16) / 255;
      }
    } else {
      return color;
    }
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return color;
    const finalAlpha = Number((a * clamped).toFixed(4));
    return `rgba(${r}, ${g}, ${b}, ${finalAlpha})`;
  }

  const rgbaMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const baseA = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
    const finalAlpha = Number((baseA * clamped).toFixed(4));
    return `rgba(${r}, ${g}, ${b}, ${finalAlpha})`;
  }

  return color;
}

function formatGradientStops(fill: PaintStyle, fallbackStops: { color: string; position: number }[]): string {
  const stops = fill.stops && fill.stops.length > 0 ? fill.stops : fallbackStops;
  const sortedStops = [...stops].sort((a, b) => a.position - b.position);
  const fillOpacity = fill.opacity ?? 1;
  return sortedStops
    .map((stop) => {
      const pct = Math.max(0, Math.min(1, stop.position)) * 100;
      return `${applyOpacityToColor(stop.color, fillOpacity)} ${pct.toFixed(2).replace(/\.00$/, '')}%`;
    })
    .join(', ');
}

/**
 * Compute CSS background styles for any non-vector SceneNode (frames, rectangles, ellipses, instances),
 * supporting layered solid, gradient-linear, gradient-radial, and image fills with fill.opacity.
 */
export function getNodeBackgroundStyle(
  node: SceneNode,
  fallbackBgColor?: string
): React.CSSProperties {
  const bgStyle: React.CSSProperties = {};
  const visibleFills = (node.fills || []).filter((f) => f.visible !== false);

  if (visibleFills.length === 0) {
    if (node.type === 'frame' && (node as FrameNode).backgroundColor) {
      bgStyle.backgroundColor = (node as FrameNode).backgroundColor;
    } else if (fallbackBgColor) {
      bgStyle.backgroundColor = fallbackBgColor;
    }
    return bgStyle;
  }

  if (visibleFills.length === 1 && visibleFills[0].type === 'solid') {
    const f = visibleFills[0];
    if (f.color) {
      bgStyle.backgroundColor = applyOpacityToColor(f.color, f.opacity ?? 1);
    }
    return bgStyle;
  }

  // CSS backgroundImage stacks layers top-to-bottom (index 0 is top-most)
  const topToBottom = [...visibleFills].reverse();
  const bgImages: string[] = [];
  const bgSizes: string[] = [];
  const bgPositions: string[] = [];
  const bgRepeats: string[] = [];
  let hasImage = false;

  for (let idx = 0; idx < topToBottom.length; idx++) {
    const f = topToBottom[idx];
    const isBottomMost = idx === topToBottom.length - 1;
    const fillOpacity = f.opacity ?? 1;

    if (f.type === 'image' && f.imageUrl) {
      hasImage = true;
      bgImages.push(`url("${f.imageUrl}")`);
      bgSizes.push('cover');
      bgPositions.push('center');
      bgRepeats.push('no-repeat');
    } else if (f.type === 'gradient-linear') {
      // PaintEffectsEngine uses Canvas 2D angle (0deg = left->right), CSS 0deg = bottom->top (+90deg offset)
      const cssAngle = (f.angle ?? 180) + 90;
      const stopStr = formatGradientStops(f, [
        { color: '#3b82f6', position: 0 },
        { color: '#8b5cf6', position: 1 },
      ]);
      bgImages.push(`linear-gradient(${cssAngle}deg, ${stopStr})`);
      bgSizes.push('100% 100%');
      bgPositions.push('0 0');
      bgRepeats.push('no-repeat');
    } else if (f.type === 'gradient-radial') {
      const stopStr = formatGradientStops(f, [
        { color: '#ffffff', position: 0 },
        { color: '#3b82f6', position: 1 },
      ]);
      bgImages.push(`radial-gradient(circle at center, ${stopStr})`);
      bgSizes.push('100% 100%');
      bgPositions.push('0 0');
      bgRepeats.push('no-repeat');
    } else if (f.type === 'solid' && f.color) {
      const col = applyOpacityToColor(f.color, fillOpacity);
      if (isBottomMost) {
        bgStyle.backgroundColor = col;
      } else {
        bgImages.push(`linear-gradient(${col}, ${col})`);
        bgSizes.push('100% 100%');
        bgPositions.push('0 0');
        bgRepeats.push('no-repeat');
      }
    }
  }

  if (bgImages.length > 0) {
    bgStyle.backgroundImage = bgImages.join(', ');
    bgStyle.backgroundSize = bgSizes.join(', ');
    bgStyle.backgroundPosition = bgPositions.join(', ');
    bgStyle.backgroundRepeat = bgRepeats.join(', ');
  }
  if (hasImage) {
    bgStyle.overflow = 'hidden';
  }

  return bgStyle;
}

/**
 * Compute CSS clip-path / overflow clipping styles for a mask node.
 */
export function getMaskClipStyle(maskNode: SceneNode): React.CSSProperties {
  const w = Math.max(1, maskNode.width);
  const h = Math.max(1, maskNode.height);
  const base: React.CSSProperties = {
    overflow: 'hidden',
  };

  if (maskNode.type === 'ellipse') {
    base.borderRadius = '50%';
    base.clipPath = 'ellipse(50% 50% at 50% 50%)';
    return base;
  }

  if (maskNode.type === 'rectangle' || maskNode.type === 'frame') {
    const cr = (maskNode as RectangleNode | FrameNode).cornerRadius;
    if (typeof cr === 'number' && cr > 0) {
      base.borderRadius = `${cr}px`;
      base.clipPath = `inset(0 round ${cr}px)`;
    } else if (Array.isArray(cr) && cr.length === 4) {
      const radiusStr = `${cr[0]}px ${cr[1]}px ${cr[2]}px ${cr[3]}px`;
      base.borderRadius = radiusStr;
      base.clipPath = `inset(0 round ${radiusStr})`;
    }
    return base;
  }

  if (maskNode.type === 'polygon') {
    const pts = getPolygonPoints(w, h, (maskNode as PolygonNode).sides || 3);
    const cssPts = pts
      .split(' ')
      .map((pt) => {
        const [px, py] = pt.split(',');
        return `${px}px ${py}px`;
      })
      .join(', ');
    base.clipPath = `polygon(${cssPts})`;
    return base;
  }

  if (maskNode.type === 'star') {
    const pts = getStarPoints(
      w,
      h,
      (maskNode as StarNode).points || 5,
      (maskNode as StarNode).innerRadiusRatio ?? 0.38
    );
    const cssPts = pts
      .split(' ')
      .map((pt) => {
        const [px, py] = pt.split(',');
        return `${px}px ${py}px`;
      })
      .join(', ');
    base.clipPath = `polygon(${cssPts})`;
    return base;
  }

  if (maskNode.type === 'path') {
    const pn = maskNode as PathNode;
    let d = pn.pathData || '';
    if (pn.points && pn.points.length > 0) {
      let minPtX = Infinity;
      let minPtY = Infinity;
      for (const p of pn.points) {
        if (p.x < minPtX) minPtX = p.x;
        if (p.y < minPtY) minPtY = p.y;
      }
      if (minPtX > 5 || minPtY > 5) {
        d = VectorShapeRenderer.translateSvgPath(d, -minPtX, -minPtY);
      }
    }
    if (d) {
      base.clipPath = `path('${d.replace(/'/g, "\\'")}')`;
    }
    return base;
  }

  return base;
}

/**
 * Render a sibling node list with Figma-accurate Layer Masking.
 * A sibling with `isMask: true` clips all subsequent visible siblings until the next `isMask` or end of list.
 */
export function renderNodeListWithMasks(
  nodes: SceneNode[],
  parentPos: { x: number; y: number },
  renderChild: (child: SceneNode, childParentPos: { x: number; y: number }) => React.ReactNode
): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  let i = 0;
  while (i < nodes.length) {
    const node = nodes[i];
    if (!node.visible) {
      i++;
      continue;
    }

    if (node.isMask) {
      const maskedSiblings: SceneNode[] = [];
      let j = i + 1;
      while (j < nodes.length && !nodes[j].isMask) {
        if (nodes[j].visible) {
          maskedSiblings.push(nodes[j]);
        }
        j++;
      }

      if (maskedSiblings.length > 0) {
        const maskRelX = node.x - parentPos.x;
        const maskRelY = node.y - parentPos.y;
        const maskClipStyle = getMaskClipStyle(node);
        elements.push(
          <div
            key={`mask_${node.id}`}
            style={{
              position: 'absolute',
              left: `${maskRelX}px`,
              top: `${maskRelY}px`,
              width: `${node.width}px`,
              height: `${node.height}px`,
              transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
              pointerEvents: 'none',
              ...maskClipStyle,
            }}
          >
            {maskedSiblings.map((sib) => renderChild(sib, { x: node.x, y: node.y }))}
          </div>
        );
      } else if (node.maskType === 'alpha' || node.maskType === 'luminance') {
        elements.push(renderChild(node, parentPos));
      }
      i = j;
      continue;
    }

    elements.push(renderChild(node, parentPos));
    i++;
  }
  return elements;
}

export function getCssEasing(easing?: TransitionEasing | string): string {
  switch (easing) {
    case 'ease-in':
      return 'cubic-bezier(0.4, 0, 1, 1)';
    case 'ease-in-out':
      return 'cubic-bezier(0.4, 0, 0.2, 1)';
    case 'linear':
      return 'linear';
    case 'gentle':
      return 'cubic-bezier(0.25, 0.1, 0.25, 1)';
    case 'quick':
      return 'cubic-bezier(0.2, 0.8, 0.2, 1)';
    case 'bouncy':
      return 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    case 'slow':
      return 'cubic-bezier(0.37, 0, 0.63, 1)';
    case 'ease-out':
    default:
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
  }
}

export function getFrameOverflowStyle(frame: FrameNode): React.CSSProperties {
  const scroll = frame.overflowScrolling;
  if (scroll === 'vertical') {
    return {
      overflowY: 'auto',
      overflowX: frame.clipContent ? 'hidden' : 'visible',
    };
  }
  if (scroll === 'horizontal') {
    return {
      overflowX: 'auto',
      overflowY: frame.clipContent ? 'hidden' : 'visible',
    };
  }
  if (scroll === 'both') {
    return {
      overflow: 'auto',
    };
  }
  return {
    overflow: frame.clipContent ? 'hidden' : 'visible',
  };
}

export function getOverlayLayoutProps(interaction: PrototypeInteraction): {
  backdropStyle: React.CSSProperties;
  containerClass: string;
  contentPositionStyle: React.CSSProperties;
} {
  const opacity = interaction.overlayBackdropOpacity ?? 0.4;
  const pos = interaction.overlayPosition || 'center';
  const backdropStyle: React.CSSProperties = {
    backgroundColor: `rgba(0, 0, 0, ${Math.max(0, Math.min(1, opacity))})`,
  };

  if (pos === 'manual') {
    return {
      backdropStyle,
      containerClass: 'absolute inset-0 z-40',
      contentPositionStyle: {
        position: 'absolute',
        left: `${interaction.offset?.x ?? 0}px`,
        top: `${interaction.offset?.y ?? 0}px`,
      },
    };
  }

  const alignMap: Record<string, string> = {
    center: 'items-center justify-center',
    'top-left': 'items-start justify-start',
    'top-center': 'items-start justify-center',
    'top-right': 'items-start justify-end',
    'bottom-left': 'items-end justify-start',
    'bottom-center': 'items-end justify-center',
    'bottom-right': 'items-end justify-end',
  };

  return {
    backdropStyle,
    containerClass: `absolute inset-0 flex ${alignMap[pos] || 'items-center justify-center'} z-40`,
    contentPositionStyle: {
      position: 'relative',
    },
  };
}

export function getFrameTransitionProps(
  transitioning: boolean,
  transitionType: TransitionType,
  transitionDuration: number,
  transitionEasing: TransitionEasing | string,
  direction: 'right' | 'left' | 'up' | 'down' = 'right'
): {
  keyframesCss: string;
  incomingStyle: React.CSSProperties;
  outgoingStyle: React.CSSProperties;
} {
  const dur = transitionDuration || 300;
  const cssEasing = getCssEasing(transitionEasing);

  const inOffsetMap: Record<string, string> = {
    right: 'translateX(100%)',
    left: 'translateX(-100%)',
    up: 'translateY(-100%)',
    down: 'translateY(100%)',
  };
  const outOffsetMap: Record<string, string> = {
    right: 'translateX(-100%)',
    left: 'translateX(100%)',
    up: 'translateY(100%)',
    down: 'translateY(-100%)',
  };

  const inFrom = inOffsetMap[direction] || 'translateX(100%)';
  const pushOutTo = outOffsetMap[direction] || 'translateX(-100%)';
  const slideOutTo = inOffsetMap[direction] || 'translateX(100%)';

  const keyframesCss = `
    @keyframes protoFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes protoFadeOut {
      from { opacity: 1; }
      to { opacity: 0; }
    }
    @keyframes protoSlideIn {
      from { transform: ${inFrom}; }
      to { transform: translate(0, 0); }
    }
    @keyframes protoSlideOut {
      from { transform: translate(0, 0); }
      to { transform: ${slideOutTo}; }
    }
    @keyframes protoPushOut {
      from { transform: translate(0, 0); }
      to { transform: ${pushOutTo}; }
    }
  `;

  if (!transitioning || transitionType === 'instant') {
    return {
      keyframesCss,
      incomingStyle: { zIndex: 2 },
      outgoingStyle: { zIndex: 1 },
    };
  }

  if (transitionType === 'dissolve') {
    return {
      keyframesCss,
      incomingStyle: {
        zIndex: 2,
        animation: `protoFadeIn ${dur}ms ${cssEasing} forwards`,
      },
      outgoingStyle: {
        zIndex: 1,
        animation: `protoFadeOut ${dur}ms ${cssEasing} forwards`,
      },
    };
  }

  if (transitionType === 'slide-in' || transitionType === 'move-in') {
    return {
      keyframesCss,
      incomingStyle: {
        zIndex: 2,
        animation: `protoSlideIn ${dur}ms ${cssEasing} forwards`,
      },
      outgoingStyle: { zIndex: 1 },
    };
  }

  if (transitionType === 'slide-out' || transitionType === 'move-out') {
    return {
      keyframesCss,
      incomingStyle: { zIndex: 1 },
      outgoingStyle: {
        zIndex: 2,
        animation: `protoSlideOut ${dur}ms ${cssEasing} forwards`,
      },
    };
  }

  if (transitionType === 'push') {
    return {
      keyframesCss,
      incomingStyle: {
        zIndex: 2,
        animation: `protoSlideIn ${dur}ms ${cssEasing} forwards`,
      },
      outgoingStyle: {
        zIndex: 1,
        animation: `protoPushOut ${dur}ms ${cssEasing} forwards`,
      },
    };
  }

  // smart-animate fallback for frame-to-frame
  return {
    keyframesCss,
    incomingStyle: {
      zIndex: 2,
      animation: `protoFadeIn ${dur}ms ${cssEasing} forwards`,
    },
    outgoingStyle: {
      zIndex: 1,
      animation: `protoFadeOut ${dur}ms ${cssEasing} forwards`,
    },
  };
}

export function getPolygonPoints(width: number, height: number, sides = 3): string {
  const s = Math.max(3, sides);
  const rx = width / 2;
  const ry = height / 2;
  const cx = rx;
  const cy = ry;
  const pts: string[] = [];
  for (let i = 0; i < s; i++) {
    const angle = (i * 2 * Math.PI) / s - Math.PI / 2;
    const px = cx + rx * Math.cos(angle);
    const py = cy + ry * Math.sin(angle);
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return pts.join(' ');
}

export function getStarPoints(
  width: number,
  height: number,
  points = 5,
  innerRatio = 0.38
): string {
  const p = Math.max(3, points);
  const ratio = Math.max(0.1, Math.min(0.9, innerRatio));
  const rx = width / 2;
  const ry = height / 2;
  const innerRx = rx * ratio;
  const innerRy = ry * ratio;
  const cx = rx;
  const cy = ry;
  const total = p * 2;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const isOuter = i % 2 === 0;
    const currentRx = isOuter ? rx : innerRx;
    const currentRy = isOuter ? ry : innerRy;
    const angle = (i * Math.PI) / p - Math.PI / 2;
    const px = cx + currentRx * Math.cos(angle);
    const py = cy + currentRy * Math.sin(angle);
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return pts.join(' ');
}

interface PrototypeNodeRendererProps {
  node: SceneNode;
  parentPos?: { x: number; y: number };
  onClick?: (node: SceneNode, e: React.MouseEvent) => void;
  onMouseEnter?: (node: SceneNode, e: React.MouseEvent) => void;
  onMouseLeave?: (node: SceneNode, e: React.MouseEvent) => void;
  onMouseDown?: (node: SceneNode, e: React.MouseEvent) => void;
  onMouseUp?: (node: SceneNode, e: React.MouseEvent) => void;
  isInteractive?: boolean;
  showHints?: boolean;
  transitionType?: TransitionType;
  transitionDuration?: number;
  transitionEasing?: TransitionEasing | string;
  variables?: Record<string, string | number | boolean>;
}

export const PrototypeNodeRenderer: React.FC<PrototypeNodeRendererProps> = ({
  node,
  parentPos = { x: 0, y: 0 },
  onClick,
  onMouseEnter,
  onMouseLeave,
  onMouseDown,
  onMouseUp,
  isInteractive = false,
  showHints = false,
  transitionType = 'smart-animate',
  transitionDuration = 300,
  transitionEasing = 'ease-out',
  variables,
}) => {
  if (!node.visible) return null;

  const relX = node.x - parentPos.x;
  const relY = node.y - parentPos.y;

  const isVector = ['path', 'polygon', 'star', 'line', 'arrow'].includes(node.type);

  const animDuration = transitionDuration ?? 300;
  const cssEasing = getCssEasing(transitionEasing);

  const transitionCss =
    transitionType === 'instant'
      ? 'none'
      : `left ${animDuration}ms ${cssEasing}, top ${animDuration}ms ${cssEasing}, width ${animDuration}ms ${cssEasing}, height ${animDuration}ms ${cssEasing}, background-color ${animDuration}ms ${cssEasing}, border-color ${animDuration}ms ${cssEasing}, border-radius ${animDuration}ms ${cssEasing}, opacity ${animDuration}ms ${cssEasing}, transform ${animDuration}ms ${cssEasing}, box-shadow ${animDuration}ms ${cssEasing}, filter ${animDuration}ms ${cssEasing}, color ${animDuration}ms ${cssEasing}`;

  const svgTransitionCss =
    transitionType === 'instant'
      ? undefined
      : `fill ${animDuration}ms ${cssEasing}, stroke ${animDuration}ms ${cssEasing}, stroke-width ${animDuration}ms ${cssEasing}, opacity ${animDuration}ms ${cssEasing}, transform ${animDuration}ms ${cssEasing}`;

  const scrollPosition: React.CSSProperties['position'] =
    node.scrollBehavior === 'sticky'
      ? 'sticky'
      : node.scrollBehavior === 'fixed'
      ? 'fixed'
      : 'absolute';

  const style: React.CSSProperties = {
    position: scrollPosition,
    left: `${relX}px`,
    top: `${relY}px`,
    width: `${node.width}px`,
    height: `${node.height}px`,
    opacity: node.opacity ?? 1,
    transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
    cursor: isInteractive ? 'pointer' : 'default',
    pointerEvents: 'auto',
    boxSizing: 'border-box',
    transition: transitionCss,
    zIndex: node.scrollBehavior === 'fixed' ? 30 : node.scrollBehavior === 'sticky' ? 20 : undefined,
  };

  // Background and borders for non-vector elements (rectangles, frames, cards, buttons)
  if (!isVector && node.type !== 'text' && node.type !== 'group') {
    Object.assign(style, getNodeBackgroundStyle(node));
  }

  const isWrappedStandaloneContainer =
    (node.type === 'instance' || node.type === 'component') &&
    (node.fills?.length ?? 0) === 0 &&
    Boolean(node.children?.some((c) => c.id?.endsWith('_inner')));

  // Stroke border for non-vector elements
  if (!isVector && !isWrappedStandaloneContainer && node.strokes && node.strokes.length > 0) {
    const primaryStroke = node.strokes.find((s) => s.visible !== false);
    if (primaryStroke) {
      const strokeCol = applyOpacityToColor(primaryStroke.color, primaryStroke.opacity ?? 1);
      style.border = `${primaryStroke.width}px ${primaryStroke.style || 'solid'} ${strokeCol}`;
    }
  }

  // Corner radius (support number or 4-tuple [tl, tr, br, bl])
  if (node.type === 'ellipse') {
    style.borderRadius = '50%';
  } else if ('cornerRadius' in node && (node as any).cornerRadius !== undefined) {
    const cr = (node as any).cornerRadius;
    if (typeof cr === 'number') {
      style.borderRadius = `${cr}px`;
    } else if (Array.isArray(cr) && cr.length === 4) {
      style.borderRadius = `${cr[0]}px ${cr[1]}px ${cr[2]}px ${cr[3]}px`;
    }
  } else if (node.type === 'frame' && (node as FrameNode).cornerRadius !== undefined) {
    const cr = (node as FrameNode).cornerRadius;
    if (typeof cr === 'number') {
      style.borderRadius = `${cr}px`;
    } else if (Array.isArray(cr) && cr.length === 4) {
      style.borderRadius = `${cr[0]}px ${cr[1]}px ${cr[2]}px ${cr[3]}px`;
    }
  }

  // Overflow scrolling & clip content for nested frames
  if (node.type === 'frame') {
    Object.assign(style, getFrameOverflowStyle(node as FrameNode));
  }

  // Effects (Drop shadow, inner shadow, layer blur, background blur)
  if (node.effects && node.effects.length > 0) {
    const shadows = node.effects
      .filter((e) => e.visible !== false && (e.type === 'drop-shadow' || e.type === 'inner-shadow'))
      .map(
        (e) =>
          `${e.type === 'inner-shadow' ? 'inset ' : ''}${e.x || 0}px ${e.y || 4}px ${e.blur || 8}px ${e.spread || 0}px ${e.color || 'rgba(0,0,0,0.3)'}`
      )
      .join(', ');
    if (shadows) style.boxShadow = shadows;

    const layerBlur = node.effects.find((e) => e.visible !== false && e.type === 'layer-blur');
    if (layerBlur) {
      style.filter = `blur(${layerBlur.blur || 8}px)`;
    }

    const bgBlur = node.effects.find((e) => e.visible !== false && e.type === 'background-blur');
    if (bgBlur) {
      style.backdropFilter = `blur(${bgBlur.blur || 8}px)`;
      style.WebkitBackdropFilter = `blur(${bgBlur.blur || 8}px)`;
    }
  }

  // Primary fill & stroke for vector shapes
  const vectorFillObj = node.fills?.find((f) => f.visible !== false);
  const vectorGradId =
    vectorFillObj && (vectorFillObj.type === 'gradient-linear' || vectorFillObj.type === 'gradient-radial')
      ? `proto_grad_${node.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      : null;
  const vectorFill = vectorGradId
    ? `url(#${vectorGradId})`
    : vectorFillObj?.color
    ? applyOpacityToColor(vectorFillObj.color, vectorFillObj.opacity ?? 1)
    : 'none';
  const vectorStroke = node.strokes?.find((s) => s.visible !== false);
  const strokeColor = vectorStroke
    ? applyOpacityToColor(vectorStroke.color, vectorStroke.opacity ?? 1)
    : 'none';
  const strokeWidth = vectorStroke ? vectorStroke.width : 0;
  const strokeDash =
    vectorStroke?.style === 'dashed'
      ? '6,6'
      : vectorStroke?.style === 'dotted'
      ? '2,2'
      : undefined;

  const renderVectorGradientDef = () => {
    if (!vectorGradId || !vectorFillObj) return null;
    const fillOpacity = vectorFillObj.opacity ?? 1;
    const rawStops =
      vectorFillObj.stops && vectorFillObj.stops.length > 0
        ? vectorFillObj.stops
        : vectorFillObj.type === 'gradient-radial'
        ? [
            { color: '#ffffff', position: 0 },
            { color: '#3b82f6', position: 1 },
          ]
        : [
            { color: '#3b82f6', position: 0 },
            { color: '#8b5cf6', position: 1 },
          ];
    const sortedStops = [...rawStops].sort((a, b) => a.position - b.position);

    if (vectorFillObj.type === 'gradient-radial') {
      return (
        <defs>
          <radialGradient id={vectorGradId} cx="50%" cy="50%" r="50%">
            {sortedStops.map((s, idx) => (
              <stop
                key={idx}
                offset={`${Math.max(0, Math.min(1, s.position)) * 100}%`}
                stopColor={s.color}
                stopOpacity={fillOpacity}
              />
            ))}
          </radialGradient>
        </defs>
      );
    }

    const rad = ((vectorFillObj.angle ?? 180) * Math.PI) / 180;
    const x1 = `${(50 - 50 * Math.cos(rad)).toFixed(2)}%`;
    const y1 = `${(50 - 50 * Math.sin(rad)).toFixed(2)}%`;
    const x2 = `${(50 + 50 * Math.cos(rad)).toFixed(2)}%`;
    const y2 = `${(50 + 50 * Math.sin(rad)).toFixed(2)}%`;

    return (
      <defs>
        <linearGradient id={vectorGradId} x1={x1} y1={y1} x2={x2} y2={y2}>
          {sortedStops.map((s, idx) => (
            <stop
              key={idx}
              offset={`${Math.max(0, Math.min(1, s.position)) * 100}%`}
              stopColor={s.color}
              stopOpacity={fillOpacity}
            />
          ))}
        </linearGradient>
      </defs>
    );
  };

  return (
    <div
      key={node.id}
      id={`proto-node-${node.id}`}
      style={style}
      onClick={(e) => onClick && onClick(node, e)}
      onMouseEnter={(e) => onMouseEnter && onMouseEnter(node, e)}
      onMouseLeave={(e) => onMouseLeave && onMouseLeave(node, e)}
      onMouseDown={(e) => onMouseDown && onMouseDown(node, e)}
      onMouseUp={(e) => onMouseUp && onMouseUp(node, e)}
      title={isInteractive ? `Interactive: ${node.name}` : undefined}
      className={`${showHints && isInteractive ? 'ring-2 ring-blue-500/80 ring-offset-1 ring-offset-black/30' : ''} ${
        isInteractive ? 'hover:brightness-110 active:scale-[0.985] select-none' : ''
      }`}
    >
      {/* 1. Text Node */}
      {node.type === 'text' && (() => {
        const tn = node as TextNode;
        if (tn.fontFamily) loadFont(tn.fontFamily);
        const fontSize = tn.fontSize || 14;
        const cssLineHeight =
          !tn.lineHeight || tn.lineHeight <= 0
            ? '1.35'
            : tn.lineHeight <= 3
            ? `${tn.lineHeight}`
            : `${tn.lineHeight}px`;

        const rawText = (tn.text || '').replace(/\{\{([^}]+)\}\}/g, (match, varKey) => {
          const trimmed = String(varKey).trim();
          return variables && trimmed in variables ? String(variables[trimmed]) : match;
        });
        const formattedText =
          tn.textCase === 'uppercase'
            ? rawText.toUpperCase()
            : tn.textCase === 'lowercase'
            ? rawText.toLowerCase()
            : tn.textCase === 'titlecase'
            ? rawText.replace(/\b\w/g, (c) => c.toUpperCase())
            : rawText;

        const textFill = node.fills?.find((f) => f.visible !== false);
        const textColor = textFill?.color
          ? applyOpacityToColor(textFill.color, textFill.opacity ?? 1)
          : '#ffffff';
        const isAutoWidth = tn.autoResize === 'auto-width';

        return (
          <div
            style={{
              width: '100%',
              minHeight: '100%',
              color: textColor,
              fontSize: `${fontSize}px`,
              fontFamily: tn.fontFamily || 'Inter, sans-serif',
              fontWeight: tn.fontWeight || 400,
              textAlign: tn.textAlign || 'left',
              lineHeight: cssLineHeight,
              letterSpacing: tn.letterSpacing ? `${tn.letterSpacing}px` : undefined,
              textDecoration: tn.textDecoration || 'none',
              display: 'flex',
              flexDirection: 'column',
              justifyContent:
                tn.verticalAlign === 'middle'
                  ? 'center'
                  : tn.verticalAlign === 'bottom'
                  ? 'flex-end'
                  : 'flex-start',
              alignItems: isAutoWidth
                ? tn.textAlign === 'center'
                  ? 'center'
                  : tn.textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start'
                : 'stretch',
              userSelect: 'none',
              whiteSpace: isAutoWidth ? 'pre' : 'pre-wrap',
              overflowWrap: isAutoWidth ? 'normal' : 'break-word',
              wordBreak: 'normal',
              overflow: 'visible',
              transition:
                transitionType === 'instant'
                  ? 'none'
                  : `color ${animDuration}ms ${cssEasing}, opacity ${animDuration}ms ${cssEasing}`,
            }}
          >
            {formattedText}
          </div>
        );
      })()}

      {/* 2. Image Node */}
      {node.type === 'image' && (node as ImageNode).src && (
        <img
          src={(node as ImageNode).src}
          alt={node.name}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      )}

      {/* 3. Path / Pencil Drawing / Pen Vector Shape */}
      {node.type === 'path' && (() => {
        const pn = node as PathNode;
        let d = pn.pathData || '';
        if (pn.points && pn.points.length > 0) {
          let minPtX = Infinity;
          let minPtY = Infinity;
          for (const p of pn.points) {
            if (p.x < minPtX) minPtX = p.x;
            if (p.y < minPtY) minPtY = p.y;
          }
          if (minPtX > 5 || minPtY > 5) {
            d = VectorShapeRenderer.translateSvgPath(d, -minPtX, -minPtY);
          }
        }
        if (!d) return null;

        return (
          <svg
            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
            style={{
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
              position: 'absolute',
              inset: 0,
            }}
          >
            {renderVectorGradientDef()}
            <path
              d={d}
              fill={vectorFill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={strokeDash}
              style={{ transition: svgTransitionCss }}
            />
          </svg>
        );
      })()}

      {/* 4. Polygon (e.g. Triangle, Pentagon, Hexagon) */}
      {node.type === 'polygon' && (
        <svg
          viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
          style={{
            width: '100%',
            height: '100%',
            overflow: 'visible',
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
          }}
        >
          {renderVectorGradientDef()}
          <polygon
            points={getPolygonPoints(
              node.width,
              node.height,
              (node as PolygonNode).sides || 3
            )}
            fill={vectorFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            strokeDasharray={strokeDash}
            style={{ transition: svgTransitionCss }}
          />
        </svg>
      )}

      {/* 5. Star Shape */}
      {node.type === 'star' && (
        <svg
          viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
          style={{
            width: '100%',
            height: '100%',
            overflow: 'visible',
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
          }}
        >
          {renderVectorGradientDef()}
          <polygon
            points={getStarPoints(
              node.width,
              node.height,
              (node as StarNode).points || 5,
              (node as StarNode).innerRadiusRatio ?? 0.38
            )}
            fill={vectorFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            strokeDasharray={strokeDash}
            style={{ transition: svgTransitionCss }}
          />
        </svg>
      )}

      {/* 6. Line */}
      {node.type === 'line' && (
        <svg
          viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
          style={{
            width: '100%',
            height: '100%',
            overflow: 'visible',
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
          }}
        >
          <line
            x1="0"
            y1="0"
            x2={node.width}
            y2={node.height}
            stroke={strokeColor !== 'none' ? strokeColor : '#ffffff'}
            strokeWidth={strokeWidth || 1}
            strokeLinecap="round"
            strokeDasharray={strokeDash}
            style={{ transition: svgTransitionCss }}
          />
        </svg>
      )}

      {/* 7. Arrow */}
      {node.type === 'arrow' && (() => {
        const arrowSize = (node as ArrowNode).arrowSize || 14;
        const dx = node.width;
        const dy = node.height;
        const angle = Math.atan2(dy, dx);
        const p1x = dx - arrowSize * Math.cos(angle - Math.PI / 6);
        const p1y = dy - arrowSize * Math.sin(angle - Math.PI / 6);
        const p2x = dx - arrowSize * Math.cos(angle + Math.PI / 6);
        const p2y = dy - arrowSize * Math.sin(angle + Math.PI / 6);
        const col = strokeColor !== 'none' ? strokeColor : '#ffffff';
        return (
          <svg
            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
            style={{
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
              position: 'absolute',
              inset: 0,
            }}
          >
            <line
              x1="0"
              y1="0"
              x2={dx}
              y2={dy}
              stroke={col}
              strokeWidth={strokeWidth || 2}
              strokeLinecap="round"
              style={{ transition: svgTransitionCss }}
            />
            <polygon
              points={`${dx},${dy} ${p1x.toFixed(2)},${p1y.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}`}
              fill={col}
              stroke={col}
              style={{ transition: svgTransitionCss }}
            />
          </svg>
        );
      })()}

      {/* Children elements (frames, groups, components) */}
      {node.children &&
        renderNodeListWithMasks(node.children, { x: node.x, y: node.y }, (child, childParentPos) => (
          <PrototypeNodeRenderer
            key={child.id}
            node={child}
            parentPos={childParentPos}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            isInteractive={Boolean(isInteractive || (child.interactions && child.interactions.length > 0) || child.type === 'instance')}
            showHints={showHints}
            transitionType={transitionType}
            transitionDuration={transitionDuration}
            transitionEasing={transitionEasing}
            variables={variables}
          />
        ))}
    </div>
  );
};
