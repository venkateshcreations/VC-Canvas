const { app, BrowserWindow, ipcMain, dialog, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const mcpProcesses = new Map();

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#111216',
    title: 'VC-Canvas Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: path.join(__dirname, '../public/icon.png'),
    show: false,
  });

  // Smooth appearance
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const devUrl = 'http://localhost:5173';

  if (isDev && process.env.VITE_DEV_SERVER === 'true') {
    mainWindow.loadURL(devUrl);
  } else {
    const distPath = path.join(__dirname, '../dist/index.html');
    if (fs.existsSync(distPath)) {
      mainWindow.loadFile(distPath);
    } else {
      mainWindow.loadURL(devUrl);
    }
  }

  // Handle window maximize/unmaximize events
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window:maximized-change', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window:maximized-change', false);
  });
}

// App lifecycle
app.whenReady().then(() => {
  setupIPC();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC Setup
function setupIPC() {
  // Window controls
  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    } else {
      mainWindow.maximize();
      return true;
    }
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });

  // Native Clipboard Image Reader (supports copied screenshots, browser images, and copied image files)
  ipcMain.handle('clipboard:readImage', () => {
    try {
      const img = clipboard.readImage();
      if (img && !img.isEmpty()) {
        return { success: true, dataUrl: img.toDataURL() };
      }

      // Check Windows copied file path (FileNameW)
      if (process.platform === 'win32' && clipboard.has('FileNameW')) {
        const buf = clipboard.readBuffer('FileNameW');
        const filePath = buf.toString('ucs2').replace(/\0+$/, '');
        if (filePath && /\.(png|jpe?g|webp|gif|svg|bmp|ico)$/i.test(filePath) && fs.existsSync(filePath)) {
          const ext = path.extname(filePath).toLowerCase().replace('.', '');
          const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
          const b64 = fs.readFileSync(filePath).toString('base64');
          return { success: true, dataUrl: `data:${mime};base64,${b64}` };
        }
      }

      // Check HTML <img> or data URL / SVG text
      const html = clipboard.readHTML() || '';
      const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (imgMatch && imgMatch[1]) {
        return { success: true, dataUrl: imgMatch[1] };
      }

      const text = (clipboard.readText() || '').trim();
      if (text.startsWith('data:image/') || /^https?:\/\/.+\.(png|jpe?g|webp|gif|svg|avif|ico)(\?.*)?$/i.test(text)) {
        return { success: true, dataUrl: text };
      }
      if (text.startsWith('<svg') && text.includes('</svg>')) {
        return { success: true, dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(text)}` };
      }

      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Native Image File Picker fallback
  ipcMain.handle('dialog:pickImageFile', async () => {
    if (!mainWindow) return { success: false };
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose Image for Shape Fill',
      filters: [
        { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif'] },
      ],
      properties: ['openFile'],
    });
    if (canceled || filePaths.length === 0) return { success: false, canceled: true };
    try {
      const filePath = filePaths[0];
      const ext = path.extname(filePath).toLowerCase().replace('.', '');
      const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const b64 = fs.readFileSync(filePath).toString('base64');
      return { success: true, dataUrl: `data:${mime};base64,${b64}` };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Project Open Dialog
  ipcMain.handle('dialog:openProject', async () => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Open VC-Canvas Project',
      filters: [
        { name: 'VC-Canvas Project (*.vccanvas, *.canvasforge, *.cf)', extensions: ['vccanvas', 'canvasforge', 'cf'] },
        { name: 'JSON Document (*.json)', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    if (canceled || filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    try {
      const filePath = filePaths[0];
      const content = fs.readFileSync(filePath, 'utf8');
      const projectData = JSON.parse(content);
      return { success: true, data: projectData, filePath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Project Save Dialog
  ipcMain.handle('dialog:saveProject', async (_event, { projectData, filePath, forceDialog }) => {
    if (!mainWindow) return { success: false, error: 'No active window' };

    let targetPath = filePath;

    if (!targetPath || forceDialog) {
      const defaultName = (projectData.name || 'Untitled') + '.vccanvas';
      const { canceled, filePath: selectedPath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Save VC-Canvas Project',
        defaultPath: defaultName,
        filters: [
          { name: 'VC-Canvas Project (*.vccanvas)', extensions: ['vccanvas'] },
          { name: 'Legacy CanvasForge Project (*.canvasforge)', extensions: ['canvasforge'] },
          { name: 'JSON Document (*.json)', extensions: ['json'] }
        ]
      });

      if (canceled || !selectedPath) {
        return { success: false, canceled: true };
      }
      targetPath = selectedPath;
    }

    try {
      fs.writeFileSync(targetPath, JSON.stringify(projectData, null, 2), 'utf8');
      return { success: true, filePath: targetPath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Autosave
  const autosaveDir = path.join(app.getPath('userData'), 'autosave');
  if (!fs.existsSync(autosaveDir)) {
    try {
      fs.mkdirSync(autosaveDir, { recursive: true });
    } catch (e) {
      console.error('Failed to create autosave directory', e);
    }
  }

  ipcMain.handle('app:autosave', async (_event, projectData) => {
    try {
      const draftPath = path.join(autosaveDir, 'draft.canvasforge');
      fs.writeFileSync(draftPath, JSON.stringify(projectData, null, 2), 'utf8');
      return { success: true, timestamp: Date.now() };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('app:getAutosaveDraft', async () => {
    try {
      const draftPath = path.join(autosaveDir, 'draft.canvasforge');
      if (fs.existsSync(draftPath)) {
        const content = fs.readFileSync(draftPath, 'utf8');
        const data = JSON.parse(content);
        return { success: true, data };
      }
      return { success: false, notFound: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Real STDIO MCP JSON-RPC 2.0 Bridge
  ipcMain.handle('mcp:callRpc', async (_event, { config, payload }) => {
    if (!config || !config.command) {
      throw new Error('MCP STDIO server missing command');
    }

    let entry = mcpProcesses.get(config.id);
    if (!entry || entry.proc.killed || entry.proc.exitCode !== null) {
      const proc = spawn(config.command, Array.isArray(config.args) ? config.args : [], {
        shell: process.platform === 'win32',
        env: { ...process.env, ...(config.env || {}) },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      entry = {
        proc,
        buffer: '',
        pending: new Map(),
      };

      proc.stdout.on('data', (chunk) => {
        entry.buffer += chunk.toString('utf8');
        let idx;
        while ((idx = entry.buffer.indexOf('\n')) !== -1) {
          const line = entry.buffer.slice(0, idx).trim();
          entry.buffer = entry.buffer.slice(idx + 1);
          if (!line) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.id !== undefined && entry.pending.has(msg.id)) {
              const { resolve, reject, timer } = entry.pending.get(msg.id);
              clearTimeout(timer);
              entry.pending.delete(msg.id);
              if (msg.error) {
                reject(new Error(msg.error.message || 'MCP STDIO error'));
              } else {
                resolve(msg.result);
              }
            }
          } catch {
            // ignore non-JSON stdout lines
          }
        }
      });

      proc.on('exit', () => {
        for (const [, p] of entry.pending.entries()) {
          clearTimeout(p.timer);
          p.reject(new Error('MCP STDIO process exited'));
        }
        entry.pending.clear();
        mcpProcesses.delete(config.id);
      });

      mcpProcesses.set(config.id, entry);
    }

    // Notifications (no id) do not expect a response
    if (payload.id === undefined) {
      entry.proc.stdin.write(JSON.stringify(payload) + '\n');
      return null;
    }

    return new Promise((resolve, reject) => {
      const timeoutMs = config.timeoutMs || 30000;
      const timer = setTimeout(() => {
        entry.pending.delete(payload.id);
        reject(new Error(`MCP STDIO request ${payload.method} timed out`));
      }, timeoutMs);

      entry.pending.set(payload.id, { resolve, reject, timer });
      entry.proc.stdin.write(JSON.stringify(payload) + '\n');
    });
  });
}
