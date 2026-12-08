# Design Experience Retrospective — NovaCommerce in VC-Canvas Studio

Date: 2026-12-01

## What was built

- **Deliverable:** `design/NovaCommerce.vccanvas` — a 7-screen e-commerce admin dashboard
  (Overview, Orders, Order Detail, Products, Customers, Analytics, Settings),
  each screen 1440×1024, generated as a native `.vccanvas` document and loaded into
  the running VC-Canvas Studio app.
- **Scale:** 1,684 nodes across 7 frames.
- **Authoring method:** `design/generate.mjs` — a hand-written JS generator that emits
  raw document JSON.
- **QA:** every screen was loaded in the app, centered, screenshot-captured, and visually
  reviewed; per-screen exports were written to `design/screens/`.
- **MCP demo:** a real HTTP MCP server (`nova-mcp-server.mjs`, port 7801) was connected
  to the app and verified end-to-end (initialize → tools/list → resources/list → prompts/list,
  and `Connected / Tools: 3` in the MCP Command Center).

## Problems experienced during the design session

### 1. No authoring API or scripting layer

Every one of the 1,684 nodes had to be produced by hand-writing JavaScript that emits
document JSON. Hierarchical helpers had to be invented outside the product (text, rect,
path, card, chrome, charts). There is no in-app scripting, no plugin API, and no headless
pipeline. Any design change means: edit generator → regenerate → reload document →
re-screenshot every affected screen. There is no undo history across that loop.

### 2. No programmatic way to open a document

The app exposes no API to load a `.vccanvas` file programmatically. Loading had to be done
by walking the React fiber tree over the Chrome DevTools Protocol to find the Zustand store
and calling `loadProject(doc, filePath)` directly. Related gaps:

- Drag-and-dropping a `.vccanvas` file imports it as an image instead of opening it.
- After a renderer reload, the loaded document is lost. The autosave draft was never
  restored; the document had to be re-loaded manually.
- Writing the MCP server list to `localStorage` wiped the code-defined default servers,
  because defaults exist only in code and are applied only when storage is empty.

### 3. Path tool coordinate space is a silent trap

`PathNode.pathData` coordinates are relative to the node's own box, while the node is
positioned separately at x/y. Supplying absolute page coordinates does not error — the
path is simply translated twice and renders clipped/invisible. This cost a full debug
cycle on the Analytics chart, where the line path produced no visible line until the
points were rewritten in local coordinates. The gradient box on path fills is also
node-local (0,0,w,h). None of this is documented in-app or surfaced as a warning.

### 4. Frame semantics leak into visual design

- Every frame renders its layer name as a label above the frame. There is no way to hide
  it, so all cards had to be built as groups instead of frames.
- Frame borders are drawn with `strokeRect`, which ignores corner radius (square stroke
  on rounded frames). Borders had to be separate fill-less rectangles.
- Frames clip content, which is useful, but combined with the label behavior it pushed
  most reusable structures into groups, losing frame conveniences.

### 5. Text is fully static

- No auto-wrap. Long copy requires manual `\n` insertion and hand-measured widths.
- No auto-height. Every text block is fixed-size with `autoResize: 'fixed'`.
- Designing real content (paragraphs, long labels, wrapping table cells) therefore means
  measuring and positioning by hand in the generator.

### 6. Pan/zoom ignores the floating UI

- `Shift+1` (fit) and `Shift+2` (zoom to selection) center the frame in the whole window,
  not in the visible canvas area. With a 246px sidebar and a 280px inspector, frames land
  underneath the right panel.
- The sidebar and inspector cannot be hidden, so per-screen QA required manually computing
  viewport pan values for each frame.
- There is no "zoom to selection with panels accounted for" behavior and no per-frame
  camera bookmarks.

### 7. Advertised keyboard shortcuts do not exist

The MCP Command Center tooltip says `Ctrl+M`, but no keyboard binding exists for opening
it. `openMcp` is only reachable from toolbar buttons. `Ctrl+Alt+M` is bound to
`maskSelected`. Opening the MCP dialog for testing required calling the store action
directly. Discoverable UI is advertising functionality that cannot be triggered as
described.

### 8. MCP implementation gaps

- **STDIO is simulated in the renderer.** The client checks for
  `window.electronAPI.callMcpRpc`, which does not exist, and silently falls back to the
  builtin simulator. This means real local STDIO servers — including the shipped default
  `@modelcontextprotocol/server-sqlite` — can never actually connect. Only HTTP transport
  performs real JSON-RPC.
- **Stale status in the Command Center.** The server log proved the app completed the full
  MCP handshake on startup, yet the dialog showed every server as "Disconnected / Tools: 0".
  The status corrected only after an interaction. Connection status is not propagated to
  the dialog reactively.
- **Default servers are not persisted.** Defaults are defined in code only; the first
  config write replaces them entirely.

### 9. No in-app export or screenshot for design QA

Per-frame exports were produced by the generator script writing `.vccanvas` files, not by
the product's UI. Visual QA relied on external Chrome DevTools Protocol screenshots, which
silently time out (`capture timeout (window hidden?)`) whenever the app window is minimized
or hidden. There is no one-click "export this frame as PNG/SVG" in the running app.

### 10. Failures are silent

Clipped paths, gridlines rendered outside the plot area, invisible lines, and stale MCP
status all failed without any in-app error, console warning, or validation feedback. They
were only found by review of screenshots against intent.

## What worked well

- The document schema is clean and fully JSON-serializable; a generator can target it
  reliably once helpers exist.
- Rendering of gradients, per-node paints, strokes, effects, and text runs is solid.
- The Zustand store and window layout are straightforward enough that external tooling
  (CDP) can drive the app for loading, selection, viewport, and screenshots.
- HTTP MCP integration works end-to-end and auto-connects on startup when configured.

## VC-Canvas Studio functionality improvements (prioritized)

### P0 — Unblock automated design workflows

1. **Scripting/CLI layer:** a supported way to generate, open, query, and export documents
   without the UI (headless `generate / open / export / screenshot`), or an in-app plugin
   API with document read/write access.
2. **Document lifecycle:** native programmatic load hook; drag-and-drop `.vccanvas` to open;
   restore the autosave draft after reload instead of starting from an empty document.

### P1 — Renderer and authoring correctness

3. **Path coordinates:** normalize or clearly separate local vs. page coordinates; emit a
   validation warning when path data lies outside the node box.
4. **Frames:** option to hide the frame name label; draw frame borders as a stroke path so
   corner radius is respected.
5. **Text:** auto-wrap, auto-height, min/max sizing, and text measurement as first-class
   layout options.
6. **Validation feedback:** surface renderer warnings (empty path boxes, unknown node
   types, mismatched sizes) as toasts or a problems panel.

### P2 — Viewport and interaction UX

7. **Panel-aware camera:** fit and zoom-to-selection should center within the visible
   canvas area, respecting the sidebar and inspector.
8. **Panel visibility toggles:** keyboard shortcuts to hide/show panels for distraction-free
   review and accurate screenshots.
9. **Keyboard audit:** wire up advertised shortcuts (Ctrl+M for MCP Command Center) and
   provide a searchable shortcut sheet generated from the actual bindings.
10. **Per-frame navigation:** zoom-to-frame and camera bookmarks per screen for rapid QA.

### P3 — MCP and export completeness

11. **Real STDIO bridge:** spawn STDIO servers in the Electron main process and expose them
    over IPC (`callMcpRpc`), so local `npx` servers actually run.
12. **Live connection state:** drive the Command Center from the MCP manager via store
    subscription/events so status and tool counts update immediately after connect.
13. **Persist defaults:** seed and merge default servers into persisted config instead of
    replacing them on first write.
14. **MCP diagnostics:** retry with backoff, per-server error surfaces, and streamed logs in
    the Live Logs tab.
15. **Export from the UI:** one-click and batch PNG/SVG/`.vccanvas` export of frames,
    plus an in-app screenshot action usable while the window is hidden/minimized.

## Evidence index

- Generator: `design/generate.mjs`
- Document: `design/NovaCommerce.vccanvas` (7 screens, 1,684 nodes)
- Per-screen exports: `design/screens/` (7 files, sizes verified)
- Renderer behaviors: `src/core/canvas/CanvasEngine.ts` (`renderFrame` label + `strokeRect`),
  `src/core/canvas/VectorShapeRenderer.ts` (local path coords, gradient box)
- MCP transport: `src/core/mcp/MCPClient.ts` (HTTP vs. simulated STDIO),
  `src/core/mcp/MCPManager.ts` (default servers, persistence keys)
- Shortcuts: `src/components/layout/AppLayout.tsx` (Ctrl+Alt+M mask; no Ctrl+M binding)
