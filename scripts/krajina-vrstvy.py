#!/usr/bin/env python3
"""Krajina z dálky: vrstvy letů pro den, soumrak a noc (docs/sovicka/198-prostredi-dospelych.md, docs/obrazky/156-krajina.md).

Vstup: branding/krajina (krajina, mista) a hotové denní vrstvy letů branding/krajina/vrstvy (scripts/krajina-pokus).
Výstup: icons/hnizdo/krajina/<vrstva>-<den|soumrak|noc>.webp. Denní vrstvy se jen uloží, soumrak a noc se z nich přebarví:
převod barev se naučí z dvojic krajiny a míst (den → noc) a okraje se plynule srovnají s vnější vrstvou a s hnízdem uvnitř.
Použití: krajina-vrstvy.py [krajina|mista|hnizda|les …]
"""
import sys, os, json
import cv2, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B, I, O = ROOT + '/branding/krajina/', ROOT + '/icons/hnizdo/', ROOT + '/icons/hnizdo/krajina/'
os.makedirs(O, exist_ok=True)
TODS = ['den', 'soumrak', 'noc']
MISTA = {'hory': (.6086, .0343, .155), 'rybnik': (.138, .4541, .24), 'pobrezi': (.47, .7, .28), 'savana': (.02, .16, .28), 'prales': (.55, .14, .24)}
rd = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
rz = lambda a, w, h: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if w < a.shape[1] else cv2.INTER_CUBIC)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def save(name, rgb, al=None, q=80):
    rgb = np.clip(rgb, 0, 255).round().astype(np.uint8)
    im = Image.fromarray(rgb) if al is None else Image.fromarray(np.dstack([rgb, np.clip(al * 255, 0, 255).round().astype(np.uint8)]))
    im.save(O + name + '.webp', quality=q, method=6, alpha_quality=70)
KRAJ = {t: rd(B + 'krajina' + ('' if t == 'den' else '-' + t) + '.webp') for t in TODS}
# --- Převod barev den → tod: 3D tabulka naučená z dvojic, prázdná místa doplní rozmazání ---
def lut(tod, n=24, dvojice=None):
    s, c = np.zeros((n, n, n, 3), np.float64), np.zeros((n, n, n), np.float64)
    pary = dvojice or [(B + 'krajina', 3)] + [(B + 'mista/' + m, 1) for m in MISTA]
    for p, w in pary:
        den = p + '.webp' if os.path.exists(p + '.webp') else p + '-den.webp'
        a, b = rz(rd(den), 459, 816).reshape(-1, 3), rz(rd(p + '-' + tod + '.webp'), 459, 816).reshape(-1, 3)
        k = np.round(a / 255 * (n - 1)).astype(int)
        np.add.at(s, tuple(k.T), (b - a) * w); np.add.at(c, tuple(k.T), w)
    from scipy.ndimage import gaussian_filter as gf
    out, ww = np.zeros_like(s), np.zeros_like(c)
    for sig, v in ((1.3, 1), (2.6, .03), (6, .0003)):
        cc = gf(c, sig); ww += cc * v
        for i in range(3): out[..., i] += gf(s[..., i], sig) * v
    return out / (ww[..., None] + 1e-9)
def apply(T, a):
    n = T.shape[0]; h, w = a.shape[:2]
    from scipy.ndimage import map_coordinates as mc
    k = np.clip(a.reshape(-1, 3).T / 255 * (n - 1), 0, n - 1)
    return a + np.stack([mc(T[..., i], k, order=1) for i in range(3)], 1).reshape(h, w, 3).astype(np.float32)
_L = {}
def nocni(a, tod):
    if tod == 'den': return a
    if tod not in _L: _L[tod] = lut(tod)
    return apply(_L[tod], a)
# --- Plynulé srovnání barev: rozdíl zadaný na okrajích se dovnitř rozprostře (Laplaceova rovnice v malém rozlišení) ---
def srovnej(a, cil, znam):
    h, w = a.shape[:2]; W, H = 72, 128
    d, m = cv2.GaussianBlur(rz(cil - a, W, H), (0, 0), 1.6), cv2.resize(znam.astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST) > .5
    x = np.where(m[..., None], d, d[m].mean(0)).astype(np.float32)
    for _ in range(1800):
        y = cv2.blur(cv2.copyMakeBorder(x, 1, 1, 1, 1, cv2.BORDER_REPLICATE), (3, 3))[1:-1, 1:-1]
        x = np.where(m[..., None], d, y)
    return a + cv2.resize(cv2.GaussianBlur(x, (0, 0), 1), (w, h), interpolation=cv2.INTER_CUBIC)
def vyrez(p, x, y, dw, w, h):
    ph, pw = p.shape[:2]
    return cv2.warpAffine(p, np.float32([[dw * pw / w, 0, x * pw], [0, dw * ph / h, y * ph]]), (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
def kraj(w, h):
    yy, xx = np.mgrid[0:h, 0:w]
    return np.minimum(np.minimum(xx, w - 1 - xx) / w, np.minimum(yy, h - 1 - yy) / h)
def krajina():
    for t in TODS:
        save('krajina-' + t, rz(KRAJ[t], 1440, 2560), q=80)
        # Pokračování krajiny za jejími okraji: krajina v něm leží uprostřed (.2, .2, .6), vnitřek je jen rozmazaný (nikdy není vidět)
        save('krajina-pano-' + t, rd(B + f'pano-{t}.webp'), q=76)
def mista():
    e = kraj(1080, 1920)
    for m, (x, y, w) in MISTA.items():
        for t in TODS:
            a = rz(rd(B + f'mista/{m}' + ('' if t == 'den' else '-' + t) + '.webp'), 1080, 1920)
            c = vyrez(KRAJ[t], x, y, w, 1080, 1920)
            a = a + (srovnej(a, c, e < .03) - a) * (1 - sm(.02, .3, e))[..., None]
            save(f'{m}-{t}', a, sm(.002, .05, e), q=82)
            if m == 'prales':
                d = nocni(rz(rd(B + 'mista/prales-dalka.webp'), 1080, 1920), t)
                d = d + (srovnej(d, c, e < .03) - d) * (1 - sm(.02, .3, e))[..., None]
                save(f'{m}-dalka-{t}', d, sm(.004, .13, e), q=78)
def hnizda():
    V = json.load(open(ROOT + '/scripts/krajina-pokus/lety/vrstvy.json'))
    jen = os.environ.get('JEN')  # JEN=lipa přegeneruje jen jeden let
    for h, ls in V.items():
        if jen and h != jen: continue
        n = len(ls) - 1
        for t in TODS:
            prev = KRAJ[t]
            for i in range(1, n + 1):
                nm, x, y, w = ls[i]
                z = Image.open(B + 'vrstvy/' + nm).convert('RGBA'); W, H = 1080, 1920
                src = np.asarray(z.resize((W, H), Image.LANCZOS)).astype(np.float32); al = src[..., 3] / 255; a = src[..., :3]
                e = kraj(W, H)
                if t != 'den':
                    if i == n: a = rz(rd(I + (f'{h}-{t}' if os.path.exists(I + f'{h}-{t}.webp') else f'domov-{h}-{t}') + '.webp'), W, H)
                    elif os.path.exists(B + 'vrstvy/' + nm.replace('.webp', f'-{t}.webp')): a = rz(rd(B + 'vrstvy/' + nm.replace('.webp', f'-{t}.webp')), W, H)  # přesvětlený originál
                    elif (h == 'lipa' and i == n - 1) or (h == 'krmitko' and i >= n - 2): a = apply(lut(t, dvojice=[(I + h, 1)]), a)  # strom zblízka se stmívá jako hnízdo samo
                    else: a = nocni(a, t)
                    znam = e < .05; cil = vyrez(prev, x, y, w, W, H)
                    if h == 'lipa' and i == n - 1: znam = e < 0  # přidává se přes celou obrazovku naráz, s krajinou kolem se neladí
                    if i == n - 1:  # dovnitř ladí s hnízdem v téže denní době
                        _, cx, cy, cw = ls[n]; hn = rz(rd(I + (f'{h}-{t}' if os.path.exists(I + f'{h}-{t}.webp') else f'domov-{h}-{t}') + '.webp'), round(cw * W), round(cw * H))
                        x0, y0 = round(cx * W), round(cy * H); cil = cil.copy(); cil[y0:y0 + hn.shape[0], x0:x0 + hn.shape[1]] = hn[:H - y0, :W - x0]
                        u = np.zeros((H, W), bool); p = round(.04 * W); u[y0:y0 + hn.shape[0], x0:x0 + hn.shape[1]] = True; u[y0 + p:y0 + hn.shape[0] - p, x0 + p:x0 + hn.shape[1] - p] = False
                        znam = znam | u
                    b = srovnej(a, cil, znam)
                    a = b if i < n else a + (b - a) * (1 - sm(.02, .3, e))[..., None]
                save(f'let-{h}-{i}-{t}', a, al, q=78)
                full = vyrez(prev, x, y, w, W, H); prev = a * al[..., None] + full * (1 - al[..., None])
        print(h, flush=True)
def zima():
    # Lípa pod sněhem: stejný obraz jako předposlední vrstva letu (let-lipa-2), jen zasněžený, uprostřed ladí se zasněženou scénou
    W, H = 1080, 1920; x, y, w = json.load(open(ROOT + '/scripts/krajina-pokus/lety/vrstvy.json'))['lipa'][-1][1:]
    a = rd(B + 'vrstvy/lipa-zima.webp'); e = kraj(W, H)
    for t in TODS:
        b = a if t == 'den' else apply(lut(t, dvojice=[(I + 'zima-lipa', 1)]), a)
        hn = rz(rd(I + f'zima-lipa-{t}.webp'), round(w * W), round(w * H)); x0, y0 = round(x * W), round(y * H)
        cil = b.copy(); cil[y0:y0 + hn.shape[0], x0:x0 + hn.shape[1]] = hn
        u = np.zeros((H, W), bool); p = round(.04 * W); u[y0:y0 + hn.shape[0], x0:x0 + hn.shape[1]] = True; u[y0 + p:y0 + hn.shape[0] - p, x0 + p:x0 + hn.shape[1] - p] = False
        save(f'let-lipa-zima-{t}', srovnej(b, cil, u | (e < .02)), sm(.004, .05, e), q=78)
def les():
    Z = lambda n: Image.open(B + 'vrstvy/' + n + '.webp').convert('RGBA')
    for nm, w in (('brana', 1080), ('brana2', 1080), ('nitro', 1080), ('oblouk', 1080)):
        z = Z(nm); s = np.asarray(z.resize((w, round(w * z.height / z.width)), Image.LANCZOS)).astype(np.float32)
        for t in TODS: save(f'les-{nm}-{t}', nocni(s[..., :3], t), None if nm == 'nitro' else s[..., 3] / 255, q=76)
    m2 = np.asarray(Z('siroky-m2').resize((1440, 1808), Image.LANCZOS))[..., 3] / 255.
    for t in TODS:
        p = '' if t == 'soumrak' else '-' + t
        s = Image.open(I + f'sovi-les-siroky{p}.webp').convert('RGB'); s.paste(Image.open(I + f'sovi-les{p}.webp').convert('RGB'), (540, 124))
        q = np.asarray(s)[124:2036]; q = np.concatenate([q[1:401][::-1], q, q[-401:-1][::-1]]); hh, n = q.shape[:2]
        f = lambda n, m: (lambda g: g * g * (3 - 2 * g))(np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / m, 0, 1))
        a1 = f(n, 367)[None, :] * f(hh, 330)[:, None]; q = rz(q.astype(np.float32), 1440, 1808)
        # jeden obraz, dvě masky (malá se kreslí dřív)
        save(f'les-siroky-{t}', q, rz(a1.astype(np.float32), 1440, 1808), q=78)
        save(f'les-stromy-{t}', q, m2, q=74)
        z = np.asarray(Z('zavoj')).astype(np.float32); save(f'les-zavoj-{t}', nocni(np.full(z.shape[:2] + (3,), (70, 132, 136), np.float32), t), z[..., 3] / 255, q=70)
    # otvor v krajině (poloha v zlomcích krajiny): průhlednost brány uvnitř
    d = Z('dira'); d.save(O + 'les-dira.webp', quality=70)
if __name__ == '__main__':
    for k in sys.argv[1:] or ['krajina', 'mista', 'hnizda', 'les']: globals()[k](); print('hotovo', k, flush=True)
