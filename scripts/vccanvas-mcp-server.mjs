#!/usr/bin/env node
/**
 * VC-Canvas Studio Standalone STDIO MCP Server
 * Zero-dependency Node.js ESM JSON-RPC 2.0 server for external AI clients.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';

const PROTOCOL_VERSION = '2024-11-05';

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

function createEmptyDocument(name = 'Untitled Design', backgroundColor = '#0f172a') {
  const now = Date.now();
  const pageId = makeId('page');
  return {
    version: '1.0.0',
    id: makeId('doc'),
    name,
    createdAt: now,
    updatedAt: now,
    activePageId: pageId,
    pages: [
      {
        id: pageId,
        name: 'Page 1',
        nodes: [],
        backgroundColor,
      },
    ],
    metadata: {
      canvasforgeVersion: '1.0.0',
    },
  };
}

let activeDocument = createEmptyDocument();
let currentFilePath = null;

function getActivePage() {
  return activeDocument.pages.find((p) => p.id === activeDocument.activePageId) || activeDocument.pages[0];
}

function findNodeRecursive(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children && node.children.length > 0) {
      const found = findNodeRecursive(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

function findNode(id) {
  for (const page of activeDocument.pages) {
    const found = findNodeRecursive(page.nodes, id);
    if (found) return found;
  }
  return null;
}

function addNodeToActivePage(node, parentId) {
  const page = getActivePage();
  if (parentId) {
    const parent = findNodeRecursive(page.nodes, parentId);
    if (!parent) {
      throw new Error(`Parent node not found: ${parentId}`);
    }
    parent.children = parent.children || [];
    parent.children.push({ ...node, parentId });
  } else {
    page.nodes.push(node);
  }
  activeDocument.updatedAt = Date.now();
}

function countNodesRecursive(nodes) {
  return nodes.reduce((sum, n) => sum + 1 + (n.children ? countNodesRecursive(n.children) : 0), 0);
}

function jsonToolResponse(data) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

const TOOLS = [
  {
    name: 'create_document',
    description: 'Creates a new .vccanvas document or loads an existing one if filePath exists',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Document name' },
        filePath: { type: 'string', description: 'Optional .vccanvas file path' },
        backgroundColor: { type: 'string', description: 'Page background hex color' },
      },
    },
  },
  {
    name: 'load_document',
    description: 'Loads an existing .vccanvas JSON file from disk',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to .vccanvas file' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'get_document_info',
    description: 'Returns document name, pages, node counts, and top-level frames',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_frame',
    description: 'Creates a FrameNode on the active page or inside a parent frame',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Frame name' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        backgroundColor: { type: 'string' },
        layoutMode: { type: 'string', enum: ['none', 'horizontal', 'vertical'] },
        parentId: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'create_shape',
    description: 'Creates a rectangle, ellipse, polygon, or star shape node',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['rectangle', 'ellipse', 'polygon', 'star'] },
        name: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        color: { type: 'string' },
        cornerRadius: { type: 'number' },
        parentId: { type: 'string' },
      },
      required: ['type', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'create_text',
    description: 'Creates a TextNode on the active page or inside a parent frame',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        fontSize: { type: 'number' },
        fontWeight: { type: ['number', 'string'] },
        color: { type: 'string' },
        parentId: { type: 'string' },
      },
      required: ['text', 'x', 'y'],
    },
  },
  {
    name: 'apply_gradient',
    description: 'Applies a linear or radial gradient fill to an existing node',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string' },
        type: { type: 'string', enum: ['gradient-linear', 'gradient-radial'] },
        angle: { type: 'number' },
        stops: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              color: { type: 'string' },
              position: { type: 'number' },
            },
            required: ['color', 'position'],
          },
        },
        opacity: { type: 'number' },
      },
      required: ['nodeId', 'type', 'stops'],
    },
  },
  {
    name: 'set_mask',
    description: 'Configures mask state on an existing node',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string' },
        isMask: { type: 'boolean' },
        maskType: { type: 'string', enum: ['vector', 'alpha', 'luminance'] },
      },
      required: ['nodeId', 'isMask'],
    },
  },
  {
    name: 'add_interaction',
    description: 'Adds a prototype interaction to a source node',
    inputSchema: {
      type: 'object',
      properties: {
        sourceNodeId: { type: 'string' },
        targetFrameId: { type: 'string' },
        trigger: { type: 'string', enum: ['click', 'while-hover', 'after-delay'] },
        action: { type: 'string', enum: ['navigate', 'open-overlay', 'close-overlay', 'back'] },
        transition: { type: 'string', enum: ['instant', 'dissolve', 'smart-animate', 'slide-in'] },
        duration: { type: 'number' },
      },
      required: ['sourceNodeId', 'targetFrameId'],
    },
  },
  {
    name: 'save_document',
    description: 'Saves the current document as a .vccanvas JSON file',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Output .vccanvas file path' },
      },
    },
  },
];

async function executeTool(name, args = {}) {
  switch (name) {
    case 'create_document': {
      if (args.filePath) {
        currentFilePath = path.resolve(args.filePath);
        try {
          const raw = await fs.readFile(currentFilePath, 'utf8');
          activeDocument = JSON.parse(raw);
          return jsonToolResponse({
            status: 'loaded',
            id: activeDocument.id,
            name: activeDocument.name,
            filePath: currentFilePath,
          });
        } catch {
          // File does not exist yet; create a new document bound to filePath
        }
      }
      activeDocument = createEmptyDocument(args.name || 'Untitled Design', args.backgroundColor || '#0f172a');
      return jsonToolResponse({
        status: 'created',
        id: activeDocument.id,
        name: activeDocument.name,
        filePath: currentFilePath,
      });
    }

    case 'load_document': {
      const targetPath = path.resolve(args.filePath);
      const raw = await fs.readFile(targetPath, 'utf8');
      activeDocument = JSON.parse(raw);
      currentFilePath = targetPath;
      return jsonToolResponse({
        status: 'loaded',
        id: activeDocument.id,
        name: activeDocument.name,
        filePath: currentFilePath,
      });
    }

    case 'get_document_info': {
      const activePage = getActivePage();
      const pages = activeDocument.pages.map((p) => ({
        id: p.id,
        name: p.name,
        nodeCount: countNodesRecursive(p.nodes),
      }));
      const totalNodes = pages.reduce((sum, p) => sum + p.nodeCount, 0);
      const frames = (activePage?.nodes || [])
        .filter((n) => n.type === 'frame')
        .map((f) => ({ id: f.id, name: f.name, x: f.x, y: f.y, width: f.width, height: f.height }));

      return jsonToolResponse({
        id: activeDocument.id,
        name: activeDocument.name,
        activePageId: activeDocument.activePageId,
        totalNodes,
        pages,
        frames,
      });
    }

    case 'create_frame': {
      const backgroundColor = args.backgroundColor || '#ffffff';
      const frame = {
        id: makeId('frame'),
        name: args.name || 'Frame',
        type: 'frame',
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 390,
        height: args.height ?? 844,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid', color: backgroundColor, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        backgroundColor,
        clipContent: true,
        children: [],
        layoutMode: args.layoutMode || 'none',
        parentId: args.parentId,
      };
      addNodeToActivePage(frame, args.parentId);
      return jsonToolResponse({
        id: frame.id,
        name: frame.name,
        type: frame.type,
        x: frame.x,
        y: frame.y,
        width: frame.width,
        height: frame.height,
        backgroundColor: frame.backgroundColor,
        layoutMode: frame.layoutMode,
        parentId: args.parentId,
      });
    }

    case 'create_shape': {
      const shapeType = args.type;
      const color = args.color || '#3b82f6';
      const node = {
        id: makeId(shapeType),
        name: args.name || `${shapeType.charAt(0).toUpperCase()}${shapeType.slice(1)}`,
        type: shapeType,
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 100,
        height: args.height ?? 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid', color, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        parentId: args.parentId,
      };
      if (shapeType === 'rectangle') {
        node.cornerRadius = args.cornerRadius ?? 0;
      } else if (shapeType === 'polygon') {
        node.sides = 3;
      } else if (shapeType === 'star') {
        node.points = 5;
        node.innerRadiusRatio = 0.38;
      } else if (shapeType !== 'ellipse') {
        throw new Error(`Unsupported shape type: ${shapeType}`);
      }
      addNodeToActivePage(node, args.parentId);
      return jsonToolResponse({
        id: node.id,
        name: node.name,
        type: node.type,
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        color,
        parentId: args.parentId,
      });
    }

    case 'create_text': {
      const color = args.color || '#000000';
      const textValue = args.text ?? '';
      const textNode = {
        id: makeId('text'),
        name: textValue.slice(0, 32) || 'Text',
        type: 'text',
        text: textValue,
        x: args.x ?? 0,
        y: args.y ?? 0,
        width: args.width ?? 200,
        height: args.height ?? 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: makeId('fill'), type: 'solid', color, opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        fontSize: args.fontSize ?? 16,
        fontFamily: 'Inter, sans-serif',
        fontWeight: args.fontWeight ?? 400,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.4,
        parentId: args.parentId,
      };
      addNodeToActivePage(textNode, args.parentId);
      return jsonToolResponse({
        id: textNode.id,
        name: textNode.name,
        type: textNode.type,
        text: textNode.text,
        x: textNode.x,
        y: textNode.y,
        width: textNode.width,
        height: textNode.height,
        fontSize: textNode.fontSize,
        fontWeight: textNode.fontWeight,
        color,
        parentId: args.parentId,
      });
    }

    case 'apply_gradient': {
      const target = findNode(args.nodeId);
      if (!target) {
        throw new Error(`Node not found: ${args.nodeId}`);
      }
      const gradientFill = {
        id: makeId('fill'),
        type: args.type,
        opacity: args.opacity ?? 1,
        visible: true,
        stops: args.stops,
        angle: args.type === 'gradient-linear' ? (args.angle ?? 180) : args.angle,
      };
      target.fills = [gradientFill];
      activeDocument.updatedAt = Date.now();
      return jsonToolResponse({ nodeId: args.nodeId, fill: gradientFill });
    }

    case 'set_mask': {
      const target = findNode(args.nodeId);
      if (!target) {
        throw new Error(`Node not found: ${args.nodeId}`);
      }
      const isMask = Boolean(args.isMask);
      const maskType = args.maskType ?? (isMask ? 'vector' : undefined);
      target.isMask = isMask;
      target.maskType = maskType;
      activeDocument.updatedAt = Date.now();
      return jsonToolResponse({ nodeId: args.nodeId, isMask, maskType });
    }

    case 'add_interaction': {
      const source = findNode(args.sourceNodeId);
      if (!source) {
        throw new Error(`Source node not found: ${args.sourceNodeId}`);
      }
      const interaction = {
        id: makeId('inter'),
        trigger: args.trigger || 'click',
        action: args.action || 'navigate',
        targetFrameId: args.targetFrameId,
        transition: args.transition || 'dissolve',
        duration: args.duration ?? 300,
        easing: 'ease-out',
      };
      source.interactions = source.interactions || [];
      source.interactions.push(interaction);
      activeDocument.updatedAt = Date.now();
      return jsonToolResponse({ sourceNodeId: args.sourceNodeId, interaction });
    }

    case 'save_document': {
      const targetPath = args.filePath ? path.resolve(args.filePath) : currentFilePath;
      if (!targetPath) {
        throw new Error('No filePath provided and no document path is currently bound');
      }
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      activeDocument.updatedAt = Date.now();
      await fs.writeFile(targetPath, JSON.stringify(activeDocument, null, 2), 'utf8');
      currentFilePath = targetPath;
      return jsonToolResponse({
        status: 'saved',
        filePath: currentFilePath,
        documentId: activeDocument.id,
        name: activeDocument.name,
      });
    }

    default:
      throw new Error(`Tool not found: ${name}`);
  }
}

function sendResponse(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
}

function sendError(id, code, message) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } })}\n`);
}

async function handleMessage(msg) {
  const { id, method, params = {} } = msg;

  // Notifications have no id and expect no response
  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }

  try {
    if (method === 'initialize') {
      sendResponse(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: {
          name: 'vccanvas-mcp-server',
          version: '1.0.0',
        },
      });
      return;
    }

    if (method === 'tools/list') {
      sendResponse(id, { tools: TOOLS });
      return;
    }

    if (method === 'tools/call') {
      try {
        const result = await executeTool(params.name, params.arguments || {});
        sendResponse(id, result);
      } catch (err) {
        sendResponse(id, {
          content: [{ type: 'text', text: err?.message || 'Tool execution error' }],
          isError: true,
        });
      }
      return;
    }

    sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    sendError(id, -32603, err?.message || 'Internal error');
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    void handleMessage(parsed);
  } catch {
    sendError(null, -32700, 'Parse error');
  }
});
