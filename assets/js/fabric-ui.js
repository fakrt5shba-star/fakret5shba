// حاجات مشتركة بين صفحة ستاند الفابريك وصفحة التكستايل: فتح الصورة، ملف الطباعة، الرفع، ونصيحة ChatGPT / Claude
(function () {
    const U = {};
    const F = () => window.FK_FABRIC;

    U.money = n => Number(n).toLocaleString('en-US') + ' ج.م';
    U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    U.decode = async file => {
        if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { } }
        return await new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { URL.revokeObjectURL(url); res(im); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); }; im.src = url; });
    };
    U.dims = img => ({ w: img.naturalWidth || img.width, h: img.naturalHeight || img.height });

    // معاينة خفيفة للصفحة (مش ملف الطباعة)
    U.preview = (img, w, h, max, type) => {
        const k = Math.min(1, (max || 1400) / Math.max(w, h));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        const ctx = c.getContext('2d');
        if (type !== 'image/png') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL(type || 'image/jpeg', 0.86);
    };

    // يفتح الصورة ويرجع مقاسها ومعاينة، أو سبب الرفض
    U.readImage = async (file, opts) => {
        // مابيرميش غلط أبدًا: يا إما الصورة يا إما سبب بالعربي، عشان العميل ميفضلش مستني
        try { return await readImage(file, opts); }
        catch (e) { return { error: 'حصلت مشكلة وإحنا بنفتح الصورة. جرّب تاني، أو ابعتهالنا على واتساب.' }; }
    };
    async function readImage(file, opts) {
        if (!file) return { error: 'مفيش ملف' };
        const orig = file;
        // بنحسّن الصورة ونكبّرها لو صغيرة بدل ما نرفضها، والطباعة بتتعمل من النسخة المحسّنة
        let fix = null;
        if (window.FK_PHOTO) {
            try { fix = await window.FK_PHOTO.improve(file, { minLong: (opts && opts.minLong) || 3200, keepAlpha: !!(opts && opts.keepAlpha), tone: !(opts && opts.keepAlpha) }); }
            catch (e) { fix = null; }
            if (fix && fix.error) return { error: fix.error };
            if (fix) file = fix.file;
        }
        if (!fix && file.size > 60 * 1024 * 1024) return { error: 'الملف كبير أوي (أكتر من 60 ميجا).' };
        let img;
        try { img = await U.decode(file); }
        catch (e) {
            if (file === orig) return { error: 'مش قادرين نفتح الملف ده. ابعته JPG أو PNG.' };
            // النسخة المحسّنة مفتحتش؟ نرجع للأصل
            fix = null; file = orig;
            try { img = await U.decode(file); } catch (er) { return { error: 'مش قادرين نفتح الملف ده. ابعته JPG أو PNG.' }; }
        }
        const { w, h } = U.dims(img);
        const png = opts && opts.keepAlpha && /png|webp|svg/.test(file.type);
        const url = U.preview(img, w, h, (opts && opts.max) || 1400, png ? 'image/png' : 'image/jpeg');
        if (img.close) img.close();
        return { file, w, h, url, fix, origW: fix ? fix.origW : w, origH: fix ? fix.origH : h, fixHTML: fix ? window.FK_PHOTO.noteHTML(fix) : '', fixNote: fix ? window.FK_PHOTO.orderNote(fix) : '' };
    }

    U.qLabel = q => ({ excellent: 'جودة ممتازة', good: 'جودة كويسة', weak: 'جودة ضعيفة' })[q];
    U.qIcon = q => (q === 'weak' ? 'fa-triangle-exclamation' : 'fa-circle-check');

    // ملف طباعة: الجزء اللي في نص الصورة بنفس نسبة الوش
    U.cropFile = async (file, srcW, srcH, wCm, hCm, cap) => {
        const f = F().fit(srcW, srcH, wCm, hCm), out = F().printSize(srcW, srcH, wCm, hCm, cap);
        const sx = (srcW - f.cropW) / 2, sy = (srcH - f.cropH) / 2;
        const img = await U.decode(file);
        const draw = (w, h, q) => {
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, sx, sy, f.cropW, f.cropH, 0, 0, w, h);
            return c.toDataURL('image/jpeg', q);
        };
        const full = draw(out.w, out.h, 0.9);
        const k = 320 / Math.max(out.w, out.h);
        const thumb = draw(Math.max(1, Math.round(out.w * k)), Math.max(1, Math.round(out.h * k)), 0.8);
        if (img.close) img.close();
        return { full, thumb, w: out.w, h: out.h };
    };
    // الصورة كلها زي ما هي (للوجو مثلًا)، من غير تكبير
    U.wholeFile = async (file, maxSide) => {
        const img = await U.decode(file), { w, h } = U.dims(img);
        const k = Math.min(1, (maxSide || 4000) / Math.max(w, h));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        if (img.close) img.close();
        return { full: c.toDataURL('image/jpeg', 0.92), w: c.width, h: c.height };
    };

    const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    // نفس طريقة اللايت بوكس: printFiles/<key> حتت، وصاحب الشغل بس اللي يقراه
    U.uploadPrint = async (key, ref, file, onProgress) => {
        const parts = F().chunk(file.full.split(',')[1], 900000);
        if (parts.length > 24) throw new Error('too big');
        const node = FK.db().ref('printFiles/' + key);
        await withTimeout(node.child('meta').set({ orderRef: ref, chunks: parts.length, mime: 'image/jpeg', w: file.w, h: file.h, at: Date.now() }), 20000);
        for (let i = 0; i < parts.length; i++) {
            await withTimeout(node.child('c/' + i).set(parts[i]), 90000);
            if (onProgress) onProgress((i + 1) / parts.length);
        }
        return parts.length;
    };
    U.dataUrlToFile = (dataUrl, name) => {
        const bin = atob(dataUrl.split(',')[1]), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new File([arr], name, { type: 'image/jpeg' });
    };

    // صندوق "معندكش تصميم؟ خلّي ChatGPT أو Claude يعمله لك"
    // getSize بترجع {w, h, kind}، والكلام بيتحدّث مع المقاس
    U.mountAiBox = (host, getSize) => {
        if (!host) return;
        host.innerHTML = `
            <details class="ai-box">
                <summary><span class="ai-logos" aria-hidden="true"><b>ChatGPT</b><i>+</i><b>Claude</b></span><span>معندكش تصميم؟ خلّي الذكاء الاصطناعي يعمله لك في دقيقة</span></summary>
                <div class="ai-body">
                    <ol class="ai-steps">
                        <li>انسخ الكلام اللي تحت (فيه مقاسك بالظبط).</li>
                        <li>افتح <b>ChatGPT</b> أو <b>Claude</b> والصقه، واكتب اسم محلك ونشاطك.</li>
                        <li>نزّل الصورة اللي طلعت وارفعها هنا، وإحنا نوريهالك على طول.</li>
                    </ol>
                    <label class="ai-what"><span>نشاطك إيه؟ <span class="muted">(اختياري)</span></span><input type="text" maxlength="80" placeholder="مثال: محل عطور في مدينة نصر" data-ai="what"></label>
                    <textarea class="ai-prompt" rows="5" readonly data-ai="prompt" aria-label="الكلام اللي هتديه لـ ChatGPT أو Claude"></textarea>
                    <div class="ai-actions">
                        <button class="btn btn-gold btn-sm" type="button" data-ai="copy"><i class="fa-regular fa-copy"></i> انسخ الكلام</button>
                        <a class="btn btn-ghost btn-sm" href="https://chatgpt.com/" target="_blank" rel="noopener">افتح ChatGPT</a>
                        <a class="btn btn-ghost btn-sm" href="https://claude.ai/new" target="_blank" rel="noopener">افتح Claude</a>
                    </div>
                    <p class="rule-note">نصيحة: اطلب الصورة بأعلى جودة. ولو طلعت جودتها ضعيفة للمقاس ده، هنقولك قبل ما نطبع.</p>
                </div>
            </details>`;
        const q = k => host.querySelector(`[data-ai="${k}"]`);
        const refresh = () => { const s = getSize(); q('prompt').value = F().aiPrompt({ w: s.w, h: s.h, kind: s.kind, what: q('what').value.trim() }); };
        q('what').addEventListener('input', refresh);
        host.querySelector('details').addEventListener('toggle', function () { if (this.open) { refresh(); if (FK.track) FK.track('ai_design_help', { kind: getSize().kind }); } });
        q('copy').addEventListener('click', async () => {
            refresh();
            const b = q('copy'), old = b.innerHTML;
            try { await navigator.clipboard.writeText(q('prompt').value); }
            catch (e) { q('prompt').select(); try { document.execCommand('copy'); } catch (er) { } }
            b.innerHTML = '<i class="fa-solid fa-check"></i> اتنسخ';
            setTimeout(() => { b.innerHTML = old; }, 2000);
        });
        return { refresh };
    };

    window.FK_FABRIC_UI = U;
})();
