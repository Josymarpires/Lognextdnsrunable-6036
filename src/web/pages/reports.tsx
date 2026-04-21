import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { RiskBadge } from "../components/RiskBadge";
import { TopDomainsChart } from "../components/Charts";
import { formatNumber } from "../lib/utils";

interface DailyReport {
  period: string;
  generatedAt: string;
  summary: { totalQueries: number; blockedQueries: number; blockRate: number };
  topDomains: Array<{ domain: string; count: number }>;
  topBlocked: Array<{ domain: string; count: number }>;
  anomalies: Array<{ id: number; riskLevel: string; title: string; description: string }>;
  activeDevices: Array<{ device: string; count: number }>;
}

interface WeeklyReport {
  period: string;
  generatedAt: string;
  summary: { totalQueries: number; blockedQueries: number; blockRate: number };
  anomaliesByRisk: Array<{ riskLevel: string; count: number }>;
  topDomains: Array<{ domain: string; count: number }>;
  deviceActivity: Array<{ device: string; total: number; blocked: number }>;
}

export default function Reports() {
  const [tab, setTab] = useState<"daily" | "weekly">("daily");

  const { data: daily, loading: dailyLoading } = useApi<DailyReport>("/report/daily", 300000);
  const { data: weekly, loading: weeklyLoading } = useApi<WeeklyReport>("/report/weekly", 600000);

  const loading = tab === "daily" ? dailyLoading : weeklyLoading;

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-5">
      <div className="fade-up-1 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Relatórios Analíticos</h1>
          <p className="text-sm text-[#64748b] mt-1">
            {tab === "daily" ? "Últimas 24 horas" : "Últimos 7 dias"}
            {(tab === "daily" ? daily : weekly)?.generatedAt && (
              <span className="ml-2">· Gerado em {new Date((tab === "daily" ? daily : weekly)!.generatedAt).toLocaleString("pt-BR")}</span>
            )}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-[#0d1117] border border-[#1e293b] rounded-lg p-1">
          {(["daily", "weekly"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                tab === t
                  ? "bg-[#00ff8822] text-[#00ff88] border border-[#00ff8833]"
                  : "text-[#64748b] hover:text-white"
              }`}
            >
              {t === "daily" ? "Diário" : "Semanal"}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 bg-[#0d1117] border border-[#1e293b] rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* ─── DAILY REPORT ─────────────────────────────────────── */}
      {!loading && tab === "daily" && daily && (
        <div className="space-y-4 fade-up-2">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Total de Consultas</p>
              <p className="text-3xl font-bold font-mono text-white mt-2">{formatNumber(daily.summary.totalQueries)}</p>
            </div>
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Bloqueados</p>
              <p className="text-3xl font-bold font-mono text-[#ff3b5c] mt-2">{formatNumber(daily.summary.blockedQueries)}</p>
              <p className="text-xs text-[#64748b] mt-1">{daily.summary.blockRate}% do total</p>
            </div>
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Anomalias</p>
              <p className={`text-3xl font-bold font-mono mt-2 ${daily.anomalies.length > 0 ? "text-[#ff7b00]" : "text-[#00ff88]"}`}>
                {daily.anomalies.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top domains */}
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Top Domínios Acessados</h3>
              <div className="space-y-2">
                {daily.topDomains.slice(0, 8).map((d) => (
                  <div key={d.domain} className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#94a3b8] truncate flex-1">{d.domain}</span>
                    <span className="text-xs text-[#64748b] ml-3 shrink-0 font-mono">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top blocked */}
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Top Domínios Bloqueados</h3>
              <div className="space-y-2">
                {daily.topBlocked.length === 0 && (
                  <p className="text-sm text-[#64748b]">Sem bloqueios no período.</p>
                )}
                {daily.topBlocked.slice(0, 8).map((d) => (
                  <div key={d.domain} className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#ff7b7b] truncate flex-1">{d.domain}</span>
                    <span className="text-xs text-[#64748b] ml-3 shrink-0 font-mono">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Security events */}
          {daily.anomalies.length > 0 && (
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Eventos de Segurança</h3>
              <div className="space-y-3">
                {daily.anomalies.map((a) => (
                  <div key={a.id} className="flex items-start gap-3">
                    <RiskBadge level={a.riskLevel} />
                    <div>
                      <p className="text-sm font-medium text-white">{a.title}</p>
                      <p className="text-xs text-[#64748b] mt-0.5">{a.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Device activity */}
          <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Dispositivos Mais Ativos</h3>
            <div className="space-y-2">
              {daily.activeDevices.map((d) => (
                <div key={d.device} className="flex items-center justify-between py-1.5 border-b border-[#111827] last:border-0">
                  <span className="text-sm text-[#e2e8f0]">{d.device}</span>
                  <span className="font-mono text-xs text-[#00ff88]">{d.count} consultas</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── WEEKLY REPORT ─────────────────────────────────────── */}
      {!loading && tab === "weekly" && weekly && (
        <div className="space-y-4 fade-up-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Total (7 dias)</p>
              <p className="text-3xl font-bold font-mono text-white mt-2">{formatNumber(weekly.summary.totalQueries)}</p>
            </div>
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Bloqueados</p>
              <p className="text-3xl font-bold font-mono text-[#ff3b5c] mt-2">{formatNumber(weekly.summary.blockedQueries)}</p>
              <p className="text-xs text-[#64748b] mt-1">{weekly.summary.blockRate}% do total</p>
            </div>
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <p className="text-xs text-[#64748b] uppercase tracking-widest">Anomalias por Risco</p>
              <div className="flex gap-3 mt-2">
                {weekly.anomaliesByRisk.map((r) => (
                  <div key={r.riskLevel}>
                    <p className="text-xl font-bold font-mono text-white">{r.count}</p>
                    <p className="text-[10px] text-[#64748b]">{r.riskLevel}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top domains week */}
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Top Domínios da Semana</h3>
              <div className="space-y-2">
                {weekly.topDomains.slice(0, 10).map((d) => (
                  <div key={d.domain} className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#94a3b8] truncate flex-1">{d.domain}</span>
                    <span className="text-xs text-[#64748b] ml-3 shrink-0 font-mono">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Device activity week */}
            <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Atividade por Dispositivo</h3>
              <div className="space-y-3">
                {weekly.deviceActivity.map((d) => {
                  const blockPct = d.total > 0 ? Math.round((d.blocked / d.total) * 100) : 0;
                  return (
                    <div key={d.device}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-[#e2e8f0]">{d.device}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-[#64748b]">{formatNumber(d.total)}</span>
                          <span className={`text-xs font-mono ${blockPct > 20 ? "text-[#ff7b00]" : "text-[#64748b]"}`}>{blockPct}% bloq.</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[#1e293b] rounded-full overflow-hidden">
                        <div className="h-full bg-[#0ea5e9] opacity-60 rounded-full" style={{ width: `${Math.min((d.total / (weekly.deviceActivity[0]?.total || 1)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {!loading && !daily && tab === "daily" && (
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-12 text-center">
          <p className="text-[#64748b]">Sem dados para gerar relatório. Configure a API key e colete os logs.</p>
        </div>
      )}
    </div>
  );
}
