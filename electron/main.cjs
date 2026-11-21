const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#1e1e1e',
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

  // Project Open Dialog
  ipcMain.handle('dialog:openProject', async () => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Open CanvasForge Project',
      filters: [
        { name: 'CanvasForge Project (*.canvasforge, *.cf)', extensions: ['canvasforge', 'cf'] },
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
      const defaultName = (projectData.name || 'Untitled') + '.canvasforge';
      const { canceled, filePath: selectedPath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Save CanvasForge Project',
        defaultPath: defaultName,
        filters: [
          { name: 'CanvasForge Project (*.canvasforge)', extensions: ['canvasforge'] },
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
}
