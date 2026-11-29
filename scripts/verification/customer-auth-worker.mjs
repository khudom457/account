#!/usr/bin/env node
/** Exercises the real built Worker with isolated, disposable D1 through dispatchFetch. */
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare } from 'miniflare';
import { runCustomerAuthSmoke } from './customer-auth-smoke.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const serverRoot = join(root, 'dist/server');
const config = JSON.parse(await readFile(join(serverRoot, 'wrangler.json'), 'utf8'));
async function javascriptFiles(folder) {
  const found = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) found.push(...await javascriptFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.js')) found.push(path);
  }
  return found;
}
const entry = resolve(serverRoot, config.main);
const files = await javascriptFiles(serverRoot);
const runtime = new Miniflare({
  name: 'customer-auth-integration-test',
  modulesRoot: serverRoot,
  modules: [entry, ...files.filter(path => path !== entry)].map(path => ({ type: 'ESModule', path })),
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  d1Databases: { DB: 'disposable-customer-auth-test' },
  d1Persist: false,
});

try {
  const database = await runtime.getD1Database('DB');
  const migrationRoot = join(root, 'drizzle');
  for (const filename of (await readdir(migrationRoot)).filter(name => name.endsWith('.sql')).sort()) {
    const migration = await readFile(join(migrationRoot, filename), 'utf8');
    for (const statement of migration.split('--> statement-breakpoint').map(value => value.trim()).filter(Boolean)) {
      await database.prepare(statement).run();
    }
  }
  await runCustomerAuthSmoke('http://127.0.0.1:4173', (url, init) => runtime.dispatchFetch(url, init));
  const stored = await database.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN password_hash LIKE ? THEN 1 ELSE 0 END) AS hashed FROM customer_credentials').bind('scrypt$32768$8$3$%').first();
  if (!stored || stored.total < 2 || stored.total !== stored.hashed) throw new Error('Stored credentials did not use the expected password KDF.');
  const orphan = await database.prepare('SELECT COUNT(*) AS n FROM store_users u LEFT JOIN customer_credentials c ON c.user_id=u.id WHERE u.id LIKE ? AND c.user_id IS NULL').bind('customer_%').first();
  if (orphan.n !== 0) throw new Error('Registration left an incomplete customer identity.');
  console.log('PASS persisted credentials use the configured KDF; registration leaves no orphan customer records');
} finally {
  await runtime.dispose();
}
