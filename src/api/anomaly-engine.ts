// Anomaly detection engine
import type { NextDNSLog } from "./nextdns";

export interface AnomalyResult {
  type: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  impact: string;
  deviceId?: string;
  deviceName?: string;
  domain?: string;
  timestamp: number;
}

export interface DeviceBaseline {
  deviceId: string;
  deviceName: string;
  avgQueriesPerHour: number;
  activeHours: number[];
  topDomains: Array<{ domain: string; count: number }>;
  avgBlockRate: number;
  totalQueries: number;
  sampleDays: number;
}

// DNS tunnel indicators: very long subdomains, high entropy, non-standard TLDs
function isDnsTunnelingPattern(domain: string): boolean {
  const parts = domain.split(".");
  // Excessively long subdomain (TXT-over-DNS exfil)
  if (parts.some((p) => p.length > 50)) return true;
  // Too many subdomain levels
  if (parts.length > 6) return true;
  // High entropy check (base64/hex-like subdomains)
  const sub = parts[0] || "";
  const entropy = calculateEntropy(sub);
  if (sub.length > 20 && entropy > 3.8) return true;
  return false;
}

function calculateEntropy(s: string): number {
  if (!s) return 0;
  const freq: Record<string, number> = {};
  for (const c of s) freq[c] = (freq[c] || 0) + 1;
  return Object.values(freq).reduce((e, f) => {
    const p = f / s.length;
    return e - p * Math.log2(p);
  }, 0);
}

// Suspicious TLDs often used in malware
const SUSPICIOUS_TLDS = [".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".club", ".work", ".date", ".download", ".stream"];
const SUSPICIOUS_PATTERNS = ["click", "track", "telemetry", "analytics", "beacon", "pixel"];

function isSuspiciousDomain(domain: string): boolean {
  const lower = domain.toLowerCase();
  if (SUSPICIOUS_TLDS.some((t) => lower.endsWith(t))) return true;
  if (SUSPICIOUS_PATTERNS.some((p) => lower.includes(p))) return true;
  return false;
}

export class AnomalyEngine {
  detectFromLogs(
    recentLogs: NextDNSLog[],
    baselines: Map<string, DeviceBaseline>
  ): AnomalyResult[] {
    const anomalies: AnomalyResult[] = [];
    const now = Date.now();

    // Group logs by device
    const byDevice = new Map<string, NextDNSLog[]>();
    for (const log of recentLogs) {
      const devId = log.device?.id || log.device?.name || "unknown";
      if (!byDevice.has(devId)) byDevice.set(devId, []);
      byDevice.get(devId)!.push(log);
    }

    // Per-device analysis
    for (const [devId, logs] of byDevice.entries()) {
      const baseline = baselines.get(devId);
      const devName = logs[0]?.device?.name || devId;
      const currentHour = new Date().getHours();

      // 1. Traffic spike detection
      const queriesInWindow = logs.length;
      if (baseline && baseline.avgQueriesPerHour > 0) {
        const ratio = queriesInWindow / baseline.avgQueriesPerHour;
        if (ratio > 5) {
          anomalies.push({
            type: "traffic_spike",
            riskLevel: ratio > 10 ? "critical" : "high",
            title: `Pico de tráfego: ${devName}`,
            description: `${queriesInWindow} consultas na janela atual vs média de ${Math.round(baseline.avgQueriesPerHour)}/hora. Aumento de ${Math.round(ratio)}x.`,
            impact: "Possível exfiltração de dados, malware ativo ou aplicativo com comportamento anormal.",
            deviceId: devId,
            deviceName: devName,
            timestamp: now,
          });
        }
      }

      // 2. Repeated blocked domains
      const blockedLogs = logs.filter((l) => l.status === "blocked");
      const blockedDomains = new Map<string, number>();
      for (const l of blockedLogs) {
        blockedDomains.set(l.domain, (blockedDomains.get(l.domain) || 0) + 1);
      }
      for (const [dom, cnt] of blockedDomains.entries()) {
        if (cnt >= 5) {
          anomalies.push({
            type: "repeated_blocks",
            riskLevel: cnt >= 15 ? "high" : "medium",
            title: `Tentativas repetidas de acesso bloqueado`,
            description: `${devName} tentou acessar "${dom}" ${cnt} vezes e foi bloqueado. Possível aplicativo tentando contornar bloqueio.`,
            impact: "Software potencialmente malicioso ou aplicativo tentando comunicação com servidor C2.",
            deviceId: devId,
            deviceName: devName,
            domain: dom,
            timestamp: now,
          });
        }
      }

      // 3. Off-hours activity
      if (baseline && baseline.activeHours.length > 0) {
        const isNormalHour = baseline.activeHours.includes(currentHour);
        if (!isNormalHour && queriesInWindow > 20) {
          anomalies.push({
            type: "off_hours",
            riskLevel: "medium",
            title: `Atividade fora do horário normal: ${devName}`,
            description: `${devName} gerou ${queriesInWindow} consultas às ${currentHour}h, fora do padrão habitual de uso.`,
            impact: "Possível acesso não autorizado ao dispositivo ou processo rodando em background.",
            deviceId: devId,
            deviceName: devName,
            timestamp: now,
          });
        }
      }

      // 4. DNS tunneling patterns
      for (const log of logs) {
        if (isDnsTunnelingPattern(log.domain)) {
          anomalies.push({
            type: "dns_tunnel",
            riskLevel: "critical",
            title: `Possível tunelamento DNS detectado`,
            description: `Consulta suspeita de "${log.domain}" por ${devName}. Domínio apresenta características de tunelamento DNS (alta entropia / subdomain longo).`,
            impact: "Alta probabilidade de exfiltração de dados encapsulada em consultas DNS.",
            deviceId: devId,
            deviceName: devName,
            domain: log.domain,
            timestamp: new Date(log.timestamp).getTime(),
          });
          break; // one alert per device per window
        }
      }

      // 5. New/suspicious domains never seen before
      if (baseline && baseline.topDomains.length > 0) {
        const knownDomains = new Set(baseline.topDomains.map((d) => d.domain));
        for (const log of logs) {
          if (
            !knownDomains.has(log.domain) &&
            isSuspiciousDomain(log.domain) &&
            log.status === "allowed"
          ) {
            anomalies.push({
              type: "new_domain",
              riskLevel: "medium",
              title: `Domínio suspeito nunca acessado antes`,
              description: `${devName} acessou "${log.domain}" pela primeira vez. Domínio apresenta padrão suspeito.`,
              impact: "Possível acesso a infraestrutura de phishing, tracking ou malware.",
              deviceId: devId,
              deviceName: devName,
              domain: log.domain,
              timestamp: new Date(log.timestamp).getTime(),
            });
            break;
          }
        }
      }
    }

    // 6. Multi-device simultaneous anomaly
    if (byDevice.size >= 3) {
      const allSpiked = [...byDevice.entries()].filter(([, logs]) => logs.length > 30);
      if (allSpiked.length >= 3) {
        anomalies.push({
          type: "multi_device",
          riskLevel: "high",
          title: `Atividade simultânea em ${allSpiked.length} dispositivos`,
          description: `${allSpiked.length} dispositivos apresentaram volume alto de consultas simultaneamente. Possível propagação lateral ou atualização em massa.`,
          impact: "Possível comprometimento de múltiplos dispositivos ou evento de rede coordenado.",
          timestamp: now,
        });
      }
    }

    return anomalies;
  }

  buildBaseline(allLogs: Array<{ timestamp: number; device: string; deviceId: string; domain: string; status: string }>): Map<string, DeviceBaseline> {
    const baselines = new Map<string, DeviceBaseline>();

    const byDevice = new Map<string, typeof allLogs>();
    for (const log of allLogs) {
      if (!byDevice.has(log.deviceId)) byDevice.set(log.deviceId, []);
      byDevice.get(log.deviceId)!.push(log);
    }

    for (const [devId, logs] of byDevice.entries()) {
      const devName = logs[0]?.device || devId;
      const totalQueries = logs.length;

      // Active hours
      const hourCounts: Record<number, number> = {};
      for (const l of logs) {
        const h = new Date(l.timestamp).getHours();
        hourCounts[h] = (hourCounts[h] || 0) + 1;
      }
      const maxHourCount = Math.max(...Object.values(hourCounts), 1);
      const activeHours = Object.entries(hourCounts)
        .filter(([, c]) => c >= maxHourCount * 0.15) // hours with at least 15% of peak
        .map(([h]) => parseInt(h));

      // Top domains
      const domainCounts: Record<string, number> = {};
      for (const l of logs) {
        domainCounts[l.domain] = (domainCounts[l.domain] || 0) + 1;
      }
      const topDomains = Object.entries(domainCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 50)
        .map(([domain, count]) => ({ domain, count }));

      // Block rate
      const blocked = logs.filter((l) => l.status === "blocked").length;
      const avgBlockRate = totalQueries > 0 ? blocked / totalQueries : 0;

      // Avg queries per hour (over sample period)
      const timestamps = logs.map((l) => l.timestamp);
      const span = timestamps.length > 1
        ? (Math.max(...timestamps) - Math.min(...timestamps)) / 3600000
        : 1;
      const avgQueriesPerHour = span > 0 ? totalQueries / span : totalQueries;

      baselines.set(devId, {
        deviceId: devId,
        deviceName: devName,
        avgQueriesPerHour,
        activeHours,
        topDomains,
        avgBlockRate,
        totalQueries,
        sampleDays: Math.ceil(span / 24),
      });
    }

    return baselines;
  }
}
