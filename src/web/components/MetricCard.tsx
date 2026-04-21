import { cn, formatNumber } from "../lib/utils";
import { ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: number | string;
  sublabel?: string;
  icon?: ReactNode;
  color?: "green" | "red" | "blue" | "orange" | "yellow" | "default";
  loading?: boolean;
  className?: string;
}

const COLOR_MAP = {
  green: { value: "text-[#00ff88]", glow: "shadow-[0_0_20px_#00ff8811]", border: "hover:border-[#00ff8833]" },
  red: { value: "text-[#ff3b5c]", glow: "shadow-[0_0_20px_#ff3b5c11]", border: "hover:border-[#ff3b5c33]" },
  blue: { value: "text-[#0ea5e9]", glow: "shadow-[0_0_20px_#0ea5e911]", border: "hover:border-[#0ea5e933]" },
  orange: { value: "text-[#ff7b00]", glow: "", border: "hover:border-[#ff7b0033]" },
  yellow: { value: "text-[#ffd60a]", glow: "", border: "hover:border-[#ffd60a33]" },
  default: { value: "text-white", glow: "", border: "hover:border-[#334155]" },
};

export function MetricCard({ label, value, sublabel, icon, color = "default", loading, className }: MetricCardProps) {
  const colors = COLOR_MAP[color];

  return (
    <div className={cn(
      "bg-[#0d1117] border border-[#1e293b] rounded-xl p-5 card-glow transition-all duration-300",
      colors.border,
      loading && "animate-pulse",
      className
    )}>
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs text-[#64748b] font-medium uppercase tracking-widest">{label}</p>
        {icon && <div className="text-[#334155]">{icon}</div>}
      </div>
      <div className={cn("text-3xl font-bold font-mono num-transition", colors.value)}>
        {loading ? (
          <div className="h-8 w-24 bg-[#1e293b] rounded animate-pulse" />
        ) : (
          typeof value === "number" ? formatNumber(value) : value
        )}
      </div>
      {sublabel && (
        <p className="text-xs text-[#64748b] mt-2">{sublabel}</p>
      )}
    </div>
  );
}
