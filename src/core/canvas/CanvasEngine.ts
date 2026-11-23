import {
  ViewportTransform,
  SceneNode,
  RectangleNode,
  EllipseNode,
  FrameNode,
  GroupNode,
  TextNode,
  LineNode,
  PolygonNode,
  StarNode,
  ArrowNode,
  PathNode,
  ImageNode,
  ComponentNode,
  InstanceNode,
  SectionNode,
  SliceNode,
} from '../document/types';
import { CoordinateTransform } from './CoordinateTransform';
import { GridRenderer } from './GridRenderer';
import { SnapGuide } from './SnappingEngine';
import { TransformManager, BoundingBox } from './TransformManager';
import { RulerRenderer } from './RulerRenderer';
import { VectorShapeRenderer } from './VectorShapeRenderer';
import { PaintEffectsEngine } from './PaintEffectsEngine';
import { PrototypeEngine } from '../prototype/PrototypeEngine';
import { SpatialIndex } from './SpatialIndex';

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
  private spatialIndex: SpatialIndex | null = null;
  private lastNodeCount: number = 0;
  private selectedIds: string[] = [];
  private hoveredId: string | null = null;
  private currentZoom: number = 1;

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
    guides: SnapGuide[] = [],
    showRulers: boolean = true,
    cursorWorldPos: { x: number; y: number } = { x: 0, y: 0 },
    activeDrawingPath: { points: { x: number; y: number }[]; isPencil?: boolean } | null = null,
    isDarkTheme: boolean = true,
    isAltPressed: boolean = false
  ) {
    this.selectedIds = selectedIds;
    this.hoveredId = hoveredId;
    this.currentZoom = viewport.zoom;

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

    // 2. Render Scene Nodes (bottom-to-top with spatial index acceleration for large scenes)
    let nodesToRender = nodes;
    if (nodes.length > 200) {
      if (!this.spatialIndex || this.lastNodeCount !== nodes.length) {
        this.spatialIndex = new SpatialIndex();
        this.spatialIndex.build(nodes);
        this.lastNodeCount = nodes.length;
      }
      nodesToRender = this.spatialIndex.queryVisible({
        minX: visibleWorld.x,
        minY: visibleWorld.y,
        maxX: visibleWorld.x + visibleWorld.width,
        maxY: visibleWorld.y + visibleWorld.height,
      });
    }

    for (const node of nodesToRender) {
      if (!node.visible) continue;
      this.renderNode(ctx, node, visibleWorld);
    }

    // 3. Render Hover Outline (if not selected)
    if (hoveredId && !selectedIds.includes(hoveredId)) {
      const hoveredNode = this.findNodeRecursive(nodes, hoveredId);
      if (hoveredNode && hoveredNode.visible) {
        this.renderHoverHighlight(ctx, hoveredNode, viewport.zoom);
      }
    }

    // 4. Render Selection Bounding Box & Handles
    const selectedNodes = selectedIds
      .map((id) => this.findNodeRecursive(nodes, id))
      .filter((n): n is SceneNode => n !== null && n.visible);

    if (selectedNodes.length === 1) {
      // Single object selection
      this.renderSingleSelection(ctx, selectedNodes[0], viewport.zoom);
    } else if (selectedNodes.length > 1) {
      // Multi-selection: collective bounding box
      this.renderMultiSelection(ctx, selectedNodes, viewport.zoom);
    }

    // 4.1 Figma Alt Distance Measurement Guides
    if (isAltPressed && selectedNodes.length > 0) {
      const targetNode = hoveredId ? this.findNodeRecursive(nodes, hoveredId) : null;
      if (targetNode && !selectedIds.includes(targetNode.id)) {
        this.renderAltDistanceMeasurement(ctx, selectedNodes, targetNode, viewport.zoom);
      }
    }

    // 5. Render Alignment & Snapping Guides (in world coordinates)
    if (guides.length > 0) {
      this.renderSnapGuides(ctx, guides, viewport.zoom);
    }

    // 5.1 Render in-progress pen / pencil path
    if (activeDrawingPath && activeDrawingPath.points.length > 0) {
      this.renderActiveDrawingPath(ctx, activeDrawingPath, viewport.zoom);
    }

    // 5.2 Render Prototype Interaction Connection Noodles (Bézier arrows between frames)
    const allInteractions = PrototypeEngine.getAllInteractions(nodes);
    if (allInteractions.length > 0) {
      const connections: { source: SceneNode; target: FrameNode }[] = [];
      for (const { sourceNode, interaction } of allInteractions) {
        if (interaction.targetFrameId) {
          const targetFrame = this.findNodeRecursive(nodes, interaction.targetFrameId);
          if (targetFrame && targetFrame.type === 'frame') {
            connections.push({ source: sourceNode, target: targetFrame as FrameNode });
          }
        }
      }
      if (connections.length > 0) {
        PrototypeEngine.renderConnectionArrows(ctx, connections);
      }
    }

    ctx.restore();

    // 6. Render Screen-space Marquee Box
    if (marquee) {
      this.renderMarquee(ctx, marquee);
    }

    // 7. Render Rulers (Screen space)
    if (showRulers) {
      RulerRenderer.renderHorizontal(ctx, width, viewport, cursorWorldPos.x, isDarkTheme);
      RulerRenderer.renderVertical(ctx, height, viewport, cursorWorldPos.y, isDarkTheme);
      // Top-left ruler intersection square
      ctx.fillStyle = isDarkTheme ? '#2a2a2a' : '#e0e0e0';
      ctx.fillRect(0, 0, RulerRenderer.RULER_THICKNESS, RulerRenderer.RULER_THICKNESS);
      ctx.strokeStyle = isDarkTheme ? '#333333' : '#d8d8d8';
      ctx.strokeRect(0.5, 0.5, RulerRenderer.RULER_THICKNESS, RulerRenderer.RULER_THICKNESS);
    }
  }

  private findNodeRecursive(nodes: SceneNode[], id: string): SceneNode | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = this.findNodeRecursive(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  private renderNode(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    const nodeBounds = { x: node.x, y: node.y, width: node.width, height: node.height };
    if (!CoordinateTransform.intersects(nodeBounds, visibleWorld)) {
      return;
    }

    ctx.save();
    ctx.globalAlpha = node.opacity ?? 1;

    // Blend mode
    if (node.blendMode) {
      ctx.globalCompositeOperation = PaintEffectsEngine.mapBlendMode(node.blendMode);
    }

    // Drop shadow and layer blur effects
    if (node.effects && node.effects.length > 0) {
      PaintEffectsEngine.applyEffects(ctx, node.effects);
    }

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
      case 'section':
        this.renderSection(ctx, node as SectionNode, visibleWorld);
        break;
      case 'slice':
        this.renderSlice(ctx, node as SliceNode);
        break;
      case 'group':
        this.renderGroup(ctx, node as GroupNode, visibleWorld);
        break;
      case 'component':
        this.renderComponent(ctx, node as ComponentNode, visibleWorld);
        break;
      case 'instance':
        this.renderInstance(ctx, node as InstanceNode, visibleWorld);
        break;
      case 'rectangle':
        this.renderRectangle(ctx, node as RectangleNode);
        break;
      case 'ellipse':
        this.renderEllipse(ctx, node as EllipseNode);
        break;
      case 'polygon':
        VectorShapeRenderer.drawPolygon(ctx, node as PolygonNode);
        break;
      case 'star':
        VectorShapeRenderer.drawStar(ctx, node as StarNode);
        break;
      case 'arrow':
        VectorShapeRenderer.drawArrow(ctx, node as ArrowNode);
        break;
      case 'line':
        this.renderLine(ctx, node as LineNode);
        break;
      case 'path':
        VectorShapeRenderer.drawPath(ctx, node as PathNode);
        break;
      case 'image':
        VectorShapeRenderer.drawImage(ctx, node as ImageNode);
        break;
      case 'text':
        this.renderText(ctx, node as TextNode);
        break;
      default:
        this.renderGenericNode(ctx, node);
        break;
    }

    PaintEffectsEngine.resetEffects(ctx);
    ctx.restore();
  }

  private renderFrame(
    ctx: CanvasRenderingContext2D,
    node: FrameNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    const isSelected = this.selectedIds.includes(node.id);
    const isHovered = this.hoveredId === node.id;

    // 1. Render Frame Title Header above top-left corner (Figma Standard)
    ctx.save();
    const titleFontSize = Math.round(11 / Math.max(0.01, this.currentZoom));
    ctx.font = `500 ${titleFontSize}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = isSelected ? '#0c8ce9' : isHovered ? '#ffffff' : '#9ca3af';
    ctx.fillText(node.name || 'Frame', node.x, node.y - Math.round(7 / Math.max(0.01, this.currentZoom)));
    ctx.restore();

    // 2. Render Frame Background / Fills
    if (node.fills && node.fills.length > 0) {
      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          node.x,
          node.y,
          node.width,
          node.height
        );
        ctx.fillRect(node.x, node.y, node.width, node.height);
      }
    } else {
      ctx.fillStyle = node.backgroundColor || '#ffffff';
      ctx.fillRect(node.x, node.y, node.width, node.height);
    }

    // 3. Render Frame Boundary / Stroke
    if (node.strokes && node.strokes.length > 0) {
      for (const stroke of node.strokes) {
        if (!stroke.visible) continue;
        PaintEffectsEngine.applyStroke(ctx, stroke);
        ctx.strokeRect(node.x, node.y, node.width, node.height);
      }
    } else {
      ctx.strokeStyle = 'rgba(128, 128, 128, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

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

  private renderSection(
    ctx: CanvasRenderingContext2D,
    node: SectionNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    const isSelected = this.selectedIds.includes(node.id);
    const isHovered = this.hoveredId === node.id;
    const zoom = Math.max(0.01, this.currentZoom);

    // 1. Render Section Header Tab Banner (Figma Standard)
    ctx.save();
    const titleFontSize = Math.round(11 / zoom);
    const tabHeight = Math.round(22 / zoom);
    const tabWidth = Math.max(
      60 / zoom,
      (node.name || 'Section').length * titleFontSize * 0.75 + 20 / zoom
    );
    const tabY = node.y - tabHeight;

    ctx.fillStyle = isSelected ? '#0c8ce9' : isHovered ? '#3b82f6' : '#27272a';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(node.x, tabY, tabWidth, tabHeight, [6 / zoom, 6 / zoom, 0, 0]);
      ctx.fill();
    } else {
      ctx.fillRect(node.x, tabY, tabWidth, tabHeight);
    }

    ctx.font = `600 ${titleFontSize}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(node.name || 'Section', node.x + 8 / zoom, tabY + tabHeight / 2);
    ctx.restore();

    // 2. Render Section Body Fill
    if (node.fills && node.fills.length > 0) {
      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          node.x,
          node.y,
          node.width,
          node.height
        );
        ctx.fillRect(node.x, node.y, node.width, node.height);
      }
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(node.x, node.y, node.width, node.height);
    }

    // 3. Render Section Boundary
    if (node.strokes && node.strokes.length > 0) {
      for (const stroke of node.strokes) {
        if (!stroke.visible) continue;
        PaintEffectsEngine.applyStroke(ctx, stroke);
        ctx.strokeRect(node.x, node.y, node.width, node.height);
      }
    } else {
      ctx.strokeStyle = isSelected ? '#0c8ce9' : 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1 / zoom;
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

    // 4. Render Children Nodes inside Section
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (child.visible) {
          this.renderNode(ctx, child, visibleWorld);
        }
      }
    }
  }

  private renderSlice(ctx: CanvasRenderingContext2D, node: SliceNode) {
    const isSelected = this.selectedIds.includes(node.id);
    const zoom = Math.max(0.01, this.currentZoom);

    ctx.save();
    ctx.strokeStyle = isSelected ? '#0c8ce9' : '#00c4b4';
    ctx.lineWidth = 1.5 / zoom;
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    // Slice label badge
    const badgeFontSize = Math.round(10 / zoom);
    ctx.font = `600 ${badgeFontSize}px Inter, sans-serif`;
    ctx.fillStyle = isSelected ? '#0c8ce9' : '#00c4b4';
    ctx.fillText(node.name || 'Slice', node.x + 4 / zoom, node.y + 13 / zoom);
    ctx.restore();
  }

  private renderGroup(
    ctx: CanvasRenderingContext2D,
    node: GroupNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (child.visible) {
          this.renderNode(ctx, child, visibleWorld);
        }
      }
    }
  }

  private renderComponent(
    ctx: CanvasRenderingContext2D,
    node: ComponentNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    // 1. Component Header Label in Figma purple ❖
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = '#a855f7';
    ctx.fillText(`❖ ${node.name}`, node.x, node.y - 6);

    // 2. Render Component Background / Fills
    if (node.fills && node.fills.length > 0) {
      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          node.x,
          node.y,
          node.width,
          node.height
        );
        ctx.fillRect(node.x, node.y, node.width, node.height);
      }
    } else if ((node as any).backgroundColor) {
      ctx.fillStyle = (node as any).backgroundColor;
      ctx.fillRect(node.x, node.y, node.width, node.height);
    }

    // 3. Subtle component purple boundary
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    if (node.children && node.children.length > 0) {
      if ((node as any).clipContent) {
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
      if ((node as any).clipContent) {
        ctx.restore();
      }
    }
  }

  private renderInstance(
    ctx: CanvasRenderingContext2D,
    node: InstanceNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    // 1. Instance Header Label in cyan/purple ◇
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#8b5cf6';
    ctx.fillText(`◇ ${node.name}`, node.x, node.y - 6);

    // 2. Render Instance Background / Fills
    if (node.fills && node.fills.length > 0) {
      for (const fill of node.fills) {
        if (!fill.visible) continue;
        ctx.fillStyle = PaintEffectsEngine.getFillStyle(
          ctx,
          fill,
          node.x,
          node.y,
          node.width,
          node.height
        );
        ctx.fillRect(node.x, node.y, node.width, node.height);
      }
    } else if ((node as any).backgroundColor) {
      ctx.fillStyle = (node as any).backgroundColor;
      ctx.fillRect(node.x, node.y, node.width, node.height);
    }

    ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    if (node.children && node.children.length > 0) {
      if ((node as any).clipContent) {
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
      if ((node as any).clipContent) {
        ctx.restore();
      }
    }
  }

  private renderRectangle(ctx: CanvasRenderingContext2D, node: RectangleNode) {
    ctx.beginPath();
    const r = node.cornerRadius;
    if (Array.isArray(r) && typeof ctx.roundRect === 'function') {
      ctx.roundRect(node.x, node.y, node.width, node.height, r);
    } else if (typeof r === 'number' && r > 0 && typeof ctx.roundRect === 'function') {
      ctx.roundRect(node.x, node.y, node.width, node.height, r);
    } else {
      ctx.rect(node.x, node.y, node.width, node.height);
    }

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      ctx.fillStyle = PaintEffectsEngine.getFillStyle(
        ctx,
        fill,
        node.x,
        node.y,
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

  private renderEllipse(ctx: CanvasRenderingContext2D, node: EllipseNode) {
    ctx.beginPath();
    const rx = node.width / 2;
    const ry = node.height / 2;
    const cx = node.x + rx;
    const cy = node.y + ry;
    ctx.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      ctx.fillStyle = PaintEffectsEngine.getFillStyle(
        ctx,
        fill,
        node.x,
        node.y,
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

  private renderText(ctx: CanvasRenderingContext2D, node: TextNode) {
    PaintEffectsEngine.renderTextNode(ctx, node);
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

  private renderSingleSelection(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    zoom: number
  ) {
    ctx.save();
    const bounds = { x: node.x, y: node.y, width: node.width, height: node.height };
    this.drawBoundingBoxAndHandles(ctx, bounds, node.rotation || 0, zoom);
    ctx.restore();
  }

  private renderMultiSelection(
    ctx: CanvasRenderingContext2D,
    nodes: SceneNode[],
    zoom: number
  ) {
    ctx.save();
    // 1. Draw thin outline around each individual selected node
    ctx.strokeStyle = 'rgba(13, 153, 255, 0.4)';
    ctx.lineWidth = 1 / zoom;
    for (const node of nodes) {
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

    // 2. Compute collective union bounding box
    const collective = TransformManager.getCollectiveBounds(nodes);
    if (collective) {
      this.drawBoundingBoxAndHandles(ctx, collective, 0, zoom);
    }
    ctx.restore();
  }

  private drawBoundingBoxAndHandles(
    ctx: CanvasRenderingContext2D,
    bounds: BoundingBox,
    rotation: number,
    zoom: number
  ) {
    const handleSize = 7 / zoom;
    const halfHandle = handleSize / 2;
    const strokeWidth = 1.5 / zoom;
    const rotOffset = 24 / zoom;

    ctx.save();

    if (rotation) {
      const cx = bounds.x + bounds.width / 2;
      const cy = bounds.y + bounds.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    // Selection box outline
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = strokeWidth;
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

    // 8 transform handles
    const handles = [
      { x: bounds.x, y: bounds.y }, // nw
      { x: bounds.x + bounds.width / 2, y: bounds.y }, // n
      { x: bounds.x + bounds.width, y: bounds.y }, // ne
      { x: bounds.x + bounds.width, y: bounds.y + bounds.height / 2 }, // e
      { x: bounds.x + bounds.width, y: bounds.y + bounds.height }, // se
      { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height }, // s
      { x: bounds.x, y: bounds.y + bounds.height }, // sw
      { x: bounds.x, y: bounds.y + bounds.height / 2 }, // w
    ];

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 1.5 / zoom;

    for (const pt of handles) {
      ctx.fillRect(pt.x - halfHandle, pt.y - halfHandle, handleSize, handleSize);
      ctx.strokeRect(pt.x - halfHandle, pt.y - halfHandle, handleSize, handleSize);
    }

    // Rotation Handle (connecting line + circle above top center)
    const topCenterX = bounds.x + bounds.width / 2;
    const topCenterY = bounds.y;
    const rotY = topCenterY - rotOffset;

    ctx.beginPath();
    ctx.moveTo(topCenterX, topCenterY);
    ctx.lineTo(topCenterX, rotY);
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 1 / zoom;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(topCenterX, rotY, halfHandle + 1 / zoom, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();

    // Figma Dimension Badge underneath selection (matching user screenshot 3)
    const dimText = `${Math.round(bounds.width)} × ${Math.round(bounds.height)}`;
    const fontSize = Math.round(11 / Math.max(0.01, zoom));
    ctx.font = `600 ${fontSize}px Inter, sans-serif`;
    const textMetrics = ctx.measureText(dimText);
    const badgePadX = 7 / zoom;
    const badgePadY = 3.5 / zoom;
    const badgeW = textMetrics.width + badgePadX * 2;
    const badgeH = fontSize + badgePadY * 2;
    const badgeX = bounds.x + bounds.width / 2 - badgeW / 2;
    const badgeY = bounds.y + bounds.height + 8 / zoom;

    ctx.fillStyle = '#0c8ce9';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 4 / zoom);
      ctx.fill();
    } else {
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
    }
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dimText, bounds.x + bounds.width / 2, badgeY + badgeH / 2);

    ctx.restore();
  }

  private renderSnapGuides(
    ctx: CanvasRenderingContext2D,
    guides: SnapGuide[],
    zoom: number
  ) {
    ctx.save();
    ctx.strokeStyle = '#ff007f'; // Bright magenta snap line matching Figma
    ctx.lineWidth = 1 / zoom;
    ctx.setLineDash([3 / zoom, 3 / zoom]);

    for (const g of guides) {
      ctx.beginPath();
      if (g.type === 'vertical') {
        ctx.moveTo(g.position, g.from);
        ctx.lineTo(g.position, g.to);
      } else {
        ctx.moveTo(g.from, g.position);
        ctx.lineTo(g.to, g.position);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderAltDistanceMeasurement(
    ctx: CanvasRenderingContext2D,
    selectedNodes: SceneNode[],
    targetNode: SceneNode,
    zoom: number
  ) {
    const selBounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!selBounds) return;

    ctx.save();

    // Red highlight on target node
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(targetNode.x, targetNode.y, targetNode.width, targetNode.height);

    const sLeft = selBounds.x;
    const sRight = selBounds.x + selBounds.width;
    const sTop = selBounds.y;
    const sBottom = selBounds.y + selBounds.height;
    const sMidX = sLeft + selBounds.width / 2;
    const sMidY = sTop + selBounds.height / 2;

    const tLeft = targetNode.x;
    const tRight = targetNode.x + targetNode.width;
    const tTop = targetNode.y;
    const tBottom = targetNode.y + targetNode.height;
    const tMidX = tLeft + targetNode.width / 2;
    const tMidY = tTop + targetNode.height / 2;

    const drawBadge = (text: string, x: number, y: number) => {
      const fontSize = Math.max(9, Math.min(12, 10 / zoom));
      ctx.font = `600 ${fontSize}px Inter, sans-serif`;
      const metrics = ctx.measureText(text);
      const padX = 5 / zoom;
      const padY = 2.5 / zoom;
      const bw = metrics.width + padX * 2;
      const bh = fontSize + padY * 2;
      const bx = x - bw / 2;
      const by = y - bh / 2;

      ctx.fillStyle = '#f43f5e';
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 3 / zoom);
        ctx.fill();
      } else {
        ctx.fillRect(bx, by, bw, bh);
      }
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
    };

    const drawLineWithTicks = (x1: number, y1: number, x2: number, y2: number, dist: number) => {
      if (dist <= 0) return;
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const tick = 4 / zoom;
      ctx.beginPath();
      if (y1 === y2) {
        ctx.moveTo(x1, y1 - tick);
        ctx.lineTo(x1, y1 + tick);
        ctx.moveTo(x2, y2 - tick);
        ctx.lineTo(x2, y2 + tick);
      } else {
        ctx.moveTo(x1 - tick, y1);
        ctx.lineTo(x1 + tick, y1);
        ctx.moveTo(x2 - tick, y2);
        ctx.lineTo(x2 + tick, y2);
      }
      ctx.stroke();

      drawBadge(`${Math.round(dist)}`, (x1 + x2) / 2, (y1 + y2) / 2);
    };

    if (tLeft >= sRight) {
      const y = Math.max(Math.min(sMidY, tBottom - 5), tTop + 5);
      drawLineWithTicks(sRight, y, tLeft, y, tLeft - sRight);
    } else if (tRight <= sLeft) {
      const y = Math.max(Math.min(sMidY, tBottom - 5), tTop + 5);
      drawLineWithTicks(tRight, y, sLeft, y, sLeft - tRight);
    }

    if (tTop >= sBottom) {
      const x = Math.max(Math.min(sMidX, tRight - 5), tLeft + 5);
      drawLineWithTicks(x, sBottom, x, tTop, tTop - sBottom);
    } else if (tBottom <= sTop) {
      const x = Math.max(Math.min(sMidX, tRight - 5), tLeft + 5);
      drawLineWithTicks(x, tBottom, x, sTop, sTop - tBottom);
    }

    if (sLeft >= tLeft && sRight <= tRight && sTop >= tTop && sBottom <= tBottom) {
      drawLineWithTicks(tLeft, sMidY, sLeft, sMidY, sLeft - tLeft);
      drawLineWithTicks(sRight, sMidY, tRight, sMidY, tRight - sRight);
      drawLineWithTicks(sMidX, tTop, sMidX, sTop, sTop - tTop);
      drawLineWithTicks(sMidX, sBottom, sMidX, tBottom, tBottom - sBottom);
    }

    ctx.restore();
  }

  private renderActiveDrawingPath(
    ctx: CanvasRenderingContext2D,
    drawing: { points: { x: number; y: number }[]; isPencil?: boolean },
    zoom: number
  ) {
    const pts = drawing.points;
    if (pts.length === 0) return;

    ctx.save();
    ctx.strokeStyle = '#0d99ff';
    ctx.lineWidth = 2 / zoom;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);

    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    if (!drawing.isPencil) {
      const dotRadius = 3.5 / zoom;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 1.5 / zoom;

      for (const pt of pts) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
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
