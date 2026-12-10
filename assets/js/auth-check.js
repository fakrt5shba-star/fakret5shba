// بيتأكد إن المتصفح بيحفظ تسجيل الدخول (لوحة الإدارة وأبلكيشن الطلبات)
// لو المتصفح مانع الموقع يحفظ بيانات، Firebase بيخرجك مع كل ريفرش — فبنقولك ده صراحة بدل ما يبان إنه عطل
(function (root) {
    const openFbDb = () => new Promise(res => {
        try {
            const r = indexedDB.open('firebaseLocalStorageDb');
            r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
            setTimeout(() => res(null), 2000);
        } catch (e) { res(null); }
    });
    const C = root.FK_AUTH_CHECK = {};
    // المتصفح يقدر يحفظ بيانات للموقع ده أصلًا؟
    C.canPersist = async () => {
        try { localStorage.setItem('__fk_probe', '1'); localStorage.removeItem('__fk_probe'); } catch (e) { return false; }
        const db = await openFbDb(); if (!db) return false; db.close(); return true;
    };
    // بعد الدخول: الجلسة اتحفظت فعلًا؟ (Firebase 8 بيحفظها في IndexedDB أو localStorage)
    C.sessionSaved = async (apiKey) => {
        const key = `firebase:authUser:${apiKey}:[DEFAULT]`;
        try { if (localStorage.getItem(key)) return true; } catch (e) { }
        const db = await openFbDb(); if (!db) return false;
        return new Promise(res => {
            try {
                if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return res(false); }
                const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').get(key);
                q.onsuccess = () => { db.close(); res(!!q.result); }; q.onerror = () => { db.close(); res(false); };
            } catch (e) { db.close(); res(false); }
        });
    };
    C.MESSAGE = 'المتصفح ده مانع الموقع يحفظ تسجيل الدخول، عشان كده بيطلب الباسورد مع كل ريفرش. ' +
        'الحل في كروم: دوس على العلامة اللي جنب العنوان فوق ← إعدادات الموقع ← خلّي "ملفات تعريف الارتباط وبيانات الموقع" مسموحة، ' +
        'وتأكد إن "امسح البيانات لما تقفل كل النوافذ" مش متعلّم عليها في إعدادات الخصوصية. أو استخدم أبلكيشن الطلبات على الموبايل.';
})(typeof window !== 'undefined' ? window : globalThis);
