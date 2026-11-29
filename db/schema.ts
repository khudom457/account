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
  contentJson: text("content_json").notNull().default("{}"),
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

// Password identities are separate from platform identities; email never links the two realms.
export const customerCredentials = sqliteTable("customer_credentials", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  emailNormalized: text("email_normalized").notNull(),
  passwordHash: text("password_hash").notNull(),
  version: integer("version").notNull().default(1),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, t => [uniqueIndex("customer_email_unique").on(t.emailNormalized), check("customer_auth_version_positive", sql`${t.version} > 0`)]);

export const customerSessions = sqliteTable("customer_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull().references(() => customerCredentials.userId, { onDelete: "cascade" }),
  credentialVersion: integer("credential_version").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("customer_sessions_user_idx").on(t.userId), index("customer_sessions_expiry_idx").on(t.expiresAt)]);

export const customerAuthLimits = sqliteTable("customer_auth_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("customer_auth_limits_expiry_idx").on(t.expiresAt), check("customer_auth_attempts_positive", sql`${t.attempts} > 0`)]);

// Native administrator credentials are deliberately separate from customer credentials.
// No email match can change customer roles or attach credentials to the owner.
export const adminCredentials = sqliteTable("admin_credentials", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  grantedBy: text("granted_by").references(() => users.id),
  emailNormalized: text("email_normalized").notNull(),
  passwordHash: text("password_hash").notNull(),
  version: integer("version").notNull().default(1),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, t => [uniqueIndex("admin_email_unique").on(t.emailNormalized), check("admin_auth_version_positive", sql`${t.version} > 0`)]);

export const adminSessions = sqliteTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull().references(() => adminCredentials.userId, { onDelete: "cascade" }),
  credentialVersion: integer("credential_version").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("admin_sessions_user_idx").on(t.userId), index("admin_sessions_expiry_idx").on(t.expiresAt)]);

export const adminSetupUses = sqliteTable("admin_setup_uses", {
  tokenHash: text("token_hash").primaryKey(),
  claimId: text("claim_id").notNull(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
}, t => [uniqueIndex("admin_setup_claim_unique").on(t.claimId)]);

// Administrative history and idempotency claims share the same atomic D1 transaction
// as wallet/refund mutations. Null request keys are allowed for ordinary edits.
export const adminAudit = sqliteTable("store_admin_audit", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull().references(() => users.id),
  action: text("action").notNull(),
  targetId: text("target_id").notNull(),
  summary: text("summary").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  requestKey: text("request_key"),
  createdAt: text("created_at").notNull(),
}, t => [uniqueIndex("admin_audit_request_unique").on(t.requestKey), index("admin_audit_created_idx").on(t.createdAt)]);
