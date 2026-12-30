#!/usr/bin/env python3
"""Odstín těla podle věku u obra Pchan-kua a zlaté husy (docs/obrazky/139-bozska-vejce.md): generátor nakreslil sousední fáze stejně barevné.
Bere čerstvě rozřezané zdroje (scripts/rozrez-faze.py --zkouska=složka) a zapíše je s upraveným odstínem do branding/hnizdo. Mění se jen tělo:
váha roste se sytostí barvy srsti nebo peří, takže obrys, oko, rohy, zobák, nohy, límec a krémový okraj zůstanou na bod stejné.
Pouští se jednou po rozřezání, výrazy se skládají až z upraveného těla (na hotové zdroje v branding/hnizdo se nepouští, odstín by se přičetl dvakrát).

Použití: python3 scripts/bozska-odstin.py <složka s rozřezanými zdroji>"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'branding', 'hnizdo')
DARK = np.array([45, 48, 52], np.float32)
step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)

# Modrá srst: posun barvy (R, G, B) a kontrast stínů kolem střední barvy
SRST = {'pchanku-1': ((30, 24, 20), 0.9, (100, 128, 150)), 'pchanku-2': ((60, 68, 70), 1.1, (75, 102, 129)), 'pchanku-3': ((18, 30, 40), 1.1, (71, 96, 123))}
# Husa: násobek kanálů světlého peří (body) a zlatého peří (gold)
PERI = {'kejhal-1': {'body': (1.0, 0.965, 0.72), 'gold': (1.0, 0.985, 0.72)},
        'kejhal-2': {'body': (1.0, 0.985, 0.80), 'gold': (1.0, 0.99, 0.80)},
        'kejhal-3': {'body': (1.0, 1.0, 1.0), 'gold': (0.985, 0.90, 0.52)}}
# Kde se zlatí jen křídlo a hřbet (stín pod bříškem zůstane krémový), mnohoúhelník v bodech zdroje 1024 × 1024
KRIDLO = {'kejhal-3': [(250, 500), (400, 440), (640, 430), (600, 540), (585, 640), (500, 725), (380, 725), (250, 690)],
          'kejhal-3-kridla': [(230, 120), (420, 100), (560, 330), (560, 500), (520, 560), (430, 560), (250, 420)]}


def figure(a):
    """Kresba bez pozadí a bez krémového okraje samolepky: co není od kraje obrázku dosažitelné přes světlé body do 26 px od pozadí."""
    away = np.sqrt(((a - DARK) ** 2).sum(axis=2))
    labels, _ = ndimage.label(away < 30)
    ground = labels == labels[0, 0]
    size = np.bincount(labels.ravel())
    ground |= (away < 30) & (size[labels] > 40) & (np.arange(a.shape[0])[:, None] > 750)      # uzavřená mezera mezi nohama
    near = ndimage.distance_transform_edt(~ground) < 26
    line = (a[..., 0] < 190) & (a[..., 1] < 110)          # tmavě vínový obrys
    line = ndimage.binary_dilation(line, iterations=1)
    labels, _ = ndimage.label(near & ~line)
    outside = np.isin(labels, np.unique(labels[ndimage.binary_dilation(ground, iterations=2) & near & ~line]))
    return ~(outside & near) & ~ndimage.binary_dilation(ground, iterations=2)


def fur(a, spec, place=None):
    shift, contrast, mid = (np.array(v, np.float32) for v in spec)
    w = step(a[..., 2] - a[..., 0], 8, 42) * figure(a)
    return a + w[..., None] * (shift + (contrast - 1) * (a - mid))


def feathers(a, spec, place=None):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    warm = figure(a) * step(g, 120, 160) * step(g - 0.62 * r, 0, 12)      # bez obrysu, zobáku a nohou (červenooranžové)
    warm = warm * step(r - b, 4, 20) * step(r, 150, 185)
    gold = step(r - b, 80, 125)
    if place:
        im = Image.new('L', (a.shape[1], a.shape[0]))
        ImageDraw.Draw(im).polygon(place, fill=1)
        gold = gold * ndimage.gaussian_filter(np.asarray(im).astype(np.float32), 9)
    k = np.array(spec['body'], np.float32) * (1 - gold[..., None]) + np.array(spec['gold'], np.float32) * gold[..., None]
    return a * (1 + warm[..., None] * (k - 1))


def main(folder):
    for table, make in ((SRST, fur), (PERI, feathers)):
        for name, spec in table.items():
            for layer in ('', '-kridla'):
                file = f'hnizdo-{name}{layer}.png'
                if not os.path.exists(os.path.join(folder, file)): continue
                a = np.asarray(Image.open(os.path.join(folder, file)).convert('RGB')).astype(np.float32)
                Image.fromarray(make(a, spec, KRIDLO.get(name + layer)).round().clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, file), optimize=True)
                print(file)


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
