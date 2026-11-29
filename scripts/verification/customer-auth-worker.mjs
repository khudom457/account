#!/usr/bin/env node
/** Exercises the real built Worker with isolated, disposable D1 through dispatchFetch. */
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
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
  const origin = 'http://127.0.0.1:4173';
  async function platformBootstrap(id, email) {
    const response = await runtime.dispatchFetch(`${origin}/api/store`, { headers: { 'oai-authenticated-user-id': id, 'oai-authenticated-user-email': email } });
    assert.equal(response.status, 200);
    return response.json();
  }
  // Historical owner data exists only in this non-persistent Miniflare database.
  const historicalAt = '2026-01-01T00:00:00.000Z';
  await database.batch([
    database.prepare("INSERT INTO store_settings(key,value) VALUES('owner_user_id','qa-local-owner')"),
    database.prepare("INSERT INTO store_users(id,name,email,role,balance_cents,created_at) VALUES('qa-local-owner','QA Owner','qa-owner@example.test','admin',2500,?)").bind(historicalAt),
    database.prepare("INSERT INTO store_transactions(id,user_id,type,amount_cents,description,created_at) VALUES('welcome_qa-local-owner','qa-local-owner','welcome',2500,'Historical local fixture credit',?)").bind(historicalAt),
  ]);
  for (let attempt = 0; attempt < 2; attempt++) {
    const newcomer = await platformBootstrap('qa-local-zero-customer', 'qa-zero@example.test');
    assert.equal(newcomer.user.role, 'customer');
    assert.equal(newcomer.user.balanceCents, 0);
    assert.deepEqual(newcomer.transactions, []);
    const existing = await platformBootstrap('qa-local-owner', 'qa-owner@example.test');
    assert.equal(existing.user.role, 'admin');
    assert.equal(existing.user.balanceCents, 2500);
    assert.equal(existing.user.createdAt, historicalAt);
    assert.deepEqual(existing.transactions.map(({ id, type, amountCents }) => ({ id, type, amountCents })), [{ id: 'welcome_qa-local-owner', type: 'welcome', amountCents: 2500 }]);
  }
  console.log('PASS new platform profiles start at zero without credit; existing balance and historical transactions survive repeated bootstrap');
  await runCustomerAuthSmoke(origin, (url, init) => runtime.dispatchFetch(url, init), {
    async fundCustomer(userId) {
      assert.match(userId, /^customer_[a-f0-9]{32}$/);
      const customer = await database.prepare('SELECT role,balance_cents FROM store_users WHERE id=?').bind(userId).first();
      assert.equal(customer?.role, 'customer');
      assert.equal(customer?.balance_cents, 0);
      const amountCents = 2500;
      const result = await database.batch([
        database.prepare("UPDATE store_users SET balance_cents=? WHERE id=? AND role='customer' AND balance_cents=0").bind(amountCents, userId),
        database.prepare("INSERT INTO store_transactions(id,user_id,type,amount_cents,description,created_at) VALUES(?,?,'test-fixture',?,'Explicit disposable-worker funding; not signup credit',?)").bind(`test-funding-${userId}`, userId, amountCents, new Date().toISOString()),
      ]);
      assert.equal(result[0].meta.changes, 1);
      return amountCents;
    },
  });
  const stored = await database.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN password_hash LIKE ? THEN 1 ELSE 0 END) AS hashed FROM customer_credentials').bind('scrypt$32768$8$3$%').first();
  if (!stored || stored.total < 2 || stored.total !== stored.hashed) throw new Error('Stored credentials did not use the expected password KDF.');
  const orphan = await database.prepare('SELECT COUNT(*) AS n FROM store_users u LEFT JOIN customer_credentials c ON c.user_id=u.id WHERE u.id LIKE ? AND c.user_id IS NULL').bind('customer_%').first();
  if (orphan.n !== 0) throw new Error('Registration left an incomplete customer identity.');
  console.log('PASS persisted credentials use the configured KDF; registration leaves no orphan customer records');
} finally {
  await runtime.dispose();
}
