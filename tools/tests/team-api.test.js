const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const handler = require('../../api/team.js');

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = { client_email: 'svc@fekra.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };

function call(body, headers = {}) {
  return new Promise(resolve => {
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: JSON.parse(s) }); } };
    handler({ method: 'POST', headers, body }, res);
  });
}
function mockFetch(db, { owner = 'OWNER1', ownerToken = 'x'.repeat(40) } = {}) {
  const calls = [];
  global.fetch = async (url, opts = {}) => {
    calls.push([url, opts.method || 'GET']);
    const ok = (j, s = 200) => ({ ok: s < 300, status: s, json: async () => j });
    if (url.startsWith('https://oauth2.googleapis.com/token')) return ok({ access_token: 'AT', expires_in: 3600 });
    if (url.includes('accounts:lookup')) return JSON.parse(opts.body).idToken === ownerToken ? ok({ users: [{ localId: owner }] }) : ok({ error: {} }, 400);
    if (url.includes('/accounts:update')) return ok({ localId: JSON.parse(opts.body).localId });
    if (url.includes('/accounts') && opts.method === 'POST') { const b = JSON.parse(opts.body); if (b.email === 'taken@fakret5shba.com') return ok({ error: { message: 'EMAIL_EXISTS' } }, 400); calls.created = b; return ok({ localId: 'NEWUID123' }); }
    const m = /\.app\/(.+)\.json\?(access_token|auth)=/.exec(url);
    if (m) {
      const path = m[1];
      if (m[2] === 'auth') return ok(path === 'admins/' + owner ? true : null);
      if (!opts.method || opts.method === 'GET') return ok(path.split('/').reduce((o, k) => (o ? o[k] : null), db) ?? null);
      const v = JSON.parse(opts.body), ks = path.split('/'); let o = db; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; });
      const last = ks[ks.length - 1]; o[last] = opts.method === 'PATCH' ? Object.assign(o[last] || {}, v) : v;
      return ok(v);
    }
    throw new Error('unexpected ' + url);
  };
  return calls;
}

test('not configured without the service account', async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  assert.equal((await call({ action: 'join', code: 'A'.repeat(24) })).body.error, 'not-configured');
});
test('JWT is RS256 and verifies with the public key', async () => {
  const jwt = await handler._test.signJwt(SA, { a: 1 });
  const [h, p, s] = jwt.split('.');
  assert.equal(JSON.parse(Buffer.from(h, 'base64url')).alg, 'RS256');
  assert.ok(crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), publicKey, Buffer.from(s, 'base64url')));
});
test('invite: only the owner; creates the member and a one-time link; join works once', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(SA); handler._test.reset();
  const db = {}; mockFetch(db);
  assert.equal((await call({ action: 'invite', name: 'محمود' })).status, 401);
  assert.equal((await call({ action: 'invite', name: 'محمود' }, { authorization: 'Bearer ' + 'y'.repeat(40) })).status, 401);
  const r = await call({ action: 'invite', name: 'محمود' }, { authorization: 'Bearer ' + 'x'.repeat(40) });
  assert.equal(r.status, 200); assert.equal(r.body.uid, 'NEWUID123');
  assert.deepEqual([db.team.NEWUID123.name, db.team.NEWUID123.active], ['محمود', true]);
  const code = /join=([A-Za-z0-9]{24})$/.exec(r.body.link)[1];
  assert.ok(db.teamInvites[code].exp > Date.now());
  const j = await call({ action: 'join', code });
  assert.equal(j.status, 200); assert.equal(j.body.name, 'محمود');
  const payload = JSON.parse(Buffer.from(j.body.token.split('.')[1], 'base64url'));
  assert.equal(payload.uid, 'NEWUID123'); assert.match(payload.aud, /identitytoolkit/);
  assert.equal((await call({ action: 'join', code })).status, 410);
});
test('join refuses expired links and closed accounts; bad codes rejected', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(SA); handler._test.reset();
  const db = { team: { U1: { name: 'a', active: false }, U2: { name: 'b', active: true } }, teamInvites: { ['A'.repeat(24)]: { uid: 'U1', exp: Date.now() + 1e6 }, ['B'.repeat(24)]: { uid: 'U2', exp: Date.now() - 1 } } };
  mockFetch(db);
  assert.equal((await call({ action: 'join', code: 'A'.repeat(24) })).status, 403);
  assert.equal((await call({ action: 'join', code: 'B'.repeat(24) })).status, 410);
  assert.equal((await call({ action: 'join', code: '../x' })).status, 400);
});
test('re-invite an existing member reopens the account', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(SA); handler._test.reset();
  const db = { team: { U9ABCDEF: { name: 'c', active: false } } }; mockFetch(db);
  const r = await call({ action: 'invite', uid: 'U9ABCDEF' }, { authorization: 'Bearer ' + 'x'.repeat(40) });
  assert.equal(r.status, 200); assert.equal(db.team.U9ABCDEF.active, true);
  assert.equal((await call({ action: 'invite', uid: 'NOPE99' }, { authorization: 'Bearer ' + 'x'.repeat(40) })).status, 404);
});

test('create: permanent username/password account by the owner only', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(SA); handler._test.reset();
  const db = {}; const calls = mockFetch(db); const H = { authorization: 'Bearer ' + 'x'.repeat(40) };
  assert.equal((await call({ action: 'create', name: 'عمر', username: 'omar', password: 'omar1234' })).status, 401);
  assert.equal((await call({ action: 'create', name: 'عمر', username: 'omar', password: '123' }, H)).body.error, 'weak-password');
  assert.equal((await call({ action: 'create', name: 'عمر', username: 'Omar Ali', password: 'omar1234' }, H)).body.error, 'bad-username');
  assert.equal((await call({ action: 'create', name: 'عمر', username: 'taken', password: 'omar1234' }, H)).status, 409);
  const r = await call({ action: 'create', name: 'عمر', username: 'omar', password: 'omar1234' }, H);
  assert.equal(r.status, 200);
  assert.deepEqual(calls.created, { email: 'omar@fakret5shba.com', password: 'omar1234', displayName: 'عمر' });
  assert.deepEqual([db.team.NEWUID123.name, db.team.NEWUID123.username, db.team.NEWUID123.active], ['عمر', 'omar', true]);
  assert.equal((await call({ action: 'password', uid: 'NEWUID123', password: 'new12345' }, H)).status, 200);
  assert.equal((await call({ action: 'password', uid: 'NOPE9999', password: 'new12345' }, H)).status, 404);
});

test('delete: owner only; removes the login and the team entry', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(SA); handler._test.reset();
  const db = { team: { MEMBER77: { name: 'سيد', active: true } } }; const calls = mockFetch(db); const H = { authorization: 'Bearer ' + 'x'.repeat(40) };
  const realFetch = global.fetch;
  global.fetch = async (url, opts = {}) => {
    if (url.includes('/accounts:delete')) { calls.push([url, 'AUTH-DELETE', JSON.parse(opts.body).localId]); return { ok: true, status: 200, json: async () => ({}) }; }
    if (opts.method === 'DELETE') { const m = /\.app\/(.+)\.json\?/.exec(url); const ks = m[1].split('/'); let o = db; ks.slice(0, -1).forEach(k => { o = o[k]; }); delete o[ks[ks.length - 1]]; return { ok: true, status: 200, json: async () => null }; }
    return realFetch(url, opts);
  };
  assert.equal((await call({ action: 'delete', uid: 'MEMBER77' })).status, 401);
  assert.equal((await call({ action: 'delete', uid: 'OWNER1' }, H)).body.error, 'self');
  assert.equal((await call({ action: 'delete', uid: 'NOPE9999' }, H)).status, 404);
  const r = await call({ action: 'delete', uid: 'MEMBER77' }, H);
  assert.equal(r.status, 200);
  assert.ok(calls.some(c => c[1] === 'AUTH-DELETE' && c[2] === 'MEMBER77'));
  assert.equal(db.team.MEMBER77, undefined);
});
