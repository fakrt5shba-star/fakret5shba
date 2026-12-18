// أيقونات اللوح الإرشادية — رسم أصلي لفكرة خشبة، كلها بنفس الستايل (شكل مصمت + خط 5 على شبكة 64×64)
// بتتستخدم كماسك: الأسود بيبقى بلون الكتابة (ذهبي مراية، أسود، فضي…) واللي فاضي بيبان منه لون اللوحة.
// بيشتغل في المتصفح (window.FK_SIGN_ICONS) وفي الاختبارات (require)
(function (root) {
    const f = d => `<path d="${d}"/>`;
    const fe = d => `<path fill-rule="evenodd" d="${d}"/>`;
    const s = (d, w = 5) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}"/>`;
    const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    const cs = (x, y, r, w = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-width="${w}"/>`;
    const r = (x, y, w, h, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
    const sq = 'M14 6h36a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8z';      // مربع مدوّر
    const disc = 'M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56z';                                      // دايرة مليانة
    const inner = (art, k = .5) => `<g transform="translate(${32 - 32 * k} ${32 - 32 * k}) scale(${k})">${art}</g>`;
    // ممنوع: دايرة وشرطة فوق الرسمة
    const no = art => cs(32, 32, 27.5) + inner(art, .56) + s('M13 13 51 51');
    // تحذير: مثلث وجواه الرسمة
    const warn = art => s('M32 6 60 56H4z', 5) + `<g transform="translate(19 25) scale(.41)">${art}</g>`;

    const man = c(32, 10, 6.5) + f('M24 19h16a5 5 0 0 1 5 5v17h-5v19h-6V44h-4v16h-6V41h-5V24a5 5 0 0 1 5-5z');
    const woman = c(32, 10, 6.5) + f('M26 19h12a4 4 0 0 1 4 3l7 22h-8v16h-5V44h-4v16h-5V44h-8l7-22a4 4 0 0 1 4-3z');
    const runner = c(25, 9, 5.5) + s('M23 18 17 33M28 21l9 6M23 18l-9 6M17 33l9 9-2 13M17 33l-6 11-8 2', 5);
    const cig = r(4, 34, 42, 9, 2) + r(49, 34, 8, 9, 1.5) + s('M50 27c-4-4 4-7 0-11M57 27c-4-4 4-7 0-11', 3.5);
    const phone = f('M18 6c3 0 5 6 7 10 1 3-1 5-3 7 2 6 9 15 17 19 2-2 4-4 7-3 4 2 10 4 10 7 0 5-5 12-10 12C27 58 6 37 6 16 6 11 13 6 18 6z');
    const mobile = fe('M25 6h14a5 5 0 0 1 5 5v42a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5zM25 12v36h14V12z');
    const camera = fe('M8 18h12l4-6h16l4 6h12a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4zM32 22a12 12 0 1 0 0 24 12 12 0 1 0 0-24zM32 28a6 6 0 1 1 0 12 6 6 0 1 1 0-12z');
    const fork = s('M16 6v15a6 6 0 0 0 12 0V6M22 6v52', 4.5) + f('M40 6c9 4 11 15 11 25h-6v27h-6V6z');
    const elevator = s('M12 6h40v52H12z', 4) + f('M23 27l9-11 9 11z') + f('M23 37l9 11 9-11z');
    const cup = f('M10 22h36v15a15 15 0 0 1-15 15h-6a15 15 0 0 1-15-15z') + s('M46 26h3a6 6 0 0 1 0 12h-3', 4.5) + s('M22 7c-3 4 3 6 0 10M33 7c-3 4 3 6 0 10', 3.5) + r(8, 55, 40, 4, 2);
    const drop = f('M32 4c10 16 18 26 18 36a18 18 0 0 1-36 0c0-10 8-20 18-36z');
    const dog = f('M10 30c0-6 4-10 10-10h16l6-9 5 2-1 9 9 4-2 7h-6v19h-6V41H24v11h-6V37c-4-1-8-3-8-7z');
    const shoe = f('M5 40c0-7 2-15 6-19h10c1 6 6 9 12 10l18 3c6 1 9 5 9 10v6H5z');
    const hand = r(19, 30, 28, 28, 9) + r(19, 12, 6, 26, 3) + r(26, 6, 6, 30, 3) + r(33, 8, 6, 28, 3) + r(40, 13, 6, 24, 3) + `<rect x="6" y="30" width="6" height="22" rx="3" transform="rotate(-35 9 41)"/>`;
    const speaker = f('M7 24h11l14-12v40L18 40H7z') + s('M40 23c4 6 4 12 0 18M48 16c8 10 8 22 0 32', 4.5);

    const I = [
        // لوائح طوارئ وحريق
        { id: 'fire-ext', label: 'طفاية حريق', cat: 'طوارئ', k: 'fire extinguisher طفايه', svg: r(23, 22, 18, 36, 5) + r(27, 14, 10, 9, 2) + s('M32 14V8h11', 4.5) + s('M23 27c-8 2-11 10-9 19', 4) + f('M9 44h9l-2 9h-5z') },
        { id: 'fire-alarm', label: 'إنذار حريق', cat: 'طوارئ', k: 'fire alarm bell جرس', svg: f('M32 7a3 3 0 0 1 3 3v2a15 15 0 0 1 12 15v12l5 6H12l5-6V27a15 15 0 0 1 12-15v-2a3 3 0 0 1 3-3z') + c(32, 52, 5) + s('M7 23a26 26 0 0 1 6-11', 4) + s('M57 23a26 26 0 0 0-6-11', 4) },
        { id: 'fire-hose', label: 'خرطوم حريق', cat: 'طوارئ', k: 'fire hose reel', svg: cs(28, 30, 21) + cs(28, 30, 11.5) + c(28, 30, 4) + s('M49 30h6v16', 5) + f('M51 44h9l-2 13h-5z') },
        { id: 'flame', label: 'نار', cat: 'طوارئ', k: 'fire flame حريق', svg: f('M33 4c2 10 15 16 15 33a16 16 0 0 1-32 0c0-8 4-14 9-17 0 6 2 9 5 10-2-10 1-18 3-26z') },
        { id: 'exit', label: 'مخرج طوارئ', cat: 'طوارئ', k: 'emergency exit مخرج', svg: s('M42 6h16v52H42', 4) + r(48, 30, 4, 4, 1) + runner },
        { id: 'assembly', label: 'نقطة تجمع', cat: 'طوارئ', k: 'assembly point تجمع', svg: c(32, 22, 4.5) + f('M27 29h10v11h-2v11h-6V40h-2z') + c(21, 27, 3.8) + f('M17 33h8v8h-1.5v9h-5v-9H17z') + c(43, 27, 3.8) + f('M39 33h8v8h-1.5v9h-5v-9H39z') + s('M5 5l9 9M59 5l-9 9M5 59l9-9M59 59l-9-9', 4) + s('M14 7v7H7M50 7v7h7M14 57v-7H7M50 57v-7h7', 4) },
        { id: 'first-aid', label: 'إسعافات أولية', cat: 'طوارئ', k: 'first aid اسعاف', svg: fe(sq + 'M27 16v11H16v10h11v11h10V37h11V27H37V16z') },
        { id: 'emergency-phone', label: 'هاتف طوارئ', cat: 'طوارئ', k: 'emergency phone تليفون', svg: phone },
        { id: 'break-glass', label: 'اكسر الزجاج', cat: 'طوارئ', k: 'break glass hammer شاكوش', svg: `<g transform="rotate(-35 32 32)">${r(16, 8, 32, 13, 3) + r(28, 21, 8, 37, 3)}</g>` + s('M44 46l12-4M46 54l10 4M40 56l3 6', 3.5) },
        { id: 'no-elevator', label: 'لا تستخدم المصعد', cat: 'طوارئ', k: 'no lift elevator fire', svg: no(elevator) },
        { id: 'stairs', label: 'سلم', cat: 'طوارئ', k: 'stairs درج', svg: s('M6 55h13V43h13V31h13V19h13', 6) },
        { id: 'arrow-r', label: 'سهم يمين', cat: 'أسهم', k: 'arrow right', svg: f('M4 25h33V11l23 21-23 21V39H4z') },
        { id: 'arrow-l', label: 'سهم شمال', cat: 'أسهم', k: 'arrow left', svg: f('M60 25H27V11L4 32l23 21V39h33z') },
        { id: 'arrow-u', label: 'سهم فوق', cat: 'أسهم', k: 'arrow up', svg: f('M25 60V27H11L32 4l21 23H39v33z') },
        { id: 'arrow-d', label: 'سهم تحت', cat: 'أسهم', k: 'arrow down', svg: f('M25 4v33H11l21 23 21-23H39V4z') },
        { id: 'arrow-ur', label: 'سهم مايل', cat: 'أسهم', k: 'arrow diagonal', svg: `<g transform="rotate(-45 32 32)">${f('M4 25h33V11l23 21-23 21V39H4z')}</g>` },
        // تحذير
        { id: 'warning', label: 'تنبيه', cat: 'تحذير', k: 'warning caution انتباه', svg: warn(f('M26 6h12l-2 34h-8z') + c(32, 52, 6)) },
        { id: 'voltage', label: 'خطر كهرباء', cat: 'تحذير', k: 'high voltage danger electricity', svg: warn(f('M38 2 14 36h14l-6 26 26-38H34l8-22z')) },
        { id: 'wet-floor', label: 'أرضية مبللة', cat: 'تحذير', k: 'wet floor slippery زحلقة', svg: warn(c(24, 10, 7) + s('M26 20l8 16-12 12M34 36l14 4M26 20l16-2M8 60h48', 7)) },
        { id: 'hot', label: 'سطح ساخن', cat: 'تحذير', k: 'hot surface سخن', svg: warn(s('M14 52c-6-8 6-16 0-24s6-16 0-22M32 52c-6-8 6-16 0-24s6-16 0-22M50 52c-6-8 6-16 0-24s6-16 0-22', 7)) },
        { id: 'cctv', label: 'كاميرا مراقبة', cat: 'تحذير', k: 'cctv camera مراقب', svg: f('M5 19 44 11l4 15-39 8z') + r(2, 22, 6, 8, 2) + s('M40 27l4 13h13', 5) + r(54, 32, 6, 16, 2) },
        { id: 'eye', label: 'انتبه', cat: 'تحذير', k: 'eye attention watch', svg: fe('M32 14c14 0 24 10 28 18-4 8-14 18-28 18S8 40 4 32c4-8 14-18 28-18zM32 22a10 10 0 1 0 0 20 10 10 0 1 0 0-20z') + c(32, 32, 5) },
        // ممنوعات
        { id: 'no-smoking', label: 'ممنوع التدخين', cat: 'ممنوع', k: 'no smoking سجاير', svg: no(cig) },
        { id: 'smoking', label: 'مكان التدخين', cat: 'ممنوع', k: 'smoking area', svg: cig },
        { id: 'no-phone', label: 'ممنوع الموبايل', cat: 'ممنوع', k: 'no phone mobile', svg: no(mobile) },
        { id: 'no-food', label: 'ممنوع الأكل', cat: 'ممنوع', k: 'no food drink', svg: no(fork) },
        { id: 'no-entry', label: 'ممنوع الدخول', cat: 'ممنوع', k: 'no entry stop', svg: fe(disc + 'M13 27v10h38V27z') },
        { id: 'staff-only', label: 'لغير العاملين', cat: 'ممنوع', k: 'staff only authorized', svg: no(man) },
        { id: 'no-photo', label: 'ممنوع التصوير', cat: 'ممنوع', k: 'no photo camera', svg: no(camera) },
        { id: 'no-pets', label: 'ممنوع الحيوانات', cat: 'ممنوع', k: 'no pets dog كلب', svg: no(dog) },
        { id: 'no-shoes', label: 'ممنوع الحذاء', cat: 'ممنوع', k: 'no shoes جزمه', svg: no(shoe) },
        { id: 'quiet', label: 'برجاء الهدوء', cat: 'ممنوع', k: 'quiet silence no noise', svg: no(speaker) },
        { id: 'no-touch', label: 'ممنوع اللمس', cat: 'ممنوع', k: 'do not touch hand', svg: no(hand) },
        // خدمات وحمامات
        { id: 'man', label: 'رجال', cat: 'خدمات', k: 'men male', svg: man },
        { id: 'woman', label: 'سيدات', cat: 'خدمات', k: 'women female', svg: woman },
        { id: 'man-woman', label: 'رجال وسيدات', cat: 'خدمات', k: 'toilet wc both', svg: `<g transform="translate(-2 6) scale(.82)">${man.replace('cx="32"', 'cx="22"').replace('M24 19h16a5 5 0 0 1 5 5v17h-5v19h-6V44h-4v16h-6V41h-5V24a5 5 0 0 1 5-5z', 'M14 19h16a5 5 0 0 1 5 5v17h-5v19h-6V44h-4v16h-6V41H9V24a5 5 0 0 1 5-5z')}</g>` + `<g transform="translate(14 6) scale(.82)">${woman.replace('cx="32"', 'cx="46"').replace('M26 19h12a4 4 0 0 1 4 3l7 22h-8v16h-5V44h-4v16h-5V44h-8l7-22a4 4 0 0 1 4-3z', 'M40 19h12a4 4 0 0 1 4 3l7 22h-8v16h-5V44h-4v16h-5V44h-8l7-22a4 4 0 0 1 4-3z')}</g>` + r(30, 6, 4, 52, 2) },
        { id: 'wheelchair', label: 'ذوي الهمم', cat: 'خدمات', k: 'wheelchair accessible disabled', svg: c(26, 9, 5.5) + s('M25 18v17h14l6 15h6M25 26h11', 5.5) + s('M17 31a13 13 0 1 0 20 15', 5) },
        { id: 'baby', label: 'رعاية طفل', cat: 'خدمات', k: 'baby stroller kids اطفال', svg: f('M10 14a22 22 0 0 1 22 22H10z') + f('M10 36h40l-4 10H14z') + s('M50 36V20h7', 4.5) + c(18, 54, 5) + c(42, 54, 5) },
        { id: 'sink', label: 'حوض / وضوء', cat: 'خدمات', k: 'sink tap faucet wudu وضوء', svg: s('M14 21h22a8 8 0 0 1 8 8v3', 6) + r(8, 14, 10, 14, 2) + f('M44 37c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z') + r(4, 56, 56, 5, 2) },
        { id: 'shower', label: 'دش', cat: 'خدمات', k: 'shower', svg: s('M12 60V14a8 8 0 0 1 16 0v4', 5) + f('M16 22a12 12 0 0 1 24 0z') + c(20, 32, 2.5) + c(28, 34, 2.5) + c(36, 32, 2.5) + c(22, 42, 2.5) + c(30, 44, 2.5) + c(38, 42, 2.5) },
        { id: 'mosque', label: 'مسجد / مصلى', cat: 'خدمات', k: 'mosque prayer صلاة مصلى', svg: fe('M32 12c10 6 17 12 17 23H15c0-11 7-17 17-23zM15 37h34v21H15zM28 46a4 4 0 0 1 8 0v12h-8z') + r(4, 22, 6, 36, 1) + f('M4 22l3-8 3 8z') + r(54, 22, 6, 36, 1) + f('M54 22l3-8 3 8z') + f('M32 2a4 4 0 1 0 3 7 3 3 0 1 1-3-7z') },
        { id: 'coffee', label: 'كافيه', cat: 'خدمات', k: 'coffee tea cafe قهوة شاي', svg: cup },
        { id: 'restaurant', label: 'مطعم', cat: 'خدمات', k: 'restaurant food fork knife اكل', svg: fork },
        { id: 'kitchen', label: 'مطبخ', cat: 'خدمات', k: 'kitchen pot cooking طبخ', svg: f('M10 27h44v17a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12z') + r(3, 27, 7, 5, 2) + r(54, 27, 7, 5, 2) + r(8, 20, 48, 4, 2) + r(27, 13, 10, 6, 3) },
        { id: 'water', label: 'مياه شرب', cat: 'خدمات', k: 'drinking water drop مية', svg: drop },
        { id: 'trash', label: 'سلة مهملات', cat: 'خدمات', k: 'trash bin garbage زبالة', svg: fe('M16 20h32l-3 38H19zM24 26v26h4V26zM36 26v26h4V26z') + r(12, 12, 40, 5, 2) + r(26, 6, 12, 6, 2) },
        { id: 'keep-clean', label: 'حافظ على النظافة', cat: 'خدمات', k: 'keep clean litter', svg: c(17, 9, 5.5) + s('M17 17v18l-6 21M17 35l6 21M17 22l14 7', 5) + f('M38 34h19l-2 24H40z') + r(36, 29, 23, 4, 2) + `<rect x="32" y="20" width="6" height="6" rx="1" transform="rotate(20 35 23)"/>` },
        { id: 'elevator', label: 'مصعد', cat: 'خدمات', k: 'elevator lift اسانسير', svg: elevator },
        { id: 'parking', label: 'موقف سيارات', cat: 'خدمات', k: 'parking P جراج', svg: fe(sq + 'M22 16v32h7V38h7a11 11 0 0 0 0-22zM29 22h6a5 5 0 0 1 0 10h-6z') },
        { id: 'car', label: 'سيارة', cat: 'خدمات', k: 'car عربية', svg: fe('M10 32l6-14a6 6 0 0 1 6-4h20a6 6 0 0 1 6 4l6 14v16h-6v6h-8v-6H24v6h-8v-6h-6zM19 30h26l-4-10H23zM14 36v5h7v-5zM43 36v5h7v-5z') },
        { id: 'wifi', label: 'واي فاي', cat: 'خدمات', k: 'wifi internet', svg: s('M7 26a35 35 0 0 1 50 0M15 34a23 23 0 0 1 34 0M23 42a11 11 0 0 1 18 0', 5) + c(32, 52, 4.5) },
        { id: 'info', label: 'استعلامات', cat: 'خدمات', k: 'info information', svg: fe(disc + 'M28 26v22h8V26zM32 12a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9z') },
        { id: 'reception', label: 'استقبال', cat: 'خدمات', k: 'reception desk bell', svg: f('M8 46a24 24 0 0 1 48 0z') + r(3, 49, 58, 6, 2) + r(27, 14, 10, 6, 3) },
        { id: 'phone', label: 'تليفون', cat: 'خدمات', k: 'phone call telephone', svg: phone },
        { id: 'bed', label: 'استراحة', cat: 'خدمات', k: 'bed rest room سرير', svg: f('M6 18h6v20h46v18h-6v-8H12v8H6z') + c(20, 30, 5) + f('M28 25h22a8 8 0 0 1 8 8v2H28z') },
        { id: 'clock', label: 'مواعيد', cat: 'خدمات', k: 'clock time hours ساعة انتظار', svg: fe(disc + 'M32 10a22 22 0 1 0 0 44 22 22 0 1 0 0-44z') + s('M32 18v15l10 6', 5) },
        { id: 'cart', label: 'مشتريات', cat: 'خدمات', k: 'shopping cart', svg: s('M3 10h8l8 30h31l6-20H15', 5) + c(23, 50, 5) + c(46, 50, 5) },
        // مكاتب
        { id: 'door', label: 'باب / غرفة', cat: 'مكاتب', k: 'door room', svg: fe('M14 4h36v56H14zM41 32a3 3 0 1 0 6 0 3 3 0 1 0-6 0z') },
        { id: 'key', label: 'مفتاح', cat: 'مكاتب', k: 'key', svg: cs(19, 32, 11, 6) + s('M30 32h28M50 32v10M42 32v7', 6) },
        { id: 'lock', label: 'مغلق / خاص', cat: 'مكاتب', k: 'lock private', svg: fe('M13 28h38v30H13zM30 38v10h4V38z') + s('M22 28v-8a10 10 0 0 1 20 0v8', 6) },
        { id: 'laptop', label: 'كمبيوتر', cat: 'مكاتب', k: 'laptop computer it', svg: fe('M12 12h40a3 3 0 0 1 3 3v27H9V15a3 3 0 0 1 3-3zM15 18v18h34V18z') + f('M2 46h60l-4 8H6z') },
        { id: 'meeting', label: 'اجتماعات', cat: 'مكاتب', k: 'meeting people team', svg: c(14, 18, 5.5) + c(32, 14, 6) + c(50, 18, 5.5) + f('M5 34a9 9 0 0 1 18 0z') + f('M22 30a10 10 0 0 1 20 0z') + f('M41 34a9 9 0 0 1 18 0z') + r(4, 37, 56, 6, 2) + r(10, 43, 5, 16, 1) + r(49, 43, 5, 16, 1) },
        { id: 'money', label: 'الخزينة', cat: 'مكاتب', k: 'cashier money cash فلوس خزنة', svg: fe('M4 16h56v32H4zM32 22a10 10 0 1 0 0 20 10 10 0 1 0 0-20zM10 22v6h6v-6zM48 36v6h6v-6z') },
        { id: 'card', label: 'الدفع بالكارت', cat: 'مكاتب', k: 'card payment visa', svg: fe('M8 12h48a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4zM4 21v8h56v-8zM10 39v5h16v-5z') },
        { id: 'mail', label: 'بريد', cat: 'مكاتب', k: 'mail email', svg: s('M6 14h52v36H6zM6 15l26 20 26-20', 5) },
        { id: 'home', label: 'الرئيسية', cat: 'مكاتب', k: 'home house', svg: f('M32 6l28 24h-8v28H38V42H26v16H12V30H4z') },
        { id: 'book', label: 'مكتبة', cat: 'مكاتب', k: 'library book', svg: f('M4 12c10 0 20 2 26 8v38c-6-6-16-8-26-8zM60 12c-10 0-20 2-26 8v38c6-6 16-8 26-8z') },
        { id: 'box', label: 'مخزن', cat: 'مكاتب', k: 'store box warehouse', svg: fe('M32 4l26 12v32L32 60 6 48V16zM32 12 15 20l17 8 17-8z') },
        { id: 'snow', label: 'تكييف', cat: 'مكاتب', k: 'ac air conditioning snow', svg: s('M32 4v56M8 18l48 28M8 46l48-28M26 8l6 6 6-6M26 56l6-6 6 6', 5) },
        // عيادات
        { id: 'hospital', label: 'مستشفى', cat: 'عيادات', k: 'hospital H', svg: fe(sq + 'M18 16v32h8V36h12v12h8V16h-8v12H26V16z') },
        { id: 'tooth', label: 'أسنان', cat: 'عيادات', k: 'dental tooth سنان', svg: f('M18 6c6 0 9 3 14 3s8-3 14-3c8 0 12 7 12 15 0 10-4 14-6 22-2 9-3 15-7 15s-5-14-13-14-9 14-13 14-5-6-7-15c-2-8-6-12-6-22 0-8 4-15 12-15z') },
        { id: 'pill', label: 'صيدلية', cat: 'عيادات', k: 'pharmacy pill medicine دوا', svg: fe('M16 47a11 11 0 0 1 0-15l16-16a11 11 0 0 1 15 15L31 47a11 11 0 0 1-15 0zM24 36 36 24l-4-4-12 12z') },
        { id: 'flask', label: 'معمل', cat: 'عيادات', k: 'lab flask تحاليل', svg: f('M24 6h16v4h-3v14l15 26a6 6 0 0 1-5 8H17a6 6 0 0 1-5-8l15-26V10h-3z') },
        { id: 'heart', label: 'قلب', cat: 'عيادات', k: 'heart love', svg: f('M32 56C12 42 4 31 4 21 4 13 10 8 17 8c6 0 11 4 15 9 4-5 9-9 15-9 7 0 13 5 13 13 0 10-8 21-28 35z') },
        // متنوع
        { id: 'check', label: 'صح', cat: 'متنوع', k: 'check ok yes', svg: s('M9 34l15 15 31-31', 8) },
        { id: 'cross', label: 'غلط', cat: 'متنوع', k: 'x no wrong', svg: s('M14 14l36 36M50 14 14 50', 8) },
        { id: 'star', label: 'نجمة', cat: 'متنوع', k: 'star vip', svg: f('M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z') },
        { id: 'bulb', label: 'لمبة', cat: 'متنوع', k: 'light bulb idea', svg: f('M32 4a18 18 0 0 1 10 33v7H22v-7A18 18 0 0 1 32 4z') + r(22, 47, 20, 4, 2) + r(25, 54, 14, 5, 2.5) }
    ];

    const G = { ICONS: I };
    G.CATS = ['طوارئ', 'تحذير', 'ممنوع', 'خدمات', 'مكاتب', 'عيادات', 'أسهم', 'متنوع'];
    G.byId = id => I.find(x => x.id === id) || null;
    G.svg = (id, fill = '#000') => { const x = G.byId(id); return x ? `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64" fill="${fill}" stroke-linecap="round" stroke-linejoin="round">${x.svg.replace(/stroke="#000"/g, `stroke="${fill}"`)}</svg>` : ''; };
    // رابط data: للماسك (CSS mask) ولرسم الكانفاس
    G.uri = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(G.svg(id));
    G.search = (q, cat) => { q = String(q || '').trim().toLowerCase(); return I.filter(x => (!cat || cat === 'all' || x.cat === cat) && (!q || x.label.includes(q) || x.k.toLowerCase().includes(q) || x.id.includes(q))); };

    if (typeof module !== 'undefined' && module.exports) module.exports = G;
    else root.FK_SIGN_ICONS = G;
})(typeof window !== 'undefined' ? window : globalThis);
