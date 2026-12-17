// استوديو لوحة Open / Closed — الألوان والإضاءة والكلمات والسعر في مكان واحد
// بيشتغل في المتصفح (window.FK_STUDIO) وفي الاختبارات (require)
// السعر والخصم من config.js → studio
(function (root) {
    const CFG = root.FK_CONFIG || {};
    const SC = CFG.studio || {};
    const S = {};

    // الألوان اللي الورشة بتعملها بس
    S.COLORS = [
        { id: 'black', hex: '#111111', label: 'أسود' },
        { id: 'white', hex: '#F7F7F5', label: 'أبيض' },
        { id: 'red', hex: '#D0021B', label: 'أحمر' },
        { id: 'green', hex: '#1E8E3E', label: 'أخضر' },
        { id: 'yellow', hex: '#F4C400', label: 'أصفر' }
    ];
    // لون الإضاءة (اللوحة مضيئة دايمًا)
    S.LIGHTS = [
        { id: 'warm', hex: '#FFB35C', label: 'وورم' },
        { id: 'blue', hex: '#3FA9FF', label: 'أزرق' },
        { id: 'green', hex: '#3DFF8B', label: 'أخضر' }
    ];
    // كلمات القاعدة: القديمة زي ما هي + روسي وإيطالي
    S.BASE_WORDS = [
        { value: 'مفتوح', label: 'مفتوح' },
        { value: 'مغلق', label: 'مغلق' },
        { value: 'مغلق للصلاة', label: 'مغلق للصلاة' },
        { value: 'OPEN', label: 'OPEN' },
        { value: 'CLOSED', label: 'CLOSED' },
        { value: 'ОТКРЫТО', label: 'ОТКРЫТО (مفتوح بالروسي)' },
        { value: 'ЗАКРЫТО', label: 'ЗАКРЫТО (مغلق بالروسي)' },
        { value: 'APERTO', label: 'APERTO (مفتوح بالإيطالي)' },
        { value: 'CHIUSO', label: 'CHIUSO (مغلق بالإيطالي)' }
    ];
    // كلام الباب باللغات الأربعة
    S.DOOR_WORDS = [
        { value: 'PULL', label: 'PULL (اسحب بالإنجليزي)' },
        { value: 'PUSH', label: 'PUSH (ادفع بالإنجليزي)' },
        { value: 'اسحب', label: 'اسحب' },
        { value: 'ادفع', label: 'ادفع' },
        { value: 'НА СЕБЯ', label: 'НА СЕБЯ (اسحب بالروسي)' },
        { value: 'ОТ СЕБЯ', label: 'ОТ СЕБЯ (ادفع بالروسي)' },
        { value: 'TIRARE', label: 'TIRARE (اسحب بالإيطالي)' },
        { value: 'SPINGERE', label: 'SPINGERE (ادفع بالإيطالي)' }
    ];
    S.CUSTOM_MAX = 20;
    // الباب ليه وشين: من برّه (الوش) ومن جوّه (الضهر). عادة لو برّه «اسحب» يبقى جوّه «ادفع» والعكس،
    // بس العميل ممكن فعلًا يعوز نفس الكلمة على الناحيتين، فالضهر بيتغير لوحده لحد ما العميل يختاره بنفسه
    S.DOOR_PAIRS = { 'PULL': 'PUSH', 'PUSH': 'PULL', 'اسحب': 'ادفع', 'ادفع': 'اسحب', 'НА СЕБЯ': 'ОТ СЕБЯ', 'ОТ СЕБЯ': 'НА СЕБЯ', 'TIRARE': 'SPINGERE', 'SPINGERE': 'TIRARE' };
    S.DOOR_SAME = 'SAME';
    // الاختيار الافتراضي للضهر حسب الوش: الكلمة العكس، والكلام المخصص نفسه على الناحيتين، ومن غير كلام يفضل من غير كلام
    S.backDefault = front => S.DOOR_PAIRS[front] || (front === 'NONE' ? 'NONE' : S.DOOR_SAME);
    // سطور كلام الضهر: SAME = نفس سطور الوش
    S.backLines = (backValue, frontLines) => backValue === S.DOOR_SAME ? (frontLines || []).slice() : (backValue === 'NONE' || !backValue ? [] : [backValue]);

    S.colorById = id => S.COLORS.find(c => c.id === id) || S.COLORS[0];
    S.lightById = id => S.LIGHTS.find(l => l.id === id) || S.LIGHTS[0];
    // اللون اللي يبان أكتر على الخلفية دي
    S.contrastFor = bgId => (bgId === 'white' || bgId === 'yellow' ? 'black' : 'white');
    // الكلام عمره ما يبقى نفس لون الحتة اللي عليها
    S.resolveTextColor = (bgId, textId) => (bgId === textId ? S.contrastFor(bgId) : textId);
    // سطرين الكلمة المخصصة (اسم + تليفون مثلًا)
    S.customLines = (l1, l2) => [l1, l2].map(l => String(l == null ? '' : l).trim().slice(0, S.CUSTOM_MAX)).filter(Boolean);

    // الخصم شغال لحد discountUntil (لو فاضي يبقى شغال على طول)
    S.discountActive = (now = Date.now()) => {
        const until = Date.parse(SC.discountUntil || '');
        return Number(SC.designDiscount) > 0 && (isNaN(until) || now < until);
    };
    // آخر يوم في الخصم للعميل، مثلًا "10 يناير"
    S.discountEndsLabel = () => {
        const until = Date.parse(SC.discountUntil || '');
        if (isNaN(until)) return '';
        const last = new Date(until - 60000);
        const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        const cairo = new Date(last.getTime() + 2 * 3600000);
        return `${cairo.getUTCDate()} ${months[cairo.getUTCMonth()]}`;
    };
    // مضيئة أو من غير إضاءة (المضيئة هي الافتراضي)
    S.listPrice = lit => {
        const v = Number(lit === false ? SC.unlitPrice : SC.litPrice);
        return v > 0 ? v : (lit === false ? 750 : 1250);
    };
    S.price = ({ qty, custom, lit = true, now = Date.now() }) => {
        const list = S.listPrice(lit !== false);
        const discount = S.discountActive(now) ? Math.max(0, Math.min(list, Number(SC.designDiscount) || 0)) : 0;
        const n = Math.max(1, parseInt(qty, 10) || 1);
        const unit = list - discount;
        return { list, discount, unit, qty: n, total: unit * n, listTotal: list * n, customPending: !!custom, lit: lit !== false };
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = S;
    else root.FK_STUDIO = S;
})(typeof window !== 'undefined' ? window : globalThis);
