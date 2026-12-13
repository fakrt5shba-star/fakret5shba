// المحوّل اللي بيشغّل دوال Vercel (api/*.js) على Cloudflare Pages Functions زي ما هي،
// ومعاه كاش على حافة Cloudflare بيحترم s-maxage و stale-while-revalidate و stale-if-error
const test = require('node:test');
const assert = require('node:assert/strict');

let A;
test.before(async () => { A = await import('../../cf/adapter.mjs'); });

function fakeCache() {
  const m = new Map();
  return {
    m,
    async match(req) { const r = m.get(req.url); return r ? r.clone() : undefined; },
    async put(req, res) { m.set(req.url, res.clone()); }
  };
}
function ctx(url, init = {}, extra = {}) {
  const waits = [];
  return {
    waits,
    request: new Request(url, init),
    env: extra.env || {},
    waitUntil: p => waits.push(p),
    next: async () => new Response('STATIC', { status: 200 })
  };
}

test('request: method, query and JSON body reach the Vercel-style handler', async () => {
  let seen;
  const h = A.vercel((req, res) => { seen = req; res.status(201).json({ ok: true }); }, { cache: null });
  const r = await h(ctx('https://x.test/api/notify-order?a=1&b=two', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: 'FK-ABC123' }) }));
  assert.equal(seen.method, 'POST');
  assert.deepEqual(seen.query, { a: '1', b: 'two' });
  assert.deepEqual(seen.body, { ref: 'FK-ABC123' });
  assert.equal(seen.headers['content-type'], 'application/json');
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { ok: true });
});

test('response: setHeader/end, send(Buffer), statusCode and redirect', async () => {
  const a = await A.vercel((req, res) => { res.statusCode = 405; res.setHeader('Cache-Control', 'no-store'); res.end('nope'); }, { cache: null })(ctx('https://x.test/a'));
  assert.equal(a.status, 405); assert.equal(a.headers.get('cache-control'), 'no-store'); assert.equal(await a.text(), 'nope');
  const b = await A.vercel((req, res) => { res.setHeader('Content-Type', 'image/png'); res.status(200).send(Buffer.from([1, 2, 3])); }, { cache: null })(ctx('https://x.test/b'));
  assert.deepEqual([...new Uint8Array(await b.arrayBuffer())], [1, 2, 3]);
  const c = await A.vercel((req, res) => res.redirect(302, 'https://img.test/p.jpg'), { cache: null })(ctx('https://x.test/c'));
  assert.equal(c.status, 302); assert.equal(c.headers.get('location'), 'https://img.test/p.jpg');
});

test('edge cache: s-maxage is served from the cache without running the handler', async () => {
  const cache = fakeCache(); let runs = 0; let now = 1000000;
  const h = A.vercel((req, res) => { runs++; res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400'); res.end('v' + runs); }, { cache, now: () => now });
  const r1 = await h(ctx('https://x.test/api/store'));
  assert.equal(await r1.text(), 'v1'); assert.equal(r1.headers.get('x-fk-cache'), 'MISS');
  now += 30 * 1000;
  const r2 = await h(ctx('https://x.test/api/store'));
  assert.equal(await r2.text(), 'v1'); assert.equal(r2.headers.get('x-fk-cache'), 'HIT'); assert.equal(runs, 1);
  // الكاش الداخلي مايتسربش للمتصفح
  assert.equal(r2.headers.get('x-fk-cached-at'), null);
  assert.equal(r2.headers.get('cache-control'), 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
});

test('edge cache: after s-maxage the old copy is served and refreshed in the background', async () => {
  const cache = fakeCache(); let runs = 0; let now = 1000000;
  const h = A.vercel((req, res) => { runs++; res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=86400'); res.end('v' + runs); }, { cache, now: () => now });
  await h(ctx('https://x.test/api/store'));
  now += 120 * 1000;
  const c = ctx('https://x.test/api/store');
  const r = await h(c);
  assert.equal(await r.text(), 'v1'); assert.equal(r.headers.get('x-fk-cache'), 'STALE');
  await Promise.all(c.waits);
  assert.equal(runs, 2);
  const r3 = await h(ctx('https://x.test/api/store'));
  assert.equal(await r3.text(), 'v2'); assert.equal(r3.headers.get('x-fk-cache'), 'HIT');
});

test('edge cache: an error never replaces a good copy', async () => {
  const cache = fakeCache(); let fail = false; let now = 1000000;
  const h = A.vercel((req, res) => {
    if (fail) { res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); return res.end('down'); }
    res.setHeader('Cache-Control', 's-maxage=60, stale-if-error=86400'); res.end('good');
  }, { cache, now: () => now });
  await h(ctx('https://x.test/api/store'));
  fail = true; now += 120 * 1000;
  const c = ctx('https://x.test/api/store');
  const r = await h(c); await Promise.all(c.waits);
  assert.equal(await r.text(), 'good');
  const again = await h(ctx('https://x.test/api/store'));
  assert.equal(await again.text(), 'good');
});

test('edge cache: no s-maxage, POST, or a thrown error are never cached', async () => {
  const cache = fakeCache();
  await A.vercel((req, res) => { res.setHeader('Cache-Control', 'no-store'); res.end('x'); }, { cache })(ctx('https://x.test/a'));
  await A.vercel((req, res) => { res.setHeader('Cache-Control', 's-maxage=60'); res.end('x'); }, { cache })(ctx('https://x.test/b', { method: 'POST', body: '{}' }));
  assert.equal(cache.m.size, 0);
  const r = await A.vercel(() => { throw new Error('boom'); }, { cache })(ctx('https://x.test/c'));
  assert.equal(r.status, 500); assert.equal(cache.m.size, 0);
});

test('env vars reach process.env for the old handlers', async () => {
  let got;
  await A.vercel((req, res) => { got = process.env.CALLMEBOT_PHONE; res.end(''); }, { cache: null })(ctx('https://x.test/a', {}, { env: { CALLMEBOT_PHONE: '+20100' } }));
  assert.equal(got, '+20100');
});

test('social bots get the product preview, people get the normal page', async () => {
  assert.equal(A.isSocialBot('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'), true);
  assert.equal(A.isSocialBot('WhatsApp/2.23.20.0'), true);
  assert.equal(A.isSocialBot('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'), false);
});

test('vercel.json headers become a Cloudflare _headers file', () => {
  const out = A.headersFile([
    { source: '/media/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, immutable' }] },
    { source: '/assets/(css|js)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=300' }] }
  ]);
  assert.equal(out, '/media/*\n  Cache-Control: public, max-age=2592000, immutable\n/assets/css/*\n  Cache-Control: public, max-age=300\n/assets/js/*\n  Cache-Control: public, max-age=300\n');
});

test('the bot list is the same one vercel.json uses, so both hosts behave the same', () => {
  const v = require('../../vercel.json');
  const rule = v.rewrites.find(r => r.destination === '/api/product-og');
  const pattern = rule.has.find(h => h.key === 'user-agent').value;
  const names = s => s.match(/\(([^)]+)\)/)[1].split('|').sort();
  assert.deepEqual(names(pattern), names(A.SOCIAL_BOT.source));
});

test('the Cloudflare build ships only public files, a 404 page and the function routes', () => {
  const { execFileSync } = require('node:child_process');
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.resolve(__dirname, '../..');
  execFileSync(process.execPath, [path.join(root, 'cf/build.mjs')]);
  const dist = path.join(root, 'dist');
  for (const f of ['index.html', 'lightbox.html', 'm.html', '404.html', 'product.html', '_headers', '_routes.json', 'media', 'assets']) assert.ok(fs.existsSync(path.join(dist, f)), f);
  for (const f of ['api', 'tools', 'functions', 'cf', 'database.rules.json', 'wrangler.toml', 'vercel.json', '.git']) assert.ok(!fs.existsSync(path.join(dist, f)), f);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dist, '_routes.json'))).include, ['/api/*', '/product', '/meta-catalog.csv', '/sitemap-products.xml']);
  assert.equal(fs.readFileSync(path.join(dist, 'product.html'), 'utf8'), fs.readFileSync(path.join(root, 'product-page.html'), 'utf8'));
});
