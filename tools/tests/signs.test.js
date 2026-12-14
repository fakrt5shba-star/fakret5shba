const test = require('node:test');
const assert = require('node:assert/strict');
require('../../assets/js/sign-icons-more.js');   // بيضيف مكتبة الأيقونات الكبيرة على sign-icons.js
const G = require('../../assets/js/signs.js');

const line = (o = {}) => Object.assign({ tpl: 'wc', size: '20x10', plate: 'acrylic-black', ink: 'gold-mirror', mount: 'tape', nail: 'silver', qty: 1 }, o);

test('size prices match the agreed table', () => {
  const p = id => G.lineTotal(line({ size: id })).total;
  assert.equal(p('20x10'), 300); assert.equal(p('30x20'), 550); assert.equal(p('30x40'), 900);
  assert.equal(p('50x60'), 1800); assert.equal(p('100x70'), 0); assert.equal(G.priceForArea(100, 70), 3500);
});
test('nails add 4 x the nail price; colour of plate/ink never changes the price', () => {
  const p = nail => G.lineTotal(line({ mount: 'nails', nail })).total;
  assert.equal(p('silver'), 340); assert.equal(p('silver-tall'), 380); assert.equal(p('gold'), 420); assert.equal(p('black'), 460);
  assert.equal(G.lineTotal(line({ plate: 'acrylic-blue', ink: 'acrylic-white' })).total, 300);
});
test('ink is never the same as the plate', () => {
  for (const m of G.MATERIALS) assert.notEqual(G.resolveInk(m.id, m.id), m.id);
  assert.equal(G.resolveInk('acrylic-black', 'acrylic-black'), 'gold-mirror');
  assert.equal(G.resolveInk('acrylic-white', 'gold-mirror'), 'gold-mirror');
});
test('6 small signs for the price of 5, across mixed designs; other sizes do not count', () => {
  const c = (...ls) => G.cartTotal(ls);
  assert.equal(c(line({ qty: 5 })).discount, 0);
  const six = c(line({ qty: 4 }), line({ tpl: 'toilet', qty: 2 }));
  assert.equal(six.freeCount, 1); assert.equal(six.discount, 300); assert.equal(six.total, 1500);
  assert.equal(c(line({ qty: 12 })).discount, 600);
  assert.equal(c(line({ size: '30x20', qty: 6 })).discount, 0);
});
test('templates all have a mask file and a category', () => {
  const fs = require('node:fs'), path = require('node:path');
  assert.ok(G.TEMPLATES.length >= 40);
  for (const t of G.TEMPLATES) {
    assert.ok(G.CATEGORIES.includes(t.cat), t.id);
    if (t.icon) assert.ok(ICONS.byId(t.icon), t.id + ' icon');
    else assert.ok(fs.existsSync(path.join(__dirname, '../../assets/img/signs', t.id + '.webp')), t.id);
  }
});
const ICONS = require('../../assets/js/sign-icons.js');
test('icon library: 70+ original icons, unique ids, every category listed, valid svg', () => {
  assert.ok(ICONS.ICONS.length >= 70);
  assert.equal(new Set(ICONS.ICONS.map(i => i.id)).size, ICONS.ICONS.length);
  for (const i of ICONS.ICONS) {
    assert.ok(ICONS.CATS.includes(i.cat), i.id);
    const svg = ICONS.svg(i.id);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), i.id);
    assert.equal((svg.match(/<path|<circle|<rect|<g/g) || []).length > 0, true, i.id);
    assert.ok(!/undefined|NaN/.test(svg), i.id);
    assert.ok(ICONS.uri(i.id).startsWith('data:image/svg+xml'), i.id);
  }
  assert.ok(ICONS.search('طفاية').some(i => i.id === 'fire-ext'));
  assert.ok(ICONS.search('camera').some(i => i.id === 'cctv'));
  assert.equal(ICONS.search('', 'أسهم').length, 5);
});
test('emergency category and more templates', () => {
  assert.ok(G.TEMPLATES.length >= 80);
  assert.equal(new Set(G.TEMPLATES.map(t => t.id)).size, G.TEMPLATES.length);
  const em = G.TEMPLATES.filter(t => t.cat === 'لوائح طوارئ').map(t => t.label);
  for (const l of ['طفاية حريق', 'مخرج طوارئ', 'نقطة تجمع', 'إسعافات أولية', 'إنذار حريق']) assert.ok(em.includes(l), l);
  assert.equal(G.CATEGORIES[1], 'لوائح طوارئ');
  assert.ok(G.TEMPLATES.some(t => t.label === 'المكان مراقب بالكاميرات'));
  assert.ok(G.TEMPLATES.some(t => t.label === 'سلة المهملات'));
  assert.ok(G.templateMatch(G.templateById('i-fire-ext'), 'extinguisher'));
  assert.ok(G.templateMatch(G.templateById('i-trash'), 'زبالة'));
  assert.equal(G.twoLines('لا تستخدم المصعد عند الحريق'), 'لا تستخدم المصعد\nعند الحريق');
  assert.equal(G.twoLines('طفاية حريق'), 'طفاية حريق');
});
test('side icons: layout leaves room and text lists them', () => {
  const none = G.artLayout(400, 200), both = G.artLayout(400, 200, { r: 'exit', l: 'arrow-l' });
  assert.equal(none.r, null); assert.ok(Math.abs(none.main.w - 328) < 1e-9);
  assert.ok(both.main.w < none.main.w && both.r.x > both.main.x + both.main.w && both.l.x + both.l.w < both.main.x);
  assert.ok(both.r.x + both.r.w <= 400 * .91 + 1e-9 && both.l.x >= 400 * .09 - 1e-9);
  assert.equal(G.sideIconsText({ tpl: 'wc', iconR: 'exit' }), 'يمين: exit');
  assert.equal(G.sideIconsText({ tpl: 'upload', iconR: 'exit' }), '');
  const cl = G.composedLayout(none.main);
  assert.ok(!cl.stack && cl.icon.x >= none.main.x && cl.text.x + cl.text.w <= cl.icon.x);
  assert.ok(G.composedLayout({ x: 0, y: 0, w: 100, h: 200 }).stack);
  assert.match(G.tplDetail({ tpl: 'i-fire-ext' }), /FIRE EXTINGUISHER/);
  assert.equal(G.tplDetail({ tpl: 'wc' }), '');
});
test('upload minimum side and chunking', () => {
  assert.equal(G.uploadOk(500, 2000), false); assert.equal(G.uploadOk(1200, 800), true);
  assert.deepEqual(G.chunk('abcdef', 4), ['abcd', 'ef']);
});

test('custom size: price follows the table and changes with every cm', () => {
  assert.equal(G.priceForArea(20, 10), 300); assert.equal(G.priceForArea(30, 20), 550);
  assert.equal(G.priceForArea(30, 40), 900); assert.equal(G.priceForArea(50, 60), 1800); assert.equal(G.priceForArea(100, 70), 3500);
  let prev = 0;
  for (let w = 20; w <= 120; w++) { const p = G.priceForArea(w, 30); assert.ok(p >= prev, w); prev = p; }
  assert.ok(G.priceForArea(41, 15) > G.priceForArea(40, 15));
  assert.equal(G.priceForArea(5, 5), 100);
  assert.equal(G.priceForArea(200, 100), 10000);   // الحساب شغال بره الحدود، بس الطلب بيترفض
});
test('custom size limits and line price/promo', () => {
  assert.equal(G.customOk(4, 20), false); assert.equal(G.customOk(60, 50), true); assert.equal(G.customOk(50, 60), true); assert.equal(G.customOk(61, 50), false); assert.equal(G.customOk(60, 51), false); assert.equal(G.customOk(100, 70), false);
  assert.ok(!G.ORDERABLE().some(s => s.id === '100x70'));
  const l = (o) => Object.assign({ tpl: 'wc', size: 'custom', cw: 40, ch: 15, plate: 'acrylic-black', ink: 'gold-mirror', mount: 'tape', nail: 'silver', qty: 1 }, o);
  assert.equal(G.lineTotal(l()).total, G.priceForArea(40, 15));
  assert.equal(G.lineTotal(l({ mount: 'nails', nail: 'gold' })).total, G.priceForArea(40, 15) + 120);
  assert.equal(G.cartTotal([l({ cw: 20, ch: 10, qty: 6 })]).discount, 300);
  assert.equal(G.cartTotal([l({ qty: 6 })]).discount, 0);
});

test('20 fonts: 10 Arabic and 10 English, each with its font file and @font-face', () => {
  const fs = require('node:fs'), path = require('node:path');
  const css = fs.readFileSync(path.join(__dirname, '../../assets/css/sign-fonts.css'), 'utf8');
  assert.equal(G.FONTS.length, 20);
  assert.equal(G.FONTS.filter(f => f.lang === 'ar').length, 10);
  assert.equal(G.FONTS.filter(f => f.lang === 'en').length, 10);
  assert.equal(new Set(G.FONTS.map(f => f.id)).size, 20);
  for (const f of G.FONTS) {
    const fam = f.css.split(',')[0].replace(/'/g, '');
    assert.ok(css.includes(`font-family:'${fam}'`), f.id);
    const sub = f.lang === 'ar' ? 'arabic' : 'latin';
    assert.ok(fs.existsSync(path.join(__dirname, '../../assets/fonts/signs', `${f.id}-${sub}-${f.weight}-normal.woff2`)), f.id);
  }
  assert.equal(G.fontById('nope').id, 'cairo');
});

test('8 materials: gold/silver mirror and 6 acrylic colours', () => {
  assert.deepEqual(G.MATERIALS.map(m => m.id), ['gold-mirror', 'silver-mirror', 'acrylic-black', 'acrylic-white', 'acrylic-red', 'acrylic-blue', 'acrylic-green', 'acrylic-yellow']);
  for (const m of G.MATERIALS) { assert.ok(m.short && m.label && m.css && m.solid, m.id); }
});
test('orientation swaps preset sizes without changing the price; portrait templates exist', () => {
  const s = (size, orient) => G.lineSize({ size, orient });
  assert.deepEqual([s('20x10', 'portrait').w, s('20x10', 'portrait').h], [10, 20]);
  assert.deepEqual([s('30x40', 'landscape').w, s('30x40', 'landscape').h], [40, 30]);
  assert.equal(s('20x10', 'portrait').price, 300);
  assert.equal(G.cartTotal([{ tpl: 'men-icon', size: '20x10', orient: 'portrait', plate: 'acrylic-black', ink: 'gold-mirror', mount: 'tape', qty: 6 }]).discount, 300);
  assert.ok(G.TEMPLATES.filter(t => t.portrait).every(t => t.h > t.w));
});

test('nails: customer can pick 2 or 4; price follows the count, default stays 4', () => {
  const t = o => G.lineTotal(line(Object.assign({ mount: 'nails', nail: 'silver' }, o))).total;
  const base = G.lineTotal(line()).total, unit = G.nailById('silver').unit;
  assert.equal(t({}), base + 4 * unit);
  assert.equal(t({ nailCount: 2 }), base + 2 * unit);
  assert.equal(t({ nailCount: 7 }), base + 4 * unit);
  assert.equal(G.nailSpots({ nailCount: 2 }, 200, 100, 10).length, 2);
  assert.deepEqual(G.nailSpots({ nailCount: 2 }, 200, 100, 10), [[10, 50], [190, 50]]);
  assert.deepEqual(G.nailSpots({ nailCount: 2 }, 100, 200, 10), [[50, 10], [50, 190]]);
  assert.equal(G.nailSpots({}, 200, 100, 10).length, 4);
});

test('clear/white thick plaque: thickness limits (3mm 30x20, 4mm 80x70, 6-10 up to a full sheet)', () => {
  assert.deepEqual(G.CLEAR.thicknesses.map(t => t.mm), [3, 4, 6, 8, 10]);
  assert.equal(G.clearOk(30, 20, 3), true); assert.equal(G.clearOk(20, 30, 3), true);
  assert.equal(G.clearOk(31, 20, 3), false); assert.equal(G.clearOk(30, 21, 3), false);
  assert.equal(G.clearOk(80, 70, 4), true); assert.equal(G.clearOk(70, 80, 4), true); assert.equal(G.clearOk(81, 70, 4), false); assert.equal(G.clearOk(80, 71, 4), false);
  for (const mm of [6, 8, 10]) { assert.equal(G.clearOk(200, 130, mm), true); assert.equal(G.clearOk(201, 100, mm), false); assert.equal(G.clearOk(150, 131, mm), false); }
  assert.equal(G.clearOk(4, 20, 10), false);
  assert.equal(G.CLEAR.companyMm, 6);
});
test('clear plaque price = area x (sheet + gold mirror sheet + cutting + expenses) / sheet area, +20%, no double face', () => {
  const sheet = { 3: 2600, 4: 3000, 6: 5000, 8: 7000, 10: 8000 };
  for (const mm of [3, 4, 6, 8, 10]) {
    const rate = (sheet[mm] + 2000 + 1000 + 500) * 1.2 / (200 * 130);
    assert.ok(Math.abs(G.clearRate(mm) - rate) < 1e-9, mm);
  }
  assert.equal(G.clearPlatePrice(30, 20, 6), 235); assert.equal(G.clearPlatePrice(60, 40, 10), 1275);
  let prev = 0; for (const mm of [3, 4, 6, 8, 10]) { const p = G.clearPlatePrice(30, 20, mm); assert.ok(p > prev); prev = p; }
});
test('clear plaque line: 2 stand-off screws priced from the nail table, lighting in 6/8 mm priced by size (owner table, temporary), no promo', () => {
  const l = o => Object.assign({ kind: 'clear', tpl: 'wc', size: 'custom', cw: 30, ch: 20, mm: 6, cplate: 'clear', ink: 'gold-mirror', nail: 'silver', light: false, qty: 1 }, o);
  const t = G.lineTotal(l());
  assert.equal(t.base, 235); assert.equal(t.nails, 20); assert.equal(t.total, 255); assert.equal(t.quote, false);
  assert.equal(G.lineTotal(l({ nail: 'gold' })).total, 235 + 60);
  const lit = G.lineTotal(l({ light: true, lightColor: 'rgb' }));
  assert.equal(lit.quote, false); assert.deepEqual(lit.pending, []); assert.equal(lit.total, 1200);
  assert.equal(G.lineTotal(l({ light: true, qty: 2 })).total, 2 * 1200);
  assert.equal(G.lineTotal(l({ light: true, mm: 8 })).total, 1500);
  assert.equal(G.lineTotal(l({ light: true, cw: 60, ch: 40 })).total, 2000); assert.equal(G.lineTotal(l({ light: true, cw: 100, ch: 70 })).total, 4200);
  assert.equal(G.lineTotal(l({ light: true, mm: 8, cw: 60, ch: 40 })).total, 2300); assert.equal(G.lineTotal(l({ light: true, mm: 8, cw: 100, ch: 70 })).total, 6500);
  assert.equal(G.lineTotal(l({ light: true, nail: 'gold' })).total, 1200 + 40);
  assert.equal(G.lineTotal(l({ light: true, cw: 20, ch: 10 })).total, 1200);
  // السعر بيزيد مع المقاس، والإضاءة في 6 و8 ملي بس
  const p6 = [[30, 20], [60, 40], [100, 70]].map(([a, b]) => G.lineTotal(l({ light: true, cw: a, ch: b })).total);
  const p8 = [[30, 20], [60, 40], [100, 70]].map(([a, b]) => G.lineTotal(l({ light: true, mm: 8, cw: a, ch: b })).total);
  assert.ok(p6[0] < p6[1] && p6[1] < p6[2] && p8[0] < p8[1] && p8[1] < p8[2]);
  for (let i = 0; i < 3; i++) assert.ok(p8[i] > p6[i]);
  assert.equal(G.lightPrice({ cw: 30, ch: 20, mm: 10 }), null); assert.equal(G.lightPrice({ cw: 30, ch: 20, mm: 3 }), null);
  console.log('lit 6mm', p6, 'lit 8mm', p8);
  assert.equal(G.lineTotal(l({ cw: 40, mm: 3 })).total, 0);
  assert.equal(G.lineOk(l({ cw: 40, mm: 3 })), false); assert.equal(G.lineOk(l()), true);
  const c = G.cartTotal([l({ cw: 20, ch: 10, qty: 6 })]);
  assert.equal(c.discount, 0); assert.equal(c.hasQuote, false);
  assert.equal(G.cartTotal([l({ light: true })]).hasQuote, false);
  assert.equal(G.clearInk('acrylic-red'), 'gold-mirror'); assert.equal(G.clearInk('silver-mirror'), 'silver-mirror');
  assert.ok(G.LIGHTS.some(x => x.rgb));
  assert.match(G.lightText(l({ light: true, lightColor: 'blue' })), /12 فولت/);
});

test('150 guidance signs with different text, grouped by place, door pairs both ways', () => {
  assert.ok(new Set(G.TEMPLATES.map(t => t.label)).size >= 150);
  for (const c of ['أبواب', 'مكاتب', 'عيادات', 'مطاعم وكافيهات', 'محلات ومولات', 'استوديوهات', 'مدارس وحضانات', 'فنادق وجيم', 'مصانع وورش', 'عمارات'])
    assert.ok(G.TEMPLATES.filter(t => t.cat === c).length >= 3, c);
  const pairs = G.TEMPLATES.filter(t => t.pair);
  assert.ok(pairs.length >= 4);
  for (const t of pairs) assert.equal(G.templateById(t.pair).pair, t.id, t.id);
  assert.equal(G.templateById('i-push').pair, 'i-pull');
  assert.ok(G.templateMatch(G.templateById('i-cafe'), 'قهوة'));
  assert.ok(G.templateMatch(G.templateById('i-gym'), 'gym'));
});
test('about 50 more guidance signs: 195+ distinct texts, new places, real icons', () => {
  assert.ok(new Set(G.TEMPLATES.map(t => t.label)).size >= 195);
  for (const c of ['تجميل وسبا', 'بنوك ومصالح']) { assert.ok(G.CATEGORIES.includes(c), c); assert.ok(G.TEMPLATES.filter(t => t.cat === c).length >= 5, c); }
  assert.equal(G.CATEGORIES[1], 'لوائح طوارئ'); assert.equal(G.CATEGORIES[G.CATEGORIES.length - 1], 'أرقام');
  for (const t of G.TEMPLATES) { assert.ok(G.CATEGORIES.includes(t.cat), t.id); if (t.icon) assert.ok(ICONS.byId(t.icon), t.id); }
  assert.ok(G.templateMatch(G.templateById('i-take-number'), 'طابور'));
  assert.ok(G.templateMatch(G.templateById('i-barber'), 'حلاق'));
});
test('big icon library: phone, WhatsApp, location and more, with license noted', () => {
  assert.ok(ICONS.ICONS.length >= 300);
  for (const [q, id] of [['واتساب', 'm-whatsapp'], ['لوكيشن', 'm-location'], ['تليفون', 'm-phone'], ['ايميل', 'm-email'], ['قهوة', 'm-coffee']])
    assert.ok(ICONS.search(q).some(i => i.id === id), q);
  for (const c of ['تواصل', 'أكل وشرب', 'صحة']) assert.ok(ICONS.CATS.includes(c), c);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../assets/js/sign-icons-more.js'), 'utf8');
  assert.ok(/Apache 2\.0/.test(src) && /Pictogrammers/.test(src));
  assert.equal(G.sideIconsText({ tpl: 'wc', iconR: 'm-whatsapp' }, id => ICONS.byId(id).label), 'يمين: واتساب');
});
