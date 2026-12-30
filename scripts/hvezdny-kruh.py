#!/usr/bin/env python3
# Zážitek domova Hvězdný kruh a nepořádek domovů božských tvorů bez generování (docs/obrazky/139-bozska-vejce.md).
#   zazitek-hvezdnykruh.png          tři stojící kameny se souhvězdími na trávě, kreslené podle scény domova
#   neporadek-misto-<domov>.png      pás čtyř kousků složený z hotových pásů jiných domovů (PASY)
# Zapíše zdroje do branding/hnizdo a rovnou z nich udělá icons/hnizdo/*.webp stejnou cestou jako scripts/hnizdo-art.py.   (Pillow, numpy, opencv)
import importlib.util, os
import cv2
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'branding', 'hnizdo')
BG, LINE, CREAM, GOLD = (0x2d, 0x30, 0x34), (0x3a, 0x1b, 0x20), (0xfb, 0xe9, 0xc8), (0xff, 0xd9, 0x72)
N = 1024
TRAVA, TRAVA_T, TRAVA_S = (0x6f, 0xa0, 0x4c), (0x4c, 0x7c, 0x3e), (0x93, 0xbf, 0x5f)
KAMEN, KAMEN_T, KAMEN_S = (0x6f, 0x86, 0xa6), (0x4b, 0x5f, 0x80), (0x97, 0xad, 0xc6)
# Kameny (obrys zleva zdola po směru), souhvězdí a jeho spoje v bodech plátna 1024
KAMENY = [
    ([(92, 800), (104, 640), (118, 480), (150, 396), (208, 372), (262, 404), (292, 500), (306, 650), (318, 806), (205, 836)],
     [(168, 470), (236, 520), (184, 598), (250, 668)], [(0, 1), (1, 2), (2, 3)]),
    ([(706, 806), (716, 650), (730, 510), (762, 420), (818, 388), (872, 412), (902, 500), (916, 640), (930, 800), (818, 836)],
     [(846, 478), (780, 548), (862, 612), (800, 690)], [(0, 1), (1, 2), (2, 3)]),
    ([(338, 850), (352, 620), (368, 390), (402, 220), (460, 130), (530, 112), (596, 150), (642, 260), (664, 430), (678, 640), (690, 850), (514, 892)],
     [(436, 300), (520, 244), (590, 320), (560, 430), (458, 446), (596, 560), (500, 636)], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0), (3, 5), (5, 6)]),
]


def smooth(points, n=24):
    """Uzavřená hladká křivka body (Catmull-Rom)."""
    p = np.array(points, float); out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


def soft(mask):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.0)[..., None]


def star(img, x, y, r):
    """Čtyřcípá hvězda se záři."""
    glow = np.zeros(img.shape[:2], np.float32); cv2.circle(glow, (int(x), int(y)), int(r * .9), 1.0, -1)
    glow = cv2.GaussianBlur(glow, (0, 0), r * .55)[..., None] * .55
    img[:] = img * (1 - glow) + np.array(GOLD) * glow
    pts = [(x + (r if i % 2 == 0 else r * .3) * np.sin(i * np.pi / 4), y - (r if i % 2 == 0 else r * .3) * np.cos(i * np.pi / 4)) for i in range(8)]
    m = np.zeros(img.shape[:2], np.uint8); cv2.fillPoly(m, [np.round(np.array(pts) * 16).astype(np.int32)], 1, cv2.LINE_AA, 4)
    a = soft(m); img[:] = img * (1 - a) + np.array((0xff, 0xf6, 0xd8)) * a


def fill(points):
    m = np.zeros((N, N), np.uint8); cv2.fillPoly(m, [np.round(points).astype(np.int32)], 1)
    return m


def paint(img, mask, color):
    a = soft(mask); img[:] = img * (1 - a) + np.array(color, np.float32) * a


def zazitek():
    grow = lambda m, r: cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    ground = np.zeros((N, N), np.uint8); cv2.ellipse(ground, (512, 822), (446, 116), 0, 0, 360, 1, -1)
    stones = [fill(smooth(p)) for p, _, _ in KAMENY]
    body = np.maximum.reduce([ground, *stones])
    img = np.full((N, N, 3), BG, np.float32)
    paint(img, grow(body, 48), CREAM); paint(img, grow(body, 15), LINE); paint(img, ground, TRAVA)
    lower = np.zeros((N, N), np.uint8); cv2.ellipse(lower, (512, 792), (470, 112), 0, 0, 360, 1, -1); paint(img, ground & (1 - lower), TRAVA_T)
    for (points, stars, links), stone in zip(KAMENY, stones):
        paint(img, grow(stone, 15) & body, LINE); paint(img, stone, KAMEN)
        shift = lambda dx, dy: cv2.warpAffine(stone, np.float32([[1, 0, dx], [0, 1, dy]]), (N, N))
        paint(img, stone & (1 - shift(-34, -10)), KAMEN_T)                       # stín vpravo
        paint(img, grow(stone, 0) & shift(10, 12) & (1 - shift(30, 30)), KAMEN_S)  # světlo vlevo nahoře
        for i, j in links:
            line = np.zeros((N, N), np.uint8); cv2.line(line, stars[i], stars[j], 1, 10, cv2.LINE_AA); paint(img, line, GOLD)
        for i, (x, y) in enumerate(stars): star(img, x, y, 40 if i % 2 == 0 else 32)
    # Trsy trávy u paty kamenů
    for cx, base in ((120, 838), (290, 868), (360, 896), (515, 922), (668, 896), (745, 866), (905, 838)):
        tuft = [(cx - 46, base), (cx - 50, base - 62), (cx - 24, base - 28), (cx - 6, base - 92), (cx + 14, base - 30), (cx + 48, base - 66), (cx + 46, base)]
        t = fill(np.array(tuft, float)); paint(img, grow(t, 9) & body, LINE); paint(img, t & body, TRAVA_S)
        paint(img, fill(np.array([(cx - 60, base - 2), (cx + 60, base - 2), (cx + 52, base + 16), (cx - 52, base + 16)], float)) & body, TRAVA if base < 890 else TRAVA_T)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(SRC, 'zazitek-hvezdnykruh.png'), optimize=True)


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


PASY = {'hvezdnykruh': (('svatyne', 3), ('sad', 2), ('sad', 3), ('mauricius', 2)),      # oblázky, větvička, sedmikráska, stočený list
        'pahorek': (('jezirko', 0), ('lotos', 1), ('bazina', 0), ('horska', 0)),         # stonek, list lotosu, stéblo papyru, suchá tráva
        'duny': (('savana', 0), ('oaza', 1), ('svatyne', 3), ('savana', 1))}            # trs trávy, suché listy, modré kameny, lusk


def neporadek(domov):
    out = np.full((1168, 2064, 3), BG, np.float32)
    for (name, i), cx in zip(PASY[domov], (300, 790, 1290, 1770)):
        rgb, a = piece(name, i); h, w = a.shape[:2]; x, y = cx - w // 2, 584 - h // 2
        out[y:y + h, x:x + w] = out[y:y + h, x:x + w] * (1 - a) + rgb * a
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(SRC, f'neporadek-misto-{domov}.png'), optimize=True)


if __name__ == '__main__':
    zazitek()
    for domov in PASY: neporadek(domov)
    spec = importlib.util.spec_from_file_location('hnizdo_art', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hnizdo-art.py'))
    art = importlib.util.module_from_spec(spec); spec.loader.exec_module(art)
    print(art.item('zazitek-hvezdnykruh'), *(art.wide(f'neporadek-misto-{domov}') for domov in PASY))
