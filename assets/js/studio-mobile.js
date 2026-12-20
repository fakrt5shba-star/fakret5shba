// وضع المحرر على الموبايل لكل الاستوديوهات: المعاينة ثابتة فوق، والأقسام في عمود أيقونات على الجنب
// (زي الفوتوشوب)، وكل مرة يظهر قسم واحد، والألوان مثبتة فوق. الشكل في studio-mobile.css.
// كل صفحة بتحمّل السكريبت ده بسطر واحد. لو الصفحة فيها حاجة مختلفة:
//   data-sm-canvas  على الجزء اللي يفضل ثابت فوق (لو مش المعاينة كلها)
//   data-sm-label / data-sm-icon  على .panel-section عشان اسم وأيقونة الزرار
//   data-sm-pin  على القسم اللي يفضل ظاهر فوق على طول (الألوان)، data-sm-pin="no" يلغيه
//   data-sm-first  على القسم اللي يفتح أول ما الصفحة تتحمّل (لو مش أول قسم)
//   data-sm-skip  على قسم متاح في مكان تاني على المعاينة، فبيتشال من الأدوات الجانبية في وضع المحرر
//   data-sm-join  على قسم من غير عنوان عشان يتضم للقسم اللي قبله
//   data-sm-move="#id"  على حاجة تحت المعاينة تتنقل جوه قسم (بعد عنوانه) في وضع المحرر، وترجع مكانها بعده
(function () {
    'use strict';
    const MQ = window.matchMedia('(max-width: 760px)');
    const html = document.documentElement;
    let built = false, studio, stage, canvas, tools, panel, rail, groups = [], active = 0, ro;

    const clean = t => String(t || '').replace(/\s+/g, ' ').replace(/^[\s\d٠-٩.\-–·:]+/, '').trim();
    function labelOf(sec) {
        if (sec.dataset.smLabel) return sec.dataset.smLabel;
        const h = sec.querySelector('h2, h3');
        if (!h) return '';
        const c = h.cloneNode(true);
        c.querySelectorAll('small, .step-n, .muted').forEach(n => n.remove());
        let t = clean(c.textContent).replace(/^(اختار|اختر|ارفع)\s+/, '');
        const w = t.split(' ');
        if (t.length > 12) t = w.slice(0, w[1] && (w[0] + ' ' + w[1]).length <= 13 ? 2 : 1).join(' ');
        return t;
    }
    function iconOf(sec) {
        if (sec.dataset.smIcon) return sec.dataset.smIcon;
        const i = sec.querySelector('h2 i[class*="fa-"], h3 i[class*="fa-"]');
        return i ? i.className.replace(/\b(me|ms)-\d\b/g, '') : 'fa-solid fa-sliders';
    }
    // القسم ده ألوان؟ (عنوانه فيه أيقونة الباليتة، أو جواه اختيار لون واحد بس)
    function isColorSec(sec) {
        if (sec.dataset.smPin === 'no') return false;
        if (sec.dataset.smPin != null) return true;
        const groupsIn = sec.querySelectorAll('[role="radiogroup"]');
        const colorGroups = [...groupsIn].filter(g => /لون/.test(g.getAttribute('aria-label') || ''));
        return !!sec.querySelector('h2 .fa-palette') && colorGroups.length === 1 && groupsIn.length === 1 && !sec.querySelector('select, input[type="text"], textarea, input[type="file"]');
    }

    function build() {
        studio = document.querySelector('.container.studio, .studio');
        if (!studio) return false;
        stage = studio.querySelector('.studio-stage');
        panel = studio.querySelector('.panel');
        if (!stage || !panel) return false;
        tools = panel.parentElement;
        canvas = studio.querySelector('[data-sm-canvas]') || stage;
        const secs = [...panel.children].filter(n => n.classList.contains('panel-section'));
        if (secs.length < 2) return false;

        groups = [];
        let pending = [];   // أقسام من غير عنوان في الأول: بتنضم لأول قسم بعدها
        secs.forEach(sec => {
            if (sec.hasAttribute('data-sm-skip')) { sec.classList.add('sm-skip'); return; }
            if (isColorSec(sec)) { sec.classList.add('sm-pin'); return; }
            const label = labelOf(sec);
            if (!label || sec.hasAttribute('data-sm-join')) {
                if (groups.length) groups[groups.length - 1].secs.push(sec); else pending.push(sec);
                return;
            }
            groups.push({ label, icon: iconOf(sec), secs: pending.concat(sec) }); pending = [];
        });
        if (pending.length && groups.length) groups[groups.length - 1].secs.push(...pending);
        if (groups.length < 2) { secs.forEach(s => s.classList.remove('sm-pin')); return false; }

        rail = document.createElement('div');
        rail.className = 'sm-rail';
        rail.setAttribute('role', 'tablist');
        rail.setAttribute('aria-label', 'أدوات التصميم');
        rail.setAttribute('aria-orientation', 'vertical');
        groups.forEach((g, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'sm-tab'; b.setAttribute('role', 'tab');
            b.id = 'smTab' + i;
            b.innerHTML = `<i class="${g.icon}" aria-hidden="true"></i><span></span>`;
            b.querySelector('span').textContent = g.label;
            b.addEventListener('click', () => select(i, true));
            b.addEventListener('keydown', e => {
                const k = e.key, n = groups.length;
                const to = k === 'ArrowDown' ? (i + 1) % n : k === 'ArrowUp' ? (i - 1 + n) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
                if (to < 0) return; e.preventDefault(); select(to, true); rail.children[to].focus();
            });
            g.btn = b; rail.appendChild(b);
        });
        const first = groups.findIndex(g => g.secs.some(s => s.hasAttribute('data-sm-first')));
        if (first > 0) active = first;
        tools.insertBefore(rail, panel);
        syncTabs();
        if (window.MutationObserver) new MutationObserver(syncTabs).observe(panel, { attributes: true, attributeFilter: ['hidden'], subtree: true });
        tools.classList.add('sm-tools');
        canvas.classList.add('sm-canvas');
        built = true;
        return true;
    }

    // الزرار بيختفي لو كل أقسامه مستخبية (زي الإضاءة لما متكونش متاحة)
    const shown = g => g.secs.some(s => !s.hidden);
    function syncTabs() {
        groups.forEach(g => { g.btn.hidden = !shown(g); });
        if (!shown(groups[active])) { const k = groups.findIndex(shown); if (k >= 0) select(k, false); }
    }
    function select(i, user) {
        active = Math.max(0, Math.min(groups.length - 1, i));
        groups.forEach((g, k) => {
            const on = k === active;
            g.btn.setAttribute('aria-selected', on ? 'true' : 'false');
            g.btn.tabIndex = on ? 0 : -1;
            g.secs.forEach(s => s.classList.toggle('sm-hide', !on));
        });
        if (!user) return;
        // لو اللوحة طالعة لفوق ورا المعاينة، رجّعها تحت المعاينة على طول
        const top = panel.getBoundingClientRect().top, limit = canvasBottom() + 4;
        if (top < limit - 2) window.scrollBy({ top: top - limit, behavior: 'smooth' });
    }
    function headerH() { return parseFloat(getComputedStyle(html).getPropertyValue('--header-h')) || 68; }
    function canvasBottom() { return headerH() + (canvas ? canvas.offsetHeight : 0); }
    function measure() { if (canvas) html.style.setProperty('--sm-stage-h', canvas.offsetHeight + 'px'); }

    function on() {
        if (!built && !build()) return;
        html.classList.add('sm-on');
        moveIn();
        select(active, false);
        measure();
        if (window.ResizeObserver && !ro) { ro = new ResizeObserver(measure); ro.observe(canvas); }
    }
    function off() {
        html.classList.remove('sm-on', 'sm-in-studio');
        moveOut();
        if (built) groups.forEach(g => g.secs.forEach(s => s.classList.remove('sm-hide')));
    }
    // حاجات بتتنقل جوه قسم في وضع المحرر وترجع مكانها بعده
    const moved = [];
    function moveIn() {
        document.querySelectorAll('[data-sm-move]').forEach(el => {
            const to = document.querySelector(el.dataset.smMove);
            if (!to || to.contains(el)) return;
            const mark = document.createComment('sm-move');
            el.parentNode.insertBefore(mark, el);
            const h = to.querySelector('h2, h3');
            to.insertBefore(el, h ? h.nextSibling : to.firstChild);
            el.classList.add('sm-moved');
            moved.push([el, mark]);
        });
    }
    function moveOut() {
        while (moved.length) { const [el, mark] = moved.pop(); mark.parentNode.insertBefore(el, mark); mark.remove(); el.classList.remove('sm-moved'); }
    }
    function apply() { MQ.matches ? on() : off(); }

    // الأزرار العايمة بتستخبى وانت جوه الاستوديو بس
    function watchStudio() {
        studio = studio || document.querySelector('.container.studio, .studio');
        if (!studio || !window.IntersectionObserver) return;
        const io = new IntersectionObserver(es => es.forEach(e => html.classList.toggle('sm-in-studio', e.isIntersecting && e.intersectionRatio > 0.15)), { threshold: [0, 0.15, 0.5] });
        io.observe(studio);
    }

    function init() {
        // بنستنى الصفحة تبني اختياراتها الأول
        setTimeout(() => {
            apply();
            watchStudio();
            if (MQ.addEventListener) MQ.addEventListener('change', apply); else if (MQ.addListener) MQ.addListener(apply);
        }, 0);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    window.FK_STUDIO_MOBILE = { select: i => select(i, true) };
})();
