# CanvasForge Studio — Technical Architecture Document

## 1. Executive Summary & Vision

**CanvasForge Studio** is a professional-grade, offline-first, local-first Windows desktop design application inspired by Figma, Penpot, Sketch, and Adobe XD. It provides an unconstrained creative environment for interface design, wireframing, vector graphics, prototyping, and design systems with zero mandatory accounts, subscriptions, or artificial limits.

Key architectural pillars:
- **Offline-First & Local Project Ownership**: Full functionality works without internet connectivity. Projects are saved directly to the local filesystem in a transparent, versioned `.canvasforge` document format.
- **Independent Canvas Rendering Engine**: The graphics and canvas rendering subsystem is decoupled from the UI framework, ensuring high-performance 60 FPS panning, zooming, and manipulation on complex multi-artboard documents.
- **Extensibility & Native Model Context Protocol (MCP)**: Built-in support for MCP servers (via standard STDIO and HTTP transports) allowing design workflow automation and tool interoperability with no artificial execution quotas.
- **Robust Undo/Redo & State Management**: Command/action-based state tracking with deep structural immutability and transactional grouping for continuous interactions (like dragging and resizing).

---

## 2. Technology Stack Selection

| Component | Technology | Rationale |
|---|---|---|
| **Desktop Shell** | **Electron (latest LTS)** | Native Windows windowing, custom titlebar, native menus, dialogs, local filesystem access, and direct child-process execution for MCP STDIO transports without external dependencies. |
| **Frontend Framework** | **React 18 / 19 + TypeScript** | Strongly typed component architecture, high maintainability, rich ecosystem for UI components. |
| **Build Tooling** | **Vite** | Sub-second HMR, optimized bundling, ES module native dev server. |
| **Styling & Theme** | **Tailwind CSS + Custom CSS Variables** | Dark/light theme support, high-density professional Figma-class UI styling, precise layout control. |
| **Icons & UI Primitives** | **Lucide React + Radix UI Primitives** | Accessible, pixel-perfect icon set and unstyled accessible primitives (dialogs, dropdowns, tooltips, context menus). |
| **Canvas Graphics Engine** | **HTML5 Canvas 2D + Custom Mathematical Core** | High performance 2D vector drawing, dynamic devicePixelRatio (Retina/High-DPI) scaling, viewport culling, offscreen render caching, and custom transformation matrix math. |
| **Vector Editing** | **Bézier Math & SVG Path Parser/Generator** | Precise cubic/quadratic Bézier curve calculations, node editing, and path rendering. |
| **State Management** | **Zustand** | Lightweight, performant state management with fine-grained selectors, avoiding unnecessary React re-renders during high-frequency canvas interactions. |
| **Testing** | **Vitest** | Blazing-fast unit and integration testing with native TypeScript support. |
| **File Format** | **JSON-based `.canvasforge` (`.cf`)** | Human-readable, versioned schema with embedded assets, metadata, pages, artboards, and layer trees. |

---

## 3. High-Level Architecture & Process Model

```
+---------------------------------------------------------------------------------+
|                               ELECTRON MAIN PROCESS                             |
|  - Window Lifecycle & Management (BrowserWindow, Frameless with Custom Titlebar) |
|  - Native IPC Handlers: File System (Open, Save, Autosave, Export)              |
|  - Native OS Dialogs (File Open/Save As, Asset Pickers)                        |
|  - MCP Server Host & Process Supervisor (STDIO child_process & HTTP SSE)        |
+---------------------------------------------------------------------------------+
                                       |
                           Secure IPC (Preload Bridge)
                                       |
+---------------------------------------------------------------------------------+
|                              RENDERER PROCESS (UI)                              |
|                                                                                 |
|  +---------------------------------------------------------------------------+  |
|  |                             TOP TOOLBAR                                   |  |
|  |  Logo | App Menu | Tools (Select, Pan, Rect, Ellipse, Vector, Text, ...)  |  |
|  |  Zoom & Coordinates | Undo/Redo | Present | Export | Settings             |  |
|  +---------------------------------------------------------------------------+  |
|  | LEFT SIDEBAR        | CENTER WORKSPACE (INFINITE CANVAS) | RIGHT INSPECTOR|  |
|  | - Pages             | - Virtual Coordinate Space        | - Dimensions   |  |
|  | - Layers Tree       | - DevicePixelRatio Scaling        | - Position (X/Y|  |
|  | - Assets & Library  | - Viewport Culling & Spatial Grid | - Rotation     |  |
|  | - MCP Status Panel  | - Selection & Transform Handles   | - Fill/Stroke  |  |
|  |                     | - Snapping & Alignment Guides     | - Effects/Blur |  |
|  |                     | - CanvasEngine Rendering Loop     | - Typography   |  |
|  +---------------------+------------------------------------+----------------+  |
|  |                             BOTTOM STATUS BAR                             |  |
|  |  Active Tool | Zoom % | Cursor X, Y | Selection Info | Autosave Status    |  |
|  +---------------------------------------------------------------------------+  |
|                                                                                 |
|  +---------------------------------------------------------------------------+  |
|  |                       CORE APPLICATION STATE & ENGINE                     |  |
|  |  - Document Store (Scene Graph: Pages -> Frames -> Shapes -> Text)        |  |
|  |  - Canvas Engine (Transform Matrix, Pan/Zoom, Viewport Culling, 60fps)   |  |
|  |  - History/Undo Manager (Action Stacks, Transactional Commits)           |  |
|  |  - Snapping & Guide Engine (BBox edge/center distance matching)          |  |
|  |  - Tool State Machine (Active tool, pointer event routing)               |  |
|  |  - MCP Client Manager (Tool invocation, prompt/resource listing)         |  |
|  +---------------------------------------------------------------------------+  |
+---------------------------------------------------------------------------------+
```

---

## 4. Scene Graph & Document Object Model

Every CanvasForge project follows a deterministic, versioned tree structure:

```typescript
export interface CanvasForgeDocument {
  version: "1.0.0";
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  activePageId: string;
  pages: DocumentPage[];
  assets: Record<string, AssetDefinition>;
  metadata: DocumentMetadata;
}

export interface DocumentPage {
  id: string;
  name: string;
  nodes: SceneNode[]; // Ordered bottom-to-top (z-index)
  backgroundColor: string;
}

export type SceneNodeType =
  | "frame"
  | "group"
  | "rectangle"
  | "ellipse"
  | "polygon"
  | "star"
  | "line"
  | "arrow"
  | "text"
  | "image"
  | "path";

export interface BaseNode {
  id: string;
  name: string;
  type: SceneNodeType;
  x: number; // World coordinates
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
  children?: SceneNode[]; // For frames and groups
}
```

---

## 5. Mathematical Coordinate System & Transform Pipeline

To allow an infinite workspace with sub-pixel precision and seamless zooming (from 1% to 6400%):
1. **Screen Space**: Raw pixels of the `<canvas>` DOM element relative to client viewport.
2. **Device Pixel Space**: `ScreenPixels * window.devicePixelRatio` for razor-sharp rendering on High-DPI screens.
3. **World Space**: The infinite Cartesian plane where design objects live.
   - Screen to World:
     $$\text{WorldX} = \frac{\text{ScreenX} - \text{PanX}}{\text{Zoom}}$$
     $$\text{WorldY} = \frac{\text{ScreenY} - \text{PanY}}{\text{Zoom}}$$
   - World to Screen:
     $$\text{ScreenX} = \text{WorldX} \times \text{Zoom} + \text{PanX}$$
     $$\text{ScreenY} = \text{WorldY} \times \text{Zoom} + \text{PanY}$$
4. **Viewport Culling**: During each frame render, the engine calculates the current visible World AABB:
   $$\text{AABB}_{\text{visible}} = [\text{WorldX}_{\min}, \text{WorldY}_{\min}, \text{WorldX}_{\max}, \text{WorldY}_{\max}]$$
   Objects whose bounding boxes do not intersect this rectangle are skipped entirely from paint routines.

---

## 6. Interaction Pipeline & Tool State Machine

```
User Pointer / Keyboard Event
             │
             ▼
    [Tool State Machine]
      ├── Tool: 'select'
      │     ├── Over transform handle? ──> Resize / Rotate mode
      │     ├── Over node body? ─────────> Drag / Move mode (with Snapping Engine)
      │     └── Over empty canvas? ──────> Marquee Multi-selection / Pan (if Space/Middle)
      ├── Tool: 'hand' ──────────────────> Viewport Pan
      ├── Tool: 'rectangle' / 'ellipse' ─> Drag-to-Create Shape with live preview
      ├── Tool: 'text' ──────────────────> Click to place inline text editor
      └── Tool: 'pen' ───────────────────> Bézier node path placement & curve tensioning
             │
             ▼
    [Canvas Engine Render Loop] (RequestAnimationFrame)
             │
             ▼
    [History / Undo Manager] (Committed on pointer up / debounce)
```

---

## 7. MCP (Model Context Protocol) Integration

CanvasForge Studio integrates a dedicated, unthrottled MCP manager:
1. **Transport Drivers**:
   - **STDIO Transport**: Electron main process spawns subprocesses (`node:child_process`) and connects via JSON-RPC 2.0 over standard input and standard output.
   - **Streamable HTTP / SSE Transport**: Direct asynchronous HTTP streaming for remote or networked MCP servers.
2. **Capabilities**:
   - Protocol negotiation & handshake (`initialize`).
   - Dynamic tool discovery (`tools/list`).
   - Tool execution (`tools/call`) with live streaming logs, execution timing, parameter inspection, and cancellation token support.
   - Resource reading and prompt template discovery.
3. **Security Model**: User permission approval prompts for filesystem and shell command execution, with zero application-level artificial execution quotas.

---

## 8. Development Roadmap by Phases

- **Phase 1**: Application Foundation (Desktop Shell, Layout, Menus, Basic Infinite Canvas, Local Project Save/Load/Autosave)
- **Phase 2**: Core Canvas Engine (Zoom/Pan, Selection, Multi-Selection, Drag, Resize, Rotate, Snapping, Guides, Undo/Redo)
- **Phase 3**: Design Tools (Shapes, Bézier Vectors, Pen/Pencil, Typography, Image import)
- **Phase 4**: Design Properties (Fills, Gradients, Strokes, Borders, Shadows, Blur, Blend modes)
- **Phase 5**: Auto Layout & Responsive Design (Flex-like layouts, Constraints, Preset frames)
- **Phase 6**: Components & Design Systems (Master components, Instances, Overrides, Design tokens)
- **Phase 7**: Interactive Prototyping (Connections, Triggers, Transitions, Inline Preview)
- **Phase 8**: Import, Export & Native File Format (PNG, JPG, SVG, PDF, Native `.canvasforge`)
- **Phase 9**: MCP Command Center (Multi-server manager, STDIO/HTTP, Tool execution)
- **Phase 10**: AI Design Assistant (Natural language prompt to design, layout generators)
- **Phase 11**: Plugin System (Plugin sandboxing, API, Custom tools & panels)
- **Phase 12**: Advanced Features (Design-to-code, inspection, accessibility audit)
- **Phase 13**: Quality Assurance & Performance Optimization (Benchmarking, stress tests)
- **Phase 14**: Final Delivery & Packaging (Windows Installer & Portable executables)

---

## 9. Technical Risks & Mitigation Strategies

1. **Risk: Canvas performance degradation with thousands of layers.**
   *Mitigation*: Viewport spatial culling, object virtualization, offscreen canvas bitmap caching for static sub-trees, and minimal React state churn during continuous pointer movement.
2. **Risk: Undo/Redo memory bloat.**
   *Mitigation*: Structural diffing / patch-based history combined with bounded depth history stacks (e.g., 100 levels).
3. **Risk: Subprocess crashes in MCP servers impacting desktop stability.**
   *Mitigation*: Isolate MCP processes in the Electron main supervisor; handle `SIGCHLD` / `exit` / `error` gracefully with reconnection policies and clear UI status badges.
