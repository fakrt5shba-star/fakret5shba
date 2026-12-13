// استوديو «حروفك على حيطتك» — الخامات والتخانات والخطوط، وتحويل اللوجو لفيكتور (برنت آند كت)، وأماكن الخطين بتوع السلك
// بيشتغل في المتصفح (window.FK_WALL) وفي الاختبارات (require). مفيش أسعار هنا: التسعير بيتعمل في الورشة.
(function (root) {
    const W = {};

    // تخانات الأكريليك (ملي) — اللي الورشة بتشتغل بيها من 2 لحد 10 ملي
    W.THICKNESS = [2, 2.5, 3, 4, 6, 8, 10];
    W.DEFAULT_MM = 4;

    // ألوان الأكريليك (نفس ألوان صفحة اللوحة الإرشادية). face = لون الوش، edge = لون الجنب (التخانة)
    W.MATERIALS = [
        { id: 'gold-mirror', label: 'ذهبي مراية', face: ['#5f4b2d', '#c9a45e', '#fff1c4', '#ae8336', '#6e5328', '#d7b26a', '#fadf8f', '#8a6a33'], edge: '#7a5d2c', mirror: true, sw: 'linear-gradient(118deg,#5f4b2d,#c9a45e 25%,#fff1c4 30%,#ae8336 45%,#6e5328 55%,#d7b26a 75%,#fadf8f 80%,#8a6a33)' },
        { id: 'silver-mirror', label: 'فضي مراية', face: ['#55595f', '#c3c7cc', '#ffffff', '#a3a8ae', '#686c72', '#cdd1d5', '#ffffff', '#80858b'], edge: '#6b6f75', mirror: true, sw: 'linear-gradient(118deg,#55595f,#c3c7cc 25%,#fff 30%,#a3a8ae 45%,#686c72 55%,#cdd1d5 75%,#fff 80%,#80858b)' },
        { id: 'black', label: 'أسود', face: ['#0d0d0e', '#26262a', '#0d0d0e'], edge: '#000000', sw: '#111' },
        { id: 'white', label: 'أبيض', face: ['#ffffff', '#ecebe6', '#ffffff'], edge: '#cfcdc6', sw: '#f4f3ee' },
        { id: 'red', label: 'أحمر', face: ['#a50d14', '#dc2028', '#b8121a'], edge: '#6e080d', sw: '#d0141c' },
        { id: 'blue', label: 'أزرق', face: ['#0d4fa6', '#2a7ee0', '#1462c2'], edge: '#083368', sw: '#1769c9' },
        { id: 'green', label: 'أخضر', face: ['#0a7232', '#1ba650', '#0f8a3e'], edge: '#064a20', sw: '#12923f' },
        { id: 'yellow', label: 'أصفر', face: ['#e3ad00', '#ffd426', '#f2bf00'], edge: '#9c7700', sw: '#f5c400' }
    ];
    W.DEFAULT_COLOR = 'gold-mirror';
    W.DEFAULT_LOGO_BASE = 'white';   // اللوجو بيتطبع على أكريليك أبيض ويتقص على شكله

    // خطوط الكتابة (نفس خطوط صفحة اللوحة الإرشادية، ملفاتها في /assets/fonts/signs)
    W.FONTS = [
        ['cairo', 'Cairo', 'ar', 700], ['tajawal', 'Tajawal', 'ar', 800], ['almarai', 'Almarai', 'ar', 800], ['alexandria', 'Alexandria', 'ar', 700],
        ['changa', 'Changa', 'ar', 700], ['lalezar', 'Lalezar', 'ar', 400], ['reem-kufi', 'Reem Kufi', 'ar', 700], ['el-messiri', 'El Messiri', 'ar', 700],
        ['aref-ruqaa', 'Aref Ruqaa', 'ar', 700], ['noto-naskh-arabic', 'Noto Naskh Arabic', 'ar', 700],
        ['montserrat', 'Montserrat', 'en', 800], ['poppins', 'Poppins', 'en', 700], ['oswald', 'Oswald', 'en', 600], ['bebas-neue', 'Bebas Neue', 'en', 400],
        ['anton', 'Anton', 'en', 400], ['archivo-black', 'Archivo Black', 'en', 400], ['allerta-stencil', 'Allerta Stencil', 'en', 400],
        ['saira-stencil-one', 'Saira Stencil One', 'en', 400], ['stardos-stencil', 'Stardos Stencil', 'en', 700], ['big-shoulders-stencil', 'Big Shoulders Stencil', 'en', 800]
    ].map(([id, label, lang, weight]) => ({ id, label, lang, weight, css: lang === 'ar' ? `'FKS ${label}', sans-serif` : `'FKS ${label}', 'FKS Cairo', sans-serif` }));
    W.DEFAULT_FONT = 'cairo';

    // جمل تحفيزية جاهزة: العميل يختار واحدة ويعدّل فيها براحته (كل \n = سطر حروف جديد)
    W.PHRASES = [
        'Successful', 'Dream\nBig', 'Never Give Up', 'Work Hard\nStay Humble', 'Make It\nHappen', 'Stay Focused', 'Good Vibes\nOnly',
        'النجاح رحلة\nمش محطة', 'اصنع فرقًا', 'ابدأ\nولا تتوقف', 'ثق في نفسك', 'خطوة بخطوة', 'حلمك يستاهل'
    ];

    W.MAX_LINES = 3;
    W.MAX_CHARS = 60;
    W.AR_RE = /[؀-ۿ]/;
    W.SIZE = { min: 10, max: 600, def: 120 };          // عرض اليافطة بالسنتي
    W.WALL = { min: 1, max: 20, def: 3 };              // عرض الحيطة اللي في الصورة بالمتر (عشان المقاس يبان حقيقي)
    W.CUT_MARGIN_CM = 0.5;                             // هامش القص حوالين اللوجو المطبوع
    W.MIN_LOGO_SIDE = 120;

    W.fontById = id => W.FONTS.find(f => f.id === id) || W.FONTS[0];
    W.materialById = id => W.MATERIALS.find(m => m.id === id) || W.MATERIALS[0];
    W.mm = v => { const n = Number(v); return W.THICKNESS.includes(n) ? n : W.DEFAULT_MM; };
    W.clamp = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, n)) : def; };
    W.clampWidth = v => Math.round(W.clamp(v, W.SIZE.min, W.SIZE.max, W.SIZE.def));
    W.clampWall = v => Math.round(W.clamp(v, W.WALL.min, W.WALL.max, W.WALL.def) * 10) / 10;
    W.cleanLines = t => String(t || '').replace(/\r/g, '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, W.MAX_LINES).map(s => s.slice(0, W.MAX_CHARS));

    // بيكسل لكل سنتي على صورة الحيطة: عرض الصورة = عرض الحيطة اللي العميل كتبه
    W.pxPerCm = (photoW, wallM) => photoW / (W.clampWall(wallM) * 100);
    // ارتفاع اليافطة بالسنتي من نسبة الشكل
    W.heightCm = (widthCm, aspect) => Math.round(widthCm * aspect * 10) / 10;

    // ---------- الخطين بتوع السلك (للأكريليك المضيء) ----------
    // كل سطر حروف (أو اللوجو) بيتركب على خطين بالعرض، والسلك بيعدي جواهم.
    // box = { x, y, w, h } بتاع السطر. بيرجع خطين فوق وتحت جوه ارتفاع الحروف.
    W.RAIL = { at: [0.3, 0.7], overhang: 0.04, thick: 0.08, minThick: 3 };
    W.railsFor = box => {
        const t = Math.max(W.RAIL.minThick, box.h * W.RAIL.thick), o = box.w * W.RAIL.overhang;
        return W.RAIL.at.map(f => ({ x: box.x - o, y: box.y + box.h * f - t / 2, w: box.w + o * 2, h: t }));
    };

    // ---------- السعر (الأكريليك غير المضيء) ----------
    // من كلام صاحب الورشة (13 ديسمبر): اللوح 2 متر × 1.30 = 2.6 متر مربع. تكلفة اللوح = سعره + تقطيع 1000
    // + دبل فيس ومصنعية 1000 + مصاريف وشحن 500. السعر = مساحة المستطيل اللي فيه التصميم × تكلفة المتر، + 20% مكسب.
    // التطعيم بأكريليك ذهبي: لوحه بـ2000 + تقطيعه 1000، بيتحسب على نفس المساحة.
    W.SHEET = { w: 200, h: 130 };
    W.SHEET_M2 = W.SHEET.w * W.SHEET.h / 10000;
    W.SHEET_PRICE = { 2.5: 2000, 3: 2600, 4: 3000, 6: 5000, 8: 7000, 10: 8000 };   // 2 ملي لسه من غير سعر → بيتأكد
    W.COST = { cut: 1000, labour: 1000, expenses: 500, profit: 0.20, round: 10 };
    W.INLAY = { id: 'gold-mirror', label: 'تطعيم أكريليك ذهبي مراية', sheet: 2000, cut: 1000 };
    // ألوان السطور: لو العميل اختار لون لكل سطر بيرجع لون كل سطر، وغير كده نفس اللون لكل السطور
    W.lineColors = (n, base, perLine, multi) => Array.from({ length: Math.max(0, n) }, (_, i) => W.materialById(multi && perLine && perLine[i] || base).id);
    W.isMultiColor = cols => new Set(cols).size > 1;
    W.round = v => Math.round(v / W.COST.round) * W.COST.round;
    // o = { wCm, hCm, mm, inlay, lit, multi, qty }
    W.price = o => {
        const mm = Number(o.mm), qty = Math.max(1, Math.min(50, parseInt(o.qty, 10) || 1));
        const area = Math.max(0, Number(o.wCm) || 0) * Math.max(0, Number(o.hCm) || 0) / 10000;
        if (!area) return { quote: false, total: 0, unit: 0, area: 0, qty };
        if (o.lit) return { quote: true, reason: 'lit', area, qty };
        // كذا لون في نفس القطعة: سعره لسه ماتأكدش من الورشة → بيتأكد مع العميل
        if (o.multi) return { quote: true, reason: 'multi', area, qty };
        const sheet = W.SHEET_PRICE[mm];
        if (sheet == null) return { quote: true, reason: 'thickness', area, qty };
        const perSheet = sheet + W.COST.cut + W.COST.labour + W.COST.expenses;
        const base = area * perSheet / W.SHEET_M2;
        const inlay = o.inlay ? area * (W.INLAY.sheet + W.INLAY.cut) / W.SHEET_M2 : 0;
        const cost = base + inlay, unit = W.round(cost * (1 + W.COST.profit));
        return { quote: false, area: Math.round(area * 10000) / 10000, perM2: Math.round(perSheet / W.SHEET_M2), base: Math.round(base), inlay: Math.round(inlay), cost: Math.round(cost), unit, qty, total: unit * qty };
    };

    // ---------- اللوجو → فيكتور ----------
    // ماسك الشكل: لو الصورة شفافة ناخد الشفافية، غير كده لون الخلفية = متوسط ألوان الإطار
    W.shapeMask = (data, w, h, opt) => {
        opt = opt || {};
        const m = new Uint8Array(w * h);
        if (opt.alpha) { for (let i = 0; i < w * h; i++) m[i] = data[i * 4 + 3] > 128 ? 1 : 0; }
        else {
            let r = 0, g = 0, b = 0, n = 0;
            const add = i => { r += data[i * 4]; g += data[i * 4 + 1]; b += data[i * 4 + 2]; n++; };
            for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
            for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
            r /= n; g /= n; b /= n;
            const thr = opt.threshold || 90;
            for (let i = 0; i < w * h; i++) {
                if (data[i * 4 + 3] < 128) continue;
                const d = Math.abs(data[i * 4] - r) + Math.abs(data[i * 4 + 1] - g) + Math.abs(data[i * 4 + 2] - b);
                m[i] = d > thr ? 1 : 0;
            }
        }
        if (opt.invert) for (let i = 0; i < w * h; i++) m[i] = m[i] ? 0 : 1;
        return m;
    };
    W.count = m => { let n = 0; for (let i = 0; i < m.length; i++) n += m[i]; return n; };
    W.bbox = (m, w, h) => {
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    // تكبير الشكل بنص قطر r بيكسل (دايرة) — هامش القص
    W.dilate = (m, w, h, r) => {
        if (r <= 0) return m.slice();
        const R = Math.ceil(r), off = [];
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= r * r + 0.01) off.push([dx, dy]);
        // نمشي على الحواف بس عشان يبقى سريع
        const out = m.slice();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x; if (!m[i]) continue;
            if (x > 0 && x < w - 1 && y > 0 && y < h - 1 && m[i - 1] && m[i + 1] && m[i - w] && m[i + w]) continue;
            for (const [dx, dy] of off) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = 1; }
        }
        return out;
    };
    // نقفل الفتحات اللي جوه الشكل (القص بيمشي على الحدود اللي برّه بس)
    W.fillHoles = (m, w, h) => {
        const seen = new Uint8Array(w * h), st = [];
        const push = i => { if (!m[i] && !seen[i]) { seen[i] = 1; st.push(i); } };
        for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (st.length) {
            const i = st.pop(), x = i % w;
            if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w);
        }
        const out = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) out[i] = seen[i] ? 0 : 1;
        return out;
    };
    // نسيب أكبر حتة متصلة بس (القطعة المقصوصة لازم تبقى حتة واحدة)
    W.largestPart = (m, w, h) => {
        const lab = new Int32Array(w * h), sizes = [0]; let best = 0;
        for (let s = 0; s < w * h; s++) {
            if (!m[s] || lab[s]) continue;
            const id = sizes.length, st = [s]; lab[s] = id; let n = 0;
            while (st.length) {
                const i = st.pop(), x = i % w; n++;
                const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < w * (h - 1) ? i + w : -1];
                for (const j of nb) if (j >= 0 && m[j] && !lab[j]) { lab[j] = id; st.push(j); }
            }
            sizes.push(n); if (n > sizes[best]) best = id;
        }
        const out = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) out[i] = lab[i] === best && best ? 1 : 0;
        return out;
    };

    // تقليل ألوان اللوجو (k-means) عشان يبقى ألوان صريحة زي الفيكتور
    const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    W.quantize = (data, mask, w, h, k) => {
        const px = [];
        for (let i = 0; i < w * h; i++) if (mask[i]) px.push(i);
        if (!px.length) return { palette: [], index: new Int16Array(w * h).fill(-1) };
        const step = Math.max(1, Math.floor(px.length / 6000)), sample = [];
        for (let j = 0; j < px.length; j += step) { const i = px[j]; sample.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]); }
        // بداية ثابتة: أبعد نقط عن بعض (نفس النتيجة كل مرة)
        const cs = [sample[0]];
        while (cs.length < k) {
            let far = null, fd = -1;
            for (const p of sample) { const d = Math.min(...cs.map(c => dist2(p, c))); if (d > fd) { fd = d; far = p; } }
            if (fd < 300) break;   // الألوان قريبة من بعض: مش محتاجين أكتر
            cs.push(far);
        }
        let C = cs.map(c => c.slice());
        for (let it = 0; it < 10; it++) {
            const sum = C.map(() => [0, 0, 0, 0]);
            for (const p of sample) { let bi = 0, bd = Infinity; C.forEach((c, i) => { const d = dist2(p, c); if (d < bd) { bd = d; bi = i; } }); const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
            C = C.map((c, i) => sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : c);
        }
        const index = new Int16Array(w * h).fill(-1), area = C.map(() => 0);
        for (const i of px) {
            const p = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
            let bi = 0, bd = Infinity; C.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; bi = j; } });
            index[i] = bi; area[bi]++;
        }
        const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
        // الألوان مترتبة من الأكبر مساحة للأصغر (الكبير يترسم الأول تحت)
        const order = C.map((c, i) => i).filter(i => area[i]).sort((a, b) => area[b] - area[a]);
        const remap = new Int16Array(C.length).fill(-1); order.forEach((o, n) => { remap[o] = n; });
        for (const i of px) index[i] = remap[index[i]];
        return { palette: order.map(i => ({ hex: hex(C[i]), area: area[i] })), index };
    };

    // حدود الشكل كخطوط مقفولة على أركان البيكسل (الجوّه على الشمال) — الخارجي مع عقارب الساعة والفتحات عكسها
    W.trace = (m, w, h) => {
        const W1 = w + 1, out = new Map(), key = (x, y) => y * W1 + x;
        const add = (x0, y0, x1, y1) => { const k = key(x0, y0); let a = out.get(k); if (!a) out.set(k, a = []); a.push([x1, y1]); };
        const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (!on(x, y)) continue;
            if (!on(x, y - 1)) add(x, y, x + 1, y);
            if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
            if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
            if (!on(x - 1, y)) add(x, y + 1, x, y);
        }
        const loops = [];
        for (const [k0, list] of out) {
            while (list.length) {
                const sx = k0 % W1, sy = (k0 - sx) / W1, pts = [[sx, sy]];
                let [cx, cy] = list.pop(), px = sx, py = sy, guard = 0;
                while (!(cx === sx && cy === sy) && guard++ < 4e6) {
                    pts.push([cx, cy]);
                    const nx = out.get(key(cx, cy));
                    if (!nx || !nx.length) break;
                    let pick = 0;
                    if (nx.length > 1) {
                        // عند تلاقي ركنين: ناخد اللفة يمين عشان الحتت اللي بتلمس بعض بالركن تفضل منفصلة
                        const dx = cx - px, dy = cy - py;
                        pick = nx.findIndex(([x, y]) => (x - cx) === -dy && (y - cy) === dx);
                        if (pick < 0) pick = 0;
                    }
                    const [n1, n2] = nx.splice(pick, 1)[0];
                    px = cx; py = cy; cx = n1; cy = n2;
                }
                if (pts.length >= 4) loops.push(pts);
            }
        }
        return loops;
    };
    // تبسيط الخط (Ramer–Douglas–Peucker) على خط مقفول
    W.simplify = (pts, eps) => {
        if (pts.length < 5) return pts.slice();
        const rdp = (a, b, keep) => {
            const [x1, y1] = pts[a], [x2, y2] = pts[b]; let md = 0, mi = -1;
            const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
            for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = i; } }
            if (md > eps && mi > 0) { rdp(a, mi, keep); keep.push(mi); rdp(mi, b, keep); }
        };
        // نقسم الخط المقفول من أبعد نقطة عن البداية
        let far = 0, fd = -1; pts.forEach((p, i) => { const d = (p[0] - pts[0][0]) ** 2 + (p[1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } });
        const keep = [0]; rdp(0, far, keep); keep.push(far);
        const ext = pts.concat([pts[0]]), back = [];
        const rdp2 = (a, b) => {
            const [x1, y1] = ext[a], [x2, y2] = ext[b]; let md = 0, mi = -1;
            const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
            for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * ext[i][0] - dx * ext[i][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = i; } }
            if (md > eps && mi > 0) { rdp2(a, mi); back.push(mi); rdp2(mi, b); }
        };
        rdp2(far, ext.length - 1);
        return keep.concat(back).sort((a, b) => a - b).map(i => pts[i]);
    };
    // مساحة الخط المقفول (موجبة = مع عقارب الساعة على الشاشة)
    W.area = pts => { let a = 0; for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
    // مسار SVG ناعم: منحنيات بين أنصاف الأضلاع، والزوايا الحادة بتفضل حادة
    W.pathD = (loops, s, ox, oy) => {
        s = s || 1; ox = ox || 0; oy = oy || 0;
        const f = v => Math.round(v * 100) / 100, P = p => [f(ox + p[0] * s), f(oy + p[1] * s)];
        return loops.map(pts => {
            const n = pts.length; if (n < 3) return '';
            const mid = i => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
            const sharp = i => {
                const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
                const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
                const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1);
                return cos < 0.35 && Math.hypot(...v1) > 3 && Math.hypot(...v2) > 3;
            };
            let d = `M${P(mid(0)).join(' ')}`;
            for (let i = 1; i <= n; i++) {
                const c = pts[i % n], e = mid(i);
                d += sharp(i % n) ? `L${P(c).join(' ')}L${P(e).join(' ')}` : `Q${P(c).join(' ')} ${P(e).join(' ')}`;
            }
            return d + 'Z';
        }).join('');
    };
    // اللوجو كله: الشكل، الألوان كطبقات فيكتور، وخط القص بهامش
    // بيرجع { w, h, layers:[{hex, d}], cut:{d}, colors, box } بإحداثيات البيكسل
    W.vectorize = (data, w, h, opt) => {
        opt = opt || {};
        const raw = W.shapeMask(data, w, h, opt);
        if (W.count(raw) < 20) return null;
        const box0 = W.bbox(raw, w, h);
        const marginPx = opt.marginPx != null ? opt.marginPx : Math.max(2, Math.round(Math.max(box0.w, box0.h) * 0.025));
        // مساحة زيادة حوالين الشكل عشان هامش القص
        const pad = marginPx + 3, PW = box0.w + pad * 2, PH = box0.h + pad * 2;
        const mask = new Uint8Array(PW * PH), rgba = new Uint8ClampedArray(PW * PH * 4);
        for (let y = 0; y < box0.h; y++) for (let x = 0; x < box0.w; x++) {
            const si = (y + box0.y) * w + x + box0.x, di = (y + pad) * PW + x + pad;
            mask[di] = raw[si]; for (let c = 0; c < 4; c++) rgba[di * 4 + c] = data[si * 4 + c];
        }
        const q = W.quantize(rgba, mask, PW, PH, opt.colors || 6);
        const eps = opt.eps != null ? opt.eps : 0.9;
        const layers = q.palette.map((p, li) => {
            const lm = new Uint8Array(PW * PH);
            for (let i = 0; i < PW * PH; i++) if (q.index[i] === li) lm[i] = 1;
            const loops = W.trace(W.dilate(lm, PW, PH, li ? 0.8 : 0), PW, PH).map(l => W.simplify(l, eps)).filter(l => l.length >= 3 && Math.abs(W.area(l)) >= 2);
            return { hex: p.hex, area: p.area, d: W.pathD(loops) };
        }).filter(l => l.d);
        // القص على الحدود اللي برّه بس. لو اللوجو حتت منفصلة (رمز وكلام) كل حتة بتتقص لوحدها وبتتلزق على الحيطة
        const cutMask = W.fillHoles(W.dilate(mask, PW, PH, marginPx), PW, PH);
        let cutLoops = W.trace(cutMask, PW, PH).map(l => W.simplify(l, Math.max(eps, 1.2))).filter(l => l.length >= 3);
        const big = Math.max(...cutLoops.map(l => Math.abs(W.area(l))));
        cutLoops = cutLoops.filter(l => Math.abs(W.area(l)) >= big * 0.004);
        const cbox = W.bbox(cutMask, PW, PH);
        return { w: PW, h: PH, layers, cut: { d: W.pathD(cutLoops), pieces: cutLoops.length }, colors: layers.map(l => l.hex), box: cbox, marginPx, inkBox: { x: pad, y: pad, w: box0.w, h: box0.h } };
    };
    // ملف SVG للورشة: طبقات الألوان + خط القص أحمر رفيع. widthCm بيحط المقاس الحقيقي.
    W.toSvg = (v, widthCm) => {
        const b = v.box, cm = widthCm ? `width="${widthCm}cm" height="${Math.round(widthCm * b.h / b.w * 100) / 100}cm" ` : '';
        return `<svg xmlns="http://www.w3.org/2000/svg" ${cm}viewBox="${b.x} ${b.y} ${b.w} ${b.h}">` +
            `<g id="print">${v.layers.map(l => `<path fill="${l.hex}" fill-rule="evenodd" d="${l.d}"/>`).join('')}</g>` +
            `<path id="cut" fill="none" stroke="#ff0000" stroke-width="0.6" d="${v.cut.d}"/></svg>`;
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = W;
    else root.FK_WALL = W;
})(typeof window !== 'undefined' ? window : globalThis);
