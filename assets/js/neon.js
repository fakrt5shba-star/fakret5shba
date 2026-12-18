// استوديو النيون: الخطوط والألوان والخلفيات والتسعير، وحساب طول خرطوم النيون من شكل الكلام
// (UMD: window.FK_NEON في المتصفح، و module.exports في الاختبارات)
(function (root, factory) {
    const N = factory();
    if (typeof module === 'object' && module.exports) module.exports = N;
    else root.FK_NEON = N;
})(typeof self !== 'undefined' ? self : this, function () {
    const N = {};

    // ---------- الأسعار (عدّلها من هنا) ----------
    // نفس فكرة المواقع الأمريكية الكبيرة (Custom Neon): السعر = أساس ثابت + جزء على طول خرطوم النيون + جزء على مساحة الخلفية.
    // كل خامة ليها «سعر مرجعي» لقطعة مرجعية: كلمة مقاسها متر × 50 سم فيها 5 متر نيون (أرقام صاحب الشغل).
    // باقي المقاسات بتتحسب بالنسبة: share من الفرق على المترات، والباقي على المساحة.
    //   السعر = base + (ref − base) × [ neonShare × (مترات النيون ÷ 5) + (1 − neonShare) × (مساحة الخلفية ÷ مساحة القطعة المرجعية) ]
    // factor: 1 لو الأرقام المرجعية سعر للزبون، 2 لو هي تكلفة وعايزين ×2.
    N.LENGTH_FACTOR = 1.1;   // +10% للتنيات واللحامات بين الحروف
    N.PRICING = {
        ref: { meters: 5, W: 100, H: 50 },
        base: 300,           // ترانس + سلك + تشغيل (موجود في أي يافطة)
        neonShare: 0.55,     // 55% من السعر على طول النيون، 45% على مساحة الخلفية
        factor: 1,
        minPrice: 900,       // أقل سعر للخشب و«خشب + أكريليك»؛ الأكريليك ليه min خاص 1500 (8 و10 ملي) وأصغر عرض 40 سم (minW)
        roundTo: 50          // السعر بيتقفل لأقرب 50 جنيه لفوق
    };
    N.COST = { markup: 1, roundTo: 50 }; // للتوافق مع بيانات الطلبات القديمة
    N.MIN_PRICE = N.PRICING.minPrice;
    N.ROUND_TO = N.PRICING.roundTo;

    // سعر متر النيون (المتر الطولي من الخرطوم نفسه، مش مقاس اليافطة)
    // الخلفية = خامة × شكل. الخامة اللي سعرها null: السعر بيتأكد مع العميل (لسه متحددش)
    N.ACRYLIC_MM = 8;
    N.MATERIALS = [
        { id: 'clear', label: 'أكريليك شفاف', ref: 6000, mm: 8, min: 1500, minW: 40, clear: true, fill: 'rgba(255,255,255,.08)', edge: 'rgba(255,255,255,.32)', stroke: 'rgba(255,255,255,.17)', sw: 'linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.08))' },
        { id: 'clear10', label: 'أكريليك شفاف', ref: 7500, mm: 10, min: 1500, minW: 40, clear: true, fill: 'rgba(255,255,255,.08)', edge: 'rgba(255,255,255,.32)', stroke: 'rgba(255,255,255,.17)', sw: 'linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.08))' },
        { id: 'black', label: 'أكريليك أسود', ref: 6000, mm: 8, min: 1500, minW: 40, gold: true, fill: '#0b0b0c', edge: '#262626', stroke: '#0b0b0c', sw: 'linear-gradient(135deg,#050505,#2a2a2e 50%,#050505)' },
        { id: 'black10', label: 'أكريليك أسود', ref: 7500, mm: 10, min: 1500, minW: 40, gold: true, fill: '#0b0b0c', edge: '#262626', stroke: '#0b0b0c', sw: 'linear-gradient(135deg,#050505,#2a2a2e 50%,#050505)' },
        { id: 'woodacr', label: 'خشب + أكريليك', ref: 2500, spec: 'خشب 6 ملي + أكريليك 2.5 ملي', fill: 'repeating-linear-gradient(92deg,#8a5a32 0 7px,#7a4e2a 7px 9px,#946238 9px 17px,#6f4524 17px 18px)', edge: 'rgba(255,255,255,.55)', stroke: '#8a5a32', canvas: ['#6f4524', '#946238', '#8a5a32', '#7a4e2a'], sw: 'linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.12) 30%,transparent 31%),repeating-linear-gradient(92deg,#8a5a32 0 5px,#6f4524 5px 7px)' },
        { id: 'wood', label: 'خشب', ref: 1700, gold: true, fill: 'repeating-linear-gradient(92deg,#8a5a32 0 7px,#7a4e2a 7px 9px,#946238 9px 17px,#6f4524 17px 18px)', edge: '#4e3018', stroke: '#8a5a32', canvas: ['#6f4524', '#946238', '#8a5a32', '#7a4e2a'], sw: 'repeating-linear-gradient(92deg,#8a5a32 0 5px,#6f4524 5px 7px)' }
    ];
    N.SHAPES = [
        { id: 'shape', label: 'مقصوص على شكل الكلام', short: 'على شكل الكلام' },
        { id: 'rect', label: 'مستطيل', short: 'مستطيل' }
    ];
    // خلفيات المعاينة: صور خاصة بينا (tools/scenes/make_scenes.py). tone بيحدد شكل الخامة والتوهج على الحيطة
    // wallCm = عرض الصورة كلها بالسنتي (من مقاس الكنبة/السرير/الطوب)، و ax/ay مكان نص اليافطة في الصورة
    N.SCENES = [
        { id: 'brick', label: 'حيطة طوب', tone: 'dark', wallCm: 280, ax: .5, ay: .42 },
        { id: 'living', label: 'ليفينج', tone: 'light', wallCm: 465, ax: .5, ay: .4, keepY: .78 },
        { id: 'cafe', label: 'كافيه', tone: 'dark', wallCm: 275, ax: .5, ay: .48, keepY: .86 },
        { id: 'bedroom', label: 'أوضة نوم', tone: 'light', wallCm: 455, ax: .5, ay: .38, keepY: .72 },
        { id: 'leaves', label: 'حيطة ورق شجر', tone: 'dark' },
        { id: 'blush', label: 'فرح وتصوير', tone: 'light', wallCm: 340, ax: .5, ay: .42, keepY: .8 },
        { id: 'concrete', label: 'خرسانة', tone: 'dark' },
        { id: 'black', label: 'أسود', tone: 'dark' }
    ].map(x => Object.assign(x, { img: `/assets/img/neon-scenes/${x.id}.webp`, thumb: `/assets/img/neon-scenes/${x.id}-t.webp` }));
    N.sceneById = id => N.SCENES.find(x => x.id === id) || N.SCENES[0];
    N.materialById = id => N.MATERIALS.find(m => m.id === id) || N.MATERIALS[0];
    N.shapeById = id => N.SHAPES.find(x => x.id === id) || N.SHAPES[0];
    // الخلفية كاملة من الـ id (مثلًا clear-shape أو black-rect)
    // تطعيم ذهبي مراية: لوح رفيع بيتلزق على الأسود أو الخشب للزينة، ملوش سعر لوحده (السعر سعر الخلفية)
    N.GOLD = { label: 'تطعيم ذهبي مراية', short: 'ذهبي', spec: 'أكريليك ذهبي مراية رفيع بيتلزق على الخلفية للزينة', edge: '#d4ad5f', stroke: '#c9a45e' };
    N.backingById = id => {
        const [m, sh, gd] = String(id || '').split('-'), base = N.materialById(m), shp = N.shapeById(sh), gold = gd === 'gold' && !!base.gold;
        const mat = gold ? Object.assign({}, base, { edge: N.GOLD.edge, stroke: N.GOLD.stroke, goldTrim: true }) : base;
        return { id: `${mat.id}-${shp.id}${gold ? '-gold' : ''}`, mat, gold, rate: mat.ref, clear: !!mat.clear, shape: shp.id === 'shape',
            label: `${mat.label}${mat.mm ? ` ${mat.mm} ملي` : ''} ${shp.label}${gold ? ` + ${N.GOLD.label}` : ''}`, short: `${mat.label.replace('أكريليك ', '')}${mat.mm && mat.mm !== 8 ? ` ${mat.mm} ملي` : ''} ${shp.short}${gold ? ` + ${N.GOLD.short}` : ''}` };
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
    // أصغر عرض للخامة: الأكريليك مش بيتعمل أصغر من 40 سم (صاحب الشغل: مقاس 20×30 مش هنعمله)
    N.minWidthMat = id => Math.max(N.SIZE.min, (N.materialById(id) || {}).minW || 0);
    N.clampWidthFor = (w, id) => Math.max(N.minWidthMat(id), N.clampWidth(w));

    // ---------- التسعير ----------
    // طول شريحة الخلفية: اليافطة + الهامش، الضلع الصغير على طول الشريحة (لو الكبير داخل في عرض اللوح)
    // مساحة الخلفية بالمتر المربع (المقاس + هامش الأكريليك حوالين النيون)
    N.areaM2 = (W, H) => ((Number(W) || 0) + N.MARGIN_CM * 2) * ((Number(H) || 0) + N.MARGIN_CM * 2) / 10000;
    N.cost = ({ meters, backing, W, H }) => {
        const P = N.PRICING, b = N.backingById(backing), m = Math.max(0, Number(meters) || 0), area = N.areaM2(W, H);
        const span = Math.max(0, b.mat.ref - P.base);
        const neonPart = span * P.neonShare * m / P.ref.meters, boardPart = span * (1 - P.neonShare) * area / N.areaM2(P.ref.W, P.ref.H);
        const raw = (P.base + neonPart + boardPart) * P.factor;
        return { meters: Math.round(m * 100) / 100, area: Math.round(area * 1000) / 1000, base: P.base, neon: Math.round(neonPart), board: Math.round(boardPart), factor: P.factor, cost: Math.round(raw) };
    };
    // أقل سعر: الخامة ممكن يبقى ليها أقل سعر خاص بيها (min)، وإلا أقل سعر العام
    N.minFor = b => (b && b.mat && b.mat.min != null) ? b.mat.min : N.PRICING.minPrice;
    N.price = ({ meters, backing, qty = 1, W, H }) => {
        const b = N.backingById(backing), q = Math.max(1, parseInt(qty) || 1), mm = Math.round((Number(meters) || 0) * 100) / 100;
        if (b.mat.ref == null) return { unit: null, total: null, qty: q, rate: null, quote: true, meters: mm };
        if (!(Number(meters) > 0)) return { unit: 0, total: 0, qty: q, rate: b.rate, meters: 0 };
        const c = N.cost({ meters, backing, W, H }), P = N.PRICING;
        const unit = Math.max(N.minFor(b), Math.ceil(c.cost / P.roundTo) * P.roundTo);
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
    // شكل اللوجو من الصورة: بنفصل الرسمة نفسها (الكلام والأشكال) عن الخلفية، حتى لو الخلفية
    // ملمس أو لوجو دايرة مقفولة فيها رسمة، وبنشيل النقط الصغيرة عشان النيون يمشي على الرسمة بس
    const otsu = (vals, n) => {
        const hist = new Float64Array(766); let tot = 0, sum = 0;
        for (let i = 0; i < n; i++) { hist[vals[i]]++; tot++; sum += vals[i]; }
        let wB = 0, sB = 0, best = -1, T = 0;
        for (let t = 0; t < 766; t++) {
            wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break;
            sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
            if (v > best) { best = v; T = t; }
        }
        return T;
    };
    const median = arr => { if (!arr.length) return 0; const a = Array.from(arr).sort((p, q) => p - q); return a[a.length >> 1]; };
    // يشيل الحتت الصغيرة (من لون معيّن) اللي أصغر من minA، ولو edge=false مايلمسش الحتت اللي على حرف الصورة
    const dropSmall = (m, w, h, val, minA, keepEdge) => {
        const seen = new Uint8Array(w * h), st = new Int32Array(w * h);
        for (let s0 = 0; s0 < w * h; s0++) {
            if (seen[s0] || m[s0] !== val) continue;
            let top = 0, n = 0, edge = false; st[top++] = s0; seen[s0] = 1; const comp = [];
            while (top) {
                const i = st[--top], x = i % w, y = (i - x) / w; comp.push(i); n++;
                if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                    if (val === 0 && dx && dy) continue; // الفراغ 4 اتجاهات بس
                    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
                    const j = Y * w + X; if (!seen[j] && m[j] === val) { seen[j] = 1; st[top++] = j; }
                }
            }
            if (n < minA && !(keepEdge && edge)) for (const i of comp) m[i] = val ? 0 : 1;
        }
    };
    // الحتت المتصلة في الرسمة، من الأكبر للأصغر (lastLabels: رقم الحتة لكل نقطة حسب الترتيب ده)
    N.components = (m, w, h) => {
        const lab = new Int32Array(w * h).fill(-1), st = new Int32Array(w * h), out = [];
        for (let s0 = 0; s0 < w * h; s0++) {
            if (!m[s0] || lab[s0] >= 0) continue;
            const id = out.length; let top = 0, area = 0; st[top++] = s0; lab[s0] = id;
            while (top) {
                const i = st[--top], x = i % w, y = (i - x) / w; area++;
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
                    const j = Y * w + X; if (m[j] && lab[j] < 0) { lab[j] = id; st[top++] = j; }
                }
            }
            out.push({ id, area });
        }
        const order = out.map((c, k) => k).sort((a, b) => out[b].area - out[a].area), rank = new Int32Array(out.length);
        order.forEach((k, r) => { rank[k] = r; });
        for (let i = 0; i < w * h; i++) if (lab[i] >= 0) lab[i] = rank[lab[i]];
        N.components.lastLabels = lab;
        return order.map(k => ({ area: out[k].area }));
    };
    N.logoInk = (data, w, h, opt) => {
        opt = opt || {};
        const n = w * h, ink = new Uint8Array(n);
        let transparent = 0; for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 200) transparent++;
        const alpha = opt.alpha != null ? opt.alpha : transparent > n * 0.05;
        const solid = new Uint8Array(n); for (let i = 0; i < n; i++) solid[i] = alpha ? (data[i * 4 + 3] > 128 ? 1 : 0) : 1;
        // اللون المرجعي = الخلفية: إطار الصورة لو مفيش شفافية، أو اللون الغالب جوه الشكل لو فيه
        const R = [], G = [], B = [];
        const take = i => { R.push(data[i * 4]); G.push(data[i * 4 + 1]); B.push(data[i * 4 + 2]); };
        if (!alpha) { for (let x = 0; x < w; x++) { take(x); take((h - 1) * w + x); } for (let y = 0; y < h; y++) { take(y * w); take(y * w + w - 1); } }
        else { const step = Math.max(1, Math.floor(n / 40000)); for (let i = 0; i < n; i += step) if (solid[i]) take(i); }
        const r0 = median(R), g0 = median(G), b0 = median(B);
        const idx = [], d = new Uint16Array(n);
        for (let i = 0; i < n; i++) if (solid[i]) { d[i] = Math.abs(data[i * 4] - r0) + Math.abs(data[i * 4 + 1] - g0) + Math.abs(data[i * 4 + 2] - b0); idx.push(d[i]); }
        if (!idx.length) return { bin: ink, w, h, alpha, mode: 'empty' };
        const T = Math.min(110, Math.max(60, otsu(idx, idx.length)));
        let far = 0, fs = 0, ns = 0; for (let i = 0; i < n; i++) if (solid[i]) { if (d[i] > T) { far++; fs += d[i]; } else ns += d[i]; }
        const farMean = far ? fs / far : 0, nearMean = idx.length - far ? ns / (idx.length - far) : 0, share = far / idx.length;
        // لو شفاف وجواه لونين واضحين (زي لوجو دايرة فيها رسمة) ناخد الرسمة؛ لو لون واحد ناخد الشكل كله
        let mode;
        if (alpha && !(share > 0.02 && share < 0.65 && farMean - nearMean > 80)) { mode = 'shape'; for (let i = 0; i < n; i++) ink[i] = solid[i]; }
        else { mode = alpha ? 'inner' : 'drawing'; for (let i = 0; i < n; i++) ink[i] = solid[i] && d[i] > T ? 1 : 0; }
        let on = 0; for (let i = 0; i < n; i++) on += ink[i];
        if ((!!opt.invert) !== (on > n * 0.8)) for (let i = 0; i < n; i++) ink[i] = solid[i] && !ink[i] ? 1 : 0;
        // تنعيم بسيط (أغلبية 3×3) يشيل تسنين الـ JPG
        const sm = new Uint8Array(n);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            let c = 0, t = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; t++; c += ink[Y * w + X]; }
            sm[y * w + x] = c * 2 > t ? 1 : 0;
        }
        const minA = Math.max(8, Math.round(n * 0.00012));
        dropSmall(sm, w, h, 1, minA, false);   // نقط ملمس ودوشة
        dropSmall(sm, w, h, 0, minA, true);    // خروم صغيرة جوه الرسمة
        // صورة مليانة تفاصيل (حتت كتير صغيرة زي ورق شجر أو صورة فوتوغرافيا): نسيب الأشكال الأساسية بس
        const comps = N.components(sm, w, h), pieces = comps.length;
        // ألوان كتير متدرجة = صورة فوتوغرافيا أو رسمة مجسمة، مش لوجو بألوان سادة
        const bins = new Uint32Array(4096); let nS = 0;
        for (let i = 0; i < n; i++) if (solid[i]) { nS++; bins[(data[i * 4] >> 4) << 8 | (data[i * 4 + 1] >> 4) << 4 | (data[i * 4 + 2] >> 4)]++; }
        let colors = 0; for (const b of bins) if (b > nS * 0.0005) colors++;
        const simplified = pieces > 70, detailed = simplified || (colors > 45 && pieces > 30);
        if (simplified) {
            // نسيب الأشكال والكلام الأساسي بس ونشيل النمش والتفاصيل الصغيرة
            const keep = new Set(), big = comps[0].area;
            comps.slice(0, 40).forEach((c, k) => { if (c.area >= Math.max(minA * 3, big * 0.012)) keep.add(k); });
            const lab = N.components.lastLabels;
            for (let i = 0; i < n; i++) if (sm[i] && !keep.has(lab[i])) sm[i] = 0;
        }
        else if (detailed && mode !== 'inner') {
            // صورة فوتوغرافيا: نشيل النقط والانعكاسات الصغيرة ونسيب الكلام والأشكال الواضحة
            const keep = new Set(), lab = N.components.lastLabels;
            comps.forEach((c, k) => { if (c.area >= Math.max(minA, n * 0.0007)) keep.add(k); });
            for (let i = 0; i < n; i++) if (sm[i] && !keep.has(lab[i])) sm[i] = 0;
        }
        return { bin: sm, w, h, alpha, mode, threshold: T, pieces, colors, simplified, detailed };
    };
    // الشكل من غير خروم: أي فراغ مقفول جوه الرسمة بيتملي (عشان لوح الخلفية يبقى قطعة واحدة)
    N.fillHoles = (bin, w, h) => {
        const out = new Uint8Array(w * h).fill(1), st = new Int32Array(w * h); let top = 0;
        const push = i => { if (out[i] && !bin[i]) { out[i] = 0; st[top++] = i; } };
        for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (top) { const i = st[--top], x = i % w, y = (i - x) / w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (y > 0) push(i - w); if (y < h - 1) push(i + w); }
        return out;
    };
    // مسار النيون على لوجو: على الحواف (للوجو المليان) أو على نص الخطوط (للرسم الخطي)
    N.logoPath = (mask, w, h, mode) => {
        if (mode === 'center') { const r = N.tubeLength(mask, w, h); return { path: r.skeleton, len: r.len, width: r.width }; }
        const sk = N.skeletonize(N.edges(mask, w, h), w, h);
        return { path: sk, len: N.traceLength(sk, w, h, null) };
    };
    // اقتراح الطريقة: النيون على حواف الكلام والأشكال، إلا لو الرسمة خطوط رفيعة جدًا (توقيع أو رسم بقلم) فيبقى على نص الخط
    N.suggestMode = (mask, w, h) => { const r = N.tubeLength(mask, w, h); return r.width && r.width < 0.005 * Math.max(w, h) ? 'center' : 'outline'; };
    return N;
});
