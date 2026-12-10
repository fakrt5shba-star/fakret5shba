// المنتجات للموقع من كاش Vercel بدل ما كل زائر يفتح اتصال بقاعدة البيانات
// الخطة المجانية في Firebase بتقبل 100 اتصال في نفس الوقت بس، فكده الزوار مش بيستهلكوا اتصالات
// (الاتصال بيتفتح لحظة الطلب بس). التعديل من لوحة الإدارة بيظهر في الموقع خلال دقيقة.
const { CFG } = require('./_shared.js');

module.exports = async (req, res) => {
    try {
        const r = await fetch(`${CFG.firebase.databaseURL}/storeData.json`);
        if (!r.ok) throw new Error('firebase ' + r.status);
        const body = await r.text();
        JSON.parse(body); // نتأكد إنه JSON سليم قبل ما يتخزن في الكاش
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        // دقيقة في الكاش، ولو Firebase وقع أو اتقفل الكاش القديم بيفضل شغال لحد يوم
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400, stale-if-error=86400');
        res.end(body);
    } catch (e) {
        res.statusCode = 502;
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end('{"error":"unavailable"}');
    }
};
