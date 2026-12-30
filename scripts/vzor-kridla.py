#!/usr/bin/env python3
# Rozpjatá křídla vzoru Bennu (Papyrusová) a Ohniváka (Chochlomská) z přírodní vrstvy křídel (docs/obrazky/144-obsidianovy-motyl.md):
# pírka dostanou barvy vzoru po pásech od ramene, kresba, stín a průhlednost zůstanou z přírodní vrstvy. Kde se vrstva shoduje
# s přírodním tělem, vezme se tělo vzoru. Převod barev z těla dělal z pestrých vzorů hnědou směs. Nic se negeneruje.
#   python3 scripts/vzor-kridla.py          (Pillow, numpy, scipy; pouští se po scripts/hnizdo-art.py, který by vrstvy vyrobil znovu po starém)
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'icons', 'hnizdo')
# rameno (x, y v obrázku 512 px), pásy [(do vzdálenosti, barva)] od ramene ke špičkám
VZORY = {
    ('bennu', 'papyrusova'): ((222, 205), [(52, (72, 176, 160)), (82, (178, 62, 36)), (112, (72, 176, 160)), (146, (52, 74, 158)), (184, (214, 146, 74)), (999, (44, 62, 150))]),
    ('ohnivak', 'chochloma'): ((205, 225), [(48, (226, 160, 34)), (999, (182, 28, 20))]),
}


def load(name):
    return np.asarray(Image.open(os.path.join(ART, name + '.webp')).convert('RGBA')).astype(np.float32)


def lum(a):
    return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114


for (sp, vzor), ((cx, cy), bands) in VZORY.items():
    wing, body, look = load(f'hnizdo-{sp}-5-kridla'), load(f'hnizdo-{sp}-5'), load(f'barvy/hnizdo-{sp}-5-{vzor}')
    rgb, y = wing[..., :3], lum(wing)
    sat = rgb.max(-1) - rgb.min(-1)
    yy, xx = np.mgrid[:512, :512]
    dist = np.hypot(xx - cx, yy - cy)
    if sp == 'bennu':   # pírka jsou šedomodrá, tělo a okraj světlé, obrys hnědočervený
        feather = (rgb[..., 2] > rgb[..., 0] + 6) & (y < 190)
        ref = 120.
    else:               # pírka jsou oranžová až červená, okraj samolepky krémový
        feather = (sat > 70) & (rgb[..., 0] > 120)
        ref = 150.
    feather = nd.binary_closing(feather, iterations=1)
    # Každé pírko má jednu barvu: oblasti se rozlijí od nejsvětlejších míst ke kresbě mezi pírky a pás určí jejich střed
    soft = nd.gaussian_filter(y, 1.6)
    seeds, n = nd.label((soft == nd.maximum_filter(soft, 13)) & feather)
    cost = np.clip(255 - nd.gaussian_filter(y, .7), 0, 255).astype(np.uint8)
    seeds[nd.binary_erosion(~feather, iterations=2)] = n + 1
    cell = nd.watershed_ift(cost, seeds.astype(np.int32))
    far = nd.mean(dist, cell, np.arange(n + 2))
    dist = np.where(cell <= n, far[cell], dist)
    paint = np.zeros((512, 512, 3), np.float32)
    lo = 0
    for hi, col in bands:
        paint[(dist >= lo) & (dist < hi)] = col
        lo = hi
    shade = np.clip(y / ref, .25, 1.45)[..., None]
    new = np.where(shade <= 1, paint * shade, paint + (255 - paint) * (shade - 1) * .55)
    if sp == 'bennu':   # bílé peří hrudi je ve vzoru krémové
        white = nd.gaussian_filter(((sat < 45) & (y > 120) & ~feather).astype(np.float32), .8)[..., None]
        rgb = rgb * (1 - white) + np.clip(np.array([250., 232., 196.]) * (y / 232)[..., None], 0, 255) * white
    a = nd.gaussian_filter(feather.astype(np.float32), .6)[..., None]
    out = rgb * (1 - a) + new * a
    same = (np.abs(wing - body).max(-1) < 26) & (wing[..., 3] > 0) & (look[..., 3] > 200)
    same = nd.gaussian_filter(nd.binary_opening(same, iterations=2).astype(np.float32), .8)[..., None]
    out = out * (1 - same) + look[..., :3] * same
    path = os.path.join(ART, 'barvy', f'hnizdo-{sp}-5-kridla-{vzor}.webp')
    Image.fromarray(np.dstack([np.clip(out, 0, 255), wing[..., 3]]).astype(np.uint8), 'RGBA').save(path, 'WEBP', quality=88, alpha_quality=100, method=6)
    print(os.path.basename(path), os.path.getsize(path))
