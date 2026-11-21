# CanvasForge Studio — Plugin Developer Guide

The CanvasForge Studio Plugin System allows third-party engineers, design system teams, and automation creators to extend the application canvas through sandboxed JavaScript APIs and custom interactive UI panels.

---

## 1. Security & Sandbox Architecture

CanvasForge Studio operates on a strict zero-trust sandbox architecture (`PluginSandbox.ts`):
- **Isolated Execution**: Plugin code executes inside a restricted Web Worker or sandboxed iframe without direct access to Node.js APIs, the operating system filesystem, or raw window pointers.
- **Permission Scoping**: Every plugin must declare its required permissions in its `manifest.json`. Accessing unauthorized capabilities triggers immediate execution aborts.
- **Typed RPC Bridge**: UI panels communicate with the plugin backend through a validated message bus (`canvasforge.ui.postMessage` and `canvasforge.onMessage`).

### Permission Scopes

| Scope | Description |
|---|---|
| `canvas:read` | Read scene nodes, layer hierarchies, fills, dimensions, and typography properties |
| `canvas:write` | Create, modify, reorder, delete, and group scene nodes on the canvas |
| `ui:dialog` | Launch custom interactive HTML/CSS/JS modal dialogs and side panels |
| `clipboard` | Read and write text and image vectors to the system clipboard |
| `network` | Perform external fetch requests to authenticated APIs |

---

## 2. Plugin Directory Structure

Every CanvasForge Studio plugin is encapsulated within its own directory:

```
my-custom-plugin/
├── manifest.json       # Required: Metadata, permissions, and command hooks
├── main.js             # Required: Sandboxed JavaScript backend logic
└── ui.html             # Optional: Custom interactive HTML/CSS UI panel
```

### Manifest Schema (`manifest.json`)

```json
{
  "id": "com.company.color-harmonizer",
  "name": "Color Harmonizer",
  "version": "1.0.0",
  "description": "Generates harmonized color schemes and applies them directly to canvas selections.",
  "author": "Design Ops Team",
  "main": "main.js",
  "ui": "ui.html",
  "permissions": [
    "canvas:read",
    "canvas:write",
    "ui:dialog"
  ],
  "commands": [
    {
      "id": "open-harmonizer",
      "name": "Open Harmonizer...",
      "shortcut": "Ctrl+Shift+H"
    },
    {
      "id": "apply-complementary",
      "name": "Quick Apply Complementary Color"
    }
  ]
}
```

---

## 3. Global `canvasforge` SDK API

In `main.js`, the global `canvasforge` object is automatically exposed:

### Selection & Traversal
- `canvasforge.currentPage.selection`: Array of currently selected `SceneNode` objects.
- `canvasforge.currentPage.children`: Root-level scene nodes on the active page.
- `canvasforge.currentPage.findOne((node) => node.name === 'Hero')`: Find first matching node.
- `canvasforge.currentPage.findAll((node) => node.type === 'TEXT')`: Find all matching nodes.

### Node Creation
- `canvasforge.createRectangle({ x, y, width, height, fills, cornerRadius })`
- `canvasforge.createEllipse({ x, y, width, height, fills })`
- `canvasforge.createFrame({ x, y, width, height, layoutMode, padding, gap })`
- `canvasforge.createText({ x, y, text, fontSize, fontFamily, fills })`

### User Interface & Messaging
- `canvasforge.showUI({ title, width, height })`: Displays the associated `ui.html` panel.
- `canvasforge.postMessage(data)`: Sends JSON message to the open UI panel.
- `canvasforge.onMessage((msg) => { ... })`: Receives message sent from `ui.html`.
- `canvasforge.notify(message, { type: 'info' | 'success' | 'warning' | 'error' })`: Displays notification toast.
- `canvasforge.commit()`: Commits all pending changes to the document history stack for instant Undo/Redo support.
- `canvasforge.close()`: Closes plugin execution and dismisses UI.

---

## 4. Complete Plugin Walkthrough: "Lorem Ipsum Copywriter"

### Step 1: `manifest.json`
```json
{
  "id": "com.canvasforge.lorem",
  "name": "Lorem Ipsum Copywriter",
  "version": "1.0.0",
  "description": "Quickly populate selected text nodes with authentic placeholder copy.",
  "author": "CanvasForge Core",
  "main": "main.js",
  "permissions": ["canvas:read", "canvas:write"]
}
```

### Step 2: `main.js`
```javascript
const selection = canvasforge.currentPage.selection;
if (selection.length === 0) {
  canvasforge.notify('Please select at least one text node', { type: 'warning' });
  canvasforge.close();
} else {
  let count = 0;
  for (const node of selection) {
    if (node.type === 'TEXT') {
      node.text = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
      count++;
    }
  }
  canvasforge.commit();
  canvasforge.notify(`Updated ${count} text node(s) with placeholder copy.`, { type: 'success' });
  canvasforge.close();
}
```

---

## 5. Installing & Managing Plugins

1. Open CanvasForge Studio.
2. Select **Plugins** from the top navigation bar.
3. Click **Plugin Manager**.
4. Click **Install Local Plugin...** and select the folder containing `manifest.json`.
5. The plugin is verified, validated against permission boundaries, and registered immediately without requiring an application restart.
