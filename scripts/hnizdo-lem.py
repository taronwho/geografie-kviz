#!/usr/bin/env python3
"""Dočištění masky scény u tvorů, kterým v koutech (mezi nohama, u chocholky) zůstal kus krémového lemu samolepky.
Od průhledného okraje se jde dovnitř jen po barvě lemu a maska <tělo>-scena.webp se tam vynuluje. Obrázek tvora se nemění,
takže barevné podoby není třeba dělat znovu. Spouštět po hnizdo-art.py (ten masku vyrobí celou znovu).
Použití: python3 scripts/hnizdo-lem.py [druh] [--nahled=<soubor.png>]"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'hnizdo')
# druh: fáze -> okna [(x0, y0, x1, y1), další] v obrázku 512, kde se smí čistit (None = celý tvor, jen s uzavřeným tmavým obrysem)
KDE = {'modrinka': {2: None, 3: None, 4: None, 5: None}, 'parukarka': {3: [(70, 401, 354, 454)], 4: [(62, 395, 356, 453)], 5: [(249, 95, 304, 172), (60, 391, 365, 454)]}}
def cisti(d, f, okno):
    c = np.asarray(Image.open(f'{A}/hnizdo-{d}-{f}.webp').convert('RGBA')).astype(np.float32)
    p = f'{A}/hnizdo-{d}-{f}-scena.webp'; m = np.asarray(Image.open(p).convert('RGBA')).copy(); a = m[..., 3]
    ven = c[..., 3] < 40; okraj = nd.distance_transform_edt(~ven); ring = (okraj > 2) & (okraj < 5) & (c[..., :3].min(-1) > 170)
    lem = np.median(c[ring][:, :3], 0)
    jako = (np.abs(c[..., :3] - lem).max(-1) < (34 if okno else 20)) & (c[..., 3] > 0)
    if okno:
        k = np.zeros_like(jako)
        for x0, y0, x1, y1 in okno: k[y0:y1, x0:x1] = 1
        jako &= k
    lab, _ = nd.label(jako | ven); reg = np.isin(lab, np.unique(lab[ven])) & jako
    if not okno: # uvnitř nohou a ocasu i uzavřené koutky dole
        reg |= jako & (nd.distance_transform_edt(a > 40) < 3) & (a > 0)
    zbyt = (reg & (a > 90)).sum()
    g = np.asarray(Image.fromarray((nd.binary_dilation(reg, iterations=1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))).astype(np.float32) / 255
    m[..., 3] = (a * (1 - np.clip(g * 1.25, 0, 1))).astype(np.uint8)
    # Uložit bezztrátově (jako hnizdo-art.py) a stejné místo uvolnit i v masce s křídly, kde vrstva křídel nic nekreslí
    Image.fromarray(m).save(p, lossless=True, quality=100, method=4)
    k = f'{A}/hnizdo-{d}-{f}-kridla'
    if os.path.exists(f'{k}-scena.webp'):
        w = np.asarray(Image.open(f'{k}.webp').convert('RGBA').resize((512, 512)))[..., 3]
        q = np.asarray(Image.open(f'{k}-scena.webp').convert('RGBA')).copy()
        q[..., 3] = np.where(w < 10, np.minimum(q[..., 3], m[..., 3]), q[..., 3])
        Image.fromarray(q).save(f'{k}-scena.webp', lossless=True, quality=100, method=4)
    return zbyt
if __name__ == '__main__':
    jen = [x for x in sys.argv[1:] if not x.startswith('--')]
    for d in jen or KDE:
        for f, o in KDE[d].items(): print(d, f, 'odebráno bodů', cisti(d, f, o))
