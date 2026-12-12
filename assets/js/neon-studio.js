// صفحة استوديو النيون (/neon): كلام أو لوجو، المعاينة، القياس، السعر، والطلب
document.addEventListener('DOMContentLoaded', function () {
    FK.renderChrome('neon');
    const $ = id => document.getElementById(id);
    const N = window.FK_NEON;
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const S = { mode: 'text', text: 'فكرة خشبة', font: 'lemonada', color: 'pink', width: N.SIZE.def, mat: 'clear', shape: 'shape', mount: 'wall', on: true, wall: 'dark', qty: 1, logo: null, logoMode: 'outline', invert: false };
    const FS = 120; // مقاس الخط اللي بنقيس بيه (بيكسل)
    let M = null, D = null, measuring = 0;
    const backingId = () => `${S.mat}-${S.shape}`;

    $('studioWa').href = FK.waLink('السلام عليكم، عايز نيون مخصوص (لوجو أو رسمة)');
    $('customerGov').innerHTML = FK.govOptions();
    $('txt').value = S.text;
    const linesNow = () => N.cleanLines(S.text);
    const isAr = () => N.AR_RE.test(S.text);
    // علامة مائية بلوجو فكرة خشبة على المعاينة (عشان أي سكرين شوت أو تسجيل شاشة يبان إنه من عندنا)
    const mark = document.createElement('div'); mark.className = 'nn-mark'; mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<img src="/assets/img/brand/logo-192.png" alt=""><span>فكرة خشبة · fakret5shba.com</span>';
    $('scene').appendChild(mark);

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
    }
    function renderBackings() {
        $('shapes').innerHTML = N.SHAPES.map(x => `<label class="opt start"><input type="radio" name="shape" value="${x.id}" ${S.shape === x.id ? 'checked' : ''}><b>${esc(x.label)}</b><small>${x.id === 'shape' ? `الخلفية بتتقص حوالين الكلام بهامش ${N.MARGIN_CM} سم` : 'لوح مستطيل ورا النيون'}</small></label>`).join('');
        $('materials').innerHTML = N.MATERIALS.map(m => `<label class="opt start"><input type="radio" name="mat" value="${m.id}" ${S.mat === m.id ? 'checked' : ''}><span class="nn-sw" style="background:${m.sw}"></span><b>${esc(m.label)}</b><small>${m.rate != null ? `${money(m.rate)} لمتر النيون${m.mm ? ` · ${m.mm} ملي` : ''}` : 'السعر بنأكده معاك'}</small></label>`).join('');
        $('mounts').innerHTML = N.MOUNTS.map(m => `<label class="opt start"><input type="radio" name="mount" value="${m.id}" ${S.mount === m.id ? 'checked' : ''}><b>${esc(m.label)}</b><small>${esc(m.sub)}</small></label>`).join('');
    }
    function renderSize() {
        $('presets').innerHTML = N.SIZE.presets.map(w => `<button class="chip" type="button" data-w="${w}" aria-pressed="${S.width === w}">${w} سم</button>`).join('');
        Object.assign($('wRange'), { min: N.SIZE.min, max: N.SIZE.max, step: 1, value: S.width });
        Object.assign($('wNum'), { min: N.SIZE.min, max: N.SIZE.max, step: 1, value: S.width });
    }
    function renderMode() {
        document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === S.mode)));
        $('modeText').hidden = S.mode !== 'text'; $('modeLogo').hidden = S.mode !== 'logo'; $('fontSec').hidden = S.mode !== 'text';
        // ترقيم الخطوات بيتظبط لما قسم الخط يستخبى
        const nums = S.mode === 'text' ? ['٣.', '٤.', '٥.', '٦.', '٧.'] : ['٢.', '٣.', '٤.', '٥.', '٦.'];
        document.querySelectorAll('.step-n').forEach((el, i) => { el.textContent = nums[i] || el.textContent; });
        $('logoOpts').hidden = !S.logo;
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
        const { data, w, h, alpha } = L;
        const full = new Uint8Array(w * h);
        if (alpha) { for (let i = 0; i < w * h; i++) full[i] = data[i * 4 + 3] > 128 ? 1 : 0; }
        else {
            // لون الخلفية = متوسط ألوان الإطار، والشكل = أي حاجة بعيدة عنه
            let r = 0, g = 0, b = 0, n = 0;
            const add = i => { r += data[i * 4]; g += data[i * 4 + 1]; b += data[i * 4 + 2]; n++; };
            for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
            for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
            r /= n; g /= n; b /= n;
            for (let i = 0; i < w * h; i++) { const d = Math.abs(data[i * 4] - r) + Math.abs(data[i * 4 + 1] - g) + Math.abs(data[i * 4 + 2] - b); full[i] = d > 90 ? 1 : 0; }
        }
        let on = 0; for (let i = 0; i < w * h; i++) on += full[i];
        const inv = S.invert !== (on > w * h * 0.8);
        if (inv) for (let i = 0; i < w * h; i++) full[i] = full[i] ? 0 : 1;
        return crop(full, w, h);
    }
    function measureLogo(suggest) {
        const cut = logoMask(); if (!cut) return null;
        if (suggest) S.logoMode = N.suggestMode(cut.bin, cut.w, cut.h);
        const r = N.logoPath(cut.bin, cut.w, cut.h, S.logoMode);
        return { kind: 'logo', lenPx: r.len, inkW: cut.w, inkH: cut.h, lineH: [], k: 1, bin: cut.bin, skel: r.path, bw: cut.w, bh: cut.h };
    }
    async function readLogo(file) {
        $('logoMsg').innerHTML = '<p class="rule-note"><i class="fa-solid fa-spinner fa-spin"></i> بنحوّل اللوجو لنيون…</p>';
        if (file.size > 25 * 1024 * 1024) { $('logoMsg').innerHTML = '<div class="notice error"><span>الملف كبير أوي. ابعت صورة أقل من 25 ميجا.</span></div>'; return; }
        const url = URL.createObjectURL(file);
        let im;
        try { im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
        catch (e) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>مش قادرين نفتح الملف ده. ابعته PNG أو JPG.</span></div>'; return; }
        const W0 = im.naturalWidth, H0 = im.naturalHeight;
        if (Math.min(W0, H0) < 120) { URL.revokeObjectURL(url); $('logoMsg').innerHTML = '<div class="notice error"><span>الصورة صغيرة أوي. ابعت لوجو أوضح (أكبر من 120 بيكسل).</span></div>'; return; }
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
        $('logoMsg').innerHTML = `<p class="rule-note"><i class="fa-solid fa-check"></i> اللوجو اتحمّل (${esc(S.logo.name)}). ده شكل تقريبي، وبنراجع الملف معاك قبل التنفيذ.</p>`;
        renderMode(); update(true, true);
    }

    async function measure(suggest) { return S.mode === 'logo' ? measureLogo(suggest) : measureText(); }

    // ---------- رسم نيون اللوجو على كانفاس (المعاينة وصورة الطلب) ----------
    function fillFor(g, mat, x, y, w, h) {
        if (!mat.canvas) return mat.id === 'clear' ? 'rgba(255,255,255,.09)' : mat.fill;
        const gr = g.createLinearGradient(x, y, x + w, y + h);
        mat.canvas.forEach((col, i) => gr.addColorStop(i / (mat.canvas.length - 1), col));
        return gr;
    }
    function drawLogoNeon(g, X, Y, AW, AH, opts) {
        const col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat;
        const s = Math.min(AW / M.bw, AH / M.bh), ox = X + (AW - M.bw * s) / 2, oy = Y + (AH - M.bh * s) / 2;
        const pxPerCm = (M.bw * s) / D.W, margin = Math.max(4, N.MARGIN_CM * pxPerCm), tube = Math.max(1.6, 0.7 * pxPerCm);
        const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
        const cw = g.canvas.width, ch = g.canvas.height;
        // الخلفية
        if (b.shape) {
            const mask = mk(M.bw, M.bh), mg = mask.getContext('2d'), id = mg.createImageData(M.bw, M.bh);
            for (let i = 0; i < M.bw * M.bh; i++) if (M.bin[i]) { id.data[i * 4 + 3] = 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; }
            mg.putImageData(id, 0, 0);
            const back = mk(cw, ch), bg2 = back.getContext('2d');
            for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; for (const r of [margin, margin * .55]) bg2.drawImage(mask, ox + Math.cos(t) * r, oy + Math.sin(t) * r, M.bw * s, M.bh * s); }
            bg2.drawImage(mask, ox, oy, M.bw * s, M.bh * s);
            bg2.globalCompositeOperation = 'source-in'; bg2.fillStyle = fillFor(bg2, mat, ox, oy, M.bw * s, M.bh * s); bg2.fillRect(0, 0, cw, ch);
            g.save(); if (!b.clear) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; } g.drawImage(back, 0, 0); g.restore();
        } else {
            const rx = ox - margin, ry = oy - margin, rw = M.bw * s + margin * 2, rh = M.bh * s + margin * 2;
            g.save(); g.fillStyle = fillFor(g, mat, rx, ry, rw, rh); g.strokeStyle = mat.edge; g.lineWidth = 1.2;
            if (!b.clear) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 6; }
            g.beginPath(); if (g.roundRect) g.roundRect(rx, ry, rw, rh, 10); else g.rect(rx, ry, rw, rh); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.restore();
        }
        // خرطوم النيون
        const tubeC = mk(cw, ch), tg = tubeC.getContext('2d'), core = mk(cw, ch), cg = core.getContext('2d');
        tg.fillStyle = opts.on ? col.hex : 'rgba(235,230,220,.85)'; cg.fillStyle = 'rgba(255,255,255,.75)';
        const d = tube, dc = Math.max(1, tube * .45);
        for (let y = 0; y < M.bh; y++) for (let x = 0; x < M.bw; x++) if (M.skel[y * M.bw + x]) {
            const px = ox + (x + .5) * s, py = oy + (y + .5) * s;
            tg.fillRect(px - d / 2, py - d / 2, d, d); if (opts.on) cg.fillRect(px - dc / 2, py - dc / 2, dc, dc);
        }
        if (opts.on) { g.save(); g.shadowColor = col.hex; for (const bl of [28, 12, 4]) { g.shadowBlur = bl; g.drawImage(tubeC, 0, 0); } g.restore(); g.drawImage(core, 0, 0); }
        else g.drawImage(tubeC, 0, 0);
    }

    // ---------- المعاينة ----------
    function renderSign() {
        const sign = $('sign'), scene = $('scene'), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), mat = b.mat;
        scene.className = 'nn-scene ' + S.wall;
        sign.style.setProperty('--nc', col.hex);
        sign.style.setProperty('--bk-fill', mat.fill); sign.style.setProperty('--bk-edge', mat.edge); sign.style.setProperty('--bk-stroke', mat.stroke);
        sign.className = 'nn-sign' + (b.clear ? ' nn-back-clear' : '');
        const empty = S.mode === 'text' ? (linesNow().length ? '…' : 'اكتب الكلام اللي عايزه نيون') : 'ارفع اللوجو وشوفه نيون';
        if (!M || !D) { sign.innerHTML = `<span class="nn-empty">${empty}</span>`; $('dimW').textContent = $('dimH').textContent = ''; return; }
        const sw = scene.clientWidth - (scene.clientWidth < 500 ? 80 : 120), sh = scene.clientHeight - (scene.clientHeight < 320 ? 80 : 110);
        if (M.kind === 'logo') {
            const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
            cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr); cv.style.width = sw + 'px'; cv.style.height = sh + 'px'; cv.className = 'nn-logo-cv';
            const g = cv.getContext('2d');
            const pad = Math.min(cv.width, cv.height) * .08;
            drawLogoNeon(g, pad, pad, cv.width - pad * 2, cv.height - pad * 2, { on: S.on });
            sign.replaceChildren(cv);
        } else {
            const lines = linesNow();
            const inkWfs = M.inkW / M.k, inkHfs = M.inkH / M.k;
            const fs = Math.max(10, Math.min(FS * sw / inkWfs, FS * sh / inkHfs, 150));
            const pxPerCm = (inkWfs * fs / FS) / D.W, margin = Math.max(4, N.MARGIN_CM * pxPerCm);
            const body = lines.map(t => `<div dir="auto">${esc(t)}</div>`).join('');
            const font = `font-family:${f.css};font-weight:${f.weight};font-size:${fs.toFixed(1)}px`;
            sign.innerHTML = (b.shape
                ? `<div class="nn-lines nn-shape" aria-hidden="true" style="${font};-webkit-text-stroke-width:${(margin * 2).toFixed(1)}px">${body}</div>`
                : `<div class="nn-rect" aria-hidden="true" style="inset:${(-margin * .2).toFixed(1)}px ${(-margin).toFixed(1)}px"></div>`)
                + `<div class="nn-lines nn-text ${S.on ? 'on' : 'off'}" style="${font}">${body}</div>`;
        }
        $('dimW').textContent = `↔ ${D.W} سم`;
        $('dimH').textContent = `↕ ${D.H} سم`;
    }
    // الأسعار هنا تقريبية: بتتأكد مع العميل بعد مراجعة التصميم وقبل التنفيذ
    const APPROX_HTML = '<div class="nn-approx-note" role="note"><i class="fa-solid fa-circle-info"></i> <b>هذه الأسعار ليست إلا أسعار تقريبية.</b> السعر النهائي بنأكده معاك بعد ما نراجع التصميم وقبل التنفيذ.</div>';
    function priceNow() { return D && D.meters ? N.price({ meters: D.meters, backing: backingId(), qty: S.qty }) : null; }
    function canOrder() { const chk = N.check(D); return chk.ok && (S.mode !== 'logo' || (!!S.logo && $('rights').checked)); }
    function renderPrice() {
        const p = priceNow(), chk = N.check(D), b = N.backingById(backingId());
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
            $('ctaPrice').textContent = ''; $('linePrice').textContent = ''; $('openOrder').disabled = true; return;
        }
        if (p.quote) {
            $('priceBox').innerHTML = `<span class="st-price-new" style="font-size:1.05rem">سعر ${esc(b.mat.label)} بنأكده معاك</span>
                <span class="st-price-note">طول النيون حوالي ${p.meters.toFixed(1)} متر${p.qty > 1 ? ` × ${p.qty} قطع` : ''}. اطلب وهنبعتلك السعر قبل التنفيذ.</span>${APPROX_HTML}`;
            $('ctaPrice').textContent = 'السعر بيتأكد'; $('linePrice').textContent = '';
        } else {
            $('priceBox').innerHTML = `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>
                <span class="st-price-note">${p.meters.toFixed(1)} متر نيون × ${money(p.rate)} للمتر${p.qty > 1 ? ` × ${p.qty} قطع` : ''} · ${esc(b.label)}</span>
                ${APPROX_HTML}
                <span class="st-price-note">السعر بالمتر الطولي من خرطوم النيون نفسه (مش مقاس اليافطة).${S.mode === 'logo' ? ' طول نيون اللوجو بيتأكد بعد ما نراجع الملف.' : ''} الشحن بيتحدد لما نأكد الأوردر.</span>`;
            $('ctaPrice').textContent = `${money(p.total)} تقريبًا`; $('linePrice').textContent = p.qty > 1 ? `${money(p.unit)} للقطعة تقريبًا` : '';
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
        renderFonts(); later();
    });
    document.addEventListener('click', e => {
        const md = e.target.closest('[data-mode]');
        if (md) { S.mode = md.dataset.mode; M = null; renderMode(); update(true); return; }
        const ft = e.target.closest('[data-font]');
        if (ft) { S.font = ft.dataset.font; renderFonts(); update(true); return; }
        const w = e.target.closest('[data-w]');
        if (w) { S.width = N.clampWidth(w.dataset.w); renderSize(); update(false); }
    });
    document.addEventListener('change', e => {
        const n = e.target.name;
        if (n === 'color') S.color = e.target.value;
        else if (n === 'shape') S.shape = e.target.value;
        else if (n === 'mat') S.mat = e.target.value;
        else if (n === 'mount') S.mount = e.target.value;
        else if (n === 'logoMode') { S.logoMode = e.target.value; update(true); return; }
        else if (e.target.id === 'logoInvert') { S.invert = e.target.checked; update(true); return; }
        else if (e.target.id === 'rights') { renderPrice(); return; }
        else return;
        update(false);
    });
    $('logoFile').addEventListener('change', function () { const f = this.files && this.files[0]; this.value = ''; if (f) readLogo(f); });
    $('wRange').addEventListener('input', e => { S.width = N.clampWidth(e.target.value); $('wNum').value = S.width; document.querySelectorAll('#presets .chip').forEach(c => c.setAttribute('aria-pressed', String(Number(c.dataset.w) === S.width))); update(false); });
    $('wNum').addEventListener('change', e => { S.width = N.clampWidth(e.target.value); renderSize(); update(false); });
    $('tOn').addEventListener('click', () => { S.on = !S.on; $('tOn').setAttribute('aria-pressed', String(S.on)); $('tOn').innerHTML = `<i class="fa-solid fa-power-off"></i> ${S.on ? 'منوّر' : 'مطفي'}`; renderSign(); });
    $('tWall').addEventListener('click', () => { S.wall = S.wall === 'dark' ? 'light' : 'dark'; $('tWall').setAttribute('aria-pressed', String(S.wall === 'light')); renderSign(); });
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
            drawLogoNeon(g, W * .1, 40, W * .8, H - 190, { on: true });
            labelsOn(g, W, H, `${col.label} · لوجو (${S.logoMode === 'center' ? 'على الخطوط' : 'على الحواف'}) · ${b.short}`);
            return c.toDataURL('image/jpeg', .82);
        }
        const lines = linesNow();
        const inkWfs = M.inkW / M.k, inkHfs = M.inkH / M.k;
        const fs = Math.min(FS * (W * .74) / inkWfs, FS * (H - 230) / inkHfs);
        const lh = fs * 1.35, top = H / 2 - lh * lines.length / 2 - 10;
        const pxPerCm = (inkWfs * fs / FS) / D.W, margin = Math.max(6, N.MARGIN_CM * pxPerCm);
        g.font = `${f.weight} ${fs}px ${f.css}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const each = fn => lines.forEach((t, i) => { g.direction = N.AR_RE.test(t) ? 'rtl' : 'ltr'; fn(t, W / 2, top + lh * (i + .5)); });
        if (b.shape) { g.lineJoin = 'round'; g.lineWidth = margin * 2; g.strokeStyle = mat.id === 'clear' ? 'rgba(255,255,255,.16)' : (mat.canvas ? fillFor(g, mat, 0, 0, W, H) : mat.stroke); each((t, x, y) => g.strokeText(t, x, y)); }
        else {
            const tw = Math.max(...lines.map(t => g.measureText(t).width));
            const rx = W / 2 - tw / 2 - margin, ry = top - margin * .3, rw = tw + margin * 2, rh = lh * lines.length + margin * .6;
            g.fillStyle = fillFor(g, mat, rx, ry, rw, rh); g.strokeStyle = mat.edge; g.lineWidth = 1.5;
            g.beginPath(); if (g.roundRect) g.roundRect(rx, ry, rw, rh, 12); else g.rect(rx, ry, rw, rh); g.fill(); g.stroke();
        }
        g.fillStyle = col.hex;
        [48, 24, 10].forEach(blur => { g.save(); g.shadowColor = col.hex; g.shadowBlur = blur; each((t, x, y) => g.fillText(t, x, y)); g.restore(); });
        g.fillStyle = '#ffffff'; g.globalAlpha = .55; each((t, x, y) => g.fillText(t, x, y)); g.globalAlpha = 1;
        labelsOn(g, W, H, `${col.label} · ${f.label} · ${b.short}`);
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
        when: $('needBy').value || '', install: $('wantInstall').checked, remote: $('wantRemote').checked, contact: $('contactTime').value || ''
    });
    function specsNow() {
        const lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(backingId()), m = N.mountById(S.mount), p = priceNow(), x = extra();
        const what = M.kind === 'logo'
            ? [{ k: 'التصميم', v: `لوجو العميل (${S.logo ? S.logo.name : ''}) — الملف اتبعت مع الطلب` }, { k: 'النيون ماشي', v: S.logoMode === 'center' ? 'على خطوط اللوجو (نص الخط)' : 'على حواف اللوجو' }]
            : lines.map((t, i) => ({ k: lines.length > 1 ? `الكلام — السطر ${i + 1}` : 'الكلام بالظبط', v: `«${t}»` })).concat({ k: 'الخط', v: `${f.label} (${f.name})` });
        return what.concat([
            { k: 'لون النيون', v: col.label },
            { k: 'مقاس النيون', v: `${D.W}×${D.H} سم (العرض × الارتفاع)` }
        ]).concat(D.lines.length ? [{ k: 'ارتفاع السطور', v: D.lines.map((h, i) => `${D.lines.length > 1 ? `سطر ${i + 1}: ` : ''}${h} سم`).join(' · ') }] : []).concat([
            { k: 'طول النيون التقريبي', v: `${D.meters.toFixed(2)} متر` },
            { k: 'الخلفية', v: b.label },
            { k: 'مقاس الخلفية تقريبًا', v: b.shape ? `مقصوصة على الشكل بهامش ${N.MARGIN_CM} سم` : `${Math.round(D.W + N.MARGIN_CM * 2)}×${Math.round(D.H + N.MARGIN_CM * 2)} سم` },
            { k: 'التعليق', v: `${m.label} (${m.sub})` },
            { k: 'مكانها', v: x.place === 'outdoor' ? 'برّه (خارجي) — محتاجة حماية من المية، السعر بيتأكد' : 'جوّه (داخلي)' },
            { k: 'التركيب', v: x.install ? 'العميل عايز تركيب — نتفق على المكان والسعر' : 'من غير تركيب' }
        ]).concat(x.remote ? [{ k: 'ريموت', v: 'العميل عايز ريموت للتحكم في الإضاءة — السعر بيتأكد' }] : []).concat(x.when ? [{ k: 'محتاجها قبل', v: x.when }] : []).concat(x.contact ? [{ k: 'أنسب وقت نكلمه', v: x.contact }] : []).concat([
            { k: 'سعر المتر', v: p.rate != null ? money(p.rate) : 'بيتأكد مع العميل' },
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
        $('modalPrice').innerHTML = (p.quote ? `<span class="st-price-new" style="font-size:1.05rem">السعر بنأكده معاك</span>` : `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span><span class="st-price-note">${p.meters.toFixed(1)} متر × ${money(p.rate)}${p.qty > 1 ? ` × ${p.qty}` : ''} · من غير الشحن</span>`) + APPROX_HTML;
        modal.classList.add('is-open'); $('customerName').focus();
        FK.track('begin_checkout', { item_id: 'neon' });
    };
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
            neon: { kind: M.kind, lines: M.kind === 'text' ? lines : null, font: M.kind === 'text' ? S.font : null, logoMode: M.kind === 'logo' ? S.logoMode : null, color: S.color, width: D.W, height: D.H, meters: D.meters, backing: backingId(), mount: S.mount, rate: p.rate, place: x.place, install: x.install, remote: x.remote, needBy: x.when || null, contactTime: x.contact || null },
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
                    <p class="small"><b>${p.quote ? 'السعر هنبعتهولك' : money(p.total) + ' تقريبًا'}</b> <span class="muted">(من غير الشحن)</span></p>
                    <p class="muted small">ده سعر تقريبي. هنكلمك قريب نأكد الشكل والسعر النهائي ومصاريف الشحن قبل التنفيذ.</p>
                    ${M.kind === 'logo' && !logoOk ? '<div class="notice"><i class="fa-solid fa-circle-info"></i><span>ملف اللوجو ماوصلش مع الطلب بسبب النت. ابعته لنا على واتساب.</span></div>' : ''}
                    <a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a>
                    <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink(waText)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب${M.kind === 'logo' && !logoOk ? '' : ' (اختياري)'}</a>
                    <button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">تصميم جديد</button>
                </div>`;
        }).catch(() => {
            btn.classList.remove('is-loading');
            $('orderMsg').innerHTML = '<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني أو كلمنا واتساب.</span></div>';
        });
    });

    // لينك مباشر للوجو: /neon?logo=1 يفتح على رفع اللوجو
    if (/[?&]logo=1/.test(location.search)) S.mode = 'logo';
    renderFonts(); renderColors(); renderBackings(); renderSize(); renderMode();
    update(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderFonts(); if (S.mode === 'text') update(true); });
});
