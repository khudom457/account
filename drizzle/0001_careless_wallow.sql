CREATE TABLE `customer_auth_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`expires_at` integer NOT NULL,
	CONSTRAINT "customer_auth_attempts_positive" CHECK("customer_auth_limits"."attempts" > 0)
);
--> statement-breakpoint
CREATE INDEX `customer_auth_limits_expiry_idx` ON `customer_auth_limits` (`expires_at`);--> statement-breakpoint
CREATE TABLE `customer_credentials` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email_normalized` text NOT NULL,
	`password_hash` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "customer_auth_version_positive" CHECK("customer_credentials"."version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customer_email_unique` ON `customer_credentials` (`email_normalized`);--> statement-breakpoint
CREATE TABLE `customer_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`credential_version` integer NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `customer_credentials`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `customer_sessions_user_idx` ON `customer_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `customer_sessions_expiry_idx` ON `customer_sessions` (`expires_at`);