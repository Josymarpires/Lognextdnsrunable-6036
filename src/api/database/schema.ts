import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// Raw DNS log entries from NextDNS
export const dnsLogs = sqliteTable("dns_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  timestamp: integer("timestamp").notNull(), // unix ms
  device: text("device").notNull(),
  deviceId: text("device_id"),
  domain: text("domain").notNull(),
  type: text("type"), // A, AAAA, CNAME, etc.
  status: text("status").notNull(), // allowed, blocked
  reason: text("reason"), // block reason
  clientIp: text("client_ip"),
  dnssec: integer("dnssec", { mode: "boolean" }),
  protocol: text("protocol"), // UDP, TCP, DoH, DoT
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});

// Behavioral baseline per device
export const deviceBaselines = sqliteTable("device_baselines", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  deviceId: text("device_id").notNull().unique(),
  deviceName: text("device_name").notNull(),
  avgQueriesPerHour: real("avg_queries_per_hour").default(0),
  activeHours: text("active_hours").default("[]"), // JSON array of active hour buckets
  topDomains: text("top_domains").default("[]"), // JSON array of {domain, count}
  avgBlockRate: real("avg_block_rate").default(0),
  lastSeen: integer("last_seen"),
  totalQueries: integer("total_queries").default(0),
  sampleDays: integer("sample_days").default(0),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});

// Detected anomalies
export const anomalies = sqliteTable("anomalies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  timestamp: integer("timestamp").notNull(),
  deviceId: text("device_id"),
  deviceName: text("device_name"),
  type: text("type").notNull(), // traffic_spike, new_domain, repeated_blocks, off_hours, dns_tunnel, multi_device
  riskLevel: text("risk_level").notNull(), // low, medium, high, critical
  title: text("title").notNull(),
  description: text("description").notNull(),
  impact: text("impact"),
  domain: text("domain"),
  count: integer("count").default(1), // for correlations
  resolved: integer("resolved", { mode: "boolean" }).default(false),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});

// Collector state — tracks last processed cursor/timestamp
export const collectorState = sqliteTable("collector_state", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});

// Alert history for email notifications
export const alertHistory = sqliteTable("alert_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  anomalyId: integer("anomaly_id"),
  emailSent: integer("email_sent", { mode: "boolean" }).default(false),
  sentAt: integer("sent_at"),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
