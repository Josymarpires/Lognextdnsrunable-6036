import { useState, useEffect } from "react";
import { useCollect } from "../hooks/useApi";

export default function Settings() {
  const [apiKey, setApiKey] = useState("");
  const [profileId, setProfileId] = useState("48899e");
  const [alertEmail, setAlertEmail] = useState("Josymarpires@gmail.com");
  const [resendKey, setResendKey] = useState("");
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const { collect, running, result } = useCollect();

  // Load from localStorage
  useEffect(() => {
    setApiKey(localStorage.getItem("nextdns_api_key") || "");
    setProfileId(localStorage.getItem("nextdns_profile_id") || "48899e");
    setAlertEmail(localStorage.getItem("alert_email") || "Josymarpires@gmail.com");
    setResendKey(localStorage.getItem("resend_api_key") || "");
  }, []);

  async function save() {
    localStorage.setItem("nextdns_api_key", apiKey);
    localStorage.setItem("nextdns_profile_id", profileId);
    localStorage.setItem("alert_email", alertEmail);
    localStorage.setItem("resend_api_key", resendKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function testCollection() {
    setTestResult(null);
    await collect();
    setTestResult(result ? (result.error ? `Erro: ${result.error}` : `✓ Coletou ${result.collected} logs, ${result.anomalies} anomalias detectadas.`) : "Concluído.");
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="fade-up-1">
        <h1 className="text-2xl font-bold text-white">Configurações</h1>
        <p className="text-sm text-[#64748b] mt-1">API key, perfil e canais de alerta</p>
      </div>

      {/* Instructions */}
      <div className="fade-up-2 bg-[#0ea5e911] border border-[#0ea5e922] rounded-xl p-4">
        <p className="text-xs text-[#0ea5e9] font-semibold mb-2">Como obter a API Key do NextDNS</p>
        <ol className="text-xs text-[#94a3b8] space-y-1 list-decimal list-inside">
          <li>Acesse <span className="font-mono text-[#0ea5e9]">nextdns.io</span> e faça login</li>
          <li>Vá em <strong>Account → API</strong> no menu do perfil</li>
          <li>Copie sua API Key e cole abaixo</li>
          <li>O Profile ID já está pré-configurado: <span className="font-mono text-[#00ff88]">48899e</span></li>
        </ol>
      </div>

      {/* Form */}
      <div className="fade-up-3 bg-[#0d1117] border border-[#1e293b] rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white">NextDNS</h2>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-[#64748b] uppercase tracking-wider block mb-2">API Key *</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Sua API key do NextDNS..."
              className="w-full bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2.5 text-sm text-white placeholder-[#475569] focus:border-[#00ff8844] outline-none font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-[#64748b] uppercase tracking-wider block mb-2">Profile ID</label>
            <input
              type="text"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className="w-full bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2.5 text-sm text-white outline-none font-mono focus:border-[#00ff8844]"
            />
          </div>
        </div>
      </div>

      <div className="fade-up-4 bg-[#0d1117] border border-[#1e293b] rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white">Alertas por Email</h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-[#64748b] uppercase tracking-wider block mb-2">Email de destino</label>
            <input
              type="email"
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              className="w-full bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-[#00ff8844]"
            />
          </div>
          <div>
            <label className="text-xs text-[#64748b] uppercase tracking-wider block mb-2">Resend API Key (para envio de email)</label>
            <input
              type="password"
              value={resendKey}
              onChange={(e) => setResendKey(e.target.value)}
              placeholder="re_..."
              className="w-full bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2.5 text-sm text-white placeholder-[#475569] focus:border-[#00ff8844] outline-none font-mono"
            />
            <p className="text-[11px] text-[#475569] mt-1">Obtenha em <span className="font-mono text-[#64748b]">resend.com</span> — plano gratuito disponível</p>
          </div>
        </div>
      </div>

      {/* System info */}
      <div className="fade-up-5 bg-[#0d1117] border border-[#1e293b] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Sistema</h2>
        <div className="space-y-2">
          {[
            { label: "Frequência de coleta", value: "A cada 5 minutos" },
            { label: "Janela de anomalias", value: "30 minutos (dedup)" },
            { label: "Retenção de logs", value: "90 dias" },
            { label: "Baseline comportamental", value: "Últimos 7 dias" },
            { label: "Dispositivos monitorados", value: "Até 15" },
            { label: "Canais de alerta", value: "Email (crítico e alto)" },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between py-1.5 border-b border-[#111827] last:border-0">
              <span className="text-xs text-[#64748b]">{item.label}</span>
              <span className="text-xs text-[#94a3b8] font-mono">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="fade-up-6 flex flex-wrap gap-3">
        <button
          onClick={save}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border transition-all ${
            saved
              ? "bg-[#00ff8822] border-[#00ff8844] text-[#00ff88]"
              : "bg-[#00ff8811] border-[#00ff8833] text-[#00ff88] hover:bg-[#00ff8822]"
          }`}
        >
          {saved ? "✓ Salvo!" : "Salvar Configurações"}
        </button>
        <button
          onClick={testCollection}
          disabled={running || !apiKey}
          className="px-6 py-2.5 rounded-lg text-sm font-semibold border border-[#1e293b] text-[#64748b] hover:text-white hover:border-[#334155] disabled:opacity-40 transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          {running ? "Testando..." : "Testar Coleta"}
        </button>
      </div>

      {testResult && (
        <div className={`rounded-xl p-4 text-sm border ${
          testResult.startsWith("Erro")
            ? "bg-[#ff3b5c11] border-[#ff3b5c33] text-[#ff7b7b]"
            : "bg-[#00ff8811] border-[#00ff8833] text-[#00ff88]"
        }`}>
          {testResult}
        </div>
      )}

      {/* Note about env vars */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-4">
        <p className="text-xs text-[#475569] leading-relaxed">
          <span className="text-[#64748b] font-semibold">Nota sobre produção:</span> Ao fazer deploy, configure as variáveis de ambiente{" "}
          <span className="font-mono text-[#94a3b8]">NEXTDNS_API_KEY</span>,{" "}
          <span className="font-mono text-[#94a3b8]">NEXTDNS_PROFILE_ID</span>,{" "}
          <span className="font-mono text-[#94a3b8]">RESEND_API_KEY</span> e{" "}
          <span className="font-mono text-[#94a3b8]">ALERT_EMAIL</span> nas configurações do Cloudflare Workers para máxima segurança.
        </p>
      </div>
    </div>
  );
}
