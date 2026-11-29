import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, uniqueIndex, check } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("store_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const users = sqliteTable("store_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: text("role").notNull().default("customer"),
  balanceCents: integer("balance_cents").notNull().default(0),
  createdAt: text("created_at").notNull(),
}, t => [check("user_balance_nonnegative", sql`${t.balanceCents} >= 0`), check("user_role_valid", sql`${t.role} IN ('admin', 'customer')`)]);

export const products = sqliteTable("store_products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  region: text("region").notNull(),
  priceCents: integer("price_cents").notNull(),
  lifetimePriceCents: integer("lifetime_price_cents"),
  descriptionJson: text("description_json").notNull(),
  details: text("details").notNull(),
  active: integer("active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  image: text("image"),
}, t => [check("product_price_positive", sql`${t.priceCents} > 0`), check("product_kind_valid", sql`${t.kind} IN ('account', 'tool')`), check("product_lifetime_price_positive", sql`${t.lifetimePriceCents} IS NULL OR ${t.lifetimePriceCents} > 0`)]);

export const orders = sqliteTable("store_orders", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  productId: text("product_id").notNull().references(() => products.id),
  productName: text("product_name").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  quantity: integer("quantity").notNull(),
  totalCents: integer("total_cents").notNull(),
  status: text("status").notNull().default("completed"),
  license: text("license").notNull().default("monthly"),
  months: integer("months").notNull().default(1),
  requestId: text("request_id").notNull(),
  createdAt: text("created_at").notNull(),
}, t => [uniqueIndex("order_user_request_unique").on(t.userId, t.requestId), index("orders_user_idx").on(t.userId), check("order_quantity_positive", sql`${t.quantity} > 0`), check("order_total_positive", sql`${t.totalCents} > 0`)]);

export const inventory = sqliteTable("store_inventory", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id),
  content: text("content").notNull(),
  orderId: text("order_id").references(() => orders.id),
  createdAt: text("created_at").notNull(),
}, t => [index("inventory_product_order_idx").on(t.productId, t.orderId), uniqueIndex("inventory_product_content_unique").on(t.productId, t.content)]);

export const topups = sqliteTable("store_topups", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  amountCents: integer("amount_cents").notNull(),
  reference: text("reference").notNull(),
  status: text("status").notNull().default("pending"),
  note: text("note").notNull().default(""),
  reviewToken: text("review_token"),
  reviewedBy: text("reviewed_by"),
  createdAt: text("created_at").notNull(),
}, t => [uniqueIndex("topup_user_reference_unique").on(t.userId, t.reference), index("topups_user_idx").on(t.userId), check("topup_amount_positive", sql`${t.amountCents} > 0`), check("topup_status_valid", sql`${t.status} IN ('pending', 'approved', 'rejected')`)]);

export const transactions = sqliteTable("store_transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  createdAt: text("created_at").notNull(),
}, t => [index("transactions_user_idx").on(t.userId)]);

export const tickets = sqliteTable("store_tickets", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"),
  reply: text("reply").notNull().default(""),
  createdAt: text("created_at").notNull(),
}, t => [index("tickets_user_idx").on(t.userId), check("ticket_status_valid", sql`${t.status} IN ('open', 'closed')`)]);
