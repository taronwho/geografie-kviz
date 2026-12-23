# Výrazy tvorů Hnízda složené z vlastního těla (docs/obrazky/103-vyrazy-opravy.md). Zdroj výrazu z generátoru občas překreslí i okolí
# oka (kokatrici zmizela červená kůže, beruška a salamandra dostaly víčka cizí barvy, vzoru zůstal v oblouku kus duhovky, při mrknutí
# zmizela pusa). U tvorů z tabulky EYES se proto výraz nekreslí podle zdroje, ale z těla: kůže pod okem se dopočítá z okolí, víčko
# má barvu hlavy, čáru oka barvu obrysu a otevřené oko zůstane vlastní (duhovka i kresba vzoru). Stejný předpis platí pro původní
# tělo i pro vzory, protože vzor má oči na stejném místě.
# Používá scripts/hnizdo-art.py (owls, pattern_layers): source() přebarví víčka zdroje, layer() vrátí hotovou vrstvu a její masku.
# Vše v bodech zdroje 1024 × 1024. Souřadnice v předpisu oka (u, v): střed oka 0, okraj oka ±1, v dolů.
# Kontrola hotových obrázků: python3 scripts/hnizdo-vyrazy.py [druh …] [--oci|--lem]   (jen Pillow a numpy, pouští ji i tests/hnizdo-vyrazy.test.js)
# Hledá změny mimo oči, víčka cizí barvy a osamělé tečky a čárky na lemu samolepky (specks). Hlídá i obrys
# ukousnutý maskou scény (kontrola_masky). S --oci jen oči, s --lem jen lem a masky.
# Tečky při skládání uklidí clean_rim (tělo) a clean_layer (výraz), schválené drobnosti jsou v SPECKS_KEEP.
import glob, os, re, sys
import numpy as np
try: import cv2
except ImportError: cv2 = None  # kontrola se bez opencv obejde, kreslení ne

SS = 6  # převzorkování kreslených čar

# Oči podle těla: poly = vnější kraj tmavého obrysu oka, nebo ell = (střed x, y, poloměr x, y); in = strana nosu (1 vpravo, -1 vlevo),
# w = tloušťka čáry, další klíče upravují jednotlivé výrazy (výchozí hodnoty v DEFAULT). Klíče těla: make = které výrazy se skládají
# z těla, zdroj = obdélníky, na které se omezí zdroj z generátoru (pusa a zbytek hlavy zůstanou z těla), barva = víčka zdroje
# přebarvená podle hlavy (mnohoúhelník, bod kůže), celek = obdélníky, které se ze zdroje berou celé (zbytek úsměvu těla v tmavé hlavě
# je pod prahem masky), vypln = zbytky oka pod řasami přetřené barvou kůže (mnohoúhelník, RGB), duhovka = zbytek žluté duhovky ve zdroji zavřeného nebo šťastného oka (funkce iris_rest), bez_pozadi = výrazy, u kterých zdroj sahá za okraj samolepky a jeho pozadí do vrstvy nepatří, mouth a frown = čára úsměvu a smutné pusy, zilky = žilky vzoru, které
# zůstanou z těla, pusa = pusa z jiného zdroje, vzory = odchylky pro výjimečný vzor.
DEFAULT = {
    'in': 1, 'w': 4.5, 'grow': 5,
    # zavřené: konce a střed oblouku, stín záhybu víčka
    'closed': [(-0.98, 0.12), (-0.5, 0.52), (0.05, 0.68), (0.6, 0.5), (0.98, 0.14)], 'crease': 0.42, 'bulge': 0.1, 'ends': (0.45, 0.45),
    # šťastné: oblouk nahoru
    'happy': [(-0.84, 0.42), (-0.5, -0.22), (0.02, -0.46), (0.54, -0.2), (0.86, 0.44)], 'happy_w': 1.25,
    # smutné: hrana víčka od nosu k vnějšímu koutku (u se počítá od nosu), obočí nad okem
    'sad': [(1.02, -0.62), (0.4, -0.36), (-0.3, -0.12), (-1.06, 0.1)], 'brow': [(0.95, -1.75), (0.45, -1.42), (-0.1, -1.24), (-0.75, -1.12)],
    'brow_w': 1.0, 'tear': None,
    # velké: zvětšení vlastního oka a jiskry navíc [(u, v, velikost, 'star'|'dot')]
    'big': 1.24, 'big_at': (0, 0), 'sparks': [(0.3, -0.36, 0.34, 'star'), (-0.42, 0.28, 0.13, 'dot')],
}

BERUSKA = {'w': 6.8, 'closed': [(-0.95, 0.12), (-0.66, 0.66), (0, 0.92), (0.66, 0.66), (0.95, 0.12)], 'crease': 0, 'bulge': 0,
           'happy': [(-0.86, 0.38), (-0.6, -0.3), (0, -0.62), (0.6, -0.3), (0.86, 0.38)], 'happy_w': 1.2,
           'ends': (0.85, 0.85), 'skin_tol': 18, 'lid_rim': 0.2, 'sad': [(1.02, -0.8), (0.4, -0.5), (-0.3, -0.24), (-1.06, -0.1)],
           'brow': [(0.8, -1.6), (0.35, -1.36), (-0.15, -1.24), (-0.65, -1.22)], 'brow_w': 0.9, 'big': 1.2, 'sparks': [(-0.42, -0.12, 0.26, 'star')]}
_B5 = {'mouth': [(707, 564), (717, 573.5), (733, 577.5), (749, 572), (760, 557)], 'frown': [(711, 577), (720, 567.5), (734, 563.5), (748, 567), (757, 576)],
       'eyes': [{'ell': (653.8, 527.3, 34.4, 36.6), 'in': 1, 'tear': (-0.62, 0.86, 0.3)}, {'ell': (788.3, 508.5, 27.2, 33.6), 'in': -1, 'tear': (-0.45, 0.88, 0.3), 'sparks': [(0.42, -0.16, 0.26, 'star')]}],
       }

KOKATRICE = {'w': 4.2, 'sad': [(1.0, -0.72), (0.45, -0.3), (-0.25, -0.02), (-1.12, 0.12)], 'brow': None, 'tear': (-0.3, 1.0, 0.36)}
# Bezobratlí: dolní oblouček zavřených a horní oblouček šťastných očí silnou čarou bez záhybu víčka
HMYZ = {'w': 6.4, 'ends': (0.85, 0.85), 'crease': 0, 'bulge': 0, 'brow': None, 'closed': [(-0.92, 0.1), (-0.6, 0.55), (0, 0.78), (0.6, 0.55), (0.92, 0.1)],
        'happy': [(-0.84, 0.4), (-0.56, -0.28), (0, -0.56), (0.56, -0.28), (0.84, 0.4)], 'happy_w': 1.15}
# V tmavě šedé hlavě (ruměnice, roháč) není vínová čára vidět: světle šedá, jakou kreslil u části výrazů i generátor
TMAVA = {**HMYZ, 'line': (150, 147, 151)}
VSE = ('zavrene', 'stastne', 'smutne', 'velke')

EYES = {
    'hnizdo-kokatrice-5': {'make': VSE, 'base': KOKATRICE, 'eyes': [{
        'poly': [(596, 228), (604, 220.5), (614, 214), (624, 213), (633, 217), (639, 225), (641, 235), (634, 240.5), (628, 244), (621, 245), (610, 241), (604, 233.5)],
        'c': (621.5, 229.5), 'r': (19, 16)}]},
    'hnizdo-kokatrice-4': {'make': VSE, 'base': KOKATRICE, 'eyes': [{
        'poly': [(607, 234), (618, 225.5), (628, 217), (638, 214.5), (648, 218), (656, 228), (660, 239), (658, 243.5), (648, 249), (638, 251), (626, 249), (617, 242.5), (613, 236)],
        'c': (637, 233), 'r': (21.5, 18)}]},
    'hnizdo-kokatrice-3': {'make': ('stastne', 'velke'), 'base': KOKATRICE, 'eyes': [{
        'poly': [(587.5, 251.7), (598.7, 243.7), (611, 229), (626, 221.7), (642.5, 222), (655, 231), (662.5, 247.5), (666, 266), (650, 272), (632.5, 275.7), (615, 271), (603.7, 261)],
        'c': (631, 249), 'r': (31, 26), 'w': 5.5}]},
    'hnizdo-kokatrice-1': {'make': ('velke',), 'eyes': [{'ell': (365, 387, 27, 39), 'in': 1, 'big': 1.14}, {'ell': (524, 389, 42, 41), 'in': -1, 'big': 1.14}]},
    'hnizdo-beruska-5': {'make': VSE, 'base': BERUSKA, **_B5},
    'hnizdo-beruska-4': {'make': VSE, 'base': BERUSKA, **_B5, 'mouth': [(709.7, 565), (719, 574), (734, 578), (749, 573), (759, 557)],
                         'frown': [(712, 578), (721, 568.5), (735, 564.5), (749, 568), (758, 577)]},
    'hnizdo-beruska-2': {'make': VSE, 'base': BERUSKA, **_B5, 'eyes': [{'ell': (654, 527, 34, 36.5), 'in': 1, 'tear': (-0.62, 0.86, 0.3)}, {'ell': (788.3, 508.3, 27.2, 33.5), 'in': -1, 'tear': (-0.45, 0.88, 0.3), 'sparks': [(0.42, -0.16, 0.26, 'star')]}]},
    'hnizdo-beruska-1': {'make': VSE, 'base': BERUSKA, 'mouth': [(694.7, 525), (704, 533), (717.3, 536), (731, 531.5), (740.7, 519)],
                         'frown': [(697, 538), (705, 529), (718, 525), (731, 528), (740, 537)],
                         'eyes': [{'ell': (622.3, 500.7, 38, 39.3), 'in': 1, 'tear': (-0.62, 0.86, 0.3)}, {'ell': (788.7, 481.7, 32.3, 36), 'in': -1, 'tear': (-0.45, 0.88, 0.3), 'sparks': [(0.42, -0.16, 0.26, 'star')]}]},
    'hnizdo-salamandra-5': {'barva': {'smutne': [([(721, 275), (732, 257), (748, 250), (768, 249), (786, 255), (791, 259.5), (781, 272), (760, 284), (736, 290), (722, 291)], (705, 300))]},
                            'make': ('zavrene',), 'vzory': {'solarna': {'make': VSE}}, 'eyes': [{
        'poly': [(722.4, 301), (732, 293), (740, 282), (752, 273), (766, 269.6), (780, 272.4), (790, 280), (798, 294), (803, 309), (794, 317), (782, 323), (770, 325.6), (758, 324.4), (746, 320), (736, 311), (729, 305)],
        'c': (764, 298), 'r': (37, 27), 'w': 5.5, 'bulge': 0.06, 'skin_tol': 26, 'tear': (-0.35, 1.0, 0.28)}]},
    'hnizdo-salamandra-4': {'make': ('zavrene',), 'eyes': [{
        'poly': [(739, 349.6), (748, 338), (754, 326), (764, 317), (778, 313.6), (792, 315.6), (802, 322), (810, 334), (816.4, 350), (810, 358), (798, 365), (786, 369), (774, 370), (762, 367), (750, 360)],
        'c': (780, 343), 'r': (36, 27), 'w': 5.5, 'bulge': 0.06, 'skin_tol': 26}]},
    'hnizdo-salamandra-3': {'make': ('zavrene',), 'zdroj': {'zavrene': [(856, 318, 916, 394)]}, 'eyes': [{
        'poly': [(691, 382.5), (696, 367.5), (706, 353.7), (722.5, 346), (740, 346), (755, 355), (767.5, 368.7), (776, 390), (776, 401), (762.5, 410), (745, 415.5), (727.5, 416), (710, 412.5), (696, 402.5)],
        'c': (734, 382), 'r': (41, 33), 'w': 6.5}]},
    'hnizdo-salamandra-2': {'make': ('zavrene', 'stastne'), 'eyes': [{
        'poly': [(661, 360), (662.5, 345), (670, 327.5), (685, 316), (706, 311.7), (725, 314.5), (737.5, 323.7), (747.5, 340), (753, 357.5), (754, 371), (740, 380), (725, 385), (705, 388), (685, 385.5), (671, 380), (662, 370)],
        'c': (707, 351), 'r': (43, 36), 'w': 7}], 'celek': {'smutne': [(664, 398, 712, 432)]}, 'barva': {'smutne': [(
        [(666, 357.5), (667, 339.5), (675, 325), (704, 319), (725.6, 309), (741, 321), (748, 340), (716, 345), (692, 351)], (640, 345))]}},
    'hnizdo-salamandra-1': {'zdroj': {'zavrene': [(236, 336, 345, 466), (432, 336, 582, 474)]}, 'barva': {'smutne': [
        ([(261, 413), (268, 386), (284, 374), (314, 365), (329, 361), (339, 383), (302, 405)], (400, 400)),
        ([(452, 386), (462, 365), (480, 362), (540, 377), (555, 392), (564, 419), (510, 413)], (400, 400))]}},
    'hnizdo-wyverna-5': {'vzory': {'astralni': {'make': ('zavrene', 'stastne')}}, 'eyes': [{
        'poly': [(724.5, 238), (735, 239.5), (750, 236), (762.5, 241), (770, 250), (776, 266), (765, 264.5), (752.5, 264.5), (742.5, 257.5), (735, 246)],
        'c': (752, 251), 'r': (22, 15), 'w': 4}]},
    'hnizdo-wyverna-4': {'zdroj': {'zavrene': [(340, 256, 432, 334), (284, 258, 316, 316)]}},
    'hnizdo-wyverna-3': {'zdroj': {'zavrene': [(670, 326, 776, 414), (780, 332, 836, 388)]}},
    'hnizdo-wyverna-2': {'zdroj': {'zavrene': [(346, 258, 446, 338), (284, 258, 328, 314)]}, 'barva': {'smutne': [
        ([(366, 295), (368, 285), (375, 273), (392, 276), (411, 278), (420, 288), (425, 303), (392, 298)], (345, 300)),
        ([(298, 272), (311, 269), (313, 292), (295, 293)], (345, 300))]}},
    'hnizdo-wyverna-1': {'zdroj': {'zavrene': [(284, 312, 364, 438), (440, 310, 578, 442)]}},
    'hnizdo-amfisbaena-5': {'make': ('velke',), 'base': {'w': 4}, 'vzory': {'porcelanova': {'make': ('smutne', 'velke')}}, 'eyes': [
        {'poly': [(645.5, 192.5), (655, 190), (666, 187.5), (676, 192.5), (683, 201), (687, 212.5), (677.5, 213), (667.5, 212.5), (657.5, 206), (652, 199)], 'c': (668, 201), 'r': (18, 12), 'big': 1.34},
        {'poly': [(430.3, 284.7), (435, 284), (443.3, 284.7), (450, 288.3), (454.7, 295.8), (457.3, 307.2), (451.7, 305), (445.8, 304.7), (438.3, 301.7), (433.3, 295.8), (431.3, 289.2)], 'c': (444, 295), 'r': (12.5, 10.5), 'big': 1.34}]},
    'hnizdo-amfisbaena-1': {'zdroj': {'smutne': [(0, 0, 690, 1024), (690, 408, 1024, 1024)]}},
    # Nága a bezobratlí: výrazy, kde zdroj změnil víc než oči
    # Sopečný pterodaktyl: šťastné oči ze zdroje smazaly lávové žilky těsně pod okem, zůstanou z těla
    'hnizdo-pterodaktyl-5': {'vzory': {'sopecna': {'zilky': {'stastne': [(442, 294), (470, 291), (479, 280), (488, 281), (492, 290), (502, 298), (502, 307), (440, 307)]}}}},
    'hnizdo-naga-5': {'vzory': {'chramova': {'zdroj': {'stastne': [(531, 288, 612, 400), (684, 286, 722, 400)]}}}},
    # Smutná nága 4 měla ve zdroji otevřenou usměvavou pusu s jazykem: pusa je ze stejného výrazu fáze 3 (hlava má ve všech fázích
    # stejné místo i velikost)
    'hnizdo-naga-4': {'zdroj': {'zavrene': [(0, 0, 1024, 372)]}, 'pusa': {'smutne': ('hnizdo-naga-3-smutne', [
        (512, 386), (530, 373), (568, 369), (600, 381), (690, 383), (706, 384), (717, 380), (728, 386), (702, 420), (660, 430), (600, 433), (540, 426), (515, 411)])}},
    'hnizdo-naga-1': {'make': ('smutne',), 'base': {'w': 6, 'bulge': 0.06, 'lid_rim': 0.25, 'brow': None}, 'eyes': [
        {'poly': [(494.7, 399.5), (497, 385), (503.5, 374.5), (518, 363), (538.5, 358.7), (553, 361.5), (566, 372), (577, 389.5), (582, 412), (580, 437), (568.5, 445), (541, 443), (516, 443), (506, 439.5), (497, 422)], 'in': 1, 'tear': (-0.5, 0.96, 0.26)},
        {'poly': [(709.7, 333), (696, 342), (691.5, 362), (694.7, 379.5), (703.5, 402), (712, 412), (721, 410.7), (731, 400.7), (736.5, 387), (734.7, 367), (726, 344.5)], 'in': -1, 'tear': (-0.15, 1.02, 0.2)}]},
    'hnizdo-vazka-5': {'make': ('zavrene', 'stastne', 'velke'), 'barva': {'smutne': [(p, (58, 176, 186)) for p in (
        [(646.6, 441), (647.6, 424), (653, 409), (663, 397), (678, 389), (696, 387), (708, 390), (718, 401), (724, 417), (708, 428), (684, 437)],
        [(652, 460), (684, 465), (708, 461), (724, 455), (718, 469), (704, 481), (688, 485), (670, 481), (658, 472)],
        [(754, 419.6), (761.6, 405), (762, 394), (768, 387), (780, 386), (794, 393), (804, 406), (807.6, 422), (807.6, 438.4), (794, 438), (776, 433)],
        [(759, 456), (780, 461), (800, 460), (794, 469), (782, 472.4), (770, 469)])]}, 'base': HMYZ, 'eyes': [{'ell': (690.8, 432.2, 23, 24.3), 'in': 1},
        {'poly': [(774, 409.3), (777.3, 404.7), (782.7, 403.3), (788.7, 406), (793.3, 414), (796, 425), (795.3, 436), (792.7, 445), (788.7, 447.3), (786, 438.3), (782, 426), (777.3, 416)], 'grow': 2, 'in': -1, 'kuze': (801, 430)}]},
    'hnizdo-vazka-4': {'bez_pozadi': ('zavrene', 'stastne', 'smutne', 'velke')},
    'hnizdo-vazka-3': {'make': ('zavrene', 'stastne', 'velke'), 'base': HMYZ, 'eyes': [{'ell': (679, 427.5, 32, 33), 'in': 1},
        {'poly': [(770.3, 399.3), (775.3, 396), (785.3, 394.7), (794.7, 397.7), (800.3, 406), (802.7, 419.3), (801.3, 432.7), (797, 443.3), (790.3, 450), (786, 449.3), (778, 444.3), (777.7, 429.3), (775.3, 414.3)], 'grow': 2, 'in': -1, 'kuze': (806, 426)}]},
    'hnizdo-rumenice-2': {'make': ('zavrene', 'stastne'), 'base': TMAVA, 'eyes': [{'ell': (675.7, 472.2, 25.1, 25.2)}]},
    'hnizdo-rumenice-3': {'make': ('zavrene', 'stastne'), 'base': TMAVA, 'eyes': [{'ell': (694.7, 468.7, 25.1, 25.7)}]},
    'hnizdo-rumenice-4': {'make': ('stastne', 'velke'), 'base': HMYZ, 'eyes': [{'ell': (694.2, 468.3, 24.6, 24.5)}]},
    'hnizdo-rumenice-5': {'make': ('zavrene', 'stastne'), 'zdroj': {'smutne': [(658, 405, 732, 512), (706, 490, 744, 518)]}, 'barva': {'smutne': [(
        [(672, 470), (674, 457), (681, 445), (692, 439), (704, 443), (712, 450), (715, 460), (694, 465.5)], (724, 480))]}, 'base': TMAVA, 'eyes': [{'ell': (697.5, 471.5, 19.5, 20)}]},
    'hnizdo-rohac-4': {'make': ('zavrene', 'stastne'), 'base': TMAVA, 'zdroj': {e: [(748, 420, 800, 500)] for e in ('zavrene', 'stastne')}, 'eyes': [{'ell': (664.9, 469.2, 23.4, 24.5)}]},
    'hnizdo-rohac-5': {'make': ('zavrene', 'stastne'), 'base': TMAVA, 'zdroj': {e: [(748, 420, 800, 500)] for e in ('zavrene', 'stastne')}, 'eyes': [{'ell': (664.6, 469.4, 23.6, 24.6)}],
        'oblouk': {'zavrene': [(748, 460), (753, 469), (762, 473), (771, 470.5), (776.5, 463)], 'stastne': [(746.5, 471), (749, 456), (757.5, 448), (767, 452.5), (773, 466)]}},
    # Dospělý vrabec: zdroj dal zavřenému a šťastnému oku světlou skvrnu přes černou pásku, oko leží celé v černém peří
    'hnizdo-vrabec-5': {'make': ('zavrene', 'stastne'), 'base': TMAVA, 'eyes': [{'ell': (596.5, 259.2, 27.6, 27.6)}]},
    # Mláďata fénixe a krtníka: zdroj dal zavřeným očím žlutá a tmavě zelená víčka (vypadala jako brýle), řasy zůstanou ze zdroje. Fénix má
    # hlavu vlevo oranžovou a vpravo do červena, každé víčko tedy podle svého místa. Krtník má víčko o kousek tmavší než obličej a pusu z těla
    'hnizdo-fenix-1': {'barva': {'zavrene': [
        ([(445.3, 435.9), (448.1, 410.1), (441.3, 385.1), (425.9, 364.3), (404, 350.5), (378.5, 345.7), (353, 350.5), (331.1, 364.3), (315.7, 385.1), (308.9, 410.1), (311.7, 435.9), (312, 436), (325, 448), (345, 462), (380, 471), (412, 466), (432, 454), (441, 440)], (456, 372)),
        ([(701.7, 436.1), (704.6, 410.1), (697.8, 384.9), (682.3, 363.9), (660.2, 350), (634.5, 345.2), (608.8, 350), (586.7, 363.9), (571.2, 384.9), (564.4, 410.1), (567.3, 436.1), (572, 441), (585, 456), (608, 467), (635, 471), (662, 466), (682, 455), (695, 440)], (556, 372))]}},
    'hnizdo-krtnik-1': {'zdroj': {'zavrene': [(300, 366, 480, 527), (545, 366, 725, 527)]}, 'barva': {'zavrene': [
        ([(456.6, 475.4), (459.4, 450), (452.7, 425.4), (437.5, 404.8), (415.9, 391.2), (390.8, 386.5), (365.7, 391.2), (344.1, 404.8), (328.9, 425.4), (322.2, 450), (325, 475.4), (326, 476), (340, 492), (362, 505), (391, 510), (420, 505), (442, 492), (455, 476)], (170, 210, 179)),
        ([(699.3, 475.4), (702.1, 450), (695.4, 425.4), (680.2, 404.8), (658.6, 391.2), (633.5, 386.5), (608.4, 391.2), (586.8, 404.8), (571.6, 425.4), (564.9, 450), (567.7, 475.4), (569, 476), (583, 492), (605, 505), (634, 510), (663, 505), (685, 492), (698, 476)], (170, 210, 179))]}},
    # Zdroj překreslil i zobák o pár bodů vedle (při mrknutí a úsměvu poskočil a v barvách kolem něj zbyl hnědý klínek), berou se jen oči
    'hnizdo-hipogryf-2': {'zdroj': {'zavrene': [(196, 180, 298, 251), (196, 251, 292, 264), (196, 264, 286, 306), (351, 180, 462, 266),
                                                 (355, 266, 462, 278), (362, 278, 462, 286), (369, 286, 462, 300)]}},
    'hnizdo-pustovka-5': {'zdroj': {'zavrene': [(220, 169, 404, 373), (468, 169, 632, 409)]}},
    'hnizdo-vyrecek-5': {'zdroj': {'stastne': [(292, 226, 444, 378), (292, 366, 428, 438), (532, 226, 676, 378), (544, 366, 676, 438)]}},
    # Žlutá a oranžová duhovka, kterou zdroj nechal kolem čáry šťastného (zavřeného) oka: barva víčka ze zavřených očí, žlutá čára tmavě
    'hnizdo-vyrecek-4': {'duhovka': {'stastne': [((280, 236, 402, 350), (197, 159, 124), (25, 36)), ((468, 236, 600, 350), (197, 159, 124), (25, 36))]}},
    'hnizdo-snezna-5': {'duhovka': {'stastne': [((346, 316, 466, 374), None, (11, 26)), ((550, 316, 672, 374), None, (11, 26))]}},
    'hnizdo-snezna-2': {'duhovka': {'zavrene': [((346, 350, 470, 430), (252, 250, 246), (8, 26)), ((554, 350, 680, 430), (252, 250, 246), (8, 26))]}},
    'hnizdo-sycek-2': {'duhovka': {'stastne': [((376, 310, 440, 344), None, (26, 38)), ((580, 306, 640, 344), None, (26, 38))]}},
    'hnizdo-sycek-3': {'duhovka': {'stastne': [((284, 270, 408, 390), (232, 191, 152), (28, 37)), ((496, 270, 640, 390), (232, 191, 152), (28, 37))]}},
    'hnizdo-sycek-4': {'duhovka': {'stastne': [((300, 262, 398, 344), (230, 186, 146), (31, 42)), ((476, 262, 582, 344), (230, 186, 146), (31, 42))]}},
    'hnizdo-kalous-1': {'duhovka': {'stastne': [((370, 340, 436, 372), None, (26, 38)), ((584, 340, 644, 372), None, (26, 38))]}},
    'hnizdo-vyr-1': {'duhovka': {'stastne': [((344, 312, 464, 376), None, (18, 44)), ((556, 312, 676, 376), None, (18, 44))]}},
    'hnizdo-krahujova-1': {'duhovka': {'stastne': [((322, 296, 456, 400), (240, 230, 216), (12, 30)), ((560, 296, 700, 400), (240, 230, 216), (12, 30))]}},
    'hnizdo-krahujova-4': {'duhovka': {'stastne': [((280, 256, 366, 330), (252, 243, 232), (12, 22)), ((434, 256, 522, 330), (252, 243, 232), (12, 22))]}},
    'hnizdo-bradaty-2': {'duhovka': {'stastne': [((314, 300, 414, 392), (161, 152, 148), (8, 26)), ((508, 300, 626, 392), (161, 152, 148), (8, 26))]}},
    'hnizdo-bradaty-4': {'duhovka': {'stastne': [((310, 276, 396, 350), (135, 125, 122), (8, 26)), ((470, 276, 566, 350), (135, 125, 122), (8, 26))],
                                     'zavrene': [((310, 310, 392, 356), (154, 143, 143), (8, 26)), ((470, 310, 552, 356), (154, 143, 143), (8, 26))]}},
    # Obě oči v jedné masce: pootevřené oko (mrk) dělil ostrý řez, u sýce rousného 4 vedl přímo okem
    'hnizdo-rousny-4': {'zdroj': {'zavrene': [(240, 165, 404, 365), (464, 205, 624, 365)]}},
    'hnizdo-kulisek-5': {'duhovka': {'zavrene': [((298, 334, 388, 392), (226, 200, 170), (30, 42)), ((468, 334, 566, 392), (226, 200, 170), (30, 42))]}},
    'hnizdo-kulisek-2': {'zdroj': {'zavrene': [(312, 216, 464, 420), (548, 216, 700, 420)]}},
    'hnizdo-rousny-5': {'zdroj': {'zavrene': [(276, 241, 372, 358), (368, 255, 392, 358), (470, 253, 496, 358), (492, 237, 604, 358)]}, 'barva': {'zavrene': [
        ([(290, 275), (289, 288), (304, 300), (316, 306), (332, 310), (354, 310), (372, 305), (378, 307), (374, 287), (366, 273),
        (351, 259), (339, 253), (331, 251), (314, 251), (305, 254), (298, 260)], (226, 212, 194)),
        ([(585, 279), (581, 268), (577, 261), (574, 259), (573, 255), (563, 250), (552, 247), (530, 247), (510, 255), (494, 269),
        (484, 286), (480, 299), (480, 305), (489, 304), (513, 309), (542, 307), (555, 303), (567, 297), (580, 287),
        (585, 285)], (226, 212, 194)),
        ([(267, 284), (267, 369), (359, 369), (362, 366), (363, 369), (369, 369), (375, 359), (375, 334), (369, 334), (372, 318),
        (346, 325), (330, 325), (318, 322), (302, 313), (291, 300), (287, 299), (272, 284)], (245, 238, 229)),
        ([(613, 284), (600, 284), (589, 294), (583, 296), (569, 311), (545, 322), (517, 324), (484, 316), (485, 324), (491, 336),
        (483, 334), (483, 368), (488, 369), (489, 366), (492, 369), (497, 369), (498, 366), (501, 369), (613, 369)], (245, 238, 229))]}},
    'hnizdo-blakiston-4': {'barva': {'stastne': [
        ([(337, 255), (337, 261), (342, 263), (355, 254), (371, 251), (386, 256), (400, 268), (404, 266), (404, 261), (401, 255),
        (395, 254), (385, 244), (386, 241), (383, 243), (368, 236), (367, 234), (359, 235), (352, 239)], (205, 155, 109)),
        ([(560, 250), (547, 236), (542, 233), (532, 230), (522, 231), (503, 240), (505, 243), (500, 248), (494, 248), (484, 260),
        (484, 266), (489, 268), (502, 256), (521, 249), (537, 250), (558, 260), (560, 258)], (205, 155, 109))]}},
    'hnizdo-golias-3': {'make': ('zavrene', 'stastne'), 'base': {**HMYZ, 'w': 10}, 'eyes': [{'ell': (346.4, 582, 46.3, 46.8), 'in': -1}]},
    'hnizdo-golias-4': {'make': ('zavrene', 'stastne'), 'base': HMYZ, 'eyes': [{'ell': (706, 507.6, 24.8, 25.4)}]},
    'hnizdo-golias-5': {'make': ('zavrene', 'stastne'), 'barva': {'smutne': [(
        [(677, 508), (679, 493), (688, 481), (702, 475), (718, 474), (727, 479), (735, 490), (716, 498.5), (700, 505)], (745, 485))]}, 'base': HMYZ, 'eyes': [{'ell': (705.8, 507.9, 24.8, 25.2)}]},
    'hnizdo-tesarik-5': {'make': ('zavrene', 'stastne'), 'base': {**HMYZ, 'skin_tol': 26}, 'eyes': [{'ell': (723.8, 448, 21.8, 23.4)}]},
    # Světluška a pštros ve fázi 3: zdroj zavřených očí posunul pusu a zobák, řez mrknutí (levé oko z těla) vedl přes ně a zlomil je
    'hnizdo-svetluska-3': {'zdroj': {'zavrene': [(320, 425, 379, 505), (432, 425, 505, 505)]}},
    'hnizdo-pstros-3': {'zdroj': {'zavrene': [
        (250, 90, 366, 196), (250, 196, 359, 202), (250, 202, 353, 207), (250, 207, 348, 212), (250, 212, 344, 216), (250, 216, 340, 220),
        (250, 220, 335, 224), (250, 224, 329, 228), (250, 228, 318, 231),
        (388, 90, 540, 196), (404, 196, 540, 206), (414, 206, 540, 214), (424, 214, 540, 222), (436, 222, 540, 228)]},
        # pod řasami zbyl proužek hnědé duhovky a bělma, oko vypadalo pootevřené
        'vypln': {'zavrene': [([(341, 201), (334, 206), (328, 208), (320, 208.6), (312, 207.4), (306, 205.4), (301, 207), (297.5, 209.5),
            (297.5, 216.5), (301, 218), (305, 221), (311, 224), (317, 224.6), (324, 223), (330, 219), (334, 213.6), (338, 206.6)], (203, 173, 159)),
            ([(417.5, 201.5), (424, 205), (432, 207.6), (440, 208.8), (450, 209), (460, 208), (469, 206.6), (474, 210), (479, 212.4), (485, 214.6),
            (484.6, 218), (476, 220), (470, 222.8), (462, 225.2), (454, 226), (446, 225), (438, 222), (430, 217), (424, 211), (420, 205)], (201, 171, 157))]}},
    'hnizdo-svetluska-1': {'make': ('zavrene', 'stastne'), 'base': {**HMYZ, 'skin_tol': 18}, 'eyes': [{'ell': (635.4, 482, 30.2, 31.4), 'in': 1}, {'ell': (744.1, 471.1, 22.9, 27.9), 'in': -1}]},
    'hnizdo-tarantule-4': {'make': ('stastne', 'velke'), 'base': HMYZ, 'eyes': [{'ell': (584.3, 453.6, 37.3, 39.4), 'in': 1}, {'ell': (706.7, 434.5, 25.8, 34.7), 'in': -1, 'sparks': [(-0.3, -0.1, 0.32, 'star')]}]},
    'hnizdo-snek-3': {'mouth': [(743.7, 509), (753.7, 519), (767, 522.7), (781.2, 517.7), (791.2, 507)], 'frown': [(745, 520), (754, 511.5), (767, 508), (781, 511), (790, 519.5)], 'zdroj': {'smutne': [(620, 230, 890, 370)]}},
    'hnizdo-snek-4': {'mouth': [(744, 509.7), (753.5, 519), (766.5, 522.5), (781, 517.2), (791, 507.2)], 'frown': [(745, 520), (754, 511.5), (767, 508), (781, 511), (790, 519.5)], 'zdroj': {e: [(620, 230, 890, 370)] for e in ('smutne', 'velke')}},
}
for _n, _e in EYES.items(): _e.setdefault('eyes', [])


# --- kreslení ---
def spline(pts, n=24, closed=False):
    """Hladká křivka (Catmull-Rom) přes body."""
    p = np.array(pts, np.float64)
    if closed: q = np.vstack([p[-1], p, p[0], p[1]])
    else: q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = []
    for a, b, c, d in zip(q[:-3], q[1:-2], q[2:-1], q[3:]):
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.vstack(out)
    return out if closed else np.vstack([out, p[-1:]])


class Window:
    """Výřez obrázku, ve kterém se kreslí (x0, y0 = levý horní roh, w, h)."""
    def __init__(self, pts, shape, pad):
        p = np.array(pts)
        self.x0, self.y0 = max(0, int(p[:, 0].min() - pad)), max(0, int(p[:, 1].min() - pad))
        self.x1, self.y1 = min(shape[1], int(p[:, 0].max() + pad)), min(shape[0], int(p[:, 1].max() + pad))
        self.w, self.h = self.x1 - self.x0, self.y1 - self.y0
        self.sl = (slice(self.y0, self.y1), slice(self.x0, self.x1))
        yy, xx = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32)
        self.xx, self.yy = xx, yy

    def _pts(self, p):
        # střed bodu obrázku (x, y) leží v převzorkovaném plátně na (x + 0,5) · SS
        return np.round((np.asarray(p, np.float64) - [self.x0, self.y0] + 0.5) * SS * 16).astype(np.int32)

    def _down(self, big):
        return cv2.resize(big, (self.w, self.h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

    def fill(self, poly):
        big = np.zeros((self.h * SS, self.w * SS), np.uint8)
        cv2.fillPoly(big, [self._pts(poly)], 255, shift=4)
        return self._down(big)

    def stroke(self, path, w, ends=(0.45, 0.45), taper=0.22):
        """Čára s kulatými konci: tloušťka w, ke koncům se na délce taper zúží na podíl ends (začátek, konec)."""
        big = np.zeros((self.h * SS, self.w * SS), np.uint8)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(path, axis=0).T))]
        t = np.linspace(0, d[-1], max(8, int(d[-1] * 3)))
        x, y = np.interp(t, d, path[:, 0]), np.interp(t, d, path[:, 1])
        s = t / d[-1]
        k = np.minimum(ends[0] + (1 - ends[0]) * np.clip(s / taper, 0, 1) ** 0.7, ends[1] + (1 - ends[1]) * np.clip((1 - s) / taper, 0, 1) ** 0.7)
        for (px, py), r in zip(self._pts(np.c_[x, y]), w / 2 * k * SS):
            cv2.circle(big, (int(px), int(py)), int(round(r * 16)), 255, -1, shift=4)
        return self._down(big)


def mix(rgb, a, color):
    a = a[..., None] if a.ndim == 2 else a
    return rgb * (1 - a) + np.asarray(color, np.float32) * a


def luma(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def skin_fill(rgb, mask, block=None):
    """Kůže místo oka: body masky dostanou plynulý přechod barev z jejího okraje (Laplaceova rovnice). Body block (obrys hlavy,
    odlesk) barvu nedávají, od nich se nic nešíří."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    h, w = mask.shape
    block = np.zeros_like(mask) if block is None else block & ~mask
    idx = -np.ones(mask.shape, int)
    ys, xs = np.nonzero(mask)
    idx[ys, xs] = np.arange(len(ys))
    rows, cols, vals, diag, rhs = [], [], [], np.zeros(len(ys)), np.zeros((len(ys), 3))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ny, nx = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1)
        ok = ~block[ny, nx]
        inner = ok & mask[ny, nx]
        rows.append(np.nonzero(inner)[0]); cols.append(idx[ny, nx][inner]); vals.append(-np.ones(inner.sum()))
        edge = ok & ~mask[ny, nx]
        rhs[edge] += rgb[ny[edge], nx[edge]]
        diag += ok
    n = np.arange(len(ys))
    A = coo_matrix((np.r_[np.concatenate(vals), np.maximum(diag, 1e-3)], (np.r_[np.concatenate(rows), n], np.r_[np.concatenate(cols), n]))).tocsr()
    out = rgb.copy()
    for c in range(3): out[ys, xs, c] = spsolve(A, rhs[:, c])
    return out


class Eye:
    def __init__(self, spec, base, body):
        self.s = s = {**DEFAULT, **base, **spec}
        if 'ell' in s:
            cx, cy, rx, ry = s['ell']
            t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
            self.poly = np.c_[cx + rx * np.cos(t), cy + ry * np.sin(t)]
            self.c, self.r = (cx, cy), (rx, ry)
        else:
            self.poly = spline(s['poly'], 8, closed=True)
            lo, hi = self.poly.min(0), self.poly.max(0)
            self.c, self.r = s.get('c', tuple((lo + hi) / 2)), s.get('r', tuple((hi - lo) / 2))
        self.win = Window(self.poly, body.shape, 34 + 1.4 * max(self.r))
        self.B = body[self.win.sl].astype(np.float32)
        self.eye = self.win.fill(self.poly)
        out = cv2.distanceTransform((self.eye <= 0.02).astype(np.uint8), cv2.DIST_L2, 5)
        self.hole = out <= s['grow']
        self.soft = np.clip((s['grow'] - out) / 2 + 0.25, 0, 1).astype(np.float32)  # měkký přechod dopočítané kůže do těla
        # Barva čáry = tmavý obrys oka tohoto těla (u vzorů jiná než u původního)
        rim = (self.eye > 0.9) & (cv2.erode((self.eye > 0.9).astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)
        L = luma(self.B)
        dark = rim & (L <= np.percentile(L[rim], 45))
        self.line = np.array(s['line'], np.float32) if 'line' in s else np.median(self.B[dark], axis=0)
        # Obrys hlavy, krémový okraj a výrazné odlesky těsně u oka kůži nedávají
        ring = cv2.dilate(self.hole.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~self.hole
        med = np.median(self.B[ring], axis=0)
        far = np.abs(self.B - med).max(axis=2) > s.get('skin_tol', 70)
        self.skin = skin_fill(self.B, self.hole, far)
        if 'kuze' in s:  # malé oko těsně u obrysu: barva víčka z jednoho místa kůže
            x, y = s['kuze']
            self.skin[self.hole] = np.median(body[y - 2:y + 3, x - 2:x + 3].reshape(-1, 3), axis=0)

    def uv(self, pts, mirror=False):
        k = self.s['in'] if mirror else 1
        return np.array([(self.c[0] + k * u * self.r[0], self.c[1] + v * self.r[1]) for u, v in pts])

    def lid(self, alpha, top=True):
        """Víčko v barvě hlavy: jemně vypouklé (světlejší nad středem) a s měkkým záhybem podél horního kraje oka."""
        s, w = self.s, self.win
        out = self.skin.copy()
        if s['bulge']:
            cx, cy = self.c[0] - 0.1 * self.r[0], self.c[1] - 0.18 * self.r[1]
            g = np.exp(-((w.xx - cx) / (0.62 * self.r[0])) ** 2 - ((w.yy - cy) / (0.5 * self.r[1])) ** 2)
            out = out + (255 - out) * (s['bulge'] * g * self.eye)[..., None]
        if s['crease'] and top:
            arc = spline(self.uv([(-0.9, -0.28), (-0.55, -0.72), (0, -0.92), (0.55, -0.72), (0.9, -0.28)]))
            c = w.stroke(arc, s['w'] * 0.42, (0.2, 0.2), 0.4)
            out = mix(out, c * s['crease'], self.line * 0.6 + self.skin * 0.4)
        return mix(self.B, alpha, out) if alpha is not None else out

    def zavrene(self):
        out = self.lid(self.soft)
        return mix(out, self.win.stroke(spline(self.uv(self.s['closed'], True)), self.s['w'], self.s['ends']), self.line)

    def stastne(self):
        out = mix(self.B, self.soft, self.skin)
        return mix(out, self.win.stroke(spline(self.uv(self.s['happy'], True)), self.s['w'] * self.s['happy_w'], (0.8, 0.8)), self.line)

    def smutne(self):
        s, w = self.s, self.win
        edge = spline(self.uv(s['sad'], True))
        # Víčko = vše z oka nad jeho hranou (i s obrysem oka)
        far = np.array([[self.c[0] + s['in'] * 3 * self.r[0], self.c[1] - 4 * self.r[1]], [self.c[0] - s['in'] * 3 * self.r[0], self.c[1] - 4 * self.r[1]]])
        e0 = edge[0] + (edge[0] - edge[3]) * 40
        e1 = edge[-1] + (edge[-1] - edge[-4]) * 40
        above = w.fill(np.vstack([e0, edge, e1, far[::-1]]))
        out = self.lid(above * self.soft)
        # Obrys oka na okraji víčka zůstane naznačený slabou linkou, ať má víčko tvar
        rim = np.clip(self.eye - w.fill((self.poly - self.c) * (1 - 2.2 / min(self.r)) + self.c), 0, 1) * above
        out = mix(out, rim * s.get('lid_rim', 0.35), self.line * 0.6 + self.skin * 0.4)
        out = mix(out, w.stroke(edge, s['w'] * 0.95, (0.6, 0.6)), self.line)
        if s['brow']: out = mix(out, w.stroke(spline(self.uv(s['brow'], True)), s['w'] * s['brow_w'], (0.75, 0.3), 0.4), self.line)
        if s['tear']: out = self.tear(out, *s['tear'])
        return out

    def tear(self, out, u, v, size):
        """Slza na spodním kraji oka: světle modrá kapka s tmavším okrajem a odleskem."""
        w, r = self.win, size * self.r[1]
        cx, cy = self.uv([(u, v)], True)[0]
        t = np.linspace(0, 2 * np.pi, 64, endpoint=False)
        drop = np.c_[cx + 1.05 * r * np.sin(t) * (1 - 0.42 * np.maximum(np.cos(t), 0) ** 2), cy - r * np.cos(t) * np.where(np.cos(t) > 0, 1.25, 0.9)]
        body = w.fill(drop)
        inner = w.fill((drop - [cx, cy]) * 0.74 + [cx, cy])
        out = mix(out, body * 0.95, (112, 150, 168))
        shade = np.clip((w.yy - (cy - r)) / (2 * r), 0, 1)[..., None]
        out = out * (1 - inner[..., None]) + (np.array([172, 208, 220]) * (1 - shade) + np.array([214, 236, 242]) * shade) * inner[..., None]
        a = np.linspace(0, 2 * np.pi, 40)
        return mix(out, w.fill(np.c_[cx - 0.3 * r + 0.2 * r * np.cos(a), cy - 0.1 * r + 0.26 * r * np.sin(a)]), (255, 255, 255))

    def velke(self):
        """Vlastní oko zvětšené kolem středu (duhovka i kresba vzoru zůstanou) a jiskry navíc."""
        s, w = self.s, self.win
        k = s['big']
        cx, cy = self.c[0] - w.x0, self.c[1] - w.y0
        tx, ty = s['big_at'][0] * self.r[0], s['big_at'][1] * self.r[1]
        M = np.float32([[k, 0, cx - k * cx + tx], [0, k, cy - k * cy + ty]])
        big = cv2.warpAffine(self.B, M, (w.w, w.h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 255)
        a = w.fill((self.poly - self.c) * k + self.c + [tx, ty])
        out = mix(mix(self.B, self.soft, self.skin), a, big)
        for u, v, size, kind in s['sparks']:
            px, py = self.c[0] + s['in'] * u * self.r[0] * k + tx, self.c[1] + v * self.r[1] * k + ty
            r = size * min(self.r) * k
            t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
            # čtyřcípá hvězda s prohnutými hranami (superelipsa), nebo kulatý odlesk
            rad = r * 1.3 * (np.abs(np.cos(t)) ** 0.62 + np.abs(np.sin(t)) ** 0.62) ** (-1 / 0.62) if kind == 'star' else r
            out = mix(out, w.fill(np.c_[px + rad * np.sin(t), py - rad * np.cos(t)]), (255, 253, 250))
        return out


def frown(body, spec):
    """Smutná pusa: čára úsměvu se zakryje kůží a nakreslí se oblouček dolů."""
    path = spline(spec['mouth'])
    win = Window(np.vstack([path, spec['frown']]), body.shape, 24)
    B = body[win.sl].astype(np.float32)
    line = win.stroke(path, spec.get('mouth_w', 7) + 5, (1, 1))
    color = np.median(B[win.stroke(path, 3, (1, 1)) > 0.95], axis=0)
    out = skin_fill(B, line > 0.02)
    return win, mix(out, win.stroke(spline(spec['frown']), spec.get('mouth_w', 7), (0.85, 0.85)), color)


def boxes(rects, shape, soft=2.5):
    """Měkká maska obdélníků (x0, y0, x1, y1)."""
    m = np.zeros(shape[:2], np.float32)
    for x0, y0, x1, y1 in rects: m[max(0, y0):y1, max(0, x0):x1] = 1
    return cv2.GaussianBlur(m, (0, 0), soft)


def no_background(src):
    """1 uvnitř samolepky zdroje, 0 v jeho pozadí (#2d3034 souvislé s okrajem obrázku) i s kouskem okraje."""
    near = (np.abs(src - np.array([45, 48, 52])).max(axis=2) <= 40).astype(np.uint8)
    count, labels = cv2.connectedComponents(near)
    edge = set(np.unique(np.r_[labels[0], labels[-1], labels[:, 0], labels[:, -1]])) - {0}
    out = cv2.dilate(np.isin(labels, list(edge)).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    return 1 - cv2.GaussianBlur(out.astype(np.float32), (0, 0), 1.2)


def recolor(expr, poly, at):
    """Víčko cizí barvy ve zdroji výrazu převedené do barvy hlavy: uvnitř mnohoúhelníku se odstín nahradí odstínem hlavy v bodě at
    (nebo přímo barvou RGB) a jas se posune na její jas. Kresba víčka (stín, odlesk, šupiny) zůstane, tmavé čáry se nemění."""
    win = Window(poly, expr.shape, 6)
    if len(at) == 3: skin = np.array(at, np.float32)
    else: skin = np.median(expr[at[1] - 6:at[1] + 7, at[0] - 6:at[0] + 7].reshape(-1, 3), axis=0).astype(np.float32)
    lab = cv2.cvtColor((expr[win.sl] / 255).astype(np.float32), cv2.COLOR_RGB2Lab)
    s = cv2.cvtColor((skin / 255).reshape(1, 1, 3), cv2.COLOR_RGB2Lab)[0, 0]
    a = win.fill(np.array(poly, np.float64))
    lid = (a > 0.9) & (lab[..., 0] > 26)
    l0 = float(np.median(lab[..., 0][lid]))
    w = cv2.GaussianBlur(a, (0, 0), 0.8) * np.clip((lab[..., 0] - 14) / 12, 0, 1)
    new = np.dstack([s[0] + (lab[..., 0] - l0) * 0.55 + 3, np.full(a.shape, s[1], np.float32), np.full(a.shape, s[2], np.float32)])
    new[..., 0] = np.minimum(new[..., 0], np.maximum(lab[..., 0], s[0] + 3))
    out = expr.copy()
    out[win.sl] = cv2.cvtColor((lab * (1 - w[..., None]) + new * w[..., None]).astype(np.float32), cv2.COLOR_Lab2RGB) * 255
    return out


INK = (52, 12, 20)  # vínová čára zavřeného oka ve zdrojích sov


def iris_rest(expr, rect, color, span):
    """Zbytek žluté duhovky ve zdroji výrazu (sovy se šťastnýma očima): v obdélníku rect (x0, y0, x1, y1) se body žlutější než span
    (od, do v ose b barvy Lab) převedou do barvy víčka color (RGB). Kresba víčka zůstane slabě, přechod do tmavé čáry čistě.
    color None = žlutá čára místo tmavé: dostane barvu čáry (span platí pro sytost)."""
    x0, y0, x1, y1 = rect
    line = cv2.cvtColor((np.array(INK, np.float32) / 255).reshape(1, 1, 3), cv2.COLOR_RGB2Lab)[0, 0]
    lab = cv2.cvtColor((expr[y0:y1, x0:x1, :3] / 255).astype(np.float32), cv2.COLOR_RGB2Lab)
    ramp = lambda v, a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
    w = ramp(np.hypot(lab[..., 1], lab[..., 2]) if color is None else lab[..., 2], *span)
    if color is None: new = np.broadcast_to(line, lab.shape)
    else:
        skin = cv2.cvtColor((np.array(color, np.float32) / 255).reshape(1, 1, 3), cv2.COLOR_RGB2Lab)[0, 0]
        ref = float(np.median(lab[..., 0][w > 0.9]))
        light = ramp(lab[..., 0], 25, ref * 0.8)[..., None]
        new = line * (1 - light) + (skin + np.dstack([(lab[..., 0] - ref) * 0.35, np.zeros(w.shape), np.zeros(w.shape)])) * light
    out = expr.copy()
    out[y0:y1, x0:x1, :3] = cv2.cvtColor((lab * (1 - w[..., None]) + new * w[..., None]).astype(np.float32), cv2.COLOR_Lab2RGB) * 255
    return out


def spec_of(name, vzor=''):
    spec = EYES.get(name)
    return {**spec, **spec.get('vzory', {}).get(vzor, {})} if spec and vzor else spec


def own_spec(name):
    """Má předpis i pro původní tělo (ne jen odchylku pro vzor)?"""
    return any(k not in ('eyes', 'vzory') for k in EYES.get(name, {}))


def fill(rgb, poly, color):
    """Mnohoúhelník (px zdroje, i desetiny) přetřený jednou barvou s měkkým okrajem."""
    big = np.zeros((rgb.shape[0] * 4, rgb.shape[1] * 4), np.uint8)
    cv2.fillPoly(big, [np.round(np.array(poly) * 4 + 1.5).astype(np.int32)], 255)
    m = cv2.resize(big, rgb.shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return mix(rgb, cv2.GaussianBlur(m, (0, 0), 0.6), np.broadcast_to(np.array(color, np.float32), rgb.shape))


def source(name, expr, rgb, load=None):
    """Zdroj výrazu z generátoru s víčky přebarvenými podle hlavy (klíč barva) a s pusou z jiného zdroje (klíč pusa: název zdroje
    a mnohoúhelník, barva se srovná podle okraje). load(název) = načtení zdroje."""
    if load and expr in (spec_of(name) or {}).get('pusa', {}):
        other, poly = spec_of(name)['pusa'][expr]
        new, m = load(other), np.zeros(rgb.shape[:2], np.uint8)
        cv2.fillPoly(m, [np.array(poly, np.int32)], 1)
        ring = (cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0) & (cv2.erode(m, np.ones((5, 5), np.uint8)) == 0) & (luma(rgb) > 90) & (luma(new) > 90)
        rgb = mix(rgb, cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6), new + np.median((rgb - new)[ring], axis=0))
    for poly, at in (spec_of(name) or {}).get('barva', {}).get(expr, []): rgb = recolor(rgb, poly, at)
    for poly, color in (spec_of(name) or {}).get('vypln', {}).get(expr, []): rgb = fill(rgb, poly, color)
    for args in (spec_of(name) or {}).get('duhovka', {}).get(expr, []): rgb = iris_rest(rgb, *args)
    return rgb


def make(name, expr, body, vzor=''):
    """Výraz složený z těla: (RGB float 1024², maska 0–1), nebo None, když se u těla bere zdroj z generátoru."""
    spec = spec_of(name, vzor)
    sad = expr == 'smutne' and spec and 'mouth' in spec
    if not spec or expr not in spec.get('make', ()) and not sad: return None
    out = body.astype(np.float32).copy()
    for e in spec['eyes'] if expr in spec.get('make', ()) else []:
        eye = Eye(e, spec.get('base', {}), out)
        out[eye.win.sl] = getattr(eye, expr)()
    if sad:
        win, part = frown(out, spec)
        out[win.sl] = part
    diff = (np.abs(out - body).max(axis=2) > 1.5).astype(np.uint8)
    mask = cv2.dilate(diff, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    return out, cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2)


def layer(name, expr, body, src, mask, vzor=''):
    """Vrstva výrazu: (RGB, maska). src = zdroj výrazu (u vzoru už v jeho barvách), mask = maska změněných očí. Klíč zdroj omezí zdroj
    na obdélníky (pusa a zbytek hlavy zůstanou z těla), klíč make nahradí zdroj očima složenýma z těla."""
    spec = spec_of(name, vzor)
    if not spec: return body * (1 - mask[..., None]) + src * mask[..., None], mask
    own = make(name, expr, body, vzor)
    if expr in spec.get('celek', {}): mask = np.maximum(mask, boxes(spec['celek'][expr], mask.shape))
    if expr in spec.get('bez_pozadi', ()): mask = mask * no_background(src)
    rects = spec.get('zdroj', {}).get(expr)
    if rects: mask = mask * boxes(rects, mask.shape)
    elif expr in spec.get('make', ()): mask = np.zeros_like(mask)
    if expr in spec.get('zilky', {}):  # světlé teplé žilky vzoru v mnohoúhelníku zůstanou z těla
        area = np.zeros(mask.shape, np.uint8)
        cv2.fillPoly(area, [np.array(spec['zilky'][expr], np.int32)], 1)
        vein = np.clip((body[..., 0] - body[..., 2] - 12) / 26, 0, 1) * np.clip((luma(body) - 66) / 14, 0, 1)
        mask = mask * (1 - vein * cv2.GaussianBlur(area.astype(np.float32), (0, 0), 1))
    rgb = body * (1 - mask[..., None]) + src * mask[..., None]
    if expr in spec.get('oblouk', {}):  # vzdálené oko, jehož čára ve zdroji splývá s hlavou, se obtáhne barvou čáry
        path, look = spline(spec['oblouk'][expr]), {**DEFAULT, **spec.get('base', {})}
        win = Window(path, body.shape, 16)
        a = win.stroke(path, look['w'] * (look['happy_w'] if expr == 'stastne' else 1), look['ends'])
        rgb[win.sl] = mix(rgb[win.sl], a, look['line'])
        mask[win.sl] = np.maximum(mask[win.sl], a)
    if own:
        rgb = rgb * (1 - own[1][..., None]) + own[0] * own[1][..., None]
        mask = np.maximum(mask, own[1])
    return rgb, mask


# --- osamělé tečky a čárky na lemu samolepky (docs/obrazky/103-vyrazy-opravy.md) ---
CREAM = np.array([251, 234, 212], np.float32)   # krémový lem
RIM = 40            # jak hluboko od průhledného okolí se lem hledá (bodů obrázku 512 × 512, zdroj 1024 má dvojnásobek)
SPECK_MAX = 150     # největší plocha tečky (bodů 512), větší kus je část tvora
SPECK_INK = 1.3     # nejmenší sytost tečky (plocha krát ztmavení, 1 = bod o 200 stupňů tmavší než lem), slabší v aplikaci není vidět
SPECK_DARK = 45     # nejtmavší bod tečky aspoň o tolik stupňů tmavší než lem (slabé stíny na lemu mají do 34, skutečné tečky od 64)


def pieces(mask):
    """Souvislé kusy masky (8 sousedů) jen s numpy: (popisky, [(číslo, plocha, x, y, šířka, výška)]). Spojují se úseky řádků."""
    d = np.diff(np.pad(mask.astype(np.int8), ((0, 0), (1, 1))), axis=1)
    ys, x0 = np.nonzero(d == 1)
    x1 = np.nonzero(d == -1)[1]
    parent = list(range(len(ys)))
    def root(i):
        while parent[i] != i: parent[i] = i = parent[parent[i]]
        return i
    first = np.searchsorted(ys, np.arange(mask.shape[0] + 1))
    a0, a1 = x0.tolist(), x1.tolist()
    for y in range(1, mask.shape[0]):
        i, j, iend, jend = first[y - 1], first[y], first[y], first[y + 1]
        while i < iend and j < jend:
            if a0[i] <= a1[j] and a0[j] <= a1[i]: parent[root(j)] = root(i)
            if a1[i] < a1[j]: i += 1
            else: j += 1
    labels, found = np.zeros(mask.shape, np.int32), {}
    for k, (y, a, b) in enumerate(zip(ys.tolist(), a0, a1)):
        n = root(k) + 1
        labels[y, a:b] = n
        f = found.setdefault(n, [0, a, y, b, y + 1])
        found[n] = [f[0] + b - a, min(f[1], a), f[2], max(f[3], b), y + 1]
    return labels, [(n, area, a, y, b - a, y1 - y) for n, (area, a, y, b, y1) in found.items()]


def specks(rgb, alpha, ink=SPECK_INK, pale=212):
    """Tečky a čárky, které leží samostatně na krémovém lemu nebo mimo tělo: [(maska, barva lemu kolem, x, y, plocha)] v bodech obrázku.
    Lem = světlé body dosažitelné z průhledného okolí nejvýš RIM bodů daleko, tečka = malý tmavší kus, který celý obklopuje lem nebo
    okolí (obrys těla souvisí s tělem, takže tečkou není). Měří se obrázek na krémovém podkladu: i poloprůhledný tmavý kraj je vidět.
    Najde i nevyříznutý zbytek pozadí uprostřed úzké mezery (mezi nohama, mezi paží a trupem)."""
    k = alpha.shape[0] / 512
    a = alpha[..., None] / 255
    flat = rgb * a + CREAM * (1 - a)
    lum = luma(flat)
    light = (lum > pale) & (flat[..., 0] > pale + 13)
    reach = alpha < 100
    for _ in range(int(RIM * k)):
        g = reach.copy()
        g[1:] |= reach[:-1]; g[:-1] |= reach[1:]; g[:, 1:] |= reach[:, :-1]; g[:, :-1] |= reach[:, 1:]
        g &= light | reach
        if (g == reach).all(): break
        reach = g
    rest = ~reach | (alpha < 100) & ~light
    labels, found = pieces(rest)
    out = []
    for n, area, x, y, w, h in found:
        if area > SPECK_MAX * k * k: continue
        m = int(4 * k)
        sl = np.s_[max(0, y - m):y + h + m, max(0, x - m):x + w + m]
        comp = labels[sl] == n
        rim = light[sl] & reach[sl] & (alpha[sl] > 200)
        color = np.median(rgb[sl][rim], axis=0) if rim.sum() >= 4 else CREAM
        dark = luma(color) - lum[sl][comp]
        if np.clip(dark, 0, None).sum() < ink * 200 * k * k or dark.max() < SPECK_DARK * ink / SPECK_INK: continue
        mask = np.zeros(alpha.shape, bool)
        mask[sl] = comp
        out.append((mask, color, round((x + w / 2) / k), round((y + h / 2) / k), area / k / k))
    return out


def clean_rim(rgb, alpha, name='', dy=0):
    """Obrázek bez osamělých teček na lemu: (RGB, měkká maska přebarvených míst 0–1). Co je v SPECKS_KEEP, je kresba a zůstane
    (dy = o kolik bodů se obrázek při uložení posune dolů)."""
    done, out = np.zeros(alpha.shape, np.float32), rgb
    # Uklízí se i to, co kontrola těsně nehlásí, a kousky, které s obrysem spojuje jen slabý stín
    spots = [s for pale in (212, 185) for s in specks(rgb, alpha, SPECK_INK / 2, pale) if not kept(name, s[2], s[3] + dy * 512 / alpha.shape[0])]
    for mask, color, *_ in spots:
        soft = np.clip(cv2.GaussianBlur(cv2.dilate(mask.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32), (0, 0), 1) * 1.4, 0, 1)
        near = np.abs(rgb - color).max(axis=2) < 60   # okraj obrysu těla vedle tečky se nepřebarví
        soft = np.where(mask | near, soft, 0)
        out = out * (1 - soft[..., None]) + color * soft[..., None]
        done = np.maximum(done, soft)
    return out, done


def clean_layer(name, body, alpha, rgb, mask, dy=0):
    """Vrstva výrazu bez teček a čárek, které na lemu těla přibyly: zdroj výrazu mívá lem o pár bodů užší než tělo a na kraji pak
    zůstaly zbytky jeho pozadí nebo přerušený obrys, případně kousek řasy nebo obrysu těla, který výraz nemá. (RGB, maska)"""
    over = mask[..., None]
    out, done = clean_rim(body * (1 - over) + rgb * over, alpha, name, dy)
    if not done.any(): return rgb, mask
    keep = np.clip(done * 1.5, 0, 1)
    full = np.maximum(mask, keep * (alpha / 255))
    # Barva vrstvy tak, aby po složení s tělem vyšel vyčištěný obrázek i na měkkém okraji masky
    flat = np.clip(body + (out - body) / np.maximum(full, 1e-3)[..., None], 0, 255)
    return np.where(done[..., None] > 0.002, flat, rgb), full


# Kresba na lemu, která tečkou není: (tělo, x, y, poloměr v bodech hotového obrázku, důvod). Platí pro tělo i všechny jeho výrazy.
# Prskavka dospělé želvičky výjimku nepotřebuje: tyčinka je velká a záře na hrotu světlá
SPECKS_KEEP = [
    ('hnizdo-salamandra-5', 280, 200, 12, 'jiskra odlétající od plamene'),
    ('hnizdo-palena-3', 128, 268, 16, 'chmýří, které mláděti při pelichání odstává'),
    ('hnizdo-pustovka-3', 152, 116, 16, 'chmýří, které mláděti při pelichání odstává'),
    ('hnizdo-pustovka-3', 118, 172, 16, 'chmýří, které mláděti při pelichání odstává'),
    ('hnizdo-sycek-3', 111, 301, 14, 'pírko, které mláděti při pelichání odstává'),
    ('hnizdo-americky-3', 130, 278, 14, 'pírko, které mláděti při pelichání odstává'),
]


def kept(name, x, y):
    return any((name == n or name.startswith(n + '-')) and (x - kx) ** 2 + (y - ky) ** 2 <= r * r for n, kx, ky, r, _ in SPECKS_KEEP)


# --- kontrola hotových vrstev ---
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAX_OUT = 14      # kolik bodů obrázku 512 × 512 se smí mimo oči zřetelně změnit
MAX_COLOR = 18    # nejvyšší rozdíl barvy víčka a nejpodobnější kůže kolem oka (Lab): správná víčka do 17,2, červené fleky ruměnice
                  # a oranžová víčka kokatrice před opravou 18,3 až 26 (docs/obrazky/103-vyrazy-opravy.md)
SKIN_PART = 15    # kolik procent okolí oka musí mít barvu víčka (zbytek smí být peří, obrys, stín nebo zobák)


def _lab(rgb):
    c = np.asarray(rgb, np.float64).reshape(-1, 3) / 255
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    x = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]]) / [0.9505, 1, 1.089]
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.c_[116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])]


def _shift(body, name):
    """Svislý posun obrázku proti zdroji v bodech zdroje (hnizdo-art.py line_shift), dohledaný porovnáním těla."""
    from PIL import Image
    src = np.asarray(Image.open(os.path.join(ROOT, 'branding', 'hnizdo', name + '.png')).convert('RGB').resize((128, 1024), Image.BOX)).astype(np.float32)
    up = np.asarray(Image.fromarray(body.astype(np.uint8)).resize((128, 1024), Image.BICUBIC)).astype(np.float32)
    def cost(dy, step):
        y = np.arange(max(0, dy), min(1024, 1024 + dy), step)
        a = up[y, :, 3] > 200
        return np.abs(up[y][..., :3] - src[y - dy]).mean(axis=2)[a].mean() if a.sum() > 200 else 999
    best = min(range(-280, 281, 4), key=lambda d: cost(d, 7))
    return min(range(best - 5, best + 6), key=lambda d: cost(d, 3))


WORST = None      # ladění prahu: seznam, do kterého kontrola zapíše naměřené rozdíly


def kontrola(species=()):
    """Zavřené a šťastné oči z tabulky EYES ve všech barvách: mimo oči se nesmí změnit nic (kůže kolem oka, pusa, čelo) a víčko musí mít
    barvu kůže kolem oka. Vrací seznam nálezů."""
    from PIL import Image, ImageDraw
    icons = os.path.join(ROOT, 'icons', 'hnizdo')
    load = lambda path: np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)

    def grown(m, k):
        """Maska rozšířená o k bodů (čtverec 2k + 1)."""
        m = m.copy()
        for axis in (0, 1):
            base = m.copy()
            for d in range(1, k + 1):
                m |= np.roll(base, d, axis) | np.roll(base, -d, axis)
        return m

    found, count = [], 0
    for name in sorted(EYES):
        if species and name.split('-')[1] not in species: continue
        body0 = load(os.path.join(icons, name + '.webp'))
        dy = _shift(body0, name)
        files = [('', name)] + [(m.group(1), 'barvy/' + os.path.basename(p)[:-5]) for p in sorted(glob.glob(os.path.join(icons, 'barvy', name + '-*.webp')))
                                for m in [re.match(re.escape(name) + r'-([a-z]+)\.webp$', os.path.basename(p))] if m and m.group(1) not in VSE + ('mrk', 'kridla')]
        for color, file in files:
            spec = spec_of(name, color)
            body = body0 if not color else load(os.path.join(icons, file + '.webp'))
            for expr in ('zavrene', 'stastne'):
                rects = spec.get('zdroj', {}).get(expr, [])
                own = expr in spec.get('make', ())
                path = os.path.join(icons, f'{name}-{expr}.webp' if not color else f'barvy/{name}-{expr}-{color}.webp')
                if not (own or rects) or not os.path.exists(path): continue
                count += 1
                lay = load(path)
                a = lay[..., 3:] / 255
                comp = body[..., :3] * (1 - a) + lay[..., :3] * a
                at = lambda x, y: (x / 2, (y + dy) / 2)
                eyes, free = [], Image.new('L', (512, 512))
                for e in spec['eyes'] if own else []:
                    m = Image.new('L', (512, 512))
                    if 'ell' in e:
                        cx, cy, rx, ry = e['ell']
                        ImageDraw.Draw(m).ellipse([*at(cx - rx, cy - ry), *at(cx + rx, cy + ry)], fill=255)
                    else: ImageDraw.Draw(m).polygon([at(*p) for p in e['poly']], fill=255)
                    eyes.append(np.asarray(m) > 0)
                for x0, y0, x1, y1 in rects: ImageDraw.Draw(free).rectangle([*at(x0 - 6, y0 - 6), *at(x1 + 6, y1 + 6)], fill=255)
                eye = np.any(eyes, axis=0) if eyes else np.zeros((512, 512), bool)
                changed = (np.abs(comp - body[..., :3]).max(axis=2) > 32) & (body[..., 3] > 200)
                out = int((changed & ~grown(eye, 4) & ~(np.asarray(free) > 0)).sum())
                label = f'{name} {color or "původní"} {expr}'
                if out > MAX_OUT: found.append(f'{label}: mimo oko se změnilo {out} bodů')
                rings = [grown(m, 9) & ~grown(eye, 3) & (body[..., 3] > 200) for m in eyes]
                ink = float(_lab(np.array(spec.get('base', {}).get('line', (62, 24, 34))))[0, 0])
                for i, m in enumerate(eyes):
                    # Každý bod víčka (bez čáry oka) proti SKIN_PART procentům nejpodobnějších bodů okolí oka, výsledek je medián. V prstenci
                    # bývá i peří (kokatrice), hranice stínu (goliáš) nebo obrys, a medián celého prstence pak hlásil i správná víčka.
                    # Vzdálené oko na kraji hlavy (vážka) kůži kolem sebe skoro nemá, stačí mu okolí druhého oka
                    d = 99
                    for r in rings:
                        if r.sum() <= 60: continue
                        lid, skin = _lab(comp[m])[::3], _lab(body[..., :3][r])[::3]
                        lid = lid[np.abs(lid[:, 0] - ink) > 0.6 * abs(np.median(lid[:, 0]) - ink)]
                        d = min(d, float(np.median(np.percentile(np.linalg.norm(lid[:, None] - skin[None], axis=2), SKIN_PART, axis=1))))
                    if d > MAX_COLOR: found.append(f'{label}: víčko {i + 1}. oka má jinou barvu než kůže kolem něj ({d:.0f})')
                    if WORST is not None: WORST.append((round(d, 1), label, i + 1))
    return found, count


def kontrola_lemu(species=()):
    """Osamělé tečky a čárky na lemu nebo mimo tělo u všech druhů a fází v základní barvě, tělo i každý výraz položený na tělo
    (barvy se dělají z těchto vrstev). Vrací seznam nálezů a počet obrázků."""
    from PIL import Image
    icons = os.path.join(ROOT, 'icons', 'hnizdo')
    load = lambda path: np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    found, count = [], 0
    for path in sorted(glob.glob(os.path.join(icons, 'hnizdo-*-[1-5].webp'))):
        name = os.path.basename(path)[:-5]
        if species and name.split('-')[1] not in species: continue
        body = load(path)
        seen = []
        for expr in ('',) + VSE + ('mrk',):
            rgb = body[..., :3]
            if expr:
                if not os.path.exists(path[:-5] + f'-{expr}.webp'): continue
                lay = load(path[:-5] + f'-{expr}.webp')
                a = lay[..., 3:] / 255
                rgb = rgb * (1 - a) + lay[..., :3] * a
            count += 1
            spots = [(x, y, round(area)) for _, _, x, y, area in specks(rgb, body[..., 3])
                     if not kept(name, x, y) and not any(abs(x - p) < 4 and abs(y - q) < 4 for p, q, _ in seen)]
            if not expr: seen = spots
            for x, y, area in spots: found.append(f'{name} {expr or "tělo"}: osamělá tečka na lemu (x {x}, y {y}, {area} px²)')
    return found, count


MASK_BITE = 13      # nejmenší plocha (bodů 512) tmavého obrysu, který maska scény uřízne, menší drobnosti na špičkách peří nejsou vidět
# Tmavá místa, která maska schová správně: (obrázek, x, y, poloměr, důvod)
MASK_KEEP = [('hnizdo-plamenak-1', 237, 428, 12, 'stín mezi nohama mláděte, patří k mezeře')]


def kontrola_masky(species=()):
    """Obrys ukousnutý maskou scény těla: tmavý neprůhledný kousek kresby, který maska skoro celý schová. Bývá to obrys skoro
    šedý nebo světlejší, než čeká scene_alpha, lék je DARK_OUTLINE nebo LIGHT_OUTLINE v scripts/hnizdo-art.py. (Nálezy, počet masek)"""
    from PIL import Image
    icons = os.path.join(ROOT, 'icons', 'hnizdo')
    load = lambda path: np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    def near(m, join):   # nejmenší (erode) nebo největší (dilate) hodnota v okolí 3 × 3
        q = np.pad(m, 1)
        parts = [q[1 + dy:q.shape[0] - 1 + dy, 1 + dx:q.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)]
        return join.reduce(parts)
    found, count = [], 0
    for path in sorted(glob.glob(os.path.join(icons, 'hnizdo-*-[1-5]-scena.webp'))):
        name = os.path.basename(path)[:-11]
        if species and name.split('-')[1] not in species: continue
        img = load(path[:-11] + '.webp')
        mask = np.asarray(Image.open(path).convert('RGBA').resize(img.shape[1::-1]))[..., 3]
        count += 1
        cut = (luma(img[..., :3]) < 125) & (img[..., 3] > 220) & (mask < 90)
        cut = near(near(cut, np.logical_and), np.logical_or)
        for _, area, x, y, w, h in pieces(cut)[1]:
            cx, cy = x + w / 2, y + h / 2
            if area < MASK_BITE or any(name == n and (cx - kx) ** 2 + (cy - ky) ** 2 <= r * r for n, kx, ky, r, _ in MASK_KEEP): continue
            found.append(f'{name}: maska scény ukousla obrys (x {round(cx)}, y {round(cy)}, {area} px²)')
    return found, count


WINK_OPEN = 0.1     # mrknutí otevře aspoň tolik plochy zavřených očí (nejmenší vzdálené oko 0,15, řez vedle oka 0,01 až 0,03)


def kontrola_mrknuti(species=()):
    """Mrknutí, při kterém zůstaly zavřené obě oči: vrstva mrk (levé oko z těla) přes zavřené oči nic neotevřela, řez vedl vedle oka
    (one_eye v scripts/hnizdo-art.py, třeba přes řasu). (Nálezy, počet mrknutí)"""
    from PIL import Image
    icons = os.path.join(ROOT, 'icons', 'hnizdo')
    load = lambda path: np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    found, count = [], 0
    for path in sorted(glob.glob(os.path.join(icons, 'hnizdo-*-[1-5]-mrk.webp'))):
        name = os.path.basename(path)[:-9]
        if species and name.split('-')[1] not in species: continue
        body, shut, wink = load(path[:-9] + '.webp'), load(path[:-9] + '-zavrene.webp'), load(path)
        rgb, solid = body[..., :3], body[..., 3] > 200
        closed = mix(rgb, shut[..., 3] / 255, shut[..., :3])
        opened = mix(closed, wink[..., 3] / 255, wink[..., :3])
        area, left = (int(((np.abs(x - rgb).max(axis=2) > 24) & solid).sum()) for x in (closed, opened))
        count += 1
        if left > area * (1 - WINK_OPEN): found.append(f'{name}-mrk: při mrknutí zůstanou zavřené obě oči')
    return found, count


if __name__ == '__main__':
    wanted = [a for a in sys.argv[1:] if not a.startswith('-')]
    lem, layers = ([], 0) if '--oci' in sys.argv else kontrola_lemu(wanted)
    bites, masks = ([], 0) if '--oci' in sys.argv else kontrola_masky(wanted)
    if '--oci' not in sys.argv:
        shut, winks = kontrola_mrknuti(wanted)
        bites += shut
    found, count = ([], 0) if '--lem' in sys.argv else kontrola(wanted)
    for line in found + lem + bites: print(line)
    print(f'Zkontrolováno {count} výrazů, lem {layers} obrázků a {masks} masek scény, nálezů {len(found) + len(lem) + len(bites)}')
    sys.exit(1 if found or lem or bites else 0)
