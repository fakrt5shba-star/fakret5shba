// صفحة استوديو الحروف على الحيطة (/wall): العميل يصوّر حيطته ويشوف حروف أكريليك أو لوجو عليها، مطفي ومنوّر، بالسعر التقريبي
document.addEventListener('DOMContentLoaded', function () {
    FK.renderChrome('wall');
    const $ = id => document.getElementById(id);
    const W = window.FK_WALL;
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
    const S = { mode: 'text', text: 'Successful', font: 'montserrat', color: W.DEFAULT_COLOR, multi: false, lineCols: [], inlay: false, mm: W.DEFAULT_MM, width: W.SIZE.def, wallM: W.WALL.def, kind: 'flat', on: true, wall: 'paint', photo: null, pos: { x: 0.5, y: 0.42 }, qty: 1, logo: null, vec: null, invert: false, tpl: null, tplLang: 'all', tplCat: 'all', tplColors: true };
    let TPLS = [], ART = null, BG = null, building = 0;
    const cv = $('cv'), g = cv.getContext('2d');
    const isLit = () => S.kind === 'lit';
    const linesNow = () => W.cleanLines(S.text);
    const isAr = () => W.AR_RE.test(S.text);
    // لون كل سطر (لو العميل اختار «لون لكل سطر»)، وإلا نفس اللون للكل
    const isMulti = () => S.mode === 'text' && S.multi;
    const colsNow = () => W.lineColors(Math.max(1, linesNow().length), S.color, S.lineCols, isMulti());
    const multiNow = () => isMulti() && W.isMultiColor(colsNow());

    $('studioWa').href = FK.waLink('السلام عليكم، عندي سؤال عن الحروف الأكريليك على الحيطة');
    $('customerGov').innerHTML = FK.govOptions();
    $('txt').value = S.text;
    $('wallM').value = S.wallM;
    const markImg = new Image(); markImg.src = '/assets/img/brand/logo-192.png'; markImg.onload = () => draw();

    // ---------- حيطان جاهزة (بتترسم في المتصفح) ----------
    function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
    function noise(c, amt, seed) {
        const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data, r = rnd(seed);
        for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
        x.putImageData(d, 0, 0);
    }
    function sampleWall(id) {
        const c = mk(1200, 800), x = c.getContext('2d'), r = rnd(id.length * 977);
        if (id === 'brick') {
            x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, 1200, 800);
            const bw = 96, bh = 34;
            for (let row = 0; row * bh < 800; row++) for (let col = -1; col * bw < 1200; col++) {
                const ox = row % 2 ? bw / 2 : 0, t = r();
                x.fillStyle = `rgb(${150 + t * 40 | 0},${70 + t * 25 | 0},${50 + t * 18 | 0})`;
                x.fillRect(col * bw + ox + 3, row * bh + 3, bw - 6, bh - 6);
            }
            noise(c, 26, 7);
        } else if (id === 'wood') {
            for (let i = 0; i * 140 < 1200; i++) {
                const t = r(); x.fillStyle = `rgb(${120 + t * 30 | 0},${80 + t * 22 | 0},${48 + t * 14 | 0})`; x.fillRect(i * 140, 0, 140, 800);
                x.strokeStyle = 'rgba(40,22,10,.18)'; x.lineWidth = 1.4;
                for (let k = 0; k < 9; k++) { const gx = i * 140 + 10 + r() * 120; x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + 14, 260, gx - 12, 520, gx + 6, 800); x.stroke(); }
                x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * 140, 0, 2, 800);
            }
            noise(c, 14, 3);
        } else if (id === 'concrete') {
            x.fillStyle = '#9d9b96'; x.fillRect(0, 0, 1200, 800);
            for (let k = 0; k < 160; k++) { const t = r(); x.fillStyle = `rgba(${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},${t > .5 ? 255 : 0},.05)`; x.beginPath(); x.arc(r() * 1200, r() * 800, 20 + r() * 90, 0, 7); x.fill(); }
            noise(c, 34, 5);
        } else {
            const dark = id === 'dark', gr = x.createLinearGradient(0, 0, 0, 800);
            gr.addColorStop(0, dark ? '#2f2e33' : '#e2dbcf'); gr.addColorStop(1, dark ? '#1d1c20' : '#cfc6b7');
            x.fillStyle = gr; x.fillRect(0, 0, 1200, 800);
            noise(c, dark ? 8 : 10, 11);
        }
        // ضوء خفيف من فوق عشان الحيطة تبان طبيعية
        const lg = x.createRadialGradient(600, 120, 60, 600, 300, 900); lg.addColorStop(0, 'rgba(255,255,255,.10)'); lg.addColorStop(1, 'rgba(0,0,0,.14)');
        x.fillStyle = lg; x.fillRect(0, 0, 1200, 800);
        return c;
    }
    const WALLS = [['paint', 'حيطة دهان'], ['concrete', 'خرسانة'], ['brick', 'طوب'], ['wood', 'خشب'], ['dark', 'حيطة غامقة']];
    const wallCache = {};
    const wallCanvas = id => wallCache[id] || (wallCache[id] = sampleWall(id));
    function renderWalls() {
        $('walls').innerHTML = WALLS.map(([id, l]) => `<button type="button" data-wall="${id}" aria-pressed="${!S.photo && S.wall === id}" title="${l}" aria-label="${l}" style="background-image:url(${wallCanvas(id).toDataURL('image/jpeg', .6)})"></button>`).join('');
    }
    function setBg() {
        BG = S.photo || wallCanvas(S.wall);
        if (cv.width !== BG.width || cv.height !== BG.height) { cv.width = BG.width; cv.height = BG.height; }
    }
    async function readWall(file) {
        if (!file) return;
        if (window.FK_PHOTO) { const fx = await FK_PHOTO.improve(file, { maxLong: 1600, sharpen: false }); if (fx.error) return alertNote(fx.error); file = fx.file; }
        else if (file.size > 30 * 1024 * 1024) return alertNote('الصورة كبيرة أوي. جرّب صورة أقل من 30 ميجا.');
        const url = URL.createObjectURL(file);
        try {
            const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
            const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
            const c = mk(im.naturalWidth * k, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            S.photo = c; S.pos = { x: 0.5, y: 0.42 };
            renderWalls(); setBg(); draw(); renderPrice(); $('camHint').hidden = true;
            $('hint').textContent = 'اسحب التصميم بصباعك عشان تحطه في المكان اللي عايزه';
        } catch (e) { alertNote('مش قادرين نفتح الصورة دي. جرّب صورة JPG أو PNG.'); }
        URL.revokeObjectURL(url);
    }
    const alertNote = msg => { $('meta').innerHTML = `<span style="color:#ffb4a8">${esc(msg)}</span>`; };

    // ---------- الاختيارات ----------
    function renderFonts() {
        const sample = (linesNow()[0] || '').slice(0, 12);
        const tile = f => `<button class="ft" type="button" data-font="${f.id}" aria-pressed="${S.font === f.id}"><span class="wl-ft" style="font-family:${f.css};font-weight:${f.weight}">${esc(sample && (f.lang === 'ar' || !isAr()) ? sample : (f.lang === 'ar' ? 'حروف' : 'Letters'))}</span><small>${esc(f.label)}</small></button>`;
        $('ftAr').innerHTML = W.FONTS.filter(f => f.lang === 'ar').map(tile).join('');
        $('ftEn').innerHTML = W.FONTS.filter(f => f.lang === 'en').map(tile).join('');
        const f = W.fontById(S.font);
        $('fontNote').textContent = isAr() && f.lang === 'en' ? 'الخط ده إنجليزي، فالحروف العربي هتتكتب بخط القاهرة. اختار خط عربي لو الكلام عربي.' : '';
    }
    function renderColors() {
        $('colors').innerHTML = W.MATERIALS.map(m => `<label class="opt start"><input type="radio" name="color" value="${m.id}" ${S.color === m.id ? 'checked' : ''}><span class="nn-sw" style="background:${m.sw}"></span><b>${esc(m.label)}</b></label>`).join('');
        const can = isMulti() || S.color !== W.INLAY.id;
        $('inlayRow').hidden = !can; if (!can) S.inlay = false; $('inlay').checked = S.inlay;
        renderLineCols();
    }
    function renderPhrases() {
        $('phrases').innerHTML = W.PHRASES.map((t, i) => { const on = S.text.trim() === t; return `<button type="button" class="chip${on ? ' is-active' : ''}" data-phrase="${i}" aria-pressed="${on}" dir="auto">${esc(t.replace(/\n/g, ' '))}</button>`; }).join('');
    }
    function renderLineCols() {
        const multiOk = S.mode === 'text';
        $('multiRow').hidden = !multiOk; $('multi').checked = isMulti();
        $('colors').hidden = isMulti();
        const box = $('lineCols');
        if (!isMulti()) { box.hidden = true; box.innerHTML = ''; return; }
        const lines = linesNow(), cols = colsNow();
        box.hidden = false;
        box.innerHTML = lines.map((t, i) => `<div class="wl-lc"><span class="wl-lc-t">سطر ${i + 1}: <b dir="auto">${esc(t.slice(0, 22))}</b> <small>${esc(W.materialById(cols[i]).label)}</small></span><div class="wl-sws" role="radiogroup" aria-label="لون السطر ${i + 1}">${W.MATERIALS.map(m => `<button type="button" class="wl-sw" role="radio" data-line="${i}" data-mat="${m.id}" aria-checked="${cols[i] === m.id}" title="${esc(m.label)}" aria-label="${esc(m.label)}" style="background:${m.sw}"></button>`).join('')}</div></div>`).join('')
            + (lines.length < 2 ? '<span class="rule-note">اكتب الكلمة التانية في سطر جديد عشان تديها لون تاني.</span>' : '');
    }
    function renderMm() {
        $('mms').innerHTML = W.THICKNESS.map(t => `<label class="opt"><input type="radio" name="mm" value="${t}" ${S.mm === t ? 'checked' : ''}><b>${t}</b><small>ملي</small></label>`).join('');
    }
    function renderSize() {
        Object.assign($('wRange'), { min: W.SIZE.min, max: W.SIZE.max, step: 1, value: S.width });
        Object.assign($('wNum'), { min: W.SIZE.min, max: W.SIZE.max, step: 1, value: S.width });
    }
    // فئات التصميمات الجاهزة (العبارات الإيمانية مابتدخلش في «الكل» ولا في الاختيار العشوائي غير لو العميل اختارها)
    const TPL_CATS = [['all', 'الكل'], ['success', 'النجاح والتحفيز'], ['team', 'فريق العمل'], ['time', 'العمل والإنتاجية'], ['creative', 'الإبداع والأفكار'], ['quality', 'الجودة'], ['welcome', 'ترحيب وشكر'], ['coffee', 'القهوة'], ['learn', 'العلم والتعلم'], ['faith', 'عبارات إيمانية']];
    const TPL_LANGS = [['all', 'الكل'], ['ar', 'عربي'], ['en', 'English']];
    const tplList = () => TPLS.filter(t => (S.tplCat === 'all' ? t.cat !== 'faith' : t.cat === S.tplCat) && (S.tplLang === 'all' || t.lang === S.tplLang));
    const curTpl = () => TPLS.find(x => x.id === S.tpl) || null;
    function renderTpls() {
        $('tabTpl').hidden = $('heroTpl').hidden = !TPLS.length; $('heroTplN').textContent = TPLS.length;
        const hasCats = TPLS.some(t => t.cat);
        const cats = TPL_CATS.filter(c => c[0] === 'all' || TPLS.some(t => t.cat === c[0]));
        $('tplCats').hidden = $('tplLang').hidden = $('tplRandom').hidden = !hasCats;
        $('tplLang').innerHTML = TPL_LANGS.map(c => `<button type="button" class="chip" data-tlang="${c[0]}" aria-pressed="${S.tplLang === c[0]}">${c[1]}</button>`).join('');
        $('tplCats').innerHTML = cats.map(c => `<button type="button" class="chip" data-tcat="${c[0]}" aria-pressed="${S.tplCat === c[0]}">${c[1]}</button>`).join('');
        const list = hasCats ? tplList() : TPLS;
        $('tplCount').textContent = hasCats ? (list.length ? `${list.length} تصميم` : 'مافيش تصميمات بالاختيار ده، جرّب لغة أو نوع تاني') : '';
        $('tpls').innerHTML = list.map(t => `<button type="button" data-tpl="${esc(t.id)}" aria-pressed="${S.tpl === t.id}"><img src="${esc(t.thumb || t.src)}" alt="${esc(t.label)}" loading="lazy" decoding="async"><span>${esc(t.label)}</span></button>`).join('');
        const t = curTpl();
        $('tplColorsRow').hidden = !(t && t.multi);
        $('tplColors').checked = S.tplColors;
        $('camHint').hidden = !!S.photo;
    }
    const tplUsesColors = () => { const t = curTpl(); return S.mode === 'tpl' && !!t && !!t.multi && S.tplColors; };
    function pickTpl(id, show) {
        S.tpl = id; renderTpls(); renderMode(); rebuild();
        // على الموبايل الصورة فوق، فبنطلع لها عشان العميل يشوف التصميم على حيطته
        if (show && window.matchMedia('(max-width: 900px)').matches) { const sc = $('scene'), r = sc.getBoundingClientRect(); if (r.bottom < 60 || r.top > innerHeight * .5) sc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
    function renderMode() {
        document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === S.mode)));
        $('modeText').hidden = S.mode !== 'text'; $('modeLogo').hidden = S.mode !== 'logo'; $('modeTpl').hidden = S.mode !== 'tpl';
        $('fontSec').hidden = S.mode !== 'text'; $('colorSec').hidden = S.mode === 'logo' || tplUsesColors(); $('logoBaseSec').hidden = S.mode !== 'logo';
        const nums = S.mode === 'text' ? ['٣.', '٤.', '٥.', '٦.', '٧.'] : S.mode === 'tpl' ? ['', '٣.', '٤.', '٥.', '٦.'] : ['', '', '٣.', '٤.', '٥.'];
        document.querySelectorAll('.step-n').forEach((el, i) => { el.textContent = nums[i]; });
        $('logoOpts').hidden = !S.vec;
        $('railsNote').hidden = !isLit();
        $('tLit').hidden = !isLit();
        $('tLit').setAttribute('aria-pressed', String(S.on));
        $('tLit').querySelector('span').textContent = S.on ? 'منوّر' : 'مطفي';
    }

    // ---------- شكل التصميم (ماسك أبيض على شفاف) ----------
    function cropAlpha(c) {
        const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 100) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        return { x0, y0, x1, y1, d, w, h };
    }
    function cropTo(src, b) { const c = mk(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1); c.getContext('2d').drawImage(src, -b.x0, -b.y0); return c; }
    async function buildText() {
        const lines = linesNow(), f = W.fontById(S.font);
        if (!lines.length) return null;
        const FS = 160, font = `${f.weight} ${FS}px ${f.css}`;
        try { await document.fonts.load(font, lines.join(' ')); await document.fonts.load(`700 ${FS}px 'FKS Cairo'`, lines.join(' ')); } catch (e) { }
        const m = mk(10, 10).getContext('2d'); m.font = font;
        const pad = Math.round(FS * 0.4), lh = Math.round(FS * 1.3);
        const c = mk(Math.max(...lines.map(t => m.measureText(t).width)) + pad * 2, lh * lines.length + pad * 2), x = c.getContext('2d');
        x.font = font; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        lines.forEach((t, i) => { x.direction = W.AR_RE.test(t) ? 'rtl' : 'ltr'; x.fillText(t, c.width / 2, pad + lh * (i + .5)); });
        const b = cropAlpha(c); if (!b) return null;
        // حدود كل سطر لوحده (عشان الخطين بتوع المضيء وارتفاع الحروف)
        const rows = lines.map((t, i) => {
            const a = Math.max(b.y0, pad + lh * i), z = Math.min(b.y1 + 1, pad + lh * (i + 1));
            let top = -1, bot = -1, l = b.w, r = -1;
            for (let y = a; y < z; y++) for (let k = b.x0; k <= b.x1; k++) if (b.d[(y * b.w + k) * 4 + 3] > 100) { if (top < 0) top = y; bot = y; if (k < l) l = k; if (k > r) r = k; }
            return top < 0 ? null : { x: l - b.x0, y: top - b.y0, w: r - l + 1, h: bot - top + 1 };
        }).filter(Boolean);
        const shape = cropTo(c, b);
        return { kind: 'text', shape, face: null, w: shape.width, h: shape.height, rows };
    }
    function buildLogo() {
        if (!S.logo) return null;
        const L = S.logo;
        const v = W.vectorize(L.data, L.w, L.h, { alpha: L.alpha && !S.invert, invert: S.invert, colors: 6 });
        S.vec = v;
        if (!v) return null;
        const b = v.box, k = 900 / Math.max(b.w, b.h);
        const shape = mk(b.w * k, b.h * k), sx = shape.getContext('2d');
        sx.setTransform(k, 0, 0, k, -b.x * k, -b.y * k); sx.fillStyle = '#fff'; sx.fill(new Path2D(v.cut.d));
        const face = mk(shape.width, shape.height), fx = face.getContext('2d');
        fx.drawImage(shape, 0, 0); fx.globalCompositeOperation = 'source-in'; fx.fillStyle = '#fbfbf8'; fx.fillRect(0, 0, face.width, face.height);
        fx.globalCompositeOperation = 'source-atop'; fx.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
        v.layers.forEach(l => { fx.fillStyle = l.hex; fx.fill(new Path2D(l.d), 'evenodd'); });
        renderVec(v);
        return { kind: 'logo', shape, face, w: shape.width, h: shape.height, rows: [{ x: 0, y: 0, w: shape.width, h: shape.height }] };
    }
    function renderVec(v) {
        const c = $('vecCv'), x = c.getContext('2d'), b = v.box, k = Math.min((c.width - 16) / b.w, (c.height - 16) / b.h);
        x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.setTransform(k, 0, 0, k, (c.width - b.w * k) / 2 - b.x * k, (c.height - b.h * k) / 2 - b.y * k);
        v.layers.forEach(l => { x.fillStyle = l.hex; x.fill(new Path2D(l.d), 'evenodd'); });
        x.strokeStyle = '#e00'; x.lineWidth = 1.4 / k; x.stroke(new Path2D(v.cut.d));
        $('vecInfo').textContent = `${v.layers.length} ${v.layers.length > 2 ? 'ألوان' : 'لون'} · ${v.cut.pieces > 1 ? `${v.cut.pieces} قطع` : 'قطعة واحدة'} · الخط الأحمر = مكان القص`;
        const svg = W.toSvg(v, S.width);
        const a = $('svgDl'); if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
        a.dataset.url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.href = a.dataset.url;
    }
    const tplImg = {};
    async function buildTpl() {
        const t = TPLS.find(x => x.id === S.tpl); if (!t) return null;
        const im = tplImg[t.id] || (tplImg[t.id] = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = t.src; }));
        const k = Math.min(1, 1100 / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
        const c = mk((im.naturalWidth || im.width) * k, (im.naturalHeight || im.height) * k), x = c.getContext('2d');
        x.drawImage(im, 0, 0, c.width, c.height);
        const orig = t.multi ? (() => { const o = mk(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; })() : null;
        const d = x.getImageData(0, 0, c.width, c.height);
        let tr = 0; for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < 200) tr++;
        const m = W.shapeMask(d.data, c.width, c.height, { alpha: tr > d.data.length / 4 * 0.05 });
        const o = x.createImageData(c.width, c.height);
        for (let i = 0; i < m.length; i++) if (m[i]) { o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = 255; o.data[i * 4 + 3] = 255; }
        x.putImageData(o, 0, 0);
        const b = cropAlpha(c); if (!b) return null;
        const shape = cropTo(c, b);
        let face = null;
        if (orig && S.tplColors) { face = cropTo(orig, b); const fx = face.getContext('2d'); fx.globalCompositeOperation = 'destination-in'; fx.drawImage(shape, 0, 0); }
        return { kind: 'tpl', shape, face, w: shape.width, h: shape.height, rows: [{ x: 0, y: 0, w: shape.width, h: shape.height }], label: t.label };
    }
    async function rebuild() {
        const my = ++building;
        let a = null;
        try { a = S.mode === 'logo' ? buildLogo() : S.mode === 'tpl' ? await buildTpl() : await buildText(); } catch (e) { a = null; }
        if (my !== building) return;
        ART = a; cache = {};
        // أول ما العميل يختار تصميم جاهز، نظبط العرض عشان التصميم كله يبان على الحيطة (الطويل مايتقصش)
        if (S.mode === 'tpl' && ART && S.fitFor !== S.tpl) { S.fitFor = S.tpl; S.width = W.clampWidth(Math.min(W.SIZE.def, 100 * ART.w / ART.h)); renderSize(); }
        draw(); renderPrice();
    }

    // ---------- الرسم ----------
    let cache = {};
    function tint(src, w, h, fill) {
        const c = mk(w, h), x = c.getContext('2d');
        x.drawImage(src, 0, 0, c.width, c.height);
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = typeof fill === 'function' ? fill(x, c.width, c.height) : fill; x.fillRect(0, 0, c.width, c.height);
        return c;
    }
    function matFill(mat) {
        return (x, w, h) => {
            const gr = x.createLinearGradient(0, 0, w, h * 0.9);
            mat.face.forEach((col, i) => gr.addColorStop(i / Math.max(1, mat.face.length - 1), col));
            return gr;
        };
    }
    function erode(src, r) {
        const c = mk(src.width, src.height), x = c.getContext('2d');
        x.drawImage(src, 0, 0); x.globalCompositeOperation = 'destination-in';
        for (let a = 0; a < 8; a++) x.drawImage(src, Math.round(Math.cos(a * Math.PI / 4) * r), Math.round(Math.sin(a * Math.PI / 4) * r));
        return c;
    }
    // كل سطر حروف بلونه: بنلوّن الشكل كله بلون السطر وناخد منه شريحة السطر بس (لحد نص المسافة بين السطور)
    function banded(w, h, k, fillFor) {
        const c = mk(w, h), cx = c.getContext('2d'), R = ART.rows;
        R.forEach((r, i) => {
            const y0 = i === 0 ? 0 : Math.floor((R[i - 1].y + R[i - 1].h + r.y) / 2 * k);
            const y1 = i === R.length - 1 ? c.height : Math.ceil((r.y + r.h + R[i + 1].y) / 2 * k);
            if (y1 <= y0) return;
            const t = tint(ART.shape, w, h, fillFor(i));
            cx.drawImage(t, 0, y0, t.width, y1 - y0, 0, y0, c.width, y1 - y0);
        });
        return c;
    }
    const layout = (cw) => {
        const ppc = cw / (S.wallM * 100), wPx = S.width * ppc, k = wPx / ART.w, hPx = ART.h * k;
        return { ppc, k, wPx, hPx };
    };
    // بيرسم المشهد كله على أي كانفاس (المعاينة أو صورة الطلب)
    function paint(x, cw, ch, bg, opt) {
        opt = opt || {};
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
        x.drawImage(bg, 0, 0, cw, ch);
        const lit = isLit() && (opt.on != null ? opt.on : S.on);
        if (lit) { x.fillStyle = 'rgba(6,7,12,.74)'; x.fillRect(0, 0, cw, ch); }
        if (ART) {
            const L = layout(cw), wPx = L.wPx, hPx = L.hPx;
            const X = S.pos.x * cw - wPx / 2, Y = S.pos.y * ch - hPx / 2;
            const cols = colsNow(), multi = S.mode === 'text' && ART.rows.length > 1 && W.isMultiColor(cols);
            const key = [cw, Math.round(wPx), S.mode, S.color, cols.join(','), S.inlay, S.mm, S.kind, lit].join('|');
            let C = cache[key];
            if (!C) {
                const mat = S.mode === 'logo' ? W.materialById(W.DEFAULT_LOGO_BASE) : W.materialById(S.color);
                C = {};
                C.sil = tint(ART.shape, wPx, hPx, '#000');
                if (multi) {
                    C.edge = banded(wPx, hPx, L.k, i => W.materialById(cols[i] || S.color).edge);
                    C.face = banded(wPx, hPx, L.k, i => matFill(W.materialById(cols[i] || S.color)));
                } else {
                    C.edge = tint(ART.shape, wPx, hPx, mat.edge);
                    if (ART.face) { C.face = mk(wPx, hPx); C.face.getContext('2d').drawImage(ART.face, 0, 0, C.face.width, C.face.height); }
                    else C.face = tint(ART.shape, wPx, hPx, matFill(mat));
                }
                if (S.inlay && S.mode !== 'logo' && (multi || S.color !== W.INLAY.id)) {
                    const rowH = Math.min(...ART.rows.map(r => r.h)) * L.k;
                    const er = erode(C.sil, Math.max(1.5, Math.min(8, rowH * 0.06)));
                    const gold = tint(er, er.width, er.height, matFill(W.materialById(W.INLAY.id)));
                    C.face.getContext('2d').drawImage(gold, 0, 0);
                }
                if (lit) C.glow = tint(ART.shape, wPx, hPx, '#ffe9bf');
                cache = { [key]: C };
            }
            const depth = Math.max(1.5, Math.min(16, S.mm / 10 * L.ppc * 1.8));
            const stand = isLit() ? Math.max(3, Math.min(26, 3 * L.ppc)) : Math.max(1.5, Math.min(10, 0.4 * L.ppc));
            // الخطين بتوع السلك (للمضيء) ورا الحروف
            if (isLit()) {
                const rails = ART.rows.flatMap(r => W.railsFor({ x: X + r.x * L.k, y: Y + r.y * L.k, w: r.w * L.k, h: r.h * L.k }));
                rails.forEach(rl => {
                    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = stand; x.shadowOffsetY = stand * .5;
                    const gr = x.createLinearGradient(0, rl.y, 0, rl.y + rl.h);
                    gr.addColorStop(0, lit ? '#6a6c70' : '#e6e8ea'); gr.addColorStop(.5, lit ? '#3a3c40' : '#a9adb2'); gr.addColorStop(1, lit ? '#55575b' : '#d0d3d6');
                    x.fillStyle = gr; x.fillRect(rl.x, rl.y, rl.w, rl.h); x.restore();
                    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(rl.x, rl.y, 2, rl.h); x.fillRect(rl.x + rl.w - 2, rl.y, 2, rl.h);
                });
                // السلك نازل من آخر خط للترانس
                const last = rails[rails.length - 1];
                if (last) {
                    const sx = last.x + last.w - 4, sy = last.y + last.h / 2, ey = Math.min(ch - 6, sy + Math.max(60, hPx * 0.8));
                    x.strokeStyle = lit ? '#1b1b1d' : '#2a2a2c'; x.lineWidth = Math.max(2, last.h * 0.35); x.lineCap = 'round';
                    x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 26, sy + 10, sx + 22, ey); x.stroke();
                }
            }
            // الضل على الحيطة
            x.save(); x.globalAlpha = lit ? .5 : .55; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = stand * 2.2; x.shadowOffsetX = stand * .6; x.shadowOffsetY = stand * 1.1;
            x.drawImage(C.sil, X, Y, wPx, hPx); x.restore();
            // الإضاءة (هالة ورا الحروف على الحيطة)
            if (lit) {
                x.save(); x.globalCompositeOperation = 'lighter';
                [[Math.max(18, hPx * .22), .55], [Math.max(8, hPx * .08), .7]].forEach(([blur, a]) => { x.globalAlpha = a; x.shadowColor = '#ffd894'; x.shadowBlur = blur; x.drawImage(C.glow, X, Y, wPx, hPx); });
                x.restore();
            }
            // التخانة (جنب الأكريليك)
            for (let i = depth; i > 0; i -= .75) x.drawImage(C.edge, X + i * .45, Y + i * .8, wPx, hPx);
            // وش الحروف
            x.drawImage(C.face, X, Y, wPx, hPx);
            if (lit) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .28; x.drawImage(C.glow, X, Y, wPx, hPx); x.restore(); }
            // المقاس
            if (opt.dims !== false) {
                const hCm = heightCm(), t = `العرض ${S.width} سم × الارتفاع ${hCm} سم`;
                const fs = Math.max(13, Math.round(cw / 52)); x.font = `800 ${fs}px 'Cairo', sans-serif`; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
                const tw = x.measureText(t).width + fs, ty = Math.min(ch - fs, Y + hPx + depth + fs * 1.4), tx = Math.min(cw - tw / 2 - 4, Math.max(tw / 2 + 4, X + wPx / 2));
                x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.roundRect ? x.roundRect(tx - tw / 2, ty - fs * .8, tw, fs * 1.6, fs * .8) : x.rect(tx - tw / 2, ty - fs * .8, tw, fs * 1.6); x.fill();
                x.fillStyle = '#fff'; x.fillText(t, tx, ty);
            }
        }
        // علامة مائية بلوجو فكرة خشبة (أي سكرين شوت أو تسجيل شاشة يبان إنه من عندنا)
        if (markImg.complete && markImg.naturalWidth) {
            const s = Math.min(cw, ch) * .26; x.globalAlpha = .13; x.drawImage(markImg, (cw - s) / 2, (ch - s) / 2, s, s); x.globalAlpha = 1;
        }
        const fs = Math.max(12, Math.round(cw / 60)); x.font = `800 ${fs}px 'Cairo', sans-serif`; x.direction = 'rtl'; x.textAlign = 'left'; x.textBaseline = 'bottom';
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText('فكرة خشبة · fakret5shba.com', 11, ch - 9);
        x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('فكرة خشبة · fakret5shba.com', 10, ch - 10);
        x.restore();
    }
    let raf = 0;
    function draw() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; setBg(); paint(g, cv.width, cv.height, BG); }); }
    const heightCm = () => ART ? W.heightCm(S.width, ART.h / ART.w) : 0;

    // ---------- السحب ----------
    let drag = null;
    const inside = (px, py) => {
        if (!ART) return false;
        const L = layout(cv.width), X = S.pos.x * cv.width - L.wPx / 2, Y = S.pos.y * cv.height - L.hPx / 2, m = Math.max(20, cv.width * .03);
        return px > X - m && px < X + L.wPx + m && py > Y - m && py < Y + L.hPx + m;
    };
    const toCanvas = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height, r }; };
    cv.addEventListener('pointerdown', e => {
        const p = toCanvas(e);
        if (!inside(p.x, p.y)) { // دوسة برّه التصميم بتنقله للمكان ده
            if (!ART) return; S.pos = { x: Math.min(.97, Math.max(.03, p.x / cv.width)), y: Math.min(.97, Math.max(.03, p.y / cv.height)) }; draw();
        }
        drag = { sx: e.clientX, sy: e.clientY, px: S.pos.x, py: S.pos.y, r: p.r };
        cv.setPointerCapture(e.pointerId); cv.classList.add('dragging'); e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
        if (!drag) return;
        S.pos = { x: Math.min(.97, Math.max(.03, drag.px + (e.clientX - drag.sx) / drag.r.width)), y: Math.min(.97, Math.max(.03, drag.py + (e.clientY - drag.sy) / drag.r.height)) };
        draw();
    });
    const endDrag = () => { drag = null; cv.classList.remove('dragging'); };
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

    // ---------- السعر ----------
    const APPROX_HTML = '<div class="wl-approx" role="note"><i class="fa-solid fa-circle-info"></i> <b>هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا.</b> السعر النهائي بنأكده معاك بعد ما نراجع التصميم وقبل التنفيذ.</div>';
    const EXCL = 'السعر ده مش شامل التوصيل ولا التوريد ولا التركيب.';
    const EXCL_HTML = `<span class="st-price-note"><b>${EXCL}</b></span>`;
    function priceNow() {
        if (!ART) return null;
        const inlay = S.mode !== 'logo' && S.inlay && (multiNow() || S.color !== W.INLAY.id);
        const p = W.price({ wCm: S.width, hCm: heightCm(), mm: S.mm, inlay, lit: isLit(), multi: multiNow(), qty: S.qty });
        if (S.mode === 'logo' && !p.quote) return Object.assign({}, p, { quote: true, reason: 'print', acrylic: p.total });
        const t = S.mode === 'tpl' ? curTpl() : null;
        if (t && t.hidePrice) return { quote: true, reason: 'design', area: p.area, qty: S.qty };
        return p.quote ? p : FK_RUSH.apply(p);
    }
    const quoteWhy = p => p.reason === 'design' ? 'سعر التصميم ده بيتحسب حسب المقاس والخامة.' : p.reason === 'multi' ? 'سعر الحروف بأكتر من لون بنأكده معاك.' : p.reason === 'lit' ? 'سعر الأكريليك المضيء (بالخطين والسلك والترانس) بنأكده معاك.' : p.reason === 'thickness' ? `سعر تخانة ${S.mm} ملي بنأكده معاك.` : 'سعر طباعة اللوجو بنأكده معاك بعد ما نراجع الملف.';
    function canOrder() { return !!ART && (S.mode !== 'logo' || (!!S.logo && $('rights').checked)); }
    function renderPrice() {
        const p = priceNow(), hCm = heightCm();
        const rowsCm = ART && S.mode === 'text' ? ART.rows.map(r => Math.round(r.h * S.width / ART.w * 10) / 10) : [];
        $('meta').innerHTML = ART ? `<span>المقاس: <b>${S.width}×${hCm} سم</b></span>${rowsCm.length ? `<span>ارتفاع الحروف: <b>${rowsCm.join(' · ')} سم</b></span>` : ''}<span>التخانة: <b>${S.mm} ملي</b></span><span>${isLit() ? '<b>مضيء على خطين</b>' : 'بيتلزق <b>دبل فيس</b>'}</span>` : '';
        $('sizeNote').textContent = ART ? `الارتفاع بيطلع ${hCm} سم حسب شكل التصميم.${S.width > S.wallM * 100 ? ' التصميم أعرض من الحيطة اللي في الصورة، صغّر المقاس أو كبّر عرض الحيطة.' : ''}` : '';
        if (!p) {
            $('priceBox').innerHTML = `<span class="st-price-note">${S.mode === 'logo' ? 'ارفع اللوجو' : S.mode === 'tpl' ? 'اختار تصميم' : 'اكتب الكلام'} عشان نحسب السعر</span>`;
            $('ctaPrice').textContent = ''; $('linePrice').textContent = ''; $('openOrder').disabled = true; return;
        }
        if (p.quote) {
            $('priceBox').innerHTML = `<span class="st-price-new" style="font-size:1.05rem">${p.reason === 'design' ? 'السعر في الخاص 👀' : 'السعر بنأكده معاك'}</span><span class="st-price-note">${esc(quoteWhy(p))} اطلب وهنبعتلك السعر قبل التنفيذ.</span>${EXCL_HTML}${APPROX_HTML}`;
            $('ctaPrice').textContent = p.reason === 'design' ? 'السعر في الخاص 👀' : 'السعر بيتأكد'; $('linePrice').textContent = '';
        } else {
            $('priceBox').innerHTML = `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>
                <span class="st-price-note">${S.width}×${hCm} سم · أكريليك ${S.mm} ملي${p.inlay ? ' · تطعيم ذهبي مراية' : ''} · دبل فيس${p.qty > 1 ? ` · ${money(p.unit)} للقطعة × ${p.qty}` : ''}</span>
                ${EXCL_HTML}
                ${APPROX_HTML}
                <span class="st-price-note">السعر محسوب على مساحة المستطيل اللي فيه التصميم كله.</span>`;
            $('ctaPrice').innerHTML = `${money(p.total)} تقريبًا<small>من غير توصيل ولا توريد ولا تركيب</small>`; $('linePrice').textContent = p.qty > 1 ? `${money(p.unit)} للقطعة تقريبًا` : '';
        }
        $('openOrder').disabled = !canOrder();
        let warn = '';
        if (S.mode === 'logo' && S.logo && !$('rights').checked) warn = 'علّم على «أؤكد إن اللوجو ده بتاعي» عشان تقدر تطلب.';
        if (warn) $('priceBox').insertAdjacentHTML('beforeend', `<span class="st-price-note" style="color:#ffb4a8">${esc(warn)}</span>`);
    }

    // ---------- اللوجو ----------
    async function readLogo(file) {
        $('logoMsg').innerHTML = '<p class="rule-note"><i class="fa-solid fa-spinner fa-spin"></i> بنحوّل اللوجو فيكتور…</p>';
        // بنحسّن اللوجو ونكبّره لو صغير بدل ما نرفضه
        if (window.FK_PHOTO) { const fx = await FK_PHOTO.improve(file, { minShort: 400, maxLong: 2400, keepAlpha: true, tone: false }); if (fx.error) { $('logoMsg').innerHTML = `<div class="notice error"><span>${esc(fx.error)}</span></div>`; return; } file = fx.file; }
        if (file.size > 25 * 1024 * 1024) { $('logoMsg').innerHTML = '<div class="notice error"><span>الملف كبير أوي. ابعت صورة أقل من 25 ميجا.</span></div>'; return; }
        const url = URL.createObjectURL(file);
        let im;
        try { im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
        catch (e) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>مش قادرين نفتح الملف ده. ابعته PNG أو JPG.</span></div>'; return; }
        const W0 = im.naturalWidth, H0 = im.naturalHeight;
        if (Math.min(W0, H0) < W.MIN_LOGO_SIDE) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>الصورة صغيرة أوي. ابعت لوجو أوضح، أو ابعتهولنا واتساب ونرسمهولك.</span></div>'; return; }
        const k = Math.min(1, 520 / Math.max(W0, H0)), c = mk(W0 * k, H0 * k), x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
        const data = x.getImageData(0, 0, c.width, c.height).data;
        let tr = 0; for (let i = 3; i < data.length; i += 4) if (data[i] < 200) tr++;
        const kf = Math.min(1, 2000 / Math.max(W0, H0)), f = mk(W0 * kf, H0 * kf), fx = f.getContext('2d'); fx.fillStyle = '#fff'; fx.fillRect(0, 0, f.width, f.height); fx.drawImage(im, 0, 0, f.width, f.height);
        URL.revokeObjectURL(url);
        S.logo = { data, w: c.width, h: c.height, alpha: tr > data.length / 4 * 0.05, full: f.toDataURL('image/jpeg', .9), fw: f.width, fh: f.height, name: String(file.name || 'logo').slice(0, 80) };
        S.invert = false; $('logoInvert').checked = false; $('logoBtn').textContent = 'غيّر اللوجو';
        await rebuild();
        $('logoMsg').innerHTML = S.vec ? `<p class="rule-note"><i class="fa-solid fa-check"></i> اللوجو اتحوّل فيكتور (${esc(S.logo.name)}). ده شكل تقريبي، وبنراجع الملف معاك قبل التنفيذ.</p>` : '<div class="notice error"><span>مالقيناش شكل واضح في الصورة. جرّب صورة اللوجو على خلفية سادة أو علّم «اعكسه».</span></div>';
        renderMode();
    }

    // ---------- الأحداث ----------
    $('wallCam').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; readWall(f); });
    $('wallFile').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; readWall(f); });
    $('walls').addEventListener('click', e => { const b = e.target.closest('[data-wall]'); if (!b) return; S.wall = b.dataset.wall; S.photo = null; renderWalls(); draw(); });
    $('wallM').addEventListener('change', e => { S.wallM = W.clampWall(e.target.value); e.target.value = S.wallM; cache = {}; draw(); renderPrice(); });
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
        S.mode = b.dataset.mode;
        if (S.mode === 'tpl' && !S.tpl && TPLS[0]) S.tpl = (tplList()[0] || TPLS[0]).id;
        renderMode(); renderTpls(); renderColors(); rebuild();
    }));
    let tt = 0;
    $('txt').addEventListener('input', e => { S.text = e.target.value; clearTimeout(tt); tt = setTimeout(() => { renderFonts(); renderPhrases(); renderLineCols(); rebuild(); }, 180); });
    $('phrases').addEventListener('click', e => {
        const b = e.target.closest('[data-phrase]'); if (!b) return;
        S.text = W.PHRASES[+b.dataset.phrase]; $('txt').value = S.text;
        const ar = W.AR_RE.test(S.text), f = W.fontById(S.font);
        if (ar && f.lang === 'en') S.font = W.DEFAULT_FONT;
        if (!ar && f.lang === 'ar') S.font = 'montserrat';
        renderFonts(); renderPhrases(); renderLineCols(); rebuild();
    });
    $('multi').addEventListener('change', e => {
        S.multi = e.target.checked;
        if (S.multi && !S.lineCols.length) { const other = S.color === 'gold-mirror' ? 'black' : 'gold-mirror'; S.lineCols = [S.color, other, S.color === 'white' ? 'black' : 'white']; }
        renderColors(); cache = {}; draw(); renderPrice();
    });
    $('lineCols').addEventListener('click', e => {
        const b = e.target.closest('[data-line]'); if (!b) return;
        const i = +b.dataset.line, cols = colsNow(); cols[i] = b.dataset.mat; S.lineCols = cols;
        renderLineCols(); cache = {}; draw(); renderPrice();
    });
    $('ftAr').parentElement.parentElement.addEventListener('click', e => { const b = e.target.closest('[data-font]'); if (!b) return; S.font = b.dataset.font; renderFonts(); rebuild(); });
    $('colors').addEventListener('change', e => { if (e.target.name === 'color') { S.color = e.target.value; renderColors(); cache = {}; draw(); renderPrice(); } });
    $('inlay').addEventListener('change', e => { S.inlay = e.target.checked; cache = {}; draw(); renderPrice(); });
    $('mms').addEventListener('change', e => { if (e.target.name === 'mm') { S.mm = W.mm(e.target.value); cache = {}; draw(); renderPrice(); } });
    $('wRange').addEventListener('input', e => { S.width = W.clampWidth(e.target.value); $('wNum').value = S.width; cache = {}; draw(); renderPrice(); });
    $('wNum').addEventListener('change', e => { S.width = W.clampWidth(e.target.value); renderSize(); cache = {}; draw(); renderPrice(); if (S.vec) renderVec(S.vec); });
    $('wRange').addEventListener('change', () => { if (S.vec) renderVec(S.vec); });
    $('kinds').addEventListener('change', e => { if (e.target.name === 'kind') { S.kind = e.target.value; if (isLit()) S.on = true; renderMode(); cache = {}; draw(); renderPrice(); } });
    $('tLit').addEventListener('click', () => { S.on = !S.on; renderMode(); cache = {}; draw(); });
    $('tCenter').addEventListener('click', () => { S.pos = { x: .5, y: .42 }; draw(); });
    $('logoFile').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; if (f) readLogo(f); });
    $('logoInvert').addEventListener('change', e => { S.invert = e.target.checked; rebuild().then(renderMode); });
    $('rights').addEventListener('change', renderPrice);
    $('tpls').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if (!b) return; pickTpl(b.dataset.tpl, true); });
    $('tplLang').addEventListener('click', e => { const b = e.target.closest('[data-tlang]'); if (!b) return; S.tplLang = b.dataset.tlang; renderTpls(); });
    $('tplCats').addEventListener('click', e => { const b = e.target.closest('[data-tcat]'); if (!b) return; S.tplCat = b.dataset.tcat; renderTpls(); });
    $('tplRandom').addEventListener('click', () => {
        const list = tplList(); if (!list.length) return;
        const others = list.length > 1 ? list.filter(t => t.id !== S.tpl) : list;
        pickTpl(others[Math.floor(Math.random() * others.length)].id, true);
        const b = $('tpls').querySelector(`[data-tpl="${S.tpl}"]`); if (b) b.scrollIntoView({ block: 'nearest' });
    });
    $('heroTpl').addEventListener('click', () => {
        S.mode = 'tpl'; if (!S.tpl && TPLS[0]) S.tpl = (tplList()[0] || TPLS[0]).id;
        renderMode(); renderTpls(); rebuild();
        $('modeTpl').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('tplColors').addEventListener('change', e => { S.tplColors = e.target.checked; renderMode(); rebuild(); });
    const setQty = q => { S.qty = Math.max(1, Math.min(50, parseInt(q) || 1)); $('qty').value = S.qty; renderPrice(); };
    $('qm').addEventListener('click', () => setQty(S.qty - 1));
    $('qp').addEventListener('click', () => setQty(S.qty + 1));
    $('qty').addEventListener('change', e => setQty(e.target.value));

    // ---------- صور الطلب ----------
    function sceneImage(on) {
        const bg = $('sendWall').checked ? BG : (S.photo ? wallCanvas('paint') : BG);
        const k = Math.min(1, 1000 / bg.width), c = mk(bg.width * k, bg.height * k);
        cache = {};
        paint(c.getContext('2d'), c.width, c.height, bg, { on });
        cache = {};
        return c.toDataURL('image/jpeg', .8);
    }
    // رسمة للورشة: الشكل على أبيض بالمقاسات، والخطين لو مضيء، وخط القص لو لوجو
    function workshopImage() {
        const Wd = 1000, s = Math.min((Wd - 80) / ART.w, 560 / ART.h), H = Math.round(ART.h * s + 170);
        const c = mk(Wd, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, H);
        const ox = (Wd - ART.w * s) / 2, oy = 70, sw = ART.w * s, sh = ART.h * s;
        if (ART.face) x.drawImage(ART.face, ox, oy, sw, sh);
        else if (multiNow() && ART.rows.length > 1) { const cols = colsNow(); x.drawImage(banded(sw, sh, s, i => W.materialById(cols[i]).face[1]), ox, oy, sw, sh); }
        else x.drawImage(tint(ART.shape, sw, sh, '#9a9a9a'), ox, oy, sw, sh);
        if (S.mode === 'logo' && S.vec) {
            const b = S.vec.box, k = sw / b.w; x.save(); x.setTransform(k, 0, 0, k, ox - b.x * k, oy - b.y * k); x.strokeStyle = '#e00'; x.lineWidth = 1.6 / k; x.stroke(new Path2D(S.vec.cut.d)); x.restore();
        }
        if (isLit()) {
            x.fillStyle = 'rgba(0,90,200,.55)';
            ART.rows.flatMap(r => W.railsFor({ x: ox + r.x * s, y: oy + r.y * s, w: r.w * s, h: r.h * s })).forEach(rl => x.fillRect(rl.x, rl.y, rl.w, rl.h));
        }
        x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#111';
        x.font = `800 26px 'Cairo', sans-serif`; x.fillText(S.mode === 'logo' ? 'برنت آند كت (للورشة)' : 'شكل القص (للورشة)', Wd / 2, 32);
        x.font = `800 24px 'Cairo', sans-serif`; x.fillText(`العرض ${S.width} سم × الارتفاع ${heightCm()} سم · ${S.mm} ملي`, Wd / 2, H - 62);
        x.font = `700 20px 'Cairo', sans-serif`; x.fillStyle = '#555';
        x.fillText(isLit() ? 'الأزرق = مكان الخطين (المجرى) اللي بيعدّي فيه السلك' : S.mode === 'logo' ? 'الأحمر = خط القص حوالين الطباعة' : 'بيتلزق على الحيطة بدبل فيس', Wd / 2, H - 26);
        return c.toDataURL('image/jpeg', .82);
    }
    const fit = (url, max) => url && url.length <= max ? url : null;
    const extra = () => ({ when: $('needBy').value || '', install: $('wantInstall').checked, contact: $('contactTime').value || '', wallPhoto: !!S.photo && $('sendWall').checked });
    function designLabel() {
        if (S.mode === 'logo') return 'لوجو برنت آند كت';
        if (S.mode === 'tpl') return `تصميم «${ART && ART.label || ''}»`;
        return `حروف «${linesNow().join(' / ').slice(0, 50)}»`;
    }
    function specsNow() {
        const lines = linesNow(), f = W.fontById(S.font), col = W.materialById(S.color), p = priceNow(), x = extra();
        const inlay = S.mode !== 'logo' && S.inlay && (multiNow() || S.color !== W.INLAY.id), mc = multiNow(), cols = colsNow();
        const what = S.mode === 'logo' ? [{ k: 'التصميم', v: `لوجو العميل (${S.logo ? S.logo.name : ''}) — مطبوع بألوانه على أكريليك أبيض ومتقصوص على حدوده` }]
            : S.mode === 'tpl' ? [{ k: 'التصميم', v: `تصميم جاهز: ${ART ? ART.label : ''}${S.tpl ? ` (${S.tpl})` : ''}` }, tplUsesColors() ? { k: 'الألوان', v: 'بألوان التصميم زي المعاينة (نأكد الخامة مع العميل)' } : { k: 'لون الأكريليك', v: col.label }]
                : lines.map((t, i) => ({ k: lines.length > 1 ? `الكلام — السطر ${i + 1}` : 'الكلام بالظبط', v: `«${t}»${mc ? ` — ${W.materialById(cols[i]).label}` : ''}` })).concat([{ k: 'الخط', v: f.label }, { k: 'لون الأكريليك', v: mc ? 'كل سطر بلونه (مكتوب جنب كل سطر)' : col.label }]);
        const rowsCm = S.mode === 'text' && ART ? ART.rows.map(r => Math.round(r.h * S.width / ART.w * 10) / 10) : [];
        return what.concat(inlay ? [{ k: 'التطعيم', v: W.INLAY.label }] : []).concat([
            { k: 'التخانة', v: `${S.mm} ملي` },
            { k: 'المقاس', v: `${S.width}×${heightCm()} سم (العرض × الارتفاع)` }
        ]).concat(rowsCm.length ? [{ k: 'ارتفاع الحروف', v: rowsCm.map((h, i) => `${rowsCm.length > 1 ? `سطر ${i + 1}: ` : ''}${h} سم`).join(' · ') }] : []).concat([
            { k: 'النوع', v: isLit() ? 'مضيء — متركّب على خطين بيعدّي فيهم السلك' : 'عادي — بيتلزق على الحيطة بدبل فيس' },
            { k: 'الحيطة', v: S.photo ? (x.wallPhoto ? 'العميل بعت صورة حيطته (في صورة الطلب)' : 'العميل جرّب على حيطته وماحبّش يبعت الصورة') : `جرّب على حيطة من الموقع (${(WALLS.find(w => w[0] === S.wall) || [])[1] || ''})` },
            { k: 'التركيب', v: x.install ? 'العميل عايز تركيب — نتفق على المكان والسعر' : 'من غير تركيب' }
        ]).concat(x.when ? [{ k: 'محتاجها قبل', v: x.when }] : []).concat(x.contact ? [{ k: 'أنسب وقت نكلمه', v: x.contact }] : []).concat([
            { k: 'السعر', v: p.quote ? `بيتأكد مع العميل (${quoteWhy(p)})${p.acrylic ? ` — الأكريليك لوحده تقريبًا ${money(p.acrylic)}` : ''}` : `${money(p.total)} تقريبي، من غير التوصيل والتوريد والتركيب — اتقال للعميل إنه سعر تقريبي ويتأكد قبل التنفيذ` }
        ]).concat(p.qty > 1 ? [{ k: 'العدد', v: `${p.qty} قطع` }] : []).concat(FK_RUSH.spec());
    }

    // ---------- نافذة الطلب ----------
    const modal = $('orderModal');
    let shot = null;
    FK_RUSH.mount($('wantInstall').closest('label'), () => { fillModal(); renderPrice(); });
    function fillModal() {
        shot = sceneImage(true);
        $('modalSummary').innerHTML = `<img src="${shot}" alt="شكل التصميم على الحيطة" style="width:100%;border-radius:8px;margin-bottom:8px">` + specsNow().filter(s => !/^(التركيب|محتاجها قبل|أنسب وقت|الحيطة)/.test(s.k)).map(s => `<div>${esc(s.k)}: <b>${esc(s.v)}</b></div>`).join('');
        const p = priceNow();
        $('modalPrice').innerHTML = (p.quote ? `<span class="st-price-new" style="font-size:1.05rem">السعر بنأكده معاك</span><span class="st-price-note">${esc(quoteWhy(p))}</span>${EXCL_HTML}` : `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>${p.qty > 1 ? `<span class="st-price-note">${money(p.unit)} للقطعة × ${p.qty}</span>` : ''}${p.rush ? '<span class="st-price-note">شامل زيادة المستعجل 20%</span>' : ''}${EXCL_HTML}`) + APPROX_HTML;
    }
    const openModal = () => {
        if (!canOrder()) return;
        $('sendWall').closest('label').hidden = !S.photo;
        fillModal();
        modal.classList.add('is-open'); $('customerName').focus();
        FK.track('begin_checkout', { item_id: 'wall' });
    };
    const closeModal = () => { modal.classList.remove('is-open'); $('openOrder').focus(); };
    $('openOrder').addEventListener('click', openModal);
    $('closeOrder').addEventListener('click', closeModal);
    $('sendWall').addEventListener('change', fillModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });

    const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function uploadLogo(key, ref) {
        const b64 = S.logo.full.split(',')[1], parts = [];
        for (let i = 0; i < b64.length; i += 900000) parts.push(b64.slice(i, i + 900000));
        if (parts.length > 24) throw new Error('too big');
        const node = FK.db().ref('printFiles/' + key);
        await withTimeout(node.child('meta').set({ orderRef: ref, chunks: parts.length, mime: 'image/jpeg', w: S.logo.fw, h: S.logo.fh, at: Date.now() }), 20000);
        for (let i = 0; i < parts.length; i++) await withTimeout(node.child('c/' + i).set(parts[i]), 90000);
        return parts.length;
    }

    $('orderForm').addEventListener('submit', async function (e) {
        e.preventDefault();
        if ($('hpWebsite') && $('hpWebsite').value) return; // حماية من البوتات
        const v = id => $(id).value.trim();
        const checks = [['customerName', !!v('customerName')], ['customerPhone', FK.isValidPhone(v('customerPhone'))], ['customerGov', !!v('customerGov')], ...FK.addressChecks('customer', v)];
        let first = null;
        checks.forEach(([id, ok]) => { $(id).closest('.field').classList.toggle('has-error', !ok); if (!ok && !first) first = id; });
        if (first) { $(first).focus(); return; }
        const btn = $('submitOrder'); btn.classList.add('is-loading'); $('orderMsg').innerHTML = '';
        const p = priceNow(), ref = FK.makeRef(), isLogo = S.mode === 'logo';
        let key = null, logoOk = false, chunks = 0;
        try { key = FK.db().ref('orders').push().key; } catch (err) { }
        if (isLogo && key) { try { chunks = await uploadLogo(key, ref); logoOk = true; } catch (err) { logoOk = false; } }
        let back = null; try { back = fit(workshopImage(), 250000); } catch (err) { }
        let off = null; if (isLit()) { try { off = fit(sceneImage(false), 250000); } catch (err) { } }
        const specs = specsNow();
        if (isLogo && !logoOk) specs.unshift({ k: '⚠ ملف اللوجو', v: 'ماوصلش مع الطلب — اطلبه من العميل على واتساب' });
        const hCm = heightCm(), name = `${designLabel()} ${S.width}×${hCm} سم`;
        const item = {
            id: 'wall-' + S.mode + (isLit() ? '-lit' : ''), name, qty: p.qty,
            image: fit(shot || sceneImage(true), 250000) || '', imageLabel: isLit() ? 'التصميم على الحيطة منوّر' : 'التصميم على الحيطة',
            imageBack: back || '', imageBackLabel: isLogo ? 'برنت آند كت للورشة' : 'شكل القص للورشة',
            option: `${S.mode === 'text' ? W.fontById(S.font).label : designLabel()} — ${isLogo ? 'مطبوع على أبيض' : multiNow() ? colsNow().map(c => W.materialById(c).label).join(' / ') : W.materialById(S.color).label} — ${S.width}×${hCm} — ${S.mm} ملي${isLit() ? ' — مضيء' : ''}`,
            note: `${designLabel()} — ${S.width}×${hCm} سم — ${S.mm} ملي — ${isLit() ? 'مضيء على خطين' : 'دبل فيس'}`,
            specs, isLink: false, priceText: p.quote ? '' : String(p.total), finalPrice: p.quote ? 0 : p.total
        };
        const x = extra();
        const svg = isLogo && S.vec ? W.toSvg(S.vec, S.width) : null;
        const orderData = {
            orderRef: ref, customerName: v('customerName'), customerPhone: FK.normalizePhone(v('customerPhone')),
            governorate: v('customerGov'), address: `${v('customerGov')} — ${FK.addressText(FK.addressParts('customer', v))}`, addressParts: FK.addressParts('customer', v),
            cartItems: [item], note: [v('orderNotes') || 'لا توجد تفاصيل إضافية', FK_RUSH.noteText()].filter(Boolean).join(' — '),
            totalPrice: p.quote ? 0 : p.total, subTotal: p.quote ? 0 : p.total, shippingFee: null, quantity: p.qty,
            wall: {
                mode: S.mode, lines: S.mode === 'text' ? linesNow() : null, font: S.mode === 'text' ? S.font : null, template: S.mode === 'tpl' ? S.tpl : null,
                color: isLogo ? W.DEFAULT_LOGO_BASE : S.color, lineColors: multiNow() ? colsNow() : null, inlay: !isLogo && S.inlay && (multiNow() || S.color !== W.INLAY.id), mm: S.mm, width: S.width, height: hCm, lit: isLit(),
                pricing: p.quote ? { quote: true, reason: p.reason, acrylic: p.acrylic || null } : { perM2: p.perM2, area: p.area, base: p.base, inlay: p.inlay, cost: p.cost, profit: W.COST.profit, unit: p.unit },
                svg: svg && svg.length <= 150000 ? svg : null, offImage: off, rush: FK_RUSH.on(), install: x.install, needBy: x.when || null, contactTime: x.contact || null, wallPhoto: x.wallPhoto
            },
            printFile: logoOk ? { key, chunks, w: S.logo.fw, h: S.logo.fh, name: `${ref}-logo.jpg` } : null,
            timestamp: Date.now(), orderState: 'active', source: 'web-v2-wall'
        };
        FK.submitOrder({ key, data: orderData, tracking: { type: 'cart', items: [{ name: item.name, qty: item.qty }], total: p.quote ? 0 : p.total, estimate: true, shippingFee: null, governorate: v('customerGov') } }).then(() => {
            FK.track('purchase_request', { item_id: 'wall', value: p.quote ? 0 : p.total });
            const waText = `السلام عليكم، عملت طلب حروف أكريليك على الحيطة من الموقع ورقمه ${ref}` + (isLogo && !logoOk ? '\nوهبعتلكم ملف اللوجو هنا' : '');
            $('orderBox').innerHTML = `
                <div class="success-box">
                    <div class="check"><i class="fa-solid fa-check"></i></div>
                    <h2 class="h3">طلبك اتسجل بنجاح</h2>
                    <p class="muted">رقم طلبك</p><div class="ref">${esc(ref)}</div>
                    <p class="small"><b>${p.quote ? 'السعر هنبعتهولك' : money(p.total) + ' تقريبًا'}</b> <span class="muted">(${EXCL})</span></p>
                    <p class="muted small">هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا. هنكلمك قريب نأكد الشكل والسعر النهائي ومصاريف الشحن قبل التنفيذ.</p>
                    ${isLogo && !logoOk ? '<div class="notice"><i class="fa-solid fa-circle-info"></i><span>ملف اللوجو ماوصلش مع الطلب بسبب النت. ابعته لنا على واتساب.</span></div>' : ''}
                    <a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a>
                    <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink(waText)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب${isLogo && !logoOk ? '' : ' (اختياري)'}</a>
                    <button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">تصميم جديد</button>
                </div>`;
        }).catch(err => {
            btn.classList.remove('is-loading');
            $('orderMsg').innerHTML = FK.isOrderLimit(err) ? FK.orderLimitHTML() : '<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني أو كلمنا واتساب.</span></div>';
        });
    });

    let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(draw, 120); });

    // التصميمات الجاهزة (آيات وغيرها): بتتضاف في /assets/img/wall-designs/designs.json
    fetch('/assets/img/wall-designs/designs.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(list => {
        const seen = {};
        TPLS = (Array.isArray(list) ? list : []).filter(t => t && t.id && t.src && /^\/assets\/img\/wall-designs\//.test(t.src) && !seen[t.id] && (seen[t.id] = 1)).map(t => ({ id: String(t.id), label: String(t.label || t.id), src: t.src, thumb: t.thumb && /^\/assets\/img\/wall-designs\//.test(t.thumb) ? t.thumb : null, cat: TPL_CATS.some(c => c[0] === t.cat) ? t.cat : '', lang: t.lang === 'ar' || t.lang === 'en' ? t.lang : '', multi: !!t.multi, hidePrice: t.hidePrice !== false }));
        renderTpls();
        const want = (location.search.match(/[?&]design=([\w-]+)/) || [])[1];
        if (want && TPLS.some(t => t.id === want)) { S.mode = 'tpl'; S.tpl = want; const w = TPLS.find(t => t.id === want); if (w.cat === 'faith') S.tplCat = 'faith'; renderMode(); renderTpls(); rebuild(); }
        else if (/[?&]tab=designs/.test(location.search) && TPLS.length) { S.mode = 'tpl'; S.tpl = (tplList()[0] || TPLS[0]).id; renderMode(); renderTpls(); rebuild(); }
    }).catch(() => { });

    // لينك مباشر: /wall?logo=1 يفتح على رفع اللوجو
    if (/[?&]logo=1/.test(location.search)) S.mode = 'logo';
    renderWalls(); renderFonts(); renderPhrases(); renderColors(); renderMm(); renderSize(); renderMode(); setBg();
    rebuild();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderFonts(); if (S.mode === 'text') rebuild(); });
});
