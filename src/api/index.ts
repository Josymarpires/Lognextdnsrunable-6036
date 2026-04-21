import { Hono } from "hono";
import { cors } from "hono/cors";
import { eq, desc, gte, sql, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./database/schema";
import { Collector } from "./collector";
import { buildAlertEmail } from "./email-sender";

type Bindings = {
  DB: D1Database;
  NEXTDNS_API_KEY: string;
  NEXTDNS_PROFILE_ID: string;
  ALERT_EMAIL: string;
  RESEND_API_KEY?: string;
};

const app = new Hono<{ Bindings: Bindings }>().basePath("api");

app.use(cors({ origin: "*" }));

function getDb(c: { env: Bindings }) {
  return drizzle(c.env.DB, { schema });
}

async function runCollect(env: Bindings) {
  const db = drizzle(env.DB, { schema });
  const profileId = env.NEXTDNS_PROFILE_ID || "48899e";
  const apiKey = env.NEXTDNS_API_KEY || "";
  if (!apiKey) return { collected: 0, anomalies: 0, error: "NEXTDNS_API_KEY not set" };

  const collector = new Collector(db, apiKey, profileId);
  const result = await collector.run();

  // Send pending email alerts
  if (env.RESEND_API_KEY) {
    const pending = await db
      .select()
      .from(schema.alertHistory)
      .where(eq(schema.alertHistory.emailSent, false))
      .all();

    for (const ah of pending) {
      if (!ah.anomalyId) continue;
      const anomaly = await db
        .select()
        .from(schema.anomalies)
        .where(eq(schema.anomalies.id, ah.anomalyId))
        .get();
      if (!anomaly) continue;

      const email = buildAlertEmail(
        {
          anomalyId: anomaly.id,
          riskLevel: anomaly.riskLevel,
          title: anomaly.title,
          description: anomaly.description,
          impact: anomaly.impact || "",
          deviceName: anomaly.deviceName || undefined,
          domain: anomaly.domain || undefined,
          timestamp: anomaly.timestamp,
          type: anomaly.type,
        },
        env.ALERT_EMAIL || "Josymarpires@gmail.com"
      );

      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "NextDNS Monitor <alerts@nextdns-monitor.com>",
            to: email.to,
            subject: email.subject,
            html: email.html,
          }),
        });
        await db
          .update(schema.alertHistory)
          .set({ emailSent: true, sentAt: Date.now() })
          .where(eq(schema.alertHistory.id, ah.id));
      } catch (_) {}
    }
  }

  return result;
}

// ─── Cron handler (every 5 minutes) ─────────────────────────────────────────
export default {
  fetch: app.fetch,
  async scheduled(event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(runCollect(env));
  },
};

// ─── Manual collect trigger ───────────────────────────────────────────────────
app.post("/collect", async (c) => {
  const result = await runCollect(c.env);
  return c.json(result);
});

// ─── Dashboard stats ─────────────────────────────────────────────────────────
app.get("/stats", async (c) => {
  const db = getDb(c);
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

  const [totalToday] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneDayAgo));

  const [blockedToday] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.dnsLogs)
    .where(and(gte(schema.dnsLogs.timestamp, oneDayAgo), eq(schema.dnsLogs.status, "blocked")));

  const [totalWeek] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneWeekAgo));

  const [anomaliesToday] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.anomalies)
    .where(gte(schema.anomalies.createdAt, oneDayAgo));

  const [criticalCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.anomalies)
    .where(and(gte(schema.anomalies.createdAt, oneDayAgo), eq(schema.anomalies.riskLevel, "critical")));

  const deviceCount = await db
    .select({ deviceId: schema.deviceBaselines.deviceId })
    .from(schema.deviceBaselines)
    .all();

  const stateRow = await db
    .select()
    .from(schema.collectorState)
    .where(eq(schema.collectorState.key, "last_timestamp"))
    .get();

  return c.json({
    totalToday: totalToday?.count || 0,
    blockedToday: blockedToday?.count || 0,
    blockRate: totalToday?.count ? Math.round(((blockedToday?.count || 0) / totalToday.count) * 100) : 0,
    totalWeek: totalWeek?.count || 0,
    anomaliesToday: anomaliesToday?.count || 0,
    criticalToday: criticalCount?.count || 0,
    activeDevices: deviceCount.length,
    lastCollection: stateRow ? parseInt(stateRow.value) : null,
  });
});

// ─── Recent logs ─────────────────────────────────────────────────────────────
app.get("/logs", async (c) => {
  const db = getDb(c);
  const limit = Math.min(parseInt(c.req.query("limit") || "100"), 500);
  const device = c.req.query("device");
  const status = c.req.query("status");
  const since = c.req.query("since");

  const conditions: ReturnType<typeof eq>[] = [];
  if (device) conditions.push(eq(schema.dnsLogs.device, device));
  if (status) conditions.push(eq(schema.dnsLogs.status, status));
  if (since) conditions.push(gte(schema.dnsLogs.timestamp, parseInt(since)));

  const logs = await db
    .select()
    .from(schema.dnsLogs)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.dnsLogs.timestamp))
    .limit(limit);

  return c.json({ data: logs });
});

// ─── Anomalies ────────────────────────────────────────────────────────────────
app.get("/anomalies", async (c) => {
  const db = getDb(c);
  const limit = Math.min(parseInt(c.req.query("limit") || "50"), 200);
  const since = c.req.query("since");
  const riskLevel = c.req.query("risk");

  const conditions: ReturnType<typeof eq>[] = [];
  if (since) conditions.push(gte(schema.anomalies.createdAt, parseInt(since)));
  if (riskLevel) conditions.push(eq(schema.anomalies.riskLevel, riskLevel));

  const anomalies = await db
    .select()
    .from(schema.anomalies)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.anomalies.createdAt))
    .limit(limit);

  return c.json({ data: anomalies });
});

// ─── Devices ─────────────────────────────────────────────────────────────────
app.get("/devices", async (c) => {
  const db = getDb(c);
  const devices = await db
    .select()
    .from(schema.deviceBaselines)
    .orderBy(desc(schema.deviceBaselines.lastSeen));

  return c.json({
    data: devices.map((d) => ({
      ...d,
      activeHours: JSON.parse(d.activeHours || "[]"),
      topDomains: JSON.parse(d.topDomains || "[]").slice(0, 10),
    })),
  });
});

// ─── Top domains ─────────────────────────────────────────────────────────────
app.get("/top-domains", async (c) => {
  const db = getDb(c);
  const since = parseInt(c.req.query("since") || String(Date.now() - 24 * 60 * 60 * 1000));
  const limit = parseInt(c.req.query("limit") || "20");
  const status = c.req.query("status");

  const conditions = [gte(schema.dnsLogs.timestamp, since)];
  if (status) conditions.push(eq(schema.dnsLogs.status, status));

  const rows = await db
    .select({
      domain: schema.dnsLogs.domain,
      count: sql<number>`count(*) as count`,
    })
    .from(schema.dnsLogs)
    .where(and(...conditions))
    .groupBy(schema.dnsLogs.domain)
    .orderBy(desc(sql`count`))
    .limit(limit);

  return c.json({ data: rows });
});

// ─── Activity heatmap ────────────────────────────────────────────────────────
app.get("/heatmap", async (c) => {
  const db = getDb(c);
  const since = parseInt(c.req.query("since") || String(Date.now() - 7 * 24 * 60 * 60 * 1000));

  const logs = await db
    .select({ timestamp: schema.dnsLogs.timestamp })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, since));

  const buckets: Record<string, number> = {};
  for (const log of logs) {
    const d = new Date(log.timestamp);
    const key = `${d.getDay()}_${d.getHours()}`;
    buckets[key] = (buckets[key] || 0) + 1;
  }

  const data = Object.entries(buckets).map(([key, count]) => {
    const [day, hour] = key.split("_").map(Number);
    return { day, hour, count };
  });

  return c.json({ data });
});

// ─── Timeline chart ────────────────────────────────────────────────────────
app.get("/timeline", async (c) => {
  const db = getDb(c);
  const days = parseInt(c.req.query("days") || "7");
  const since = Date.now() - days * 24 * 60 * 60 * 1000;

  const logs = await db
    .select({ timestamp: schema.dnsLogs.timestamp, status: schema.dnsLogs.status })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, since));

  const dayBuckets: Record<string, { allowed: number; blocked: number }> = {};
  for (const log of logs) {
    const d = new Date(log.timestamp);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!dayBuckets[key]) dayBuckets[key] = { allowed: 0, blocked: 0 };
    if (log.status === "blocked") dayBuckets[key].blocked++;
    else dayBuckets[key].allowed++;
  }

  const data = Object.entries(dayBuckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, counts]) => ({ date, ...counts }));

  return c.json({ data });
});

// ─── Daily report ─────────────────────────────────────────────────────────
app.get("/report/daily", async (c) => {
  const db = getDb(c);
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

  const [stats] = await db
    .select({
      total: sql<number>`count(*)`,
      blocked: sql<number>`sum(case when status='blocked' then 1 else 0 end)`,
    })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneDayAgo));

  const topAllowed = await db
    .select({ domain: schema.dnsLogs.domain, count: sql<number>`count(*) as c` })
    .from(schema.dnsLogs)
    .where(and(gte(schema.dnsLogs.timestamp, oneDayAgo), eq(schema.dnsLogs.status, "allowed")))
    .groupBy(schema.dnsLogs.domain)
    .orderBy(desc(sql`c`))
    .limit(10);

  const topBlocked = await db
    .select({ domain: schema.dnsLogs.domain, count: sql<number>`count(*) as c` })
    .from(schema.dnsLogs)
    .where(and(gte(schema.dnsLogs.timestamp, oneDayAgo), eq(schema.dnsLogs.status, "blocked")))
    .groupBy(schema.dnsLogs.domain)
    .orderBy(desc(sql`c`))
    .limit(10);

  const anomalies = await db
    .select()
    .from(schema.anomalies)
    .where(gte(schema.anomalies.createdAt, oneDayAgo))
    .orderBy(desc(schema.anomalies.riskLevel));

  const activeDevices = await db
    .select({ device: schema.dnsLogs.device, count: sql<number>`count(*) as c` })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneDayAgo))
    .groupBy(schema.dnsLogs.device)
    .orderBy(desc(sql`c`))
    .limit(10);

  return c.json({
    period: "24h",
    generatedAt: new Date().toISOString(),
    summary: {
      totalQueries: stats?.total || 0,
      blockedQueries: stats?.blocked || 0,
      blockRate: stats?.total ? Math.round(((stats.blocked || 0) / stats.total) * 100) : 0,
    },
    topDomains: topAllowed,
    topBlocked,
    anomalies,
    activeDevices,
  });
});

// ─── Weekly report ────────────────────────────────────────────────────────
app.get("/report/weekly", async (c) => {
  const db = getDb(c);
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const [stats] = await db
    .select({
      total: sql<number>`count(*)`,
      blocked: sql<number>`sum(case when status='blocked' then 1 else 0 end)`,
    })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneWeekAgo));

  const anomaliesByRisk = await db
    .select({
      riskLevel: schema.anomalies.riskLevel,
      count: sql<number>`count(*) as c`,
    })
    .from(schema.anomalies)
    .where(gte(schema.anomalies.createdAt, oneWeekAgo))
    .groupBy(schema.anomalies.riskLevel);

  const topDomains = await db
    .select({ domain: schema.dnsLogs.domain, count: sql<number>`count(*) as c` })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneWeekAgo))
    .groupBy(schema.dnsLogs.domain)
    .orderBy(desc(sql`c`))
    .limit(20);

  const deviceActivity = await db
    .select({
      device: schema.dnsLogs.device,
      total: sql<number>`count(*) as total`,
      blocked: sql<number>`sum(case when status='blocked' then 1 else 0 end) as blocked`,
    })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, oneWeekAgo))
    .groupBy(schema.dnsLogs.device)
    .orderBy(desc(sql`total`));

  return c.json({
    period: "7d",
    generatedAt: new Date().toISOString(),
    summary: {
      totalQueries: stats?.total || 0,
      blockedQueries: stats?.blocked || 0,
      blockRate: stats?.total ? Math.round(((stats.blocked || 0) / stats.total) * 100) : 0,
    },
    anomaliesByRisk,
    topDomains,
    deviceActivity,
  });
});

// ─── Natural language query ───────────────────────────────────────────────
app.post("/query", async (c) => {
  const db = getDb(c);
  const { question } = await c.req.json<{ question: string }>();
  const q = question?.toLowerCase() || "";
  const now = Date.now();

  if (q.includes("suspeito") || q.includes("anomalia") || q.includes("segurança") || q.includes("alerta")) {
    const since = q.includes("semana") ? now - 7 * 86400000 : now - 86400000;
    const anomalies = await db
      .select()
      .from(schema.anomalies)
      .where(gte(schema.anomalies.createdAt, since))
      .orderBy(desc(schema.anomalies.createdAt))
      .limit(10);

    if (anomalies.length === 0) {
      return c.json({ answer: "Nenhuma anomalia detectada no período. A rede está operando normalmente dentro do padrão esperado.", data: [] });
    }
    const critical = anomalies.filter((a) => a.riskLevel === "critical").length;
    const high = anomalies.filter((a) => a.riskLevel === "high").length;
    return c.json({
      answer: `Foram detectadas ${anomalies.length} anomalia(s): ${critical} crítica(s), ${high} de alto risco. Principais eventos: ${anomalies.slice(0, 3).map((a) => a.title).join("; ")}.`,
      data: anomalies,
    });
  }

  if (q.includes("dispositivo") || q.includes("device")) {
    const devices = await db.select().from(schema.deviceBaselines).orderBy(desc(schema.deviceBaselines.totalQueries));
    if (devices.length === 0) {
      return c.json({ answer: "Nenhum dispositivo analisado ainda. Aguarde o próximo ciclo de coleta.", data: [] });
    }
    const most = devices[0];
    return c.json({
      answer: `Há ${devices.length} dispositivo(s) monitorado(s). O mais ativo é "${most.deviceName}" com ${most.totalQueries} consultas totais. Taxa de bloqueio média: ${Math.round((most.avgBlockRate || 0) * 100)}%.`,
      data: devices,
    });
  }

  if (q.includes("hoje") || q.includes("24h") || q.includes("últimas")) {
    const since = now - 86400000;
    const [stats] = await db
      .select({
        total: sql<number>`count(*)`,
        blocked: sql<number>`sum(case when status='blocked' then 1 else 0 end)`,
      })
      .from(schema.dnsLogs)
      .where(gte(schema.dnsLogs.timestamp, since));

    const topDomain = await db
      .select({ domain: schema.dnsLogs.domain, count: sql<number>`count(*) as c` })
      .from(schema.dnsLogs)
      .where(gte(schema.dnsLogs.timestamp, since))
      .groupBy(schema.dnsLogs.domain)
      .orderBy(desc(sql`c`))
      .limit(1);

    return c.json({
      answer: `Nas últimas 24h foram feitas ${stats?.total || 0} consultas DNS. ${stats?.blocked || 0} foram bloqueadas (${stats?.total ? Math.round(((stats.blocked || 0) / stats.total) * 100) : 0}%). Domínio mais acessado: ${topDomain[0]?.domain || "N/A"}.`,
      data: [],
    });
  }

  if (q.includes("bloqueado") || q.includes("blocked")) {
    const topBlocked = await db
      .select({ domain: schema.dnsLogs.domain, count: sql<number>`count(*) as c` })
      .from(schema.dnsLogs)
      .where(and(gte(schema.dnsLogs.timestamp, now - 86400000), eq(schema.dnsLogs.status, "blocked")))
      .groupBy(schema.dnsLogs.domain)
      .orderBy(desc(sql`c`))
      .limit(5);
    return c.json({
      answer: `Os domínios mais bloqueados hoje: ${topBlocked.map((d) => `${d.domain} (${d.count}x)`).join(", ") || "Nenhum bloqueio encontrado."}`,
      data: topBlocked,
    });
  }

  if (q.includes("padrão") || q.includes("mudou") || q.includes("comportamento")) {
    const devices = await db.select().from(schema.deviceBaselines).orderBy(desc(schema.deviceBaselines.updatedAt)).limit(5);
    const anomalies = await db.select().from(schema.anomalies).where(gte(schema.anomalies.createdAt, now - 86400000)).orderBy(desc(schema.anomalies.createdAt)).limit(5);
    const hasChanges = anomalies.some((a) => a.type === "off_hours" || a.type === "traffic_spike");
    return c.json({
      answer: hasChanges
        ? `Foram detectadas mudanças de comportamento: ${anomalies.filter((a) => a.type === "off_hours" || a.type === "traffic_spike").map((a) => a.title).join("; ")}.`
        : `Comportamento da rede dentro do padrão normal. ${devices.length} dispositivo(s) monitorado(s) operando normalmente.`,
      data: anomalies,
    });
  }

  const [stats] = await db
    .select({ total: sql<number>`count(*)` })
    .from(schema.dnsLogs)
    .where(gte(schema.dnsLogs.timestamp, now - 86400000));

  return c.json({
    answer: `Sistema ativo com ${stats?.total || 0} consultas DNS nas últimas 24h. Você pode perguntar sobre: anomalias, dispositivos, domínios bloqueados, atividade de hoje ou comportamento da rede.`,
    data: [],
  });
});

// ─── Analytics sync (pulls aggregate data directly from NextDNS analytics API) ─
app.get("/analytics/summary", async (c) => {
  const apiKey = c.env.NEXTDNS_API_KEY;
  const profileId = c.env.NEXTDNS_PROFILE_ID || "48899e";
  if (!apiKey) return c.json({ error: "NEXTDNS_API_KEY not set" }, 400);

  const { NextDNSClient } = await import("./nextdns");
  const client = new NextDNSClient(apiKey, profileId);

  const [status, topAllowed, topBlocked, devices] = await Promise.all([
    client.getStatusAnalytics(),
    client.getTopDomains({ limit: 20 }),
    client.getTopDomains({ limit: 20, status: "blocked" }),
    client.getDevicesAnalytics(),
  ]);

  return c.json({
    status: status?.data || [],
    topAllowed: topAllowed?.data || [],
    topBlocked: topBlocked?.data || [],
    devices: devices?.data || [],
  });
});

app.get("/ping", (c) => c.json({ ok: true, ts: Date.now() }));
