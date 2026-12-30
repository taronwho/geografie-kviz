#!/usr/bin/env python3
# Retuš vrstev s roztaženými křídly božských tvorů: pod roztaženým křídlem nesmí být vidět složené (docs/obrazky/139-bozska-vejce.md).
#   kejhal-2 až 5   ovál složeného křídla na boku nahradí hladký přechod barev z okolního těla
#   cheprer-4, 5    zavřené krovky: zadeček dostane články a z průsvitných blanek zmizí oblouk krovky
# Pouští se jednou na čerstvé řezy z rozrez-faze.py (a bozska-odstin.py), potom scripts/hnizdo-art.py a hnizdo-mezery.py.
#   python3 scripts/bozska-kridla.py <složka s řezy>      zapíše do branding/hnizdo   (Pillow, numpy, opencv, scipy)
import os, sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'branding', 'hnizdo')
# Oblast složeného křídla v bodech zdroje 1024 a síla retuše
BOK = {
    2: ([(292, 612), (345, 585), (400, 612), (440, 632), (505, 612), (525, 640), (445, 678), (330, 668)], .6),
    3: ([(262, 590), (290, 566), (380, 530), (470, 535), (560, 520), (590, 560), (592, 610), (570, 660), (510, 698), (420, 712), (330, 700), (278, 668), (258, 630)], 1),
    4: ([(255, 575), (290, 525), (390, 505), (480, 520), (560, 490), (628, 480), (640, 540), (620, 600), (560, 640), (450, 652), (350, 652), (285, 622)], 1),
    5: ([(245, 560), (300, 530), (400, 590), (500, 580), (570, 540), (625, 500), (672, 505), (690, 560), (660, 620), (600, 660), (500, 690), (400, 700), (320, 690), (262, 645)], 1),
}


def load(folder, name):
    return np.asarray(Image.open(os.path.join(folder, f'hnizdo-{name}-kridla.png')).convert('RGB')).astype(np.float32)


def save(rgb, name):
    Image.fromarray(np.clip(rgb, 0, 255).round().astype(np.uint8)).save(os.path.join(OUT, f'hnizdo-{name}-kridla.png'), optimize=True)


def poly(points, shape=(1024, 1024)):
    m = np.zeros(shape, np.uint8); cv2.fillPoly(m, [np.round(points).astype(np.int32)], 1); return m.astype(bool)


def feather(m, s):
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)[..., None]


def harmonic(rgb, hole, body, step=4):
    """Hladká výplň: Laplaceova rovnice v díře, okraj dávají jen body těla (obrys a křídlo barvu nepřidávají)."""
    w = body & ~hole; h, l = rgb.shape[0] // step, rgb.shape[1] // step
    pool = lambda a: a[:h * step, :l * step].reshape(h, step, l, step, -1).mean((1, 3))
    weight = pool(w.astype(np.float32))[..., 0]; color = pool(rgb * w[..., None]) / np.maximum(weight, 1e-6)[..., None]
    known = weight > .6; dom = known | (pool(hole.astype(np.float32))[..., 0] > 0)
    idx = -np.ones(dom.shape, int); idx[dom] = np.arange(dom.sum()); ys, xs = np.nonzero(dom)
    rows, cols = [], []; free = ~known[ys, xs]
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        yy, xx = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, l - 1); ok = free & dom[yy, xx]
        rows.append(np.nonzero(ok)[0]); cols.append(idx[yy, xx][ok])
    r, c = np.concatenate(rows), np.concatenate(cols); n = len(ys)
    links = coo_matrix((np.ones(len(r)), (r, c)), (n, n)).tocsr(); degree = np.asarray(links.sum(1)).ravel()
    A = (diags(np.where(free, np.maximum(degree, 1e-3), 1)) - links).tocsc(); out = np.zeros((h, l, 3), np.float32)
    for ch in range(3): out[ys, xs, ch] = spsolve(A, np.where(free, 0, color[ys, xs, ch]))
    # mimo oblast nejbližší hodnota, ať zvětšení netáhne černou
    near = nd.distance_transform_edt(~dom, return_distances=False, return_indices=True)
    return cv2.resize(cv2.GaussianBlur(out[near[0], near[1]], (0, 0), 1.5), (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC)


def goose(folder, phase):
    rgb = load(folder, f'kejhal-{phase}'); points, power = BOK[phase]
    luma = rgb @ np.array([.299, .587, .114], np.float32); zone = poly(points)
    # tělo = světlé nebo teplé plochy bez obrysu; křídlo oddělují jeho tmavé obrysy (souvislá plocha od semene na břiše)
    open_ = cv2.erode((luma > 135).astype(np.uint8), np.ones((5, 5), np.uint8))
    blue = rgb[..., 2] > rgb[..., 0]
    label, _ = nd.label(open_.astype(bool) & ~blue); seed = {2: (640, 560), 3: (600, 640), 4: (600, 640), 5: (640, 720)}[phase]
    body = cv2.dilate((label == label[seed]).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (luma > 120)
    if phase == 3: body &= ~poly([(150, 250), (560, 250), (545, 505), (520, 530), (478, 541), (420, 549), (390, 535), (330, 500)])
    if phase >= 4: body &= ~poly({4: [(150, 250), (560, 250), (560, 440), (560, 480), (520, 505), (440, 528), (380, 505)],
                                  5: [(150, 250), (560, 250), (590, 430), (600, 500), (560, 545), (500, 580), (420, 604), (330, 580), (290, 530)]}[phase])
    if phase == 2: body &= ~poly([(280, 410), (420, 420), (500, 560), (500, 600), (450, 626), (380, 612), (330, 570)])
    # tenké tahy uvnitř oválu (obrys složeného křídla) patří k retuši taky
    inner = nd.binary_closing(zone & body, iterations=9) & zone
    edge = nd.binary_dilation(~nd.binary_closing(body, iterations=9), iterations=3)
    hole = inner & ~edge
    smooth = harmonic(rgb, hole, body & ~edge)
    a = feather(hole, 5) * power; a = np.where((inner | (body & zone))[..., None], a, 0) if phase != 2 else a * hole[..., None]
    save(rgb * (1 - a) + smooth * a, f'kejhal-{phase}')
    return hole


def membrane(rgb, seed):
    """Průsvitná blanka: hladká plocha a na ni zpátky jen žilky, oblouk zavřené krovky pod ní zmizí."""
    luma = rgb @ np.array([.299, .587, .114], np.float32)
    label, _ = nd.label(luma > 62); wing = nd.binary_fill_holes(nd.binary_opening(label == label[seed], iterations=3))
    core = nd.binary_erosion(wing, iterations=3); w = core.astype(np.float32)
    base = np.stack([cv2.medianBlur(rgb[..., c].astype(np.uint8), 31) for c in range(3)], -1).astype(np.float32)
    detail = rgb - base; size = np.abs(detail).max(2, keepdims=True)
    detail *= np.clip((size - 14) / 22, 0, 1)
    wide = lambda v: cv2.GaussianBlur(v, (0, 0), 70)
    smooth = wide(base * w[..., None]) / np.maximum(wide(w), 1e-3)[..., None]
    a = feather(nd.binary_erosion(core, iterations=3), 2) * core[..., None]
    return rgb * (1 - a) + (smooth + detail) * a


def segments(rgb, zone, xs, top, bottom, dark, light, bulge=26):
    """Články zadečku: oblouky vyklenuté dozadu, vlevo od čáry světlo."""
    for x in xs:
        t = np.linspace(0, 1, 60); pts = np.stack([x - bulge * np.sin(np.pi * t), top + (bottom - top) * t], 1)
        for shift, width, color, k in ((9, 9, light, .5), (0, 4, dark, .85)):
            m = np.zeros(zone.shape, np.uint8); cv2.polylines(m, [np.round((pts + (shift, 0)) * 16).astype(np.int32)], False, 1, width, cv2.LINE_AA, 4)
            a = feather(m, 1.2 if shift == 0 else 3) * k * feather(zone, 1.5); rgb = rgb * (1 - a) + np.array(color, np.float32) * a
    return rgb


def gradient(zone, stops):
    ys = np.arange(zone.shape[0]); return np.stack([np.interp(ys, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], -1)[:, None].astype(np.float32)


def beetle(folder):
    rgb = load(folder, 'cheprer-5')
    for seed in ((400, 230), (620, 330)): rgb = membrane(rgb, seed)
    zone = poly([(182, 722), (177, 700), (179, 660), (186, 632), (191, 625), (230, 647), (262, 665), (297, 683), (322, 690), (345, 697), (372, 708), (340, 726), (290, 738), (235, 744), (203, 736)])
    a = feather(zone, 1.6); rgb = rgb * (1 - a) + gradient(zone, [(620, (27, 38, 92)), (690, (21, 30, 74)), (740, (18, 24, 58))]) * a
    rgb = segments(rgb, zone, (236, 292), 600, 745, (12, 13, 40), (40, 54, 112), 20)
    save(rgb, 'cheprer-5')

    rgb = load(folder, 'cheprer-4')
    luma = rgb @ np.array([.299, .587, .114], np.float32)
    # zlatý lem zavřené krovky pod blankami i s jeho spodní čarou
    box = np.zeros(luma.shape, bool); box[574:626, 392:556] = True
    gold = nd.binary_opening(box & (rgb[..., 0] > 150) & (rgb[..., 0] > rgb[..., 2] + 45) & (luma > 95), iterations=1)
    gold &= poly([(392, 577), (440, 579), (480, 589), (505, 601), (540, 607), (552, 600), (556, 626), (392, 626)]); rim = nd.binary_dilation(gold, iterations=3)
    for x in range(392, 556):
        rows = np.nonzero(gold[:, x])[0]
        if len(rows): rim[rows.max():rows.max() + 16, x] = True
    label, _ = nd.label(nd.binary_erosion((luma > 95) & ~gold, iterations=4)); belly = nd.binary_dilation(label == label[660, 350], iterations=6) & (luma > 78)
    zone = (belly | rim) & (np.arange(1024)[None, :] < 575)
    print('zadeček brouka', belly.sum(), 'bodů')
    zone = nd.binary_closing(zone, iterations=3)
    a = feather(zone, 1.4) * np.clip((590 - np.arange(1024)) / 60, 0, 1)[None, :, None].astype(np.float32)
    a = np.maximum(a, feather(rim, 1))
    rgb = rgb * (1 - a) + gradient(zone, [(580, (166, 226, 214)), (660, (150, 212, 202)), (745, (118, 176, 168)), (800, (104, 156, 150))]) * a
    rgb = segments(rgb, nd.binary_erosion(zone, iterations=2), (282, 352, 422, 492), 575, 800, (84, 128, 130), (186, 238, 228), 30)
    # obrys blanky a krovky, kde na něj navazoval zlatý lem
    line = np.zeros(luma.shape, np.uint8)
    for pts in ([(380, 577), (420, 574), (450, 575), (474, 583), (500, 596), (518, 602)], [(560, 586), (555, 602), (552, 624)]):
        cv2.polylines(line, [np.array(pts, np.int32)], False, 1, 7, cv2.LINE_AA)
    a = feather(line, 1); rgb = rgb * (1 - a) + np.array((94, 8, 18), np.float32) * a
    save(rgb, 'cheprer-4')


if __name__ == '__main__':
    folder = sys.argv[1]
    for p in BOK: goose(folder, p)
    beetle(folder)
