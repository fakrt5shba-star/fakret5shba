// أبلكيشن الطلبات (/m): بيفتح حتى لو النت ضعيف — بيجيب أحدث نسخة من الصفحة، ولو مفيش نت بيفتح آخر نسخة
const CACHE = 'fk-app-v2';
const SHELL = ['/m', '/assets/js/app.js', '/assets/js/orders.js', '/assets/js/config.js', '/assets/js/auth-check.js', '/assets/img/brand/logo-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => { })); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== location.origin) return;
    const isShell = (e.request.mode === 'navigate' && url.pathname === '/m') || SHELL.includes(url.pathname);
    if (!isShell) return;
    e.respondWith(fetch(e.request).then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url.pathname === '/m' ? '/m' : e.request, copy)); }
        return r;
    }).catch(() => caches.match(url.pathname === '/m' ? '/m' : e.request)));
});
// لما حد يدوس على إشعار طلب جديد: افتح الأبلكيشن على الطلب
self.addEventListener('notificationclick', e => {
    e.notification.close();
    const url = (e.notification.data && e.notification.data.url) || '/m';
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
        const c = list.find(w => new URL(w.url).pathname === '/m');
        if (c) { c.focus(); return c.navigate ? c.navigate(url).catch(() => { }) : null; }
        return self.clients.openWindow(url);
    }));
});
