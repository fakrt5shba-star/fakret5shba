// صفحة استوديو النيون (/neon): المعاينة، القياس، السعر، والطلب
document.addEventListener('DOMContentLoaded', function () {
    FK.renderChrome('neon');
    const $ = id => document.getElementById(id);
    const N = window.FK_NEON;
    const money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const S = { text: 'فكرة خشبة', font: 'lemonada', color: 'pink', width: N.SIZE.def, backing: 'clear-shape', mount: 'wall', on: true, wall: 'dark', qty: 1 };
    const FS = 120; // مقاس الخط اللي بنقيس بيه (بيكسل)
    let M = null, D = null, measuring = 0;

    $('studioWa').href = FK.waLink('السلام عليكم، عايز نيون مخصوص (لوجو أو رسمة)');
    $('customerGov').innerHTML = FK.govOptions();
    $('txt').value = S.text;
    const linesNow = () => N.cleanLines(S.text);
    const isAr = () => N.AR_RE.test(S.text);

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
        $('backings').innerHTML = N.BACKINGS.map(b => `<label class="opt start"><input type="radio" name="backing" value="${b.id}" ${S.backing === b.id ? 'checked' : ''}><b>${esc(b.short)}</b><small>${money(b.rate)} لمتر النيون · ${N.ACRYLIC_MM} ملي</small></label>`).join('');
        $('mounts').innerHTML = N.MOUNTS.map(m => `<label class="opt start"><input type="radio" name="mount" value="${m.id}" ${S.mount === m.id ? 'checked' : ''}><b>${esc(m.label)}</b><small>${esc(m.sub)}</small></label>`).join('');
    }
    function renderSize() {
        $('presets').innerHTML = N.SIZE.presets.map(w => `<button class="chip" type="button" data-w="${w}" aria-pressed="${S.width === w}">${w} سم</button>`).join('');
        Object.assign($('wRange'), { min: N.SIZE.min, max: N.SIZE.max, step: 1, value: S.width });
        Object.assign($('wNum'), { min: N.SIZE.min, max: N.SIZE.max, step: 1, value: S.width });
    }

    // ---------- القياس: نرسم الكلام ونطلع منه طول النيون ----------
    async function measure() {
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
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        const full = new Uint8Array(w * h);
        for (let i = 0, n = w * h; i < n; i++) if (px[i * 4 + 3] > 110) { full[i] = 1; const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        // نقصّ على الحبر بهامش بيكسلين
        const cx0 = Math.max(0, x0 - 2), cy0 = Math.max(0, y0 - 2), cw = Math.min(w, x1 + 3) - cx0, ch = Math.min(h, y1 + 3) - cy0;
        const bin = new Uint8Array(cw * ch);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) bin[y * cw + x] = full[(y + cy0) * w + x + cx0];
        const r = N.tubeLength(bin, cw, ch);
        // ارتفاع كل سطر لوحده (عشان الحروف الصغيرة)
        const lineH = lines.map((t, i) => {
            const a = Math.floor((pad + lh * i) * k), b = Math.min(h, Math.ceil((pad + lh * (i + 1)) * k));
            let top = -1, bot = -1;
            for (let y = a; y < b; y++) { let any = 0; for (let x = x0; x <= x1 && !any; x++) any = full[y * w + x]; if (any) { if (top < 0) top = y; bot = y; } }
            return top < 0 ? 0 : bot - top + 1;
        }).filter(Boolean);
        return { lenPx: r.len, inkW: x1 - x0 + 1, inkH: y1 - y0 + 1, lineH, k, bin, skel: r.skeleton, bw: cw, bh: ch, font: f.id, text: lines.join('\n') };
    }

    // ---------- المعاينة ----------
    function renderSign() {
        const sign = $('sign'), scene = $('scene'), lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(S.backing);
        scene.className = 'nn-scene ' + S.wall;
        sign.style.setProperty('--nc', col.hex);
        sign.className = 'nn-sign ' + (b.clear ? 'nn-back-clear' : 'nn-back-black');
        if (!lines.length || !M) { sign.innerHTML = `<span class="nn-empty">${lines.length ? '…' : 'اكتب الكلام اللي عايزه نيون'}</span>`; $('dimW').textContent = $('dimH').textContent = ''; return; }
        // مقاس الخط في المعاينة عشان النيون ياخد ~80% من العرض
        const sw = scene.clientWidth - (scene.clientWidth < 500 ? 80 : 120), sh = scene.clientHeight - (scene.clientHeight < 320 ? 80 : 110);
        const inkWfs = M.inkW / M.k, inkHfs = M.inkH / M.k;
        const fs = Math.max(10, Math.min(FS * sw / inkWfs, FS * sh / inkHfs, 150));
        const pxPerCm = (inkWfs * fs / FS) / D.W, margin = Math.max(4, N.MARGIN_CM * pxPerCm);
        const body = lines.map(t => `<div dir="auto">${esc(t)}</div>`).join('');
        const font = `font-family:${f.css};font-weight:${f.weight};font-size:${fs.toFixed(1)}px`;
        sign.innerHTML = (b.shape
            ? `<div class="nn-lines nn-shape" aria-hidden="true" style="${font};-webkit-text-stroke-width:${(margin * 2).toFixed(1)}px">${body}</div>`
            : `<div class="nn-rect" aria-hidden="true" style="inset:${(-margin * .2).toFixed(1)}px ${(-margin).toFixed(1)}px"></div>`)
            + `<div class="nn-lines nn-text ${S.on ? 'on' : 'off'}" style="${font}">${body}</div>`;
        $('dimW').textContent = `↔ ${D.W} سم`;
        $('dimH').textContent = `↕ ${D.H} سم`;
    }
    // الأسعار هنا تقريبية: بتتأكد مع العميل بعد مراجعة التصميم وقبل التنفيذ
    const APPROX_HTML = '<div class="nn-approx-note" role="note"><i class="fa-solid fa-circle-info"></i> <b>هذه الأسعار ليست إلا أسعار تقريبية.</b> السعر النهائي بنأكده معاك بعد ما نراجع التصميم وقبل التنفيذ.</div>';
    function priceNow() { return D && D.meters ? N.price({ meters: D.meters, backing: S.backing, qty: S.qty }) : null; }
    function renderPrice() {
        const p = priceNow(), chk = N.check(D), b = N.backingById(S.backing);
        $('meta').innerHTML = D && D.meters ? `<span>المقاس: <b>${D.W}×${D.H} سم</b></span><span>طول النيون: <b>${D.meters.toFixed(1)} متر</b> تقريبًا</span><span>الخلفية: <b>${esc(b.short)}</b></span>` : '';
        let warn = '';
        if (D && chk.small && M) {
            const need = N.minWidthFor(M, S.width);
            warn = esc(chk.msg) + (need <= N.SIZE.max ? ` <button class="btn btn-sm btn-ghost" type="button" data-w="${need}">خليه ${need} سم</button>` : '');
        } else if (D && !chk.ok) warn = esc(chk.msg);
        $('warn').innerHTML = warn;
        if (!p) { $('priceBox').innerHTML = '<span class="st-price-note">اكتب الكلام عشان نحسب السعر</span>'; $('ctaPrice').textContent = ''; $('linePrice').textContent = ''; $('openOrder').disabled = true; return; }
        $('priceBox').innerHTML = `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span>
            <span class="st-price-note">${p.meters.toFixed(1)} متر نيون × ${money(p.rate)} للمتر${p.qty > 1 ? ` × ${p.qty} قطع` : ''} · ${esc(b.label)}</span>
            ${APPROX_HTML}
            <span class="st-price-note">السعر بالمتر الطولي من خرطوم النيون نفسه (مش مقاس اليافطة). الشحن بيتحدد لما نأكد الأوردر.</span>`;
        $('ctaPrice').textContent = `${money(p.total)} تقريبًا`; $('linePrice').textContent = p.qty > 1 ? `${money(p.unit)} للقطعة تقريبًا` : '';
        $('openOrder').disabled = !chk.ok;
    }
    async function update(remeasure) {
        if (remeasure) {
            const my = ++measuring;
            const m = await measure();
            if (my !== measuring) return;
            M = m;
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
        const ft = e.target.closest('[data-font]');
        if (ft) { S.font = ft.dataset.font; renderFonts(); update(true); return; }
        const w = e.target.closest('[data-w]');
        if (w) { S.width = N.clampWidth(w.dataset.w); renderSize(); update(false); }
    });
    document.addEventListener('change', e => {
        const n = e.target.name;
        if (n === 'color') S.color = e.target.value;
        else if (n === 'backing') S.backing = e.target.value;
        else if (n === 'mount') S.mount = e.target.value;
        else return;
        update(false);
    });
    $('wRange').addEventListener('input', e => { S.width = N.clampWidth(e.target.value); $('wNum').value = S.width; document.querySelectorAll('#presets .chip').forEach(c => c.setAttribute('aria-pressed', String(Number(c.dataset.w) === S.width))); update(false); });
    $('wNum').addEventListener('change', e => { S.width = N.clampWidth(e.target.value); renderSize(); update(false); });
    $('tOn').addEventListener('click', () => { S.on = !S.on; $('tOn').setAttribute('aria-pressed', String(S.on)); $('tOn').innerHTML = `<i class="fa-solid fa-power-off"></i> ${S.on ? 'منوّر' : 'مطفي'}`; renderSign(); });
    $('tWall').addEventListener('click', () => { S.wall = S.wall === 'dark' ? 'light' : 'dark'; $('tWall').setAttribute('aria-pressed', String(S.wall === 'light')); renderSign(); });
    const setQty = q => { S.qty = Math.max(1, Math.min(50, parseInt(q) || 1)); $('qty').value = S.qty; renderPrice(); };
    $('qm').addEventListener('click', () => setQty(S.qty - 1));
    $('qp').addEventListener('click', () => setQty(S.qty + 1));
    $('qty').addEventListener('change', e => setQty(e.target.value));
    window.addEventListener('resize', () => renderSign());

    // ---------- صور الطلب ----------
    // ١) شكل النيون منوّر على حيطة غامقة بالمقاسات
    function glowImage() {
        const lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(S.backing);
        const W = 1000, H = Math.round(Math.min(760, Math.max(420, W * (D.H + 10) / (D.W + 10)))), c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        const bg = g.createRadialGradient(W / 2, H * .45, 40, W / 2, H * .45, W * .7); bg.addColorStop(0, '#2a2622'); bg.addColorStop(1, '#0d0c0b');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        const inkWfs = M.inkW / M.k, inkHfs = M.inkH / M.k;
        const fs = Math.min(FS * (W * .74) / inkWfs, FS * (H - 230) / inkHfs);
        const lh = fs * 1.35, top = H / 2 - lh * lines.length / 2 - 10;
        const pxPerCm = (inkWfs * fs / FS) / D.W, margin = Math.max(6, N.MARGIN_CM * pxPerCm);
        g.font = `${f.weight} ${fs}px ${f.css}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const each = fn => lines.forEach((t, i) => { g.direction = N.AR_RE.test(t) ? 'rtl' : 'ltr'; fn(t, W / 2, top + lh * (i + .5)); });
        if (b.shape) { g.lineJoin = 'round'; g.lineWidth = margin * 2; g.strokeStyle = b.clear ? 'rgba(255,255,255,.16)' : '#050505'; each((t, x, y) => g.strokeText(t, x, y)); }
        else {
            const tw = Math.max(...lines.map(t => g.measureText(t).width));
            g.fillStyle = b.clear ? 'rgba(255,255,255,.08)' : '#050505'; g.strokeStyle = b.clear ? 'rgba(255,255,255,.35)' : '#2a2a2a'; g.lineWidth = 1.5;
            g.beginPath(); const rx = W / 2 - tw / 2 - margin, ry = top - margin * .3; if (g.roundRect) g.roundRect(rx, ry, tw + margin * 2, lh * lines.length + margin * .6, 12); else g.rect(rx, ry, tw + margin * 2, lh * lines.length + margin * .6); g.fill(); g.stroke();
        }
        g.fillStyle = col.hex;
        [[48, .9], [24, 1], [10, 1]].forEach(([blur]) => { g.save(); g.shadowColor = col.hex; g.shadowBlur = blur; each((t, x, y) => g.fillText(t, x, y)); g.restore(); });
        g.fillStyle = '#ffffff'; g.globalAlpha = .55; each((t, x, y) => g.fillText(t, x, y)); g.globalAlpha = 1;
        g.font = `800 26px 'Cairo', sans-serif`; g.fillStyle = 'rgba(255,255,255,.85)'; g.direction = 'rtl';
        g.fillText(`العرض ${D.W} سم × الارتفاع ${D.H} سم`, W / 2, H - 58);
        g.font = `700 21px 'Cairo', sans-serif`; g.fillStyle = 'rgba(255,255,255,.6)';
        g.fillText(`${col.label} · ${f.label} · ${b.short}`, W / 2, H - 24);
        return c.toDataURL('image/jpeg', .82);
    }
    // ٢) مسار خرطوم النيون للورشة: شكل الحروف فاتح، والمسار اللي الخرطوم هيمشي عليه أسود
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
        g.fillText('الخط الأسود = مكان الخرطوم · الرمادي = شكل الحروف', W / 2, H - 20);
        const png = c.toDataURL('image/png'), jpg = c.toDataURL('image/jpeg', .8);
        return png.length <= jpg.length ? png : jpg;
    }
    const fit = (url, max) => url && url.length <= max ? url : null;

    function specsNow() {
        const lines = linesNow(), f = N.fontById(S.font), col = N.colorById(S.color), b = N.backingById(S.backing), m = N.mountById(S.mount), p = priceNow();
        return lines.map((t, i) => ({ k: lines.length > 1 ? `الكلام — السطر ${i + 1}` : 'الكلام بالظبط', v: `«${t}»` })).concat([
            { k: 'الخط', v: `${f.label} (${f.name})` },
            { k: 'لون النيون', v: col.label },
            { k: 'مقاس النيون', v: `${D.W}×${D.H} سم (العرض × الارتفاع)` },
            { k: 'ارتفاع السطور', v: D.lines.map((h, i) => `${D.lines.length > 1 ? `سطر ${i + 1}: ` : ''}${h} سم`).join(' · ') },
            { k: 'طول النيون التقريبي', v: `${D.meters.toFixed(2)} متر` },
            { k: 'الخلفية', v: b.label },
            { k: 'تخانة الأكريليك', v: `${N.ACRYLIC_MM} ملي` },
            { k: 'مقاس الأكريليك تقريبًا', v: b.shape ? `مقصوص على شكل الكلام بهامش ${N.MARGIN_CM} سم` : `${Math.round(D.W + N.MARGIN_CM * 2)}×${Math.round(D.H + N.MARGIN_CM * 2)} سم` },
            { k: 'التعليق', v: `${m.label} (${m.sub})` },
            { k: 'سعر المتر', v: money(p.rate) },
            { k: 'السعر', v: `${money(p.total)} تقريبي — اتقال للعميل إنه سعر تقريبي ويتأكد قبل التنفيذ` }
        ]).concat(p.qty > 1 ? [{ k: 'العدد', v: `${p.qty} قطع` }] : []);
    }

    // ---------- نافذة الطلب ----------
    const modal = $('orderModal');
    let shot = null;
    const openModal = () => {
        if (!D || !N.check(D).ok) return;
        shot = glowImage();
        $('modalSummary').innerHTML = `<img src="${shot}" alt="شكل النيون" style="width:100%;border-radius:8px;margin-bottom:8px">` + specsNow().map(s => `<div>${esc(s.k)}: <b>${esc(s.v)}</b></div>`).join('');
        const p = priceNow();
        $('modalPrice').innerHTML = `<span class="st-price-new">${money(p.total)} <small class="nn-approx">سعر تقريبي</small></span><span class="st-price-note">${p.meters.toFixed(1)} متر × ${money(p.rate)}${p.qty > 1 ? ` × ${p.qty}` : ''} · من غير الشحن</span>${APPROX_HTML}`;
        modal.classList.add('is-open'); $('customerName').focus();
        FK.track('begin_checkout', { item_id: 'neon' });
    };
    const closeModal = () => { modal.classList.remove('is-open'); $('openOrder').focus(); };
    $('openOrder').addEventListener('click', openModal);
    $('closeOrder').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });

    $('orderForm').addEventListener('submit', function (e) {
        e.preventDefault();
        const v = id => $(id).value.trim();
        const checks = [['customerName', !!v('customerName')], ['customerPhone', FK.isValidPhone(v('customerPhone'))], ['customerGov', !!v('customerGov')], ...FK.addressChecks('customer', v)];
        let first = null;
        checks.forEach(([id, ok]) => { $(id).closest('.field').classList.toggle('has-error', !ok); if (!ok && !first) first = id; });
        if (first) { $(first).focus(); return; }
        const btn = $('submitOrder'); btn.classList.add('is-loading'); $('orderMsg').innerHTML = '';
        const lines = linesNow(), p = priceNow(), ref = FK.makeRef(), col = N.colorById(S.color), f = N.fontById(S.font), b = N.backingById(S.backing);
        let path = null; try { path = fit(pathImage(), 250000); } catch (err) { }
        const item = {
            id: 'neon-' + S.backing, name: `نيون «${lines.join(' / ').slice(0, 50)}» ${D.W}×${D.H} سم`, qty: p.qty,
            image: fit(shot || glowImage(), 250000) || '', imageLabel: 'شكل النيون منوّر',
            imageBack: path || '', imageBackLabel: 'مسار خرطوم النيون (للورشة)',
            option: `${f.label} — ${col.label} — ${D.W}×${D.H} — ${b.short}`,
            note: `${lines.join(' / ')} — خط ${f.label} — ${col.label} — ${D.W}×${D.H} سم — ${D.meters.toFixed(2)} متر — ${b.label}`,
            specs: specsNow(), isLink: false, priceText: String(p.total), finalPrice: p.total
        };
        const orderData = {
            orderRef: ref, customerName: v('customerName'), customerPhone: FK.normalizePhone(v('customerPhone')),
            governorate: v('customerGov'), address: `${v('customerGov')} — ${FK.addressText(FK.addressParts('customer', v))}`, addressParts: FK.addressParts('customer', v),
            cartItems: [item], note: v('orderNotes') || 'لا توجد تفاصيل إضافية',
            totalPrice: p.total, subTotal: p.total, shippingFee: null, quantity: p.qty,
            neon: { lines, font: S.font, color: S.color, width: D.W, height: D.H, meters: D.meters, backing: S.backing, mount: S.mount, rate: p.rate },
            timestamp: Date.now(), orderState: 'active', source: 'web-v2-neon'
        };
        FK.submitOrder({ data: orderData, tracking: { type: 'cart', items: [{ name: item.name, qty: item.qty }], total: p.total, estimate: true, shippingFee: null, governorate: v('customerGov') } }).then(() => {
            FK.track('purchase_request', { item_id: 'neon', value: p.total });
            $('orderBox').innerHTML = `
                <div class="success-box">
                    <div class="check"><i class="fa-solid fa-check"></i></div>
                    <h2 class="h3">طلبك اتسجل بنجاح</h2>
                    <p class="muted">رقم طلبك</p><div class="ref">${esc(ref)}</div>
                    <p class="small"><b>${money(p.total)} تقريبًا</b> <span class="muted">(من غير الشحن)</span></p>
                    <p class="muted small">ده سعر تقريبي. هنكلمك قريب نأكد الشكل والسعر النهائي ومصاريف الشحن قبل التنفيذ.</p>
                    <a class="btn btn-gold btn-block" href="/track?ref=${encodeURIComponent(ref)}"><i class="fa-solid fa-location-crosshairs"></i> تابع طلبك</a>
                    <a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${FK.waLink('السلام عليكم، عملت طلب نيون من الموقع ورقمه ' + ref)}"><i class="fa-brands fa-whatsapp"></i> ابعت رقم الطلب على واتساب (اختياري)</a>
                    <button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">تصميم جديد</button>
                </div>`;
        }).catch(() => {
            btn.classList.remove('is-loading');
            $('orderMsg').innerHTML = '<div class="notice error"><i class="fa-solid fa-triangle-exclamation"></i><span>الطلب ماتسجلش بسبب مشكلة في الاتصال. جرّب تاني أو كلمنا واتساب.</span></div>';
        });
    });

    renderFonts(); renderColors(); renderBackings(); renderSize();
    update(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderFonts(); update(true); });
});
