CREATE TABLE `store_inventory` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`content` text NOT NULL,
	`order_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`order_id`) REFERENCES `store_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `inventory_product_order_idx` ON `store_inventory` (`product_id`,`order_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_product_content_unique` ON `store_inventory` (`product_id`,`content`);--> statement-breakpoint
CREATE TABLE `store_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`product_id` text NOT NULL,
	`product_name` text NOT NULL,
	`unit_price_cents` integer NOT NULL,
	`quantity` integer NOT NULL,
	`total_cents` integer NOT NULL,
	`status` text DEFAULT 'completed' NOT NULL,
	`license` text DEFAULT 'monthly' NOT NULL,
	`months` integer DEFAULT 1 NOT NULL,
	`request_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "order_quantity_positive" CHECK("store_orders"."quantity" > 0),
	CONSTRAINT "order_total_positive" CHECK("store_orders"."total_cents" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_user_request_unique` ON `store_orders` (`user_id`,`request_id`);--> statement-breakpoint
CREATE INDEX `orders_user_idx` ON `store_orders` (`user_id`);--> statement-breakpoint
CREATE TABLE `store_products` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`region` text NOT NULL,
	`price_cents` integer NOT NULL,
	`lifetime_price_cents` integer,
	`description_json` text NOT NULL,
	`details` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`image` text,
	CONSTRAINT "product_price_positive" CHECK("store_products"."price_cents" > 0),
	CONSTRAINT "product_kind_valid" CHECK("store_products"."kind" IN ('account', 'tool')),
	CONSTRAINT "product_lifetime_price_positive" CHECK("store_products"."lifetime_price_cents" IS NULL OR "store_products"."lifetime_price_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE `store_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `store_tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject` text NOT NULL,
	`message` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`reply` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "ticket_status_valid" CHECK("store_tickets"."status" IN ('open', 'closed'))
);
--> statement-breakpoint
CREATE INDEX `tickets_user_idx` ON `store_tickets` (`user_id`);--> statement-breakpoint
CREATE TABLE `store_topups` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`reference` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`review_token` text,
	`reviewed_by` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "topup_amount_positive" CHECK("store_topups"."amount_cents" > 0),
	CONSTRAINT "topup_status_valid" CHECK("store_topups"."status" IN ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `topup_user_reference_unique` ON `store_topups` (`user_id`,`reference`);--> statement-breakpoint
CREATE INDEX `topups_user_idx` ON `store_topups` (`user_id`);--> statement-breakpoint
CREATE TABLE `store_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`description` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `store_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `transactions_user_idx` ON `store_transactions` (`user_id`);--> statement-breakpoint
CREATE TABLE `store_users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`role` text DEFAULT 'customer' NOT NULL,
	`balance_cents` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "user_balance_nonnegative" CHECK("store_users"."balance_cents" >= 0),
	CONSTRAINT "user_role_valid" CHECK("store_users"."role" IN ('admin', 'customer'))
);
