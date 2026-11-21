# CanvasForge Studio — Comprehensive User Guide

Welcome to **CanvasForge Studio**, an offline-first, professional desktop vector design, responsive layout, prototyping, and MCP-extensible design platform built for Windows 10 and Windows 11.

---

## Table of Contents
1. [Overview & Core Architecture](#1-overview--core-architecture)
2. [Workspace & Navigation](#2-workspace--navigation)
3. [Vector Design & Shape Tools](#3-vector-design--shape-tools)
4. [Design Properties & Styling](#4-design-properties--styling)
5. [Auto Layout & Responsive Design](#5-auto-layout--responsive-design)
6. [Components & Design Systems](#6-components--design-systems)
7. [Interactive Prototyping](#7-interactive-prototyping)
8. [Multi-Format Import & Export](#8-multi-format-import--export)
9. [Model Context Protocol (MCP) Command Center](#9-model-context-protocol-mcp-command-center)
10. [AI Design Assistant](#10-ai-design-assistant)
11. [Plugin Ecosystem](#11-plugin-ecosystem)
12. [Design-to-Code & Accessibility](#12-design-to-code--accessibility)

---

## 1. Overview & Core Architecture
CanvasForge Studio delivers professional design capabilities without mandatory cloud lock-in, recurring subscriptions, or artificial feature walls:
- **Offline-First & Local Storage**: All project files (`.canvasforge`) remain strictly on your local disk.
- **Hardware-Accelerated Infinite Canvas**: Powered by HTML5 2D Canvas rendering with a 2D Quadtree spatial index (`SpatialIndex.ts`) for real-time viewport culling and high-DPI scaling.
- **Robust Disaster Recovery**: Automatic background snapshotting every 5 seconds guarantees zero data loss upon abrupt system shutdown.

---

## 2. Workspace & Navigation
- **Infinite Canvas**: Pan freely using `Middle-Click + Drag` or holding <kbd>Space</kbd> + dragging.
- **Smooth Zooming**: Use <kbd>Ctrl</kbd> + Mouse Wheel to zoom into specific coordinates (10% to 3200%). Press <kbd>Ctrl+0</kbd> for 100% and <kbd>Ctrl+1</kbd> to zoom-to-fit all artwork.
- **Zoom-Adaptive Rulers**: Press <kbd>Shift+R</kbd> to toggle live horizontal and vertical rulers that automatically adapt tick marks from 100px down to 1px based on the zoom factor.
- **Magnetic Snapping**: Objects snap with 5px threshold to object edges, center points, and canvas bounds, accompanied by live magenta alignment guides.

---

## 3. Vector Design & Shape Tools
- **Rectangle (<kbd>R</kbd>) & Ellipse (<kbd>O</kbd>)**: Drag on canvas to instantiate. Hold <kbd>Shift</kbd> to constrain proportions (1:1 square/circle).
- **Vector Pen Tool (<kbd>P</kbd>)**: Click to lay down anchor points. Drag while clicking to produce smooth cubic Bézier tangent handles. Close paths by clicking the initial anchor.
- **Smooth Pencil Tool (<kbd>Shift+P</kbd>)**: Freehand sketching featuring automatic path simplification algorithms to reduce unnecessary anchor points while preserving natural stroke contours.
- **Typography Tool (<kbd>T</kbd>)**: Click to insert multiline editable text. Customize font families, font sizes (8px to 144px), font weights (300 to 800), line heights, letter spacing, and horizontal/vertical alignments.
- **Bitmap Image Import**: Import PNG, JPG, WebP, and SVG graphics directly onto the canvas with full aspect-ratio scaling and transforms.

---

## 4. Design Properties & Styling
The **Right Inspector** panel provides immediate access to object styling:
- **Multiple Fills**: Combine solid hex colors with opacity controls or multi-stop linear and radial gradients with adjustable angles.
- **Multiple Strokes**: Configure stroke weight, alignment (`inside`, `center`, `outside`), and styles (`solid`, `dashed`, `dotted`).
- **Drop & Inner Shadows**: Add realistic elevation with customizable X/Y offsets, blur radii, spread values, and color/alpha channels.
- **Layer Blur**: Non-destructive Gaussian blur filters.
- **11 Blend Modes**: Normal, Multiply, Screen, Overlay, Darken, Lighten, Color Dodge, Color Burn, Hard Light, Soft Light, Difference.

---

## 5. Auto Layout & Responsive Design
CanvasForge Studio's Flexbox auto layout engine eliminates manual coordinate recalculations:
- **Direction**: Horizontal (`row`) or Vertical (`column`).
- **Alignment**: Align items (`start`, `center`, `end`, `stretch`) and Justify content (`start`, `center`, `end`, `space-between`, `space-around`).
- **Padding & Gaps**: Independent top, right, bottom, and left padding alongside configurable inter-item gap spacing.
- **Wrapping & Constraints**: Automatic flex wrapping with `minWidth`, `maxWidth`, `minHeight`, and `maxHeight` constraints.
- **Device Presets**: Instantiate one-click frames configured for standard viewports:
  - iPhone 16 Pro (393 × 852)
  - iPad Pro 11" (834 × 1194)
  - Desktop 1080p (1920 × 1080)
  - Apple Watch Ultra (410 × 502)

---

## 6. Components & Design Systems
- **Master Components**: Select any frame or element and convert it into a reusable Master Component (`ComponentNode`).
- **Instances**: Create child instances linked dynamically to the master. Instance updates inherit changes automatically from the master component.
- **Instance Overrides**: Modify text strings, fills, or corner radii on individual instances without breaking master link integrity.
- **Variant Matrix**: Organize component states (`default`, `hover`, `active`, `disabled`, `primary`, `secondary`) within a structured Variant Set.
- **Design Tokens**: Centralized repository of brand colors, typography scales, spacing units, and corner radii. Exportable as CSS custom properties or Tailwind configs.

---

## 7. Interactive Prototyping
Transform static designs into clickable prototypes without third-party tools:
- **Interaction Connections**: In Prototype mode, drag interactive Bézier noodles between frames to establish interaction routes.
- **Triggers**: `On Click`, `While Hovering`, `On Drag`, `Mouse Enter`, `Mouse Leave`.
- **Actions**: `Navigate to Frame`, `Open Overlay`, `Close Overlay`, `Back to Previous`.
- **Transitions**: `Instant`, `Dissolve`, `Slide Left`, `Slide Right`, `Slide Up`, `Slide Down` with configurable duration (100ms - 1000ms) and easing curves (`linear`, `ease-in`, `ease-out`, `ease-in-out`).
- **Presentation Player (<kbd>Ctrl+P</kbd>)**: Launch a distraction-free fullscreen presentation player supporting live keyboard navigation and click interactions.

---

## 8. Multi-Format Import & Export
Press <kbd>Ctrl+E</kbd> to open the Export modal:
- **Raster Exports**: PNG at 1x, 2x, 3x, and 4x scale (with optional transparent backgrounds), JPEG with quality compression (0.1 to 1.0), and modern WebP.
- **Vector SVG**: Clean, standards-compliant SVG markup embedding path geometries, gradient definitions, and CSS styles.
- **Binary PDF-1.4**: Direct in-engine PDF generation producing multi-page vector PDF documents without external cloud utilities.
- **Code Tokens**: One-click generation of CSS custom properties (`:root { ... }`) and Tailwind CSS theme extend configuration objects.

---

## 9. Model Context Protocol (MCP) Command Center
Press <kbd>Ctrl+M</kbd> to access the MCP Command Center:
- **Dual Transports**: Connect to local command-line tools via STDIO child processes or remote services via streaming HTTP / Server-Sent Events (SSE).
- **JSON-RPC 2.0 Engine**: Automatic capability handshake (`tools/list`), dynamic schema discovery, and parameter validation.
- **Execution Dialog**: Inspect input schemas, fill dynamic parameters, trigger tool execution, and inspect structured outputs.
- **Zero Artificial Quotas**: CanvasForge Studio imposes no application-level rate limits on MCP tool calls.

---

## 10. AI Design Assistant
Press <kbd>Ctrl+J</kbd> to open the AI Design Assistant:
- **Natural Language Generation**: Generate complete UI components (e.g., "Build a modern dark-mode SaaS pricing card with 3 tiers and auto layout", "Create a responsive analytics stat card").
- **Lo-Fi Wireframe Mode**: Synthesize low-fidelity wireframes using neutral gray fills and blueprint aesthetics.
- **Natural Language Editing**: Select any canvas element and describe changes (e.g., "Make background emerald green and set corner radius to 16px").
- **Design & A11y Audit**: Automatically audit contrast ratios, touch targets, and visual alignment with actionable recommendations.
- **Undo History Integration**: All AI operations execute through the central transaction manager and can be completely reversed via <kbd>Ctrl+Z</kbd>.

---

## 11. Plugin Ecosystem
Access the Plugin Manager via the application toolbar:
- **Secure Sandboxed Runtime**: Plugins execute inside isolated iframe sandboxes communicating through typed postMessage RPC.
- **CanvasForge SDK**: Standardized API methods (`canvasforge.currentPage.selection`, `createRectangle`, `createText`, `createFrame`, `notify`, `showUI`, `commit`).
- **Built-in Core Plugins**:
  - *Vector Icons*: Search and insert Material Design and Feather vector icons.
  - *Lorem Ipsum Copywriter*: Generate realistic placeholder copy (words, sentences, paragraphs).
  - *Live Contrast Inspector*: Real-time WCAG 2.1 compliance checking for selected text and backgrounds.

---

## 12. Design-to-Code & Accessibility
Select any layer and open the **Code** or **A11y** tab in the Right Inspector:
- **Tailwind CSS**: Instant utility class generation representing layout, typography, borders, and effects.
- **React Components**: Production-ready, typed TypeScript React functional components (`React.FC<Props>`).
- **Semantic HTML/CSS**: Clean HTML markup paired with CSS declarations.
- **Accessibility Engine**: WCAG 2.1 Level AA/AAA compliance scoring, contrast ratio calculation, 44x44px minimum touch target validation, and visual tab-order sequence simulation.
- **SVG Optimizer**: Strips redundant metadata and applies precision float rounding to optimize vector asset size.
