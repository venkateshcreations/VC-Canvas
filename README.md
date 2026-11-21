# CanvasForge Studio

<p align="center">
  <strong>Professional, Offline-First Figma-Class Desktop Design Platform for Windows</strong>
</p>

---

## 🚀 Overview

**CanvasForge Studio** is a modern, standalone vector graphics, responsive UI layout, interactive prototyping, and MCP-extensible design platform built specifically for Windows 10 and 11 desktop environments.

Unlike cloud-dependent SaaS alternatives, CanvasForge Studio is **100% offline-first**: all documents, assets, and design histories remain strictly on your local machine with zero telemetry, zero mandatory cloud accounts, and zero subscription walls.

---

## ✨ Core Highlights & Features

- **Infinite High-DPI Canvas**: Hardware-accelerated HTML5 2D Canvas with sub-pixel rendering and 2D Quadtree spatial culling (`SpatialIndex.ts`), maintaining smooth 60 FPS viewport navigation across 10,000+ objects.
- **Precision Vector & Shape Tools**: Vector Pen with cubic Bézier tangent handles, smoothed freehand Pencil with automated simplification, Rectangles, Ellipses, Stars, Polygons, Lines, Arrows, and multiline Typography.
- **Advanced Styling Engine**: Multiple solid and multi-stop gradient fills (linear/radial), inside/center/outside strokes (solid/dashed/dotted), drop & inner shadows, layer blur, and 11 blend modes.
- **Flexbox Auto Layout**: Algorithmic CSS-flex layout engine supporting horizontal/vertical stacking, flex wrapping, 4-sided padding, gap distribution, alignment, and device presets (iPhone 16 Pro, iPad Pro, Desktop 1080p, Apple Watch).
- **Design Systems & Components**: Master components (`ComponentNode`), linked instances with non-destructive property overrides, variant matrices, and global design token managers (colors, typography, spacing, radii).
- **Interactive Prototyping**: Connect frames with interactive Bézier noodles, configure triggers (`On Click`, `Hover`, `Drag`), transitions (`Slide`, `Dissolve`), and present in a distraction-free fullscreen presentation viewer (<kbd>Ctrl+P</kbd>).
- **Multi-Format Export**: Production-ready raster rendering (PNG 1x-4x with transparency, JPG quality control, WebP), clean SVG vector export, binary PDF-1.4 generation, and CSS / Tailwind code token extraction.
- **Model Context Protocol (MCP) Command Center**: Full JSON-RPC 2.0 runtime supporting both local STDIO child processes and streaming HTTP/SSE servers with dynamic tool discovery and zero artificial execution quotas (<kbd>Ctrl+M</kbd>).
- **AI Design Assistant**: Natural language UI generation, lo-fi wireframing, design & WCAG accessibility auditing, and natural language editing integrated directly with document undo history (<kbd>Ctrl+J</kbd>).
- **Sandboxed Plugin Ecosystem**: Isolated iframe sandbox runtime with the official `canvasforge` SDK, permission management, and built-in vector icons, placeholder copy, and contrast inspectors.
- **Design-to-Code & Accessibility**: One-click generation of typed React TSX components, Tailwind CSS classes, semantic HTML/CSS, WCAG 2.1 Level AA/AAA contrast checks, touch target audits, and SVG optimization.

---

## 📦 Windows Installation & Executables

CanvasForge Studio is pre-built for Windows 10 and 11 (x64):

| Package Target | Location | Description |
|---|---|---|
| **Windows NSIS Installer** | [`release/CanvasForge Studio Setup 1.0.0.exe`](file:///release/CanvasForge%20Studio%20Setup%201.0.0.exe) | Standard Windows setup installer with desktop & start menu shortcuts |
| **Portable Executable** | [`release/CanvasForge Studio 1.0.0.exe`](file:///release/CanvasForge%20Studio%201.0.0.exe) | Zero-install standalone executable; run directly from USB or local drive |
| **Unpacked Distribution** | [`release/win-unpacked/CanvasForge Studio.exe`](file:///release/win-unpacked/CanvasForge%20Studio.exe) | Unpacked executable bundle for development and testing |

---

## 🛠️ Development & Building

### Prerequisites
- Node.js 20+
- pnpm 9+ or 10+
- Windows 10/11

### Installation
```powershell
pnpm install
```

### Running Development Server
```powershell
# Web dev mode (Vite)
pnpm run dev

# Electron desktop mode
pnpm run dev:desktop
```

### Running Automated Test Suite
```powershell
pnpm test
```

### Production Build & Packaging
```powershell
# Compile TypeScript and Vite production bundle
pnpm run build

# Package unpacked Windows executable
pnpm run pack

# Package full Windows NSIS installer and portable executable
pnpm run dist:win
```

---

## 📚 Documentation Index

- 📖 **[User Guide](docs/USER_GUIDE.md)**: In-depth manual covering all tools, properties, auto layout, prototyping, and export.
- ⌨️ **[Keyboard Shortcuts Reference](docs/KEYBOARD_SHORTCUTS.md)**: Full cheat sheet of keyboard accelerators.
- 🤖 **[Model Context Protocol (MCP) Integration Guide](docs/MCP_INTEGRATION_GUIDE.md)**: Technical guide for writing and connecting local and remote MCP servers.
- 🔌 **[Plugin Developer Guide](docs/PLUGIN_DEVELOPER_GUIDE.md)**: Architecture, SDK methods, permissions, and plugin development tutorial.
- 🔧 **[Troubleshooting & Diagnostics](docs/TROUBLESHOOTING.md)**: Hardware acceleration flags, disaster recovery, and diagnostic steps.
- 🏛️ **[Technical Architecture Reference](docs/ARCHITECTURE.md)**: Subsystem topologies, Quadtree spatial index, state store, and rendering pipeline.

---

## 📁 Sample Projects & Templates

Explore pre-configured `.canvasforge` project files in the `templates/` directory:
- [`templates/SaaS_Landing_Page.canvasforge`](templates/SaaS_Landing_Page.canvasforge) — Responsive landing page with hero, pricing tiers, badges, and auto layout.
- [`templates/Mobile_Design_System.canvasforge`](templates/Mobile_Design_System.canvasforge) — Mobile buttons, text input fields, and UI atoms.
- [`templates/ECommerce_Dashboard.canvasforge`](templates/ECommerce_Dashboard.canvasforge) — Metric stat cards, revenue charts, and KPI widgets.

---

## 📜 License
CanvasForge Studio is released under the **MIT License**.
