#!/usr/bin/env python3
"""Ozdoby hnízda do scény (docs/obrazky/155-ozdoby-do-sceny.md).
Z obrázku do Tržnice (icons/hnizdo/predmet-<id>.webp) udělá podobu do hnízda (icons/hnizdo/scena-<id>.webp): bez světlého okraje
samolepky, s tenčím obrysem do dřeva, měkčím světlem shora, zavěšené na provázku a hřebíku, nebo zapuštěné v mechu se stínem.
  python3 scripts/ozdoby-scena.py [id …]      zapíše obrázky
  python3 scripts/ozdoby-scena.py --kontrola   nic nezapíše, skončí chybou, když některý chybí"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'hnizdo')
ZEM = ['kaminky', 'sisky', 'dyne', 'kraslice', 'musle', 'hribek', 'vetrnik', 'levandule', 'mohylka', 'snehulak', 'zlaty-globus']
VISI = ['venecek', 'lucernicka', 'pernikove-srdce', 'zvonek-zlaty', 'lampion', 'zvonkohra', 'ptaci-budka', 'kvetinovy-venec']
RETEZ = ['vlajecka', 'hvezdicky', 'listi']
N = 320  # strana výsledku

def cut(im):
    """Obrázek bez světlého okraje: od průhledného kraje dovnitř se odebere vše krémové."""
    a = np.asarray(im.convert('RGBA')).astype(float)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    cream = (r > 205) & (g > 190) & (b > 160) & (r - b > 6) & (r - b < 70) & (r - g < 30)
    path = (al < 250) | cream
    lab, _ = nd.label(np.pad(path, 1, constant_values=True), structure=np.ones((3, 3)))
    out = (lab == lab[0, 0])[1:-1, 1:-1]
    # díry (vnitřek věnce, oko lucerny): průhledné plochy a krémový okraj kolem nich
    seed = al < 30
    more, n = nd.label(path, structure=np.ones((3, 3)))
    for k in set(np.unique(more[seed])) - {0}:
        out |= more == k
    keep = ~out
    lab, n = nd.label(keep)
    if n:
        size = nd.sum(keep, lab, range(1, n + 1))
        for k, s in enumerate(size, 1):
            if s < 12: keep[lab == k] = False
    # tenčí obrys: kousek tmavé linky pryč, měkký kraj
    soft = np.clip(nd.gaussian_filter(nd.binary_erosion(keep, iterations=1).astype(float), 0.8) * 1.5 - 0.25, 0, 1)
    # obrys do teplé tmavé hnědé, ať není ostře vínový
    d = nd.distance_transform_edt(keep)
    lum = (r + g + b) / 3
    line = (np.clip(1 - (lum - 45) / 60, 0, 1) * np.clip(1 - (d - 5) / 3, 0, 1))[..., None]
    rgb = a[..., :3] * (1 - 0.6 * line) + np.array([52, 34, 20]) * 0.6 * line
    return rgb, soft

def light(rgb, al):
    """Méně křiklavé barvy, světlo shora a tmavší spodek jako v dutině."""
    h = rgb.shape[0]
    ys = np.where(al.max(axis=1) > 0.2)[0]
    t = np.clip((np.arange(h) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)[:, None, None]
    gray = rgb.mean(axis=2, keepdims=True)
    rgb = gray + (rgb - gray) * 0.84
    rgb = rgb * (0.97 - 0.27 * t ** 1.4) * np.array([1.0, 0.965, 0.89])
    # okraje se stáčejí do stínu
    d = nd.distance_transform_edt(al > 0.5)[..., None]
    return np.clip(rgb * (0.8 + 0.2 * np.clip(d / 16, 0, 1)), 0, 255)

def picture(rgb, al):
    return Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'), 'RGBA')

def put(canvas, im, box):
    """Vloží obrázek (oříznutý na obsah) do boxu, celý a zarovnaný dolů na střed; vrátí jeho obdélník."""
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
    x0, y0, x1, y1 = box
    k = min((x1 - x0) / im.width, (y1 - y0) / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x = round((x0 + x1 - im.width) / 2)
    return im, (x, round(y1) - im.height)

def rope(draw, pts, w=5):
    draw.line(pts, fill=(46, 30, 17, 255), width=w + 3, joint='curve')
    draw.line(pts, fill=(134, 101, 62, 255), width=w, joint='curve')
    draw.line([(x - 1, y) for x, y in pts], fill=(170, 134, 88, 255), width=1)

def nail(draw, x, y):
    draw.ellipse([x - 8, y - 6, x + 8, y + 10], fill=(24, 15, 9, 150))
    draw.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(58, 48, 42, 255), outline=(26, 18, 13, 255), width=2)
    draw.ellipse([x - 4, y - 5, x + 1, y - 1], fill=(150, 138, 124, 255))

def shadow(size, im, at, dx, dy, blur, power):
    layer = Image.new('L', size, 0)
    layer.paste(im.getchannel('A'), (at[0] + dx, at[1] + dy))
    layer = layer.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * power))
    out = Image.new('RGBA', size, (20, 11, 5, 0))
    out.putalpha(layer)
    return out

def make(id):
    src = Image.open(os.path.join(ROOT, f'predmet-{id}.webp'))
    rgb, al = cut(src)
    im = picture(light(rgb, al), al)
    rnd = np.random.default_rng(sum(map(ord, id)))
    k = 2
    if id in RETEZ:
        w, h = src.size
        im = im.resize((w * k, h * k), Image.LANCZOS)
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())
        A = np.asarray(im)[..., 3] > 90
        # krátký řetěz dostane po stranách provázek až ke dřevu
        side = 0 if id == 'vlajecka' else 230
        drop = 0 if id == 'vlajecka' else 74
        size = (im.width + 2 * side + 40, im.height + drop + 60)
        at = (side + 20, drop + 16)
        both = Image.new('RGBA', size, (0, 0, 0, 0))
        d = ImageDraw.Draw(both)
        # konec řetězu = jeho nejvyšší bod v krajní sedmině
        ends = []
        for part, x0 in ((A[:, : im.width // 7], 0), (A[:, -(im.width // 7):], im.width - im.width // 7)):
            y = int(np.where(part.any(axis=1))[0][0]) + 9
            ends.append((at[0] + x0 + int(np.where(part[y])[0].mean()), at[1] + y))
        nails = [(14, 14), (size[0] - 14, 14)] if side else ends
        if side:
            for (ex, ey), (nx, ny) in zip(ends, nails):
                rope(d, [(nx + (ex - nx) * t, ny + (ey - ny) * (t ** 0.8 if t else 0)) for t in np.linspace(0, 1, 12)], 7)
        both.alpha_composite(im, at)
        out = Image.new('RGBA', size, (0, 0, 0, 0))
        out.alpha_composite(shadow(size, both, (0, 0), 5, 11, 7, 0.55))
        out.alpha_composite(both)
        d = ImageDraw.Draw(out)
        for x, y in nails: nail(d, int(x), int(y))
        return out.resize((640, round(640 * size[1] / size[0])), Image.LANCZOS)
    size = (N * k, N * k)
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    M = N * k
    if id in ZEM:
        im, at = put(out, im, (M * .1, M * .05, M * .9, M * .92))
        base = at[1] + im.height
        half = im.width * 0.5
        # stín na mechu pod věcí
        sh = Image.new('L', size, 0)
        ImageDraw.Draw(sh).ellipse([M / 2 - half * 1.12, base - M * .075, M / 2 + half * 1.2, base + M * .05], fill=205)
        s = Image.new('RGBA', size, (14, 17, 5, 0)); s.putalpha(sh.filter(ImageFilter.GaussianBlur(13)))
        out.alpha_composite(s)
        out.alpha_composite(im, at)
    else:
        wreath = id in ('venecek', 'kvetinovy-venec')
        im, at = put(out, im, (M * .07, M * (.13 if wreath else .2), M * .93, M * .96))
        A = np.asarray(im)[..., 3] > 120
        xs = np.where(A[: max(6, im.height // 40)].any(axis=0))[0]
        tx = at[0] + int(xs.mean())
        cord = Image.new('RGBA', size, (0, 0, 0, 0))
        d = ImageDraw.Draw(cord)
        top = 26
        if wreath: rope(d, [(tx - 26, at[1] + 26), (tx, top + 6), (tx + 26, at[1] + 26)])
        else: rope(d, [(tx, top + 6), (tx + 1, (top + at[1]) // 2), (tx, at[1] + 14)])
        nail(d, tx, top)
        both = cord.copy(); both.alpha_composite(im, at)
        out.alpha_composite(shadow(size, both, (0, 0), 13, 17, 12, 0.6))
        out.alpha_composite(both)
    return out.resize((N, N), Image.LANCZOS)

def tuft():
    """Trs mechu a trávy u paty věci (scena-pata.webp), kreslí se přes její spodní kraj jen na místech s trávou."""
    k, w, h = 2, 320, 90
    out = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    rnd = np.random.default_rng(7)
    d = ImageDraw.Draw(out)
    cx, base = w * k / 2, h * k * 0.74
    blades = []
    for i in range(210):
        u = rnd.normal(0, 0.45)
        if abs(u) > 0.98: continue
        y = base + rnd.uniform(-10, 34) * (1 - u * u)
        blades.append((y, u))
    for y, u in sorted(blades):
        x = cx + u * w * k * 0.44
        hh = rnd.uniform(30, 96) * (1 - 0.55 * abs(u)) * (0.6 if abs(u) < 0.5 else 1)
        lean = rnd.uniform(-26, 26) + u * 26
        c = [(58, 78, 26), (78, 100, 34), (98, 120, 42), (44, 60, 22), (116, 134, 52)][rnd.integers(5)]
        ww = rnd.uniform(5, 10)
        d.polygon([(x - ww, y), (x + ww, y), (x + lean * 0.5 + ww * 0.5, y - hh * 0.6), (x + lean, y - hh), (x + lean * 0.5 - ww * 0.5, y - hh * 0.6)], fill=c + (255,))
    return out.filter(ImageFilter.GaussianBlur(0.8)).resize((w, h), Image.LANCZOS)

def pinwheel(im):
    """Větrník na dvě vrstvy: tyčka (scena-vetrnik.webp) a vrtulka se středem uprostřed obrázku (scena-vetrnik-vrtulka.webp)."""
    a = np.asarray(im).copy()
    al = a[..., 3]
    white = (a[..., :3].min(axis=2) > 165) & (al > 200)
    lab, n = nd.label(white)
    ys, xs = np.nonzero(al > 200)
    mid = (xs.min() + xs.max()) / 2
    best = max(range(1, n + 1), key=lambda k: (lab == k).sum() - 2 * abs(np.nonzero(lab == k)[1].mean() - mid))
    cy, cx = [int(round(v.mean())) for v in np.nonzero(lab == best)]
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    brown = (r - b > 12) & (r < 190) & (g < 130) & (r - g < 75) & (g > b - 6)
    stick = (abs(xx - cx) < 13) & (yy > cy + 14) & (brown | (yy > cy + 95))
    stick = nd.binary_dilation(stick, iterations=2) & (abs(xx - cx) < 13) & (yy > cy + 14)
    lower = yy > cy + 118
    wheel = ~stick & ~lower
    R = int(np.hypot(yy - cy, xx - cx)[wheel & (al > 60)].max()) + 3
    rot = np.zeros((2 * R, 2 * R, 4), 'uint8')
    src = a.copy(); src[~wheel] = 0
    y0, x0 = cy - R, cx - R
    for y in range(2 * R):
        for x in range(2 * R):
            if 0 <= y + y0 < a.shape[0] and 0 <= x + x0 < a.shape[1]: rot[y, x] = src[y + y0, x + x0]
    rest = a.copy(); rest[wheel] = 0
    # tyčka pokračuje až pod střed vrtulky
    row = rest[cy + 70, cx - 14:cx + 15].copy()
    for y in range(cy - 4, cy + 70): rest[y, cx - 14:cx + 15] = row
    n = a.shape[0]
    print('vrtulka (podíl obrázku): střed', round(cx / n, 4), round(cy / n, 4), 'poloměr', round(R / n, 4))
    return Image.fromarray(rest), Image.fromarray(rot)

def pole(src):
    """Hůl s obloukem, na jejíž špičce věc visí (scena-hul.webp, zdroj branding/hnizdo/ozdoba-hul.png na růžovém pozadí)."""
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(float)
    W, H = im.size
    key = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = np.clip((110 - key) / 70, 0, 1)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 12, 0, None) * (key > 30)
    a[..., 0] -= spill * 0.6; a[..., 2] -= spill
    yy, xx = np.mgrid[0:H, 0:W]
    al[(xx > W * 0.60) & (yy > H * 0.196)] = 0  # kovaný háček pryč, věc visí na vlastním hřebíku
    rgb = light(a, al)
    out = picture(rgb, nd.gaussian_filter(nd.minimum_filter(al, 3), 0.8))
    out = out.crop((int(W * 0.17), 0, int(W * 0.80), H))
    return out.resize((round(out.width * 420 / H), 420), Image.LANCZOS)

def main():
    args = sys.argv[1:]
    ids = [a for a in args if not a.startswith('--')] or ZEM + VISI + RETEZ
    if '--kontrola' in args:
        miss = [i for i in ids if not os.path.exists(os.path.join(ROOT, f'scena-{i}.webp'))]
        if miss: sys.exit('Chybí ozdoby do scény: ' + ', '.join(miss))
        return
    if not [a for a in args if not a.startswith('--')]:
        tuft().save(os.path.join(ROOT, 'scena-pata.webp'), quality=88, method=6)
        src = os.path.join(ROOT, '..', '..', 'branding', 'hnizdo', 'ozdoba-hul.png')
        if os.path.exists(src): pole(src).save(os.path.join(ROOT, 'scena-hul.webp'), quality=88, method=6)
    for i in ids:
        im = make(i)
        if i == 'vetrnik':
            im, wheel = pinwheel(im)
            wheel.save(os.path.join(ROOT, 'scena-vetrnik-vrtulka.webp'), quality=88, alpha_quality=92, method=6)
        im.save(os.path.join(ROOT, f'scena-{i}.webp'), quality=88, alpha_quality=92, method=6)
    print(len(ids), 'ozdob do scény')

main()
