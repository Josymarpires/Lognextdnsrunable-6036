import { Link, useLocation } from "wouter";
import { useApi, useCollect } from "../hooks/useApi";
import { timeAgo } from "../lib/utils";
import { useState } from "react";

interface Stats {
  totalToday: number;
  lastCollection: number | null;
  anomaliesToday: number;
  criticalToday: number;
}

export function Navbar() {
  const [location] = useLocation();
  const { data: stats } = useApi<Stats>("/stats", 30000);
  const { collect, running } = useCollect();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { path: "/", label: "Dashboard" },
    { path: "/logs", label: "Logs" },
    { path: "/anomalies", label: "Anomalias" },
    { path: "/devices", label: "Dispositivos" },
    { path: "/reports", label: "Relatórios" },
    { path: "/query", label: "IA Consulta" },
    { path: "/settings", label: "Config" },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-[#1e293b] bg-[#080b12]/95 backdrop-blur-sm">
      <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#00ff8822] border border-[#00ff8844] flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1L14 4.5V11.5L8 15L2 11.5V4.5L8 1Z" stroke="#00ff88" strokeWidth="1.5" fill="none"/>
              <circle cx="8" cy="8" r="2" fill="#00ff88"/>
            </svg>
          </div>
          <div>
            <p className="text-xs font-bold text-white leading-none">NextDNS Monitor</p>
            <p className="text-[10px] text-[#64748b] leading-none mt-0.5">48899e</p>
          </div>
        </Link>

        {/* Nav links — desktop */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <span className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                location === item.path
                  ? "bg-[#00ff8822] text-[#00ff88] border border-[#00ff8833]"
                  : "text-[#64748b] hover:text-white hover:bg-[#111827]"
              }`}>
                {item.label}
              </span>
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Live status */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="live-dot" />
            <span className="text-[11px] text-[#64748b]">
              {stats?.lastCollection ? timeAgo(stats.lastCollection) : "aguardando"}
            </span>
          </div>

          {/* Critical badge */}
          {(stats?.criticalToday || 0) > 0 && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#ff3b5c22] border border-[#ff3b5c44] text-[#ff3b5c] text-xs font-bold alert-critical">
              ⚠ {stats?.criticalToday}
            </span>
          )}

          {/* Collect button */}
          <button
            onClick={collect}
            disabled={running}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-all ${
              running
                ? "border-[#00ff8833] text-[#00ff8866] cursor-not-allowed"
                : "border-[#00ff8844] text-[#00ff88] hover:bg-[#00ff8811] cursor-pointer"
            }`}
          >
            {running ? "Coletando..." : "Coletar Agora"}
          </button>

          {/* Mobile menu */}
          <button
            className="md:hidden text-[#64748b] hover:text-white"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeWidth="2" d="M3 6h18M3 12h18M3 18h18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-[#1e293b] bg-[#080b12] px-4 py-3 flex flex-col gap-1">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <span
                onClick={() => setMenuOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm cursor-pointer ${
                  location === item.path ? "text-[#00ff88] bg-[#00ff8811]" : "text-[#94a3b8] hover:text-white"
                }`}
              >
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
