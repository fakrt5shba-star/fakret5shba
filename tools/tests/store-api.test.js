const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../../api/store.js');
const fakeRes = () => ({ statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b || ''; } });

test('products come from Firebase once and are cached at the edge', async () => {
  const orig = global.fetch; const calls = [];
  global.fetch = async (url) => { calls.push(String(url)); return { ok: true, text: async () => '{"products":[{"id":1}]}' }; };
  try {
    const res = fakeRes(); await handler({ method: 'GET' }, res);
    assert.equal(res.statusCode, 200);
    assert.match(calls[0], /\/storeData\.json$/);
    assert.match(res.headers['Cache-Control'], /s-maxage=60/);
    assert.match(res.headers['Cache-Control'], /stale-while-revalidate/);
    assert.deepEqual(JSON.parse(res.body), { products: [{ id: 1 }] });
  } finally { global.fetch = orig; }
});
test('Firebase down → 502 and nothing cached', async () => {
  const orig = global.fetch;
  global.fetch = async () => ({ ok: false, status: 503, text: async () => '' });
  try {
    const res = fakeRes(); await handler({ method: 'GET' }, res);
    assert.equal(res.statusCode, 502); assert.equal(res.headers['Cache-Control'], 'no-store');
  } finally { global.fetch = orig; }
});
