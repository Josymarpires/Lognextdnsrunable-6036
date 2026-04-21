import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { RiskBadge } from "../components/RiskBadge";
import { timeAgo, formatDate, TYPE_LABELS } from "../lib/utils";

interface Anomaly {
  id: number;
  timestamp: number;
  createdAt: number;
  deviceId?: string;
  deviceName?: string;
  type: string;
  riskLevel: string;
  title: string;
  description: string;
  impact?: string;
  domain?: string;
  count?: number;
}

const RISK_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export default function Anomalies() {
  const [riskFilter, setRiskFilter] = useState("");
  const [selected, setSelected] = useState<Anomaly | null>(null);

  const endpoint = `/anomalies?limit=100${riskFilter ? `&risk=${riskFilter}` : ""}`;
  const { data, loading } = useApi<{ data: Anomaly[] }>(endpoint, 30000);
  const anomalies = (data?.data || []).sort(
    (a, b) => (RISK_ORDER[a.riskLevel as keyof typeof RISK_ORDER] ?? 4) - (RISK_ORDER[b.riskLevel as keyof typeof RISK_ORDER] ?? 4)
  );

  const counts = {
    critical: anomalies.filter((a) => a.riskLevel === "critical").length,
    high: anomalies.filter((a) => a.riskLevel === "high").length,
    medium: anomalies.filter((a) => a.riskLevel === "medium").length,
    low: anomalies.filter((a) => a.riskLevel === "low").length,
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="fade-up-1">
        <h1 className="text-2xl font-bold text-white">Anomalias Detectadas</h1>
        <p className="text-sm text-[#64748b] mt-1">Motor de detecção comportamental · {anomalies.length} eventos</p>
      </div>

      {/* Risk summary cards */}
      <div className="fade-up-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(["critical", "high", "medium", "low"] as const).map((level) => {
          const cfg = {
            critical: { label: "Crítico", color: "#ff3b5c", bg: "#ff3b5c" },
            high: { label: "Alto", color: "#ff7b00", bg: "#ff7b00" },
            medium: { label: "Médio", color: "#ffd60a", bg: "#ffd60a" },
            low: { label: "Baixo", color: "#0ea5e9", bg: "#0ea5e9" },
          }[level];
          return (
            <button
              key={level}
              onClick={() => setRiskFilter(riskFilter === level ? "" : level)}
              className={`p-4 rounded-xl border transition-all text-left ${
                riskFilter === level
                  ? `bg-[${cfg.bg}22] border-[${cfg.bg}55]`
                  : "bg-[#0d1117] border-[#1e293b] hover:border-[#334155]"
              }`}
              style={riskFilter === level ? { background: `${cfg.color}18`, borderColor: `${cfg.color}44` } : {}}
            >
              <p className="text-2xl font-bold font-mono" style={{ color: cfg.color }}>
                {counts[level]}
              </p>
              <p className="text-xs text-[#64748b] mt-1">{cfg.label}</p>
            </button>
          );
        })}
      </div>

      {/* Anomalies list */}
      <div className="fade-up-3 space-y-3">
        {loading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 bg-[#0d1117] border border-[#1e293b] rounded-xl animate-pulse" />
        ))}
        {!loading && anomalies.length === 0 && (
          <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#00ff8811] border border-[#00ff8833] flex items-center justify-center mx-auto mb-4">
              <span className="text-[#00ff88] text-xl">✓</span>
            </div>
            <p className="text-white font-medium">Nenhuma anomalia detectada</p>
            <p className="text-sm text-[#64748b] mt-1">A rede está operando dentro do padrão normal.</p>
          </div>
        )}
        {!loading && anomalies.map((a) => (
          <div
            key={a.id}
            onClick={() => setSelected(selected?.id === a.id ? null : a)}
            className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-4 cursor-pointer hover:border-[#334155] transition-all"
          >
            <div className="flex items-start gap-3">
              <RiskBadge level={a.riskLevel} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-sm font-semibold text-white">{a.title}</p>
                    {a.deviceName && (
                      <p className="text-xs text-[#00ff88] mt-0.5 font-mono">{a.deviceName}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-[#475569]">{timeAgo(a.createdAt || a.timestamp)}</p>
                    <p className="text-[10px] text-[#334155] mt-0.5 font-mono">
                      {TYPE_LABELS[a.type] || a.type}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#94a3b8] mt-2 leading-relaxed">{a.description}</p>

                {selected?.id === a.id && (
                  <div className="mt-3 pt-3 border-t border-[#1e293b] space-y-2 animate-fade-in">
                    {a.domain && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#475569] uppercase tracking-wider">Domínio:</span>
                        <span className="font-mono text-xs text-[#e2e8f0]">{a.domain}</span>
                      </div>
                    )}
                    {a.impact && (
                      <div className="bg-[#ff3b5c0d] border border-[#ff3b5c22] rounded-lg p-3">
                        <p className="text-[11px] text-[#ff7b7b] uppercase tracking-wider mb-1">⚠ Potencial de Impacto</p>
                        <p className="text-xs text-[#cbd5e1] leading-relaxed">{a.impact}</p>
                      </div>
                    )}
                    <p className="text-[11px] text-[#475569]">
                      Horário exato: <span className="font-mono">{formatDate(a.timestamp)}</span> · ID: #{a.id}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
