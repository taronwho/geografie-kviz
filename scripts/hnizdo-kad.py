#!/usr/bin/env python3
"""Káď s vodou v Sovím lese pro tvory, kteří dýchají pod vodou (docs/obrazky/126-ryba-kreveta-dinosauri.md, vzhled nest-kad-ui.js).
Vstup branding/hnizdo/kad-les.png (samolepka na pozadí #2d3034 s krémovým okrajem), výstup dva obrázky ve stejném rámu 480 × 224:
  icons/hnizdo/kad-les.webp        celá káď bez krémového okraje (za tvorem)
  icons/hnizdo/kad-les-predek.webp jen přední stěna a poloprůhledná voda před tvorem (před tvorem, ve scéně i jako maska)
Hladinu najde podle modré barvy. Káď se srovná tak, aby šířka, střed hladiny a dno seděly na rozměry KAD v nest-kad-ui.js.
Použití: python3 scripts/hnizdo-kad.py [--zdroj=<soubor>] [--voda=x0,y0,x1,y1] [--nahled=<soubor.png>] [--vystup=<složka>]
  --voda   ruční obdélník hladiny ve zdroji 1024 × 1024, když ji barva nenajde správně
  --nahled káď s axolotlem a chobotnicí na světlém i tmavém podkladu, ke kontrole okem"""
import importlib.util
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
spec = importlib.util.spec_from_file_location('hnizdo_art', os.path.join(ROOT, 'scripts', 'hnizdo-art.py'))
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)

# Rám obrázku a kde v něm káď stojí (stejná čísla hlídá tests/nest-kad.test.js proti nest-kad-ui.js)
FRAME_W, FRAME_H = 480, 224
OUTER = 0.96            # šířka kádě v rámu
WATER_Y = 60            # střed hladiny
BOTTOM_Y = 209          # dno
# Voda kolem těla: uvnitř menší elipsy (podíl šířky a výšky hladiny) je tvor nad vodou, před ní pod vodou
BODY_RX, BODY_RY = 0.68, 0.55
WATER_ALPHA = 0.8       # jak moc přední voda tvora zakryje
STRETCH = (0.62, 1.35)   # svislé roztažení proti vodorovnému, mimo něj je káď moc vysoká nebo nízká


def find_water(a, m):
    """Obdélník hladiny: největší souvislá modrá plocha uvnitř kádě (lesky uvnitř se zacelí)."""
    blue = ((a[..., 2] > a[..., 0] + 22) & (a[..., 2] > 90) & (m > 0.5)).astype(np.uint8)
    blue = cv2.morphologyEx(blue, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    count, _, stats, _ = cv2.connectedComponentsWithStats(blue, connectivity=8)
    if count < 2: sys.exit('Hladina nenalezena: zadej ji ručně --voda=x0,y0,x1,y1')
    x, y, w, h, area = stats[1 + int(np.argmax(stats[1:, 4]))]
    if area < 0.6 * np.pi / 4 * w * h: print(f'POZOR: modrá plocha není elipsa (vyplněná z {area / (w * h):.2f}), zkontroluj náhled nebo zadej --voda')
    return tuple(int(v) for v in (x, y, x + w, y + h))


def front_alpha(m, water):
    """Průhlednost přední vrstvy: stěna od předního okraje hladiny dolů celá, voda před tvorem částečně."""
    x0, y0, x1, y1 = water
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32)
    arc = lambda ax, ay: cy + ay * np.sqrt(np.clip(1 - ((xx - cx) / ax) ** 2, 0, 1))
    step = lambda line, soft: np.clip((yy - line) / soft + 0.5, 0, 1)
    return m * np.maximum(step(arc(rx, ry), 1.6), WATER_ALPHA * step(arc(rx * BODY_RX, ry * BODY_RY), 2.4))


def build(path, water=None):
    im = Image.open(path).convert('RGB')
    if im.size != (1024, 1024): im = im.resize((1024, 1024), Image.LANCZOS)
    tmp = os.path.join(art._tmp_dir(), 'kad-les.png')
    im.save(tmp)
    a = np.asarray(im).astype(np.float32)
    alpha = np.asarray(art.icons.cut(tmp, 'kad-les', crop=False)).astype(np.float32)[..., 3]
    m = art.scene_alpha(a, alpha)
    water = water or find_water(a, m)
    ys, xs = np.nonzero(m > 0.5)
    left, right, bottom = xs.min(), xs.max() + 1, ys.max() + 1
    kx = FRAME_W * OUTER / (right - left)
    ky = (BOTTOM_Y - WATER_Y) / (bottom - (water[1] + water[3]) / 2)
    print(f'hladina {water}, káď {left} až {right}, dno {bottom}, svislé roztažení {ky / kx:.2f}')
    if not STRETCH[0] <= ky / kx <= STRETCH[1]: print('POZOR: káď je moc vysoká nebo moc nízká, tvar by se viditelně zkreslil')
    move = np.float32([[kx, 0, FRAME_W / 2 - kx * (left + right) / 2], [0, ky, BOTTOM_Y - ky * bottom]])
    # Zmenšení s předem vynásobeným krytím, ať na okraji nezůstane krémová ani tmavá linka (čtyřikrát jemnější mezikrok)
    big = cv2.warpAffine(np.dstack([a * m[..., None], m * 255]), move * 4, (FRAME_W * 4, FRAME_H * 4), flags=cv2.INTER_AREA)
    small = cv2.resize(big, (FRAME_W, FRAME_H), interpolation=cv2.INTER_AREA)
    m2 = np.clip(small[..., 3] / 255, 0, 1)
    rgb = small[..., :3] / np.maximum(m2, 1 / 255)[..., None]
    box = [water[0] * kx + move[0, 2], water[1] * ky + move[1, 2], water[2] * kx + move[0, 2], water[3] * ky + move[1, 2]]
    print('hladina v rámu', [round(v) for v in box])
    if m2[0].max() > 0.05: print('POZOR: zadní okraj kádě přesahuje nad rám a je uříznutý, posuň WATER_Y nebo zvětši FRAME_H')
    layer = lambda al: Image.fromarray(np.dstack([rgb, al * 255]).round().clip(0, 255).astype(np.uint8), 'RGBA')
    return layer(m2), layer(front_alpha(m2, box))


def preview(back, front, path):
    """Stejné usazení jako ve hře (nest-kad-ui.js POSE a KAD, src/input.css .hn-kad)."""
    size = 480
    out = Image.new('RGB', (4 * (size + 80), size + 120), (0, 0, 0))
    for i, (sp, ground) in enumerate([('axolotl', (196, 208, 190)), ('chobotnice', (196, 208, 190)), ('axolotl', (38, 46, 52)), ('chobotnice', (38, 46, 52))]):
        cell = Image.new('RGB', (size + 80, size + 120), ground)
        body = Image.open(os.path.join(art.OUT, f'hnizdo-{sp}-5.webp')).convert('RGBA').resize((size, size), Image.LANCZOS)
        body.putalpha(Image.open(os.path.join(art.OUT, f'hnizdo-{sp}-5-scena.webp')).convert('RGBA').getchannel('A').resize((size, size), Image.LANCZOS))
        small = body.resize((round(size * 0.85),) * 2, Image.LANCZOS)
        w = round(size * 1.16)
        h = round(w * FRAME_H / FRAME_W)
        place = lambda layer, x, y: cell.paste(layer, (round(40 + x), round(40 + y)), layer)
        top = size * 0.91 - h * BOTTOM_Y / FRAME_H
        place(back.resize((w, h), Image.LANCZOS), -size * 0.08, top)
        place(small, size * 0.075, size * 0.76 - size * 0.85 * 0.88)
        place(front.resize((w, h), Image.LANCZOS), -size * 0.08, top)
        out.paste(cell, (i * (size + 80), 0))
    out.save(path)


def main(args):
    opts = dict(arg[2:].split('=', 1) for arg in args if arg.startswith('--') and '=' in arg)
    out = opts.get('vystup', art.OUT)
    water = tuple(int(v) for v in opts['voda'].split(',')) if 'voda' in opts else None
    back, front = build(opts.get('zdroj', os.path.join(art.SRC, 'kad-les.png')), water)
    for im, name in ((back, 'kad-les'), (front, 'kad-les-predek')):
        path = os.path.join(out, f'{name}.webp')
        im.save(path, 'WEBP', quality=88, alpha_quality=100, method=6)
        print(f'{path}  {os.path.getsize(path) / 1024:.0f} kB')
    if 'nahled' in opts: preview(back, front, opts['nahled'])


if __name__ == '__main__':
    main(sys.argv[1:])
