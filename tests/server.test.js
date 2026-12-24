'use strict';
// Starts the real sync server on a temp port with a temp data file and exercises the HTTP API.
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 18900 + Math.floor(Math.random() * 500);
const DATA = path.join(os.tmpdir(), 'peek-test-' + process.pid + '.json');
const B = 'http://127.0.0.1:' + PORT;
const S1 = 'a'.repeat(20), S2 = 'b'.repeat(20);
let proc;

async function call(method, p, user, secret, body) {
  const h = { 'content-type': 'application/json' };
  if (user) { h['x-user'] = user; h['x-secret'] = secret; }
  const r = await fetch(B + p, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
}

test.before(async () => {
  try { fs.unlinkSync(DATA); } catch (e) {}
  proc = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'server.js')], { env: { ...process.env, PORT, HOST: '127.0.0.1', DATA }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(B + '/api/ping'); return; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
  throw new Error('server did not start');
});
test.after(() => { proc.kill(); try { fs.unlinkSync(DATA); } catch (e) {} });

test('ping', async () => assert.deepStrictEqual((await call('GET', '/api/ping')).json, { ok: true }));

test('register: rejects bad username / short secret', async () => {
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'a', secret: S1 })).status, 400);
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'alice', secret: 'short' })).status, 400);
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'bad name!', secret: S1 })).status, 400);
});
test('register: ok, then same name with other secret is refused', async () => {
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'alice', secret: S1, name: 'Alice' })).status, 200);
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'alice', secret: S2 })).status, 403);
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'alice', secret: S1 })).status, 200);
  assert.strictEqual((await call('POST', '/api/register', null, null, { username: 'bob', secret: S2, name: 'Bob' })).status, 200);
});
test('auth: protected routes need a valid user+secret', async () => {
  assert.strictEqual((await call('GET', '/api/docs')).status, 401);
  assert.strictEqual((await call('GET', '/api/docs', 'alice', S2)).status, 401);
  assert.strictEqual((await call('GET', '/api/docs', 'alice', S1)).status, 200);
});
test('secrets are stored hashed, never in plain text', async () => {
  await new Promise((r) => setTimeout(r, 500));
  const raw = fs.readFileSync(DATA, 'utf8');
  assert.ok(!raw.includes(S1) && !raw.includes(S2));
});
test('user lookup', async () => {
  assert.strictEqual((await call('GET', '/api/user?name=bob', 'alice', S1)).json.exists, true);
  assert.strictEqual((await call('GET', '/api/user?name=nobody', 'alice', S1)).json.exists, false);
});

test('share a note: create, duplicate refused, missing id refused', async () => {
  const r = await call('POST', '/api/docs', 'alice', S1, { sid: 'note1', text: 'hello', color: 'blue' });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.json.doc.rev, 1); assert.strictEqual(r.json.doc.owner, 'alice');
  assert.strictEqual((await call('POST', '/api/docs', 'alice', S1, { sid: 'note1', text: 'x' })).status, 409);
  assert.strictEqual((await call('POST', '/api/docs', 'alice', S1, { sid: '!!!' })).status, 400);
});
test('non-members cannot see or push to a note', async () => {
  assert.strictEqual((await call('GET', '/api/docs', 'bob', S2)).json.docs.length, 0);
  assert.strictEqual((await call('POST', '/api/docs/note1/push', 'bob', S2, { base: 'hello', text: 'hacked' })).status, 404);
});
test('add member: unknown user 404, ok, duplicate 409', async () => {
  assert.strictEqual((await call('POST', '/api/docs/note1/add', 'alice', S1, { username: 'ghost' })).status, 404);
  assert.strictEqual((await call('POST', '/api/docs/note1/add', 'alice', S1, { username: 'bob' })).status, 200);
  assert.strictEqual((await call('POST', '/api/docs/note1/add', 'alice', S1, { username: 'bob' })).status, 409);
  assert.strictEqual((await call('GET', '/api/docs', 'bob', S2)).json.docs.length, 1);
});
test('push: fast-forward bumps rev; no change keeps rev', async () => {
  const r = await call('POST', '/api/docs/note1/push', 'alice', S1, { base: 'hello', text: 'hello world' });
  const rev = r.json.doc.rev; assert.strictEqual(r.json.doc.text, 'hello world');
  const same = await call('POST', '/api/docs/note1/push', 'alice', S1, { base: 'hello world', text: 'hello world' });
  assert.strictEqual(same.json.doc.rev, rev);
});
test('push: concurrent edits are merged, nothing lost', async () => {
  await call('POST', '/api/docs/note1/push', 'alice', S1, { base: 'hello world', text: 'ALICE hello world' });
  const r = await call('POST', '/api/docs/note1/push', 'bob', S2, { base: 'hello world', text: 'hello world BOB' });
  assert.strictEqual(r.json.doc.text, 'ALICE hello world BOB');
});
test('push: images are added, never overwritten', async () => {
  await call('POST', '/api/docs/note1/push', 'alice', S1, { base: 'x', text: 'x', images: { i1: 'AAA' } });
  const r = await call('POST', '/api/docs/note1/push', 'alice', S1, { base: 'x', text: 'x', images: { i1: 'ZZZ', i2: 'BBB' } });
  assert.strictEqual(r.json.doc.images.i1, 'AAA'); assert.strictEqual(r.json.doc.images.i2, 'BBB');
});
test('remove: member cannot remove others; owner can', async () => {
  await call('POST', '/api/register', null, null, { username: 'carol', secret: 'c'.repeat(20) });
  await call('POST', '/api/docs/note1/add', 'alice', S1, { username: 'carol' });
  assert.strictEqual((await call('POST', '/api/docs/note1/remove', 'bob', S2, { username: 'carol' })).status, 403);
  assert.strictEqual((await call('POST', '/api/docs/note1/remove', 'alice', S1, { username: 'carol' })).status, 200);
});
test('leave: member leaves; owner leaving deletes the shared doc', async () => {
  assert.strictEqual((await call('POST', '/api/docs/note1/leave', 'bob', S2, {})).json.gone, true);
  assert.strictEqual((await call('GET', '/api/docs', 'bob', S2)).json.docs.length, 0);
  assert.strictEqual((await call('POST', '/api/docs/note1/leave', 'alice', S1, {})).json.gone, true);
  assert.strictEqual((await call('GET', '/api/docs', 'alice', S1)).json.docs.length, 0);
});
test('malformed JSON body -> 400, unknown route -> 404, CORS preflight -> 204', async () => {
  const r = await fetch(B + '/api/docs', { method: 'POST', headers: { 'x-user': 'alice', 'x-secret': S1, 'content-type': 'application/json' }, body: '{bad' });
  assert.strictEqual(r.status, 400);
  assert.strictEqual((await call('GET', '/api/nope', 'alice', S1)).status, 404);
  assert.strictEqual((await fetch(B + '/api/docs', { method: 'OPTIONS' })).status, 204);
});
test('SSE: member receives a live event when a note changes', async () => {
  await call('POST', '/api/docs', 'alice', S1, { sid: 'live1', text: 'a' });
  await call('POST', '/api/docs/live1/add', 'alice', S1, { username: 'bob' });
  const ctl = new AbortController();
  const res = await fetch(B + '/api/events?u=bob&s=' + S2, { signal: ctl.signal });
  const reader = res.body.getReader(); let got = '';
  setTimeout(() => call('POST', '/api/docs/live1/push', 'alice', S1, { base: 'a', text: 'a!' }), 200);
  const dl = Date.now() + 4000;
  while (Date.now() < dl && !got.includes('a!')) { const { value } = await reader.read(); got += new TextDecoder().decode(value); }
  ctl.abort();
  assert.ok(got.includes('event: doc') && got.includes('a!'), got);
});
