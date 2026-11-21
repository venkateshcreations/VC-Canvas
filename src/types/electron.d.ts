export interface IElectronAPI {
  isElectron: boolean;
  minimize: () => Promise<void>;
  maximize: () => Promise<boolean>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  onMaximizedChange: (callback: (isMax: boolean) => void) => () => void;
  openProject: () => Promise<{
    success: boolean;
    canceled?: boolean;
    data?: any;
    filePath?: string;
    error?: string;
  }>;
  saveProject: (
    projectData: any,
    filePath?: string,
    forceDialog?: boolean
  ) => Promise<{
    success: boolean;
    canceled?: boolean;
    filePath?: string;
    error?: string;
  }>;
  autosave: (projectData: any) => Promise<{
    success: boolean;
    timestamp?: number;
    error?: string;
  }>;
  getAutosaveDraft: () => Promise<{
    success: boolean;
    data?: any;
    notFound?: boolean;
    error?: string;
  }>;
}

declare global {
  interface Window {
    electronAPI?: IElectronAPI;
  }
}
