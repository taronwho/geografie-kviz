#!/usr/bin/env python3
"""Čištění vrstev doplňků na sově (docs/sovicka/169-oblekani-mudrlanta.md): icons/doplnky/<id>.webp a <id>-zaklad.webp.

Použití: python3 scripts/oblekani-vrstvy.py [--do=složka] [id ...]
Potřebuje zdroje branding/doplnky a branding/sova*.jpg|png. Pracuje vždy z podoby vrstev v commitu ZDROJ, takže jde pouštět opakovaně.

ZNOVU: vrstva se vyřízne ze zdroje celá a bez děr (rozdílem proti sově dřív v kresbě vznikaly díry a kolem čáry). Plocha je mnohoúhelník
obkreslený po obrysu doplňku.
SMAZAT: zbytky mimo doplněk (posunutý obrys sovy, fleky na obličeji) se z vrstvy vymažou. Souřadnice jsou body vrstvy 402 × 443."""
import importlib.util
import io
import math
import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons', 'doplnky')
ZDROJ = '3a5276f2'
SIZE = (402, 443)
ZNOVU = {
    'zlate-rouno': [[(138, 247), (147, 241), (149, 250), (157, 249), (166, 257), (174, 257), (183, 266), (192, 266), (200, 274), (208, 274), (217, 281), (228, 287),
                     (238, 282), (247, 275), (256, 275), (263, 267), (273, 267), (281, 259), (290, 257), (297, 250), (305, 248), (310, 240), (317, 235), (327, 238),
                     (338, 250), (345, 272), (351, 293), (351, 315), (344, 327), (336, 331), (332, 328), (330, 317), (323, 317), (315, 325), (305, 331), (295, 331),
                     (290, 338), (277, 344), (270, 352), (253, 357), (247, 359), (230, 361), (220, 358), (212, 352), (200, 348), (193, 340), (182, 337), (175, 331),
                     (167, 325), (162, 313), (160, 307), (161, 290), (155, 283), (145, 280), (140, 265)]],
    'dali-knir': [[(178, 254), (172, 252), (165, 256), (161, 264), (162, 272), (167, 282), (177, 288), (194, 290), (205, 289), (215, 284), (225, 275), (228, 272),
                   (232, 275), (242, 284), (251, 289), (265, 290), (280, 288), (290, 281), (295, 272), (296, 264), (291, 255), (285, 252), (279, 254), (285, 255),
                   (289, 261), (288, 269), (280, 274), (270, 273), (261, 268), (254, 261), (246, 258), (239, 259), (232, 263), (228, 268), (225, 263), (217, 258),
                   (210, 259), (201, 265), (191, 271), (181, 274), (172, 274), (169, 267), (169, 261), (172, 255)]],
    'hvezdne-bryle': [[(188, 199), (192, 201), (201, 217), (220, 219), (234, 219), (253, 216), (261, 201), (266, 198), (272, 201), (280, 216), (304, 218), (308, 223),
                       (306, 230), (291, 243), (292, 260), (287, 264), (266, 257), (247, 264), (243, 261), (243, 243), (236, 232), (227, 229), (218, 232), (211, 243),
                       (212, 260), (208, 264), (188, 256), (168, 264), (163, 260), (164, 241), (148, 230), (148, 221), (153, 218), (174, 215), (183, 200)]],
    'krejzlik': [[(145, 254), (157, 264), (182, 281), (212, 292), (223, 298), (228, 313), (233, 300), (245, 291), (275, 280), (290, 272), (312, 254), (310, 240),
                  (303, 220), (297, 202), (303, 199), (313, 201), (325, 207), (335, 217), (345, 228), (352, 245), (353, 263), (348, 287), (335, 300), (331, 313),
                  (318, 317), (313, 325), (303, 328), (295, 340), (280, 342), (272, 348), (255, 353), (245, 350), (238, 357), (220, 357), (212, 351), (198, 352),
                  (183, 343), (177, 337), (167, 320), (160, 310), (161, 297), (160, 287), (152, 280), (145, 279), (142, 263), (135, 243), (122, 230), (115, 226),
                  (108, 224), (108, 219), (117, 217), (127, 207), (140, 202), (145, 198), (152, 202), (159, 203), (152, 228), (146, 252)],
                 [(113, 229), (117, 245), (118, 262), (108, 270), (104, 275), (103, 270), (98, 263), (97, 247), (103, 232), (108, 226)]],
    'filmovy-pas': [[(150, 259), (168, 272), (193, 282), (228, 287), (265, 279), (293, 266), (311, 253), (315, 255), (322, 287), (312, 297), (294, 307), (292, 355),
                     (292, 357), (259, 361), (257, 358), (261, 323), (242, 328), (207, 327), (204, 328), (200, 373), (197, 372), (168, 362), (167, 358), (174, 317),
                     (160, 305), (160, 293), (149, 281), (148, 275)]],
    'dalekohled': [[(197, 293), (199, 287), (208, 285), (218, 288), (221, 300), (228, 302), (237, 300), (239, 288), (250, 285), (262, 288), (265, 300), (268, 308),
                    (277, 308), (292, 288), (299, 265), (303, 263), (307, 268), (302, 292), (282, 313), (277, 319), (274, 320), (277, 330), (281, 347), (275, 360),
                    (260, 367), (245, 362), (238, 345), (235, 340), (222, 340), (219, 348), (212, 362), (197, 367), (183, 362), (176, 347), (180, 332), (183, 318),
                    (179, 317), (163, 297), (150, 268), (153, 263), (158, 265), (167, 287), (183, 307), (190, 305)]],
    'pulmesicove-bryle': [[(171, 237), (217, 236), (228, 234), (238, 237), (285, 236), (293, 238), (294, 250), (293, 281), (287, 291), (279, 286), (278, 278), (281, 253),
                           (276, 259), (261, 264), (248, 259), (240, 252), (236, 245), (228, 242), (220, 244), (215, 253), (207, 261), (196, 264), (184, 259), (176, 253),
                           (177, 271), (177, 286), (170, 292), (163, 285), (161, 275), (164, 273), (168, 283), (173, 276), (168, 251), (166, 245)]]
}
# Díry v kresbě, kterými má být vidět sova (skla půlměsícových brýlí, mezera v řetízku)
DIRY = {
    'pulmesicove-bryle': [[(176, 241), (213, 239), (211, 248), (203, 256), (196, 258), (186, 255), (178, 246)], [(242, 239), (281, 239), (278, 248), (270, 256), (261, 258), (250, 255), (243, 246)],
                          [(284, 252), (288, 252), (288, 281), (284, 281)]]
}
CELOVKA = [(130, 118)] + [(197 + 34 * math.cos(math.radians(a)), 168 - 34 * math.sin(math.radians(a))) for a in range(118, 262, 8)] + [(192, 215), (130, 215)]
SMAZAT = {
    'kladivko': [[(300, 130), (335, 130), (335, 200), (300, 200)], [(296, 200), (309, 205), (317, 250), (317, 285), (296, 292)], [(198, 316), (226, 332), (212, 341), (198, 338)],
                 [(185, 377), (240, 377), (300, 360), (312, 360), (312, 400), (185, 400)]],
    'paleta': [[(118, 200), (175, 200), (175, 258), (146, 258), (134, 248), (118, 240)]],
    'jablko': [[(130, 118), (189, 118), (196, 165), (270, 165), (270, 120), (345, 120), (345, 210), (130, 210)], [(268, 116), (345, 116), (345, 160), (268, 160)]],
    'slamak': [[(160, 203), (204, 203), (204, 226), (160, 226)], [(240, 203), (292, 203), (292, 234), (240, 234)]],
    'svatozar': [[(125, 124), (150, 124), (168, 136), (168, 155), (125, 155)], [(327, 122), (300, 122), (280, 136), (280, 155), (327, 155)]],
    'celovka': [CELOVKA],
    'cepice-zimni': []
}

# Díry v kresbě mezi barvou doplňku a jeho okolím se dokreslí podle okolí
VYPLNIT = {'kladivko': [(212, 348), (255, 318), (262, 330), (268, 342), (228, 368), (214, 362)], 'pohar': [(144, 234), (162, 238), (178, 238), (186, 250), (184, 272), (165, 292), (158, 290), (146, 262)]}
DOPLNIT_OBRYS = ['svitek', 'pohar', 'blesk', 'mec', 'klic', 'panev', 'plany', 'popcorn', 'magnet', 'banka', 'hrnek', 'globus', 'zmrzlina', 'tuzka', 'destnik', 'sitka', 'brk',
                 'mikrofon', 'lupa', 'kytara', 'metr', 'plast', 'helma', 'prilba', 'baret', 'vrtulka', 'cestovatelsky-klobouk', 'namornicka-cepice', 'dvourohy-klobouk', 'hnizdo',
                 'knihy', 'kucharska-cepice', 'karneval', 'snorchl', 'knir', '3d-bryle', 'lab-bryle', 'sluchatka', 'sala', 'sala-zimni', 'medaile', 'cylindr',
                 'kouzelnicky-klobouk', 'piratsky-klobouk', 'tesarska-tuzka', 'kvetina', 'konvalinky', 'jarni-venecek', 'dyne']
OBRYS = (58, 10, 32)


def committed(name):
    data = subprocess.check_output(['git', 'show', f'{ZDROJ}:icons/doplnky/{name}.webp'], cwd=ROOT)
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGBA')).copy()


def area(points):
    big = Image.new('L', (SIZE[0] * 4, SIZE[1] * 4))
    ImageDraw.Draw(big).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.asarray(big.resize(SIZE, Image.BOX)).astype(np.float32) / 255


def outline(image):
    """Tmavý obrys, který při vyříznutí zmizel spolu s tmavým pozadím, se vrátí do úzkých mezer mimo sovu."""
    logo = Image.open(os.path.join(ROOT, 'icons', 'logo.webp')).convert('RGBA')
    under = Image.new('RGBA', SIZE)
    under.paste(logo, (round(0.34 * logo.width), round(0.26 * logo.height)))
    solid = image[..., 3] > 110
    disk = np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2
    gap = ndimage.binary_closing(np.pad(solid, 5), disk)[5:-5, 5:-5] & (image[..., 3] < 235) & (np.asarray(under)[..., 3] < 60)
    part = ndimage.gaussian_filter(gap.astype(np.float32), 0.5) * (gap | solid)
    a = image[..., 3:].astype(np.float32) / 255
    part = part[..., None] * (1 - a)
    full = a + part
    rgb = (image[..., :3] * a + np.array(OBRYS) * part) / np.maximum(full, 1e-3)
    return np.dstack([rgb, full * 255]).round().clip(0, 255).astype(np.uint8)


def fill(image, points):
    hole = (area(points) > 0.5) & (image[..., 3] < 200)
    rgb = cv2.inpaint(image[..., :3].copy(), (hole | (image[..., 3] < 40)).astype(np.uint8), 3, cv2.INPAINT_TELEA)
    image[hole] = np.dstack([rgb, np.full(hole.shape, 255, np.uint8)])[hole]
    return image


def rebuild(name, tools):
    acc, base, frame = tools
    x0, y0, w, h = frame
    source = acc.align(base, np.asarray(Image.open(os.path.join(ROOT, 'branding', 'doplnky', f'{name}.jpg')).convert('RGB')))
    left, top = x0 + acc.BORDER - 0.34 * w, y0 + acc.BORDER - 0.26 * h
    step = (1.56 * w / SIZE[0], 1.38 * h / SIZE[1])
    big = (SIZE[0] * 3, SIZE[1] * 3)
    wide = Image.fromarray(source).transform(big, Image.AFFINE, (step[0] / 3, 0, left, 0, step[1] / 3, top), Image.BICUBIC)
    rgb = np.asarray(wide.resize(SIZE, Image.LANCZOS)).astype(np.float32)
    alpha = np.max([area(points) for points in ZNOVU[name]], axis=0)
    for points in DIRY.get(name, []):
        alpha = alpha * (1 - area(points))
    return np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)


def main(args):
    folder = next((a[5:] for a in args if a.startswith('--do=')), OUT)
    os.makedirs(folder, exist_ok=True)
    ids = [a for a in args if not a.startswith('--')] or [*ZNOVU, *SMAZAT, *DOPLNIT_OBRYS]
    tools = None
    for name in ids:
        if name in ZNOVU:
            if not tools:
                spec = importlib.util.spec_from_file_location('acc', os.path.join(ROOT, 'scripts', 'owl-accessories.py'))
                acc = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(acc)
                base = acc.load_base()
                tools = (acc, base, acc.logo_frame(base))
            result = {name: rebuild(name, tools)}
        else:
            parts = [name]
            result = {}
            for part in parts:
                image = committed(part)
                for points in SMAZAT.get(name, []):
                    image[..., 3] = (image[..., 3] * (1 - area(points))).round()
                if name == 'cepice-zimni':
                    # kousky obličeje pod lemem: světle hnědá do 58 % výšky
                    r, g, b = (image[..., i].astype(int) for i in range(3))
                    skin = (r - b > 45) & (r > 150) & (np.arange(SIZE[1])[:, None] > 203) & (np.abs(np.arange(SIZE[0])[None] - 233) < 74)
                    image[ndimage.binary_dilation(skin, iterations=1) & (np.arange(SIZE[1])[:, None] > 203) & (np.abs(np.arange(SIZE[0])[None] - 233) < 74), 3] = 0
                if part in VYPLNIT:
                    image = fill(image, VYPLNIT[part])
                if part == name and name not in ('svatozar', 'celovka', 'jablko'):
                    image = outline(image)
                result[part] = image
        for part, image in result.items():
            image[image[..., 3] < 4] = 0
            Image.fromarray(image, 'RGBA').save(os.path.join(folder, f'{part}.webp'), 'WEBP', quality=92, alpha_quality=100, method=6)


if __name__ == '__main__':
    main(sys.argv[1:])
