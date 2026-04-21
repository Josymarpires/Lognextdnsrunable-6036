import { useApi } from "../hooks/useApi";

interface TimelinePoint {
  date: string;
  allowed: number;
  blocked: number;
}

interface HeatmapPoint {
  day: number;
  hour: number;
  count: number;
}

interface TopDomain {
  domain: string;
  count: number;
}

const DAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Simple bar chart using SVG
export function TimelineChart() {
  const { data, loading } = useApi<{ data: TimelinePoint[] }>("/timeline?days=7", 60000);
  const points = data?.data || [];

  if (loading || points.length === 0) {
    return <div className="h-40 bg-[#111827] rounded-lg animate-pulse" />;
  }

  const maxVal = Math.max(...points.map((p) => p.allowed + p.blocked), 1);
  const barWidth = 100 / points.length;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 400 120`} className="w-full" preserveAspectRatio="none">
        {points.map((p, i) => {
          const total = p.allowed + p.blocked;
          const totalH = (total / maxVal) * 90;
          const blockedH = (p.blocked / maxVal) * 90;
          const x = i * (400 / points.length) + 2;
          const w = (400 / points.length) - 4;

          return (
            <g key={p.date}>
              {/* Allowed bar */}
              <rect
                x={x} y={120 - totalH} width={w} height={totalH - blockedH}
                fill="#00ff88" opacity="0.6" rx="2"
              />
              {/* Blocked bar */}
              <rect
                x={x} y={120 - blockedH} width={w} height={blockedH}
                fill="#ff3b5c" opacity="0.8" rx="2"
              />
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between mt-1">
        {points.map((p) => (
          <span key={p.date} className="text-[10px] text-[#475569] flex-1 text-center">
            {p.date.slice(5)}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-[#00ff88] opacity-70" />
          <span className="text-[11px] text-[#64748b]">Permitidos</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-[#ff3b5c] opacity-80" />
          <span className="text-[11px] text-[#64748b]">Bloqueados</span>
        </div>
      </div>
    </div>
  );
}

// Activity heatmap
export function ActivityHeatmap() {
  const { data, loading } = useApi<{ data: HeatmapPoint[] }>("/heatmap", 120000);
  const points = data?.data || [];

  if (loading) {
    return <div className="h-32 bg-[#111827] rounded-lg animate-pulse" />;
  }

  const maxCount = Math.max(...points.map((p) => p.count), 1);
  const grid: Record<string, number> = {};
  for (const p of points) grid[`${p.day}_${p.hour}`] = p.count;

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {/* Hour labels */}
        <div className="flex flex-col gap-1 mr-1">
          <div className="h-5" /> {/* spacer for day row */}
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
            <div key={h} className="h-5 flex items-center">
              <span className="text-[9px] text-[#475569] w-7">{String(h).padStart(2, "0")}h</span>
            </div>
          ))}
        </div>
        {DAY_LABELS.map((day, d) => (
          <div key={day} className="flex flex-col gap-1">
            <div className="h-5 flex items-center justify-center">
              <span className="text-[9px] text-[#475569]">{day}</span>
            </div>
            {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
              const count = grid[`${d}_${h}`] || 0;
              const intensity = count / maxCount;
              return (
                <div
                  key={h}
                  className="w-5 h-5 rounded-sm transition-all"
                  style={{
                    background: count > 0
                      ? `rgba(0, 255, 136, ${0.1 + intensity * 0.9})`
                      : "#111827",
                    border: count > 0 ? "1px solid rgba(0,255,136,0.2)" : "1px solid #1e293b"
                  }}
                  title={`${day} ${h}h: ${count} consultas`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// Top domains horizontal bars
export function TopDomainsChart({ status }: { status?: "blocked" }) {
  const endpoint = status === "blocked"
    ? "/top-domains?limit=10&status=blocked"
    : "/top-domains?limit=10";
  const { data, loading } = useApi<{ data: TopDomain[] }>(endpoint, 60000);
  const domains = data?.data || [];

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 bg-[#111827] rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (domains.length === 0) {
    return <p className="text-sm text-[#64748b] text-center py-6">Sem dados ainda</p>;
  }

  const max = Math.max(...domains.map((d) => d.count), 1);
  const color = status === "blocked" ? "#ff3b5c" : "#00ff88";

  return (
    <div className="space-y-2">
      {domains.map((d) => (
        <div key={d.domain} className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="font-mono text-xs text-[#e2e8f0] truncate">{d.domain}</span>
              <span className="text-xs text-[#64748b] ml-2 shrink-0">{d.count}</span>
            </div>
            <div className="h-1.5 bg-[#111827] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${(d.count / max) * 100}%`, background: color, opacity: 0.7 }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Block rate donut
export function BlockRateDonut({ rate, total }: { rate: number; total: number }) {
  const size = 100;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - rate / 100);

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={50} cy={50} r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
          <circle
            cx={50} cy={50} r={r}
            fill="none"
            stroke={rate > 30 ? "#ff3b5c" : rate > 15 ? "#ff7b00" : "#00ff88"}
            strokeWidth="10"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fill="white" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono">
            {rate}%
          </text>
        </svg>
      </div>
      <div>
        <p className="text-xs text-[#64748b]">Taxa de Bloqueio</p>
        <p className="text-xs text-[#64748b] mt-1">{total.toLocaleString("pt-BR")} total</p>
      </div>
    </div>
  );
}
