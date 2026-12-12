// استوديو النيون: الخطوط والألوان والخلفيات والتسعير، وحساب طول خرطوم النيون من شكل الكلام
// (UMD: window.FK_NEON في المتصفح، و module.exports في الاختبارات)
(function (root, factory) {
    const N = factory();
    if (typeof module === 'object' && module.exports) module.exports = N;
    else root.FK_NEON = N;
})(typeof self !== 'undefined' ? self : this, function () {
    const N = {};

    // ---------- الأسعار (عدّلها من هنا) ----------
    // السعر = التكلفة × N.COST.markup (ربح صاحب الشغل + الموقع + الإعلانات + الهالك)
    // التكلفة = الأكبر بين:
    //   (1) الخامات: النيون متقفل لأقرب متر كامل + سلك وترانس + شريحة خلفية بعرض اللوح كله
    //       (200 سم) وطولها متقفل لأقرب 25 سم، محسوبة من سعر اللوح
    //   (2) تكلفة المتر الطولي الشاملة (مصنعية + تقطيع ليزر/CNC + كهرباء) × عدد المترات متقفلة
    N.LENGTH_FACTOR = 1.1;   // +10% للتنيات واللحامات بين الحروف
    N.COST = {
        neonPerM: 150,       // متر خرطوم النيون
        wirePerM: 20, wireM: 20, // سلك الكهربا: حوالي 20 متر لليافطة
        transformer: 500,    // الترانس
        sheetW: 200,         // عرض اللوح (أكريليك أو خشب) — الشريحة بتتقطع بعرضه كله
        stepCm: 25,          // طول الشريحة بيتقفل لأقرب 25 سم
        markup: 2,           // ×2 على التكلفة
        roundTo: 50          // السعر النهائي بيتقفل لأقرب 50 جنيه لفوق
    };
    // ألواح الخامات: price سعر اللوح، len طوله بالسنتي (اللوح 200 × len)
    N.SHEETS = {
        acr3: { label: 'أكريليك 3 ملي', price: 1800, len: 130 },
        acr4: { label: 'أكريليك 4 ملي', price: 2600, len: 130 },
        acr8: { label: 'أكريليك 8 ملي', price: 6000, len: 130 },
        acr10: { label: 'أكريليك 10 ملي', price: 7500, len: 130 },
        wood: { label: 'خشب', price: 750, len: 120 }
    };
    N.MIN_PRICE = 0;         // أقل سعر للقطعة (0 = مفيش حد أدنى)
    N.ROUND_TO = 50;

    // سعر متر النيون (المتر الطولي من الخرطوم نفسه، مش مقاس اليافطة)
    // الخلفية = خامة × شكل. الخامة اللي سعرها null: السعر بيتأكد مع العميل (لسه متحددش)
    N.ACRYLIC_MM = 8;
    N.MATERIALS = [
        { id: 'clear', label: 'أكريليك شفاف', rate: 650, sheets: ['acr8'], mm: 8, clear: true, fill: 'rgba(255,255,255,.08)', edge: 'rgba(255,255,255,.32)', stroke: 'rgba(255,255,255,.17)', sw: 'linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.08))' },
        { id: 'black', label: 'أكريليك أسود', rate: 500, sheets: ['acr8'], mm: 8, fill: '#0b0b0c', edge: '#262626', stroke: '#0b0b0c', sw: 'linear-gradient(135deg,#050505,#2a2a2e 50%,#050505)' },
        { id: 'gold', label: 'أكريليك أسود + ذهبي مراية', rate: 650, sheets: ['acr8', 'acr3'], mm: 8, fill: '#0b0b0c', edge: '#d4ad5f', stroke: '#c9a45e', sw: 'linear-gradient(135deg,#050505 0 58%,#c9a45e 62%,#fff1c4 70%,#ae8336 80%,#0b0b0c 84%)' },
        { id: 'woodacr', label: 'خشب + أكريليك', rate: 450, sheets: ['wood', 'acr4'], fill: 'repeating-linear-gradient(92deg,#8a5a32 0 7px,#7a4e2a 7px 9px,#946238 9px 17px,#6f4524 17px 18px)', edge: 'rgba(255,255,255,.55)', stroke: '#8a5a32', canvas: ['#6f4524', '#946238', '#8a5a32', '#7a4e2a'], sw: 'linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.12) 30%,transparent 31%),repeating-linear-gradient(92deg,#8a5a32 0 5px,#6f4524 5px 7px)' },
        { id: 'wood', label: 'خشب', rate: 350, sheets: ['wood'], fill: 'repeating-linear-gradient(92deg,#8a5a32 0 7px,#7a4e2a 7px 9px,#946238 9px 17px,#6f4524 17px 18px)', edge: '#4e3018', stroke: '#8a5a32', canvas: ['#6f4524', '#946238', '#8a5a32', '#7a4e2a'], sw: 'repeating-linear-gradient(92deg,#8a5a32 0 5px,#6f4524 5px 7px)' }
    ];
    N.SHAPES = [
        { id: 'shape', label: 'مقصوص على شكل الكلام', short: 'على شكل الكلام' },
        { id: 'rect', label: 'مستطيل', short: 'مستطيل' }
    ];
    N.materialById = id => N.MATERIALS.find(m => m.id === id) || N.MATERIALS[0];
    N.shapeById = id => N.SHAPES.find(x => x.id === id) || N.SHAPES[0];
    // الخلفية كاملة من الـ id (مثلًا clear-shape أو gold-rect)
    N.backingById = id => {
        const [m, sh] = String(id || '').split('-'), mat = N.materialById(m), shp = N.shapeById(sh);
        return { id: `${mat.id}-${shp.id}`, mat, rate: mat.rate, clear: !!mat.clear, shape: shp.id === 'shape',
            label: `${mat.label}${mat.mm ? ` ${mat.mm} ملي` : ''} ${shp.label}`, short: `${mat.label.replace('أكريليك ', '')} ${shp.short}` };
    };
    N.BACKINGS = [].concat(...N.MATERIALS.map(m => N.SHAPES.map(sh => N.backingById(`${m.id}-${sh.id}`))));
    N.MARGIN_CM = 3; // هامش الأكريليك حوالين النيون

    // ---------- المقاس ----------
    N.SIZE = { min: 30, max: 200, def: 60, maxHeight: 150, presets: [40, 60, 80, 100, 120, 150] };
    N.MIN_LINE_CM = 5;   // أصغر ارتفاع لسطر الكلام عشان النيون يتني فيه
    N.MAX_LINES = 3;
    N.MAX_CHARS = 60;

    // ---------- الألوان ----------
    N.COLORS = [
        { id: 'warm', label: 'أبيض دافي', hex: '#FFD08A' },
        { id: 'white', label: 'أبيض', hex: '#F4F8FF' },
        { id: 'pink', label: 'بينك', hex: '#FF4FD8' },
        { id: 'red', label: 'أحمر', hex: '#FF2B3A' },
        { id: 'orange', label: 'برتقالي', hex: '#FF8A1F' },
        { id: 'yellow', label: 'أصفر', hex: '#FFE53D' },
        { id: 'green', label: 'أخضر', hex: '#36FF6B' },
        { id: 'ice', label: 'أزرق ثلجي', hex: '#7DF3FF' },
        { id: 'blue', label: 'أزرق', hex: '#2F7BFF' },
        { id: 'purple', label: 'بنفسجي', hex: '#B04BFF' }
    ];

    // ---------- الخطوط (خطوط بتنفع للنيون بس، كلها برخصة مفتوحة) ----------
    // خط واحد للحرف (مش خطين مفرغين) عشان طول النيون يتحسب صح
    const AR_FALLBACK = "'FKN Lemonada'";
    N.FONTS = [
        { id: 'lemonada', label: 'ليموناضة', name: 'Lemonada', lang: 'ar', weight: 400 },
        { id: 'marhey', label: 'مرحى', name: 'Marhey', lang: 'ar', weight: 400 },
        { id: 'vibes', label: 'فايبز', name: 'Vibes', lang: 'ar', weight: 400 },
        { id: 'reem-kufi', label: 'ريم كوفي', name: 'Reem Kufi', lang: 'ar', weight: 400 },
        { id: 'el-messiri', label: 'المسيري', name: 'El Messiri', lang: 'ar', weight: 500 },
        { id: 'aref-ruqaa', label: 'رقعة', name: 'Aref Ruqaa', lang: 'ar', weight: 400 },
        { id: 'kufam', label: 'كوفام', name: 'Kufam', lang: 'ar', weight: 400 },
        { id: 'qahiri', label: 'قاهري', name: 'Qahiri', lang: 'ar', weight: 400 },
        { id: 'tilt-neon', label: 'Tilt Neon', name: 'Tilt Neon', lang: 'en', weight: 400 },
        { id: 'satisfy', label: 'Satisfy', name: 'Satisfy', lang: 'en', weight: 400 },
        { id: 'sacramento', label: 'Sacramento', name: 'Sacramento', lang: 'en', weight: 400 },
        { id: 'pacifico', label: 'Pacifico', name: 'Pacifico', lang: 'en', weight: 400 },
        { id: 'yellowtail', label: 'Yellowtail', name: 'Yellowtail', lang: 'en', weight: 400 },
        { id: 'dancing-script', label: 'Dancing Script', name: 'Dancing Script', lang: 'en', weight: 500 },
        { id: 'great-vibes', label: 'Great Vibes', name: 'Great Vibes', lang: 'en', weight: 400 },
        { id: 'kaushan-script', label: 'Kaushan Script', name: 'Kaushan Script', lang: 'en', weight: 400 },
        { id: 'comfortaa', label: 'Comfortaa', name: 'Comfortaa', lang: 'en', weight: 400 },
        { id: 'quicksand', label: 'Quicksand', name: 'Quicksand', lang: 'en', weight: 500 }
    ].map(f => Object.assign(f, { css: `'FKN ${f.name}', ${AR_FALLBACK}, sans-serif` }));

    N.MOUNTS = [
        { id: 'wall', label: 'على الحيطة', sub: 'مسامير بصمة في الأكريليك' },
        { id: 'chain', label: 'تعليق بسلسلة', sub: 'للفاترينة أو من السقف' },
        { id: 'stand', label: 'ستاند على الترابيزة', sub: 'للمقاسات الصغيرة — السعر بيتأكد' }
    ];

    const by = (list, id) => list.find(x => x.id === id) || list[0];
    N.fontById = id => by(N.FONTS, id);
    N.colorById = id => by(N.COLORS, id);
    N.mountById = id => by(N.MOUNTS, id);

    N.AR_RE = /[؀-ۿ]/;
    // الكلام: سطور من غير فراغات زيادة، 3 سطور بالكتير
    N.cleanLines = text => String(text == null ? '' : text).replace(/\r/g, '').split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, N.MAX_LINES);
    N.clampWidth = w => Math.min(N.SIZE.max, Math.max(N.SIZE.min, Math.round(Number(w) || N.SIZE.def)));

    // ---------- التسعير ----------
    // طول شريحة الخلفية: اليافطة + الهامش، الضلع الصغير على طول الشريحة (لو الكبير داخل في عرض اللوح)
    N.stripCm = (W, H) => {
        const C = N.COST, a = (Number(W) || 0) + N.MARGIN_CM * 2, b = (Number(H) || 0) + N.MARGIN_CM * 2;
        const lo = Math.min(a, b), hi = Math.max(a, b), need = hi <= C.sheetW ? lo : hi;
        return Math.max(C.stepCm, Math.ceil(need / C.stepCm) * C.stepCm);
    };
    // تفاصيل التكلفة (للفريق) — مش بتظهر للعميل
    N.cost = ({ meters, backing, W, H }) => {
        const C = N.COST, b = N.backingById(backing), m = Math.max(0, Number(meters) || 0);
        const neonM = Math.max(1, Math.ceil(m - 1e-9)), strip = N.stripCm(W, H);
        const neon = neonM * C.neonPerM, wiring = C.wirePerM * C.wireM + C.transformer;
        const backingCost = (b.mat.sheets || []).reduce((sum, k) => { const sh = N.SHEETS[k]; return sum + sh.price * strip / sh.len; }, 0);
        const materials = Math.round(neon + wiring + backingCost);
        const perMeter = b.rate != null ? b.rate * neonM : 0;
        return { neonM, strip, neon, wiring, backing: Math.round(backingCost), materials, perMeter, cost: Math.max(materials, perMeter) };
    };
    N.price = ({ meters, backing, qty = 1, W, H }) => {
        const b = N.backingById(backing), q = Math.max(1, parseInt(qty) || 1), mm = Math.round((Number(meters) || 0) * 100) / 100;
        if (b.rate == null) return { unit: null, total: null, qty: q, rate: null, quote: true, meters: mm };
        if (!(Number(meters) > 0)) return { unit: 0, total: 0, qty: q, rate: b.rate, meters: 0 };
        const c = N.cost({ meters, backing, W, H });
        const unit = Math.max(N.MIN_PRICE, Math.ceil(c.cost * N.COST.markup / N.COST.roundTo) * N.COST.roundTo);
        return { unit, total: unit * q, qty: q, rate: b.rate, meters: mm, cost: c };
    };
    // من القياس على الشاشة (بالبيكسل) لمقاسات حقيقية بالسنتي وطول النيون بالمتر
    N.dims = (m, widthCm) => {
        const W = N.clampWidth(widthCm), k = m && m.inkW ? W / m.inkW : 0;
        const H = Math.round(m.inkH * k * 10) / 10;
        const meters = (m.lenPx * k / 100) * N.LENGTH_FACTOR;
        const lines = (m.lineH || []).map(h => Math.round(h * k * 10) / 10);
        const minLine = lines.length ? Math.min(...lines) : 0;
        return { W, H, meters: Math.round(meters * 100) / 100, lines, minLine, k };
    };
    // أصغر عرض يخلي كل السطور أعلى من الحد الأدنى
    N.minWidthFor = (m, widthCm) => {
        const d = N.dims(m, widthCm);
        if (!d.minLine) return N.SIZE.min;
        return Math.min(N.SIZE.max + 1, Math.ceil(d.W * N.MIN_LINE_CM / d.minLine));
    };
    N.check = d => {
        if (!d || !d.meters) return { ok: false, msg: 'اكتب الكلام اللي عايزه نيون' };
        if (d.minLine && d.minLine < N.MIN_LINE_CM) return { ok: false, small: true, msg: `الحروف صغيرة على النيون (أصغر سطر ${d.minLine} سم). كبّر العرض أو قلّل الكلام.` };
        if (d.H > N.SIZE.maxHeight) return { ok: false, msg: `الارتفاع ${d.H} سم أكبر من ${N.SIZE.maxHeight} سم. صغّر العرض أو قلّل السطور، أو كلمنا واتساب.` };
        return { ok: true, msg: '' };
    };

    // ---------- طول خرطوم النيون: هيكل الحروف (Zhang–Suen) ----------
    // bin: Uint8Array (1 = حبر) بعرض w وطول h. بيرجع هيكل بعرض بيكسل واحد على نص كل خط
    N.skeletonize = (bin, w, h) => {
        const img = new Uint8Array(bin);
        const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : img[y * w + x];
        let pts = [];
        for (let i = 0; i < w * h; i++) if (img[i]) pts.push(i);
        let changed = true;
        while (changed) {
            changed = false;
            for (let step = 0; step < 2; step++) {
                const del = [];
                for (const i of pts) {
                    if (!img[i]) continue;
                    const x = i % w, y = (i - x) / w;
                    const p2 = at(x, y - 1), p3 = at(x + 1, y - 1), p4 = at(x + 1, y), p5 = at(x + 1, y + 1), p6 = at(x, y + 1), p7 = at(x - 1, y + 1), p8 = at(x - 1, y), p9 = at(x - 1, y - 1);
                    const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
                    if (B < 2 || B > 6) continue;
                    const A = (!p2 && p3) + (!p3 && p4) + (!p4 && p5) + (!p5 && p6) + (!p6 && p7) + (!p7 && p8) + (!p8 && p9) + (!p9 && p2);
                    if (A !== 1) continue;
                    if (step === 0 ? (p2 * p4 * p6 || p4 * p6 * p8) : (p2 * p4 * p8 || p2 * p6 * p8)) continue;
                    del.push(i);
                }
                if (del.length) { changed = true; for (const i of del) img[i] = 0; }
            }
            pts = pts.filter(i => img[i]);
        }
        // تنضيف أخير: أي نقطة شيلها مش بيقطع الخط (جيرانها كلهم حتة واحدة) ومش طرف، تتشال،
        // لحد ما الهيكل يبقى بيكسل واحد بالظبط (من غير سلالم أو حتت تخينة)
        const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
        const simple = (x, y) => {
            const v = RING.map(([dx, dy]) => at(x + dx, y + dy)), B = v.reduce((a, b) => a + b, 0);
            if (B < 2) return false;
            const par = [0, 1, 2, 3, 4, 5, 6, 7], f = k => (par[k] === k ? k : (par[k] = f(par[k])));
            const join = (a2, b2) => { if (v[a2] && v[b2]) par[f(a2)] = f(b2); };
            for (let k = 0; k < 8; k++) join(k, (k + 1) % 8);
            join(0, 2); join(2, 4); join(4, 6); join(6, 0);
            const roots = new Set(); for (let k = 0; k < 8; k++) if (v[k]) roots.add(f(k));
            return roots.size === 1;
        };
        for (let pass = 0; pass < 6; pass++) {
            let ch = 0;
            for (const i of pts) { if (!img[i]) continue; const x = i % w, y = (i - x) / w; if (simple(x, y)) { img[i] = 0; ch++; } }
            pts = pts.filter(i => img[i]);
            if (!ch) break;
        }
        return img;
    };
    // طول الهيكل بالبيكسل (أوزان Kulpa: الجار اللي جنبه 0.948 والمايل 1.343 عشان المنحنيات متتحسبش أطول من الحقيقة)
    const ORTHO = 0.948, DIAG = 1.343;
    N.skeletonLength = (sk, w, h) => {
        let len = 0;
        const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : sk[y * w + x];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (!sk[y * w + x]) continue;
            // كل وصلة بتتحسب مرة واحدة: يمين، تحت، وتحت يمين / تحت شمال
            if (at(x + 1, y)) len += ORTHO;
            if (at(x, y + 1)) len += ORTHO;
            if (at(x + 1, y + 1) && !at(x + 1, y) && !at(x, y + 1)) len += DIAG;
            if (at(x - 1, y + 1) && !at(x - 1, y) && !at(x, y + 1)) len += DIAG;
        }
        return len;
    };
    // تحويل المسافة (chamfer 3-4): لكل نقطة حبر، بعدها عن أقرب فراغ بالبيكسل
    N.distance = (bin, w, h) => {
        const INF = 1e9, d = new Float64Array(w * h);
        for (let i = 0; i < w * h; i++) d[i] = bin[i] ? INF : 0;
        const g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[y * w + x];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x; if (!d[i]) continue;
            d[i] = Math.min(d[i], g(x - 1, y) + 3, g(x, y - 1) + 3, g(x - 1, y - 1) + 4, g(x + 1, y - 1) + 4);
        }
        for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
            const i = y * w + x; if (!d[i]) continue;
            d[i] = Math.min(d[i], g(x + 1, y) + 3, g(x, y + 1) + 3, g(x + 1, y + 1) + 4, g(x - 1, y + 1) + 4);
        }
        for (let i = 0; i < w * h; i++) d[i] /= 3;
        return d;
    };
    // طول خط النيون = مساحة الحبر ÷ متوسط تخانة الخط (التخانة من المسافة على الهيكل)
    N.tubeLength = (bin, w, h) => {
        const sk = N.skeletonize(bin, w, h), dt = N.distance(bin, w, h);
        let area = 0, sum = 0, n = 0;
        for (let i = 0; i < w * h; i++) { if (bin[i]) area++; if (sk[i]) { sum += dt[i]; n++; } }
        if (!n) return { len: 0, width: 0, skeleton: sk };
        const width = Math.max(1, 2 * (sum / n) - 1);
        return { len: N.traceLength(sk, w, h, dt), width, skeleton: sk, skelLen: N.skeletonLength(sk, w, h), areaLen: area / width };
    };
    // بيمشي على الهيكل خط خط، ويقيس كل خط بنقط كل 4 بيكسل (عشان التسنين ميطوّلش الطول)،
    // وبيزود نص التخانة عند كل طرف (الهيكل بيقصر عند أطراف الحروف)
    N.traceLength = (sk, w, h, dt) => {
        const on = new Uint8Array(sk), seen = new Uint8Array(w * h), K = 4;
        const nb = i => { const x = i % w, y = (i - x) / w, out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && on[Y * w + X]) out.push(Y * w + X); } return out; };
        const xy = i => [i % w, (i - i % w) / w];
        let total = 0;
        const walk = start => {
            const path = [start]; seen[start] = 1; let cur = start, prev = -1;
            for (;;) {
                const cand = nb(cur).filter(j => !seen[j]);
                if (!cand.length) break;
                // كمّل في نفس الاتجاه قد ما تقدر
                let next = cand[0];
                if (prev >= 0 && cand.length > 1) {
                    const [cx, cy] = xy(cur), [px, py] = xy(prev), dx = cx - px, dy = cy - py;
                    let best = -9; for (const j of cand) { const [jx, jy] = xy(j), sc = (jx - cx) * dx + (jy - cy) * dy; if (sc > best) { best = sc; next = j; } }
                }
                seen[next] = 1; path.push(next); prev = cur; cur = next;
            }
            let len = 0, last = xy(path[0]);
            for (let k = K; k < path.length + K - 1; k += K) { const p = xy(path[Math.min(k, path.length - 1)]); len += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; }
            const ends = [path[0], path[path.length - 1]].filter(i => nb(i).length === 1);
            if (path.length > 1) for (const e of ends) len += dt ? Math.max(0, dt[e] - 0.5) : 0;
            total += len;
        };
        for (let i = 0; i < w * h; i++) if (on[i] && !seen[i] && nb(i).length === 1) walk(i);
        for (let i = 0; i < w * h; i++) if (on[i] && !seen[i]) walk(i);
        return total;
    };
    // حواف شكل مليان (للوجو): كل نقطة حبر جنبها فراغ
    N.edges = (mask, w, h) => {
        const e = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x; if (!mask[i]) continue;
            if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w]) e[i] = 1;
        }
        return e;
    };
    // مسار النيون على لوجو: على الحواف (للوجو المليان) أو على نص الخطوط (للرسم الخطي)
    N.logoPath = (mask, w, h, mode) => {
        if (mode === 'center') { const r = N.tubeLength(mask, w, h); return { path: r.skeleton, len: r.len, width: r.width }; }
        const sk = N.skeletonize(N.edges(mask, w, h), w, h);
        return { path: sk, len: N.traceLength(sk, w, h, null) };
    };
    // اقتراح الطريقة: لو الخطوط رفيعة بالنسبة لمقاس اللوجو يبقى على نص الخط
    N.suggestMode = (mask, w, h) => { const r = N.tubeLength(mask, w, h); return r.width && r.width < 0.035 * Math.max(w, h) ? 'center' : 'outline'; };
    return N;
});
