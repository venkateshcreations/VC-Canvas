# CanvasForge Studio — Troubleshooting & Diagnostics Guide

This document provides resolutions for technical, rendering, hardware, MCP, and plugin scenarios in CanvasForge Studio on Windows 10 and Windows 11.

---

## 1. Canvas Rendering & GPU Acceleration

### Issue: Canvas appears blank, flickers, or suffers low framerates (< 30 FPS)
- **Root Cause**: Windows graphics driver conflicts with Chromium hardware acceleration or outdated DirectX 12 / ANGLE drivers.
- **Resolution**:
  1. Verify graphics drivers (NVIDIA GeForce Experience, AMD Radeon Software, or Intel Arc Graphics) are up to date.
  2. Launch CanvasForge Studio from PowerShell with software rendering fallback:
     ```powershell
     .\release\win-unpacked\CanvasForge-Studio.exe --disable-gpu --disable-gpu-compositing
     ```
  3. CanvasForge Studio includes an internal Quadtree spatial index (`SpatialIndex.ts`). If documents exceed 10,000 complex nodes, ensure unused layer trees are encapsulated inside Frames to enable hierarchical spatial bounding-box culling.

---

## 2. Document Recovery & Autosave

### Issue: Unexpected system shutdown or power failure while editing
- **Resolution**:
  - CanvasForge Studio incorporates continuous disaster recovery snapshotting (`DocumentRecovery.ts`).
  - Snapshots are saved automatically into persistent local storage every 5 seconds when modifications occur.
  - To restore:
    1. Launch CanvasForge Studio.
    2. Open the File menu (`Ctrl+O` or TopBar `File` > `Restore Disaster Snapshot`).
    3. The application will detect the latest snapshot timestamp and provide a one-click restore of your work.

### Issue: Project file (.canvasforge) fails JSON schema parsing
- **Root Cause**: Manual file alteration or partial write from external disk error.
- **Resolution**:
  - The project file is human-readable JSON conforming to `CanvasForgeDocument` schema.
  - Open the `.canvasforge` file in VS Code or Notepad++.
  - Check for syntax errors:
    - Verify root attributes: `"id"`, `"version": "1.0.0"`, `"pages": [...]`, `"activePageId"`.
    - If corrupted, inspect the autosave cache located at `%APPDATA%\CanvasForgeStudio\snapshots\`.

---

## 3. Model Context Protocol (MCP) Runtime

### Issue: STDIO MCP Server fails to connect (`spawn ENOENT` or broken pipe)
- **Root Cause**: The execution binary (e.g., `node`, `python`, `npx`) is not registered in the system environment `PATH` variable, or Windows execution policy restricts execution.
- **Resolution**:
  1. Open Windows Terminal / PowerShell and verify binary availability:
     ```powershell
     node --version
     python --version
     ```
  2. In the MCP Command Center (`Ctrl+M`), verify the **Command** field uses the absolute executable path (e.g., `C:\Program Files\nodejs\node.exe` or `C:\Python311\python.exe`) rather than bare command names.
  3. Ensure server script paths are passed with valid quotes if they contain spaces.
  4. Ensure server script outputs valid JSON-RPC 2.0 lines terminated with `\n` without extraneous debug `console.log` noise. (Debug logs must be directed to `stderr`, not `stdout`).

### Issue: HTTP / SSE MCP Server returns timeout or connection refused
- **Root Cause**: Firewall blocking port, or server requires authentication headers.
- **Resolution**:
  1. Confirm MCP server is listening by running:
     ```powershell
     curl -i http://localhost:8000/health
     ```
  2. CanvasForge Studio supports streaming JSON-RPC over HTTP. Add any necessary authorization headers (e.g. `Bearer <TOKEN>`) in the MCP Server Configuration dialog.

---

## 4. Plugin Security & Permissions

### Issue: Plugin displays error "Plugin lacks canvas:write permission"
- **Root Cause**: CanvasForge Studio operates a zero-trust sandbox (`PluginSandbox.ts`). Plugins can only execute actions explicitly declared in their `manifest.json`.
- **Resolution**:
  - Open the plugin's `manifest.json` file.
  - Add the required capability in the `"permissions"` array:
    ```json
    "permissions": ["canvas:read", "canvas:write", "ui:dialog"]
    ```
  - Re-install or reload the plugin in the Plugin Manager (`Plugins` > `Reload Plugin`).

---

## 5. Performance Tuning for Massive Projects (5,000+ Objects)

- **Enable Spatial Quadtree Culling**: Automatically enabled. Only objects within visible camera bounds are evaluated during frame draw.
- **Flatten Inactive Frames**: For large static graphics, consider exporting as SVG or PNG and re-importing to reduce scene graph vertex complexity.
- **Clean Unused Design Tokens**: Open Right Inspector > Tokens and prune unreferenced color and typography tokens.
