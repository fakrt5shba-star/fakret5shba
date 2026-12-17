// تحسين صورة العميل قبل ما نستخدمها في الاستوديو بدل ما نرفضها:
// بنعدل اتجاهها، ونصغّر الكبيرة أوي، ونكبّر الصغيرة (لحد 4 مرات)، ونظبط الإضاءة لو باهتة أو غامقة، ونحدّها شوية.
// كله بيحصل على جهاز العميل (من غير أي خدمة برا ولا مفاتيح)، والعلامة المائية في المعاينات زي ما هي.
// بيشتغل في المتصفح (window.FK_PHOTO) وفي الاختبارات (require)
(function (root) {
    const P = {};
    P.MAX_BYTES = 80 * 1024 * 1024;   // أكبر ملف بنقبله
    P.MAX_UPSCALE = 4;                // أقصى تكبير
    P.MAX_LONG = 6000;                // أطول ضلع بنشتغل عليه
    P.MAX_AREA = 15000000;            // حد آيفون للكانفاس حوالي 16.7 ميجابيكسل
    P.SHARPEN_MAX_AREA = 12000000;     // فوق كده الصورة أصلًا كبيرة ومش محتاجة تحديد
    // الموبايل (وخصوصًا الآيفون) ذاكرة الكانفاس فيه محدودة، فبنشتغل بمقاس أصغر عشان الصورة تفتح ومتعلقش
    P.PHONE_MAX_AREA = 9000000;
    P.PHONE_SHARPEN_MAX_AREA = 6000000;
    P.SAFE_AREA = 4000000;            // آخر محاولة لو الجهاز مقدرش: صورة أصغر من غير تحسين
    P.limits = phone => (phone ? { maxArea: P.PHONE_MAX_AREA, sharpenMaxArea: P.PHONE_SHARPEN_MAX_AREA } : { maxArea: P.MAX_AREA, sharpenMaxArea: P.SHARPEN_MAX_AREA });
    P.isPhone = () => {
        try {
            const n = root.navigator || {}, s = root.screen || {};
            if (n.deviceMemory && n.deviceMemory <= 4) return true;
            return (n.maxTouchPoints || 0) > 0 && Math.min(s.width || 9999, s.height || 9999) < 900;
        } catch (e) { return false; }
    };

    // معامل التكبير/التصغير المطلوب: بنكبّر عشان نوصل للمقاس اللي المنتج محتاجه، وبنصغّر لو الصورة أكبر من اللازم
    P.scaleFor = (w, h, o) => {
        o = o || {};
        const long = Math.max(w, h), short = Math.min(w, h);
        let k = 1;
        if (o.minLong) k = Math.max(k, o.minLong / long);
        if (o.minShort) k = Math.max(k, o.minShort / short);
        k = Math.min(k, o.maxUpscale || P.MAX_UPSCALE);
        const maxLong = o.maxLong || P.MAX_LONG;
        k = Math.min(k, maxLong / long, Math.sqrt((o.maxArea || P.MAX_AREA) / (w * h)));
        return k;
    };

    // جدول ألوان لظبط الإضاءة: بنلمسه بس لو الصورة فعلًا باهتة أو غامقة أو منورة زيادة،
    // عشان التصميمات المظبوطة متتغيرش
    P.toneLut = hist => {
        let n = 0; for (let i = 0; i < 256; i++) n += hist[i];
        if (!n) return null;
        const pct = p => { let s = 0; for (let i = 0; i < 256; i++) { s += hist[i]; if (s >= n * p) return i; } return 255; };
        let lo = pct(0.005), hi = pct(0.995), sum = 0;
        for (let i = 0; i < 256; i++) sum += i * hist[i];
        const mean = sum / n;
        const flat = hi - lo < 170, dark = mean < 75, bright = mean > 205;
        if (!flat && !dark && !bright) return null;
        // مد الألوان بحدود عشان منبالغش
        lo = Math.min(lo, 45); hi = Math.max(hi, 205);
        if (!flat) { lo = Math.min(lo, 8); hi = Math.max(hi, 247); }
        const m = Math.min(1, Math.max(0.02, (mean - lo) / Math.max(1, hi - lo)));
        let gamma = 1;
        if (dark || bright) gamma = Math.min(1.5, Math.max(0.6, Math.log(0.45) / Math.log(m)));
        const lut = new Uint8ClampedArray(256);
        for (let i = 0; i < 256; i++) {
            const v = Math.min(1, Math.max(0, (i - lo) / Math.max(1, hi - lo)));
            lut[i] = Math.round(Math.pow(v, gamma) * 255);
        }
        return { lut, lo, hi, mean: Math.round(mean), gamma: Math.round(gamma * 100) / 100, dark, bright, flat };
    };
    P.histogram = (data, step) => {
        const hist = new Uint32Array(256), s = (step || 1) * 4;
        for (let i = 0; i < data.length; i += s) {
            if (data[i + 3] < 128) continue;
            hist[(data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8]++;
        }
        return hist;
    };
    P.applyLut = (data, lut) => { for (let i = 0; i < data.length; i += 4) { data[i] = lut[data[i]]; data[i + 1] = lut[data[i + 1]]; data[i + 2] = lut[data[i + 2]]; } };

    // تحديد (unsharp mask) مع حد أدنى عشان منكبّرش النمش والحبيبات
    P.sharpen = (data, w, h, amount, threshold) => {
        const blur = new Uint8ClampedArray(data.length), tmp = new Uint8ClampedArray(data.length);
        // بلور 3×3 أفقي ثم رأسي
        for (let y = 0; y < h; y++) {
            const r = y * w * 4;
            for (let x = 0; x < w; x++) {
                const i = r + x * 4, a = r + Math.max(0, x - 1) * 4, b = r + Math.min(w - 1, x + 1) * 4;
                for (let c = 0; c < 3; c++) tmp[i + c] = (data[a + c] + 2 * data[i + c] + data[b + c]) >> 2;
            }
        }
        for (let y = 0; y < h; y++) {
            const up = Math.max(0, y - 1) * w * 4, dn = Math.min(h - 1, y + 1) * w * 4, r = y * w * 4;
            for (let x = 0; x < w * 4; x += 4) for (let c = 0; c < 3; c++) blur[r + x + c] = (tmp[up + x + c] + 2 * tmp[r + x + c] + tmp[dn + x + c]) >> 2;
        }
        for (let i = 0; i < data.length; i += 4) {
            for (let c = 0; c < 3; c++) {
                const d = data[i + c] - blur[i + c];
                if (d > threshold || d < -threshold) data[i + c] = data[i + c] + d * amount;
            }
        }
    };

    // ---------- المتصفح ----------
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    P.decode = async file => {
        if (root.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { } }
        return await new Promise((res, rej) => {
            const url = URL.createObjectURL(file), im = new Image();
            im.onload = () => { URL.revokeObjectURL(url); res(im); };
            im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
            im.src = url;
        });
    };
    const isImage = file => /^image\//.test(file.type || '') || /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(file.name || '');

    // تكبير على خطوات (×2 كل مرة) بجودة عالية، أنضف من تكبير مرة واحدة
    // بنفضّي الكانفاسات اللي خلصنا منها عشان الآيفون ميتملاش وميرفضش يعمل الجديدة
    const free = c => { if (c && c.getContext) { c.width = 0; c.height = 0; } };
    const ctx2d = c => { const x = c.getContext('2d'); if (!x) throw new Error('canvas'); return x; };
    function resize(src, sw, sh, tw, th, white) {
        let cur = src, cw = sw, ch = sh;
        while (tw > cw * 2 + 1 || th > ch * 2 + 1) {
            const c = mk(cw * 2, ch * 2), x = ctx2d(c);
            x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
            x.drawImage(cur, 0, 0, c.width, c.height);
            if (cur !== src) free(cur);
            cur = c; cw = c.width; ch = c.height;
        }
        const out = mk(tw, th), x = ctx2d(out);
        if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height); }
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        x.drawImage(cur, 0, 0, out.width, out.height);
        if (cur !== src) free(cur);
        return out;
    }
    const toBlob = (c, type, q) => new Promise(res => c.toBlob(b => res(b), type, q));
    const tick = () => new Promise(r => setTimeout(r, 0));

    // الدالة الأساسية: بترجع { file, w, h, origW, origH, upscale, fixes[] } أو { error }
    // opts: minLong / minShort (المقاس اللي المنتج محتاجه بالبيكسل)، maxLong، tone (افتراضي true)، sharpen (افتراضي true)، keepAlpha
    P.improve = async (file, opts) => {
        const o = Object.assign({ tone: true, sharpen: true }, opts || {});
        if (!file) return { error: 'مفيش ملف.' };
        if (!isImage(file)) return { error: 'الملف ده مش صورة. اختار صورة JPG أو PNG.' };
        if (file.size > (o.maxBytes || P.MAX_BYTES)) return { error: `الملف كبير أوي (أكتر من ${Math.round((o.maxBytes || P.MAX_BYTES) / 1048576)} ميجا). ابعته لنا على واتساب وإحنا نظبطه.` };
        let img;
        try { img = await P.decode(file); } catch (e) { return { error: 'مش قادرين نفتح الملف ده. ابعته JPG أو PNG، أو ابعتهولنا على واتساب.' }; }
        const ow = img.naturalWidth || img.width, oh = img.naturalHeight || img.height;
        if (!ow || !oh) { if (img.close) img.close(); return { error: 'مش قادرين نفتح الملف ده. ابعته JPG أو PNG.' }; }
        const lim = P.limits(o.phone != null ? o.phone : P.isPhone());
        const opt = Object.assign({ maxArea: lim.maxArea }, o);
        let r = null;
        try { r = await work(file, img, ow, oh, opt, lim.sharpenMaxArea); } catch (e) { r = null; }
        // الجهاز مقدرش؟ نجرب تاني بصورة أصغر من غير تحسين بدل ما نسيب العميل مستني
        if (!r) { try { r = await work(file, img, ow, oh, Object.assign({}, opt, { maxArea: P.SAFE_AREA, minLong: 0, minShort: 0, tone: false, sharpen: false }), 0); } catch (e) { r = null; } }
        if (img.close) img.close();
        return r || { error: 'الصورة تقيلة على الجهاز ده. جرّب صورة أصغر أو ابعتهالنا على واتساب.' };
    };
    async function work(file, img, ow, oh, o, sharpenMax) {
        const fixes = [];
        const k = P.scaleFor(ow, oh, o), tw = Math.max(1, Math.round(ow * k)), th = Math.max(1, Math.round(oh * k));
        if (k > 1.05) fixes.push('upscale'); else if (k < 0.999) fixes.push('downscale');
        await tick();
        const alpha = !!o.keepAlpha && /png|webp|gif/.test(file.type || '');
        let c;
        if (k > 1.001) c = resize(img, ow, oh, tw, th, !alpha);
        else { c = mk(tw, th); const x = ctx2d(c); x.imageSmoothingQuality = 'high'; if (!alpha) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height); }
        let tone = null;
        try {
            const doSharp = o.sharpen && c.width * c.height <= sharpenMax;
            if (o.tone || doSharp) {
                await tick();
                const ctx = c.getContext('2d', { willReadFrequently: true });
                const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
                if (o.tone) {
                    tone = P.toneLut(P.histogram(d, Math.max(1, Math.floor(c.width * c.height / 400000))));
                    if (tone) { P.applyLut(d, tone.lut); fixes.push(tone.dark ? 'brighten' : tone.bright ? 'darken' : 'contrast'); }
                }
                if (doSharp) { await tick(); P.sharpen(d, c.width, c.height, k > 1.3 ? 0.7 : 0.35, k > 1.3 ? 3 : 6); fixes.push('sharpen'); }
                ctx.putImageData(id, 0, 0);
            }
        } catch (e) { /* لو الجهاز مقدرش، بنكمل بالصورة من غير تحسين */ }
        const type = alpha ? 'image/png' : 'image/jpeg';
        const blob = await toBlob(c, type, 0.93);
        const w = c.width, h = c.height;
        free(c);
        if (!blob) return null;
        const base = String(file.name || 'photo').replace(/\.[^.]+$/, '').slice(0, 60);
        let out;
        try { out = new File([blob], `${base}-fk.${alpha ? 'png' : 'jpg'}`, { type }); } catch (e) { out = blob; out.name = `${base}-fk.${alpha ? 'png' : 'jpg'}`; }
        return { file: out, original: file, w, h, origW: ow, origH: oh, upscale: Math.round(k * 10) / 10, fixes, tone };
    }

    // سطر صغير للعميل بيقول عملنا إيه في صورته
    P.noteHTML = r => {
        if (!r || !r.fixes || !r.fixes.length) return '';
        const t = [];
        if (r.fixes.includes('upscale')) t.push(`كبّرناها ×${r.upscale}`);
        if (r.fixes.includes('brighten')) t.push('نوّرناها');
        if (r.fixes.includes('darken')) t.push('هدّينا الإضاءة');
        if (r.fixes.includes('contrast')) t.push('ظبطنا الألوان');
        if (r.fixes.includes('sharpen')) t.push('وضّحنا التفاصيل');
        if (!t.length) return '';
        const soft = r.upscale >= 2.5 ? ' الصورة كانت صغيرة، فممكن تطلع ناعمة شوية في الطباعة. لو عندك نسخة أكبر ابعتها.' : '';
        return `<span class="rule-note" style="display:block;margin-top:4px"><i class="fa-solid fa-wand-magic-sparkles"></i> حسّنّا صورتك تلقائي: ${t.join('، ')}.${soft}</span>`;
    };
    // للطلب: الأصل كان كام وعملنا إيه
    P.orderNote = r => (r && r.fixes && r.fixes.length && (r.origW !== r.w || r.fixes.some(f => f !== 'downscale'))
        ? `الأصل ${r.origW}×${r.origH}، اتحسنت تلقائي${r.fixes.includes('upscale') ? ` واتكبرت ×${r.upscale}` : ''} (${r.w}×${r.h})` : '');

    if (typeof module !== 'undefined' && module.exports) module.exports = P;
    else root.FK_PHOTO = P;
})(typeof window !== 'undefined' ? window : globalThis);
