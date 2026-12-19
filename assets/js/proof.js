// عداد زيارات الموقع + آراء العملاء من صفحة فكرة خشبه على خرايط جوجل
//
// الزيارات: كل متصفح بيتحسب مرة واحدة في كل زيارة (جلسة) على الموقع الحقيقي بس (مش نسخ التجربة)،
// والعدد محفوظ في Firebase في stats/visits. القاعدة في database.rules.json بتسمح بزيادة 1 بس،
// يعني محدش يقدر يكتب رقم من عنده. العد بدأ من يوم تفعيل القاعدة (VISITS_SINCE).
// لو القاعدة لسه متنشرتش في Firebase، العداد بيستخبى لوحده ومفيش حاجة بتبوظ.
//
// الآراء: نسخة من الآراء اللي ظاهرة للناس على صفحة جوجل (REVIEWS) زي ما هي بالظبط،
// ولو اتحط مفتاح GOOGLE_PLACES_API_KEY في Vercel، /api/reviews بيجيب الآراء والتقييم الجديدين من جوجل كل يوم.
(function (root) {
    'use strict';

    const MAPS_URL = 'https://www.google.com/maps?cid=2075125352633000389';
    const VISITS_SINCE = 'ديسمبر 2026';
    // رقم زيارات صغير بيقلل الثقة، فالعدد بيستخبى لحد ما يوصل للرقم ده (العد نفسه شغال على طول)
    const VISITS_MIN_SHOW = 1000;
    const shouldShowVisits = n => typeof n === 'number' && n >= VISITS_MIN_SHOW;
    const MIN_STARS = 4; // بنعرض آراء 4 و5 نجوم بس، والتقييم الكلي والعدد بيتعرضوا زي ما هما على جوجل

    // اتنقلت من صفحة «فكرة خشبه» على خرايط جوجل يوم 13 ديسمبر 2026 (اللي ظاهر للزوار من غير تسجيل دخول).
    // date تقريبي من «قبل أسبوع / قبل شهر» اللي جوجل كاتبه، وبيستخدم في الترتيب والوقت النسبي بس.
    const REVIEWS = {
        source: 'snapshot',
        updated: '2026-12-13',
        rating: 4.7,
        count: 28,
        url: MAPS_URL,
        writeUrl: 'https://www.google.com/maps?cid=2075125352633000389',
        items: [
            { name: 'Bahaa Sherif', rating: 5, date: '2026-12-07', text: 'ناس محترمه ومحترفه في نفس الوقت ماشاء الله تبارك الرحمن شغلهم زي الفل وكل الناس بتسألني عملت المنيو فين من كتر ما هو جميل وبيشد انتباه الناس' },
            { name: 'Abdelrahman Elgamal', rating: 5, date: '2026-12-06', text: 'اكثر من رائع… عملت شغل مره وانبهرت بالنتيجه …. وطلبت شغل تاني بعد فتره وكالعاده كواليتي محترمه جدا وانبهرت تااااني بالنتيجه … قمه في الذوق والرقي😍😍😍 …' },
            { name: 'احمد عبدالستار', rating: 5, date: '2026-12-06', text: 'ماشاء الله عليهم ممتاز جدا وصادق بالتعامل وتسليم قبل الموعد ربنا يبارك' },
            { name: 'Taher Hamdy', rating: 5, date: '2026-12-06', text: 'رقم واحد في الدعايه وشغلوا جامد ونضيف بجد احلي درش بجد ومش اخر تعامل ان شاء الله' },
            { name: 'Ramy Attia', rating: 5, date: '2026-11-13', text: 'طلبت اوردر بعد ما شوفت الصفحة الصراحة الجودة و الطباعة فاقت كل التوقعات حاجة جميلة جدا و شغل ممتاز و معاملة ممتازة شكرا جزيلا و اكيد مش آخر تعامل و اكيد هرشحك لناس كتير' }
        ]
    };

    const BOT = /bot|crawl|spider|slurp|facebookexternalhit|Facebot|meta-externalagent|WhatsApp|Twitterbot|TelegramBot|LinkedInBot|Discordbot|Pinterest|Snapchat|HeadlessChrome|Lighthouse|PageSpeed|GTmetrix|Google-InspectionTool|AdsBot|Mediapartners|bingpreview|preview/i;
    const LIVE_HOSTS = ['fakret5shba.com', 'www.fakret5shba.com'];

    // الزيارة بتتحسب على الموقع الحقيقي بس، ومن متصفح عادي (مش بوت ولا متصفح آلي)
    function shouldCount({ host, ua, webdriver }) {
        if (!LIVE_HOSTS.includes(String(host || '').toLowerCase())) return false;
        if (webdriver) return false;
        if (!ua || BOT.test(ua)) return false;
        return true;
    }

    const fmtNum = n => Math.round(Number(n) || 0).toLocaleString('en-US');
    // عدد + كلمة «زيارة» بالعربي الصح
    function visitsLabel(n) {
        n = Math.max(0, Math.floor(Number(n) || 0));
        if (n === 1) return 'زيارة واحدة';
        if (n === 2) return 'زيارتين';
        if (n >= 3 && n <= 10) return `${n} زيارات`;
        return `${fmtNum(n)} زيارة`;
    }
    const ratingsLabel = n => {
        n = Math.max(0, Math.floor(Number(n) || 0));
        if (n === 1) return 'تقييم واحد';
        if (n === 2) return 'تقييمين';
        if (n >= 3 && n <= 10) return `${n} تقييمات`;
        return `${fmtNum(n)} تقييم`;
    };

    // «من أسبوع» … من تاريخ الرأي لحد النهارده
    function ago(date, now) {
        const t = Date.parse(date);
        if (!t) return '';
        const days = Math.max(0, Math.floor(((now || Date.now()) - t) / 864e5));
        if (days < 1) return 'النهارده';
        if (days === 1) return 'من يوم';
        if (days === 2) return 'من يومين';
        if (days < 7) return `من ${days} أيام`;
        if (days < 14) return 'من أسبوع';
        if (days < 21) return 'من أسبوعين';
        if (days < 30) return 'من 3 أسابيع';
        const months = Math.floor(days / 30);
        if (months === 1) return 'من شهر';
        if (months === 2) return 'من شهرين';
        if (months < 11) return `من ${months} شهور`;
        const years = Math.floor(days / 365);
        if (years <= 1) return 'من سنة';
        if (years === 2) return 'من سنتين';
        return `من ${years} سنين`;
    }

    // رد Places API (New) من جوجل → نفس شكل REVIEWS. بنستخدم النص الأصلي (من غير ترجمة جوجل).
    function fromPlaces(place) {
        if (!place || typeof place !== 'object') return null;
        const items = (Array.isArray(place.reviews) ? place.reviews : []).map(r => ({
            name: String((r.authorAttribution && r.authorAttribution.displayName) || '').trim(),
            rating: Number(r.rating) || 0,
            date: String(r.publishTime || '').slice(0, 10),
            text: String((r.originalText && r.originalText.text) || (r.text && r.text.text) || '').trim(),
            url: (r.googleMapsUri && /^https:\/\//.test(r.googleMapsUri)) ? r.googleMapsUri : ''
        })).filter(r => r.name && r.text);
        const links = place.googleMapsLinks || {};
        const https = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
        return {
            source: 'google',
            updated: new Date().toISOString().slice(0, 10),
            rating: Number(place.rating) || 0,
            count: Number(place.userRatingCount) || 0,
            url: https(links.reviewsUri) || https(place.googleMapsUri) || MAPS_URL,
            writeUrl: https(links.writeAReviewUri),
            items
        };
    }

    // الجديد من جوجل الأول، وبعده اللي في النسخة المحفوظة ومش موجود فيه (بالاسم)، من غير تكرار
    function merge(fresh, snap) {
        snap = snap || REVIEWS;
        if (!fresh || !fresh.rating) return snap;
        const seen = new Set(fresh.items.map(r => r.name));
        return Object.assign({}, fresh, { items: fresh.items.concat(snap.items.filter(r => !seen.has(r.name))) });
    }

    // اللي بيتعرض: 4 و5 نجوم، الأحدث الأول
    function pick(data, max) {
        return (data.items || []).filter(r => r.rating >= MIN_STARS && r.text)
            .slice().sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
            .slice(0, max || 8);
    }

    const API = { REVIEWS, MAPS_URL, VISITS_SINCE, VISITS_MIN_SHOW, MIN_STARS, shouldCount, shouldShowVisits, visitsLabel, ratingsLabel, fmtNum, ago, fromPlaces, merge, pick };
    if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
    root.FK_PROOF = API;

    // ---------- المتصفح ----------
    const doc = root.document;
    if (!doc) return;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const STAR = 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z';
    const starSvg = cls => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
    // نجوم بالكسر (4.7 = 4 نجوم ونجمة مليانة 70%)
    const starsHTML = (rating, size) => `<span class="fkp-stars" style="--s:${size || 16}px" role="img" aria-label="${rating} من 5 نجوم"><span class="fkp-stars-bg">${starSvg('').repeat(5)}</span><span class="fkp-stars-fg" style="width:${Math.max(0, Math.min(100, rating / 5 * 100))}%">${starSvg('').repeat(5)}</span></span>`;
    const G_LOGO = '<svg class="fkp-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.6h7.1c4.2-3.8 6.6-9.5 6.6-16.3z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.6c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.2c-.4-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.5C3 17.1 2 20.4 2 24s1 6.9 2.5 9.9l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14.1l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>';
    const EYE = '<svg class="fkp-eye" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    const track = (name, params) => { try { if (root.FK && root.FK.track) root.FK.track(name, params); } catch (e) { /* */ } };

    function loadCss() {
        if (doc.getElementById('fkProofCss')) return;
        const l = doc.createElement('link');
        l.id = 'fkProofCss';
        l.rel = 'stylesheet';
        l.href = '/assets/css/proof.css?v=20261219b';
        doc.head.appendChild(l);
    }

    // ---------- العداد ----------
    let lastVisits = null;
    function showVisits(n) {
        lastVisits = n;
        const ok = shouldShowVisits(n);
        doc.querySelectorAll('[data-fk-visits]').forEach(el => {
            el.hidden = !ok;
            if (!ok) return;
            const label = esc(visitsLabel(n)).replace(/^([\d,]+)/, '<b dir="ltr">$1</b>');
            el.innerHTML = `${EYE}<span>${label} للموقع${el.dataset.fkVisits === 'long' ? ` من ${esc(VISITS_SINCE)}` : ''}</span>`;
            el.title = `عدد زيارات موقع فكرة خشبة من ${VISITS_SINCE}`;
        });
    }
    function placeVisitSlots() {
        const top = doc.querySelector('.site-header .topline');
        if (top && !top.querySelector('[data-fk-visits]')) {
            const s = doc.createElement('span');
            s.className = 'fkp-visits fkp-visits--top';
            s.dataset.fkVisits = 'short';
            s.hidden = true;
            top.appendChild(s);
        }
        const bottom = doc.querySelector('.site-footer .footer-bottom');
        if (bottom && !bottom.querySelector('.fkp-foot')) {
            const s = doc.createElement('span');
            s.className = 'fkp-foot';
            s.innerHTML = `<span class="fkp-visits" data-fk-visits="long" hidden></span><a class="fkp-foot-rating" href="${esc(REVIEWS.url)}" target="_blank" rel="noopener" data-fk-rating>${G_LOGO}<b dir="ltr">${REVIEWS.rating}</b>${starsHTML(REVIEWS.rating, 12)}<span>${esc(ratingsLabel(REVIEWS.count))} على جوجل</span></a>`;
            bottom.insertBefore(s, bottom.children[1] || null);
        }
        if (lastVisits != null) showVisits(lastVisits);
    }
    function startVisits() {
        let db;
        try { db = root.FK && root.FK.db && root.FK.db(); } catch (e) { db = null; }
        if (!db) return;
        const ref = db.ref('stats/visits');
        const nav = root.navigator || {};
        let ss = null;
        try { ss = root.sessionStorage; } catch (e) { ss = null; }
        const already = ss && ss.getItem('fkVisitCounted') === '1';
        if (!already && shouldCount({ host: root.location.hostname, ua: nav.userAgent, webdriver: nav.webdriver })) {
            try { ss && ss.setItem('fkVisitCounted', '1'); } catch (e) { /* */ }
            // applyLocally=false: الرقم ميظهرش غير لما السيرفر يأكد الزيادة، فمفيش رقم مؤقت يظهر ويختفي
            ref.transaction(n => (typeof n === 'number' ? n : 0) + 1, undefined, false).catch(() => { try { ss && ss.removeItem('fkVisitCounted'); } catch (e) { /* */ } });
        }
        // للتجربة بس على نسخ المعاينة (مش على الموقع الحقيقي): ?fkVisitsDemo=1234 بيعرض الشكل برقم تجريبي
        const demo = /(?:^|[?&])fkVisitsDemo=(\d+)/.exec(root.location.search || '');
        if (demo && !/(^|\.)fakret5shba\.com$/.test(root.location.hostname)) { showVisits(+demo[1]); return; }
        // الرقم بيتحدث لوحده وانت فاتح الصفحة
        ref.on('value', snap => showVisits(snap.val()), () => showVisits(null));
    }

    // ---------- الآراء ----------
    function renderReviews(data) {
        const box = doc.querySelector('[data-google-reviews]');
        if (!box) return;
        const list = pick(data, 8);
        if (!data.rating || !list.length) { box.hidden = true; return; }
        box.hidden = false;
        const now = Date.now();
        box.innerHTML = `
            <div class="wrap">
                <div class="fkp-head">
                    <div><span class="kicker"><i aria-hidden="true"></i>آراء عملائنا</span><h2 id="reviewsTitle">عملاؤنا كتبوا إيه على جوجل</h2><p>آراء حقيقية من صفحة فكرة خشبه على خرايط جوجل، زي ما أصحابها كتبوها.</p></div>
                    <a class="fkp-score" href="${esc(data.url)}" target="_blank" rel="noopener">
                        ${G_LOGO}
                        <span class="fkp-score-num" dir="ltr">${esc(data.rating.toFixed(1))}</span>
                        <span class="fkp-score-meta">${starsHTML(data.rating, 18)}<small>${esc(ratingsLabel(data.count))} على Google</small></span>
                    </a>
                </div>
                <div class="fkp-track" role="list">
                    ${list.map(r => `
                    <article class="fkp-card" role="listitem">
                        <header><span class="fkp-avatar" aria-hidden="true">${esc(Array.from(r.name)[0] || '؟')}</span><span class="fkp-who"><strong dir="auto">${esc(r.name)}</strong><small>${esc(ago(r.date, now))}</small></span>${G_LOGO}</header>
                        ${starsHTML(r.rating, 15)}
                        <p dir="auto">${esc(r.text)}</p>
                    </article>`).join('')}
                </div>
                <div class="fkp-actions">
                    <a class="action action--outline" href="${esc(data.url)}" target="_blank" rel="noopener" data-fkp="all"><span>شوف كل الآراء على جوجل</span></a>
                    ${data.writeUrl ? `<a class="action action--link" href="${esc(data.writeUrl)}" target="_blank" rel="noopener" data-fkp="write"><span>اتعاملت معانا؟ اكتب رأيك</span></a>` : ''}
                </div>
            </div>`;
        box.querySelectorAll('[data-fkp]').forEach(a => a.addEventListener('click', () => track('select_content', { content_type: 'google_reviews', item_id: a.dataset.fkp })));
        box.querySelector('.fkp-score').addEventListener('click', () => track('select_content', { content_type: 'google_reviews', item_id: 'score' }));
    }
    function updateFootRating(data) {
        doc.querySelectorAll('[data-fk-rating]').forEach(a => {
            a.href = data.url;
            a.innerHTML = `${G_LOGO}<b dir="ltr">${esc(data.rating.toFixed(1))}</b>${starsHTML(data.rating, 12)}<span>${esc(ratingsLabel(data.count))} على جوجل</span>`;
        });
    }
    function startReviews() {
        const box = doc.querySelector('[data-google-reviews]');
        if (box) renderReviews(REVIEWS);
        if (!box || !root.fetch) return;
        root.fetch('/api/reviews', { headers: { Accept: 'application/json' } })
            .then(r => (r.ok ? r.json() : null))
            .then(j => {
                if (!j || j.source !== 'google' || !j.rating) return;
                const data = merge(j, REVIEWS);
                renderReviews(data);
                updateFootRating(data);
            })
            .catch(() => { /* بتفضل النسخة المحفوظة */ });
    }

    function init() {
        loadCss();
        placeVisitSlots();
        startReviews();
        startVisits();
        // الهيدر والفوتر بيترسموا بعد التحميل في بعض الصفحات: نحط الأماكن تاني لو اتأخروا
        let tries = 0;
        const again = setInterval(() => { placeVisitSlots(); if (++tries > 10) clearInterval(again); }, 500);
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
})(typeof window !== 'undefined' ? window : globalThis);
