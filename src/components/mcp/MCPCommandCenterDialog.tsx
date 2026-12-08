import React, { useState, useEffect } from 'react';
import {
  X,
  Server,
  Terminal,
  History,
  FileText,
  Plus,
  Play,
  Trash2,
  RefreshCw,
  Power,
  PowerOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  ExternalLink,
  Copy,
  Check,
  Activity,
} from 'lucide-react';
import { MCPManager } from '../../core/mcp/MCPManager';
import { MCPServerConfig, MCPTool, MCPToolCallRecord, MCPLogMessage } from '../../core/mcp/types';
import { MCPToolExecutionModal } from './MCPToolExecutionModal';

interface MCPCommandCenterDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MCPCommandCenterDialog: React.FC<MCPCommandCenterDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const mcpManager = MCPManager.getInstance();

  const [activeTab, setActiveTab] = useState<'servers' | 'tools' | 'history' | 'logs'>('servers');
  const [servers, setServers] = useState(mcpManager.getServers());
  const [tools, setTools] = useState<MCPTool[]>(mcpManager.getAllTools());
  const [history, setHistory] = useState<MCPToolCallRecord[]>([...mcpManager.history]);
  const [logs, setLogs] = useState<MCPLogMessage[]>([...mcpManager.logs]);

  // Search & Filter
  const [toolSearch, setToolSearch] = useState('');
  const [selectedToolForExec, setSelectedToolForExec] = useState<MCPTool | null>(null);

  // New Server Form State
  const [isAddingServer, setIsAddingServer] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [newServerDesc, setNewServerDesc] = useState('');
  const [newServerTransport, setNewServerTransport] = useState<'stdio' | 'http'>('stdio');
  const [newServerCommand, setNewServerCommand] = useState('npx');
  const [newServerArgs, setNewServerArgs] = useState('');
  const [newServerUrl, setNewServerUrl] = useState('');

  // Ping & Client Config Copy State
  const [pingResults, setPingResults] = useState<
    Record<string, { loading?: boolean; ok?: boolean; latencyMs?: number; message?: string }>
  >({});
  const [copiedClient, setCopiedClient] = useState<'claude' | 'cursor' | 'vscode' | null>(null);

  // Sync with MCP Manager updates
  useEffect(() => {
    if (!isOpen) return;

    // Immediately sync latest state on open (so startup auto-connected servers show live status)
    setServers(mcpManager.getServers());
    setTools(mcpManager.getAllTools());
    setHistory([...mcpManager.history]);
    setLogs([...mcpManager.logs]);

    const unsubscribe = mcpManager.subscribe(() => {
      setServers(mcpManager.getServers());
      setTools(mcpManager.getAllTools());
      setHistory([...mcpManager.history]);
    });

    const unsubscribeLogs = mcpManager.onLog((log) => {
      setLogs((prev) => [log, ...prev].slice(0, 500));
    });

    return () => {
      unsubscribe();
      unsubscribeLogs();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddServer = () => {
    if (!newServerName.trim()) {
      alert('Please enter a server name');
      return;
    }

    mcpManager.addServer({
      name: newServerName.trim(),
      description: newServerDesc.trim() || undefined,
      transport: newServerTransport,
      command: newServerTransport === 'stdio' ? newServerCommand.trim() : undefined,
      args: newServerTransport === 'stdio' && newServerArgs.trim() ? newServerArgs.split(/\s+/) : [],
      url: newServerTransport === 'http' ? newServerUrl.trim() : undefined,
      enabled: true,
      autoConnect: true,
      timeoutMs: 30000,
    });

    setIsAddingServer(false);
    setNewServerName('');
    setNewServerDesc('');
    setNewServerArgs('');
    setNewServerUrl('');
  };

  const SERVER_TEMPLATES: {
    id: string;
    label: string;
    name: string;
    description: string;
    transport: 'stdio' | 'http';
    command?: string;
    args?: string;
    url?: string;
  }[] = [
    {
      id: 'stdio',
      label: 'Local STDIO',
      name: 'Local STDIO MCP Server',
      description: 'Run a local MCP server over standard input/output',
      transport: 'stdio',
      command: 'npx',
      args: '-y @modelcontextprotocol/server-everything',
    },
    {
      id: 'http',
      label: 'HTTP/SSE Stream',
      name: 'Remote HTTP/SSE MCP',
      description: 'Connect to a streamable HTTP or SSE MCP endpoint',
      transport: 'http',
      url: 'http://localhost:3001/mcp',
    },
    {
      id: 'sqlite',
      label: 'SQLite Assets',
      name: 'SQLite Design Assets',
      description: 'Query local SQLite database for tokens & assets',
      transport: 'stdio',
      command: 'npx',
      args: '-y @modelcontextprotocol/server-sqlite --db ./design_assets.db',
    },
    {
      id: 'filesystem',
      label: 'Filesystem',
      name: 'Local Workspace Filesystem',
      description: 'Read/write local project files via MCP',
      transport: 'stdio',
      command: 'npx',
      args: '-y @modelcontextprotocol/server-filesystem ./',
    },
  ];

  const handleApplyTemplate = (tpl: (typeof SERVER_TEMPLATES)[number]) => {
    setIsAddingServer(true);
    setNewServerName(tpl.name);
    setNewServerDesc(tpl.description);
    setNewServerTransport(tpl.transport);
    setNewServerCommand(tpl.command || 'npx');
    setNewServerArgs(tpl.args || '');
    setNewServerUrl(tpl.url || '');
  };

  const handleCopyClientConfig = async (client: 'claude' | 'cursor' | 'vscode') => {
    const snippet = mcpManager.getClientConfigSnippet(client);
    try {
      await navigator.clipboard?.writeText(snippet);
    } catch {}
    setCopiedClient(client);
    setTimeout(() => setCopiedClient((prev) => (prev === client ? null : prev)), 2000);
  };

  const handlePingServer = async (serverId: string) => {
    setPingResults((prev) => ({ ...prev, [serverId]: { loading: true } }));
    const res = await mcpManager.pingServer(serverId);
    setPingResults((prev) => ({
      ...prev,
      [serverId]: { loading: false, ok: res.ok, latencyMs: res.latencyMs, message: res.message },
    }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return (
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Connected
          </span>
        );
      case 'connecting':
        return (
          <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-950/50 border border-amber-500/30 px-2 py-0.5 rounded-full font-medium">
            <RefreshCw className="w-2.5 h-2.5 animate-spin" />
            Connecting
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-1 text-[10px] text-red-400 bg-red-950/50 border border-red-500/30 px-2 py-0.5 rounded-full font-medium">
            <AlertCircle className="w-2.5 h-2.5" />
            Error
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[10px] text-ui-muted bg-ui-bg border border-ui-border px-2 py-0.5 rounded-full font-medium">
            Disconnected
          </span>
        );
    }
  };

  const filteredTools = tools.filter(
    (t) =>
      t.name.toLowerCase().includes(toolSearch.toLowerCase()) ||
      t.description?.toLowerCase().includes(toolSearch.toLowerCase()) ||
      t.serverName.toLowerCase().includes(toolSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-4 select-none">
      <div className="glass-floating animate-vc-pop rounded-2xl w-full max-w-4xl h-[85vh] overflow-hidden flex flex-col text-xs text-ui-text">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-ui-border flex items-center justify-between bg-ui-bg">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-ui-accent/20 border border-ui-accent/40 flex items-center justify-center text-ui-accent">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">MCP Command Center</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-ui-bg border border-ui-border text-emerald-400 font-mono">
                  Zero Artificial Quotas
                </span>
              </div>
              <p className="text-[11px] text-ui-muted">
                Manage Model Context Protocol connections, execute tools, and inspect real-time logs
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-ui-hover text-ui-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-ui-border px-5 bg-ui-bg gap-2 pt-2">
          {[
            { id: 'servers', label: 'Servers', icon: Server, badge: servers.length },
            { id: 'tools', label: 'Discovered Tools', icon: Terminal, badge: tools.length },
            { id: 'history', label: 'Execution History', icon: History, badge: history.length },
            { id: 'logs', label: 'Live Logs', icon: FileText, badge: logs.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-2 border-b-2 font-medium transition-colors text-xs ${
                  active
                    ? 'border-ui-accent text-ui-text font-semibold'
                    : 'border-transparent text-ui-muted hover:text-ui-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-ui-border text-ui-muted">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: SERVERS */}
          {activeTab === 'servers' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-ui-muted text-xs">
                  Connected MCP servers provide extensible design, generation, and execution capabilities.
                </span>
                <button
                  onClick={() => setIsAddingServer(true)}
                  className="px-3 py-1.5 studio-btn-primary rounded-lg font-medium flex items-center gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Server</span>
                </button>
              </div>

              {/* Quick-Add Templates & External Client Config Export */}
              <div className="p-3 rounded-lg bg-ui-bg border border-ui-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-ui-muted uppercase font-semibold mr-1">
                    Quick Templates:
                  </span>
                  {SERVER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => handleApplyTemplate(tpl)}
                      className="px-2 py-1 rounded bg-ui-panel border border-ui-border hover:border-ui-accent/50 text-[11px] text-ui-text transition-colors"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-ui-muted uppercase font-semibold mr-1">
                    Copy Client Config:
                  </span>
                  {(
                    [
                      { id: 'claude', label: 'Claude Desktop' },
                      { id: 'cursor', label: 'Cursor' },
                      { id: 'vscode', label: 'VS Code' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleCopyClientConfig(c.id)}
                      className="px-2 py-1 rounded bg-ui-panel border border-ui-border hover:border-ui-accent/50 text-[11px] text-ui-muted hover:text-ui-text flex items-center gap-1 transition-colors"
                      title={`Copy mcpServers JSON for ${c.label}`}
                    >
                      {copiedClient === c.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedClient === c.id ? 'Copied!' : c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Server Modal / Card */}
              {isAddingServer && (
                <div className="p-4 rounded-lg bg-ui-bg border border-ui-accent/40 flex flex-col gap-3 shadow-md">
                  <div className="flex items-center justify-between border-b border-ui-border pb-2">
                    <span className="font-semibold text-xs text-ui-text">Configure New MCP Server</span>
                    <button
                      onClick={() => setIsAddingServer(false)}
                      className="text-ui-muted hover:text-ui-text"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-ui-muted uppercase">Server Name</label>
                      <input
                        type="text"
                        placeholder="e.g. SQLite DB Connector"
                        value={newServerName}
                        onChange={(e) => setNewServerName(e.target.value)}
                        className="px-2.5 py-1.5 rounded bg-ui-panel border border-ui-border text-xs focus:border-ui-accent focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-ui-muted uppercase">Transport Type</label>
                      <select
                        value={newServerTransport}
                        onChange={(e) => setNewServerTransport(e.target.value as any)}
                        className="px-2.5 py-1.5 rounded bg-ui-panel border border-ui-border text-xs focus:border-ui-accent focus:outline-none"
                      >
                        <option value="stdio">Local STDIO (Child Process)</option>
                        <option value="http">Streamable HTTP / SSE</option>
                      </select>
                    </div>
                  </div>

                  {newServerTransport === 'stdio' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] text-ui-muted uppercase">Command</label>
                        <input
                          type="text"
                          placeholder="e.g. npx, node, python"
                          value={newServerCommand}
                          onChange={(e) => setNewServerCommand(e.target.value)}
                          className="px-2.5 py-1.5 rounded bg-ui-panel border border-ui-border text-xs font-mono"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] text-ui-muted uppercase">Arguments (Space-Separated)</label>
                        <input
                          type="text"
                          placeholder="e.g. -y @modelcontextprotocol/server-sqlite --db data.db"
                          value={newServerArgs}
                          onChange={(e) => setNewServerArgs(e.target.value)}
                          className="px-2.5 py-1.5 rounded bg-ui-panel border border-ui-border text-xs font-mono"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-ui-muted uppercase">Server Endpoint URL</label>
                      <input
                        type="text"
                        placeholder="e.g. https://api.myserver.com/mcp"
                        value={newServerUrl}
                        onChange={(e) => setNewServerUrl(e.target.value)}
                        className="px-2.5 py-1.5 rounded bg-ui-panel border border-ui-border text-xs font-mono"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-ui-border">
                    <button
                      onClick={() => setIsAddingServer(false)}
                      className="px-3 py-1 rounded hover:bg-ui-hover text-ui-muted"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddServer}
                      className="px-4 py-1 studio-btn-primary rounded-lg font-medium"
                    >
                      Save Server
                    </button>
                  </div>
                </div>
              )}

              {/* Server List Cards */}
              <div className="grid grid-cols-1 gap-3">
                {servers.map((srv) => {
                  const isBuiltin = srv.config.id.startsWith('builtin');
                  const ping = pingResults[srv.config.id];
                  return (
                    <div
                      key={srv.config.id}
                      className="p-3.5 rounded-lg bg-ui-bg border border-ui-border flex items-center justify-between hover:border-ui-muted transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded bg-ui-panel border border-ui-border flex items-center justify-center shrink-0 mt-0.5">
                          <Server className="w-4 h-4 text-ui-muted" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-ui-text">{srv.config.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-ui-panel border border-ui-border text-ui-muted uppercase font-mono">
                              {srv.config.transport}
                            </span>
                            {getStatusBadge(srv.status)}
                            {ping && !ping.loading && (
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${
                                  ping.ok
                                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                                    : 'bg-red-950/40 border-red-500/30 text-red-300'
                                }`}
                              >
                                {ping.ok ? `${ping.latencyMs}ms • ${ping.message}` : ping.message}
                              </span>
                            )}
                          </div>
                          {srv.config.description && (
                            <p className="text-[11px] text-ui-muted mt-0.5">{srv.config.description}</p>
                          )}
                          <div className="flex items-center gap-3 mt-1.5 text-[10px] text-ui-muted">
                            <span>Tools: <strong className="text-ui-text">{srv.toolCount}</strong></span>
                            {srv.config.command && (
                              <span className="font-mono">
                                Cmd: {srv.config.command} {srv.config.args?.join(' ')}
                              </span>
                            )}
                            {srv.config.url && <span className="font-mono truncate max-w-xs">{srv.config.url}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePingServer(srv.config.id)}
                          disabled={ping?.loading}
                          className="px-2 py-1 rounded bg-ui-panel border border-ui-border hover:border-ui-accent/50 text-[11px] text-ui-muted hover:text-ui-text flex items-center gap-1 disabled:opacity-50"
                          title="Test / Ping Server"
                        >
                          <Activity className={`w-3 h-3 ${ping?.loading ? 'animate-pulse text-amber-400' : ''}`} />
                          <span>{ping?.loading ? 'Pinging...' : 'Test / Ping'}</span>
                        </button>

                        {srv.status === 'connected' ? (
                          <button
                            onClick={() => mcpManager.disconnectServer(srv.config.id)}
                            className="p-1.5 rounded hover:bg-red-950/40 text-red-400 border border-red-500/20"
                            title="Disconnect Server"
                          >
                            <PowerOff className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => mcpManager.connectServer(srv.config.id)}
                            className="px-2.5 py-1 rounded-lg studio-btn-primary font-medium flex items-center gap-1.5"
                            title="Connect Server"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>Connect</span>
                          </button>
                        )}

                        {!isBuiltin && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete server '${srv.config.name}'?`)) {
                                mcpManager.removeServer(srv.config.id);
                              }
                            }}
                            className="p-1.5 rounded hover:bg-ui-hover text-ui-muted hover:text-red-400"
                            title="Delete Server"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DISCOVERED TOOLS */}
          {activeTab === 'tools' && (
            <div className="flex flex-col gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-ui-muted" />
                <input
                  type="text"
                  placeholder="Search discovered tools across all servers..."
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded bg-ui-bg border border-ui-border text-xs focus:border-ui-accent focus:outline-none"
                />
              </div>

              {filteredTools.length === 0 ? (
                <div className="p-8 text-center text-ui-muted flex flex-col items-center">
                  <Terminal className="w-8 h-8 opacity-40 mb-2" />
                  <span>No tools found matching your query.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {filteredTools.map((tool) => (
                    <div
                      key={`${tool.serverId}:${tool.name}`}
                      className="p-3.5 rounded-lg bg-ui-bg border border-ui-border flex items-center justify-between hover:border-ui-muted transition-colors"
                    >
                      <div className="flex-1 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs font-mono text-ui-text">{tool.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-ui-panel border border-ui-border text-ui-muted font-mono">
                            {tool.serverName}
                          </span>
                        </div>
                        {tool.description && (
                          <p className="text-[11px] text-ui-muted mt-1 leading-relaxed">
                            {tool.description}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => setSelectedToolForExec(tool)}
                        className="px-3 py-1.5 studio-btn-primary rounded-lg font-medium flex items-center gap-1.5 text-xs shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>Execute</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EXECUTION HISTORY */}
          {activeTab === 'history' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-ui-muted text-xs">
                  {history.length} execution(s) recorded. Zero artificial call quotas.
                </span>
                {history.length > 0 && (
                  <button
                    onClick={() => mcpManager.clearHistory()}
                    className="text-xs text-ui-muted hover:text-red-400"
                  >
                    Clear History
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="p-8 text-center text-ui-muted flex flex-col items-center">
                  <History className="w-8 h-8 opacity-40 mb-2" />
                  <span>No tool executions recorded yet.</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {history.map((record) => (
                    <div
                      key={record.id}
                      className="p-3 rounded bg-ui-bg border border-ui-border flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-ui-text">{record.toolName}</span>
                          <span className="text-[10px] text-ui-muted font-mono">[{record.serverName}]</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                              record.status === 'success'
                                ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20'
                                : 'bg-red-950/40 text-red-400 border border-red-500/20'
                            }`}
                          >
                            {record.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-ui-muted font-mono">
                          <span>{record.durationMs}ms</span>
                          <span>{new Date(record.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>

                      {/* Arguments & Result preview */}
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                        <div className="p-2 rounded bg-ui-panel border border-ui-border overflow-hidden">
                          <span className="text-ui-muted block mb-1">Inputs:</span>
                          <pre className="truncate text-ui-text">
                            {JSON.stringify(record.arguments)}
                          </pre>
                        </div>
                        <div className="p-2 rounded bg-ui-panel border border-ui-border overflow-hidden">
                          <span className="text-ui-muted block mb-1">Output:</span>
                          <pre
                            className={`truncate ${
                              record.status === 'success' ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {record.error ? record.error : JSON.stringify(record.result)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LIVE LOGS */}
          {activeTab === 'logs' && (
            <div className="flex flex-col gap-2 h-full">
              <div className="flex items-center justify-between pb-1">
                <span className="text-ui-muted text-xs">Streaming server logs and diagnostic traces</span>
                {logs.length > 0 && (
                  <button
                    onClick={() => mcpManager.clearLogs()}
                    className="text-xs text-ui-muted hover:text-red-400"
                  >
                    Clear Logs
                  </button>
                )}
              </div>

              <div className="p-3 rounded bg-black/60 border border-ui-border font-mono text-[11px] overflow-y-auto flex-1 flex flex-col gap-1">
                {logs.length === 0 ? (
                  <div className="text-ui-muted text-center py-4">No log records yet.</div>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-ui-muted shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span
                        className={`uppercase font-bold text-[9px] px-1 rounded shrink-0 ${
                          log.level === 'error'
                            ? 'bg-red-500/20 text-red-400'
                            : log.level === 'warn'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="text-ui-muted shrink-0">[{log.serverName}]</span>
                      <span className="text-ui-text break-all">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tool Execution Drawer */}
      {selectedToolForExec && (
        <MCPToolExecutionModal
          tool={selectedToolForExec}
          isOpen={true}
          onClose={() => setSelectedToolForExec(null)}
        />
      )}
    </div>
  );
};
