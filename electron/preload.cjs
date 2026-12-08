const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizedChange: (callback) => {
    const handler = (_event, isMax) => callback(isMax);
    ipcRenderer.on('window:maximized-change', handler);
    return () => ipcRenderer.removeListener('window:maximized-change', handler);
  },

  // Project I/O
  openProject: () => ipcRenderer.invoke('dialog:openProject'),
  saveProject: (projectData, filePath, forceDialog = false) =>
    ipcRenderer.invoke('dialog:saveProject', { projectData, filePath, forceDialog }),
  autosave: (projectData) => ipcRenderer.invoke('app:autosave', projectData),
  getAutosaveDraft: () => ipcRenderer.invoke('app:getAutosaveDraft'),

  // Native Clipboard & Image Picker
  readClipboardImage: () => ipcRenderer.invoke('clipboard:readImage'),
  pickImageFile: () => ipcRenderer.invoke('dialog:pickImageFile'),

  // Real STDIO MCP JSON-RPC 2.0 Bridge
  callMcpRpc: (config, payload) => ipcRenderer.invoke('mcp:callRpc', { config, payload }),
});
