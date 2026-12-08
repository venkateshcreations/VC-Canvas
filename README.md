# VC-Canvas Studio

<p align="center">
  <strong>Offline-First Vector Design Suite &amp; AI-Native Prototyping Engine for Desktop</strong>
</p>

<p align="center">
  <a href="https://venkateshcreations.github.io/VC-Canvas/">Live Showcase</a> •
  <a href="https://venkateshcreations.github.io/portfolio/">Creator Portfolio</a> •
  <a href="LICENSE">MIT License</a>
</p>

---

## Overview

**VC-Canvas Studio** is an open-source, offline-first vector design, responsive UI layout, interactive prototyping, and Model Context Protocol (MCP) design platform built with Electron, React, TypeScript, and HTML5 Canvas.

All documents (`.vccanvas`), design tokens, components, and version histories remain strictly on your local machine — with zero mandatory cloud accounts, zero telemetry, and zero subscription walls.

---

## Core Features

- **Infinite High-DPI Canvas**: Hardware-accelerated HTML5 2D Canvas with Quadtree spatial indexing, smart guides, rulers, snapping, and smooth 60 FPS navigation.
- **Precision Vector & Shape Tools**: Pen tool with cubic Bézier handles, freehand Pencil, Rectangles, Ellipses, Stars, Polygons, Lines, Arrows, Boolean operations, and Layer Masking (`Vector`, `Alpha`, `Luminance`).
- **Styling & Design Systems**: Multi-stop linear/radial gradients, inside/center/outside strokes, drop & inner shadows, blend modes, master Components with Variants & overrides, and global Design Tokens.
- **Flexbox Auto Layout**: Horizontal, vertical, and grid auto-layout with padding, gap, alignment, hug/fill/fixed sizing, and device frame presets.
- **Interactive Prototyping**: Visual flow connections (`On Click`, `Hover`, `Drag`), transitions (`Instant`, `Dissolve`, `Slide In`, `Smart Animate`), overlays, and fullscreen Presentation Mode (`Ctrl+P`).
- **8 Built-in Vertical Templates**: Ready-to-explore multi-screen interactive templates across FinTech, SaaS, E-Commerce, Healthcare, Travel, Food Delivery, EdTech, and AI Workspace (`File -> Open Template`).
- **Model Context Protocol (MCP) Command Center**: Native JSON-RPC 2.0 MCP integration supporting local STDIO and HTTP/SSE servers plus an offline/local/cloud AI Design Assistant.
- **Multi-Format Export & Code Gen**: Export PNG (`1x`–`4x`), JPG, WebP, SVG, PDF, and React/Tailwind/CSS code.

---

## Development & Building

### Prerequisites
- Node.js 20+
- pnpm 9+ or 10+

### Installation
```powershell
pnpm install
```

### Running Locally
```powershell
# Web dev mode (Vite)
pnpm run dev

# Electron desktop mode
pnpm run dev:desktop
```

### Running Tests & Typecheck
```powershell
pnpm test
pnpm run build
```

### Windows Packaging
```powershell
# Package unpacked Windows app
pnpm run pack

# Build Windows NSIS installer & portable executable into release/
pnpm run dist:win
```

---

## Built-in Vertical Templates (`templates/`)

| Template | Vertical | Screens |
|---|---|---|
| [`templates/FinTech_Mobile_App.vccanvas`](templates/FinTech_Mobile_App.vccanvas) | FinTech Mobile | 4 screens |
| [`templates/SaaS_Analytics_Pro.vccanvas`](templates/SaaS_Analytics_Pro.vccanvas) | SaaS Dashboard | 3 screens |
| [`templates/ECommerce_Checkout_Flow.vccanvas`](templates/ECommerce_Checkout_Flow.vccanvas) | E-Commerce | 3 screens |
| [`templates/HealthCare_Patient_Portal.vccanvas`](templates/HealthCare_Patient_Portal.vccanvas) | Healthcare | 3 screens |
| [`templates/Travel_Booking_App.vccanvas`](templates/Travel_Booking_App.vccanvas) | Travel | 3 screens |
| [`templates/FoodDelivery_App.vccanvas`](templates/FoodDelivery_App.vccanvas) | Food Delivery | 3 screens |
| [`templates/EdTech_Course_Platform.vccanvas`](templates/EdTech_Course_Platform.vccanvas) | EdTech | 3 screens |
| [`templates/AI_Workspace_Studio.vccanvas`](templates/AI_Workspace_Studio.vccanvas) | AI Studio | 3 screens |

---

## Documentation

- [User Guide](docs/USER_GUIDE.md)
- [Keyboard Shortcuts](docs/KEYBOARD_SHORTCUTS.md)
- [MCP Integration Guide](docs/MCP_INTEGRATION_GUIDE.md)
- [Plugin Developer Guide](docs/PLUGIN_DEVELOPER_GUIDE.md)
- [Architecture Reference](docs/ARCHITECTURE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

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
