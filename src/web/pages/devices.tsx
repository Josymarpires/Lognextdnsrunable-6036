import { useApi } from "../hooks/useApi";
import { formatNumber, timeAgo } from "../lib/utils";

interface Device {
  id: number;
  deviceId: string;
  deviceName: string;
  avgQueriesPerHour: number;
  activeHours: number[];
  topDomains: Array<{ domain: string; count: number }>;
  avgBlockRate: number;
  totalQueries: number;
  sampleDays: number;
  lastSeen: number;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function Devices() {
  const { data, loading } = useApi<{ data: Device[] }>("/devices", 60000);
  const devices = data?.data || [];

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-5">
      <div className="fade-up-1">
        <h1 className="text-2xl font-bold text-white">Dispositivos</h1>
        <p className="text-sm text-[#64748b] mt-1">Perfil comportamental por dispositivo · {devices.length} monitorados</p>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-[#0d1117] border border-[#1e293b] rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {!loading && devices.length === 0 && (
        <div className="bg-[#0d1117] border border-[#1e293b] rounded-xl p-12 text-center">
          <p className="text-[#64748b]">Nenhum dispositivo monitorado ainda.</p>
          <p className="text-sm text-[#475569] mt-1">Colete logs para construir os perfis comportamentais.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {devices.map((device) => {
          const blockPct = Math.round((device.avgBlockRate || 0) * 100);
          const isActive = device.lastSeen && Date.now() - device.lastSeen < 30 * 60 * 1000;

          return (
            <div key={device.deviceId} className="fade-up bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0ea5e922] border border-[#0ea5e933] flex items-center justify-center">
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
                      <rect x="2" y="3" width="20" height="14" rx="2" stroke="#0ea5e9" strokeWidth="1.5"/>
                      <path stroke="#0ea5e9" strokeWidth="1.5" d="M8 21h8m-4-4v4"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{device.deviceName}</p>
                    <p className="text-[11px] font-mono text-[#475569]">{device.deviceId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${isActive ? "bg-[#00ff88]" : "bg-[#334155]"}`} />
                  <span className={`text-[10px] ${isActive ? "text-[#00ff88]" : "text-[#475569]"}`}>
                    {isActive ? "ativo" : "inativo"}
                  </span>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-[#111827] rounded-lg p-2.5 text-center">
                  <p className="text-base font-bold font-mono text-white">{formatNumber(device.totalQueries)}</p>
                  <p className="text-[10px] text-[#475569] mt-0.5">total</p>
                </div>
                <div className="bg-[#111827] rounded-lg p-2.5 text-center">
                  <p className="text-base font-bold font-mono text-[#0ea5e9]">{Math.round(device.avgQueriesPerHour)}</p>
                  <p className="text-[10px] text-[#475569] mt-0.5">q/hora</p>
                </div>
                <div className="bg-[#111827] rounded-lg p-2.5 text-center">
                  <p className={`text-base font-bold font-mono ${blockPct > 20 ? "text-[#ff7b00]" : "text-[#00ff88]"}`}>{blockPct}%</p>
                  <p className="text-[10px] text-[#475569] mt-0.5">bloq.</p>
                </div>
              </div>

              {/* Active hours bar */}
              <div className="mb-4">
                <p className="text-[10px] text-[#475569] uppercase tracking-wider mb-2">Horários ativos</p>
                <div className="flex gap-0.5">
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      className="flex-1 h-4 rounded-sm"
                      style={{
                        background: device.activeHours.includes(h) ? "#00ff88" : "#1e293b",
                        opacity: device.activeHours.includes(h) ? 0.7 : 1,
                      }}
                      title={`${h}:00`}
                    />
                  ))}
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-[#334155]">00h</span>
                  <span className="text-[9px] text-[#334155]">12h</span>
                  <span className="text-[9px] text-[#334155]">23h</span>
                </div>
              </div>

              {/* Top domains */}
              {device.topDomains.length > 0 && (
                <div>
                  <p className="text-[10px] text-[#475569] uppercase tracking-wider mb-2">Top domínios</p>
                  <div className="space-y-1">
                    {device.topDomains.slice(0, 4).map((d) => (
                      <div key={d.domain} className="flex items-center justify-between">
                        <span className="font-mono text-[11px] text-[#94a3b8] truncate flex-1">{d.domain}</span>
                        <span className="text-[11px] text-[#475569] ml-2 shrink-0">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Last seen */}
              {device.lastSeen && (
                <p className="text-[10px] text-[#334155] mt-3">
                  Visto {timeAgo(device.lastSeen)} · {device.sampleDays}d de dados
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
