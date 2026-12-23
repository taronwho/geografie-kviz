#!/usr/bin/env python3
"""Výřezy tvorů do kulatého portrétu hrdiny v Karetním duelu (docs/sovicka/85-karetni-duel.md, oddíl 85.36).

Obrázky tvorů mají hlavu pokaždé jinde, takže stejný výřez pro všechny druhy posouval některé tvory z kroužku ke kraji. Skript
z obrázku a z vrstvy zavřených očí spočítá pro každý druh a fázi čtverec [x, y, strana] v obrázku 512×512, ve kterém
je tvor vodorovně uprostřed a oči jsou nad středem. Výsledek zapíše do duel-portrety.js.

  python3 scripts/duel-portrety.py              zapíše duel-portrety.js
  python3 scripts/duel-portrety.py --kontrola   nic nezapíše, skončí chybou, když soubor neodpovídá obrázkům
  python3 scripts/duel-portrety.py --arch=slozka  kontaktní archy portrétů ve zvětšení 2×
"""
import glob
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'icons', 'hnizdo')
OUT = os.path.join(ROOT, 'duel-portrety.js')
SIZE = 512

FILL = 0.80        # strana výřezu proti většímu rozměru tvora
SIDE = (250, 400)  # nejmenší a největší strana výřezu
TOP = 0.115        # místo nad hlavou
EYES = (0.35, 0.45)  # v jaké výšce výřezu smí být oči
LEAN = 0.20        # o kolik smí být oči vodorovně vedle středu
HEAD = 80          # poloměr kolem očí (v bodech obrázku), který se má do kroužku vejít celý
GROW = 1.15        # kolikrát se kvůli tomu smí výřez nejvýš zvětšit
# Ruční doladění po kontrole archů: druh nebo druh-fáze → (posun x, posun y, násobek strany)
FIX = {
    'varan-3': (0.09, 0.02, 0.84), 'varan-4': (0.10, 0.02, 0.82), 'varan-5': (0.10, 0.02, 0.8),
    'jesterka-3': (0.05, 0.01, 0.92), 'jesterka-4': (0.05, 0.01, 0.92), 'jesterka-5': (0.05, 0.01, 0.92)
}


def load(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.int16)


def eyes_of(path):
    """Střed očí: vrstva zavřených očí (-zavrene) je průhledná a má jen víčka, takže stačí její obrys."""
    ys, xs = np.nonzero(load(path)[:, :, 3] > 90)
    return ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2) if len(xs) else None


def place(alpha, eyes, side, box):
    """Střed výřezu dané strany: nahoře místo nad hlavou, vodorovně střed toho, co je z tvora v kroužku vidět."""
    ex, ey = eyes
    top, bottom = box
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    cx, cy = ex, ey
    for _ in range(14):
        near = alpha & (np.abs(xx - ex) < side * 0.24) & (yy < ey + side * 0.1)
        head = np.nonzero(near.any(axis=1))[0]
        crown = head.min() if len(head) else top
        y0 = min(max(crown - TOP * side, ey - EYES[1] * side), ey - EYES[0] * side)
        # Celý tvor se do kroužku vejde na výšku: dej ho doprostřed, ať nevisí nahoře
        if bottom - top < side * 0.8 and bottom < y0 + side * 0.9:
            y0 = min(y0, max(y0 - side * 0.03, (top + bottom) / 2 - side * 0.5))
        cy = y0 + side / 2
        cols = np.nonzero(alpha & ((xx - cx) ** 2 + (yy - cy) ** 2 < (side / 2) ** 2))[1]
        want = float((cols.mean() + (np.percentile(cols, 3) + np.percentile(cols, 97)) / 2) / 2)
        want = min(max(want, ex - LEAN * side), ex + LEAN * side)
        if abs(want - cx) < 0.5:
            break
        cx = (cx + want) / 2
    # Kolik z okolí očí kroužek ukousne (zobák, čelo, tykadla)
    around = alpha & ((xx - ex) ** 2 + (yy - ey) ** 2 < HEAD ** 2)
    lost = around & ((xx - cx) ** 2 + (yy - cy) ** 2 > (side * 0.47) ** 2)
    return cx, cy, lost.sum() / max(1, around.sum())


def window(job):
    species, phase = job
    base = load(f'{ART}/hnizdo-{species}-{phase}.webp')
    lids = f'{ART}/hnizdo-{species}-{phase}-zavrene.webp'
    alpha = base[:, :, 3] > 100
    ys, xs = np.nonzero(alpha)
    left, right, top, bottom = xs.min(), xs.max(), ys.min(), ys.max()
    eyes = eyes_of(lids) if os.path.exists(lids) else None
    if not eyes:
        eyes = ((left + right) / 2, top + (bottom - top) * 0.3)
    first = side = min(max(FILL * max(right - left, bottom - top), SIDE[0]), SIDE[1])
    dx, dy, zoom = FIX.get(f'{species}-{phase}', FIX.get(species, (0, 0, 1)))
    cx, cy, lost = place(alpha, eyes, side, (top, bottom))
    while lost > 0.004 and side < first * GROW:
        side *= 1.03
        cx, cy, lost = place(alpha, eyes, side, (top, bottom))
    side *= zoom
    return [round(cx - side / 2 + dx * side), round(cy - side / 2 + dy * side), round(side)]


def species_list():
    names = {re.match(r'hnizdo-(.+)-5\.webp$', os.path.basename(p)).group(1) for p in glob.glob(f'{ART}/hnizdo-*-5.webp')}
    return sorted(names)


def table():
    names = species_list()
    jobs = [(sp, ph) for sp in names for ph in range(1, 6) if os.path.exists(f'{ART}/hnizdo-{sp}-{ph}.webp')]
    with ProcessPoolExecutor(max_workers=2) as pool:
        done = dict(zip(jobs, pool.map(window, jobs, chunksize=10)))
    return {sp: [done.get((sp, ph)) for ph in range(1, 6)] for sp in names}


def text(data):
    rows = ',\n'.join(f"        {json.dumps(sp) if '-' in sp else sp}: {json.dumps(v, separators=(',', ':'))}" for sp, v in data.items())
    return f"""// Karetní duel: výřezy tvorů do kulatého portrétu hrdiny (docs/sovicka/85-karetni-duel.md, oddíl 85.36). Soubor píše
// scripts/duel-portrety.py z obrázků tvorů, ručně se neupravuje. Pro každý druh fáze 1 až 5: [x, y, strana] čtverce v obrázku 512×512.
(function (root, factory) {{
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelPortrety = api;
}})(typeof self !== 'undefined' ? self : this, () => {{
    'use strict';
    const SIZE = 512;
    const WINDOWS = {{
{rows}
    }};
    // Výřez pro viewBox, nebo prázdno u druhu, který v seznamu není (portrét pak ukáže celého tvora)
    const viewOf = (sp, phase) => {{ const list = WINDOWS[sp]; const w = list && (list[(phase || 5) - 1] || list[4]); return w ? `${{w[0]}} ${{w[1]}} ${{w[2]}} ${{w[2]}}` : ''; }};
    return {{ SIZE, WINDOWS, viewOf }};
}});
"""


def sheets(data, folder):
    os.makedirs(folder, exist_ok=True)
    cells = [(sp, ph, data[sp][ph - 1]) for ph in (5, 4, 3, 2, 1) for sp in data if data[sp][ph - 1]]
    cell, cols, per = 150, 10, 80
    frame = Image.open(f'{ROOT}/icons/duel/ram-hrac.webp').convert('RGBA')
    for n in range(0, len(cells), per):
        part = cells[n:n + per]
        sheet = Image.new('RGB', (cols * cell, ((len(part) + cols - 1) // cols) * (cell + 14)), '#2f5d6e')
        draw = ImageDraw.Draw(sheet)
        for i, (sp, ph, (x, y, s)) in enumerate(part):
            cut = Image.new('RGBA', (s, s), '#a9cf8f')
            art = Image.open(f'{ART}/hnizdo-{sp}-{ph}.webp').convert('RGBA')
            cut.alpha_composite(art.crop((x, y, x + s, y + s)))
            r = 112
            cut = cut.resize((r, r), Image.LANCZOS)
            mask = Image.new('L', (r * 4, r * 4), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, r * 4, r * 4), fill=255)
            ox, oy = (i % cols) * cell, (i // cols) * (cell + 14)
            sheet.paste(cut, (ox + (cell - r) // 2, oy + 16), mask.resize((r, r), Image.LANCZOS))
            fw = round(r / 0.46)
            fr = frame.resize((fw, round(fw * frame.height / frame.width)), Image.LANCZOS).crop((0, 0, fw, fw))
            fx = (fw - cell) // 2
            fr = fr.crop((fx, 0, fx + cell, fr.height))
            sheet.paste(fr, (ox, oy + 16 + r // 2 - round(fw * frame.height / frame.width / 2)), fr)
            draw.text((ox + 4, oy + cell + 1), f'{sp} {ph}', fill='white')
        sheet.save(f'{folder}/portrety-{n // per + 1}.png')
    print(f'{len(cells)} portrétů v {folder}')


def main():
    args = sys.argv[1:]
    data = table()
    arch = next((a.split('=', 1)[1] for a in args if a.startswith('--arch=')), '')
    if arch:
        sheets(data, arch)
        return
    if '--kontrola' in args:
        same = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == text(data)
        print('Portréty odpovídají obrázkům.' if same else 'duel-portrety.js neodpovídá obrázkům, spusť python3 scripts/duel-portrety.py.')
        sys.exit(0 if same else 1)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text(data))
    print(f'{len(data)} druhů zapsáno do duel-portrety.js')


if __name__ == '__main__':
    main()
