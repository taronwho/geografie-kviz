# Kontrolní archy z hotových souborů aplikace (sova ve výšce 480 bodů = přes trojnásobek velikosti v okně):
#   python3 archy.py predmety <složka>    všechny (nebo dál vyjmenované) doplňky, původní a tři barvy, střídavě bílé a tmavé pozadí
#   python3 archy.py vek <složka>         pět věků Mudrlanta v různých oblecích s doplňky
#   python3 archy.py ruce <složka>        všechny předměty do ruky u šedé a bílé podoby
#   python3 archy.py kombinace <složka>   kombinace čtyř doplňků
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ICONS = os.path.join(ROOT, 'icons')
META = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'meta.json')))
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
SCALE = 387 / 804 * 1.56
SIZE = (round(804 * SCALE), round(886 * SCALE))
BILA, TMAVA = (255, 255, 255), (30, 41, 59)
ORDER = ['neck', 'face', 'head', 'hand']


def layer(name):
    im = Image.open(os.path.join(ICONS, 'doplnky', name + '.webp')).convert('RGBa')
    return im.resize(SIZE, Image.LANCZOS).convert('RGBA')


def sova(acc, bg, robe='', age=1, barvy=None):
    """acc: seznam (id, barva nebo '')"""
    acc = sorted(acc, key=lambda e: ORDER.index(META[e[0]]['slot']))
    mono = all(META[i]['mono'] for i, _ in acc)
    hat, hand = any(META[i]['hat'] for i, _ in acc), any(META[i]['hand'] for i, _ in acc)
    c = Image.new('RGBA', SIZE, bg + (255,))
    for i, _ in acc: c.alpha_composite(layer(i + '-lem'))
    logo = Image.open(os.path.join(ICONS, f"logo{f'-vek{age}' if age > 1 else ''}{'' if mono else '-bez-monoklu'}{f'-{robe}' if robe else ''}.webp")).convert('RGBA')
    if hat or hand:
        m = Image.open(os.path.join(ICONS, 'logo-maska' + ('-oba' if hat and hand else '-ruka' if hand else '') + '.webp')).getchannel('A')
        a = np.asarray(logo.getchannel('A')).astype(np.float32) * np.asarray(m) / 255
        logo.putalpha(Image.fromarray(a.round().astype(np.uint8)))
    c.alpha_composite(logo, (round(.34 * 387), round(.26 * 480)))
    for i, k in acc:
        c.alpha_composite(layer(i + (f'-{k}' if k else '')))
        if i == 'vlajka': c.alpha_composite(layer('vlajka-zaklad'))
        # Šedá a bílá podoba: předmět s vlastní rukou má navrch peří ruky v barvě sovy (ruce.py, look-owl.js)
        if age > 3 and os.path.exists(os.path.join(ICONS, 'doplnky', f'{i}-ruka-vek{age}.webp')): c.alpha_composite(layer(f'{i}-ruka-vek{age}'))
    return c.convert('RGB')


def arch(cells, cols, path, w, h):
    S = Image.new('RGB', (cols * w, -(-len(cells) // cols) * (h + 24)), (95, 95, 95))
    d = ImageDraw.Draw(S)
    for n, (text, im) in enumerate(cells):
        x, y = n % cols * w, n // cols * (h + 24)
        S.paste(im, (x, y + 24)); d.text((x + 4, y + 3), text, font=FONT, fill=(255, 255, 0))
    S.save(path); print(path, S.size)


KONTRAST = {'neck': ['modra', 'zelena', 'cerna'], 'head': ['zluta', 'modra', 'ruzova'], 'face': ['zluta', 'cerna', 'modra'], 'hand': ['ruzova', 'modra', 'zelena']}


def predmety(out):
    ids = sorted(META, key=lambda i: (['head', 'face', 'neck', 'hand'].index(META[i]['slot']), i)); cells = []
    ids = [i for i in ids if not sys.argv[3:] or i in sys.argv[3:]]
    for i in ids:
        box = Image.open(os.path.join(ICONS, 'doplnky', i + '-lem.webp')).convert('RGBA').getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
        cx, cy = (box[0] + box[2]) / 2 * SCALE, (box[1] + box[3]) / 2 * SCALE; r = max(box[2] - box[0], box[3] - box[1]) * SCALE / 2 + 24; r = max(r, 150)
        x, y = min(max(cx, r), max(SIZE[0] - r, r)), min(max(cy, r), max(SIZE[1] - r, r)); vyrez = tuple(round(v) for v in (x - r, y - r, x + r, y + r))
        ks = [''] + (KONTRAST[META[i]['slot']] if not META[i]['no'] else [''] )
        for n in range(4):
            if n >= len(ks): cells.append(('', Image.new('RGB', (330, 330), (95, 95, 95)))); continue
            k = ks[n]; cells.append((f'{i}' if not n else k or 'tmavé pozadí', sova([(i, k)], TMAVA if n % 2 else BILA, robe=['', 'modra', 'zelena', 'bila'][n]).crop(vyrez).resize((330, 330), Image.LANCZOS)))
    for n in range(0, len(cells), 48): arch(cells[n:n + 48], 8, os.path.join(out, f'predmety-{n // 48 + 1}.png'), 330, 330)


KOMBINACE = [
    'cestovatelsky-klobouk:zelena sala:modra lupa:cervena slunecni-bryle:', 'helma: krystal:modra blesk:modra hvezdne-bryle:ruzova', 'cylindr: motylek:cervena mec:zelena knir:',
    'namornicka-cepice: praporky: vlajka: letecke-bryle:', 'piratsky-klobouk: paska: medaile: mec:', 'kouzelnicky-klobouk: plast: hulka: pulmesicove-bryle:',
    'prilba:oranzova metr: klic: lab-bryle:', 'koruna: plast:cervena pohar: maska:', 'dyne: sala-zimni: lampion: karneval:', 'cepice-zimni: sala-zimni:zelena hrnek: bryle:',
    'kucharska-cepice: kucharsky-satek: panev: dali-knir:', 'slamak: vencek: zmrzlina: slunecni-bryle:zluta', 'baret:cervena krejzlik: paleta: dali-knir:cervena', 'knihy: svitek: bryle:zelena sala:fialova',
    'sluchatka: kytara: mikrofon: 3d-bryle:', 'celovka: kompas: pochoden: snorchl:', 'svatozar: konvalinky: srdickove-bryle: vencek:ruzova', 'hnizdo: dalekohled: sitka:zelena knir:cervena',
    'vybuch: stetoskop: banka: lab-bryle:cervena', 'vrtulka: zlaty-retez: popcorn: 3d-bryle:', 'jablko: ozubene-kolo: magnet: bryle:', 'dvourohy-klobouk:modra krejzlik: brk: paska:cervena',
    'celenka: pistalka: destnik: slunecni-bryle:', 'jarni-venecek: zlate-rouno: tuzka: srdickove-bryle:', 'tesarska-tuzka: filmovy-pas: plany: hvezdne-bryle:', 'kvetina: sala:zluta kladivko: maska:cervena',
    'vavrin: medaile:modra globus: bryle:fialova', 'koruna:modra sala:cervena hrnek:zluta slunecni-bryle:cerna']
ROBES = ['', 'modra', 'zelena', 'cerna', 'bila', 'fialova', 'ruzova', 'zlata']


def kombinace(out):
    cells = []
    for n, line in enumerate(KOMBINACE):
        acc = [e.split(':') for e in line.split()]; acc = [e for e in acc if e[0] in META]
        cells.append((f'{n + 1}: ' + ' '.join(i for i, _ in acc)[:44], sova(acc, TMAVA if n % 2 else BILA, ROBES[n % 8], n % 5 + 1).resize((480, 529), Image.LANCZOS)))
    for n in range(0, len(cells), 10): arch(cells[n:n + 10], 5, os.path.join(out, f'kombinace-{n // 10 + 1}.png'), 480, 529)


def vek(out):
    cells = []; sady = ['', 'cestovatelsky-klobouk: sala:modra lupa:', 'koruna: bryle: mec: krystal:']
    for n, line in enumerate(sady):
        for a in range(1, 6):
            acc = [e.split(':') for e in line.split()]; cells.append((f'věk {a}', sova(acc, TMAVA if (n + a) % 2 else BILA, ['', 'zelena', 'bila'][n], a).resize((480, 529), Image.LANCZOS)))
    arch(cells, 5, os.path.join(out, 'vek.png'), 480, 529)


def ruce(out):
    cells = []
    for i in [i for i in META if META[i]['slot'] == 'hand']:
        for a in (4, 5): cells.append((f'{i} {a}', sova([(i, '')], TMAVA if a == 5 else BILA, 'zelena' if a == 4 else '', a).crop((0, SIZE[1] - 460, 400, SIZE[1])).resize((330, 380), Image.LANCZOS)))
    for n in range(0, len(cells), 18): arch(cells[n:n + 18], 6, os.path.join(out, f'ruce-{n // 18 + 1}.png'), 330, 380)


{'ruce': ruce, 'predmety': predmety, 'kombinace': kombinace, 'vek': vek}[sys.argv[1]](sys.argv[2])
