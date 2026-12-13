// /sitemap-products.xml — خريطة صفحات المنتجات لجوجل، بتتولّد من قاعدة البيانات (مع كاش ساعة)
// صفحات الموقع الثابتة في sitemap.xml، والاتنين متسجلين في robots.txt
const { CFG, loadProducts } = require('./_shared');

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

function sitemapXml(products) {
    const seen = new Set();
    const urls = [];
    for (const p of products) {
        const id = p && p.id != null ? String(p.id).trim() : '';
        if (!id || seen.has(id) || !String(p.name || '').trim()) continue;
        seen.add(id);
        urls.push(`  <url><loc>${esc(`${CFG.siteUrl}/product?id=${encodeURIComponent(id)}`)}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`);
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

module.exports = async (req, res) => {
    let products = [];
    try { products = await loadProducts(); } catch (e) { /* خريطة فاضية أحسن من خطأ */ }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(sitemapXml(products));
};
module.exports.sitemapXml = sitemapXml;
