import { ViewportTransform, SceneNode, RectangleNode, EllipseNode, FrameNode, TextNode, LineNode } from '../document/types';
import { CoordinateTransform } from './CoordinateTransform';
import { GridRenderer } from './GridRenderer';

export interface MarqueeSelection {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export class CanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not obtain 2D canvas context');
    this.ctx = context;
  }

  public resize(width: number, height: number) {
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }

  public render(
    viewport: ViewportTransform,
    nodes: SceneNode[],
    selectedIds: string[],
    hoveredId: string | null,
    marquee: MarqueeSelection | null,
    isDarkTheme: boolean
  ) {
    const ctx = this.ctx;
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;

    // Reset transform & clear canvas
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = isDarkTheme ? '#1e1e1e' : '#e5e5e5';
    ctx.fillRect(0, 0, width, height);

    // 1. Render Infinite Grid
    GridRenderer.render(ctx, width, height, viewport, isDarkTheme);

    // Visible viewport in world space for culling
    const visibleWorld = {
      x: -viewport.panX / viewport.zoom,
      y: -viewport.panY / viewport.zoom,
      width: width / viewport.zoom,
      height: height / viewport.zoom,
    };

    // Apply viewport camera transform
    ctx.save();
    ctx.translate(viewport.panX, viewport.panY);
    ctx.scale(viewport.zoom, viewport.zoom);

    // 2. Render Scene Nodes (bottom-to-top)
    for (const node of nodes) {
      if (!node.visible) continue;
      this.renderNode(ctx, node, visibleWorld);
    }

    // 3. Render Hover Outline (if not selected)
    if (hoveredId && !selectedIds.includes(hoveredId)) {
      const hoveredNode = nodes.find(n => n.id === hoveredId);
      if (hoveredNode && hoveredNode.visible) {
        this.renderHoverHighlight(ctx, hoveredNode, viewport.zoom);
      }
    }

    // 4. Render Selection Bounding Box & Handles
    for (const selectedId of selectedIds) {
      const node = nodes.find(n => n.id === selectedId);
      if (node && node.visible) {
        this.renderSelectionBounds(ctx, node, viewport.zoom);
      }
    }

    ctx.restore();

    // 5. Render Screen-space Marquee Box
    if (marquee) {
      this.renderMarquee(ctx, marquee);
    }
  }

  private renderNode(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    // Viewport culling
    const nodeBounds = { x: node.x, y: node.y, width: node.width, height: node.height };
    if (!CoordinateTransform.intersects(nodeBounds, visibleWorld)) {
      return;
    }

    ctx.save();
    ctx.globalAlpha = node.opacity ?? 1;

    // Rotation transform around node center
    if (node.rotation) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((node.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    switch (node.type) {
      case 'frame':
        this.renderFrame(ctx, node as FrameNode, visibleWorld);
        break;
      case 'rectangle':
        this.renderRectangle(ctx, node as RectangleNode);
        break;
      case 'ellipse':
        this.renderEllipse(ctx, node as EllipseNode);
        break;
      case 'text':
        this.renderText(ctx, node as TextNode);
        break;
      case 'line':
      case 'arrow':
        this.renderLine(ctx, node as LineNode);
        break;
      default:
        this.renderGenericNode(ctx, node);
        break;
    }

    ctx.restore();
  }

  private renderFrame(
    ctx: CanvasRenderingContext2D,
    node: FrameNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    // Frame background
    ctx.fillStyle = node.backgroundColor || '#ffffff';
    ctx.fillRect(node.x, node.y, node.width, node.height);

    // Frame label on top
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#888888';
    ctx.fillText(node.name, node.x, node.y - 6);

    // Stroke
    ctx.strokeStyle = 'rgba(128, 128, 128, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    // Children
    if (node.children && node.children.length > 0) {
      if (node.clipContent) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(node.x, node.y, node.width, node.height);
        ctx.clip();
      }
      for (const child of node.children) {
        if (child.visible) {
          this.renderNode(ctx, child, visibleWorld);
        }
      }
      if (node.clipContent) {
        ctx.restore();
      }
    }
  }

  private renderRectangle(ctx: CanvasRenderingContext2D, node: RectangleNode) {
    ctx.beginPath();
    const r = typeof node.cornerRadius === 'number' ? node.cornerRadius : 0;
    if (r > 0 && typeof ctx.roundRect === 'function') {
      ctx.roundRect(node.x, node.y, node.width, node.height, r);
    } else {
      ctx.rect(node.x, node.y, node.width, node.height);
    }

    // Apply fills
    for (const fill of node.fills) {
      if (!fill.visible) continue;
      ctx.fillStyle = fill.color || '#3b82f6';
      ctx.fill();
    }

    // Apply strokes
    for (const stroke of node.strokes) {
      if (!stroke.visible) continue;
      ctx.strokeStyle = stroke.color || '#000000';
      ctx.lineWidth = stroke.width || 1;
      ctx.stroke();
    }
  }

  private renderEllipse(ctx: CanvasRenderingContext2D, node: EllipseNode) {
    ctx.beginPath();
    const rx = node.width / 2;
    const ry = node.height / 2;
    const cx = node.x + rx;
    const cy = node.y + ry;
    ctx.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      ctx.fillStyle = fill.color || '#3b82f6';
      ctx.fill();
    }

    for (const stroke of node.strokes) {
      if (!stroke.visible) continue;
      ctx.strokeStyle = stroke.color || '#000000';
      ctx.lineWidth = stroke.width || 1;
      ctx.stroke();
    }
  }

  private renderText(ctx: CanvasRenderingContext2D, node: TextNode) {
    const fontSize = node.fontSize || 16;
    const fontFamily = node.fontFamily || 'Inter, sans-serif';
    const fontWeight = node.fontWeight || 400;

    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const align = node.textAlign === 'justify' ? 'left' : (node.textAlign || 'left');
    ctx.textAlign = align as CanvasTextAlign;
    ctx.textBaseline = 'top';

    const fill = node.fills.find(f => f.visible);
    ctx.fillStyle = fill ? (fill.color || '#ffffff') : '#ffffff';

    let renderX = node.x;
    if (node.textAlign === 'center') renderX = node.x + node.width / 2;
    else if (node.textAlign === 'right') renderX = node.x + node.width;

    ctx.fillText(node.text, renderX, node.y);
  }

  private renderLine(ctx: CanvasRenderingContext2D, node: LineNode) {
    ctx.beginPath();
    ctx.moveTo(node.x, node.y);
    ctx.lineTo(node.x + node.width, node.y + node.height);

    const stroke = node.strokes.find(s => s.visible);
    ctx.strokeStyle = stroke ? stroke.color : '#ffffff';
    ctx.lineWidth = stroke ? stroke.width : 2;
    ctx.stroke();
  }

  private renderGenericNode(ctx: CanvasRenderingContext2D, node: SceneNode) {
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(node.x, node.y, node.width, node.height);
  }

  private renderHoverHighlight(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    zoom: number
  ) {
    ctx.save();
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 1 / zoom;
    ctx.strokeRect(node.x, node.y, node.width, node.height);
    ctx.restore();
  }

  private renderSelectionBounds(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    zoom: number
  ) {
    ctx.save();
    const handleSize = 7 / zoom;
    const halfHandle = handleSize / 2;
    const strokeWidth = 1.5 / zoom;

    // Selection box outline
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = strokeWidth;
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    // 8 transform handles
    const corners = [
      { x: node.x, y: node.y }, // Top-left
      { x: node.x + node.width / 2, y: node.y }, // Top-center
      { x: node.x + node.width, y: node.y }, // Top-right
      { x: node.x + node.width, y: node.y + node.height / 2 }, // Right-center
      { x: node.x + node.width, y: node.y + node.height }, // Bottom-right
      { x: node.x + node.width / 2, y: node.y + node.height }, // Bottom-center
      { x: node.x, y: node.y + node.height }, // Bottom-left
      { x: node.x, y: node.y + node.height / 2 }, // Left-center
    ];

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 1.5 / zoom;

    for (const pt of corners) {
      ctx.fillRect(pt.x - halfHandle, pt.y - halfHandle, handleSize, handleSize);
      ctx.strokeRect(pt.x - halfHandle, pt.y - halfHandle, handleSize, handleSize);
    }

    ctx.restore();
  }

  private renderMarquee(ctx: CanvasRenderingContext2D, marquee: MarqueeSelection) {
    const x = Math.min(marquee.startX, marquee.currentX);
    const y = Math.min(marquee.startY, marquee.currentY);
    const w = Math.abs(marquee.currentX - marquee.startX);
    const h = Math.abs(marquee.currentY - marquee.startY);

    ctx.save();
    ctx.fillStyle = 'rgba(13, 153, 255, 0.15)';
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}
