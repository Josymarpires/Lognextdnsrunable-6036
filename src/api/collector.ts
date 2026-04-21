// Collector: fetches NextDNS logs, stores in DB, runs anomaly detection
import { eq, desc, gte } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "./database/schema";
import { NextDNSClient } from "./nextdns";
import { AnomalyEngine } from "./anomaly-engine";

export class Collector {
  private db: DrizzleD1Database<typeof schema>;
  private client: NextDNSClient;
  private engine: AnomalyEngine;
  private profileId: string;

  constructor(db: DrizzleD1Database<typeof schema>, apiKey: string, profileId: string) {
    this.db = db;
    this.client = new NextDNSClient(apiKey, profileId);
    this.engine = new AnomalyEngine();
    this.profileId = profileId;
  }

  async run(): Promise<{ collected: number; anomalies: number; error?: string }> {
    try {
      // Get last processed timestamp
      const stateRow = await this.db
        .select()
        .from(schema.collectorState)
        .where(eq(schema.collectorState.key, "last_timestamp"))
        .get();

      const lastTs = stateRow ? parseInt(stateRow.value) : Date.now() - 10 * 60 * 1000;
      const fromDate = new Date(lastTs).toISOString();

      // Fetch logs from NextDNS
      const response = await this.client.getLogs({
        from: fromDate,
        limit: 1000,
      });

      const logs = response.data || [];
      if (logs.length === 0) {
        return { collected: 0, anomalies: 0 };
      }

      // Insert new logs
      const now = Date.now();
      for (const log of logs) {
        const ts = new Date(log.timestamp).getTime();
        // NextDNS uses "default" for allowed, "blocked" for blocked, "relayed" also allowed
        const normalizedStatus = log.status === "blocked" ? "blocked" : "allowed";
        await this.db.insert(schema.dnsLogs).values({
          timestamp: ts,
          device: log.device?.name || "Desconhecido",
          deviceId: log.device?.id || log.device?.name || "unknown",
          domain: log.domain,
          type: log.type,
          status: normalizedStatus,
          reason: log.reasons?.[0]?.name,
          clientIp: log.clientIp,
          dnssec: log.dnssec,
          protocol: log.protocol,
          createdAt: now,
        }).onConflictDoNothing();
      }

      // Update last timestamp
      const latestTs = Math.max(...logs.map((l) => new Date(l.timestamp).getTime()));
      await this.db
        .insert(schema.collectorState)
        .values({ key: "last_timestamp", value: String(latestTs + 1) })
        .onConflictDoUpdate({
          target: schema.collectorState.key,
          set: { value: String(latestTs + 1), updatedAt: now },
        });

      // Load baseline data (last 7 days) for anomaly detection
      const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
      const recentDbLogs = await this.db
        .select()
        .from(schema.dnsLogs)
        .where(gte(schema.dnsLogs.timestamp, sevenDaysAgo))
        .all();

      const baselineData = recentDbLogs.map((l) => ({
        timestamp: l.timestamp,
        device: l.device,
        deviceId: l.deviceId || l.device,
        domain: l.domain,
        status: l.status,
      }));

      const baselines = this.engine.buildBaseline(baselineData);

      // Save/update baselines
      for (const [devId, bl] of baselines.entries()) {
        await this.db
          .insert(schema.deviceBaselines)
          .values({
            deviceId: devId,
            deviceName: bl.deviceName,
            avgQueriesPerHour: bl.avgQueriesPerHour,
            activeHours: JSON.stringify(bl.activeHours),
            topDomains: JSON.stringify(bl.topDomains),
            avgBlockRate: bl.avgBlockRate,
            totalQueries: bl.totalQueries,
            sampleDays: bl.sampleDays,
            lastSeen: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: schema.deviceBaselines.deviceId,
            set: {
              deviceName: bl.deviceName,
              avgQueriesPerHour: bl.avgQueriesPerHour,
              activeHours: JSON.stringify(bl.activeHours),
              topDomains: JSON.stringify(bl.topDomains),
              avgBlockRate: bl.avgBlockRate,
              totalQueries: bl.totalQueries,
              sampleDays: bl.sampleDays,
              lastSeen: now,
              updatedAt: now,
            },
          });
      }

      // Run anomaly detection on fresh logs
      const anomalyResults = this.engine.detectFromLogs(logs, baselines);
      let anomalyCount = 0;

      for (const a of anomalyResults) {
        // Dedup: check if same type+device+domain was already logged in last 30 min
        const thirtyMinAgo = now - 30 * 60 * 1000;
        const existing = await this.db
          .select()
          .from(schema.anomalies)
          .where(gte(schema.anomalies.createdAt, thirtyMinAgo))
          .all();

        const isDup = existing.some(
          (e) =>
            e.type === a.type &&
            e.deviceId === (a.deviceId || null) &&
            e.domain === (a.domain || null)
        );

        if (!isDup) {
          const inserted = await this.db
            .insert(schema.anomalies)
            .values({
              timestamp: a.timestamp,
              deviceId: a.deviceId,
              deviceName: a.deviceName,
              type: a.type,
              riskLevel: a.riskLevel,
              title: a.title,
              description: a.description,
              impact: a.impact,
              domain: a.domain,
              createdAt: now,
            })
            .returning();

          anomalyCount++;

          // Queue email alert for high/critical
          if (a.riskLevel === "high" || a.riskLevel === "critical") {
            const insertedId = inserted[0]?.id;
            if (insertedId) {
              await this.db.insert(schema.alertHistory).values({
                anomalyId: insertedId,
                emailSent: false,
                createdAt: now,
              });
            }
          }
        }
      }

      return { collected: logs.length, anomalies: anomalyCount };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { collected: 0, anomalies: 0, error: msg };
    }
  }
}
