import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { formatDate } from "../lib/utils";

interface LogEntry {
  id: number;
  timestamp: number;
  device: string;
  domain: string;
  status: string;
  type?: string;
  reason?: string;
  protocol?: string;
}

export default function Logs() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(100);

  const endpoint = `/logs?limit=${limit}${statusFilter ? `&status=${statusFilter}` : ""}`;
  const { data, loading, lastUpdated } = useApi<{ data: LogEntry[] }>(endpoint, 30000);
  const logs = data?.data || [];

  const filtered = search
    ? logs.filter((l) => l.domain.includes(search) || l.device.toLowerCase().includes(search.toLowerCase()))
    : logs;

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-5">
      <div className="fade-up-1 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Logs DNS</h1>
          <p className="text-sm text-[#64748b] mt-1">
            {filtered.length} eventos · {lastUpdated ? `atualizado ${new Date(lastUpdated).toLocaleTimeString("pt-BR")}` : "carregando..."}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="fade-up-2 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar domínio ou dispositivo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] bg-[#0d1117] border border-[#1e293b] rounded-lg px-3 py-2 text-sm text-white placeholder-[#475569] focus:border-[#00ff8844] outline-none font-mono"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#0d1117] border border-[#1e293b] rounded-lg px-3 py-2 text-sm text-white focus:border-[#00ff8844] outline-none"
        >
          <option value="">Todos</option>
          <option value="allowed">Permitidos</option>
          <option value="blocked">Bloqueados</option>
        </select>
        <select
          value={limit}
          onChange={(e) => setLimit(parseInt(e.target.value))}
          className="bg-[#0d1117] border border-[#1e293b] rounded-lg px-3 py-2 text-sm text-white focus:border-[#00ff8844] outline-none"
        >
          <option value="50">50</option>
          <option value="100">100</option>
          <option value="200">200</option>
          <option value="500">500</option>
        </select>
      </div>

      {/* Table */}
      <div className="fade-up-3 bg-[#0d1117] border border-[#1e293b] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1e293b]">
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium">Status</th>
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium">Domínio</th>
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium">Dispositivo</th>
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium hidden md:table-cell">Tipo</th>
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium hidden lg:table-cell">Motivo</th>
                <th className="text-left px-4 py-3 text-[11px] text-[#475569] uppercase tracking-widest font-medium">Horário</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 10 }).map((_, i) => (
                <tr key={i} className="border-b border-[#111827]">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-[#111827] rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))}
              {!loading && filtered.map((log, i) => (
                <tr
                  key={log.id}
                  className={`border-b border-[#0d1117] hover:bg-[#111827] transition-colors ${
                    i % 2 === 0 ? "" : "bg-[#080b1244]"
                  }`}
                >
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      log.status === "blocked" ? "text-[#ff3b5c]" : "text-[#00ff88]"
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        log.status === "blocked" ? "bg-[#ff3b5c]" : "bg-[#00ff88]"
                      }`} />
                      {log.status === "blocked" ? "Block" : "OK"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-mono text-xs text-[#e2e8f0] max-w-[300px] block truncate">{log.domain}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="text-xs text-[#94a3b8]">{log.device}</span>
                  </td>
                  <td className="px-4 py-2.5 hidden md:table-cell">
                    <span className="text-xs text-[#64748b] font-mono">{log.type || "A"}</span>
                  </td>
                  <td className="px-4 py-2.5 hidden lg:table-cell">
                    <span className="text-xs text-[#64748b]">{log.reason || "—"}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="text-xs font-mono text-[#475569]">
                      {new Date(log.timestamp).toLocaleString("pt-BR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#64748b]">
                    Nenhum log encontrado. Configure a API key em "Config" e colete os dados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
