import { env } from "cloudflare:workers";
import { getChatGPTUser, type ChatGPTUser } from "@/app/chatgpt-auth";
import { getCustomerAuthState } from "./customer-auth";
import type { Bootstrap, Product, StoreSettings, StoreUser, Order, Topup, StoreTransaction, Ticket } from "./store-types";
import { INSERT_ORDER, RESERVE_INVENTORY, DEBIT_ORDER, RECORD_ORDER_TRANSACTION, REVIEW_TOPUP, CREDIT_TOPUP, RECORD_TOPUP_TRANSACTION } from "./store-queries";

type Row = Record<string, unknown>;
export class StoreError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
function database(): D1Database {
  if (!env.DB) throw new StoreError("Store database is not configured yet.", 503);
  return env.DB;
}
function newId(prefix: string) { return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`; }
function now() { return new Date().toISOString(); }
function text(value: unknown, label: string, max = 200, min = 1): string {
  if (typeof value !== "string") throw new StoreError(`${label} is required.`);
  const result = value.trim();
  if (result.length < min || result.length > max) throw new StoreError(`${label} must contain ${min}–${max} characters.`);
  return result;
}
function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new StoreError(`${label} must be a whole number from ${min} to ${max}.`);
  return value;
}
function object(value: unknown, label = "Data"): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new StoreError(`${label} is invalid.`);
  return value as Row;
}
function parseArray(value: unknown): string[] {
  try { const parsed = JSON.parse(String(value ?? "[]")); return Array.isArray(parsed) ? parsed.map(String) : []; } catch { return []; }
}
function mapUser(row: Row): StoreUser {
  return { id: String(row.id), name: String(row.name), email: String(row.email), role: row.role === "admin" ? "admin" : "customer", balanceCents: Number(row.balance_cents), createdAt: String(row.created_at) };
}
function mapProduct(row: Row): Product {
  return { id: String(row.id), name: String(row.name), kind: row.kind === "tool" ? "tool" : "account", region: String(row.region), priceCents: Number(row.price_cents), lifetimePriceCents: row.lifetime_price_cents === null ? null : Number(row.lifetime_price_cents), description: parseArray(row.description_json), details: String(row.details), stock: Number(row.stock ?? 0), active: Number(row.active) === 1, sortOrder: Number(row.sort_order), image: row.image ? String(row.image) : null };
}
function mapOrder(row: Row): Order {
  return { id: String(row.id), userId: String(row.user_id), userName: String(row.user_name ?? ""), email: String(row.email ?? ""), productId: String(row.product_id), productName: String(row.product_name), productKind: row.product_kind === "tool" ? "tool" : "account", unitPriceCents: Number(row.unit_price_cents), quantity: Number(row.quantity), totalCents: Number(row.total_cents), status: row.status === "cancelled" ? "cancelled" : row.status === "pending" ? "pending" : "completed", delivery: parseArray(row.delivery_json), createdAt: String(row.created_at) };
}
function mapTopup(row: Row): Topup {
  return { id: String(row.id), userId: String(row.user_id), userName: String(row.user_name ?? ""), email: String(row.email ?? ""), amountCents: Number(row.amount_cents), reference: String(row.reference), status: row.status === "approved" ? "approved" : row.status === "rejected" ? "rejected" : "pending", note: String(row.note ?? ""), createdAt: String(row.created_at) };
}
function mapTicket(row: Row): Ticket {
  return { id: String(row.id), userId: String(row.user_id), userName: String(row.user_name ?? ""), subject: String(row.subject), message: String(row.message), status: row.status === "closed" ? "closed" : "open", reply: String(row.reply ?? ""), createdAt: String(row.created_at) };
}
export const defaultSettings: StoreSettings = {
  storeName: "SOAHOEM.COM",
  announcement: "សូមស្វាគមន៍មកកាន់ហាងរបស់យើង។ ជ្រើសរើសផលិតផល ពិនិត្យតម្លៃ និងបញ្ជាទិញបានយ៉ាងងាយស្រួល។",
  notice: "នេះជាហាងសាកល្បង។ សមតុល្យ ស្តុក និងលេខកូដទាំងអស់សម្រាប់ការសាកល្បងប៉ុណ្ណោះ។ មិនមានការទូទាត់ប្រាក់ពិតទេ។",
  supportTelegram: "", paymentName: "", paymentAccount: "", paymentQrUrl: "", demoMode: true,
};
const seeds = [
  { id: "kh-01", name: "Facebook Account ខ្មែរ (KH)", kind: "account", region: "KH", price: 25, stock: 68, lines: ["Format: UID | Password | 2FA | Cookie", "Email not included", "Cambodia account category", "Demo inventory for testing delivery"] },
  { id: "kh-02", name: "Facebook Account ខ្មែរ", kind: "account", region: "KH", price: 18, stock: 0, lines: ["Format: UID | Password | Cookie", "Email not included", "Cambodia account category", "Currently unavailable"] },
  { id: "kh-sh1", name: "Facebook Account ខ្មែរ (SH1)", kind: "account", region: "KH", price: 45, stock: 0, lines: ["Format: UID | Password | Email | Cookie", "Cambodia account category", "Product information managed by the store", "Currently unavailable"] },
  { id: "kh-sh2", name: "Facebook Account ខ្មែរ (SH2)", kind: "account", region: "KH", price: 55, stock: 495, lines: ["Format: UID | Password | 2FA | Email | Cookie", "Cambodia account category", "Email format included in product description", "Demo inventory for testing delivery"] },
  { id: "us-02", name: "Facebook Account (USA) 2", kind: "account", region: "USA", price: 300, stock: 0, lines: ["Format: UID | Password | Email | Cookie", "United States account category", "Product information managed by the store", "Currently unavailable"] },
  { id: "us-03", name: "Facebook Account (USA) 3", kind: "account", region: "USA", price: 350, stock: 216, lines: ["Format: UID | Password | 2FA | Email | Cookie", "United States account category", "Digital delivery through order history", "Demo inventory for testing delivery"] },
  { id: "us-01", name: "Facebook Account (USA) 1", kind: "account", region: "USA", price: 150, stock: 6, lines: ["Format: UID | Password | 2FA | Cookie", "Email not included", "United States account category", "Demo inventory for testing delivery"] },
  { id: "tool-01", name: "Account Management Tool", kind: "tool", region: "Global", price: 1200, stock: 50, lines: ["Monthly or lifetime license", "Digital license delivery", "Installation guide and support", "Demonstration license only"] },
  { id: "tool-02", name: "Social Media Toolkit", kind: "tool", region: "Global", price: 800, stock: 50, lines: ["Monthly or lifetime license", "Digital license delivery", "Customer support from your dashboard", "Demonstration license only"] },
];

export async function ensureSeed(): Promise<void> {
  const db = database();
  if (await db.prepare("SELECT value FROM store_settings WHERE key='seed_version'").first()) return;
  const at = now();
  const statements: D1PreparedStatement[] = [db.prepare("INSERT OR IGNORE INTO store_settings(key,value) VALUES('store',?)").bind(JSON.stringify(defaultSettings))];
  for (const [i, p] of seeds.entries()) {
    statements.push(db.prepare("INSERT OR IGNORE INTO store_products(id,name,kind,region,price_cents,lifetime_price_cents,description_json,details,active,sort_order,image) VALUES(?,?,?,?,?,?,?,?,1,?,NULL)").bind(p.id,p.name,p.kind,p.region,p.price,p.kind === "tool" ? 25000 : null,JSON.stringify(p.lines),"ផលិតផលគំរូសម្រាប់សាកល្បងការបញ្ជាទិញ និងការទទួលទំនិញ។ លេខកូដដែលទទួលបានមិនអាចប្រើជាមួយសេវាកម្មខាងក្រៅបានទេ។",i));
    if (p.stock > 0) statements.push(db.prepare("WITH RECURSIVE sequence(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM sequence WHERE n<?) INSERT OR IGNORE INTO store_inventory(id,product_id,content,order_id,created_at) SELECT ?||'-demo-'||n,?, 'DEMO-NOT-REAL-'||?||'-'||printf('%04d',n),NULL,? FROM sequence").bind(p.stock,p.id,p.id,p.id.toUpperCase(),at));
  }
  statements.push(db.prepare("INSERT OR IGNORE INTO store_settings(key,value) VALUES('seed_version','1')"));
  await db.batch(statements);
}
async function readSettings(): Promise<StoreSettings> {
  const row = await database().prepare("SELECT value FROM store_settings WHERE key='store'").first<Row>();
  let value: Row = {};
  try { value = JSON.parse(String(row?.value ?? "{}")); } catch { /* Safe defaults */ }
  return { ...defaultSettings, ...value, demoMode: true } as StoreSettings;
}
async function ensureUser(identity: ChatGPTUser): Promise<StoreUser> {
  const db = database();
  const at = now();
  // Registration never claims ownership. Only the existing durable owner binding may grant a new profile admin access.
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO store_users(id,name,email,role,balance_cents,created_at) SELECT ?,?,?,CASE WHEN (SELECT value FROM store_settings WHERE key='owner_user_id')=? THEN 'admin' ELSE 'customer' END,2500,?").bind(identity.userId,identity.displayName.slice(0,100),identity.email,identity.userId,at),
    db.prepare("UPDATE store_users SET email=? WHERE id=?").bind(identity.email,identity.userId),
    db.prepare("INSERT OR IGNORE INTO store_transactions(id,user_id,type,amount_cents,description,created_at) VALUES(?,?,'welcome',2500,'Welcome demo credit — not real money',?)").bind(`welcome_${identity.userId}`,identity.userId,at),
  ]);
  const row = await db.prepare("SELECT * FROM store_users WHERE id=?").bind(identity.userId).first<Row>();
  if (!row) throw new StoreError("Unable to open your store account.",500);
  return mapUser(row);
}
async function currentUser(required = false): Promise<StoreUser | null> {
  const customer = await getCustomerAuthState();
  if (customer.user) return customer.user;
  // An expired/revoked native cookie must not switch the browser into a signed-in platform owner.
  if (customer.hasSessionCookie) { if (required) throw new StoreError("Your session expired. Please sign in again.",401); return null; }
  const identity = await getChatGPTUser();
  if (!identity) { if (required) throw new StoreError("Please sign in to continue.",401); return null; }
  return { ...await ensureUser(identity), authProvider: "chatgpt" };
}
const ordersQuery = "SELECT o.*,p.kind AS product_kind,u.name AS user_name,u.email,COALESCE((SELECT json_group_array(i.content) FROM store_inventory i WHERE i.order_id=o.id),'[]') AS delivery_json FROM store_orders o JOIN store_users u ON u.id=o.user_id LEFT JOIN store_products p ON p.id=o.product_id";
const topupsQuery = "SELECT t.*,u.name AS user_name,u.email FROM store_topups t JOIN store_users u ON u.id=t.user_id";
const ticketsQuery = "SELECT t.*,u.name AS user_name FROM store_tickets t JOIN store_users u ON u.id=t.user_id";

export async function getBootstrap(): Promise<Bootstrap> {
  await ensureSeed();
  const db = database();
  const user = await currentUser();
  const productsResult = await db.prepare("SELECT p.*,(SELECT COUNT(*) FROM store_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL) AS stock FROM store_products p" + (user?.role === "admin" ? "" : " WHERE p.active=1") + " ORDER BY p.sort_order,p.name LIMIT 500").all<Row>();
  const result: Bootstrap = { products: productsResult.results.map(mapProduct), settings: await readSettings(), user, orders: [], topups: [], transactions: [], tickets: [] };
  if (!user) return result;
  const rows = await db.batch<Row>([
    db.prepare(ordersQuery+" WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 200").bind(user.id),
    db.prepare(topupsQuery+" WHERE t.user_id=? ORDER BY t.created_at DESC LIMIT 200").bind(user.id),
    db.prepare("SELECT * FROM store_transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 200").bind(user.id),
    db.prepare(ticketsQuery+" WHERE t.user_id=? ORDER BY t.created_at DESC LIMIT 200").bind(user.id),
  ]);
  result.orders=rows[0].results.map(mapOrder);
  result.topups=rows[1].results.map(mapTopup);
  result.transactions=rows[2].results.map((r): StoreTransaction=>({id:String(r.id),type:String(r.type),amountCents:Number(r.amount_cents),description:String(r.description),createdAt:String(r.created_at)}));
  result.tickets=rows[3].results.map(mapTicket);
  if(user.role === "admin") {
    const adminRows=await db.batch<Row>([
      db.prepare("SELECT * FROM store_users ORDER BY created_at DESC LIMIT 1000"),
      db.prepare(ordersQuery+" ORDER BY o.created_at DESC LIMIT 500"),
      db.prepare(topupsQuery+" ORDER BY t.created_at DESC LIMIT 500"),
      db.prepare(ticketsQuery+" ORDER BY t.created_at DESC LIMIT 500"),
    ]);
    result.admin={users:adminRows[0].results.map(mapUser),orders:adminRows[1].results.map(mapOrder),topups:adminRows[2].results.map(mapTopup),tickets:adminRows[3].results.map(mapTicket)};
  }
  return result;
}

async function createOrder(user: StoreUser, input: Row): Promise<unknown> {
  const db = database();
  const productId = text(input.productId,"Product",100);
  const quantity = integer(input.quantity,"Quantity",1,100);
  const requestId = text(input.requestId,"Request ID",100,8);
  const existing = await db.prepare("SELECT id FROM store_orders WHERE user_id=? AND request_id=?").bind(user.id,requestId).first<Row>();
  if(existing) {
    const order = await db.prepare(ordersQuery+" WHERE o.id=? AND o.user_id=?").bind(String(existing.id),user.id).first<Row>();
    return {id:existing.id,replayed:true,order:order ? mapOrder(order) : null};
  }
  const p = await db.prepare("SELECT * FROM store_products WHERE id=? AND active=1").bind(productId).first<Row>();
  if(!p) throw new StoreError("This product is unavailable.",404);
  const license = input.license === "lifetime" ? "lifetime" : "monthly";
  const months = p.kind === "tool" && license === "monthly" ? integer(input.months ?? 1,"Months",1,24) : 1;
  if(p.kind === "tool" && license === "lifetime" && !p.lifetime_price_cents) throw new StoreError("A lifetime license is unavailable for this product.");
  const price = p.kind === "tool" && license === "lifetime" ? Number(p.lifetime_price_cents) : Number(p.price_cents)*months;
  const total = price*quantity;
  if(!Number.isSafeInteger(total) || total > 100000000) throw new StoreError("The order total is too large.");
  const id = newId("ord");
  const at = now();
  await db.batch([
    db.prepare(INSERT_ORDER).bind(id,price,quantity,total,license,months,requestId,at,user.id,productId,Number(p.price_cents),Number(p.lifetime_price_cents??0),total,quantity),
    db.prepare(RESERVE_INVENTORY).bind(id,productId,quantity,id,user.id),
    db.prepare(DEBIT_ORDER).bind(id,user.id,id,user.id),
    db.prepare(RECORD_ORDER_TRANSACTION).bind(`purchase_${id}`,id),
  ]);
  const saved = await db.prepare("SELECT id FROM store_orders WHERE user_id=? AND request_id=?").bind(user.id,requestId).first<Row>();
  if(!saved) {
    const fresh = await db.prepare("SELECT balance_cents FROM store_users WHERE id=?").bind(user.id).first<Row>();
    if(Number(fresh?.balance_cents??0) < total) throw new StoreError("Your demo balance is too low. Add demo credit in your wallet.",409);
    throw new StoreError("Stock or price changed. Please refresh and try again.",409);
  }
  const order = await db.prepare(ordersQuery+" WHERE o.id=? AND o.user_id=?").bind(String(saved.id),user.id).first<Row>();
  return {id:saved.id,replayed:saved.id!==id,order:order ? mapOrder(order) : null};
}

async function saveProduct(input: Row): Promise<unknown> {
  const db=database();
  const data=object(input.product,"Product");
  const id=data.id ? text(data.id,"Product ID",100) : newId("prod");
  const old=await db.prepare("SELECT * FROM store_products WHERE id=?").bind(id).first<Row>();
  const base: Row = old ? mapProduct(old) : {kind:"account",region:"KH",description:[],details:"",active:true,sortOrder:100,lifetimePriceCents:null,image:null};
  const merged={...base,...data};
  const name=text(merged.name,"Product name",150);
  const kind=merged.kind;
  if(kind!=="account" && kind!=="tool") throw new StoreError("Product type must be account or tool.");
  const region=text(merged.region,"Region",60);
  const price=integer(merged.priceCents,"Price in cents",1,10000000);
  const lifetime=merged.lifetimePriceCents === null || merged.lifetimePriceCents === undefined ? null : integer(merged.lifetimePriceCents,"Lifetime price in cents",1,10000000);
  if(!Array.isArray(merged.description) || merged.description.length>12) throw new StoreError("Use at most 12 description lines.");
  const lines=merged.description.map((line:unknown)=>text(line,"Description",300));
  const details=text(merged.details??"","Details",5000,0);
  const sort=integer(merged.sortOrder??100,"Sort order",0,10000);
  if(typeof merged.active!=="boolean") throw new StoreError("Active must be true or false.");
  let image:string|null=null;
  if(merged.image) {image=text(merged.image,"Image URL",1000);if(!/^https:\/\//i.test(image) && !/^\/[a-zA-Z0-9/_\.\-]+$/.test(image)) throw new StoreError("Use an HTTPS image URL or a local asset path.");}
  await db.prepare("INSERT INTO store_products(id,name,kind,region,price_cents,lifetime_price_cents,description_json,details,active,sort_order,image) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,kind=excluded.kind,region=excluded.region,price_cents=excluded.price_cents,lifetime_price_cents=excluded.lifetime_price_cents,description_json=excluded.description_json,details=excluded.details,active=excluded.active,sort_order=excluded.sort_order,image=excluded.image").bind(id,name,kind,region,price,lifetime,JSON.stringify(lines),details,merged.active?1:0,sort,image).run();
  return {id};
}

async function saveSettings(input: Row): Promise<void> {
  const incoming=object(input.settings,"Settings");
  if(incoming.demoMode !== undefined && incoming.demoMode!==true) throw new StoreError("This store is in demonstration mode. Live payments and live inventory require a separate setup.");
  const next={...await readSettings()};
  if(incoming.storeName!==undefined) next.storeName=text(incoming.storeName,"Store name",80);
  if(incoming.announcement!==undefined) next.announcement=text(incoming.announcement,"Announcement",2000,0);
  if(incoming.notice!==undefined) next.notice=text(incoming.notice,"Notice",2000,0);
  if(incoming.supportTelegram!==undefined) {
    const value=text(incoming.supportTelegram,"Telegram",150,0);
    if(value && !/^@?[A-Za-z0-9_]{5,32}$/.test(value) && !/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\/?$/.test(value)) throw new StoreError("Enter a Telegram username or an https://t.me/ link.");
    next.supportTelegram=value;
  }
  if(incoming.paymentName!==undefined) next.paymentName=text(incoming.paymentName,"Payment name",150,0);
  if(incoming.paymentAccount!==undefined) next.paymentAccount=text(incoming.paymentAccount,"Payment account",100,0);
  if(incoming.paymentQrUrl!==undefined) {
    const value=text(incoming.paymentQrUrl,"QR image URL",1000,0);
    if(value && !/^https:\/\//i.test(value)) throw new StoreError("Use an HTTPS QR image URL.");
    next.paymentQrUrl=value;
  }
  next.demoMode=true;
  await database().prepare("UPDATE store_settings SET value=? WHERE key='store'").bind(JSON.stringify(next)).run();
}

export async function mutateStore(payload: unknown): Promise<unknown> {
  await ensureSeed();
  const user=await currentUser(true) as StoreUser;
  const db=database();
  const input=object(payload);
  const action=text(input.action,"Action",80);
  if(action.startsWith("admin.") && user.role!=="admin") throw new StoreError("Administrator access is required.",403);
  switch(action) {
    case "profile.save": {
      await db.prepare("UPDATE store_users SET name=? WHERE id=?").bind(text(input.name,"Name",100),user.id).run();
      return {};
    }
    case "order.create": return createOrder(user,input);
    case "topup.create": {
      const amount=integer(input.amountCents,"Amount in cents",100,1000000);
      const reference=text(input.reference,"Reference",100,3);
      const id=newId("top");
      const pending=await db.prepare("SELECT COUNT(*) AS n FROM store_topups WHERE user_id=? AND status='pending'").bind(user.id).first<Row>();
      if(Number(pending?.n)>19) throw new StoreError("Review your pending requests before adding another.",429);
      const result=await db.prepare("INSERT OR IGNORE INTO store_topups(id,user_id,amount_cents,reference,status,note,created_at) VALUES(?,?,?,?,'pending','',?)").bind(id,user.id,amount,reference,now()).run();
      if(!result.meta.changes) throw new StoreError("You already submitted this reference. Check your wallet history.",409);
      return {id};
    }
    case "ticket.create": {
      const id=newId("ticket");
      await db.prepare("INSERT INTO store_tickets(id,user_id,subject,message,status,reply,created_at) VALUES(?,?,?,?,'open','',?)").bind(id,user.id,text(input.subject,"Subject",150),text(input.message,"Message",5000,3),now()).run();
      return {id};
    }
    case "admin.product.save": return saveProduct(input);
    case "admin.product.archive": {
      const result=await db.prepare("UPDATE store_products SET active=0 WHERE id=?").bind(text(input.productId,"Product",100)).run();
      if(!result.meta.changes) throw new StoreError("Product not found.",404);
      return {};
    }
    case "admin.inventory.add": {
      const productId=text(input.productId,"Product",100);
      if(!await db.prepare("SELECT id FROM store_products WHERE id=?").bind(productId).first()) throw new StoreError("Product not found.",404);
      if(!Array.isArray(input.items) || input.items.length<1 || input.items.length>500) throw new StoreError("Import between 1 and 500 demo inventory lines.");
      const items=[...new Set(input.items.map((item:unknown)=>text(item,"Inventory line",2000)))];
      if(items.some(item=>!item.startsWith("DEMO-"))) throw new StoreError("This demonstration store accepts inventory beginning with DEMO- only. Do not enter real credentials.");
      const at=now();let added=0;
      for(let offset=0;offset<items.length;offset+=50) {
        const result=await db.batch(items.slice(offset,offset+50).map(content=>db.prepare("INSERT OR IGNORE INTO store_inventory(id,product_id,content,order_id,created_at) VALUES(?,?,?,NULL,?)").bind(newId("inv"),productId,content,at)));
        added+=result.reduce((total,row)=>total+Number(row.meta.changes??0),0);
      }
      return {added,duplicates:items.length-added};
    }
    case "admin.topup.review": {
      const id=text(input.id,"Request",100);
      const status=input.status;
      if(status!=="approved" && status!=="rejected") throw new StoreError("Choose approved or rejected.");
      const note=text(input.note??"","Note",1000,0);
      const token=newId("review");
      const result=await db.batch([
        db.prepare(REVIEW_TOPUP).bind(status,note,token,user.id,id),
        db.prepare(CREDIT_TOPUP).bind(id,token,id,token),
        db.prepare(RECORD_TOPUP_TRANSACTION).bind(`topup_${id}`,now(),id,token),
      ]);
      if(!result[0].meta.changes) throw new StoreError("This request was already reviewed or no longer exists.",409);
      return {};
    }
    case "admin.ticket.reply": {
      const id=text(input.id,"Ticket",100);
      const status=input.status??"closed";
      if(status!=="open" && status!=="closed") throw new StoreError("Choose open or closed.");
      const result=await db.prepare("UPDATE store_tickets SET reply=?,status=? WHERE id=?").bind(text(input.reply,"Reply",5000),status,id).run();
      if(!result.meta.changes) throw new StoreError("Ticket not found.",404);
      return {};
    }
    case "admin.settings.save": await saveSettings(input);return {};
    default: throw new StoreError("Unknown store action.",404);
  }
}
