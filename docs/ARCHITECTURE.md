# CanvasForge Studio — Technical Architecture Reference

This document details the system design, subsystem partitioning, data models, rendering pipeline, and execution flows of CanvasForge Studio.

---

## 1. System Topology

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Electron Main Process                           │
│  - Frameless Window Management (Win32 Custom Titlebar IPC)            │
│  - Native File Dialogs (Open, Save As, Export Target)                  │
│  - System Menus & Global Keyboard Accelerators                         │
│  - Process Lifecycle & Crash Recovery Hooks                           │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ IPC (Preload Bridge)
┌───────────────────────────────────▼────────────────────────────────────┐
│                      Renderer Process (BrowserWindow)                  │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Zustand Document Store                        │  │
│  │  - Single Source of Truth (`CanvasForgeDocument`)                │  │
│  │  - Page Tree, Scene Nodes, Selections, Active Tool               │  │
│  │  - Viewport State (Zoom, Pan Offset, Rulers, Guides)             │  │
│  └───────────────────┬───────────────────────────────┬──────────────┘  │
│                      │                               │                 │
│  ┌───────────────────▼─────────────┐   ┌─────────────▼──────────────┐  │
│  │    HTML5 High-DPI Canvas        │   │    Right Inspector Panel   │  │
│  │    - 2D Transform Matrix        │   │    - Transform & Layout    │  │
│  │    - Spatial Quadtree Culling   │   │    - Fills & Strokes       │  │
│  │    - Snapping & Guide Engine    │   │    - Typography & Effects  │  │
│  │    - Bézier Interaction Noodles │   │    - Code & A11y Engine    │  │
│  └─────────────────────────────────┘   └────────────────────────────┘  │
│                      │                               │                 │
│  ┌───────────────────┴─────────────┐   ┌─────────────┴──────────────┐  │
│  │       MCP Runtime Manager       │   │   Sandboxed Plugin Engine  │  │
│  │  - JSON-RPC 2.0 Client          │   │   - Isolated Iframe Worker │  │
│  │  - STDIO Child Process Bridge   │   │   - Permission Enforcer    │  │
│  │  - Streaming HTTP/SSE Transport │   │   - Global CanvasForge SDK │  │
│  └─────────────────────────────────┘   └────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Core Subsystems

### 2.1 Infinite Canvas & Spatial Quadtree Indexing
- **Coordinate Transformation (`CoordinateTransform.ts`)**:
  Maps screen-space mouse pixel coordinates $(x_s, y_s)$ to world canvas space $(x_w, y_w)$:
  $$x_w = \frac{x_s - \text{panX}}{\text{zoom}}, \quad y_w = \frac{y_s - \text{panY}}{\text{zoom}}$$
- **Spatial Quadtree Partitioning (`SpatialIndex.ts`)**:
  Recursive 2D Quadtree spatial structure partitioning the infinite canvas plane. During each frame render, the engine queries the quadtree with the visible viewport bounding box. Nodes outside the viewport are pruned in $O(\log N)$ time, maintaining 60 FPS even with 10,000+ objects on canvas.
- **Snapping & Magnetic Guides (`SnappingEngine.ts`)**:
  Calculates distance between active node bounds (left, center, right, top, middle, bottom) against all other scene nodes. Snaps within a 5px threshold and generates live magenta guide vectors.

### 2.2 Scene Graph Data Model (`src/core/document/types.ts`)
- Strict immutable TypeScript interfaces:
  - `SceneNode`: Base interface with `id`, `name`, `type`, `x`, `y`, `width`, `height`, `rotation`, `opacity`, `fills`, `strokes`, `effects`.
  - Concrete node specializations:
    - `RectangleNode`: with `cornerRadius`
    - `EllipseNode`
    - `PolygonNode`: with `sides` count
    - `StarNode`: with `points` and `innerRadius`
    - `LineNode` & `ArrowNode`
    - `VectorPathNode`: with SVG `pathData` and `Path2D` cached handles
    - `TextNode`: with typography metrics
    - `ImageNode`: with image bitmap URI and asset hash
    - `FrameNode`: with `layoutMode` (`none` | `flex-row` | `flex-column`), padding, gaps, constraints
    - `ComponentNode`: Master component container
    - `InstanceNode`: Reference link to master component with local property overrides

### 2.3 Auto Layout Engine (`AutoLayoutEngine.ts`)
- Pure algorithmic flexbox layout solver:
  - Evaluates child node bounds based on parent frame direction (`row` or `column`).
  - Resolves `gap`, 4-sided `padding`, `alignItems` (`flex-start`, `center`, `flex-end`, `stretch`), and `justifyContent` (`flex-start`, `center`, `flex-end`, `space-between`).
  - Respects `minWidth`, `maxWidth`, `minHeight`, and `maxHeight` constraints.

### 2.4 Transactional History Manager (`HistoryManager.ts`)
- Delta-based Undo/Redo stack with a configurable capacity (default: 50 states).
- Ensures non-destructive reversibility of all user mutations, AI assistant transformations, and plugin operations.

### 2.5 Model Context Protocol (MCP) Runtime (`MCPManager.ts`)
- Implements the complete MCP 2024-11-05 specification.
- Supports both local STDIO child process communication and streaming HTTP/SSE.
- Dynamic tool discovery via `tools/list` and JSON-RPC 2.0 schema validation.
- Ring-buffer execution history and live diagnostic logging.
- **Zero artificial application-level quotas**.

### 2.6 AI Design Assistant (`AIAssistantEngine.ts`)
- High-level design synthesis engine that converts natural language commands into valid scene graph operations.
- Generates wireframe schemas, SaaS pricing tiers, responsive navbars, analytics dashboards, and accessibility remediations.
- Completely integrated with the document history manager.

### 2.7 Design-to-Code & Accessibility Engine
- `CodeGenerator.ts`: Compiles scene nodes into Tailwind CSS utility classes, React TSX components, or semantic HTML5/CSS3.
- `AccessibilityEngine.ts`: Evaluates WCAG 2.1 compliance, mathematical luminance contrast ratios ($(L_1 + 0.05) / (L_2 + 0.05)$), touch target minimums (44x44px), and reading tab order.
- `SVGOptimizer.ts`: Strips comments, doctypes, and redundant attributes while rounding floating-point numbers.
