import { SceneNode, DesignTokenLibrary } from '../document/types';

export type PluginPermission = 'canvas:read' | 'canvas:write' | 'network' | 'tokens';

export interface PluginCommand {
  id: string;
  label: string;
  shortcut?: string;
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  permissions: PluginPermission[];
  commands: PluginCommand[];
  main: string; // JavaScript source code of the plugin
  ui?: string; // Optional HTML string for custom plugin panel
}

export interface InstalledPlugin {
  manifest: PluginManifest;
  enabled: boolean;
  installedAt: number;
  isBuiltin?: boolean;
}

export interface PluginNotification {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warn' | 'error';
  timestamp: number;
}

export interface PluginUIContext {
  pluginId: string;
  pluginName: string;
  html: string;
  width?: number;
  height?: number;
}
