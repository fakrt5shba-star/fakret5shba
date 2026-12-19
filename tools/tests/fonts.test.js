// خط الموقع من عندنا: الصفحة ماتستناش موقع تاني عشان تظهر الكلام
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html') && !['admin.html', 'm.html'].includes(f));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('customer pages use the local Cairo font', () => {
  const withFont = pages.filter(f => /site\.css|storefront\.css/.test(read(f)));
  assert.ok(withFont.length >= 20);
  for (const f of withFont) {
    assert.doesNotMatch(read(f), /fonts\.googleapis\.com/, f);
    assert.match(read(f), /\/assets\/css\/fonts\.css/, f);
    assert.match(read(f), /rel="preload" href="\/assets\/fonts\/site\/cairo-arabic\.woff2" as="font" type="font\/woff2" crossorigin/, f);
  }
  const css = read('assets/css/fonts.css');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) assert.equal(fs.readFileSync(path.join(root, m[1])).toString('latin1', 0, 4), 'wOF2');
  assert.match(css, /font-weight: 200 1000;[\s\S]*font-display: swap;/);
});
test('home: the icon font does not hold the page back, and stays for the cart', () => {
  assert.match(read('index.html'), /font-awesome[^>]*media="print" onload="this\.media='all'"/);
  assert.match(read('index.html'), /<noscript><link[^>]*font-awesome/);
});
