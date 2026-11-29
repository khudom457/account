#!/usr/bin/env node
/** Local-only auth checks; purchase funding must come from a disposable-D1 fixture. */
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runCustomerAuthSmoke(origin = 'http://127.0.0.1:4173', requestFetch = fetch, { fundCustomer } = {}) {
const target = new URL(origin);
if (target.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
  throw new Error('This test creates disposable accounts and is restricted to the local preview origin.');
}
if (typeof fundCustomer !== 'function') throw new Error('An explicit disposable-D1 funding fixture is required. Run scripts/verification/customer-auth-worker.mjs after building.');
const base = target.origin;
const run = `auth-${Date.now()}-${randomUUID().slice(0, 8)}`;
const email = `${run}@example.test`;
const password = randomBytes(3).toString('hex'); // Exercise the six-character minimum.
const changedPassword = randomBytes(3).toString('hex');
const otherEmail = `${run}-other@example.test`;
let passed = 0;
const pass = label => { passed++; console.log(`PASS ${label}`); };

function client(initialCookie = '') {
  let cookie = initialCookie;
  return {
    get cookie() { return cookie; },
    async request(path, body, extraHeaders = {}) {
      const response = await requestFetch(`${base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(cookie ? { Cookie: cookie } : {}),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json', Origin: base, 'Sec-Fetch-Site': 'same-origin' }),
          ...extraHeaders,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const setCookies = response.headers.getSetCookie();
      for (const value of setCookies) {
        if (/^(?:__Host-soahoem_session|soahoem_session_dev)=/.test(value)) cookie = value.split(';')[0];
      }
      const result = await response.json();
      return { status: response.status, result, setCookies, cache: response.headers.get('cache-control') };
    },
  };
}

async function expectResponse(session, path, body, expected = 200, headers) {
  const response = await session.request(path, body, headers);
  assert.equal(response.status, expected, `${path} ${body?.action || 'GET'}: HTTP ${response.status}, ${JSON.stringify(response.result)}`);
  return response;
}
async function bootstrap(session) {
  return (await expectResponse(session, '/api/store')).result;
}
async function auth(session, body, status = 200, headers) {
  return expectResponse(session, '/api/auth', body, status, headers);
}

const guest = client();
const before = await bootstrap(guest);
assert.equal(before.user, null);
assert.equal(before.admin, undefined);
assert.deepEqual(before.orders, []);
await expectResponse(guest, '/api/store', { action: 'profile.save', name: 'Not signed in' }, 401);
await auth(guest, { action: 'register', name: 'QA invalid', email, password }, 403, { Origin: 'https://unrelated.example', 'Sec-Fetch-Site': 'cross-site' });
await auth(guest, { action: 'register', name: 'QA invalid', email, password: 'short' }, 400);
pass('Anonymous private records and protected writes stay blocked; cross-origin and short-password registration is rejected');

const first = client();
const registration = await auth(first, { action: 'register', name: 'QA Customer', email, password, role: 'admin', balanceCents: 2500 });
assert.equal(registration.result.ok, true);
assert.ok(first.cookie, 'Registration must create a durable cookie session');
assert.ok(registration.setCookies.some(value => /HttpOnly/i.test(value) && /SameSite=Lax/i.test(value) && /Path=\//i.test(value)));
assert.match(registration.cache, /no-store/i);
assert.ok(!JSON.stringify(registration.result).includes(password), 'Credential must not be echoed');
let account = await bootstrap(first);
assert.equal(account.user.email, email);
assert.equal(account.user.role, 'customer');
assert.equal(account.user.authProvider, 'password');
assert.equal(account.user.balanceCents, 0);
assert.deepEqual(account.transactions, []);
assert.deepEqual(account.orders, []);
assert.equal(account.admin, undefined);
await expectResponse(first, '/api/store', { action: 'admin.product.archive', productId: 'kh-01' }, 403);
pass('Registration creates a saved customer with zero balance and no automatic credit; caller fields cannot grant Admin or money');

const duplicate = await guest.request('/api/auth', { action: 'register', name: 'Duplicate', email: email.toUpperCase(), password });
assert.ok([400, 409].includes(duplicate.status), `Duplicate registration must fail; got ${duplicate.status}`);
const badKnown = await auth(guest, { action: 'login', email, password: `${password}-wrong` }, 401);
const badUnknown = await auth(guest, { action: 'login', email: `${run}-missing@example.test`, password }, 401);
assert.equal(badKnown.result.error, badUnknown.result.error, 'Login errors must not identify registered emails');
pass('Email normalization prevents duplicates; incorrect and unknown-account login share a generic error');

const second = client();
const other = client();
await Promise.all([
  auth(second, { action: 'login', email, password }),
  auth(other, { action: 'register', name: 'QA Other Customer', email: otherEmail, password }),
]);
assert.notEqual(second.cookie, first.cookie);
const reloaded = await bootstrap(second);
assert.equal(reloaded.user.id, account.user.id);
assert.equal(reloaded.user.balanceCents, 0);
assert.deepEqual(reloaded.transactions, []);
assert.equal((await bootstrap(first)).user.balanceCents, 0);
const otherAccount = await bootstrap(other);
assert.notEqual(otherAccount.user.id, account.user.id);
assert.equal(otherAccount.user.role, 'customer');
assert.equal(otherAccount.user.balanceCents, 0);
assert.deepEqual(otherAccount.transactions, []);
pass('New customer balances stay zero across login and reload without welcome transactions');

const product = account.products.find(item => item.id === 'kh-01');
assert.ok(product && product.stock > 0);
const orderInput = { action: 'order.create', productId: product.id, quantity: 1, license: 'monthly', months: 1, requestId: `${run}-order` };
await expectResponse(first, '/api/store', orderInput, 409);
const unfunded = await bootstrap(first);
assert.equal(unfunded.user.balanceCents, 0);
assert.deepEqual(unfunded.orders, []);
assert.deepEqual(unfunded.transactions, []);
assert.deepEqual(unfunded.products.map(({ id, stock }) => ({ id, stock })), account.products.map(({ id, stock }) => ({ id, stock })));
pass('An unfunded purchase fails without debiting money, reserving stock, or creating order history');

const fundedBalance = await fundCustomer(account.user.id);
assert.ok(Number.isSafeInteger(fundedBalance) && fundedBalance >= product.priceCents);
assert.equal((await bootstrap(second)).user.balanceCents, fundedBalance);
const purchase = await expectResponse(first, '/api/store', orderInput);
assert.equal(purchase.result.data.order.userId, account.user.id);
assert.equal(purchase.result.data.order.totalCents, product.priceCents);
assert.ok(purchase.result.data.order.delivery.every(value => value.startsWith('DEMO-NOT-REAL')));
const replay = await expectResponse(first, '/api/store', orderInput);
assert.equal(replay.result.data.id, purchase.result.data.id);
account = await bootstrap(second);
assert.equal(account.user.balanceCents, fundedBalance - product.priceCents);
assert.equal(account.products.find(item => item.id === product.id).stock, product.stock - 1);
assert.ok(account.orders.some(order => order.id === purchase.result.data.id));
assert.equal(account.orders.length, 1);
assert.equal(account.transactions.filter(transaction => transaction.type === 'purchase').length, 1);
assert.deepEqual((await bootstrap(other)).orders, []);
pass('Explicit disposable test funding enables purchase; independent sessions preserve its single debit and private delivery');

const revokedCookie = first.cookie;
await auth(first, { action: 'logout' });
assert.equal((await bootstrap(first)).user, null);
assert.equal((await bootstrap(client(revokedCookie))).user, null);
const revokedWithPlatformIdentity = await expectResponse(client(revokedCookie), '/api/store', undefined, 200, {
  'oai-authenticated-user-id': 'qa-local-owner',
  'oai-authenticated-user-email': 'qa-owner@example.test',
});
assert.equal(revokedWithPlatformIdentity.result.user, null, 'A revoked customer session must not silently switch into a different platform account');
await expectResponse(first, '/api/store', { action: 'profile.save', name: 'Logged out' }, 401);
await auth(first, { action: 'login', email, password });
const restored = await bootstrap(first);
assert.ok(restored.orders.some(order => order.id === purchase.result.data.id));
assert.equal(restored.user.balanceCents, fundedBalance - product.priceCents);
pass('Logout revokes the server session; login restores the same account and order history');

const oldSession = second.cookie;
await auth(first, { action: 'password.change', currentPassword: password, newPassword: 'short' }, 400);
const badChange = await first.request('/api/auth', { action: 'password.change', currentPassword: `${password}-wrong`, newPassword: changedPassword });
assert.ok([400, 401].includes(badChange.status));
await auth(first, { action: 'password.change', currentPassword: password, newPassword: changedPassword });
assert.equal((await bootstrap(client(oldSession))).user, null);
assert.equal((await bootstrap(first)).user.id, account.user.id);
await auth(guest, { action: 'login', email, password }, 401);
const changed = client();
await auth(changed, { action: 'login', email, password: changedPassword });
assert.equal((await bootstrap(changed)).user.id, account.user.id);
pass('Password changes require the current password, revoke old sessions, and accept only the new password');

let rateLimited = false;
for (let attempt = 0; attempt < 16; attempt++) {
  const response = await guest.request('/api/auth', { action: 'login', email: otherEmail, password: `${password}-wrong` });
  if (response.status === 429) { rateLimited = true; break; }
  assert.equal(response.status, 401);
}
assert.equal(rateLimited, true, 'Repeated failed login must be throttled');
pass('Repeated login attempts are bounded by persistent throttling');

for (const session of [first, second, other, changed]) await auth(session, { action: 'logout' });
console.log(`All ${passed} native customer authentication checks passed. Only disposable local test data was used.`);

}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await runCustomerAuthSmoke(process.argv[2]);
}
