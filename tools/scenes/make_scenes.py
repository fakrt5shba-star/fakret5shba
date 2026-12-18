# يرسم خلفيات استوديو النيون (مشاهد أصلية مرسومة بالكود، من غير صور حد تاني)
# python3 tools/scenes/make_scenes.py  →  assets/img/neon-scenes/*.webp + thumbs
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1600, 1000
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'img', 'neon-scenes')
os.makedirs(OUT, exist_ok=True)

def noise(w, h, scale, seed, octaves=4):
    rng = np.random.default_rng(seed); acc = np.zeros((h, w), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        s = max(2, int(scale / (2 ** o)))
        g = rng.random((h // s + 2, w // s + 2)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w + 2 * s, h + 2 * s), Image.BICUBIC)
        acc += amp * (np.asarray(im, np.float32)[s:s + h, s:s + w] / 255.0); tot += amp; amp *= .5
    return acc / tot

def arr(img): return np.asarray(img.convert('RGB'), np.float32)
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def hexrgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)

def vignette(a, strength=.55, cx=.5, cy=.42):
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
    d = np.sqrt(((x / a.shape[1] - cx) / .75) ** 2 + ((y / a.shape[0] - cy) / .7) ** 2)
    return a * (1 - strength * np.clip(d, 0, 1.2) ** 2)[..., None]

def light_from(a, cx, cy, r, amt):
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
    d = np.sqrt((x - cx * a.shape[1]) ** 2 + (y - cy * a.shape[0]) ** 2) / (r * a.shape[1])
    return a * (1 + amt * np.clip(1 - d, 0, 1) ** 2)[..., None]

def plaster(base, seed, var=10):
    n = noise(W, H, 220, seed) - .5; f = noise(W, H, 6, seed + 1, 2) - .5
    return np.ones((H, W, 3), np.float32) * hexrgb(base) + (n * var * 2.2 + f * var * .7)[..., None]

def shadow_layer(draw_fn, blur, alpha):
    m = Image.new('L', (W, H), 0); draw_fn(ImageDraw.Draw(m)); m = m.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(m, np.float32)[..., None] / 255 * alpha

def paste_shape(a, draw_fn, color, blur=1.2, tex=None):
    m = Image.new('L', (W, H), 0); draw_fn(ImageDraw.Draw(m)); m = m.filter(ImageFilter.GaussianBlur(blur))
    k = np.asarray(m, np.float32)[..., None] / 255
    c = np.ones_like(a) * hexrgb(color) if tex is None else tex
    return a * (1 - k) + c * k

def floor_oak(a, top, seed, dark=False):
    rng = random.Random(seed); y0 = int(H * top); h = H - y0
    base = hexrgb('#4a3424' if dark else '#b08560'); out = a.copy()
    grain = noise(W, h, 40, seed, 3)[..., None]
    x = 0
    while x < W:
        pw = rng.randint(150, 260); tone = rng.uniform(.82, 1.12)
        out[y0:, x:x + pw] = base * tone * (.85 + .3 * grain[:, x:x + pw]); out[y0:, x:x + 2] *= .6; x += pw
    t = np.linspace(.65, 1.05, h)[:, None, None]; out[y0:] *= t
    out[y0:y0 + 4] *= .55
    return out

def save(a, name, q=80):
    im = img(a); im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=q, method=6)
    im.resize((160, 100), Image.LANCZOS).save(os.path.join(OUT, name + '-t.webp'), 'WEBP', quality=78)
    print(name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB')

# 1) حيطة طوب
def brick():
    rng = random.Random(3); a = np.ones((H, W, 3), np.float32) * hexrgb('#5d5148')
    fine = noise(W, H, 5, 4, 2)[..., None]; big = noise(W, H, 300, 5)[..., None]
    pal = ['#7b3a28', '#8c4631', '#6a3123', '#94533b', '#743a2c', '#5f2c20', '#8a5038']
    bw, bh, mort = 132, 44, 7; row = 0; y = -10
    while y < H:
        off = -(bw // 2) * (row % 2) - rng.randint(0, 20); x = off
        while x < W:
            c = hexrgb(rng.choice(pal)) * rng.uniform(.85, 1.12)
            x0, x1, y0, y1 = max(0, x + mort // 2), min(W, x + bw - mort // 2), max(0, y + mort // 2), min(H, y + bh - mort // 2)
            if x1 > x0 and y1 > y0:
                a[y0:y1, x0:x1] = c * (.78 + .38 * fine[y0:y1, x0:x1])
                a[y0:y0 + 3, x0:x1] *= 1.12; a[y1 - 3:y1, x0:x1] *= .78
            x += bw
        y += bh; row += 1
    a *= (.75 + .5 * big); a = vignette(a, .7); a = light_from(a, .5, .1, .9, .25)
    save(a * .62, 'brick')

# 2) خرسانة
def concrete():
    a = plaster('#77736d', 11, 22); a *= (.8 + .4 * noise(W, H, 500, 12)[..., None])
    pw, ph = 400, 250
    for x in range(0, W + 1, pw): a[:, max(0, x - 2):x + 2] *= .7
    for y in range(0, H + 1, ph): a[max(0, y - 2):y + 2] *= .7
    d = Image.new('L', (W, H), 0); g = ImageDraw.Draw(d)
    for x in range(0, W, pw):
        for y in range(0, H, ph):
            for cx, cy in [(x + 70, y + 60), (x + pw - 70, y + 60), (x + 70, y + ph - 60), (x + pw - 70, y + ph - 60)]:
                g.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=255)
    k = np.asarray(d.filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255
    a = a * (1 - .55 * k); a = vignette(a, .75); a = light_from(a, .5, 0, .8, .3)
    save(a * .58, 'concrete')

# 3) أوضة معيشة
def living():
    a = plaster('#e6dfd3', 21, 6); a = light_from(a, .15, .05, 1.1, .12); a *= .97
    a = floor_oak(a, .86, 22)
    # ضل الكنبة على الحيطة
    sh = shadow_layer(lambda g: g.rounded_rectangle([430, 690, 1170, 880], 50, fill=255), 40, .35); a *= (1 - sh)
    sofa = lambda g: (g.rounded_rectangle([450, 700, 1150, 800], 40, fill=255), g.rounded_rectangle([420, 760, 1180, 900], 36, fill=255))
    tex = np.ones_like(a) * hexrgb('#cdbfa9') * (.96 + .06 * noise(W, H, 60, 23, 3)[..., None])
    a = paste_shape(a, sofa, None, 2, tex)
    for x0 in (470, 650, 830, 990):  # مخدات
        a *= (1 - shadow_layer(lambda g, x0=x0: g.rounded_rectangle([x0 + 6, 745, x0 + 156, 830], 30, fill=255), 8, .18))
        a = paste_shape(a, lambda g, x0=x0: g.rounded_rectangle([x0, 735, x0 + 150, 820], 34, fill=255), '#e2d8c9', 3)
    a = paste_shape(a, lambda g: g.rectangle([420, 838, 1180, 846], fill=255), '#a8977f', 2)
    # نبتة وأصيص
    a = paste_shape(a, lambda g: g.rounded_rectangle([1290, 780, 1390, 905], 14, fill=255), '#d8d0c4', 2)
    rng = random.Random(24)
    for i in range(46):
        ang = rng.uniform(-2.5, -.6); L = rng.uniform(140, 300); bx, by = 1340 + rng.uniform(-12, 12), 790
        mx, my = bx + math.cos(ang) * L * .55, by + math.sin(ang) * L * .55
        ex, ey = bx + math.cos(ang) * L, by + math.sin(ang) * L
        col = ['#3f5f37', '#4f7444', '#5c8550', '#35512f', '#476b3d'][i % 5]
        a = paste_shape(a, lambda g, bx=bx, by=by, mx=mx, my=my: g.line([bx, by, mx, my], fill=255, width=3), '#4a5e34', .8)
        def leaf(g, mx=mx, my=my, ex=ex, ey=ey, ang=ang, L=L):
            w = L * .11; pts = []
            for t in range(0, 11):
                u = t / 10; cx, cy = mx + (ex - mx) * u, my + (ey - my) * u; r = w * math.sin(math.pi * u) ** .8
                pts.append((cx - math.sin(ang) * r, cy + math.cos(ang) * r))
            for t in range(10, -1, -1):
                u = t / 10; cx, cy = mx + (ex - mx) * u, my + (ey - my) * u; r = w * math.sin(math.pi * u) ** .8
                pts.append((cx + math.sin(ang) * r, cy - math.cos(ang) * r))
            g.polygon(pts, fill=255)
        a = paste_shape(a, leaf, col, 1.2)
    a = vignette(a, .28)
    save(a, 'living')

# 4) كافيه خشب غامق
def cafe():
    a = np.zeros((H, W, 3), np.float32); rng = random.Random(31); grain = noise(W, H, 30, 32, 3)
    x = 0
    while x < W:
        sw = 58; tone = rng.uniform(.8, 1.15); c = hexrgb('#4a2f1f') * tone
        a[:, x:x + sw] = c * (.75 + .5 * grain[:, x:x + sw, None]); a[:, x + sw - 6:x + sw] *= .35; a[:, x:x + 3] *= 1.25; x += sw
    a = light_from(a, .5, .35, .7, .35)
    # كاونتر
    a[int(H * .84):] = hexrgb('#1c1410') * (.8 + .3 * noise(W, H - int(H * .84), 20, 33, 2)[..., None])
    a[int(H * .84):int(H * .84) + 18] = hexrgb('#d9d2c6') * (.85 + .2 * noise(W, 18, 6, 34, 1)[..., None])
    # لمبات متعلقة
    for cx in (220, 1380):
        a = paste_shape(a, lambda g, cx=cx: g.line([cx, 0, cx, 150], fill=255, width=3), '#111111', 0)
        a = paste_shape(a, lambda g, cx=cx: g.pieslice([cx - 55, 120, cx + 55, 230], 180, 360, fill=255), '#1b1b1b', 1)
        a = light_from(a, cx / W, .2, .22, .9)
        a = paste_shape(a, lambda g, cx=cx: g.ellipse([cx - 16, 166, cx + 16, 190], fill=255), '#ffe3a8', 4)
    a = vignette(a, .7)
    save(a * .78, 'cafe')

# 5) حيطة ورق شجر
def leaves():
    a = np.ones((H, W, 3), np.float32) * hexrgb('#16240f'); rng = random.Random(41)
    pal = ['#2f5a22', '#3b6d2a', '#467a30', '#2a4d1f', '#55893a', '#3e6a2e', '#5f9442', '#24421a']
    layer = Image.fromarray(a.astype(np.uint8)); g = ImageDraw.Draw(layer)
    for i in range(9000):
        x, y = rng.uniform(-40, W + 40), rng.uniform(-40, H + 40); L = rng.uniform(26, 58); ang = rng.uniform(0, math.pi)
        c = tuple(int(v * rng.uniform(.8, 1.15)) for v in hexrgb(rng.choice(pal)))
        pts = []
        for t in range(0, 360, 30):
            r = math.radians(t); px, py = math.cos(r) * L / 2, math.sin(r) * L / 5.5
            pts.append((x + px * math.cos(ang) - py * math.sin(ang), y + px * math.sin(ang) + py * math.cos(ang)))
        g.polygon(pts, fill=c)
        g.line([pts[0], pts[6]], fill=tuple(min(255, int(v * 1.25)) for v in c), width=1)
    a = arr(layer.filter(ImageFilter.GaussianBlur(.6))); a *= (.7 + .5 * noise(W, H, 260, 42)[..., None])
    a = vignette(a, .6); a = light_from(a, .5, .2, .9, .2)
    save(a * .72, 'leaves')

# 6) أوضة نوم
def bedroom():
    a = plaster('#9aa7a6', 51, 6); a = light_from(a, .5, .25, .9, .18)
    for (x0, x1) in ((120, 700), (900, 1480)):  # برواز على الحيطة
        for y0, y1 in ((120, 560),):
            a[y0:y0 + 4, x0:x1] *= 1.12; a[y0 + 4:y0 + 7, x0:x1] *= .85; a[y1:y1 + 4, x0:x1] *= .85
            a[y0:y1, x0:x0 + 4] *= 1.1; a[y0:y1, x1:x1 + 4] *= .85
    a = floor_oak(a, .9, 52, dark=True)
    sh = shadow_layer(lambda g: g.rounded_rectangle([480, 640, 1120, 920], 60, fill=255), 45, .35); a *= (1 - sh)
    a = paste_shape(a, lambda g: g.rounded_rectangle([500, 650, 1100, 930], 56, fill=255), '#d9cfc2', 2,
                    np.ones_like(a) * hexrgb('#d6cbbd') * (.95 + .07 * noise(W, H, 50, 53, 3)[..., None]))
    for x in range(600, 1100, 100): a[655:925, x - 1:x + 1] *= .9
    for x0 in (560, 830):
        a *= (1 - shadow_layer(lambda g, x0=x0: g.rounded_rectangle([x0 + 8, 818, x0 + 218, 892], 30, fill=255), 8, .2))
        a = paste_shape(a, lambda g, x0=x0: g.rounded_rectangle([x0, 810, x0 + 210, 885], 32, fill=255), '#f4efe7', 2)
    a = paste_shape(a, lambda g: g.rectangle([460, 880, 1140, 1000], fill=255), '#efe9df', 2)
    for cx in (330, 1270):
        a = paste_shape(a, lambda g, cx=cx: g.rounded_rectangle([cx - 90, 800, cx + 90, 920], 8, fill=255), '#6b4c35', 2)
        a = light_from(a, cx / W, .66, .16, .55)
        a = paste_shape(a, lambda g, cx=cx: g.polygon([(cx - 55, 700), (cx + 55, 700), (cx + 40, 640), (cx - 40, 640)], fill=255), '#f2e7d2', 2)
        a = paste_shape(a, lambda g, cx=cx: g.rectangle([cx - 5, 700, cx + 5, 800], fill=255), '#b89a6a', 1)
    a = vignette(a, .45)
    save(a * .86, 'bedroom')

# 7) حيطة بينك بقوس (صالون، كافيه بنات، محل)
def blush():
    a = plaster('#e7c9bf', 61, 7); a = light_from(a, .3, .1, 1.1, .1)
    arch = lambda g: (g.rectangle([470, 330, 1130, 1000], fill=255), g.pieslice([470, 0, 1130, 660], 180, 360, fill=255))
    k = shadow_layer(arch, 2, 1)
    inner = plaster('#dcb6aa', 65, 6)
    edge = shadow_layer(arch, 14, .25) * (1 - shadow_layer(lambda g: (g.rectangle([500, 330, 1100, 1000], fill=255), g.pieslice([500, 30, 1100, 630], 180, 360, fill=255)), 2, 1))
    a = a * (1 - k) + inner * k; a *= (1 - edge)
    a = floor_oak(a, .9, 66)
    a = paste_shape(a, lambda g: g.rounded_rectangle([1250, 830, 1330, 905], 30, fill=255), '#f3ece4', 2)
    rng = random.Random(67)
    for i in range(9):
        x = 1290 + rng.uniform(-40, 40); y = 830 - rng.uniform(60, 170)
        a = paste_shape(a, lambda g, x=x, y=y: g.line([1290, 832, x, y], fill=255, width=2), '#8a7a5a', .6)
        a = paste_shape(a, lambda g, x=x, y=y: g.ellipse([x - 12, y - 7, x + 12, y + 7], fill=255), '#efe2cf', 1.5)
    a = vignette(a, .3)
    save(a * .97, 'blush')

# 8) حيطة سودا
def black():
    a = plaster('#1d1b1a', 71, 8); a *= (.85 + .3 * noise(W, H, 400, 72)[..., None]); a = vignette(a, .6); a = light_from(a, .5, .4, .8, .35)
    save(a, 'black')

for fn in (black, brick, concrete, cafe, leaves, living, bedroom, blush):
    fn()
