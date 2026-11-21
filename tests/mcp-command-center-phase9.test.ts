import { describe, it, expect, beforeEach } from 'vitest';
import { MCPManager } from '../src/core/mcp/MCPManager';
import { MCPClient } from '../src/core/mcp/MCPClient';
import { MCPServerConfig } from '../src/core/mcp/types';

describe('Phase 9: MCP Command Center', () => {
  let mcpManager: MCPManager;

  beforeEach(() => {
    mcpManager = MCPManager.getInstance();
    mcpManager.clearHistory();
    mcpManager.clearLogs();
  });

  describe('Server Management & Configuration', () => {
    it('manages multiple MCP server configurations', async () => {
      const servers = mcpManager.getServers();
      expect(servers.length).toBeGreaterThan(0);
      expect(servers.some((s) => s.config.id === 'builtin_design_tools')).toBe(true);

      // Add custom STDIO server
      const newStdio = mcpManager.addServer({
        name: 'Custom Test STDIO Server',
        transport: 'stdio',
        command: 'node',
        args: ['./server.js'],
        enabled: true,
        autoConnect: false,
        timeoutMs: 15000,
      });

      expect(newStdio.id).toBeDefined();
      expect(mcpManager.clients.has(newStdio.id)).toBe(true);

      // Add custom HTTP server
      const newHttp = mcpManager.addServer({
        name: 'Custom Remote HTTP Server',
        transport: 'http',
        url: 'https://api.test.com/mcp',
        enabled: false,
        autoConnect: false,
        timeoutMs: 20000,
      });

      expect(newHttp.id).toBeDefined();
      expect(mcpManager.clients.has(newHttp.id)).toBe(true);

      // Update server configuration
      mcpManager.updateServer(newStdio.id, {
        name: 'Renamed STDIO Server',
        timeoutMs: 25000,
      });
      const updatedClient = mcpManager.clients.get(newStdio.id);
      expect(updatedClient?.config.name).toBe('Renamed STDIO Server');
      expect(updatedClient?.config.timeoutMs).toBe(25000);

      // Remove server
      await mcpManager.removeServer(newHttp.id);
      expect(mcpManager.clients.has(newHttp.id)).toBe(false);
    });
  });

  describe('Connection Lifecycle & Protocol Handshake', () => {
    it('connects to an MCP server, handles initialize handshake, and discovers tools', async () => {
      const builtinClient = mcpManager.clients.get('builtin_design_tools');
      expect(builtinClient).toBeDefined();

      const connected = await builtinClient!.connect();
      expect(connected).toBe(true);
      expect(builtinClient!.status).toBe('connected');

      // Verify discovered tools
      expect(builtinClient!.tools.length).toBeGreaterThan(0);
      const toolNames = builtinClient!.tools.map((t) => t.name);
      expect(toolNames).toContain('calculate_contrast_ratio');
      expect(toolNames).toContain('generate_color_palette');
      expect(toolNames).toContain('audit_accessibility');
      expect(toolNames).toContain('generate_design_tokens_json');

      // Verify aggregate tools in manager
      const allTools = mcpManager.getAllTools();
      expect(allTools.some((t) => t.name === 'calculate_contrast_ratio')).toBe(true);

      // Disconnect clears tools and updates status
      await builtinClient!.disconnect();
      expect(builtinClient!.status).toBe('disconnected');
      expect(builtinClient!.tools).toHaveLength(0);
    });
  });

  describe('Tool Execution Engine & Zero Artificial Quotas', () => {
    beforeEach(async () => {
      const builtin = mcpManager.clients.get('builtin_design_tools');
      if (builtin && builtin.status !== 'connected') {
        await builtin.connect();
      }
    });

    it('executes calculate_contrast_ratio tool and returns correct WCAG metrics', async () => {
      const result = await mcpManager.executeTool('builtin_design_tools', 'calculate_contrast_ratio', {
        foreground: '#000000',
        background: '#ffffff',
      });

      expect(result).toBeDefined();
      expect(result.content).toBeDefined();
      expect(result.content[0].text).toBeDefined();

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.wcagAA).toBe('PASS');
      expect(parsed.wcagAAA).toBe('PASS');
      expect(parsed.contrastRatio).toBe('21.00:1');
    });

    it('executes generate_color_palette tool and returns 5 harmonious colors', async () => {
      const result = await mcpManager.executeTool('builtin_design_tools', 'generate_color_palette', {
        baseColor: '#3b82f6',
        rule: 'analogous',
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.baseColor).toBe('#3b82f6');
      expect(parsed.colors).toHaveLength(5);
    });

    it('executes audit_accessibility tool correctly', async () => {
      const result = await mcpManager.executeTool('builtin_design_tools', 'audit_accessibility', {
        fontSize: 16,
        isBold: false,
        contrastRatio: 4.8,
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.levelAA).toBe('COMPLIANT');
    });

    it('records execution in history with duration and timestamp', async () => {
      const initialHistoryLength = mcpManager.history.length;

      await mcpManager.executeTool('builtin_design_tools', 'calculate_contrast_ratio', {
        foreground: '#ffffff',
        background: '#1e1e1e',
      });

      expect(mcpManager.history.length).toBe(initialHistoryLength + 1);
      const latest = mcpManager.history[0];
      expect(latest.toolName).toBe('calculate_contrast_ratio');
      expect(latest.status).toBe('success');
      expect(latest.durationMs).toBeGreaterThanOrEqual(0);
      expect(latest.timestamp).toBeGreaterThan(0);
    });

    it('handles execution errors gracefully for nonexistent tools', async () => {
      await expect(
        mcpManager.executeTool('builtin_design_tools', 'unknown_nonexistent_tool', {})
      ).rejects.toThrow('Tool not found');

      const latest = mcpManager.history[0];
      expect(latest.toolName).toBe('unknown_nonexistent_tool');
      expect(latest.status).toBe('error');
      expect(latest.error).toContain('Tool not found');
    });

    it('enforces ZERO artificial application-level call quotas (allows rapid successive executions)', async () => {
      const executionCount = 10;
      const promises = [];

      for (let i = 0; i < executionCount; i++) {
        promises.push(
          mcpManager.executeTool('builtin_design_tools', 'calculate_contrast_ratio', {
            foreground: '#ffffff',
            background: `#00000${i}`,
          })
        );
      }

      const results = await Promise.all(promises);
      expect(results).toHaveLength(executionCount);
      for (const res of results) {
        expect(res).toBeDefined();
        expect(res.content[0].text).toContain('contrastRatio');
      }
    });

    it('respects permission policy when allowAllTools is disabled', async () => {
      mcpManager.permissionPolicy = {
        allowAllTools: false,
        approvedTools: {},
      };

      await expect(
        mcpManager.executeTool('builtin_design_tools', 'calculate_contrast_ratio', {
          foreground: '#fff',
          background: '#000',
        })
      ).rejects.toThrow('Permission denied');

      // Once approved, execution succeeds
      mcpManager.permissionPolicy.approvedTools['builtin_design_tools:calculate_contrast_ratio'] = true;
      const res = await mcpManager.executeTool('builtin_design_tools', 'calculate_contrast_ratio', {
        foreground: '#fff',
        background: '#000',
      });
      expect(res).toBeDefined();

      // Reset
      mcpManager.permissionPolicy.allowAllTools = true;
    });
  });

  describe('Real-Time Logging & Diagnostic Trace', () => {
    it('captures structured log messages and notifies listeners', async () => {
      const receivedLogs: string[] = [];
      const unsub = mcpManager.onLog((log) => {
        receivedLogs.push(log.message);
      });

      const builtin = mcpManager.clients.get('builtin_design_tools');
      await builtin?.disconnect();
      await builtin?.connect();

      expect(receivedLogs.length).toBeGreaterThan(0);
      expect(mcpManager.logs.length).toBeGreaterThan(0);

      unsub();
    });
  });
});
