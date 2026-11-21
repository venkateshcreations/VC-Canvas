#!/usr/bin/env python3
"""
CanvasForge Studio — Sample Python Weather Widget MCP Server (STDIO)

Demonstrates a Python-based Model Context Protocol (MCP 2024-11-05) STDIO server
allowing CanvasForge Studio to dynamically synthesize live weather widget components.
"""

import sys
import json

def send_response(req_id, result):
    payload = json.dumps({"jsonrpc": "2.0", "id": req_id, "result": result})
    sys.stdout.write(payload + "\n")
    sys.stdout.flush()

def send_error(req_id, code, message):
    payload = json.dumps({"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": message}})
    sys.stdout.write(payload + "\n")
    sys.stdout.flush()

def main():
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            req = json.loads(line.strip())
        except Exception as e:
            send_error(None, -32700, f"Parse error: {str(e)}")
            continue

        req_id = req.get("id")
        method = req.get("method")
        params = req.get("params", {})

        if method == "initialize":
            send_response(req_id, {
                "protocolVersion": "2024-11-05",
                "capabilities": {
                    "tools": {"listChanged": True}
                },
                "serverInfo": {
                    "name": "Python Weather Widget MCP",
                    "version": "1.0.0"
                }
            })
        elif method == "notifications/initialized":
            pass
        elif method == "tools/list":
            send_response(req_id, {
                "tools": [
                    {
                        "name": "generate_weather_card",
                        "description": "Generates a styled weather forecast widget schema with temperature and precipitation.",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "city": {"type": "string", "description": "City name (e.g. San Francisco, Tokyo)"},
                                "units": {"type": "string", "enum": ["celsius", "fahrenheit"], "default": "celsius"}
                            },
                            "required": ["city"]
                        }
                    }
                ]
            })
        elif method == "tools/call":
            tool_name = params.get("name")
            args = params.get("arguments", {})
            if tool_name == "generate_weather_card":
                city = args.get("city", "San Francisco")
                units = args.get("units", "celsius")
                temp = "22°C" if units == "celsius" else "72°F"
                widget = {
                    "type": "weather_card",
                    "city": city,
                    "condition": "Partly Cloudy",
                    "temperature": temp,
                    "humidity": "64%",
                    "wind": "12 km/h",
                    "forecast": [
                        {"day": "Mon", "high": "23°", "low": "15°"},
                        {"day": "Tue", "high": "25°", "low": "16°"},
                        {"day": "Wed", "high": "21°", "low": "14°"}
                    ]
                }
                send_response(req_id, {
                    "content": [
                        {
                            "type": "text",
                            "text": json.dumps(widget, indent=2)
                        }
                    ]
                })
            else:
                send_error(req_id, -32602, f"Unknown tool: {tool_name}")
        else:
            send_error(req_id, -32601, f"Method not found: {method}")

if __name__ == "__main__":
    main()
