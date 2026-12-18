// صفحة استوديو النيون (/neon): كلام أو لوجو، المعاينة، القياس، السعر، والطلب
document.addEventListener('DOMContentLoaded', function () {
    FK.renderChrome('neon');
    const $ = id => document.getElementById(id);
    const N = window.FK_NEON;
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const S = { mode: 'text', text: 'فكرة خشبة', font: 'lemonada', color: 'pink', width: N.SIZE.def, mat: 'clear', shape: 'shape', mount: 'wall', gold: false, on: true, scene: 'brick', qty: 1, lineColors: [], logo: null, logoMode: 'outline', invert: false };
    // صورة حيطة العميل: بتفضل على جهازه، ومكان اليافطة وحجمها عليها
    const CAM = { url: '', x: 50, y: 45, k: .7, dim: .35 };
    const FS = 120; // مقاس الخط اللي بنقيس بيه (بيكسل)
    let M = null, D = null, measuring = 0;
    const backingId = () => `${S.mat}-${S.shape}${S.gold && N.materialById(S.mat).gold ? '-gold' : ''}`;
    // التطعيم الدهبي بيظهر بس مع الخامات اللي بيتلزق عليها (الأسود والخشب)
    const renderGold = () => { const ok = !!N.materialById(S.mat).gold; $('goldWrap').hidden = !ok; $('goldInlay').checked = ok && S.gold; };

    $('studioWa').href = FK.waLink('السلام عليكم، عايز نيون مخصوص (لوجو أو رسمة)');
    $('customerGov').innerHTML = FK.govOptions();
    $('txt').value = S.text;
    const linesNow = () => N.cleanLines(S.text);
    // لون كل سطر لوحده (اختياري): لو السطر مالوش لون بياخد اللون الأساسي
    const lineCol = i => N.colorById((S.mode === 'text' && S.lineColors[i]) || S.color);
    const multiColor = () => S.mode === 'text' && linesNow().some((t, i) => S.lineColors[i] && S.lineColors[i] !== S.color);
    const colorLabel = () => multiColor() ? linesNow().map((t, i) => `سطر ${i + 1}: ${lineCol(i).label}`).join(' · ') : N.colorById(S.color).label;
    const isAr = () => N.AR_RE.test(S.text);
    // علامة مائية بلوجو فكرة خشبة على المعاينة (عشان أي سكرين شوت أو تسجيل شاشة يبان إنه من عندنا)
    const mark = document.createElement('div'); mark.className = 'nn-mark'; mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<img src="/assets/img/brand/logo-192.png" alt=""><span>فكرة خشبة · fakret5shba.com</span>';
    $('scene').appendChild(mark);

    const matSpec = m => m.spec || (m.mm ? `${m.mm} ملي` : '');
    const tone = () => N.sceneById(S.scene).tone;
    // ---------- الاختيارات ----------
    function renderFonts() {
        const sample = (linesNow()[0] || '').slice(0, 14);
        const tile = f => `<button class="ft" type="button" data-font="${f.id}" aria-pressed="${S.font === f.id}"><span class="nn-ft" style="font-family:${f.css};font-weight:${f.weight}">${esc(sample && (f.lang === 'ar' || !isAr()) ? sample : (f.lang === 'ar' ? 'نيون' : 'Neon'))}</span><small>${esc(f.label)}</small></button>`;
        $('ftAr').innerHTML = N.FONTS.filter(f => f.lang === 'ar').map(tile).join('');
        $('ftEn').innerHTML = N.FONTS.filter(f => f.lang === 'en').map(tile).join('');
        const f = N.fontById(S.font);
        $('fontNote').textContent = isAr() && f.lang === 'en' ? 'الخط ده إنجليزي، فالحروف العربي هتتكتب بخط ليموناضة. اختار خط عربي لو الكلام عربي.' : '';
    }
    function renderColors() {
        $('colors').innerHTML = N.COLORS.map(c => `<label class="nn-color" style="--c:${c.hex}"><input type="radio" name="color" value="${c.id}" ${S.color === c.id ? 'checked' : ''}><i></i>${esc(c.label)}</label>`).join('');
        renderLineColors();
    }
    function renderLineColors() {
        const box = $('lineColors'); if (!box) return;
        const lines = S.mode === 'text' ? linesNow() : [];
        S.lineColors = S.lineColors.slice(0, N.MAX_LINES);
        box.hidden = lines.length < 2;
        if (box.hidden) { box.innerHTML = ''; return; }
        box.innerHTML = '<b>عايز كل سطر بلون؟ (اختياري)</b>' + lines.map((t, i) => `<label class="nn-line-color">سطر ${i + 1} «${esc(t.slice(0, 18))}»<select data-line-color="${i}"><option value="">زي اللون اللي فوق</option>${N.COLORS.map(c => `<option value="${c.id}" ${S.lineColors[i] === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>`).join('');
    }
    function renderBackings() {
        $('shapes').innerHTML = N.SHAPES.map(x => `<label class="opt start"><input type="radio" name="shape" value="${x.id}" ${S.shape === x.id ? 'checked' : ''}><b>${esc(x.label)}</b><small>${x.id === 'shape' ? `الخلفية بتتقص حوالين الكلام بهامش ${N.MARGIN_CM} سم` : 'لوح مستطيل ورا النيون'}</small></label>`).join('');
        $('materials').innerHTML = N.MATERIALS.map(m => `<label class="opt start"><input type="radio" name="mat" value="${m.id}" ${S.mat === m.id ? 'checked' : ''}><span class="nn-sw" style="background:${m.sw}"></span><b>${esc(m.label)}</b><small data-mat-price="${m.id}">${esc(matSpec(m))}</small></label>`).join('');
        $('mounts').innerHTML = N.MOUNTS.map(m => `<label class="opt start"><input type="radio" name="mount" value="${m.id}" ${S.mount === m.id ? 'checked' : ''}><b>${esc(m.label)}</b><small>${esc(m.sub)}</small></label>`).join('');
    }
    function renderSize() {
        $('presets').innerHTML = N.SIZE.presets.filter(w => w >= N.minWidthMat(S.mat)).map(w => `<button class="chip" type="button" data-w="${w}" aria-pressed="${S.width === w}">${w} سم</button>`).join('');
        const mn = N.minWidthMat(S.mat);
        Object.assign($('wRange'), { min: mn, max: N.SIZE.max, step: 1, value: S.width });
        Object.assign($('wNum'), { min: mn, max: N.SIZE.max, step: 1, value: S.width });
        $('sizeNote').textContent = mn > N.SIZE.min ? `أصغر عرض للأكريليك ${mn} سم.` : '';
    }
    function renderMode() {
        document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === S.mode)));
        $('modeText').hidden = S.mode !== 'text'; $('modeLogo').hidden = S.mode !== 'logo'; $('fontSec').hidden = S.mode !== 'text';
        // ترقيم الخطوات بيتظبط لما قسم الخط يستخبى
        const nums = S.mode === 'text' ? ['٣.', '٤.', '٥.', '٦.', '٧.'] : ['٢.', '٣.', '٤.', '٥.', '٦.'];
        document.querySelectorAll('.step-n').forEach((el, i) => { el.textContent = nums[i] || el.textContent; });
        $('logoOpts').hidden = !S.logo; renderLineColors();
        $('logoModes').innerHTML = [['outline', 'على حواف اللوجو', 'للوجو المليان (الشكل المقفول)'], ['center', 'على خطوط اللوجو', 'للرسم الخطي والتوقيع']]
            .map(([v, l, sub]) => `<label class="opt start"><input type="radio" name="logoMode" value="${v}" ${S.logoMode === v ? 'checked' : ''}><b>${l}</b><small>${sub}</small></label>`).join('');
    }

    // ---------- القياس (كلام): نرسم الكلام ونطلع منه طول النيون ----------
    async function measureText() {
        const lines = linesNow(), f = N.fontById(S.font);
        if (!lines.length) return null;
        const font = `${f.weight} ${FS}px ${f.css}`;
        try { await document.fonts.load(font, lines.join(' ')); await document.fonts.load(`400 ${FS}px 'FKN Lemonada'`, lines.join(' ')); } catch (e) { }
        const c = document.createElement('canvas'), g = c.getContext('2d');
        g.font = font;
        const pad = Math.round(FS * 0.7), lh = Math.round(FS * 1.35);
        const Wf = Math.ceil(Math.max(...lines.map(t => g.measureText(t).width))) + pad * 2, Hf = lh * lines.length + pad * 2;
        const k = Math.min(1, 1600 / Wf, 900 / Hf); // نصغّر لو الكلام طويل عشان القياس يبقى سريع
        const w = Math.max(1, Math.ceil(Wf * k)), h = Math.max(1, Math.ceil(Hf * k));
        c.width = w; c.height = h;
        g.setTransform(k, 0, 0, k, 0, 0); g.font = font; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((t, i) => { g.direction = N.AR_RE.test(t) ? 'rtl' : 'ltr'; g.fillText(t, Wf / 2, pad + lh * (i + .5)); });
        const px = g.getImageData(0, 0, w, h).data;
        const full = new Uint8Array(w * h);
        for (let i = 0, n = w * h; i < n; i++) if (px[i * 4 + 3] > 110) full[i] = 1;
        const cut = crop(full, w, h); if (!cut) return null;
        const r = N.tubeLength(cut.bin, cut.w, cut.h);
        // ارتفاع كل سطر لوحده (عشان الحروف الصغيرة)
        const lineH = lines.map((t, i) => {
            const a = Math.floor((pad + lh * i) * k), b = Math.min(h, Math.ceil((pad + lh * (i + 1)) * k));
            let top = -1, bot = -1;
            for (let y = a; y < b; y++) { let any = 0; for (let x = cut.x0; x <= cut.x1 && !any; x++) any = full[y * w + x]; if (any) { if (top < 0) top = y; bot = y; } }
            return top < 0 ? 0 : bot - top + 1;
        }).filter(Boolean);
        return { kind: 'text', lenPx: r.len, inkW: cut.x1 - cut.x0 + 1, inkH: cut.y1 - cut.y0 + 1, lineH, k, bin: cut.bin, skel: r.skeleton, bw: cut.w, bh: cut.h };
    }
    // يقص الصورة على الحبر بهامش بيكسلين
    function crop(full, w, h) {
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let i = 0, n = w * h; i < n; i++) if (full[i]) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        const cx0 = Math.max(0, x0 - 2), cy0 = Math.max(0, y0 - 2), cw = Math.min(w, x1 + 3) - cx0, ch = Math.min(h, y1 + 3) - cy0;
        const bin = new Uint8Array(cw * ch);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) bin[y * cw + x] = full[(y + cy0) * w + x + cx0];
        return { bin, w: cw, h: ch, x0, y0, x1, y1 };
    }

    // ---------- اللوجو: نطلّع شكله ومسار النيون عليه ----------
    function logoMask() {
        const L = S.logo; if (!L) return null;
        // الرسمة نفسها (الكلام والأشكال) من غير الخلفية، والنقط الصغيرة بتتشال
        const r = N.logoInk(L.data, L.w, L.h, { alpha: L.alpha, invert: S.invert });
        return crop(r.bin, L.w, L.h);
    }
    function measureLogo(suggest) {
        const cut = logoMask(); if (!cut) return null;
        if (suggest) S.logoMode = N.suggestMode(cut.bin, cut.w, cut.h);
        const r = N.logoPath(cut.bin, cut.w, cut.h, S.logoMode);
        return { kind: 'logo', lenPx: r.len, inkW: cut.w, inkH: cut.h, lineH: [], k: 1, bin: cut.bin, skel: r.path, bw: cut.w, bh: cut.h };
    }
    async function readLogo(file) {
        $('logoMsg').innerHTML = '<p class="rule-note"><i class="fa-solid fa-spinner fa-spin"></i> بنحوّل اللوجو لنيون…</p>';
        // بنحسّن اللوجو ونكبّره لو صغير بدل ما نرفضه
        if (window.FK_PHOTO) { const fx = await FK_PHOTO.improve(file, { minShort: 400, maxLong: 2400, keepAlpha: true, tone: false }); if (fx.error) { $('logoMsg').innerHTML = `<div class="notice error"><span>${esc(fx.error)}</span></div>`; return; } file = fx.file; }
        if (file.size > 25 * 1024 * 1024) { $('logoMsg').innerHTML = '<div class="notice error"><span>الملف كبير أوي. ابعت صورة أقل من 25 ميجا.</span></div>'; return; }
        const url = URL.createObjectURL(file);
        let im;
        try { im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
        catch (e) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>مش قادرين نفتح الملف ده. ابعته PNG أو JPG.</span></div>'; return; }
        const W0 = im.naturalWidth, H0 = im.naturalHeight;
        if (Math.min(W0, H0) < 120) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>الصورة صغيرة أوي. ابعت لوجو أوضح، أو ابعتهولنا واتساب ونرسمهولك.</span></div>'; return; }
        // نسخة للقياس (صغيرة) ونسخة تتبعت مع الطلب
        const k = Math.min(1, 520 / Math.max(W0, H0)), c = document.createElement('canvas'); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k);
        const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
        const data = g.getImageData(0, 0, c.width, c.height).data;
        let transparent = 0; for (let i = 3; i < data.length; i += 4) if (data[i] < 200) transparent++;
        const kf = Math.min(1, 2000 / Math.max(W0, H0)), f = document.createElement('canvas'); f.width = Math.round(W0 * kf); f.height = Math.round(H0 * kf);
        const fg = f.getContext('2d'); fg.fillStyle = '#fff'; fg.fillRect(0, 0, f.width, f.height); fg.drawImage(im, 0, 0, f.width, f.height);
        URL.revokeObjectURL(url);
        S.logo = { data, w: c.width, h: c.height, alpha: transparent > data.length / 4 * 0.05, full: f.toDataURL('image/jpeg', .9), fw: f.width, fh: f.height, name: String(file.name || 'logo').slice(0, 80) };
        S.invert = false; $('logoInvert').checked = false;
        $('logoBtn').textContent = 'غيّر اللوجو';
        // صورة فوتوغرافيا أو رسمة فيها تفاصيل كتير: نقول للعميل إن فريقنا هيعيد رسمها نيون
        S.logo.detailed = N.logoInk(data, c.width, c.height, { alpha: S.logo.alpha }).detailed;
        $('logoMsg').innerHTML = S.logo.detailed
            ? `<div class="notice" id="logoRedraw"><i class="fa-solid fa-pen-nib"></i><span>الصورة دي فيها تفاصيل كتير على النيون، فاللي قدامك شكل تقريبي للخطوط الأساسية بس. فريقنا هيعيد رسمها نيون بخطوط نظيفة ويبعتهالك تشوفها قبل التنفيذ.</span></div>`
            : `<p class="rule-note"><i class="fa-solid fa-check"></i> اللوجو اتحمّل (${esc(S.logo.name)}). ده شكل تقريبي، وبنراجع الملف معاك قبل التنفيذ.</p>`;
        renderMode(); update(true, true);
    }

    async function measure(suggest) { return S.mode === 'logo' ? measureLogo(suggest) : measureText(); }

    // ---------- الرسم على كانفاس (المعاينة وصورة الطلب بنفس الشكل بالظبط) ----------
    function fillFor(g, mat, x, y, w, h) {
        if (!mat.canvas) return mat.id === 'clear' ? 'rgba(255,255,255,.10)' : mat.fill;
        const gr = g.createLinearGradient(x, y, x + w, y + h);
        mat.canvas.forEach((col, i) => gr.addColorStop(i / (mat.canvas.length - 1), col));
        return gr;
    }
    const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mix = (h1, h2, t) => { const a = hexRgb(h1), b = hexRgb(h2); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
    const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
    // الخلفية المقصوصة على الشكل: بنرسم الشكل بحواف مدورة، وبعدين نعمله تنعيم (blur + threshold) زي قص الـ CNC
    // عشان النقط والزوايا الصغيرة متطلعش الحرف «مشرشر»، وبعدين نلوّنه بالخامة
    function paintShape(g, drawMask, mat, clear, box, light) {
        const cw = g.canvas.width, ch = g.canvas.height, sc = .5, w2 = Math.ceil(cw * sc), h2 = Math.ceil(ch * sc);
        const a = mkCanvas(w2, h2), ax = a.getContext('2d'); ax.setTransform(sc, 0, 0, sc, 0, 0); drawMask(ax, 0);
        let body = a, rim;
        if (typeof ax.filter === 'string') {
            const bl = mkCanvas(w2, h2), bx = bl.getContext('2d');
            bx.filter = `blur(${Math.max(1, box.m * sc * .6).toFixed(1)}px)`; bx.drawImage(a, 0, 0); bx.filter = 'none';
            const src = bx.getImageData(0, 0, w2, h2).data;
            const thr = T => {
                const c = mkCanvas(w2, h2), x = c.getContext('2d'), id = x.createImageData(w2, h2), d = id.data, lo = (T - .02) * 255, hi = (T + .02) * 255;
                for (let i = 3; i < d.length; i += 4) { const v = src[i]; d[i] = v <= lo ? 0 : v >= hi ? 255 : (v - lo) / (hi - lo) * 255; }
                x.putImageData(id, 0, 0); return c;
            };
            body = thr(.44); rim = thr(.3);
        } else { rim = mkCanvas(w2, h2); const rx = rim.getContext('2d'); rx.setTransform(sc, 0, 0, sc, 0, 0); drawMask(rx, 2); }
        const tint = (mk, style) => { const c = mkCanvas(cw, ch), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(mk, 0, 0, cw, ch); x.globalCompositeOperation = 'source-in'; x.fillStyle = style; x.fillRect(0, 0, cw, ch); return c; };
        g.save();
        g.shadowColor = clear ? (light ? 'rgba(0,0,0,.06)' : 'rgba(0,0,0,.08)') : (light ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,.55)');
        g.shadowBlur = Math.max(8, box.m * .9); g.shadowOffsetY = Math.max(3, box.m * .35);
        g.drawImage(tint(rim, clear ? (light ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.07)') : mat.edge), 0, 0);
        g.restore();
        g.drawImage(tint(body, clear ? (light ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.015)') : fillFor(g, mat, box.x, box.y, box.w, box.h)), 0, 0);
    }
    function paintRect(g, rx, ry, rw, rh, mat, clear, m, light) {
        const r = Math.min(14, m * .7), path = () => { g.beginPath(); if (g.roundRect) g.roundRect(rx, ry, rw, rh, r); else g.rect(rx, ry, rw, rh); };
        g.save();
        g.shadowColor = clear ? (light ? 'rgba(0,0,0,.06)' : 'rgba(0,0,0,.08)') : (light ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,.55)');
        g.shadowBlur = Math.max(8, m * .9); g.shadowOffsetY = Math.max(3, m * .35);
        path(); g.fillStyle = clear ? (light ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.015)') : fillFor(g, mat, rx, ry, rw, rh); g.fill(); g.restore();
        g.save(); path(); g.lineWidth = Math.max(1, m * (mat.goldTrim ? .22 : .06)); g.strokeStyle = clear ? (light ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.09)') : mat.edge; g.stroke(); g.restore();
        // مسامير التثبيت في الأركان
        const sr = Math.max(1.6, m * .16), ins = Math.max(sr * 2.2, m * .45);
        [[rx + ins, ry + ins], [rx + rw - ins, ry + ins], [rx + ins, ry + rh - ins], [rx + rw - ins, ry + rh - ins]].forEach(([x, y]) => {
            const gr = g.createRadialGradient(x - sr * .3, y - sr * .3, sr * .1, x, y, sr);
            gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#c9ccd2'); gr.addColorStop(1, '#6f737a');
            g.beginPath(); g.arc(x, y, sr, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
        });
    }
    // إضاءة خفيفة على الحيطة ورا اليافطة لما تبقى منوّرة
    // التوهج بيضيع تمامًا قبل حدود الرسمة، عشان ميبانش مستطيل ملوّن على الطوب أو صورة العميل
    function wallGlow(g, cx, cy, rw, rh, hex, light) {
        const W = g.canvas.width, H = g.canvas.height;
        const rx = Math.max(4, Math.min(rw * .72, cx - 1, W - cx - 1)), ry = Math.max(4, Math.min(rh * 1.15, cy - 1, H - cy - 1));
        const [R, G, B] = hexRgb(hex), gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(${R},${G},${B},${light ? .10 : .22})`); gr.addColorStop(.55, `rgba(${R},${G},${B},${light ? .05 : .1})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
        g.save(); g.translate(cx, cy); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // نيون الكلام: بنقيس الحبر الحقيقي ونوسّطه، والخلفية بحواف ناعمة، والنيون بتوهج على 3 طبقات + قلب فاتح
    function drawTextNeon(g, X, Y, AW, AH, opts) {
        const lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat, light = opts.wall === 'light';
        if (!lines.length) return;
        const ref = 100, fontAt = sz => `${f.weight} ${sz}px ${f.css}`;
        g.save(); g.font = fontAt(ref); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        const lh0 = ref * 1.35, met = lines.map(t => { g.direction = N.AR_RE.test(t) ? 'rtl' : 'ltr'; return g.measureText(t); });
        const asc = m => m.actualBoundingBoxAscent || ref * .8, dsc = m => m.actualBoundingBoxDescent || ref * .2;
        const left = m => m.actualBoundingBoxLeft != null ? m.actualBoundingBoxLeft : m.width / 2, right = m => m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight : m.width / 2;
        const top0 = Math.min(...met.map((m, i) => i * lh0 - asc(m))), bot0 = Math.max(...met.map((m, i) => i * lh0 + dsc(m)));
        const inkW0 = Math.max(...met.map(m => left(m) + right(m))), inkH0 = bot0 - top0;
        const mr = N.MARGIN_CM / Math.max(1, D.W); // الهامش كنسبة من عرض الحبر
        const k = Math.min(AW / (inkW0 * (1 + 2 * mr)), AH / (inkH0 + 2 * mr * inkW0));
        const fs = ref * k, lh = lh0 * k, inkW = inkW0 * k, inkH = inkH0 * k, m = mr * inkW;
        const cx = X + AW / 2, oy = Y + AH / 2 - inkH / 2 - top0 * k;
        const P = lines.map((t, i) => { const mm = met[i]; return { t, i, rtl: N.AR_RE.test(t), x: cx + (left(mm) - right(mm)) * k / 2, y: oy + i * lh, l: cx - (left(mm) + right(mm)) * k / 2, r: cx + (left(mm) + right(mm)) * k / 2, a: asc(mm) * k, d: dsc(mm) * k }; });
        g.restore();
        const each = (x, fn) => P.forEach(p => { x.direction = p.rtl ? 'rtl' : 'ltr'; fn(p); });
        const setFont = x => { x.font = fontAt(fs); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; };
        const box = { x: cx - inkW / 2 - m, y: Y + AH / 2 - inkH / 2 - m, w: inkW + 2 * m, h: inkH + 2 * m, m };
        if (opts.on) wallGlow(g, cx, Y + AH / 2, box.w, box.h, col.hex, light);
        if (b.shape) {
            paintShape(g, (x, extra) => {
                setFont(x); x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = 2 * m + extra * 2; x.strokeStyle = '#000'; x.fillStyle = '#000';
                each(x, p => { x.strokeText(p.t, p.x, p.y); x.fillText(p.t, p.x, p.y); });
                // كباري بين الحروف والسطور عشان القطعة تبقى حتة واحدة
                P.forEach((p, i) => {
                    const mid = p.y - (p.a - p.d) / 2, th = Math.max(m * .9, Math.min((p.a + p.d) * .55, m * 2)) + extra * 2;
                    x.lineWidth = th; x.beginPath(); x.moveTo(p.l + th / 2, mid); x.lineTo(p.r - th / 2, mid); x.stroke();
                    if (i) { const q = P[i - 1], qm = q.y - (q.a - q.d) / 2; x.lineWidth = 2 * m * .9 + extra * 2; x.beginPath(); x.moveTo(cx, qm); x.lineTo(cx, mid); x.stroke(); }
                });
            }, mat, b.clear, box, light);
        } else paintRect(g, box.x, box.y, box.w, box.h, mat, b.clear, m, light);
        setFont(g);
        if (opts.on) {
            const px = Math.max(6, fs * .12), alpha = light ? .55 : .9;
            g.save();
            [[px * 4.2, alpha * .7], [px * 2, alpha], [px * .8, 1]].forEach(([bl, al]) => { g.globalAlpha = al; g.shadowBlur = bl; each(g, p => { const h = lineCol(p.i).hex; g.fillStyle = h; g.shadowColor = h; g.fillText(p.t, p.x, p.y); }); });
            g.restore();
            g.save(); g.shadowBlur = Math.max(2, px * .3); each(g, p => { const h = lineCol(p.i).hex; g.fillStyle = mix(h, '#ffffff', .62); g.shadowColor = h; g.fillText(p.t, p.x, p.y); }); g.restore();
        } else {
            g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3; g.shadowOffsetY = 2; each(g, p => { g.fillStyle = mix(lineCol(p.i).hex, '#efebe3', .72); g.fillText(p.t, p.x, p.y); }); g.restore();
        }
        return box;
    }
    function drawLogoNeon(g, X, Y, AW, AH, opts) {
        const col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat, light = opts.wall === 'light';
        const mr = N.MARGIN_CM / Math.max(1, D.W);
        const s = Math.min(AW / (M.bw * (1 + 2 * mr)), AH / (M.bh + 2 * mr * M.bw)), ox = X + (AW - M.bw * s) / 2, oy = Y + (AH - M.bh * s) / 2;
        const pxPerCm = (M.bw * s) / D.W, margin = Math.max(4, N.MARGIN_CM * pxPerCm), tube = Math.max(1.6, 0.7 * pxPerCm);
        const box = { x: ox - margin, y: oy - margin, w: M.bw * s + margin * 2, h: M.bh * s + margin * 2, m: margin };
        if (opts.on) wallGlow(g, ox + M.bw * s / 2, oy + M.bh * s / 2, box.w, box.h, col.hex, light);
        if (b.shape) {
            const mask = mkCanvas(M.bw, M.bh), mg = mask.getContext('2d'), id = mg.createImageData(M.bw, M.bh);
            const solid = N.fillHoles(M.bin, M.bw, M.bh);
            for (let i = 0; i < M.bw * M.bh; i++) if (solid[i]) { id.data[i * 4 + 3] = 255; }
            mg.putImageData(id, 0, 0);
            paintShape(g, (x, extra) => {
                const r0 = margin + extra;
                for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2; for (const r of [r0, r0 * .66, r0 * .33]) x.drawImage(mask, ox + Math.cos(t) * r, oy + Math.sin(t) * r, M.bw * s, M.bh * s); }
                x.drawImage(mask, ox, oy, M.bw * s, M.bh * s);
            }, mat, b.clear, box, light);
        } else paintRect(g, box.x, box.y, box.w, box.h, mat, b.clear, margin, light);
        const cw = g.canvas.width, ch = g.canvas.height;
        const tubeC = mkCanvas(cw, ch), tg = tubeC.getContext('2d'), core = mkCanvas(cw, ch), cg = core.getContext('2d');
        tg.fillStyle = opts.on ? col.hex : mix(col.hex, '#efebe3', .72); cg.fillStyle = mix(col.hex, '#ffffff', .62);
        const d = tube, dc = Math.max(1, tube * .45);
        for (let y = 0; y < M.bh; y++) for (let x = 0; x < M.bw; x++) if (M.skel[y * M.bw + x]) {
            const px = ox + (x + .5) * s, py = oy + (y + .5) * s;
            tg.beginPath(); tg.arc(px, py, d / 2, 0, Math.PI * 2); tg.fill();
            if (opts.on) { cg.beginPath(); cg.arc(px, py, dc / 2, 0, Math.PI * 2); cg.fill(); }
        }
        if (opts.on) { g.save(); g.shadowColor = col.hex; const al = light ? .55 : .9; [[tube * 4.2, al * .7], [tube * 2, al], [tube * .8, 1]].forEach(([bl, a2]) => { g.globalAlpha = a2; g.shadowBlur = bl; g.drawImage(tubeC, 0, 0); }); g.restore(); g.drawImage(core, 0, 0); }
        else { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3; g.shadowOffsetY = 2; g.drawImage(tubeC, 0, 0); g.restore(); }
        return box;
    }

    // ---------- المعاينة ----------
    function renderSign() {
        const sign = $('sign'), scene = $('scene'), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat;
        const photo = S.scene === 'photo' && !!CAM.url;
        const sc = photo ? { id: 'photo', tone: 'dark', img: CAM.url } : N.sceneById(S.scene);
        scene.className = `nn-scene ${sc.tone} ${S.on ? 'lit' : 'unlit'}${photo ? ' bg-photo' : ''}`;
        scene.style.setProperty('--scene-img', `url("${sc.img}")`);
        sign.style.setProperty('--nc', col.hex);
        sign.style.setProperty('--bk-fill', mat.fill); sign.style.setProperty('--bk-edge', mat.edge); sign.style.setProperty('--bk-stroke', mat.stroke);
        sign.className = 'nn-sign' + (b.clear ? ' nn-back-clear' : '');
        const empty = S.mode === 'text' ? (linesNow().length ? '…' : 'اكتب الكلام اللي عايزه نيون') : 'ارفع اللوجو وشوفه نيون';
        if (!M || !D) { sign.innerHTML = `<span class="nn-empty">${empty}</span>`; $('dimW').hidden = $('dimH').hidden = true; return; }
        const sw = scene.clientWidth - (scene.clientWidth < 500 ? 56 : 90), sh = scene.clientHeight - (scene.clientHeight < 320 ? 64 : 96);
        const cv = document.createElement('canvas'), dpr = Math.min(2.5, window.devicePixelRatio || 1);
        cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr); cv.style.width = sw + 'px'; cv.style.height = sh + 'px'; cv.className = 'nn-logo-cv';
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', M.kind === 'logo' ? 'معاينة نيون اللوجو' : 'معاينة النيون: ' + linesNow().join(' / '));
        const g = cv.getContext('2d'), pad = Math.min(cv.width, cv.height) * .06;
        const A = sceneLayout(sc, scene, sw, sh, dpr) || { x: pad, y: pad, w: cv.width - pad * 2, h: cv.height - pad * 2 };
        const box = (M.kind === 'logo' ? drawLogoNeon : drawTextNeon)(g, A.x, A.y, A.w, A.h, { on: S.on, wall: sc.tone });
        sign.replaceChildren(cv);
        camApply();
        placeDims(box, dpr);
    }
    // في خلفيات الأوض بنكبّر أو نصغّر الأوضة حوالين اليافطة عشان مقاسها جنب العفش يبان حقيقي
    const IMG = { w: 1600, h: 1000 };
    function sceneLayout(sc, scene, sw, sh, dpr) {
        const W = scene.clientWidth, H = scene.clientHeight;
        if (!sc.wallCm || !D) { scene.style.backgroundSize = ''; scene.style.backgroundPosition = ''; return null; }
        const cover = Math.max(W / IMG.w, H / IMG.h), pxcm = IMG.w / sc.wallCm;
        // أقصى تكبير بحيث العفش (الكنبة/السرير/الكاونتر) يفضل باين تحت اليافطة
        const keepMax = sc.keepY ? (H * .52) / ((sc.keepY - sc.ay) * IMG.h) : Infinity;
        const s = Math.max(cover, Math.min(cover * 2.2, keepMax, (sw * .5) / (D.W * pxcm)));
        const iw = IMG.w * s, ih = IMG.h * s, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        const ox = clamp(W / 2 - sc.ax * iw, W - iw, 0), oy = clamp(H * .44 - sc.ay * ih, H - ih, 0);
        scene.style.backgroundSize = `${iw}px ${ih}px`; scene.style.backgroundPosition = `${ox}px ${oy}px`;
        const tw = Math.min(sw * .92, D.W * pxcm * s), ox0 = (W - sw) / 2, oy0 = (H - sh) / 2;
        const cx = clamp(ox + sc.ax * iw - ox0, tw / 2, sw - tw / 2), cy = clamp(oy + sc.ay * ih - oy0, sh * .2, sh * .8);
        const ah = Math.min(sh * .86, 2 * Math.min(cy, sh - cy));
        return { x: (cx - tw / 2) * dpr, y: (cy - ah / 2) * dpr, w: tw * dpr, h: ah * dpr };
    }
    // خطوط المقاس حوالين القطعة نفسها (زي المقاس على الحيطة)
    function placeDims(box, dpr) {
        const scene = $('scene'), cv = $('sign').firstChild, dw = $('dimW'), dh = $('dimH');
        if (!box || !cv || S.scene === 'photo') { dw.hidden = dh.hidden = true; return; }
        const sr = scene.getBoundingClientRect(), cr = cv.getBoundingClientRect();
        const x = cr.left - sr.left + box.x / dpr, y = cr.top - sr.top + box.y / dpr, w = box.w / dpr, h = box.h / dpr;
        dw.hidden = dh.hidden = false;
        dw.querySelector('b').textContent = `${D.W} سم`; dh.querySelector('b').textContent = `${D.H} سم`;
        Object.assign(dw.style, { left: `${x}px`, top: `${Math.min(sr.height - 22, y + h + 10)}px`, width: `${w}px` });
        Object.assign(dh.style, { left: `${Math.min(sr.width - 14, x + w + 16)}px`, top: `${y}px`, height: `${h}px` });
    }
    const sceneList = () => CAM.url ? N.SCENES.concat([{ id: 'photo', label: 'صورة حيطتك', thumb: CAM.url }]) : N.SCENES;
    function renderScenes() {
        $('scenes').innerHTML = sceneList().map(x => `<button type="button" class="nn-scn" role="radio" aria-checked="${S.scene === x.id}" data-scene="${x.id}" title="${esc(x.label)}"><img src="${x.thumb}" alt="" width="80" height="50" loading="lazy"><span>${esc(x.label)}</span></button>`).join('');
    }
    // الأسعار هنا تقريبية: بتتأكد مع العميل بعد مراجعة التصميم وقبل التنفيذ
    const APPROX_HTML = '<div class="nn-approx-note" role="note"><i class="fa-solid fa-circle-info"></i> <b>هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا.</b> السعر النهائي بنأكده معاك بعد ما نراجع التصميم وقبل التنفيذ.</div>';
    // صاحب المحل طلب نشيل الأسعار من الاستوديو لحد ما الأسعار الجديدة تتأكد: كل سعر بيبقى «بنأكده معاك»
    const HIDE_PRICES = false;
    const RUSH_PCT = 20;
    const rushOn = () => !!(document.getElementById('wantRush') && document.getElementById('wantRush').checked);
    function priceNow(backing) {
        if (!(D && D.meters)) return null;
        const p = N.price({ meters: D.meters, backing: backing || backingId(), qty: S.qty, W: D.W, H: D.H });
        if (HIDE_PRICES) return { ...p, unit: null, total: null, rate: null, quote: true };
        // مستعجل (3 أيام): صاحب المحل قال بيزيد 20% على ثمن الشغلانة
        if (!backing && rushOn() && p && p.total) {
            const up = n => Math.round(n * (1 + RUSH_PCT / 100) / 50) * 50;
            return { ...p, unit: up(p.unit), total: up(p.unit) * p.qty, rush: true };
        }
        return p;
    }
    // سعر تصميم العميل على كل خامة (جنب اسم الخامة)
    function renderMatPrices() {
        N.MATERIALS.forEach(m => {
            const el = document.querySelector(`[data-mat-price="${m.id}"]`); if (!el) return;
            const p = priceNow(`${m.id}-${S.shape}`);
            el.textContent = p && !p.quote && p.unit ? `${money(p.unit)} تقريبًا${matSpec(m) ? ` · ${matSpec(m)}` : ''}` : matSpec(m);
        });
    }
    function canOrder() { const chk = N.check(D); return chk.ok && (S.mode !== 'logo' || (!!S.logo && $('rights').checked)); }
    function renderPrice() {
        const p = priceNow(), chk = N.check(D), b = N.backingById(backingId());
        renderMatPrices();
        $('meta').innerHTML = D && D.meters ? `<span>المقاس: <b>${D.W}×${D.H} سم</b></span><span>طول النيون: <b>${D.meters.toFixed(1)} متر</b> تقريبًا</span><span>الخلفية: <b>${esc(b.short)}</b></span>` : '';
        let warn = '';
        if (D && chk.small && M) {
            const need = N.minWidthFor(M, S.width);
            warn = esc(chk.msg) + (need <= N.SIZE.max ? ` <button class="btn btn-sm btn-ghost" type="button" data-w="${need}">خليه ${need} سم</button>` : '');
        } else if (D && !chk.ok) warn = esc(chk.msg);
        if (S.mode === 'logo' && S.logo && !$('rights').checked) warn = (warn ? warn + '<br>' : '') + 'علّم على «أؤكد إن اللوجو ده بتاعي» عشان تقدر تطلب.';
        $('warn').innerHTML = warn;
        if (!p) {
            $('priceBox').innerHTML = `<span class="st-price-note">${S.mode === 'logo' ? 'ارفع اللوجو' : 'اكتب الكلام'} عشان نحسب السعر</span>`;
            $('ctaPrice').textContent = ''; $('linePrice').textContent = ''; $('sceneTotal').hidden = true; $('openOrder').disabled = true; return;
        }
        if (p.quote) {
            $('priceBox').innerHTML = `<span class="st-price-new" style="font-size:1.05rem">سعر ${esc(b.mat.label)} بنأكده معاك</span>
                <span class="st-price-note">طول النيون حوالي ${p.meters.toFixed(1)} متر${p.qty > 1 ? ` × ${p.qty} قطع` : ''}. اطلب وهنبعتلك السعر قبل التنفيذ.</span>${APPROX_HTML}`;
            $('ctaPrice').textContent = 'السعر بيتأكد'; $('linePrice').textContent = ''; $('sceneTotal').hidden = true;
        } else {
            $('priceBox').innerHTML = `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>
                <span class="st-price-note">حوالي ${p.meters.toFixed(1)} متر نيون · ${esc(b.label)}${p.qty > 1 ? ` · ${money(p.unit)} للقطعة × ${p.qty}` : ''}</span>
                ${APPROX_HTML}
                <span class="st-price-note">السعر محسوب من طول خرطوم النيون، وخامة الخلفية ومقاسها، والكهربا والترانس.${S.mode === 'logo' ? ' طول نيون اللوجو بيتأكد بعد ما نراجع الملف.' : ''} </span>
                <span class="st-price-note nn-excl"><i class="fa-solid fa-truck"></i> السعر مش شامل التوصيل ولا التوريد ولا التركيب.</span>`;
            $('ctaPrice').textContent = `${money(p.total)} تقريبًا`; $('linePrice').textContent = p.qty > 1 ? `${money(p.unit)} للقطعة تقريبًا` : '';
            $('sceneTotal').hidden = false; $('sceneTotal').innerHTML = `<small>سعر تقريبي</small><b>${money(p.total)}</b>`;
        }
        $('openOrder').disabled = !canOrder();
    }
    async function update(remeasure, suggest) {
        if (remeasure) {
            const my = ++measuring;
            const m = await measure(suggest);
            if (my !== measuring) return;
            M = m;
            if (suggest) renderMode();
        }
        D = M ? N.dims(M, S.width) : null;
        renderSign(); renderPrice();
    }
    let tmr = 0;
    const later = () => { clearTimeout(tmr); tmr = setTimeout(() => update(true), 220); };

    // ---------- الأحداث ----------
    $('txt').addEventListener('input', e => {
        const v = e.target.value.split('\n').slice(0, N.MAX_LINES).join('\n');
        if (v !== e.target.value) e.target.value = v;
        const wasAr = isAr(); S.text = v;
        if (isAr() !== wasAr) { const f = N.fontById(S.font); if (isAr() && f.lang === 'en') S.font = 'lemonada'; if (!isAr() && f.lang === 'ar' && /[A-Za-z]/.test(v)) S.font = 'tilt-neon'; }
        renderFonts(); renderLineColors(); later();
    });
    document.addEventListener('click', e => {
        const md = e.target.closest('[data-mode]');
        if (md) { S.mode = md.dataset.mode; M = null; renderMode(); update(true); return; }
        const ft = e.target.closest('[data-font]');
        if (ft) { S.font = ft.dataset.font; renderFonts(); update(true); return; }
        const w = e.target.closest('[data-w]');
        if (w) { S.width = N.clampWidthFor(w.dataset.w, S.mat); renderSize(); update(false); }
    });
    document.addEventListener('change', e => {
        const n = e.target.name;
        if (n === 'color') S.color = e.target.value;
        else if (n === 'shape') S.shape = e.target.value;
        else if (n === 'mat') { S.mat = e.target.value; renderGold(); S.width = N.clampWidthFor(S.width, S.mat); renderSize(); }
        else if (e.target.id === 'goldInlay') S.gold = e.target.checked;
        else if (n === 'mount') S.mount = e.target.value;
        else if (n === 'logoMode') { S.logoMode = e.target.value; update(true); return; }
        else if (e.target.id === 'logoInvert') { S.invert = e.target.checked; update(true); return; }
        else if (e.target.id === 'rights') { renderPrice(); return; }
        else if (e.target.dataset && e.target.dataset.lineColor != null) S.lineColors[+e.target.dataset.lineColor] = e.target.value || null;
        else return;
        update(false);
    });
    $('logoFile').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; if (f) readLogo(f); });
    $('wRange').addEventListener('input', e => { S.width = N.clampWidthFor(e.target.value, S.mat); $('wNum').value = S.width; document.querySelectorAll('#presets .chip').forEach(c => c.setAttribute('aria-pressed', String(Number(c.dataset.w) === S.width))); update(false); });
    $('wNum').addEventListener('change', e => { S.width = N.clampWidthFor(e.target.value, S.mat); renderSize(); update(false); });
    $('tOn').addEventListener('click', () => { S.on = !S.on; $('tOn').setAttribute('aria-pressed', String(S.on)); $('tOn').innerHTML = `<i class="fa-solid fa-power-off"></i> ${S.on ? 'منوّر' : 'مطفي'}`; renderSign(); });
    $('scenes').addEventListener('click', e => { const bt = e.target.closest('[data-scene]'); if (!bt) return; S.scene = bt.dataset.scene; $('camCtl').hidden = S.scene !== 'photo'; $('scenes').querySelectorAll('[data-scene]').forEach(x => x.setAttribute('aria-checked', String(x === bt))); renderSign(); });
    $('scenes').addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const ids = sceneList().map(x => x.id), i = ids.indexOf(S.scene), d = e.key === 'ArrowLeft' ? 1 : -1, nx = ids[(i + d + ids.length) % ids.length]; e.preventDefault(); const bt = $('scenes').querySelector(`[data-scene="${nx}"]`); bt.click(); bt.focus(); });

    // ---------- صورة حيطة العميل ----------
    function setPhoto() { S.scene = 'photo'; $('camCtl').hidden = false; renderScenes(); renderSign(); }
    // مكان وحجم اليافطة على صورة العميل
    function camApply() {
        const sign = $('sign'), on = S.scene === 'photo' && !!CAM.url;
        $('dimmer').style.opacity = on ? CAM.dim : 0;
        if (on) { sign.style.left = CAM.x + '%'; sign.style.top = CAM.y + '%'; sign.style.setProperty('--k', CAM.k); }
        else { sign.style.left = sign.style.top = ''; sign.style.removeProperty('--k'); }
    }
    const decodeImg = file => new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad image')); }; im.src = u; });
    async function readWall(file) {
        if (!file) return;
        if (!/^image\//.test(file.type || 'image/')) { $('camMsg').textContent = 'الملف ده مش صورة. صوّر الحيطة أو اختار صورة.'; return; }
        if (window.FK_PHOTO) { const fx = await FK_PHOTO.improve(file, { maxLong: 1600, sharpen: false }); if (!fx.error) file = fx.file; }
        let img; try { img = await decodeImg(file); } catch (e) { $('camMsg').textContent = 'معرفناش نفتح الصورة دي. جرّب تصوّر تاني أو اختار صورة JPG.'; return; }
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 1600 / Math.max(w, h));
        const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        CAM.url = c.toDataURL('image/jpeg', .85); CAM.x = 50; CAM.y = 45; CAM.k = .7; $('camSize').value = 70;
        $('camMsg').textContent = 'الصورة بتفضل على جهازك ومش بتتبعت لحد.';
        setPhoto(); FK.track('neon_wall_photo');
    }
    $('nnCam').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; readWall(f); });
    $('nnPhoto').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; readWall(f); });
    $('camSize').addEventListener('input', e => { CAM.k = Number(e.target.value) / 100; camApply(); });
    $('camDim').addEventListener('input', e => { CAM.dim = Number(e.target.value) / 100; camApply(); });
    (function dragSign() {
        const sign = $('sign'); let st = null;
        sign.addEventListener('pointerdown', e => { if (S.scene !== 'photo') return; st = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: CAM.x, y: CAM.y }; sign.setPointerCapture(e.pointerId); sign.style.cursor = 'grabbing'; e.preventDefault(); });
        sign.addEventListener('pointermove', e => {
            if (!st || e.pointerId !== st.id) return;
            const r = $('scene').getBoundingClientRect();
            CAM.x = Math.max(0, Math.min(100, st.x + (e.clientX - st.sx) / r.width * 100));
            CAM.y = Math.max(0, Math.min(100, st.y + (e.clientY - st.sy) / r.height * 100)); camApply();
        });
        const end = () => { st = null; sign.style.cursor = ''; };
        sign.addEventListener('pointerup', end); sign.addEventListener('pointercancel', end);
    })();
    const setQty = q => { S.qty = Math.max(1, Math.min(50, parseInt(q) || 1)); $('qty').value = S.qty; renderPrice(); };
    $('qm').addEventListener('click', () => setQty(S.qty - 1));
    $('qp').addEventListener('click', () => setQty(S.qty + 1));
    $('qty').addEventListener('change', e => setQty(e.target.value));
    let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(renderSign, 120); });

    // ---------- صور الطلب ----------
    function labelsOn(g, W, H, line2) {
        g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `800 26px 'Cairo', sans-serif`; g.fillStyle = 'rgba(255,255,255,.85)';
        g.fillText(`العرض ${D.W} سم × الارتفاع ${D.H} سم`, W / 2, H - 58);
        g.font = `700 21px 'Cairo', sans-serif`; g.fillStyle = 'rgba(255,255,255,.6)';
        g.fillText(line2, W / 2, H - 24);
    }
    // ١) شكل النيون منوّر على حيطة غامقة بالمقاسات
    function glowImage() {
        const f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat;
        const W = 1000, H = Math.round(Math.min(760, Math.max(420, W * (D.H + 10) / (D.W + 10)))), c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        const bg = g.createRadialGradient(W / 2, H * .45, 40, W / 2, H * .45, W * .7); bg.addColorStop(0, '#2a2622'); bg.addColorStop(1, '#0d0c0b');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        if (M.kind === 'logo') {
            drawLogoNeon(g, W * .08, 36, W * .84, H - 180, { on: true, wall: 'dark' });
            labelsOn(g, W, H, `${col.label} · لوجو (${S.logoMode === 'center' ? 'على الخطوط' : 'على الحواف'}) · ${b.short}`);
            return c.toDataURL('image/jpeg', .84);
        }
        drawTextNeon(g, W * .08, 36, W * .84, H - 180, { on: true, wall: 'dark' });
        labelsOn(g, W, H, `${multiColor() ? 'ألوان مختلفة' : col.label} · ${f.label} · ${b.short}`);
        return c.toDataURL('image/jpeg', .82);
    }
    // ٢) مسار خرطوم النيون للورشة: الشكل فاتح، والمسار اللي الخرطوم هيمشي عليه أسود
    function pathImage() {
        const W = 1000, s = Math.min((W - 80) / M.bw, 520 / M.bh), H = Math.round(M.bh * s + 150);
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
        const ox = (W - M.bw * s) / 2, oy = 60;
        g.fillStyle = '#e4e4e4';
        for (let y = 0; y < M.bh; y++) for (let x = 0; x < M.bw; x++) if (M.bin[y * M.bw + x]) g.fillRect(ox + x * s, oy + y * s, s + .6, s + .6);
        g.fillStyle = '#111'; const d = Math.max(2, s * 1.4);
        for (let y = 0; y < M.bh; y++) for (let x = 0; x < M.bw; x++) if (M.skel[y * M.bw + x]) g.fillRect(ox + x * s - d / 2 + s / 2, oy + y * s - d / 2 + s / 2, d, d);
        g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `800 26px 'Cairo', sans-serif`; g.fillStyle = '#111';
        g.fillText('مسار خرطوم النيون (للورشة)', W / 2, 30);
        g.font = `800 24px 'Cairo', sans-serif`;
        g.fillText(`العرض ${D.W} سم × الارتفاع ${D.H} سم · طول النيون تقريبًا ${D.meters.toFixed(1)} متر`, W / 2, H - 52);
        g.font = `700 20px 'Cairo', sans-serif`; g.fillStyle = '#555';
        g.fillText(M.kind === 'logo' ? 'الخط الأسود = مكان الخرطوم · الرمادي = شكل اللوجو' : 'الخط الأسود = مكان الخرطوم · الرمادي = شكل الحروف', W / 2, H - 20);
        const png = c.toDataURL('image/png'), jpg = c.toDataURL('image/jpeg', .8);
        return png.length <= jpg.length ? png : jpg;
    }
    const fit = (url, max) => url && url.length <= max ? url : null;

    // تفاصيل زيادة بيكتبها العميل عشان نساعده أسرع (زي المواقع اللي برّه)
    const extra = () => ({
        place: (document.querySelector('input[name="place"]:checked') || {}).value || 'indoor',
        when: $('needBy').value || '', install: $('wantInstall').checked, remote: $('wantRemote').checked, proof: !!($('wantProof') && $('wantProof').checked), rush: rushOn(), contact: $('contactTime').value || ''
    });
    function specsNow() {
        const lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), m = N.mountById(S.mount), p = priceNow(), x = extra();
        const what = M.kind === 'logo'
            ? [{ k: 'التصميم', v: `لوجو العميل (${S.logo ? S.logo.name : ''}) — الملف اتبعت مع الطلب${S.logo && S.logo.detailed ? ' (محتاج إعادة رسم نيون)' : ''}` }, { k: 'النيون ماشي', v: S.logoMode === 'center' ? 'على خطوط اللوجو (نص الخط)' : 'على حواف اللوجو' }]
            : lines.map((t, i) => ({ k: lines.length > 1 ? `الكلام — السطر ${i + 1}` : 'الكلام بالظبط', v: `«${t}»` })).concat({ k: 'الخط', v: `${f.label} (${f.name})` });
        return what.concat([
            { k: 'لون النيون', v: colorLabel() },
            { k: 'مقاس النيون', v: `${D.W}×${D.H} سم (العرض × الارتفاع)` }
        ]).concat(D.lines.length ? [{ k: 'ارتفاع السطور', v: D.lines.map((h, i) => `${D.lines.length > 1 ? `سطر ${i + 1}: ` : ''}${h} سم`).join(' · ') }] : []).concat([
            { k: 'طول النيون التقريبي', v: `${D.meters.toFixed(2)} متر` },
            { k: 'الخلفية', v: b.label },
            { k: 'مقاس الخلفية تقريبًا', v: b.shape ? `مقصوصة على الشكل بهامش ${N.MARGIN_CM} سم` : `${Math.round(D.W + N.MARGIN_CM * 2)}×${Math.round(D.H + N.MARGIN_CM * 2)} سم` },
            { k: 'التعليق', v: `${m.label} (${m.sub})` },
            { k: 'مكانها', v: x.place === 'outdoor' ? 'برّه (خارجي) — محتاجة حماية من المية، السعر بيتأكد' : 'جوّه (داخلي)' },
            { k: 'التركيب', v: x.install ? 'العميل عايز تركيب — نتفق على المكان والسعر' : 'من غير تركيب' }
        ]).concat(x.remote ? [{ k: 'ريموت', v: 'العميل عايز ريموت للتحكم في الإضاءة — السعر بيتأكد' }] : []).concat(x.rush ? [{ k: 'مستعجل', v: `العميل عايزها في 3 أيام — السعر زايد ${RUSH_PCT}% (محسوب في السعر)` }] : []).concat(x.proof ? [{ k: 'مراجعة التصميم', v: 'العميل عايز يشوف صورة التصميم النهائي ويوافق قبل التنفيذ' }] : []).concat(x.when ? [{ k: 'محتاجها قبل', v: x.when }] : []).concat(x.contact ? [{ k: 'أنسب وقت نكلمه', v: x.contact }] : []).concat([
            { k: 'السعر', v: p.quote ? 'بيتأكد مع العميل' : `${money(p.total)} تقريبي — اتقال للعميل إنه سعر تقريبي ويتأكد قبل التنفيذ` }
        ]).concat(p.qty > 1 ? [{ k: 'العدد', v: `${p.qty} قطع` }] : []);
    }

    // ---------- نافذة الطلب ----------
    const modal = $('orderModal');
    let shot = null;
    const openModal = () => {
        if (!D || !canOrder()) return;
        shot = glowImage();
        $('modalSummary').innerHTML = `<img src="${shot}" alt="شكل النيون" style="width:100%;border-radius:8px;margin-bottom:8px">` + specsNow().filter(s => !/^(مكانها|التركيب|محتاجها قبل|أنسب وقت)/.test(s.k)).map(s => `<div>${esc(s.k)}: <b>${esc(s.v)}</b></div>`).join('');
        const p = priceNow();
        $('modalPrice').innerHTML = (p.quote ? `<span class="st-price-new" style="font-size:1.05rem">السعر بنأكده معاك</span>` : `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span><span class="st-price-note">حوالي ${p.meters.toFixed(1)} متر نيون${p.qty > 1 ? ` · ${money(p.unit)} للقطعة × ${p.qty}` : ''} · مش شامل التوصيل ولا التوريد ولا التركيب</span>`) + APPROX_HTML;
        modal.classList.add('is-open'); $('customerName').focus();
        FK.track('begin_checkout', { item_id: 'neon' });
    };
    const paintModalPrice = () => {
        const p = priceNow();
        $('modalPrice').innerHTML = (p.quote ? `<span class="st-price-new" style="font-size:1.05rem">السعر بنأكده معاك</span>` : `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span><span class="st-price-note">حوالي ${p.meters.toFixed(1)} متر نيون${p.qty > 1 ? ` · ${money(p.unit)} للقطعة × ${p.qty}` : ''}${p.rush ? ` · شامل زيادة المستعجل ${RUSH_PCT}%` : ''} · مش شامل التوصيل ولا التوريد ولا التركيب</span>`) + APPROX_HTML;
    };
    if ($('wantRush')) $('wantRush').addEventListener('change', () => { paintModalPrice(); renderPrice(); });
    const closeModal = () => { modal.classList.remove('is-open'); $('openOrder').focus(); };
    $('openOrder').addEventListener('click', openModal);
    $('closeOrder').addEventListener('click', closeModal);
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
        const lines = linesNow(), p = priceNow(), ref = FK.makeRef(), col = N.colorById(S.color), f = N.fontById(S.font), b = N.backingById(backingId());
        let key = null, logoOk = false, chunks = 0;
        try { key = FK.db().ref('orders').push().key; } catch (err) { }
        if (M.kind === 'logo' && key) { try { chunks = await uploadLogo(key, ref); logoOk = true; } catch (err) { logoOk = false; } }
        let path = null; try { path = fit(pathImage(), 250000); } catch (err) { }
        const title = M.kind === 'logo' ? 'نيون لوجو' : `نيون «${lines.join(' / ').slice(0, 50)}»`;
        const specs = specsNow();
        if (M.kind === 'logo' && !logoOk) specs.unshift({ k: '⚠ ملف اللوجو', v: 'ماوصلش مع الطلب — اطلبه من العميل على واتساب' });
        const item = {
            id: 'neon-' + backingId(), name: `${title} ${D.W}×${D.H} سم`, qty: p.qty,
            image: fit(shot || glowImage(), 250000) || '', imageLabel: 'شكل النيون منوّر',
            imageBack: path || '', imageBackLabel: 'مسار خرطوم النيون (للورشة)',
            option: `${M.kind === 'logo' ? 'لوجو' : f.label} — ${col.label} — ${D.W}×${D.H} — ${b.short}`,
            note: `${M.kind === 'logo' ? 'لوجو العميل' : lines.join(' / ')} — ${col.label} — ${D.W}×${D.H} سم — ${D.meters.toFixed(2)} متر — ${b.label}`,
            specs, isLink: false, priceText: p.quote ? '' : String(p.total), finalPrice: p.quote ? 0 : p.total
        };
        const x = extra();
        const orderData = {
            orderRef: ref, customerName: v('customerName'), customerPhone: FK.normalizePhone(v('customerPhone')),
            governorate: v('customerGov'), address: `${v('customerGov')} — ${FK.addressText(FK.addressParts('customer', v))}`, addressParts: FK.addressParts('customer', v),
            cartItems: [item], note: v('orderNotes') || 'لا توجد تفاصيل إضافية',
            totalPrice: p.quote ? 0 : p.total, subTotal: p.quote ? 0 : p.total, shippingFee: null, quantity: p.qty,
            neon: { kind: M.kind, lines: M.kind === 'text' ? lines : null, font: M.kind === 'text' ? S.font : null, logoMode: M.kind === 'logo' ? S.logoMode : null, color: S.color, lineColors: multiColor() ? linesNow().map((t, i) => lineCol(i).id) : null, width: D.W, height: D.H, meters: D.meters, backing: backingId(), pricing: p.cost ? Object.assign({ formula: 'v2', factor: N.PRICING.factor }, p.cost) : null, mount: S.mount, rate: p.rate, place: x.place, install: x.install, remote: x.remote, proof: x.proof, rush: x.rush, needBy: x.when || null, contactTime: x.contact || null },
            printFile: logoOk ? { key, chunks, w: S.logo.fw, h: S.logo.fh, name: `${ref}-logo.jpg` } : null,
            timestamp: Date.now(), orderState: 'active', source: 'web-v2-neon'
        };
        FK.submitOrder({ key, data: orderData, tracking: { type: 'cart', items: [{ name: item.name, qty: item.qty }], total: p.quote ? 0 : p.total, estimate: true, shippingFee: null, governorate: v('customerGov') } }).then(() => {
            FK.track('purchase_request', { item_id: 'neon', value: p.quote ? 0 : p.total });
            const waText = `السلام عليكم، عملت طلب نيون من الموقع ورقمه ${ref}` + (M.kind === 'logo' && !logoOk ? '\nوهبعتلكم ملف اللوجو هنا' : '');
            $('orderBox').innerHTML = `
                <div class="success-box">
                    <div class="check"><i class="fa-solid fa-check"></i></div>
                    <h2 class="h3">طلبك اتسجل بنجاح</h2>
                    <p class="muted">رقم طلبك</p><div class="ref">${esc(ref)}</div>
                    <p class="small"><b>${p.quote ? 'السعر هنبعتهولك' : money(p.total) + ' تقريبًا'}</b> <span class="muted">(مش شامل التوصيل ولا التوريد ولا التركيب)</span></p>
                    <p class="muted small">هذه الحسابات تقريبية وسيتم مراجعتها من قبلنا. هنكلمك قريب نأكد الشكل والسعر النهائي ومصاريف الشحن قبل التنفيذ.</p>
                    ${M.kind === 'logo' && !logoOk ? '<div class="notice"><i class="fa-solid fa-circle-info"></i><span>ملف اللوجو ماوصلش مع الطلب بسبب النت. ابعته لنا على واتساب.</span></div>' : ''}
                    <a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a>
                    <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink(waText)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب${M.kind === 'logo' && !logoOk ? '' : ' (اختياري)'}</a>
                    <button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">تصميم جديد</button>
                </div>`;
        }).catch(err => {
            btn.classList.remove('is-loading');
            $('orderMsg').innerHTML = FK.isOrderLimit(err) ? FK.orderLimitHTML() : '<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني أو كلمنا واتساب.</span></div>';
        });
    });

    // لينك مباشر للوجو: /neon?logo=1 يفتح على رفع اللوجو
    if (/[?&]logo=1/.test(location.search)) S.mode = 'logo';
    renderScenes(); renderFonts(); renderColors(); renderBackings(); renderGold(); renderSize(); renderMode();
    update(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderFonts(); if (S.mode === 'text') update(true); });
});
