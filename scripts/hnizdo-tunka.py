#!/usr/bin/env python3
"""Zátoka u jezera (domov Lochnesky): skalní tůňka místo pelíšku (docs/obrazky/121-lochneska-tunka.md).

Vygenerovaný je jediný obrázek (den, 768 × 1376). Do hotových scén icons/hnizdo/domov-jezero-<doba>.webp (stav z commitu ad5338ca) se z něj vloží jen
okolí tůňky, soumrak a noc se přebarví podle toho, jak se od sebe liší původní scény. Přední vrstva je hladina: pod čárou ponoru zakryje tvora
z ALPHA procent vodou a kamením, takže je vidět, že je ponořený. Spuštění: python3 scripts/hnizdo-tunka.py <zdroj.jpg>
"""
import io, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

BASE = 'icons/hnizdo/domov-jezero-'
W, H = 768, 1360
BOX = (190, 1136, 935, 1350)   # výřez přední vrstvy v pixelech pozadí 1080 × 1912, stejný jako FRONT_PX.jezero v nest-domovy-ui.js
LINE, SOFT, ALPHA = 1150, 9, 0.7   # čára ponoru, měkkost přechodu a krytí hladiny


def old(tod):
    data = subprocess.run(['git', 'show', f'ad5338ca:{BASE}{tod}.webp'], capture_output=True, check=True).stdout
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).astype(float) / 255


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255


def feat(a, y):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.stack([np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, g * b, r * b, y, y * y, y * r, y * g, y * b], -1)


def save(tod, a):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
    im.save(f'{BASE}{tod}.webp', 'WEBP', quality=86, method=6)
    x0, y0, x1, y1 = BOX
    front = np.asarray(im.resize((1080, 1912), Image.LANCZOS))[y0:y1, x0:x1]
    xs = np.arange(x0, x1)
    line = LINE + 2.2 * np.sin(xs / 17) + 1.4 * np.sin(xs / 7.3 + 1)
    t = np.clip((np.arange(y0, y1)[:, None] - line[None]) / SOFT + 0.5, 0, 1)
    side = np.clip(np.minimum(xs - x0, x1 - xs) / 30, 0, 1)
    Image.fromarray(np.dstack([front, np.round(t * side * ALPHA * 255).astype('uint8')]), 'RGBA').save(f'{BASE}{tod}-predek.webp', 'WEBP', quality=88, alpha_quality=90, method=6)


def run(path):
    day = old('den')
    # Zarovnání zdroje na původní scénu: výška 1364, posun 2 px dolů a 2 px vlevo (nejmenší rozdíl okolí)
    new = np.roll(np.asarray(Image.open(path).convert('RGB').resize((W, 1364), Image.LANCZOS)).astype(float) / 255, -2, 1)[2:2 + H]
    yy, xx = np.mgrid[0:H, 0:W]
    m = np.clip((1.05 - ((xx - 370) / 400) ** 2 - ((yy - 845) / 215) ** 2) / 0.25, 0, 1)
    m = m * m * (3 - 2 * m)
    m[yy < 690] = 0
    m = blur(m, 10)[..., None]
    Y = yy / H
    low = yy > 640
    # Hladina tůňky: soumrak ji nesmí rozzářit jako roztavené zlato, barvu si bere z jezera
    pool = blur(np.clip((1 - ((xx - 397) / 178) ** 2 - ((yy - 828) / 88) ** 2) / 0.12, 0, 1), 4)[..., None]
    save('den', new * m + day * (1 - m))
    for tod in ('soumrak', 'noc'):
        ref = old(tod)
        c = np.linalg.lstsq(feat(blur(day, 1.5), Y)[low][::3], blur(ref, 1.5)[low][::3], rcond=None)[0]
        k = min(1.35, ref[low].std() / (feat(day, Y) @ c)[low].std())
        g = np.clip(feat(new, Y) @ c, 0, 1)
        soft = blur(g, 14)
        g = np.clip(soft + (g - soft) * k, 0, 1)
        if tod == 'soumrak':
            grey = g.mean(-1, keepdims=True)
            g = g * (1 - 0.55 * pool) + 0.55 * pool * grey * np.array([1.27, 0.93, 0.8])
        save(tod, g * m + ref * (1 - m))


run(sys.argv[1])
