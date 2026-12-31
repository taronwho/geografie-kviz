"""Opravy letů 31. 12. 2026 (docs/obrazky/156-krajina.md): panorama za okrajem krajiny, louka bez oblohy, lípa v prosluněném háji
a krmítko v tmavých větvích. Spouští se ve složce s plnými zdroji 3060 × 5440. Výstup: branding/krajina a branding/hnizdo/domovy."""
import cv2, numpy as np, json, sys
from PIL import Image
T = '/home/user/geografie-kviz/.claude/worktrees/tempo/'
V, I = T + 'branding/krajina/vrstvy/', T + 'icons/hnizdo/'
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
im = lambda n: cv2.imread(n if n[0] == '/' else n + '.png')
# 1. Scéna louky bez oblohy: výřez okolí listu (lou1) tak, aby list ležel na bod přesně jako v dosavadní scéně
def scena():
    for t, n in (('den', 'lou1'), ('soumrak', 'louS'), ('noc', 'louN')):
        a = im(n); H, W = a.shape[:2]; w, h = 1536, 2720
        fx = lambda x: (.28 + .44 * (1.0055 * x * 720 / w - 1.987) / 720) * W
        fy = lambda y: (.28 + .44 * (1.0036 * y * 1275 / h + .26) / 1280) * H
        b = cv2.resize(a[round(fy(0)):round(fy(h)), round(fx(0)):round(fx(w))], (w, h), interpolation=cv2.INTER_CUBIC)
        cv2.imwrite(T + f'branding/hnizdo/domovy/louka-{t}.jpg', b, [cv2.IMWRITE_JPEG_QUALITY, 93])
# 2. Panorama: krajina uprostřed (.2, .2, .6), okolí barvou navazuje na krajinu
def pano():
    for t, n in (('den', 'pan'), ('soumrak', 'panS'), ('noc', 'panN')):
        W, H = 1800, 3200; a = cv2.resize(im(n), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
        k = im(T + 'branding/krajina/krajina' + ('' if t == 'den' else '-' + t) + '.webp'); w, h = 1080, 1920; x, y = 360, 640
        k = cv2.resize(k, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
        d = np.zeros((H, W, 3), np.float32); m = np.zeros((H, W), np.float32)
        d[y:y + h, x:x + w] = k - a[y:y + h, x:x + w]; m[y:y + h, x:x + w] = 1; m[y + 60:y + h - 60, x + 60:x + w - 60] = 0
        print(t, 'rozdíl na okraji', np.abs(d[m > 0]).mean(0).round(1), d[m > 0].mean(0).round(1))
        # rozdíl z pruhu na okraji krajiny se rozplyne ven
        num = den = 0
        for s, v in ((14, 1), (45, .02), (140, .0004)):
            q = (W // 4, H // 4); M = cv2.GaussianBlur(cv2.resize(m, q, interpolation=cv2.INTER_AREA), (0, 0), s / 4); D = cv2.GaussianBlur(cv2.resize(d * m[..., None], q, interpolation=cv2.INTER_AREA), (0, 0), s / 4)
            num = num + D * v; den = den + M * v
        f = cv2.resize(num / (den[..., None] + 1e-7), (W, H)); out = a + f
        yy, xx = np.mgrid[0:H, 0:W]; r = np.maximum(np.maximum(x - xx, xx - x - w), np.maximum(y - yy, yy - y - h))
        out = a + f * (1 - .75 * sm(0, 330, r))[..., None]
        # uvnitř přesně krajina, hluboko uvnitř jen rozmazaná (nikdy není vidět)
        inn = cv2.GaussianBlur(k, (0, 0), 25); e = np.minimum(np.minimum(*np.meshgrid(np.minimum(np.arange(w), np.arange(w)[::-1]), np.minimum(np.arange(h), np.arange(h)[::-1]))), 999)
        kk = k + (inn - k) * sm(120, 200, e)[..., None]; g = sm(0, 26, e)[..., None]
        out[y:y + h, x:x + w] = kk * g + out[y:y + h, x:x + w] * (1 - g)
        cv2.imwrite(T + f'branding/krajina/pano-{t}.webp', np.clip(out, 0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
# Okolí listu přesvětlené na soumrak a noc (předposlední vrstva letu na louku)
def okoli():
    for t, n in (('soumrak', 'louS'), ('noc', 'louN')): cv2.imwrite(f'{V}louka-4-{t}.webp', cv2.resize(im(n), (1080, 1920), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
# 3. Denní vrstvy letů
R = {'pravek': [('k2', 'pra4', .38, .18, .28), ('pra4', 'pra3', .32, .37, .36), ('pra3', I + 'domov-pravek-den.webp', .39, .39, .22)],
     'louka': [('k2', 'lou2', .17, .52, .28), ('lou2', 'svah2', .25, .30, .5), ('svah2', 'louB', .26, .26, .48), ('louB', 'lou1', .25, .25, .5), ('lou1', I + 'domov-louka-den.webp', .2788, .2801, .4424)],
     'krmitko': [('k2', 'krmB', .26, 0, .28), ('krmB', 'krmH', .38, .38, .24), ('krmH', 'krmS', .3419, .3914, .2712), ('krmS', 'krmA', .25, .25, .5), ('krmA', I + 'krmitko-den.webp', .28, .28, .44)],
     'lipa': [('k2', 'lipT', .39, .46, .28), ('lipT', 'ls1', .29, .34, .42), ('ls1', I + 'lipa-den.webp', .2789, .2794, .4423)]}
def vrstvy():
    J = json.load(open(T + 'scripts/krajina-pokus/lety/vrstvy.json'))
    for h, ls in R.items():
        J[h] = [['k2.webp', 0, 0, 1]]
        for n, (p, c, x, y, w) in enumerate(ls):
            last = n == len(ls) - 1; CW, CH = (1620, 2880) if c in ('krmH', 'krmB', 'lipT', 'svah2', 'pra4') else (1080, 1920)
            a = cv2.resize(im(c), (CW, CH), interpolation=cv2.INTER_AREA).astype(np.float32); prev = im(p); ph, pw = prev.shape[:2]
            reg = cv2.resize(prev[int(y * ph):int((y + w) * ph), int(x * pw):int((x + w) * pw)], (CW, CH)).astype(np.float32)
            yy, xx = np.mgrid[0:CH, 0:CW]; e = np.minimum(np.minimum(xx, CW - 1 - xx) / CW, np.minimum(yy, CH - 1 - yy) / CH)
            nz = cv2.resize(np.random.default_rng(1).random((24, 14)).astype(np.float32), (CW, CH), interpolation=cv2.INTER_CUBIC) - .5
            cely = c == 'ls1'  # přidává se až přes celou obrazovku (near v nest-krajina-ui.js): vlastní světlo, jen úzký měkký okraj
            al = sm(.004, .05, e) if cely else sm(.004, .14 if last else .2 if c in ('svah2', 'louB') else .13, e + nz * .05 * sm(0, .05, e))
            df = cv2.resize(cv2.GaussianBlur(cv2.resize(reg - a, (270, 480)), (0, 0), 15), (CW, CH))
            if not cely: a = np.clip(a + df * (1 - sm(.0, .3, e))[..., None], 0, 255)
            Image.fromarray(np.dstack([a[..., ::-1], al * 255]).round().astype(np.uint8), 'RGBA').save(f'{V}{h}-{n + 1}.webp', quality=84, method=4, alpha_quality=80)
            J[h].append([f'{h}-{n + 1}.webp', x, y, w])
    json.dump(J, open(T + 'scripts/krajina-pokus/lety/vrstvy.json', 'w'))
# 4. Zasněžené okolí lípy (předposlední obraz letu, když leží sníh)
def zima():
    a = cv2.resize(im('ls1z'), (1080, 1920), interpolation=cv2.INTER_AREA)
    cv2.imwrite(V + 'lipa-zima.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 86])
for k in sys.argv[1:]: globals()[k]()
