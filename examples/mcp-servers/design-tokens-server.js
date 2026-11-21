#!/usr/bin/env node
/**
 * CanvasForge Studio — Sample Design Tokens MCP Server (STDIO)
 * 
 * Demonstrates a native Model Context Protocol (MCP 2024-11-05) STDIO server
 * exposing token generation tools to CanvasForge Studio.
 */

import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on('line', (line) => {
  if (!line || !line.trim()) return;

  try {
    const message = JSON.parse(line.trim());
    handleJsonRpc(message);
  } catch (err) {
    sendError(null, -32700, `Parse error: ${err.message}`);
  }
});

function handleJsonRpc(req) {
  const { id, method, params } = req;

  switch (method) {
    case 'initialize':
      sendResponse(id, {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: { listChanged: true },
        },
        serverInfo: {
          name: 'CanvasForge Design Tokens MCP Server',
          version: '1.0.0',
        },
      });
      break;

    case 'notifications/initialized':
      // Client handshake acknowledged
      break;

    case 'tools/list':
      sendResponse(id, {
        tools: [
          {
            name: 'generate_color_palette',
            description: 'Generates a harmonic color palette with tints, shades, and WCAG contrast ratings.',
            inputSchema: {
              type: 'object',
              properties: {
                baseColor: {
                  type: 'string',
                  description: 'Hex color value (e.g. #6366f1)',
                },
                harmony: {
                  type: 'string',
                  enum: ['monochrome', 'complementary', 'analogous', 'triadic'],
                  description: 'Color harmony rule',
                },
              },
              required: ['baseColor'],
            },
          },
          {
            name: 'calculate_type_scale',
            description: 'Calculates a musical typography scale from a base font size and ratio multiplier.',
            inputSchema: {
              type: 'object',
              properties: {
                baseSize: {
                  type: 'number',
                  description: 'Base body size in px (e.g. 16)',
                },
                ratio: {
                  type: 'number',
                  description: 'Scale multiplier (e.g. 1.25 for Major Third, 1.333 for Perfect Fourth)',
                },
              },
              required: ['baseSize'],
            },
          },
        ],
      });
      break;

    case 'tools/call':
      handleToolCall(id, params);
      break;

    default:
      sendError(id, -32601, `Method not found: ${method}`);
  }
}

function handleToolCall(id, params) {
  const { name, arguments: args } = params || {};

  if (name === 'generate_color_palette') {
    const base = args?.baseColor || '#6366f1';
    const harmony = args?.harmony || 'complementary';

    const palette = {
      base,
      harmony,
      swatches: [
        { name: '50', hex: '#eef2ff' },
        { name: '100', hex: '#e0e7ff' },
        { name: '300', hex: '#a5b4fc' },
        { name: '500', hex: base },
        { name: '700', hex: '#4338ca' },
        { name: '900', hex: '#312e81' },
      ],
      tokens: {
        '--color-primary': base,
        '--color-primary-light': '#a5b4fc',
        '--color-primary-dark': '#312e81',
      },
    };

    sendResponse(id, {
      content: [
        {
          type: 'text',
          text: JSON.stringify(palette, null, 2),
        },
      ],
    });
  } else if (name === 'calculate_type_scale') {
    const base = Number(args?.baseSize) || 16;
    const ratio = Number(args?.ratio) || 1.25;

    const scale = {
      baseSize: base,
      ratio,
      steps: {
        caption: Math.round(base / ratio),
        body: base,
        h4: Math.round(base * ratio),
        h3: Math.round(base * Math.pow(ratio, 2)),
        h2: Math.round(base * Math.pow(ratio, 3)),
        h1: Math.round(base * Math.pow(ratio, 4)),
      },
    };

    sendResponse(id, {
      content: [
        {
          type: 'text',
          text: JSON.stringify(scale, null, 2),
        },
      ],
    });
  } else {
    sendError(id, -32602, `Unknown tool: ${name}`);
  }
}

function sendResponse(id, result) {
  const payload = JSON.stringify({ jsonrpc: '2.0', id, result });
  process.stdout.write(payload + '\n');
}

function sendError(id, code, message) {
  const payload = JSON.stringify({
    jsonrpc: '2.0',
    id,
    error: { code, message },
  });
  process.stdout.write(payload + '\n');
}
