/* فكرة خشبة — الشكل الفاخر: وضع غامق (أسود ودهبي، الأساسي) ووضع فاتح (عاجي ودهبي).
   الملف ده بيتحمّل في <head> قبل ما الصفحة تترسم، عشان مفيش وميض أبيض.
   الاختيار بيتحفظ على جهاز العميل (localStorage: fk-theme). */
(function () {
    var KEY = 'fk-theme';
    var root = document.documentElement;
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* وضع التصفح الخاص */ }
    var q = /[?&]theme=(dark|light)\b/.exec(location.search);
    if (q) saved = q[1];
    var theme = saved === 'light' ? 'light' : 'dark';

    function paintMeta(t) {
        var m = document.querySelector('meta[name="theme-color"]');
        if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; (document.head || root).appendChild(m); }
        m.content = t === 'light' ? '#f7f3ea' : '#0a0a0a';
    }
    function apply(t) {
        theme = t;
        root.setAttribute('data-theme', t);
        root.style.colorScheme = t;
        paintMeta(t);
        var btns = document.querySelectorAll('[data-theme-toggle]');
        for (var i = 0; i < btns.length; i++) label(btns[i]);
    }
    var SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
    var MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z"/></svg>';
    function label(b) {
        var toLight = theme !== 'light';
        b.innerHTML = toLight ? SUN : MOON;
        b.setAttribute('aria-label', toLight ? 'الوضع الفاتح' : 'الوضع الغامق');
        b.setAttribute('title', toLight ? 'الوضع الفاتح' : 'الوضع الغامق');
        b.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
    function toggle() {
        var t = theme === 'light' ? 'dark' : 'light';
        try { localStorage.setItem(KEY, t); } catch (e) { /* مش مهم */ }
        root.classList.add('theme-switching');
        apply(t);
        setTimeout(function () { root.classList.remove('theme-switching'); }, 350);
    }
    function mount() {
        var host = document.querySelector('.site-header .header-actions');
        if (!host || host.querySelector('[data-theme-toggle]')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'icon-button theme-toggle';
        b.setAttribute('data-theme-toggle', '');
        b.addEventListener('click', toggle);
        label(b);
        host.insertBefore(b, host.firstChild);
    }

    apply(theme);
    window.FKTheme = { get: function () { return theme; }, set: function (t) { if (t === 'light' || t === 'dark') { try { localStorage.setItem(KEY, t); } catch (e) {} apply(t); } }, toggle: toggle };

    // الهيدر بيتبني بالجافاسكريبت (store.js)، فبنستنى لحد ما يظهر ونحط الزرار جواه
    function watch() {
        mount();
        var header = document.getElementById('site-header') || document.body;
        if (!header || !window.MutationObserver) return;
        new MutationObserver(mount).observe(header, { childList: true, subtree: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
    else watch();
})();
