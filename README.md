<div align="center">
  <img src="webpage/images/icon.png" alt="VC-Canvas Studio Logo" width="88" height="88" />
  <h1>VC-Canvas Studio</h1>
  <p>
    <strong>Offline-First Vector Design Suite &amp; AI-Native Prototyping Engine</strong>
  </p>
  <p>
    Built with Electron, React, TypeScript &amp; HTML5 Canvas — zero cloud lock-in, zero telemetry, native Model Context Protocol (MCP).
  </p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-8b5cf6.svg?style=flat-square" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11%20x64-0ea5e9.svg?style=flat-square" alt="Platform Windows x64" />
    <img src="https://img.shields.io/badge/Version-1.0.0-10b981.svg?style=flat-square" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/MCP-JSON--RPC%202.0-6366f1.svg?style=flat-square" alt="MCP Native" />
    <img src="https://img.shields.io/badge/Tests-264%20Passing-22c55e.svg?style=flat-square" alt="Tests Passing" />
  </p>

  <p>
    <a href="https://venkateshcreations.github.io/VC-Canvas/"><strong>Live Showcase</strong></a> &nbsp;•&nbsp;
    <a href="https://github.com/venkateshcreations/VC-Canvas/raw/main/release/VC-Canvas%20Studio%20Setup%201.0.0.exe"><strong>Download Installer (Windows x64)</strong></a> &nbsp;•&nbsp;
    <a href="https://github.com/venkateshcreations/VC-Canvas/raw/main/release/VC-Canvas%20Studio%201.0.0.exe"><strong>Portable (.exe)</strong></a> &nbsp;•&nbsp;
    <a href="https://venkateshcreations.github.io/portfolio/"><strong>Creator Portfolio</strong></a>
  </p>
</div>

<br />

<div align="center">
  <img src="webpage/images/img-1.png" alt="VC-Canvas Studio — Infinite Vector Canvas & AI Workspace Studio" width="100%" />
</div>

---

## Why VC-Canvas Studio?

| | Traditional Cloud Design Tools | **VC-Canvas Studio** |
|---|---|---|
| **Privacy & Ownership** | Cloud-hosted files & telemetry | **100% Local-First** (`.vccanvas` JSON files on your disk) |
| **Pricing** | Per-seat monthly subscriptions | **Free & Open Source** (MIT License) |
| **AI & Agent Control** | Closed, rate-limited assistants | **Native MCP Command Center** (STDIO & HTTP/SSE, local & cloud) |
| **Prototyping & Templates** | Separate plugins or paywalled tiers | **Built-in Flow Engine** + **8 Multi-Screen Vertical Templates** |

---

## Download for Windows (`v1.0.0`)

Pre-built Windows 10 & 11 (x64) binaries are available directly in [`release/`](release/):

| Package | Size | Direct Download | Notes |
|---|---|---|---|
| **Windows NSIS Installer** | `86.67 MB` | [Download `VC-Canvas Studio Setup 1.0.0.exe`](https://github.com/venkateshcreations/VC-Canvas/raw/main/release/VC-Canvas%20Studio%20Setup%201.0.0.exe) | Installs with Start Menu & Desktop shortcuts |
| **Portable Executable** | `78.75 MB` | [Download `VC-Canvas Studio 1.0.0.exe`](https://github.com/venkateshcreations/VC-Canvas/raw/main/release/VC-Canvas%20Studio%201.0.0.exe) | Zero-install standalone executable |

> **Note (Windows SmartScreen):** Because these community builds are currently unsigned, Windows Defender SmartScreen may show *"Windows protected your PC"* on first launch. Click **More info → Run anyway** to launch.

---

## Interface & Feature Showcase

<table>
  <tr>
    <td width="50%">
      <img src="webpage/images/img-2.png" alt="Icons & Graphics Library" width="100%" />
      <p align="center"><strong>Icons &amp; Graphics Library</strong> — 153+ Lucide vector icons, custom SVG/PNG import, stroke &amp; color controls.</p>
    </td>
    <td width="50%">
      <img src="webpage/images/img-3.png" alt="Assets & Ready Components" width="100%" />
      <p align="center"><strong>Assets &amp; Ready Components</strong> — 82+ Auto-Layout UI components, Design Tokens &amp; FinTech template.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="webpage/images/img-4.png" alt="MCP Command Center" width="100%" />
      <p align="center"><strong>MCP Command Center</strong> — Connect local STDIO &amp; HTTP/SSE MCP servers with live tool discovery.</p>
    </td>
    <td width="50%">
      <img src="webpage/images/img-5.png" alt="Interactive Prototyping" width="100%" />
      <p align="center"><strong>Interactive Prototyping</strong> — Visual flow noodles, Smart Animate transitions &amp; overlays.</p>
    </td>
  </tr>
</table>

---

## Core Capabilities

### 1. Infinite Vector & Masking Engine
- Hardware-accelerated HTML5 2D Canvas with Quadtree spatial indexing (`SpatialIndex.ts`) for smooth 60 FPS pan/zoom (`Space + Drag`, `Ctrl + +/-`, `Ctrl + 0`).
- Full Figma-parity creation tools: **Frame** (`F`), **Rectangle** (`R`), **Ellipse** (`O`), **Line** (`L`), **Pen** (`P`), **Pencil**, **Polygon**, **Star**, **Text** (`T`), and **Hand** (`H`).
- **Layer Masking** supporting `Vector`, `Alpha`, and `Luminance` mask modes, Boolean operations (`Union`, `Subtract`, `Intersect`, `Exclude`), and smart rulers/guides with pixel snapping.

### 2. Design Systems, Variants & Auto Layout
- Master **Components**, linked **Instances** with non-destructive overrides, and **Variant Matrices** (`ComponentEngine.ts`).
- **Flexbox Auto Layout** supporting horizontal, vertical, and grid modes, gap, 4-sided padding, alignment, and `Fixed` / `Hug` / `Fill` sizing constraints.
- Global **Design Tokens** (`TokenManager.ts`) for colors, typography, spacing, and radii, plus multi-stop linear/radial gradients, blend modes, and drop/inner shadows.

### 3. Interactive Prototyping & Presentation Mode
- Wire frames and interactive components visually in **Prototype** mode with `On Click`, `Hover`, and `Drag` triggers.
- Transitions including `Instant`, `Dissolve`, `Slide In`, and `Smart Animate`, plus modal **Overlays** (`open-overlay` / `close-overlay`) and back navigation.
- Present flows fullscreen (`Ctrl + P`) or in the floating interactive preview window.

### 4. Native MCP & AI Design Assistant
- Built-in **MCP Command Center** (`Ctrl + M`) supporting JSON-RPC 2.0 over **STDIO** and **HTTP/SSE**, plus a standalone Node MCP server ([`scripts/vccanvas-mcp-server.mjs`](scripts/vccanvas-mcp-server.mjs)) so external AI agents can inspect and design directly on your canvas.
- **AI Design Assistant** (`Ctrl + J`) supporting local models (Ollama) and cloud providers with undo-safe canvas generation and WCAG contrast checks.

### 5. Multi-Format Export & Code Generation
- Export frames or selections to **PNG** (`1x`–`4x`), **JPG**, **WebP**, **SVG**, and **PDF**.
- Generate clean **React TSX**, **Tailwind CSS**, and **CSS** tokens directly from selected layers.

---

## Built-in Vertical Templates (`templates/`)

Open any template directly from **`File → Open Template`** inside VC-Canvas Studio:

| Template | Vertical | Screens | Key Demonstrated Capabilities |
|---|---|---|---|
| [`FinTech_Mobile_App.vccanvas`](templates/FinTech_Mobile_App.vccanvas) | FinTech Mobile | 4 | Gradient cards, transfer flow, confirmation overlay |
| [`SaaS_Analytics_Pro.vccanvas`](templates/SaaS_Analytics_Pro.vccanvas) | SaaS Dashboard | 3 | Desktop KPI grids, charts, navigation flows |
| [`ECommerce_Checkout_Flow.vccanvas`](templates/ECommerce_Checkout_Flow.vccanvas) | E-Commerce | 3 | Product cards, cart drawer, checkout modal |
| [`HealthCare_Patient_Portal.vccanvas`](templates/HealthCare_Patient_Portal.vccanvas) | Healthcare | 3 | Masked doctor avatar, vitals cards, booking overlay |
| [`Travel_Booking_App.vccanvas`](templates/Travel_Booking_App.vccanvas) | Travel | 3 | Masked hero banner, star ratings, reservation summary |
| [`FoodDelivery_App.vccanvas`](templates/FoodDelivery_App.vccanvas) | Food Delivery | 3 | Promo gradients, restaurant menu, live order tracker |
| [`EdTech_Course_Platform.vccanvas`](templates/EdTech_Course_Platform.vccanvas) | EdTech | 3 | Vertical auto-layout syllabus, video player, quiz overlay |
| [`AI_Workspace_Studio.vccanvas`](templates/AI_Workspace_Studio.vccanvas) | AI Studio | 3 | Vector node graph, model settings drawer, prompt library |

---

## Project Structure

```text
VC-Canvas Studio/
├── electron/               # Electron main process & preload bridge
├── src/
│   ├── components/         # UI panels, canvas, dialogs, MCP & prototype views
│   └── core/               # CanvasEngine, DocumentStore, ComponentEngine,
│                           # PrototypeEngine, ExportEngine, MCPClient, AI & SVG ops
├── scripts/                # vccanvas-mcp-server.mjs (external MCP server)
├── templates/              # 8 interactive multi-screen .vccanvas templates
├── tests/                  # 39 Vitest suites (264 tests)
├── docs/                   # User, Shortcuts, MCP, Plugin & Architecture guides
├── webpage/                # GitHub Pages marketing site (https://venkateshcreations.github.io/VC-Canvas/)
└── release/                # Packaged Windows x64 installer & portable executables
```

---

## Development & Building

### Prerequisites
- **Node.js** 20+
- **pnpm** 9+ or 10+

### Setup & Run
```powershell
# Install dependencies
pnpm install

# Start Vite web dev server
pnpm run dev

# Build and launch Electron desktop app
pnpm run dev:desktop
```

### Test, Build & Package
```powershell
# Run full automated test suite (Vitest)
pnpm test

# TypeScript check + production Vite bundle
pnpm run build

# Package Windows NSIS installer & portable executable into release/
pnpm run dist:win
```

---

## Documentation

- [User Guide](docs/USER_GUIDE.md) — Tools, auto layout, masking, prototyping & export
- [Keyboard Shortcuts](docs/KEYBOARD_SHORTCUTS.md) — Full shortcut reference
- [MCP Integration Guide](docs/MCP_INTEGRATION_GUIDE.md) — Connecting STDIO / HTTP MCP servers & agents
- [Plugin Developer Guide](docs/PLUGIN_DEVELOPER_GUIDE.md) — Sandboxed plugin SDK & permissions
- [Architecture Reference](docs/ARCHITECTURE.md) — Spatial index, state store & rendering pipeline
- [Troubleshooting](docs/TROUBLESHOOTING.md) — Diagnostics & recovery

---

## Creator & Contact

**Venkatesh Ammireddy**  
*Creative UX Director · AI-Native UX Architect · Design Director*

- **Portfolio & Contact**: [https://venkateshcreations.github.io/portfolio/](https://venkateshcreations.github.io/portfolio/)
- **GitHub**: [@venkateshcreations](https://github.com/venkateshcreations)
- **Marketing Showcase**: [https://venkateshcreations.github.io/VC-Canvas/](https://venkateshcreations.github.io/VC-Canvas/)

---

## License

VC-Canvas Studio is open-source software licensed under the [MIT License](LICENSE).
