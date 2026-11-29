#!/usr/bin/env node
/** Real built Worker checks using only a disposable, isolated Miniflare D1 database. */
import assert from 'node:assert/strict';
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
const runtime = new Miniflare({
  name: 'admin-integration-test',
  modulesRoot: serverRoot,
  modules: [entry, ...files.filter(path => path !== entry)].map(path => ({ type: 'ESModule', path })),
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  d1Databases: { DB: 'disposable-admin-test' },
  d1Persist: false,
});

const origin = 'http://127.0.0.1:4173';
const owner = 'qa-v10-owner';
const customer = 'qa-v10-customer';
const other = 'qa-v10-other';
function identity(id) {
  return id ? { 'oai-authenticated-user-id': id, 'oai-authenticated-user-email': `${id}@example.test` } : {};
}
async function bootstrap(id) {
  const response = await runtime.dispatchFetch(`${origin}/api/store`, { headers: identity(id) });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}
async function mutate(input, id = owner, status = 200) {
  const response = await runtime.dispatchFetch(`${origin}/api/store`, {
    method: 'POST',
    headers: { ...identity(id), origin, 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  const body = await response.json();
  assert.equal(response.status, status, `${input.action}: ${JSON.stringify(body)}`);
  return body.data;
}
const copy = value => JSON.parse(JSON.stringify(value));

try {
  const db = await runtime.getD1Database('DB');
  for (const filename of (await readdir(join(root, 'drizzle'))).filter(name => name.endsWith('.sql')).sort()) {
    const migration = await readFile(join(root, 'drizzle', filename), 'utf8');
    for (const statement of migration.split('--> statement-breakpoint').map(value => value.trim()).filter(Boolean)) await db.prepare(statement).run();
  }
  // This ownership binding exists only in the isolated disposable test database.
  await db.prepare("INSERT INTO store_settings(key,value) VALUES('owner_user_id',?)").bind(owner).run();
  const initial = await bootstrap(owner);
  assert.equal(initial.user.role, 'admin');
  const fresh = await bootstrap(customer);
  assert.equal(fresh.user.role, 'customer');
  assert.equal(fresh.user.balanceCents, 0);
  assert.deepEqual(fresh.transactions, []);
  assert.equal(fresh.admin, undefined);
  await bootstrap(other);
  const deniedActions = [
    { action: 'admin.settings.save', settings: { storeName: 'Unauthorized' } },
    { action: 'admin.product.save', product: { name: 'Unauthorized' } },
    { action: 'admin.inventory.list', productId: 'kh-01' },
    { action: 'admin.inventory.remove', id: 'kh-01-demo-1' },
    { action: 'admin.customer.save', userId: other, name: 'Unauthorized' },
    { action: 'admin.wallet.adjust', userId: customer, amountCents: 1000, reason: 'Unauthorized', requestId: 'unauthorized-wallet' },
    { action: 'admin.order.refund', id: 'fake-order', reason: 'Unauthorized', requestId: 'unauthorized-refund' },
  ];
  for (const action of deniedActions) {
    await mutate(action, '', 401);
    await mutate({ ...action, role: 'admin', user: { id: owner, role: 'admin' } }, customer, 403);
  }
  console.log('PASS guest/customer admin denial, payload role spoofing, zero new balance and private admin data');

  const content = copy(initial.settings.content);
  content.branding.logoUrl = '/assets/soahoem-logo.png';
  content.branding.primaryColor = '#1144cc';
  content.announcements.purchaseTitle = { km: 'ហាងសាកល្បង', en: 'Editable store notice' };
  content.footer.links = [{ id: 'help', label: { km: 'ជំនួយ', en: 'Help' }, url: 'https://example.com/help' }];
  content.pages.about = { km: 'ព័ត៌មានអំពីហាង', en: 'About the editable store' };
  content.copy = { 'Login/Register': { km: 'ចូលគណនី', en: 'Customer sign in' } };
  await mutate({ action: 'admin.settings.save', settings: { storeName: 'V10 Test Store', content } });
  assert.deepEqual((await bootstrap()).settings.content, content);
  await mutate({ action: 'admin.settings.save', settings: { supportTelegram: '@v10_store' } });
  assert.deepEqual((await bootstrap()).settings.content, content);
  await mutate({ action: 'admin.settings.save', settings: { demoMode: false } }, owner, 400);
  const unsafeVariants = [
    c => { c.branding.logoUrl = 'javascript:alert(1)'; },
    c => { c.branding.logoUrl = '//example.com/logo.png'; },
    c => { c.branding.logoUrl = 'https://user:password@example.com/image.png'; },
    c => { c.branding.primaryColor = 'url(https://example.com/a)'; },
    c => { c.branding.contentWidth = -1; },
    c => { c.navigation.api = 'true'; },
    c => { c.footer.links.push(copy(c.footer.links[0])); },
    c => { c.copy = JSON.parse('{"__proto__":{"km":"x","en":"x"}}'); },
    c => { c.copy = { 'Unknown unregistered copy key': { km: 'x', en: 'x' } }; },
  ];
  for (const change of unsafeVariants) {
    const invalid = copy(content); change(invalid);
    await mutate({ action: 'admin.settings.save', settings: { storeName: 'Must not persist', content: invalid } }, owner, 400);
  }
  assert.equal((await bootstrap()).settings.storeName, 'V10 Test Store');
  assert.equal((await bootstrap()).settings.demoMode, true);
  console.log('PASS persisted bilingual content, partial settings preservation, URL/color/shape validation and demo-mode guard');

  const product = {
    name: 'V10 editable product', kind: 'account', region: 'KH', priceCents: 25,
    lifetimePriceCents: null, description: ['Public product description'], details: 'Public product details',
    active: true, sortOrder: 3, image: '/assets/soahoem-logo.png', hideImage: true,
    translations: { km: { name: 'ផលិតផលសាកល្បង', description: ['ព័ត៌មានទំនិញ'], details: 'ព័ត៌មានលម្អិត' }, en: { name: 'Editable product', description: ['English description'], details: 'English details' } },
    tutorialUrl: 'https://example.com/tutorial',
  };
  const { id: productId } = await mutate({ action: 'admin.product.save', product });
  const readProduct = (await bootstrap()).products.find(item => item.id === productId);
  assert.deepEqual(readProduct.translations, product.translations);
  assert.equal(readProduct.tutorialUrl, product.tutorialUrl);
  assert.equal(readProduct.hideImage, true);
  await mutate({ action: 'admin.product.save', product: { id: productId, hideImage: 'true' } }, owner, 400);
  await mutate({ action: 'admin.product.save', product: { id: productId, image: 'javascript:alert(1)' } }, owner, 400);
  await mutate({ action: 'admin.product.save', product: { id: productId, tutorialUrl: 'data:text/html,test' } }, owner, 400);
  await mutate({ action: 'admin.product.save', product: { id: productId, translations: { en: { name: 'x'.repeat(151) } } } }, owner, 400);
  await mutate({ action: 'admin.inventory.add', productId, items: ['REAL-CREDENTIAL-NOT-ALLOWED'] }, owner, 400);
  const imported = await mutate({ action: 'admin.inventory.add', productId, items: ['DEMO-V10-ONE', 'DEMO-V10-TWO'] });
  assert.equal(imported.added, 2);
  assert.deepEqual(await mutate({ action: 'admin.inventory.add', productId, items: ['DEMO-V10-ONE'] }), { added: 0, duplicates: 1 });
  const page1 = await mutate({ action: 'admin.inventory.list', productId, limit: 1, offset: 0 });
  const page2 = await mutate({ action: 'admin.inventory.list', productId, limit: 1, offset: 1 });
  assert.equal(page1.total, 2); assert.equal(page1.items.length, 1); assert.equal(page2.items.length, 1);
  assert.notEqual(page1.items[0].id, page2.items[0].id);
  await mutate({ action: 'admin.inventory.list', productId, limit: 101 }, owner, 400);
  await mutate({ action: 'admin.inventory.remove', id: page1.items[0].id });
  assert.equal((await mutate({ action: 'admin.inventory.list', productId })).total, 1);
  await mutate({ action: 'admin.inventory.add', productId, items: ['DEMO-V10-THREE'] });
  console.log('PASS bilingual product persistence, secure URLs, demo-only inventory, pagination and unsold-stock removal');

  await mutate({ action: 'admin.customer.save', userId: customer, name: 'Updated customer' });
  assert.equal((await bootstrap(customer)).user.name, 'Updated customer');
  await mutate({ action: 'admin.customer.save', userId: customer, name: 'Bad', role: 'admin' }, owner, 400);
  await mutate({ action: 'admin.customer.save', userId: owner, name: 'Bad' }, owner, 404);
  const adjustment = { action: 'admin.wallet.adjust', userId: customer, amountCents: 1000, reason: 'Explicit test credit', requestId: 'wallet-concurrent-001' };
  await Promise.all([mutate(adjustment), mutate(adjustment)]);
  assert.equal((await bootstrap(customer)).user.balanceCents, 1000);
  assert.equal((await mutate(adjustment)).replayed, true);
  await mutate({ ...adjustment, amountCents: 1100 }, owner, 409);
  await mutate({ ...adjustment, userId: other }, owner, 409);
  await mutate({ ...adjustment, amountCents: 1000001, requestId: 'wallet-too-large' }, owner, 400);
  await mutate({ ...adjustment, amountCents: 1.5, requestId: 'wallet-fraction' }, owner, 400);
  await mutate({ ...adjustment, amountCents: 0, requestId: 'wallet-zero' }, owner, 400);
  await mutate({ ...adjustment, userId: owner, requestId: 'wallet-owner-denied' }, owner, 404);
  await mutate({ ...adjustment, amountCents: -500, requestId: 'wallet-debit-001' });
  await mutate({ ...adjustment, amountCents: -1000, requestId: 'wallet-overdraft-001' }, owner, 409);
  const funded = await bootstrap(customer);
  assert.equal(funded.user.balanceCents, 500);
  assert.equal(funded.transactions.filter(item => item.type === 'admin_adjustment').length, 2);
  assert.equal((await bootstrap(other)).user.balanceCents, 0);
  console.log('PASS customer edit scoping, atomic concurrent/idempotent wallet adjustments, conflicting retries and overdraft rejection');

  const purchase = await mutate({ action: 'order.create', productId, quantity: 1, requestId: 'customer-purchase-v10' }, customer);
  const orderId = purchase.id;
  assert.equal((await bootstrap(customer)).user.balanceCents, 475);
  const delivered = await mutate({ action: 'admin.inventory.list', productId, status: 'delivered' });
  assert.equal(delivered.items.length, 1);
  const availableBefore = (await mutate({ action: 'admin.inventory.list', productId, status: 'available' })).total;
  const refund = { action: 'admin.order.refund', id: orderId, reason: 'Test cancellation and credit return', requestId: 'refund-concurrent-001' };
  await Promise.all([mutate(refund), mutate(refund)]);
  assert.equal((await mutate(refund)).replayed, true);
  await mutate({ ...refund, reason: 'Conflicting retry reason' }, owner, 409);
  await mutate({ ...refund, requestId: 'another-refund-001' }, owner, 409);
  await mutate({ action: 'admin.inventory.remove', id: delivered.items[0].id }, owner, 409);
  const refunded = await bootstrap(customer);
  assert.equal(refunded.user.balanceCents, 500);
  assert.equal(refunded.orders.find(item => item.id === orderId).status, 'cancelled');
  assert.equal(refunded.transactions.filter(item => item.type === 'refund').length, 1);
  assert.equal((await mutate({ action: 'admin.inventory.list', productId, status: 'available' })).total, availableBefore);
  assert.equal((await mutate({ action: 'admin.inventory.list', productId, status: 'delivered' })).items[0].orderId, orderId);
  console.log('PASS exactly-once concurrent refunds, cancellation status, immutable delivery allocation and refund history');

  await mutate({ action: 'admin.product.archive', productId });
  assert.equal((await bootstrap()).products.some(item => item.id === productId), false);
  assert.equal((await bootstrap(owner)).products.find(item => item.id === productId).active, false);
  await mutate({ action: 'admin.product.save', product: { id: productId, active: true } });
  assert.deepEqual((await bootstrap()).products.find(item => item.id === productId).translations, product.translations);
  const topup = await mutate({ action: 'topup.create', amountCents: 100, reference: 'v10-demo-topup-reference' }, customer);
  await mutate({ action: 'admin.topup.review', id: topup.id, status: 'approved', note: 'Disposable test review' });
  await mutate({ action: 'admin.topup.review', id: topup.id, status: 'approved' }, owner, 409);
  assert.equal((await bootstrap(customer)).user.balanceCents, 600);
  const ticket = await mutate({ action: 'ticket.create', subject: 'V10 support', message: 'Testing the administrator reply.' }, customer);
  await mutate({ action: 'admin.ticket.reply', id: ticket.id, reply: 'Resolved in the test.', status: 'closed' });
  assert.equal((await bootstrap(customer)).tickets.find(item => item.id === ticket.id).reply, 'Resolved in the test.');
  const administrative = await bootstrap(owner);
  for (const action of ['admin.settings.save', 'admin.product.save', 'admin.product.archive', 'admin.inventory.add', 'admin.inventory.remove', 'admin.customer.save', 'admin.wallet.adjust', 'admin.order.refund', 'admin.topup.review', 'admin.ticket.reply']) {
    assert.ok(administrative.admin.audit.some(item => item.action === action), `Missing audit: ${action}`);
  }
  const auditText = JSON.stringify(administrative.admin.audit);
  assert.equal(auditText.includes('DEMO-V10-'), false);
  assert.equal(auditText.includes('request_key'), false);
  const guest = await bootstrap();
  assert.equal(guest.admin, undefined);
  assert.equal(JSON.stringify(guest).includes('DEMO-V10-'), false);
  assert.equal((await bootstrap(customer)).admin, undefined);
  console.log('PASS archive/restore, existing top-up/support behavior, private complete audit trail and no inventory disclosure');
  console.log('ADMIN INTEGRATION: 7 groups passed');
} finally {
  await runtime.dispose();
}
