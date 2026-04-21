import { useApi, useCollect } from "../hooks/useApi";
import { MetricCard } from "../components/MetricCard";
import { LiveFeed } from "../components/LiveFeed";
import { RiskBadge } from "../components/RiskBadge";
import { TimelineChart, ActivityHeatmap, TopDomainsChart, BlockRateDonut } from "../components/Charts";
import { AnalyticsSummaryCards } from "../components/AnalyticsSummary";
import { timeAgo, TYPE_LABELS } from "../lib/utils";
import { Link } from "wouter";

interface Stats {
  totalToday: number;
  blockedToday: number;
  blockRate: number;
  totalWeek: number;
  anomaliesToday: number;
  criticalToday: number;
  activeDevices: number;
  lastCollection: number | null;
}

interface Anomaly {
  id: number;
  timestamp: number;
  deviceName?: string;
  type: string;
  riskLevel: string;
  title: string;
  description: string;
}

export default function Dashboard() {
  const { data: stats, loading: statsLoading } = useApi<Stats>("/stats", 30000);
  const { data: anomaliesData } = useApi<{ data: Anomaly[] }>("/anomalies?limit=5", 30000);
  const { collect, running } = useCollect();

  const anomalies = anomaliesData?.data || [];

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">

      {/* Page header */}
      <div className="fade-up-1 flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-[#64748b] mt-1">
            Monitoramento em tempo real · Profile <span className="font-mono text-[#00ff88]">48899e</span>
            {stats?.lastCollection && (
              <span className="ml-2">· Última coleta: {timeAgo(stats.lastCollection)}</span>
            )}
          </p>
        </div>
        <button
          onClick={collect}
          disabled={running}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
            running
              ? "border-[#00ff8833] text-[#00ff8866] cursor-not-allowed"
              : "border-[#00ff8844] text-[#00ff88] hover:bg-[#00ff8811] cursor-pointer"
          }`}
        >
          {running ? "⟳ Coletando..." : "⟳ Coletar Agora"}
        </button>
      </div>

      {/* Metrics row */}
      <div className="fade-up-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          label="Queries hoje"
          value={stats?.totalToday || 0}
          loading={statsLoading}
          color="default"
          icon={<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="1.5" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/></svg>}
        />
        <MetricCard
          label="Bloqueados"
          value={stats?.blockedToday || 0}
          loading={statsLoading}
          color="red"
          sublabel={`${stats?.blockRate || 0}% do total`}
          icon={<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="1.5" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/></svg>}
        />
        <MetricCard
          label="Anomalias 24h"
          value={stats?.anomaliesToday || 0}
          loading={statsLoading}
          color={stats?.anomaliesToday ? "orange" : "green"}
          sublabel={`${stats?.criticalToday || 0} críticas`}
          icon={<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="1.5" d="M12 2L1 21h22L12 2zm0 9v5m0 2v2"/></svg>}
        />
        <MetricCard
          label="Dispositivos"
          value={stats?.activeDevices || 0}
          loading={statsLoading}
          color="blue"
          icon={<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/><path stroke="currentColor" strokeWidth="1.5" d="M8 21h8m-4-4v4"/></svg>}
        />
        <MetricCard
          label="Queries semana"
          value={stats?.totalWeek || 0}
          loading={statsLoading}
          color="default"
        />
        <MetricCard
          label="Status"
          value={stats?.lastCollection ? "Ativo" : "Inativo"}
          loading={statsLoading}
          color={stats?.lastCollection ? "green" : "red"}
          sublabel={stats?.lastCollection ? timeAgo(stats.lastCollection) : "sem dados"}
        />
      </div>

      {/* Main content grid */}
      <div className="fade-up-3 grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* Timeline chart */}
        <div className="xl:col-span-2 bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Atividade — Últimos 7 dias</h2>
            <div className="flex items-center gap-1.5">
              <div className="live-dot" />
              <span className="text-[11px] text-[#64748b]">ao vivo</span>
            </div>
          </div>
          <TimelineChart />
        </div>

        {/* Block rate */}
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <h2 className="text-sm font-semibold text-white mb-4">Taxa de Bloqueio</h2>
          <BlockRateDonut rate={stats?.blockRate || 0} total={stats?.totalToday || 0} />

          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between py-2 border-t border-[#1e293b]">
              <span className="text-xs text-[#64748b]">Permitidos hoje</span>
              <span className="text-xs font-mono text-[#00ff88]">{((stats?.totalToday || 0) - (stats?.blockedToday || 0)).toLocaleString("pt-BR")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#64748b]">Bloqueados hoje</span>
              <span className="text-xs font-mono text-[#ff3b5c]">{(stats?.blockedToday || 0).toLocaleString("pt-BR")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Second row */}
      <div className="fade-up-4 grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Live log feed */}
        <div className="lg:col-span-2 bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Feed de Eventos ao Vivo</h2>
            <Link href="/logs">
              <span className="text-xs text-[#00ff88] hover:underline cursor-pointer">ver todos →</span>
            </Link>
          </div>
          <LiveFeed />
        </div>

        {/* Top domains */}
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <h2 className="text-sm font-semibold text-white mb-4">Top Domínios Acessados</h2>
          <TopDomainsChart />
        </div>
      </div>

      {/* Analytics from NextDNS (historical aggregate) */}
      <div className="fade-up-5">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-sm font-semibold text-white">Análise Histórica — NextDNS Analytics</h2>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#0ea5e922] border border-[#0ea5e933] text-[#0ea5e9]">direto da API</span>
        </div>
        <AnalyticsSummaryCards />
      </div>

      {/* Third row */}
      <div className="fade-up-6 grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Recent anomalies */}
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Anomalias Recentes</h2>
            <Link href="/anomalies">
              <span className="text-xs text-[#00ff88] hover:underline cursor-pointer">ver todas →</span>
            </Link>
          </div>
          {anomalies.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-[#64748b]">
              <div className="w-8 h-8 rounded-full bg-[#00ff8811] border border-[#00ff8833] flex items-center justify-center mb-2">
                <span className="text-[#00ff88] text-xs">✓</span>
              </div>
              <p className="text-sm">Nenhuma anomalia detectada</p>
            </div>
          ) : (
            <div className="space-y-3">
              {anomalies.map((a) => (
                <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-[#111827] border border-[#1e293b]">
                  <RiskBadge level={a.riskLevel} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-white truncate">{a.title}</p>
                    <p className="text-[11px] text-[#64748b] mt-0.5 truncate">{a.description}</p>
                    <p className="text-[10px] text-[#475569] mt-1">{timeAgo(a.createdAt || a.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity heatmap */}
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
          <h2 className="text-sm font-semibold text-white mb-4">Mapa de Atividade por Hora</h2>
          <ActivityHeatmap />
          <p className="text-[11px] text-[#475569] mt-3">Últimos 7 dias · tons mais escuros = maior atividade</p>
        </div>
      </div>

    </div>
  );
}
