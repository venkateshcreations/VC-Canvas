import { describe, it, expect, beforeEach } from 'vitest';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { MCPClient } from '../src/core/mcp/MCPClient';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import type { FrameNode, RectangleNode, TextNode } from '../src/core/document/types';

function parseToolJson(result: any) {
  expect(result?.content?.[0]?.type).toBe('text');
  return JSON.parse(result.content[0].text);
}

describe('MCP Design & Prototype Tools', () => {
  let client: MCPClient;

  beforeEach(async () => {
    useDocumentStore.getState().newProject('MCP Design Test');
    client = new MCPClient({
      id: 'builtin_design_tools',
      name: 'VC-Canvas Design Suite',
      transport: 'stdio',
      enabled: true,
      autoConnect: true,
      timeoutMs: 10000,
    });
    const connected = await client.connect();
    expect(connected).toBe(true);
  });

  it('exposes design, prototype, and utility tools via tools/list', () => {
    const toolNames = client.tools.map((t) => t.name);
    expect(toolNames).toEqual(
      expect.arrayContaining([
        'calculate_contrast_ratio',
        'generate_color_palette',
        'audit_accessibility',
        'generate_design_tokens_json',
        'get_document_info',
        'create_frame',
        'create_shape',
        'create_text',
        'apply_gradient',
        'set_mask',
        'add_interaction',
      ])
    );
  });

  it('executes create_frame, create_shape, create_text, apply_gradient, set_mask, add_interaction, and get_document_info end-to-end', async () => {
    const initialInfo = parseToolJson(await client.callTool('get_document_info', {}));

    const homeFrameRes = parseToolJson(
      await client.callTool('create_frame', {
        name: 'Home',
        x: 0,
        y: 0,
        width: 390,
        height: 844,
        backgroundColor: '#0f172a',
        layoutMode: 'vertical',
      })
    );
    const detailsFrameRes = parseToolJson(
      await client.callTool('create_frame', {
        name: 'Details',
        x: 450,
        y: 0,
        width: 390,
        height: 844,
        backgroundColor: '#1e293b',
      })
    );

    const rectRes = parseToolJson(
      await client.callTool('create_shape', {
        type: 'rectangle',
        name: 'CTA Button',
        x: 24,
        y: 120,
        width: 200,
        height: 48,
        color: '#3b82f6',
        cornerRadius: 12,
        parentId: homeFrameRes.id,
      })
    );

    const maskEllipseRes = parseToolJson(
      await client.callTool('create_shape', {
        type: 'ellipse',
        name: 'Avatar Mask',
        x: 24,
        y: 24,
        width: 64,
        height: 64,
        color: '#ffffff',
        parentId: homeFrameRes.id,
      })
    );

    const textRes = parseToolJson(
      await client.callTool('create_text', {
        text: 'Get Started',
        x: 40,
        y: 132,
        width: 160,
        height: 24,
        fontSize: 16,
        fontWeight: 600,
        color: '#ffffff',
        parentId: homeFrameRes.id,
      })
    );

    await client.callTool('apply_gradient', {
      nodeId: rectRes.id,
      type: 'gradient-linear',
      angle: 90,
      opacity: 0.95,
      stops: [
        { color: '#3b82f6', position: 0 },
        { color: '#8b5cf6', position: 1 },
      ],
    });

    await client.callTool('set_mask', {
      nodeId: maskEllipseRes.id,
      isMask: true,
      maskType: 'alpha',
    });

    await client.callTool('add_interaction', {
      sourceNodeId: rectRes.id,
      targetFrameId: detailsFrameRes.id,
      trigger: 'click',
      action: 'navigate',
      transition: 'smart-animate',
      duration: 350,
    });

    const docInfo = parseToolJson(await client.callTool('get_document_info', {}));
    expect(docInfo.name).toBe('MCP Design Test');
    expect(docInfo.totalNodes).toBe(initialInfo.totalNodes + 5);
    expect(docInfo.frames).toHaveLength(initialInfo.frames.length + 2);
    expect(docInfo.frames.map((f: any) => f.name)).toEqual(expect.arrayContaining(['Home', 'Details']));

    // Verify directly in useDocumentStore
    const store = useDocumentStore.getState();
    const homeFrame = store.findNode(homeFrameRes.id) as FrameNode;
    expect(homeFrame).toBeTruthy();
    expect(homeFrame.type).toBe('frame');
    expect(homeFrame.layoutMode).toBe('vertical');
    expect(homeFrame.children).toHaveLength(3);

    const rectNode = store.findNode(rectRes.id) as RectangleNode;
    expect(rectNode.cornerRadius).toBe(12);
    expect(rectNode.fills[0].type).toBe('gradient-linear');
    expect(rectNode.fills[0].angle).toBe(90);
    expect(rectNode.fills[0].opacity).toBe(0.95);
    expect(rectNode.fills[0].stops).toHaveLength(2);
    expect(rectNode.interactions).toHaveLength(1);
    expect(rectNode.interactions?.[0]).toMatchObject({
      trigger: 'click',
      action: 'navigate',
      targetFrameId: detailsFrameRes.id,
      transition: 'smart-animate',
      duration: 350,
    });

    const maskNode = store.findNode(maskEllipseRes.id);
    expect(maskNode?.isMask).toBe(true);
    expect(maskNode?.maskType).toBe('alpha');

    const textNode = store.findNode(textRes.id) as TextNode;
    expect(textNode.text).toBe('Get Started');
    expect(textNode.fontSize).toBe(16);
    expect(textNode.fontWeight).toBe(600);
  });

  it('runs standalone STDIO MCP server end-to-end and writes a valid .vccanvas file', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vccanvas-mcp-'));
    const outputFile = path.join(tmpDir, 'design.vccanvas');
    const serverPath = path.resolve(process.cwd(), 'scripts/vccanvas-mcp-server.mjs');

    const child = spawn(process.execPath, [serverPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const responses = new Map<number, any>();
    let buffer = '';
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const msg = JSON.parse(trimmed);
        if (msg.id !== undefined) {
          responses.set(msg.id, msg);
        }
      }
    });

    let rpcId = 1;
    const sendRpc = async (method: string, params: any) => {
      const id = rpcId++;
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      const start = Date.now();
      while (!responses.has(id)) {
        if (Date.now() - start > 5000) {
          throw new Error(`Timed out waiting for RPC response ${id} (${method})`);
        }
        await new Promise((r) => setTimeout(r, 15));
      }
      const res = responses.get(id);
      if (res.error) throw new Error(res.error.message);
      return res.result;
    };

    try {
      const init = await sendRpc('initialize', { protocolVersion: '2024-11-05', capabilities: {} });
      expect(init.serverInfo.name).toBe('vccanvas-mcp-server');

      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} })}\n`);

      const listed = await sendRpc('tools/list', {});
      expect(listed.tools.map((t: any) => t.name)).toContain('save_document');

      await sendRpc('tools/call', {
        name: 'create_document',
        arguments: { name: 'CLI Exported Deck', filePath: outputFile },
      });

      const frameA = parseToolJson(
        await sendRpc('tools/call', {
          name: 'create_frame',
          arguments: { name: 'Screen 1', x: 0, y: 0, width: 390, height: 844 },
        })
      );
      const frameB = parseToolJson(
        await sendRpc('tools/call', {
          name: 'create_frame',
          arguments: { name: 'Screen 2', x: 440, y: 0, width: 390, height: 844 },
        })
      );
      const shape = parseToolJson(
        await sendRpc('tools/call', {
          name: 'create_shape',
          arguments: { type: 'rectangle', x: 20, y: 20, width: 120, height: 44, parentId: frameA.id },
        })
      );
      await sendRpc('tools/call', {
        name: 'create_text',
        arguments: { text: 'Hello MCP', x: 30, y: 30, parentId: frameA.id },
      });
      await sendRpc('tools/call', {
        name: 'apply_gradient',
        arguments: {
          nodeId: shape.id,
          type: 'gradient-radial',
          stops: [
            { color: '#ec4899', position: 0 },
            { color: '#6366f1', position: 1 },
          ],
        },
      });
      await sendRpc('tools/call', {
        name: 'set_mask',
        arguments: { nodeId: shape.id, isMask: true, maskType: 'vector' },
      });
      await sendRpc('tools/call', {
        name: 'add_interaction',
        arguments: {
          sourceNodeId: shape.id,
          targetFrameId: frameB.id,
          trigger: 'click',
          action: 'navigate',
          transition: 'slide-in',
        },
      });
      await sendRpc('tools/call', {
        name: 'save_document',
        arguments: {},
      });

      const saved = JSON.parse(await fs.readFile(outputFile, 'utf8'));
      expect(saved.name).toBe('CLI Exported Deck');
      expect(saved.pages[0].nodes).toHaveLength(2);
      expect(saved.pages[0].nodes[0].children).toHaveLength(2);
      expect(saved.pages[0].nodes[0].children[0].isMask).toBe(true);
      expect(saved.pages[0].nodes[0].children[0].fills[0].type).toBe('gradient-radial');
      expect(saved.pages[0].nodes[0].children[0].interactions[0].targetFrameId).toBe(frameB.id);
    } finally {
      child.kill();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
