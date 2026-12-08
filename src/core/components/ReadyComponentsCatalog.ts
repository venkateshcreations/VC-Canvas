import {
  FrameNode,
  SceneNode,
  RectangleNode,
  EllipseNode,
  TextNode,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
  LayoutMode,
  PrimaryAxisAlign,
  CounterAxisAlign,
  SizingMode,
} from '../document/types';
import { AutoLayoutEngine } from '../layout/AutoLayoutEngine';

export type ReadyComponentCategoryId =
  | 'buttons'
  | 'headers'
  | 'sidebars'
  | 'toasters'
  | 'inputs'
  | 'cards'
  | 'modals'
  | 'tables'
  | 'badges'
  | 'navigation';

export interface ReadyComponentItem {
  id: string;
  categoryId: ReadyComponentCategoryId;
  name: string;
  description: string;
  width: number;
  height: number;
  layoutMode: 'horizontal' | 'vertical';
  tags: string[];
  createNode: (x: number, y: number) => FrameNode;
}

export interface ReadyComponentCategory {
  id: ReadyComponentCategoryId;
  name: string;
  shortName: string;
  description: string;
  accentColor: string;
  components: ReadyComponentItem[];
}

// ---------------------------------------------------------------------------
// Internal ID & Node Builders
// ---------------------------------------------------------------------------

let _seq = 0;

function uid(prefix: string): string {
  _seq = (_seq + 1) % 1000000;
  return `${prefix}_${Date.now()}_${_seq}_${Math.random().toString(36).slice(2, 6)}`;
}

function solidFill(color: string, opacity = 1): PaintStyle {
  return { id: uid('fill'), type: 'solid', color, opacity, visible: true };
}

function solidStroke(color: string, width = 1, opacity = 1): StrokeStyle {
  return {
    id: uid('stroke'),
    color,
    width,
    align: 'inside',
    style: 'solid',
    opacity,
    visible: true,
  };
}

function dropShadow(
  color = 'rgba(0, 0, 0, 0.24)',
  y = 8,
  blur = 24,
  spread = -4
): EffectStyle {
  return {
    id: uid('fx'),
    type: 'drop-shadow',
    color,
    x: 0,
    y,
    blur,
    spread,
    visible: true,
  };
}

interface FrameOpts {
  name: string;
  x?: number;
  y?: number;
  width: number;
  height: number;
  bg?: string;
  cornerRadius?: number | [number, number, number, number];
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  clipContent?: boolean;
  shadow?: boolean | { color?: string; y?: number; blur?: number; spread?: number };
  layoutMode?: LayoutMode;
  padding?: number | [number, number, number, number];
  itemSpacing?: number;
  primaryAxisAlign?: PrimaryAxisAlign;
  counterAxisAlign?: CounterAxisAlign;
  layoutSizingHorizontal?: SizingMode;
  layoutSizingVertical?: SizingMode;
  layoutWrap?: boolean;
  children?: SceneNode[];
}

function makeFrame(opts: FrameOpts): FrameNode {
  const bg = opts.bg ?? 'transparent';
  const effects: EffectStyle[] = [];
  if (opts.shadow) {
    if (typeof opts.shadow === 'object') {
      effects.push(
        dropShadow(opts.shadow.color, opts.shadow.y, opts.shadow.blur, opts.shadow.spread)
      );
    } else {
      effects.push(dropShadow());
    }
  }

  return {
    id: uid('frame'),
    name: opts.name,
    type: 'frame',
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    width: opts.width,
    height: opts.height,
    rotation: 0,
    opacity: opts.opacity ?? 1,
    visible: true,
    locked: false,
    backgroundColor: bg,
    cornerRadius: opts.cornerRadius ?? 0,
    clipContent: opts.clipContent ?? true,
    fills: bg === 'transparent' ? [] : [solidFill(bg)],
    strokes: opts.stroke ? [solidStroke(opts.stroke, opts.strokeWidth ?? 1)] : [],
    effects,
    layoutMode: opts.layoutMode ?? 'vertical',
    layoutWrap: opts.layoutWrap,
    padding: opts.padding ?? 0,
    itemSpacing: opts.itemSpacing ?? 0,
    primaryAxisAlign: opts.primaryAxisAlign ?? 'start',
    counterAxisAlign: opts.counterAxisAlign ?? 'start',
    layoutSizingHorizontal: opts.layoutSizingHorizontal ?? 'fixed',
    layoutSizingVertical: opts.layoutSizingVertical ?? 'fixed',
    children: opts.children ?? [],
  };
}

interface RectOpts {
  name?: string;
  width: number;
  height: number;
  color: string;
  opacity?: number;
  cornerRadius?: number | [number, number, number, number];
  stroke?: string;
  strokeWidth?: number;
  layoutSizingHorizontal?: SizingMode;
  layoutSizingVertical?: SizingMode;
}

function makeRect(opts: RectOpts): RectangleNode {
  return {
    id: uid('rect'),
    name: opts.name ?? 'Rectangle',
    type: 'rectangle',
    x: 0,
    y: 0,
    width: opts.width,
    height: opts.height,
    rotation: 0,
    opacity: opts.opacity ?? 1,
    visible: true,
    locked: false,
    cornerRadius: opts.cornerRadius ?? 0,
    fills: opts.color === 'transparent' ? [] : [solidFill(opts.color)],
    strokes: opts.stroke ? [solidStroke(opts.stroke, opts.strokeWidth ?? 1)] : [],
    effects: [],
    layoutSizingHorizontal: opts.layoutSizingHorizontal,
    layoutSizingVertical: opts.layoutSizingVertical,
  };
}

interface EllipseOpts {
  name?: string;
  size: number;
  color: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

function makeCircle(opts: EllipseOpts): EllipseNode {
  return {
    id: uid('ellipse'),
    name: opts.name ?? 'Circle',
    type: 'ellipse',
    x: 0,
    y: 0,
    width: opts.size,
    height: opts.size,
    rotation: 0,
    opacity: opts.opacity ?? 1,
    visible: true,
    locked: false,
    fills: opts.color === 'transparent' ? [] : [solidFill(opts.color)],
    strokes: opts.stroke ? [solidStroke(opts.stroke, opts.strokeWidth ?? 1)] : [],
    effects: [],
  };
}

interface TextOpts {
  name?: string;
  text: string;
  width?: number;
  height?: number;
  fontSize?: number;
  fontWeight?: number | string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  letterSpacing?: number;
  lineHeight?: number;
  layoutSizingHorizontal?: SizingMode;
  layoutSizingVertical?: SizingMode;
  opacity?: number;
}

function makeText(opts: TextOpts): TextNode {
  const fontSize = opts.fontSize ?? 13;
  const approxWidth =
    opts.width ?? Math.max(24, Math.round(opts.text.length * fontSize * 0.58 + 4));
  const approxHeight = opts.height ?? Math.round(fontSize * 1.4);

  return {
    id: uid('text'),
    name: opts.name ?? opts.text.slice(0, 24),
    type: 'text',
    x: 0,
    y: 0,
    width: approxWidth,
    height: approxHeight,
    rotation: 0,
    opacity: opts.opacity ?? 1,
    visible: true,
    locked: false,
    fills: [solidFill(opts.color ?? '#F4F4F5')],
    strokes: [],
    effects: [],
    text: opts.text,
    fontSize,
    fontFamily: 'Inter',
    fontWeight: opts.fontWeight ?? 500,
    textAlign: opts.textAlign ?? 'left',
    letterSpacing: opts.letterSpacing ?? 0,
    lineHeight: opts.lineHeight ?? 1.35,
    verticalAlign: 'middle',
    autoResize: 'fixed',
    layoutSizingHorizontal: opts.layoutSizingHorizontal,
    layoutSizingVertical: opts.layoutSizingVertical,
  };
}

function makeSpacer(width = 8, height = 8, fillHoriz = true): RectangleNode {
  return makeRect({
    name: 'Spacer',
    width,
    height,
    color: 'transparent',
    layoutSizingHorizontal: fillHoriz ? 'fill' : 'fixed',
  });
}

function makeDivider(width = 200, color = '#27272A'): RectangleNode {
  return makeRect({
    name: 'Divider',
    width,
    height: 1,
    color,
    layoutSizingHorizontal: 'fill',
  });
}

function makePill(
  label: string,
  bg: string,
  textColor: string,
  opts?: { stroke?: string; height?: number; fontSize?: number; px?: number; radius?: number }
): FrameNode {
  const h = opts?.height ?? 24;
  const fs = opts?.fontSize ?? 11;
  const px = opts?.px ?? 10;
  const w = Math.max(40, Math.round(label.length * fs * 0.6 + px * 2));
  return makeFrame({
    name: `Badge / ${label}`,
    width: w,
    height: h,
    bg,
    cornerRadius: opts?.radius ?? 999,
    stroke: opts?.stroke,
    layoutMode: 'horizontal',
    padding: [0, px, 0, px],
    itemSpacing: 4,
    primaryAxisAlign: 'center',
    counterAxisAlign: 'center',
    children: [
      makeText({
        text: label,
        fontSize: fs,
        fontWeight: 600,
        color: textColor,
        textAlign: 'center',
      }),
    ],
  });
}

function makeIconChip(
  symbol: string,
  bg: string,
  color: string,
  size = 28,
  radius = 8
): FrameNode {
  return makeFrame({
    name: 'Icon',
    width: size,
    height: size,
    bg,
    cornerRadius: radius,
    layoutMode: 'horizontal',
    primaryAxisAlign: 'center',
    counterAxisAlign: 'center',
    children: [
      makeText({
        text: symbol,
        width: size - 4,
        height: Math.round(size * 0.7),
        fontSize: Math.round(size * 0.46),
        fontWeight: 700,
        color,
        textAlign: 'center',
      }),
    ],
  });
}

function shiftSubtree(node: SceneNode, dx: number, dy: number): SceneNode {
  if (dx === 0 && dy === 0) return node;
  const shifted: SceneNode = {
    ...node,
    x: Math.round(node.x + dx),
    y: Math.round(node.y + dy),
  };
  if ('children' in shifted && Array.isArray(shifted.children)) {
    (shifted as FrameNode).children = shifted.children.map((c) => shiftSubtree(c, dx, dy));
  }
  return shifted;
}

/**
 * Runs AutoLayoutEngine recursively from the root frame down so that every
 * nested auto-layout frame and its children receive accurate world coordinates.
 */
function finalizeAutoLayout(root: FrameNode): FrameNode {
  const laidOut = AutoLayoutEngine.calculateLayout(root);
  if (!laidOut.children || laidOut.children.length === 0) return laidOut;

  laidOut.children = laidOut.children.map((child) => {
    if (child.type === 'frame') {
      const cf = child as FrameNode;
      if (cf.layoutMode && cf.layoutMode !== 'none') {
        return finalizeAutoLayout(cf);
      }
      // Non-auto-layout frame designed relative to (0,0): shift its children to world coords
      if (cf.children && cf.children.length > 0) {
        return {
          ...cf,
          children: cf.children.map((gc) => shiftSubtree(gc, cf.x, cf.y)),
        };
      }
    }
    return child;
  });

  return laidOut;
}

// ---------------------------------------------------------------------------
// 1. BUTTONS & ACTIONS (10)
// ---------------------------------------------------------------------------

const BUTTONS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'btn-primary-cta',
    categoryId: 'buttons',
    name: 'Primary CTA Button',
    description: 'High-emphasis indigo action button with leading icon',
    width: 164,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['button', 'cta', 'primary', 'action'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Primary CTA Button',
          x,
          y,
          width: 164,
          height: 40,
          bg: '#6366F1',
          cornerRadius: 10,
          shadow: { color: 'rgba(99, 102, 241, 0.38)', y: 6, blur: 16, spread: -2 },
          layoutMode: 'horizontal',
          padding: [0, 18, 0, 18],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '✦', width: 14, fontSize: 13, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }),
            makeText({ text: 'Get Started', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-secondary-outline',
    categoryId: 'buttons',
    name: 'Secondary Outline Button',
    description: 'Subtle bordered button for secondary actions',
    width: 148,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['button', 'secondary', 'outline', 'border'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Secondary Outline Button',
          x,
          y,
          width: 148,
          height: 40,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#3F3F46',
          strokeWidth: 1,
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Learn More', fontSize: 13, fontWeight: 600, color: '#F4F4F5', textAlign: 'center' }),
            makeText({ text: '→', width: 14, fontSize: 13, fontWeight: 600, color: '#A1A1AA', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-ghost',
    categoryId: 'buttons',
    name: 'Ghost Button',
    description: 'Low-emphasis transparent button for toolbars and dialogs',
    width: 112,
    height: 36,
    layoutMode: 'horizontal',
    tags: ['button', 'ghost', 'text', 'subtle'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Ghost Button',
          x,
          y,
          width: 112,
          height: 36,
          bg: 'transparent',
          cornerRadius: 8,
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 14],
          itemSpacing: 6,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Cancel', fontSize: 13, fontWeight: 500, color: '#A1A1AA', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-destructive-danger',
    categoryId: 'buttons',
    name: 'Destructive Danger Button',
    description: 'Red warning action button for delete or revoke flows',
    width: 156,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['button', 'danger', 'delete', 'destructive'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Destructive Danger Button',
          x,
          y,
          width: 156,
          height: 40,
          bg: '#DC2626',
          cornerRadius: 10,
          shadow: { color: 'rgba(220, 38, 38, 0.32)', y: 6, blur: 14, spread: -2 },
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '✕', width: 12, fontSize: 12, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }),
            makeText({ text: 'Delete Project', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-pill-icon',
    categoryId: 'buttons',
    name: 'Pill Icon Button',
    description: 'Rounded pill button with icon badge and label',
    width: 152,
    height: 38,
    layoutMode: 'horizontal',
    tags: ['button', 'pill', 'icon', 'rounded'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Pill Icon Button',
          x,
          y,
          width: 152,
          height: 38,
          bg: '#1E1B4B',
          cornerRadius: 999,
          stroke: '#4F46E5',
          strokeWidth: 1,
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 12],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeCircle({ name: 'Dot', size: 8, color: '#818CF8' }),
            makeText({ text: 'New Release', fontSize: 12, fontWeight: 600, color: '#E0E7FF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-split-dropdown',
    categoryId: 'buttons',
    name: 'Split Dropdown Button',
    description: 'Primary action paired with a dropdown menu trigger',
    width: 168,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['button', 'split', 'dropdown', 'menu'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Split Dropdown Button',
          x,
          y,
          width: 168,
          height: 40,
          bg: '#2563EB',
          cornerRadius: 10,
          layoutMode: 'horizontal',
          padding: [0, 12, 0, 16],
          itemSpacing: 10,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Publish', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
            makeRect({ name: 'Separator', width: 1, height: 20, color: 'rgba(255,255,255,0.28)' }),
            makeText({ text: '▾', width: 14, fontSize: 12, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-loading-spinner',
    categoryId: 'buttons',
    name: 'Loading Spinner Button',
    description: 'Disabled-state async button showing active spinner indicator',
    width: 160,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['button', 'loading', 'spinner', 'async'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Loading Spinner Button',
          x,
          y,
          width: 160,
          height: 40,
          bg: '#4338CA',
          cornerRadius: 10,
          opacity: 0.9,
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeCircle({ name: 'Spinner Ring', size: 14, color: 'transparent', stroke: '#C7D2FE', strokeWidth: 2 }),
            makeText({ text: 'Saving...', fontSize: 13, fontWeight: 600, color: '#E0E7FF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-fab',
    categoryId: 'buttons',
    name: 'Floating Action Button',
    description: 'Circular elevated FAB for primary screen creation action',
    width: 56,
    height: 56,
    layoutMode: 'horizontal',
    tags: ['fab', 'floating', 'button', 'plus'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Floating Action Button',
          x,
          y,
          width: 56,
          height: 56,
          bg: '#7C3AED',
          cornerRadius: 999,
          shadow: { color: 'rgba(124, 58, 237, 0.45)', y: 10, blur: 24, spread: -4 },
          layoutMode: 'horizontal',
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '+', width: 24, height: 28, fontSize: 22, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-social-signin',
    categoryId: 'buttons',
    name: 'Social Sign-In Button',
    description: 'Full-width OAuth sign-in button with provider badge',
    width: 260,
    height: 44,
    layoutMode: 'horizontal',
    tags: ['button', 'oauth', 'social', 'login'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Social Sign-In Button',
          x,
          y,
          width: 260,
          height: 44,
          bg: '#FFFFFF',
          cornerRadius: 10,
          stroke: '#E4E4E7',
          strokeWidth: 1,
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 10,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeIconChip('G', '#F4F4F5', '#18181B', 22, 999),
            makeText({ text: 'Continue with Google', fontSize: 13, fontWeight: 600, color: '#18181B', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'btn-segmented-control',
    categoryId: 'buttons',
    name: 'Segmented Control',
    description: 'Three-option pill toggle group for view switching',
    width: 248,
    height: 38,
    layoutMode: 'horizontal',
    tags: ['segmented', 'toggle', 'switch', 'buttons'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Segmented Control',
          x,
          y,
          width: 248,
          height: 38,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#27272A',
          strokeWidth: 1,
          layoutMode: 'horizontal',
          padding: 4,
          itemSpacing: 4,
          primaryAxisAlign: 'start',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Segment Active',
              width: 76,
              height: 30,
              bg: '#27272A',
              cornerRadius: 7,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: 'Day', fontSize: 12, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' })],
            }),
            makeFrame({
              name: 'Segment',
              width: 78,
              height: 30,
              bg: 'transparent',
              cornerRadius: 7,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: 'Week', fontSize: 12, fontWeight: 500, color: '#A1A1AA', textAlign: 'center' })],
            }),
            makeFrame({
              name: 'Segment',
              width: 78,
              height: 30,
              bg: 'transparent',
              cornerRadius: 7,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: 'Month', fontSize: 12, fontWeight: 500, color: '#A1A1AA', textAlign: 'center' })],
            }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 2. HEADERS & NAVBARS (8)
// ---------------------------------------------------------------------------

const HEADERS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'hdr-saas-top-navbar',
    categoryId: 'headers',
    name: 'SaaS Top Navbar',
    description: 'Full-width SaaS navigation bar with brand, links, and CTA',
    width: 960,
    height: 64,
    layoutMode: 'horizontal',
    tags: ['navbar', 'header', 'saas', 'navigation'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'SaaS Top Navbar',
          x,
          y,
          width: 960,
          height: 64,
          bg: '#09090B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 24, 0, 24],
          itemSpacing: 24,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Brand',
              width: 140,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('◆', '#6366F1', '#FFFFFF', 28, 8),
                makeText({ text: 'Acme Cloud', fontSize: 14, fontWeight: 700, color: '#FFFFFF' }),
              ],
            }),
            makeFrame({
              name: 'Nav Links',
              width: 320,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 24,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Product', fontSize: 13, fontWeight: 500, color: '#E4E4E7' }),
                makeText({ text: 'Solutions', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
                makeText({ text: 'Pricing', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
                makeText({ text: 'Docs', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
              ],
            }),
            makeFrame({
              name: 'Actions',
              width: 176,
              height: 36,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 12,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Sign in', fontSize: 13, fontWeight: 500, color: '#D4D4D8' }),
                makePill('Start Free', '#6366F1', '#FFFFFF', { height: 34, px: 14, radius: 8, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'hdr-dashboard-bar',
    categoryId: 'headers',
    name: 'Dashboard Header Bar',
    description: 'App top bar with workspace title, search field, and avatar',
    width: 920,
    height: 60,
    layoutMode: 'horizontal',
    tags: ['header', 'dashboard', 'appbar', 'search'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Dashboard Header Bar',
          x,
          y,
          width: 920,
          height: 60,
          bg: '#111114',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 20, 0, 20],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Title Group',
              width: 220,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Analytics Overview', fontSize: 15, fontWeight: 700, color: '#FAFAFA' }),
                makePill('Live', '#14532D', '#4ADE80', { height: 22, px: 8, fontSize: 10 }),
              ],
            }),
            makeFrame({
              name: 'Search Box',
              width: 280,
              height: 34,
              bg: '#18181B',
              cornerRadius: 8,
              stroke: '#27272A',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              itemSpacing: 8,
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Search metrics...', fontSize: 12, fontWeight: 400, color: '#71717A' }),
                makePill('⌘K', '#27272A', '#A1A1AA', { height: 20, px: 6, radius: 5, fontSize: 10 }),
              ],
            }),
            makeFrame({
              name: 'User Cluster',
              width: 100,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [
                makeIconChip('🔔', '#18181B', '#A1A1AA', 32, 8),
                makeCircle({ name: 'Avatar', size: 32, color: '#8B5CF6', stroke: '#C4B5FD', strokeWidth: 1.5 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'hdr-mobile-app-bar',
    categoryId: 'headers',
    name: 'Mobile Top App Bar',
    description: 'Compact 390px mobile header with back chevron and action',
    width: 390,
    height: 56,
    layoutMode: 'horizontal',
    tags: ['mobile', 'header', 'ios', 'appbar'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Mobile Top App Bar',
          x,
          y,
          width: 390,
          height: 56,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 12,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeIconChip('‹', '#27272A', '#FFFFFF', 32, 999),
            makeText({ text: 'Account Settings', fontSize: 15, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
            makeIconChip('⋯', '#27272A', '#A1A1AA', 32, 999),
          ],
        })
      ),
  },
  {
    id: 'hdr-hero-banner',
    categoryId: 'headers',
    name: 'Hero Banner Header',
    description: 'Centered marketing hero block with badge, headline, and dual CTAs',
    width: 720,
    height: 260,
    layoutMode: 'vertical',
    tags: ['hero', 'banner', 'landing', 'marketing'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Hero Banner Header',
          x,
          y,
          width: 720,
          height: 260,
          bg: '#0F172A',
          cornerRadius: 16,
          stroke: '#1E293B',
          layoutMode: 'vertical',
          padding: [36, 48, 36, 48],
          itemSpacing: 16,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makePill('✨ Introducing v4.0 Studio', '#1E1B4B', '#A5B4FC', { stroke: '#4338CA', height: 26, px: 12, fontSize: 11 }),
            makeText({
              text: 'Design systems at the speed of thought',
              width: 560,
              height: 40,
              fontSize: 28,
              fontWeight: 800,
              color: '#FFFFFF',
              textAlign: 'center',
            }),
            makeText({
              text: 'Build, prototype, and ship production-ready interfaces with zero friction.',
              width: 480,
              height: 22,
              fontSize: 14,
              fontWeight: 400,
              color: '#94A3B8',
              textAlign: 'center',
            }),
            makeFrame({
              name: 'CTA Row',
              width: 280,
              height: 40,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 12,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makePill('Start Building', '#6366F1', '#FFFFFF', { height: 38, px: 18, radius: 10, fontSize: 13 }),
                makePill('Book Demo', '#1E293B', '#E2E8F0', { stroke: '#334155', height: 38, px: 16, radius: 10, fontSize: 13 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'hdr-sticky-glass',
    categoryId: 'headers',
    name: 'Sticky Glass Navbar',
    description: 'Floating pill-shaped glassmorphic navigation bar',
    width: 640,
    height: 54,
    layoutMode: 'horizontal',
    tags: ['navbar', 'glass', 'floating', 'pill'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Sticky Glass Navbar',
          x,
          y,
          width: 640,
          height: 54,
          bg: 'rgba(24, 24, 27, 0.88)',
          cornerRadius: 999,
          stroke: '#3F3F46',
          shadow: true,
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 18],
          itemSpacing: 20,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'NovaUI', fontSize: 14, fontWeight: 700, color: '#FFFFFF' }),
            makeFrame({
              name: 'Links',
              width: 260,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 18,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Features', fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
                makeText({ text: 'Templates', fontSize: 12, fontWeight: 500, color: '#A1A1AA' }),
                makeText({ text: 'Changelog', fontSize: 12, fontWeight: 500, color: '#A1A1AA' }),
              ],
            }),
            makePill('Get Access', '#FFFFFF', '#09090B', { height: 32, px: 14, fontSize: 12 }),
          ],
        })
      ),
  },
  {
    id: 'hdr-page-breadcrumbs',
    categoryId: 'headers',
    name: 'Page Title + Breadcrumbs',
    description: 'Workspace page header with breadcrumb trail and primary action',
    width: 760,
    height: 84,
    layoutMode: 'horizontal',
    tags: ['breadcrumbs', 'page', 'header', 'title'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Page Title + Breadcrumbs',
          x,
          y,
          width: 760,
          height: 84,
          bg: '#141417',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [16, 24, 16, 24],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Left Stack',
              width: 360,
              height: 52,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 4,
              children: [
                makeText({ text: 'Workspace  /  Projects  /  VC-Canvas', fontSize: 11, fontWeight: 500, color: '#71717A' }),
                makeText({ text: 'Design System Tokens', fontSize: 20, fontWeight: 700, color: '#FFFFFF' }),
              ],
            }),
            makeFrame({
              name: 'Right Actions',
              width: 210,
              height: 36,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [
                makePill('Export JSON', '#27272A', '#E4E4E7', { height: 34, px: 12, radius: 8, fontSize: 12 }),
                makePill('+ New Token', '#6366F1', '#FFFFFF', { height: 34, px: 12, radius: 8, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'hdr-ecommerce',
    categoryId: 'headers',
    name: 'E-Commerce Header',
    description: 'Storefront header with category links, search, and cart counter',
    width: 920,
    height: 64,
    layoutMode: 'horizontal',
    tags: ['ecommerce', 'store', 'cart', 'header'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'E-Commerce Header',
          x,
          y,
          width: 920,
          height: 64,
          bg: '#FFFFFF',
          cornerRadius: 12,
          stroke: '#E4E4E7',
          layoutMode: 'horizontal',
          padding: [0, 24, 0, 24],
          itemSpacing: 20,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'ATELIER', fontSize: 16, fontWeight: 800, color: '#09090B', letterSpacing: 1.5 }),
            makeFrame({
              name: 'Categories',
              width: 290,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 20,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'New In', fontSize: 13, fontWeight: 600, color: '#09090B' }),
                makeText({ text: 'Apparel', fontSize: 13, fontWeight: 500, color: '#52525B' }),
                makeText({ text: 'Objects', fontSize: 13, fontWeight: 500, color: '#52525B' }),
                makeText({ text: 'Journal', fontSize: 13, fontWeight: 500, color: '#52525B' }),
              ],
            }),
            makeFrame({
              name: 'Cart Cluster',
              width: 140,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [
                makeIconChip('⌕', '#F4F4F5', '#18181B', 32, 999),
                makePill('Bag (3)', '#09090B', '#FFFFFF', { height: 32, px: 12, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'hdr-minimal-portfolio',
    categoryId: 'headers',
    name: 'Minimal Portfolio Header',
    description: 'Clean editorial header with availability dot and contact pill',
    width: 760,
    height: 60,
    layoutMode: 'horizontal',
    tags: ['portfolio', 'minimal', 'header', 'editorial'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Minimal Portfolio Header',
          x,
          y,
          width: 760,
          height: 60,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 24, 0, 24],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Elena Vance', fontSize: 15, fontWeight: 600, color: '#FAFAFA' }),
            makeFrame({
              name: 'Status',
              width: 210,
              height: 26,
              bg: '#09090B',
              cornerRadius: 999,
              stroke: '#27272A',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 10],
              itemSpacing: 8,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeCircle({ name: 'Dot', size: 7, color: '#22C55E' }),
                makeText({ text: 'Available for Q2 projects', fontSize: 11, fontWeight: 500, color: '#D4D4D8' }),
              ],
            }),
            makePill('Say Hello ↗', '#FAFAFA', '#09090B', { height: 32, px: 14, fontSize: 12 }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 3. SIDEBARS & PANELS (8)
// ---------------------------------------------------------------------------

const SIDEBARS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'sb-app-nav',
    categoryId: 'sidebars',
    name: 'App Navigation Sidebar',
    description: 'Vertical SaaS sidebar with workspace switcher and nav items',
    width: 248,
    height: 420,
    layoutMode: 'vertical',
    tags: ['sidebar', 'navigation', 'menu', 'app'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'App Navigation Sidebar',
          x,
          y,
          width: 248,
          height: 420,
          bg: '#111114',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 8,
          children: [
            makeFrame({
              name: 'Workspace Header',
              width: 216,
              height: 42,
              bg: '#18181B',
              cornerRadius: 10,
              stroke: '#27272A',
              layoutMode: 'horizontal',
              padding: [0, 10, 0, 10],
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('A', '#6366F1', '#FFFFFF', 26, 7),
                makeText({ text: 'Acme Studio', fontSize: 13, fontWeight: 600, color: '#FFFFFF', layoutSizingHorizontal: 'fill' }),
                makeText({ text: '⌄', width: 14, fontSize: 12, color: '#71717A', textAlign: 'center' }),
              ],
            }),
            makeSpacer(4, 6, false),
            ...['Overview', 'Projects', 'Components', 'Analytics', 'Team'].map((label, idx) =>
              makeFrame({
                name: `Nav / ${label}`,
                width: 216,
                height: 36,
                bg: idx === 1 ? '#1E1B4B' : 'transparent',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [0, 12, 0, 12],
                itemSpacing: 10,
                counterAxisAlign: 'center',
                children: [
                  makeCircle({ size: 8, color: idx === 1 ? '#818CF8' : '#52525B' }),
                  makeText({
                    text: label,
                    fontSize: 13,
                    fontWeight: idx === 1 ? 600 : 500,
                    color: idx === 1 ? '#FFFFFF' : '#A1A1AA',
                    layoutSizingHorizontal: 'fill',
                  }),
                ],
              })
            ),
            makeSpacer(4, 10, true),
            makeDivider(216),
            makeFrame({
              name: 'Footer Item',
              width: 216,
              height: 36,
              bg: 'transparent',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeCircle({ size: 8, color: '#71717A' }),
                makeText({ text: 'Settings & Billing', fontSize: 12, fontWeight: 500, color: '#A1A1AA' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'sb-settings-menu',
    categoryId: 'sidebars',
    name: 'Settings Menu Panel',
    description: 'Grouped settings navigation list with section headings',
    width: 240,
    height: 340,
    layoutMode: 'vertical',
    tags: ['settings', 'menu', 'sidebar', 'preferences'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Settings Menu Panel',
          x,
          y,
          width: 240,
          height: 340,
          bg: '#16161A',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 6,
          children: [
            makeText({ text: 'ACCOUNT', fontSize: 10, fontWeight: 700, color: '#71717A', letterSpacing: 0.8 }),
            ...['Profile Details', 'Security & 2FA', 'Notifications'].map((item, i) =>
              makeFrame({
                name: item,
                width: 208,
                height: 34,
                bg: i === 0 ? '#27272A' : 'transparent',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [0, 10, 0, 10],
                counterAxisAlign: 'center',
                children: [
                  makeText({ text: item, fontSize: 12, fontWeight: i === 0 ? 600 : 500, color: i === 0 ? '#FFFFFF' : '#A1A1AA' }),
                ],
              })
            ),
            makeSpacer(4, 8, false),
            makeText({ text: 'WORKSPACE', fontSize: 10, fontWeight: 700, color: '#71717A', letterSpacing: 0.8 }),
            ...['Members', 'API Keys', 'Integrations'].map((item) =>
              makeFrame({
                name: item,
                width: 208,
                height: 34,
                bg: 'transparent',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [0, 10, 0, 10],
                counterAxisAlign: 'center',
                children: [makeText({ text: item, fontSize: 12, fontWeight: 500, color: '#A1A1AA' })],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'sb-inspector-properties',
    categoryId: 'sidebars',
    name: 'Inspector Properties Panel',
    description: 'Design tool property panel with X/Y/W/H numeric fields',
    width: 260,
    height: 290,
    layoutMode: 'vertical',
    tags: ['inspector', 'properties', 'design', 'panel'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Inspector Properties Panel',
          x,
          y,
          width: 260,
          height: 290,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 12,
          children: [
            makeText({ text: 'Layout & Transform', fontSize: 12, fontWeight: 700, color: '#FAFAFA' }),
            makeFrame({
              name: 'XY Row',
              width: 228,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              children: [
                makePill('X   120', '#27272A', '#E4E4E7', { height: 30, radius: 6, px: 10, fontSize: 11 }),
                makePill('Y   240', '#27272A', '#E4E4E7', { height: 30, radius: 6, px: 10, fontSize: 11 }),
              ],
            }),
            makeFrame({
              name: 'WH Row',
              width: 228,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              children: [
                makePill('W  320', '#27272A', '#E4E4E7', { height: 30, radius: 6, px: 10, fontSize: 11 }),
                makePill('H  180', '#27272A', '#E4E4E7', { height: 30, radius: 6, px: 10, fontSize: 11 }),
              ],
            }),
            makeDivider(228),
            makeText({ text: 'Fill', fontSize: 12, fontWeight: 600, color: '#FAFAFA' }),
            makeFrame({
              name: 'Fill Row',
              width: 228,
              height: 34,
              bg: '#09090B',
              cornerRadius: 8,
              stroke: '#27272A',
              layoutMode: 'horizontal',
              padding: [0, 10, 0, 10],
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeRect({ name: 'Swatch', width: 18, height: 18, color: '#6366F1', cornerRadius: 4 }),
                makeText({ text: '#6366F1', fontSize: 12, fontWeight: 500, color: '#E4E4E7', layoutSizingHorizontal: 'fill' }),
                makeText({ text: '100%', fontSize: 11, fontWeight: 500, color: '#A1A1AA' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'sb-filter-facets',
    categoryId: 'sidebars',
    name: 'Filter Facets Panel',
    description: 'E-commerce or search facet sidebar with checkboxes and counts',
    width: 248,
    height: 300,
    layoutMode: 'vertical',
    tags: ['filter', 'facets', 'sidebar', 'checkbox'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Filter Facets Panel',
          x,
          y,
          width: 248,
          height: 300,
          bg: '#16161A',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 12,
          children: [
            makeFrame({
              name: 'Filter Header',
              width: 216,
              height: 24,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Filters', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }),
                makeText({ text: 'Clear all', fontSize: 11, fontWeight: 500, color: '#818CF8' }),
              ],
            }),
            makeDivider(216),
            ...[
              { label: 'In Stock Only', count: '142', checked: true },
              { label: 'Free Shipping', count: '89', checked: true },
              { label: 'On Sale', count: '34', checked: false },
              { label: 'Top Rated', count: '61', checked: false },
            ].map((row) =>
              makeFrame({
                name: row.label,
                width: 216,
                height: 28,
                bg: 'transparent',
                layoutMode: 'horizontal',
                itemSpacing: 10,
                counterAxisAlign: 'center',
                children: [
                  makeRect({
                    width: 16,
                    height: 16,
                    color: row.checked ? '#6366F1' : '#18181B',
                    stroke: row.checked ? '#6366F1' : '#52525B',
                    cornerRadius: 4,
                  }),
                  makeText({ text: row.label, fontSize: 12, fontWeight: 500, color: '#E4E4E7', layoutSizingHorizontal: 'fill' }),
                  makeText({ text: row.count, fontSize: 11, fontWeight: 500, color: '#71717A' }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'sb-account-profile',
    categoryId: 'sidebars',
    name: 'Account Profile Panel',
    description: 'Compact user account panel with plan badge and quick links',
    width: 256,
    height: 230,
    layoutMode: 'vertical',
    tags: ['account', 'profile', 'user', 'panel'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Account Profile Panel',
          x,
          y,
          width: 256,
          height: 230,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 12,
          children: [
            makeFrame({
              name: 'User Row',
              width: 224,
              height: 44,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeCircle({ size: 38, color: '#6366F1' }),
                makeFrame({
                  name: 'Meta',
                  width: 130,
                  height: 36,
                  bg: 'transparent',
                  layoutMode: 'vertical',
                  itemSpacing: 2,
                  children: [
                    makeText({ text: 'Alex Rivera', fontSize: 13, fontWeight: 600, color: '#FFFFFF' }),
                    makeText({ text: 'alex@acme.dev', fontSize: 11, fontWeight: 400, color: '#A1A1AA' }),
                  ],
                }),
                makePill('PRO', '#312E81', '#C7D2FE', { height: 20, px: 7, fontSize: 9 }),
              ],
            }),
            makeDivider(224),
            makeText({ text: 'View Profile', fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
            makeText({ text: 'Billing & Plan', fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
            makeText({ text: 'Sign Out', fontSize: 12, fontWeight: 500, color: '#F87171' }),
          ],
        })
      ),
  },
  {
    id: 'sb-notifications',
    categoryId: 'sidebars',
    name: 'Notifications Panel',
    description: 'Dropdown notification feed with unread dots and timestamps',
    width: 300,
    height: 270,
    layoutMode: 'vertical',
    tags: ['notifications', 'inbox', 'feed', 'panel'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Notifications Panel',
          x,
          y,
          width: 300,
          height: 270,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'vertical',
          padding: 16,
          itemSpacing: 12,
          children: [
            makeFrame({
              name: 'Header',
              width: 268,
              height: 24,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Notifications', fontSize: 14, fontWeight: 700, color: '#FFFFFF' }),
                makeText({ text: 'Mark all read', fontSize: 11, fontWeight: 500, color: '#818CF8' }),
              ],
            }),
            makeDivider(268),
            ...[
              { title: 'Maya commented on Hero V2', time: '2m ago', unread: true },
              { title: 'Build #418 deployed to Prod', time: '18m ago', unread: true },
              { title: 'Weekly digest is ready', time: '3h ago', unread: false },
            ].map((n) =>
              makeFrame({
                name: n.title,
                width: 268,
                height: 44,
                bg: n.unread ? '#1E1E24' : 'transparent',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [6, 10, 6, 10],
                itemSpacing: 10,
                counterAxisAlign: 'center',
                children: [
                  makeCircle({ size: 8, color: n.unread ? '#6366F1' : '#3F3F46' }),
                  makeFrame({
                    name: 'Text',
                    width: 220,
                    height: 32,
                    bg: 'transparent',
                    layoutMode: 'vertical',
                    itemSpacing: 2,
                    children: [
                      makeText({ text: n.title, fontSize: 12, fontWeight: 500, color: '#F4F4F5' }),
                      makeText({ text: n.time, fontSize: 10, fontWeight: 400, color: '#71717A' }),
                    ],
                  }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'sb-file-explorer',
    categoryId: 'sidebars',
    name: 'File Explorer Panel',
    description: 'IDE-style folder and file tree sidebar',
    width: 240,
    height: 280,
    layoutMode: 'vertical',
    tags: ['files', 'tree', 'explorer', 'sidebar'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'File Explorer Panel',
          x,
          y,
          width: 240,
          height: 280,
          bg: '#111114',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 6,
          children: [
            makeText({ text: 'EXPLORER', fontSize: 10, fontWeight: 700, color: '#71717A', letterSpacing: 1 }),
            ...[
              { name: '▾  src', color: '#E4E4E7', bold: true },
              { name: '   ▾  components', color: '#E4E4E7', bold: true },
              { name: '      Button.tsx', color: '#60A5FA', bold: false },
              { name: '      Modal.tsx', color: '#60A5FA', bold: false },
              { name: '   ▸  core', color: '#A1A1AA', bold: false },
              { name: '   package.json', color: '#FBBF24', bold: false },
            ].map((row) =>
              makeFrame({
                name: row.name.trim(),
                width: 212,
                height: 26,
                bg: row.name.includes('Button') ? '#1E293B' : 'transparent',
                cornerRadius: 6,
                layoutMode: 'horizontal',
                padding: [0, 8, 0, 8],
                counterAxisAlign: 'center',
                children: [
                  makeText({
                    text: row.name,
                    fontSize: 12,
                    fontWeight: row.bold ? 600 : 400,
                    color: row.color,
                  }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'sb-quick-actions',
    categoryId: 'sidebars',
    name: 'Quick Actions Panel',
    description: 'Compact launcher panel with shortcut-labeled action rows',
    width: 260,
    height: 240,
    layoutMode: 'vertical',
    tags: ['actions', 'shortcuts', 'panel', 'quick'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Quick Actions Panel',
          x,
          y,
          width: 260,
          height: 240,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 8,
          children: [
            makeText({ text: 'Quick Actions', fontSize: 12, fontWeight: 700, color: '#FFFFFF' }),
            ...[
              { label: 'New Frame', key: 'F' },
              { label: 'Create Component', key: '⌘K' },
              { label: 'Auto Layout', key: '⇧A' },
              { label: 'Export Assets', key: '⌘E' },
            ].map((act) =>
              makeFrame({
                name: act.label,
                width: 232,
                height: 36,
                bg: '#1F1F24',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [0, 10, 0, 10],
                primaryAxisAlign: 'space-between',
                counterAxisAlign: 'center',
                children: [
                  makeText({ text: act.label, fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
                  makePill(act.key, '#27272A', '#A1A1AA', { height: 22, px: 7, radius: 5, fontSize: 10 }),
                ],
              })
            ),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 4. TOASTERS, ALERTS & BANNERS (8)
// ---------------------------------------------------------------------------

const TOASTERS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'toast-success',
    categoryId: 'toasters',
    name: 'Success Toast',
    description: 'Confirmation toast with emerald check icon and dismiss',
    width: 340,
    height: 56,
    layoutMode: 'horizontal',
    tags: ['toast', 'success', 'notification', 'alert'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Success Toast',
          x,
          y,
          width: 340,
          height: 56,
          bg: '#052E16',
          cornerRadius: 12,
          stroke: '#166534',
          shadow: true,
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 14],
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeIconChip('✓', '#16A34A', '#FFFFFF', 26, 999),
            makeText({ text: 'Changes saved successfully', fontSize: 13, fontWeight: 600, color: '#DCFCE7', layoutSizingHorizontal: 'fill' }),
            makeText({ text: '✕', width: 16, fontSize: 12, color: '#86EFAC', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'toast-error',
    categoryId: 'toasters',
    name: 'Error Toast',
    description: 'High-contrast error toast with retry action',
    width: 360,
    height: 60,
    layoutMode: 'horizontal',
    tags: ['toast', 'error', 'danger', 'alert'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Error Toast',
          x,
          y,
          width: 360,
          height: 60,
          bg: '#450A0A',
          cornerRadius: 12,
          stroke: '#991B1B',
          shadow: true,
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 14],
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeIconChip('!', '#DC2626', '#FFFFFF', 26, 999),
            makeFrame({
              name: 'Copy',
              width: 200,
              height: 36,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Upload failed', fontSize: 13, fontWeight: 600, color: '#FEE2E2' }),
                makeText({ text: 'Check your network connection', fontSize: 11, fontWeight: 400, color: '#FCA5A5' }),
              ],
            }),
            makePill('Retry', '#7F1D1D', '#FFFFFF', { height: 28, px: 10, radius: 7, fontSize: 11 }),
          ],
        })
      ),
  },
  {
    id: 'toast-warning-banner',
    categoryId: 'toasters',
    name: 'Warning Alert Banner',
    description: 'Amber warning alert box for quota or expiration notices',
    width: 440,
    height: 64,
    layoutMode: 'horizontal',
    tags: ['warning', 'alert', 'banner', 'amber'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Warning Alert Banner',
          x,
          y,
          width: 440,
          height: 64,
          bg: '#451A03',
          cornerRadius: 12,
          stroke: '#B45309',
          layoutMode: 'horizontal',
          padding: [12, 16, 12, 16],
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeIconChip('⚠', '#D97706', '#FFFFFF', 28, 8),
            makeFrame({
              name: 'Copy',
              width: 280,
              height: 38,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Storage limit almost reached', fontSize: 13, fontWeight: 600, color: '#FEF3C7' }),
                makeText({ text: 'You have used 92% of your workspace storage.', fontSize: 11, fontWeight: 400, color: '#FCD34D' }),
              ],
            }),
            makePill('Upgrade', '#D97706', '#09090B', { height: 28, px: 10, radius: 7, fontSize: 11 }),
          ],
        })
      ),
  },
  {
    id: 'toast-info-callout',
    categoryId: 'toasters',
    name: 'Info Callout Box',
    description: 'Documentation-style blue callout with tip text',
    width: 420,
    height: 76,
    layoutMode: 'horizontal',
    tags: ['info', 'callout', 'tip', 'docs'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Info Callout Box',
          x,
          y,
          width: 420,
          height: 76,
          bg: '#0C192C',
          cornerRadius: 12,
          stroke: '#1D4ED8',
          layoutMode: 'horizontal',
          padding: 16,
          itemSpacing: 12,
          counterAxisAlign: 'start',
          children: [
            makeIconChip('i', '#2563EB', '#FFFFFF', 24, 999),
            makeFrame({
              name: 'Copy',
              width: 340,
              height: 44,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 4,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Pro Tip: Auto-Layout Shortcuts', fontSize: 13, fontWeight: 600, color: '#DBEAFE' }),
                makeText({ text: 'Press Shift + A on any frame to wrap children automatically.', fontSize: 12, fontWeight: 400, color: '#93C5FD' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'toast-undo-action',
    categoryId: 'toasters',
    name: 'Undo Action Toast',
    description: 'Dark floating snackbar with Undo action button',
    width: 320,
    height: 48,
    layoutMode: 'horizontal',
    tags: ['toast', 'snackbar', 'undo', 'action'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Undo Action Toast',
          x,
          y,
          width: 320,
          height: 48,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#3F3F46',
          shadow: true,
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 16],
          itemSpacing: 12,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '3 layers archived', fontSize: 13, fontWeight: 500, color: '#FAFAFA' }),
            makePill('Undo', '#27272A', '#818CF8', { height: 28, px: 10, radius: 6, fontSize: 12 }),
          ],
        })
      ),
  },
  {
    id: 'toast-cookie-consent',
    categoryId: 'toasters',
    name: 'Cookie Consent Banner',
    description: 'Bottom privacy banner with preferences and accept buttons',
    width: 520,
    height: 68,
    layoutMode: 'horizontal',
    tags: ['cookie', 'consent', 'banner', 'privacy'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Cookie Consent Banner',
          x,
          y,
          width: 520,
          height: 68,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'horizontal',
          padding: [12, 18, 12, 18],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({
              text: 'We use essential cookies to improve your experience.',
              width: 260,
              height: 36,
              fontSize: 12,
              fontWeight: 400,
              color: '#D4D4D8',
              layoutSizingHorizontal: 'fill',
            }),
            makeFrame({
              name: 'Actions',
              width: 170,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              counterAxisAlign: 'center',
              children: [
                makePill('Manage', '#27272A', '#E4E4E7', { height: 32, px: 12, radius: 8, fontSize: 11 }),
                makePill('Accept', '#6366F1', '#FFFFFF', { height: 32, px: 14, radius: 8, fontSize: 11 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'toast-inline-form-alert',
    categoryId: 'toasters',
    name: 'Inline Form Alert',
    description: 'Compact validation error strip for forms',
    width: 320,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['alert', 'form', 'validation', 'error'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Inline Form Alert',
          x,
          y,
          width: 320,
          height: 40,
          bg: 'rgba(220, 38, 38, 0.14)',
          cornerRadius: 8,
          stroke: '#EF4444',
          layoutMode: 'horizontal',
          padding: [0, 12, 0, 12],
          itemSpacing: 8,
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '⚠', width: 16, fontSize: 12, color: '#F87171', textAlign: 'center' }),
            makeText({ text: 'Please enter a valid work email address.', fontSize: 12, fontWeight: 500, color: '#FCA5A5' }),
          ],
        })
      ),
  },
  {
    id: 'toast-top-announcement',
    categoryId: 'toasters',
    name: 'Top Announcement Bar',
    description: 'Full-width gradient announcement strip with CTA link',
    width: 760,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['announcement', 'bar', 'promo', 'banner'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Top Announcement Bar',
          x,
          y,
          width: 760,
          height: 40,
          bg: '#4F46E5',
          cornerRadius: 10,
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 12,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makePill('NEW', '#312E81', '#E0E7FF', { height: 20, px: 8, fontSize: 10 }),
            makeText({ text: 'VC-Canvas 2026 Release: 80+ Auto-Layout Components now live', fontSize: 12, fontWeight: 500, color: '#FFFFFF' }),
            makeText({ text: 'Explore →', fontSize: 12, fontWeight: 700, color: '#E0E7FF' }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 5. INPUTS, FORMS & CONTROLS (10)
// ---------------------------------------------------------------------------

const INPUTS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'inp-text-field',
    categoryId: 'inputs',
    name: 'Text Field with Label',
    description: 'Vertical labeled input field with helper caption',
    width: 300,
    height: 82,
    layoutMode: 'vertical',
    tags: ['input', 'text', 'field', 'form'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Text Field with Label',
          x,
          y,
          width: 300,
          height: 82,
          bg: 'transparent',
          layoutMode: 'vertical',
          itemSpacing: 6,
          children: [
            makeText({ text: 'Work Email', fontSize: 12, fontWeight: 600, color: '#E4E4E7' }),
            makeFrame({
              name: 'Input Box',
              width: 300,
              height: 40,
              bg: '#18181B',
              cornerRadius: 8,
              stroke: '#3F3F46',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'you@company.com', fontSize: 13, fontWeight: 400, color: '#71717A' }),
              ],
            }),
            makeText({ text: 'We will never share your email.', fontSize: 11, fontWeight: 400, color: '#71717A' }),
          ],
        })
      ),
  },
  {
    id: 'inp-search-shortcut',
    categoryId: 'inputs',
    name: 'Search Bar with Shortcut',
    description: 'Command-style search input with keyboard shortcut keycap',
    width: 320,
    height: 42,
    layoutMode: 'horizontal',
    tags: ['search', 'input', 'shortcut', 'command'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Search Bar with Shortcut',
          x,
          y,
          width: 320,
          height: 42,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#3F3F46',
          layoutMode: 'horizontal',
          padding: [0, 12, 0, 12],
          itemSpacing: 10,
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '⌕', width: 16, fontSize: 14, color: '#A1A1AA', textAlign: 'center' }),
            makeText({ text: 'Search components, tokens...', fontSize: 13, fontWeight: 400, color: '#71717A', layoutSizingHorizontal: 'fill' }),
            makePill('⌘K', '#27272A', '#A1A1AA', { height: 22, px: 7, radius: 5, fontSize: 10 }),
          ],
        })
      ),
  },
  {
    id: 'inp-password-field',
    categoryId: 'inputs',
    name: 'Password Field',
    description: 'Masked password input with visibility toggle icon',
    width: 300,
    height: 68,
    layoutMode: 'vertical',
    tags: ['password', 'input', 'auth', 'form'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Password Field',
          x,
          y,
          width: 300,
          height: 68,
          bg: 'transparent',
          layoutMode: 'vertical',
          itemSpacing: 6,
          children: [
            makeText({ text: 'Password', fontSize: 12, fontWeight: 600, color: '#E4E4E7' }),
            makeFrame({
              name: 'Input Box',
              width: 300,
              height: 40,
              bg: '#18181B',
              cornerRadius: 8,
              stroke: '#3F3F46',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: '••••••••••••', fontSize: 14, fontWeight: 600, color: '#FAFAFA' }),
                makeText({ text: 'Show', fontSize: 11, fontWeight: 600, color: '#818CF8' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'inp-select-dropdown',
    categoryId: 'inputs',
    name: 'Select Dropdown',
    description: 'Labeled select trigger with chevron indicator',
    width: 280,
    height: 68,
    layoutMode: 'vertical',
    tags: ['select', 'dropdown', 'picker', 'form'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Select Dropdown',
          x,
          y,
          width: 280,
          height: 68,
          bg: 'transparent',
          layoutMode: 'vertical',
          itemSpacing: 6,
          children: [
            makeText({ text: 'Role', fontSize: 12, fontWeight: 600, color: '#E4E4E7' }),
            makeFrame({
              name: 'Trigger',
              width: 280,
              height: 40,
              bg: '#18181B',
              cornerRadius: 8,
              stroke: '#3F3F46',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Product Designer', fontSize: 13, fontWeight: 500, color: '#FAFAFA' }),
                makeText({ text: '▾', width: 14, fontSize: 12, color: '#A1A1AA', textAlign: 'center' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'inp-comment-textarea',
    categoryId: 'inputs',
    name: 'Comment Textarea',
    description: 'Multi-line comment composer with character count and submit',
    width: 340,
    height: 132,
    layoutMode: 'vertical',
    tags: ['textarea', 'comment', 'input', 'form'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Comment Textarea',
          x,
          y,
          width: 340,
          height: 132,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#3F3F46',
          layoutMode: 'vertical',
          padding: 12,
          itemSpacing: 10,
          primaryAxisAlign: 'space-between',
          children: [
            makeText({
              text: 'Leave a comment or @mention a teammate...',
              width: 316,
              height: 58,
              fontSize: 13,
              fontWeight: 400,
              color: '#71717A',
            }),
            makeFrame({
              name: 'Footer',
              width: 316,
              height: 30,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: '0 / 500', fontSize: 11, fontWeight: 500, color: '#71717A' }),
                makePill('Post Comment', '#6366F1', '#FFFFFF', { height: 28, px: 12, radius: 7, fontSize: 11 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'inp-toggle-row',
    categoryId: 'inputs',
    name: 'Toggle Switch Row',
    description: 'Settings row with title, description, and active switch',
    width: 320,
    height: 60,
    layoutMode: 'horizontal',
    tags: ['toggle', 'switch', 'settings', 'control'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Toggle Switch Row',
          x,
          y,
          width: 320,
          height: 60,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [10, 14, 10, 14],
          itemSpacing: 12,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Labels',
              width: 220,
              height: 38,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Auto-Save Changes', fontSize: 13, fontWeight: 600, color: '#FAFAFA' }),
                makeText({ text: 'Sync edits automatically to cloud', fontSize: 11, fontWeight: 400, color: '#A1A1AA' }),
              ],
            }),
            makeFrame({
              name: 'Switch Track',
              width: 44,
              height: 24,
              bg: '#6366F1',
              cornerRadius: 999,
              layoutMode: 'horizontal',
              padding: 3,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [makeCircle({ name: 'Thumb', size: 18, color: '#FFFFFF' })],
            }),
          ],
        })
      ),
  },
  {
    id: 'inp-checkbox-item',
    categoryId: 'inputs',
    name: 'Checkbox Item',
    description: 'Checked checkbox row with primary label',
    width: 260,
    height: 36,
    layoutMode: 'horizontal',
    tags: ['checkbox', 'form', 'control', 'input'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Checkbox Item',
          x,
          y,
          width: 260,
          height: 36,
          bg: 'transparent',
          layoutMode: 'horizontal',
          padding: [0, 8, 0, 8],
          itemSpacing: 10,
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Box',
              width: 18,
              height: 18,
              bg: '#6366F1',
              cornerRadius: 5,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: '✓', width: 12, fontSize: 11, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' })],
            }),
            makeText({ text: 'Accept terms and privacy policy', fontSize: 13, fontWeight: 500, color: '#E4E4E7' }),
          ],
        })
      ),
  },
  {
    id: 'inp-radio-card',
    categoryId: 'inputs',
    name: 'Radio Selection Card',
    description: 'Selectable plan card with active radio indicator and price',
    width: 300,
    height: 76,
    layoutMode: 'horizontal',
    tags: ['radio', 'card', 'selection', 'pricing'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Radio Selection Card',
          x,
          y,
          width: 300,
          height: 76,
          bg: '#1E1B4B',
          cornerRadius: 12,
          stroke: '#6366F1',
          strokeWidth: 1.5,
          layoutMode: 'horizontal',
          padding: 16,
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeCircle({ name: 'Radio Ring', size: 18, color: '#6366F1', stroke: '#C7D2FE', strokeWidth: 3 }),
            makeFrame({
              name: 'Info',
              width: 180,
              height: 38,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Pro Workspace', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }),
                makeText({ text: 'Unlimited projects & tokens', fontSize: 11, fontWeight: 400, color: '#C7D2FE' }),
              ],
            }),
            makeText({ text: '$19/mo', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }),
          ],
        })
      ),
  },
  {
    id: 'inp-otp-row',
    categoryId: 'inputs',
    name: 'OTP Code Row',
    description: '6-digit verification code input group',
    width: 304,
    height: 52,
    layoutMode: 'horizontal',
    tags: ['otp', 'verification', 'code', 'auth'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'OTP Code Row',
          x,
          y,
          width: 304,
          height: 52,
          bg: 'transparent',
          layoutMode: 'horizontal',
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: ['4', '8', '2', '•', '•', '•'].map((digit, i) =>
            makeFrame({
              name: `Digit ${i + 1}`,
              width: 44,
              height: 50,
              bg: '#18181B',
              cornerRadius: 10,
              stroke: i === 3 ? '#6366F1' : '#3F3F46',
              strokeWidth: i === 3 ? 1.5 : 1,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({
                  text: digit,
                  width: 20,
                  fontSize: 18,
                  fontWeight: 700,
                  color: digit === '•' ? '#52525B' : '#FFFFFF',
                  textAlign: 'center',
                }),
              ],
            })
          ),
        })
      ),
  },
  {
    id: 'inp-range-slider',
    categoryId: 'inputs',
    name: 'Range Slider Row',
    description: 'Labeled opacity/value slider with numeric readout',
    width: 280,
    height: 56,
    layoutMode: 'vertical',
    tags: ['slider', 'range', 'control', 'input'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Range Slider Row',
          x,
          y,
          width: 280,
          height: 56,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: [10, 14, 10, 14],
          itemSpacing: 10,
          children: [
            makeFrame({
              name: 'Header',
              width: 252,
              height: 18,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Layer Opacity', fontSize: 12, fontWeight: 600, color: '#E4E4E7' }),
                makeText({ text: '75%', fontSize: 12, fontWeight: 600, color: '#818CF8' }),
              ],
            }),
            makeFrame({
              name: 'Track',
              width: 252,
              height: 6,
              bg: '#27272A',
              cornerRadius: 999,
              layoutMode: 'horizontal',
              counterAxisAlign: 'center',
              children: [
                makeRect({ name: 'Fill', width: 188, height: 6, color: '#6366F1', cornerRadius: 999 }),
              ],
            }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 6. CARDS & CONTENT (10)
// ---------------------------------------------------------------------------

const CARDS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'crd-kpi-metric',
    categoryId: 'cards',
    name: 'KPI Metric Card',
    description: 'Analytics stat card with delta pill and comparison caption',
    width: 260,
    height: 132,
    layoutMode: 'vertical',
    tags: ['kpi', 'metric', 'analytics', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'KPI Metric Card',
          x,
          y,
          width: 260,
          height: 132,
          bg: '#16161A',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 18,
          itemSpacing: 10,
          children: [
            makeFrame({
              name: 'Top Row',
              width: 224,
              height: 24,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Monthly Revenue', fontSize: 12, fontWeight: 500, color: '#A1A1AA' }),
                makePill('+14.2%', '#052E16', '#4ADE80', { height: 22, px: 8, fontSize: 10 }),
              ],
            }),
            makeText({ text: '$48,920', fontSize: 28, fontWeight: 800, color: '#FFFFFF' }),
            makeText({ text: 'vs. $42,830 last month', fontSize: 11, fontWeight: 400, color: '#71717A' }),
          ],
        })
      ),
  },
  {
    id: 'crd-pro-pricing',
    categoryId: 'cards',
    name: 'Pro Pricing Card',
    description: 'SaaS subscription tier card with feature checklist and CTA',
    width: 290,
    height: 310,
    layoutMode: 'vertical',
    tags: ['pricing', 'saas', 'tier', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Pro Pricing Card',
          x,
          y,
          width: 290,
          height: 310,
          bg: '#18181B',
          cornerRadius: 16,
          stroke: '#6366F1',
          strokeWidth: 1.5,
          shadow: true,
          layoutMode: 'vertical',
          padding: 22,
          itemSpacing: 14,
          children: [
            makeFrame({
              name: 'Header',
              width: 246,
              height: 24,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Pro Plan', fontSize: 16, fontWeight: 700, color: '#FFFFFF' }),
                makePill('Popular', '#312E81', '#C7D2FE', { height: 22, px: 8, fontSize: 10 }),
              ],
            }),
            makeText({ text: '$24 / month', fontSize: 28, fontWeight: 800, color: '#FFFFFF' }),
            makeDivider(246),
            ...[
              '✓  Unlimited design files',
              '✓  Shared component libraries',
              '✓  Token sync & CSS export',
              '✓  Priority email support',
            ].map((feat) => makeText({ text: feat, fontSize: 12, fontWeight: 500, color: '#D4D4D8' })),
            makeSpacer(4, 6, false),
            makeFrame({
              name: 'CTA',
              width: 246,
              height: 38,
              bg: '#6366F1',
              cornerRadius: 10,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: 'Upgrade to Pro', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' })],
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-feature-icon',
    categoryId: 'cards',
    name: 'Feature Icon Card',
    description: 'Marketing feature card with icon chip, heading, and body copy',
    width: 280,
    height: 164,
    layoutMode: 'vertical',
    tags: ['feature', 'marketing', 'icon', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Feature Icon Card',
          x,
          y,
          width: 280,
          height: 164,
          bg: '#16161A',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 20,
          itemSpacing: 12,
          children: [
            makeIconChip('⚡', '#312E81', '#A5B4FC', 36, 10),
            makeText({ text: 'Instant Auto-Layout', fontSize: 15, fontWeight: 700, color: '#FFFFFF' }),
            makeText({
              text: 'Frames adapt cleanly to content changes with zero manual nudging.',
              width: 240,
              height: 36,
              fontSize: 12,
              fontWeight: 400,
              color: '#A1A1AA',
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-user-profile',
    categoryId: 'cards',
    name: 'User Profile Card',
    description: 'Member card with avatar, role subtitle, and Follow button',
    width: 280,
    height: 144,
    layoutMode: 'vertical',
    tags: ['profile', 'user', 'member', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'User Profile Card',
          x,
          y,
          width: 280,
          height: 144,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 18,
          itemSpacing: 14,
          children: [
            makeFrame({
              name: 'Top',
              width: 244,
              height: 44,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 12,
              counterAxisAlign: 'center',
              children: [
                makeCircle({ size: 42, color: '#EC4899' }),
                makeFrame({
                  name: 'Details',
                  width: 170,
                  height: 38,
                  bg: 'transparent',
                  layoutMode: 'vertical',
                  itemSpacing: 2,
                  children: [
                    makeText({ text: 'Maya Lin', fontSize: 14, fontWeight: 700, color: '#FFFFFF' }),
                    makeText({ text: 'Staff Product Designer', fontSize: 11, fontWeight: 400, color: '#A1A1AA' }),
                  ],
                }),
              ],
            }),
            makeFrame({
              name: 'Actions',
              width: 244,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              children: [
                makePill('Follow', '#6366F1', '#FFFFFF', { height: 32, px: 16, radius: 8, fontSize: 12 }),
                makePill('Message', '#27272A', '#E4E4E7', { height: 32, px: 14, radius: 8, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-product-store',
    categoryId: 'cards',
    name: 'Product Store Card',
    description: 'E-commerce product card with thumbnail, title, price, and add button',
    width: 250,
    height: 274,
    layoutMode: 'vertical',
    tags: ['product', 'ecommerce', 'shop', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Product Store Card',
          x,
          y,
          width: 250,
          height: 274,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 12,
          children: [
            makeRect({ name: 'Product Image', width: 222, height: 140, color: '#27272A', cornerRadius: 10 }),
            makeFrame({
              name: 'Meta',
              width: 222,
              height: 38,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              children: [
                makeText({ text: 'Studio Headphones M2', fontSize: 14, fontWeight: 600, color: '#FFFFFF' }),
                makeText({ text: 'Matte Obsidian · Wireless', fontSize: 11, fontWeight: 400, color: '#A1A1AA' }),
              ],
            }),
            makeFrame({
              name: 'Price Row',
              width: 222,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: '$249', fontSize: 16, fontWeight: 800, color: '#FFFFFF' }),
                makePill('+ Add', '#FFFFFF', '#09090B', { height: 30, px: 12, radius: 8, fontSize: 11 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-testimonial',
    categoryId: 'cards',
    name: 'Testimonial Card',
    description: 'Social proof quote card with stars and author attribution',
    width: 320,
    height: 174,
    layoutMode: 'vertical',
    tags: ['testimonial', 'quote', 'review', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Testimonial Card',
          x,
          y,
          width: 320,
          height: 174,
          bg: '#16161A',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 20,
          itemSpacing: 12,
          children: [
            makeText({ text: '★★★★★', fontSize: 13, fontWeight: 700, color: '#FBBF24' }),
            makeText({
              text: '"VC-Canvas cut our design-to-code handoff time in half across every sprint."',
              width: 280,
              height: 44,
              fontSize: 13,
              fontWeight: 500,
              color: '#F4F4F5',
            }),
            makeFrame({
              name: 'Author',
              width: 280,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeCircle({ size: 28, color: '#38BDF8' }),
                makeText({ text: 'Jordan Lee · VP Design, Linearis', fontSize: 11, fontWeight: 500, color: '#A1A1AA' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-article-media',
    categoryId: 'cards',
    name: 'Article Media Card',
    description: 'Editorial blog card with cover placeholder, tag, and read time',
    width: 300,
    height: 258,
    layoutMode: 'vertical',
    tags: ['article', 'blog', 'media', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Article Media Card',
          x,
          y,
          width: 300,
          height: 258,
          bg: '#16161A',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 12,
          children: [
            makeRect({ name: 'Cover', width: 272, height: 126, color: '#1E293B', cornerRadius: 10 }),
            makePill('Design Systems', '#1E1B4B', '#A5B4FC', { height: 22, px: 8, fontSize: 10 }),
            makeText({ text: 'Scaling Design Tokens Across Platforms', width: 272, fontSize: 14, fontWeight: 700, color: '#FFFFFF' }),
            makeText({ text: '6 min read · Nov 2026', fontSize: 11, fontWeight: 400, color: '#71717A' }),
          ],
        })
      ),
  },
  {
    id: 'crd-empty-state',
    categoryId: 'cards',
    name: 'Empty State Card',
    description: 'Centered placeholder card for empty lists or zero-data views',
    width: 340,
    height: 210,
    layoutMode: 'vertical',
    tags: ['empty', 'placeholder', 'zero', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Empty State Card',
          x,
          y,
          width: 340,
          height: 210,
          bg: '#141417',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 24,
          itemSpacing: 10,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeIconChip('❖', '#27272A', '#A1A1AA', 42, 12),
            makeText({ text: 'No components yet', fontSize: 15, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }),
            makeText({
              text: 'Create your first reusable component to share across pages.',
              width: 260,
              height: 32,
              fontSize: 12,
              fontWeight: 400,
              color: '#A1A1AA',
              textAlign: 'center',
            }),
            makePill('+ Create Component', '#6366F1', '#FFFFFF', { height: 32, px: 14, radius: 8, fontSize: 12 }),
          ],
        })
      ),
  },
  {
    id: 'crd-kanban-task',
    categoryId: 'cards',
    name: 'Kanban Task Card',
    description: 'Project board task card with priority pill, title, and assignee',
    width: 272,
    height: 136,
    layoutMode: 'vertical',
    tags: ['kanban', 'task', 'jira', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Kanban Task Card',
          x,
          y,
          width: 272,
          height: 136,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 10,
          children: [
            makeFrame({
              name: 'Tags',
              width: 244,
              height: 22,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makePill('High Priority', '#450A0A', '#FCA5A5', { height: 22, px: 8, fontSize: 10 }),
                makeText({ text: 'CF-214', fontSize: 11, fontWeight: 600, color: '#71717A' }),
              ],
            }),
            makeText({ text: 'Implement Auto-Layout Drop Preview', width: 244, fontSize: 13, fontWeight: 600, color: '#FAFAFA' }),
            makeFrame({
              name: 'Footer',
              width: 244,
              height: 26,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: '💬 4   📎 2', fontSize: 11, fontWeight: 500, color: '#A1A1AA' }),
                makeCircle({ size: 24, color: '#6366F1' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'crd-virtual-debit',
    categoryId: 'cards',
    name: 'Virtual Debit Card',
    description: 'Fintech dark card with chip, masked PAN, and cardholder name',
    width: 320,
    height: 190,
    layoutMode: 'vertical',
    tags: ['fintech', 'debit', 'credit', 'card'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Virtual Debit Card',
          x,
          y,
          width: 320,
          height: 190,
          bg: '#1E1B4B',
          cornerRadius: 16,
          stroke: '#4F46E5',
          shadow: true,
          layoutMode: 'vertical',
          padding: 20,
          itemSpacing: 18,
          primaryAxisAlign: 'space-between',
          children: [
            makeFrame({
              name: 'Top',
              width: 280,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeRect({ name: 'Chip', width: 34, height: 24, color: '#FBBF24', cornerRadius: 5 }),
                makeText({ text: 'FORGE PAY', fontSize: 12, fontWeight: 800, color: '#C7D2FE', letterSpacing: 1.2 }),
              ],
            }),
            makeText({ text: '••••   ••••   ••••   4829', fontSize: 18, fontWeight: 700, color: '#FFFFFF', letterSpacing: 1.5 }),
            makeFrame({
              name: 'Bottom',
              width: 280,
              height: 30,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'ALEX RIVERA', fontSize: 12, fontWeight: 600, color: '#E0E7FF' }),
                makeText({ text: '09/29', fontSize: 12, fontWeight: 600, color: '#C7D2FE' }),
              ],
            }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 7. MODALS & POPOVERS (7)
// ---------------------------------------------------------------------------

const MODALS_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'mod-confirm-delete',
    categoryId: 'modals',
    name: 'Confirm Delete Modal',
    description: 'Destructive confirmation dialog with cancel and delete actions',
    width: 380,
    height: 188,
    layoutMode: 'vertical',
    tags: ['modal', 'dialog', 'delete', 'confirm'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Confirm Delete Modal',
          x,
          y,
          width: 380,
          height: 188,
          bg: '#18181B',
          cornerRadius: 16,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'vertical',
          padding: 22,
          itemSpacing: 14,
          children: [
            makeFrame({
              name: 'Header',
              width: 336,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('!', '#7F1D1D', '#FCA5A5', 28, 999),
                makeText({ text: 'Delete Workspace?', fontSize: 16, fontWeight: 700, color: '#FFFFFF' }),
              ],
            }),
            makeText({
              text: 'This action cannot be undone. All 24 files and component libraries will be permanently removed.',
              width: 336,
              height: 38,
              fontSize: 12,
              fontWeight: 400,
              color: '#A1A1AA',
            }),
            makeFrame({
              name: 'Footer',
              width: 336,
              height: 36,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              children: [
                makePill('Cancel', '#27272A', '#E4E4E7', { height: 34, px: 14, radius: 8, fontSize: 12 }),
                makePill('Delete Forever', '#DC2626', '#FFFFFF', { height: 34, px: 14, radius: 8, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'mod-sign-in',
    categoryId: 'modals',
    name: 'Sign-In Modal',
    description: 'Authentication dialog with email/password inputs and CTA',
    width: 360,
    height: 300,
    layoutMode: 'vertical',
    tags: ['modal', 'login', 'auth', 'signin'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Sign-In Modal',
          x,
          y,
          width: 360,
          height: 300,
          bg: '#16161A',
          cornerRadius: 16,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'vertical',
          padding: 24,
          itemSpacing: 14,
          children: [
            makeText({ text: 'Welcome back', fontSize: 18, fontWeight: 700, color: '#FFFFFF' }),
            makeText({ text: 'Sign in to continue to VC-Canvas', fontSize: 12, fontWeight: 400, color: '#A1A1AA' }),
            makeFrame({
              name: 'Email Input',
              width: 312,
              height: 40,
              bg: '#09090B',
              cornerRadius: 8,
              stroke: '#3F3F46',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              counterAxisAlign: 'center',
              children: [makeText({ text: 'alex@acme.dev', fontSize: 13, color: '#E4E4E7' })],
            }),
            makeFrame({
              name: 'Password Input',
              width: 312,
              height: 40,
              bg: '#09090B',
              cornerRadius: 8,
              stroke: '#3F3F46',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              counterAxisAlign: 'center',
              children: [makeText({ text: '••••••••••', fontSize: 13, color: '#E4E4E7' })],
            }),
            makeFrame({
              name: 'Submit',
              width: 312,
              height: 40,
              bg: '#6366F1',
              cornerRadius: 10,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [makeText({ text: 'Sign In', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' })],
            }),
          ],
        })
      ),
  },
  {
    id: 'mod-command-palette',
    categoryId: 'modals',
    name: 'Command Palette Modal',
    description: 'Spotlight-style ⌘K quick launcher with grouped commands',
    width: 460,
    height: 260,
    layoutMode: 'vertical',
    tags: ['command', 'palette', 'spotlight', 'modal'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Command Palette Modal',
          x,
          y,
          width: 460,
          height: 260,
          bg: '#18181B',
          cornerRadius: 14,
          stroke: '#3F3F46',
          shadow: true,
          layoutMode: 'vertical',
          padding: 14,
          itemSpacing: 10,
          children: [
            makeFrame({
              name: 'Search Row',
              width: 432,
              height: 40,
              bg: '#09090B',
              cornerRadius: 8,
              stroke: '#27272A',
              layoutMode: 'horizontal',
              padding: [0, 12, 0, 12],
              itemSpacing: 8,
              counterAxisAlign: 'center',
              children: [
                makeText({ text: '⌘', width: 16, fontSize: 13, color: '#818CF8', textAlign: 'center' }),
                makeText({ text: 'Type a command or search...', fontSize: 13, color: '#71717A', layoutSizingHorizontal: 'fill' }),
                makePill('ESC', '#27272A', '#A1A1AA', { height: 20, px: 6, radius: 5, fontSize: 9 }),
              ],
            }),
            makeDivider(432),
            ...[
              { name: 'Insert Auto-Layout Frame', key: '⇧A', active: true },
              { name: 'Create Component', key: '⌥⌘K', active: false },
              { name: 'Toggle Design Tokens', key: '⌘T', active: false },
              { name: 'Export Selection as PNG', key: '⇧⌘E', active: false },
            ].map((cmd) =>
              makeFrame({
                name: cmd.name,
                width: 432,
                height: 36,
                bg: cmd.active ? '#27272A' : 'transparent',
                cornerRadius: 8,
                layoutMode: 'horizontal',
                padding: [0, 12, 0, 12],
                primaryAxisAlign: 'space-between',
                counterAxisAlign: 'center',
                children: [
                  makeText({ text: cmd.name, fontSize: 12, fontWeight: 500, color: cmd.active ? '#FFFFFF' : '#D4D4D8' }),
                  makePill(cmd.key, '#18181B', '#A1A1AA', { height: 22, px: 7, radius: 5, fontSize: 10 }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'mod-share-access',
    categoryId: 'modals',
    name: 'Share Access Modal',
    description: 'Collaboration invite modal with email field and member list',
    width: 400,
    height: 240,
    layoutMode: 'vertical',
    tags: ['share', 'invite', 'collaboration', 'modal'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Share Access Modal',
          x,
          y,
          width: 400,
          height: 240,
          bg: '#18181B',
          cornerRadius: 16,
          stroke: '#27272A',
          shadow: true,
          layoutMode: 'vertical',
          padding: 20,
          itemSpacing: 14,
          children: [
            makeText({ text: 'Share "Design System v2"', fontSize: 15, fontWeight: 700, color: '#FFFFFF' }),
            makeFrame({
              name: 'Invite Row',
              width: 360,
              height: 38,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              children: [
                makeFrame({
                  name: 'Input',
                  width: 270,
                  height: 38,
                  bg: '#09090B',
                  cornerRadius: 8,
                  stroke: '#3F3F46',
                  layoutMode: 'horizontal',
                  padding: [0, 12, 0, 12],
                  counterAxisAlign: 'center',
                  layoutSizingHorizontal: 'fill',
                  children: [makeText({ text: 'Add people by email...', fontSize: 12, color: '#71717A' })],
                }),
                makePill('Invite', '#6366F1', '#FFFFFF', { height: 38, px: 14, radius: 8, fontSize: 12 }),
              ],
            }),
            makeDivider(360),
            makeFrame({
              name: 'Member 1',
              width: 360,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Maya Lin (maya@acme.dev)', fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
                makePill('Can edit', '#27272A', '#A1A1AA', { height: 24, px: 8, radius: 6, fontSize: 10 }),
              ],
            }),
            makeFrame({
              name: 'Member 2',
              width: 360,
              height: 34,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Sam Patel (sam@acme.dev)', fontSize: 12, fontWeight: 500, color: '#E4E4E7' }),
                makePill('Can view', '#27272A', '#A1A1AA', { height: 24, px: 8, radius: 6, fontSize: 10 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'mod-upgrade-pro',
    categoryId: 'modals',
    name: 'Upgrade Pro Modal',
    description: 'Paywall upsell dialog highlighting Pro plan benefits',
    width: 380,
    height: 230,
    layoutMode: 'vertical',
    tags: ['upgrade', 'paywall', 'pro', 'modal'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Upgrade Pro Modal',
          x,
          y,
          width: 380,
          height: 230,
          bg: '#1E1B4B',
          cornerRadius: 16,
          stroke: '#6366F1',
          shadow: true,
          layoutMode: 'vertical',
          padding: 24,
          itemSpacing: 12,
          children: [
            makePill('PRO FEATURE', '#312E81', '#C7D2FE', { height: 22, px: 8, fontSize: 10 }),
            makeText({ text: 'Unlock Unlimited Team Libraries', fontSize: 17, fontWeight: 700, color: '#FFFFFF' }),
            makeText({
              text: 'Publish shared tokens, variants, and real-time multiplayer editing for your whole org.',
              width: 332,
              height: 36,
              fontSize: 12,
              color: '#C7D2FE',
            }),
            makeFrame({
              name: 'Buttons',
              width: 332,
              height: 38,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              children: [
                makePill('Start 14-Day Trial', '#FFFFFF', '#1E1B4B', { height: 36, px: 16, radius: 9, fontSize: 12 }),
                makePill('Maybe Later', 'transparent', '#C7D2FE', { height: 36, px: 12, radius: 9, fontSize: 12 }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'mod-filter-popover',
    categoryId: 'modals',
    name: 'Filter Popover',
    description: 'Compact floating popover for status filtering',
    width: 230,
    height: 190,
    layoutMode: 'vertical',
    tags: ['popover', 'filter', 'dropdown', 'menu'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Filter Popover',
          x,
          y,
          width: 230,
          height: 190,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#3F3F46',
          shadow: true,
          layoutMode: 'vertical',
          padding: 12,
          itemSpacing: 8,
          children: [
            makeText({ text: 'Filter by Status', fontSize: 11, fontWeight: 700, color: '#A1A1AA' }),
            makeDivider(206),
            ...[
              { label: 'Active', color: '#22C55E', checked: true },
              { label: 'In Review', color: '#F59E0B', checked: true },
              { label: 'Archived', color: '#71717A', checked: false },
            ].map((s) =>
              makeFrame({
                name: s.label,
                width: 206,
                height: 30,
                bg: s.checked ? '#27272A' : 'transparent',
                cornerRadius: 7,
                layoutMode: 'horizontal',
                padding: [0, 8, 0, 8],
                itemSpacing: 8,
                counterAxisAlign: 'center',
                children: [
                  makeCircle({ size: 8, color: s.color }),
                  makeText({ text: s.label, fontSize: 12, fontWeight: 500, color: '#FAFAFA', layoutSizingHorizontal: 'fill' }),
                  makeText({ text: s.checked ? '✓' : '', width: 14, fontSize: 11, color: '#818CF8', textAlign: 'center' }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'mod-context-menu',
    categoryId: 'modals',
    name: 'Context Menu Popover',
    description: 'Right-click action menu with keyboard shortcuts',
    width: 220,
    height: 196,
    layoutMode: 'vertical',
    tags: ['context', 'menu', 'popover', 'right-click'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Context Menu Popover',
          x,
          y,
          width: 220,
          height: 196,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#3F3F46',
          shadow: true,
          layoutMode: 'vertical',
          padding: 6,
          itemSpacing: 2,
          children: [
            ...[
              { label: 'Duplicate', key: '⌘D', danger: false },
              { label: 'Create Component', key: '⌥⌘K', danger: false },
              { label: 'Copy Styles', key: '⌥⌘C', danger: false },
              { label: 'Bring to Front', key: ']', danger: false },
            ].map((item) =>
              makeFrame({
                name: item.label,
                width: 208,
                height: 30,
                bg: item.label === 'Duplicate' ? '#6366F1' : 'transparent',
                cornerRadius: 6,
                layoutMode: 'horizontal',
                padding: [0, 10, 0, 10],
                primaryAxisAlign: 'space-between',
                counterAxisAlign: 'center',
                children: [
                  makeText({ text: item.label, fontSize: 12, fontWeight: 500, color: '#FFFFFF' }),
                  makeText({ text: item.key, fontSize: 10, fontWeight: 500, color: item.label === 'Duplicate' ? '#E0E7FF' : '#71717A' }),
                ],
              })
            ),
            makeDivider(208),
            makeFrame({
              name: 'Delete',
              width: 208,
              height: 30,
              bg: 'transparent',
              cornerRadius: 6,
              layoutMode: 'horizontal',
              padding: [0, 10, 0, 10],
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Delete', fontSize: 12, fontWeight: 500, color: '#F87171' }),
                makeText({ text: '⌫', fontSize: 10, color: '#F87171' }),
              ],
            }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 8. TABLES, LISTS & FEEDS (7)
// ---------------------------------------------------------------------------

const TABLES_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'tbl-data-row',
    categoryId: 'tables',
    name: 'Data Table Row',
    description: 'Structured table row with avatar, email, status pill, and amount',
    width: 640,
    height: 54,
    layoutMode: 'horizontal',
    tags: ['table', 'row', 'data', 'list'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Data Table Row',
          x,
          y,
          width: 640,
          height: 54,
          bg: '#16161A',
          cornerRadius: 10,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Customer',
              width: 200,
              height: 32,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 10,
              counterAxisAlign: 'center',
              children: [
                makeCircle({ size: 28, color: '#6366F1' }),
                makeText({ text: 'Liam Carter', fontSize: 13, fontWeight: 600, color: '#FFFFFF' }),
              ],
            }),
            makeText({ text: 'liam@acme.io', width: 160, fontSize: 12, color: '#A1A1AA' }),
            makePill('Paid', '#052E16', '#4ADE80', { height: 22, px: 10, fontSize: 10 }),
            makeText({ text: '$1,240.00', width: 84, fontSize: 13, fontWeight: 700, color: '#FFFFFF', textAlign: 'right' }),
          ],
        })
      ),
  },
  {
    id: 'tbl-activity-timeline',
    categoryId: 'tables',
    name: 'Activity Timeline Item',
    description: 'Audit log / activity feed row with icon badge and timestamp',
    width: 380,
    height: 62,
    layoutMode: 'horizontal',
    tags: ['activity', 'timeline', 'feed', 'log'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Activity Timeline Item',
          x,
          y,
          width: 380,
          height: 62,
          bg: '#16161A',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [10, 14, 10, 14],
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeIconChip('✦', '#312E81', '#A5B4FC', 32, 999),
            makeFrame({
              name: 'Copy',
              width: 250,
              height: 36,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              layoutSizingHorizontal: 'fill',
              children: [
                makeText({ text: 'Published v2.4 Design System', fontSize: 13, fontWeight: 600, color: '#FAFAFA' }),
                makeText({ text: 'by Elena Vance · 14 minutes ago', fontSize: 11, color: '#71717A' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'tbl-chat-bubble',
    categoryId: 'tables',
    name: 'Chat Message Bubble',
    description: 'Messenger bubble with sender name, copy, and timestamp',
    width: 310,
    height: 82,
    layoutMode: 'vertical',
    tags: ['chat', 'message', 'bubble', 'feed'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Chat Message Bubble',
          x,
          y,
          width: 310,
          height: 82,
          bg: '#1E1B4B',
          cornerRadius: [14, 14, 14, 4],
          stroke: '#4338CA',
          layoutMode: 'vertical',
          padding: [10, 14, 10, 14],
          itemSpacing: 4,
          children: [
            makeFrame({
              name: 'Meta',
              width: 282,
              height: 18,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Maya Lin', fontSize: 11, fontWeight: 700, color: '#A5B4FC' }),
                makeText({ text: '10:42 AM', fontSize: 10, color: '#818CF8' }),
              ],
            }),
            makeText({
              text: 'Looks super clean! Ready to ship this to production.',
              width: 282,
              height: 34,
              fontSize: 12,
              color: '#FFFFFF',
            }),
          ],
        })
      ),
  },
  {
    id: 'tbl-leaderboard-row',
    categoryId: 'tables',
    name: 'Leaderboard Row',
    description: 'Ranked list item with position badge, user, and score',
    width: 340,
    height: 52,
    layoutMode: 'horizontal',
    tags: ['leaderboard', 'rank', 'list', 'row'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Leaderboard Row',
          x,
          y,
          width: 340,
          height: 52,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 14],
          itemSpacing: 12,
          counterAxisAlign: 'center',
          children: [
            makeIconChip('#1', '#F59E0B', '#09090B', 26, 8),
            makeCircle({ size: 28, color: '#EC4899' }),
            makeText({ text: 'Sofia Chen', fontSize: 13, fontWeight: 600, color: '#FFFFFF', layoutSizingHorizontal: 'fill' }),
            makeText({ text: '2,840 pts', fontSize: 12, fontWeight: 700, color: '#FBBF24' }),
          ],
        })
      ),
  },
  {
    id: 'tbl-pricing-comparison',
    categoryId: 'tables',
    name: 'Pricing Comparison Row',
    description: 'Feature matrix row comparing Free, Pro, and Enterprise tiers',
    width: 560,
    height: 46,
    layoutMode: 'horizontal',
    tags: ['pricing', 'comparison', 'table', 'matrix'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Pricing Comparison Row',
          x,
          y,
          width: 560,
          height: 46,
          bg: '#141417',
          cornerRadius: 8,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 16,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Custom Design Tokens', width: 200, fontSize: 13, fontWeight: 500, color: '#E4E4E7' }),
            makeText({ text: '—', width: 64, fontSize: 13, color: '#52525B', textAlign: 'center' }),
            makeText({ text: '✓', width: 64, fontSize: 14, fontWeight: 700, color: '#4ADE80', textAlign: 'center' }),
            makeText({ text: 'Unlimited', width: 80, fontSize: 12, fontWeight: 600, color: '#818CF8', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'tbl-pagination-bar',
    categoryId: 'tables',
    name: 'Pagination Bar',
    description: 'Horizontal page selector with active page highlight',
    width: 312,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['pagination', 'pages', 'table', 'navigation'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Pagination Bar',
          x,
          y,
          width: 312,
          height: 40,
          bg: '#18181B',
          cornerRadius: 10,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 8, 0, 8],
          itemSpacing: 6,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: ['‹', '1', '2', '3', '…', '12', '›'].map((p) =>
            makeFrame({
              name: `Page ${p}`,
              width: 32,
              height: 28,
              bg: p === '2' ? '#6366F1' : 'transparent',
              cornerRadius: 6,
              layoutMode: 'horizontal',
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({
                  text: p,
                  width: 24,
                  fontSize: 12,
                  fontWeight: p === '2' ? 700 : 500,
                  color: p === '2' ? '#FFFFFF' : '#A1A1AA',
                  textAlign: 'center',
                }),
              ],
            })
          ),
        })
      ),
  },
  {
    id: 'tbl-progress-row',
    categoryId: 'tables',
    name: 'Progress Bar Row',
    description: 'Task or quota completion row with percentage bar',
    width: 320,
    height: 56,
    layoutMode: 'vertical',
    tags: ['progress', 'bar', 'percentage', 'status'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Progress Bar Row',
          x,
          y,
          width: 320,
          height: 56,
          bg: '#18181B',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: [10, 14, 10, 14],
          itemSpacing: 8,
          children: [
            makeFrame({
              name: 'Header',
              width: 292,
              height: 18,
              bg: 'transparent',
              layoutMode: 'horizontal',
              primaryAxisAlign: 'space-between',
              counterAxisAlign: 'center',
              children: [
                makeText({ text: 'Design QA Checklist', fontSize: 12, fontWeight: 600, color: '#FAFAFA' }),
                makeText({ text: '68%', fontSize: 12, fontWeight: 700, color: '#34D399' }),
              ],
            }),
            makeFrame({
              name: 'Bar Track',
              width: 292,
              height: 8,
              bg: '#27272A',
              cornerRadius: 999,
              layoutMode: 'horizontal',
              children: [makeRect({ name: 'Bar Fill', width: 198, height: 8, color: '#10B981', cornerRadius: 999 })],
            }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 9. BADGES, TAGS & AVATARS (8)
// ---------------------------------------------------------------------------

const BADGES_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'bdg-status-pill',
    categoryId: 'badges',
    name: 'Status Pill Badge',
    description: 'Green live status pill with glowing indicator dot',
    width: 108,
    height: 28,
    layoutMode: 'horizontal',
    tags: ['badge', 'status', 'pill', 'live'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Status Pill Badge',
          x,
          y,
          width: 108,
          height: 28,
          bg: '#052E16',
          cornerRadius: 999,
          stroke: '#166534',
          layoutMode: 'horizontal',
          padding: [0, 12, 0, 10],
          itemSpacing: 6,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeCircle({ size: 7, color: '#4ADE80' }),
            makeText({ text: 'Operational', fontSize: 11, fontWeight: 600, color: '#86EFAC' }),
          ],
        })
      ),
  },
  {
    id: 'bdg-filter-chip',
    categoryId: 'badges',
    name: 'Filter Tag Chip',
    description: 'Removable filter tag with close icon',
    width: 118,
    height: 30,
    layoutMode: 'horizontal',
    tags: ['tag', 'chip', 'filter', 'removable'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Filter Tag Chip',
          x,
          y,
          width: 118,
          height: 30,
          bg: '#27272A',
          cornerRadius: 8,
          stroke: '#3F3F46',
          layoutMode: 'horizontal',
          padding: [0, 10, 0, 10],
          itemSpacing: 8,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: 'Auto-Layout', fontSize: 11, fontWeight: 600, color: '#FAFAFA' }),
            makeText({ text: '✕', width: 12, fontSize: 10, color: '#A1A1AA', textAlign: 'center' }),
          ],
        })
      ),
  },
  {
    id: 'bdg-avatar-stack',
    categoryId: 'badges',
    name: 'Avatar Group Stack',
    description: 'Team member avatar row with +5 overflow counter',
    width: 164,
    height: 36,
    layoutMode: 'horizontal',
    tags: ['avatar', 'group', 'team', 'stack'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Avatar Group Stack',
          x,
          y,
          width: 164,
          height: 36,
          bg: 'transparent',
          layoutMode: 'horizontal',
          itemSpacing: 4,
          counterAxisAlign: 'center',
          children: [
            makeCircle({ size: 32, color: '#6366F1', stroke: '#09090B', strokeWidth: 2 }),
            makeCircle({ size: 32, color: '#EC4899', stroke: '#09090B', strokeWidth: 2 }),
            makeCircle({ size: 32, color: '#10B981', stroke: '#09090B', strokeWidth: 2 }),
            makeIconChip('+5', '#27272A', '#E4E4E7', 32, 999),
          ],
        })
      ),
  },
  {
    id: 'bdg-online-avatar',
    categoryId: 'badges',
    name: 'Online User Avatar',
    description: 'User avatar chip with name and green online indicator',
    width: 156,
    height: 40,
    layoutMode: 'horizontal',
    tags: ['avatar', 'online', 'user', 'presence'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Online User Avatar',
          x,
          y,
          width: 156,
          height: 40,
          bg: '#18181B',
          cornerRadius: 999,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 14, 0, 6],
          itemSpacing: 8,
          counterAxisAlign: 'center',
          children: [
            makeCircle({ size: 28, color: '#8B5CF6' }),
            makeText({ text: 'Elena V.', fontSize: 12, fontWeight: 600, color: '#FAFAFA', layoutSizingHorizontal: 'fill' }),
            makeCircle({ size: 8, color: '#22C55E' }),
          ],
        })
      ),
  },
  {
    id: 'bdg-shortcut-keycap',
    categoryId: 'badges',
    name: 'Shortcut Keycap Badge',
    description: 'Keyboard shortcut key combination pill',
    width: 82,
    height: 28,
    layoutMode: 'horizontal',
    tags: ['shortcut', 'keycap', 'kbd', 'badge'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Shortcut Keycap Badge',
          x,
          y,
          width: 82,
          height: 28,
          bg: '#18181B',
          cornerRadius: 7,
          stroke: '#3F3F46',
          layoutMode: 'horizontal',
          padding: [0, 8, 0, 8],
          itemSpacing: 4,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makePill('⌘', '#27272A', '#E4E4E7', { height: 20, px: 6, radius: 4, fontSize: 10 }),
            makePill('⇧P', '#27272A', '#E4E4E7', { height: 20, px: 6, radius: 4, fontSize: 10 }),
          ],
        })
      ),
  },
  {
    id: 'bdg-counter',
    categoryId: 'badges',
    name: 'Counter Badge',
    description: 'Compact numeric notification pill',
    width: 36,
    height: 24,
    layoutMode: 'horizontal',
    tags: ['counter', 'badge', 'number', 'notification'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Counter Badge',
          x,
          y,
          width: 36,
          height: 24,
          bg: '#EF4444',
          cornerRadius: 999,
          layoutMode: 'horizontal',
          padding: [0, 8, 0, 8],
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [makeText({ text: '12', fontSize: 11, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' })],
        })
      ),
  },
  {
    id: 'bdg-verified',
    categoryId: 'badges',
    name: 'Verified Badge',
    description: 'Blue checkmark verification pill for profiles and orgs',
    width: 110,
    height: 28,
    layoutMode: 'horizontal',
    tags: ['verified', 'check', 'trust', 'badge'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Verified Badge',
          x,
          y,
          width: 110,
          height: 28,
          bg: '#172554',
          cornerRadius: 999,
          stroke: '#1D4ED8',
          layoutMode: 'horizontal',
          padding: [0, 10, 0, 8],
          itemSpacing: 6,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeIconChip('✓', '#3B82F6', '#FFFFFF', 16, 999),
            makeText({ text: 'Verified', fontSize: 11, fontWeight: 600, color: '#BFDBFE' }),
          ],
        })
      ),
  },
  {
    id: 'bdg-star-rating',
    categoryId: 'badges',
    name: 'Star Rating Row',
    description: '5-star rating pill with numeric score and review count',
    width: 176,
    height: 30,
    layoutMode: 'horizontal',
    tags: ['rating', 'stars', 'reviews', 'badge'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Star Rating Row',
          x,
          y,
          width: 176,
          height: 30,
          bg: '#18181B',
          cornerRadius: 8,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 10, 0, 10],
          itemSpacing: 6,
          primaryAxisAlign: 'center',
          counterAxisAlign: 'center',
          children: [
            makeText({ text: '★★★★★', fontSize: 12, fontWeight: 700, color: '#FBBF24' }),
            makeText({ text: '4.9', fontSize: 12, fontWeight: 700, color: '#FFFFFF' }),
            makeText({ text: '(128)', fontSize: 11, fontWeight: 400, color: '#71717A' }),
          ],
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// 10. TABS, STEPPERS & FOOTERS (6)
// ---------------------------------------------------------------------------

const NAVIGATION_COMPONENTS: ReadyComponentItem[] = [
  {
    id: 'nav-underline-tabs',
    categoryId: 'navigation',
    name: 'Underline Tabs Bar',
    description: 'Horizontal tab strip with active bottom indicator',
    width: 420,
    height: 44,
    layoutMode: 'horizontal',
    tags: ['tabs', 'underline', 'navigation', 'bar'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Underline Tabs Bar',
          x,
          y,
          width: 420,
          height: 44,
          bg: '#141417',
          cornerRadius: 10,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 16, 0, 16],
          itemSpacing: 20,
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Active Tab',
              width: 74,
              height: 44,
              bg: 'transparent',
              layoutMode: 'vertical',
              primaryAxisAlign: 'end',
              counterAxisAlign: 'center',
              itemSpacing: 8,
              children: [
                makeText({ text: 'Overview', fontSize: 13, fontWeight: 600, color: '#FFFFFF', textAlign: 'center' }),
                makeRect({ name: 'Indicator', width: 74, height: 2, color: '#6366F1' }),
              ],
            }),
            makeText({ text: 'Tokens', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
            makeText({ text: 'Exports', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
            makeText({ text: 'Activity', fontSize: 13, fontWeight: 500, color: '#A1A1AA' }),
          ],
        })
      ),
  },
  {
    id: 'nav-pill-tabs',
    categoryId: 'navigation',
    name: 'Pill Tabs Bar',
    description: 'Soft pill-style tab bar for dashboards and settings',
    width: 340,
    height: 42,
    layoutMode: 'horizontal',
    tags: ['tabs', 'pills', 'navigation', 'switch'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Pill Tabs Bar',
          x,
          y,
          width: 340,
          height: 42,
          bg: '#18181B',
          cornerRadius: 999,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: 4,
          itemSpacing: 4,
          counterAxisAlign: 'center',
          children: [
            makePill('All Files', '#6366F1', '#FFFFFF', { height: 34, px: 14, fontSize: 12 }),
            makePill('Shared', 'transparent', '#A1A1AA', { height: 34, px: 14, fontSize: 12 }),
            makePill('Archived', 'transparent', '#A1A1AA', { height: 34, px: 14, fontSize: 12 }),
          ],
        })
      ),
  },
  {
    id: 'nav-horizontal-stepper',
    categoryId: 'navigation',
    name: '3-Step Horizontal Stepper',
    description: 'Onboarding progress stepper with completed, active, and pending steps',
    width: 480,
    height: 52,
    layoutMode: 'horizontal',
    tags: ['stepper', 'wizard', 'onboarding', 'progress'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: '3-Step Horizontal Stepper',
          x,
          y,
          width: 480,
          height: 52,
          bg: '#16161A',
          cornerRadius: 12,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [0, 18, 0, 18],
          itemSpacing: 12,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            makeFrame({
              name: 'Step 1',
              width: 96,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('✓', '#16A34A', '#FFFFFF', 24, 999),
                makeText({ text: 'Account', fontSize: 12, fontWeight: 600, color: '#DCFCE7' }),
              ],
            }),
            makeRect({ name: 'Line 1', width: 32, height: 2, color: '#6366F1' }),
            makeFrame({
              name: 'Step 2',
              width: 108,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('2', '#6366F1', '#FFFFFF', 24, 999),
                makeText({ text: 'Workspace', fontSize: 12, fontWeight: 700, color: '#FFFFFF' }),
              ],
            }),
            makeRect({ name: 'Line 2', width: 32, height: 2, color: '#27272A' }),
            makeFrame({
              name: 'Step 3',
              width: 84,
              height: 28,
              bg: 'transparent',
              layoutMode: 'horizontal',
              itemSpacing: 8,
              counterAxisAlign: 'center',
              children: [
                makeIconChip('3', '#27272A', '#71717A', 24, 999),
                makeText({ text: 'Invite', fontSize: 12, fontWeight: 500, color: '#71717A' }),
              ],
            }),
          ],
        })
      ),
  },
  {
    id: 'nav-vertical-stepper',
    categoryId: 'navigation',
    name: 'Vertical Stepper',
    description: 'Vertical setup checklist with step descriptions',
    width: 280,
    height: 184,
    layoutMode: 'vertical',
    tags: ['stepper', 'vertical', 'checklist', 'setup'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Vertical Stepper',
          x,
          y,
          width: 280,
          height: 184,
          bg: '#16161A',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'vertical',
          padding: 18,
          itemSpacing: 14,
          children: [
            ...[
              { num: '✓', title: 'Connect repository', sub: 'GitHub synced', bg: '#16A34A', fg: '#FFFFFF' },
              { num: '2', title: 'Configure tokens', sub: 'In progress', bg: '#6366F1', fg: '#FFFFFF' },
              { num: '3', title: 'Publish library', sub: 'Pending', bg: '#27272A', fg: '#71717A' },
            ].map((s) =>
              makeFrame({
                name: s.title,
                width: 244,
                height: 38,
                bg: 'transparent',
                layoutMode: 'horizontal',
                itemSpacing: 12,
                counterAxisAlign: 'center',
                children: [
                  makeIconChip(s.num, s.bg, s.fg, 26, 999),
                  makeFrame({
                    name: 'Copy',
                    width: 180,
                    height: 34,
                    bg: 'transparent',
                    layoutMode: 'vertical',
                    itemSpacing: 1,
                    children: [
                      makeText({ text: s.title, fontSize: 13, fontWeight: 600, color: '#FAFAFA' }),
                      makeText({ text: s.sub, fontSize: 11, color: '#71717A' }),
                    ],
                  }),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'nav-multi-column-footer',
    categoryId: 'navigation',
    name: 'Multi-Column Footer',
    description: 'Website footer with brand summary and 3 navigation columns',
    width: 760,
    height: 180,
    layoutMode: 'horizontal',
    tags: ['footer', 'website', 'columns', 'links'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Multi-Column Footer',
          x,
          y,
          width: 760,
          height: 180,
          bg: '#09090B',
          cornerRadius: 14,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: 28,
          itemSpacing: 32,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'start',
          children: [
            makeFrame({
              name: 'Brand Col',
              width: 220,
              height: 90,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 8,
              children: [
                makeText({ text: 'VC-Canvas', fontSize: 15, fontWeight: 800, color: '#FFFFFF' }),
                makeText({ text: 'Design, prototype & ship interfaces faster.', width: 210, height: 34, fontSize: 12, color: '#71717A' }),
              ],
            }),
            ...[
              { heading: 'Product', links: ['Features', 'Templates', 'Changelog'] },
              { heading: 'Company', links: ['About', 'Careers', 'Blog'] },
              { heading: 'Legal', links: ['Privacy', 'Terms', 'Security'] },
            ].map((col) =>
              makeFrame({
                name: col.heading,
                width: 110,
                height: 110,
                bg: 'transparent',
                layoutMode: 'vertical',
                itemSpacing: 8,
                children: [
                  makeText({ text: col.heading, fontSize: 12, fontWeight: 700, color: '#FFFFFF' }),
                  ...col.links.map((l) => makeText({ text: l, fontSize: 12, color: '#A1A1AA' })),
                ],
              })
            ),
          ],
        })
      ),
  },
  {
    id: 'nav-mobile-bottom-tabs',
    categoryId: 'navigation',
    name: 'Mobile Bottom Tab Bar',
    description: '4-tab mobile navigation bar with active home indicator',
    width: 390,
    height: 64,
    layoutMode: 'horizontal',
    tags: ['mobile', 'tabbar', 'bottom', 'navigation'],
    createNode: (x, y) =>
      finalizeAutoLayout(
        makeFrame({
          name: 'Mobile Bottom Tab Bar',
          x,
          y,
          width: 390,
          height: 64,
          bg: '#18181B',
          cornerRadius: 16,
          stroke: '#27272A',
          layoutMode: 'horizontal',
          padding: [8, 16, 8, 16],
          itemSpacing: 8,
          primaryAxisAlign: 'space-between',
          counterAxisAlign: 'center',
          children: [
            { icon: '⌂', label: 'Home', active: true },
            { icon: '⌕', label: 'Explore', active: false },
            { icon: '❖', label: 'Library', active: false },
            { icon: '☺', label: 'Profile', active: false },
          ].map((tab) =>
            makeFrame({
              name: tab.label,
              width: 72,
              height: 44,
              bg: 'transparent',
              layoutMode: 'vertical',
              itemSpacing: 2,
              primaryAxisAlign: 'center',
              counterAxisAlign: 'center',
              children: [
                makeText({
                  text: tab.icon,
                  width: 24,
                  height: 20,
                  fontSize: 15,
                  fontWeight: 700,
                  color: tab.active ? '#818CF8' : '#71717A',
                  textAlign: 'center',
                }),
                makeText({
                  text: tab.label,
                  fontSize: 10,
                  fontWeight: tab.active ? 700 : 500,
                  color: tab.active ? '#FFFFFF' : '#71717A',
                  textAlign: 'center',
                }),
              ],
            })
          ),
        })
      ),
  },
];

// ---------------------------------------------------------------------------
// Catalog Assembly & Public API
// ---------------------------------------------------------------------------

const CATEGORIES: ReadyComponentCategory[] = [
  {
    id: 'buttons',
    name: 'Buttons & Actions',
    shortName: 'Buttons',
    description: 'Primary CTAs, ghost buttons, FABs, split buttons & segmented controls',
    accentColor: '#6366F1',
    components: BUTTONS_COMPONENTS,
  },
  {
    id: 'headers',
    name: 'Headers & Navbars',
    shortName: 'Headers',
    description: 'SaaS navbars, dashboard bars, hero headers & breadcrumbs',
    accentColor: '#3B82F6',
    components: HEADERS_COMPONENTS,
  },
  {
    id: 'sidebars',
    name: 'Sidebars & Panels',
    shortName: 'Sidebars',
    description: 'App navigation sidebars, inspectors, facets & notification panels',
    accentColor: '#8B5CF6',
    components: SIDEBARS_COMPONENTS,
  },
  {
    id: 'toasters',
    name: 'Toasters, Alerts & Banners',
    shortName: 'Toasters',
    description: 'Success/error toasts, warning banners, callouts & cookie bars',
    accentColor: '#10B981',
    components: TOASTERS_COMPONENTS,
  },
  {
    id: 'inputs',
    name: 'Inputs, Forms & Controls',
    shortName: 'Inputs',
    description: 'Text fields, search bars, selects, toggles, OTP & sliders',
    accentColor: '#06B6D4',
    components: INPUTS_COMPONENTS,
  },
  {
    id: 'cards',
    name: 'Cards & Content',
    shortName: 'Cards',
    description: 'KPI metrics, pricing tiers, profiles, products & kanban cards',
    accentColor: '#EC4899',
    components: CARDS_COMPONENTS,
  },
  {
    id: 'modals',
    name: 'Modals & Popovers',
    shortName: 'Modals',
    description: 'Confirm dialogs, sign-in modals, command palettes & context menus',
    accentColor: '#F59E0B',
    components: MODALS_COMPONENTS,
  },
  {
    id: 'tables',
    name: 'Tables, Lists & Feeds',
    shortName: 'Tables',
    description: 'Data rows, timelines, chat bubbles, leaderboards & pagination',
    accentColor: '#14B8A6',
    components: TABLES_COMPONENTS,
  },
  {
    id: 'badges',
    name: 'Badges, Tags & Avatars',
    shortName: 'Badges',
    description: 'Status pills, filter chips, avatar stacks, keycaps & ratings',
    accentColor: '#F97316',
    components: BADGES_COMPONENTS,
  },
  {
    id: 'navigation',
    name: 'Tabs, Steppers & Footers',
    shortName: 'Tabs',
    description: 'Underline/pill tabs, horizontal & vertical steppers, footers',
    accentColor: '#A855F7',
    components: NAVIGATION_COMPONENTS,
  },
];

const ALL_COMPONENTS: ReadyComponentItem[] = CATEGORIES.flatMap((c) => c.components);
const COMPONENT_BY_ID: Map<string, ReadyComponentItem> = new Map(
  ALL_COMPONENTS.map((c) => [c.id, c])
);

export class ReadyComponentsCatalog {
  static getCategories(): ReadyComponentCategory[] {
    return CATEGORIES;
  }

  static getAllComponents(): ReadyComponentItem[] {
    return ALL_COMPONENTS;
  }

  static getComponentById(id: string): ReadyComponentItem | undefined {
    return COMPONENT_BY_ID.get(id);
  }

  static search(query: string): ReadyComponentItem[] {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COMPONENTS;
    return ALL_COMPONENTS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryId.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
}
