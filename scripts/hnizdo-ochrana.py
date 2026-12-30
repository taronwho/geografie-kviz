#!/usr/bin/env python3
# Měření chráněných míst: oči, zobák, nohy a obrys se nepřebarví nikdy (CLAUDE.md, docs/obrazky/83-prebarveni.md).
# Porovná hotové barevné vrstvy v icons/hnizdo/barvy/ s původním obrázkem a pro každý druh, fázi a část vypíše
# podíl posunutých bodů v nejhorší barvě. Nic nepřegeneruje. Stačí Pillow a numpy, opencv není potřeba.
#
#   python3 scripts/hnizdo-ochrana.py                      všechny druhy, tělo fází 2 až 5 (asi půl minuty)
#   python3 scripts/hnizdo-ochrana.py kos cap              jen vybrané druhy
#   python3 scripts/hnizdo-ochrana.py kos --layers=vse     i výrazy a křídla (zobák a nohy, které se s tělem kryjí)
#   python3 scripts/hnizdo-ochrana.py --vypis              celá tabulka od nejhoršího, ne jen nálezy
#   python3 scripts/hnizdo-ochrana.py kos --preview=a.png  archy 2×: původní, měřená místa a nejhorší barva
#
# Místa jsou v scripts/hnizdo-ochrana.json pro každý druh a fázi v bodech obrázku 512 × 512: [x, y] = semeno plochy uzavřené
# tmavou čárou (zobák, noha), [x, y, rx, ry] = elipsa a [[x, y], …] = mnohoúhelník (oko i s duhovkou, zobák bez obrysu).
# Druhy bez zobáku (dráček, ještěrka, bezobratlí …) mají jen oči a obrys. Obrys je vínová čára do tří bodů od kraje postavy.
# Chyba je víc než LIMIT % posunutých bodů části, výjimky s důvodem jsou v KNOWN.
import importlib.util, json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('hnizdo_barvy', os.path.join(ROOT, 'scripts', 'hnizdo-barvy.py'))
hb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hb)
SRC = os.path.join(ROOT, 'icons', 'hnizdo')
SEEDS = os.path.join(ROOT, 'scripts', 'hnizdo-ochrana.json')
PARTS = ('oci', 'zobak', 'nohy', 'obrys')
NAMES = {'oci': 'oči', 'zobak': 'zobák', 'nohy': 'nohy', 'obrys': 'obrys'}
SHIFT = 0.03    # posun v OKLab, který je na telefonu vidět
FADE = 0.12     # obrys zmizel: čára zesvětlala o víc (tmavší odstín čáry vidět není)
LIMIT = {'oci': 12, 'zobak': 8, 'nohy': 8, 'obrys': 15}
PHASES = (2, 3, 4, 5)
LAYERS = ('zavrene', 'stastne', 'smutne', 'velke', 'mrk', 'kridla')

# Výjimky: (druh, fáze nebo None = všechny, část) -> důvod. Nález se vypíše, ale není to chyba.
KNOWN = {
    ('svetluska', 5, 'obrys'): 'nohy a tykadla jsou tak tenké, že se do pásu obrysu počítá i jejich výplň, která se barví s tělem',
    ('motyl', 5, 'obrys'): 'nohy, tykadla a hranky křídel jsou tak tenké, že se do pásu obrysu počítá i jejich výplň, která se barví s tělem',
    ('rohac', 5, 'obrys'): 'v Měsíční zbělají kusadla a krovky až k obrysu, linka zůstane celá, jen se vejde do dvou bodů',
    ('pelikan', 4, 'oci'): 'odlesk malého oka zežloutne kompresí WebP od kůže kolem, která se barví schválně',
    ('dlask', 5, 'obrys'): 've Slunečné zesvětlá tmavé křídlo a ocas až k obrysu, linka zůstane celá, jen se do pásu počítá i peří',
    ('krivka', 5, 'obrys'): 'v Měsíční zesvětlá tmavé křídlo a ocas až k obrysu, linka zůstane celá, jen se do pásu počítá i peří',
    ('salamandra', 5, 'obrys'): 'obrys prstů a ocasu je tenký jeden bod, v barvě zesvětlí o kompresi WebP',
}


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA'))


def small(mask, size):
    """Zúžení masky (size 3 = o bod)."""
    return np.asarray(Image.fromarray(mask.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(size))) > 0


def areas(mask):
    """Souvislé plochy (čtyři směry) bez opencv: číslo plochy pro každý bod, 0 = mimo."""
    out, parent, prev = np.zeros(mask.shape, np.int32), [0], []

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    edge = np.diff(np.pad(mask.astype(np.int8), ((0, 0), (1, 1))), axis=1)
    rows, starts = np.nonzero(edge == 1)
    ends = np.nonzero(edge == -1)[1]
    first = np.searchsorted(rows, np.arange(mask.shape[0] + 1))
    for y in range(mask.shape[0]):
        runs, j = [], 0
        for a, b in zip(starts[first[y]:first[y + 1]].tolist(), ends[first[y]:first[y + 1]].tolist()):
            label = 0
            while j < len(prev) and prev[j][1] <= a: j += 1
            q = j
            while q < len(prev) and prev[q][0] < b:
                r = root(prev[q][2])
                if not label: label = r
                elif r != label:
                    parent[max(r, label)] = min(r, label)
                    label = min(r, label)
                q += 1
            if not label:
                label = len(parent)
                parent.append(label)
            runs.append((a, b, label))
            out[y, a:b] = label
        prev = runs
    return np.array([root(i) for i in range(len(parent))])[out]


def places(sp, f, seeds):
    """Masky chráněných míst těla, původní barvy v OKLab a obrázek."""
    base = f'hnizdo-{sp}-{f}'
    body = load(base)
    lab = hb.to_oklab(body[..., :3].astype(np.float32))
    inside = (load(base + '-scena')[..., 3] > 230) & (body[..., 3] > 250)
    line = (lab[..., 0] < 0.42) & (lab[..., 1] > 0.018) & (lab[..., 2] < 0.06) & inside
    out = {'obrys': line & (lab[..., 0] < 0.32) & ~small(inside, 7)}
    mine = seeds.get(sp, {}).get(str(f), {})
    label = areas(small(inside & ~line, 3)) if 'zobak' in mine or 'nohy' in mine else None
    for part in ('oci', 'zobak', 'nohy'):
        mask = np.zeros(inside.shape, bool)
        for s in mine.get(part, []):
            if isinstance(s[0], list) or len(s) == 4:
                im = Image.new('L', inside.shape[::-1])
                if len(s) == 4 and not isinstance(s[0], list): ImageDraw.Draw(im).ellipse([s[0] - s[2], s[1] - s[3], s[0] + s[2], s[1] + s[3]], fill=255)
                else: ImageDraw.Draw(im).polygon([tuple(p) for p in s], fill=255)
                mask |= (small(np.asarray(im) > 0, 5) if part != 'oci' else np.asarray(im) > 0) & inside
            elif label[s[1], s[0]]: mask |= label == label[s[1], s[0]]
            else: raise SystemExit(f'{base}: semeno {part} {s} neleží v žádné ploše, zdroj se změnil, uprav scripts/hnizdo-ochrana.json')
        out[part] = mask
    return body, lab, out


def shifted(image, lab, mask, part):
    q = hb.to_oklab(image[..., :3][mask].astype(np.float32)) - lab[mask]
    return q[:, 0] > FADE if part == 'obrys' else np.sqrt(q[:, 1] ** 2 + q[:, 2] ** 2 + (0.5 * q[:, 0]) ** 2) > SHIFT


def measure(args):
    sp, f, seeds, layers = args
    base, rows = f'hnizdo-{sp}-{f}', []
    body, lab, masks = places(sp, f, seeds)
    for layer in ('telo', *layers):
        name = base if layer == 'telo' else f'{base}-{layer}'
        if not os.path.exists(os.path.join(SRC, name + '.webp')): continue
        top = body if layer == 'telo' else load(name)
        # Ve vrstvě se měří jen místa, kde se vrstva kryje s tělem (otevřený zobák má jiný tvar, oči jen u mrknutí)
        same = (top[..., 3] > 250) & (np.abs(top[..., :3].astype(int) - body[..., :3]).max(2) < 12) if layer != 'telo' else None
        use = {p: m if same is None else m & same for p, m in masks.items() if layer in ('telo', 'mrk') or p != 'oci'}
        use = {p: m for p, m in use.items() if m.sum() >= 25}
        own = lab if layer == 'telo' else hb.to_oklab(top[..., :3].astype(np.float32))
        for color in hb.phase_colors(f, sp):
            path = os.path.join(SRC, 'barvy', f'{name}-{color}.webp')
            if not os.path.exists(path): continue
            image = np.asarray(Image.open(path).convert('RGBA'))
            for part, m in use.items(): rows.append((round(float(shifted(image, own, m, part).mean()) * 100, 1), sp, f, part, layer, color))
    return rows


def worst(rows):
    """Nejhorší barva a vrstva pro každý druh, fázi a část."""
    top = {}
    for r in rows:
        if r[0] > top.get(r[1:4], (-1,))[0]: top[r[1:4]] = r
    return sorted(top.values(), key=lambda r: (-r[0], r[1:4]))


def known(sp, f, part):
    return KNOWN.get((sp, f, part)) or KNOWN.get((sp, None, part)) or KNOWN.get((sp, None, None))


def preview(path, rows, seeds, k=2):
    """Archy 2×: původní, měřená místa (oči růžová, zobák žlutá, nohy tyrkysová, obrys červená) a nejhorší barva."""
    pick, sheet = {}, []
    for r in rows:
        if (r[1], r[2]) not in pick: pick[r[1], r[2]] = r
    tint = {'oci': (255, 0, 200), 'zobak': (255, 210, 0), 'nohy': (0, 215, 225), 'obrys': (255, 40, 30)}
    for (sp, f), r in pick.items():
        body, _, masks = places(sp, f, seeds)
        marked = body[..., :3].astype(np.float32)
        for part, m in masks.items(): marked[m] = marked[m] * 0.35 + np.array(tint[part]) * 0.65
        other = np.asarray(Image.open(os.path.join(SRC, 'barvy', f'hnizdo-{sp}-{f}-{r[5]}.webp')).convert('RGBA'))
        a = (load(f'hnizdo-{sp}-{f}-scena')[..., 3:4] / 255) * (body[..., 3:4] / 255)
        ys, xs = np.nonzero(a[..., 0] > 0.1)
        cells = [np.clip(im[..., :3] * a + np.array([226, 238, 250]) * (1 - a), 0, 255).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for im in (body, marked, other)]
        row = Image.fromarray(np.hstack(cells))
        row = row.resize((row.width * k, row.height * k), Image.LANCZOS)
        ImageDraw.Draw(row).text((4, 2), f'{sp} {f} {r[5]}: ' + ', '.join(f'{q[3]} {q[0]}' for q in rows if q[1:3] == (sp, f)), fill=(150, 0, 0))
        sheet.append(row)
    out = Image.new('RGB', (max(i.width for i in sheet), sum(i.height for i in sheet)), (255, 255, 255))
    y = 0
    for i in sheet:
        out.paste(i, (0, y))
        y += i.height
    out.save(path)
    print(f'Archy: {path}')


def main():
    opts = dict(a[2:].split('=', 1) if '=' in a else (a[2:], '') for a in sys.argv[1:] if a.startswith('--'))
    species = [a for a in sys.argv[1:] if not a.startswith('--')] or list(hb.SPECIES)
    wrong = [s for s in species if s not in hb.SPECIES] + ['--' + o for o in opts if o not in ('layers', 'phases', 'vypis', 'preview', 'jobs')]
    layers = LAYERS if opts.get('layers') == 'vse' else tuple(x for x in opts.get('layers', 'telo').split(',') if x != 'telo')
    wrong += [x for x in layers if x not in LAYERS]
    if wrong: raise SystemExit('Neznámé: ' + ', '.join(wrong) + '\nPoužití: python3 scripts/hnizdo-ochrana.py [druh …] [--phases=2,3,4,5] [--layers=vse|telo,mrk,…] [--vypis] [--preview=soubor.png] [--jobs=N]')
    phases = tuple(int(p) for p in opts['phases'].split(',')) if 'phases' in opts else PHASES
    with open(SEEDS, encoding='utf-8') as file: seeds = json.load(file)
    jobs = [(sp, f, seeds, layers) for sp in species for f in phases if hb.phase_colors(f, sp)]
    # Nový druh bez míst by prošel jen podle obrysu
    empty = [f'{sp} {f}' for sp, f, _, _ in jobs if not seeds.get(sp, {}).get(str(f), {}).get('oci')]
    for x in empty: print(f'{x}: chybí místa v scripts/hnizdo-ochrana.json (aspoň oči)')
    with Pool(int(opts.get('jobs', 0)) or min(4, os.cpu_count() or 1)) as pool: rows = worst([r for part in pool.imap_unordered(measure, jobs) for r in part])
    bad = [r for r in rows if r[0] > LIMIT[r[3]]]
    errors = [r for r in bad if not known(*r[1:4])]
    for r in rows if 'vypis' in opts else bad:
        note = known(*r[1:4]) if r in bad else ''
        print(f'{r[0]:5.1f} %  {r[1]} {r[2]} {NAMES[r[3]]} ({r[5]}, {r[4]})' + (f'  výjimka: {note}' if note else '  CHYBA' if r in errors else ''))
    if 'preview' in opts and (bad or 'vypis' in opts): preview(opts['preview'], rows if 'vypis' in opts else bad, seeds)
    print(f'Změřeno {len(rows)} míst u {len(species)} druhů: {len(errors)} chyb, {len(bad) - len(errors)} výjimek')
    sys.exit(1 if errors or empty else 0)


if __name__ == '__main__': main()
