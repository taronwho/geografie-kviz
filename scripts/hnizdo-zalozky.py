#!/usr/bin/env python3
"""Ikonky záložek péče v Hnízdě (docs/obrazky/122-ikonky-zalozek.md, č. 4998): vyřízne z archu 4 × 4 na bílém pozadí jednotlivé
ikonky a uloží je jako icons/hnizdo/zalozka-<id>.webp (128 × 128, průhledné pozadí). Bez generování.
Použití: python3 scripts/hnizdo-zalozky.py <arch.jpg>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

IDS = ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'olej', 'teplo', 'leky', 'uklid', 'uceni', 'zima', 'domov', 'hlidani', 'posily']
OUT = Path(__file__).resolve().parent.parent / 'icons' / 'hnizdo'
SIZE = 128
FILL = 122
# Drobné kousky mimo hlavní tvar (jiskřičky, bublinky vedle vany) by v malé velikosti dělaly jen šum
MIN_PART = 0.035
# Ikonky s průhledem, kterým má být vidět pozadí (ucho konvičky): bílá uzavřená uvnitř obrysu se taky vyřízne
HOLES = {'olej'}


def cut(cell, holes=False):
    rgb = cell.astype(float)
    # Vzdálenost od bílé: pozadí je jen bílá spojená s okrajem políčka, bílá uvnitř obrysu (skořápka, pěna, sklo) zůstane
    far = 255 - rgb.min(axis=2)
    back, _ = ndimage.label(far < 26)
    edge = set(np.unique(np.concatenate([back[0], back[-1], back[:, 0], back[:, -1]]))) - {0}
    outside = np.isin(back, list(edge))
    if holes:
        inner = ndimage.sum(far < 26, back, range(1, back.max() + 1))
        outside |= np.isin(back, [i + 1 for i, size in enumerate(inner) if size > 300])
    solid = ndimage.binary_opening(~outside, iterations=1)
    parts, n = ndimage.label(solid, structure=np.ones((3, 3)))
    sizes = ndimage.sum(solid, parts, range(1, n + 1))
    keep = np.isin(parts, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * MIN_PART])
    # Měkký okraj: krytí podle vzdálenosti od bílé jen v tenkém pruhu u obrysu, barva okraje bez přimíchané bílé
    near = ndimage.binary_dilation(keep, iterations=2)
    core = ndimage.binary_erosion(keep, iterations=1)
    alpha = np.where(core, 1.0, np.where(near, np.clip((far - 8) / 120, 0, 1), 0.0))
    a = np.maximum(alpha, 0.02)[..., None]
    color = np.where(core[..., None], rgb, np.clip((rgb - 255 * (1 - a)) / a, 0, 255))
    return np.dstack([color, alpha * 255]).round().astype(np.uint8)


def main(source):
    sheet = np.asarray(Image.open(source).convert('RGB'))
    step = sheet.shape[0] // 4
    for i, name in enumerate(IDS):
        y, x = divmod(i, 4)
        # Řádky archu nejsou přesně po čtvrtinách: vršky a spodky ikonek se srovnají podle obsahu
        image = Image.fromarray(cut(sheet[y * step:(y + 1) * step, x * step:(x + 1) * step], name in HOLES), 'RGBA')
        box = image.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        image = image.crop(box)
        k = FILL / max(image.size)
        # Zmenšení s předem vynásobeným krytím (bez světlého lemu)
        px = np.asarray(image).astype(float)
        px[..., :3] *= px[..., 3:] / 255
        size = (max(1, round(image.width * k)), max(1, round(image.height * k)))
        small = np.dstack([np.asarray(Image.fromarray(px[..., c].astype(np.float32), 'F').resize(size, Image.LANCZOS)) for c in range(4)])
        al = np.clip(small[..., 3:], 0, 255)
        small = np.dstack([np.clip(small[..., :3] * 255 / np.maximum(al, 1), 0, 255), al]).round().astype(np.uint8)
        out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        out.paste(Image.fromarray(small, 'RGBA'), ((SIZE - size[0]) // 2, (SIZE - size[1]) // 2))
        out.save(OUT / f'zalozka-{name}.webp', quality=90, method=6)


if __name__ == '__main__':
    main(sys.argv[1])
