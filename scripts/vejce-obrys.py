# Změřené obrysy vajec a vrstev prasklin pro praskání a líhnutí v Hnízdě (nest-lihnuti-ui.js, docs/sovicka/76-praskani-a-lihnuti.md).
# Obrys vejce = obdélník kolem masky scény icons/hnizdo/vejce-<vejce>-scena.webp (průhlednost nad polovinu), v pixelech rámu 512 × 512:
# [x0, y0, x1, y1], x1 a y1 za posledním pixelem. Praskliny = obdélník kolem viditelné části vrstvy vejce-praskliny-<n>-vrstva.webp
# (průhlednost nad 10 %), nakreslené na oválném vejci (ovalne-hladke). Hra podle nich vrstvu prasklin a obecné skořápky natáhne
# na obrys každého vejce a ořízne maskou vejce, takže nic nepřesáhne.
# Spuštění: python3 scripts/vejce-obrys.py          vypíše a zapíše data mezi značky OBRYS v nest-lihnuti-ui.js
#           python3 scripts/vejce-obrys.py --check  jen porovná, nic nezapíše (chyba, když data neodpovídají obrázkům)
import glob, os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'icons', 'hnizdo')
JS = os.path.join(ROOT, 'nest-lihnuti-ui.js')


def box(path, level):
    a = np.asarray(Image.open(path).convert('RGBA'))[..., 3]
    assert a.shape == (512, 512), path
    ys, xs = np.nonzero(a > level)
    return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]


def measure():
    eggs = {}
    for path in sorted(glob.glob(os.path.join(ART, 'vejce-*-scena.webp'))):
        name = os.path.basename(path)[len('vejce-'):-len('-scena.webp')]
        if name.startswith('praskliny-'): continue
        eggs[name] = box(path, 127)
    cracks = [box(os.path.join(ART, f'vejce-praskliny-{n}-vrstva.webp'), 25) for n in (1, 2, 3)]
    return eggs, cracks


def block(eggs, cracks):
    rows = [f"        '{name}': [{', '.join(map(str, b))}]," for name, b in eggs.items()]
    rows[-1] = rows[-1].rstrip(',')
    return '\n'.join([
        '    // OBRYS-START (scripts/vejce-obrys.py, neupravovat ručně)',
        '    const OBRYS = {', *rows, '    };',
        f"    const PRASKLINY = [{', '.join('[' + ', '.join(map(str, b)) + ']' for b in cracks)}];",
        '    // OBRYS-KONEC'])


def main():
    eggs, cracks = measure()
    text = open(JS, encoding='utf-8').read()
    pattern = re.compile(r'    // OBRYS-START.*?    // OBRYS-KONEC', re.S)
    assert pattern.search(text), 'v nest-lihnuti-ui.js chybí značky OBRYS-START a OBRYS-KONEC'
    new = pattern.sub(lambda m: block(eggs, cracks), text)
    print(f'{len(eggs)} vajec, praskliny {cracks}')
    if '--check' in sys.argv:
        if new != text: sys.exit('data obrysů v nest-lihnuti-ui.js neodpovídají obrázkům: spusť python3 scripts/vejce-obrys.py')
        print('data sedí')
        return
    if new != text:
        open(JS, 'w', encoding='utf-8').write(new)
        print('zapsáno do nest-lihnuti-ui.js')
    else: print('beze změny')


if __name__ == '__main__':
    main()
