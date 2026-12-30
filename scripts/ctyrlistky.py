#!/usr/bin/env python3
# Čtyřlístková louka (docs/obrazky/143-ctyrlistkova-louka.md): co se na obrázcích udělalo bez generování.
#   girlanda      spojí dvě girlandy lampionů, které na obrázku končily ve vzduchu (hráč 30. 12. 2026): provázek je dokreslený obloukem
#                 přes oblohu a osm lampionů v mezeře je kopie dvou krajních. Jen s --girlanda=<složka s louka-<doba>.png>
#   nepořádek     neporadek-misto-ctyrlistky.png: pás čtyř kousků složený z hotových pásů jiných domovů
# Pak udělá scény, přední vrstvy, ikonu zážitku a nepořádek do icons/hnizdo stejně jako scripts/hnizdo-art.py.   (Pillow, numpy, opencv)
import importlib.util, os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'branding', 'hnizdo')
BG = (0x2d, 0x30, 0x34)
A, B = (262, 446.5), (921, 507.5)          # úvazy krajních lampionů
MA, MB = 0.40, -0.27                        # sklon provázku v nich
RED, GOLD = (258.5, 473, 20.5), (922, 530.5, 20)  # střed a poloměr krajních lampionů
SPAN = B[0] - A[0]


def y_at(x):
    t = (x - A[0]) / SPAN
    return ((2*t**3 - 3*t**2 + 1) * A[1] + (t**3 - 2*t**2 + t) * SPAN * MA + (-2*t**3 + 3*t**2) * B[1] + (t**3 - t**2) * SPAN * MB)


def lantern(img, c, k, flip):
    cx, cy, r = c
    R = 34
    box = (cx - R, cy - R, cx + R, cy + R)
    z = 4
    part = img.transform((2*R*z, 2*R*z), Image.EXTENT, box, Image.BICUBIC)
    m = Image.new('L', part.size, 0)
    d = ImageDraw.Draw(m)
    q = (r + 0.6) * z
    d.ellipse((R*z - q, R*z - q, R*z + q, R*z + q), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(z * 0.55))
    n = round(2 * R * k)
    part, m = part.resize((n, n), Image.LANCZOS), m.resize((n, n), Image.LANCZOS)
    return (part.transpose(Image.FLIP_LEFT_RIGHT), m.transpose(Image.FLIP_LEFT_RIGHT)) if flip else (part, m)


def girlanda(slozka):
    for doba, glow in (('den', 0), ('soumrak', 0.34), ('noc', 0.42)):
        img = Image.open(f'{slozka}/louka-{doba}.png').convert('RGB')
        w, h = img.size
        src = img.copy()
        # barva provázku ze skutečného provázku vlevo (medián nejtmavší čtvrtiny výřezu kolem něj)
        cut = np.asarray(src.crop((226, 425, 250, 445))).reshape(-1, 3).astype(float)
        tone = np.median(cut[np.argsort(cut @ [0.2, 0.3, 0.9])[:70]], axis=0)
        z = 4
        rope = Image.new('RGBA', ((round(SPAN) + 40) * z, 160 * z), (0, 0, 0, 0))
        d = ImageDraw.Draw(rope)
        ox, oy = A[0] - 20, 430
        xs = np.linspace(A[0] - 2, B[0] + 2, 900)
        pts = [((x - ox) * z, (y_at(x) - oy) * z) for x in xs]
        d.line(pts, fill=tuple(int(v) for v in tone * 0.86) + (255,), width=round(3.3 * z), joint='curve')
        d.line([(x, y - 0.8*z) for x, y in pts], fill=tuple(int(min(255, v * 1.22)) for v in tone) + (255,), width=round(1.2 * z))
        for i in range(0, 900, 9):               # zkroucení provázku
            x, y = pts[i]
            d.line((x - 1.4*z, y + 1.4*z, x + 1.4*z, y - 1.4*z), fill=tuple(int(v) for v in tone * 0.78) + (255,), width=round(0.6*z))
        rope = rope.resize((rope.width // z, rope.height // z), Image.LANCZOS)
        spots = [(A[0] + SPAN * i / 9, i) for i in range(1, 9)]
        if glow:
            arr = np.asarray(img).astype(float)
            yy, xx = np.mgrid[0:h, 0:w]
            for x, i in spots:
                cy = y_at(x) + 24
                a = glow * np.exp(-((xx - x)**2 + (yy - cy)**2) / (2 * 25**2))[..., None]
                col = np.array([255, 170, 70]) if i % 2 else np.array([255, 110, 60])
                arr = 255 - (255 - arr) * (1 - a * col / 255)
            img = Image.fromarray(arr.clip(0, 255).astype('uint8'))
        img.paste(rope, (round(ox), oy), rope)
        dr = ImageDraw.Draw(img)
        for x, i in spots:
            k = (1.03, 0.97, 1.0, 1.04, 0.98, 1.02, 0.96, 1.0)[i - 1]
            c = GOLD if i % 2 else RED
            part, m = lantern(src, c, k, i in (3, 4, 7))
            y = y_at(x)
            dr.line((x, y, x + 0.5, y + 5), fill=tuple(int(v) for v in tone * 0.8), width=3)
            cy = y + 3.4 + c[2] * k
            img.paste(part, (round(x - part.width / 2), round(cy - part.height / 2)), m)
        img.save(os.path.join(SRC, 'domovy', f'ctyrlistky-{doba}.jpg'), quality=94, subsampling=0)


def piece(name, index):
    """Kousek pásu nepořádku jako (barva, maska)."""
    rgb = np.asarray(Image.open(os.path.join(SRC, f'neporadek-misto-{name}.png')).convert('RGB')).astype(np.float32)
    k = 2064 / rgb.shape[1]
    if k != 1: rgb = cv2.resize(rgb, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    bg = np.median(rgb[:40, :40].reshape(-1, 3), 0)
    m = (np.abs(rgb - bg).max(2) > 60).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    shapes = [c for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > 4000]
    c = sorted(shapes, key=lambda c: cv2.boundingRect(c)[0])[index]
    x, y, w, h = cv2.boundingRect(c); full = np.zeros(m.shape, np.uint8); cv2.drawContours(full, [c], -1, 1, -1)
    cut = slice(y - 4, y + h + 4), slice(x - 4, x + w + 4)
    return rgb[cut], cv2.GaussianBlur(cv2.erode(full, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .9)[cut][..., None]


KOUSKY = (('vcelin', 0), ('horska', 0), ('louka', 0), ('louka', 1))   # květ jetele, suchá tráva, zelená tráva, stéblo


def neporadek():
    out = np.full((1168, 2064, 3), BG, np.float32)
    for (name, i), cx in zip(KOUSKY, (300, 790, 1290, 1770)):
        rgb, a = piece(name, i); h, w = a.shape[:2]; x, y = cx - w // 2, 584 - h // 2
        out[y:y + h, x:x + w] = out[y:y + h, x:x + w] * (1 - a) + rgb * a
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(SRC, 'neporadek-misto-ctyrlistky.png'), optimize=True)


if __name__ == '__main__':
    slozka = next((x.split('=', 1)[1] for x in sys.argv[1:] if x.startswith('--girlanda=')), '')
    if slozka: girlanda(slozka)
    neporadek()
    spec = importlib.util.spec_from_file_location('hnizdo_art', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hnizdo-art.py'))
    art = importlib.util.module_from_spec(spec); spec.loader.exec_module(art)
    print(art.item('zazitek-ctyrlistky'), art.wide('neporadek-misto-ctyrlistky'))
    for doba in art.DOMOV_TODS: print(art.domov_background('ctyrlistky', doba), art.domov_front('ctyrlistky', doba))
