// SEO: خريطة المنتجات، robots.txt، وكل صفحة عامة ليها عنوان ووصف وcanonical وJSON-LD سليم
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const { sitemapXml } = require('../../api/sitemap-products.js');

test('product sitemap: one url per product, skips empty and duplicate ids, escapes', () => {
  const xml = sitemapXml([{ id: 'a1', name: 'لوحة' }, { id: 'a1', name: 'مكرر' }, { id: '', name: 'x' }, { id: 'b&2', name: 'نيون' }, { id: 'c3', name: '' }]);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, ['https://fakret5shba.com/product?id=a1', 'https://fakret5shba.com/product?id=b%262']);
  assert.match(xml, /^<\?xml/);
});

test('robots.txt lists both sitemaps and blocks only admin', () => {
  const r = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  assert.match(r, /Sitemap: https:\/\/fakret5shba\.com\/sitemap\.xml/);
  assert.match(r, /Sitemap: https:\/\/fakret5shba\.com\/sitemap-products\.xml/);
  assert.deepEqual(r.match(/^Disallow:.*$/gm), ['Disallow: /admin']);
});

test('every page in sitemap.xml has title, description, canonical, og tags and valid JSON-LD', () => {
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const pages = [...sm.matchAll(/<loc>https:\/\/fakret5shba\.com\/([^<]*)<\/loc>/g)].map(m => m[1] || 'index');
  const titles = new Set();
  for (const p of pages) {
    const file = path.join(ROOT, p + '.html');
    if (!fs.existsSync(file)) continue;
    const head = fs.readFileSync(file, 'utf8').split('</head>')[0];
    const title = (head.match(/<title>(.*?)<\/title>/) || [])[1];
    assert.ok(title && title.length >= 15, p + ' title');
    assert.ok(!titles.has(title), p + ' duplicate title'); titles.add(title);
    const desc = (head.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    assert.ok(desc && desc.length >= 50, p + ' description');
    assert.match(head, /<link rel="canonical" href="https:\/\/fakret5shba\.com\//, p + ' canonical');
    for (const k of ['og:title', 'og:description', 'og:url', 'og:image']) assert.match(head, new RegExp(`property="${k}"`), `${p} ${k}`);
    for (const m of head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  }
});

test('llms.txt exists and names the business and site', () => {
  const t = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
  assert.match(t, /^# فكرة خشبة/);
  assert.match(t, /https:\/\/fakret5shba\.com/);
});
