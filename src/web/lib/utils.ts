import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const RISK_CONFIG = {
  critical: { label: "Crítico", color: "#ff3b5c", bg: "bg-[#ff3b5c22]", border: "border-[#ff3b5c55]", text: "text-[#ff3b5c]" },
  high: { label: "Alto", color: "#ff7b00", bg: "bg-[#ff7b0022]", border: "border-[#ff7b0055]", text: "text-[#ff7b00]" },
  medium: { label: "Médio", color: "#ffd60a", bg: "bg-[#ffd60a22]", border: "border-[#ffd60a55]", text: "text-[#ffd60a]" },
  low: { label: "Baixo", color: "#0ea5e9", bg: "bg-[#0ea5e922]", border: "border-[#0ea5e955]", text: "text-[#0ea5e9]" },
};

export const TYPE_LABELS: Record<string, string> = {
  traffic_spike: "Pico de Tráfego",
  repeated_blocks: "Bloqueios Repetidos",
  off_hours: "Atividade Fora do Horário",
  dns_tunnel: "Tunelamento DNS",
  new_domain: "Domínio Suspeito",
  multi_device: "Atividade Multi-Dispositivo",
};

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return "agora mesmo";
  if (diff < 3600000) return `há ${Math.floor(diff / 60000)} min`;
  if (diff < 86400000) return `há ${Math.floor(diff / 3600000)}h`;
  return `há ${Math.floor(diff / 86400000)}d`;
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

export function formatHour(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}
