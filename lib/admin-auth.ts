import { env } from "cloudflare:workers";
import { headers as requestHeaders } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { MAX_ADMINS_PER_BATCH, type StoreUser } from "./store-types";
import { consumeAuthLimits } from "./auth-rate-limit";
import { CustomerAuthError, DUMMY_PASSWORD_HASH, SESSION_SECONDS, digest, hashPassword, hasSessionCookie, newSessionToken, normalizeEmail, readAuthInput, readSessionToken, sessionCookie, validatePassword, verifyPassword } from "./customer-auth-core";

type Row = Record<string, unknown>;
type AdminSession = { user: StoreUser; tokenHash: string; version: number; passwordHash: string };
const authHeaders = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const ownerIdQuery = "SELECT value FROM store_settings WHERE key='owner_user_id'";
const adminGrantPrefix = "admin_grant:";
const ownerPredicate = `u.role='admin' AND u.id=(${ownerIdQuery})`;
// Store grants alongside the durable owner binding. A delegated account is
// valid only while the administrator who created it is the active owner.
const adminPredicate = `u.role='admin' AND (u.id=(${ownerIdQuery}) OR EXISTS(
  SELECT 1 FROM store_settings grant_setting
  JOIN store_users grantor ON grantor.id=grant_setting.value AND grantor.role='admin'
  WHERE grant_setting.key='${adminGrantPrefix}'||u.id AND grantor.id=(${ownerIdQuery})
))`;
function database(): D1Database { if (!env.DB) throw new CustomerAuthError("Account storage is unavailable. Please try again.", 503); return env.DB; }
function loginError() { return new CustomerAuthError("Email or password is incorrect.", 401); }
function setupError() { return new CustomerAuthError("The administrator setup link is invalid, expired, or already used.", 403); }
function ownerRequired() { return new CustomerAuthError("Only the store owner can perform this action.", 403); }
function accountChanged() { return new CustomerAuthError("Your account changed. Please sign in again.", 409); }
function emailInUse() { return new CustomerAuthError("That email is already used by an administrator.", 409); }

async function adminEmailExists(db: D1Database, email: string, exceptUserId = ""): Promise<boolean> {
  return !!await db.prepare("SELECT 1 FROM admin_credentials WHERE email_normalized=? AND user_id<>?").bind(email, exceptUserId).first();
}

async function sessionFromHeaders(headers: Headers, url?: URL): Promise<AdminSession | null> {
  const token = readSessionToken(headers, url);
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await database().prepare(`SELECT u.*,c.email_normalized,c.password_hash,c.version,u.id=(${ownerIdQuery}) AS is_store_owner FROM admin_sessions s JOIN admin_credentials c ON c.user_id=s.user_id AND c.version=s.credential_version JOIN store_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND ${adminPredicate}`).bind(tokenHash, Date.now()).first<Row>();
  if (!row) return null;
  return {
    user: { id: String(row.id), name: String(row.name), email: String(row.email_normalized), role: "admin", authProvider: "password", isStoreOwner: row.is_store_owner === 1, balanceCents: Number(row.balance_cents), createdAt: String(row.created_at) },
    tokenHash, version: Number(row.version), passwordHash: String(row.password_hash),
  };
}

export async function getAdminAuthUser(): Promise<StoreUser | null> {
  return (await sessionFromHeaders(await requestHeaders()))?.user ?? null;
}

function success(request: Request, token?: string): Response {
  const headers = new Headers(authHeaders);
  if (token) headers.append("Set-Cookie", sessionCookie(new URL(request.url), token));
  return Response.json({ ok: true }, { headers });
}
async function previousSessionHash(request: Request): Promise<string | null> {
  const token = readSessionToken(request.headers, new URL(request.url));
  return token ? digest(token) : null;
}
function cleanup(db: D1Database, at: number): D1PreparedStatement {
  return db.prepare("DELETE FROM admin_sessions WHERE token_hash IN (SELECT token_hash FROM admin_sessions WHERE expires_at<=? ORDER BY expires_at LIMIT 100)").bind(at);
}
function revokePrevious(db: D1Database, previousHash: string | null, newHash: string): D1PreparedStatement[] {
  if (!previousHash) return [];
  return [
    db.prepare("DELETE FROM admin_sessions WHERE token_hash=? AND EXISTS(SELECT 1 FROM admin_sessions WHERE token_hash=?)").bind(previousHash, newHash),
    db.prepare("DELETE FROM customer_sessions WHERE token_hash=? AND EXISTS(SELECT 1 FROM admin_sessions WHERE token_hash=?)").bind(previousHash, newHash),
  ];
}

async function setup(request: Request, input: Row): Promise<Response> {
  await consumeAuthLimits(request, "setup", { scope: "admin-setup" });
  const rawToken = input.token;
  const expectedHash = env.SOAHOEM_ADMIN_SETUP_TOKEN_HASH;
  const expiration = Date.parse(env.SOAHOEM_ADMIN_SETUP_EXPIRES_AT || "");
  if (typeof rawToken !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(rawToken) || typeof expectedHash !== "string" || !/^[a-f0-9]{64}$/.test(expectedHash) || !Number.isFinite(expiration) || expiration <= Date.now()) throw setupError();
  const tokenHash = await digest(rawToken);
  if (!timingSafeEqual(Buffer.from(tokenHash, "hex"), Buffer.from(expectedHash, "hex"))) throw setupError();
  const db = database();
  // Ownership is never inferred from the supplied email or current platform visitor.
  const owner = await db.prepare(`SELECT u.id FROM store_users u WHERE ${ownerPredicate} AND NOT EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id) AND NOT EXISTS(SELECT 1 FROM admin_setup_uses WHERE token_hash=?)`).bind(tokenHash).first<Row>();
  if (!owner) throw setupError();
  const email = normalizeEmail(input.email);
  const password = validatePassword(input.password);
  const passwordHash = await hashPassword(password);
  const token = newSessionToken();
  const sessionHash = await digest(token);
  const previousHash = await previousSessionHash(request);
  const claim = crypto.randomUUID();
  const at = Date.now();
  if (expiration <= at) throw setupError();
  const ownerId = String(owner.id);
  // The token claim, credential, session and audit commit together. A concurrent setup
  // can neither reuse the token nor replace existing owner credentials.
  let result: D1Result[];
  try {
    result = await db.batch([
      db.prepare(`INSERT INTO admin_setup_uses(token_hash,claim_id,user_id,created_at) SELECT ?,?,u.id,? FROM store_users u WHERE u.id=? AND ${ownerPredicate} AND NOT EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id) AND NOT EXISTS(SELECT 1 FROM admin_setup_uses WHERE token_hash=?)`).bind(tokenHash, claim, at, ownerId, tokenHash),
      db.prepare("INSERT INTO admin_credentials(user_id,email_normalized,password_hash,version,created_at,updated_at) SELECT user_id,?,?,1,?,? FROM admin_setup_uses WHERE token_hash=? AND claim_id=?").bind(email, passwordHash, at, at, tokenHash, claim),
      db.prepare("INSERT INTO admin_sessions(token_hash,user_id,credential_version,created_at,expires_at) SELECT ?,c.user_id,c.version,?,? FROM admin_credentials c JOIN admin_setup_uses s ON s.user_id=c.user_id WHERE s.token_hash=? AND s.claim_id=? AND c.password_hash=?").bind(sessionHash, at, at + SESSION_SECONDS * 1000, tokenHash, claim, passwordHash),
      db.prepare("INSERT INTO store_admin_audit(id,actor_id,action,target_id,summary,details_json,created_at) SELECT ?,user_id,'admin.auth.setup',user_id,'Administrator email sign-in enabled.','{}',? FROM admin_setup_uses WHERE token_hash=? AND claim_id=?").bind(`audit_${crypto.randomUUID().replaceAll("-", "")}`, new Date(at).toISOString(), tokenHash, claim),
      cleanup(db, at),
      ...revokePrevious(db, previousHash, sessionHash),
    ]);
  } catch (error) {
    if (await db.prepare("SELECT 1 FROM admin_setup_uses WHERE token_hash=? UNION ALL SELECT 1 FROM admin_credentials WHERE user_id=? OR email_normalized=? LIMIT 1").bind(tokenHash, ownerId, email).first()) throw setupError();
    throw error;
  }
  if (!result[0].meta.changes || !result[1].meta.changes || !result[2].meta.changes) throw setupError();
  return success(request, token);
}

async function login(request: Request, input: Row): Promise<Response> {
  let email: string, password: string;
  try { email = normalizeEmail(input.email); password = validatePassword(input.password, 1); } catch { throw loginError(); }
  await consumeAuthLimits(request, email, { scope: "admin" });
  const db = database();
  const credential = await db.prepare(`SELECT c.user_id,c.password_hash,c.version FROM admin_credentials c JOIN store_users u ON u.id=c.user_id WHERE c.email_normalized=? AND ${adminPredicate}`).bind(email).first<Row>();
  const valid = await verifyPassword(password, String(credential?.password_hash ?? DUMMY_PASSWORD_HASH));
  if (!credential || !valid) throw loginError();
  const token = newSessionToken();
  const tokenHash = await digest(token);
  const previousHash = await previousSessionHash(request);
  const at = Date.now();
  const result = await db.batch([
    db.prepare(`INSERT INTO admin_sessions(token_hash,user_id,credential_version,created_at,expires_at) SELECT ?,c.user_id,c.version,?,? FROM admin_credentials c JOIN store_users u ON u.id=c.user_id WHERE c.user_id=? AND c.version=? AND c.password_hash=? AND ${adminPredicate}`).bind(tokenHash, at, at + SESSION_SECONDS * 1000, String(credential.user_id), Number(credential.version), String(credential.password_hash)),
    cleanup(db, at),
    ...revokePrevious(db, previousHash, tokenHash),
  ]);
  if (!result[0].meta.changes) throw loginError();
  return success(request, token);
}

async function activateOwner(request: Request, input: Row): Promise<Response> {
  if (hasSessionCookie(request.headers, new URL(request.url))) throw ownerRequired();
  const identity = await getChatGPTUser();
  if (!identity) throw ownerRequired();
  const db = database();
  const owner = await db.prepare(`SELECT u.id FROM store_users u WHERE u.id=? AND ${ownerPredicate}`).bind(identity.userId).first();
  if (!owner) throw ownerRequired();
  const email = normalizeEmail(input.email);
  const password = validatePassword(input.password);
  await consumeAuthLimits(request, identity.userId, { scope: "admin", passwordChange: true });
  if (await db.prepare("SELECT 1 FROM admin_credentials WHERE user_id=?").bind(identity.userId).first()) throw accountChanged();
  const passwordHash = await hashPassword(password);
  const token = newSessionToken();
  const tokenHash = await digest(token);
  const at = Date.now();
  const date = new Date(at).toISOString();
  let result: D1Result[];
  try {
    result = await db.batch([
      db.prepare(`INSERT INTO admin_credentials(user_id,email_normalized,password_hash,version,created_at,updated_at)
        SELECT u.id,?,?,1,?,? FROM store_users u WHERE u.id=? AND ${ownerPredicate}
        AND NOT EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id)`).bind(email, passwordHash, at, at, identity.userId),
      db.prepare(`INSERT INTO admin_sessions(token_hash,user_id,credential_version,created_at,expires_at)
        SELECT ?,user_id,version,?,? FROM admin_credentials WHERE user_id=? AND version=1 AND password_hash=?`).bind(tokenHash, at, at + SESSION_SECONDS * 1000, identity.userId, passwordHash),
      db.prepare(`INSERT INTO store_admin_audit(id,actor_id,action,target_id,summary,details_json,created_at)
        SELECT ?,user_id,'admin.auth.setup',user_id,'Administrator email sign-in enabled.','{}',?
        FROM admin_credentials WHERE user_id=? AND version=1 AND password_hash=?`).bind(`audit_${crypto.randomUUID().replaceAll("-", "")}`, date, identity.userId, passwordHash),
      cleanup(db, at),
    ]);
  } catch (error) {
    if (await adminEmailExists(db, email, identity.userId)) throw emailInUse();
    throw error;
  }
  if (!result[0].meta.changes) throw accountChanged();
  return success(request, token);
}

async function changeCredentials(request: Request, input: Row, changeEmail: boolean): Promise<Response> {
  const session = await sessionFromHeaders(request.headers, new URL(request.url));
  if (!session) throw new CustomerAuthError("Sign in as administrator with your email and password before changing the password.", 401);
  if (changeEmail && !session.user.isStoreOwner) throw ownerRequired();
  const email = changeEmail ? normalizeEmail(input.newEmail) : session.user.email;
  const currentPassword = validatePassword(input.currentPassword, 1);
  const newPassword = validatePassword(input.newPassword);
  await consumeAuthLimits(request, session.user.id, { scope: "admin", passwordChange: true });
  if (!await verifyPassword(currentPassword, session.passwordHash)) throw new CustomerAuthError("The current password is incorrect.", 401);
  const passwordHash = await hashPassword(newPassword);
  const token = newSessionToken();
  const tokenHash = await digest(token);
  const at = Date.now();
  const db = database();
  const emailChanged = email !== session.user.email;
  const action = emailChanged ? "admin.auth.credentials.change" : "admin.auth.password.change";
  const summary = emailChanged ? "Administrator email and password changed and other sessions signed out." : "Administrator password changed and other sessions signed out.";
  let result: D1Result[];
  try {
    result = await db.batch([
      db.prepare(`UPDATE admin_credentials AS c SET email_normalized=?,password_hash=?,version=version+1,updated_at=?
        WHERE user_id=? AND version=? AND password_hash=?
        AND EXISTS(SELECT 1 FROM store_users u WHERE u.id=c.user_id AND ${adminPredicate})
        AND EXISTS(SELECT 1 FROM admin_sessions WHERE token_hash=? AND user_id=c.user_id AND credential_version=c.version AND expires_at>?)`).bind(email, passwordHash, at, session.user.id, session.version, session.passwordHash, session.tokenHash, at),
      db.prepare("DELETE FROM admin_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM admin_credentials WHERE user_id=? AND version=? AND password_hash=?)").bind(session.user.id, session.user.id, session.version + 1, passwordHash),
      db.prepare("INSERT INTO admin_sessions(token_hash,user_id,credential_version,created_at,expires_at) SELECT ?,user_id,version,?,? FROM admin_credentials WHERE user_id=? AND version=? AND password_hash=?").bind(tokenHash, at, at + SESSION_SECONDS * 1000, session.user.id, session.version + 1, passwordHash),
      db.prepare("INSERT INTO store_admin_audit(id,actor_id,action,target_id,summary,details_json,created_at) SELECT ?,user_id,?,user_id,?,'{}',? FROM admin_credentials WHERE user_id=? AND version=? AND password_hash=?").bind(`audit_${crypto.randomUUID().replaceAll("-", "")}`, action, summary, new Date(at).toISOString(), session.user.id, session.version + 1, passwordHash),
      cleanup(db, at),
    ]);
  } catch (error) {
    if (emailChanged && await adminEmailExists(db, email, session.user.id)) throw emailInUse();
    throw error;
  }
  if (!result[0].meta.changes) throw accountChanged();
  return success(request, token);
}

async function addAdmin(request: Request, input: Row): Promise<Response> {
  const session = await sessionFromHeaders(request.headers, new URL(request.url));
  if (!session?.user.isStoreOwner) throw ownerRequired();
  const entries = input.accounts === undefined ? [input] : input.accounts;
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > MAX_ADMINS_PER_BATCH) {
    throw new CustomerAuthError("Enter one to three administrator accounts.");
  }
  const accounts = entries.map((entry: unknown) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new CustomerAuthError("Enter the requested account details.");
    }
    const { email, password } = entry as Row;
    return { email: normalizeEmail(email), password: validatePassword(password) };
  });
  const emails = accounts.map(account => account.email);
  if (new Set(emails).size !== emails.length) {
    throw new CustomerAuthError("Use a different email for each new administrator.");
  }
  const currentPassword = validatePassword(input.currentPassword, 1);
  await consumeAuthLimits(request, session.user.id, { scope: "admin-add", passwordChange: true });
  if (!await verifyPassword(currentPassword, session.passwordHash)) throw new CustomerAuthError("The current password is incorrect.", 401);
  const newAdmins: { id: string; email: string; passwordHash: string }[] = [];
  for (const { email, password } of accounts) {
    newAdmins.push({
      id: `admin_${crypto.randomUUID().replaceAll("-", "")}`,
      email,
      passwordHash: await hashPassword(password),
    });
  }
  const at = Date.now();
  const date = new Date(at).toISOString();
  const db = database();
  let result: D1Result[];
  // D1 applies the whole batch atomically. Each insert uses the same live
  // session check so an expired or rotated owner session creates no accounts.
  try {
    result = await db.batch(newAdmins.flatMap(({ id, email, passwordHash }) => [
      db.prepare(`INSERT INTO store_users(id,name,email,role,balance_cents,created_at)
        SELECT ?,?,?,'admin',0,? FROM store_users u
        JOIN admin_credentials c ON c.user_id=u.id
        JOIN admin_sessions s ON s.user_id=u.id AND s.credential_version=c.version
        WHERE u.id=? AND ${ownerPredicate} AND c.version=?
        AND s.token_hash=? AND s.expires_at>?`).bind(id, email.split("@")[0].slice(0,100), email, date, session.user.id, session.version, session.tokenHash, at),
      db.prepare(`INSERT INTO admin_credentials(user_id,email_normalized,password_hash,version,created_at,updated_at)
        SELECT id,?,?,1,?,? FROM store_users WHERE id=?`).bind(email, passwordHash, at, at, id),
      db.prepare(`INSERT INTO store_settings(key,value)
        SELECT ?,? FROM admin_credentials WHERE user_id=?`).bind(adminGrantPrefix + id, session.user.id, id),
      db.prepare(`INSERT INTO store_admin_audit(id,actor_id,action,target_id,summary,details_json,created_at)
        SELECT ?,?,'admin.auth.add',user_id,'Administrator account added.','{}',?
        FROM admin_credentials WHERE user_id=?`).bind(`audit_${crypto.randomUUID().replaceAll("-", "")}`, session.user.id, date, id),
    ]));
  } catch (error) {
    const placeholders = emails.map(() => "?").join(",");
    const conflict = await db.prepare(`SELECT 1 FROM admin_credentials WHERE email_normalized IN (${placeholders}) LIMIT 1`).bind(...emails).first();
    if (conflict) {
      if (emails.length === 1) throw emailInUse();
      throw new CustomerAuthError("One or more emails are already used by an administrator.", 409);
    }
    throw error;
  }
  if (!result[0].meta.changes) throw accountChanged();
  return success(request);
}

export async function handleAdminAuth(request: Request): Promise<Response> {
  const input = await readAuthInput(request);
  switch (input.action) {
    case "setup": return setup(request, input);
    case "login": return login(request, input);
    case "owner.activate": return activateOwner(request, input);
    case "credentials.change": return changeCredentials(request, input, true);
    case "password.change": return changeCredentials(request, input, false);
    case "admin.add": return addAdmin(request, input);
    default: throw new CustomerAuthError("Choose a valid account action.");
  }
}
export function adminAuthFailure(error: unknown): Response {
  const headers = new Headers(authHeaders);
  if (error instanceof CustomerAuthError) {
    if (error.retryAfter) headers.set("Retry-After", String(error.retryAfter));
    return Response.json({ error: error.message }, { status: error.status, headers });
  }
  // Never include request bodies, tokens, passwords, hashes or database bind values.
  console.error("Administrator authentication request failed.");
  return Response.json({ error: "Unable to complete this account request. Please try again." }, { status: 500, headers });
}
