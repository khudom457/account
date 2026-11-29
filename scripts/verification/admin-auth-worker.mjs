#!/usr/bin/env node
/** Exercises the actual built Worker; all identities and D1 records are disposable fixtures. */
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare } from 'miniflare';

const root = fileURLToPath(new URL('../../', import.meta.url));
const serverRoot = join(root, 'dist/server');
const config = JSON.parse(await readFile(join(serverRoot, 'wrangler.json'), 'utf8'));
async function javascriptFiles(folder) {
  const files = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) files.push(...await javascriptFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(path);
  }
  return files;
}
const entry = resolve(serverRoot, config.main);
const files = await javascriptFiles(serverRoot);
const migrations = [];
for (const filename of (await readdir(join(root, 'drizzle'))).filter(name => name.endsWith('.sql')).sort()) {
  const migration = await readFile(join(root, 'drizzle', filename), 'utf8');
  migrations.push(...migration.split('--> statement-breakpoint').map(value => value.trim()).filter(Boolean));
}

// The HTTPS hostname is synthetic. dispatchFetch calls the isolated Worker, never the network.
const origin = 'https://admin-auth-fixture.example.test';
const ownerId = 'qa-v11-existing-owner';
const platformEmail = 'qa-v11-platform-owner@example.test';
const adminEmail = 'qa-v11-admin@example.test';
const historicalAt = '2026-01-01T00:00:00.000Z';
const setupToken = randomBytes(32).toString('base64url');
const setupHash = createHash('sha256').update(setupToken).digest('hex');
const password = `p-${randomBytes(2).toString('hex')}`; // Exercise the requested six-character minimum.
const nextPassword = ` ${randomBytes(8).toString('hex')} `; // Exact whitespace must be preserved.
const customerPassword = randomBytes(8).toString('hex');
let fixtureNumber = 0;
let clientNumber = 0;
let passed = 0;
const pass = label => { passed++; console.log(`PASS ${label}`); };
const platformHeaders = { 'oai-authenticated-user-id': ownerId, 'oai-authenticated-user-email': platformEmail };

async function fixture({ bindings = { SOAHOEM_ADMIN_SETUP_TOKEN_HASH: setupHash, SOAHOEM_ADMIN_SETUP_EXPIRES_AT: new Date(Date.now() + 60 * 60 * 1000).toISOString() }, owner = true } = {}) {
  const number = ++fixtureNumber;
  const runtime = new Miniflare({
    name: `admin-password-test-${number}`,
    modulesRoot: serverRoot,
    modules: [entry, ...files.filter(path => path !== entry)].map(path => ({ type: 'ESModule', path })),
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    bindings,
    d1Databases: { DB: `disposable-admin-password-${number}` },
    d1Persist: false,
  });
  const db = await runtime.getD1Database('DB');
  for (const statement of migrations) await db.prepare(statement).run();
  if (owner) {
    await db.batch([
      db.prepare("INSERT INTO store_settings(key,value) VALUES('owner_user_id',?)").bind(ownerId),
      db.prepare("INSERT INTO store_users(id,name,email,role,balance_cents,created_at) VALUES(?,'Existing owner',?,'admin',2500,?)").bind(ownerId, platformEmail, historicalAt),
      db.prepare("INSERT INTO store_transactions(id,user_id,type,amount_cents,description,created_at) VALUES('qa-v11-history',?,'test-fixture',2500,'Historical disposable fixture credit',?)").bind(ownerId, historicalAt),
    ]);
  }
  function client(initialCookie = '') {
    let cookie = initialCookie;
    const ip = `192.0.2.${++clientNumber}`;
    return {
      get cookie() { return cookie; },
      async request(path, input, extraHeaders = {}) {
        const response = await runtime.dispatchFetch(`${origin}${path}`, {
          method: input === undefined ? 'GET' : 'POST',
          headers: { ...(cookie ? { cookie } : {}), 'cf-connecting-ip': ip,
            ...(input === undefined ? {} : { origin, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }), ...extraHeaders },
          ...(input === undefined ? {} : { body: JSON.stringify(input) }),
        });
        const setCookies = response.headers.getSetCookie();
        for (const value of setCookies) if (value.startsWith('__Host-soahoem_session=')) cookie = value.split(';')[0];
        return { status: response.status, body: await response.json(), setCookies, headers: response.headers };
      },
    };
  }
  return { runtime, db, client };
}

async function expect(client, path, input, status = 200, headers) {
  const response = await client.request(path, input, headers);
  // Never include request credentials or response cookies in assertion output.
  assert.equal(response.status, status, `${path} ${input?.action || 'GET'} returned ${response.status}: ${JSON.stringify(response.body)}`);
  return response;
}
async function admin(client, input, status = 200, headers) { return expect(client, '/api/admin-auth', input, status, headers); }
async function bootstrap(client, headers) { return (await expect(client, '/api/store', undefined, 200, headers)).body; }

const primary = await fixture();
try {
  const { db, client } = primary;
  const guest = client();
  const initial = await bootstrap(guest);
  assert.equal(initial.user, null);
  assert.equal(initial.admin, undefined);
  const staleCookie = client(`__Host-soahoem_session=${randomBytes(32).toString('base64url')}`);
  const initialWithStaleCookie = await bootstrap(staleCookie);
  assert.deepEqual(initialWithStaleCookie.products, initial.products);
  assert.equal(initialWithStaleCookie.user, null);
  assert.equal(JSON.stringify(initial).includes(setupHash), false);
  assert.equal(JSON.stringify(initial).includes(setupToken), false);
  await admin(guest, { action: 'setup', email: adminEmail, password }, 403);
  await admin(guest, { action: 'setup', token: randomBytes(32).toString('base64url'), email: adminEmail, password }, 403);
  await admin(guest, { action: 'setup', token: setupToken, email: adminEmail, password }, 403, { origin: 'https://unrelated.example', 'sec-fetch-site': 'cross-site' });
  await admin(guest, { action: 'setup', token: setupToken, email: adminEmail, password: 'short' }, 400);
  await admin(guest, { action: 'setup', token: setupToken, email: adminEmail, password: 'x'.repeat(129) }, 400);
  await admin(guest, { action: 'setup', token: setupToken, email: adminEmail, password, padding: 'x'.repeat(9000) }, 413);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_credentials').first()).n, 0);
  pass('Unenrolled admin has no public access; missing/wrong capabilities, cross-origin, short/long passwords and oversized bodies are rejected');

  const first = client();
  const racing = client();
  const enrollment = { action: 'setup', token: setupToken, email: adminEmail.toUpperCase(), password, userId: 'attacker-user', role: 'customer', balanceCents: 999999 };
  const results = await Promise.all([first.request('/api/admin-auth', enrollment), racing.request('/api/admin-auth', enrollment)]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 403], 'Exactly one enrollment may win');
  const enrolled = results[0].status === 200 ? first : racing;
  const registration = results.find(result => result.status === 200);
  assert.equal(registration.body.ok, true);
  assert.match(registration.headers.get('cache-control'), /no-store/i);
  assert.equal(JSON.stringify(registration.body).includes(password), false);
  const cookieHeader = registration.setCookies.find(value => value.startsWith('__Host-soahoem_session='));
  assert.match(cookieHeader, /^__Host-soahoem_session=[A-Za-z0-9_-]{43};/);
  for (const flag of [/; HttpOnly/i, /; Secure/i, /; SameSite=Lax/i, /; Path=\//i]) assert.match(cookieHeader, flag);
  assert.doesNotMatch(cookieHeader, /; Domain=/i);
  const account = await bootstrap(enrolled);
  assert.deepEqual({ id: account.user.id, name: account.user.name, email: account.user.email, role: account.user.role, authProvider: account.user.authProvider, balanceCents: account.user.balanceCents, createdAt: account.user.createdAt },
    { id: ownerId, name: 'Existing owner', email: adminEmail, role: 'admin', authProvider: 'password', balanceCents: 2500, createdAt: historicalAt });
  assert.equal(account.transactions.some(item => item.id === 'qa-v11-history' && item.amountCents === 2500), true);
  assert.ok(account.admin);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM store_users').first()).n, 1);
  assert.equal((await db.prepare('SELECT email FROM store_users WHERE id=?').bind(ownerId).first()).email, platformEmail);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_credentials').first()).n, 1);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_sessions').first()).n, 1);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_setup_uses').first()).n, 1);
  const credential = await db.prepare('SELECT * FROM admin_credentials WHERE user_id=?').bind(ownerId).first();
  assert.match(credential.password_hash, /^scrypt\$32768\$8\$3\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
  const rawSessionToken = enrolled.cookie.split('=')[1];
  const storedSession = await db.prepare('SELECT token_hash FROM admin_sessions WHERE user_id=?').bind(ownerId).first();
  assert.equal(storedSession.token_hash, createHash('sha256').update(rawSessionToken).digest('hex'));
  assert.notEqual(storedSession.token_hash, rawSessionToken);
  await admin(guest, { ...enrollment, email: 'qa-replacement@example.test', password: customerPassword }, 403);
  assert.equal((await db.prepare('SELECT password_hash FROM admin_credentials WHERE user_id=?').bind(ownerId).first()).password_hash, credential.password_hash);
  pass('One-use enrollment is atomic, preserves the existing owner/history and stores only salted password hashes and hashed secure-cookie sessions');

  const customer = client();
  await expect(customer, '/api/auth', { action: 'register', name: 'Customer with matching email', email: adminEmail, password: customerPassword, role: 'admin' });
  const customerAccount = await bootstrap(customer);
  assert.equal(customerAccount.user.role, 'customer');
  assert.equal(customerAccount.user.balanceCents, 0);
  assert.notEqual(customerAccount.user.id, ownerId);
  assert.equal(customerAccount.admin, undefined);
  await expect(customer, '/api/store', { action: 'admin.settings.save', settings: { storeName: 'Unauthorized customer' } }, 403);
  await admin(customer, { action: 'password.change', currentPassword: customerPassword, newPassword: password }, 401);
  const badKnown = await admin(guest, { action: 'login', email: adminEmail, password: customerPassword }, 401);
  const badUnknown = await admin(guest, { action: 'login', email: 'qa-v11-unregistered@example.test', password }, 401);
  assert.equal(badKnown.body.error, badUnknown.body.error);
  assert.equal((await bootstrap(customer)).user.id, customerAccount.user.id);
  pass('A matching customer email cannot become admin; account realms are distinct and administrator login errors do not enumerate emails');

  const secondDevice = client();
  await admin(secondDevice, { action: 'login', email: ` ${adminEmail.toUpperCase()} `, password });
  const secondAccount = await bootstrap(secondDevice);
  assert.equal(secondAccount.user.id, ownerId);
  assert.equal(secondAccount.user.authProvider, 'password');
  await expect(secondDevice, '/api/store', { action: 'admin.settings.save', settings: { storeName: 'V11 native admin verified' } });
  assert.equal((await bootstrap(guest)).settings.storeName, 'V11 native admin verified');
  assert.equal((await bootstrap(guest)).admin, undefined);
  const invalid = client('__Host-soahoem_session=invalid');
  assert.equal((await bootstrap(invalid, platformHeaders)).user, null);
  await expect(invalid, '/api/store', { action: 'admin.settings.save', settings: { storeName: 'Invalid cookie' } }, 401, platformHeaders);
  pass('A fresh browser signs in and performs real administrator actions without platform identity; an invalid native cookie cannot reveal a platform session');

  const originalCookie = enrolled.cookie;
  const secondCookie = secondDevice.cookie;
  await admin(secondDevice, { action: 'password.change', currentPassword: `${password}-wrong`, newPassword: nextPassword }, 401);
  await admin(secondDevice, { action: 'password.change', currentPassword: password, newPassword: 'short' }, 400);
  await admin(secondDevice, { action: 'password.change', currentPassword: password, newPassword: nextPassword });
  assert.notEqual(secondDevice.cookie, secondCookie);
  assert.equal((await bootstrap(client(originalCookie), platformHeaders)).user, null);
  assert.equal((await bootstrap(client(secondCookie), platformHeaders)).user, null);
  assert.equal((await bootstrap(secondDevice)).user.id, ownerId);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_sessions WHERE user_id=?').bind(ownerId).first()).n, 1);
  await admin(guest, { action: 'login', email: adminEmail, password }, 401);
  await admin(guest, { action: 'login', email: adminEmail, password: nextPassword.trim() }, 401);
  const thirdDevice = client();
  await admin(thirdDevice, { action: 'login', email: adminEmail, password: nextPassword });
  assert.equal((await bootstrap(thirdDevice)).user.id, ownerId);
  const audit = JSON.stringify((await db.prepare('SELECT * FROM store_admin_audit').all()).results);
  for (const secret of [setupToken, setupHash, password, nextPassword, credential.password_hash, rawSessionToken]) assert.equal(audit.includes(secret), false);
  pass('Password changes require the old password, preserve exact characters, revoke previous sessions and keep secrets out of audit history');

  await db.prepare("UPDATE store_users SET role='customer' WHERE id=?").bind(ownerId).run();
  assert.equal((await bootstrap(thirdDevice)).user, null);
  await db.prepare("UPDATE store_users SET role='admin' WHERE id=?").bind(ownerId).run();
  await db.prepare("UPDATE store_settings SET value='different-owner' WHERE key='owner_user_id'").run();
  assert.equal((await bootstrap(thirdDevice)).user, null);
  await admin(client(), { action: 'login', email: adminEmail, password: nextPassword }, 401);
  await db.prepare("UPDATE store_settings SET value=? WHERE key='owner_user_id'").bind(ownerId).run();
  assert.equal((await bootstrap(thirdDevice)).user.id, ownerId);
  const logoutCookie = thirdDevice.cookie;
  const signedOut = await expect(thirdDevice, '/api/auth', { action: 'logout' });
  assert.match(signedOut.setCookies[0], /Max-Age=0/);
  assert.equal((await bootstrap(client(logoutCookie), platformHeaders)).user, null);
  assert.equal((await bootstrap(thirdDevice)).user, null);
  pass('Every admin session follows the durable owner binding and current role; logout revokes its server session');

  // Separate the next behavior from earlier attempts in this fixed test clock window.
  await db.prepare('DELETE FROM customer_auth_limits').run();
  const beforeSwitch = secondDevice.cookie;
  await expect(secondDevice, '/api/auth', { action: 'login', email: adminEmail, password: customerPassword });
  assert.equal((await bootstrap(secondDevice)).user.id, customerAccount.user.id);
  assert.equal((await bootstrap(client(beforeSwitch), platformHeaders)).user, null);
  const switchedCustomerCookie = secondDevice.cookie;
  await admin(secondDevice, { action: 'login', email: adminEmail, password: nextPassword });
  assert.equal((await bootstrap(secondDevice)).user.id, ownerId);
  assert.equal((await bootstrap(client(switchedCustomerCookie))).user, null);
  pass('Switching between customer and administrator sign-in replaces the identity and revokes the previous session');

  await db.prepare('DELETE FROM customer_auth_limits').run();
  let throttled = false;
  const repetitive = client();
  for (let attempt = 0; attempt < 15; attempt++) {
    const result = await repetitive.request('/api/admin-auth', { action: 'login', email: adminEmail, password: 'wrong-password' });
    if (result.status === 429) { assert.ok(Number(result.headers.get('retry-after')) > 0); throttled = true; break; }
    assert.equal(result.status, 401);
  }
  assert.equal(throttled, true);
  await db.prepare('DELETE FROM customer_auth_limits').run();
  let setupThrottled = false;
  const setupRepetitive = client();
  for (let attempt = 0; attempt < 15; attempt++) {
    const result = await setupRepetitive.request('/api/admin-auth', { action: 'setup', token: randomBytes(32).toString('base64url'), email: adminEmail, password });
    if (result.status === 429) { setupThrottled = true; break; }
    assert.equal(result.status, 403);
  }
  assert.equal(setupThrottled, true);
  pass('Persistent limits throttle administrator password guessing and enrollment capability guessing');

  // Consumption must remain durable even if the credential record is later removed by a fixture.
  await db.prepare('DELETE FROM customer_auth_limits').run();
  await db.prepare('DELETE FROM admin_credentials WHERE user_id=?').bind(ownerId).run();
  await admin(client(), { action: 'setup', token: setupToken, email: adminEmail, password }, 403);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM admin_credentials').first()).n, 0);
  pass('A consumed enrollment link cannot become usable again after credential deletion');
} finally {
  await primary.runtime.dispose();
}

for (const test of [
  { label: 'expired capability', options: { bindings: { SOAHOEM_ADMIN_SETUP_TOKEN_HASH: setupHash, SOAHOEM_ADMIN_SETUP_EXPIRES_AT: new Date(Date.now() - 1000).toISOString() } } },
  { label: 'missing capability configuration', options: { bindings: {} } },
  { label: 'missing owner binding', options: { owner: false } },
]) {
  const isolated = await fixture(test.options);
  try {
    await admin(isolated.client(), { action: 'setup', token: setupToken, email: adminEmail, password }, 403);
    assert.equal((await isolated.db.prepare('SELECT COUNT(*) AS n FROM admin_credentials').first()).n, 0);
    assert.equal((await isolated.db.prepare("SELECT COUNT(*) AS n FROM store_users WHERE role='admin'").first()).n, test.options.owner === false ? 0 : 1);
    pass(`${test.label} fails closed without creating an administrator`);
  } finally {
    await isolated.runtime.dispose();
  }
}

const delegation = await fixture();
try {
  const { db, client } = delegation;
  const owner = client();
  const delegateEmail = 'delegated-admin@example.test';
  const delegatePassword = randomBytes(12).toString('hex');
  const enrollment = { action: 'owner.activate', email: adminEmail, password };
  await admin(client(), enrollment, 403);
  await admin(client(), enrollment, 403, { ...platformHeaders, 'oai-authenticated-user-id': 'other-user' });
  await admin(client('__Host-soahoem_session=invalid'), enrollment, 403, platformHeaders);
  const platformOwner = await bootstrap(owner, platformHeaders);
  assert.equal(platformOwner.user.isStoreOwner, true);
  assert.equal(platformOwner.user.hasAdminCredentials, false);
  await admin(owner, enrollment, 200, platformHeaders);
  assert.equal((await bootstrap(owner)).user.isStoreOwner, true);
  await admin(client(), enrollment, 409, platformHeaders);
  await admin(client(), { action: 'setup', token: setupToken, email: adminEmail, password }, 403);
  pass('Only the bound platform owner can activate store sign-in from settings, and neither enrollment path can overwrite it');

  const add = { action: 'admin.add', email: delegateEmail, password: delegatePassword, currentPassword: password };
  await admin(client(), add, 403, platformHeaders);
  await admin(owner, { ...add, currentPassword: 'wrong' }, 401);
  await admin(owner, add, 403, { origin: 'https://unrelated.example', 'sec-fetch-site': 'cross-site' });
  const simultaneous = [add, { ...add, email: delegateEmail.toUpperCase() }];
  const results = await Promise.all(simultaneous.map(input => owner.request('/api/admin-auth', input)));
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  assert.ok(results.every(result => result.setCookies.length === 0));
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM store_users WHERE role='admin'").first()).n, 2);
  const delegate = client();
  await admin(delegate, { action: 'login', email: delegateEmail, password: delegatePassword });
  const delegatedUser = (await bootstrap(delegate)).user;
  assert.equal(delegatedUser.role, 'admin');
  assert.equal(delegatedUser.isStoreOwner, false);
  assert.notEqual(delegatedUser.id, ownerId);
  const grant = await db.prepare('SELECT value FROM store_settings WHERE key=?').bind(`admin_grant:${delegatedUser.id}`).first();
  assert.equal(grant.value, ownerId);
  await expect(delegate, '/api/store', { action: 'admin.settings.save', settings: { storeName: 'Delegated fixture' } });
  assert.equal((await bootstrap(owner)).settings.storeName, 'Delegated fixture');
  await admin(delegate, { ...add, currentPassword: delegatePassword, email: 'unauthorized@example.test' }, 403);
  await admin(delegate, { action: 'credentials.change', newEmail: 'unauthorized@example.test', currentPassword: delegatePassword, newPassword: nextPassword }, 403);
  pass('Only the native owner can add admins, concurrent duplicates roll back, and a delegated admin can manage the same store from a separate device');

  await db.prepare('DELETE FROM customer_auth_limits').run();
  const makeAccount = number => ({ email: `batch-admin-${number}@example.test`, password: randomBytes(12).toString('hex') });
  const accounts = [1, 2, 3].map(makeAccount);
  const batch = { action: 'admin.add', currentPassword: password, accounts };
  await admin(delegate, { ...batch, currentPassword: delegatePassword }, 403);
  await admin(owner, { ...batch, accounts: [...accounts, makeAccount(4)] }, 400);
  await admin(owner, { ...batch, accounts: [accounts[0], { ...accounts[0], email: accounts[0].email.toUpperCase() }] }, 400);
  const duplicate = await admin(owner, { ...batch, accounts: [accounts[0], { email: delegateEmail, password: delegatePassword }] }, 409);
  assert.equal(duplicate.body.error, 'One or more emails are already used by an administrator.');
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM store_users WHERE role='admin'").first()).n, 2);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM store_settings WHERE key LIKE 'admin_grant:%'").first()).n, 1);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM store_admin_audit WHERE action='admin.auth.add'").first()).n, 1);

  const ownerCookie = owner.cookie;
  const created = await admin(owner, batch);
  assert.deepEqual(created.body, { ok: true });
  assert.equal(owner.cookie, ownerCookie);
  const secondBatch = [4, 5].map(makeAccount);
  await admin(owner, { ...batch, accounts: secondBatch });
  const ids = new Set();
  for (const account of [...accounts, ...secondBatch]) {
    const device = client();
    await admin(device, { action: 'login', ...account });
    const data = await bootstrap(device);
    assert.equal(data.user.email, account.email);
    assert.equal(data.user.role, 'admin');
    assert.equal(data.user.isStoreOwner, false);
    assert.equal(data.settings.storeName, 'Delegated fixture');
    ids.add(data.user.id);
  }
  assert.equal(ids.size, 5);
  pass('A single request can create three or two admins with separate sign-ins; duplicate batches are atomic and later batches remain available');

  const obsoleteCookie = owner.cookie;
  const changedEmail = 'updated-owner@example.test';
  const rotation = { action: 'credentials.change', newEmail: changedEmail, currentPassword: password, newPassword: nextPassword };
  await admin(owner, { ...rotation, newEmail: delegateEmail }, 409);
  assert.equal((await bootstrap(owner)).user.email, adminEmail);
  await admin(owner, rotation);
  assert.equal((await bootstrap(client(obsoleteCookie))).user, null);
  await admin(client(), { action: 'login', email: adminEmail, password }, 401);
  const freshOwner = client();
  await admin(freshOwner, { action: 'login', email: changedEmail, password: nextPassword });
  const updatedOwner = await bootstrap(freshOwner);
  assert.equal(updatedOwner.user.id, ownerId);
  assert.equal(updatedOwner.user.email, changedEmail);
  assert.equal(updatedOwner.user.balanceCents, 2500);
  assert.ok(updatedOwner.transactions.some(item => item.id === 'qa-v11-history'));
  assert.equal((await db.prepare('SELECT email FROM store_users WHERE id=?').bind(ownerId).first()).email, platformEmail);
  const oldDelegateCookie = delegate.cookie;
  await admin(delegate, { action: 'password.change', currentPassword: delegatePassword, newPassword: nextPassword });
  assert.equal((await bootstrap(client(oldDelegateCookie))).user, null);
  assert.equal((await bootstrap(delegate)).user.id, delegatedUser.id);
  await db.prepare("UPDATE store_settings SET value='different-owner' WHERE key='owner_user_id'").run();
  assert.equal((await bootstrap(delegate)).user, null);
  await admin(client(), { action: 'login', email: delegateEmail, password: nextPassword }, 401);
  pass('Credential rotation preserves owner history, revokes only the affected account sessions, and keeps delegated access tied to the active owner');
} finally {
  await delegation.runtime.dispose();
}

console.log(`All ${passed} native administrator authentication checks passed. Only disposable Worker data was used.`);
