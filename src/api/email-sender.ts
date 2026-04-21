// Email alert sender
export interface AlertEmailData {
  anomalyId: number;
  riskLevel: string;
  title: string;
  description: string;
  impact: string;
  deviceName?: string;
  domain?: string;
  timestamp: number;
  type: string;
}

const RISK_COLORS: Record<string, string> = {
  critical: "#ff3b5c",
  high: "#ff7b00",
  medium: "#ffd60a",
  low: "#0ea5e9",
};

const RISK_LABELS: Record<string, string> = {
  critical: "🔴 CRÍTICO",
  high: "🟠 ALTO",
  medium: "🟡 MÉDIO",
  low: "🔵 BAIXO",
};

const TYPE_LABELS: Record<string, string> = {
  traffic_spike: "Pico de Tráfego",
  repeated_blocks: "Bloqueios Repetidos",
  off_hours: "Atividade Fora do Horário",
  dns_tunnel: "Tunelamento DNS",
  new_domain: "Domínio Suspeito Novo",
  multi_device: "Atividade Multi-Dispositivo",
};

export function buildAlertEmail(alert: AlertEmailData, recipientEmail: string): { to: string; subject: string; html: string } {
  const color = RISK_COLORS[alert.riskLevel] || "#0ea5e9";
  const riskLabel = RISK_LABELS[alert.riskLevel] || alert.riskLevel.toUpperCase();
  const typeLabel = TYPE_LABELS[alert.type] || alert.type;
  const dateStr = new Date(alert.timestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#080b12;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#080b12;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#0d1117;border-radius:12px;border:1px solid #1e293b;overflow:hidden;">
        
        <!-- Header -->
        <tr>
          <td style="background:${color}22;border-bottom:2px solid ${color};padding:24px 32px;">
            <table width="100%">
              <tr>
                <td>
                  <p style="margin:0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:2px;font-weight:600;">Automação Análise NextDNS</p>
                  <h1 style="margin:8px 0 0;font-size:20px;color:#f1f5f9;font-weight:700;">Alerta de Segurança</h1>
                </td>
                <td align="right">
                  <span style="background:${color};color:#080b12;padding:6px 16px;border-radius:6px;font-size:13px;font-weight:800;">${riskLabel}</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px;">
            <h2 style="margin:0 0 16px;font-size:18px;color:#f1f5f9;">${alert.title}</h2>

            <table width="100%" style="background:#111827;border-radius:8px;border:1px solid #1e293b;margin-bottom:24px;">
              <tr>
                <td style="padding:16px 20px;border-bottom:1px solid #1e293b;">
                  <p style="margin:0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Tipo de Anomalia</p>
                  <p style="margin:4px 0 0;font-size:14px;color:#f1f5f9;">${typeLabel}</p>
                </td>
                <td style="padding:16px 20px;border-bottom:1px solid #1e293b;">
                  <p style="margin:0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Horário</p>
                  <p style="margin:4px 0 0;font-size:14px;color:#f1f5f9;">${dateStr}</p>
                </td>
              </tr>
              ${alert.deviceName ? `
              <tr>
                <td style="padding:16px 20px;${alert.domain ? "border-bottom:1px solid #1e293b;" : ""}">
                  <p style="margin:0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Dispositivo</p>
                  <p style="margin:4px 0 0;font-size:14px;color:#00ff88;">${alert.deviceName}</p>
                </td>
                ${alert.domain ? `
                <td style="padding:16px 20px;border-bottom:1px solid #1e293b;">
                  <p style="margin:0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Domínio</p>
                  <p style="margin:4px 0 0;font-size:14px;color:#f1f5f9;font-family:monospace;">${alert.domain}</p>
                </td>
                ` : ""}
              </tr>` : ""}
            </table>

            <div style="margin-bottom:20px;">
              <p style="margin:0 0 8px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Descrição</p>
              <p style="margin:0;font-size:14px;color:#cbd5e1;line-height:1.6;">${alert.description}</p>
            </div>

            <div style="background:#ff3b5c11;border:1px solid #ff3b5c33;border-radius:8px;padding:16px;margin-bottom:24px;">
              <p style="margin:0 0 6px;font-size:11px;color:#ff3b5c;text-transform:uppercase;letter-spacing:1px;font-weight:700;">⚠ Potencial de Impacto</p>
              <p style="margin:0;font-size:14px;color:#cbd5e1;line-height:1.6;">${alert.impact}</p>
            </div>

            <p style="margin:0;font-size:12px;color:#374151;text-align:center;">
              Este alerta foi gerado automaticamente pela plataforma Automação Análise NextDNS.<br>
              Acesse o dashboard para detalhes completos e histórico.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:16px 32px;border-top:1px solid #1e293b;background:#080b12;">
            <p style="margin:0;font-size:11px;color:#374151;text-align:center;">
              ID do Alerta: #${alert.anomalyId} • NextDNS Profile: 48899e
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return {
    to: recipientEmail,
    subject: `[${riskLabel}] ${alert.title} — NextDNS Monitor`,
    html,
  };
}
