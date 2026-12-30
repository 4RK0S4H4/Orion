"""Draws what the eye gets at the eyepiece of a large amateur telescope. Drawings, not photographs.
Sizes are true: one eyepiece with a 68 degree view, at the power named for each. Run: python3 eyepieces.py
The Moon's craters are invented (the light on them is worked out); star places in the cluster and round the double star are random."""
import numpy as np
from PIL import Image

def gaussian_filter(a, sigma):                         # only needs numpy: a blur through the Fourier transform, on the first two axes
    a = np.asarray(a, float); sg = sigma if np.ndim(sigma) == 0 else sigma[0]
    if a.ndim == 3: return np.dstack([gaussian_filter(a[..., i], sg) for i in range(a.shape[2])])
    pad = int(4 * sg) + 2; b = np.pad(a, pad, mode='edge'); u, v = np.fft.fftfreq(b.shape[0])[:, None], np.fft.rfftfreq(b.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(b) * np.exp(-2 * (np.pi * sg) ** 2 * (u * u + v * v)), b.shape)[pad:-pad, pad:-pad]

def zoom(g, n):
    im = Image.fromarray(g.astype('float32')); return np.asarray(im.resize((n, n), Image.BICUBIC), float)
OUT, N = '../pictures/', 900
yy, xx = np.mgrid[0:N, 0:N].astype(float); cx = cy = (N - 1) / 2
rr = np.hypot(xx - cx, yy - cy); SKY = 0.055
SHIFT = lambda power: N / (68 / power * 3600)          # pixels for one arcsecond

def save(name, img, size=N):
    img = np.asarray(img, float)
    if img.ndim == 2: img = np.repeat(img[..., None], 3, 2)
    rng = np.random.default_rng(1)
    img = img + SKY * np.array([.92, .97, 1.08]) + rng.normal(0, .006, (N, N, 1))
    a = np.clip((N / 2 - 1 - rr) / 1.5, 0, 1)
    fall = 1 - .12 * np.clip((rr / (N / 2) - .8) / .2, 0, 1) ** 2
    out = np.dstack([np.clip(img * fall[..., None], 0, 1), a])
    Image.fromarray((out * 255 + .5).astype('uint8'), 'RGBA').resize((size, size), Image.LANCZOS).save(OUT + name + '.webp', quality=82, alpha_quality=90, method=6)

def star(img, x, y, bright, color=(1, 1, 1), size=1.15):
    r = int(16 + 10 * bright); x0, x1, y0, y1 = max(0, int(x) - r), min(N, int(x) + r), max(0, int(y) - r), min(N, int(y) + r)
    if x0 >= x1 or y0 >= y1: return
    d2 = (xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2
    p = bright * np.exp(-d2 / (2 * size ** 2)) + .05 * bright * np.exp(-np.sqrt(d2) / (2.2 + 2 * bright))
    img[y0:y1, x0:x1] += p[..., None] * np.array(color)

def noise(rng, cells, octaves=5):
    out = np.zeros((N, N)); amp = 1
    for o in range(octaves):
        g = rng.random((cells * 2 ** o + 3,) * 2); z = zoom(g, N)
        out += amp * (z - .5); amp *= .5
    return out

def field(rng, n, hi=.5):
    img = np.zeros((N, N, 3))
    for _ in range(n): star(img, *rng.uniform(0, N, 2), hi * 1.3 * rng.random() ** 3 + .09)
    return img

def supersample(fn, half, k=8):                        # a small thing drawn k times finer
    s = np.linspace(-half, half, int(half * 2 * k), endpoint=False) + .5 / k
    X, Y = np.meshgrid(s, s); a = fn(X, Y); n = int(half * 2)
    return a.reshape(n, k, n, k, -1).mean((1, 3))

def put(img, tile, x=0, y=0, blur=.55):
    h = tile.shape[0] // 2; tile = gaussian_filter(tile, (blur, blur, 0)); c = N // 2
    img[c + y - h:c + y + h, c + x - h:c + x + h] += tile

def saturn(tilt):
    p = SHIFT(300); R = 9.4 * p; B = np.radians(tilt); rng = np.random.default_rng(5); img = field(rng, 5, .2)
    def draw(X, Y):
        t = np.radians(-14); x, y = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t)
        pol = 1 - .098 * np.cos(B) ** 2; d = np.hypot(x, y / pol) / R; globe = np.where(d < 1, .55 + .45 * np.sqrt(np.clip(1 - d ** 2, 0, 1)), 0)
        globe *= 1 - .14 * (np.abs(y / R + .42) < .1); q = np.hypot(x, y / np.sin(B)) / R
        ring = .62 * ((q > 1.24) & (q < 1.53)) * .3 + 1.0 * ((q >= 1.53) & (q < 1.95)) + .72 * ((q > 2.03) & (q < 2.27))
        front = y > 0; v = np.where((ring > 0) & front, np.where(d < 1, np.maximum(ring * .95, globe * .0), ring), np.where(d < 1, globe, ring))
        v = np.where((d < 1) & (ring == 0) & front & (q > 1.0) & (q < 1.24), globe * .55, v)
        return v[..., None] * np.array([1.0, .9, .68]) * .95
    put(img, supersample(draw, 40)); star(img, N / 2 + 176, N / 2 - 52, .42, (1, .85, .6), 1.0); star(img, N / 2 - 62, N / 2 + 21, .16); star(img, N / 2 + 74, N / 2 + 4, .13)
    save('saturn', img)

def jupiter():
    p = SHIFT(300); R = 22 * p; img = np.zeros((N, N, 3))
    def draw(X, Y):
        t = np.radians(9); x, y = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t); d = np.hypot(x, y / .935) / R; l = y / R
        band = 1 - .30 * np.exp(-((l + .19) / .085) ** 4) - .26 * np.exp(-((l - .24) / .07) ** 4) - .10 * np.exp(-((l + .52) / .05) ** 2) - .10 * np.exp(-((l - .55) / .06) ** 2) - .12 * np.clip(np.abs(l) - .7, 0, 1) / .3
        v = np.where(d < 1, band * (.45 + .55 * np.sqrt(np.clip(1 - d ** 2, 0, 1)) ** .7), 0)
        warm = np.where(np.abs(l + .19) < .1, .82, .92)
        return np.dstack([v, v * (.87 + .08 * (warm - .82)), v * warm * .82])
    put(img, supersample(draw, 34))
    for s, b in ((-5.1, .62), (8.9, .55), (-13.6, .72), (16.6, .5)): star(img, N / 2 + s * R * np.cos(np.radians(9)), N / 2 + s * R * np.sin(np.radians(9)), b, (1, .97, .88), 1.05)
    save('jupiter', img)

def moon():
    rng = np.random.default_rng(12); p = SHIFT(200); R = 932 * p; ox, oy = cx + 250, cy + 150      # the middle of the Moon, off the view
    x, y = (xx - ox) / R, (yy - oy) / R; d2 = x * x + y * y; on = d2 < 1; z = np.sqrt(np.clip(1 - d2, 1e-6, 1))
    h = noise(rng, 14, 6) * .006
    for _ in range(2600):
        r = .0055 * (rng.random() + 1e-3) ** -.62
        if r > .13: continue
        a, b = rng.uniform(-1, 1, 2); 
        if a * a + b * b > .97: continue
        c = np.sqrt(1 - a * a - b * b); w = r * 1.9; px, py = a * R + ox, b * R + oy; q = int(w * R) + 2
        x0, x1, y0, y1 = max(0, int(px) - q), min(N, int(px) + q), max(0, int(py) - q), min(N, int(py) + q)
        if x0 >= x1 or y0 >= y1: continue
        dx, dy, dz = x[y0:y1, x0:x1] - a, y[y0:y1, x0:x1] - b, z[y0:y1, x0:x1] - c
        s = np.sqrt(dx * dx + dy * dy + dz * dz) / r; depth = r * .17
        bowl = np.where(s < 1, -depth + depth * 1.35 * np.clip(s, 0, 1) ** 4, depth * .35 * np.exp(-((s - 1) / .28) ** 2 * 1.6) * (s < 1.9))
        if r > .035: bowl += np.where(s < .3, depth * .5 * np.exp(-(s / .09) ** 2), 0)
        h[y0:y1, x0:x1] += bowl
    gx, gy = np.gradient(h, 1 / R, axis=1), np.gradient(h, 1 / R, axis=0); k = 1.0
    nx, ny, nz = x - k * gx * z, y - k * gy * z, z
    ln = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2); s = np.array([.93, -.12, .40]); s /= np.linalg.norm(s)
    mu0 = np.clip((nx * s[0] + ny * s[1] + nz * s[2]) / ln, 0, 1); flat = x * s[0] + y * s[1] + z * s[2]
    seas = 1 - .34 * (1 / (1 + np.exp(-gaussian_filter(noise(rng, 3, 3), 8) * 26)))
    I = mu0 / (mu0 + z * .8 + .05) * 1.55 * seas * np.clip((flat + .05) / .07, 0, 1); I = np.where(on, I, 0)
    I = np.clip(gaussian_filter(I, .6), 0, None) ** .92 * 1.05
    save('moon', I[..., None] * np.array([1, .985, .95]))

def globular():
    rng = np.random.default_rng(13); img = field(rng, 26, .25); p = SHIFT(200)
    haze = .30 / (1 + (rr / (80 * p)) ** 2) ** 1.25 + .05 * np.exp(-(rr / (300 * p)) ** 2)
    img += gaussian_filter(haze, 3)[..., None] * np.array([.96, .98, 1.0])
    for _ in range(1900):
        u = rng.random(); r = 92 * p * np.sqrt((1 - u) ** (-1 / 1.05) - 1); t = rng.uniform(0, 2 * np.pi)
        if r < N: star(img, cx + r * np.cos(t), cy + r * np.sin(t), min(.7, .06 * (rng.random() + 1e-3) ** -.58), size=.9)
    save('cluster', np.clip(img, 0, 1))

def double():
    rng = np.random.default_rng(8); img = field(rng, 60, .3); p = SHIFT(200)
    star(img, N / 2 - 9, N / 2 + 6, 1.5, (1, .74, .36), 2.1); star(img, N / 2 - 9 + 34.5 * p * .82, N / 2 + 6 - 34.5 * p * .57, .95, (.50, .72, 1), 1.6)
    save('double-star', img)

def orion():
    rng = np.random.default_rng(42); p = SHIFT(100); img = np.zeros((N, N, 3)); X, Y = (xx - cx) / p / 60, (yy - cy) / p / 60       # arcminutes
    wx, wy = X + 3.2 * noise(rng, 4, 5), Y + 3.2 * noise(rng, 4, 5); r = np.hypot(wx, wy + .5); ang = np.degrees(np.arctan2(wx, wy))    # 0 is down
    fan = .5 + .5 * np.cos(np.radians(np.clip(np.abs(ang - 8) * 1.45, 0, 180))); glow = np.exp(-r / 4.6) * fan * 1.15 + .85 * np.exp(-(r / 1.9) ** 2)
    wq = np.hypot(X * .92, Y - 1.2 + 1.2 * noise(rng, 3, 4)); wings = .20 * np.exp(-((wq - 8.5) / 3.0) ** 2) * np.exp(-((np.abs(ang) - 74) / 26) ** 2)
    bay = 1 - .85 * np.exp(-((wx - .9) / 1.0) ** 2 - ((wy + 2.7) / 1.8) ** 2); v = (glow * (1 + .9 * noise(rng, 9, 5)) + wings * (1 + noise(rng, 6, 4))) * bay
    v = gaussian_filter(np.clip(v, 0, 2), 2.2); v = .62 * (1 - np.exp(-1.25 * v)); img += v[..., None] * np.array([.86, 1.0, .95])
    for a, b, m in ((0, 0, .9), (13, -5, .75), (9, 10, .7), (-4, 12, .62)): star(img, cx + a * p * 1.25, cy + b * p * 1.25, m, size=.95)
    for a, b, m in ((120, 128, .8), (178, 112, .6), (-40, 640, .8), (30, 700, .5), (-420, -210, .4), (510, -560, .5), (-700, 260, .35)): star(img, cx + a * p, cy + b * p, m)
    save('orion-nebula', np.clip(img, 0, 1))

def andromeda():
    p = SHIFT(100); t = np.radians(-38); X, Y = (xx - cx) / p / 60, (yy - cy) / p / 60; a, b = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t)
    m = np.hypot(a, b / .30); core = .95 * np.exp(-(np.hypot(a, b / .75) / .42) ** .9 * 1.1); bulge = .50 * np.exp(-(np.hypot(a, b / .55) / 2.6) ** .85); disc = .20 * np.exp(-m / 13)
    lane = 1 - .55 * np.exp(-((b - 2.75 - .012 * a * a) / .55) ** 2) * np.exp(-(a / 13) ** 2) * (b > 0); pal = lambda x, y, s: np.exp(-(np.hypot(X - x, Y - y) / s) ** 1.1)
    stars = field(np.random.default_rng(31), 34, .4)
    aside = (core + bulge + disc) * lane + .42 * pal(6.5, 14.2, .95) * 1.1
    straight = core * .9 + .16 * np.exp(-(np.hypot(a, b / .6) / 1.6) ** 1.1) + .10 * pal(6.5, 14.2, .5)
    for n, v, s in (('andromeda-aside', aside, 1), ('andromeda-straight', straight, .62)): save(n, np.clip(gaussian_filter(v, 1.4)[..., None] * np.array([.95, .98, 1]) + stars * s, 0, 1))

saturn(14); jupiter(); moon(); globular(); double(); orion(); andromeda()
