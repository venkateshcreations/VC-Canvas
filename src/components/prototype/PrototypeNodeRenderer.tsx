import React from 'react';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';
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
} from '../../core/document/types';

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
}) => {
  if (!node.visible) return null;

  const relX = node.x - parentPos.x;
  const relY = node.y - parentPos.y;

  const isVector = ['path', 'polygon', 'star', 'line', 'arrow'].includes(node.type);

  const style: React.CSSProperties = {
    position: 'absolute',
    left: `${relX}px`,
    top: `${relY}px`,
    width: `${node.width}px`,
    height: `${node.height}px`,
    opacity: node.opacity ?? 1,
    transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
    cursor: isInteractive ? 'pointer' : 'default',
    pointerEvents: 'auto',
    boxSizing: 'border-box',
    transition: 'filter 120ms ease, transform 120ms ease, background-color 120ms ease',
  };

  // Background and borders for non-vector elements (rectangles, frames, cards, buttons)
  if (!isVector && node.type !== 'text' && node.type !== 'group') {
    if (node.fills && node.fills.length > 0) {
      const primaryFill = node.fills.find((f) => f.visible !== false);
      if (primaryFill?.color) {
        style.backgroundColor = primaryFill.color;
      }
    } else if (node.type === 'frame' && (node as FrameNode).backgroundColor) {
      style.backgroundColor = (node as FrameNode).backgroundColor;
    }
  }

  // Stroke border for non-vector elements
  if (!isVector && node.strokes && node.strokes.length > 0) {
    const primaryStroke = node.strokes.find((s) => s.visible !== false);
    if (primaryStroke) {
      style.border = `${primaryStroke.width}px ${primaryStroke.style || 'solid'} ${primaryStroke.color}`;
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

  // Clip content for frames
  if (node.type === 'frame' && (node as FrameNode).clipContent) {
    style.overflow = 'hidden';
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
  const vectorFill = node.fills?.find((f) => f.visible !== false)?.color || 'none';
  const vectorStroke = node.strokes?.find((s) => s.visible !== false);
  const strokeColor = vectorStroke?.color || 'none';
  const strokeWidth = vectorStroke ? vectorStroke.width : 0;
  const strokeDash =
    vectorStroke?.style === 'dashed'
      ? '6,6'
      : vectorStroke?.style === 'dotted'
      ? '2,2'
      : undefined;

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
        isInteractive ? 'hover:brightness-110 active:scale-[0.985] transition-all select-none' : ''
      }`}
    >
      {/* 1. Text Node */}
      {node.type === 'text' && (() => {
        const tn = node as TextNode;
        const fontSize = tn.fontSize || 14;
        const cssLineHeight =
          !tn.lineHeight || tn.lineHeight <= 0
            ? '1.35'
            : tn.lineHeight <= 3
            ? `${tn.lineHeight}`
            : `${tn.lineHeight}px`;

        return (
          <div
            style={{
              width: '100%',
              minHeight: '100%',
              color: node.fills?.find((f) => f.visible !== false)?.color || '#ffffff',
              fontSize: `${fontSize}px`,
              fontFamily: tn.fontFamily || 'Inter, sans-serif',
              fontWeight: tn.fontWeight || 400,
              textAlign: tn.textAlign || 'left',
              lineHeight: cssLineHeight,
              letterSpacing: tn.letterSpacing ? `${tn.letterSpacing}px` : undefined,
              textDecoration: tn.textDecoration || 'none',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent:
                tn.textAlign === 'center'
                  ? 'center'
                  : tn.textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start',
              userSelect: 'none',
              whiteSpace: tn.text?.includes('\n') ? 'pre-wrap' : 'nowrap',
              wordBreak: 'normal',
              overflow: 'visible',
            }}
          >
            {tn.text || ''}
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
            <path
              d={d}
              fill={vectorFill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={strokeDash}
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
            />
            <polygon
              points={`${dx},${dy} ${p1x.toFixed(2)},${p1y.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}`}
              fill={col}
              stroke={col}
            />
          </svg>
        );
      })()}

      {/* Children elements (frames, groups, components) */}
      {node.children &&
        node.children.map((child) => (
          <PrototypeNodeRenderer
            key={child.id}
            node={child}
            parentPos={{ x: node.x, y: node.y }}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            isInteractive={Boolean(isInteractive || (child.interactions && child.interactions.length > 0))}
            showHints={showHints}
          />
        ))}
    </div>
  );
};
