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
  color?: string; // hex or rgba
  opacity: number; // 0 to 1
  visible: boolean;
  stops?: ColorStop[];
  angle?: number; // degrees for linear gradients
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
  visible: boolean;
  locked: boolean;
  fills: PaintStyle[];
  strokes: StrokeStyle[];
  effects: EffectStyle[];
  parentId?: string;
  children?: SceneNode[];
}

export interface RectangleNode extends BaseNode {
  type: 'rectangle';
  cornerRadius: number | [number, number, number, number];
}

export interface EllipseNode extends BaseNode {
  type: 'ellipse';
}

export interface FrameNode extends BaseNode {
  type: 'frame';
  backgroundColor: string;
  clipContent: boolean;
  children: SceneNode[];
  isArtboard?: boolean;
}

export interface GroupNode extends BaseNode {
  type: 'group';
  children: SceneNode[];
}

export interface LineNode extends BaseNode {
  type: 'line' | 'arrow';
  endArrow?: boolean;
  startArrow?: boolean;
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
}

export interface PathNode extends BaseNode {
  type: 'path';
  pathData: string; // SVG path d-string
}

export type SceneNode =
  | RectangleNode
  | EllipseNode
  | FrameNode
  | GroupNode
  | LineNode
  | TextNode
  | PathNode;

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
