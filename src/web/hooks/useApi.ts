import { useState, useEffect, useCallback } from "react";

export function useApi<T>(endpoint: string, interval?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch(`/api${endpoint}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
      setLastUpdated(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    fetch_();
    if (interval) {
      const timer = setInterval(fetch_, interval);
      return () => clearInterval(timer);
    }
  }, [fetch_, interval]);

  return { data, loading, error, lastUpdated, refetch: fetch_ };
}

export function useCollect() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ collected: number; anomalies: number; error?: string } | null>(null);

  const collect = useCallback(async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/collect", { method: "POST" });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ collected: 0, anomalies: 0, error: "Falha na coleta" });
    } finally {
      setRunning(false);
    }
  }, []);

  return { collect, running, result };
}
