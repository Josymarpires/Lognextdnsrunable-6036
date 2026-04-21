import { RISK_CONFIG } from "../lib/utils";

interface RiskBadgeProps {
  level: string;
  size?: "sm" | "md";
}

export function RiskBadge({ level, size = "sm" }: RiskBadgeProps) {
  const cfg = RISK_CONFIG[level as keyof typeof RISK_CONFIG] || RISK_CONFIG.low;
  return (
    <span className={`inline-flex items-center font-bold rounded uppercase tracking-wider border ${cfg.bg} ${cfg.border} ${cfg.text} ${
      size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
    }`}>
      {cfg.label}
    </span>
  );
}
