# Karetní duel – obecná grafika hry (docs/obrazky/95-karetni-duel.md): zdroje z generátoru v branding/duel/ → icons/duel/*.webp.
# - Hrací plocha ve dne a v noci (9 : 16, malovaná scéna): jen převod, rozměr zdroje 768 × 1376 zůstává (měkká malba, prohlížeč ji
#   na telefonu zvětší bez ztráty dojmu), WEBP do 300 kB. Úvodní scéna (21 : 9): generátor do ní nakreslil dvě vodorovné krémové čáry
#   (vodítka pásma z promptu), ty se vymažou (lines()) a scéna se zmenší na 960 px jako ostatní úvody (icons/uvody/).
# - Samolepky s krémovým okrajem na tmavém #2d3034 (Mudrlant, výsledky, soupeři, ikony stavů, čtyřlístek, dlaždice, arch luceren):
#   vyříznutí přes scripts/topic-icons.py cut(), arch luceren se pak rozdělí na tři lucerny (split()).
# - Předměty s tmavě vínovým obrysem přímo na #2d3034 (podstavec, rámy hrdiny, obláček, archy drahokamů, rohů, znaků typů a skupin,
#   pírek a listí): vyříznutí bez hala přes scripts/hadej-vzhled-art.py cutout(), uzavřené díry barvy pozadí obepnuté obrysem (střed
#   rámu hrdiny, oči masky, smyčky rohů) zprůhlední fill_holes(), archy se rozdělí na kusy zleva doprava (split()).
# - Zářivé efekty na černém pozadí: průhlednost z jasu (alpha = nejsilnější kanál, barva vydělená alpha), takže záře nemá tmavý lem
#   a na světlém i tmavém pozadí vypadá jako světlo. Čtverec se středem ve středu obrázku (efekt sedí na cíli animace).
# - Rub karty (3 : 4) → 5 : 7 (480 × 672 jako ruby alba): bílé zaoblené rohy z generátoru zprůhlední, do prázdného medailonu se vloží
#   zlatě ražený znak Mudrlanta (icons/znaky/sova-mudrlant.webp). Pozadí ilustrace podle skupiny (3 : 4) se jen zmenší.
# - Textura Lsti: navazující dlaždice (prolnutí s posunutou kopií o polovinu) 256 × 256.
# - Ilustrace karet Pomůcek, Prostředí a Lstí a dvou žetonů (1 : 1, karta-*.jpg): malovaná scéna přes celou plochu, jen zmenšení na
#   512 × 512. Kvalita WEBP začíná na 80 a snižuje se po 4, dokud soubor nemá nejvýš 45 kB (husté scény, spodní mez 60).
# - Karty vajec (karta-vejce-*, 85.34): scéna s vejcem a její naprasklá verze (-puk) pro vejce, které se vylíhne příští tah. Generátor při
#   úpravě kreslil praskliny i přes obrys, proto se z naprasklé verze bere jen vnitřek vejce (egg_inside()), obrys a okolí zůstávají.
# - Znak skupiny Savci: arch pěti návrhů (arch-savci), do aplikace jde jen vybraný (SAVCI_PICK), dál stejně jako ostatní medailony.
# - Symboly schopností (sym-*, 85.41): symbols(), samolepky 96 × 96.
# Spuštění: python3 scripts/duel-art.py   (Pillow, numpy, opencv; výsledek je pokaždé stejný)
import importlib.util, io, os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'duel')
OUT = os.path.join(ROOT, 'icons', 'duel')


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


icons = load('topic_icons', 'topic-icons.py')
hadej = load('hadej_vzhled_art', 'hadej-vzhled-art.py')
cisty = load('cisty_den_art', 'cisty-den-art.py')


def src(name):
    return os.path.join(SRC, f'{name}.jpg')


def rgb(name):
    return np.asarray(Image.open(src(name)).convert('RGB'))


def save(im, name, quality=84, lossless=False):
    path = os.path.join(OUT, f'{name}.webp')
    if lossless:
        im.save(path, 'WEBP', lossless=True, quality=100, method=6)
    elif im.mode == 'RGBA':
        im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)
    else:
        im.save(path, 'WEBP', quality=quality, method=6)
    print(f'{name}: {im.size[0]} × {im.size[1]}, {os.path.getsize(path) // 1024} kB')
    return im


def fit(im, box, pad=0):
    # Zmenšení do čtverce box × box (průhledné okraje, předmět uprostřed); pad = volný okraj v px
    inner = box - 2 * pad
    scale = inner / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (box, box), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((box - im.width) // 2, (box - im.height) // 2))
    return canvas


def scaled(im, width=None, height=None):
    if width and im.width != width:
        return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if height and im.height != height:
        return im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    return im


# --- Malované scény ---

def boards():
    for name in ('plocha-den', 'plocha-noc'):
        save(Image.open(src(name)).convert('RGB'), name, quality=80)


def lines(a):
    # Úvodní scéna: dvě vodorovné krémové čáry (řádky 219–229 a 514–524 zdroje 1584 × 672), které generátor nakreslil podle vodítek
    # pásma. Horní čára je za sovou: pixel čáry je jasnější než pixely nad i pod (o víc než 6) a ty dva jsou si podobné (klidné
    # pozadí, ne hrana kresby). Spodní čára leží na trávě a keřích: krémový pixel, který 7 řádků nad ani pod krémový není. Z masky
    # zůstanou vodorovné úseky aspoň 12 px, vyplní je cv2.inpaint. Přes pařez (x 430–1160) vede spodní čára jen jako světlejší pruh:
    # sloupec v řádcích 513–525 nahradí přímka mezi řádky 512 a 526 (svislé čáry kůry zůstanou).
    a = a.astype(np.float32)
    H, W, _ = a.shape
    lum = a.mean(axis=2)
    mask = np.zeros((H, W), np.uint8)
    y0, y1 = 219, 229
    for y in range(y0, y1 + 1):
        up, dn = lum[y - 5 - (y - y0)], lum[y + 5 + (y1 - y)]
        mask[y][(lum[y] - np.maximum(up, dn) > 6) & (np.abs(up - dn) < 14)] = 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cream = (r > 170) & (g > 150) & (b > 110) & (lum > 160)
    for y in range(511, 528):
        mask[y][cream[y] & ~cream[y - 7] & ~cream[min(H - 1, y + 7)]] = 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((1, 12), np.uint8))
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    bgr = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2BGR)
    res = cv2.cvtColor(cv2.inpaint(bgr, mask, 5, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB).astype(np.float32)
    ya, yb = 512, 526
    t = (np.arange(1, yb - ya) / (yb - ya))[:, None]
    for x in range(430, 1160):
        top, bot = res[ya, x], res[yb, x]
        lin = top * (1 - t) + bot * t
        if (res[ya + 1:yb, x].mean(axis=1) - lin.mean(axis=1)).max() > 6:
            res[ya + 1:yb, x] = lin
    return Image.fromarray(res.round().clip(0, 255).astype(np.uint8))


def intro():
    a = rgb('uvod-surovy')
    assert a.shape[:2] == (672, 1584), a.shape
    save(scaled(lines(a), width=960), 'uvod', quality=82)


def card_scenes():
    for group in ('sovy', 'ptaci', 'plazi', 'bezobratli', 'bajni', 'savci'):
        save(scaled(Image.open(src(f'pozadi-{group}')).convert('RGB'), width=450), f'pozadi-{group}', quality=78)


# Karty, které nejsou tvorové (id z OTHERS v duel-katalog.js), a žetony z Hejna a Kukaččího vejce
CARDS = [
    'rybicka', 'decka', 'lekarnicka', 'lampicka', 'vitaminy', 'paprika', 'sisky', 'mapa', 'lupa', 'encyklopedie', 'vichrice', 'teply-kamen',
    'louka', 'jezirko', 'prales', 'zidka', 'dub', 'skala', 'kra', 'sopka',
    'ostruzini', 'mrtvy-brouk', 'ukryt', 'varovne-barvy', 'kukacci-vejce', 'hejno', 'ozvena', 'mlha',
    'vrabec', 'kuratko',
    'zrod', 'svitani', 'cesta',  # tři božští (docs/obrazky/139-bozska-vejce.md)
]
EGGS = ['vejce-bezne', 'vejce-vzacne', 'vejce-super', 'vejce-legendarni']


# Výřez zdroje (levý horní roh a strana čtverce v px zdroje 1024): jezírko má kolem scény rozmazaný okraj od generátoru, u karet
# s menším motivem se motiv přiblíží, ať je na telefonu (karta široká 92 px) velký
CROPS = {
    'jezirko': (104, 104, 814), 'teply-kamen': (210, 165, 800), 'lekarnicka': (105, 110, 860), 'lampicka': (60, 80, 900),
    'skala': (62, 62, 900), 'mlha': (112, 110, 800),
    # Tři božští: postava celá ve výřezu 4 : 3 (obr s rukama v mracích, husa i s ostrůvkem, brouk se sluncem)
    'zrod': (29, 88, 922), 'svitani': (51, 45, 907), 'cesta': (95, 66, 819),
    # Vejce ve středu výřezu 4 : 3, který karta ukazuje v ruce a na poli
    'vejce-bezne': (82, 52, 860), 'vejce-vzacne': (91, 86, 840), 'vejce-super': (62, 62, 900), 'vejce-legendarni': (81, 78, 860),
}


def map_paw(a):
    # Sysel drží mapu třemi tlapkami: pravá boční se nahradí okrajem pergamenu. Obrys (tmavě vínový) se v řádcích 502–604 vede
    # hladkou křivkou mezi řádky nad a pod tlapkou, pergamen vlevo a pozadí vpravo se prolnou z těch řádků podle vzdálenosti od obrysu.
    y0, y1 = 501, 605
    dark = a.sum(axis=2) < 200

    def edges(y):
        xs = np.nonzero(dark[y, 800:860])[0] + 800
        return xs.min(), xs.max() + 1

    out = a.astype(np.float32).copy()
    fits = []
    for side in (0, 1):
        ys = list(range(y0 - 14, y0 + 1)) + list(range(y1, y1 + 15))
        fits.append(np.polyfit(ys, [edges(y)[side] for y in ys], 3))
    ref = {y: [np.polyval(f, y) for f in fits] for y in (y0, y1)}
    cols = np.arange(a.shape[1], dtype=np.float32)

    def row(y, x):  # řádek zdroje v neceločíselných sloupcích
        return np.stack([np.interp(x, cols, a[y, :, c].astype(np.float32)) for c in range(3)], axis=1)

    x = np.arange(780, 866)
    for y in range(y0 + 1, y1):
        t = (y - y0) / (y1 - y0)
        left, right = (np.polyval(f, y) for f in fits)
        u = np.where(x < (left + right) / 2, 0, 1)
        parts = []
        for yr in (y0, y1):
            base = np.where(u == 0, x - left + ref[yr][0], x - right + ref[yr][1])
            parts.append(row(yr, base))
        new = parts[0] * (1 - t) + parts[1] * t
        w = np.clip(np.minimum(x - 779, 866 - x) / 7, 0, 1)[:, None]
        out[y, x] = out[y, x] * (1 - w) + new * w
    return out.round().clip(0, 255).astype(np.uint8)


def beetle_leg(a):
    # Generátor nakreslil chrobákovi pět nohou: šestá (prostřední v zadní řadě) je kopie levé zadní, posunutá za obrys bříška
    x0, y0, x1, y1 = 392, 264, 476, 420
    leg = Image.fromarray(a[y0:y1, x0:x1])
    lum = np.asarray(leg).astype(np.float32).mean(axis=2)
    mask = (lum < 96).astype(np.uint8)
    mask[134:, 55:] = 0  # obrys bříška vpravo od paty nohy
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    mask = (lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    mask = cv2.drawContours(np.zeros_like(mask), contours, -1, 255, -1)
    alpha = Image.fromarray(mask).filter(ImageFilter.GaussianBlur(0.8))
    piece = leg.convert('RGBA')
    piece.putalpha(alpha)
    piece = piece.transpose(Image.FLIP_LEFT_RIGHT).rotate(-6, Image.BICUBIC, expand=True)
    im = Image.fromarray(a).convert('RGBA')
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    layer.alpha_composite(piece, (LEG_X, LEG_Y))
    la = np.asarray(layer).copy()
    # Noha vychází zpoza bříška: pod horním okrajem jeho obrysu (oblouk nahoře) je schovaná
    dark = a.astype(np.float32).mean(axis=2) < 80
    for x in range(LEG_X, LEG_X + piece.width):
        top = 345 + int(np.argmax(dark[345:400, x]))
        la[top + 2:, x, 3] = 0
    return np.asarray(Image.alpha_composite(im, Image.fromarray(la)).convert('RGB'))


LEG_X, LEG_Y = 566, 210
FIXES = {'mapa': map_paw, 'mrtvy-brouk': beetle_leg}


def egg_inside(a):
    # Vnitřek vejce: konvexní obal největšího kusu tmavě vínového obrysu, zmenšený o tloušťku obrysu, hrana lehce měkká
    r, g, b = (a[..., i].astype(int) for i in range(3))
    line = ((r < 115) & (g < 45) & (b < 62) & (r > g + 18)).astype(np.uint8)
    line[:180] = line[800:] = 0
    line[:, :250] = line[:, 770:] = 0
    n, lab, stats, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(line, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)))
    ys, xs = np.nonzero(lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])))
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.fillConvexPoly(mask, cv2.convexHull(np.stack([xs, ys], axis=1).astype(np.int32)), 255)
    mask = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27)))
    return cv2.GaussianBlur(mask, (0, 0), 2).astype(np.float32)[..., None] / 255


def egg_cracked(card):
    whole, cracked = rgb(f'karta-{card}').astype(np.float32), rgb(f'karta-{card}-puk').astype(np.float32)
    k = egg_inside(whole.astype(np.uint8))
    return np.rint(whole * (1 - k) + cracked * k).astype(np.uint8)


def card_source(card):
    a = egg_cracked(card[:-4]) if card.endswith('-puk') else rgb(f'karta-{card}')
    assert a.shape[:2] == (1024, 1024), (card, a.shape)
    im = Image.fromarray(FIXES[card](a) if card in FIXES else a)
    x, y, side = CROPS.get(card.removesuffix('-puk'), (0, 0, 1024))
    return im.crop((x, y, x + side, y + side))


def cards(names=None, limit=45 * 1024):
    for card in names or CARDS + EGGS + [f'{egg}-puk' for egg in EGGS]:
        im = card_source(card).resize((512, 512), Image.LANCZOS)
        for quality in range(80, 59, -4):
            data = io.BytesIO()
            im.save(data, 'WEBP', quality=quality, method=6)
            if data.tell() <= limit:
                break
        save(im, f'karta-{card}', quality=quality)


def eggs():
    cards(EGGS + [f'{egg}-puk' for egg in EGGS])


def texture():
    # Navazující dlaždice: obrázek a jeho kopie posunutá o polovinu (švy uprostřed) se prolnou vahou, která je 1 uprostřed a 0 na
    # okrajích, takže okraje dlaždice jsou ze středu kopie a navazují na sebe
    a = rgb('textura-lest').astype(np.float32)
    a = cv2.resize(a, (512, 512), interpolation=cv2.INTER_AREA)
    n = a.shape[0]
    rolled = np.roll(np.roll(a, n // 2, axis=0), n // 2, axis=1)
    ramp = 1 - np.abs(np.linspace(-1, 1, n))
    w = np.clip(np.minimum(ramp[:, None], ramp[None, :]) * 2.2, 0, 1)[..., None]
    out = a * w + rolled * (1 - w)
    im = Image.fromarray(out.round().clip(0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS)
    save(im, 'textura-lest', quality=80)


# --- Samolepky s krémovým okrajem ---

STICKERS = {
    # název: (rozměr výstupu, způsob) – 'h' = výška, 'w' = šířka, 'box' = čtverec s předmětem uprostřed
    'mudrlant-rozhodci': (480, 'h'), 'mudrlant-otazka': (480, 'h'), 'mudrlant-fandi': (480, 'h'),
    'vysledek-vyhra': (560, 'box'), 'vysledek-prohra': (560, 'box'), 'vysledek-remiza': (560, 'box'),
    'souper-veverka': (320, 'box'), 'souper-zajic': (320, 'box'), 'souper-liska': (320, 'box'),
    'souper-jezevec': (320, 'box'), 'souper-rys': (320, 'box'), 'souper-krkavec': (320, 'box'),
    'stat-utok': (128, 'box'), 'stat-vydrz': (128, 'box'), 'stav-straz': (128, 'box'), 'stav-skryty': (128, 'box'),
    'stav-jed': (128, 'box'), 'stav-spanek': (128, 'box'), 'stav-stit': (128, 'box'), 'stav-unava': (128, 'box'),
    'stav-lest': (128, 'box'), 'ctyrlistek': (160, 'box'), 'dlazdice': (256, 'box'),
}


def stickers():
    for name, (size, mode) in STICKERS.items():
        im = icons.cut(src(name), name)
        if mode == 'h':
            im = scaled(im, height=size)
        elif mode == 'w':
            im = scaled(im, width=size)
        else:
            im = fit(im, size, pad=max(2, size // 64))
        save(im, name, quality=86)


# Symboly schopností (85.41): samolepky sym-*.jpg → 96 × 96, k nim kreslená zlatá šipka dokola (znovu) do rohu symbolu
SYMBOLS = ['blesk', 'kridlo', 'zivot', 'pohar', 'ostny', 'zzz', 'prorazi', 'terc', 'naplast', 'klicek', 'vlajka', 'zasah', 'plamen', 'koruna', 'oko', 'kuratko', 'spravne']


def symbols():
    for name in SYMBOLS:
        save(fit(icons.cut(src(f'sym-{name}'), f'sym-{name}'), 96, pad=1), f'sym-{name}', quality=86)
    k = 8
    im = Image.new('RGBA', (96 * k, 96 * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for color, grow in (((252, 241, 219, 255), 9), ((60, 18, 28, 255), 5), ((250, 190, 52, 255), 0)):
        r = 29
        d.arc([(48 - r - 7 - grow) * k, (48 - r - 7 - grow) * k, (48 + r + 7 + grow) * k, (48 + r + 7 + grow) * k], 0 - grow * 0.6, 292 + grow * 0.6, fill=color, width=(14 + 2 * grow) * k)
        g = grow * 1.35
        d.polygon([((58 - g) * k, (5 - g) * k), ((58 - g) * k, (35 + g) * k), ((80 + g) * k, (20 + g * 0.2) * k)], fill=color)
    save(im.resize((96, 96), Image.LANCZOS), 'sym-znovu', quality=86)


def lanterns():
    im = icons.cut(src('arch-lucerny'), 'arch-lucerny', crop=False)
    for piece, name in zip(split(im, 3), ('lucerna-zhasnuta', 'lucerna-sviti', 'lucerna-zlata')):
        save(scaled(piece, height=128), name, quality=88)


def split(im, count, gap=4):
    # Předměty archu zleva doprava (jako scripts/cisty-den-art.py pieces(), ale stačí mezera 4 px: medailony skupin jsou od sebe
    # jen asi 10 px); count nejširších úseků, každý oříznutý na obsah
    cols = (np.asarray(im.getchannel('A')) > 8).any(axis=0)
    spans, start, run = [], None, 0
    for x, on in enumerate(cols):
        if on:
            if start is None:
                start = x
            run = 0
        elif start is not None:
            run += 1
            if run >= gap:
                spans.append((start, x - run + 1))
                start, run = None, 0
    if start is not None:
        spans.append((start, len(cols)))
    spans = sorted(sorted(spans, key=lambda s: s[1] - s[0], reverse=True)[:count])
    assert len(spans) == count, f'čekáno {count} předmětů, nalezeno {len(spans)}'
    return [hadej.trim(im.crop((x0, 0, x1, im.height)), 2) for x0, x1 in spans]


# --- Předměty s tmavě vínovým obrysem ---

def fill_holes(im, a, tol=22, min_area=25):
    # Uzavřené díry barvy pozadí (oči masky Lsti, smyčky ozdobných rohů, střed rámu hrdiny) zprůhlední jako
    # scripts/cisty-den-art.py holes(), ale za díru se počítá jen oblast, kterou z větší části (aspoň 60 %) obepíná tmavě vínový
    # obrys: tmavě šedé stínování stříbrného rohu má skoro barvu pozadí, obrys kolem něj ale není (podíl do 10 %), a zůstane.
    # Měkký okraj díry jen u pixelů na přímce pozadí → obrys, stříbro ani zlato vedle díry průhlednost nedostane.
    a = a.astype(np.float32)
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    near = (np.sqrt(((a - bg) ** 2).sum(axis=2)) < tol).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    r, g = a[..., 0], a[..., 1]
    maroon = (r - g > 25) & (a.mean(axis=2) < 130)
    hole = np.zeros(near.shape, bool)
    for i in range(1, n):
        if i in edge or stats[i, cv2.CC_STAT_AREA] < min_area:
            continue
        x, y, w, h = stats[i, :4]
        x0, y0, x1, y1 = max(0, x - 3), max(0, y - 3), x + w + 3, y + h + 3
        m = (lab[y0:y1, x0:x1] == i).astype(np.uint8)
        ring = (cv2.dilate(m, np.ones((5, 5), np.uint8)) > 0) & (m == 0)
        if maroon[y0:y1, x0:x1][ring].mean() >= 0.6:
            hole[y0:y1, x0:x1] |= m > 0
    if not hole.any():
        return im
    out = np.asarray(im).astype(np.float32).copy()
    ring = (cv2.dilate(hole.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0) & ~hole
    O = np.median(a[maroon & ~hole], axis=0)
    d = O - bg
    t = ((a - bg) * d).sum(axis=2) / float((d * d).sum())
    perp = np.sqrt((((a - bg) - t[..., None] * d) ** 2).sum(axis=2))
    soft = ring & (perp < 22) & (t > -0.3) & (t < 0.95)
    out[hole, 3] = 0
    out[soft, 3] = np.minimum(out[soft, 3], np.clip(t[soft], 0, 1) * 255)
    out[soft, :3] = O
    return Image.fromarray(out.round().clip(0, 255).astype(np.uint8), 'RGBA')


def outlined(name, fill=False):
    a = rgb(name)
    im = hadej.cutout(a)
    return fill_holes(im, a) if fill else im


def frames():
    save(scaled(hadej.trim(outlined('podstavec')), width=360), 'podstavec', quality=86)
    for name in ('ram-hrac', 'ram-souper'):
        save(scaled(hadej.trim(outlined(name, fill=True)), width=360), name, quality=86)
    save(fit(hadej.trim(outlined('oblacek')), 256, pad=4), 'oblacek', quality=86)


SHEETS = {
    'arch-drahokamy': (['drahokam-bezna', 'drahokam-vzacna', 'drahokam-supervzacna', 'drahokam-legendarni'], 'h', 72),
    'arch-rohy': (['roh-bezna', 'roh-vzacna', 'roh-supervzacna', 'roh-legendarni'], 'max', 160),
    'arch-typy': (['typ-tvor', 'typ-vedeni', 'typ-prostredi', 'typ-lest'], 'box', 96),
    'arch-skupiny': (['skupina-sovy', 'skupina-ptaci', 'skupina-plazi', 'skupina-bezobratli', 'skupina-bajni'], 'box', 112),
    'arch-pirka-listi': (['pirko-bile', 'pirko-rezave', 'pirko-sede', 'pirko-zlate', 'list-dub', 'list-briza', 'list-javor', 'list-buk'], 'max', 72),
}


def sheets():
    for sheet, (names, mode, size) in SHEETS.items():
        for piece, name in zip(split(outlined(sheet, fill=sheet in ('arch-typy', 'arch-rohy')), len(names)), names):
            if mode == 'h':
                piece = scaled(piece, height=size)
            elif mode == 'box':
                piece = fit(piece, size, pad=2)
            else:
                s = size / max(piece.size)
                piece = piece.resize((max(1, round(piece.width * s)), max(1, round(piece.height * s))), Image.LANCZOS)
            save(piece, name, quality=88)


SAVCI_PICK = 0  # vybraný návrh v archu zleva


def mammals():
    piece = split(outlined('arch-savci'), 5)[SAVCI_PICK]
    save(fit(piece, 112, pad=2), 'skupina-savci', quality=88)


# --- Zářivé efekty ---

EFFECTS = ['efekt-drap', 'efekt-zasah', 'efekt-vlna', 'efekt-leceni', 'efekt-stit', 'efekt-jiskry', 'efekt-dym', 'efekt-zablesk']


def glow(name, size=384):
    a = rgb(name).astype(np.float32)
    # Černá úroveň a šum JPEG: vše pod 10 je průhledné, přechod do plné záře do 255
    m = a.max(axis=2)
    alpha = np.clip((m - 10) / 245, 0, 1)
    col = np.where(alpha[..., None] > 1e-3, (a - 10).clip(0) / np.maximum(alpha[..., None], 1e-3) * (255 / 245), 0)
    out = np.dstack([col.clip(0, 255), alpha * 255])
    im = Image.fromarray(out.round().astype(np.uint8), 'RGBA')
    # Čtverec se středem ve středu obrázku, polovina strany = nejvzdálenější viditelný pixel + 4 %
    ys, xs = np.nonzero(alpha > 0.03)
    H, W = alpha.shape
    half = int(max(abs(xs - W / 2).max(), abs(ys - H / 2).max()) * 1.04) + 2
    half = min(half, W // 2, H // 2)
    im = im.crop((W // 2 - half, H // 2 - half, W // 2 + half, H // 2 + half)).resize((size, size), Image.LANCZOS)
    save(im, name, quality=84)


def effects():
    for name in EFFECTS:
        glow(name)


# --- Rub karty ---

def card_back():
    a = rgb('rub').astype(np.float32)
    H, W, _ = a.shape
    # Bílé zaoblené rohy (generátor je nakreslil, i když neměl): světlé pixely souvislé s rohy obrázku zprůhlední s měkkým okrajem
    light = ((a.min(axis=2) > 175) & (a.max(axis=2) - a.min(axis=2) < 40)).astype(np.uint8)
    n, lab = cv2.connectedComponents(light, connectivity=4)
    corner = np.zeros((H, W), bool)
    for y, x in ((0, 0), (0, W - 1), (H - 1, 0), (H - 1, W - 1)):
        if lab[y, x]:
            corner |= lab == lab[y, x]
    corner = cv2.dilate(corner.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    alpha = np.where(corner, 0, 255).astype(np.uint8)
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2)))
    # Medailon: tmavě vínová plocha uprostřed (souvislá oblast se středem obrázku)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    wine = ((r - g > 35) & (r > 70) & (r < 200)).astype(np.uint8)
    n, lab = cv2.connectedComponents(wine, connectivity=4)
    cy, cx = H // 2, W // 2
    ids, counts = np.unique(lab[cy - 40:cy + 40, cx - 40:cx + 40], return_counts=True)
    ids, counts = ids[ids > 0], counts[ids > 0]
    comp = lab == ids[np.argmax(counts)]
    ys, xs = np.nonzero(comp)
    mx, my = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    diam = min(xs.max() - xs.min(), ys.max() - ys.min())
    print(f'  medailon střed {mx:.0f}, {my:.0f}, průměr {diam} px (zdroj {W} × {H})')
    im = Image.fromarray(np.dstack([a.round().astype(np.uint8), alpha]), 'RGBA')
    # Zlatě ražený znak: silueta sovy na knize, zlatý přechod shora dolů, tmavý obrys a stín pod ražbou
    emblem = Image.open(os.path.join(ROOT, 'icons', 'znaky', 'sova-mudrlant.webp')).convert('RGBA')
    size = round(diam * 0.70)
    emblem = emblem.resize((size, size), Image.LANCZOS)
    ea = np.asarray(emblem.getchannel('A')).astype(np.float32) / 255
    grad = np.linspace(0, 1, size)[:, None]
    top, mid, bot = np.array([255, 233, 160]), np.array([226, 176, 72]), np.array([160, 108, 36])
    gold = np.where(grad[..., None] < 0.5, top + (mid - top) * (grad[..., None] / 0.5), mid + (bot - mid) * ((grad[..., None] - 0.5) / 0.5))
    gold = np.broadcast_to(gold, (size, size, 3))
    face = Image.fromarray(np.dstack([gold, ea * 255]).round().astype(np.uint8), 'RGBA')
    edge = emblem.getchannel('A').filter(ImageFilter.MaxFilter(5))
    outline = Image.new('RGBA', (size, size), (70, 22, 30, 0))
    outline.putalpha(edge.point(lambda v: round(v * 0.85)))
    shadow = Image.new('RGBA', (size, size), (20, 4, 8, 0))
    shadow.putalpha(edge.filter(ImageFilter.GaussianBlur(4)).point(lambda v: round(v * 0.55)))
    stamp = Image.new('RGBA', (size + 8, size + 8), (0, 0, 0, 0))
    stamp.alpha_composite(shadow, (5, 6))
    stamp.alpha_composite(outline, (4, 4))
    stamp.alpha_composite(face, (4, 4))
    im.alpha_composite(stamp, (round(mx - (size + 8) / 2), round(my - (size + 8) / 2)))
    # 3 : 4 → 5 : 7 (480 × 672): vodorovně o 4 % užší, ornament to snese, znak je vložený předem
    save(im.resize((480, 672), Image.LANCZOS), 'rub', quality=82)


if __name__ == '__main__':
    import sys
    os.makedirs(OUT, exist_ok=True)
    if len(sys.argv) > 1:
        for step in sys.argv[1:]:
            globals()[step]()
        sys.exit()
    boards()
    intro()
    card_scenes()
    cards()
    texture()
    stickers()
    symbols()
    lanterns()
    frames()
    sheets()
    mammals()
    effects()
    card_back()
