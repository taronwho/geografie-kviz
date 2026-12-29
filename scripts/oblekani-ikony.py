#!/usr/bin/env python3
"""Ikonky doplňků Mudrlanta (docs/obrazky/132-ikony-oblekani.md): z archů s předměty vyřízne samostatné ikonky.

Použití: python3 scripts/oblekani-ikony.py --arch <číslo 1 až 7> <arch.png>   uloží zdroje branding/doplnky-ikony/<id>.jpg
         python3 scripts/oblekani-ikony.py [id ...]                            zdroje → icons/doplnky/<id>-ikona.webp (128 × 128)
Barvy ikonek pak vyrobí scripts/oblekani-barvy.py. Devět doplňků z FROM_LAYER má ikonku z čisté
části vrstvy na sově s novým obrysem a okrajem."""
import glob
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'branding', 'doplnky-ikony')
OUT = os.path.join(ROOT, 'icons', 'doplnky')
SIZE = 128
FILL = 0.96  # největší rozměr předmětu v ikonce
SHEETS = {
    1: ['helma prilba cylindr', 'kouzelnicky-klobouk piratsky-klobouk vrtulka', 'cestovatelsky-klobouk kucharska-cepice cepice-zimni'],
    2: ['svatozar hnizdo monokl', 'tesarska-tuzka knihy celovka', 'lab-bryle 3d-bryle hvezdne-bryle'],
    3: ['knir dali-knir pulmesicove-bryle', 'paska snorchl metr', 'stetoskop krejzlik zlate-rouno'],
    4: ['dalekohled filmovy-pas vlajka', 'svitek sitka mikrofon', 'brk hulka mec'],
    5: ['pochoden hrnek globus', 'blesk kladivko banka', 'magnet paleta plany'],
    6: ['popcorn pohar klic', 'panev destnik konvalinky', 'zmrzlina tuzka lampion'],
    7: ['krystal kytara jablko plast', 'praporky vencek letecke-bryle slamak', 'maska namornicka-cepice celenka dvourohy-klobouk',
        'ozubene-kolo zlaty-retez sala-zimni karneval']
}


def background(rgb):
    b = 8
    edge = np.concatenate([rgb[:b].reshape(-1, 3), rgb[-b:].reshape(-1, 3), rgb[:, :b].reshape(-1, 3), rgb[:, -b:].reshape(-1, 3)])
    return np.median(edge, axis=0)


def cut(rgb):
    """Průhlednost: pozadí od okraje a díry, které lemuje krémový okraj (smyčka řetízku), ne tmavé plochy uvnitř kresby (sklo, stín)."""
    rgb = rgb.astype(np.float32)
    dist = np.sqrt(((rgb - background(rgb)) ** 2).sum(axis=2))
    labels, count = ndimage.label(dist < 24)
    cream = (rgb[..., 0] > 205) & (rgb[..., 1] > 185) & (rgb[..., 2] > 140) & (rgb[..., 0] - rgb[..., 2] > 8)
    outside = np.zeros(dist.shape, bool)
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    for index, box in enumerate(ndimage.find_objects(labels), 1):
        y, x = box
        part = np.pad(labels[box] == index, 9)
        if index in border:
            outside |= labels == index
        elif part.sum() > 60:
            y0, x0 = max(0, y.start - 9), max(0, x.start - 9)
            view = cream[y0:y.stop + 9, x0:x.stop + 9]
            part = part[9 - (y.start - y0):, 9 - (x.start - x0):][:view.shape[0], :view.shape[1]]
            ring = ndimage.binary_dilation(part, iterations=8) & ~ndimage.binary_dilation(part, iterations=4)
            if view[ring].mean() > 0.6:
                outside[y0:y0 + part.shape[0], x0:x0 + part.shape[1]] |= part
    near = ndimage.binary_dilation(outside, iterations=3)
    alpha = np.where(outside, 0, np.where(near, np.clip((dist - 24) / 110, 0, 1), 1))
    # poloprůhledný kraj nese barvu krémového okraje, ne tmavého pozadí (jinak halo)
    solid = alpha > 0.98
    nearest = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.where(solid[..., None], rgb, rgb[nearest[0], nearest[1]])
    return np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)


def icon(rgba):
    a = rgba[..., 3] > 30
    labels, count = ndimage.label(ndimage.binary_dilation(a, iterations=2))
    sizes = ndimage.sum(a, labels, range(1, count + 1))
    keep = np.isin(labels, [i + 1 for i, s in enumerate(sizes) if s > max(sizes) * 0.06])  # bez drobných jisker
    rgba = rgba.copy()
    rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
    im = Image.fromarray(rgba, 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox())
    scale = SIZE * FILL / max(im.size)
    # předmět v předem vynásobené průhlednosti (při zmenšení se nemíchá barva neviditelných bodů)
    size = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
    im = im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
    out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    out.alpha_composite(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))
    return out


# Ikonka z vrstvy na sově: (odstíny předmětu ve stupních, nejmenší sytost, brát i neutrální plochy, spodní mez výšky)
FROM_LAYER = {
    'kompas': ([(0, 50)], 0.12, True, 1), 'baret': ([(200, 250), (30, 50)], 0.3, False, 0.8), 'vybuch': ([], 1, True, 1),
    'pistalka': ([(190, 230)], 0.4, True, 1), 'kucharsky-satek': ([(90, 150)], 0.3, False, 1), 'dyne': ([(8, 34), (60, 130)], 0.45, False, 1),
    'srdickove-bryle': ([(320, 350)], 0.4, True, 1), 'jarni-venecek': ([(38, 130)], 0.45, True, 1), 'vavrin': ([(60, 130)], 0.25, False, 1)
}
INK, CREAM = (58, 16, 32), (253, 238, 213)


def from_layer(name):
    """Předmět z vrstvy bez zbytků sovy (peří, obrys a klopa taláru), kolem něj nový tmavý obrys a krémový okraj."""
    hues, smin, neutral, bottom = FROM_LAYER[name]
    im = Image.open(os.path.join(OUT, f'{name}.webp')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
    scale = 460 / max(im.size)
    im = im.convert('RGBa').resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).convert('RGBA')
    a = np.pad(np.asarray(im), ((26, 26), (26, 26), (0, 0)))
    hsv = np.asarray(Image.fromarray(a[..., :3]).convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    core = np.zeros(h.shape, bool)
    for lo, hi in hues:
        core |= (h >= lo) & (h <= hi) & (s >= smin) & (v > 0.27)
    if neutral:
        core |= (s < (0.16 if name != 'srdickove-bryle' else 0.35)) & (v > 0.2)
    core &= a[..., 3] > 150
    core[int(26 + (a.shape[0] - 52) * bottom):] = False
    core = ndimage.binary_opening(core, iterations=2)
    core = ndimage.binary_fill_holes(ndimage.binary_closing(core, iterations=9 if name != 'vavrin' else 4))
    labels, count = ndimage.label(core)
    sizes = ndimage.sum(core, labels, range(1, count + 1))
    core = np.isin(labels, [i + 1 for i, size in enumerate(sizes) if size > max(sizes) * 0.03])
    core = ndimage.gaussian_filter(core.astype(np.float32), 2) > 0.5
    away = ndimage.distance_transform_edt(~core)
    rgb = a[..., :3].astype(np.float32)
    seen = (a[..., 3] > 150)[..., None]
    rgb = np.where(seen, rgb, INK)
    ring = np.clip(away - 0.5, 0, 1)[..., None]
    rgb = rgb * (1 - ring) + np.array(INK) * ring
    ring = np.clip(away - 9.5, 0, 1)[..., None]
    rgb = rgb * (1 - ring) + np.array(CREAM) * ring
    return np.dstack([rgb, np.clip(19.5 - away, 0, 1) * 255]).clip(0, 255).astype(np.uint8)


def split(number, path):
    sheet = np.asarray(Image.open(path).convert('RGB'))
    rows = [row.split() for row in SHEETS[number]]
    mask = np.sqrt(((sheet.astype(np.float32) - background(sheet)) ** 2).sum(axis=2)) > 30
    labels, count = ndimage.label(ndimage.binary_dilation(mask, iterations=3))
    ch, cw = sheet.shape[0] / len(rows), sheet.shape[1] / len(rows[0])
    owner = {}
    for index, center in enumerate(ndimage.center_of_mass(mask, labels, range(1, count + 1)), 1):
        owner[index] = (int(center[0] // ch), int(center[1] // cw))
    os.makedirs(SRC, exist_ok=True)
    for r, row in enumerate(rows):
        for c, name in enumerate(row):
            mine = np.isin(labels, [i for i, cell in owner.items() if cell == (r, c)])
            ys, xs = np.nonzero(mine & mask)
            assert len(ys), f'{name}: prázdné políčko'
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            part = np.where(mine[y0:y1, x0:x1, None], sheet[y0:y1, x0:x1], background(sheet)).astype(np.uint8)
            side = max(part.shape[:2]) + 60
            image = Image.new('RGB', (side, side), tuple(int(v) for v in background(sheet)))
            image.paste(Image.fromarray(part), ((side - part.shape[1]) // 2, (side - part.shape[0]) // 2))
            image.save(os.path.join(SRC, f'{name}.jpg'), quality=95, subsampling=0)
            print(name, part.shape[1], part.shape[0])


def main(ids):
    for name in FROM_LAYER:
        if not ids or name in ids:
            icon(from_layer(name)).save(os.path.join(OUT, f'{name}-ikona.webp'), 'WEBP', quality=90, alpha_quality=100, method=6)
    for path in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
        name = os.path.splitext(os.path.basename(path))[0]
        if name in FROM_LAYER or (ids and name not in ids):
            continue
        icon(cut(np.asarray(Image.open(path).convert('RGB')))).save(os.path.join(OUT, f'{name}-ikona.webp'), 'WEBP', quality=90, alpha_quality=100, method=6)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--arch']:
        split(int(sys.argv[2]), sys.argv[3])
    else:
        main(set(sys.argv[1:]))
