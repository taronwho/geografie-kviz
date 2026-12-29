#!/usr/bin/env python3
"""Barvy ikonek doplňků Mudrlanta (docs/obrazky/132-ikony-oblekani.md): z ikonky icons/doplnky/<id>-ikona.webp vyrobí osm barevných variant.
Vrstvy na sově mají stejné cílové barvy (TARGET), ale dělá je scripts/oblekani/export.py z velkých zdrojů.

Použití: python3 scripts/oblekani-barvy.py [--do=složka] [id ...]

RULES říká, které plochy doplňku se barví. Barva jde v prostoru Lab: střední světlost plochy dostane cílovou barvu, stíny a lesk zůstanou.
Vlastní odstín z palety počítá prohlížeč z těchto variant (doplnky-barva.js), proto musí mít varianta stejnou průhlednost jako původní obrázek."""
import os
import sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons', 'doplnky')
TARGET = {
    'cervena': (206, 40, 44), 'oranzova': (238, 122, 26), 'zluta': (247, 200, 44), 'zelena': (48, 150, 70),
    'modra': (44, 104, 212), 'fialova': (138, 70, 194), 'ruzova': (240, 112, 170), 'cerna': (62, 62, 70)
}


def H(lo, hi, s=0.3, v=0.3, **more):
    return {'kind': 'hue', 'lo': lo, 'hi': hi, 's': s, 'v': v, **more}


DARK = {'kind': 'dark'}            # tlustá černá plocha (cylindr, páska), ne tenký obrys
LIGHT = {'kind': 'light'}          # bílá a světle šedá
STEEL = {'kind': 'steel'}          # šedá a šedomodrá
CREAM = {'kind': 'cream'}          # krémový papír a látka, ne krémový okraj samolepky
GOLD = H(24, 58, 0.45, 0.4)
BLUE = H(196, 246, 0.3)
YELLOW = H(36, 62, 0.5, 0.45)
RULES = {
    'bryle': [H(205, 260, 0.15, 0.2)], 'motylek': [BLUE], 'sala': [H(75, 160, 0.2)], 'slunecni-bryle': [H(335, 15, 0.45)],
    'lupa': [H(8, 42, 0.45, 0.4)], 'kvetina': [H(325, 5, 0.35, 0.4)], 'koruna': [GOLD], 'sluchatka': [H(338, 14, 0.45)], 'medaile': [GOLD],
    'vavrin': [H(55, 135, 0.2, 0.25)], 'kompas': [H(8, 42, 0.4, 0.3)], 'vlajka': [BLUE], 'svitek': [{**CREAM, 'rim': False}], 'helma': [H(8, 40, 0.5, 0.35)],
    'sitka': [{**CREAM}], 'prilba': [YELLOW], 'lab-bryle': [H(195, 245, 0.18, 0.2)], 'knir': [LIGHT], 'baret': [BLUE], 'metr': [YELLOW],
    'mikrofon': [STEEL, DARK], 'brk': [CREAM, LIGHT], '3d-bryle': [{**LIGHT, 'warm': 0.14}], 'celenka': [BLUE], 'cylindr': [DARK], 'letecke-bryle': [H(12, 48, 0.45, 0.35)],
    'stetoskop': [H(160, 200, 0.35)], 'kouzelnicky-klobouk': [H(205, 255, 0.3, 0.2)], 'zlaty-retez': [GOLD], 'hulka': [H(32, 62, 0.35, 0.7)],
    'svatozar': [H(30, 62, 0.3, 0.45)], 'piratsky-klobouk': [DARK], 'maska': [BLUE], 'mec': [STEEL], 'plast': [BLUE],
    'pochoden': [H(5, 58, 0.5, 0.6)], 'vrtulka': [YELLOW], 'srdickove-bryle': [H(320, 352, 0.35)], 'vencek': [H(8, 50, 0.5, 0.5)],
    'paska': [DARK], 'hrnek': [H(155, 200, 0.25)], 'cestovatelsky-klobouk': [H(22, 50, 0.22, 0.35)], 'globus': [H(190, 232, 0.35)],
    'namornicka-cepice': [H(205, 250, 0.3, 0.2)], 'praporky': [{**CREAM, 'rim': False}], 'dvourohy-klobouk': [DARK], 'krejzlik': [LIGHT], 'blesk': [YELLOW],
    'zlate-rouno': [H(26, 60, 0.3, 0.45)], 'hnizdo': [H(5, 45, 0.3, 0.25)], 'dalekohled': [GOLD], 'kladivko': [H(12, 33, 0.4, 0.3)],
    'krystal': [H(255, 305, 0.25)], 'banka': [H(170, 205, 0.35)], 'vybuch': [STEEL], 'magnet': [H(340, 14, 0.5)], 'jablko': [H(34, 56, 0.5, 0.45)],
    'paleta': [H(12, 33, 0.35, 0.35)], 'dali-knir': [DARK], 'plany': [BLUE], 'tesarska-tuzka': [H(350, 24, 0.5)], 'hvezdne-bryle': [H(20, 58, 0.2, 0.4, rim=False)],
    'kytara': [YELLOW], 'knihy': [H(20, 50, 0.5, 0.3)], 'pulmesicove-bryle': [GOLD], 'popcorn': [BLUE], 'filmovy-pas': [CREAM],
    'pistalka': [BLUE], 'pohar': [GOLD], 'klic': [STEEL], 'ozubene-kolo': [STEEL], 'celovka': [H(200, 250, 0.15, 0.2)],
    'kucharska-cepice': [LIGHT], 'kucharsky-satek': [H(85, 165, 0.3)], 'panev': [H(190, 250, 0.12, 0.12)],
    'cepice-zimni': [H(190, 232, 0.18, 0.35)], 'karneval': [H(258, 305, 0.3)], 'destnik': [H(36, 62, 0.5, 0.45)], 'slamak': [BLUE],
    'snorchl': [H(165, 200, 0.35)], 'zmrzlina': [H(318, 355, 0.2, 0.5)], 'tuzka': [YELLOW], 'lampion': [H(8, 55, 0.5, 0.55)],
    'sala-zimni': [H(125, 178, 0.3, 0.2)]
}


def ramp(x, a, b):
    return np.clip((x - a) / (b - a), 0, 1)


def weights(rgb, alpha, spec):
    hsv = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    r, b = rgb[..., 0], rgb[..., 2]
    kind = spec['kind']
    if kind in ('hue', 'light'):
        # krémový okraj samolepky zůstává: světlá málo sytá plocha u průhledného okolí
        pale = (s > 0.14) & (s < 0.47) & (v > 0.8) & (h > 18) & (h < 58) & (alpha > 0.2)
        near_edge = ndimage.distance_transform_edt(alpha > 0.35) < 5
        labels, _ = ndimage.label(pale & near_edge)
        ring = np.isin(labels, np.setdiff1d(np.unique(labels[ndimage.binary_dilation(alpha < 0.35, iterations=1)]), 0))
        rim = 1 - ndimage.gaussian_filter(ring.astype(np.float32), 0.5)
    if kind == 'hue':
        lo, hi = spec['lo'], spec['hi']
        width = (hi - lo) % 360
        off = np.abs((h - (lo + width / 2) + 180) % 360 - 180) - width / 2
        return ramp(-off, -7, 1) * ramp(s, spec['s'] - 0.1, spec['s']) * ramp(v, spec['v'] - 0.12, spec['v']) * (rim if spec.get('rim', True) else 1)
    if kind == 'dark':
        cold = (h > 195) & (h < 255) & (s < 0.72)
        near = (v < 0.5) & ((s < 0.42) | (v < 0.2) | cold) & (alpha > 0.5) & ~((h > 320) & (s > 0.45) & (v > 0.12))
        thick = ndimage.binary_opening(near, iterations=1)
        thick = ndimage.binary_dilation(thick, iterations=2) & near
        thick = ndimage.binary_fill_holes(thick) & (s < 0.72)
        return ndimage.gaussian_filter(thick.astype(np.float32), 0.6)
    if kind == 'steel':
        limit = np.where((h > 190) & (h < 240), 0.62, 0.42)
        return ramp(limit - s, 0, 0.08) * ramp(v, 0.3, 0.42) * (1 - ramp(r - b, 0.05, 0.11))
    if kind == 'light':
        return ramp(0.24 - s, 0, 0.06) * ramp(v, 0.5, 0.62) * (1 - ramp(r - b, spec.get('warm', 0.05), spec.get('warm', 0.05) + 0.06))
    # krémová plocha: světlá, slabě sytá do žluta; okraj samolepky souvisí s průhledným okolím
    w = ramp(r - b, 0.06, 0.12) * ramp(v, 0.55, 0.68) * ramp(0.62 - s, 0, 0.08)
    edge = ndimage.binary_dilation(alpha < 0.4, iterations=1)
    body = (w > 0.45) & (alpha > 0.3)
    labels, _ = ndimage.label(body & (ndimage.distance_transform_edt(alpha > 0.4) < 6))
    ring = np.isin(labels, np.setdiff1d(np.unique(labels[edge]), 0))
    return w * ~ndimage.binary_dilation(ring, iterations=1)


def paint(im, name):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3]
    lab = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2Lab)
    parts = [weights(rgb, alpha, spec) for spec in RULES[name]]
    out = {}
    for color, target in TARGET.items():
        t = cv2.cvtColor(np.array(target, np.float32).reshape(1, 1, 3) / 255, cv2.COLOR_RGB2Lab)[0, 0]
        res = lab.copy()
        for spec, w in zip(RULES[name], parts):
            mask = (w > 0.6) & (alpha > 0.6)
            if mask.sum() < 8:
                continue
            mid = np.median(lab[..., 0][mask])
            L = lab[..., 0]
            up, down = 0.8, 0.85
            if spec['kind'] in ('light', 'cream'):
                down = 1.25  # stíny na bílé jsou mělké, v syté barvě by plocha splynula
            if spec['kind'] == 'dark':
                up, down = 1.0, 0.5
            new = np.where(L > mid, t[0] + (L - mid) * up * (100 - t[0]) / max(100 - mid, 25), t[0] + (L - mid) * down)
            new = np.clip(new, 4, 99)
            gain = np.where(new < t[0], np.power(np.clip(new / t[0], 0, 1), 0.75), 1 - 0.75 * np.clip((new - t[0]) / (100 - t[0]), 0, 1))
            goal = np.dstack([new, t[1] * gain, t[2] * gain])
            res = res * (1 - w[..., None]) + goal * w[..., None]
        done = np.clip(cv2.cvtColor(res.astype(np.float32), cv2.COLOR_Lab2RGB), 0, 1)
        changed = np.max(np.stack(parts), axis=0) > 0.004
        done = np.where(changed[..., None], done, rgb)
        out[color] = Image.fromarray(np.dstack([done * 255, alpha * 255]).round().clip(0, 255).astype(np.uint8), 'RGBA')
    return out


def main(args):
    folder = next((a[5:] for a in args if a.startswith('--do=')), OUT)
    os.makedirs(folder, exist_ok=True)
    ids = [a for a in args if not a.startswith('--')] or list(RULES)
    for name in ids:
        for color, im in paint(Image.open(os.path.join(OUT, f'{name}-ikona.webp')), name).items():
            im.save(os.path.join(folder, f'{name}-ikona-{color}.webp'), 'WEBP', quality=84, alpha_quality=100, method=5)


if __name__ == '__main__':
    main(sys.argv[1:])
