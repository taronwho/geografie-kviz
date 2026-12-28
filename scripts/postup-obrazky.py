#!/usr/bin/env python3
"""Obrázky oken záložky Postup (docs/obrazky/128-postup.md): branding/postup/*.png -> icons/postup/*.webp

  medaile.png     pět prázdných medailí na tmavém pozadí -> medaile-<tón>.webp (průhledné, 208 × 208)
  medailon.png    zlatý medailon se sovou                -> medailon.webp (průhledný, 560 × 560)
  vitrina.png     skříň se třemi výklenky                -> vitrina.webp (1080 na šířku)
  pas-strana.png  papír vnitřní stránky pasu             -> pas-strana.webp (720 na šířku)

Spuštění: python3 scripts/postup-obrazky.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'branding' / 'postup'
OUT = ROOT / 'icons' / 'postup'
TONES = ['bronze', 'silver', 'gold', 'brand', 'diamond']


def circles(image, least):
    """Kruhy na jednolitém tmavém pozadí: střed a poloměr podle obrysu, shora dolů a zleva doprava."""
    rgb = np.asarray(image.convert('RGB')).astype(int)
    back = np.median(np.concatenate([rgb[:24].reshape(-1, 3), rgb[-24:].reshape(-1, 3)]), axis=0)
    mask = np.abs(rgb - back).sum(axis=2) > 46
    mask = ndimage.binary_opening(mask, iterations=2)
    labels, count = ndimage.label(ndimage.binary_fill_holes(mask))
    found = []
    for index, (rows, cols) in enumerate(ndimage.find_objects(labels), 1):
        height, width = rows.stop - rows.start, cols.stop - cols.start
        if min(height, width) < least:
            continue
        found.append(((cols.start + cols.stop) / 2, (rows.start + rows.stop) / 2, (width + height) / 4))
    return sorted(found, key=lambda c: (round(c[1] / (least * 1.2)), c[0]))


def cut(image, circle, size, inset):
    """Vyříznutý kruh s hladkým okrajem; inset = o kolik bodů zdroje dovnitř, ať nezůstane pozadí."""
    x, y, radius = circle
    radius -= inset
    scale = 4
    box = [int(round(v)) for v in (x - radius - 4, y - radius - 4, x + radius + 4, y + radius + 4)]
    part = image.convert('RGB').crop(box)
    mask = Image.new('L', (part.width * scale, part.height * scale), 0)
    cx, cy = (x - box[0]) * scale, (y - box[1]) * scale
    ImageDraw.Draw(mask).ellipse([cx - radius * scale, cy - radius * scale, cx + radius * scale, cy + radius * scale], fill=255)
    part.putalpha(mask.resize(part.size, Image.LANCZOS))
    return part.resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(SRC / 'medaile.png')
    medals = circles(sheet, 300)
    assert len(medals) == len(TONES), f'čekám {len(TONES)} medailí, nalezeno {len(medals)}'
    for tone, circle in zip(TONES, medals):
        cut(sheet, circle, 208, 3).save(OUT / f'medaile-{tone}.webp', quality=84, method=6)
    coin = Image.open(SRC / 'medailon.png')
    cut(coin, max(circles(coin, 900), key=lambda c: c[2]), 560, 3).save(OUT / 'medailon.webp', quality=82, method=6)
    case = Image.open(SRC / 'vitrina.png').convert('RGB')
    case.resize((1080, round(1080 * case.height / case.width)), Image.LANCZOS).save(OUT / 'vitrina.webp', quality=80, method=6)
    page = Image.open(SRC / 'pas-strana.png').convert('RGB')
    page.resize((720, round(720 * page.height / page.width)), Image.LANCZOS).save(OUT / 'pas-strana.webp', quality=62, method=6)
    for path in sorted(OUT.glob('*.webp')):
        print(path.name, Image.open(path).size, path.stat().st_size)


if __name__ == '__main__':
    main()
