/* مدة التنفيذ + المستعجل (3 أيام، +20%) — للفابريك والتكستايل والحيطان.
   اللايت بوكس بياخد سطر مدة التنفيذ بس (mountNote) من غير مستعجل.
   النيون ليه نسخته في neon-studio.js. مش للوحة الإرشادية ولا الـ Open/Closed. */
(function () {
    const PCT = 20;
    const NOTE = 'التنفيذ العادي من 7 لـ 8 أيام. المستعجل 3 أيام وبيزيد 20% على السعر. الميعاد ده مش نهائي، وبيتأكد الميعاد النهائي مع المختصين.';
    const up = n => Math.round(n * (1 + PCT / 100) / 50) * 50;
    let box = null;
    const on = () => !!(box && box.checked);
    window.FK_RUSH = {
        PCT, NOTE, on,
        // p: {unit, qty, total} → نفس الشكل بالسعر بعد الزيادة لو المستعجل متعلّم
        apply(p) {
            if (!on() || !p || !p.total) return p;
            const qty = p.qty || 1, unit = up(p.unit || p.total / qty);
            return Object.assign({}, p, { unit, total: unit * qty, rush: true });
        },
        label: () => on() ? ' · شامل زيادة المستعجل 20%' : '',
        spec: () => on() ? [{ k: 'مستعجل', v: 'العميل عايزها في 3 أيام — السعر زايد 20% (محسوب في السعر)' }] : [],
        noteText: () => on() ? 'مستعجل 3 أيام (+20% محسوبة في السعر)' : '',
        LB_NOTE: 'التنفيذ العادي من 7 لـ 8 أيام. الميعاد ده مش نهائي، وبيتأكد الميعاد النهائي مع المختصين.',
        mountNote(before) {
            const p = document.createElement('p');
            p.className = 'small muted rush-note'; p.style.margin = '0';
            p.innerHTML = '<i class="fa-regular fa-clock"></i> ' + this.LB_NOTE;
            before.parentNode.insertBefore(p, before);
        },
        // بيحط الاختيار وسطر مدة التنفيذ قبل العنصر before جوه الفورم
        mount(before, onChange) {
            const wrap = document.createElement('div');
            wrap.className = 'rush-block';
            wrap.innerHTML = '<label class="check toggle-rush" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="wantRush" style="margin-top:4px"> <span>عايزها مستعجلة في 3 أيام (بيزيد 20% على السعر)</span></label>' +
                '<p class="small muted" style="margin:6px 0 0"><i class="fa-regular fa-clock"></i> ' + NOTE + '</p>';
            before.parentNode.insertBefore(wrap, before);
            box = wrap.querySelector('#wantRush');
            box.addEventListener('change', () => onChange && onChange());
            return box;
        }
    };
})();
