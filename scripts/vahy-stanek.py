# Živý stánek ve Vahách (docs/obrazky/141): z branding/vahy/trh.jpg vezme prázdný stánek bez Mudrlanta a luceren, jednu lucernu
# a lem stříšky, z branding/vahy/mudrlant-<póza>.png (stejný rám, pozadí #2d3034) vyřízne Mudrlanta v pózách a domaluje mrknutí.
# Výstup icons/vahy: stanek, lucerna, lem, mudrlant-klid, -mrk, -zira, -radost, -drbe a trh (celá scéna do úvodu hry).
# Spuštění: python3 scripts/vahy-stanek.py   (Pillow, numpy, opencv)
import os, tempfile, importlib.util
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

KOREN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ZDROJ, VEN = os.path.join(KOREN, 'branding', 'vahy'), os.path.join(KOREN, 'icons', 'vahy')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(KOREN, 'scripts', 'topic-icons.py'))
K = 1264 / 960                       # zdroj 1264 × 848, scéna 960 × 644
X0, Y0 = int(480 * K), int(120 * K)  # výřez kolem Mudrlanta
POZY = ('klid', 'zira', 'radost', 'drbe')
RAM = (62, 200, 1552 - 62, 1300)     # společný rám póz ve zdroji 1552 × 1552
SIRKA = 480

def stanek():
    im = cv2.imread(os.path.join(ZDROJ, 'trh.jpg'))
    c = im[Y0:Y0 + 434, X0:X0 + 500]
    src = c.copy()
    c[190:296, 20:268] = cv2.resize(src[190:296, 22:140], (248, 106))          # stěna pod policí
    c[166:190, 205:268] = cv2.resize(src[166:190, 60:123], (63, 24))           # police
    c[294:372, 140:268] = src[294:372, 12:140]                                 # skříňka
    c[60:372, 262:298] = cv2.resize(src[60:118, 262:298], (36, 312), interpolation=cv2.INTER_CUBIC)  # sloupek
    c[112:372, 298:416] = cv2.GaussianBlur(cv2.resize(src[112:372, 404:415], (118, 260)), (0, 0), 6)  # ulice za stánkem
    c[372:398, 265:416] = cv2.resize(src[372:398, 60:211], (151, 26))          # pult pod rukama
    return im

LUCERNY = ((183, 133), (329, 125), (482, 132), (635, 125), (780, 135))         # závěs (střed, horní okraj) ve scéně 960

# Obrys levé půlky pravé lucerny ve výřezu 60 × 111 (osa x = 30); pravá půlka je zrcadlo, vpravo ji ve zdroji zakrývá sloupek
OBRYS = ((30, 6.5), (24, 7), (20, 10), (17, 16), (17, 24), (19, 31), (20, 35), (14, 37), (9.5, 40), (9, 46), (11, 50), (9, 64), (7.5, 80), (7, 90), (6, 94), (6, 101), (9, 105), (17, 107.5), (30, 108))

def lucerna(im):
    x0, y0, x1, y1 = [int(v * K) for v in (756, 128, 802, 212)]
    kus = Image.fromarray(cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)).resize((360, 666), Image.LANCZOS)
    kus.paste(kus.crop((0, 0, 180, 666)).transpose(Image.FLIP_LEFT_RIGHT), (180, 0))
    a = np.asarray(kus).astype(float)
    bile = (np.clip((a.min(axis=2) - 175) / 50, 0, 1) * (a.max(axis=2) - a.min(axis=2) < 60))[..., None]
    bile[:290] = 0
    a = a * (1 - bile) + np.array([255, 222, 128]) * bile                     # sklo svítí teplým světlem
    alfa = Image.new('L', (360, 666), 0)
    d = ImageDraw.Draw(alfa)
    d.polygon([(x * 6, y * 6) for x, y in OBRYS] + [(360 - x * 6, y * 6) for x, y in reversed(OBRYS)], fill=255)
    oko = np.asarray(kus).min(axis=2) > 170                                   # díra v závěsu
    al = np.asarray(alfa).copy(); al[:150][oko[:150]] = 0
    out = Image.fromarray(a.astype(np.uint8)); out.putalpha(Image.fromarray(al).filter(ImageFilter.GaussianBlur(1.5)))
    return out.crop((30, 36, 330, 654))

# Mrknutí: opravdová víčka přes obě oči klidné pózy (souřadnice od (580, 560) ve zdroji 1552 × 1552)
OKO = ((18, 103), (35, 85), (52, 68), (85, 60), (80, 72), (105, 75), (130, 85), (157, 107), (157, 120), (148, 140), (125, 160), (100, 172), (85, 172), (60, 156), (42, 132), (36, 106))

def mrknuti(cesta, cil):
    img = Image.open(cesta).convert('RGB')
    n = 3
    v = img.crop((580, 560, 1020, 780)).resize((440 * n, 220 * n), Image.LANCZOS)
    d = ImageDraw.Draw(v)
    tvar = lambda body: [(x * n, y * n) for x, y in body]
    krivka = lambda xa, xb, y, h: [(xa + (xb - xa) * i / 40, y + h * (1 - (2 * i / 40 - 1) ** 2)) for i in range(41)]
    def vicko(xa, xb, y, plet, stin, cara, sirka):
        d.polygon(tvar(krivka(xa, xb, y, -24) + krivka(xa, xb, y, 34)[::-1]), fill=stin)
        d.line(tvar(krivka(xa + 4, xb - 4, y - 1, -24)), fill=tuple((np.array(stin) * 0.86).astype(int)), width=3 * n, joint='curve')
        lin = tvar(krivka(xa, xb, y, 34))
        d.line(lin, fill=cara, width=sirka * n, joint='curve')
        for p in (lin[0], lin[-1]): d.ellipse((p[0] - sirka * n / 2, p[1] - sirka * n / 2, p[0] + sirka * n / 2, p[1] + sirka * n / 2), fill=cara)
    pix = v.getpixel((97 * n, 183 * n))
    d.polygon(tvar(OKO), fill=pix)
    vicko(40, 150, 112, pix, (236, 197, 135), (62, 14, 24), 12)
    d.ellipse(tvar(((305 - 54, 108 - 54), (305 + 54, 108 + 54))), fill=(253, 238, 212))
    vicko(263, 347, 108, None, (243, 212, 160), (112, 80, 88), 10)
    img.paste(v.resize((440, 220), Image.LANCZOS), (580, 560))
    img.save(cil)

def bez_luceren(im):
    m = np.zeros(im.shape[:2], np.uint8)
    for x, y in LUCERNY:
        cv2.rectangle(m, (int((x - 23) * K), int((y + 5) * K)), (int((x + 23) * K), int((y + 80) * K)), 255, -1)
    return cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)

def lem(im):
    # Spodní lem stříšky (vroubky), průhledný pod nimi
    x0, y0, x1, y1 = [int(v * K) for v in (100, 74, 863, 136)]
    kus = Image.fromarray(cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)).convert('RGBA')
    w, h = kus.size
    maska = Image.new('L', (w * 4, h * 4), 0)
    d = ImageDraw.Draw(maska)
    for a, b in zip(HRANY, HRANY[1:]):
        xa, xb = (a - 100) * K * 4, (b - 100) * K * 4
        d.rectangle((xa, 0, xb, (112 - 74) * K * 4), fill=255)
        d.ellipse((xa, (91 - 74) * K * 4, xb, (133 - 74) * K * 4), fill=255)
    kus.putalpha(maska.resize((w, h), Image.LANCZOS))
    return kus

HRANY = (103, 159, 204, 263, 324, 384, 449, 515, 579, 641, 702, 760, 804, 859)

def pozy():
    ti = importlib.util.module_from_spec(spec); spec.loader.exec_module(ti)
    # Zástěra bez rukou na pultu končí za zadní hranou pultu: spodek se v póze s rozhozenýma rukama a vedle tlapky u drbání uřízne
    def urizni(v, x0):
        a = np.asarray(v.convert('RGBA')).copy()
        a[RAM[3] - 96:, x0:, 3] = 0
        return Image.fromarray(a)
    out = {}
    mrk = os.path.join(tempfile.mkdtemp(), 'mrk.png')
    mrknuti(os.path.join(ZDROJ, 'mudrlant-klid.png'), mrk)
    out['mrk'] = ti.cut(mrk, crop=False)
    for p in POZY:
        out[p] = ti.cut(os.path.join(ZDROJ, f'mudrlant-{p}.png'), crop=False)
    out['radost'] = urizni(out['radost'], 0)
    out['drbe'] = urizni(out['drbe'], 768)
    return out

def uloz(img, jmeno, sirka, q=86):
    img = img.resize((sirka, round(img.height * sirka / img.width)), Image.LANCZOS)
    img.save(os.path.join(VEN, jmeno + '.webp'), quality=q, method=6)
    print(jmeno, img.size, os.path.getsize(os.path.join(VEN, jmeno + '.webp')))
    return img

if __name__ == '__main__':
    im = stanek()
    puvodni = cv2.imread(os.path.join(ZDROJ, 'trh.jpg'))
    prazdny = Image.fromarray(cv2.cvtColor(bez_luceren(im), cv2.COLOR_BGR2RGB))
    uloz(prazdny, 'stanek', 960, 84)
    uloz(lucerna(puvodni), 'lucerna', 90)
    uloz(lem(puvodni), 'lem', 1000)
    sovy = {p: uloz(v.convert('RGBA').crop(RAM), f'mudrlant-{p}', SIRKA) for p, v in pozy().items()}
    # Celá scéna do úvodu hry: na stejných místech jako vrstvy ve hře (src/input.css .vahy-lucerna, .vahy-mudrlant)
    cela = prazdny.resize((960, 644), Image.LANCZOS)
    lu = Image.open(os.path.join(VEN, 'lucerna.webp')).convert('RGBA'); lu = lu.resize((38, round(38 * lu.height / lu.width)), Image.LANCZOS)
    for x, y in LUCERNY: cela.paste(lu, (x - 19, y - 2), lu)
    m = sovy['klid']; m = m.resize((277, round(277 * m.height / m.width)), Image.LANCZOS)
    cela.paste(m, (702 - 138, 423 - m.height), m)
    uloz(cela, 'trh', 960, 84)
