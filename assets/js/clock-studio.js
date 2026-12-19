// صفحة استوديو الساعات (/clock): العميل يختار نوع الساعة (آيات قرآنية، أرقام بارزة على الحيطة، تروس مضيئة، نيون)
// والخامة والمقاس والإضاءة، ويشوفها على حيطة بعقارب شغّالة بالوقت الحقيقي، ويطلبها أو يبعت التفاصيل واتساب.
document.addEventListener('DOMContentLoaded', function () {
    FK.renderChrome('clock');
    const $ = id => document.getElementById(id);
    const C = window.FK_CLOCK;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
    const TAU = Math.PI * 2;

    let S = C.normalize({ style: C.DEFAULT_STYLE, verse: C.DEFAULT_VERSE, verseFont: C.DEFAULT_VERSE_FONT, neon: 'warm' });
    const V = { wall: 'paint', night: false, scale: false }; // المعاينة بس، مش جزء من الطلب
    const cv = $('cv'), g = cv.getContext('2d'), CW = cv.width, CH = cv.height;
    let STATIC = null;

    $('studioWa').href = FK.waLink('السلام عليكم، عندي سؤال عن الساعات');
    $('customerGov').innerHTML = FK.govOptions();
    const markImg = new Image(); markImg.src = '/assets/img/brand/logo-192.png'; markImg.onload = () => rebuild();

    // ---------- الحيطان ----------
    const WALLS = [['paint', 'بيج', '#d8cfc1'], ['white', 'أبيض', '#ecebe7'], ['gray', 'رمادي', '#8e9196'], ['dark', 'غامق', '#2b2b2e'], ['wood', 'خشب', '#7a5535']];
    function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
    const wallCache = {};
    function wallCanvas(id) {
        if (wallCache[id]) return wallCache[id];
        const c = mk(CW, CH), x = c.getContext('2d'), w = WALLS.find(a => a[0] === id) || WALLS[0], r = rnd(id.length * 977 + 13);
        x.fillStyle = w[2]; x.fillRect(0, 0, CW, CH);
        if (id === 'wood') {
            const n = 9, sw = CW / n;
            for (let i = 0; i < n; i++) {
                const k = 0.82 + r() * 0.3; x.fillStyle = `rgb(${Math.round(122 * k)},${Math.round(85 * k)},${Math.round(53 * k)})`; x.fillRect(i * sw, 0, sw - 3, CH);
                x.strokeStyle = 'rgba(40,22,10,.18)'; x.lineWidth = 1.4;
                for (let j = 0; j < 7; j++) { const gx = i * sw + r() * sw; x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + 8, CH * .3, gx - 8, CH * .6, gx + 4, CH); x.stroke(); }
            }
        }
        const d = x.getImageData(0, 0, CW, CH), p = d.data;
        for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * 9; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
        x.putImageData(d, 0, 0);
        const v = x.createRadialGradient(CW / 2, CH * .42, CW * .15, CW / 2, CH / 2, CW * .78);
        v.addColorStop(0, 'rgba(255,255,255,.08)'); v.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = v; x.fillRect(0, 0, CW, CH);
        return (wallCache[id] = c);
    }

    // ---------- الخامات ----------
    const MIRROR = {
        'gold-mirror': ['#5f4b2d', '#c9a45e', '#fff1c4', '#ae8336', '#6e5328', '#d7b26a', '#fadf8f', '#8a6a33'],
        'silver-mirror': ['#55595f', '#c3c7cc', '#ffffff', '#a3a8ae', '#686c72', '#cdd1d5', '#ffffff', '#80858b']
    };
    // للكلام والأرقام الصغيرة: نفس المراية بس أفتح عشان تتقري
    const MIRROR_TEXT = {
        'gold-mirror': ['#b58b3c', '#f1d488', '#fff3cf', '#d4ab5c', '#f6dc96', '#c99d4a'],
        'silver-mirror': ['#9aa0a6', '#e4e7ea', '#ffffff', '#c3c7cc', '#f1f3f5', '#a9aeb4']
    };
    const hexA = h => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},A)`; };
    // لون/جراديانت الخامة جوه دايرة نص قطرها R حوالين (cx,cy)
    function matFill(x, id, cx, cy, R, text) {
        if (MIRROR[id]) {
            const gr = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R), s = (text ? MIRROR_TEXT : MIRROR)[id];
            s.forEach((c, i) => gr.addColorStop(i / (s.length - 1), c)); return gr;
        }
        if (id === 'wood') { const gr = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, '#a8784a'); gr.addColorStop(.45, '#d2a777'); gr.addColorStop(1, '#9b6b3f'); return gr; }
        if (id === 'wood-dark') { const gr = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, '#3b2618'); gr.addColorStop(.45, '#6b4628'); gr.addColorStop(1, '#2f1e13'); return gr; }
        if (id === 'white') return '#f4f3ee';
        return '#151515';
    }
    const isWood = id => /^wood/.test(id);
    function woodGrain(x, cx, cy, R, dark) {
        x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
        const r = rnd(Math.round(R)); x.strokeStyle = dark ? 'rgba(0,0,0,.22)' : 'rgba(90,50,20,.18)'; x.lineWidth = Math.max(1, R / 220);
        for (let i = 0; i < 26; i++) { const y = cy - R + (i + r()) * (2 * R / 26); x.beginPath(); x.moveTo(cx - R, y); x.bezierCurveTo(cx - R / 3, y + (r() - .5) * R * .08, cx + R / 3, y + (r() - .5) * R * .08, cx + R, y + (r() - .5) * R * .05); x.stroke(); }
        x.restore();
    }

    // ---------- رسم الساعة ----------
    const glowOn = () => V.night;
    const accentFont = (st) => st === 'standoff' && S.numbers === 'words' ? "700 1px 'FKS Poppins', sans-serif" : "800 1px 'FKS Montserrat', sans-serif";
    const fontPx = (f, px) => f.replace('1px', px.toFixed(1) + 'px');

    function ornament(x, cx, cy, r, fill) {
        // نجمة تمانية (۞) مرسومة بالخطوط عشان تبان في أي خط
        x.save(); x.translate(cx, cy); x.fillStyle = fill;
        for (let k = 0; k < 2; k++) { x.save(); x.rotate(k * Math.PI / 4); x.fillRect(-r * .72, -r * .72, r * 1.44, r * 1.44); x.restore(); }
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, r * .42, 0, TAU); x.fill();
        x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(0, 0, r * .2, 0, TAU); x.fill(); x.restore();
    }
    function ayahMark(x, r, fill) { // علامة نهاية الآية (دايرة صغيرة)
        x.save(); x.strokeStyle = fill; x.fillStyle = fill; x.lineWidth = r * .22; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, r * .28, 0, TAU); x.fill(); x.restore();
    }

    // الآية حوالين الدايرة: كلمة كلمة عشان الحروف العربي تفضل متشبّكة، تبدأ شمال الزخرفة اللي فوق وتلف عكس عقارب الساعة
    function verseRing(x, cx, cy, rText, R, fill) {
        const words = C.verseWords(S.verse), vf = C.verseFontById(S.verseFont), gap = 0.36;
        const fontAt = px => `${vf.weight} ${px.toFixed(1)}px ${vf.css}`;
        let f = R * 0.13;
        x.font = fontAt(f);
        const mark = f * 0.62;
        const widths = () => words.map(w => w === C.AYAH_MARK ? mark : x.measureText(w).width);
        let ws = widths(), sp = f * 0.32, total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1), avail = rText * (TAU - gap);
        if (total > avail) { f = f * avail / total; x.font = fontAt(f); ws = widths().map((w, i) => words[i] === C.AYAH_MARK ? f * .62 : w); sp = f * .32; total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1); }
        sp += (avail - total) / Math.max(1, words.length - 1); // توزيع الفراغ بالتساوي
        x.save(); x.fillStyle = fill; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
        let a = -Math.PI / 2 - gap / 2;
        words.forEach((w, i) => {
            const half = ws[i] / 2 / rText; a -= half;
            x.save(); x.translate(cx + rText * Math.cos(a), cy + rText * Math.sin(a)); x.rotate(a + Math.PI / 2);
            if (w === C.AYAH_MARK) ayahMark(x, f * .28, fill); else x.fillText(w, 0, 0);
            x.restore();
            a -= half + sp / rText;
        });
        x.restore();
        ornament(x, cx, cy - rText, f * .42, fill);
        return f;
    }

    function markers(x, cx, cy, r, size, fill, opts) {
        opts = opts || {};
        const labels = C.labels(S.numbers), arDigits = C.isArabicDigits(S.numbers);
        x.save(); x.fillStyle = fill; x.strokeStyle = fill; x.textAlign = 'center'; x.textBaseline = 'middle';
        for (let i = 0; i < 12; i++) {
            const a = i / 12 * TAU - Math.PI / 2, px = cx + r * Math.cos(a), py = cy + r * Math.sin(a), t = labels[i];
            if (t == null) {
                if (S.numbers === 'lines' || opts.lines) {
                    const L = (i % 3 === 0 ? 1.4 : .8) * size; x.lineWidth = size * (i % 3 === 0 ? .2 : .12); x.lineCap = 'round';
                    x.beginPath(); x.moveTo(cx + (r - L / 2) * Math.cos(a), cy + (r - L / 2) * Math.sin(a)); x.lineTo(cx + (r + L / 2) * Math.cos(a), cy + (r + L / 2) * Math.sin(a)); x.stroke();
                } else { x.beginPath(); x.arc(px, py, size * (i % 3 === 0 ? .22 : .13), 0, TAU); x.fill(); }
                continue;
            }
            const words = t.length > 3 && !/^[IVX]+$/.test(t);
            const px2 = words ? size * .6 : size;
            x.font = arDigits ? `700 ${px2 * 1.05}px 'FKS Cairo', 'Cairo', sans-serif` : opts.font ? fontPx(opts.font, px2) : `800 ${px2}px 'FKS Montserrat', sans-serif`;
            x.save(); x.translate(px, py);
            if (opts.radial) x.rotate(a + Math.PI / 2);
            x.direction = arDigits ? 'rtl' : 'ltr'; x.fillText(t, 0, 0); x.restore();
        }
        x.restore();
    }

    function gear(x, cx, cy, r, teeth, fill, rot) {
        x.save(); x.translate(cx, cy); x.rotate(rot || 0); x.fillStyle = fill; x.beginPath();
        const ri = r * .84;
        for (let i = 0; i < teeth; i++) {
            const a0 = i / teeth * TAU, a1 = (i + .25) / teeth * TAU, a2 = (i + .5) / teeth * TAU, a3 = (i + .75) / teeth * TAU;
            x.lineTo(ri * Math.cos(a0), ri * Math.sin(a0)); x.lineTo(r * Math.cos(a1), r * Math.sin(a1)); x.lineTo(r * Math.cos(a2), r * Math.sin(a2)); x.lineTo(ri * Math.cos(a3), ri * Math.sin(a3));
        }
        x.closePath(); x.fill();
        x.globalCompositeOperation = 'destination-out';
        x.beginPath(); x.arc(0, 0, r * .22, 0, TAU); x.fill();
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.beginPath(); x.arc(r * .55 * Math.cos(a), r * .55 * Math.sin(a), r * .14, 0, TAU); x.fill(); }
        x.restore();
    }

    function shadowed(x, depth, fn) {
        x.save();
        x.shadowColor = V.night ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.38)'; x.shadowBlur = depth * 2.2; x.shadowOffsetX = depth * .5; x.shadowOffsetY = depth;
        fn(); x.restore();
    }
    function halo(x, cx, cy, r, color, k) {
        const gr = x.createRadialGradient(cx, cy, r * .7, cx, cy, r * 1.35);
        gr.addColorStop(0, color.replace('A', String(.75 * k))); gr.addColorStop(.45, color.replace('A', String(.28 * k))); gr.addColorStop(1, color.replace('A', '0'));
        x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r * 1.4, 0, TAU); x.fill(); x.restore();
    }

    // الساعة من غير العقارب (بتترسم مرة لما التصميم يتغير)
    function drawClockFace(x, cx, cy, R) {
        const st = S.style, depth = Math.max(3, R * .03);
        if (st === 'quran') {
            if (S.light === 'halo' && glowOn()) halo(x, cx, cy, R, 'rgba(255,214,150,A)', 1);
            shadowed(x, depth, () => { x.fillStyle = matFill(x, S.base, cx, cy, R); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); });
            if (isWood(S.base)) woodGrain(x, cx, cy, R, S.base === 'wood-dark');
            x.save(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = Math.max(1, R * .008); x.beginPath(); x.arc(cx, cy, R - x.lineWidth / 2, 0, TAU); x.stroke(); x.restore();
            const fill = matFill(x, S.accent, cx, cy, R, true);
            const f = verseRing(x, cx, cy, R * .82, R, fill);
            x.save(); x.strokeStyle = fill; x.lineWidth = Math.max(1.5, R * .012);
            x.beginPath(); x.arc(cx, cy, R * .82 - f * 1.05, 0, TAU); x.stroke(); x.restore();
            markers(x, cx, cy, R * .82 - f * 1.05 - R * .1, R * .1, fill);
            if (S.center) centerText(x, cx, cy + R * .3, R * .62, R * .1, fill);
        } else if (st === 'standoff') {
            const fill = matFill(x, S.accent, cx, cy, R);
            if (S.light === 'halo' && glowOn()) {
                const labels = C.labels(S.numbers);
                for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; halo(x, cx + R * .86 * Math.cos(a), cy + R * .86 * Math.sin(a), R * (labels[i] && labels[i].length > 3 ? .14 : .09), 'rgba(255,214,150,A)', .8); }
                halo(x, cx, cy, R * .12, 'rgba(255,214,150,A)', .8);
            }
            shadowed(x, depth * .8, () => {
                markers(x, cx, cy, R * .86, R * .17, fill, { font: accentFont('standoff') });
                x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, R * .12, 0, TAU); x.fill();
            });
            if (S.center) centerText(x, cx, cy + R * .3, R * .9, R * .1, fill);
        } else if (st === 'gears') {
            const lit = S.light === 'ring';
            shadowed(x, depth, () => { x.fillStyle = matFill(x, S.base, cx, cy, R); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); });
            if (isWood(S.base)) woodGrain(x, cx, cy, R, S.base === 'wood-dark');
            // حلقة الأكريليك اللي فيها الليد
            const r1 = R * .9, r2 = R * .7;
            x.save(); x.beginPath(); x.arc(cx, cy, r1, 0, TAU); x.arc(cx, cy, r2, 0, TAU, true);
            const ringG = x.createRadialGradient(cx, cy, r2, cx, cy, r1);
            if (lit) { ringG.addColorStop(0, '#fffaf0'); ringG.addColorStop(.5, '#ffffff'); ringG.addColorStop(1, '#fff6e2'); } else { ringG.addColorStop(0, '#e9e6df'); ringG.addColorStop(1, '#d9d5cc'); }
            x.fillStyle = ringG; x.fill(); x.restore();
            if (lit && glowOn()) { halo(x, cx, cy, r1, 'rgba(255,248,230,A)', .9); }
            markers(x, cx, cy, (r1 + r2) / 2, (r1 - r2) * .62, matFill(x, S.accent, cx, cy, R, true), { radial: S.numbers === 'roman' });
            // القرص اللي جوه بالتروس
            x.save(); x.beginPath(); x.arc(cx, cy, r2 - R * .015, 0, TAU); x.fillStyle = '#f3f0ea'; x.fill(); x.clip();
            const gf = matFill(x, S.base === 'white' ? 'wood-dark' : S.base, cx, cy, R), af = matFill(x, S.accent, cx, cy, R);
            const G = [[-.32, -.25, .26, 14, gf], [.3, -.3, .2, 11, gf], [.28, .28, .27, 15, gf], [-.3, .3, .2, 11, gf], [-.02, .5, .14, 9, gf], [-.52, 0, .13, 9, gf]];
            shadowed(x, depth * .5, () => { G.forEach(([dx, dy, rr, t, f], i) => gear(x, cx + dx * R, cy + dy * R, rr * R, t, f, i * .3)); gear(x, cx, cy, .2 * R, 12, af, .1); });
            x.restore();
            x.save(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = Math.max(1, R * .01); x.beginPath(); x.arc(cx, cy, r2, 0, TAU); x.stroke(); x.beginPath(); x.arc(cx, cy, r1, 0, TAU); x.stroke(); x.restore();
            if (S.center) centerText(x, cx, cy + R * .5, R * .5, R * .07, af);
        } else if (st === 'neon') {
            const col = C.neonById(S.neon).hex;
            // قرص أكريليك شفاف
            shadowed(x, depth * .6, () => { x.fillStyle = 'rgba(255,255,255,.10)'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); });
            x.save(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = Math.max(1.5, R * .01); x.beginPath(); x.arc(cx, cy, R - x.lineWidth, 0, TAU); x.stroke();
            const hl = x.createLinearGradient(cx - R, cy - R, cx + R * .2, cy + R * .2); hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = hl; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); x.restore();
            // الأرقام محفورة على الأكريليك
            markers(x, cx, cy, R * .62, R * .15, V.night ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.78)', { lines: S.numbers !== 'lines' });
            if (S.center) centerText(x, cx, cy + R * .3, R * .6, R * .09, V.night ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.82)');
            if (V.night) halo(x, cx, cy, R * .86, hexA(col), .55);
            neonRing(x, cx, cy, R * .86, R, col);
        }
    }
    function neonRing(x, cx, cy, r, R, col) {
        const w = Math.max(2, R * .028);
        x.save(); x.globalCompositeOperation = 'lighter';
        const passes = V.night ? [[w * 9, .16], [w * 4.5, .3], [w * 2, .55]] : [[w * 3.5, .18], [w * 1.8, .35]];
        passes.forEach(([lw, al]) => { x.strokeStyle = col; x.globalAlpha = al; x.lineWidth = lw; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); });
        x.restore();
        x.save(); x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = w * .38; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); x.restore();
    }
    function centerText(x, cx, cy, maxW, size, fill) {
        x.save(); x.fillStyle = fill; x.textAlign = 'center'; x.textBaseline = 'middle';
        const ar = /[؀-ۿ]/.test(S.center); x.direction = ar ? 'rtl' : 'ltr';
        let px = size; const fam = ar ? "'FKS Aref Ruqaa', serif" : "'FKS Poppins', sans-serif";
        x.font = `700 ${px}px ${fam}`; const w = x.measureText(S.center).width; if (w > maxW) { px *= maxW / w; x.font = `700 ${px}px ${fam}`; }
        x.fillText(S.center, cx, cy); x.restore();
    }

    function drawHands(x, cx, cy, R, now) {
        const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds();
        const ah = (h + m / 60) / 12 * TAU - Math.PI / 2, am = (m + s / 60) / 60 * TAU - Math.PI / 2, as = s / 60 * TAU - Math.PI / 2;
        const st = S.style;
        const handFill = st === 'neon' ? (V.night ? '#f4f4f4' : '#1d1d1f') : st === 'standoff' ? matFill(x, S.accent === 'white' ? 'white' : S.accent, cx, cy, R) : matFill(x, S.accent, cx, cy, R);
        const L = st === 'standoff' ? [.5, .72] : st === 'gears' ? [.42, .6] : [.46, .66];
        const W = R * (st === 'standoff' ? .035 : .028);
        const hand = (a, len, w, tail) => {
            x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath();
            x.moveTo(-R * tail, -w * .6); x.lineTo(R * len * .92, -w * .35); x.lineTo(R * len, 0); x.lineTo(R * len * .92, w * .35); x.lineTo(-R * tail, w * .6); x.closePath(); x.fill(); x.restore();
        };
        x.save(); x.fillStyle = handFill;
        x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = R * .02; x.shadowOffsetX = R * .006; x.shadowOffsetY = R * .012;
        hand(ah, L[0], W * 1.25, .08); hand(am, L[1], W, .1);
        x.restore();
        x.save(); x.strokeStyle = st === 'neon' ? C.neonById(S.neon).hex : '#b3261e'; x.lineWidth = Math.max(1, R * .008); x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx - R * .12 * Math.cos(as), cy - R * .12 * Math.sin(as)); x.lineTo(cx + R * L[1] * 1.05 * Math.cos(as), cy + R * L[1] * 1.05 * Math.sin(as)); x.stroke();
        x.fillStyle = handFill; x.beginPath(); x.arc(cx, cy, R * .035, 0, TAU); x.fill(); x.restore();
    }

    // ---------- المشهد ----------
    function layout() {
        if (!V.scale) return { cx: CW / 2, cy: CH / 2, R: CW * .4, k: (CW * .8) / S.size };
        const k = CW / 260; // الصورة كلها ٢٦٠ سم عرض حيطة
        const sofaTop = CH - 88 * k, R = S.size / 2 * k;
        return { cx: CW / 2, cy: sofaTop - 30 * k - R, R, k, sofaTop };
    }
    function sofa(x, L) {
        const k = L.k, w = 200 * k, h = 88 * k, sx = (CW - w) / 2, sy = L.sofaTop;
        x.save(); x.fillStyle = V.night ? '#1c1d22' : '#5b6170';
        const rr = (X, Y, W, H, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, r) : x.rect(X, Y, W, H); x.fill(); };
        rr(sx + 10 * k, sy, w - 20 * k, h * .55, 8 * k); rr(sx, sy + h * .35, 18 * k, h * .45, 6 * k); rr(sx + w - 18 * k, sy + h * .35, 18 * k, h * .45, 6 * k);
        x.fillStyle = V.night ? '#24262c' : '#6c7282'; rr(sx + 14 * k, sy + h * .42, w - 28 * k, h * .38, 6 * k);
        x.fillStyle = V.night ? '#111' : '#3a3f4b'; x.fillRect(sx + 10 * k, sy + h * .8, w - 20 * k, h * .2);
        x.restore();
        x.save(); x.fillStyle = V.night ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.55)'; x.font = `700 ${Math.round(CW * .022)}px 'Cairo', sans-serif`; x.textAlign = 'center'; x.direction = 'rtl';
        x.fillText('كنبة ٢ متر للمقارنة', CW / 2, CH - 10); x.restore();
    }
    function watermark(x) {
        const s = CW * .075, pad = CW * .025;
        x.save(); x.globalAlpha = .45;
        if (markImg.complete && markImg.naturalWidth) x.drawImage(markImg, pad, CH - s - pad, s, s);
        x.fillStyle = V.night ? '#fff' : (V.wall === 'dark' ? '#fff' : '#111'); x.font = `700 ${Math.round(CW * .022)}px 'Cairo', sans-serif`; x.textBaseline = 'middle'; x.direction = 'ltr'; x.textAlign = 'left';
        x.fillText('fakret5shba.com', pad + s + 8, CH - pad - s / 2); x.restore();
    }
    function dimLabel(x) {
        const st = C.styleById(S.style);
        const t = S.style === 'standoff' ? `المساحة على الحيطة: قطر ${S.size} سم` : `قطر الساعة ${S.size} سم`;
        // على الشمال فوق، عشان أزرار المعاينة على اليمين
        x.save(); x.font = `800 ${Math.round(CW * .026)}px 'Cairo', sans-serif`; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
        const w = x.measureText(t).width + 28, pad = CW * .025, hh = CW * .05;
        x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.roundRect ? x.roundRect(pad, pad, w, hh, 999) : x.rect(pad, pad, w, hh); x.fill();
        x.fillStyle = '#fff'; x.fillText(t, pad + w / 2, pad + hh / 2 + 1); x.restore();
        void st;
    }
    // كل حاجة غير العقارب
    function paintStatic(x, w, h) {
        x.drawImage(wallCanvas(V.wall), 0, 0, w, h);
        if (V.night) { x.fillStyle = 'rgba(4,5,10,.9)'; x.fillRect(0, 0, w, h); }
        const L = layout();
        if (V.scale) sofa(x, L);
        drawClockFace(x, L.cx, L.cy, L.R);
        dimLabel(x);
        watermark(x);
        return L;
    }
    let LAY = null;
    function rebuild() {
        STATIC = STATIC || mk(CW, CH);
        const x = STATIC.getContext('2d'); x.clearRect(0, 0, CW, CH);
        LAY = paintStatic(x, CW, CH);
        frame();
    }
    function frame() {
        if (!STATIC || !LAY) return;
        g.clearRect(0, 0, CW, CH); g.drawImage(STATIC, 0, 0);
        drawHands(g, LAY.cx, LAY.cy, LAY.R, new Date());
    }
    setInterval(frame, 1000);
    // صورة للطلب (نهار أو ليل)
    function snapshot(night) {
        const keep = V.night, keepScale = V.scale; V.night = night; V.scale = false;
        const c = mk(CW, CH), x = c.getContext('2d'), L = paintStatic(x, CW, CH);
        const t = new Date(); t.setHours(10, 9, 30); drawHands(x, L.cx, L.cy, L.R, t);
        V.night = keep; V.scale = keepScale;
        const k = Math.min(1, 800 / CW), o = mk(CW * k, CH * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
        return o.toDataURL('image/jpeg', .82);
    }

    // ---------- الاختيارات ----------
    function set(patch) { S = C.normalize(Object.assign({}, S, patch)); renderAll(); }
    const radio = (name, value, checked, inner, cls) => `<label class="${cls || 'opt start'}"><input type="radio" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}>${inner}</label>`;
    function renderStyles() {
        $('styles').innerHTML = C.STYLES.map(s => radio('style', s.id, s.id === S.style, `<b>${esc(s.label)}</b><small>${esc(s.sub)}</small>`)).join('');
    }
    function renderVerse() {
        const st = C.styleById(S.style);
        $('verseSec').hidden = !st.verse;
        if (!st.verse) return;
        $('verses').innerHTML = C.VERSES.map(v => radio('verse', v.id, v.id === S.verse, `<b class="cl-verse">${esc(v.label)}</b><small>${esc(v.ref)}</small>`)).join('');
        $('vfonts').innerHTML = C.VERSE_FONTS.map(f => `<button type="button" class="ft" data-vf="${f.id}" aria-pressed="${f.id === S.verseFont}"><span style="font-family:${f.css};font-weight:${f.weight};direction:rtl">بِذِكْرِ اللَّهِ</span><small>${esc(f.label)}</small></button>`).join('');
        $('verseFull').textContent = `${C.verseText(S.verse)} (${C.verseById(S.verse).ref})`;
    }
    function renderNumbers() {
        const st = C.styleById(S.style);
        $('numbers').innerHTML = st.numbers.map(id => `<button type="button" class="chip" data-num="${id}" aria-pressed="${id === S.numbers}">${esc(C.numbersById(id).label)}</button>`).join('');
    }
    function swatch(name, m, checked) {
        return `<label class="sw"><input type="radio" name="${name}" value="${m.id}"${checked ? ' checked' : ''}><i style="background:${m.sw}"></i>${esc(m.label)}</label>`;
    }
    function renderMaterials() {
        const st = C.styleById(S.style);
        $('baseSec').hidden = !st.base;
        if (st.base) $('bases').innerHTML = C.MATERIALS.filter(m => m.base).map(m => swatch('base', m, m.id === S.base)).join('');
        $('accentSec').hidden = S.style === 'neon';
        $('accentTitle').textContent = S.style === 'quran' ? 'لون الآية والأرقام' : S.style === 'gears' ? 'لون الأرقام والترس اللي في النص' : 'لون الأرقام';
        $('accents').innerHTML = C.MATERIALS.filter(m => m.accent && m.id !== S.base).map(m => swatch('accent', m, m.id === S.accent)).join('');
        $('neonSec').hidden = S.style !== 'neon';
        if (S.style === 'neon') $('neons').innerHTML = C.NEON_COLORS.map(n => `<label class="opt"><input type="radio" name="neon" value="${n.id}"${n.id === S.neon ? ' checked' : ''}><span class="nn-sw" style="background:${n.hex};box-shadow:0 0 10px ${n.hex}"></span><b>${esc(n.label)}</b></label>`).join('');
    }
    function renderSizes() {
        const st = C.styleById(S.style);
        $('sizes').innerHTML = st.sizes.map(n => radio('size', n, n === S.size, `<b>${n} سم</b><small>${S.style === 'standoff' ? 'قطر المساحة' : 'قطر الساعة'}</small>`, 'opt')).join('');
    }
    function renderLights() {
        const st = C.styleById(S.style);
        $('lights').innerHTML = st.lights.map(id => { const l = C.lightById(id); return radio('light', id, id === S.light, `<b>${esc(l.label)}</b><small>${esc(l.sub)}</small>`); }).join('');
        $('lightNote').hidden = !(S.light !== 'none');
        $('tNight').hidden = S.light === 'none';
        if (S.light === 'none' && V.night) V.night = false;
        $('tNight').setAttribute('aria-pressed', V.night);
        $('tNight').querySelector('span').textContent = V.night ? 'بالليل' : 'بالنهار';
    }
    function renderWalls() {
        $('walls').innerHTML = WALLS.map(w => `<button type="button" data-wall="${w[0]}" aria-pressed="${w[0] === V.wall}" title="${esc(w[1])}" aria-label="حيطة ${esc(w[1])}" style="background:${w[2]}"></button>`).join('');
    }
    const APPROX_HTML = '<div class="wl-approx" role="note"><i class="fa-solid fa-circle-info"></i> <b>هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا.</b> السعر النهائي بنأكده معاك بعد ما نراجع التصميم وقبل التنفيذ.</div>';
    const EXCL_HTML = `<span class="st-price-note"><b>${C.EXCL}</b></span>`;
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    function priceHtml(p) {
        if (p.quote) return `<span class="st-price-new" style="font-size:1.05rem">السعر بنأكده معاك</span><span class="st-price-note">اطلب أو ابعت التصميم واتساب، وهنبعتلك السعر قبل التنفيذ.</span>${EXCL_HTML}${APPROX_HTML}`;
        return `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>${p.qty > 1 ? `<span class="st-price-note">${money(p.unit)} للقطعة × ${p.qty}</span>` : ''}${EXCL_HTML}${APPROX_HTML}`;
    }
    function renderPrice() {
        const p = C.price(S);
        $('priceBox').innerHTML = priceHtml(p);
        $('ctaPrice').innerHTML = p.quote ? 'السعر بيتأكد' : `${money(p.total)} تقريبًا<small>من غير توصيل ولا توريد ولا تركيب</small>`;
        $('meta').innerHTML = `<span>النوع: <b>${esc(C.styleById(S.style).label)}</b></span><span>المقاس: <b>${S.size} سم</b></span><span>الإضاءة: <b>${esc(C.lightById(S.light).label)}</b></span>`;
        $('designWa').href = FK.waLink(C.waText(S));
    }
    function renderAll() {
        renderStyles(); renderVerse(); renderNumbers(); renderMaterials(); renderSizes(); renderLights(); renderPrice();
        $('qty').value = S.qty; $('center').value = S.center;
        rebuild();
    }

    document.addEventListener('change', e => {
        const t = e.target; if (!t.name) return;
        if (t.name === 'style') { const d = C.DEFAULTS[t.value]; V.night = t.value === 'neon'; set({ style: t.value, base: d.base, accent: d.accent, numbers: d.numbers, size: null, light: null }); }
        else if (t.name === 'verse') set({ verse: t.value });
        else if (t.name === 'base') set({ base: t.value });
        else if (t.name === 'accent') set({ accent: t.value });
        else if (t.name === 'neon') set({ neon: t.value });
        else if (t.name === 'size') set({ size: Number(t.value) });
        else if (t.name === 'light') { set({ light: t.value }); if (t.value !== 'none' && !V.night) { V.night = true; renderLights(); rebuild(); } }
    });
    $('vfonts').addEventListener('click', e => { const b = e.target.closest('[data-vf]'); if (b) set({ verseFont: b.dataset.vf }); });
    $('numbers').addEventListener('click', e => { const b = e.target.closest('[data-num]'); if (b) set({ numbers: b.dataset.num }); });
    $('walls').addEventListener('click', e => { const b = e.target.closest('[data-wall]'); if (!b) return; V.wall = b.dataset.wall; renderWalls(); rebuild(); });
    $('tNight').addEventListener('click', () => { V.night = !V.night; renderLights(); rebuild(); });
    $('tScale').addEventListener('click', () => { V.scale = !V.scale; $('tScale').setAttribute('aria-pressed', V.scale); rebuild(); });
    let ct = 0;
    $('center').addEventListener('input', () => { clearTimeout(ct); ct = setTimeout(() => { S = C.normalize(Object.assign({}, S, { center: $('center').value })); renderPrice(); rebuild(); }, 150); });
    $('qm').addEventListener('click', () => set({ qty: S.qty - 1 }));
    $('qp').addEventListener('click', () => set({ qty: S.qty + 1 }));
    $('qty').addEventListener('change', () => set({ qty: $('qty').value }));

    // ---------- نافذة الطلب ----------
    const modal = $('orderModal');
    let shot = null;
    const extra = () => ({ when: $('needBy').value || '', install: $('wantInstall').checked, contact: $('contactTime').value || '' });
    function specsNow() {
        const x = extra(), p = C.price(S);
        return C.specs(S).concat([{ k: 'التركيب', v: x.install ? 'العميل عايز تركيب — نتفق على المكان والسعر' : 'من غير تركيب' }])
            .concat(x.when ? [{ k: 'محتاجها قبل', v: x.when }] : []).concat(x.contact ? [{ k: 'أنسب وقت نكلمه', v: x.contact }] : [])
            .concat([{ k: 'السعر', v: p.quote ? 'بيتأكد مع العميل قبل التنفيذ (من غير التوصيل والتوريد والتركيب)' : `${money(p.total)} تقريبي، من غير التوصيل والتوريد والتركيب` }]);
    }
    function fillModal() {
        shot = snapshot(S.light !== 'none' && S.style !== 'standoff' ? V.night : false);
        $('modalSummary').innerHTML = `<img src="${shot}" alt="شكل الساعة على الحيطة" style="width:100%;border-radius:8px;margin-bottom:8px">` + C.specs(S).map(s => `<div>${esc(s.k)}: <b>${esc(s.v)}</b></div>`).join('');
        $('modalPrice').innerHTML = priceHtml(C.price(S));
    }
    const openModal = () => { fillModal(); modal.classList.add('is-open'); $('customerName').focus(); FK.track('begin_checkout', { item_id: 'clock' }); };
    const closeModal = () => { modal.classList.remove('is-open'); $('openOrder').focus(); };
    $('openOrder').addEventListener('click', openModal);
    $('closeOrder').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
    const fit = (url, max) => url && url.length <= max ? url : null;

    $('orderForm').addEventListener('submit', function (e) {
        e.preventDefault();
        if ($('hpWebsite') && $('hpWebsite').value) return; // حماية من البوتات
        const v = id => $(id).value.trim();
        const checks = [['customerName', !!v('customerName')], ['customerPhone', FK.isValidPhone(v('customerPhone'))], ['customerGov', !!v('customerGov')], ...FK.addressChecks('customer', v)];
        let first = null;
        checks.forEach(([id, ok]) => { $(id).closest('.field').classList.toggle('has-error', !ok); if (!ok && !first) first = id; });
        if (first) { $(first).focus(); return; }
        const btn = $('submitOrder'); btn.classList.add('is-loading'); $('orderMsg').innerHTML = '';
        const p = C.price(S), ref = FK.makeRef(), lit = S.light !== 'none';
        let key = null; try { key = FK.db().ref('orders').push().key; } catch (err) { }
        let night = null; if (lit) { try { night = fit(snapshot(true), 250000); } catch (err) { } }
        const day = fit(snapshot(false), 250000);
        const item = {
            id: 'clock-' + S.style + (lit ? '-lit' : ''), name: C.title(S), qty: S.qty,
            image: day || fit(shot, 250000) || '', imageLabel: 'الساعة على الحيطة',
            imageBack: night || '', imageBackLabel: night ? 'الساعة منوّرة بالليل' : '',
            option: C.specs(S).filter(s => s.k !== 'الآية').map(s => s.v).join(' — '),
            note: C.title(S) + (S.verse ? ` — ${C.verseById(S.verse).ref}` : ''),
            specs: specsNow(), isLink: false, priceText: p.quote ? '' : String(p.total), finalPrice: p.quote ? 0 : p.total
        };
        const x = extra();
        const orderData = {
            orderRef: ref, customerName: v('customerName'), customerPhone: FK.normalizePhone(v('customerPhone')),
            governorate: v('customerGov'), address: `${v('customerGov')} — ${FK.addressText(FK.addressParts('customer', v))}`, addressParts: FK.addressParts('customer', v),
            cartItems: [item], note: v('orderNotes') || 'لا توجد تفاصيل إضافية',
            totalPrice: p.quote ? 0 : p.total, subTotal: p.quote ? 0 : p.total, shippingFee: null, quantity: S.qty,
            clock: Object.assign({}, S, { verseText: S.verse ? C.verseText(S.verse) : null, verseRef: S.verse ? C.verseById(S.verse).ref : null, install: x.install, needBy: x.when || null, contactTime: x.contact || null, quote: !!p.quote }),
            timestamp: Date.now(), orderState: 'active', source: 'web-v2-clock'
        };
        FK.submitOrder({ key, data: orderData, tracking: { type: 'cart', items: [{ name: item.name, qty: item.qty }], total: p.quote ? 0 : p.total, estimate: true, shippingFee: null, governorate: v('customerGov') } }).then(() => {
            FK.track('purchase_request', { item_id: 'clock', value: p.quote ? 0 : p.total });
            const waText = `السلام عليكم، عملت طلب ساعة من الموقع ورقمه ${ref}`;
            $('orderBox').innerHTML = `
                <div class="success-box">
                    <div class="check"><i class="fa-solid fa-check"></i></div>
                    <h2 class="h3">طلبك اتسجل بنجاح</h2>
                    <p class="muted">رقم طلبك</p><div class="ref">${esc(ref)}</div>
                    <p class="small"><b>${p.quote ? 'السعر هنبعتهولك' : money(p.total) + ' تقريبًا'}</b> <span class="muted">(${C.EXCL})</span></p>
                    <p class="muted small">هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا. هنكلمك قريب نأكد الشكل والسعر النهائي ومصاريف الشحن قبل التنفيذ.</p>
                    <a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a>
                    <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink(waText)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب (اختياري)</a>
                    <button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">تصميم جديد</button>
                </div>`;
        }).catch(err => {
            btn.classList.remove('is-loading');
            $('orderMsg').innerHTML = FK.isOrderLimit(err) ? FK.orderLimitHTML() : '<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني أو كلمنا واتساب.</span></div>';
        });
    });

    // لينك مباشر: /clock?style=standoff
    const want = (location.search.match(/[?&]style=([\w-]+)/) || [])[1];
    if (want && C.STYLES.some(s => s.id === want)) { const d = C.DEFAULTS[want]; S = C.normalize({ style: want, base: d.base, accent: d.accent, numbers: d.numbers, verse: C.DEFAULT_VERSE, neon: 'warm' }); }
    renderWalls(); renderAll();
    // الخطوط لازم تتحمّل قبل ما الكانفاس يرسم بيها
    if (document.fonts && document.fonts.load) {
        Promise.all(["700 40px 'FKS Noto Naskh Arabic'", "700 40px 'FKS Aref Ruqaa'", "700 40px 'FKS Reem Kufi'", "700 40px 'FKS El Messiri'", "800 40px 'FKS Montserrat'", "700 40px 'FKS Poppins'", "700 40px 'FKS Cairo'"].map(f => document.fonts.load(f, 'بذكر 12').catch(() => { }))).then(rebuild);
        document.fonts.ready.then(rebuild);
    }
});
