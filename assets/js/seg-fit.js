// فك وتركيب القماش بالإيد: القماش فيه جلدة سيليكون مخيطة على أطرافه، والجلدة بتدخل في مجرى فريم الألومنيوم.
// العميل بيسحب بصباعه أو بالماوس: لبرّه يطلّع الجلدة جنب جنب، ولجوه يرجّعها. والقماش وهو سايب بيتحرك كأن فيه هوا.
(function (root) {
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    const EDGES = ['top', 'right', 'bottom', 'left'];
    const EDGE_NAME = { top: 'فوق', right: 'الجنب اليمين', bottom: 'تحت', left: 'الجنب الشمال' };

    // ---------- الحسابات (من غير رسم، عشان تتجرّب لوحدها) ----------
    // كل جنب: z = قد إيه من الجلدة طالع من المجرى (0 داخل كله، 1 طالع كله)، from = الطرف اللي بدأنا منه
    function newState() { return { edges: EDGES.map(n => ({ n, z: 0, from: 0 })), active: -1 }; }
    // s = مكان النقطة على طول الجنب (0..1)
    function relAt(e, s) {
        const soft = 0.18, ss = e.from ? 1 - s : s;
        return smooth((e.z * (1 + soft) - ss) / soft);
    }
    // u, v من 0 لـ 1 جوه القماش، wpx/hpx مقاس القماش بالبيكسل
    function edgeCoord(n, u, v) {
        if (n === 'top') return { s: u, d: v, len: 'w', dist: 'h' };
        if (n === 'bottom') return { s: u, d: 1 - v, len: 'w', dist: 'h' };
        if (n === 'left') return { s: v, d: u, len: 'h', dist: 'w' };
        return { s: v, d: 1 - u, len: 'h', dist: 'w' };
    }
    function looseness(st, u, v, wpx, hpx) {
        const fall = 0.42 * Math.min(wpx, hpx);
        let L = 0;
        st.edges.forEach(e => {
            if (e.z <= 0) return;
            const c = edgeCoord(e.n, u, v), dpx = c.d * (c.dist === 'w' ? wpx : hpx);
            const w = Math.pow(clamp(1 - dpx / fall, 0, 1), 2);
            L = Math.max(L, relAt(e, c.s) * w);
        });
        const G = totalOut(st) / 4;
        return 1 - (1 - L) * (1 - G * 0.85);
    }
    const totalOut = st => st.edges.reduce((a, e) => a + e.z, 0);
    // أقرب جنب للصباع من الجناب اللي لسه ممكن تتحرك في الاتجاه ده.
    // hint اختياري {w, h, mx, my}: مقاس الفريم بالبيكسل واتجاه السحب، عشان الجنب
    // اللي الصباع رايح ناحيته هو اللي يتفك (لبرّه) أو يتركّب (لجوه)
    const NORMAL = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
    function pickEdge(st, dir, px, py, hint) {
        const cands = st.edges.map((e, i) => i).filter(i => dir > 0 ? st.edges[i].z < 1 : st.edges[i].z > 0);
        if (!cands.length) return -1;
        if (px == null) return cands[0];
        const W = hint && hint.w || 1, H = hint && hint.h || 1;
        const d = { top: py * H, bottom: (1 - py) * H, left: px * W, right: (1 - px) * W };
        const m = hint ? Math.hypot(hint.mx || 0, hint.my || 0) : 0;
        const bonus = m > 0 ? 0.6 * Math.min(W, H) : 0;
        const score = i => {
            const n = st.edges[i].n, nv = NORMAL[n];
            const along = m > 0 ? (hint.mx * nv[0] + hint.my * nv[1]) / m * dir : 0;
            return d[n] - bonus * Math.max(0, along);
        };
        cands.sort((a, b) => score(a) - score(b));
        return cands[0];
    }
    // يحرّك الجلدة: amount موجب = فك، سالب = تركيب. px/py مكان الصباع (0..1) أو null
    function advance(st, amount, px, py, hint) {
        let left = Math.abs(amount); const dir = Math.sign(amount);
        let guard = 8;
        while (left > 1e-6 && guard--) {
            let a = st.active;
            if (a < 0 || (dir > 0 ? st.edges[a].z >= 1 : st.edges[a].z <= 0)) {
                a = pickEdge(st, dir, px, py, hint);
                st.active = a;
                if (a < 0) break;
                const e = st.edges[a];
                // الجلدة بتبدأ تطلع (أو تدخل) من الطرف القريب من الصباع
                if (px != null && ((dir > 0 && e.z === 0) || (dir < 0 && e.z === 1))) {
                    const s = edgeCoord(e.n, px, py).s;
                    e.from = dir > 0 ? (s > 0.5 ? 1 : 0) : (s > 0.5 ? 0 : 1);
                }
            }
            const e = st.edges[a];
            const room = dir > 0 ? 1 - e.z : e.z, take = Math.min(room, left);
            e.z = clamp(e.z + dir * take, 0, 1); left -= take;
        }
        return st;
    }

    // ---------- الرسم ----------
    function create(opts) {
        const scene = opts.scene;
        const cv = document.createElement('canvas'); cv.className = 'seg-canvas'; cv.setAttribute('aria-hidden', 'true');
        scene.appendChild(cv);
        const ctx = cv.getContext('2d');
        const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const st = newState();
        let R = null, on = false, raf = 0, t0 = performance.now(), tex = null, texKey = '';
        let auto = 0, grab = null, gx = 0, gy = 0, lastOut = -1;
        const N = 14, M = 18; // تقسيم القماش
        // ضل ونور التموّج: صورة صغيرة نقطة لكل ركن، بتتمد ناعمة فوق الصورة
        const shadeCv = document.createElement('canvas'); shadeCv.width = N + 1; shadeCv.height = M + 1;
        const shadeCtx = shadeCv.getContext('2d'), shadeData = shadeCtx.createImageData(N + 1, M + 1);
        const work = document.createElement('canvas'), wctx = work.getContext('2d');

        function size() {
            const r = scene.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1);
            cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
            cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        // الصورة اللي على القماش
        function buildTexture() {
            const src = opts.image(), key = (src && src.url ? src.url.slice(-64) + src.url.length : 'none') + '|' + Math.round(R.w) + 'x' + Math.round(R.h);
            if (key === texKey && tex) return;
            texKey = key;
            const k = Math.min(2, 900 / Math.max(R.w, R.h)) * Math.min(2, root.devicePixelRatio || 1);
            const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(R.w * k)); c.height = Math.max(2, Math.round(R.h * k));
            const g = c.getContext('2d');
            g.fillStyle = '#E8E8E4'; g.fillRect(0, 0, c.width, c.height);
            const paintText = () => {
                g.fillStyle = '#6b6c71'; g.textAlign = 'center'; g.textBaseline = 'middle';
                g.font = `800 ${Math.round(c.width * 0.11)}px Cairo, Tahoma, sans-serif`;
                g.fillText('صورتك', c.width / 2, c.height * 0.46);
                g.font = `700 ${Math.round(c.width * 0.07)}px Cairo, Tahoma, sans-serif`;
                g.fillText('هتتطبع هنا', c.width / 2, c.height * 0.56);
            };
            tex = c;
            if (!src || !src.url) { paintText(); return; }
            const im = new Image();
            im.onload = () => {
                // نفس "cover" اللي في الرسمة 3D
                const s = Math.max(c.width / im.naturalWidth, c.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
                g.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h);
                kick();
            };
            im.src = src.url;
        }

        // يرسم مثلث من الصورة على مثلث في الشاشة
        function tri(img, s0x, s0y, s1x, s1y, s2x, s2y, d0x, d0y, d1x, d1y, d2x, d2y) {
            // نكبّر المثلث شعرة عشان ميبانش خط بين المثلثات
            const cx = (d0x + d1x + d2x) / 3, cy = (d0y + d1y + d2y) / 3;
            const gr = (x, y) => { const vx = x - cx, vy = y - cy, l = Math.hypot(vx, vy) || 1; return [x + vx / l * 1.1, y + vy / l * 1.1]; };
            const g0 = gr(d0x, d0y), g1 = gr(d1x, d1y), g2 = gr(d2x, d2y);
            ctx.save(); ctx.beginPath();
            ctx.moveTo(g0[0], g0[1]); ctx.lineTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.closePath(); ctx.clip();
            const den = s0x * (s2y - s1y) - s1x * s2y + s2x * s1y + (s1x - s2x) * s0y;
            if (Math.abs(den) < 1e-9) { ctx.restore(); return; }
            const a = -(s0y * (d2x - d1x) - s1y * d2x + s2y * d1x + (s1y - s2y) * d0x) / den;
            const b = (s1y * d2y + s0y * (d1y - d2y) - s2y * d1y + (s2y - s1y) * d0y) / den;
            const c = (s0x * (d2x - d1x) - s1x * d2x + s2x * d1x + (s1x - s2x) * d0x) / den;
            const d = -(s1x * d2y + s0x * (d1y - d2y) - s2x * d1y + (s2x - s1x) * d0y) / den;
            const e = (s0x * (s2y * d1x - s1y * d2x) + s0y * (s1x * d2x - s2x * d1x) + (s2x * s1y - s1x * s2y) * d0x) / den;
            const f = (s0x * (s2y * d1y - s1y * d2y) + s0y * (s1x * d2y - s2x * d1y) + (s2x * s1y - s1x * s2y) * d0y) / den;
            ctx.transform(a, b, c, d, e, f);
            ctx.drawImage(img, 0, 0);
            ctx.restore();
        }

        function draw(now) {
            raf = 0;
            if (!on || !R) return;
            const t = (now - t0) / 1000, lit = opts.lit();
            // الحركة الأوتوماتيك (زراير فكّه / ركّبه)
            if (auto) {
                const speed = 1.15 / 60;
                advance(st, auto * speed, null, null);
                const out = totalOut(st);
                if ((auto > 0 && out >= 4) || (auto < 0 && out <= 0)) auto = 0;
            }
            // الصباع بيرجع مكانه بالراحة لما تسيبه
            if (!grab) { gx *= 0.86; gy *= 0.86; }
            const W = scene.clientWidth, H = scene.clientHeight;
            ctx.clearRect(0, 0, W, H);
            const ring = clamp(R.w * 0.05, 5, 14), groove = ring * 0.55;
            // الفريم الألومنيوم
            const alu = ctx.createLinearGradient(R.x, 0, R.x + R.w, 0);
            if (lit) { alu.addColorStop(0, '#3A3C41'); alu.addColorStop(0.45, '#7C7F86'); alu.addColorStop(1, '#45474D'); }
            else { alu.addColorStop(0, '#8D9097'); alu.addColorStop(0.45, '#D9DCE0'); alu.addColorStop(1, '#A4A7AD'); }
            ctx.fillStyle = alu; ctx.fillRect(R.x, R.y, R.w, R.h);
            // جوه الفريم: لمبات الـ LED
            const ix = R.x + ring, iy = R.y + ring, iw = R.w - 2 * ring, ih = R.h - 2 * ring;
            if (lit) {
                const gl = ctx.createRadialGradient(ix + iw / 2, iy + ih / 2, 2, ix + iw / 2, iy + ih / 2, Math.max(iw, ih) * 0.7);
                gl.addColorStop(0, '#FFFDF6'); gl.addColorStop(0.7, '#F4EEDF'); gl.addColorStop(1, '#D9D2C1');
                ctx.fillStyle = gl;
            } else ctx.fillStyle = '#2B2C30';
            ctx.fillRect(ix, iy, iw, ih);
            const dots = Math.max(6, Math.round(ih / 9));
            for (let i = 0; i < dots; i++) {
                const y = iy + (i + 0.5) * ih / dots;
                [ix + 3, ix + iw - 3].forEach(x => {
                    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2);
                    ctx.fillStyle = lit ? '#FFFFFF' : '#5B5D63'; ctx.fill();
                });
            }
            // المجرى اللي الجلدة بتدخل فيه
            ctx.strokeStyle = lit ? 'rgba(0,0,0,.85)' : 'rgba(30,30,34,.85)'; ctx.lineWidth = Math.max(1.5, ring * 0.22);
            ctx.strokeRect(R.x + groove, R.y + groove, R.w - 2 * groove, R.h - 2 * groove);

            // القماش
            const fx = R.x + groove, fy = R.y + groove, fw = R.w - 2 * groove, fh = R.h - 2 * groove;
            const out = totalOut(st), drift = smooth((out - 3.2) / 0.8);
            const amp = (reduce ? 0.35 : 1) * 0.045 * Math.min(fw, fh), w1 = 2.1, w2 = 1.55;
            const ccx = fx + fw / 2, ccy = fy + fh / 2;
            const P = new Array((N + 1) * (M + 1)), Ls = new Array(P.length), Sh = new Array(P.length);
            for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
                const u = i / N, v = j / M, x0 = fx + u * fw, y0 = fy + v * fh;
                const L = looseness(st, u, v, fw, fh);
                const ph = t * w1 + u * 5.2 + v * 3.4, ph2 = t * w2 + v * 4.6 - u * 2.2;
                let x = x0 + amp * L * Math.sin(ph) + 0.05 * L * (x0 - ccx);
                let y = y0 + amp * 0.55 * L * Math.sin(ph2) + 0.04 * L * (y0 - ccy) + L * L * fh * 0.025;
                // اللي القماش بيقع لما الجلدة تطلع كلها
                x += drift * (fw * 0.07 + Math.sin(t * 1.3) * fw * 0.01);
                y += drift * fh * 0.17;
                // الحتة اللي ماسكها بصباعك بتتشد معاه
                if (gx || gy) {
                    const gu = grab ? grab.u : lastGU, gv = grab ? grab.v : lastGV;
                    const dd = (Math.pow((u - gu) * fw, 2) + Math.pow((v - gv) * fh, 2)) / Math.pow(0.35 * Math.min(fw, fh), 2);
                    const k = Math.exp(-dd) * (0.25 + 0.75 * L);
                    x += gx * k; y += gy * k;
                }
                const idx = j * (N + 1) + i;
                P[idx] = [x, y]; Ls[idx] = L; Sh[idx] = L * Math.cos(ph);
            }
            const tw = tex.width, th = tex.height;
            let img = tex;
            if (Sh.some(x => Math.abs(x) > 0.01)) {
                const dd = shadeData.data;
                for (let q = 0; q < Sh.length; q++) {
                    const g = clamp(Math.round(128 - Sh[q] * 95), 0, 255);
                    dd[q * 4] = dd[q * 4 + 1] = dd[q * 4 + 2] = g; dd[q * 4 + 3] = 255;
                }
                shadeCtx.putImageData(shadeData, 0, 0);
                if (work.width !== tw || work.height !== th) { work.width = tw; work.height = th; }
                wctx.globalCompositeOperation = 'source-over'; wctx.drawImage(tex, 0, 0);
                wctx.globalCompositeOperation = 'overlay'; wctx.imageSmoothingEnabled = true;
                wctx.drawImage(shadeCv, 0, 0, N + 1, M + 1, -tw / (2 * N), -th / (2 * M), tw * (N + 1) / N, th * (M + 1) / M);
                wctx.globalCompositeOperation = 'source-over';
                img = work;
            }
            for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
                const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
                const su0 = i / N * tw, su1 = (i + 1) / N * tw, sv0 = j / M * th, sv1 = (j + 1) / M * th;
                tri(img, su0, sv0, su1, sv0, su0, sv1, P[a][0], P[a][1], P[b][0], P[b][1], P[c][0], P[c][1]);
                tri(img, su1, sv0, su1, sv1, su0, sv1, P[b][0], P[b][1], P[d][0], P[d][1], P[c][0], P[c][1]);
            }
            // القماش منوّر من ورا لما يكون مشدود
            if (lit) {
                const tight = 1 - out / 4;
                if (tight > 0.02) {
                    ctx.save(); ctx.globalCompositeOperation = 'lighter';
                    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
                    for (let i = 1; i <= N; i++) ctx.lineTo(P[i][0], P[i][1]);
                    for (let j = 1; j <= M; j++) ctx.lineTo(P[j * (N + 1) + N][0], P[j * (N + 1) + N][1]);
                    for (let i = N - 1; i >= 0; i--) ctx.lineTo(P[M * (N + 1) + i][0], P[M * (N + 1) + i][1]);
                    for (let j = M - 1; j > 0; j--) ctx.lineTo(P[j * (N + 1)][0], P[j * (N + 1)][1]);
                    ctx.closePath(); ctx.fillStyle = `rgba(255,248,230,${(0.10 * tight).toFixed(3)})`; ctx.fill(); ctx.restore();
                }
            }
            // الجلدة السيليكون: بتبان بس في الحتت اللي طالعة من المجرى
            const strip = Math.max(2.2, ring * 0.32);
            ctx.lineCap = 'round'; ctx.lineWidth = strip; ctx.strokeStyle = '#121214';
            const edgePts = {
                top: Array.from({ length: N + 1 }, (_, i) => ({ p: P[i], s: i / N })),
                bottom: Array.from({ length: N + 1 }, (_, i) => ({ p: P[M * (N + 1) + i], s: i / N })),
                left: Array.from({ length: M + 1 }, (_, j) => ({ p: P[j * (N + 1)], s: j / M })),
                right: Array.from({ length: M + 1 }, (_, j) => ({ p: P[j * (N + 1) + N], s: j / M }))
            };
            st.edges.forEach(e => {
                if (e.z <= 0) return;
                const pts = edgePts[e.n];
                ctx.beginPath(); let pen = false;
                pts.forEach(q => {
                    if (relAt(e, q.s) > 0.5) { pen ? ctx.lineTo(q.p[0], q.p[1]) : ctx.moveTo(q.p[0], q.p[1]); pen = true; } else pen = false;
                });
                ctx.stroke();
            });

            if (out !== lastOut) { lastOut = out; opts.onChange && opts.onChange(status()); }
            const moving = out > 0.001 || auto || Math.abs(gx) + Math.abs(gy) > 0.2;
            if (moving) raf = requestAnimationFrame(draw);
        }
        let lastGU = 0.5, lastGV = 0.5;
        const kick = () => { if (on && !raf) raf = requestAnimationFrame(draw); };

        function status() {
            const out = totalOut(st), a = st.active >= 0 ? st.edges[st.active] : null;
            return { out, full: out >= 4 - 1e-6, seated: out <= 1e-6, edge: a && a.z > 0 && a.z < 1 ? EDGE_NAME[a.n] : '' };
        }

        // السحب بالصباع
        function local(e) { const r = scene.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
        function down(e) {
            if (!on || !R) return false;
            auto = 0;
            const p = local(e), fx = R.x, fy = R.y;
            grab = { x: p.x, y: p.y, lx: p.x, ly: p.y, u: clamp((p.x - fx) / R.w, 0, 1), v: clamp((p.y - fy) / R.h, 0, 1) };
            lastGU = grab.u; lastGV = grab.v;
            kick(); return true;
        }
        function move(e) {
            if (!grab) return;
            const p = local(e), mx = p.x - grab.lx, my = p.y - grab.ly;
            grab.lx = p.x; grab.ly = p.y;
            gx = clamp(p.x - grab.x, -R.w * 0.3, R.w * 0.3) * 0.5; gy = clamp(p.y - grab.y, -R.h * 0.3, R.h * 0.3) * 0.5;
            // لبرّه من نص الفريم = فك، لجوه = تركيب
            const cx = R.x + R.w / 2, cy = R.y + R.h / 2;
            let ox = p.x - cx, oy = p.y - cy; const r = Math.hypot(ox, oy) || 1; ox /= r; oy /= r;
            const near = clamp(r / (0.22 * Math.min(R.w, R.h)), 0, 1);
            let push = (mx * ox + my * oy) * near;
            // لو الصباع في النص تقريبًا: السحب في أي اتجاه بيكمّل اللي كان شغال
            if (near < 1) push += Math.hypot(mx, my) * (1 - near) * (status().full ? -1 : 1) * 0.6;
            const per = Math.max(55, 0.45 * (R.w + R.h) / 2);
            advance(st, push / per, clamp((p.x - R.x) / R.w, 0, 1), clamp((p.y - R.y) / R.h, 0, 1), { w: R.w, h: R.h, mx, my });
            kick();
        }
        function up() { if (grab) { grab = null; kick(); } }

        return {
            get on() { return on; },
            enter(rect) { on = true; R = rect; size(); buildTexture(); cv.classList.add('on'); t0 = performance.now(); kick(); opts.onChange && opts.onChange(status()); },
            exit() { on = false; auto = 0; grab = null; cv.classList.remove('on'); if (raf) cancelAnimationFrame(raf); raf = 0; },
            setRect(rect) { R = rect; size(); buildTexture(); kick(); },
            refresh() { if (!on) return; texKey = ''; buildTexture(); kick(); },
            run(dir) { auto = dir; kick(); },
            reset() { st.edges.forEach(e => { e.z = 0; }); st.active = -1; lastOut = -1; kick(); },
            status, down, move, up
        };
    }

    const api = { create, newState, advance, looseness, relAt, totalOut, EDGE_NAME };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.FK_SEG = api;
})(typeof window !== 'undefined' ? window : globalThis);
