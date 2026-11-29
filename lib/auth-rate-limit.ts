import { env } from "cloudflare:workers";
import { CustomerAuthError, digest } from "./customer-auth-core";

type LimitOptions = { scope?: "customer" | "admin" | "admin-setup" | "admin-add"; passwordChange?: boolean };

// All password entry points share the IP budget; identifiers remain isolated by realm.
export async function consumeAuthLimits(request: Request, identifier: string, options: LimitOptions = {}): Promise<void> {
  if (!env.DB) throw new CustomerAuthError("Account storage is unavailable. Please try again.", 503);
  const db = env.DB;
  const at = Date.now();
  const duration = 15 * 60 * 1000;
  const window = Math.floor(at / duration) * duration;
  // Cloudflare overwrites this header at its edge. Never trust arbitrary forwarded-for chains.
  const ip = (request.headers.get("cf-connecting-ip") || "unavailable").slice(0, 80);
  const scope = options.scope || "customer";
  const [ipHash, identifierHash] = await Promise.all([digest(`ip:${ip}`), digest(`identifier:${scope === "admin-setup" ? ip : identifier}`)]);
  const prefix = scope === "customer" ? options.passwordChange ? "change:user" : "auth:email" : `${scope}:${options.passwordChange ? "change" : "attempt"}`;
  const limits = [
    { key: `auth:ip:${ipHash}:${window}`, maximum: 30 },
    { key: `${prefix}:${identifierHash}:${window}`, maximum: options.passwordChange ? 5 : 10 },
  ];
  const result = await db.batch<Record<string, unknown>>([
    ...limits.map(limit => db.prepare("INSERT INTO customer_auth_limits(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=MIN(attempts+1,1000000) RETURNING attempts").bind(limit.key, window + duration)),
    db.prepare("DELETE FROM customer_auth_limits WHERE key IN (SELECT key FROM customer_auth_limits WHERE expires_at<=? ORDER BY expires_at LIMIT 100)").bind(at),
  ]);
  const counts = limits.map((_, index) => Number(result[index].results[0]?.attempts));
  if (counts.some(count => !Number.isSafeInteger(count) || count < 1)) throw new CustomerAuthError("Sign-in is temporarily unavailable. Please try again.", 503, 3);
  if (limits.some((limit, index) => counts[index] > limit.maximum)) throw new CustomerAuthError("Too many attempts. Please try again later.", 429, Math.max(1, Math.ceil((window + duration - at) / 1000)));
}
