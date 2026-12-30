#!/usr/bin/env python3
"""Skutečná podoba vejce převedená do stylu hry (docs/obrazky/146-revize-vajec.md): z předlohy s několika vejci na šedém pozadí
vyřízne každé vejce, zjemní povrch do ploch jako štětcem, přidá teplé světlo a chladný stín, tmavý obrys a krémový okraj
samolepky. Tvar, barva a rozložení skvrn zůstávají podle předlohy, protože podle nich hráč pozná vejce v přírodě.

  python3 scripts/vejce-styl.py <složka s předlohami> <výstupní složka> [druh ...]"""
import os, sys
import numpy as np, cv2

ARCHY = {
    'n1': 'sykora vlastovka cervenka brhlik havran papuchalk',
    'n2': 'sycek pustik palena kalous pustovka vyrecek',
    'n3': 'kulisek kralici virginsky brylaty americky trpaslici',
    'n4': 'rousny belavy krahujova snezna bradaty vyr',
    'n5': 'kivi pav cetie dudek kachna labut',
    'n6': 'blakiston cap holub strakapoud lednacek vlha',
    'n7': 'tukan kakadu ara kolibrik husa pelikan',
    'n8': 'chameleon jesterka varan kareta rohac koi',
    'n9': 'sojka straka stehlik penkava kulik alkoun',
    'n10': 'konik plamenak gekon agama',
    'n11': 'tlustozoby kvesal mandelik mandarinka',
}
# Bílá a krémová vejce beze skvrn: barva skořápky, lesk 0–1 a hrubost (póry a zrno) 0–1 podle skutečného povrchu druhu.
# Fotografické stínování předlohy se u nich nahradí malovaným, jinak působí šedě a jako fotka.
BILA = {
    'sycek': ((252, 250, 246), .45, .4), 'pustik': ((253, 252, 249), .7, .25), 'palena': ((248, 243, 232), .1, .6), 'kalous': ((252, 250, 245), .55, .35),
    'pustovka': ((247, 237, 215), .15, .5), 'vyrecek': ((255, 254, 252), 1, .15), 'kulisek': ((252, 251, 247), .65, .4), 'kralici': ((250, 245, 234), .3, .4),
    'virginsky': ((248, 245, 238), .1, 1), 'brylaty': ((254, 253, 250), .5, .25), 'americky': ((253, 252, 250), .75, .55), 'trpaslici': ((253, 251, 246), .5, .2),
    'rousny': ((252, 250, 246), .5, .3), 'belavy': ((251, 249, 246), .65, .35), 'krahujova': ((252, 250, 247), .6, .5), 'snezna': ((249, 240, 222), .35, .45),
    'bradaty': ((246, 244, 240), .08, .8), 'vyr': ((249, 243, 230), .2, 1), 'blakiston': ((249, 247, 242), .15, .8), 'cap': ((248, 245, 236), .1, .75),
    'holub': ((253, 252, 250), .75, .2), 'strakapoud': ((255, 255, 254), 1, .08), 'lednacek': ((255, 250, 248), 1, .08), 'vlha': ((254, 252, 249), .95, .15),
    'tukan': ((248, 246, 239), .15, .6), 'kakadu': ((249, 247, 241), .15, .55), 'ara': ((252, 250, 245), .5, .45), 'kolibrik': ((253, 251, 247), .2, .1),
    'husa': ((248, 240, 222), .25, .4), 'pelikan': ((248, 244, 233), .08, .9), 'chameleon': ((247, 238, 218), .1, .1), 'jesterka': ((249, 245, 235), .1, .1), 'varan': ((248, 245, 238), .2, .1),
    'kareta': ((250, 246, 238), .3, .12), 'papuchalk': ((247, 241, 228), .1, .6), 'gekon': ((250, 242, 226), .12, .08), 'agama': ((252, 247, 241), .25, .08),
    'plamenak': ((247, 247, 243), .08, .9), 'mandelik': ((255, 253, 248), .95, .06), 'mandarinka': ((246, 230, 198), .6, .12),
    'dudek': ((196, 194, 164), .1, .8), 'kivi': ((236, 240, 226), .35, .15), 'pav': ((234, 208, 164), .5, 1), 'kachna': ((207, 213, 184), .4, .2), 'rohac': ((250, 241, 214), .45, .05),
}
N, BG = 1024, (48, 54, 58)
OBRYS, KREM = (62, 14, 24), (253, 243, 226)
VYSKA, SIRKA = 640, 560          # největší rozměry vejce bez obrysu


def vyrezy(a):
    """Vejce na listu podle ploch, ne podle mřížky: předloha ji přesně nedrží. Pořadí po řádcích zleva doprava."""
    lab = cv2.cvtColor(cv2.GaussianBlur(a, (0, 0), 2), cv2.COLOR_RGB2LAB).astype(np.float32)
    kraj = np.concatenate([lab[:20].reshape(-1, 3), lab[-20:].reshape(-1, 3)])
    m = (np.linalg.norm(lab - np.median(kraj, axis=0), axis=2) > 12).astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)), cv2.MORPH_OPEN, np.ones((25, 25), np.uint8))
    b = [cv2.boundingRect(c) for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > 20000]
    b.sort(key=lambda q: (q[1] + q[3] / 2 > a.shape[0] / 2, q[0]))
    return [a[max(0, y - 34):y + h + 34, max(0, x - 34):x + w + 34] for x, y, w, h in b]


def obrys_vejce(cell):
    """Hladký obrys vejce: rozdíl od pozadí, konvexní obal a pár prvních členů Fourierovy řady."""
    lab = cv2.cvtColor(cv2.GaussianBlur(cell, (0, 0), 2), cv2.COLOR_RGB2LAB).astype(np.float32)
    h, w = lab.shape[:2]
    kraj = np.concatenate([lab[:12].reshape(-1, 3), lab[-12:].reshape(-1, 3), lab[:, :12].reshape(-1, 3), lab[:, -12:].reshape(-1, 3)])
    d = np.linalg.norm(lab - np.median(kraj, axis=0), axis=2)
    m = (d > max(7, np.percentile(np.linalg.norm(kraj - np.median(kraj, axis=0), axis=1), 99) * 1.3)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    hull = cv2.convexHull(c)[:, 0].astype(np.float64)
    p = np.vstack([hull, hull[:1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    t = np.linspace(0, s[-1], 720, endpoint=False)
    z = np.interp(t, s, p[:, 0]) + 1j * np.interp(t, s, p[:, 1])
    f = np.fft.fft(z); k = np.fft.fftfreq(720, 1 / 720); f[np.abs(k) > 7] = 0
    z = np.fft.ifft(f)
    return np.c_[z.real, z.imag]


def malba(img):
    """Plochy jako od štětce: potlačí fotografické zrno, hrany skvrn zůstanou ostré."""
    x = img.astype(np.uint8)
    p = cv2.edgePreservingFilter(cv2.cvtColor(x, cv2.COLOR_RGB2BGR), flags=1, sigma_s=9, sigma_r=0.22)
    for _ in range(2): p = cv2.bilateralFilter(p, 9, 26, 7)
    p = cv2.cvtColor(p, cv2.COLOR_BGR2RGB).astype(np.float32)
    detail = x.astype(np.float32) - cv2.GaussianBlur(x, (0, 0), 5).astype(np.float32)
    return p + 0.35 * np.clip(detail, -34, 34)


# Jen u těchhle je na skořápce skutečná špína nebo skvrny; jinde je barevný rozdíl předlohy odraz fotografického světla
HLADKE = {'dudek', 'varan', 'jesterka', 'kareta', 'chameleon'}      # předloha má rýhy a důlek, které zdravé vejce nemá
SPINA = {'palena', 'kralici', 'snezna', 'cap', 'vlha', 'pelikan', 'husa', 'papuchalk'}


def bila(img, uvnitr, barva, hrubost, seed, spinava, hladka):
    """Vlastní barva skořápky bez stínů předlohy (jen kresba a špína) a malované póry."""
    w = uvnitr[..., None]
    n = lambda a, sg: cv2.GaussianBlur(a * w, (0, 0), sg) / np.maximum(cv2.GaussianBlur(uvnitr, (0, 0), sg)[..., None], .02)
    lum = img.mean(axis=2, keepdims=True).repeat(3, 2)
    kresba = np.clip(1 + (img / np.maximum(n(img, 22), 1) - 1) * 1.5, .35, 1.04)      # skvrnky, rýhy a důlky
    if not spinava: kresba = np.clip(kresba.mean(2, keepdims=True), .84, 1.04).repeat(3, 2)
    if hladka: kresba = np.ones_like(kresba)
    kraj = np.clip(cv2.distanceTransform((uvnitr > .5).astype(np.uint8), cv2.DIST_L2, 5) / 70, 0, 1)[..., None]
    spina = np.clip((kresba.max(2) - kresba.min(2) - .03) / .06, 0, 1)[..., None]      # barevná skvrna zůstane i u kraje, stín předlohy ne
    cista = np.float32(barva) * (1 + (kresba - 1) * np.maximum(kraj, spina))
    rng = np.random.default_rng(seed); q = cv2.boundingRect((uvnitr > .5).astype(np.uint8))
    pory = np.zeros((N * 2, N * 2), np.float32)
    for _ in range(int(760 * hrubost + 60 * (hrubost > .12))):
        x, y = rng.uniform(q[0], q[0] + q[2]), rng.uniform(q[1], q[1] + q[3]); r = rng.uniform(1.6, 2.6 + 2.6 * hrubost)
        cv2.ellipse(pory, (int(x * 2), int(y * 2)), (int(r * 2), max(2, int(r * rng.uniform(.9, 1.6)))), float(rng.uniform(-35, 35)), 0, 360, float(rng.uniform(.35, 1)), -1, cv2.LINE_AA)
    pory = cv2.resize(pory, (N, N), interpolation=cv2.INTER_AREA)
    hrana = np.roll(pory, (2, 2), (0, 1)) - pory                    # světlý lem pod důlkem
    cista = cista * (1 - np.float32([.20, .23, .17]) * (pory * (.5 + .7 * hrubost))[..., None]) + 14 * np.clip(hrana, 0, 1)[..., None]
    # velké měkké plochy jako tah štětce, ať není skořápka jednolitá
    plochy = cv2.GaussianBlur(rng.normal(0, 1, (N // 8, N // 8)).astype(np.float32), (0, 0), 5); plochy = cv2.resize(plochy / plochy.std(), (N, N), interpolation=cv2.INTER_CUBIC)
    return cista + np.round(plochy * 1.4)[..., None] * np.float32([1.6, 1.4, 1.5])


# Kresba původního obrázku sedí, mění se jen tvar: šířka obrysu a okraje samolepky v px (zdroj ref-<druh>.png)
PUVODNI = {sp: 36 for sp in 'alkoun kos vrabec postolka modrinka parukarka krkavec drozd emu tinama sokol vlhovec uzovka mlynarik'.split()}

# Tvar podle skutečných rozměrů: (délka : šířka, jak moc je jeden konec špičatější 0–1). 0 = oba konce stejné, 1 = výrazně hruškovité.
TVAR = {
    # sovy
    'sycek': (1.19, .1), 'pustik': (1.23, .12), 'palena': (1.29, .25), 'kalous': (1.25, .1), 'pustovka': (1.29, .12), 'vyrecek': (1.15, .06), 'kulisek': (1.26, .12),
    'kralici': (1.21, .1), 'virginsky': (1.18, .08), 'brylaty': (1.22, .12), 'americky': (1.18, .08), 'trpaslici': (1.17, .08), 'rousny': (1.23, .1), 'belavy': (1.19, .1),
    'krahujova': (1.29, .15), 'snezna': (1.27, .15), 'bradaty': (1.26, .15), 'vyr': (1.22, .1), 'blakiston': (1.26, .12),
    # ostatní ptáci
    'sykora': (1.29, .3), 'vlastovka': (1.4, .35), 'cervenka': (1.33, .3), 'brhlik': (1.33, .3), 'havran': (1.4, .35), 'papuchalk': (1.43, .4), 'kivi': (1.55, .12),
    'pav': (1.35, .25), 'cetie': (1.29, .25), 'dudek': (1.45, .25), 'kachna': (1.39, .2), 'labut': (1.51, .15), 'cap': (1.38, .2), 'holub': (1.38, .05),
    'strakapoud': (1.32, .25), 'lednacek': (1.16, .05), 'vlha': (1.23, .06), 'tukan': (1.35, .15), 'kakadu': (1.42, .2), 'ara': (1.28, .15), 'kolibrik': (1.53, .03),
    'husa': (1.48, .2), 'pelikan': (1.58, .25), 'sojka': (1.35, .3), 'straka': (1.42, .35), 'stehlik': (1.31, .3), 'penkava': (1.3, .3), 'kulik': (1.49, .7),
    'alkoun': (1.64, .95), 'tlustozoby': (1.6, .55), 'kvesal': (1.2, .2), 'mandelik': (1.19, .1), 'mandarinka': (1.35, .25), 'plamenak': (1.64, .2), 'kos': (1.38, .3), 'vrabec': (1.4, .3), 'postolka': (1.24, .15), 'modrinka': (1.29, .28), 'parukarka': (1.27, .28),
    'krkavec': (1.47, .35), 'drozd': (1.34, .3), 'emu': (1.47, .06), 'tinama': (1.27, .12), 'sokol': (1.26, .15), 'vlhovec': (1.39, .3), 'mlynarik': (1.28, .25),
    # plazi: oba konce stejné
    'varan': (1.75, 0), 'jesterka': (1.55, 0), 'uzovka': (1.8, 0), 'kareta': (1.02, 0), 'gekon': (1.87, 0), 'agama': (1.48, 0), 'chameleon': (1.5, 0),
}


def tvar(pomer, spice):
    """Obrys vejce z naměřeného poměru: elipsa, u které se šířka posouvá k tupému (spodnímu) konci."""
    t = np.linspace(0, 2 * np.pi, 720, endpoint=False); v = -np.cos(t)
    sirka = np.sqrt(np.clip(1 - v * v, 0, 1)) * np.exp(.46 * spice * v)
    sirka /= np.abs(sirka).max()
    return np.c_[np.sign(np.sin(t)) * sirka / pomer, v] * 500 + 600


# Skvrny malované skriptem tam, kde je předloha rozložila pravidelně jako vzor: podklad, pak vrstvy (počet, poloměr od–do v podílu
# šířky, barva, krytí, soustředění k tupému konci 0–1, měkkost).
SKVRNY = {
    'straka': ((191, 214, 200), [(260, .008, .026, (150, 158, 146), .55, .25, 3), (900, .005, .018, (112, 106, 62), .8, .3, 1), (260, .010, .026, (92, 82, 48), .85, .45, 1)]),
    'stehlik': ((221, 233, 234), [(26, .008, .020, (190, 160, 172), .55, .85, 3), (46, .005, .014, (142, 66, 48), .85, .9, 1), (15, .008, .022, (70, 34, 40), .9, .95, 1)]),
'penkava': ((196, 207, 204), [(60, .06, .17, (198, 172, 160), .5, .4, 20), (40, .02, .045, (168, 116, 110), .55, .6, 6), (30, .014, .036, (84, 34, 40), .9, .6, 1.8), (22, .006, .014, (70, 28, 36), .9, .5, 1)]),
    'brhlik': ((250, 247, 242), [(60, .010, .028, (190, 172, 190), .6, .55, 3), (190, .004, .016, (170, 62, 40), .85, .6, 1), (48, .014, .036, (146, 44, 30), .9, .8, 1.2)]),
}


def skvrny(uvnitr, sp):
    """Skvrny rozhozené po povrchu koule (ke kraji se samy zužují) s nepravidelným okrajem, hustší u tupého konce."""
    zaklad, vrstvy = SKVRNY[sp]; rng = np.random.default_rng(sum(map(ord, sp)))
    x0, y0, w, h = cv2.boundingRect((uvnitr > .5).astype(np.uint8))
    img = np.zeros((N, N, 3), np.float32) + np.float32(zaklad)
    for pocet, r0, r1, barva, kryti, tupy, mekko in vrstvy:
        m = np.zeros((N * 2, N * 2), np.uint8); hotovo = 0
        while hotovo < pocet:
            v = rng.uniform(-1, 1)
            if rng.random() > (1 - tupy) + tupy * np.exp(-((v - .62) / .26) ** 2): continue
            y = int(y0 + (v + 1) / 2 * h); radek = np.nonzero(uvnitr[min(y, N - 1)] > .5)[0]
            if len(radek) < 20: continue
            a = rng.uniform(-1.45, 1.45); stred, pul = (radek[0] + radek[-1]) / 2, (radek[-1] - radek[0]) / 2
            r = w * r0 * (r1 / r0) ** (rng.random() ** 2.2); k = rng.integers(7, 12)
            uhel = np.sort(rng.uniform(0, 2 * np.pi, k)); rr = r * rng.uniform(.55, 1.35, k); sk = rng.uniform(.75, 1.6)
            px, py = rr * np.cos(uhel) * max(.18, np.cos(a)), rr * np.sin(uhel) * sk * max(.35, np.sqrt(max(0, 1 - v * v)) * .6 + .4)
            cv2.fillPoly(m, [np.round(np.c_[stred + np.sin(a) * pul + px, y + py] * 2).astype(np.int32)], int(rng.uniform(150, 255)), cv2.LINE_AA)
            hotovo += 1
        m = m.astype(np.float32) / 255; zaobl = cv2.GaussianBlur(m, (0, 0), 3.2)          # rohy zakulatí rozmazání a opětovné zaostření
        m = np.clip((zaobl - .22) * 4, 0, 1) * np.clip(.55 + cv2.GaussianBlur(m, (0, 0), 6) * .7, 0, 1)
        m = cv2.GaussianBlur(cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA), (0, 0), mekko)[..., None] * kryti
        img += (np.float32(barva) - img) * m
    return img


HLINA = {'varan': (150, (120, 92, 66)), 'jesterka': (60, (138, 108, 78)), 'chameleon': (110, (112, 82, 58)), 'gekon': (30, (170, 134, 96)), 'agama': (30, (186, 146, 104)), 'kareta': (50, (196, 164, 118))}


def hlina(img, uvnitr, sp):
    """Zrnka hlíny a měkké šmouhy na vejcích, která plaz zahrabává."""
    pocet, barva = HLINA[sp]; rng = np.random.default_rng(len(sp) * 7); x0, y0, w, h = cv2.boundingRect((uvnitr > .5).astype(np.uint8))
    m = np.zeros((N * 2, N * 2), np.float32); mrak = np.zeros((N, N), np.float32)
    for _ in range(7):
        cx, cy, sg = x0 + w * rng.uniform(.1, .9), y0 + h * rng.uniform(.15, .95), w * rng.uniform(.05, .13)
        cv2.ellipse(mrak, (int(cx), int(cy)), (int(sg), int(sg * .6)), float(rng.uniform(0, 180)), 0, 360, float(rng.uniform(.3, 1)), -1)
        for _ in range(pocet // 7):
            r = rng.uniform(1.2, 4.2) * (1 + (rng.random() > .9)); cv2.ellipse(m, (int((cx + rng.normal(0, sg)) * 2), int((cy + rng.normal(0, sg)) * 2)), (int(r * 2), int(r * rng.uniform(1.1, 2))), float(rng.uniform(0, 180)), 0, 360, float(rng.uniform(.5, .95)), -1, cv2.LINE_AA)
    m = cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA)[..., None]; mrak = cv2.GaussianBlur(mrak, (0, 0), 14)[..., None] * .20
    for k in (mrak, m): img = img + (np.float32(barva) - img) * k
    return img


def vejce(cell, sp='', puvodni=None):
    p = obrys_vejce(cell)
    if puvodni: p = p.mean(0) + (p - p.mean(0)) * (1 - puvodni / (np.ptp(p, axis=0) / 2))   # bez obrysu a okraje samolepky
    if sp in TVAR:   # předloha se natáhne na obrys o skutečných rozměrech
        c = tvar(*TVAR[sp]); (a0, b0), (a1, b1) = p.min(0), p.max(0); (c0, d0), (c1, d1) = c.min(0), c.max(0)
        yy = np.arange(1200, dtype=np.float32); xx = np.arange(1200, dtype=np.float32)
        zy = b0 + (yy - d0) / (d1 - d0) * (b1 - b0)
        def meze(o, ys):   # levý a pravý kraj obrysu v dané výšce
            l = o[o[:, 0] <= o[:, 0].mean()]; q = o[o[:, 0] > o[:, 0].mean()]
            return [np.interp(ys, e[np.argsort(e[:, 1]), 1], e[np.argsort(e[:, 1]), 0]) for e in (l, q)]
        sl, sq = meze(p, np.clip(zy, b0 + 2, b1 - 2)); cl, cq = meze(c, np.clip(yy, d0 + 2, d1 - 2))
        k = (xx[None] - cl[:, None]) / np.maximum(cq - cl, 8)[:, None]
        mapx = sl[:, None] + (.04 + .92 * np.clip(k, 0, 1)) * (sq - sl)[:, None]
        cell = cv2.remap(cell, mapx.astype(np.float32), np.repeat(np.clip(zy, b0 + 6, b1 - 6)[:, None], 1200, 1).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        p = c
    mn, mx = p.min(0), p.max(0)
    k = min(VYSKA / (mx[1] - mn[1]), SIRKA / (mx[0] - mn[0]))
    M = np.float32([[k, 0, N / 2 - k * (mn[0] + mx[0]) / 2], [0, k, N / 2 - k * (mn[1] + mx[1]) / 2]])
    # předloha se o 1,5 % zvětší přes obrys, ať po kraji neprosvítá šedé pozadí
    Z = np.float32([[k * 1.02, 0, N / 2 - 1.02 * k * (mn[0] + mx[0]) / 2], [0, k * 1.02, N / 2 - 1.02 * k * (mn[1] + mx[1]) / 2]])
    img = malba(np.clip(cv2.warpAffine(cell, Z, (N, N), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 255))
    q = (p * k + M[:, 2]).astype(np.float32)
    m4 = np.zeros((N * 4, N * 4), np.uint8); cv2.fillPoly(m4, [np.round(q * 4).astype(np.int32)], 255)
    uvnitr = cv2.resize(m4, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    bile = BILA.get(sp)
    if sp in SKVRNY: img, bile = skvrny(uvnitr, sp), (None, .45, 0)
    elif bile: img = bila(img, uvnitr, bile[0], bile[2], sum(map(ord, sp)), sp in SPINA, sp in HLADKE)
    if sp in HLINA: img = hlina(img, uvnitr, sp)
    ven = cv2.distanceTransform((uvnitr < .5).astype(np.uint8), cv2.DIST_L2, 5)
    dov = cv2.distanceTransform((uvnitr >= .5).astype(np.uint8), cv2.DIST_L2, 5)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    (x0, y0), (x1, y1) = q.min(0), q.max(0)
    u, v = (x - (x0 + x1) / 2) / ((x1 - x0) / 2), (y - (y0 + y1) / 2) / ((y1 - y0) / 2)
    r = np.clip(1 - dov / (0.5 * (x1 - x0)), 0, 1)
    # stín vpravo dole a podél kraje, chladně fialový; světlo vlevo nahoře teplé
    stin = np.clip(0.30 * r ** 3 + 0.24 * np.clip(0.55 * u + 0.6 * v, 0, 1) ** 1.6, 0, .5)[..., None]
    if bile: stin = stin * .25
    img = img * (1 - stin) + img * np.float32([.62, .52, .66]) * stin
    if bile:   # stín bílé skořápky maluje jen skript: teplý přechod do šeříkové, tři měkké stupně
        t = np.clip(.74 * r ** 2.4 + .72 * np.clip(.5 * u + .62 * v + .05, 0, 1) ** 1.3, 0, 1)
        t = .55 * t + .45 * (np.floor(t * 5) + np.clip((t * 5 % 1 - .3) / .4, 0, 1)) / 5
        img = img * (1 - t[..., None] * np.float32([.24, .25, .205]))
    # Oblé těleso (30. 12. 2026): matné světlo zleva shora, stín vpravo dole a slabé odražené světlo u kraje, ať vejce nepůsobí ploše
    rho = np.minimum(np.hypot(u, v), 1) * .985; nz = np.sqrt(1 - rho ** 2)
    d = np.clip(((u * -.5 + v * -.62) * .985 + nz * .72) / 1.076 * .85 + .15, 0, 1)
    tma = np.clip((.80 - d) / .80, 0, 1) ** 1.25 - .10 * np.clip((.72 * u + .62 * v) - .72, 0, 1) / .28
    img = img * (1 - np.clip(tma, 0, 1)[..., None] * (np.float32([.33, .345, .305]) if bile else np.float32([.46, .52, .40])))
    svetlo = np.exp(-(((u + .36) / .30) ** 2 + ((v + .48) / .26) ** 2))[..., None]
    img = img + (np.float32([255, 252, 242]) - img) * (.25 + .4 * bile[1] if bile else .34) * svetlo
    if bile and bile[1] > .4:   # ostrý malovaný odlesk lesklých skořápek
        o = ((u + .40) * .82 + (v + .50) * .57, -(u + .40) * .57 + (v + .50) * .82)
        lesk = np.clip((1 - np.hypot(o[0] / .13, o[1] / .075)) * 7, 0, 1)[..., None]
        img = img + (255 - img) * lesk * (bile[1] - .25)
    odraz = (np.clip(-dov + 26, 0, 26) / 26 * (dov > 0) * np.clip(.5 * u + .7 * v, 0, 1))[..., None]
    img = img + (np.float32([236, 214, 224]) - img) * .16 * odraz
    g = img.mean(axis=2, keepdims=True); img = np.clip(g + (img - g) * 1.14, 0, 255)
    aa = lambda d, sirka: np.clip(sirka + .5 - d, 0, 1)[..., None]
    out = np.zeros((N, N, 3), np.float32) + np.float32(BG)
    out += (np.float32(KREM) - out) * aa(ven, 28)
    out += (np.float32(OBRYS) - out) * aa(ven, 12)
    return np.clip(out + (img - out) * uvnitr[..., None], 0, 255).astype(np.uint8)


def main():
    src, dst, jen = sys.argv[1], sys.argv[2], set(sys.argv[3:])
    os.makedirs(dst, exist_ok=True)
    for sp, okraj in PUVODNI.items():
        if jen and sp not in jen: continue
        a = cv2.cvtColor(cv2.imread(os.path.join(src, f'ref-{sp}.png')), cv2.COLOR_BGR2RGB)
        cv2.imwrite(os.path.join(dst, f'vejce-prirodni-{sp}.png'), cv2.cvtColor(vejce(a, sp, okraj), cv2.COLOR_RGB2BGR))
    for arch, druhy in ARCHY.items():
        cesta = os.path.join(src, arch + '.png')
        if not os.path.exists(cesta): print('chybí', cesta); continue
        a = cv2.cvtColor(cv2.imread(cesta), cv2.COLOR_BGR2RGB)
        kusy = vyrezy(a); assert len(kusy) == len(druhy.split()), (arch, len(kusy))
        for i, sp in enumerate(druhy.split()):
            if sp in PUVODNI or jen and sp not in jen: continue
            cv2.imwrite(os.path.join(dst, f'vejce-prirodni-{sp}.png'), cv2.cvtColor(vejce(kusy[i], sp), cv2.COLOR_RGB2BGR))


if __name__ == '__main__': main()
