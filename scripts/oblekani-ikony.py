#!/usr/bin/env python3
"""Ikonky doplňků Mudrlanta (docs/obrazky/132-ikony-oblekani.md): z archů s předměty vyřízne samostatné ikonky.

Použití: python3 scripts/oblekani-ikony.py --arch <číslo 1 až 7> <arch.png>   uloží zdroje branding/doplnky-ikony/<id>.jpg
         python3 scripts/oblekani-ikony.py [id ...]                            zdroje → icons/doplnky/<id>-ikona.webp (128 × 128)
Barvy ikonek pak vyrobí scripts/oblekani-barvy.py. Doplňky bez zdroje mají ikonku z vrstvy (scripts/owl-accessory-icons.py)."""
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
    for path in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
        name = os.path.splitext(os.path.basename(path))[0]
        if ids and name not in ids:
            continue
        icon(cut(np.asarray(Image.open(path).convert('RGB')))).save(os.path.join(OUT, f'{name}-ikona.webp'), 'WEBP', quality=90, alpha_quality=100, method=6)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--arch']:
        split(int(sys.argv[2]), sys.argv[3])
    else:
        main(set(sys.argv[1:]))
