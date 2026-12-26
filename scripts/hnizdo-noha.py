#!/usr/bin/env python3
"""Zvednutá přední noha bezkřídlého tvora místo roztažených křídel (docs/obrazky/120-jednorozec-noha.md), bez generování.

Z hotových obrázků (původní barva i všechny barvy a vzory) vyřízne zadní z předních noh, ohne ji podle nové osy (stehno dopředu, holeň dolů)
a uloží jako vrstvu -kridla (jen noha, za tělem) s maskou scény -kridla-scena (tělo bez původní nohy + zvednutá noha), takže ji hra ukazuje
úplně stejně jako křídla. Spuštění: python3 scripts/hnizdo-noha.py [výstupní složka na zkoušku]
"""
import glob, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = 'icons/hnizdo'
OUT = sys.argv[1] if len(sys.argv) > 1 else ART
# poly = obrys nohy v obrázku 512 × 512, hip a hoof = osa nohy, knee = délka stehna, up a down = úhel stehna a holeně od svislice (kladný dopředu)
LEGS = {
    'jednorozec': {
        2: dict(poly=[(294, 400), (305, 393), (314, 383), (321, 370), (323, 356), (336, 356), (345, 405), (345, 447), (309, 447), (306, 424), (298, 416)], hip=(316, 390), hoof=(321, 437), knee=22, up=70, down=30, move=(-6, -4), **{'from': 17}),
        3: dict(poly=[(291, 351), (308, 346), (322, 335), (328, 345), (330, 400), (345, 432), (340, 447), (299, 447), (297, 425), (289, 410), (288, 380)], hip=(309, 352), hoof=(317, 440), knee=36, up=72, down=2, move=(-9, -5)),
        4: dict(poly=[(315, 314), (330, 308), (346, 296), (350, 310), (346, 400), (362, 436), (358, 449), (326, 449), (324, 436), (309, 420), (312, 398), (317, 372), (317, 340)], hip=(331, 316), hoof=(340, 442), knee=54, up=72, down=-8, move=(-5, -5)),
        5: dict(poly=[(322, 326), (338, 319), (355, 308), (357, 325), (350, 345), (347, 400), (364, 436), (360, 449), (330, 449), (328, 436), (321, 422), (317, 414), (317, 398), (324, 378), (322, 345)], hip=(339, 322), hoof=(346, 442), knee=50, up=72, down=-8, move=(-6, -6)),
    },
}


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def plan(leg):
    """Odkud se bere každý bod ohnuté nohy (počítá se jednou pro všechny barvy)."""
    hip, hoof = np.array(leg['hip'], float), np.array(leg['hoof'], float)
    length = np.linalg.norm(hoof - hip)
    axis = (hoof - hip) / length
    side = np.array([-axis[1], axis[0]])
    s = np.arange(-34, length + 14, 0.5)
    up, down = np.radians(leg['up']), np.radians(leg['down'])
    bend = max(10, leg['knee'] * 0.3)
    ang = up + (down - up) * smooth((s - leg['knee'] + bend) / (2 * bend))
    way = np.stack([np.sin(ang), np.cos(ang)], 1)
    path = np.cumsum(way * 0.5, 0)
    path = path - path[np.argmin(np.abs(s))] + hip + np.array(leg.get('move', (0, 0)), float)
    yy, xx = np.mgrid[0:512, 0:512]
    pts = np.stack([xx, yy], -1).reshape(-1, 2).astype(float)
    pick = np.all((pts > path.min(0) - 40) & (pts < path.max(0) + 40), 1)
    p = pts[pick]
    near = np.argmin(((p[:, None] - path[None]) ** 2).sum(2), 1)
    rel = p - path[near]
    normal = np.stack([-way[near][:, 1], way[near][:, 0]], 1)
    along, across = (rel * way[near]).sum(1), (rel * normal).sum(1)
    # Nad stehnem pokračuje stejný průřez, ať konec nohy vždy zajde za tělo
    src = hip + axis * np.maximum(s[near] + along, leg.get('from', 12))[:, None] + side * across[:, None]
    ok = (np.abs(across) < 34) & (np.abs(along) < 8)
    return pick, np.clip(src, 0, 510.99), ok


def warp(img, how):
    """img: premultiplikované RGBA 512 × 512 (jen noha) → stejná noha po ohnutí."""
    pick, src, ok = how
    xi, yi = src[:, 0].astype(int), src[:, 1].astype(int)
    fx, fy = (src[:, 0] - xi)[:, None], (src[:, 1] - yi)[:, None]
    val = (img[yi, xi] * (1 - fx) + img[yi, xi + 1] * fx) * (1 - fy) + (img[yi + 1, xi] * (1 - fx) + img[yi + 1, xi + 1] * fx) * fy
    out = np.zeros((512 * 512, img.shape[2]))
    out[pick] = val * ok[:, None]
    return out.reshape(512, 512, -1)


def polygon(points):
    big = Image.new('L', (2048, 2048))
    ImageDraw.Draw(big).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.asarray(big.resize((512, 512), Image.LANCZOS)).astype(float) / 255


def work(job):
    name, phase, files = job
    leg = LEGS[name][phase]
    how = plan(leg)
    scene_img = Image.open(f'{ART}/hnizdo-{name}-{phase}-scena.webp').convert('RGBA').resize((512, 512), Image.LANCZOS)
    scene = np.asarray(scene_img).astype(float)[..., 3] / 255
    wide = lambda a: np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))).astype(float) / 255
    poly = polygon(leg['poly'])
    # Kresba nohy i s celou obrysovou čarou (maska scény končí v ní)
    part = wide(scene) * poly
    body = scene * (1 - wide(poly))
    # Noha je za tělem: kde je tělo, vrstva není
    hide = wide(body)
    for file in files:
        a = np.asarray(Image.open(file).convert('RGBA').resize((512, 512), Image.LANCZOS)).astype(float) / 255
        w = warp(np.dstack([a[..., :3] * part[..., None], part]), how)
        alpha = w[..., 3] * (1 - hide)
        rgb = np.where(w[..., 3:] > 0.004, w[..., :3] / np.maximum(w[..., 3:], 0.004), 0)
        col = os.path.basename(file)[len(f'hnizdo-{name}-{phase}'):-5]
        folder = f'{OUT}/barvy' if col else OUT
        Image.fromarray(np.clip(np.dstack([rgb, alpha]) * 255, 0, 255).astype('uint8')).save(f'{folder}/hnizdo-{name}-{phase}-kridla{col}.webp', quality=88)
    full = np.maximum(body, warp((scene * poly)[..., None], how)[..., 0])
    white = np.full((512, 512, 3), 255, 'uint8')
    Image.fromarray(np.dstack([white, np.clip(full * 255, 0, 255).astype('uint8')])).save(f'{OUT}/hnizdo-{name}-{phase}-kridla-scena.webp', lossless=True, quality=100, method=4)
    return len(files)


def run():
    os.makedirs(f'{OUT}/barvy', exist_ok=True)
    jobs = []
    for name, phases in LEGS.items():
        for phase in phases:
            jobs.append((name, phase, [f'{ART}/hnizdo-{name}-{phase}.webp'] + sorted(f for f in glob.glob(f'{ART}/barvy/hnizdo-{name}-{phase}-*.webp') if re.fullmatch(rf'hnizdo-{name}-{phase}-[a-z]+\.webp', os.path.basename(f)))))
    with Pool(4) as pool:
        print(f'{sum(pool.map(work, jobs))} vrstev')


if __name__ == '__main__':
    run()
