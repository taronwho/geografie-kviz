#!/usr/bin/env python3
"""Rozřezání archu s fázemi jednoho tvora (nebo s vejci) na zdroje pro scripts/hnizdo-art.py. Bez generování.
Postup a prompty: docs/obrazky/126-ryba-kreveta-dinosauri.md.

Použití:
  python3 scripts/rozrez-faze.py <druh> <arch.png|jpg|webp> [--faze=1,2,3,4,5] [--mrizka=3x2] [--meritko=1:0.72,2:0.8]
  python3 scripts/rozrez-faze.py <druh> <fáze 1.png> <fáze 2.png> … <fáze 5.png>   (samostatné obrázky, složí se do jedné řady)
  python3 scripts/rozrez-faze.py <druh> <křídla 2.png> … --vrstva=kridla --jako=<tělo 2.png>,<tělo 3.png>,…
  python3 scripts/rozrez-faze.py <druh> <arch křídel> --vrstva=kridla --jako=<arch těl> [--faze=2,3,4,5] [--faze-tel=1,2,3,4,5]
  python3 scripts/rozrez-faze.py --nazvy=vejce-a,vejce-b,vejce-c,vejce-d <arch vajec> --mrizka=2x2 [--vyska=0.7]
  python3 scripts/rozrez-faze.py <druh> <oprava jedné fáze> --mrizka=1x1 --faze=3 --prepis   (velikost podle hotového dospělého)
  python3 scripts/rozrez-faze.py <druh> --vyrazy [--faze=1,2,3,4,5]
Další volby: --zkouska=složka  nic se nezapíše do branding/hnizdo, zdroje jdou do dané složky
             --nahled=cesta    kontaktní arch zdrojů na světlém a tmavém podkladu (povinná kontrola okem)
             --prepis          smí přepsat zdroj, který už v branding/hnizdo je

Políčka se čtou po řádcích zleva doprava, prázdná jsou až na konci. Kresba může políčko i trochu přesahovat: přiděluje se podle
svého středu, ne podle čáry mřížky. Dva slepení tvorové, prázdné políčko, kresba useknutá krajem archu a nejednolité pozadí skončí
chybou nebo upozorněním.

Tvor: každá fáze má svou velikost v poměru k dospělému (MERITKO, podle plochy siluety, takže nezáleží na póze), nohy na společné
čáře a pozadí přesně #2d3034. Křídla (--jako): každé políčko dostane stejný posun a zvětšení jako tělo v archu těl, takže tělo
s křídly leží přesně na těle bez křídel. Vejce: každé na stejnou výšku, na výšku vždy celé.

Výrazy (--vyrazy): z hotových těl v branding/hnizdo a předpisů očí v EYES (scripts/hnizdo-vyrazy.py) zapíše zdroje výrazů
hnizdo-<druh>-<fáze>-<výraz>.png. Bez nich hnizdo-art.py výrazy, mrknutí ani křídla neudělá. Nic se negeneruje."""
import importlib.util
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'branding', 'hnizdo')
SOURCE = 1024      # strana zdroje
FILL = 0.84        # největší rozměr dospělého ve zdroji (u dosavadních tvorů 0,80 až 0,85)
FLOOR = 0.90       # spodní kraj samolepky (LINE v scripts/hnizdo-art.py)
MERITKO = {1: 0.72, 2: 0.80, 3: 0.87, 4: 0.93, 5: 1.0}   # velikost fáze proti dospělému v téže samolepce (hra ji ještě násobí věkem)
DARK = (45, 48, 52)  # pozadí zdrojů #2d3034
NEAR = 30          # vzdálenost barvy, do které je bod ještě pozadí


def load_sheet(path):
    """Arch jako RGB a barva pozadí. Průhledný arch se položí na DARK."""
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


def load_row(paths):
    """Samostatné obrázky vedle sebe jako jeden arch s pozadím DARK. Každý má svou barvu pozadí, srovná se i v měkkém okraji."""
    if len(paths) == 1: return load_sheet(paths[0])
    dark, row = np.array(DARK, np.float32), []
    side = None
    for path in paths:
        a, bg = load_sheet(path)
        if bg.min() > 200: sys.exit(f'{path}: světlé pozadí, krémový okraj samolepky od něj nejde poznat.')
        if side is None: side = a.shape
        if a.shape != side: sys.exit(f'{path}: jiná velikost než první obrázek.')
        near = np.clip(1 - np.sqrt(((a - bg) ** 2).sum(axis=2)) / NEAR, 0, 1)[..., None]
        row.append((a + (dark - bg) * near).clip(0, 255))
    return np.concatenate(row, axis=1), dark


def cells(a, bg, cols, rows, wanted):
    """Masky kreseb v prvních `wanted` políčkách, chyby a upozornění."""
    h, w = a.shape[:2]
    away = np.sqrt(((a - bg) ** 2).sum(axis=2))
    solid = ndimage.binary_opening(away > NEAR, iterations=1)
    joined = ndimage.binary_dilation(solid, iterations=max(2, w // 400))
    labels, n = ndimage.label(joined, structure=np.ones((3, 3)))
    step_y, step_x = h / rows, w / cols
    owner = np.full(n + 1, -1)
    area = ndimage.sum(solid, labels, range(1, n + 1)) if n else []
    problems, notes = [], []
    for i, box in enumerate(ndimage.find_objects(labels)):
        if area[i] < h * w * 0.00001: continue
        cy, cx = ndimage.center_of_mass(solid[box] & (labels[box] == i + 1))
        cy, cx = cy + box[0].start, cx + box[1].start
        k = min(rows - 1, int(cy // step_y)) * cols + min(cols - 1, int(cx // step_x))
        owner[i + 1] = k
        if box[0].stop - box[0].start > step_y * 1.3 or box[1].stop - box[1].start > step_x * 1.3:
            problems.append(f'políčko {k + 1}: kresba je větší než políčko, nejspíš se dva obrázky dotýkají')
        if k < wanted and area[i] > h * w * 0.001 and (box[0].start == 0 or box[1].start == 0 or box[0].stop == h or box[1].stop == w):
            problems.append(f'políčko {k + 1}: kresba je useknutá krajem archu')
        if k >= wanted and area[i] > h * w * 0.002: notes.append(f'políčko {k + 1} má být prázdné, ale něco v něm je (přeskočeno)')
    owned = owner[labels]
    # Tmavá místa uvnitř kresby (skoro barva pozadí) k ní patří, mezery mezi nohama mají barvu pozadí a vyřízne je až hnizdo-art.py
    masks = [ndimage.binary_fill_holes(owned == k) for k in range(wanted)]
    problems += [f'políčko {k + 1} je prázdné' for k, m in enumerate(masks) if not (m & solid).any()]
    empty = ~joined
    if empty.any():
        spread = float(np.percentile(away[empty], 99))
        if spread > 14: notes.append(f'pozadí není jednolité (odchylka {spread:.0f}), zkontroluj stín pod nohama a přechody')
    return masks, solid, problems, notes


def silhouette(mask, solid):
    """Plná silueta kresby (i s mezerami uvnitř) a její obdélník."""
    m = ndimage.binary_fill_holes(mask & solid)
    ys, xs = np.nonzero(m)
    return m, (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1)


def place(a, bg, mask, k, cx, floor):
    """Zdroj SOURCE × SOURCE: bod archu (cx, floor) přijde doprostřed na čáru nohou, zvětšení k, cizí kresba a pozadí jsou DARK."""
    dark = np.array(DARK, np.float32)
    near = np.clip(1 - np.sqrt(((a - bg) ** 2).sum(axis=2)) / NEAR, 0, 1)[..., None]   # posun barvy pozadí na DARK i v měkkém okraji
    clean = np.where(mask[..., None], a + (dark - bg) * near, dark)
    x0, y0 = cx - SOURCE / 2 / k, floor - SOURCE * FLOOR / k
    im = Image.fromarray(clean.round().clip(0, 255).astype(np.uint8))
    pad = int(max(0, -x0, -y0, x0 + SOURCE / k - im.width, y0 + SOURCE / k - im.height)) + 2
    big = Image.new('RGB', (im.width + 2 * pad, im.height + 2 * pad), DARK)
    big.paste(im, (pad, pad))
    box = (x0 + pad, y0 + pad, x0 + pad + SOURCE / k, y0 + pad + SOURCE / k)
    return big.resize((SOURCE, SOURCE), Image.LANCZOS, box=box)


def layout(a, bg, masks, solid, phases, scale, adult=0):
    """Pro každou fázi zvětšení, střed a čára nohou v archu. Velikost podle odmocniny z plochy siluety, dospělý vyplní FILL.
    adult = velikost hotového dospělého ve zdroji (oprava jedné fáze, když dospělý v archu není)."""
    shapes = {}
    for p, m in zip(phases, masks):
        sil, box = silhouette(m, solid)
        shapes[p] = (np.sqrt(sil.sum()), box)
    top = max(phases)
    size, (y0, y1, x0, x1) = shapes[top]
    unit = adult or SOURCE * FILL / max(y1 - y0, x1 - x0) * size / scale[top]   # velikost (odmocnina plochy) dospělého ve zdroji
    out = {}
    for p in phases:
        size, (y0, y1, x0, x1) = shapes[p]
        k = min(unit * scale[p] / size, SOURCE * 0.88 / (x1 - x0), SOURCE * 0.86 / (y1 - y0))
        out[p] = (k, (x0 + x1) / 2, y1)
    return out


def grown_size(species, phases, out):
    """Velikost hotového dospělého ve zdroji (oprava jedné fáze nebo arch jen s mladšími fázemi), 0 = dospělý je v archu."""
    if 5 in phases: return 0
    grown = next((q for q in (os.path.join(d, f'hnizdo-{species}-5.png') for d in (out, SRC)) if os.path.exists(q)), '')
    if not grown: sys.exit(f'V archu není dospělý a hotový zdroj hnizdo-{species}-5.png také ne, nejde určit velikost fáze.')
    b, bbg = load_sheet(grown)
    return np.sqrt(silhouette(np.ones(b.shape[:2], bool), np.sqrt(((b - bbg) ** 2).sum(axis=2)) > NEAR)[0].sum())


def contact(paths, target):
    size = 512
    sheet = Image.new('RGB', (len(paths) * size, size * 2), DARK)
    for i, path in enumerate(paths):
        im = np.asarray(Image.open(path).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32)
        # Pozadí od kraje dovnitř se vymění za světlý a tmavý papír hry
        flat = np.sqrt(((im - np.array(DARK, np.float32)) ** 2).sum(axis=2)) < 12
        labels, _ = ndimage.label(flat)
        out = labels == labels[0, 0]
        for half, color in enumerate([(251, 243, 224), (38, 30, 22)]):
            tile = np.where(out[..., None], np.array(color, np.float32), im)
            sheet.paste(Image.fromarray(tile.astype(np.uint8)), (i * size, half * size))
    sheet.save(target)
    print('náhled:', target)


def expressions(sp, phases, out, over):
    """Zdroje výrazů složené z vlastního těla podle předpisu očí (EYES v scripts/hnizdo-vyrazy.py)."""
    spec = importlib.util.spec_from_file_location('hnizdo_vyrazy', os.path.join(ROOT, 'scripts', 'hnizdo-vyrazy.py'))
    vyrazy = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(vyrazy)
    done = []
    for p in phases:
        name = f'hnizdo-{sp}-{p}'
        body = np.asarray(Image.open(os.path.join(out, name + '.png')).convert('RGB')).astype(np.float32)
        for e in vyrazy.VSE:
            target = os.path.join(out, f'{name}-{e}.png')
            if os.path.exists(target) and not over: print(f'{name}-{e}: zdroj už existuje, ponechán'); continue
            made = vyrazy.make(name, e, body)
            if made is None: print(f'POZOR: {name}-{e} nemá předpis v EYES (scripts/hnizdo-vyrazy.py)'); continue
            Image.fromarray(made[0].round().clip(0, 255).astype(np.uint8)).save(target, optimize=True)
            done.append(target)
    print(f'zdroje výrazů: {len(done)}')
    return done


def main(argv):
    args = [x for x in argv if not x.startswith('--')]
    opts = {k: v for k, _, v in (x[2:].partition('=') for x in argv if x.startswith('--'))}
    out = opts.get('zkouska') or SRC
    if 'vyrazy' in opts:
        if len(args) != 1: sys.exit(__doc__)
        done = expressions(args[0], [int(p) for p in opts.get('faze', '1,2,3,4,5').split(',')], out, 'prepis' in opts)
        if 'nahled' in opts and done: contact(done, opts['nahled'])
        return
    eggs = [n for n in opts.get('nazvy', '').split(',') if n]
    paths = args if eggs else args[1:]
    if not paths: sys.exit(__doc__)
    grid = opts.get('mrizka', f'{len(paths)}x1' if len(paths) > 1 else '2x2' if len(eggs) in (3, 4) else '3x2').lower().replace('×', 'x').split('x')
    cols, rows = int(grid[0]), int(grid[1])
    layer = opts.get('vrstva', '')
    if layer and 'jako' not in opts: sys.exit('Vrstva potřebuje --jako=<arch těl>, jinak by nesedla na tělo.')
    phases = [int(p) for p in opts.get('faze', '2,3,4,5' if layer else '1,2,3,4,5').split(',')]
    names = eggs or [f'hnizdo-{args[0]}-{p}' + (f'-{layer}' if layer else '') for p in phases]
    if len(names) > cols * rows: sys.exit(f'Mřížka {cols} × {rows} má méně políček než {len(names)} obrázků.')
    os.makedirs(out, exist_ok=True)
    taken = [n for n in names if os.path.exists(os.path.join(out, n + '.png'))]
    if taken and 'zkouska' not in opts and 'prepis' not in opts: sys.exit(f'Zdroj už existuje: {", ".join(taken)}. Přepsat jde s --prepis.')

    a, bg = load_row(paths)
    if bg.min() > 200: sys.exit('Světlé pozadí: krémový okraj samolepky od něj nejde poznat. Prompt chce tmavě šedé #2d3034.')
    # Arch křídel má stejná políčka jako arch těl: fáze 1 křídla nemá, její políčko se přeskočí podle pořadí v --faze-tel
    order = [int(p) for p in opts.get('faze-tel', ','.join(map(str, phases)) if len(paths) > 1 else '1,2,3,4,5').split(',')] if layer else phases
    wanted = len(order) if layer else len(names)
    masks, solid, problems, notes = cells(a, bg, cols, rows, wanted)
    problems = [t for t in problems if not (layer and any(t.startswith(f'políčko {order.index(p) + 1} ') or t.startswith(f'políčko {order.index(p) + 1}:') for p in order if p not in phases))]
    if problems: sys.exit('\n'.join(problems))
    for t in notes: print('POZOR:', t)

    scale = dict(MERITKO)
    for part in opts.get('meritko', '').split(','):
        if part: scale[int(part.split(':')[0])] = float(part.split(':')[1])
    if eggs:
        height = float(opts.get('vyska', 0.70)) * SOURCE
        spots = []
        for m in masks:
            _, (y0, y1, x0, x1) = silhouette(m, solid)
            spots.append((height / (y1 - y0), (x0 + x1) / 2, y1))
    elif layer:
        body, bbg = load_row(opts['jako'].split(','))
        if body.shape != a.shape: print(f'POZOR: arch těl má jinou velikost ({body.shape[1]} × {body.shape[0]}), přepočítává se')
        bmasks, bsolid, bproblems, _ = cells(body, bbg, cols, rows, len(order))
        if bproblems: sys.exit('Arch těl:\n' + '\n'.join(bproblems))
        plan = layout(body, bbg, bmasks, bsolid, order, scale, grown_size(args[0], order, out))
        rx, ry = a.shape[1] / body.shape[1], a.shape[0] / body.shape[0]
        if abs(rx / ry - 1) > 0.01: sys.exit('Arch křídel má jiný poměr stran než arch těl, políčka by nesedla.')
        spots = [(plan[p][0] / rx, plan[p][1] * rx, plan[p][2] * ry) for p in phases]
        masks = [masks[order.index(p)] for p in phases]
    else:
        plan = layout(a, bg, masks, solid, phases, scale, grown_size(args[0], phases, out))
        spots = [plan[p] for p in phases]

    done = []
    for name, m, (k, cx, floor) in zip(names, masks, spots):
        im = place(a, bg, m, k, cx, floor)
        target = os.path.join(out, name + '.png')
        im.save(target, optimize=True)
        done.append(target)
        d = np.sqrt(((np.asarray(im).astype(np.float32) - np.array(DARK, np.float32)) ** 2).sum(axis=2)) > NEAR
        ys, xs = np.nonzero(d)
        hint = ' POZOR: zvětšeno, obrázek bude měkčí' if k > 1.15 else ''
        cut = ' POZOR: kresba sahá až na kraj zdroje' if ys.min() < 6 or xs.min() < 6 or xs.max() > SOURCE - 7 else ''
        print(f'{name:36} {xs.max() - xs.min() + 1:4} × {ys.max() - ys.min() + 1:<4} spodek {ys.max():4}  zvětšení {k:.2f}{hint}{cut}')
    ks = [k for k, _, _ in spots]
    if len(ks) > 1 and max(ks) / min(ks) > 1.35:
        print(f'POZOR: zvětšení se liší {max(ks) / min(ks):.2f}krát, obrys fází bude různě silný (jde upravit přes --meritko)')
    if 'nahled' in opts: contact(done, opts['nahled'])


if __name__ == '__main__':
    main(sys.argv[1:])
