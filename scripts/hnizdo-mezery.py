#!/usr/bin/env python3
# Nevyříznuté krémové mezery v maskách scény tvorů Hnízda (docs/obrazky/101-mezery-v-maskach.md)
#
# Obrázek tvora je samolepka s krémovým okrajem. Ve scéně (Hnízdo, Soví les, fotka) ho odřízne maska
# icons/hnizdo/hnizdo-<druh>-<fáze>[-kridla]-scena.webp (scripts/hnizdo-art.py, scene_alpha). Výplň od okraje tam ale sahá jen
# SCENE_REACH pixelů, takže hlubší kouty a uzavřené mezery (mezi nohama, mezi drápy, ve smyčce ocasu, pod kusadly, mezi pery)
# zůstanou krémové. Tento skript je z hotových masek vyřízne. Mění jen průhlednost masek, obrázky tvorů, výrazy ani barvy ne
# (všechny výrazy a barvy sdílejí masku základu, Nest.maskArt).
#
#  - MEZERY: schválené mezery po obrázku, bod výplně (x, y) v pixelech obrázku 512 × 512. Z bodu se krémová plocha vylije k tmavému
#    obrysu, řez navazuje na jeho vnitřek stejně hluboko a stejně měkce jako zbytek masky (žádné halo, neukousnutý obrys). Už vyříznutá
#    mezera se přeskočí, takže opakované spuštění nic nezmění. Třetí číslo = největší vzdálenost výplně od bodu (px), když je
#    mezera spojená s krémovou částí těla.
#  - Drobné krémové tečky v koutech obrysu (do CRUMB px², dotýkají se řezu) vyřízne skript ve všech maskách sám.
#  - NENI: místa, která jako mezera vypadají, ale patří tvorovi (odlesk oka, bílé pero, bříško). Kontrola je už nehlásí.
#  - Snímek křídel (-kridla) má vlastní seznam. Kde vrstva křídel nic nekreslí (je vidět tělo), platí navíc maska těla.
#
# Spuštění:
#   python3 scripts/hnizdo-mezery.py [tesarik-2 …]                      vyřízne schválené mezery (bez názvů ve všech maskách)
#   python3 scripts/hnizdo-mezery.py --kontrola [tesarik …]             vypíše jasné mezery, které nejsou v MEZERY ani v NENI
#   python3 scripts/hnizdo-mezery.py --arch=soubor.png tesarik-2 …      arch: maska na tmavém a světlém pozadí, kandidáti v rámečku
# Po každém běhu scripts/hnizdo-art.py, který masku vyrobí znovu, se skript musí spustit také znovu.   (Pillow, numpy, opencv)
import glob, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import cv2
from PIL import Image, ImageDraw

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'hnizdo')
K = 2                 # výpočet ve dvojnásobném rozlišení (jako zdroje 1024 × 1024 v hnizdo-art.py)
CREAM = (251, 234, 212)   # barva okraje, když ji nejde změřit na obrázku
CREAM_TOL = 26        # největší odchylka od barvy okraje (skutečný okraj je jednolitý, kresba těla má stíny)
OUTLINE = (62, 24, 34)    # tmavě vínový obrys
CUT = 90              # od této průhlednosti masky (0–255) je pixel ve scéně vidět
ISLAND = 150          # do kolika px² zmizí i zbytek pozadí uprostřed mezery (tmavý klínek), který je celý obklopený řezem
CRUMB = 8             # do kolika px² je krémová tečka v koutě obrysu, která se dotýká řezu, vždy zbytek okraje (vyřízne se sama)
SEE = 40              # od této průhlednosti masky je vidět i taková tečka
INSET = 5             # zúžení do obrysu (průměr elipsy ve dvojnásobném rozlišení), stejně hluboko jako SCENE_INSET v hnizdo-art.py
SOFT = 1.1            # vyhlazení kraje jako v hnizdo-art.py

# --- data ---
MEZERY = {
    'salamandra-1': [(112, 270), (215, 422), (245, 428), (308, 424), (310, 234), (312, 323), (332, 276)],
    'salamandra-2': [(162, 396), (260, 238), (274, 215), (275, 252), (282, 276), (282, 406), (285, 188), (290, 221), (306, 200),
        (354, 384)],
    'salamandra-3': [(156, 402), (271, 406), (276, 294), (282, 238), (282, 276), (294, 244), (301, 245.5), (324, 228),
        (352, 377), (400, 212)],
    'salamandra-4': [(166, 408), (260, 406), (317, 268), (322, 294), (348, 378)],
    'salamandra-5': [(212, 296), (256, 280), (288, 403), (291, 284), (299, 201.5), (300, 176), (313, 230), (314, 166),
        (314, 203), (314, 282), (326, 201), (326, 268), (328, 173), (328, 254)],
    'wyverna-1': [(194, 296)],
    'wyverna-2': [(221, 409), (270, 404)],
    'wyverna-2-kridla': [(182, 227)],
    'wyverna-3': [(233, 421)],
    'wyverna-4': [(261, 397)],
}
NENI = {}
# --- konec dat ---


def ellipse(d): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))


def load(name): return np.asarray(Image.open(os.path.join(ART, f'hnizdo-{name}.webp')).convert('RGBA')).astype(np.float32)


def mask_path(name): return os.path.join(ART, f'hnizdo-{name}-scena.webp')


def load_mask(name): return np.asarray(Image.open(mask_path(name)).convert('RGBA'))[..., 3].astype(np.float32)


def over(below, top):
    a, b = top[..., 3:] / 255, below[..., 3:] / 255
    out = a + b * (1 - a)
    return np.dstack([(top[..., :3] * a + below[..., :3] * b * (1 - a)) / np.maximum(out, 1e-6), out * 255])


def picture(name):
    """Obrázek pod maskou: tělo, u -kridla tělo s vrstvou křídel přes něj (tak ho kreslí hra)."""
    if not name.endswith('-kridla'): return load(name)
    return over(load(name[:-len('-kridla')]), load(name))


class Sheet:
    """Obrázek s maskou ve dvojnásobném rozlišení a krémové plochy, které maska nechává vidět."""
    def __init__(self, im, mask):
        up = lambda a, how: cv2.resize(a, None, fx=K, fy=K, interpolation=how)
        self.im, self.small = im, mask
        big = up(im, cv2.INTER_CUBIC).clip(0, 255)
        self.rgb, self.alpha, self.mask = big[..., :3], big[..., 3], up(mask, cv2.INTER_LINEAR)
        rim = (self.alpha > 250) & (self.mask < 6) & (self.rgb.min(axis=2) > 170)
        self.cream = np.median(self.rgb[rim], axis=0) if rim.sum() > 200 else np.array(CREAM, np.float32)
        self.light = (np.abs(self.rgb - self.cream).max(axis=2) < CREAM_TOL) & (self.alpha > 200)
        # Přechod krémové do obrysu: jen barvy na cestě mezi nimi, do poloviny cesty
        way = np.array(OUTLINE, np.float32) - self.cream
        t = ((self.rgb - self.cream) @ way) / (way @ way)
        off = np.abs(self.rgb - self.cream - t[..., None] * way).max(axis=2)
        self.soft = (t < 0.5) & (off < 34) & (self.alpha > 120)
        self.count, self.labels, self.stats, _ = cv2.connectedComponentsWithStats((self.light & (self.mask > CUT)).astype(np.uint8), connectivity=4)

    def at(self, x, y):
        """Číslo krémové plochy v bodě (nejvýš 3 px vedle), 0 = tam žádná vidět není."""
        cx, cy, r = int(round(x * K)), int(round(y * K)), 3 * K
        y0, x0 = max(0, cy - r), max(0, cx - r)
        part = self.labels[y0:cy + r + 1, x0:cx + r + 1]
        ys, xs = np.nonzero(part)
        if not len(ys): return 0
        i = np.argmin((ys + y0 - cy) ** 2 + (xs + x0 - cx) ** 2)
        return int(part[ys[i], xs[i]])

    def hole(self, core):
        """Měkká díra (0–1, dvojnásobné rozlišení) z krémové plochy core."""
        c = core.astype(np.uint8)
        # Krémová hned vedle, kterou dosavadní maska skoro odřízla: bez ní by po jejím měkkém kraji zůstala slabá čára
        c |= ((cv2.dilate(c, ellipse(13)) > 0) & self.light & (self.mask <= CUT)).astype(np.uint8)
        soft = self.soft.astype(np.uint8)
        for _ in range(3 * K): c |= cv2.dilate(c, ellipse(3)) & soft
        contours, tree = cv2.findContours(c, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for i, node in enumerate(tree[0] if tree is not None else []):
            if node[3] >= 0 and cv2.contourArea(contours[i]) < ISLAND * K * K: cv2.drawContours(c, contours, i, 1, -1)
        return cv2.GaussianBlur(cv2.dilate(c, ellipse(INSET)).astype(np.float32), (0, 0), SOFT)

    def cut(self, core):
        """Maska (0–255, 512 × 512) bez krémové plochy core."""
        return (self.small * (1 - cv2.resize(self.hole(core), None, fx=1 / K, fy=1 / K, interpolation=cv2.INTER_AREA))).round()

    def crumbs(self, keep=()):
        """Drobné krémové tečky v koutech obrysu, které zbyly hned vedle řezu."""
        out = np.zeros(self.light.shape, bool)
        for tone, limit in ((self.light, CRUMB), (self.soft, 2 * CRUMB)):   # čistá krémová, pak i s přechodem do obrysu
            count, labels, stats, mid = cv2.connectedComponentsWithStats((tone & (self.mask > SEE)).astype(np.uint8), connectivity=8)
            for i in range(1, count):
                x, y, w, h, area = stats[i]
                if not 2 <= area < limit * K * K or any(np.hypot(*(mid[i] / K - p)) < 4 for p in keep): continue
                y0, y1, x0, x1 = max(0, y - 12), y + h + 12, max(0, x - 12), x + w + 12
                c = (labels[y0:y1, x0:x1] == i).astype(np.uint8)
                ring = (cv2.dilate(c, ellipse(13)) > 0) & (cv2.dilate(c, ellipse(7)) == 0)
                gone = self.mask[y0:y1, x0:x1] < CUT
                if gone[ring].mean() >= 0.2 and ((self.rgb[y0:y1, x0:x1].max(axis=2) < 135) | gone)[ring].mean() >= 0.9: out |= labels == i
        return out

    def candidates(self):
        """Krémové plochy, které by mohly být mezera: plocha px², vnitřní bod, podíl okolí s obrysem nebo řezem (dark), podíl okolí
        s řezem (edge) a rozptyl barvy (noise)."""
        for i in range(1, self.count):
            x, y, w, h, area = self.stats[i]
            if area < 3 * K * K: continue
            y0, y1, x0, x1 = max(0, y - 12), y + h + 12, max(0, x - 12), x + w + 12
            c = (self.labels[y0:y1, x0:x1] == i).astype(np.uint8)
            ring = (cv2.dilate(c, ellipse(13)) > 0) & (cv2.dilate(c, ellipse(7)) == 0)
            px, gone = self.rgb[y0:y1, x0:x1], self.mask[y0:y1, x0:x1] < CUT
            deep = cv2.distanceTransform(cv2.copyMakeBorder(c, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1]
            j = np.unravel_index(deep.argmax(), deep.shape)
            yield {'id': i, 'area': area / K / K, 'x': round((x0 + j[1]) / K), 'y': round((y0 + j[0]) / K), 'box': [v / K for v in (x, y, x + w, y + h)],
                   'dark': float(((px.max(axis=2) < 135) | gone)[ring].mean()), 'edge': float(gone[ring].mean()), 'noise': float(px[c > 0].std(axis=0).mean())}


def sure(c):
    """Jasná mezera: jednolitá krémová plocha, kolem dokola obrys nebo řez a dotýká se řezu (nevyříznutý kout okraje)."""
    return c['edge'] >= 0.08 and c['dark'] >= 0.85 and c['area'] < 400 and c['noise'] < 14


def enclosed(c):
    """Nejspíš mezera, ale může to být i kresba (odlesk oka, světlé pero): celá uvnitř obrysu, bez dotyku s řezem."""
    return c['dark'] >= 0.9 and c['area'] >= 12 and c['noise'] < 14


def new_mask(name, body_mask=None, seeds=None):
    """Maska s vyříznutými mezerami (0–255). body_mask = hotová maska těla pro snímek křídel."""
    mask = load_mask(name)
    if body_mask is not None:
        clear = cv2.erode((load(name)[..., 3] < 1).astype(np.uint8), ellipse(7)) > 0
        mask = np.where(clear, np.minimum(mask, body_mask), mask)
    sheet, hole = Sheet(picture(name), mask), None
    for seed in MEZERY.get(name, []) if seeds is None else seeds:
        i = sheet.at(*seed[:2])
        if not i: continue
        core = sheet.labels == i
        if len(seed) > 2:
            disk = np.zeros(core.shape, np.uint8)
            cv2.circle(disk, (int(round(seed[0] * K)), int(round(seed[1] * K))), int(round(seed[2] * K)), 1, -1)
            core &= disk > 0
        hole = core if hole is None else hole | core
    # Plochy, které na sebe navazují (dva kouty jedné mezery), se řežou najednou
    if hole is not None: mask = sheet.cut(hole)
    for _ in range(4):
        sheet = Sheet(sheet.im, mask)
        hole = sheet.crumbs([p[:2] for p in NENI.get(name, [])])
        if not hole.any(): break
        mask = sheet.cut(hole)
    return mask


def save_mask(name, mask):
    a = mask.round().clip(0, 255).astype(np.uint8)
    if np.array_equal(a, load_mask(name).astype(np.uint8)): return False
    Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), 'RGBA').save(mask_path(name), 'WEBP', quality=80, alpha_quality=100, method=6)
    return True


def names(wanted=()):
    """Obrázky s maskou scény; wanted = druh, druh-fáze nebo druh-fáze-kridla (tělo i křídla druhu nebo fáze)."""
    found = [m.group(1) for m in (re.match(r'hnizdo-([a-z]+-[1-5](?:-kridla)?)-scena\.webp$', os.path.basename(p)) for p in sorted(glob.glob(mask_path('*')))) if m]
    return [n for n in found if not wanted or any(n == w or n.startswith(f'{w}-') for w in wanted)]


def apply(name):
    """Tělo a po něm jeho snímek křídel (potřebuje hotovou masku těla)."""
    changed = [name] if save_mask(name, new_mask(name)) else []
    wings = f'{name}-kridla'
    if os.path.exists(mask_path(wings)) and save_mask(wings, new_mask(wings, load_mask(name))): changed.append(wings)
    return changed


def open_candidates(name, test=sure):
    known = [s[:2] for s in MEZERY.get(name, []) + NENI.get(name, [])]
    sheet = Sheet(picture(name), load_mask(name))
    skip = {sheet.at(*p) for p in known}
    return [c for c in sheet.candidates() if test(c) and c['id'] not in skip]


def check(name): return name, [(c['x'], c['y'], round(c['area'])) for c in open_candidates(name)], [(c['x'], c['y'], round(c['area'])) for c in open_candidates(name, lambda c: enclosed(c) and not sure(c))]


def contact(path, wanted, size=480):
    out = Image.new('RGB', (4 * size, size * ((len(wanted) + 1) // 2)))
    for i, name in enumerate(wanted):
        im, mask = picture(name), load_mask(name)
        a = im[..., 3:] * mask[..., None] / 65025
        for j, back in enumerate([(20, 40, 90), (225, 238, 250)]):
            cell = Image.fromarray((im[..., :3] * a + np.array(back) * (1 - a)).round().clip(0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
            d = ImageDraw.Draw(cell)
            d.text((6, 6), name, fill=(255, 200, 0) if j == 0 else (160, 60, 0))
            for c in open_candidates(name, lambda c: sure(c) or enclosed(c)) if j == 0 else []:
                x0, y0, x1, y1 = [v * size / 512 for v in c['box']]
                d.rectangle((x0 - 3, y0 - 3, x1 + 3, y1 + 3), outline=(255, 0, 255) if sure(c) else (255, 230, 0))
                d.text((x1 + 5, y0 - 4), f"{c['x']},{c['y']}", fill=(255, 230, 0))
            out.paste(cell, ((i % 2 * 2 + j) * size, i // 2 * size))
    out.save(path)


def main(args):
    wanted = [a for a in args if not a.startswith('--')]
    todo = names(wanted)
    if not todo: sys.exit('Žádný takový obrázek s maskou scény.')
    sheet = next((a[len('--arch='):] for a in args if a.startswith('--arch=')), '')
    if sheet: return contact(sheet, todo)
    with ProcessPoolExecutor(max_workers=2) as pool:
        if '--kontrola' in args:
            bad = 0
            for name, certain, maybe in pool.map(check, todo, chunksize=4):
                if certain: print(f'{name}: mezera (x, y, px²) {certain}')
                if maybe: print(f'{name}: posoudit na archu {maybe}')
                bad += len(certain)
            print(f'{len(todo)} masek, {bad} nevyříznutých mezer')
            return sys.exit(1 if bad else 0)
        changed = [n for part in pool.map(apply, sorted({n.replace('-kridla', '') for n in todo}), chunksize=4) for n in part]
    print('\n'.join(changed) or 'Beze změny.')


if __name__ == '__main__': main(sys.argv[1:])
