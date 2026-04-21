import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

const SUGGESTED = [
  "O que mudou no comportamento da rede hoje?",
  "Houve algo suspeito nas últimas 24 horas?",
  "Qual dispositivo apresentou atividade fora do padrão?",
  "Quais foram os principais eventos de segurança da semana?",
  "Quais domínios foram mais bloqueados hoje?",
  "Quantas consultas foram feitas hoje?",
];

export default function Query() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Olá! Sou a IA de análise do NextDNS Monitor. Posso responder perguntas sobre sua rede, anomalias, dispositivos e atividade recente. O que você quer saber?",
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(question: string) {
    if (!question.trim() || loading) return;

    const userMsg: Message = { role: "user", content: question, timestamp: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.answer || "Não encontrei dados para essa consulta.", timestamp: Date.now() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Erro ao processar a consulta. Verifique se o sistema está configurado.", timestamp: Date.now() },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="fade-up-1 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#a855f722] border border-[#a855f744] flex items-center justify-center">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
              <path stroke="#a855f7" strokeWidth="1.5" d="M12 2a4 4 0 0 1 4 4c0 1.5-.8 2.8-2 3.5V11h-4V9.5A4 4 0 0 1 8 6a4 4 0 0 1 4-4zM8 13h8a2 2 0 0 1 2 2v5H6v-5a2 2 0 0 1 2-2z"/>
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Consulta em Linguagem Natural</h1>
            <p className="text-xs text-[#64748b]">Pergunte qualquer coisa sobre sua rede em português</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-6 h-6 rounded-full bg-[#a855f722] border border-[#a855f744] flex items-center justify-center mr-2 mt-1 shrink-0">
                <span className="text-[10px] text-[#a855f7]">IA</span>
              </div>
            )}
            <div className={`max-w-[80%] rounded-xl px-4 py-3 ${
              msg.role === "user"
                ? "bg-[#00ff8811] border border-[#00ff8822] text-[#e2e8f0]"
                : "bg-[#111827] border border-[#1e293b] text-[#cbd5e1]"
            }`}>
              <p className="text-sm leading-relaxed">{msg.content}</p>
              <p className="text-[10px] text-[#475569] mt-1.5">
                {new Date(msg.timestamp).toLocaleTimeString("pt-BR")}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="w-6 h-6 rounded-full bg-[#a855f722] border border-[#a855f744] flex items-center justify-center mr-2 mt-1 shrink-0">
              <span className="text-[10px] text-[#a855f7]">IA</span>
            </div>
            <div className="bg-[#111827] border border-[#1e293b] rounded-xl px-4 py-3">
              <div className="flex gap-1.5 items-center">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#a855f7] animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTED.map((s) => (
          <button
            key={s}
            onClick={() => sendMessage(s)}
            disabled={loading}
            className="text-xs px-3 py-1.5 bg-[#0d1117] border border-[#1e293b] rounded-full text-[#64748b] hover:text-white hover:border-[#334155] transition-all cursor-pointer disabled:opacity-40"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
          placeholder="Pergunte sobre a sua rede..."
          disabled={loading}
          className="flex-1 bg-[#0d1117] border border-[#1e293b] rounded-xl px-4 py-3 text-sm text-white placeholder-[#475569] focus:border-[#a855f744] outline-none disabled:opacity-50"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={loading || !input.trim()}
          className="px-4 py-3 rounded-xl bg-[#a855f722] border border-[#a855f744] text-[#a855f7] hover:bg-[#a855f733] disabled:opacity-40 transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeWidth="2" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
