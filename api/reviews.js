// آراء صفحة «فكرة خشبه» على خرايط جوجل للرئيسية.
//
// من غير مفتاح: بيرجّع النسخة المحفوظة في assets/js/proof.js (source: 'snapshot').
// مع مفتاح جوجل: بيجيب التقييم والعدد وآخر الآراء من Places API (New) ويتكاش يوم على Vercel،
// يعني حوالي 30 طلب لجوجل في الشهر (جوه الحد المجاني).
//
// متغيرات البيئة في Vercel (Settings > Environment Variables):
//   GOOGLE_PLACES_API_KEY — مفتاح من Google Cloud Console مفعّل عليه «Places API (New)»
//   GOOGLE_PLACE_ID       — اختياري: معرّف المكان (ChIJ…). من غيره بندوّر على «فكرة خشبه» حوالين الورشة.
const P = require('../assets/js/proof.js');

const FIELDS = 'id,displayName,rating,userRatingCount,reviews,googleMapsUri,googleMapsLinks';
const HOME = { latitude: 30.0081262, longitude: 31.1725439 }; // مكان الورشة على الخريطة

const send = (res, status, obj, cache) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(obj));
};

async function fetchPlace(key, placeId, fetchFn) {
    const f = fetchFn || fetch;
    if (placeId) {
        const r = await f(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=ar&regionCode=EG`, {
            headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS }
        });
        if (!r.ok) throw new Error('places ' + r.status);
        return r.json();
    }
    const r = await f('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS.split(',').map(x => 'places.' + x).join(',') },
        body: JSON.stringify({ textQuery: 'فكرة خشبه', languageCode: 'ar', regionCode: 'EG', pageSize: 5, locationBias: { circle: { center: HOME, radius: 800 } } })
    });
    if (!r.ok) throw new Error('places ' + r.status);
    const j = await r.json();
    const list = Array.isArray(j.places) ? j.places : [];
    // لازم يكون هو المكان بتاعنا بالاسم، مش أي محل جنبه
    return list.find(p => /فكر[ةه]\s*خشب/.test(String(p.displayName && p.displayName.text || ''))) || null;
}

async function handler(req, res, fetchFn) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' }, 'no-store');
    const key = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
    const snapshot = P.REVIEWS;
    if (!key) return send(res, 200, snapshot, 'public, max-age=300, s-maxage=3600');
    try {
        const place = await fetchPlace(key, (process.env.GOOGLE_PLACE_ID || '').trim(), fetchFn);
        const data = P.fromPlaces(place);
        if (!data || !data.rating) throw new Error('no place');
        return send(res, 200, data, 'public, max-age=600, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=604800');
    } catch (e) {
        console.error('reviews', e && e.message);
        return send(res, 200, snapshot, 'public, max-age=300, s-maxage=1800');
    }
}

module.exports = (req, res) => handler(req, res);
module.exports.handler = handler;
