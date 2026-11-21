import { describe, it, expect, beforeEach } from 'vitest';
import { PluginManager } from '../src/core/plugins/PluginManager';
import { PluginManifest } from '../src/core/plugins/types';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { RectangleNode, TextNode } from '../src/core/document/types';

describe('Phase 11: Plugin System', () => {
  let pluginManager: PluginManager;

  beforeEach(() => {
    pluginManager = PluginManager.getInstance();
    useDocumentStore.getState().newProject('Plugin Test Project');
  });

  describe('Built-in Plugins & Seeding', () => {
    it('initializes default built-in plugins (icons, lorem ipsum, contrast inspector)', () => {
      const plugins = pluginManager.getPlugins();
      expect(plugins.length).toBeGreaterThanOrEqual(3);

      const iconPlugin = plugins.find((p) => p.manifest.id === 'builtin_icons');
      expect(iconPlugin).toBeDefined();
      expect(iconPlugin?.enabled).toBe(true);
      expect(iconPlugin?.manifest.commands.length).toBeGreaterThanOrEqual(4);

      const loremPlugin = plugins.find((p) => p.manifest.id === 'builtin_lorem');
      expect(loremPlugin).toBeDefined();
    });
  });

  describe('Custom Plugin Installation & Lifecycle', () => {
    const sampleCustomManifest: PluginManifest = {
      id: 'custom_badge_generator',
      name: 'Status Badge Generator',
      version: '1.0.0',
      description: 'Generates status pills and badge components',
      author: 'Test Author',
      permissions: ['canvas:read', 'canvas:write'],
      commands: [
        { id: 'create_success_badge', label: 'Create Success Badge' },
        { id: 'create_warning_badge', label: 'Create Warning Badge' },
      ],
      main: `
        const cmd = canvasforge.command;
        const color = cmd === 'create_success_badge' ? '#10b981' : '#f59e0b';
        const label = cmd === 'create_success_badge' ? 'SUCCESS' : 'WARNING';
        
        const rect = canvasforge.createRectangle({
          name: 'Badge Background',
          width: 80,
          height: 24,
          cornerRadius: 12,
          fills: [{ id: 'f_bg', type: 'solid', color, opacity: 1, visible: true }]
        });
        
        canvasforge.createText({
          text: label,
          fontSize: 10,
          fontWeight: 700
        });
        
        canvasforge.notify('Inserted ' + label + ' badge', 'success');
        canvasforge.commit();
      `,
    };

    it('installs, enables, executes, disables, and uninstalls a sample plugin successfully', async () => {
      // 1. Install
      const installed = pluginManager.installPlugin(sampleCustomManifest);
      expect(installed).toBeDefined();
      expect(installed.manifest.id).toBe('custom_badge_generator');
      expect(installed.enabled).toBe(true);

      const store = useDocumentStore.getState();
      const initialNodeCount = store.document.pages[0].nodes.length;

      // 2. Execute command
      await pluginManager.executeCommand('custom_badge_generator', 'create_success_badge');

      const updatedPage = useDocumentStore.getState().document.pages[0];
      expect(updatedPage.nodes.length).toBe(initialNodeCount + 2); // rect + text

      const badgeRect = updatedPage.nodes.find((n) => n.name === 'Badge Background') as RectangleNode;
      expect(badgeRect).toBeDefined();
      expect(badgeRect.fills[0].color).toBe('#10b981');
      expect(badgeRect.cornerRadius).toBe(12);

      // 3. Disable
      pluginManager.togglePlugin('custom_badge_generator', false);
      const pluginRef = pluginManager.plugins.get('custom_badge_generator');
      expect(pluginRef?.enabled).toBe(false);

      // Attempting to execute disabled plugin throws error
      await expect(
        pluginManager.executeCommand('custom_badge_generator', 'create_success_badge')
      ).rejects.toThrow('disabled');

      // 4. Re-enable
      pluginManager.togglePlugin('custom_badge_generator', true);
      expect(pluginManager.plugins.get('custom_badge_generator')?.enabled).toBe(true);

      // 5. Uninstall
      pluginManager.uninstallPlugin('custom_badge_generator');
      expect(pluginManager.plugins.has('custom_badge_generator')).toBe(false);
    });

    it('rejects invalid plugin manifests missing essential fields', () => {
      expect(() => {
        pluginManager.installPlugin({
          id: '',
          name: 'Invalid',
          version: '1.0.0',
          description: '',
          permissions: [],
          commands: [],
          main: '',
        });
      }).toThrow('Invalid plugin manifest');
    });

    it('prevents uninstalling built-in core plugins', () => {
      expect(() => {
        pluginManager.uninstallPlugin('builtin_icons');
      }).toThrow('Cannot uninstall a built-in');
    });
  });

  describe('Plugin Sandbox API & Security Permissions', () => {
    it('enforces permission checks when plugin lacks canvas permissions', async () => {
      const restrictedManifest: PluginManifest = {
        id: 'restricted_plugin',
        name: 'Restricted Plugin',
        version: '1.0.0',
        description: 'Lacks write permissions',
        permissions: ['canvas:read'], // No canvas:write
        commands: [{ id: 'try_write', label: 'Try Write' }],
        main: `
          canvasforge.createRectangle({ width: 50, height: 50 });
        `,
      };

      pluginManager.installPlugin(restrictedManifest);

      await expect(
        pluginManager.executeCommand('restricted_plugin', 'try_write')
      ).rejects.toThrow('permission');

      pluginManager.uninstallPlugin('restricted_plugin');
    });

    it('handles plugin showUI and closePlugin lifecycle', async () => {
      const uiManifest: PluginManifest = {
        id: 'ui_tester_plugin',
        name: 'UI Tester',
        version: '1.0.0',
        description: 'Launches custom panel',
        permissions: ['canvas:read', 'canvas:write'],
        commands: [{ id: 'launch_ui', label: 'Launch UI' }],
        main: `
          canvasforge.showUI('<div>Test Panel</div>', { width: 400, height: 300 });
        `,
      };

      pluginManager.installPlugin(uiManifest);
      await pluginManager.executeCommand('ui_tester_plugin', 'launch_ui');

      expect(pluginManager.activeUI).not.toBeNull();
      expect(pluginManager.activeUI?.pluginId).toBe('ui_tester_plugin');
      expect(pluginManager.activeUI?.html).toContain('Test Panel');
      expect(pluginManager.activeUI?.width).toBe(400);

      pluginManager.closeUI();
      expect(pluginManager.activeUI).toBeNull();

      pluginManager.uninstallPlugin('ui_tester_plugin');
    });
  });

  describe('Built-in Plugins Real Execution', () => {
    it('executes builtin_icons command and creates a colored vector icon rectangle', async () => {
      const store = useDocumentStore.getState();
      const countBefore = store.document.pages[0].nodes.length;

      await pluginManager.executeCommand('builtin_icons', 'insert_bell_icon');

      const nodes = useDocumentStore.getState().document.pages[0].nodes;
      expect(nodes.length).toBe(countBefore + 1);

      const bellNode = nodes[nodes.length - 1] as RectangleNode;
      expect(bellNode.name).toBe('Icon / Bell');
      expect(bellNode.fills[0].color).toBe('#f59e0b');
    });

    it('executes builtin_lorem command and generates text layer', async () => {
      const store = useDocumentStore.getState();
      const countBefore = store.document.pages[0].nodes.length;

      await pluginManager.executeCommand('builtin_lorem', 'fill_headline');

      const nodes = useDocumentStore.getState().document.pages[0].nodes;
      expect(nodes.length).toBe(countBefore + 1);

      const headlineNode = nodes[nodes.length - 1] as TextNode;
      expect(headlineNode.type).toBe('text');
      expect(headlineNode.text).toContain('Digital Design Workflows');
    });
  });
});
