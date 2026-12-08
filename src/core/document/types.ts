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
  | 'path'
  | 'component'
  | 'component-set'
  | 'instance'
  | 'section'
  | 'slice';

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

export type TriggerType =
  | 'click'
  | 'hover'
  | 'while-hover'
  | 'drag'
  | 'mouse-enter'
  | 'mouse-leave'
  | 'while-pressing'
  | 'key-press'
  | 'after-delay';

export type ActionType =
  | 'navigate'
  | 'change-to'
  | 'open-overlay'
  | 'swap-overlay'
  | 'close-overlay'
  | 'scroll-to'
  | 'back'
  | 'open-link'
  | 'set-variable'
  | 'conditional';

export type TransitionType =
  | 'instant'
  | 'dissolve'
  | 'smart-animate'
  | 'move-in'
  | 'move-out'
  | 'slide-in'
  | 'slide-out'
  | 'push';

export type TransitionEasing =
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'gentle'
  | 'quick'
  | 'bouncy'
  | 'slow';

export interface PrototypeInteraction {
  id: string;
  trigger: TriggerType;
  action: ActionType;
  targetNodeId?: string; // target element, screen, or variant
  targetFrameId?: string;
  targetVariantId?: string;
  transition: TransitionType;
  duration: number; // in milliseconds, default 300
  easing: TransitionEasing;
  direction?: 'right' | 'left' | 'up' | 'down';
  delay?: number; // after-delay wait ms (separate from animation duration)
  keyTrigger?: string; // specific key for key-press trigger (e.g. 'Enter', 'Space', 'ArrowRight')
  overlayPosition?:
    | 'center'
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right'
    | 'manual';
  closeOnClickOutside?: boolean;
  overlayBackdropOpacity?: number; // 0 to 1
  preserveScrollPosition?: boolean;
  resetOnLeave?: boolean;
  variableName?: string;
  variableValue?: string | number | boolean;
  offset?: { x: number; y: number };
  url?: string;
}

export interface Constraints {
  horizontal: 'left' | 'center' | 'right' | 'scale' | 'left-right';
  vertical: 'top' | 'center' | 'bottom' | 'scale' | 'top-bottom';
}

export type MaskType = 'vector' | 'alpha' | 'luminance';

export interface ExportPreset {
  id: string;
  format: 'png' | 'jpg' | 'webp' | 'svg' | 'pdf';
  scale: number;
  suffix?: string;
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
  isMask?: boolean;
  maskType?: MaskType;
  exportSettings?: ExportPreset[];
  fills: PaintStyle[];
  strokes: StrokeStyle[];
  effects: EffectStyle[];
  parentId?: string;
  children?: SceneNode[];

  // Prototype Interactions
  interactions?: PrototypeInteraction[];
  scrollBehavior?: 'scrolls' | 'fixed' | 'sticky';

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
  showLabel?: boolean;
  cornerRadius?: number | [number, number, number, number];

  // Auto Layout Properties
  layoutMode?: LayoutMode;
  layoutWrap?: boolean;
  itemSpacing?: number;
  padding?: number | [number, number, number, number]; // [top, right, bottom, left]
  primaryAxisAlign?: PrimaryAxisAlign;
  counterAxisAlign?: CounterAxisAlign;
  overflowScrolling?: 'none' | 'vertical' | 'horizontal' | 'both';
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
  textCase?: 'none' | 'uppercase' | 'lowercase' | 'titlecase';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  paragraphSpacing?: number;
  autoResize?: 'auto-width' | 'auto-height' | 'fixed';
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

export type ComponentPropertyType = 'text' | 'boolean' | 'variant';

export interface ComponentProperty {
  id: string;
  name: string;
  type: ComponentPropertyType;
  defaultValue: string | boolean;
  options?: string[]; // For variant options e.g. ['Primary', 'Secondary', 'Outline']
  nodeTargetId?: string; // Which child node this property binds to
  nodeTargetField?: 'text' | 'visible'; // Which property is bound
}

export interface ComponentVariant {
  id: string;
  name: string;
  properties: Record<string, string>; // e.g. { Variant: 'Primary', State: 'Default' }
  nodeSnapshot: SceneNode; // The node definition for this variant
}

export interface ComponentNode extends BaseNode {
  type: 'component';
  componentId: string;
  componentSetId?: string; // If this component is a variant inside a ComponentSet
  variantProperties?: Record<string, string>; // e.g. { "Property 1": "Default" }
  description?: string;
  properties?: ComponentProperty[];
  variants?: ComponentVariant[];
  currentVariantId?: string;
  children: SceneNode[];
  backgroundColor?: string;
}

export interface ComponentSetNode extends BaseNode {
  type: 'component-set';
  componentSetId: string;
  description?: string;
  properties?: ComponentProperty[]; // e.g. [{ id: 'p1', name: 'Property 1', type: 'variant', defaultValue: 'Default' }]
  children: SceneNode[]; // The variant ComponentNodes belonging to this set
}

export interface InstanceNode extends BaseNode {
  type: 'instance';
  componentId: string; // Reference to master ComponentNode.componentId
  variantProperties?: Record<string, string>;
  propertyValues?: Record<string, string | boolean>;
  overrides?: Record<string, Partial<SceneNode>>;
  children: SceneNode[]; // Resolved from master + overrides
}

export interface SectionNode extends BaseNode {
  type: 'section';
  children: SceneNode[];
  sectionColor?: string;
}

export interface SliceNode extends BaseNode {
  type: 'slice';
  exportFormat?: 'png' | 'jpg' | 'svg' | 'pdf';
  exportScale?: number;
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
  | ImageNode
  | ComponentNode
  | ComponentSetNode
  | InstanceNode
  | SectionNode
  | SliceNode;

export interface ColorToken {
  id: string;
  name: string;
  value: string;
  description?: string;
}

export interface TypographyToken {
  id: string;
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number | string;
  lineHeight: number;
  letterSpacing?: number;
}

export interface SpacingToken {
  id: string;
  name: string;
  value: number;
}

export interface RadiusToken {
  id: string;
  name: string;
  value: number;
}

export interface DesignTokenLibrary {
  colors: ColorToken[];
  typography: TypographyToken[];
  spacing: SpacingToken[];
  radii: RadiusToken[];
}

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
  startingFrameId?: string;
  pages: DocumentPage[];
  metadata: DocumentMetadata;
  designTokens?: DesignTokenLibrary;
}

export type ToolType =
  | 'select'
  | 'scale'
  | 'hand'
  | 'frame'
  | 'section'
  | 'slice'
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
