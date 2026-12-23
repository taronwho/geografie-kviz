# Karetní duel – výrazy soupeřů a rozhodčího (docs/obrazky/95-karetni-duel.md, oddíl Výrazy soupeřů): zdroje z generátoru
# branding/duel/vyraz-<id>-<zavrene|smutne>.jpg → průhledné vrstvy icons/duel/vyraz-<id>-<výraz>.webp přesně v rozměru a poloze
# základního obrázku (icons/duel/souper-*.webp, icons/avatars/r*.webp, icons/duel/mudrlant-rozhodci.webp). Hra je položí přes něj.
# Generátor upravuje základní zdroj a celý obrázek při tom překreslí (jiný šum, drobné posuny čar), proto se z něj bere jen to, co se
# opravdu změnilo, a jen v rámečku očí, obočí a pusy (FACES):
# 1. maska = rozdíl proti základnímu zdroji nad prahem, bez drobků, s vyplněnými dírami (celé oko), o kousek zvětšená a s měkkým krajem,
# 2. barva výrazu se srovná se základem podle nezměněného okolí masky, takže na měkkém kraji není šev,
# 3. vrstva projde stejným výřezem, zmenšením a usazením jako základní obrázek (duel-art.py, avatar-icons.py) a nikde nepřesáhne jeho tvar.
# Spuštění: python3 scripts/duel-vyrazy.py [id …]   (Pillow, numpy, opencv; výsledek je pokaždé stejný)
#           python3 scripts/duel-vyrazy.py --kontrola   jen kontrola hotových vrstev (rozměr, poloha, okraj samolepky beze změny)
#           python3 scripts/duel-vyrazy.py --arch soubor.png [id …]   kontaktní arch ve 2× na světlém a tmavém pozadí a kroužky 90 px
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'duel')
OUT = os.path.join(ROOT, 'icons', 'duel')
KINDS = ('zavrene', 'smutne')

# id soupeře → základní zdroj, základní obrázek hry, usazení (box = čtverec s okrajem, h = výška, avatar = scripts/avatar-icons.py)
BASE = {
    'oriska': ('duel/souper-veverka.jpg', 'duel/souper-veverka', 'box'),
    'usacek': ('duel/souper-zajic.jpg', 'duel/souper-zajic', 'box'),
    'lstivka': ('duel/souper-liska.jpg', 'duel/souper-liska', 'box'),
    'brumla': ('duel/souper-jezevec.jpg', 'duel/souper-jezevec', 'box'),
    'bystrozor': ('duel/souper-rys.jpg', 'duel/souper-rys', 'box'),
    'mrakota': ('duel/souper-krkavec.jpg', 'duel/souper-krkavec', 'box'),
    'mudrlatko': ('ikony/avatar-bot-sova1.png', 'avatars/rmudra', 'avatar'),
    'mudrlant': ('ikony/avatar-bot-sova2.png', 'avatars/rmudrl', 'avatar'),
    'super': ('ikony/avatar-bot-sova3.png', 'avatars/rsuper', 'avatar'),
    'rozhodci': ('duel/mudrlant-rozhodci.jpg', 'duel/mudrlant-rozhodci', 'h'),
}
# Rámeček změn v pixelech zdroje výrazu (1024 × 1024, rozhodčí 896 × 1200): zavřené jen oči, smutné i obočí a pusa.
# Výraz jde složit i z částí [(přípona zdroje, tvar), …]: '-2' = druhý pokus. Tvar je rámeček, nebo mnohoúhelník, za který maska
# nesmí (jezevec: vlastní obočí zůstane, zavře se jen oko pod ním).
FACES = {
    'oriska': {'zavrene': (420, 360, 680, 495), 'smutne': (420, 345, 663, 605)},
    'usacek': {'zavrene': (370, 370, 670, 535), 'smutne': (370, 360, 670, 612)},
    'lstivka': {'zavrene': (360, 290, 655, 455), 'smutne': (360, 285, 655, 580)},
    'brumla': {'zavrene': [('-2', [(350, 370), (359, 367), (368, 365), (385, 371), (409, 372), (409, 395), (347, 395)]),
                           ('-2', [(496, 379), (512, 375), (526, 366), (535, 360), (557, 357), (582, 369), (584, 416), (496, 416)])],
               'smutne': (335, 275, 610, 565)},
    'bystrozor': {'zavrene': (380, 325, 690, 480), 'smutne': (380, 320, 695, 610)},
    'mrakota': {'zavrene': (335, 330, 570, 440), 'smutne': (335, 300, 570, 520)},
    'mudrlatko': {'zavrene': (255, 385, 770, 610), 'smutne': (255, 385, 770, 610)},
    'mudrlant': {'zavrene': (280, 365, 735, 555), 'smutne': [('-2', (275, 360, 735, 555)), ('', (400, 555, 620, 625))]},
    'super': {'zavrene': (350, 345, 690, 480), 'smutne': [('-2', (350, 335, 690, 560))]},
    'rozhodci': {'zavrene': [('-2', (350, 395, 460, 474)), ('-2', (478, 385, 590, 500))], 'smutne': (330, 350, 600, 535)},
}
THRESHOLD, PEAK, SPECK = 16, 40, 60  # práh rozdílu (0–255), nejslabší uznaná změna a nejmenší plocha v px zdroje
GROW, FEATHER = 7, 2.6               # zvětšení masky a měkký kraj v px zdroje


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def ellipse(n):
    import cv2
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1))


def base_source(who):
    return Image.open(os.path.join(ROOT, 'branding', BASE[who][0])).convert('RGB')


def layer_source(who, kind):
    # Výraz srovnaný barvou se základem a jeho maska, obojí v pixelech zdroje výrazu (části se nepřekrývají)
    parts = FACES[who][kind]
    done = [part_source(who, kind, *part) for part in (parts if isinstance(parts, list) else [('', parts)])]
    face, mask = done[0]
    for more, cover in done[1:]:
        face = np.where((cover > mask)[..., None], more, face)
        mask = np.maximum(mask, cover)
    return Image.fromarray(face), Image.fromarray(mask)


def part_source(who, kind, suffix, shape):
    import cv2
    face = Image.open(os.path.join(SRC, f'vyraz-{who}-{kind}{suffix}.jpg')).convert('RGB')
    base = np.asarray(base_source(who).resize(face.size, Image.LANCZOS)).astype(np.float32)
    a = np.asarray(face).astype(np.float32)
    H, W, _ = a.shape
    frame = np.zeros((H, W), np.uint8)
    strict = isinstance(shape, list)
    if strict: cv2.fillPoly(frame, [np.array(shape, np.int32)], 1)
    else: frame[shape[1]:shape[3], shape[0]:shape[2]] = 1
    diff = cv2.GaussianBlur(np.abs(a - base).max(axis=2), (0, 0), 1.6)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(((diff > THRESHOLD) & (frame > 0)).astype(np.uint8), connectivity=8)
    core = np.zeros((H, W), np.uint8)
    for i in range(1, n):
        part = lab == i
        if stats[i, cv2.CC_STAT_AREA] >= SPECK and diff[part].max() >= PEAK: core[part] = 255
    core = cv2.morphologyEx(core, cv2.MORPH_CLOSE, ellipse(8))
    holes = core.copy()
    cv2.floodFill(holes, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 255)
    core = core | (255 - holes)
    grown = cv2.dilate(core, ellipse(GROW))
    # Barva: nízkofrekvenční rozdíl nezměněného okolí (generátor posouvá barvu o jednotky), dovnitř masky se doplní plynule
    calm = ((diff < 9) & (cv2.dilate(core, ellipse(3)) == 0)).astype(np.float32)
    weight = cv2.GaussianBlur(calm, (0, 0), 14) + 1e-4
    shift = np.dstack([cv2.GaussianBlur((base[..., c] - a[..., c]) * calm, (0, 0), 14) / weight for c in range(3)])
    a = np.clip(a + np.clip(shift, -12, 12), 0, 255)
    if strict: grown = grown * frame
    mask = cv2.GaussianBlur(grown.astype(np.float32), (0, 0), 1.2 if strict else FEATHER)
    return a.round().astype(np.uint8), mask.round().clip(0, 255).astype(np.uint8)


def placer(who):
    # Stejný výřez, zmenšení a usazení jako základní obrázek hry: vrátí funkci (obrázek ve zdroji) → obrázek v rozměru hry
    topic = load('topic_icons', 'topic-icons.py')
    file, _, mode = BASE[who]
    path = os.path.join(ROOT, 'branding', file)
    if mode == 'avatar':
        avatars = load('avatar_icons', 'avatar-icons.py')
        topic = avatars.topic_icons
        name = os.path.splitext(os.path.basename(file))[0]
        if name.replace('avatar-', '') in avatars.STICKER_SRC: topic.STICKER.add(name)
        full = topic.cut(path, name, crop=False)
        size, inner, last = avatars.WORK, avatars.WORK - avatars.WORK // 24, avatars.SIZE
    else:
        full = topic.cut(path, os.path.splitext(os.path.basename(file))[0], crop=False)
        size, inner, last = (320, 320 - 2 * 5, None) if mode == 'box' else (480, None, None)
    box = full.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()

    def place(im):
        im = (im if im.size == full.size else im.resize(full.size, Image.LANCZOS)).crop(box)
        if mode == 'h': return im.resize((round(im.width * size / im.height), size), Image.LANCZOS)
        scale = inner / max(im.size)
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
        canvas = Image.new(im.mode, (size, size), 0)
        canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
        return canvas.resize((last, last), Image.LANCZOS) if last else canvas
    return place


def game(who):
    return Image.open(os.path.join(ROOT, 'icons', f'{BASE[who][1]}.webp')).convert('RGBA')


def build(who):
    place = placer(who)
    base = game(who)
    solid = np.asarray(base)[..., 3]
    # Kontrola usazení: základní zdroj stejnou cestou musí dát obrázek hry. Barvy se liší jen kompresí, proto rozhoduje, že posun
    # o jediný pixel kterýmkoli směrem je jasně horší
    again = np.asarray(place(base_source(who))).astype(int)
    if again.shape[:2] != solid.shape: raise SystemExit(f'{who}: rozměr {again.shape[:2]} místo {solid.shape}')
    inside = solid > 250
    def error(dy, dx): return np.abs(np.roll(again, (dy, dx), (0, 1)) - np.asarray(base)[..., :3].astype(int))[inside].mean()
    here, near = error(0, 0), min(error(1, 0), error(-1, 0), error(0, 1), error(0, -1))
    if here > 0.65 * near: raise SystemExit(f'{who}: usazení nesedí na základní obrázek (rozdíl {here:.1f}, posun o pixel {near:.1f})')
    for kind in KINDS:
        face, mask = layer_source(who, kind)
        alpha = np.minimum(np.asarray(place(mask)), solid)
        alpha = np.where(alpha < 3, 0, alpha).astype(np.uint8)
        im = Image.fromarray(np.dstack([np.asarray(place(face)), alpha]), 'RGBA')
        path = os.path.join(OUT, f'vyraz-{who}-{kind}.webp')
        im.save(path, 'WEBP', quality=90, method=6, alpha_quality=100)
        print(f'{who} {kind}: {im.size[0]} × {im.size[1]}, vrstva {im.getchannel("A").getbbox()}, {os.path.getsize(path) / 1024:.1f} kB, usazení {here:.1f} (o pixel vedle {near:.1f})')


def check():
    # Hotové vrstvy: rozměr základu, okraj samolepky beze změny, opravdu mění obličej a na měkkém kraji navazují na základ
    import cv2
    bad = []
    for who in BASE:
        base = game(who)
        solid = np.asarray(base)[..., 3]
        for kind in KINDS:
            name = f'vyraz-{who}-{kind}'
            im = Image.open(os.path.join(OUT, f'{name}.webp')).convert('RGBA')
            if im.size != base.size: bad.append(f'{name}: rozměr {im.size} místo {base.size}'); continue
            a = np.asarray(im).astype(int)
            alpha = a[..., 3]
            if (alpha > solid).any(): bad.append(f'{name}: přesahuje základní obrázek')
            # Viditelná změna (rozdíl krát krytí) nesmí zasáhnout krémový okraj samolepky a její obrys: 2 % šířky od průhledna
            seen = np.abs(a[..., :3] - np.asarray(base)[..., :3].astype(int)).max(axis=2) * alpha / 255
            edge = cv2.distanceTransform(np.pad((solid > 128).astype(np.uint8), 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
            near = seen[(solid > 128) & (edge < base.width * 0.02)].max()
            if near > 8: bad.append(f'{name}: u okraje samolepky mění obrázek o {near:.0f}')
            share = (alpha > 128).mean()
            if not 0.005 < share < 0.2: bad.append(f'{name}: podíl plochy {share:.3f}')
            soft = (alpha > 25) & (alpha < 200)
            step = np.abs(a[..., :3] - np.asarray(base)[..., :3].astype(int)).max(axis=2)[soft]
            cut = isinstance(FACES[who][kind], list) and any(isinstance(shape, list) for _, shape in FACES[who][kind])  # hrana vedená po obočí
            if np.percentile(step, 90) > (75 if cut else 40): bad.append(f'{name}: měkký kraj se od základu liší o {np.percentile(step, 90):.0f}')
    print('\n'.join(bad) if bad else f'výrazy duelu v pořádku: {len(BASE) * len(KINDS)} vrstev')
    return bad


def sheet(path, wanted):
    # Základ, zavřené, smutné ve 2× na světlém a tmavém pozadí a v kroužku 90 px (kroužek ve 2× kvůli displejům telefonu)
    cell, rows = 640, []
    for who in wanted:
        base = game(who)
        looks = [base] + [Image.alpha_composite(base, Image.open(os.path.join(OUT, f'vyraz-{who}-{k}.webp')).convert('RGBA')) for k in KINDS]
        row = Image.new('RGB', (cell * 6, cell + 200), '#888888')
        for i, bg in enumerate(('#f4ecd8', '#1f2326')):
            for j, im in enumerate(looks):
                tile = Image.new('RGB', (cell, cell), bg)
                k = min(2, cell / max(im.size)) if max(im.size) > 200 else 3
                big = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
                tile.paste(big, ((cell - big.width) // 2, (cell - big.height) // 2), big)
                row.paste(tile, ((i * 3 + j) * cell, 0))
                ring = Image.new('RGBA', (180, 180), '#8fae7a')
                s = 180 / max(im.size)
                small = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
                ring.alpha_composite(small, ((180 - small.width) // 2, (180 - small.height) // 2))
                hole = Image.new('L', (180, 180), 0); ImageDraw.Draw(hole).ellipse((0, 0, 179, 179), fill=255)
                under = Image.new('RGB', (cell, 200), bg); under.paste(ring, ((cell - 180) // 2, 10), hole)
                row.paste(under, ((i * 3 + j) * cell, cell))
        rows.append(row)
    out = Image.new('RGB', (rows[0].width, sum(r.height for r in rows)))
    y = 0
    for r in rows: out.paste(r, (0, y)); y += r.height
    out.save(path)


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--kontrola' in args: sys.exit(1 if check() else 0)
    if '--arch' in args:
        i = args.index('--arch')
        sheet(args[i + 1], [a for a in args[:i] + args[i + 2:]] or list(BASE))
        sys.exit(0)
    for who in args or list(BASE): build(who)
    sys.exit(1 if check() else 0)
