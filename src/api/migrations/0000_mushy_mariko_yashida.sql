CREATE TABLE `alert_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`anomaly_id` integer,
	`email_sent` integer DEFAULT false,
	`sent_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `anomalies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`timestamp` integer NOT NULL,
	`device_id` text,
	`device_name` text,
	`type` text NOT NULL,
	`risk_level` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`impact` text,
	`domain` text,
	`count` integer DEFAULT 1,
	`resolved` integer DEFAULT false,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `collector_state` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `collector_state_key_unique` ON `collector_state` (`key`);--> statement-breakpoint
CREATE TABLE `device_baselines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`device_id` text NOT NULL,
	`device_name` text NOT NULL,
	`avg_queries_per_hour` real DEFAULT 0,
	`active_hours` text DEFAULT '[]',
	`top_domains` text DEFAULT '[]',
	`avg_block_rate` real DEFAULT 0,
	`last_seen` integer,
	`total_queries` integer DEFAULT 0,
	`sample_days` integer DEFAULT 0,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `device_baselines_device_id_unique` ON `device_baselines` (`device_id`);--> statement-breakpoint
CREATE TABLE `dns_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`timestamp` integer NOT NULL,
	`device` text NOT NULL,
	`device_id` text,
	`domain` text NOT NULL,
	`type` text,
	`status` text NOT NULL,
	`reason` text,
	`client_ip` text,
	`dnssec` integer,
	`protocol` text,
	`created_at` integer NOT NULL
);
