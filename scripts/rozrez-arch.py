#!/usr/bin/env python3
"""Rozřezání archu s novými předměty na ikonky (docs/obrazky/127-nove-predmety.md). Bez generování.

Použití: python3 scripts/rozrez-arch.py <číslo archu 1 až 17> <arch.png|jpg|webp> [--jen=losos,houby] [--zkouska=složka] [--nahled=cesta.png]
  --jen=      jen některá políčka (názvy bez předpony)
  --zkouska=  nic se nezapíše do branding ani icons, výsledek jde do dané složky
  --nahled=   kontaktní arch hotových ikonek 2× na světlém a tmavém podkladu (povinná kontrola okem)

Z každého políčka udělá zdroj branding/hnizdo/<název>.png (1024 × 1024, předmět uprostřed na barvě pozadí archu) a z něj ikonku
icons/hnizdo/<název>.webp stejnou cestou jako u dnešních předmětů (scripts/hnizdo-art.py item(): 256 × 256, průhledné, krémový okraj).
Pozadí se pozná samo: průhlednost, nebo barva u okraje archu. Samolepka je všechno uvnitř jejího krémového okraje, záře a paprsky
kolem se zahodí. Předmět může políčko i trochu přesahovat: kusy se k políčkům přidělují podle svého středu, ne podle čáry mřížky. Prázdné políčko nebo dva slepené předměty skript nahlásí a skončí chybou."""
import importlib.util
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Pořadí políček po řádcích zleva doprava, stejné jako v promptech (docs/obrazky/127-nove-predmety.md). None = políčko se nepoužije
SHEETS = {
    1: [['losos', 'sardinky', 'krabi-klepeto', 'susene-maso'],
        ['larvy', 'kobylky', 'houby', 'repa'],
        ['hrozny', None, None, None],  # kobylka podruhé, jahody s ořechy a plástev s koláčem: náhrada je arch 6
        ['pena-do-koupele', 'kartac', 'kapradinova-perinka', 'ukolebavka-v-musli']],
    2: [['houpacka', 'tunel', 'papirovy-drak'],
        ['schovany-poklad', 'duhovy-hranol', 'pohadkova-knizka'],
        ['bubinek', 'loutka', 'zvonkohra']],
    3: [['ptaci-budka', 'vetrnik', 'levandule'],
        ['mohylka', 'snehulak', 'kvetinovy-venec'],
        ['bylinka-zapomneni', 'dreveny-stit', 'stan-z-vetvi']],
    4: [[None, 'nalez-jantar', None],  # trilobit, mince, zub a sopečné sklo: náhrada je arch 7
        ['nalez-perla', 'nalez-meteorit', None],
        [None, 'nalez-stary-klic', 'nalez-dopis-v-lahvi']],
    5: [['nalez-vzacne-pirko', 'nalez-kristal', 'nalez-mapa-pokladu'],
        [None, 'vitrina', None],  # glóbus a procházka: náhrada je arch 7
        ['pohadka', 'doktorsky-kufrik', 'plysovy-medvidek']],
    6: [['jahody', 'orechovy-kolac', 'plastev-medu']],
    7: [['nalez-trilobit', 'nalez-praveky-zub', 'nalez-rimska-mince'],
        ['nalez-sopecne-sklo', 'zlaty-globus', 'prochazka']],
    # Materiál na stavbu domovů (docs/obrazky/129-tundra-zeland-material.md)
    8: [['hlina', 'oblazky', 'sucha-trava'],
        ['spadane-listi', 'orobinec', 'kapradi']],
    # Zážitky v záložce Užít si (docs/obrazky/131-ikony-zazitku.md), soubory mají předponu zazitek- místo predmet-
    9: [['pravek', 'jezirko', 'prales'], ['zidka', 'dvorek', 'louka'], ['dilna', 'hrad', 'ohen']],
    10: [['sopka', 'sluj', 'stit'], ['horska', 'oaza', 'savana'], ['potok', 'laguna', 'kra']],
    11: [['utes', 'nebesa', 'lotos'], ['nora', 'kmen', 'haj'], ['usvit', 'vcelin', 'jezero']],
    12: [['paseka', 'svatyne', 'tun'], ['tundra', 'zeland', 'lednacek'], ['cetie', 'vlhovec', 'tukan']],
    13: [['ara', 'kolibrik', 'brylaty'], ['tinama', 'husa', 'postolka'], ['pav', 'sokol', 'kulik']],
    14: [['pelikan', 'papuchalk', 'alkoun'], ['strakapoud', 'brhlik', 'emu'], ['pustovka', 'pohladit', 'pomazlit']],
    # Hnízdo ve větvích (docs/obrazky/133-hnizdo-ve-vetvich.md): materiál a zážitek
    15: [['proutky', 'koruna']],
    # Bažina (docs/obrazky/136-hydra-bazilisek.md): zážitek
    16: [['bazina']],
    # Sad, vodopád a pobřežní les (docs/obrazky/137-pet-legendarnich.md): zážitky
    17: [['sad', 'vodopad', 'mauricius']]
}
PREFIX = {n: 'zazitek' for n in range(9, 15)}  # jinak predmet
PREFIX_OF = {(15, 'koruna'): 'zazitek', (16, 'bazina'): 'zazitek', **{(17, n): 'zazitek' for n in ('sad', 'vodopad', 'mauricius')}}  # jen jedno políčko archu
SOURCE = 1024      # strana zdroje v branding/hnizdo
FILL = 0.84        # největší rozměr předmětu ve zdroji
DARK = (45, 48, 52)  # pozadí pro arch s průhledností (jako u ostatních zdrojů)
NEAR = 30          # vzdálenost barvy, do které je bod ještě pozadí


def load_sheet(path):
    """Arch jako RGB na jednolitém pozadí a barva pozadí."""
    im = Image.open(path)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        if np.asarray(im)[..., 3].min() < 250:
            base = Image.new('RGBA', im.size, (*DARK, 255))
            base.alpha_composite(im)
            return np.asarray(base.convert('RGB')).astype(np.float32), np.array(DARK, np.float32)
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    b = max(4, min(a.shape[:2]) // 200)
    border = np.concatenate([a[:b].reshape(-1, 3), a[-b:].reshape(-1, 3), a[:, :b].reshape(-1, 3), a[:, -b:].reshape(-1, 3)])
    return a, np.median(border, axis=0)


CREAM = np.array((253, 238, 213), np.float32)  # krémový okraj samolepek
INK = np.array((72, 14, 34), np.float32)  # tmavý obrys
# Bez mezer uvnitř: stíny kresby v barvě pozadí se kousek ztmaví nebo zesvětlí, aby v nich nevznikly průhledné díry
SOLID = {'nalez-rimska-mince', 'nalez-kristal', 'nalez-sopecne-sklo', 'nalez-trilobit', 'nalez-meteorit', 'nalez-jantar', 'nalez-perla',
         'nalez-praveky-zub', 'nalez-vzacne-pirko', 'nalez-dopis-v-lahvi', 'vitrina', 'pohadka', 'pohadkova-knizka', 'schovany-poklad', 'tunel',
         'stan-z-vetvi', 'mohylka', 'dreveny-stit'}
BORDER = 33  # šířka krémového okraje na archu 4096 px


def far(a, color, limit):
    return np.sqrt(((a - color) ** 2).sum(axis=2)) > limit


def rim(a, bg, box, keep=None):
    """Doplní krémový okraj kolem kresby ve výřezu box (x0, y0, x1, y1) tam, kde chybí. keep = plocha výřezu, na kterou se nesahá."""
    x0, y0, x1, y1 = box
    part = a[y0:y1, x0:x1]
    empty = ndimage.binary_opening(np.pad(~far(part, bg, NEAR), 4, mode='edge'), iterations=3)[4:-4, 4:-4]  # bez tenkých přechodů barev v kresbě
    core = ndimage.binary_opening(far(part, bg, NEAR) & far(part, CREAM, 60), iterations=2)
    share = np.clip(BORDER + 0.5 - ndimage.distance_transform_edt(~core), 0, 1)[..., None]
    if keep is not None: empty, core = empty & ~keep, core | keep
    fill = empty | ndimage.binary_dilation(empty, iterations=6) & ~core
    part[:] = np.where(fill[..., None], CREAM * share + part * (1 - share), part)


def poly(a, points, color):
    im = Image.new('L', (a.shape[1], a.shape[0]))
    ImageDraw.Draw(im).polygon(points, fill=255)
    a[np.asarray(im) > 0] = color


def line(a, points, width, color=INK):
    im = Image.new('L', (a.shape[1], a.shape[0]))
    ImageDraw.Draw(im).line(points, fill=255, width=width, joint='curve')
    a[np.asarray(im) > 0] = color


def ungrid(a, bg):
    """Krémové dělicí čáry mezi políčky (archy 2 a 3 je mají navzdory promptu) přebarví na pozadí."""
    cream = ~far(a, CREAM, 45)
    for axis in (0, 1):
        for i in np.nonzero(cream.mean(axis=1 - axis) > 0.9)[0]:
            band = slice(max(0, i - 6), i + 7)
            if axis == 0: a[band] = bg
            else: a[:, band] = bg


def fix(a, bg, sheet):
    """Opravy kresby bez generování, souřadnice v pixelech archu."""
    if sheet == 1:
        # Losos: světlo z rohu archu je skoro krémové, od okraje samolepky se liší žlutějším odstínem
        part = a[:1000, :1040]
        light = (part[..., 0] > 215) & (part[..., 0] - ndimage.uniform_filter(part[..., 2], 5) > 58)
        labels, _ = ndimage.label(ndimage.binary_opening(light, iterations=2))
        part[ndimage.binary_dilation(labels == labels[20, 20], iterations=3)] = bg
    if sheet in (2, 3): ungrid(a, bg)
    if sheet == 2:
        # Houpačka: lana končí uzly na větvi, ne useknutá krajem archu
        for stub in (a[:262, 440:530], a[:215, 860:990]): stub[~far(stub, CREAM, 90)] = bg
        for x0, x1, y, left, right in ((528, 650, 262, 541, 611), (985, 1160, 250, 1043, 1100)):
            a[:y, x0:x1] = bg
            line(a, [(left, y + 6), (right, y + 6)], 14)
        rim(a, bg, (380, 0, 1360, 330))
        # Tunel: tmavý otvor až k zemi místo koule s krémovým okrajem
        box = (1836, 520, 2336, 1016)
        part = a[box[1]:box[3], box[0]:box[2]]
        navy = part[804 - box[1], 2084 - box[0]].copy()
        # Otvor = barvy na přímce mezi tmavou a krémovou (tmavá koule, její krémový okraj a pozadí), proutí leží mimo ni
        along = CREAM - navy
        t = np.clip(((part - navy) @ along) / (along @ along), 0, 1)
        inner = ndimage.binary_opening(np.sqrt(((part - navy - t[..., None] * along) ** 2).sum(axis=2)) < 28, iterations=3)
        labels, _ = ndimage.label(inner)
        hole = ndimage.binary_closing(labels == labels[804 - box[1], 2084 - box[0]], iterations=8)
        part[hole] = navy
        a[box[3]:1200, 1890:2290] = bg
        xs = np.nonzero(hole[-20])[0] + box[0]
        line(a, [(int(xs.min()) - 6, box[3]), (int(xs.max()) + 6, box[3])], 18)
        rim(a, bg, (1500, 930, 2650, 1200))
        # Duha z hranolu sahala na dělicí čáru
        rim(a, bg, (2100, 1390, 2790, 1960))
        # Loutka: jen vodorovné vahadlo a nitka k čepici, bez svislého trámu
        at = lambda *points: [(1640 + 0.88 * x, 2680 + 0.88 * y) for x, y in points]
        x0, x1, w = 1640 + int(0.88 * 432), 1640 + int(0.88 * 574), int(0.88 * 142)
        y0, y1 = 2680 + int(0.88 * 236), 2680 + int(0.88 * 362)
        a[y0:y1, x0:x1] = a[y0 + 2:y1 + 2, x0 - w:x1 - w]
        poly(a, at((385, 25), (615, 25), (615, 200), (574, 236), (432, 236), (385, 205)), bg)
        poly(a, at((398, 362), (606, 357), (606, 425), (574, 452), (545, 474), (526, 505), (511, 526), (492, 510), (471, 486), (453, 470), (432, 460), (398, 440)), bg)
        poly(a, at((533, 1045), (572, 1045), (575, 1060), (612, 1085), (612, 1580), (392, 1580), (392, 1318), (396, 1290), (440, 1192), (468, 1172), (500, 1125), (520, 1085)), bg)
        line(a, at((511, 345), (511, 530)), 14)
        line(a, at((527, 1040), (509, 1085), (488, 1124), (460, 1164), (446, 1183)), 18)
        rim(a, bg, (1980, 2690, 2190, 3160))
        rim(a, bg, (1960, 3590, 2190, 3990))
        # Zvonkohra: závěs s kroužkem místo provázků useknutých krajem políčka
        a[2600:2852, 2800:4000] = bg
        for x in (3180, 3393, 3636): a[2852:2882, x - 45:x + 45] = bg
        strip = a[2852:2890, 2800:4000]
        strip[~far(strip, CREAM, 60)] = bg
        for x in (3166, 3652): line(a, [(x, 2914), (3403, 2752)], 13)
        im = Image.new('L', (a.shape[1], a.shape[0]))
        ImageDraw.Draw(im).ellipse((3375, 2700, 3431, 2756), outline=255, width=14)
        a[np.asarray(im) > 0] = INK
        rim(a, bg, (2820, 2650, 4000, 2930))
    if sheet == 3: rim(a, bg, (1560, 2330, 2540, 2620))  # sníh pod sněhulákem
    if sheet == 4:
        # Jantar: krémový okraj vpravo dole zakrytý září se nakreslí znovu
        edge = [(2462, 850), (2427, 917), (2397, 973), (2360, 1010), (2308, 1051), (2249, 1095), (2174, 1143), (2100, 1188)]
        im = Image.new('L', (a.shape[1], a.shape[0]))
        ImageDraw.Draw(im).polygon(edge + [(2100, 850)], fill=255)
        part = a[850:1370, 2100:2620]
        away = ndimage.distance_transform_edt(np.asarray(im)[850:1370, 2100:2620] == 0)
        share = np.clip(44.5 - away, 0, 1)[..., None]
        redo = (away > 0) & far(part, CREAM, 45)
        part[:] = np.where(redo[..., None], CREAM * share + bg * (1 - share), part)
    if sheet == 5:
        # Pohádka: noční obloha dostane obrys a krémový okraj jako ostatní samolepky
        part = a[2700:3240, 300:1300]
        smooth = ndimage.uniform_filter(part, (7, 7, 1))
        sky = ndimage.binary_closing(np.pad(far(smooth, bg, 18), 60), np.ones((3, 3)), iterations=14)[60:-60, 60:-60]
        sky = ndimage.binary_opening(sky, iterations=6)
        dome = sky.copy()
        dome[430:] = False
        away = ndimage.distance_transform_edt(~dome)
        ring = (away > 0) & (away <= 12) & ~far(smooth, bg, 45)
        ring[425:] = False
        part[ring] = INK
        rim(a, bg, (300, 2700, 1300, 3240), keep=sky)
    if sheet == 7:
        # Mince: vymyšlený nápis pryč, zůstane hladký kov
        x0, y0, x1, y1 = 2660, 280, 3880, 1480
        coin = a[y0:y1, x0:x1]
        yy, xx = np.mgrid[:y1 - y0, :x1 - x0]
        r = np.hypot(xx - 605, yy - 601)
        grey = coin.mean(axis=2)
        letters = (np.abs(grey - ndimage.gaussian_filter(grey, 40)) > 24) & (r > 372) & (r < 487) & (yy < 740)
        letters[925:1005, 315:430] = True
        letters = ndimage.binary_dilation(ndimage.binary_opening(letters, iterations=1), iterations=8) & (r < 489)
        metal = (((r > 385) & (r < 478)) | ((yy > 900) & (r > 380) & (r < 470))) & ~letters
        smooth = np.zeros_like(coin)
        for reach in (90, 35, 16):  # hrubý odhad kovu doplní místa, kam jemnější nedosáhne
            weight = ndimage.gaussian_filter(metal.astype(np.float32), reach)[..., None]
            near = np.stack([ndimage.gaussian_filter(np.where(metal, coin[..., c], 0), reach) for c in range(3)], axis=2) / np.maximum(weight, 1e-6)
            trust = np.clip(weight / 0.12, 0, 1) if reach < 90 else 1
            smooth = near * trust + smooth * (1 - trust)
        soft = ndimage.gaussian_filter(letters.astype(np.float32), 4)[..., None]
        coin[:] = coin * (1 - np.maximum(soft, letters[..., None])) + smooth * np.maximum(soft, letters[..., None])


    if sheet == 8:
        # Oblázky: pastelové barvy ubrané na barvy kamenů, ať ve 24 px nevypadají jako kraslice. Bílé odlesky, obrys a okraj zůstávají
        part = a[180:560, 710:1250]
        grey = part.mean(axis=2, keepdims=True)
        stone = np.clip((part.max(axis=2) - part.min(axis=2) - 18) / 20, 0, 1) * np.clip((grey[..., 0] - 70) / 30, 0, 1)
        stone *= far(part, CREAM, 40)
        stone = ndimage.gaussian_filter(stone.astype(np.float32), 1)[..., None]
        part[:] = part * (1 - stone) + (grey + (part - grey) * 0.45) * 0.97 * stone
        # Kapradí: světlejší lístky, ve 24 px je pohltí jejich tmavé obrysy
        part = a[660:1200, 1230:1830]
        green = np.clip((part[..., 1] - part[..., 0]) / 30, 0, 1)
        green = ndimage.gaussian_filter(green.astype(np.float32), 1)[..., None]
        part[:] = part * (1 - green) + np.clip(part * 1.16 + 8, 0, 255) * green


def cells(a, bg, rows, cols):
    """Pro každé políčko maska jeho samolepek: všechno uvnitř uzavřeného krémového okraje, takže záře, paprsky a stíny kolem nevadí.
    Velký kus patří políčku se svým středem, malý (bublina, nota) nejbližšímu velkému kusu."""
    h, w = a.shape[:2]
    step_y, step_x = h / rows, w / cols
    cream = ndimage.binary_opening(ndimage.binary_closing(~far(a, CREAM, 60), iterations=2), iterations=2)
    inside = ndimage.binary_dilation(ndimage.binary_fill_holes(cream), iterations=2)
    # Samolepky se kraje archu nedotýkají, světlo u kraje (paprsek v rohu archu 1) ano
    labels, n = ndimage.label(inside, structure=np.ones((3, 3)))
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    inside &= ~np.isin(labels, edge[edge > 0])
    labels, n = ndimage.label(inside, structure=np.ones((3, 3)))
    area = ndimage.sum(inside, labels, range(1, n + 1))
    boxes = ndimage.find_objects(labels)
    owner = np.full(n + 1, -1)
    problems = []
    big = [i for i in range(n) if area[i] > step_y * step_x * 0.06]
    for i in big:
        cy, cx = ((boxes[i][k].start + boxes[i][k].stop) / 2 for k in (0, 1))
        owner[i + 1] = min(rows - 1, int(cy // step_y)) * cols + min(cols - 1, int(cx // step_x))
        if boxes[i][0].stop - boxes[i][0].start > step_y * 1.25 or boxes[i][1].stop - boxes[i][1].start > step_x * 1.25:
            problems.append(f'políčko {owner[i + 1] + 1}: kresba je větší než políčko, nejspíš se dva předměty dotýkají')
    k = 8
    coarse = labels[::k, ::k]
    away, near = ndimage.distance_transform_edt(~np.isin(coarse, np.array(big) + 1), return_indices=True) if big else (None, None)
    for i in range(n):
        if i in big or area[i] < step_y * step_x * 0.0006 or not big: continue
        cy, cx = ((boxes[i][j].start + boxes[i][j].stop) // 2 // k for j in (0, 1))
        cy, cx = min(cy, coarse.shape[0] - 1), min(cx, coarse.shape[1] - 1)
        if away[cy, cx] * k < step_x * 0.2: owner[i + 1] = owner[coarse[near[0][cy, cx], near[1][cy, cx]]]
    owned = owner[labels]
    return [(owned == j) for j in range(rows * cols)], problems


def square(a, bg, mask, solid=False):
    """Zdroj SOURCE × SOURCE: předmět uprostřed, cizí kresba přebarvená na pozadí."""
    ys, xs = np.nonzero(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    piece = np.where(mask[y0:y1, x0:x1, None], a[y0:y1, x0:x1], bg)
    if solid:
        inside = ndimage.binary_erosion(np.pad(mask[y0:y1, x0:x1], 1), iterations=14)[1:-1, 1:-1]
        light = np.where(ndimage.uniform_filter((piece - bg).mean(axis=2), 25) >= 0, 1, -1)
        piece = piece + (np.maximum(0, 34 - np.sqrt(((piece - bg) ** 2).sum(axis=2))) * light * inside)[..., None]
    im = Image.fromarray(piece.round().clip(0, 255).astype(np.uint8))
    k = SOURCE * FILL / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new('RGB', (SOURCE, SOURCE), tuple(int(round(v)) for v in bg))
    out.paste(im, ((SOURCE - im.width) // 2, (SOURCE - im.height) // 2))
    return out


def load_art():
    spec = importlib.util.spec_from_file_location('hnizdo_art', os.path.join(ROOT, 'scripts', 'hnizdo-art.py'))
    art = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(art)
    return art


def contact(paths, target):
    size, pad = 256, 12
    cols = 8
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * size, rows * size * 2), (45, 48, 52))
    for i, path in enumerate(paths):
        im = Image.open(path).convert('RGBA').resize((size - pad, size - pad), Image.LANCZOS)
        for half, color in enumerate([(251, 243, 224), (38, 30, 22)]):
            bg = Image.new('RGBA', (size, size), (*color, 255))
            bg.alpha_composite(im, (pad // 2, pad // 2))
            sheet.paste(bg.convert('RGB'), ((i % cols) * size, (i // cols) * size + half * rows * size))
    sheet.save(target)
    print('náhled:', target)


def main(argv):
    args = [x for x in argv if not x.startswith('--')]
    opts = dict(x[2:].split('=', 1) for x in argv if x.startswith('--') and '=' in x)
    if len(args) != 2 or args[0] not in map(str, SHEETS): sys.exit(__doc__)
    grid = SHEETS[int(args[0])]
    rows, cols = len(grid), len(grid[0])
    names = [name for row in grid for name in row]
    only = set(opts['jen'].split(',')) if 'jen' in opts else set(filter(None, names))
    if only - set(names): sys.exit(f'V archu {args[0]} není: {", ".join(sorted(only - set(names)))}')
    a, bg = load_sheet(args[1])
    if bg.min() > 200: print('POZOR: světlé pozadí, krémový okraj samolepky od něj nejde dobře poznat. Prompt chce tmavě šedé.')
    a = a.copy()
    fix(a, bg, int(args[0]))
    masks, problems = cells(a, bg, rows, cols)
    problems += [f'políčko {i + 1} ({name}) je prázdné' for i, name in enumerate(names) if name in only and not masks[i].any()]
    if problems: sys.exit('\n'.join(problems))
    art = load_art()
    if 'zkouska' in opts:
        art.SRC = art.OUT = opts['zkouska']
        os.makedirs(art.OUT, exist_ok=True)
    done = []
    for i, name in enumerate(names):
        if name not in only: continue
        full = f"{PREFIX_OF.get((int(args[0]), name)) or PREFIX.get(int(args[0]), 'predmet')}-{name}"
        square(a, bg, masks[i], name in SOLID).save(os.path.join(art.SRC, full + '.png'), optimize=True)
        path = art.item(full)
        done.append(path)
        im = Image.open(path)
        print(f'{full:36} {im.size[0]} × {im.size[1]}  {os.path.getsize(path) / 1024:.1f} kB')
    if 'nahled' in opts: contact(done, opts['nahled'])


if __name__ == '__main__':
    main(sys.argv[1:])
