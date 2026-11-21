# CanvasForge Studio — Model Context Protocol (MCP) Integration Guide

The Model Context Protocol (MCP) is an open standard enabling AI assistants and client applications to securely integrate external data sources and execution tools via standardized JSON-RPC 2.0 messages.

In CanvasForge Studio, the **MCP Command Center** provides a native runtime allowing design teams to connect local command-line utilities, Python scripts, design system APIs, and remote services directly into their vector design workspace.

---

## 1. Architectural Overview

```
┌────────────────────────────────────────────────────────┐
│                  CanvasForge Studio                    │
│                                                        │
│  ┌───────────────────────┐   ┌──────────────────────┐  │
│  │   UI Command Center   │   │  AI Design Assistant │  │
│  │ (MCPCommandCenter.tsx)│   │(AIAssistantEngine.ts)│  │
│  └───────────┬───────────┘   └──────────┬───────────┘  │
│              │                          │              │
│              ▼                          ▼              │
│  ┌──────────────────────────────────────────────────┐  │
│  │               MCPManager (Runtime)               │  │
│  │   - Capability negotiation & Handshake           │  │
│  │   - Tool schema registration & validation        │  │
│  │   - Multi-server execution router                │  │
│  │   - Ring-buffer diagnostic event logging         │  │
│  └───────────────┬───────────────────┬──────────────┘  │
└──────────────────┼───────────────────┼─────────────────┘
                   │                   │
         STDIO (JSON lines)    HTTP / SSE Stream
                   │                   │
                   ▼                   ▼
       ┌───────────────────────┐  ┌───────────────────────┐
       │   Local Node/Python   │  │   Remote Enterprise   │
       │     MCP Server        │  │    MCP Endpoint       │
       └───────────────────────┘  └───────────────────────┘
```

---

## 2. Supported Transports

CanvasForge Studio natively supports both official MCP transport protocols:

### A. Local STDIO Transport
- Launches a child process on the local Windows desktop.
- Communication flows through standard I/O (`stdin` / `stdout`).
- Ideal for local Python data analysis scripts, Node.js asset generators, or CLI utilities.
- Supports configurable environment variables (`env`), working directories (`cwd`), and execution arguments.

### B. Streaming HTTP / SSE Transport
- Connects to remote MCP servers via Server-Sent Events (SSE) and HTTP POST.
- Supports custom authentication headers (`Authorization: Bearer <TOKEN>`).
- Real-time streaming response handling with zero timeout lockup.

---

## 3. Protocol Handshake & Tool Discovery

When a server is enabled in CanvasForge Studio, the runtime automatically initiates the JSON-RPC 2.0 handshake:

### Step 1: Handshake Initialization (`initialize`)
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "capabilities": {
      "tools": { "listChanged": true }
    },
    "clientInfo": {
      "name": "CanvasForge Studio",
      "version": "1.0.0"
    }
  }
}
```

### Step 2: Capability Response
The server responds with supported capabilities:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": {
      "tools": {}
    },
    "serverInfo": {
      "name": "Design Token Engine",
      "version": "1.0.0"
    }
  }
}
```

### Step 3: Tool Discovery (`tools/list`)
CanvasForge Studio queries available tools:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}
```

The server returns an array of tool descriptors with JSON Schema input definitions:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "generate_palette",
        "description": "Generates a cohesive design palette given a base hex color and mood",
        "inputSchema": {
          "type": "object",
          "properties": {
            "baseColor": { "type": "string", "description": "Hex color code e.g. #3b82f6" },
            "count": { "type": "number", "description": "Number of swatches to produce (default: 5)" },
            "harmony": { "type": "string", "enum": ["analogous", "triadic", "complementary"] }
          },
          "required": ["baseColor"]
        }
      }
    ]
  }
}
```

---

## 4. Executing Tools (`tools/call`)

When an operator executes a tool from the **MCP Tool Execution Modal** (`MCPToolExecutionModal.tsx`) or via the AI Design Assistant, CanvasForge Studio sends:
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "generate_palette",
    "arguments": {
      "baseColor": "#6366f1",
      "count": 5,
      "harmony": "analogous"
    }
  }
}
```

The response is parsed and rendered in real time:
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "Generated 5 harmonic swatches: #6366f1, #818cf8, #a5b4fc, #c7d2fe, #e0e7ff"
      }
    ]
  }
}
```

---

## 5. Writing a Custom MCP Server for CanvasForge

Here is an example of an MCP server written in standard Node.js that runs over STDIO:

```javascript
// server.js
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on('line', (line) => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);

  if (msg.method === 'initialize') {
    sendResponse(msg.id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'Token MCP Server', version: '1.0.0' },
    });
  } else if (msg.method === 'tools/list') {
    sendResponse(msg.id, {
      tools: [
        {
          name: 'get_tokens',
          description: 'Returns theme tokens',
          inputSchema: { type: 'object', properties: {} },
        },
      ],
    });
  } else if (msg.method === 'tools/call') {
    sendResponse(msg.id, {
      content: [{ type: 'text', text: JSON.stringify({ primary: '#6366f1', radius: '8px' }) }],
    });
  }
});

function sendResponse(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
}
```

Configure this in CanvasForge Studio with:
- **Transport**: `STDIO`
- **Command**: `node`
- **Arguments**: `C:\path\to\server.js`

CanvasForge Studio will immediately connect, negotiate capabilities, and display the tools ready for instant design execution!
