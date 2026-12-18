// استوديو اللوح الإرشادية — التصميمات والمقاسات والألوان والتركيب والأسعار في مكان واحد
// بيشتغل في المتصفح (window.FK_SIGNS) وفي الاختبارات (require)
// كل الأرقام هنا قابلة للتعديل من غير ما نلمس الصفحة
(function (root) {
    const G = {};

    // المقاسات بالسنتي (العرض × الارتفاع) والسعر للقطعة. من غير مسامير.
    G.SIZES = [
        { id: '20x10', w: 20, h: 10, price: 300 },
        { id: '30x20', w: 30, h: 20, price: 550 },
        { id: '30x40', w: 30, h: 40, price: 900 },
        { id: '50x60', w: 50, h: 60, price: 1800 },
        { id: '100x70', w: 100, h: 70, price: 3500, noOrder: true }   // بيفضل في حساب الأسعار بس، مش بنستقبل أوردرات بيه
    ];

    // الخامات: بنفس القايمة للوحة نفسها وللكتابة اللي عليها (السعر واحد)
    // الخامات: بنفس القايمة للوحة نفسها وللكتابة اللي عليها (السعر واحد).
    // الذهبي مراية بدرجات ذهبي لوجو فكرة خشبة (برونزي غامق ← ذهبي ← لمعة فاتحة) بانعكاسات حادة زي المراية.
    G.ACRYLIC_MM = 2.5; // سُمك الأكريليك اللي الأسعار محسوبة عليه
    G.ASSET_V = '2';   // زوّده لما صور اللوح تتغير عشان المتصفح ما يعرضش القديمة
    G.MATERIALS = [
        { id: 'gold-mirror', short: 'ذهبي مراية', label: 'أكليريك ذهبي مراية', solid: '#c9a45e', mirror: true,
          css: 'linear-gradient(118deg,#5f4b2d 0%,#8a6a33 10%,#c9a45e 21%,#f3d790 27%,#fff1c4 29.5%,#e1bd73 32%,#ae8336 41%,#6e5328 50%,#5f4b2d 53%,#9b7638 62%,#d7b26a 72%,#ecca7f 77%,#fadf8f 79%,#c9a45e 85%,#8a6a33 93%,#5f4b2d 100%)' },
        { id: 'silver-mirror', short: 'فضي مراية', label: 'أكليريك فضي مراية', solid: '#c4c8cd', mirror: true,
          css: 'linear-gradient(118deg,#55595f 0%,#868b92 10%,#c3c7cc 21%,#eef0f3 27%,#ffffff 29.5%,#dfe2e6 32%,#a3a8ae 41%,#686c72 50%,#55595f 53%,#8f949a 62%,#cdd1d5 72%,#eceef1 77%,#ffffff 79%,#bfc3c8 85%,#80858b 93%,#55595f 100%)' },
        { id: 'acrylic-black', short: 'أسود', label: 'أكليريك أسود', css: 'linear-gradient(135deg,#0a0a0b,#26262a 48%,#0d0d0e 52%,#0a0a0b)', solid: '#111111' },
        { id: 'acrylic-white', short: 'أبيض', label: 'أكليريك أبيض', css: 'linear-gradient(135deg,#ffffff,#ecebe6 55%,#ffffff)', solid: '#f4f3ee' },
        { id: 'acrylic-red', short: 'أحمر', label: 'أكليريك أحمر', css: 'linear-gradient(135deg,#a50d14,#dc2028 48%,#b8121a 52%,#a50d14)', solid: '#d0141c' },
        { id: 'acrylic-blue', short: 'أزرق', label: 'أكليريك أزرق', css: 'linear-gradient(135deg,#0d4fa6,#2a7ee0 48%,#1462c2 52%,#0d4fa6)', solid: '#1769c9' },
        { id: 'acrylic-green', short: 'أخضر', label: 'أكليريك أخضر', css: 'linear-gradient(135deg,#0a7232,#1ba650 48%,#0f8a3e 52%,#0a7232)', solid: '#12923f' },
        { id: 'acrylic-yellow', short: 'أصفر', label: 'أكليريك أصفر', css: 'linear-gradient(135deg,#e3ad00,#ffd426 48%,#f2bf00 52%,#e3ad00)', solid: '#f5c400' }
    ];

    // التركيب: دبل فيس في الضهر (من غير زيادة) أو تخريم بمسامير بصمة
    G.NAIL_COUNT = 4;
    // عدد المسامير: 4 في الأركان، أو 2 بس (يمين وشمال في النص، وفي الطولي فوق وتحت)
    G.NAIL_COUNTS = [4, 2];
    G.nailCount = ln => Number(ln && ln.nailCount) === 2 ? 2 : 4;
    // أماكن المسامير على لوحة عرضها w وطولها h (off = البعد عن الحرف)
    G.nailSpots = (ln, w, h, off) => G.nailCount(ln) === 2
        ? (h > w ? [[w / 2, off], [w / 2, h - off]] : [[off, h / 2], [w - off, h / 2]])
        : [[off, off], [w - off, off], [off, h - off], [w - off, h - off]];
    G.nailPlaceText = ln => G.nailCount(ln) === 2 ? (G.lineSize(ln).h > G.lineSize(ln).w ? 'فوق وتحت في النص' : 'يمين وشمال في النص') : 'في الـ4 أركان';
    G.NAILS = [
        { id: 'silver', label: 'مسمار بصمة فضي', unit: 10, solid: '#c4c8cd' },
        { id: 'silver-tall', label: 'مسمار بصمة فضي (ارتفاع أكتر من 4 سم)', unit: 20, solid: '#c4c8cd', tall: true },
        { id: 'gold', label: 'مسمار بصمة ذهبي', unit: 30, solid: '#d4af37' },
        { id: 'black', label: 'مسمار بصمة أسود', unit: 40, solid: '#111111' }
    ];
    // عرض: كل 6 قطع من المقاس ده بسعر 5 (القطعة السادسة هدية). بيتحسب على كل التصميمات مع بعض.
    G.PROMO = { size: '20x10', every: 6 };
    G.FREE_DESIGN_CONVERT = true;   // تحويل أي صورة لفيكتور من غير زيادة
    G.MIN_UPLOAD_SIDE = 600;        // أقل ضلع للصورة المرفوعة (بيكسل)

    // خطوط الكتابة الحرة. هنضيف هنا خطوط الورشة بعد ما تتبعت.
    // خطوط «اكتب نصك»: 10 عربي و10 إنجليزي (Google Fonts، ملفاتها في /assets/fonts/signs و@font-face في sign-fonts.css)
    G.FONTS = [
        { id: 'cairo', label: 'Cairo', lang: 'ar', css: "'FKS Cairo', sans-serif", weight: 700 },
        { id: 'tajawal', label: 'Tajawal', lang: 'ar', css: "'FKS Tajawal', sans-serif", weight: 800 },
        { id: 'almarai', label: 'Almarai', lang: 'ar', css: "'FKS Almarai', sans-serif", weight: 800 },
        { id: 'alexandria', label: 'Alexandria', lang: 'ar', css: "'FKS Alexandria', sans-serif", weight: 700 },
        { id: 'changa', label: 'Changa', lang: 'ar', css: "'FKS Changa', sans-serif", weight: 700 },
        { id: 'lalezar', label: 'Lalezar', lang: 'ar', css: "'FKS Lalezar', sans-serif", weight: 400 },
        { id: 'reem-kufi', label: 'Reem Kufi', lang: 'ar', css: "'FKS Reem Kufi', sans-serif", weight: 700 },
        { id: 'el-messiri', label: 'El Messiri', lang: 'ar', css: "'FKS El Messiri', sans-serif", weight: 700 },
        { id: 'aref-ruqaa', label: 'Aref Ruqaa', lang: 'ar', css: "'FKS Aref Ruqaa', sans-serif", weight: 700 },
        { id: 'noto-naskh-arabic', label: 'Noto Naskh Arabic', lang: 'ar', css: "'FKS Noto Naskh Arabic', sans-serif", weight: 700 },
        { id: 'montserrat', label: 'Montserrat', lang: 'en', css: "'FKS Montserrat', 'FKS Cairo', sans-serif", weight: 800 },
        { id: 'poppins', label: 'Poppins', lang: 'en', css: "'FKS Poppins', 'FKS Cairo', sans-serif", weight: 700 },
        { id: 'oswald', label: 'Oswald', lang: 'en', css: "'FKS Oswald', 'FKS Cairo', sans-serif", weight: 600 },
        { id: 'bebas-neue', label: 'Bebas Neue', lang: 'en', css: "'FKS Bebas Neue', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'anton', label: 'Anton', lang: 'en', css: "'FKS Anton', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'archivo-black', label: 'Archivo Black', lang: 'en', css: "'FKS Archivo Black', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'allerta-stencil', label: 'Allerta Stencil', lang: 'en', css: "'FKS Allerta Stencil', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'saira-stencil-one', label: 'Saira Stencil One', lang: 'en', css: "'FKS Saira Stencil One', 'FKS Cairo', sans-serif", weight: 400 },
        { id: 'stardos-stencil', label: 'Stardos Stencil', lang: 'en', css: "'FKS Stardos Stencil', 'FKS Cairo', sans-serif", weight: 700 },
        { id: 'big-shoulders-stencil', label: 'Big Shoulders Stencil', lang: 'en', css: "'FKS Big Shoulders Stencil', 'FKS Cairo', sans-serif", weight: 800 }
    ];

    G.TEMPLATES = [
        { id: "wc", label: "W.C", cat: "حمام", w: 1685, h: 833 },
        { id: "wc-both", label: "W.C رجال وسيدات", cat: "حمام", w: 1684, h: 833 },
        { id: "wc-man", label: "W.C رجال", cat: "حمام", w: 1684, h: 833 },
        { id: "wc-woman", label: "W.C سيدات", cat: "حمام", w: 1683, h: 834 },
        { id: "men-icon", label: "رجال (أيقونة)", cat: "حمام", w: 833, h: 1684, portrait: true },
        { id: "women-icon", label: "سيدات (أيقونة)", cat: "حمام", w: 833, h: 1685, portrait: true },
        { id: "wc-men-icon", label: "W.C رجال أيقونة", cat: "حمام", w: 833, h: 1684, portrait: true },
        { id: "wc-women-icon", label: "W.C سيدات أيقونة", cat: "حمام", w: 833, h: 1684, portrait: true },
        { id: "toilet", label: "TOILET", cat: "حمام", w: 1684, h: 833 },
        { id: "washroom", label: "مغسلة", cat: "حمام", w: 1684, h: 833 },
        { id: "exit", label: "Exit", cat: "لوائح طوارئ", w: 1684, h: 834 },
        { id: "no-smoking", label: "ممنوع التدخين", cat: "تحذير وممنوعات", w: 1684, h: 834 },
        { id: "no-shoes", label: "ممنوع الدخول بالحذاء", cat: "تحذير وممنوعات", w: 1684, h: 833 },
        { id: "cctv", label: "المكان مراقب بالكاميرات", cat: "تحذير وممنوعات", w: 1684, h: 833 },
        { id: "keep-clean", label: "حافظ على نظافة المكان", cat: "تحذير وممنوعات", w: 1684, h: 833 },
        { id: "waste-room", label: "غرفة النفايات", cat: "تحذير وممنوعات", w: 1684, h: 834 },
        { id: "idara", label: "الإدارة", cat: "مكاتب", w: 1686, h: 828 },
        { id: "reception-ar", label: "الاستقبال", cat: "مكاتب", w: 1686, h: 829 },
        { id: "reception-en", label: "Reception", cat: "مكاتب", w: 1684, h: 833 },
        { id: "manager-office", label: "مكتب المدير", cat: "مكاتب", w: 1684, h: 833 },
        { id: "admin-office", label: "مكتب الإدارة", cat: "مكاتب", w: 1684, h: 833 },
        { id: "inquiries", label: "مكتب الاستعلامات", cat: "مكاتب", w: 1684, h: 834 },
        { id: "administration-office", label: "Administration Office", cat: "مكاتب", w: 1684, h: 833 },
        { id: "general-manager", label: "المدير العام", cat: "مكاتب", w: 1684, h: 833 },
        { id: "meetings-ar", label: "الاجتماعات", cat: "مكاتب", w: 1683, h: 834 },
        { id: "meeting-room", label: "Meeting Room", cat: "مكاتب", w: 1684, h: 833 },
        { id: "classes-room", label: "Classes Room", cat: "مكاتب", w: 1684, h: 833 },
        { id: "workers", label: "عمال", cat: "مكاتب", w: 1684, h: 834 },
        { id: "kitchen-ar", label: "المطبخ", cat: "ضيافة", w: 1685, h: 833 },
        { id: "kitchen-en", label: "kitchen", cat: "ضيافة", w: 1680, h: 833 },
        { id: "buffet", label: "Buffet", cat: "ضيافة", w: 1684, h: 833 },
        { id: "cafeteria", label: "الكافتيريا", cat: "ضيافة", w: 1684, h: 833 },
        { id: "rest", label: "إستراحة", cat: "ضيافة", w: 1684, h: 833 },
        { id: "prayer", label: "مصلى", cat: "ضيافة", w: 1684, h: 834 },
        { id: "mosque", label: "مسجد", cat: "ضيافة", w: 1684, h: 833 },
        { id: "doctor-title", label: "الطبيب", cat: "عيادات", w: 1685, h: 829 },
        { id: "doctor", label: "الدكتور", cat: "عيادات", w: 1685, h: 829 },
        { id: "dental", label: "عيادة الأسنان", cat: "عيادات", w: 1684, h: 834 },
        { id: "lab", label: "المختبر", cat: "عيادات", w: 1684, h: 833 },
        { id: "clinic1", label: "CLINIC 1", cat: "عيادات", w: 1684, h: 834 },
        { id: "clinic2", label: "CLINIC 2", cat: "عيادات", w: 1684, h: 833 },
        { id: "exam-room", label: "غرفة الكشف", cat: "عيادات", w: 1685, h: 832 },
        { id: "visits", label: "غرفة الزيارات", cat: "عيادات", w: 1684, h: 833 },
        { id: "sterilization", label: "غرفة التعقيم", cat: "عيادات", w: 1684, h: 834 },
        { id: "hall1", label: "قاعة 1", cat: "أرقام", w: 1684, h: 833 },
        { id: "hall2", label: "قاعة 2", cat: "أرقام", w: 1684, h: 834 },
        { id: "hall3", label: "قاعة 3", cat: "أرقام", w: 1684, h: 833 },
        { id: "room1", label: "ROOM 1 / قاعة 1", cat: "أرقام", w: 1684, h: 833 },
        { id: "room2", label: "ROOM 2 / قاعة 2", cat: "أرقام", w: 1684, h: 834 }
    ];
    // لوح «أيقونة + كلام»: الأيقونة من مكتبة الأيقونات (sign-icons.js) والكلام بخط القاهرة، عربي وتحته إنجليزي
    const C = (id, icon, label, en, cat, k, pair) => Object.assign({ id: 'i-' + id, icon, label, text: label, en, cat, k: k || '', w: 1684, h: 833 }, pair ? { pair: 'i-' + pair } : {});
    G.TEMPLATES.push(
        C('fire-ext', 'fire-ext', 'طفاية حريق', 'FIRE EXTINGUISHER', 'لوائح طوارئ', 'طفايه'),
        C('fire-alarm', 'fire-alarm', 'إنذار حريق', 'FIRE ALARM', 'لوائح طوارئ', 'جرس انذار'),
        C('fire-hose', 'fire-hose', 'خرطوم حريق', 'FIRE HOSE', 'لوائح طوارئ'),
        C('exit', 'exit', 'مخرج طوارئ', 'EMERGENCY EXIT', 'لوائح طوارئ', 'exit مخرج'),
        C('assembly', 'assembly', 'نقطة تجمع', 'ASSEMBLY POINT', 'لوائح طوارئ', 'تجمع'),
        C('first-aid', 'first-aid', 'إسعافات أولية', 'FIRST AID', 'لوائح طوارئ', 'اسعافات اسعاف'),
        C('emergency-phone', 'emergency-phone', 'هاتف الطوارئ', 'EMERGENCY PHONE', 'لوائح طوارئ', 'تليفون'),
        C('break-glass', 'break-glass', 'اكسر الزجاج عند الطوارئ', 'BREAK GLASS', 'لوائح طوارئ', 'زجاج'),
        C('no-elevator', 'no-elevator', 'لا تستخدم المصعد عند الحريق', 'DO NOT USE LIFT', 'لوائح طوارئ', 'اسانسير مصعد'),
        C('stairs', 'stairs', 'سلم الطوارئ', 'EMERGENCY STAIRS', 'لوائح طوارئ', 'سلم درج'),
        C('no-smoking', 'no-smoking', 'ممنوع التدخين', 'NO SMOKING', 'تحذير وممنوعات', 'سجاير'),
        C('smoking', 'smoking', 'مكان التدخين', 'SMOKING AREA', 'تحذير وممنوعات', 'سجاير'),
        C('cctv', 'cctv', 'المكان مراقب بالكاميرات', 'CCTV IN OPERATION', 'تحذير وممنوعات', 'كاميرا كاميرات camera'),
        C('voltage', 'voltage', 'خطر كهرباء', 'DANGER HIGH VOLTAGE', 'تحذير وممنوعات', 'كهربا'),
        C('wet-floor', 'wet-floor', 'احترس أرضية مبللة', 'CAUTION WET FLOOR', 'تحذير وممنوعات', 'مبلولة زحلقة'),
        C('hot', 'hot', 'احترس سطح ساخن', 'CAUTION HOT SURFACE', 'تحذير وممنوعات', 'سخن'),
        C('no-phone', 'no-phone', 'ممنوع استخدام الموبايل', 'NO MOBILE PHONES', 'تحذير وممنوعات', 'تليفون موبايل'),
        C('no-food', 'no-food', 'ممنوع الأكل والشرب', 'NO FOOD OR DRINKS', 'تحذير وممنوعات', 'اكل شرب'),
        C('staff-only', 'staff-only', 'ممنوع الدخول لغير العاملين', 'STAFF ONLY', 'تحذير وممنوعات', 'دخول'),
        C('no-entry', 'no-entry', 'ممنوع الدخول', 'NO ENTRY', 'تحذير وممنوعات', 'دخول'),
        C('no-photo', 'no-photo', 'ممنوع التصوير', 'NO PHOTOGRAPHY', 'تحذير وممنوعات', 'كاميرا camera photo'),
        C('no-pets', 'no-pets', 'ممنوع دخول الحيوانات', 'NO PETS', 'تحذير وممنوعات', 'كلاب قطط'),
        C('quiet', 'quiet', 'برجاء الهدوء', 'QUIET PLEASE', 'تحذير وممنوعات', 'هدوء صوت'),
        C('no-touch', 'no-touch', 'ممنوع اللمس', 'DO NOT TOUCH', 'تحذير وممنوعات', 'لمس'),
        C('trash', 'trash', 'سلة المهملات', 'TRASH', 'خدمات', 'زبالة جردل'),
        C('wifi', 'wifi', 'واي فاي مجاني', 'FREE WI-FI', 'خدمات', 'wifi نت انترنت'),
        C('parking', 'parking', 'موقف سيارات', 'PARKING', 'خدمات', 'جراج ركن'),
        C('elevator', 'elevator', 'المصعد', 'ELEVATOR', 'خدمات', 'اسانسير'),
        C('wheelchair', 'wheelchair', 'ذوي الهمم', 'ACCESSIBLE', 'خدمات', 'كرسي متحرك احتياجات'),
        C('water', 'water', 'مياه شرب', 'DRINKING WATER', 'خدمات', 'مية ماية'),
        C('info', 'info', 'الاستعلامات', 'INFORMATION', 'خدمات', 'استعلامات'),
        C('money', 'money', 'الخزينة', 'CASHIER', 'خدمات', 'خزنة فلوس'),
        C('pill', 'pill', 'الصيدلية', 'PHARMACY', 'خدمات', 'صيدليه دوا'),
        C('clock', 'clock', 'غرفة الانتظار', 'WAITING ROOM', 'خدمات', 'انتظار'),
        C('box', 'box', 'المخزن', 'STORE', 'خدمات', 'مخزن'),
        C('sink', 'sink', 'مكان الوضوء', 'ABLUTION', 'خدمات', 'وضوء حوض'),
        C('baby', 'baby', 'غرفة الأطفال', 'BABY ROOM', 'خدمات', 'اطفال بيبي'),
        // أبواب: لوحات ليها ناحية تانية (ادفع من برّه = اسحب من جوّه)
        C('push', 'm-push', 'ادفع', 'PUSH', 'أبواب', 'زق باب push', 'pull'),
        C('pull', 'm-hand', 'اسحب', 'PULL', 'أبواب', 'شد باب pull', 'push'),
        C('open', 'm-door-open', 'مفتوح', 'OPEN', 'أبواب', 'فاتح open', 'closed'),
        C('closed', 'lock', 'مغلق', 'CLOSED', 'أبواب', 'مقفول قافل closed', 'open'),
        C('close-door', 'door', 'برجاء غلق الباب', 'PLEASE CLOSE THE DOOR', 'أبواب', 'اقفل الباب'),
        C('knock', 'm-doorbell', 'برجاء الطرق قبل الدخول', 'PLEASE KNOCK', 'أبواب', 'خبط استئذان'),
        C('private', 'm-lock', 'خاص', 'PRIVATE', 'أبواب', 'خاص private'),
        C('welcome', 'star', 'أهلاً وسهلاً', 'WELCOME', 'أبواب', 'اهلا مرحبا ترحيب'),
        // مكاتب وشركات
        C('hr', 'm-team', 'شؤون الموظفين', 'HUMAN RESOURCES', 'مكاتب', 'hr موارد بشرية شئون'),
        C('accounts', 'm-calculator', 'الحسابات', 'ACCOUNTS', 'مكاتب', 'محاسبة حسابات'),
        C('it', 'laptop', 'تكنولوجيا المعلومات', 'IT DEPARTMENT', 'مكاتب', 'it كمبيوتر سيستم'),
        C('sales', 'm-handshake', 'المبيعات', 'SALES', 'مكاتب', 'مبيعات بيع'),
        C('marketing', 'm-globe', 'التسويق', 'MARKETING', 'مكاتب', 'تسويق ماركتنج'),
        C('legal', 'm-certificate', 'الشؤون القانونية', 'LEGAL AFFAIRS', 'مكاتب', 'محامي قانوني شئون'),
        C('secretary', 'm-desk', 'السكرتارية', 'SECRETARY', 'مكاتب', 'سكرتير سكرتيرة'),
        C('archive', 'box', 'الأرشيف', 'ARCHIVE', 'مكاتب', 'ارشيف ملفات'),
        C('customer-service', 'm-headset', 'خدمة العملاء', 'CUSTOMER SERVICE', 'مكاتب', 'كول سنتر عملاء'),
        C('training', 'm-projector', 'قاعة التدريب', 'TRAINING ROOM', 'مكاتب', 'تدريب كورسات'),
        // عيادات ومستشفيات
        C('xray', 'm-radiation', 'الأشعة', 'X-RAY', 'عيادات', 'اشعه سونار'),
        C('er', 'm-ambulance', 'قسم الطوارئ', 'EMERGENCY', 'عيادات', 'طوارئ استقبال اسعاف'),
        C('nursing', 'm-needle', 'التمريض', 'NURSING', 'عيادات', 'ممرضة حقن'),
        C('physio', 'm-walk', 'العلاج الطبيعي', 'PHYSIOTHERAPY', 'عيادات', 'علاج طبيعي'),
        C('pediatrics', 'm-baby', 'عيادة الأطفال', 'PEDIATRICS', 'عيادات', 'اطفال'),
        C('booking', 'm-calendar', 'الحجز والمواعيد', 'APPOINTMENTS', 'عيادات', 'حجز مواعيد كشف'),
        C('operating', 'm-medical-bag', 'غرفة العمليات', 'OPERATING ROOM', 'عيادات', 'عمليات جراحة'),
        C('pharmacy24', 'm-pill', 'صيدلية 24 ساعة', '24H PHARMACY', 'عيادات', 'صيدليه دوا 24'),
        // مطاعم وكافيهات
        C('restaurant', 'm-restaurant', 'المطعم', 'RESTAURANT', 'مطاعم وكافيهات', 'مطعم اكل'),
        C('cafe', 'm-coffee', 'الكافيه', 'CAFE', 'مطاعم وكافيهات', 'كافيه قهوة كوفي'),
        C('order-here', 'm-room-service', 'اطلب هنا', 'ORDER HERE', 'مطاعم وكافيهات', 'طلب اوردر'),
        C('pay-here', 'm-cash-register', 'الدفع هنا', 'PAY HERE', 'مطاعم وكافيهات', 'كاشير حساب دفع'),
        C('pickup', 'm-package', 'استلام الطلبات', 'PICK UP', 'مطاعم وكافيهات', 'استلام اوردر'),
        C('family', 'man-woman', 'قسم العائلات', 'FAMILY SECTION', 'مطاعم وكافيهات', 'عائلات عائلي'),
        C('takeaway', 'm-bag', 'تيك أواي', 'TAKE AWAY', 'مطاعم وكافيهات', 'تيك اواي سفري'),
        C('wash-hands', 'sink', 'اغسل يديك', 'WASH YOUR HANDS', 'مطاعم وكافيهات', 'غسيل ايد نظافة'),
        // محلات ومولات
        C('fitting', 'm-hanger', 'غرف القياس', 'FITTING ROOMS', 'محلات ومولات', 'بروفة قياس'),
        C('returns', 'm-arrow-back', 'الاستبدال والاسترجاع', 'RETURNS & EXCHANGE', 'محلات ومولات', 'مرتجعات استرجاع'),
        C('sale', 'm-sale', 'تخفيضات', 'SALE', 'محلات ومولات', 'اوكازيون خصم sale'),
        C('atm', 'm-cash', 'صراف آلي', 'ATM', 'محلات ومولات', 'atm فيزا فلوس'),
        C('escalator', 'm-stairs', 'السلم المتحرك', 'ESCALATOR', 'محلات ومولات', 'سلم كهربا'),
        C('kids-area', 'm-playground', 'منطقة ألعاب الأطفال', 'KIDS AREA', 'محلات ومولات', 'العاب اطفال'),
        C('food-court', 'm-burger', 'ساحة الطعام', 'FOOD COURT', 'محلات ومولات', 'فود كورت مطاعم'),
        C('lost-found', 'm-help', 'المفقودات', 'LOST & FOUND', 'محلات ومولات', 'مفقودات ضايع'),
        // استوديوهات
        C('photo-studio', 'm-camera', 'استوديو التصوير', 'PHOTO STUDIO', 'استوديوهات', 'تصوير فوتو'),
        C('sound-studio', 'm-music', 'استوديو الصوت', 'SOUND STUDIO', 'استوديوهات', 'صوت ريكورد'),
        C('on-air', 'm-mic', 'جاري التسجيل', 'ON AIR', 'استوديوهات', 'تسجيل on air بث'),
        C('dressing', 'm-tshirt', 'غرفة الملابس', 'DRESSING ROOM', 'استوديوهات', 'لبس ملابس'),
        C('makeup', 'm-lipstick', 'غرفة المكياج', 'MAKEUP ROOM', 'استوديوهات', 'ميك اب مكياج'),
        C('salon', 'm-scissors', 'الكوافير', 'HAIR SALON', 'استوديوهات', 'كوافير حلاق شعر'),
        // مدارس وحضانات
        C('classroom', 'm-school', 'الفصل', 'CLASSROOM', 'مدارس وحضانات', 'فصل مدرسة'),
        C('library', 'm-library', 'المكتبة', 'LIBRARY', 'مدارس وحضانات', 'مكتبه كتب'),
        C('teachers', 'm-teacher', 'غرفة المدرسين', 'TEACHERS ROOM', 'مدارس وحضانات', 'مدرسين معلمين'),
        C('students', 'm-book-open', 'شؤون الطلاب', 'STUDENT AFFAIRS', 'مدارس وحضانات', 'طلبة طلاب شئون'),
        C('nursery', 'm-stroller', 'الحضانة', 'NURSERY', 'مدارس وحضانات', 'حضانه اطفال'),
        // فنادق وجيم
        C('dnd', 'm-moon', 'برجاء عدم الإزعاج', 'DO NOT DISTURB', 'فنادق وجيم', 'ازعاج فندق'),
        C('clean-room', 'm-broom', 'برجاء تنظيف الغرفة', 'PLEASE CLEAN THE ROOM', 'فنادق وجيم', 'تنظيف فندق'),
        C('pool', 'm-pool', 'حمام السباحة', 'SWIMMING POOL', 'فنادق وجيم', 'بيسين سباحة'),
        C('gym', 'm-dumbbell', 'صالة الجيم', 'GYM', 'فنادق وجيم', 'جيم رياضة'),
        C('men-changing', 'man', 'غرفة تغيير ملابس رجال', "MEN'S CHANGING ROOM", 'فنادق وجيم', 'لوكر رجالي'),
        C('women-changing', 'woman', 'غرفة تغيير ملابس سيدات', "WOMEN'S CHANGING ROOM", 'فنادق وجيم', 'لوكر حريمي'),
        // مصانع وورش
        C('helmet', 'm-helmet', 'ارتدِ الخوذة', 'WEAR HELMET', 'مصانع وورش', 'خوذه سلامة'),
        C('electric-room', 'm-electric', 'غرفة الكهرباء', 'ELECTRICAL ROOM', 'مصانع وورش', 'كهربا لوحة'),
        C('maintenance', 'm-wrench', 'غرفة الصيانة', 'MAINTENANCE', 'مصانع وورش', 'صيانه'),
        C('flammable', 'flame', 'مواد قابلة للاشتعال', 'FLAMMABLE', 'مصانع وورش', 'نار اشتعال خطر'),
        // عمارات
        C('doorman', 'm-profile', 'البواب', 'CONCIERGE', 'عمارات', 'بواب حارس'),
        C('roof', 'm-sun', 'السطح', 'ROOF', 'عمارات', 'سطوح'),
        C('basement', 'arrow-d', 'البدروم', 'BASEMENT', 'عمارات', 'جراج تحت'),
        // زيادة: 48 لوحة لأماكن تانية بيحتاجها الناس
        // مكاتب وشركات
        C('ceo', 'm-crown', 'مكتب رئيس مجلس الإدارة', 'CHAIRMAN OFFICE', 'مكاتب', 'رئيس مجلس ادارة مدير'),
        C('finance', 'm-wallet', 'الشؤون المالية', 'FINANCE', 'مكاتب', 'مالية فلوس شئون'),
        C('purchasing', 'm-cart', 'المشتريات', 'PURCHASING', 'مكاتب', 'مشتريات شراء'),
        C('conference', 'meeting', 'قاعة المؤتمرات', 'CONFERENCE HALL', 'مكاتب', 'مؤتمرات اجتماعات'),
        C('print-room', 'm-printer', 'غرفة الطباعة', 'PRINT ROOM', 'مكاتب', 'طباعة تصوير ورق'),
        C('server-room', 'm-monitor', 'غرفة السيرفر', 'SERVER ROOM', 'مكاتب', 'سيرفر شبكة it'),
        // عيادات ومستشفيات
        C('neuro', 'm-brain', 'عيادة المخ والأعصاب', 'NEUROLOGY', 'عيادات', 'مخ اعصاب'),
        C('eye-clinic', 'm-eye', 'عيادة العيون', 'EYE CLINIC', 'عيادات', 'عيون رمد نظر'),
        C('cardio', 'm-heart-pulse', 'عيادة القلب', 'CARDIOLOGY', 'عيادات', 'قلب'),
        C('obgyn', 'm-pregnant', 'عيادة النساء والتوليد', 'OBSTETRICS & GYNECOLOGY', 'عيادات', 'نسا توليد حوامل'),
        C('lab-tests', 'm-test-tube', 'معمل التحاليل', 'MEDICAL LAB', 'عيادات', 'تحاليل معمل دم'),
        C('icu', 'm-bed', 'العناية المركزة', 'ICU', 'عيادات', 'عناية مركزة رعاية'),
        // مطاعم وكافيهات
        C('reserved', 'm-table', 'محجوز', 'RESERVED', 'مطاعم وكافيهات', 'حجز ترابيزة طاولة'),
        C('wait-seated', 'm-hand', 'برجاء الانتظار حتى يتم إجلاسك', 'PLEASE WAIT TO BE SEATED', 'مطاعم وكافيهات', 'انتظار اجلاس'),
        C('kitchen-staff', 'm-chef', 'المطبخ للعاملين فقط', 'KITCHEN STAFF ONLY', 'مطاعم وكافيهات', 'مطبخ شيف'),
        C('delivery-orders', 'm-moped', 'طلبات الدليفري', 'DELIVERY ORDERS', 'مطاعم وكافيهات', 'دليفري توصيل'),
        C('outdoor', 'm-umbrella', 'الجلسة الخارجية', 'OUTDOOR SEATING', 'مطاعم وكافيهات', 'برا تراس جنينة'),
        C('dessert', 'm-cupcake', 'ركن الحلويات', 'DESSERTS', 'مطاعم وكافيهات', 'حلويات حلو'),
        // محلات ومولات
        C('cashier-counter', 'm-cash-register', 'الكاشير', 'CASHIER', 'محلات ومولات', 'كاشير حساب دفع'),
        C('cards-accepted', 'm-credit-card', 'نقبل الدفع بالفيزا', 'CARDS ACCEPTED', 'محلات ومولات', 'فيزا كارت ماستر'),
        C('instapay', 'm-mobile', 'متاح الدفع بإنستاباي وفودافون كاش', 'INSTAPAY & VODAFONE CASH', 'محلات ومولات', 'انستاباي فودافون كاش محفظة'),
        C('gift-wrap', 'm-gift', 'تغليف الهدايا', 'GIFT WRAPPING', 'محلات ومولات', 'هدايا تغليف'),
        C('home-delivery', 'm-delivery', 'توصيل للمنازل', 'HOME DELIVERY', 'محلات ومولات', 'توصيل دليفري'),
        C('prayer-mall', 'm-mosque', 'المصلى', 'PRAYER ROOM', 'محلات ومولات', 'مصلى صلاة'),
        // تجميل وسبا
        C('beauty', 'm-lipstick', 'مركز التجميل', 'BEAUTY CENTER', 'تجميل وسبا', 'بيوتي تجميل'),
        C('barber', 'm-scissors', 'الحلاق', 'BARBER', 'تجميل وسبا', 'حلاق شعر دقن'),
        C('spa', 'm-spa', 'السبا', 'SPA', 'تجميل وسبا', 'سبا مساج'),
        C('nails', 'm-palette', 'ركن الأظافر', 'NAIL BAR', 'تجميل وسبا', 'مانيكير باديكير اضافر'),
        C('ladies-only', 'woman', 'للسيدات فقط', 'LADIES ONLY', 'تجميل وسبا', 'سيدات حريمي'),
        // بنوك ومصالح
        C('take-number', 'm-hash', 'اسحب رقم وانتظر دورك', 'TAKE A NUMBER', 'بنوك ومصالح', 'رقم دور طابور'),
        C('teller', 'm-bank', 'الشباك', 'TELLER', 'بنوك ومصالح', 'شباك بنك'),
        C('deposit', 'm-cash', 'الإيداع والسحب', 'DEPOSIT & WITHDRAWAL', 'بنوك ومصالح', 'ايداع سحب فلوس'),
        C('complaints', 'm-chat', 'الشكاوى والمقترحات', 'COMPLAINTS & SUGGESTIONS', 'بنوك ومصالح', 'شكوى اقتراح'),
        C('seniors', 'm-seat', 'أولوية لكبار السن', 'PRIORITY SEATING', 'بنوك ومصالح', 'كبار السن اولوية'),
        // مدارس وحضانات
        C('science-lab', 'm-microscope', 'معمل العلوم', 'SCIENCE LAB', 'مدارس وحضانات', 'معمل علوم'),
        C('computer-lab', 'm-laptop', 'معمل الكمبيوتر', 'COMPUTER LAB', 'مدارس وحضانات', 'كمبيوتر حاسب'),
        C('art-room', 'm-palette', 'غرفة الرسم', 'ART ROOM', 'مدارس وحضانات', 'رسم فنون'),
        C('principal', 'm-certificate', 'مكتب مدير المدرسة', "PRINCIPAL'S OFFICE", 'مدارس وحضانات', 'ناظر مدير مدرسة'),
        // فنادق وجيم
        C('luggage', 'm-bag', 'غرفة الأمتعة', 'LUGGAGE ROOM', 'فنادق وجيم', 'شنط امتعة'),
        C('laundry', 'm-laundry', 'المغسلة', 'LAUNDRY', 'فنادق وجيم', 'غسيل مكوجي'),
        C('sauna', 'm-fire', 'الساونا', 'SAUNA', 'فنادق وجيم', 'ساونا بخار'),
        C('yoga', 'm-yoga', 'قاعة اليوجا', 'YOGA ROOM', 'فنادق وجيم', 'يوجا'),
        // مصانع وورش
        C('goggles', 'm-goggles', 'ارتدِ نظارة الحماية', 'WEAR SAFETY GOGGLES', 'مصانع وورش', 'نظارة حماية سلامة'),
        C('ear-protect', 'm-ear', 'ارتدِ واقي الأذن', 'WEAR EAR PROTECTION', 'مصانع وورش', 'ودن صوت'),
        C('forklift', 'm-forklift', 'احترس ممر الكلارك', 'CAUTION FORKLIFT', 'مصانع وورش', 'كلارك ونش'),
        // عمارات
        C('garage-exit', 'm-garage', 'مخرج الجراج', 'GARAGE EXIT', 'عمارات', 'جراج خروج عربيات'),
        C('no-parking', 'm-cancel', 'ممنوع الانتظار أمام الباب', 'NO PARKING', 'عمارات', 'ركن انتظار عربيات')
    );
    G.CATEGORIES = ["حمام", "لوائح طوارئ", "أبواب", "تحذير وممنوعات", "خدمات", "مكاتب", "عيادات", "مطاعم وكافيهات", "ضيافة", "محلات ومولات", "استوديوهات", "مدارس وحضانات", "فنادق وجيم", "مصانع وورش", "عمارات", "تجميل وسبا", "بنوك ومصالح", "أرقام"];
    // الكلام الطويل بيتقسم سطرين عند أقرب مسافة للنص
    G.twoLines = t => {
        t = String(t || ''); if (t.length <= 14 || !t.includes(' ')) return t;
        let best = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
        return t.slice(0, best) + '\n' + t.slice(best + 1);
    };
    // البحث: الاسم والإنجليزي والكلمات المساعدة
    G.templateMatch = (t, q) => { q = String(q || '').trim().toLowerCase(); return !q || [t.label, t.id, t.en || '', t.k || ''].some(x => x.toLowerCase().includes(q)); };

    // ---------- مكان الرسمة والأيقونات على اللوحة ----------
    // الرسمة جوه هامش 9% من كل ناحية. الأيقونة الجانبية مربع على اليمين أو الشمال، والرسمة الأساسية بتصغر عشان تسيبلها مكان.
    G.artLayout = (w, h, side) => {
        const X = w * .09, Y = h * .09, IW = w * .82, IH = h * .82;
        const s = Math.min(IH * .9, IW * .24), gap = s * .14, sq = x => ({ x, y: Y + (IH - s) / 2, w: s, h: s });
        const r = side && side.r ? sq(X + IW - s) : null, l = side && side.l ? sq(X) : null;
        const x0 = X + (l ? s + gap : 0), x1 = X + IW - (r ? s + gap : 0);
        return { main: { x: x0, y: Y, w: x1 - x0, h: IH }, r, l };
    };
    // لوحة «أيقونة + كلام»: الأيقونة على اليمين والكلام جنبها، ولو المكان ضيق (طولي) الأيقونة فوق والكلام تحتها
    G.composedLayout = b => {
        if (b.w / b.h < 1.25) {
            const si = Math.min(b.w * .8, b.h * .55), g = b.h * .05;
            return { stack: true, icon: { x: b.x + (b.w - si) / 2, y: b.y, w: si, h: si }, text: { x: b.x, y: b.y + si + g, w: b.w, h: b.h - si - g } };
        }
        const si = Math.min(b.h, b.w * .34), g = si * .14;
        return { stack: false, icon: { x: b.x + b.w - si, y: b.y + (b.h - si) / 2, w: si, h: si }, text: { x: b.x, y: b.y, w: b.w - si - g, h: b.h } };
    };

    // مقاس حر: السعر بيتحسب من المساحة بالسنتي، وبيتغير مع كل سنتي. بين نقط الجدول فوق بنحسب خط مستقيم،
    // وتحت الأصغر بـ1.5 ج للسنتي المربع (بحد أدنى 100)، وفوق الأكبر بـ0.5 ج للسنتي المربع.
    G.CUSTOM = { min: 5, maxLong: 60, maxShort: 50 };   // أكبر مقاس بنستقبله: 50×60 سم
    G.ORDERABLE = () => G.SIZES.filter(s => !s.noOrder);
    G.priceForArea = (w, h) => {
        const a = w * h, pts = G.SIZES.map(s => [s.w * s.h, s.price]).sort((x, y) => x[0] - y[0]);
        let p;
        if (a <= pts[0][0]) p = Math.max(100, a * (pts[0][1] / pts[0][0]));
        else if (a >= pts[pts.length - 1][0]) p = a * (pts[pts.length - 1][1] / pts[pts.length - 1][0]);
        else {
            let i = 1; while (pts[i][0] < a) i++;
            const [a0, p0] = pts[i - 1], [a1, p1] = pts[i];
            p = p0 + (p1 - p0) * (a - a0) / (a1 - a0);
        }
        return Math.round(p / 5) * 5;
    };
    G.customOk = (w, h) => {
        w = Number(w); h = Number(h);
        if (!(w >= G.CUSTOM.min && h >= G.CUSTOM.min)) return false;
        return Math.max(w, h) <= G.CUSTOM.maxLong && Math.min(w, h) <= G.CUSTOM.maxShort;
    };
    G.sizeById = id => G.SIZES.find(s => s.id === id) || G.SIZES[0];
    // مقاس السطر: جاهز من الجدول أو حر (size === 'custom' مع cw/ch بالسنتي)
    G.lineSize = ln => {
        if (G.isClear(ln)) {
            const w = Math.round(Number(ln.cw) * 10) / 10 || G.CLEAR.min, h = Math.round(Number(ln.ch) * 10) / 10 || G.CLEAR.min, ok = G.clearOk(w, h, ln.mm);
            return { id: 'custom', w, h, price: ok ? G.clearPlatePrice(w, h, ln.mm) : 0, custom: true, clear: true, ok };
        }
        if (ln.size !== 'custom') {
            const p = G.sizeById(ln.size), r = p.noOrder ? { ...p, price: 0 } : { ...p };
            // الاتجاه: عرضي (العرض أكبر) أو طولي (الارتفاع أكبر). السعر واحد.
            const long = Math.max(p.w, p.h), short = Math.min(p.w, p.h);
            if (ln.orient === 'portrait') { r.w = short; r.h = long; } else if (ln.orient === 'landscape') { r.w = long; r.h = short; }
            return r;
        }
        const w = Math.round(Number(ln.cw) * 10) / 10 || G.CUSTOM.min, h = Math.round(Number(ln.ch) * 10) / 10 || G.CUSTOM.min;
        const same = (G.SIZES.find(s => (s.w === w && s.h === h) || (s.w === h && s.h === w)) || {}).id;
        return { id: 'custom', w, h, price: G.customOk(w, h) ? G.priceForArea(w, h) : 0, custom: true, presetId: same };
    };
    G.materialById = id => G.MATERIALS.find(m => m.id === id) || G.MATERIALS[2];
    G.nailById = id => G.NAILS.find(n => n.id === id) || G.NAILS[0];
    G.templateById = id => G.TEMPLATES.find(t => t.id === id) || null;
    G.fontById = id => G.FONTS.find(f => f.id === id) || G.FONTS[0];

    // الكتابة عمرها ما تبقى بنفس لون اللوحة
    G.resolveInk = (plateId, inkId) => {
        if (plateId !== inkId) return inkId;
        return plateId === 'acrylic-black' ? 'gold-mirror' : 'acrylic-black';
    };

    // سعر سطر واحد (قطعة × عدد). الدبل فيس من غير زيادة، والتخريم = 4 مسامير.
    G.lineUnit = ln => {
        if (G.isClear(ln)) {
            // الشفاف: سعر اللوحة + المسمارين + الإضاءة. اللي لسه سعره ما اتحددش بيتعلّم pending وبيتأكد مع العميل
            const base = G.lineSize(ln).price, C = G.CLEAR, pending = [];
            let extra = 0;
            if (!base) return { base: 0, nails: 0, unit: 0, pending: [], quote: false };   // مقاس بره الحدود
            extra += C.screws * G.nailById(ln.nail).unit;   // مسمارين بصمة بنفس أسعار المسامير
            if (ln.light) { const lp = G.lightPrice(ln); if (lp == null) pending.push('light'); else extra += lp; }
            return { base, nails: extra, unit: base + extra, pending, quote: pending.length > 0 };
        }
        const base = G.lineSize(ln).price;
        const nails = ln.mount === 'nails' ? G.nailCount(ln) * G.nailById(ln.nail).unit : 0;
        return { base, nails, unit: base + nails };
    };
    G.lineTotal = ln => {
        const q = Math.max(1, parseInt(ln.qty, 10) || 1), u = G.lineUnit(ln);
        return { ...u, qty: q, total: u.unit * q };
    };
    // السلة كلها: مجموع السطور - هدايا العرض
    G.cartTotal = lines => {
        const rows = lines.map(G.lineTotal);
        const subTotal = rows.reduce((s, r) => s + r.total, 0);
        const promoQty = lines.reduce((n, l, i) => n + (!G.isClear(l) && (G.lineSize(l).presetId === G.PROMO.size || l.size === G.PROMO.size) ? rows[i].qty : 0), 0);
        const freeCount = Math.floor(promoQty / G.PROMO.every);
        const discount = freeCount * G.sizeById(G.PROMO.size).price;
        const toNext = G.PROMO.every - 1 - (promoQty % G.PROMO.every);   // كام قطعة كمان بسعر كامل قبل القطعة الهدية
        const hasQuote = rows.some(r => r.quote);
        return { rows, subTotal, promoQty, freeCount, discount, total: subTotal - discount, toNext, hasQuote };
    };

    // السطر ينفع يتطلب ولا لأ (مقاس جوه الحدود)
    G.lineOk = ln => G.isClear(ln) ? G.clearOk(ln.cw, ln.ch, ln.mm) : !!G.lineSize(ln).price;
    G.lightOkMm = mm => G.CLEAR.light.mms.includes(Number(mm));
    // سعر الإضاءة لمقاس وسُمك (مقرّب لأقرب 5). null لو السُمك ما بينوّرش أو المقاس بره الحدود.
    // سعر اللوحة المنوّرة كاملة (بالمسمارين الفضي) من جدول صاحب المحل
    G.litTotal = (ln) => {
        const mm = Number(ln.mm);
        if (!G.lightOkMm(mm) || !G.clearOk(ln.cw, ln.ch, mm)) return null;
        const pts = G.CLEAR.light.lit[mm], a = Number(ln.cw) * Number(ln.ch);
        let p;
        if (a <= pts[0][0]) p = pts[0][1];
        else {
            let i = 1; while (i < pts.length - 1 && pts[i][0] < a) i++;
            const [a0, p0] = pts[i - 1], [a1, p1] = pts[i];
            p = p0 + (p1 - p0) * (a - a0) / (a1 - a0);
        }
        return Math.round(p / 5) * 5;
    };
    // سعر الإضاءة نفسها = المنوّرة كاملة − (اللوحة + المسمارين الفضي)
    G.lightPrice = (ln) => {
        const t = G.litTotal(ln);
        if (t == null) return null;
        return t - G.clearPlatePrice(Number(ln.cw), Number(ln.ch), ln.mm) - G.CLEAR.screws * G.nailById('silver').unit;
    };
    G.lightText = ln => !ln.light ? 'من غير إضاءة' : `إضاءة 12 فولت — ${G.lightById(ln.lightColor).label}`;

    G.lineLabel = ln => {
        const t = ln.tpl === 'text' ? 'نص: ' + (ln.text || '') : ln.tpl === 'upload' ? 'تصميم العميل' : (G.templateById(ln.tpl) || {}).label || ln.tpl;
        return t;
    };
    // تفاصيل لوحة «أيقونة + كلام» للورشة
    G.tplDetail = ln => { const t = G.templateById(ln && ln.tpl); return t && t.icon ? ` (أيقونة + كلام «${t.text}»${t.en ? ` وتحته «${t.en}»` : ''})` : ''; };
    // الأيقونات الجانبية (بتتحط مع اللوحة الجاهزة أو النص، مش مع التصميم المرفوع). من غير زيادة في السعر.
    G.sideIcons = ln => ln && ln.tpl !== 'upload' ? { r: ln.iconR || null, l: ln.iconL || null } : { r: null, l: null };
    G.sideIconsText = (ln, nameOf) => {
        const si = G.sideIcons(ln), n = id => (nameOf ? nameOf(id) : id) || id, p = [];
        if (si.r) p.push('يمين: ' + n(si.r)); if (si.l) p.push('شمال: ' + n(si.l));
        return p.join(' — ');
    };

    // ---------- لوحة أكريليك شفاف للشركات ----------
    // «لوح إرشادية للشركات»: أكريليك شفاف أو أبيض 3 / 4 / 6 / 8 / 10 ملي، كتابة أسود أو ذهبي أو فضي،
    // بتتركب بمسمارين بصمة (سعرهم بيتضاف لوحده من نفس أسعار مسامير البصمة اللي فوق)، وإضاءة 12 فولت اختياري.
    // زرار «لوح إرشادية للشركات» بيفتح الشفاف على 6 ملي على طول (companyMm).
    // السعر: المساحة × (سعر لوح الشفاف + لوح خامة الكتابة + 1000 تقطيع + 500 مصاريف) ÷ مساحة اللوح، وبعدين +20%.
    // من غير دبل فيس (اللوحة بتتركب بالبصمة).
    G.CLEAR = {
        sheet: { long: 200, short: 130 },        // اللوح الخام 2 م × 1.30 م = أكبر لوحة شفاف بنعملها
        min: 5,
        inkSheet: 2000,                          // لوح خامة الكتابة (ذهبي مراية) 2 م × 1.30 م. الأسود والفضي بنفس السعر لحد ما يتأكد
        perSheet: 1000 + 500,                    // تقطيع + مصاريف لكل لوح (من غير دبل فيس)
        markup: 0.20,
        thicknesses: [
            { mm: 3, sheetPrice: 2600, maxLong: 30, maxShort: 20 },   // الـ3 ملي ما يعديش 30×20
            { mm: 4, sheetPrice: 3000, maxLong: 80, maxShort: 70 },   // الـ4 ملي ما يعديش 80×70
            { mm: 6, sheetPrice: 5000 },
            { mm: 8, sheetPrice: 7000 },
            { mm: 10, sheetPrice: 8000 }
        ],
        defaultMm: 6,
        companyMm: 6,
        inks: ['acrylic-black', 'gold-mirror', 'silver-mirror'],
        plates: [
            { id: 'clear', short: 'شفاف', label: 'أكريليك شفاف' },
            { id: 'white', short: 'أبيض', label: 'أكريليك أبيض' }
        ],
        screws: 2,
        // الإضاءة 12 فولت: بتتعمل في 6 و8 ملي بس، وسعرها بيزيد مع المقاس (شريط الليد على محيط اللوحة).
        // صاحب المحل (13 ديسمبر): المنوّرة 30×20 بالمسمارين الفضي = 955 في الـ6 ملي و1200 في الـ8 ملي.
        // أسعار المنوّرة من صاحب المحل (13 ديسمبر، مؤقتاً): سعر اللوحة كاملة بالإضاءة والمسمارين الفضي.
        // [المساحة بالسنتي المربع، السعر]: 30×20، 60×40، 100×70. بين النقط خط مستقيم حسب المساحة،
        // وأصغر من 30×20 بنفس سعر الـ30×20، وأكبر من 100×70 بنفس زيادة آخر خط.
        light: { mms: [6, 8], lit: {
            6: [[600, 1200], [2400, 2000], [7000, 4200]],
            8: [[600, 1500], [2400, 2300], [7000, 6500]]
        } },
        quickSizes: [[20, 10], [30, 20], [40, 30], [60, 40], [80, 60], [100, 70], [120, 80]]
    };
    G.LIGHTS = [
        { id: 'white', label: 'أبيض', color: '#eef6ff' },
        { id: 'warm', label: 'أبيض دافي (وورم)', color: '#ffc56e' },
        { id: 'blue', label: 'أزرق', color: '#2f8cff' },
        { id: 'red', label: 'أحمر', color: '#ff3b3b' },
        { id: 'green', label: 'أخضر', color: '#2fe07a' },
        { id: 'purple', label: 'بنفسجي', color: '#b25bff' },
        { id: 'rgb', label: 'RGB بريموت (تغيّر اللون بنفسك)', color: '#ff3bd4', rgb: true }
    ];
    G.lightById = id => G.LIGHTS.find(l => l.id === id) || G.LIGHTS[0];
    G.isClear = ln => !!ln && ln.kind === 'clear';
    G.clearThickness = mm => G.CLEAR.thicknesses.find(t => t.mm === Number(mm)) || G.CLEAR.thicknesses.find(t => t.mm === G.CLEAR.defaultMm);
    G.clearMax = mm => { const t = G.clearThickness(mm); return { long: t.maxLong || G.CLEAR.sheet.long, short: t.maxShort || G.CLEAR.sheet.short }; };
    G.clearOk = (w, h, mm) => {
        w = Number(w); h = Number(h);
        if (!(w >= G.CLEAR.min && h >= G.CLEAR.min)) return false;
        const m = G.clearMax(mm);
        return Math.max(w, h) <= m.long && Math.min(w, h) <= m.short;
    };
    G.clearPlate = id => G.CLEAR.plates.find(p => p.id === id) || G.CLEAR.plates[0];
    G.clearInk = id => G.CLEAR.inks.includes(id) ? id : 'gold-mirror';
    // سعر الشفاف للسنتي المربع حسب السُمك
    G.clearRate = mm => {
        const t = G.clearThickness(mm), S = G.CLEAR.sheet;
        return (t.sheetPrice + G.CLEAR.inkSheet + G.CLEAR.perSheet) * (1 + G.CLEAR.markup) / (S.long * S.short);
    };
    G.clearPlatePrice = (w, h, mm) => Math.round(w * h * G.clearRate(mm) / 5) * 5;

    // أبعاد الصورة المرفوعة تكفي ولا لأ
    G.uploadOk = (w, h) => Math.min(w, h) >= G.MIN_UPLOAD_SIDE;

    // تقسيم ملف الطباعة لحتت صغيرة عشان يترفع على Firebase
    G.chunk = (str, size) => {
        const out = [];
        for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
        return out;
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = G;
    else root.FK_SIGNS = G;
})(typeof window !== 'undefined' ? window : globalThis);
