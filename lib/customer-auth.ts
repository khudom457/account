import { env } from "cloudflare:workers";
import { headers as requestHeaders } from "next/headers";
import { getChatGPTUser, chatGPTSignOutPath } from "@/app/chatgpt-auth";
import type { StoreUser } from "./store-types";
import { CustomerAuthError, DUMMY_PASSWORD_HASH, SESSION_SECONDS, digest, hashPassword, hasSessionCookie, newSessionToken, normalizeEmail, readAuthInput, readSessionToken, sessionCookie, validateName, validatePassword, verifyPassword } from "./customer-auth-core";

type Row = Record<string, unknown>;
type CustomerSession = { user: StoreUser; tokenHash: string; version: number; passwordHash: string };
const authHeaders = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
function database(): D1Database { if (!env.DB) throw new CustomerAuthError("Account storage is unavailable. Please try again.", 503); return env.DB; }
function now() { return Date.now(); }
function genericLoginError() { return new CustomerAuthError("Email or password is incorrect.", 401); }

async function sessionFromHeaders(headers: Headers, url?: URL): Promise<CustomerSession | null> {
  const token = readSessionToken(headers, url);
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await database().prepare("SELECT u.*,c.password_hash,c.version FROM customer_sessions s JOIN customer_credentials c ON c.user_id=s.user_id AND c.version=s.credential_version JOIN store_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND substr(u.id,1,9)='customer_'").bind(tokenHash,now()).first<Row>();
  if (!row) return null;
  return {
    user: { id: String(row.id), name: String(row.name), email: String(row.email), role: "customer", authProvider: "password", balanceCents: Number(row.balance_cents), createdAt: String(row.created_at) },
    tokenHash, version: Number(row.version), passwordHash: String(row.password_hash),
  };
}
export async function getCustomerAuthState(): Promise<{ user: StoreUser | null; hasSessionCookie: boolean }> {
  const headers = await requestHeaders();
  const session = await sessionFromHeaders(headers);
  return { user: session?.user ?? null, hasSessionCookie: hasSessionCookie(headers) };
}

async function consumeLimits(request: Request, identifier: string, passwordChange = false): Promise<void> {
  const db = database();
  const at = now();
  const duration = 15 * 60 * 1000;
  const window = Math.floor(at / duration) * duration;
  // Cloudflare overwrites this header at its edge. Never trust arbitrary forwarded-for chains.
  const ip = (request.headers.get("cf-connecting-ip") || "unavailable").slice(0, 80);
  const [ipHash, identifierHash] = await Promise.all([digest(`ip:${ip}`),digest(`identifier:${identifier}`)]);
  const limits = [
    { key: `auth:ip:${ipHash}:${window}`, maximum: 30 },
    { key: `${passwordChange ? "change:user" : "auth:email"}:${identifierHash}:${window}`, maximum: passwordChange ? 5 : 10 },
  ];
  const result = await db.batch<Row>([
    ...limits.map(limit => db.prepare("INSERT INTO customer_auth_limits(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=MIN(attempts+1,1000000) RETURNING attempts").bind(limit.key,window+duration)),
    db.prepare("DELETE FROM customer_auth_limits WHERE key IN (SELECT key FROM customer_auth_limits WHERE expires_at<=? ORDER BY expires_at LIMIT 100)").bind(at),
  ]);
  const counts = limits.map((_,index) => Number(result[index].results[0]?.attempts));
  if (counts.some(count => !Number.isSafeInteger(count) || count < 1)) throw new CustomerAuthError("Sign-in is temporarily unavailable. Please try again.",503,3);
  if (limits.some((limit,index) => counts[index] > limit.maximum)) throw new CustomerAuthError("Too many attempts. Please try again later.",429,Math.max(1,Math.ceil((window+duration-at)/1000)));
}

function success(request: Request, token?: string, redirect?: string): Response {
  const headers = new Headers(authHeaders);
  if (token !== undefined) headers.append("Set-Cookie", sessionCookie(new URL(request.url),token,token === ""));
  return Response.json({ ok: true, ...(redirect ? { redirect } : {}) }, { headers });
}
async function priorSessionHash(request: Request): Promise<string | null> {
  const token = readSessionToken(request.headers,new URL(request.url));
  return token ? digest(token) : null;
}
function sessionCleanup(db: D1Database, at: number): D1PreparedStatement {
  return db.prepare("DELETE FROM customer_sessions WHERE token_hash IN (SELECT token_hash FROM customer_sessions WHERE expires_at<=? ORDER BY expires_at LIMIT 100)").bind(at);
}

async function register(request: Request, input: Row): Promise<Response> {
  const name = validateName(input.name);
  const email = normalizeEmail(input.email);
  const password = validatePassword(input.password);
  await consumeLimits(request,email);
  const db = database();
  // Email uniqueness is scoped to local credentials. Platform users are never looked up or linked by email.
  if (await db.prepare("SELECT user_id FROM customer_credentials WHERE email_normalized=?").bind(email).first()) throw new CustomerAuthError("Unable to create an account with those details. Try signing in.",409);
  const passwordHash = await hashPassword(password);
  const token = newSessionToken();
  const tokenHash = await digest(token);
  const previousHash = await priorSessionHash(request);
  const id = `customer_${crypto.randomUUID().replaceAll("-","")}`;
  const at = now();
  const statements = [
    db.prepare("INSERT INTO store_users(id,name,email,role,balance_cents,created_at) VALUES(?,?,?,'customer',2500,?)").bind(id,name,email,new Date(at).toISOString()),
    db.prepare("INSERT INTO customer_credentials(user_id,email_normalized,password_hash,version,created_at,updated_at) VALUES(?,?,?,1,?,?)").bind(id,email,passwordHash,at,at),
    db.prepare("INSERT INTO store_transactions(id,user_id,type,amount_cents,description,created_at) VALUES(?,?,'welcome',2500,'Welcome demo credit — not real money',?)").bind(`welcome_${id}`,id,new Date(at).toISOString()),
    db.prepare("INSERT INTO customer_sessions(token_hash,user_id,credential_version,created_at,expires_at) VALUES(?,?,1,?,?)").bind(tokenHash,id,at,at+SESSION_SECONDS*1000),
    sessionCleanup(db,at),
  ];
  if (previousHash) statements.push(db.prepare("DELETE FROM customer_sessions WHERE token_hash=?").bind(previousHash));
  try { await db.batch(statements); } catch (error) {
    // A racing registration can win the unique-email constraint. The whole D1 batch rolls back.
    if (await db.prepare("SELECT user_id FROM customer_credentials WHERE email_normalized=?").bind(email).first()) throw new CustomerAuthError("Unable to create an account with those details. Try signing in.",409);
    throw error;
  }
  return success(request,token);
}

async function login(request: Request, input: Row): Promise<Response> {
  let email: string, password: string;
  try { email=normalizeEmail(input.email); password=validatePassword(input.password,1); } catch { throw genericLoginError(); }
  await consumeLimits(request,email);
  const db=database();
  const credential=await db.prepare("SELECT user_id,password_hash,version FROM customer_credentials WHERE email_normalized=?").bind(email).first<Row>();
  const valid=await verifyPassword(password,String(credential?.password_hash ?? DUMMY_PASSWORD_HASH));
  if (!credential || !valid) throw genericLoginError();
  const token=newSessionToken();
  const tokenHash=await digest(token);
  const previousHash=await priorSessionHash(request);
  const at=now();
  const statements=[
    db.prepare("INSERT INTO customer_sessions(token_hash,user_id,credential_version,created_at,expires_at) SELECT ?,user_id,version,?,? FROM customer_credentials WHERE user_id=? AND version=? AND password_hash=?").bind(tokenHash,at,at+SESSION_SECONDS*1000,String(credential.user_id),Number(credential.version),String(credential.password_hash)),
    sessionCleanup(db,at),
  ];
  if (previousHash) statements.push(db.prepare("DELETE FROM customer_sessions WHERE token_hash=? AND EXISTS(SELECT 1 FROM customer_sessions WHERE token_hash=?)").bind(previousHash,tokenHash));
  const result=await db.batch(statements);
  if (!result[0].meta.changes) throw genericLoginError();
  return success(request,token);
}

async function logout(request: Request): Promise<Response> {
  const tokenHash=await priorSessionHash(request);
  if (tokenHash) await database().prepare("DELETE FROM customer_sessions WHERE token_hash=?").bind(tokenHash).run();
  const platformUser=await getChatGPTUser();
  // Sign out the platform too when present, so removing a local cookie cannot silently reveal the owner session.
  return success(request,"",platformUser ? chatGPTSignOutPath("/") : undefined);
}

async function changePassword(request: Request, input: Row): Promise<Response> {
  const session=await sessionFromHeaders(request.headers,new URL(request.url));
  if (!session) throw new CustomerAuthError("Sign in with your email and password before changing the password.",401);
  const currentPassword=validatePassword(input.currentPassword,1);
  const newPassword=validatePassword(input.newPassword);
  await consumeLimits(request,session.user.id,true);
  if (!await verifyPassword(currentPassword,session.passwordHash)) throw new CustomerAuthError("The current password is incorrect.",401);
  const passwordHash=await hashPassword(newPassword);
  const token=newSessionToken();
  const tokenHash=await digest(token);
  const at=now();
  const db=database();
  const result=await db.batch([
    db.prepare("UPDATE customer_credentials SET password_hash=?,version=version+1,updated_at=? WHERE user_id=? AND version=? AND password_hash=?").bind(passwordHash,at,session.user.id,session.version,session.passwordHash),
    db.prepare("DELETE FROM customer_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM customer_credentials WHERE user_id=? AND version=? AND password_hash=?)").bind(session.user.id,session.user.id,session.version+1,passwordHash),
    db.prepare("INSERT INTO customer_sessions(token_hash,user_id,credential_version,created_at,expires_at) SELECT ?,user_id,version,?,? FROM customer_credentials WHERE user_id=? AND version=? AND password_hash=?").bind(tokenHash,at,at+SESSION_SECONDS*1000,session.user.id,session.version+1,passwordHash),
    sessionCleanup(db,at),
  ]);
  if (!result[0].meta.changes) throw new CustomerAuthError("Your account changed. Please sign in again.",409);
  return success(request,token);
}

export async function handleCustomerAuth(request: Request): Promise<Response> {
  const input=await readAuthInput(request);
  switch(input.action) {
    case "register": return register(request,input);
    case "login": return login(request,input);
    case "logout": return logout(request);
    case "password.change": return changePassword(request,input);
    default: throw new CustomerAuthError("Choose a valid account action.");
  }
}
export function customerAuthFailure(error: unknown): Response {
  const headers=new Headers(authHeaders);
  if (error instanceof CustomerAuthError) {
    if(error.retryAfter) headers.set("Retry-After",String(error.retryAfter));
    return Response.json({error:error.message},{status:error.status,headers});
  }
  // Do not log request bodies, passwords, cookies, hashes, or database bind values.
  console.error("Customer authentication request failed.");
  return Response.json({error:"Unable to complete this account request. Please try again."},{status:500,headers});
}
