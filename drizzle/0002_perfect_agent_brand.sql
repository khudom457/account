CREATE TABLE `store_admin_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`target_id` text NOT NULL,
	`summary` text NOT NULL,
	`details_json` text DEFAULT '{}' NOT NULL,
	`request_key` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_audit_request_unique` ON `store_admin_audit` (`request_key`);--> statement-breakpoint
CREATE INDEX `admin_audit_created_idx` ON `store_admin_audit` (`created_at`);--> statement-breakpoint
ALTER TABLE `store_products` ADD `content_json` text DEFAULT '{}' NOT NULL;