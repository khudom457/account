#!/usr/bin/env node
/** Local-only integration smoke test. Uses deliberately synthetic identity headers against the managed preview. */
import assert from 'node:assert/strict';

const origin = process.argv[2] || 'http://127.0.0.1:4173';
const target = new URL(origin);
if (target.protocol !== 'http:' || !['127.0.0.1','localhost','[::1]'].includes(target.hostname) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
  throw new Error('Refusing to run: this smoke test is restricted to a plain HTTP localhost preview origin.');
}
const base = target.origin;
const owner = { id: 'qa-local-owner', email: 'qa-owner@example.test' };
const customer = { id: 'qa-local-customer', email: 'qa-customer@example.test' };
const runId = `qa-${Date.now()}-${crypto.randomUUID()}`;
const headersFor = user => user ? { 'oai-authenticated-user-id':user.id, 'oai-authenticated-user-email':user.email } : {};
async function request(method, user, body, extraHeaders={}) {
  const response = await fetch(`${base}/api/store`, {
    method,
    headers: { ...headersFor(user), ...(method === 'POST' ? { 'Content-Type':'application/json', 'Origin':base, 'Sec-Fetch-Site':'same-origin' } : {}), ...extraHeaders },
    ...(body !== undefined ? {body:JSON.stringify(body)} : {}),
  });
  let json;
  try { json = await response.json(); } catch {throw new Error(`Expected JSON, got HTTP ${response.status}`);}
  return {status:response.status,json};
}
async function get(user) {const response=await request('GET',user);assert.equal(response.status,200,JSON.stringify(response.json));return response.json;}
async function post(user,body,status=200,headers={}) {const response=await request('POST',user,body,headers);assert.equal(response.status,status,JSON.stringify(response.json));return response.json;}
let checks=0;
function pass(label) {checks++;process.stdout.write(`PASS ${label}\n`);}

const guest=await get();
assert.equal(guest.user,null);assert.equal(guest.admin,undefined);
for (const key of ['orders','transactions','topups','tickets']) assert.deepEqual(guest[key],[]);
assert.ok(guest.products.length>=9);assert.equal(guest.settings.demoMode,true);
pass('Guest bootstrap exposes catalog and no private records');
await post(undefined,{action:'profile.save',name:'Invalid guest'},401);
await post(owner,{action:'profile.save',name:'Blocked origin'},403,{'Origin':'https://unrelated.example','Sec-Fetch-Site':'cross-site'});
pass('Unauthenticated and cross-origin mutations are blocked');

const admin=await get(owner);const before=await get(customer);
assert.equal(admin.user.role,'admin','Prepare the fresh local-only owner_user_id=qa-local-owner fixture before running; public visitors never claim ownership automatically.');
assert.equal(before.user.role,'customer');assert.equal(before.admin,undefined);
await post(customer,{action:'admin.product.archive',productId:'kh-01'},403);
pass('Configured local owner is admin; a new customer cannot administer');

const product=before.products.find(p=>p.id==='kh-01');
assert.ok(product && product.stock>=3);
const fixtureCredit=2500;
for (const user of [customer,owner]) {
  const previousBalance=(await get(user)).user.balanceCents;
  const funding=await post(user,{action:'topup.create',amountCents:fixtureCredit,reference:`${runId}-fund-${user.id}`});
  await post(owner,{action:'admin.topup.review',id:funding.data.id,status:'approved',note:'Explicit local QA purchase funding'});
  assert.equal((await get(user)).user.balanceCents,previousBalance+fixtureCredit);
}
pass('Explicit approved local test top-ups fund each purchasing identity');
const saved=await post(customer,{action:'order.create',productId:product.id,quantity:2,license:'monthly',months:1,requestId:`${runId}-order`});
assert.ok(saved.data.order);assert.equal(saved.data.order.delivery.length,2);
assert.ok(saved.data.order.delivery.every(s=>s.startsWith('DEMO-NOT-REAL')));
assert.equal(saved.data.order.userId,customer.id);assert.equal(saved.data.order.totalCents,2*product.priceCents);
const retry=await post(customer,{action:'order.create',productId:product.id,quantity:2,license:'monthly',months:1,requestId:`${runId}-order`});
assert.equal(retry.data.id,saved.data.id);assert.equal(retry.data.replayed,true);
let after=await get(customer);
assert.equal(after.user.balanceCents,before.user.balanceCents+fixtureCredit-2*product.priceCents);
assert.equal(after.products.find(p=>p.id===product.id).stock,product.stock-2);
pass('D1 order delivers two demo units, debits once, and replays idempotently');

const ownerOrder=await post(owner,{action:'order.create',productId:product.id,quantity:1,requestId:`${runId}-owner-order`});
const scoped=await get(customer);const adminScoped=await get(owner);
assert.ok(scoped.orders.every(o=>o.userId===customer.id));
assert.ok(!scoped.orders.some(o=>o.id===ownerOrder.data.id));
assert.ok(adminScoped.orders.every(o=>o.userId===owner.id));
assert.ok(adminScoped.admin.orders.some(o=>o.id===saved.data.id));
pass('Customer records and delivery are scoped; admin has separate management records');

const topup=await post(customer,{action:'topup.create',amountCents:500,reference:`${runId}-credit`});
const beforeCredit=(await get(customer)).user.balanceCents;
await post(owner,{action:'admin.topup.review',id:topup.data.id,status:'approved',note:'Local QA only'});
await post(owner,{action:'admin.topup.review',id:topup.data.id,status:'approved',note:'Duplicate QA attempt'},409);
assert.equal((await get(customer)).user.balanceCents,beforeCredit+500);
pass('Top-up approval credits once; repeated approval is rejected');

const inventory=await post(owner,{action:'admin.inventory.add',productId:product.id,items:[`DEMO-QA-${runId}`,`DEMO-QA-${runId}`]});
assert.equal(inventory.data.added,1);
await post(owner,{action:'admin.inventory.add',productId:product.id,items:['INVALID-QA-INVENTORY']},400);
await post(owner,{action:'admin.settings.save',settings:{demoMode:false}},400);
pass('Inventory import deduplicates sample units and enforces demo-only operation');

await post(customer,{action:'profile.save',name:'QA local customer'});
const ticket=await post(customer,{action:'ticket.create',subject:'Local QA delivery check',message:'Synthetic local QA ticket; no external customer data.'});
await post(owner,{action:'admin.ticket.reply',id:ticket.data.id,reply:'Local QA verified.',status:'closed'});
after=await get(customer);
assert.equal(after.user.name,'QA local customer');
assert.equal(after.tickets.find(t=>t.id===ticket.data.id).reply,'Local QA verified.');
assert.equal(after.tickets.find(t=>t.id===ticket.data.id).status,'closed');
pass('Profile and support mutations persist with the correct user scope');

console.log(`All ${checks} API integration checks passed against ${base}. Synthetic QA records remain only in the local preview database.`);
