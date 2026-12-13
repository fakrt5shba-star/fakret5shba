// استوديو «لوحة بيتك» — لوحة اسم البيت أو الفيلا ورقمها، أكريليك شفاف أو أسود 6 أو 8 ملي، مقصوصة على شكل بيت
// الأشكال والمقاسات والخامات والأسعار في مكان واحد. بيشتغل في المتصفح (window.FK_HOUSE) وفي الاختبارات (require)
(function (root) {
    const H = {};

    // ---------- الأشكال ----------
    // كل شكل مرسوم على عرض 100 وحدة، وارتفاعه h وحدة (يعني نسبة الارتفاع للعرض = h / 100).
    // box = المكان اللي الكلام بيتكتب فيه [x, y, عرض, ارتفاع] جوه جسم البيت.
    // الأشكال كلها مرسومة هنا من الأول (مش منقولة من حد)، وقابلة للقص بالليزر: خط واحد مقفول من غير فتحات.
    const n = v => Math.round(v * 100) / 100;
    // مضلع بأركان مدوّرة شوية (r) عشان القص يطلع ناعم ومايجرحش
    H.roundPoly = (pts, r) => {
        r = r == null ? 1.6 : r;
        const L = pts.length, out = [];
        for (let i = 0; i < L; i++) {
            const p0 = pts[(i - 1 + L) % L], p1 = pts[i], p2 = pts[(i + 1) % L];
            const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
            const k = Math.min(r, d1 / 2, d2 / 2);
            const a = [p1[0] + (p0[0] - p1[0]) * k / d1, p1[1] + (p0[1] - p1[1]) * k / d1];
            const b = [p1[0] + (p2[0] - p1[0]) * k / d2, p1[1] + (p2[1] - p1[1]) * k / d2];
            out.push(`${i ? 'L' : 'M'}${n(a[0])},${n(a[1])} Q${n(p1[0])},${n(p1[1])} ${n(b[0])},${n(b[1])}`);
        }
        return out.join(' ') + ' Z';
    };
    const P = (pts, r) => H.roundPoly(pts, r);
    // حتة القصر: سور بشرافات
    const merlons = (count, top, low, bottom) => {
        const pts = [], step = 100 / count;
        for (let i = 0; i < count; i++) {
            const x0 = n(i * step), x1 = n((i + 1) * step), y = i % 2 === 0 ? top : low;
            pts.push([x0, y], [x1, y]);
        }
        pts.push([100, bottom], [0, bottom]);
        return pts;
    };

    H.CATEGORIES = [
        { id: 'all', label: 'كل الأشكال' },
        { id: 'house', label: 'بيوت' },
        { id: 'villa', label: 'فيلات' },
        { id: 'arch', label: 'قباب وأقواس' }
    ];

    H.SHAPES = [
        { id: 'classic', cat: 'house', label: 'بيت كلاسيك', h: 90, path: P([[50, 0], [100, 44], [90, 44], [90, 90], [10, 90], [10, 44], [0, 44]]), box: [14, 48, 72, 38] },
        { id: 'chimney', cat: 'house', label: 'بيت بمدخنة', h: 90, path: P([[50, 0], [68, 16], [68, 4], [80, 4], [80, 27], [100, 44], [90, 44], [90, 90], [10, 90], [10, 44], [0, 44]]), box: [14, 48, 72, 38] },
        { id: 'simple', cat: 'house', label: 'بيت بسيط', h: 84, path: P([[50, 0], [100, 38], [100, 84], [0, 84], [0, 38]]), box: [7, 42, 86, 38] },
        { id: 'aframe', cat: 'house', label: 'سقف عالي', h: 100, path: P([[50, 0], [96, 58], [88, 58], [88, 100], [12, 100], [12, 58], [4, 58]]), box: [16, 61, 68, 35] },
        { id: 'tall', cat: 'house', label: 'بيت دورين', h: 112, path: P([[50, 0], [100, 36], [92, 36], [92, 112], [8, 112], [8, 36], [0, 36]]), box: [12, 40, 76, 68] },
        { id: 'bungalow', cat: 'house', label: 'بيت عريض', h: 64, path: P([[50, 0], [100, 28], [94, 28], [94, 64], [6, 64], [6, 28], [0, 28]]), box: [10, 31, 80, 30] },
        { id: 'chalet', cat: 'house', label: 'شاليه', h: 80, path: P([[50, 0], [100, 36], [96, 41], [86, 34], [86, 80], [14, 80], [14, 34], [4, 41], [0, 36]]), box: [18, 40, 64, 36] },
        { id: 'saltbox', cat: 'house', label: 'سقف مايل', h: 86, path: P([[36, 0], [100, 46], [94, 46], [94, 86], [6, 86], [6, 28], [0, 28]]), box: [10, 49, 80, 33] },
        { id: 'barn', cat: 'house', label: 'سقف مكسور', h: 88, path: P([[32, 0], [68, 0], [92, 16], [100, 40], [100, 88], [0, 88], [0, 40], [8, 16]]), box: [6, 42, 88, 42] },
        { id: 'porch', cat: 'house', label: 'بيت بمظلة', h: 84, path: P([[36, 0], [72, 32], [100, 48], [96, 48], [96, 84], [4, 84], [4, 32], [0, 32]]), box: [8, 50, 84, 30] },
        { id: 'twin', cat: 'house', label: 'دوبلكس', h: 80, path: P([[25, 0], [50, 26], [75, 0], [100, 26], [100, 80], [0, 80], [0, 26]]), box: [6, 32, 88, 44] },
        { id: 'row', cat: 'house', label: 'تلات بيوت', h: 72, path: P([[16.67, 0], [33.33, 20], [50, 0], [66.67, 20], [83.33, 0], [100, 20], [100, 72], [0, 72], [0, 20]]), box: [5, 26, 90, 42] },
        { id: 'wave', cat: 'house', label: 'سقف موجة', h: 78, path: 'M0,76 L0,22 Q0,20 2,19 Q25,0 50,20 Q75,40 98,21 Q100,20 100,22 L100,76 Q100,78 98,78 L2,78 Q0,78 0,76 Z', box: [6, 34, 88, 40] },
        { id: 'hip', cat: 'villa', label: 'فيلا سقف هرمي', h: 78, path: P([[30, 0], [70, 0], [100, 32], [92, 32], [92, 78], [8, 78], [8, 32], [0, 32]]), box: [12, 35, 76, 39] },
        { id: 'mansard', cat: 'villa', label: 'فيلا مانسارد', h: 82, path: P([[18, 0], [82, 0], [100, 26], [96, 26], [96, 82], [4, 82], [4, 26], [0, 26]]), box: [8, 29, 84, 49] },
        { id: 'modern', cat: 'villa', label: 'فيلا مودرن', h: 70, path: P([[0, 0], [60, 0], [60, 24], [100, 24], [100, 70], [0, 70]]), box: [6, 30, 88, 36] },
        { id: 'cantilever', cat: 'villa', label: 'فيلا بارزة', h: 72, path: P([[14, 0], [100, 0], [100, 18], [88, 18], [88, 72], [0, 72], [0, 30], [14, 30]]), box: [6, 34, 78, 34] },
        { id: 'shed', cat: 'villa', label: 'فيلا سقف مايل', h: 80, path: P([[0, 0], [100, 26], [100, 80], [0, 80]]), box: [6, 32, 88, 44] },
        { id: 'stepped', cat: 'villa', label: 'فيلا درجات', h: 74, path: P([[0, 26], [30, 26], [30, 12], [64, 12], [64, 0], [100, 0], [100, 74], [0, 74]]), box: [5, 32, 90, 38] },
        { id: 'tower', cat: 'villa', label: 'فيلا ببرج', h: 95, path: P([[50, 0], [64, 12], [62, 12], [62, 32], [100, 32], [100, 95], [0, 95], [0, 32], [38, 32], [38, 12], [36, 12]]), box: [6, 40, 88, 50] },
        { id: 'towers', cat: 'villa', label: 'فيلا ببرجين', h: 90, path: P([[11, 0], [22, 10], [22, 28], [78, 28], [78, 10], [89, 0], [100, 10], [100, 90], [0, 90], [0, 10]]), box: [5, 34, 90, 50] },
        { id: 'castle', cat: 'villa', label: 'قصر', h: 80, path: P(merlons(9, 0, 10, 80), 0.8), box: [5, 18, 90, 57] },
        { id: 'dome', cat: 'arch', label: 'بيت بقبة', h: 97, path: 'M8,95 L8,47 Q8,45 10,45 L20,45 A30,30 0 0 1 47.6,17.1 L50,4 L52.4,17.1 A30,30 0 0 1 80,45 L90,45 Q92,45 92,47 L92,95 Q92,97 90,97 L10,97 Q8,97 8,95 Z', box: [12, 49, 76, 44] },
        { id: 'arch', cat: 'arch', label: 'بوابة قوس', h: 90, path: 'M0,88 L0,40 A50,40 0 0 1 100,40 L100,88 Q100,90 98,90 L2,90 Q0,90 0,88 Z', box: [8, 36, 84, 50] },
        { id: 'islamic', cat: 'arch', label: 'قوس إسلامي', h: 92, path: 'M0,90 L0,48 Q0,14 50,0 Q100,14 100,48 L100,90 Q100,92 98,92 L2,92 Q0,92 0,90 Z', box: [8, 44, 84, 44] },
        { id: 'onion', cat: 'arch', label: 'قبة بصلية', h: 100, path: 'M6,98 L6,52 Q6,50 8,50 L24,50 Q14,34 36,22 Q48,15 50,2 Q52,15 64,22 Q86,34 76,50 L92,50 Q94,50 94,52 L94,98 Q94,100 92,100 L8,100 Q6,100 6,98 Z', box: [10, 53, 80, 43] }
    ];
    H.shapeById = id => H.SHAPES.find(s => s.id === id) || H.SHAPES[0];

    // ---------- الخامات ----------
    H.PLATES = [
        { id: 'clear', label: 'أكريليك شفاف', short: 'شفاف' },
        { id: 'black', label: 'أكريليك أسود', short: 'أسود' }
    ];
    H.INKS = [
        { id: 'gold-mirror', label: 'ذهبي مراية', solid: '#c9a45e', mirror: true },
        { id: 'silver-mirror', label: 'فضي مراية', solid: '#c4c8cd', mirror: true },
        { id: 'black', label: 'أسود', solid: '#111111' },
        { id: 'white', label: 'أبيض', solid: '#f4f3ee' }
    ];
    // الكتابة اللي تنفع على كل لوحة (الأسود ما يتكتبش عليه أسود، والشفاف مالوش أبيض)
    H.PLATE_INKS = { clear: ['gold-mirror', 'silver-mirror', 'black'], black: ['gold-mirror', 'silver-mirror', 'white'] };
    H.plateById = id => H.PLATES.find(p => p.id === id) || H.PLATES[0];
    H.inkById = id => H.INKS.find(i => i.id === id) || H.INKS[0];
    H.resolveInk = (plate, ink) => (H.PLATE_INKS[plate] || H.PLATE_INKS.clear).includes(ink) ? ink : 'gold-mirror';

    // ---------- السعر ----------
    // نفس حسبة لوحة الشفاف للشركات (صاحب المحل، 13 ديسمبر):
    // المساحة × (سعر لوح الأكريليك + لوح خامة الكتابة + 1000 تقطيع + 500 مصاريف) ÷ مساحة اللوح (2 م × 1.30 م)، وبعدين +20%.
    // الأسود بنفس سعر الشفاف. المساحة = المستطيل اللي الشكل جواه (اللي بيتقص من اللوح).
    H.CALC = {
        sheet: { long: 200, short: 130 },
        inkSheet: 2000,
        perSheet: 1000 + 500,
        markup: 0.20,
        thicknesses: [{ mm: 6, sheetPrice: 5000 }, { mm: 8, sheetPrice: 7000 }],
        defaultMm: 8
    };
    H.MIN_W = 25; H.MAX_W = 100; H.MAX_H = 120;   // العرض بالسنتي، والارتفاع بيطلع من الشكل
    H.QUICK_W = [30, 40, 50, 60];
    H.thickness = mm => H.CALC.thicknesses.find(t => t.mm === Number(mm)) || H.CALC.thicknesses.find(t => t.mm === H.CALC.defaultMm);
    H.rate = mm => {
        const C = H.CALC, S = C.sheet;
        return (H.thickness(mm).sheetPrice + C.inkSheet + C.perSheet) * (1 + C.markup) / (S.long * S.short);
    };
    H.round5 = v => Math.round(v / 5) * 5;
    H.platePrice = (wCm, hCm, mm) => H.round5(wCm * hCm * H.rate(mm));

    // التركيب: مسامير بصمة (ستاند أوف) بتبعّد اللوحة عن الحيطة. نفس أسعار مسامير البصمة في استوديو اللوح الإرشادية.
    H.NAILS = [
        { id: 'silver', label: 'فضي', unit: 10, solid: '#c4c8cd' },
        { id: 'gold', label: 'ذهبي', unit: 30, solid: '#d4af37' },
        { id: 'black', label: 'أسود', unit: 40, solid: '#151515' }
    ];
    H.NAIL_COUNTS = [2, 4];
    H.nailById = id => H.NAILS.find(x => x.id === id) || H.NAILS[0];
    H.nailCount = c => Number(c) === 4 ? 4 : 2;

    // المقاس: العرض بيتكتب، والارتفاع بيطلع من نسبة الشكل
    H.clampW = w => {
        w = Math.round(Number(w));
        if (!isFinite(w)) w = 40;
        return Math.max(H.MIN_W, Math.min(H.MAX_W, w));
    };
    H.heightFor = (shapeId, wCm) => Math.round(wCm * H.shapeById(shapeId).h / 100);
    // أكبر عرض ينفع للشكل ده (عشان الارتفاع ما يعديش الحد)
    H.maxWFor = shapeId => Math.min(H.MAX_W, Math.floor(H.MAX_H * 100 / H.shapeById(shapeId).h));
    H.size = (shapeId, wCm) => {
        const w = Math.min(H.clampW(wCm), H.maxWFor(shapeId));
        return { w, h: H.heightFor(shapeId, w) };
    };

    H.price = o => {
        const s = H.size(o.shape, o.w), mm = H.thickness(o.mm).mm;
        const plate = H.platePrice(s.w, s.h, mm);
        const count = H.nailCount(o.nails), nail = H.nailById(o.nail);
        const nails = count * nail.unit, unit = plate + nails;
        const qty = Math.max(1, parseInt(o.qty, 10) || 1);
        return { w: s.w, h: s.h, mm, plate, nails, nailCount: count, unit, qty, total: unit * qty };
    };
    // أرخص سعر لأصغر لوحة (للكارت في الصفحة الرئيسية)
    H.fromPrice = () => Math.min(...H.SHAPES.map(s => H.price({ shape: s.id, w: 30, mm: 6, nails: 2, nail: 'silver' }).total));

    // ---------- الكلام ----------
    // 3 سطور: سطر صغير فوق (فيلا / منزل)، الاسم الكبير، والرقم. أي سطر ممكن يتساب فاضي.
    H.LIMITS = { top: 24, main: 30, num: 16 };
    H.WEIGHTS = { top: 0.42, main: 1, num: 0.62 };
    H.MIN_LETTER_CM = 1.5;   // أقل ارتفاع حرف ينفع يتقص من الأكريليك المراية ويتلزق
    H.clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
    // توزيع ارتفاع السطور جوه مساحة الكلام (من غير قياس العرض، ده بيتعمل في الصفحة بالخط الحقيقي)
    H.lineHeights = (lines, boxH) => {
        const keys = ['top', 'main', 'num'].filter(k => lines[k]);
        if (!keys.length) return {};
        const gap = 0.22, sum = keys.reduce((a, k) => a + H.WEIGHTS[k], 0) + gap * (keys.length - 1) * 0.5;
        const unit = boxH / sum, out = {};
        keys.forEach(k => { out[k] = unit * H.WEIGHTS[k]; });
        return out;
    };
    // مكان المسامير جوه مساحة الكلام: 2 يمين وشمال في النص، أو 4 في الأركان
    H.nailSpots = (shapeId, count) => {
        const [x, y, w, h] = H.shapeById(shapeId).box, ix = Math.min(5, w * 0.07), iy = Math.min(5, h * 0.14);
        return H.nailCount(count) === 4
            ? [[x + ix, y + iy], [x + w - ix, y + iy], [x + ix, y + h - iy], [x + w - ix, y + h - iy]]
            : [[x + ix, y + h / 2], [x + w - ix, y + h / 2]];
    };
    // مساحة الكلام بعد ما نسيب مكان المسامير
    H.textBox = (shapeId, count) => {
        const [x, y, w, h] = H.shapeById(shapeId).box, pad = Math.min(12, w * 0.15);
        return H.nailCount(count) === 4 ? [x + pad * 0.7, y + h * 0.1, w - pad * 1.4, h * 0.8] : [x + pad, y + h * 0.04, w - pad * 2, h * 0.92];
    };

    H.chunk = (str, size) => {
        const out = [];
        for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
        return out;
    };

    root.FK_HOUSE = H;
    if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
