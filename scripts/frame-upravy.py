# Úpravy zdrojových obrázků rámečků profilu před vyříznutím (docs/obrazky/108-ramecky-profilu.md). Volá je scripts/frame-images.py, zdroj
# branding/ramecky/<id>.jpg zůstává tak, jak přišel z generátoru. Souřadnice jsou v obrázku 1024 × 1024.
#   stisk  Ozdoba sahá mimo plátno: vše za okrajem díry se plynule stlačí směrem ke středu, prsten je o kousek tenčí.
#   ozdoba Ozdoba (štít, pohár, truhla, anténa) zakrývá obrázek hráče nebo trčí moc daleko: vyřízne se podle mnohoúhelníku, prsten pod ní
#          se doplní z okolí a ozdoba se vrátí menší a posunutá, s novým krémovým obrysem kolem.
#   vybarvi Šedá plocha uvnitř kresby dostane jinou barvu.
#   vlna   Ozdoba srostlá s prstenem (křídla): spodní část se plynule odtlačí od středu.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BG = (45, 48, 52)
CREAM = (252, 242, 224)

def sample(a, x, y):
    # Hodnoty obrázku v neceločíselných souřadnicích (bilineárně)
    H, W = a.shape[:2]
    x, y = np.clip(x, 0, W - 1.001), np.clip(y, 0, H - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    return (a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy) + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy)

def polar(shape, cx, cy):
    y, x = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    return np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)

def stisk(a, cx, cy, r, dosah, na=1.98):
    # dosah = nejvzdálenější bod (v poloměrech díry), na = kam se má dostat
    k = (na - 1) / (dosah - 1)
    if k >= 1: return a
    rr, th = polar(a.shape, cx, cy)
    src = np.where(rr > r, r + (rr - r) / k, rr)
    out = sample(a, cx + np.cos(th) * src, cy + np.sin(th) * src)
    out[src > min(a.shape[:2]) * 0.72] = BG
    return out

def mask_of(size, points, grow=0):
    big = Image.new('L', (size[1] * 2, size[0] * 2), 0)
    ImageDraw.Draw(big).polygon([(x * 2, y * 2) for x, y in points], fill=255)
    m = big.resize((size[1], size[0]), Image.LANCZOS)
    if grow: m = m.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return np.asarray(m).astype(np.float32) / 255

def prsten_pod(a, cx, cy, zakryt, uhly=None, otoc=None, excentr=0):
    # Doplní prsten v místě zakryt (maska): buď přechodem mezi dvěma paprsky po stranách (uhly ve stupních, 90 = dole), nebo kopií
    # jiné části prstenu (otoc ve stupních, excentr: o kolik má prsten dole větší poloměr než uprostřed, když je proti středu posunutý)
    rr, th = polar(a.shape, cx, cy)
    if otoc is not None:
        t = th + np.radians(otoc)
        rs = np.maximum(rr - excentr * (np.sin(th) - np.sin(t)), 0)
        under = sample(a, cx + np.cos(t) * rs, cy + np.sin(t) * rs)
    else:
        t0, t1 = np.radians(uhly[0]), np.radians(uhly[1])
        k = np.clip((np.mod(th - t0, 2 * np.pi)) / (t1 - t0), 0, 1)[..., None]
        under = sample(a, cx + np.cos(t0) * rr, cy + np.sin(t0) * rr) * (1 - k) + sample(a, cx + np.cos(t1) * rr, cy + np.sin(t1) * rr) * k
    z = zakryt[..., None]
    return a * (1 - z) + under * z

def papir(a):
    # Pozadí a krémový obrys (barva na přímce mezi nimi), ne kresba
    d = np.array(CREAM, np.float32) - np.array(BG, np.float32)
    v = a - np.array(BG, np.float32)
    t = (v * d).sum(axis=-1) / (d * d).sum()
    kolmo = np.sqrt(((v - t[..., None] * d) ** 2).sum(axis=-1))
    return ((kolmo < 30) & (t > -0.1) & (t < 1.12)).astype(np.float32)

def venku(a):
    # Jen pozadí a krémový obrys souvislé s okrajem obrázku nebo se středem díry (bílé odlesky a perly uvnitř kresby ne)
    im = Image.fromarray((papir(a) * 255).astype(np.uint8)).copy()
    H, W = a.shape[:2]
    for seed in ((3, 3), (W // 2, H // 2)): ImageDraw.floodfill(im, seed, 128)
    return (np.asarray(im) == 128).astype(np.float32)

def rozsir(m, o):
    # Hladké rozšíření masky o o pixelů
    g = np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(o * 0.45))).astype(np.float32) / 255
    return np.clip((g - 0.028) * 22, 0, 1)

def ozdoba(a, cx, cy, tvar, meritko, kotva, na, pas, uhly=None, otoc=None, excentr=0, obrys=20, sire=30):
    # tvar: mnohoúhelník ozdoby včetně tmavého obrysu, bez krémového. kotva: bod ozdoby, který se po zmenšení posadí na místo na.
    # pas: (vnitřní, vnější) poloměr kresby prstenu, na ní se krémový obrys ozdoby nekreslí. sire: jak daleko od ozdoby zmizí původní
    # krémový obrys (okolní kresba, třeba listy a křídla, zůstane)
    H, W = a.shape[:2]
    m = mask_of((H, W), tvar)
    kryt = np.maximum(mask_of((H, W), tvar, 3), mask_of((H, W), tvar, sire) * venku(a))
    kryt = np.asarray(Image.fromarray((kryt * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    base = prsten_pod(a, cx, cy, kryt, uhly, otoc, excentr)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    sx, sy = (x - na[0]) / meritko + kotva[0], (y - na[1]) / meritko + kotva[1]
    m2 = sample(m[..., None], sx, sy)[..., 0]
    deco = sample(a, sx, sy)
    rr, _ = polar(a.shape, cx, cy)
    volno = np.clip(np.maximum(pas[0] - rr, rr - pas[1]) + 0.5, 0, 1) * papir(base)
    kresba = (1 - papir(base)) * mask_of((H, W), tvar, sire + 10)
    h = (rozsir(np.maximum(m2, kresba), obrys) * volno)[..., None]
    out = base * (1 - h) + np.array(CREAM, np.float32) * h
    z = m2[..., None]
    return out * (1 - z) + deco * z

def vlna(a, cx, cy, r, kolik, vnejsi=1.9, hladko=4):
    # Vnitřní okraj se v každém směru najde sám; kde sahá do díry (kružnice r kolem cx, cy), odtlačí se o díl kolik zpátky ven, a kde je
    # díra větší než kružnice, přitáhne se. Směrem k vnějšímu okraji (vnejsi · r) posun plynule zaniká.
    n = 720
    uhel = np.arange(n) * 2 * np.pi / n
    dal = np.arange(0, r * 1.3, 0.5)
    cary = sample(a, cx + np.cos(uhel)[:, None] * dal[None], cy + np.sin(uhel)[:, None] * dal[None])
    plno = np.sqrt(((cary - np.array(BG, np.float32)) ** 2).sum(axis=-1)) > 60
    okraj = np.where(plno.any(axis=1), dal[plno.argmax(axis=1)], r)
    posun = np.where(okraj < r, (r - okraj) * kolik, r - okraj)
    k = np.exp(-0.5 * (np.arange(-60, 61) / (hladko * n / 360)) ** 2)
    k /= k.sum()
    hladce = lambda v: np.convolve(np.concatenate([v[-60:], v, v[:60]]), k, 'valid')
    posun, okraj = hladce(posun), hladce(okraj)
    rr, th = polar(a.shape, cx, cy)
    t = np.mod(th, 2 * np.pi)
    d, vn = np.interp(t, uhel, posun, period=2 * np.pi), np.interp(t, uhel, okraj, period=2 * np.pi)
    ven = vnejsi * r
    novy = vn + d
    src = np.where(rr < novy, np.maximum(rr - d, 0), np.where(rr < ven, ven - (ven - rr) * (ven - vn) / np.maximum(ven - novy, 1), rr))
    return sample(a, cx + np.cos(th) * src, cy + np.sin(th) * src)

def vybarvi(a, bod, barva, mez=26):
    # Souvislá plocha jedné barvy kolem bodu dostane jinou barvu (šedá výplň, která by vypadala jako zbytek pozadí); přechod do obrysu zůstane měkký
    d = np.sqrt(((a - a[bod[1], bod[0]]) ** 2).sum(axis=-1))
    im = Image.fromarray(((d < mez) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(im, bod, 128)
    m = np.asarray(Image.fromarray(((np.asarray(im) == 128) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    return a * (1 - m[..., None]) + np.array(barva, np.float32) * m[..., None]

def zrcadlo(body, osa=512):
    return body + [(2 * osa - x, y) for x, y in reversed(body) if x != osa]

STIT_STRIBRO = zrcadlo([(512, 671), (568, 692), (613, 698), (621, 708), (621, 750), (619, 802), (608, 841), (584, 874), (547, 902), (512, 915)])
STIT_ZLATO = zrcadlo([(512, 686), (545, 699), (582, 709), (603, 711), (609, 720), (609, 758), (607, 799), (598, 836), (581, 865), (561, 889), (536, 904), (512, 913)])
STIT_PLATINA = zrcadlo([(512, 705), (542, 715), (583, 726), (597, 728), (603, 737), (603, 776), (600, 810), (590, 843), (575, 866), (553, 888), (530, 901), (512, 907)])
POHAR = zrcadlo([(512, 633), (596, 633), (604, 640), (604, 651), (619, 646), (641, 647), (657, 661), (662, 679), (657, 706), (641, 732), (616, 755), (604, 762),
                 (596, 784), (588, 784), (575, 780), (557, 803), (537, 816), (540, 836), (552, 856), (572, 860), (578, 867), (578, 892), (570, 898), (512, 898)])
TRUHLA = [(438, 639), (449, 637), (501, 639), (594, 644), (611, 645), (628, 654), (641, 675), (645, 696), (645, 713), (638, 729), (624, 742), (620, 750),
          (617, 805), (614, 830), (602, 845), (564, 863), (552, 864), (421, 849), (412, 845), (407, 772), (404, 750), (411, 745), (425, 740), (415, 687), (412, 670), (419, 658)]
ANTENA = [(773, 221), (806, 192), (803, 177), (808, 160), (820, 149), (835, 146), (850, 149), (861, 160), (866, 177), (861, 194), (850, 204), (835, 208), (825, 207), (801, 245)]
PLAMEN = [(368, 296), (361, 276), (365, 252), (383, 225), (392, 207), (391, 189), (397, 182), (410, 186), (422, 200), (428, 222),
          (443, 222), (444, 193), (456, 163), (483, 136), (513, 120), (530, 113), (537, 118), (536, 129), (530, 148), (537, 168), (560, 185), (582, 207), (594, 229),
          (601, 207), (616, 189), (626, 183), (632, 189), (631, 207), (638, 227), (655, 247), (663, 271), (660, 293), (646, 315), (626, 330), (591, 335), (562, 339),
          (508, 344), (459, 340), (415, 333), (385, 315)]

# Rámečky, které se před vyříznutím upravují (střed a poloměr díry změřené na zdroji)
UPRAVY = {
    'vavrin': [(stisk, dict(cx=511.5, cy=507.1, r=206.5, dosah=1.93, na=1.8))],
    'sberatel': [(stisk, dict(cx=512, cy=511.5, r=219.7, dosah=1.94, na=1.8))],
    'plamen': [(ozdoba, dict(cx=511.5, cy=575.8, tvar=PLAMEN, meritko=0.74, kotva=(510, 344), na=(511, 349), pas=(216, 322), uhly=(232, 308))),
               (stisk, dict(cx=511.5, cy=575.8, r=194.3, dosah=2.17))],
    'mistr-turnaje': [(ozdoba, dict(cx=511.5, cy=500, tvar=POHAR, meritko=0.7, kotva=(512, 898), na=(512, 907), pas=(241, 392), otoc=180, excentr=13.5)),
                      (stisk, dict(cx=511.5, cy=514, r=220, dosah=2.0))],
    'liga-stribro': [(ozdoba, dict(cx=511.5, cy=504.6, tvar=STIT_STRIBRO, meritko=0.78, kotva=(512, 915), na=(512, 926), pas=(282, 392), uhly=(48, 132)))],
    'liga-zlato': [(ozdoba, dict(cx=511.5, cy=504.2, tvar=STIT_ZLATO, meritko=0.86, kotva=(512, 913), na=(512, 922), pas=(265, 385), uhly=(56, 124), sire=48))],
    'liga-platina': [(ozdoba, dict(cx=511.5, cy=509.2, tvar=STIT_PLATINA, meritko=0.92, kotva=(512, 907), na=(512, 920), pas=(265, 356), uhly=(56, 124), sire=24))],
    'liga-mistr': [(vlna, dict(cx=512, cy=508, r=232, kolik=0.6, vnejsi=1.85)), (stisk, dict(cx=512, cy=508, r=232, dosah=2.02))],
    'jiskra': [(stisk, dict(cx=511.5, cy=511.5, r=202.3, dosah=2.12))],
    'duel-stribro': [(stisk, dict(cx=511.5, cy=513.3, r=199.7, dosah=2.05))],
    'duel-diamant': [(stisk, dict(cx=511.5, cy=513.7, r=201.1, dosah=2.05))],
    'duel-mistr': [(stisk, dict(cx=511.5, cy=536.5, r=217.7, dosah=2.18))],
    'hnizdo': [(stisk, dict(cx=511.5, cy=510.3, r=203.8, dosah=2.13))],
    'karetni-vejir': [(stisk, dict(cx=511.5, cy=504.6, r=191.9, dosah=2.23))],
    'karetni-koruna': [(stisk, dict(cx=511.5, cy=523.3, r=204.6, dosah=2.16, na=1.85))],
    'srdce-robota': [(ozdoba, dict(cx=510.3, cy=512.9, tvar=ANTENA, meritko=0.62, kotva=(787, 233), na=(785, 236), pas=(235, 372), otoc=90, sire=26)),
                     (stisk, dict(cx=510.3, cy=512.9, r=212.9, dosah=2.23))],
    'bajna-kridla': [(vybarvi, dict(bod=(512, 170), barva=(74, 52, 128))), (stisk, dict(cx=510.7, cy=487.1, r=229.5, dosah=1.97, na=1.86))],
    'bublinky': [(vlna, dict(cx=511.5, cy=511, r=266.5, kolik=0.4, vnejsi=1.6, hladko=3))],
    'zlate-koste': [(vlna, dict(cx=506, cy=507, r=256, kolik=0.45, vnejsi=1.75, hladko=3))],
    'poklad': [(ozdoba, dict(cx=511.5, cy=505.4, tvar=TRUHLA, meritko=0.8, kotva=(530, 862), na=(526, 874), pas=(226, 346), otoc=180))],
}

def uprav(name, im):
    steps = UPRAVY.get(name)
    if not steps: return im
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    for fn, args in steps: a = np.asarray(fn(a, **args)).astype(np.float32)
    return Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), 'RGB')
