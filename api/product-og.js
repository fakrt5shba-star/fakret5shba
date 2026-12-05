// معاينة المنتج لما الرابط يتشارك على فيسبوك/واتساب/إنستجرام/تيليجرام:
// بوتات السوشيال مش بتشغّل JavaScript، فبنرجعلها صفحة فيها صورة واسم وسعر المنتج (vercel.json بيوجّه البوتات بس هنا)
const { CFG, loadProducts, productImages, parsePrice, isHttps } = require('./_shared');

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = s => String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();

module.exports = async (req, res) => {
    const id = String(req.query.id || '');
    const design = String(req.query.design || '');
    const canonical = `${CFG.siteUrl}/product?id=${encodeURIComponent(id)}`;
    let pageUrl = canonical;
    let title = 'فكرة خشبة | لوحات نيون وأكريليك ولايت بوكس', desc = 'لوحات نيون وأكريليك ولايت بوكس وديكورات حسب الطلب.', image = `${CFG.siteUrl}/assets/img/og-home.jpg`, priceTags = '';
    try {
        const p = (await loadProducts()).find(x => String(x.id) === id);
        if (p) {
            const bySize = p.priceBySize === true;
            const price = bySize ? { kind: 'quote' } : parsePrice(p.price, p.discount);
            const unit = String(p.priceUnit || '').trim();
            let priceText = bySize ? 'السعر حسب المقاس' : 'اطلب عرض سعر';
            if (price.kind === 'fixed') priceText = `${price.final.toLocaleString('en-US')} ج.م`;
            if (price.kind === 'range') priceText = `يبدأ من ${Math.min(...price.options).toLocaleString('en-US')} ج.م`;
            if (unit && price.kind !== 'quote') priceText += ` / ${unit}`;
            const images = productImages(p);
            const designImage = design && images.find(src => CFG.marketDesignKey(src) === design);
            const caption = designImage && Object.values(p.imageCaptions || {}).find(caption => caption?.src === designImage);
            if (designImage) pageUrl += '&design=' + encodeURIComponent(design);
            title = `${clean(caption?.title || p.name)} — ${priceText} | فكرة خشبة`;
            desc = clean(caption?.description || p.desc || p.description || String(p.material || '').replace(/[\r\n]+/g, '، ')).slice(0, 200) || desc;
            const first = designImage || images.find(src => CFG.marketDesignKey(src)) || images[0];
            if (first) image = isHttps(first) ? CFG.productPhoto(first) : `${CFG.siteUrl}/api/product-image?id=${encodeURIComponent(id)}&n=0`;
            if (price.kind === 'fixed' && !unit) priceTags = `<meta property="product:price:amount" content="${price.final}"><meta property="product:price:currency" content="EGP">`;
        }
    } catch (e) { /* بنرجع المعاينة العامة */ }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    res.status(200).send(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="فكرة خشبة"><meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:url" content="${esc(pageUrl)}">${priceTags}
<meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=${esc(pageUrl)}">
</head><body><a href="${esc(pageUrl)}">${esc(title)}</a></body></html>`);
};
