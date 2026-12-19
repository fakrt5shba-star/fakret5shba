// الصفحة الرئيسية: صور خفيفة، والاستوديوهات كلها ظاهرة فوق
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const src = tag => tag.match(/src="([^"]+)"/)[1];
const kb = s => fs.statSync(path.join(root, s.split('?')[0])).size / 1024;
const tags = re => [...html.matchAll(re)].map(m => m[1]);
const tiles = tags(/<a class="sp-tile"[\s\S]*?(<img [^>]+>)/g);
const cards = tags(/<a class="studio-card"[\s\S]*?(<img [^>]+>)/g);
const work = tags(/<figure class="pf[\s\S]*?(<img [^>]+>)/g);

test('home: nine studio tiles with small pictures', () => {
  assert.equal(tiles.length, 9);
  tiles.forEach(t => assert.ok(kb(src(t)) <= 15, src(t)));
});
test('home: card and work pictures are light', () => {
  assert.ok(cards.length >= 8 && work.length >= 9);
  cards.forEach(t => assert.ok(kb(src(t)) <= 90, src(t)));
  work.forEach(t => assert.ok(kb(src(t)) <= 140, src(t)));
});
test('home: only the first card loads early, and nothing unused is preloaded', () => {
  assert.match(cards[0], /fetchpriority="high"/);
  cards.slice(1).concat(work).forEach(t => assert.match(t, /loading="lazy"/));
  const pre = html.match(/rel="preload" as="image" href="([^"]+)"/);
  assert.ok(!pre || pre[1] === src(cards[0]));
});
test('home: studios stay first', () => {
  assert.ok(html.indexOf('class="studio-picker"') < html.indexOf('class="studios-grid"'));
});
test('home: the title promises what every studio does, and questions come before follow', () => {
  assert.match(html, /<h1 id="studiosTitle">صمّمها بنفسك\. وشوفها قبل ما تتنفّذ\.<\/h1>/);
  assert.ok(html.indexOf('class="store-section faq-section"') < html.indexOf('class="store-section follow-section"'));
  assert.match(html, /LIMIT = 6;/);
});

// مقاسات الخط من سلّم واحد، وأصغر كلام 12px (اللوجو مستثنى)
test('shared styles: text sizes come from one scale, nothing under 12px', () => {
  const css = fs.readFileSync(path.join(root, 'assets/css/storefront.css'), 'utf8').replace(/\r\n/g, '\n');
  for (const t of ['--fs-xs: 12px', '--fs-sm: 14px', '--fs-md: 16px', '--fs-lg: 20px', '--fs-xl:', '--fs-2xl:']) assert.ok(css.includes(t), t);
  for (const f of ['storefront', 'proof']) {
    const text = fs.readFileSync(path.join(root, `assets/css/${f}.css`), 'utf8');
    const raw = text.split('\n').filter(l => !/\.brand |\.studio-sign|--h\)/.test(l)).join('\n').match(/font-size: ?[\d.]+px/g) || [];
    assert.deepEqual(raw, [], f);
  }
});

test("the header space is reserved before it is drawn, so the page does not jump", () => {
  const css = fs.readFileSync(path.join(root, "assets/css/storefront.css"), "utf8");
  assert.match(css, /#site-header:empty \{ min-height: 108px;/);
  assert.match(css, /#site-header:empty \{ min-height: 96px; \}/);
});
