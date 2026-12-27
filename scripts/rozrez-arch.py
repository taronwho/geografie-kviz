#!/usr/bin/env python3
"""Rozřezání archu 4 × 4 nebo 2 × 2 s novými předměty na ikonky (docs/obrazky/125-nove-predmety.md). Bez generování.

Použití: python3 scripts/rozrez-arch.py <číslo archu 1 až 4> <arch.png|jpg|webp> [--jen=losos,houby] [--zkouska=složka] [--nahled=cesta.png]
  --jen=      jen některá políčka (názvy bez „predmet-“)
  --zkouska=  nic se nezapíše do branding ani icons, výsledek jde do dané složky
  --nahled=   kontaktní arch hotových ikonek 2× na světlém a tmavém podkladu (povinná kontrola okem)

Z každého políčka udělá zdroj branding/hnizdo/<název>.png (1024 × 1024, předmět uprostřed na barvě pozadí archu) a z něj ikonku
icons/hnizdo/<název>.webp stejnou cestou jako u dnešních předmětů (scripts/hnizdo-art.py item(): 256 × 256, průhledné, krémový okraj).
Pozadí se pozná samo: průhlednost, nebo jednolitá barva u okraje archu. Předmět může políčko i trochu přesahovat: kusy kresby se
k políčkům přidělují podle svého středu, ne podle čáry mřížky. Prázdné políčko nebo dva slepené předměty skript nahlásí a skončí chybou."""
import importlib.util
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Pořadí políček po řádcích zleva doprava, stejné jako v promptech (docs/obrazky/125-nove-predmety.md)
SHEETS = {
    1: ['losos', 'sardinky', 'krabi-klepeto', 'susene-maso',
        'larvy', 'kobylky', 'houby', 'repa',
        'hrozny', 'jahody', 'orechovy-kolac', 'plastev-medu',
        'pena-do-koupele', 'kartac', 'kapradinova-perinka', 'ukolebavka-v-musli'],
    2: ['houpacka', 'tunel', 'papirovy-drak', 'schovany-poklad',
        'duhovy-hranol', 'pohadkova-knizka', 'bubinek', 'loutka',
        'zvonkohra', 'ptaci-budka', 'vetrnik', 'levandule',
        'mohylka', 'snehulak', 'kvetinovy-venec', 'bylinka-zapomneni'],
    3: ['nalez-trilobit', 'nalez-jantar', 'nalez-rimska-mince', 'nalez-perla',
        'nalez-meteorit', 'nalez-praveky-zub', 'nalez-sopecne-sklo', 'nalez-stary-klic',
        'nalez-dopis-v-lahvi', 'nalez-vzacne-pirko', 'nalez-kristal', 'nalez-mapa-pokladu',
        'zlaty-globus', 'vitrina', 'prochazka', 'pohadka'],
    4: ['dreveny-stit', 'stan-z-vetvi',
        'doktorsky-kufrik', 'plysovy-medvidek']
}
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


def cells(a, bg, grid):
    """Pro každé políčko maska jeho kresby (i s jiskrami kolem). Kusy se přidělují podle středu. grid = políček na stranu archu."""
    h, w = a.shape[:2]
    step_y, step_x = h / grid, w / grid
    solid = ndimage.binary_opening(np.sqrt(((a - bg) ** 2).sum(axis=2)) > NEAR, iterations=1)
    # Blízké kusy téhož předmětu (jiskra vedle hranolu) k sobě patří: spojit přes mezeru asi 3 % šířky políčka
    joined = ndimage.binary_dilation(solid, iterations=max(2, int(step_x // 65)))
    labels, n = ndimage.label(joined, structure=np.ones((3, 3)))
    owner = np.full(n + 1, -1)
    area = ndimage.sum(solid, labels, range(1, n + 1))
    problems = []
    for i, box in enumerate(ndimage.find_objects(labels)):
        if area[i] < step_y * step_x * 0.00016: continue
        cy, cx = ndimage.center_of_mass(solid[box] & (labels[box] == i + 1))
        cy, cx = cy + box[0].start, cx + box[1].start
        owner[i + 1] = min(grid - 1, int(cy // step_y)) * grid + min(grid - 1, int(cx // step_x))
        if box[0].stop - box[0].start > step_y * 1.25 or box[1].stop - box[1].start > step_x * 1.25:
            problems.append(f'políčko {owner[i + 1] + 1}: kresba je větší než políčko, nejspíš se dva předměty dotýkají')
    owned = owner[labels]
    return [(owned == k) for k in range(grid * grid)], problems


def square(a, bg, mask):
    """Zdroj SOURCE × SOURCE: předmět uprostřed, cizí kresba přebarvená na pozadí."""
    ys, xs = np.nonzero(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    piece = np.where(mask[y0:y1, x0:x1, None], a[y0:y1, x0:x1], bg)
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
    names = SHEETS[int(args[0])]
    only = set(opts['jen'].split(',')) if 'jen' in opts else set(names)
    if only - set(names): sys.exit(f'V archu {args[0]} není: {", ".join(sorted(only - set(names)))}')
    a, bg = load_sheet(args[1])
    if bg.min() > 200: print('POZOR: světlé pozadí, krémový okraj samolepky od něj nejde dobře poznat. Prompt chce tmavě šedé.')
    masks, problems = cells(a, bg, round(len(names) ** 0.5))
    problems += [f'políčko {i + 1} ({name}) je prázdné' for i, name in enumerate(names) if name in only and not masks[i].any()]
    if problems: sys.exit('\n'.join(problems))
    art = load_art()
    if 'zkouska' in opts:
        art.SRC = art.OUT = opts['zkouska']
        os.makedirs(art.OUT, exist_ok=True)
    done = []
    for i, name in enumerate(names):
        if name not in only: continue
        full = f'predmet-{name}'
        square(a, bg, masks[i]).save(os.path.join(art.SRC, full + '.png'), optimize=True)
        path = art.item(full)
        done.append(path)
        im = Image.open(path)
        print(f'{full:36} {im.size[0]} × {im.size[1]}  {os.path.getsize(path) / 1024:.1f} kB')
    if 'nahled' in opts: contact(done, opts['nahled'])


if __name__ == '__main__':
    main(sys.argv[1:])
