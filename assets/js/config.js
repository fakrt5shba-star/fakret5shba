// إعدادات الموقع في مكان واحد — لما ننقل Firebase نغيّر firebase بس
// الملف ده بيشتغل في المتصفح (window.FK_CONFIG) وفي دوال Vercel (require)
(function (root) {
    const studioPhotos = new Set([
        '1781871087017-0.jpg', '1781887973111-0.jpg', '1782048641943-0.jpg', '1782224559851-0.jpg',
        '1782226118675-0.jpg', '1782232265328-0.jpg', '1782662905556-0.jpg', '1782732696015-0.jpg', '1782735828998-0.jpg',
        'market-20261205/b3-04-1.webp', 'market-20261205/b3-08-1.webp', 'market-20261205/b3-22-1.webp'
    ]);
    const CFG = {
        siteUrl: 'https://fakret5shba.com',
        productPhoto(src) {
            const directory = this.siteUrl + '/media/products/';
            const key = typeof src === 'string' && src.startsWith(directory) ? src.slice(directory.length) : '';
            return studioPhotos.has(key) ? `${directory}studio-v1/${key.replace(/\.[^.]+$/, '.webp')}` : src;
        },
        // صور فيها علامات تجارية لشركات تانية (أبل/آيفون/إيربودز) — متتعرضش في أي مكان في الموقع ولا في كتالوج فيسبوك
        blockedImages: ['market-20261127/2-01-earbuds-wall-lightbox.jpg', 'market-20261127/2-06-smartphone-floor-display.jpg', '1795237750371-0.jpg', '1795237750371-1.jpg', '1795237751371-0.jpg'],
        isBlockedImage(src) { return typeof src === 'string' && this.blockedImages.some(k => src.endsWith('/media/products/' + k)); },
        marketDesignKey(src) {
            const directory = this.siteUrl + '/media/products/market-20261127/';
            if (typeof src !== 'string' || !src.startsWith(directory)) return '';
            return src.slice(directory.length).match(/^([12]-\d{2}-[a-z0-9-]+)\.jpg$/)?.[1] || '';
        },
        // مشروع fekra-store على حساب صاحب المتجر (قاعدة البيانات في بلجيكا europe-west1)
        firebase: {
            apiKey: "AIzaSyC8dRXkbwqXO1rTZpnv9aNccGlfc9QQ2QM",
            authDomain: "fekra-store-1d289.firebaseapp.com",
            databaseURL: "https://fekra-store-1d289-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "fekra-store-1d289",
            storageBucket: "fekra-store-1d289.firebasestorage.app",
            messagingSenderId: "917571201181",
            appId: "1:917571201181:web:846a8c483c142b0473cc74"
        },
        // رقم المبيعات المستخدم في زر "اعمل تصميمك" وأسعار "تواصل للسعر" في قاعدة البيانات
        whatsappSales: '201094324500',
        phoneSalesDisplay: '0109 432 4500',
        // الرقم الموجود في فوتر الموقع الحالي
        whatsappSupport: '201069222150',
        // إعدادات الطلبات — غيّر القيم هنا وكل الموقع ولوحة الإدارة بيتظبطوا
        orders: {
            // نسبة العربون من الإجمالي (مثلًا 70). صفر = العربون بيتحدد في مكالمة التأكيد
            depositPercent: 70,
            // طرق دفع العربون اللي بتظهر للعميل في صفحة تتبع الطلب ورسائل واتساب
            // مثال: [{ label: 'إنستاباي', value: 'name@instapay' }, { label: 'فودافون كاش', value: '010xxxxxxxx' }]
            depositMethods: [{ label: 'فودافون كاش', value: '01094324500' }, { label: 'إنستاباي', value: '01094324500' }],
            // مصاريف الشحن: null = بتتحدد في مكالمة التأكيد · رقم = سعر واحد لكل المحافظات
            // أو حسب المحافظة: { 'القاهرة': 60, 'الجيزة': 60, 'الإسكندرية': 80 } (المحافظة اللي مش موجودة = بتتحدد في المكالمة)
            shippingFees: null,
            // مدة التنفيذ اللي بتظهر للعميل، مثلًا '5 إلى 7 أيام عمل'. فاضي = مبتظهرش
            productionTime: '5 إلى 7 أيام',
            // تنفيذ VIP مستعجل: اختيار للعميل من غير سعر تلقائي — السعر بيتحدد حسب كمية الشغل
            vip: { label: 'تنفيذ VIP مستعجل (يومين لـ ٣ أيام)', note: 'سعر الـ VIP بيتحدد حسب كمية الشغل وهنبلغك بيه قبل التنفيذ' }
        },
        // استوديو لوحة Open / Closed (/index2) — للقطعة الواحدة
        // litPrice: المضيئة · unlitPrice: من غير إضاءة · designDiscount: خصم اللي بيصمم بنفسه
        // discountUntil: الخصم بيقف لوحده في الميعاد ده (توقيت القاهرة). فاضي = الخصم شغال على طول
        studio: { litPrice: 1250, unlitPrice: 750, designDiscount: 150, discountUntil: '2027-01-11T00:00:00+02:00' },
        // رقم بيكسل ميتا (Meta Pixel ID) من Events Manager — أرقام بس، مثلًا '123456789012345'
        // فاضي = البيكسل مش شغال ومفيش أي كود لميتا بيتحمل في الموقع
        metaPixelId: '794319625251424',
        // مفتاح الموقع (Site key) بتاع reCAPTCHA v3 لحماية App Check — المفتاح ده عام عادي، أما المفتاح السري بيتحط في Firebase بس
        // فاضي = الحماية مش شغالة. وطول ما App Check مش "Enforced" في Firebase، العملاء مبيتقفلش عليهم حاجة
        appCheckSiteKey: '',
        // بيشغّل App Check مرة واحدة قبل أي قراءة أو كتابة في قاعدة البيانات
        startAppCheck() {
            try {
                if (this._appCheckOn || !this.appCheckSiteKey || typeof firebase === 'undefined' || typeof firebase.appCheck !== 'function') return false;
                firebase.appCheck().activate(this.appCheckSiteKey, true);
                this._appCheckOn = true;
                return true;
            } catch (e) { console.warn('app check off', e && e.message); return false; }
        },
        socials: {
            facebook: 'https://www.facebook.com/fkrt.khshbh',
            instagram: 'https://www.instagram.com/fakrt5shba',
            tiktok: 'https://www.tiktok.com/@fkret.khshba'
        }
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = CFG;
    else root.FK_CONFIG = CFG;
})(typeof window !== 'undefined' ? window : globalThis);
