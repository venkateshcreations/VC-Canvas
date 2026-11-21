export type SceneNodeType =
  | 'frame'
  | 'group'
  | 'rectangle'
  | 'ellipse'
  | 'polygon'
  | 'star'
  | 'line'
  | 'arrow'
  | 'text'
  | 'image'
  | 'path';

export interface ColorStop {
  color: string;
  position: number; // 0 to 1
}

export type PaintType = 'solid' | 'gradient-linear' | 'gradient-radial' | 'image';

export interface PaintStyle {
  id: string;
  type: PaintType;
  color?: string; // hex or rgba for solid
  opacity: number; // 0 to 1
  visible: boolean;
  stops?: ColorStop[]; // for linear and radial gradients
  angle?: number; // degrees for linear gradients (default: 180)
  imageUrl?: string;
}

export interface StrokeStyle {
  id: string;
  color: string;
  width: number;
  align: 'inside' | 'center' | 'outside';
  style: 'solid' | 'dashed' | 'dotted';
  opacity: number;
  visible: boolean;
}

export interface EffectStyle {
  id: string;
  type: 'drop-shadow' | 'inner-shadow' | 'layer-blur' | 'background-blur';
  color?: string;
  x?: number;
  y?: number;
  blur: number;
  spread?: number;
  visible: boolean;
}

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion';

export type LayoutMode = 'none' | 'horizontal' | 'vertical';
export type PrimaryAxisAlign = 'start' | 'center' | 'end' | 'space-between';
export type CounterAxisAlign = 'start' | 'center' | 'end';
export type SizingMode = 'fixed' | 'hug' | 'fill';

export interface Constraints {
  horizontal: 'left' | 'center' | 'right' | 'scale' | 'left-right';
  vertical: 'top' | 'center' | 'bottom' | 'scale' | 'top-bottom';
}

export interface BaseNode {
  id: string;
  name: string;
  type: SceneNodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // Degrees
  opacity: number; // 0 to 1
  blendMode?: BlendMode;
  visible: boolean;
  locked: boolean;
  fills: PaintStyle[];
  strokes: StrokeStyle[];
  effects: EffectStyle[];
  parentId?: string;
  children?: SceneNode[];

  // Responsive Constraints & Sizing
  constraints?: Constraints;
  layoutSizingHorizontal?: SizingMode;
  layoutSizingVertical?: SizingMode;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
}

export interface RectangleNode extends BaseNode {
  type: 'rectangle';
  cornerRadius: number | [number, number, number, number];
}

export interface EllipseNode extends BaseNode {
  type: 'ellipse';
}

export interface PolygonNode extends BaseNode {
  type: 'polygon';
  sides: number; // Default: 3 (triangle)
}

export interface StarNode extends BaseNode {
  type: 'star';
  points: number; // Default: 5
  innerRadiusRatio: number; // 0 to 1, default 0.38
}

export interface FrameNode extends BaseNode {
  type: 'frame';
  backgroundColor: string;
  clipContent: boolean;
  children: SceneNode[];
  isArtboard?: boolean;

  // Auto Layout Properties
  layoutMode?: LayoutMode;
  layoutWrap?: boolean;
  itemSpacing?: number;
  padding?: number | [number, number, number, number]; // [top, right, bottom, left]
  primaryAxisAlign?: PrimaryAxisAlign;
  counterAxisAlign?: CounterAxisAlign;
}

export interface GroupNode extends BaseNode {
  type: 'group';
  children: SceneNode[];
}

export interface LineNode extends BaseNode {
  type: 'line';
  arrowStart?: boolean;
  arrowEnd?: boolean;
}

export interface ArrowNode extends BaseNode {
  type: 'arrow';
  arrowSize?: number;
}

export interface TextNode extends BaseNode {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: number | string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  letterSpacing: number;
  lineHeight: number;
  textDecoration?: 'none' | 'underline' | 'line-through';
}

export interface VectorPoint {
  x: number;
  y: number;
  handleIn?: { x: number; y: number };
  handleOut?: { x: number; y: number };
}

export interface PathNode extends BaseNode {
  type: 'path';
  pathData: string; // SVG path d-string
  points?: VectorPoint[];
  isClosed?: boolean;
}

export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageNode extends BaseNode {
  type: 'image';
  src: string; // Base64 data URL
  naturalWidth?: number;
  naturalHeight?: number;
  crop?: ImageCrop;
  maskNodeId?: string;
}

export type SceneNode =
  | RectangleNode
  | EllipseNode
  | PolygonNode
  | StarNode
  | FrameNode
  | GroupNode
  | LineNode
  | ArrowNode
  | TextNode
  | PathNode
  | ImageNode;

export interface DocumentPage {
  id: string;
  name: string;
  nodes: SceneNode[];
  backgroundColor: string;
}

export interface DocumentMetadata {
  author?: string;
  description?: string;
  canvasforgeVersion: string;
}

export interface CanvasForgeDocument {
  version: '1.0.0';
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  activePageId: string;
  pages: DocumentPage[];
  metadata: DocumentMetadata;
}

export type ToolType =
  | 'select'
  | 'hand'
  | 'frame'
  | 'rectangle'
  | 'ellipse'
  | 'polygon'
  | 'star'
  | 'line'
  | 'arrow'
  | 'pen'
  | 'pencil'
  | 'text'
  | 'image';

export interface ViewportTransform {
  panX: number;
  panY: number;
  zoom: number; // 1 = 100%
}
