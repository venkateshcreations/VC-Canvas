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
  ComponentSetNode,
  InstanceNode,
  SectionNode,
  SliceNode,
  PrototypeInteraction,
  ToolType,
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

export interface DraftShapePreview {
  tool: 'rectangle' | 'ellipse' | 'polygon' | 'star' | 'line' | 'arrow' | 'frame' | 'section' | 'slice' | 'text';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CornerRadiusHandle {
  corner: 'tl' | 'tr' | 'br' | 'bl';
  index: 0 | 1 | 2 | 3;
  x: number;
  y: number;
  radius: number;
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
  private isPrototypeMode: boolean = false;
  private showOutlines: boolean = false;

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
    isAltPressed: boolean = false,
    inProgressWire: { from: { x: number; y: number }; to: { x: number; y: number } } | null = null,
    isPrototypeMode: boolean = false,
    selectedInteraction: { sourceNodeId: string; interactionId: string } | null = null,
    draftShape: DraftShapePreview | null = null,
    showOutlines: boolean = false,
    showPixelGrid: boolean = false,
    editingPathNodeId: string | null = null,
    activeTool: ToolType = 'select'
  ) {
    this.selectedIds = selectedIds;
    this.hoveredId = hoveredId;
    this.currentZoom = viewport.zoom;
    this.isPrototypeMode = isPrototypeMode;
    this.showOutlines = showOutlines;

    const ctx = this.ctx;
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;

    // Reset transform & clear canvas
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = isDarkTheme ? '#1e1e1e' : '#e5e5e5';
    ctx.fillRect(0, 0, width, height);

    // 1. Render Infinite Grid
    GridRenderer.render(ctx, width, height, viewport, isDarkTheme);

    // 1.1 Render 1px Pixel Grid when zoomed in >= 400%
    if (showPixelGrid && viewport.zoom >= 4) {
      this.renderPixelGrid(ctx, width, height, viewport, isDarkTheme);
    }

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

    this.renderNodeList(ctx, nodesToRender, visibleWorld);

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
      let targetNode = hoveredId ? this.findNodeRecursive(nodes, hoveredId) : null;
      if (!targetNode || selectedIds.includes(targetNode.id)) {
        const parentId = selectedNodes[0].parentId;
        if (parentId) {
          const parentNode = this.findNodeRecursive(nodes, parentId);
          if (parentNode && !selectedIds.includes(parentNode.id)) {
            targetNode = parentNode;
          }
        }
      }
      if (targetNode && !selectedIds.includes(targetNode.id)) {
        this.renderAltDistanceMeasurement(ctx, selectedNodes, targetNode, viewport.zoom);
      }
    }

    // 4.2 Vector Point Edit Mode overlay (anchor points + Bézier handles)
    if (editingPathNodeId) {
      const editingNode = this.findNodeRecursive(nodes, editingPathNodeId);
      if (editingNode && editingNode.type === 'path' && editingNode.visible) {
        this.renderPathEditOverlay(ctx, editingNode as PathNode, viewport.zoom);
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

    // 5.15 Render Figma-style live shape creation preview + dimension badge
    if (draftShape) {
      this.renderDraftShape(ctx, draftShape, viewport.zoom);
    }

    // 5.2 Render Prototype Interaction Connection Noodles (Bézier arrows between elements & frames)
    // ONLY render in Prototype Mode - strictly hidden in Design mode (Figma standard)
    if (this.isPrototypeMode) {
      const allInteractions = PrototypeEngine.getAllInteractions(nodes);
      if (allInteractions.length > 0) {
        const connections: { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction; isSelected?: boolean }[] = [];
        for (const { sourceNode, interaction } of allInteractions) {
          const targetId = interaction.targetNodeId || interaction.targetFrameId;
          if (targetId) {
            const targetNode = this.findNodeRecursive(nodes, targetId);
            if (targetNode) {
              const isSelected =
                (selectedInteraction && selectedInteraction.sourceNodeId === sourceNode.id && selectedInteraction.interactionId === interaction.id) ||
                selectedIds.includes(sourceNode.id) ||
                selectedIds.includes(targetNode.id);
              connections.push({ source: sourceNode, target: targetNode, interaction, isSelected });
            }
          }
        }
        if (connections.length > 0) {
          PrototypeEngine.renderConnectionArrows(ctx, connections, viewport.zoom);
        }
      }

      // 5.3 Render in-progress prototype wire being dragged by user
      if (inProgressWire) {
        PrototypeEngine.renderSingleArrow(ctx, inProgressWire.from, inProgressWire.to, '#0c8ce9', viewport.zoom);
      }
    }

    ctx.restore();

    // 6. Render Screen-space Marquee Box
    if (marquee) {
      this.renderMarquee(ctx, marquee);
    }

    // 7. Render Rulers (Screen space) with active shape/selection span highlight
    if (showRulers) {
      let hHighlight: { start: number; end: number } | null = null;
      let vHighlight: { start: number; end: number } | null = null;

      if (draftShape && (Math.abs(draftShape.width) >= 1 || Math.abs(draftShape.height) >= 1)) {
        hHighlight = {
          start: Math.min(draftShape.x, draftShape.x + draftShape.width),
          end: Math.max(draftShape.x, draftShape.x + draftShape.width),
        };
        vHighlight = {
          start: Math.min(draftShape.y, draftShape.y + draftShape.height),
          end: Math.max(draftShape.y, draftShape.y + draftShape.height),
        };
      } else if (selectedNodes.length > 0) {
        const selBounds = TransformManager.getCollectiveBounds(selectedNodes);
        if (selBounds) {
          hHighlight = { start: selBounds.x, end: selBounds.x + selBounds.width };
          vHighlight = { start: selBounds.y, end: selBounds.y + selBounds.height };
        }
      }

      RulerRenderer.renderHorizontal(ctx, width, viewport, cursorWorldPos.x, isDarkTheme, hHighlight);
      RulerRenderer.renderVertical(ctx, height, viewport, cursorWorldPos.y, isDarkTheme, vHighlight);
      // Top-left ruler intersection square
      ctx.fillStyle = isDarkTheme ? '#2a2a2a' : '#e0e0e0';
      ctx.fillRect(0, 0, RulerRenderer.RULER_THICKNESS, RulerRenderer.RULER_THICKNESS);
      ctx.strokeStyle = isDarkTheme ? '#333333' : '#d8d8d8';
      ctx.strokeRect(0.5, 0.5, RulerRenderer.RULER_THICKNESS, RulerRenderer.RULER_THICKNESS);
    }

    // 8. Render crisp Screen-Space Shape Creation Pointer & Tool Indicator
    const creationPointerTools = new Set<ToolType>([
      'rectangle',
      'ellipse',
      'polygon',
      'star',
      'line',
      'arrow',
      'frame',
      'section',
      'slice',
      'text',
      'pen',
      'pencil',
    ]);
    if (creationPointerTools.has(activeTool)) {
      this.renderCreationPointer(ctx, viewport, cursorWorldPos, activeTool, draftShape);
    }
  }

  private renderCreationPointer(
    ctx: CanvasRenderingContext2D,
    viewport: ViewportTransform,
    cursorWorldPos: { x: number; y: number },
    activeTool: ToolType,
    draftShape: DraftShapePreview | null
  ) {
    const sx = cursorWorldPos.x * viewport.zoom + viewport.panX;
    const sy = cursorWorldPos.y * viewport.zoom + viewport.panY;

    ctx.save();
    // High-contrast crosshair lines (dark outer + crisp white inner)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy);
    ctx.lineTo(sx + 8, sy);
    ctx.moveTo(sx, sy - 8);
    ctx.lineTo(sx, sy + 8);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy);
    ctx.lineTo(sx + 8, sy);
    ctx.moveTo(sx, sy - 8);
    ctx.lineTo(sx, sy + 8);
    ctx.stroke();

    // Small tool badge next to pointer (shape icon + coordinates when idle)
    const badgeX = sx + 12;
    const badgeY = sy + 12;
    const labelMap: Partial<Record<ToolType, string>> = {
      rectangle: '▭',
      ellipse: '◯',
      polygon: '△',
      star: '☆',
      line: '╱',
      arrow: '↗',
      frame: '#',
      section: '⊞',
      slice: '✂',
      text: 'T',
      pen: '✒',
      pencil: '✎',
    };
    const glyph = labelMap[activeTool] || '+';
    const text = draftShape
      ? `${glyph} ${Math.round(Math.abs(draftShape.width))} × ${Math.round(Math.abs(draftShape.height))}  (${Math.round(cursorWorldPos.x)}, ${Math.round(cursorWorldPos.y)})`
      : `${glyph} ${Math.round(cursorWorldPos.x)}, ${Math.round(cursorWorldPos.y)}`;

    ctx.font = '600 10px Inter, sans-serif';
    const textW = ctx.measureText(text).width;
    const padX = 5;
    const bw = textW + padX * 2;
    const bh = 18;

    ctx.fillStyle = 'rgba(17, 19, 26, 0.88)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, bw, bh, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(badgeX, badgeY, bw, bh);
      ctx.strokeRect(badgeX, badgeY, bw, bh);
    }

    ctx.fillStyle = '#e4e4e7';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, badgeX + padX, badgeY + bh / 2);
    ctx.restore();
  }

  /**
   * Render a sibling node list with Figma-accurate non-destructive Layer Masking.
   * A sibling with `isMask: true` clips all subsequent visible siblings until the next `isMask` or end of list.
   */
  private renderNodeList(
    ctx: CanvasRenderingContext2D,
    nodes: SceneNode[],
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    let i = 0;
    while (i < nodes.length) {
      const node = nodes[i];
      if (!node.visible) {
        i++;
        continue;
      }

      if (node.isMask) {
        // Collect all subsequent siblings up to the next mask sibling
        const maskedSiblings: SceneNode[] = [];
        let j = i + 1;
        while (j < nodes.length && !nodes[j].isMask) {
          if (nodes[j].visible) {
            maskedSiblings.push(nodes[j]);
          }
          j++;
        }

        if (maskedSiblings.length > 0 && typeof document !== 'undefined') {
          this.renderMaskedScope(ctx, node, maskedSiblings, visibleWorld);
        } else if (node.maskType === 'alpha' || node.maskType === 'luminance') {
          this.renderNode(ctx, node, visibleWorld);
        }
        i = j;
        continue;
      }

      this.renderNode(ctx, node, visibleWorld);
      i++;
    }
  }

  /**
   * Render a mask node + its masked siblings using offscreen compositing.
   * Supports Vector, Alpha, and Luminance masks across all node types (shapes, text, image, group, frame, component).
   */
  private renderMaskedScope(
    ctx: CanvasRenderingContext2D,
    maskNode: SceneNode,
    maskedSiblings: SceneNode[],
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    const pixelW = this.canvas.width;
    const pixelH = this.canvas.height;
    if (pixelW <= 0 || pixelH <= 0) return;

    const currentTransform = ctx.getTransform();

    const contentCanvas = document.createElement('canvas');
    contentCanvas.width = pixelW;
    contentCanvas.height = pixelH;
    const contentCtx = contentCanvas.getContext('2d');

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = pixelW;
    maskCanvas.height = pixelH;
    const maskCtx = maskCanvas.getContext('2d');

    if (!contentCtx || !maskCtx) {
      // Fallback if 2D context unavailable
      for (const sib of maskedSiblings) {
        this.renderNode(ctx, sib, visibleWorld);
      }
      return;
    }

    // 1. Render masked content onto contentCanvas with identical transform
    contentCtx.setTransform(currentTransform);
    for (const sib of maskedSiblings) {
      this.renderNode(contentCtx, sib, visibleWorld);
    }

    // 2. Render mask silhouette onto maskCanvas
    maskCtx.setTransform(currentTransform);
    const maskType = maskNode.maskType || 'vector';

    if (maskType === 'vector') {
      this.renderVectorMaskSilhouette(maskCtx, maskNode, visibleWorld);
    } else {
      this.renderNode(maskCtx, maskNode, visibleWorld);
      if (maskType === 'luminance') {
        // Convert RGB luminance * alpha into alpha channel
        const imgData = maskCtx.getImageData(0, 0, pixelW, pixelH);
        const data = imgData.data;
        for (let p = 0; p < data.length; p += 4) {
          const a = data[p + 3];
          if (a === 0) continue;
          const lum = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
          data[p + 3] = Math.round((lum / 255) * a);
        }
        maskCtx.putImageData(imgData, 0, 0);
      }
    }

    // 3. Clip contentCanvas by maskCanvas using destination-in
    contentCtx.save();
    contentCtx.setTransform(1, 0, 0, 1, 0, 0);
    contentCtx.globalCompositeOperation = 'destination-in';
    contentCtx.drawImage(maskCanvas, 0, 0);
    contentCtx.restore();

    // 4. Composite masked result onto main canvas in device-pixel space
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(contentCanvas, 0, 0);
    ctx.restore();
  }

  /**
   * Render a node's solid opaque silhouette for Vector Masking (ignores fill opacity).
   */
  private renderVectorMaskSilhouette(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    ctx.save();
    if (node.rotation) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((node.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    // Force solid opaque fill for vector outline clipping
    const solidMaskFill = [{ id: '__mask__', type: 'solid' as const, color: '#000000', opacity: 1, visible: true }];

    if (node.type === 'group' || node.type === 'frame' || node.type === 'component' || node.type === 'instance') {
      if (node.type === 'frame') {
        const frame = node as FrameNode;
        ctx.beginPath();
        const r = frame.cornerRadius;
        if (Array.isArray(r) && typeof ctx.roundRect === 'function') {
          ctx.roundRect(frame.x, frame.y, frame.width, frame.height, r);
        } else if (typeof r === 'number' && r > 0 && typeof ctx.roundRect === 'function') {
          ctx.roundRect(frame.x, frame.y, frame.width, frame.height, r);
        } else {
          ctx.rect(frame.x, frame.y, frame.width, frame.height);
        }
        ctx.fillStyle = '#000000';
        ctx.fill();
      } else if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          if (child.visible) {
            this.renderVectorMaskSilhouette(ctx, child, visibleWorld);
          }
        }
      }
      ctx.restore();
      return;
    }

    if (node.type === 'image') {
      this.renderNode(ctx, { ...node, opacity: 1 }, visibleWorld);
      ctx.restore();
      return;
    }

    const maskedNode: SceneNode = {
      ...node,
      opacity: 1,
      fills: solidMaskFill,
      strokes: [],
      effects: [],
    } as SceneNode;

    this.renderNode(ctx, maskedNode, visibleWorld);
    ctx.restore();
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
    if (!this.showOutlines && node.effects && node.effects.length > 0) {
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
      case 'component-set':
        this.renderComponentSet(ctx, node as ComponentSetNode, visibleWorld);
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
        if (this.showOutlines) {
          this.renderPolygonOutline(ctx, node as PolygonNode);
        } else {
          VectorShapeRenderer.drawPolygon(ctx, node as PolygonNode);
        }
        break;
      case 'star':
        if (this.showOutlines) {
          this.renderStarOutline(ctx, node as StarNode);
        } else {
          VectorShapeRenderer.drawStar(ctx, node as StarNode);
        }
        break;
      case 'arrow':
        if (this.showOutlines) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(node.x + node.width, node.y + node.height);
          this.strokeOutline(ctx, node.id);
        } else {
          VectorShapeRenderer.drawArrow(ctx, node as ArrowNode);
        }
        break;
      case 'line':
        this.renderLine(ctx, node as LineNode);
        break;
      case 'path':
        if (this.showOutlines) {
          this.renderPathOutline(ctx, node as PathNode);
        } else {
          VectorShapeRenderer.drawPath(ctx, node as PathNode);
        }
        break;
      case 'image':
        if (this.showOutlines) {
          ctx.beginPath();
          ctx.rect(node.x, node.y, node.width, node.height);
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(node.x + node.width, node.y + node.height);
          ctx.moveTo(node.x + node.width, node.y);
          ctx.lineTo(node.x, node.y + node.height);
          this.strokeOutline(ctx, node.id);
        } else {
          VectorShapeRenderer.drawImage(ctx, node as ImageNode);
        }
        break;
      case 'text':
        if (this.showOutlines) {
          ctx.beginPath();
          ctx.rect(node.x, node.y, node.width, node.height);
          this.strokeOutline(ctx, node.id);
        } else {
          this.renderText(ctx, node as TextNode);
        }
        break;
      default: {
        const genericNode = node as SceneNode;
        if (this.showOutlines) {
          ctx.beginPath();
          ctx.rect(genericNode.x, genericNode.y, genericNode.width, genericNode.height);
          this.strokeOutline(ctx, genericNode.id);
        } else {
          this.renderGenericNode(ctx, genericNode);
        }
        break;
      }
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

    // 1. Render Frame Title Header above top-left corner (Figma Standard, unless showLabel === false)
    if (node.showLabel !== false) {
      ctx.save();
      const titleFontSize = Math.round(11 / Math.max(0.01, this.currentZoom));
      ctx.font = `500 ${titleFontSize}px Inter, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = isSelected ? '#0c8ce9' : isHovered ? '#ffffff' : '#9ca3af';
      ctx.fillText(node.name || 'Frame', node.x, node.y - Math.round(7 / Math.max(0.01, this.currentZoom)));
      ctx.restore();
    }

    const r = node.cornerRadius;
    const drawFrameRect = () => {
      ctx.beginPath();
      if (Array.isArray(r) && typeof ctx.roundRect === 'function') {
        ctx.roundRect(node.x, node.y, node.width, node.height, r);
      } else if (typeof r === 'number' && r > 0 && typeof ctx.roundRect === 'function') {
        ctx.roundRect(node.x, node.y, node.width, node.height, r);
      } else {
        ctx.rect(node.x, node.y, node.width, node.height);
      }
    };

    if (this.showOutlines) {
      drawFrameRect();
      this.strokeOutline(ctx, node.id);
    } else {
      // 2. Render Frame Background / Fills
      if (node.fills && node.fills.length > 0) {
        if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
    }

    for (const fill of node.fills) {
          if (!fill.visible) continue;
          if (fill.type === 'image' && fill.imageUrl) {
            drawFrameRect();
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
          drawFrameRect();
          ctx.fill();
          ctx.restore();
        }
      } else if (node.backgroundColor && node.backgroundColor !== 'transparent') {
        ctx.fillStyle = node.backgroundColor;
        drawFrameRect();
        ctx.fill();
      } else if (node.isArtboard) {
        // Only Top-level Artboard Frames default to opaque canvas background
        ctx.fillStyle = '#ffffff';
        drawFrameRect();
        ctx.fill();
      }

      // 3. Render Frame Boundary / Stroke (respects cornerRadius)
      if (node.strokes && node.strokes.length > 0) {
        for (const stroke of node.strokes) {
          if (!stroke.visible) continue;
          PaintEffectsEngine.applyStroke(ctx, stroke);
          drawFrameRect();
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = 'rgba(128, 128, 128, 0.2)';
        ctx.lineWidth = 1;
        drawFrameRect();
        ctx.stroke();
      }
    }

    if (node.children && node.children.length > 0) {
      if (node.clipContent) {
        ctx.save();
        drawFrameRect();
        ctx.clip();
      }
      this.renderNodeList(ctx, node.children, visibleWorld);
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

    if (this.showOutlines) {
      ctx.beginPath();
      ctx.rect(node.x, node.y, node.width, node.height);
      this.strokeOutline(ctx, node.id);
    } else {
      // 2. Render Section Body Fill
      if (node.fills && node.fills.length > 0) {
        if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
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
    }

    // 4. Render Children Nodes inside Section
    if (node.children && node.children.length > 0) {
      this.renderNodeList(ctx, node.children, visibleWorld);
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
      this.renderNodeList(ctx, node.children, visibleWorld);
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

    if (this.showOutlines) {
      ctx.beginPath();
      ctx.rect(node.x, node.y, node.width, node.height);
      this.strokeOutline(ctx, node.id);
    } else {
      // 2. Render Component Background / Fills
      if (node.fills && node.fills.length > 0) {
        if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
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
          ctx.fillRect(node.x, node.y, node.width, node.height);
        }
      } else if ((node as any).backgroundColor && (node as any).backgroundColor !== 'transparent') {
        ctx.fillStyle = (node as any).backgroundColor;
        ctx.fillRect(node.x, node.y, node.width, node.height);
      }

      // 3. Subtle component purple boundary
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

    if (node.children && node.children.length > 0) {
      if ((node as any).clipContent) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(node.x, node.y, node.width, node.height);
        ctx.clip();
      }
      this.renderNodeList(ctx, node.children, visibleWorld);
      if ((node as any).clipContent) {
        ctx.restore();
      }
    }
  }

  private renderComponentSet(
    ctx: CanvasRenderingContext2D,
    node: ComponentSetNode,
    visibleWorld: { x: number; y: number; width: number; height: number }
  ) {
    const isSelected = this.selectedIds.includes(node.id);
    const isHovered = this.hoveredId === node.id;
    const zoom = Math.max(0.01, this.currentZoom);

    // 1. Header label with purple ❖ icon (matching Figma user screenshot)
    ctx.save();
    const titleFontSize = Math.round(11 / zoom);
    ctx.font = `600 ${titleFontSize}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = isSelected ? '#a855f7' : isHovered ? '#c084fc' : '#9333ea';
    ctx.fillText(`❖ ${node.name || 'Component Set'}`, node.x, node.y - Math.round(7 / zoom));
    ctx.restore();

    // 2. Subtle background tint for component set container
    ctx.save();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.02)';
    ctx.fillRect(node.x, node.y, node.width, node.height);

    // 3. Purple Dashed Container Border (exact Figma dashed boundary with rounded corners)
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([Math.round(8 / zoom), Math.round(6 / zoom)]);
    ctx.strokeStyle = isSelected ? '#a855f7' : 'rgba(168, 85, 247, 0.8)';
    ctx.lineWidth = Math.max(1.5, Math.round(2 / zoom));
    const containerRadius = Math.round(16 / zoom);
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(node.x, node.y, node.width, node.height, containerRadius);
    } else {
      ctx.rect(node.x, node.y, node.width, node.height);
    }
    ctx.stroke();
    ctx.restore();

    // 3.5 Subtle dashed cyan alignment guide through centers of variants if aligned (matches Figma screenshot)
    if (node.children && node.children.length >= 2) {
      const variants = node.children.filter((c) => c.type === 'component');
      if (variants.length >= 2) {
        const firstCenterX = Math.round(variants[0].x + variants[0].width / 2);
        const allVertAligned = variants.every(
          (v) => Math.abs(Math.round(v.x + v.width / 2) - firstCenterX) <= 2
        );
        if (allVertAligned) {
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([Math.round(3 / zoom), Math.round(3 / zoom)]);
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
          ctx.lineWidth = Math.max(1, Math.round(1 / zoom));
          ctx.moveTo(firstCenterX, node.y);
          ctx.lineTo(firstCenterX, node.y + node.height);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 4. Render variant components inside the set
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (child.visible) {
          this.renderNode(ctx, child, visibleWorld);
        }
      }
    }

    // 5. In-Canvas [+] Add Variant Button floating below selected variant (matching user reference screenshot)
    if (isSelected || (node.children && node.children.some((c) => this.selectedIds.includes(c.id)))) {
      const activeVariant =
        (node.children || []).find((c) => this.selectedIds.includes(c.id)) ||
        (node.children || [])[0];

      if (activeVariant) {
        const btnSize = Math.max(18, Math.round(22 / zoom));
        const btnX = Math.round(activeVariant.x + activeVariant.width / 2 - btnSize / 2);
        const btnY = Math.round(activeVariant.y + activeVariant.height + Math.max(12, 18 / zoom));
        const btnR = Math.max(3, Math.round(5 / zoom));

        ctx.save();
        ctx.beginPath();
        if (typeof (ctx as any).roundRect === 'function') {
          (ctx as any).roundRect(btnX, btnY, btnSize, btnSize, btnR);
        } else {
          ctx.rect(btnX, btnY, btnSize, btnSize);
        }
        ctx.fillStyle = '#9333ea';
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = Math.max(1, 1 / zoom);
        ctx.stroke();

        // Plus icon inside button
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 2 / zoom);
        ctx.lineCap = 'round';
        ctx.beginPath();
        // Horizontal bar
        ctx.moveTo(btnX + btnSize * 0.3, btnY + btnSize * 0.5);
        ctx.lineTo(btnX + btnSize * 0.7, btnY + btnSize * 0.5);
        // Vertical bar
        ctx.moveTo(btnX + btnSize * 0.5, btnY + btnSize * 0.3);
        ctx.lineTo(btnX + btnSize * 0.5, btnY + btnSize * 0.7);
        ctx.stroke();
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
    const r = (node as any).cornerRadius;
    const drawInstancePath = () => {
      ctx.beginPath();
      if (Array.isArray(r) && typeof ctx.roundRect === 'function') {
        ctx.roundRect(node.x, node.y, node.width, node.height, r);
      } else if (typeof r === 'number' && r > 0 && typeof ctx.roundRect === 'function') {
        ctx.roundRect(node.x, node.y, node.width, node.height, r);
      } else {
        ctx.rect(node.x, node.y, node.width, node.height);
      }
    };

    if (this.showOutlines) {
      drawInstancePath();
      this.strokeOutline(ctx, node.id);
    } else {
      if (node.fills && node.fills.length > 0) {
        if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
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
          drawInstancePath();
          ctx.fill();
        }
      } else if ((node as any).backgroundColor && (node as any).backgroundColor !== 'transparent') {
        ctx.fillStyle = (node as any).backgroundColor;
        drawInstancePath();
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
      ctx.lineWidth = 1;
      drawInstancePath();
      ctx.stroke();
    }

    if (node.children && node.children.length > 0) {
      if ((node as any).clipContent) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(node.x, node.y, node.width, node.height);
        ctx.clip();
      }
      this.renderNodeList(ctx, node.children, visibleWorld);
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

    if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
    }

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

  private renderEllipse(ctx: CanvasRenderingContext2D, node: EllipseNode) {
    ctx.beginPath();
    const rx = node.width / 2;
    const ry = node.height / 2;
    const cx = node.x + rx;
    const cy = node.y + ry;
    ctx.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);

    if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
    }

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

  private renderText(ctx: CanvasRenderingContext2D, node: TextNode) {
    PaintEffectsEngine.renderTextNode(ctx, node);
  }

  private renderLine(ctx: CanvasRenderingContext2D, node: LineNode) {
    ctx.beginPath();
    ctx.moveTo(node.x, node.y);
    ctx.lineTo(node.x + node.width, node.y + node.height);

    if (this.showOutlines) {
      this.strokeOutline(ctx, node.id);
      return;
    }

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
    const isPurple = node.type === 'component' || node.type === 'component-set' || node.type === 'instance';
    const themeColor = isPurple ? '#8b5cf6' : '#0d99ff';
    this.drawBoundingBoxAndHandles(ctx, bounds, node.rotation || 0, zoom, themeColor, this.isPrototypeMode);
    if (!this.isPrototypeMode) {
      if (node.type === 'frame' && (node.layoutMode === 'horizontal' || node.layoutMode === 'vertical')) {
        this.renderAutoLayoutSpacing(ctx, node as FrameNode, zoom);
      }
      if ((node.type === 'rectangle' || node.type === 'frame') && node.width >= 24 && node.height >= 24) {
        this.renderCornerRadiusHandles(ctx, node, zoom, themeColor);
      }
    }
    ctx.restore();
  }

  private renderMultiSelection(
    ctx: CanvasRenderingContext2D,
    nodes: SceneNode[],
    zoom: number
  ) {
    ctx.save();
    const allPurple = nodes.length > 0 && nodes.every((n) => n.type === 'component' || n.type === 'component-set');
    const themeColor = allPurple ? '#8b5cf6' : '#0d99ff';
    const outlineColor = allPurple ? 'rgba(139, 92, 246, 0.4)' : 'rgba(13, 153, 255, 0.4)';

    // 1. Draw thin outline around each individual selected node
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1 / zoom;
    for (const node of nodes) {
      ctx.strokeRect(node.x, node.y, node.width, node.height);
    }

    // 2. Compute collective union bounding box
    const collective = TransformManager.getCollectiveBounds(nodes);
    if (collective) {
      this.drawBoundingBoxAndHandles(ctx, collective, 0, zoom, themeColor, this.isPrototypeMode);
    }
    ctx.restore();
  }

  private drawBoundingBoxAndHandles(
    ctx: CanvasRenderingContext2D,
    bounds: BoundingBox,
    rotation: number,
    zoom: number,
    themeColor: string = '#0d99ff',
    isPrototypeMode: boolean = false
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
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = strokeWidth;
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

    if (isPrototypeMode) {
      // In Figma Prototype mode: show subtle connector circular nodes on edge midpoints, NO resize handles
      const edgeNodes = [
        { x: bounds.x + bounds.width, y: bounds.y + bounds.height / 2 },
        { x: bounds.x, y: bounds.y + bounds.height / 2 },
        { x: bounds.x + bounds.width / 2, y: bounds.y },
        { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height },
      ];
      const protoCircleR = Math.max(3.5, 4.5 / zoom);
      for (const pt of edgeNodes) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, protoCircleR, 0, Math.PI * 2);
        ctx.fillStyle = '#0c8ce9';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 1.5 / zoom);
        ctx.stroke();
      }
    } else {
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
      ctx.strokeStyle = themeColor;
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
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 1 / zoom;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(topCenterX, rotY, halfHandle + 1 / zoom, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    }

    // Figma Dimension Badge underneath selection
    this.renderDimensionBadge(
      ctx,
      bounds,
      zoom,
      themeColor,
      `${Math.round(bounds.width)} × ${Math.round(bounds.height)}`
    );

    ctx.restore();
  }

  private renderDimensionBadge(
    ctx: CanvasRenderingContext2D,
    bounds: { x: number; y: number; width: number; height: number },
    zoom: number,
    bgColor: string,
    dimText: string
  ) {
    const fontSize = Math.round(11 / Math.max(0.01, zoom));
    ctx.font = `600 ${fontSize}px Inter, sans-serif`;
    const textMetrics = ctx.measureText(dimText);
    const badgePadX = 7 / zoom;
    const badgePadY = 3.5 / zoom;
    const badgeW = textMetrics.width + badgePadX * 2;
    const badgeH = fontSize + badgePadY * 2;
    const badgeX = bounds.x + bounds.width / 2 - badgeW / 2;
    const badgeY = bounds.y + bounds.height + 8 / zoom;

    ctx.fillStyle = bgColor;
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
  }

  private renderDraftShape(
    ctx: CanvasRenderingContext2D,
    draft: DraftShapePreview,
    zoom: number
  ) {
    const isVectorLine = draft.tool === 'line' || draft.tool === 'arrow';
    const hasSize = isVectorLine
      ? Math.hypot(draft.width, draft.height) >= 1
      : draft.width >= 1 && draft.height >= 1;

    if (!hasSize) return;

    const previewOpacity = 0.88;
    const baseCommon = {
      id: '__draft_preview__',
      name: 'Preview',
      x: draft.x,
      y: draft.y,
      width: draft.width,
      height: draft.height,
      rotation: 0,
      opacity: previewOpacity,
      visible: true,
      locked: false,
      effects: [],
    };

    let previewNode: SceneNode | null = null;
    switch (draft.tool) {
      case 'rectangle':
        previewNode = {
          ...baseCommon,
          type: 'rectangle',
          cornerRadius: 0,
          fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
          strokes: [],
        };
        break;
      case 'ellipse':
        previewNode = {
          ...baseCommon,
          type: 'ellipse',
          fills: [{ id: 'f1', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
          strokes: [],
        };
        break;
      case 'polygon':
        previewNode = {
          ...baseCommon,
          type: 'polygon',
          sides: 3,
          fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
          strokes: [],
        };
        break;
      case 'star':
        previewNode = {
          ...baseCommon,
          type: 'star',
          points: 5,
          innerRadiusRatio: 0.38,
          fills: [{ id: 'f1', type: 'solid', color: '#f59e0b', opacity: 1, visible: true }],
          strokes: [],
        };
        break;
      case 'line':
        previewNode = {
          ...baseCommon,
          type: 'line',
          fills: [],
          strokes: [{ id: 's1', color: '#ffffff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        };
        break;
      case 'arrow':
        previewNode = {
          ...baseCommon,
          type: 'arrow',
          arrowSize: 14,
          fills: [],
          strokes: [{ id: 's1', color: '#0d99ff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        };
        break;
      case 'frame':
        previewNode = {
          ...baseCommon,
          type: 'frame',
          backgroundColor: '#ffffff',
          clipContent: true,
          isArtboard: true,
          children: [],
          fills: [],
          strokes: [],
        };
        break;
      case 'section':
        previewNode = {
          ...baseCommon,
          type: 'section',
          children: [],
          fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 0.08, visible: true }],
          strokes: [],
        };
        break;
      case 'slice':
        previewNode = {
          ...baseCommon,
          type: 'slice',
          fills: [],
          strokes: [],
        };
        break;
      case 'text':
        previewNode = {
          ...baseCommon,
          type: 'text',
          text: 'Text',
          fontSize: 20,
          fontFamily: 'Inter, sans-serif',
          fontWeight: 500,
          textAlign: 'left',
          letterSpacing: 0,
          lineHeight: 28,
          fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 0.7, visible: true }],
          strokes: [],
        };
        break;
    }

    if (previewNode) {
      this.renderNode(ctx, previewNode, {
        x: -Infinity,
        y: -Infinity,
        width: Infinity,
        height: Infinity,
      });
    }

    // Draw Figma blue bounding box + dimension pill
    ctx.save();
    const boxX = isVectorLine ? Math.min(draft.x, draft.x + draft.width) : draft.x;
    const boxY = isVectorLine ? Math.min(draft.y, draft.y + draft.height) : draft.y;
    const boxW = Math.abs(draft.width);
    const boxH = Math.abs(draft.height);

    ctx.strokeStyle = '#0c8ce9';
    ctx.lineWidth = 1.5 / zoom;
    if (isVectorLine) {
      ctx.setLineDash([4 / zoom, 3 / zoom]);
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.setLineDash([]);
      // Endpoint handles
      const r = 3.5 / zoom;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(draft.x, draft.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(draft.x + draft.width, draft.y + draft.height, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeRect(boxX, boxY, boxW, boxH);
    }

    const label = isVectorLine
      ? `${Math.round(Math.hypot(draft.width, draft.height))} px`
      : `${Math.round(boxW)} × ${Math.round(boxH)}`;
    this.renderDimensionBadge(ctx, { x: boxX, y: boxY, width: boxW, height: boxH }, zoom, '#0c8ce9', label);
    ctx.restore();
  }

  private renderSnapGuides(
    ctx: CanvasRenderingContext2D,
    guides: SnapGuide[],
    zoom: number
  ) {
    ctx.save();
    const safeZoom = Math.max(0.01, zoom);
    ctx.strokeStyle = '#ff007f'; // Bright magenta snap line matching Figma / FigCraft
    ctx.lineWidth = 1 / safeZoom;

    for (const g of guides) {
      if (g.kind === 'spacing') {
        ctx.setLineDash([]);
        ctx.beginPath();
        const cap = 4 / safeZoom;
        if (g.type === 'vertical') {
          ctx.moveTo(g.position, g.from);
          ctx.lineTo(g.position, g.to);
          ctx.moveTo(g.position - cap, g.from);
          ctx.lineTo(g.position + cap, g.from);
          ctx.moveTo(g.position - cap, g.to);
          ctx.lineTo(g.position + cap, g.to);
        } else {
          ctx.moveTo(g.from, g.position);
          ctx.lineTo(g.to, g.position);
          ctx.moveTo(g.from, g.position - cap);
          ctx.lineTo(g.from, g.position + cap);
          ctx.moveTo(g.to, g.position - cap);
          ctx.lineTo(g.to, g.position + cap);
        }
        ctx.stroke();

        if (g.label) {
          const midX = g.type === 'vertical' ? g.position : (g.from + g.to) / 2;
          const midY = g.type === 'horizontal' ? g.position : (g.from + g.to) / 2;
          const fontSize = Math.round(10 / safeZoom);
          ctx.font = `600 ${fontSize}px Inter, sans-serif`;
          const textW = ctx.measureText(g.label).width;
          const padX = 4 / safeZoom;
          const padY = 2 / safeZoom;
          const bw = textW + padX * 2;
          const bh = fontSize + padY * 2;
          ctx.fillStyle = '#ff007f';
          if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(midX - bw / 2, midY - bh / 2, bw, bh, 3 / safeZoom);
            ctx.fill();
          } else {
            ctx.fillRect(midX - bw / 2, midY - bh / 2, bw, bh);
          }
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(g.label, midX, midY);
        }
        continue;
      }

      ctx.setLineDash([3 / safeZoom, 3 / safeZoom]);
      ctx.beginPath();
      if (g.type === 'vertical') {
        ctx.moveTo(g.position, g.from);
        ctx.lineTo(g.position, g.to);
      } else {
        ctx.moveTo(g.from, g.position);
        ctx.lineTo(g.to, g.position);
      }
      ctx.stroke();

      if (g.crossPoint) {
        ctx.setLineDash([]);
        const r = 3.5 / safeZoom;
        ctx.beginPath();
        ctx.moveTo(g.crossPoint.x - r, g.crossPoint.y - r);
        ctx.lineTo(g.crossPoint.x + r, g.crossPoint.y + r);
        ctx.moveTo(g.crossPoint.x + r, g.crossPoint.y - r);
        ctx.lineTo(g.crossPoint.x - r, g.crossPoint.y + r);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private containsNodeRecursive(parent: SceneNode, targetId: string): boolean {
    if (!parent.children) return false;
    for (const child of parent.children) {
      if (child.id === targetId) return true;
      if (this.containsNodeRecursive(child, targetId)) return true;
    }
    return false;
  }

  private renderAltDistanceMeasurement(
    ctx: CanvasRenderingContext2D,
    selectedNodes: SceneNode[],
    targetNode: SceneNode,
    zoom: number
  ) {
    const selBounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!selBounds) return;

    const safeZoom = Math.max(0.01, zoom);
    ctx.save();

    // Red highlight on target node
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5 / safeZoom;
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

    const drawBadge = (text: string, x: number, y: number) => {
      const fontSize = Math.round(10 / safeZoom);
      ctx.font = `600 ${fontSize}px Inter, sans-serif`;
      const metrics = ctx.measureText(text);
      const padX = 5 / safeZoom;
      const padY = 2.5 / safeZoom;
      const bw = metrics.width + padX * 2;
      const bh = fontSize + padY * 2;
      const bx = x - bw / 2;
      const by = y - bh / 2;

      ctx.fillStyle = '#f43f5e';
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 3 / safeZoom);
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
      ctx.lineWidth = 1 / safeZoom;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const tick = 4 / safeZoom;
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

    const isParentOrEnclosing =
      selectedNodes.some((n) => n.parentId === targetNode.id || this.containsNodeRecursive(targetNode, n.id)) ||
      (sLeft >= tLeft && sRight <= tRight && sTop >= tTop && sBottom <= tBottom);

    if (isParentOrEnclosing) {
      // Measure from selected child bounds to enclosing parent frame's inner edges
      drawLineWithTicks(tLeft, sMidY, sLeft, sMidY, Math.abs(sLeft - tLeft));
      drawLineWithTicks(sRight, sMidY, tRight, sMidY, Math.abs(tRight - sRight));
      drawLineWithTicks(sMidX, tTop, sMidX, sTop, Math.abs(sTop - tTop));
      drawLineWithTicks(sMidX, sBottom, sMidX, tBottom, Math.abs(tBottom - sBottom));
    } else {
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

  /**
   * Computes world-space positions of the 4 Figma-style corner radius handles for a rectangle or frame.
   */
  public static getCornerRadiusHandles(node: SceneNode, zoom: number): CornerRadiusHandle[] {
    if ((node.type !== 'rectangle' && node.type !== 'frame') || node.width < 24 || node.height < 24) {
      return [];
    }

    const cr = (node as RectangleNode | FrameNode).cornerRadius;
    const radii: [number, number, number, number] = Array.isArray(cr)
      ? [cr[0] ?? 0, cr[1] ?? 0, cr[2] ?? 0, cr[3] ?? 0]
      : typeof cr === 'number'
        ? [cr, cr, cr, cr]
        : [0, 0, 0, 0];

    const maxRadius = Math.min(node.width, node.height) / 2;
    const minInset = Math.min(14 / Math.max(0.01, zoom), Math.min(node.width, node.height) * 0.35);
    const maxOffset = Math.max(minInset, maxRadius * 0.85);
    const offset = (r: number) => Math.min(maxOffset, Math.max(minInset, r));

    const raw: CornerRadiusHandle[] = [
      { corner: 'tl', index: 0, x: node.x + offset(radii[0]), y: node.y + offset(radii[0]), radius: radii[0] },
      { corner: 'tr', index: 1, x: node.x + node.width - offset(radii[1]), y: node.y + offset(radii[1]), radius: radii[1] },
      { corner: 'br', index: 2, x: node.x + node.width - offset(radii[2]), y: node.y + node.height - offset(radii[2]), radius: radii[2] },
      { corner: 'bl', index: 3, x: node.x + offset(radii[3]), y: node.y + node.height - offset(radii[3]), radius: radii[3] },
    ];

    if (!node.rotation) return raw;

    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    const rad = (node.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return raw.map((h) => {
      const dx = h.x - cx;
      const dy = h.y - cy;
      return {
        ...h,
        x: cx + dx * cos - dy * sin,
        y: cy + dx * sin + dy * cos,
      };
    });
  }

  private renderCornerRadiusHandles(
    ctx: CanvasRenderingContext2D,
    node: SceneNode,
    zoom: number,
    themeColor: string
  ) {
    const handles = CanvasEngine.getCornerRadiusHandles(node, zoom);
    if (handles.length === 0) return;

    const r = 3.5 / zoom;
    const innerR = 1.2 / zoom;
    ctx.save();
    for (const h of handles) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 1.5 / zoom;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(h.x, h.y, innerR, 0, Math.PI * 2);
      ctx.fillStyle = themeColor;
      ctx.fill();
    }
    ctx.restore();
  }

  private renderAutoLayoutSpacing(
    ctx: CanvasRenderingContext2D,
    frame: FrameNode,
    zoom: number
  ) {
    const isHoriz = frame.layoutMode === 'horizontal';
    const isVert = frame.layoutMode === 'vertical';
    if (!isHoriz && !isVert) return;

    let pTop = 0;
    let pRight = 0;
    let pBottom = 0;
    let pLeft = 0;
    if (typeof frame.padding === 'number') {
      pTop = pRight = pBottom = pLeft = frame.padding;
    } else if (Array.isArray(frame.padding)) {
      [pTop = 0, pRight = 0, pBottom = 0, pLeft = 0] = frame.padding;
    }

    ctx.save();
    if (frame.rotation) {
      const cx = frame.x + frame.width / 2;
      const cy = frame.y + frame.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((frame.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    const fillBand = 'rgba(236, 72, 153, 0.16)';
    const strokeBand = 'rgba(236, 72, 153, 0.45)';
    const drawBand = (bx: number, by: number, bw: number, bh: number) => {
      if (bw <= 0 || bh <= 0) return;
      ctx.fillStyle = fillBand;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = strokeBand;
      ctx.lineWidth = 1 / zoom;
      ctx.strokeRect(bx, by, bw, bh);
    };

    // Padding highlight bands
    const innerH = Math.max(0, frame.height - pTop - pBottom);
    if (pTop > 0) drawBand(frame.x, frame.y, frame.width, pTop);
    if (pBottom > 0) drawBand(frame.x, frame.y + frame.height - pBottom, frame.width, pBottom);
    if (pLeft > 0 && innerH > 0) drawBand(frame.x, frame.y + pTop, pLeft, innerH);
    if (pRight > 0 && innerH > 0) drawBand(frame.x + frame.width - pRight, frame.y + pTop, pRight, innerH);

    // Gap highlight bands between visible children
    const visibleChildren = (frame.children || []).filter((c) => c.visible);
    if (visibleChildren.length > 1) {
      const sorted = [...visibleChildren].sort((a, b) => (isHoriz ? a.x - b.x : a.y - b.y));
      const innerW = Math.max(0, frame.width - pLeft - pRight);

      for (let i = 0; i < sorted.length - 1; i++) {
        const curr = sorted[i];
        const next = sorted[i + 1];
        if (isHoriz) {
          const gapStart = curr.x + curr.width;
          const gapW = next.x - gapStart;
          if (gapW > 0 && innerH > 0) {
            drawBand(gapStart, frame.y + pTop, gapW, innerH);
          }
        } else {
          const gapStart = curr.y + curr.height;
          const gapH = next.y - gapStart;
          if (gapH > 0 && innerW > 0) {
            drawBand(frame.x + pLeft, gapStart, innerW, gapH);
          }
        }
      }
    }

    ctx.restore();
  }

  private getOutlineColor(nodeId: string): string {
    return this.selectedIds.includes(nodeId) ? '#0c8ce9' : '#94a3b8';
  }

  private strokeOutline(ctx: CanvasRenderingContext2D, nodeId: string): void {
    ctx.strokeStyle = this.getOutlineColor(nodeId);
    ctx.lineWidth = 1 / Math.max(0.01, this.currentZoom);
    ctx.stroke();
  }

  private getPathOffset(node: PathNode): { offsetX: number; offsetY: number } {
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
        offsetX = node.x - minPtX;
        offsetY = node.y - minPtY;
      }
    }
    return { offsetX, offsetY };
  }

  private renderPolygonOutline(ctx: CanvasRenderingContext2D, node: PolygonNode): void {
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
    this.strokeOutline(ctx, node.id);
  }

  private renderStarOutline(ctx: CanvasRenderingContext2D, node: StarNode): void {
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
    this.strokeOutline(ctx, node.id);
  }

  private renderPathOutline(ctx: CanvasRenderingContext2D, node: PathNode): void {
    ctx.save();
    const { offsetX, offsetY } = this.getPathOffset(node);
    ctx.translate(offsetX, offsetY);

    ctx.strokeStyle = this.getOutlineColor(node.id);
    ctx.lineWidth = 1 / Math.max(0.01, this.currentZoom);

    if (typeof Path2D !== 'undefined' && node.pathData) {
      try {
        ctx.stroke(new Path2D(node.pathData));
        ctx.restore();
        return;
      } catch {
        // fallback to points
      }
    }

    if (node.points && node.points.length > 0) {
      ctx.beginPath();
      const pts = node.points;
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        if (prev.handleOut && curr.handleIn) {
          ctx.bezierCurveTo(prev.handleOut.x, prev.handleOut.y, curr.handleIn.x, curr.handleIn.y, curr.x, curr.y);
        } else if (prev.handleOut) {
          ctx.quadraticCurveTo(prev.handleOut.x, prev.handleOut.y, curr.x, curr.y);
        } else if (curr.handleIn) {
          ctx.quadraticCurveTo(curr.handleIn.x, curr.handleIn.y, curr.x, curr.y);
        } else {
          ctx.lineTo(curr.x, curr.y);
        }
      }
      if (node.isClosed) ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderPixelGrid(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    viewport: ViewportTransform,
    isDarkTheme: boolean
  ): void {
    const startX = Math.floor(-viewport.panX / viewport.zoom);
    const endX = Math.ceil((width - viewport.panX) / viewport.zoom);
    const startY = Math.floor(-viewport.panY / viewport.zoom);
    const endY = Math.ceil((height - viewport.panY) / viewport.zoom);

    ctx.save();
    ctx.strokeStyle = isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let wx = startX; wx <= endX; wx++) {
      const sx = Math.round(wx * viewport.zoom + viewport.panX) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    for (let wy = startY; wy <= endY; wy++) {
      const sy = Math.round(wy * viewport.zoom + viewport.panY) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }

    ctx.stroke();
    ctx.restore();
  }

  private renderPathEditOverlay(
    ctx: CanvasRenderingContext2D,
    node: PathNode,
    zoom: number
  ): void {
    if (!node.points || node.points.length === 0) return;
    const z = Math.max(0.01, zoom);
    const { offsetX, offsetY } = this.getPathOffset(node);

    ctx.save();
    if (node.rotation) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((node.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    const anchorHalf = 4 / z;
    const handleRadius = 3.5 / z;

    for (const pt of node.points) {
      const ax = offsetX + pt.x;
      const ay = offsetY + pt.y;

      const drawHandle = (hx: number, hy: number) => {
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = '#0c8ce9';
        ctx.lineWidth = 1 / z;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(hx, hy, handleRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#0c8ce9';
        ctx.lineWidth = 1.5 / z;
        ctx.stroke();
      };

      if (pt.handleIn) {
        drawHandle(offsetX + pt.handleIn.x, offsetY + pt.handleIn.y);
      }
      if (pt.handleOut) {
        drawHandle(offsetX + pt.handleOut.x, offsetY + pt.handleOut.y);
      }

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0c8ce9';
      ctx.lineWidth = 1.5 / z;
      ctx.fillRect(ax - anchorHalf, ay - anchorHalf, anchorHalf * 2, anchorHalf * 2);
      ctx.strokeRect(ax - anchorHalf, ay - anchorHalf, anchorHalf * 2, anchorHalf * 2);
    }

    ctx.restore();
  }
}
