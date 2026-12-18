const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../../assets/js/wall.js');

// صورة RGBA بلون خلفية أبيض وأشكال ملونة
const img = (w, h, paint) => {
    const d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = paint(x, y) || [255, 255, 255], i = (y * w + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    return d;
};

test('price: the word "Claude" 100×50 cm, 2.5 mm, double-face, gold inlay = 1730', () => {
    const p = W.price({ wCm: 100, hCm: 50, mm: 2.5, inlay: true });
    assert.equal(p.quote, false);
    assert.equal(p.area, 0.5);
    assert.equal(p.base, 865);      // 0.5 × (2000 + 2500) / 2.6
    assert.equal(p.inlay, 577);     // 0.5 × (2000 + 1000) / 2.6
    assert.equal(p.unit, 1730);     // (865.4 + 576.9) × 1.2 = 1730.8 → أقرب 10
    assert.equal(W.price({ wCm: 100, hCm: 50, mm: 2.5 }).unit, 1040);   // من غير تطعيم: 865.4 × 1.2
});

test('price per thickness follows sheet price + 2500 over 2.6 m², +20%, × qty', () => {
    const per = { 2.5: 1731, 3: 1962, 4: 2115, 6: 2885, 8: 3654, 10: 4038 };
    for (const [mm, v] of Object.entries(per)) assert.equal(W.price({ wCm: 100, hCm: 100, mm: Number(mm) }).perM2, v);
    assert.equal(W.price({ wCm: 200, hCm: 130, mm: 10 }).unit, 12600);   // لوح كامل 10 ملي: 10500 × 1.2
    assert.equal(W.price({ wCm: 100, hCm: 50, mm: 2.5, qty: 3 }).total, 3120);
});

test('2 mm (no sheet price yet) and illuminated letters are priced by the workshop', () => {
    assert.equal(W.price({ wCm: 100, hCm: 50, mm: 2 }).quote, true);
    assert.equal(W.price({ wCm: 100, hCm: 50, mm: 4, lit: true }).quote, true);
    assert.equal(W.price({ wCm: 0, hCm: 50, mm: 4 }).total, 0);
});

test('options: thickness 2–10 mm, 8 acrylic colours, 20 fonts, size and wall clamps', () => {
    assert.deepEqual(W.THICKNESS, [2, 2.5, 3, 4, 6, 8, 10]);
    assert.equal(W.mm('7'), W.DEFAULT_MM); assert.equal(W.mm('2.5'), 2.5);
    assert.equal(W.MATERIALS.length, 8);
    assert.equal(W.FONTS.length, 20);
    assert.equal(W.FONTS.filter(f => f.lang === 'ar').length, 10);
    assert.equal(W.clampWidth(1), W.SIZE.min); assert.equal(W.clampWidth(5000), W.SIZE.max);
    assert.equal(W.clampWall('abc'), W.WALL.def);
    assert.deepEqual(W.cleanLines(' a \n\n b \n c \n d '), ['a', 'b', 'c']);
    assert.equal(W.pxPerCm(1500, 3), 5);
});

test('lit acrylic always sits on two rails across each line', () => {
    const r = W.railsFor({ x: 100, y: 50, w: 400, h: 100 });
    assert.equal(r.length, 2);
    assert.ok(r[0].y < 100 && r[1].y > 100, 'one rail in the top half, one in the bottom half');
    assert.ok(r.every(x => x.x < 100 && x.x + x.w > 500), 'rails run past both ends of the letters');
    assert.ok(r.every(x => x.h >= W.RAIL.minThick));
});

test('trace: a square gives one closed loop with the right area; a ring gives an outer loop and a hole', () => {
    const w = 20, h = 20, sq = new Uint8Array(w * h);
    for (let y = 5; y < 15; y++) for (let x = 4; x < 12; x++) sq[y * w + x] = 1;
    const loops = W.trace(sq, w, h);
    assert.equal(loops.length, 1);
    assert.equal(Math.abs(W.area(loops[0])), 80);
    assert.equal(W.simplify(loops[0], 0.5).length, 4);
    const ring = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - 10, y - 10); ring[y * w + x] = r < 8 && r > 4 ? 1 : 0; }
    const rl = W.trace(ring, w, h);
    assert.equal(rl.length, 2);
    assert.ok(Math.sign(W.area(rl[0])) !== Math.sign(W.area(rl[1])), 'hole runs the other way');
    // قفل الفتحة: الحلقة تبقى دايرة مليانة
    assert.equal(W.trace(W.fillHoles(ring, w, h), w, h).length, 1);
});

test('vectorize: a red circle with a blue bar becomes 2 colour layers and one cut line with a margin', () => {
    const w = 160, h = 120;
    const data = img(w, h, (x, y) => {
        if (x > 60 && x < 100 && y > 52 && y < 68) return [20, 60, 220];
        if (Math.hypot(x - 80, y - 60) < 40) return [220, 30, 30];
        return null;
    });
    const v = W.vectorize(data, w, h, { colors: 4 });
    assert.ok(v);
    assert.equal(v.layers.length, 2);
    assert.ok(/^#d|^#e|^#c/.test(v.layers[0].hex), 'biggest layer is the red: ' + v.layers[0].hex);
    assert.ok(v.cut.d.startsWith('M') && v.cut.d.endsWith('Z'));
    assert.ok(v.box.w > 80 && v.box.w < 80 + v.marginPx * 2 + 4, 'cut box = circle + margin: ' + v.box.w);
    const svg = W.toSvg(v, 30);
    assert.ok(svg.includes('id="cut"') && svg.includes('width="30cm"'));
});

test('vectorize: separate parts (icon + words) are each cut on their own; a wide margin joins them; blank image gives nothing', () => {
    const w = 200, h = 80;
    const data = img(w, h, (x, y) => (y > 20 && y < 60 && ((x > 20 && x < 80) || (x > 120 && x < 180))) ? [0, 0, 0] : null);
    const v = W.vectorize(data, w, h, { marginPx: 4 });
    assert.equal(v.cut.pieces, 2);
    assert.equal(W.vectorize(data, w, h, { marginPx: 22 }).cut.pieces, 1);
    assert.equal(W.vectorize(img(50, 50, () => null), 50, 50), null);
});

test('motivational phrases: ready examples in Arabic and English', () => {
    assert.ok(W.PHRASES.length >= 8);
    assert.ok(W.PHRASES.includes('Successful'));
    assert.ok(W.PHRASES.some(p => /[؀-ۿ]/.test(p)), 'has Arabic');
    assert.ok(W.PHRASES.every(p => p.split('\n').length <= W.MAX_LINES));
});

test('line colours: one colour per line only when multi is on; unknown ids fall back', () => {
    const ids = W.MATERIALS.map(m => m.id);
    const other = ids.find(i => i !== W.DEFAULT_COLOR);
    assert.deepEqual(W.lineColors(2, W.DEFAULT_COLOR, [other, W.DEFAULT_COLOR], false), [W.DEFAULT_COLOR, W.DEFAULT_COLOR]);
    assert.deepEqual(W.lineColors(2, W.DEFAULT_COLOR, [other, W.DEFAULT_COLOR], true), [other, W.DEFAULT_COLOR]);
    assert.equal(W.lineColors(3, W.DEFAULT_COLOR, [other], true)[2], W.DEFAULT_COLOR);
    assert.equal(W.isMultiColor([other, other]), false);
    assert.equal(W.isMultiColor([other, W.DEFAULT_COLOR]), true);
});

test('price: several colours in one piece is a quote, not a number', () => {
    const p = W.price({ wCm: 100, hCm: 50, mm: 3, multi: true });
    assert.equal(p.quote, true);
    assert.equal(p.reason, 'multi');
});
