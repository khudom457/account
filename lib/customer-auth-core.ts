import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const SESSION_COOKIE = "__Host-soahoem_session";
export const LOCAL_SESSION_COOKIE = "soahoem_session_dev";
const KDF_N = 32768;
const KDF_R = 8;
const KDF_P = 3;
const KDF_PREFIX = `scrypt$${KDF_N}$${KDF_R}$${KDF_P}$`;
export const DUMMY_PASSWORD_HASH = `${KDF_PREFIX}${"00".repeat(16)}$${"00".repeat(32)}`;

export class CustomerAuthError extends Error {
  constructor(message: string, public status = 400, public retryAfter?: number) { super(message); }
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== "string") throw new CustomerAuthError("Enter a valid email address.");
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /[\u0000-\u0020\u007f]/.test(email)) throw new CustomerAuthError("Enter a valid email address.");
  return email;
}
export function validatePassword(value: unknown, minimum = 12): string {
  if (typeof value !== "string" || value.length < minimum || value.length > 128) throw new CustomerAuthError(`Password must contain ${minimum}–128 characters.`);
  return value; // Passwords are never trimmed, normalized, or truncated.
}
export function validateName(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 100) throw new CustomerAuthError("Name must contain 1–100 characters.");
  return value.trim();
}

// At most one 32 MiB scrypt job runs at a time in an isolate. The queue is bounded.
let pendingKdfs = 0;
let kdfTail = Promise.resolve();
async function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (pendingKdfs >= 4) throw new CustomerAuthError("Sign-in is temporarily busy. Please try again.", 503, 3);
  const preceding = kdfTail;
  let release!: () => void;
  kdfTail = new Promise<void>(resolve => { release = resolve; });
  pendingKdfs += 1;
  await preceding;
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      scrypt(password, salt, 32, { N: KDF_N, r: KDF_R, p: KDF_P, maxmem: 64 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key));
    });
  } finally { pendingKdfs -= 1; release(); }
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return `${KDF_PREFIX}${salt.toString("hex")}$${hash.toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const match = /^scrypt\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{64})$/.exec(encoded);
  const salt = Buffer.from(match?.[1] ?? "00".repeat(16), "hex");
  const expected = Buffer.from(match?.[2] ?? "00".repeat(32), "hex");
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, expected) && !!match;
}
export function newSessionToken(): string { return randomBytes(32).toString("base64url"); }
export async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Buffer.from(bytes).toString("hex");
}
export function isLocalHttp(url: URL): boolean { return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname); }
export function cookieName(url: URL): string { return isLocalHttp(url) ? LOCAL_SESSION_COOKIE : SESSION_COOKIE; }
export function sessionCookie(url: URL, token: string, clear = false): string {
  return `${cookieName(url)}=${clear ? "" : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : SESSION_SECONDS}${isLocalHttp(url) ? "" : "; Secure"}`;
}
function sessionCookieNames(headers: Headers, url?: URL): string[] {
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(headers.get("host") || "");
  return url ? [cookieName(url)] : localHost ? [SESSION_COOKIE, LOCAL_SESSION_COOKIE] : [SESSION_COOKIE];
}
export function hasSessionCookie(headers: Headers, url?: URL): boolean {
  const names = sessionCookieNames(headers,url);
  return (headers.get("cookie") || "").split(";").some(part => names.some(name => part.trim().startsWith(`${name}=`)));
}
export function readSessionToken(headers: Headers, url?: URL): string | null {
  const allowed = sessionCookieNames(headers,url);
  const entries = (headers.get("cookie") || "").split(";").map(part => part.trim());
  for (const name of allowed) {
    const matches = entries.filter(entry => entry.startsWith(`${name}=`));
    if (matches.length !== 1) continue;
    const value = matches[0].slice(name.length + 1);
    if (/^[A-Za-z0-9_-]{43}$/.test(value)) return value;
  }
  return null;
}

export async function readAuthInput(request: Request): Promise<Record<string, unknown>> {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || origin !== url.origin || (site && site !== "same-origin" && site !== "none")) throw new CustomerAuthError("This request must come from the store itself.", 403);
  if (url.protocol !== "https:" && !isLocalHttp(url)) throw new CustomerAuthError("A secure connection is required.", 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) throw new CustomerAuthError("Send application/json.", 415);
  if (Number(request.headers.get("content-length") || "0") > 8192) throw new CustomerAuthError("The request is too large.", 413);
  if (!request.body) throw new CustomerAuthError("Enter the requested account details.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 8192) { await reader.cancel(); throw new CustomerAuthError("The request is too large.", 413); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let data: unknown;
  try { data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); } catch { throw new CustomerAuthError("Invalid JSON request."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new CustomerAuthError("Enter the requested account details.");
  return data as Record<string, unknown>;
}
