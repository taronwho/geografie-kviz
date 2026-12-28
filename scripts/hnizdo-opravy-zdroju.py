# Drobné opravy zdrojových obrázků tvorů Hnízda před převodem (scripts/hnizdo-art.py, funkce src). Zdroje v branding/ se nemění,
# opravená kopie jde jen do dočasné složky. Nic se negeneruje: oprava bere kresbu ze sousedního snímku téže fáze, který sedí na bod
# přesně (tělo a snímek křídel), nebo ji dopočítá z okolí.
#
# Yatagarasu (27. 12. 2026, docs/obrazky/125): třetí noha je do těla vlepená a zbyly po ní zubaté okraje kalhotek a krémové klíny
# pod břichem. Snímek křídel má nohy na stejném místě dokreslené čistě, proto se vezmou z něj. Snímek křídel dospělého vznikl
# hrubým rozmazáním zlatých žil vzoru Zlaté spáry (šmouhy na ocase, křídle a zobáku), proto se skládá znovu ze snímku vzoru.
#
# Kroky (souřadnice ve zdroji 1024 × 1024, jméno s + na začátku je jiný zdroj už po své opravě):
#   zaklad: celý obrázek z jiného zdroje        vlozit: mnohoúhelník z jiného zdroje, měkký okraj (px)
#   zlato: zlaté žíly pryč (dopočet z okolí), mnohoúhelník a výjimky        drapy: zlaté drápy vzoru nahradí drápy z jiného zdroje
#   telo: kresba uvnitř obrysu jiného zdroje (zobák před křídlem)           klon: plocha překrytá kresbou o (dx, dy) vedle
#   barva: mnohoúhelník jednou barvou            lem: tenká tmavá čára uvnitř krémového okraje           tecky: krémové tečky ve švu
import numpy as np
import cv2

_NOHY = {
    2: [(455, 762), (480, 742), (560, 752), (650, 738), (668, 752), (690, 800), (740, 860), (740, 900), (380, 900), (380, 830), (440, 800)],
    3: [(395, 715), (470, 705), (540, 712), (600, 690), (632, 672), (650, 690), (620, 740), (700, 800), (730, 850), (720, 900), (390, 900), (390, 830), (430, 780), (395, 735)],
    4: [(392, 712), (470, 705), (540, 708), (600, 690), (640, 672), (655, 690), (625, 745), (700, 800), (730, 850), (720, 905), (380, 905), (380, 830), (430, 780), (392, 735)],
    5: [(350, 727), (372, 706), (428, 692), (470, 705), (560, 690), (598, 662), (640, 655), (665, 690), (650, 740), (715, 800), (715, 880), (375, 880), (375, 790), (400, 770), (352, 745)],
}
_RAMENO = [(560, 368), (600, 366), (632, 392), (636, 440), (630, 495), (612, 520), (590, 505), (606, 480), (612, 440), (600, 410), (570, 398)]   # přední okraj složeného křídla
_KLIN = [(601, 689), (604, 679), (612, 671), (614, 676), (610, 684), (606, 690)]

_SKVIRA = {2: [('barva', [(464, 784), (473, 784), (486, 811), (477, 814)], (249, 242, 224))],
           3: [('barva', [(475, 760), (484, 760), (504, 806), (495, 809)], (253, 236, 217))]}

OPRAVY = {
    **{f'hnizdo-yatagarasu-{f}': [('vlozit', f'+hnizdo-yatagarasu-{f}-kridla', _NOHY[f], 2), ('tecky', (380, 680, 720, 860))] for f in (2, 3, 4)},
    # (tmavá škvíra uprostřed krémové mezery mezi nohama fází 2 a 3 zmizí)
    **{f'hnizdo-yatagarasu-{f}-kridla': [('tecky', (380, 680, 720, 860))] + _SKVIRA.get(f, []) for f in (2, 3, 4)},
    'hnizdo-yatagarasu-5': [('vlozit', '+hnizdo-yatagarasu-5-kridla', _NOHY[5], 2), ('lem', (90, 640, 372, 880)), ('tecky', (330, 690, 440, 745)), ('tecky', (440, 780, 540, 845))],
    'hnizdo-yatagarasu-5-kridla': [
        ('zaklad', 'barvy/hnizdo-yatagarasu-5-kridla-kintsugi'),
        ('drapy', 'hnizdo-yatagarasu-5', (380, 780, 710, 870)),
        ('telo', 'hnizdo-yatagarasu-5', (690, 215, 890, 300)),
        ('vlozit', 'hnizdo-yatagarasu-5', [(642, 372), (700, 345), (752, 372), (762, 440), (745, 510), (715, 548), (660, 545), (640, 470)], 9),
        ('zlato', [(60, 60), (520, 60), (560, 330), (640, 350), (642, 372), (640, 470), (660, 545), (715, 548), (760, 480), (1000, 160), (1000, 900), (60, 900)],
         [[(100, 700), (190, 760), (240, 790), (130, 880)], [(380, 780), (710, 780), (710, 870), (380, 870)]],
         [(530, 345), (640, 350), (642, 372), (640, 470), (660, 545), (715, 548), (740, 520), (690, 640), (600, 690), (480, 705), (395, 690), (350, 690), (300, 790), (235, 815), (240, 750), (360, 640), (400, 540), (520, 400)]),
        ('klon', _RAMENO, (0, -135)),
        ('barva', _KLIN, (40, 20, 32)),
        ('lem', (90, 640, 372, 880)),
    ],
    'barvy/hnizdo-yatagarasu-5-kintsugi': [('vlozit', '+barvy/hnizdo-yatagarasu-5-kridla-kintsugi', _NOHY[5], 2), ('lem', (90, 640, 372, 880)), ('tecky', (330, 690, 440, 745)), ('tecky', (440, 780, 540, 845))],
    'barvy/hnizdo-yatagarasu-5-kridla-kintsugi': [('barva', _KLIN, (40, 20, 32)), ('lem', (90, 640, 372, 880))],
}

# Zdroje výrazů mají stejné tělo jako základ, dostanou i stejnou opravu (jinak by se rozdíl vzal jako změna očí)
for _name, _ops in [(n, ops) for n, ops in OPRAVY.items() if 'kridla' not in n]:
    for _e in ('zavrene', 'stastne', 'smutne', 'velke'):
        _head, _dash, _vzor = _name.partition('-kintsugi')
        OPRAVY[f'{_head}-{_e}{_dash}'] = _ops


def poly_mask(shape, pts, soft=0.0):
    big = np.zeros((shape[0] * 4, shape[1] * 4), np.uint8)
    cv2.fillPoly(big, [np.round(np.array(pts, np.float32) * 4 + 1.5).astype(np.int32)], 255)
    m = cv2.resize(big, shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), soft) if soft else m


def gold(a, weak=False):
    """Zlaté žíly vzoru: žlutooranžový odstín, ne krémový okraj ani červené špičky per."""
    hsv = cv2.cvtColor((a / 255).astype(np.float32), cv2.COLOR_RGB2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    if weak: return (a[..., 0] - a[..., 2] > 14) & (h > 10) & (h < 70) & (v > 0.17) & (a.min(axis=2) < 170)
    return (h > 17) & (h < 62) & (s > 0.28) & (v > 0.24) & (a.min(axis=2) < 165)


def step(a, op, load):
    kind, args = op[0], op[1:]
    if kind == 'zaklad': return load(args[0]).copy()
    if kind == 'vlozit':
        m = poly_mask(a.shape, args[1], args[2])[..., None]
        return a * (1 - m) + load(args[0]) * m
    if kind == 'barva':
        m = poly_mask(a.shape, args[0], 0.8)[..., None]
        return a * (1 - m) + np.array(args[1], np.float32) * m
    if kind in ('drapy', 'telo', 'lem', 'tecky'):
        x0, y0, x1, y1 = args[-1]
        part, zone = a[y0:y1, x0:x1], (slice(y0, y1), slice(x0, x1))
        out = a.copy()
    if kind == 'drapy':
        other = load(args[0])[zone]
        cream = (part.min(axis=2) > 150) & (part[..., 0] - part[..., 2] < 60)
        cream = cv2.morphologyEx(cream.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
        hit = (part[..., 0] - part[..., 2] > 12) & (part[..., 0] > 60) & (cv2.dilate(cream, np.ones((5, 5), np.uint8)) == 0)
        m = cv2.GaussianBlur(cv2.dilate(hit.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1)[..., None]
        out[zone] = part * (1 - m) + other * m
        return out
    if kind == 'telo':
        other = load(args[0])[zone]
        light = (other.min(axis=2) > 165).astype(np.uint8)
        light = cv2.morphologyEx(light, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))   # krémový okraj, ne odlesk
        count, labels, stats, _ = cv2.connectedComponentsWithStats(1 - cv2.dilate(light, np.ones((3, 3), np.uint8)))
        keep = (labels == labels[(y1 - y0) // 2 - 5, 20]).astype(np.uint8)
        m = cv2.GaussianBlur(cv2.erode(keep, np.ones((7, 7), np.uint8), borderValue=0).astype(np.float32), (0, 0), 1.5)[..., None]
        out[zone] = part * (1 - m) + other * m
        return out
    if kind == 'lem':
        # Dvojitý okraj samolepky (krémová, tmavá čára, tenká krémová): vnější proužek s čárou zmizí v pozadí, okraj je široký jako jinde
        cream = ((part.min(axis=2) > 170) & (part[..., 0] >= part[..., 2])).astype(np.uint8)
        rim = cv2.dilate(cv2.morphologyEx(cream, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))), np.ones((3, 3), np.uint8)) & cream
        _, labels = cv2.connectedComponents(1 - rim)
        outside = np.isin(labels, np.unique([labels[0, 0], labels[-1, 0], labels[-1, -1]])) & (rim == 0)
        thin = outside & ((cream > 0) | (cv2.dilate(cream & (1 - rim), np.ones((7, 7), np.uint8)) > 0))
        tone = np.median(part[outside & ~thin], axis=0)
        m = cv2.GaussianBlur((thin & outside).astype(np.float32), (0, 0), 0.7)[..., None]
        out[zone] = part * (1 - m) + tone * m
        return out
    if kind == 'tecky':
        light = (part.min(axis=2) > 62) & (part[..., 0] - part[..., 2] > 10)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(light.astype(np.uint8), connectivity=8)
        small = np.isin(labels, [i for i in range(1, count) if stats[i, 4] < 30]).astype(np.uint8)
        fixed = cv2.inpaint(part.round().clip(0, 255).astype(np.uint8), cv2.dilate(small, np.ones((3, 3), np.uint8)), 3, cv2.INPAINT_TELEA)
        out[zone] = fixed
        return out
    if kind == 'zlato':
        zone = poly_mask(a.shape, args[0]) > 0.5
        for p in args[1]: zone &= poly_mask(a.shape, p) < 0.5
        cream = (a.min(axis=2) > 165) & (a[..., 0] >= a[..., 2])
        _, labels, stats, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(cream.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)))
        cream = ((labels > 0) & (stats[labels, 4] > 400)).astype(np.uint8)   # okraj samolepky, ne světlý uzel žil
        zone &= cv2.dilate(cream, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) == 0
        seed, wide = gold(a) & zone, gold(a, weak=True) & zone
        count, labels = cv2.connectedComponents(wide.astype(np.uint8), connectivity=8)
        near = cv2.dilate(seed.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) > 0
        hit = (np.isin(labels, np.unique(labels[seed])) & (labels > 0) & near) | seed
        # Trup je celý modročerný: tam je zlaté všechno teplé a světlé, i slabé konce žil
        thin = cv2.morphologyEx(a[..., 0], cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
        warm = (thin > 9) & (a[..., 0] - a[..., 2] > 3) & (a[..., 1] - a[..., 2] > -9)
        hit |= (wide | warm | ((a.min(axis=2) > 95) & (a[..., 0] > a[..., 2]))) & (poly_mask(a.shape, args[2]) > 0.5)
        hit = cv2.dilate(hit.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        hit[~zone] = 0
        return cv2.inpaint(a.round().clip(0, 255).astype(np.uint8), hit, 5, cv2.INPAINT_TELEA).astype(np.float32)
    if kind == 'klon':
        pts, (dx, dy) = args
        m = (poly_mask(a.shape, pts) > 0.5).astype(np.uint8) * 255
        moved = np.roll(a, (dy, dx), axis=(0, 1)).round().clip(0, 255).astype(np.uint8)
        x, y, w, h = cv2.boundingRect(m)
        return cv2.seamlessClone(moved, a.round().clip(0, 255).astype(np.uint8), m, (x + w // 2, y + h // 2), cv2.NORMAL_CLONE).astype(np.float32)
    raise ValueError(kind)


def fix(name, read):
    """Opravený zdroj (RGB float) podle OPRAVY. read(name) = původní obrázek z branding/."""
    load = lambda other: fix(other[1:], read) if other.startswith('+') and other[1:] in OPRAVY else read(other.lstrip('+'))
    a = read(name)
    for op in OPRAVY[name]: a = step(a, op, load)
    return a
