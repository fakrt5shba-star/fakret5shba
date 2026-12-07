# Open/Closed Studio v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Studio at `/index2` offers only black/white/red/green, is always lit with a warm/blue/green light choice, shows 750 → 600 EGP, supports Russian/Italian/Arabic/English words, and fits a two-line name + phone on the sliding door without overflow.

**Architecture:** Pure studio data and pricing move into `assets/js/studio.js` (UMD like `config.js`), unit-tested in Node. `index2.html` keeps its 3D CSS scene, drag rotation, door slider, modal and `FK.submitOrder` flow; only the controls, night styling, text fitting and order fields change. `admin.html` gains one line showing colours and light colour on studio orders.

**Tech Stack:** Static HTML/JS, Node `node --test`, Python Playwright with `/usr/bin/google-chrome` for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-07-open-closed-studio-design.md`

## Global Constraints

- Prices from `CFG.studio = { price: 750, designDiscount: 150 }`; unit 600; per piece; custom door → `price` left empty and «+ سعر الكلمة المخصصة هنبلغك بيه بعد الأوردر».
- Colours: أسود `#111111`, أبيض `#F7F7F5`, أحمر `#D0021B`, أخضر `#1E8E3E`. Lights: وورم `#FFB35C`, أزرق `#3FA9FF`, أخضر `#3DFF8B`.
- Custom door: 2 lines, max 20 chars each; text never overflows the door face (176 × 68 px usable) or base (390 px usable); min font 10 px.
- Everything else on the page behaves exactly as before (rotation, slider, reset buttons, modal fields, validation, success screen, WhatsApp link).
- Money formatted with `FK_ORDERS.money()`.
- New orders: `isLight: true`, `lightColor`, `colorNames`, `listPrice`, `designDiscount`, `price`.

## Review Focus

1. Longest name + 11-digit phone on the door at phone width → fits, digits in order. (Task 3 browser check)
2. `SPINGERE` / `ЗАКРЫТО` + `مغلق للصلاة` on the base → fits. (Task 3)
3. Same colour for a part and its text → text auto-switches, swatch disabled. (Task 1 `resolveTextColor`)
4. Quantity changed in the modal → total and stored `price` match what was shown. (Task 3 submit payload check)
5. Old orders in `/admin` (no `lightColor`) still render. (Task 2)

---

### Task 1: `assets/js/studio.js` + tests

**Files:** Create `assets/js/studio.js`, `tools/tests/package.json` (`"test": "node --test"`), `tools/tests/studio.test.js`; Modify `assets/js/config.js` (add `studio`).

**Interfaces — Produces `FK_STUDIO`:** `COLORS: {id,hex,label}[]`, `LIGHTS: {id,hex,label}[]`, `BASE_WORDS: {value,label}[]`, `DOOR_WORDS: {value,label}[]`, `colorById(id)`, `lightById(id)`, `contrastFor(bgId) -> 'black'|'white'`, `resolveTextColor(bgId, textId) -> id`, `customLines(l1, l2) -> string[]` (trimmed, ≤20 chars, empties dropped), `price({ qty, custom }) -> { list, discount, unit, qty, total, listTotal, customPending }`.

- [ ] Step 1: tests — `price({qty:3,custom:false}).total === 1800`, `.listTotal === 2250`; `price({qty:1,custom:true}).customPending === true`; `resolveTextColor('white','white') === 'black'`, `resolveTextColor('red','red') === 'white'`, `resolveTextColor('red','black') === 'black'`; `customLines(' أحمد محمد ', '01012345678').length === 2`; `customLines('x'.repeat(30),'')[0].length === 20`; DOOR_WORDS values include `اسحب, ادفع, PULL, PUSH, НА СЕБЯ, ОТ СЕБЯ, TIRARE, SPINGERE`; BASE_WORDS include old five plus `ОТКРЫТО, ЗАКРЫТО, APERTO, CHIUSO`.
- [ ] Step 2: `cd tools/tests && npm test` → FAIL.
- [ ] Step 3: implement.
- [ ] Step 4: `npm test` → PASS.
- [ ] Step 5: commit.

### Task 2: `index2.html` + `admin.html`

**Files:** Modify `index2.html`, `admin.html` (studio product line only).

- [ ] Step 1: Replace colour inputs with four radio swatch groups (`name=baseColor|baseTextColor|doorColor|doorTextColor`), light radio group (`name=lightColor`), keep `#lightMode` checkbox relabelled «معاينة بالليل»; word selects built from `FK_STUDIO`; custom door = two inputs `#customLine1`, `#customLine2` (maxlength 20); price box under summary and in modal (updates with quantity); success screen shows price line.
- [ ] Step 2: `fitText(container, maxW, maxH, startPx, minPx)` shrinking font until `scrollWidth/scrollHeight` fit; run for door faces and base faces on every text change and on `document.fonts.ready`. Door lines use `unicode-bidi: plaintext`. Contour stroke width = `max(1, font*0.085)`.
- [ ] Step 3: Night preview: faces keep colour with `filter: brightness(.45)`, text uses `--glow` colour with layered `text-shadow`.
- [ ] Step 4: Order payload adds Global Constraints fields; `tracking.total` = price when not custom, `estimate` = custom.
- [ ] Step 5: Admin studio line appends «الألوان: … · الإضاءة: …» when present.
- [ ] Step 6: commit.

### Task 3: Browser checks

- [ ] Static server on :5173 (`/x` → `x.html`), Playwright with stubbed gstatic Firebase capturing `update()` payload, external fonts/CDNs aborted.
- [ ] Screenshots 390×844 and 1280×800: default, night (each light), longest name+phone, Russian, Italian, Arabic words, same-colour case, modal with qty 3.
- [ ] Assert: door/base text boxes inside face boxes; submitted `price === 1800` for qty 3; custom → `price === ''`; no console errors.
- [ ] Commit, push `studio/open-closed-v2`, share Vercel preview with owner; merge to `main` only after owner OK.
