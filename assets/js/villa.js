// يافطة البيت والفيلا (/villa-sign): الأسعار، ومواصفات الطلب، ورسمة اليافطة اللي بتوصل للورشة
// الحسابات والمواصفات دوال صافية (tools/tests/villa.test.js)، والرسم على canvas في المتصفح بس
(function (root) {
    const V = {};

    // hidePrice: true = العميل بيشوف «السعر في الخاص»، وصاحب الشغل بس اللي بيشوف السعر المتسجل جوه الطلب
    V.product = Object.freeze({ price: 2000, voltage12Extra: 200, hidePrice: true, size: '25 × 25 سم', material: 'أكريليك شفاف 8 مم درجة أولى', lighting: 'Warm White' });
    // مثال مؤكد للستانلس (رقمين بارتفاع 50 سم)، وباقي المقاسات بعرض سعر
    V.steel = Object.freeze({ ratePerMeter: 4000, exampleHeight: 50, exampleDigits: 2, examplePrice: 2500, material: 'ستانلس ستيل مجسم', lighting: 'Warm White' });
    V.SHAPES = { stainless: 'أرقام ستانلس مجسمة', house: 'شكل البيت', modern: 'مستطيل مودرن', round: 'دائري', classic: 'كلاسيكي' };
    V.SCREWS = { silver: 'فضي', gold: 'ذهبي', black: 'أسود' };
    V.LAYERS = [{ key: 'name', label: 'الاسم' }, { key: 'num', label: 'الرقم' }, { key: 'extra', label: 'السطر الثالث' }];

    const isSteel = S => S.mode === 'steel';
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    V.shape = S => (isSteel(S) ? 'stainless' : S.shape);
    V.sizeText = S => (isSteel(S) ? `ارتفاع الرقم ${S.size} سم` : `${S.size} × ${S.size} سم`);

    // السعر المتسجل، أو null لو المقاس ده محتاج عرض سعر
    V.price = S => {
        const digits = String(S.num || '').trim().length;
        const base = !isSteel(S) && S.size === 25 ? V.product.price
            : isSteel(S) && S.size === V.steel.exampleHeight && digits === V.steel.exampleDigits ? V.steel.examplePrice : null;
        return base === null ? null : base + (S.power === '12' ? V.product.voltage12Extra : 0);
    };
    // السعر اللي العميل شافه فعلًا (null = لسه هنبعتهوله)
    V.shownPrice = S => (V.product.hidePrice ? null : V.price(S));

    V.error = S => {
        if (isSteel(S)) return /^[0-9٠-٩۰-۹]{1,4}$/.test(S.num) ? '' : 'اكتب رقم الفيلا (من رقم واحد إلى أربعة أرقام).';
        return S.name || S.num || S.extra ? '' : 'اكتب الاسم أو الرقم عشان نقدر نجهّز طلبك.';
    };

    V.title = S => (isSteel(S) ? `أرقام ستانلس مضيئة «${S.num}» ارتفاع ${S.size} سم` : `يافطة بيت أكريليك ${V.SHAPES[S.shape]} ${S.size}×${S.size} سم`);

    // كل سطر بكلامه وخطه وحجمه ومكانه بالظبط (S.layers من الصفحة: [{ key, text, font, size, x, y }])
    const layerLine = l => `«${l.text}» — خط ${l.font} — حجم ${l.size} — مكان ${Math.round(l.x)}%، ${Math.round(l.y)}%`;
    V.designSpecs = S => [
        { k: 'الشكل', v: V.SHAPES[V.shape(S)] }, { k: 'المقاس', v: V.sizeText(S) },
        { k: 'الخامة', v: isSteel(S) ? V.steel.material : V.product.material },
        { k: 'الإضاءة', v: `${isSteel(S) ? V.steel.lighting : V.product.lighting} — ${S.power} فولت` }
    ].concat(isSteel(S) ? [] : [{ k: 'مسامير البصمة', v: `${S.screwCount} — ${V.SCREWS[S.screwColor] || S.screwColor}` }])
        .concat(S.layers.map(l => ({ k: (V.LAYERS.find(x => x.key === l.key) || {}).label || l.key, v: layerLine(l) })));

    // الطلب اللي بيوصل لصاحب الشغل
    V.specs = S => {
        const known = V.price(S), shown = V.shownPrice(S);
        return V.designSpecs(S).concat([{
            k: 'السعر', v: shown !== null ? `${money(shown)} (العميل شافه)`
                : known !== null ? `العميل ما شافش السعر. المتسجل عندنا ${money(known)}، أكّده معاه قبل التنفيذ` : 'المقاس ده محتاج عرض سعر، والعميل مستني السعر'
        }]);
    };
    V.item = (S, { image = '', imageDay = '' } = {}) => {
        const shown = V.shownPrice(S);
        return {
            id: isSteel(S) ? 'villa-steel' : 'villa-' + S.shape, name: V.title(S), qty: 1,
            image, imageLabel: 'اليافطة منوّرة', imageBack: imageDay, imageBackLabel: imageDay ? 'من غير إضاءة' : '',
            option: [V.sizeText(S), isSteel(S) ? V.steel.material : V.product.material, S.power + ' فولت'].join(' — '),
            note: `${V.title(S)} — ${S.layers.map(l => l.text).join(' / ')}`,
            specs: V.specs(S), isLink: false, priceText: shown === null ? '' : String(shown), finalPrice: shown === null ? 0 : shown
        };
    };
    // نسخة من التصميم تتحفظ مع الطلب
    V.record = S => ({
        mode: S.mode, shape: V.shape(S), size: S.size, power: S.power, screws: isSteel(S) ? null : { count: S.screwCount, color: S.screwColor },
        layers: S.layers.map(l => ({ key: l.key, text: l.text, font: l.font, size: l.size, x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10 })),
        listPrice: V.price(S), priceShown: V.shownPrice(S) !== null
    });
    V.waText = (S, ref) => [
        ref ? `السلام عليكم، عملت طلب ${isSteel(S) ? 'أرقام ستانلس مضيئة' : 'يافطة بيت أو فيلا'} من الموقع ورقمه ${ref}`
            : `السلام عليكم، عايز أطلب ${isSteel(S) ? 'أرقام ستانلس مضيئة' : 'يافطة بيت أو فيلا'} من فكرة خشبة.`,
        ...V.designSpecs(S).map(s => `${s.k}: ${s.v}`),
        V.shownPrice(S) !== null ? `السعر: ${money(V.shownPrice(S))}` : ''
    ].filter(Boolean).join('\n');

    // ---------- الرسم ----------
    // نفس نقط شكل البيت اللي في clip-path بتاع الصفحة
    const HOUSE = [[50, 0], [72, 23], [72, 9], [85, 9], [85, 37], [100, 55], [91, 55], [91, 100], [9, 100], [9, 55], [0, 55]];
    const dirOf = t => (/[\u0590-\u08FF]/.test((String(t).match(/[A-Za-z\u0590-\u08FF]/) || [''])[0]) ? 'rtl' : 'ltr');
    // تقسيم السطر الطويل زي المعاينة (أقصى عرض 69% من اليافطة)
    V.wrap = (text, max, measure) => {
        const out = []; let line = '';
        String(text).split(/\s+/).filter(Boolean).forEach(w => {
            const next = line ? line + ' ' + w : w;
            if (line && measure(next) > max) { out.push(line); line = w; } else line = next;
        });
        return line ? out.concat(line) : out;
    };
    function platePath(c, shape, x, y, w, h) {
        c.beginPath();
        if (shape === 'house') HOUSE.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + w * px / 100, y + h * py / 100));
        else if (shape === 'round') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        else if (shape === 'classic') {
            const rx = w * 0.48, ry = h * 0.48, r = w * 0.1;
            c.moveTo(x, y + ry); c.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
            c.lineTo(x + w - rx, y); c.ellipse(x + w - rx, y + ry, rx, ry, 0, Math.PI * 1.5, Math.PI * 2);
            c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
        } else {
            const r = w * 0.08;
            c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
        }
        c.closePath();
    }
    V.steelFont = (size, digits) => Math.min(84, (size / 21) * Math.min(64, 125 / Math.max(2, digits || 2)));
    // بيرسم اليافطة لوحدها (من غير صورة بيت العميل) — lit: منوّرة ولا لأ
    V.draw = (canvas, S, lit) => {
        const W = canvas.width = 720, H = canvas.height = 620, c = canvas.getContext('2d');
        const bg = c.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, lit ? '#3a322a' : '#d9d2c6'); bg.addColorStop(1, lit ? '#221c17' : '#b9b0a2');
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        const shape = V.shape(S), pw = 480, ph = shape === 'modern' ? pw / 1.4 : pw, x = (W - pw) / 2, y = 38 + (pw - ph) / 2;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (shape === 'stainless') {
            const l = S.layers[0] || { text: '' };
            c.font = `${l.weight || 800} ${V.steelFont(l.size, String(l.text).length) * pw / 100}px ${l.css || 'Cairo, sans-serif'}`;
            c.direction = 'ltr';
            if (lit) { c.shadowColor = '#ffc565'; c.shadowBlur = 46; c.fillStyle = '#ffd894'; c.fillText(l.text, W / 2, y + ph / 2); }
            c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 4; c.shadowOffsetY = 3;
            const g = c.createLinearGradient(0, y + ph * 0.2, 0, y + ph * 0.8); g.addColorStop(0, '#eef1f0'); g.addColorStop(0.5, '#b9bdbe'); g.addColorStop(1, '#8b9092');
            c.fillStyle = g; c.fillText(l.text, W / 2, y + ph / 2);
        } else {
            platePath(c, shape, x, y, pw, ph);
            if (lit) { c.save(); c.shadowColor = '#ffbe4c'; c.shadowBlur = 40; c.strokeStyle = '#ffe0a0'; c.lineWidth = 6; c.stroke(); c.restore(); }
            c.fillStyle = lit ? 'rgba(255,238,205,.82)' : 'rgba(255,255,255,.72)'; c.fill();
            c.strokeStyle = lit ? '#ffe0a0' : '#ffffff'; c.lineWidth = 4; c.stroke();
            const tone = { silver: ['#ffffff', '#777a7d'], gold: ['#fff3b9', '#a0742a'], black: ['#777777', '#101010'] }[S.screwColor] || ['#ffffff', '#777a7d'];
            (String(S.screwCount) === '4' ? [46, 64] : [64]).forEach(top => [13, 87].forEach(left => {
                const sx = x + pw * left / 100, sy = y + ph * top / 100, r = pw * 0.03, g = c.createRadialGradient(sx - r / 3, sy - r / 3, 1, sx, sy, r);
                g.addColorStop(0, tone[0]); g.addColorStop(1, tone[1]); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill();
            }));
            c.fillStyle = '#191510';
            S.layers.forEach(l => {
                const fs = l.size * pw / 100;
                c.font = `${l.weight || 700} ${fs}px ${l.css || 'Cairo, sans-serif'}`; c.direction = dirOf(l.text);
                const rows = V.wrap(l.text, pw * 0.69, t => c.measureText(t).width), cx = x + pw * l.x / 100, cy = y + ph * l.y / 100;
                rows.forEach((t, i) => c.fillText(t, cx, cy + (i - (rows.length - 1) / 2) * fs * 1.1, pw * 0.8));
            });
        }
        c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
        c.fillStyle = lit ? '#f3e3c3' : '#2a241c'; c.font = '700 26px Cairo, sans-serif'; c.direction = 'rtl';
        c.fillText(`${V.SHAPES[shape]} — ${V.sizeText(S)}`, W / 2, H - 42);
        return canvas;
    };

    root.FK_VILLA = V;
    if (typeof module !== 'undefined' && module.exports) module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
