// Checks firestore.rules against the local emulator: who can read and change which shop.
//   npm run test:tryon
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

process.argv.push('--no-logins');
const PROJECT = 'demo-tryon';
const HOST = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
const DOCS = `http://${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;

// The emulator accepts unsigned tokens.
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function login(email, verified = true) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: email, user_id: email, iat: now, exp: now + 3600, auth_time: now, email, email_verified: verified, firebase: { sign_in_provider: 'password', identities: {} } })}.`;
}
const SOMESWAR = login('someswar@example.com'), BHARTI = login('Bharti@Example.com'), STRANGER = login('stranger@example.com');
const ADMIN = login('adeptashish@gmail.com');

function value(v) {
  if (v === null) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (v instanceof Uint8Array) return { bytesValue: Buffer.from(v).toString('base64') };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  return { string: { stringValue: v }, boolean: { booleanValue: v }, number: { doubleValue: v } }[typeof v];
}
async function call(token, method, path, data, mask) {
  const query = mask ? `?${mask.map((f) => `updateMask.fieldPaths=${f}`).join('&')}` : '';
  const res = await fetch(`${DOCS}/${path}${query}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: data && JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, value(v)])) }),
  });
  const body = await res.json();
  if (![200, 403, 404].includes(res.status)) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(body)}`);
  return { status: res.status, body };
}
const allowed = async (...args) => { const r = await call(...args); assert.equal(r.status, 200, `${args[1]} ${args[2]} should be allowed`); return r.body; };
const denied = async (...args) => assert.equal((await call(...args)).status, 403, `${args[1]} ${args[2]} should be denied`);

const piece = (more) => ({ name: 'Jhumka', kind: 'earring', metal: '22K gold', stones: ['Ruby'], weight: 18.4, price: 168000, widthMm: 24, ratio: 1.6, thumb: new Uint8Array(500), createdAt: new Date(), ...more });
const A = 'tryonShops/someswar-jeweller', B = 'tryonShops/bharti-jewellers';

before(async () => {
  assert.equal((await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await import('../scripts/tryon-seed.mjs');
  for (const shop of [A, B]) {
    await allowed('owner', 'PATCH', `${shop}/pieces/first`, piece());
    await allowed('owner', 'PATCH', `${shop}/images/first`, { data: new Uint8Array(2000) });
  }
});

test('visitors can open each shop, but change nothing', async () => {
  for (const shop of [A, B]) {
    await allowed(null, 'GET', shop);
    assert.equal((await allowed(null, 'GET', `${shop}/pieces`)).documents.length, 1);
    await allowed(null, 'GET', `${shop}/images/first`);
    await denied(null, 'PATCH', shop, { name: 'x' }, ['name']);
    await denied(null, 'PATCH', `${shop}/pieces/new`, piece());
    await denied(null, 'DELETE', `${shop}/pieces/first`);
  }
});

test('nobody but the site owner can see who the customers are', async () => {
  for (const who of [null, SOMESWAR, BHARTI, STRANGER]) {
    await denied(who, 'GET', 'tryonShops');
    await denied(who, 'GET', 'tryonAccess');
  }
  assert.equal((await allowed(ADMIN, 'GET', 'tryonShops')).documents.length, 2);
  await allowed(ADMIN, 'GET', 'tryonAccess');
});

test('a jeweller manages their own shop', async () => {
  for (const [who, shop] of [[SOMESWAR, A], [BHARTI, B]]) {
    await allowed(who, 'GET', shop.replace('tryonShops', 'tryonAccess'));
    await allowed(who, 'PATCH', `${shop}/pieces/mine`, piece());
    await allowed(who, 'PATCH', `${shop}/images/mine`, { data: new Uint8Array(100000) });
    await allowed(who, 'PATCH', `${shop}/pieces/mine`, { price: null }, ['price']);
    await allowed(who, 'DELETE', `${shop}/pieces/mine`);
    await allowed(who, 'DELETE', `${shop}/images/mine`);
    await allowed(who, 'PATCH', shop, { whatsapp: '919811111111' }, ['whatsapp']);
  }
});

test('a jeweller can change nothing in another shop', async () => {
  for (const [who, shop] of [[SOMESWAR, B], [BHARTI, A], [STRANGER, A], [login('someswar@example.com', false), A]]) {
    await denied(who, 'GET', shop.replace('tryonShops', 'tryonAccess'));
    await denied(who, 'PATCH', shop, { name: 'x' }, ['name']);
    await denied(who, 'PATCH', `${shop}/pieces/new`, piece());
    await denied(who, 'PATCH', `${shop}/pieces/first`, { price: 1 }, ['price']);
    await denied(who, 'PATCH', `${shop}/images/first`, { data: new Uint8Array(10) });
    await denied(who, 'DELETE', `${shop}/pieces/first`);
    await denied(who, 'DELETE', `${shop}/images/first`);
  }
});

test('a jeweller cannot give access, open shops or switch theirs on', async () => {
  await denied(SOMESWAR, 'PATCH', 'tryonAccess/bharti-jewellers', { emails: ['someswar@example.com'] });
  await denied(SOMESWAR, 'PATCH', 'tryonAccess/someswar-jeweller', { emails: ['someswar@example.com', 'x@example.com'] });
  await denied(SOMESWAR, 'PATCH', 'tryonShops/new-shop', { name: 'New', whatsapp: '', active: true, createdAt: new Date() });
  await denied(SOMESWAR, 'PATCH', A, { active: false }, ['active']);
});

test('damaged or oversized entries are refused', async () => {
  for (const bad of [{ name: '' }, { kind: 'crown' }, { widthMm: 9000 }, { price: -5 }, { price: 'free' }, { thumb: new Uint8Array(100001) }, { extra: 'x' }]) {
    await denied(SOMESWAR, 'PATCH', `${A}/pieces/bad`, piece(bad));
  }
  await denied(SOMESWAR, 'PATCH', `${A}/images/bad`, { data: new Uint8Array(800001) });
});

test('the site owner adds shops, and a switched-off shop disappears for customers', async () => {
  const shop = { name: 'Third', whatsapp: '', active: true, createdAt: new Date() };
  await denied(ADMIN, 'PATCH', 'tryonShops/manage', shop);
  await denied(ADMIN, 'PATCH', 'tryonShops/Bad_Name', shop);
  await allowed(ADMIN, 'PATCH', 'tryonShops/third', shop);
  await allowed(ADMIN, 'PATCH', 'tryonAccess/third', { emails: ['third@example.com'] });
  await allowed(ADMIN, 'PATCH', B, { active: false }, ['active']);
  await denied(null, 'GET', B);
  await denied(null, 'GET', `${B}/pieces`);
  await denied(null, 'GET', `${B}/images/first`);
  await allowed(BHARTI, 'GET', `${B}/pieces`);
  await denied(BHARTI, 'PATCH', `${B}/pieces/new`, piece());
  await denied(BHARTI, 'PATCH', B, { active: true }, ['active']);
  await allowed(null, 'GET', `${A}/pieces`);
  await allowed(ADMIN, 'PATCH', B, { active: true }, ['active']);
});

test('a shop that does not exist reads as missing', async () => {
  assert.equal((await call(null, 'GET', 'tryonShops/nobody')).status, 404);
});

test('only the site owner creates blog posts, and everyone reads them', async () => {
  for (const who of [null, STRANGER, SOMESWAR, login('adeptashish@gmail.com', false)]) await denied(who, 'PATCH', 'posts/new', { title: 'x' });
  await allowed(ADMIN, 'PATCH', 'posts/new', { title: 'x' });
  await allowed('owner', 'PATCH', 'posts/p', { title: 'x', authorUid: 'someone' });
  await allowed(null, 'GET', 'posts/p');
  await denied(null, 'PATCH', 'posts/p', { title: 'y' }, ['title']);
  await denied(STRANGER, 'DELETE', 'posts/p');
  await allowed(ADMIN, 'DELETE', 'posts/p');
});
