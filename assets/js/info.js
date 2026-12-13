// صندوق "اعرف الخامة" اللي بيظهر في كل استوديو تحت زرار الواتساب:
// سطر واضح إن السعر من غير الشحن والتوريد والتركيب، وشرح الخامات ومميزاتها وليه سعرها كده.
// الاستخدام: <script src="/assets/js/info.js" data-info="acrylic,uv" defer></script>
// الكلام كله من كلام صاحب الشغل أو حقايق عامة عن الخامة. مفيش ضمانات ولا مدد اتكتبت من عندنا.
(function (root) {
    const I = {};
    I.EXCL = 'السعر من غير الشحن والتوريد والتركيب';

    I.TOPICS = {
        acrylic: {
            icon: 'fa-layer-group', title: 'أكريليك درجة أولى',
            points: [
                'كل شغلنا بأكريليك درجة أولى: لوح ناشف ولامع ولونه متساوي من كل حتة.',
                'التخانة بتفرق: كل ما تزيد، القطعة بتبقى أتقل وشكلها البارز (3D) يبان أوضح. الخفيف للوح الصغيرة، والتخين للحروف واللوجوهات اللي عايزها بارزة.',
                'الأكريليك مش بيصدّي ولا بيتأثر بالماية، وبيتنضّف بقماشة مبلولة.',
                'بنقص الأكريليك بالليزر، فالحواف بتطلع ناعمة ومظبوطة على التصميم.'
            ]
        },
        uv: {
            icon: 'fa-print', title: 'طباعة UV',
            points: [
                'بنطبع بأحبار UV بتنشف في نفس اللحظة تحت ضوء الـ UV، فالطباعة بتبقى على الخامة نفسها، مش استيكر ممكن يتقشر أو يطلع فيه فقاقيع.',
                'الألوان بتطلع حادة وواضحة، والطباعة بتستحمل الخدش والماية أكتر من الطباعة العادية.',
                'علشان كده سعرها أعلى من الاستيكر: إنت بتدفع في طباعة بتعيش مع القطعة.'
            ]
        },
        fabric: {
            icon: 'fa-scroll', title: 'القماش (التكستايل / الفابريك)',
            points: [
                'القماش بيتشد على فريم ألومنيوم، فشكله مفرود وناعم من غير كسرات ولا مسامير باينة.',
                'الطباعة مطفية ومش بتلمع، فالتصميم بيتقري كويس من أي زاوية وتحت أي نور.',
                'ولو القطعة منوّرة (زي الستاند)، النور بيعدّي من القماش بالتساوي، فالتصميم كله بينوّر من غير بقع.',
                'تقدر تغيّر التصميم بعدين: تطلب طباعة قماش جديدة بس وتركّبها على نفس الفريم.',
                'القماش خفيف وبيتطوي، فشحنه وتركيبه أسهل.'
            ],
            why: 'ليه سعره أعلى من البانر؟ لأن القماش والطباعة والفريم الألومنيوم كلهم خامات أعلى، والقطعة بتفضل معاك وتغيّر تصميمها وقت ما تحب من غير ما تغيّر الفريم.'
        },
        backlight: {
            icon: 'fa-lightbulb', title: 'طباعة الباك لايت',
            points: [
                'خامة طباعة معمولة مخصوص للايت بوكس: النور بيعدّي منها من ورا بالتساوي، فالصورة بتنوّر وألوانها تبان قوية.',
                'شكلها حلو منوّرة بالليل ومطفية بالنهار.',
                'تقدر تغيّر الطباعة وقت ما تحب من غير ما تغيّر البرواز.'
            ]
        },
        printonly: {
            icon: 'fa-image', title: 'الطباعة لوحدها',
            points: [
                'لو عندك برواز أو فريم وعايز تغيّر التصميم بس، تقدر تطلب الطباعة لوحدها بأي مقاس.',
                'طباعة القماش (الفابريك / التكستايل): 650 ج.م للمتر المربع.',
                'طباعة الباك لايت (للبراويز المنوّرة): 450 ج.م للمتر المربع.'
            ],
            link: { href: '/print', label: 'اطلب الطباعة لوحدها' }
        }
    };

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    I.keys = str => String(str || '').split(',').map(s => s.trim()).filter(k => I.TOPICS[k]);

    I.html = keys => {
        const list = I.keys(Array.isArray(keys) ? keys.join(',') : keys);
        const sections = list.map(k => {
            const t = I.TOPICS[k];
            return `<section class="fk-info-sec"><h3><i class="fa-solid ${t.icon}" aria-hidden="true"></i> ${esc(t.title)}</h3>
                <ul>${t.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
                ${t.why ? `<p class="fk-info-why">${esc(t.why)}</p>` : ''}
                ${t.link ? `<a class="btn btn-ghost btn-sm" href="${t.link.href}"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> ${esc(t.link.label)}</a>` : ''}</section>`;
        }).join('');
        return `<p class="fk-excl"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> <span><b>${I.EXCL}.</b> الشحن بيتحسب حسب مكانك، والتركيب بنتفق عليه معاك لو محتاجه.</span></p>
            ${sections ? `<details class="fk-info"><summary><i class="fa-solid fa-circle-question" aria-hidden="true"></i> اعرف الخامة وليه السعر ده</summary><div class="fk-info-body">${sections}</div></details>` : ''}`;
    };


    const CSS = `.fk-info-wrap{display:grid;gap:8px;margin-top:10px}
.fk-excl{display:flex;gap:8px;align-items:flex-start;margin:0;padding:10px 12px;border-radius:10px;background:rgba(212,175,55,.10);border:1px solid rgba(212,175,55,.35);font-size:.82rem;line-height:1.7;color:var(--text,#eee)}
.fk-excl i{color:var(--gold,#D4AF37);margin-top:4px}
.fk-info{border:1px solid var(--line,#2a2a30);border-radius:10px;background:var(--card,#16161a)}
.fk-info summary{cursor:pointer;list-style:none;padding:12px 14px;font-weight:800;font-size:.9rem;display:flex;gap:8px;align-items:center}
.fk-info summary::-webkit-details-marker{display:none}
.fk-info summary::after{content:"+";margin-inline-start:auto;color:var(--gold,#D4AF37);font-size:1.1rem}
.fk-info[open] summary::after{content:"−"}
.fk-info summary i{color:var(--gold,#D4AF37)}
.fk-info-body{display:grid;gap:14px;padding:0 14px 14px}
.fk-info-sec h3{font-size:.88rem;font-weight:800;margin:0 0 6px;color:var(--gold-2,#E8C96A);display:flex;gap:6px;align-items:center}
.fk-info-sec ul{margin:0;padding-inline-start:18px;display:grid;gap:4px;font-size:.82rem;line-height:1.75;color:var(--muted,#bbb)}
.fk-info-why{margin:6px 0 0;font-size:.82rem;line-height:1.75;color:var(--text,#eee);font-weight:600}
.fk-info-sec .btn{margin-top:8px}`;
    I.injectCss = () => { if (document.getElementById('fk-info-css')) return; const st = document.createElement('style'); st.id = 'fk-info-css'; st.textContent = CSS; document.head.appendChild(st); };
    I.mount = (host, keys, where) => {
        if (!host || document.querySelector('.fk-info-wrap')) return null;
        I.injectCss();
        const box = document.createElement('div'); box.className = 'fk-info-wrap';
        box.innerHTML = I.html(keys);
        if (where === 'inside') host.appendChild(box); else host.insertAdjacentElement('afterend', box);
        const d = box.querySelector('details');
        if (d) d.addEventListener('toggle', () => { if (d.open && root.FK && FK.track) FK.track('material_info_open', { topics: String(keys) }); });
        return box;
    };

    if (typeof module !== 'undefined' && module.exports) { module.exports = I; return; }
    root.FK_INFO = I;
    const me = document.currentScript;
    const keys = me ? me.getAttribute('data-info') : '';
    const go = () => {
        const target = (me && me.getAttribute('data-after') && document.querySelector(me.getAttribute('data-after'))) || document.getElementById('studioWa');
        I.mount(target, keys);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})(typeof window !== 'undefined' ? window : globalThis);
