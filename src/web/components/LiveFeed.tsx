import { useApi } from "../hooks/useApi";
import { formatDate } from "../lib/utils";

interface LogEntry {
  id: number;
  timestamp: number;
  device: string;
  domain: string;
  status: string;
  reason?: string;
  protocol?: string;
}

interface LogsResponse {
  data: LogEntry[];
}

export function LiveFeed() {
  const { data, loading } = useApi<LogsResponse>("/logs?limit=50", 30000);
  const logs = data?.data || [];

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-10 bg-[#111827] rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-[#64748b]">
        <svg width="40" height="40" fill="none" viewBox="0 0 24 24" className="mb-3 opacity-30">
          <path stroke="currentColor" strokeWidth="1.5" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H7l5-8v4h4l-5 8z"/>
        </svg>
        <p className="text-sm">Nenhum log coletado ainda.</p>
        <p className="text-xs mt-1">Configure a API key e clique em "Coletar Agora".</p>
      </div>
    );
  }

  return (
    <div className="space-y-px overflow-auto max-h-[400px]">
      {logs.map((log) => (
        <div
          key={log.id}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[#111827] transition-colors ${
            log.status === "blocked" ? "border-l-2 border-[#ff3b5c44]" : "border-l-2 border-transparent"
          }`}
        >
          {/* Status dot */}
          <div className={`w-2 h-2 rounded-full shrink-0 ${
            log.status === "blocked" ? "bg-[#ff3b5c]" : "bg-[#00ff88]"
          }`} />

          {/* Domain */}
          <span className="font-mono text-xs text-[#e2e8f0] truncate flex-1 min-w-0">
            {log.domain}
          </span>

          {/* Device */}
          <span className="text-[11px] text-[#64748b] shrink-0 hidden sm:block max-w-[100px] truncate">
            {log.device}
          </span>

          {/* Status */}
          <span className={`text-[10px] font-bold uppercase shrink-0 ${
            log.status === "blocked" ? "text-[#ff3b5c]" : "text-[#00ff88]"
          }`}>
            {log.status === "blocked" ? "block" : "ok"}
          </span>

          {/* Time */}
          <span className="text-[10px] text-[#475569] shrink-0 hidden md:block">
            {new Date(log.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
      ))}
    </div>
  );
}
