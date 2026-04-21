import { useApi } from "../hooks/useApi";
import { formatNumber } from "../lib/utils";

interface AnalyticsData {
  status: Array<{ status: string; queries: number }>;
  topAllowed: Array<{ domain: string; queries: number; tracker?: string }>;
  topBlocked: Array<{ domain: string; queries: number; tracker?: string }>;
  devices: Array<{ id: string; queries: number }>;
}

export function AnalyticsSummaryCards() {
  const { data, loading } = useApi<AnalyticsData>("/analytics/summary", 120000);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-[#0d1117] border border-[#1e293b] rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const total = data?.status?.reduce((s, r) => s + r.queries, 0) || 0;
  const blocked = data?.status?.find((r) => r.status === "blocked")?.queries || 0;
  const allowed = data?.status?.find((r) => r.status === "default")?.queries || 0;
  const blockRate = total > 0 ? Math.round((blocked / total) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Total stats from analytics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-4 card-glow">
          <p className="text-[10px] text-[#64748b] uppercase tracking-widest mb-2">Total histórico</p>
          <p className="text-2xl font-bold font-mono text-white">{formatNumber(total)}</p>
          <p className="text-[11px] text-[#475569] mt-1">todas as queries</p>
        </div>
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-4 card-glow">
          <p className="text-[10px] text-[#64748b] uppercase tracking-widest mb-2">Permitidas</p>
          <p className="text-2xl font-bold font-mono text-[#00ff88]">{formatNumber(allowed)}</p>
          <p className="text-[11px] text-[#475569] mt-1">{total > 0 ? 100 - blockRate : 0}% do total</p>
        </div>
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-4 card-glow">
          <p className="text-[10px] text-[#64748b] uppercase tracking-widest mb-2">Bloqueadas</p>
          <p className="text-2xl font-bold font-mono text-[#ff3b5c]">{formatNumber(blocked)}</p>
          <p className="text-[11px] text-[#475569] mt-1">{blockRate}% bloqueio</p>
        </div>
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-4 card-glow">
          <p className="text-[10px] text-[#64748b] uppercase tracking-widest mb-2">Dispositivos</p>
          <p className="text-2xl font-bold font-mono text-[#0ea5e9]">{data?.devices?.length || 0}</p>
          <p className="text-[11px] text-[#475569] mt-1">na conta</p>
        </div>
      </div>

      {/* Top domains side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00ff88]" />
            Top Domínios Permitidos (histórico)
          </h3>
          <div className="space-y-2">
            {(data?.topAllowed || []).slice(0, 8).map((d, i) => {
              const max = data?.topAllowed?.[0]?.queries || 1;
              return (
                <div key={d.domain}>
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-mono text-[11px] text-[#94a3b8] truncate flex-1">{d.domain}</span>
                    <span className="text-[11px] text-[#64748b] ml-2 shrink-0">{formatNumber(d.queries)}</span>
                  </div>
                  <div className="h-1 bg-[#1e293b] rounded-full overflow-hidden">
                    <div className="h-full bg-[#00ff88] opacity-50 rounded-full transition-all duration-700"
                      style={{ width: `${(d.queries / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#ff3b5c]" />
            Top Domínios Bloqueados (histórico)
          </h3>
          <div className="space-y-2">
            {(data?.topBlocked || []).slice(0, 8).map((d) => {
              const max = data?.topBlocked?.[0]?.queries || 1;
              return (
                <div key={d.domain}>
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-[11px] text-[#ff9a9a] truncate block">{d.domain}</span>
                      {d.tracker && <span className="text-[9px] text-[#475569]">{d.tracker}</span>}
                    </div>
                    <span className="text-[11px] text-[#64748b] ml-2 shrink-0">{formatNumber(d.queries)}</span>
                  </div>
                  <div className="h-1 bg-[#1e293b] rounded-full overflow-hidden">
                    <div className="h-full bg-[#ff3b5c] opacity-60 rounded-full transition-all duration-700"
                      style={{ width: `${(d.queries / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
