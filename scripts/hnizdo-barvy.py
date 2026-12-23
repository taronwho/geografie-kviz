# Barevné varianty tvorů a sov Hnízda (docs/SOVICKA.md oddíl 19, nest.js COLORS): přebarvení hotových obrázků
# icons/hnizdo/hnizdo-<druh>-<4|5>[-<výraz>|-kridla].webp → icons/hnizdo/barvy/hnizdo-<druh>-<fáze>[-<výraz>|-kridla]-<barva>.webp
#  - Super tvorové: všechny barvy; sovy (od 1. 12. 2026, docs/SOVICKA.md oddíl 27) jen své skutečné formy (OWL_COLORS, rule 'forms') a Měsíční.
#    Ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29, rule 'paint'): pohádkové barvy jako super tvorové a k tomu Měsíční.
#    Barva se ustálí v dospělosti (fáze 5, všechny barvy); mladší mají jen nádech
#    (od 1. 12. 2026 už od mláděte, docs/SOVICKA.md oddíl 26): běžné barvy, ke které se kloní, a jemný nádech vzácné (Rubínová,
#    Ledová), když k ní tvor míří. Síla podle fáze (TINT_PHASE: mládě velmi slabě, odrostlé mládě slabě, dospívající výrazně),
#    vzácná slaběji (TINT_RARE). Barví se od hlavy, plnou barvu má horní část těla a dolů plynule odezní (TINT_TOP, TINT_FADE
#    v podílu výšky tvora); prosté smíchání by dalo šedohnědou a částečné otočení odstínu zavádí (zelená → levandulová přes
#    tyrkysovou). Holátko (fáze 1) zůstává v původních barvách.
#  - Obrázky mají stejný rám, posun i průhlednost jako původní, takže masky scény (<obrázek>-scena.webp) a prolínání platí beze změny;
#    výrazy zůstávají vrstvy jen s očima (víčka mají barvu těla, proto se přebarví i ony) a křídla vrstva jen s křídly.
#  - Co se přebarví: jen plocha uvnitř obrysu (maska scény) a v ní jen „tělo“ podle pravidel druhu (SPECIES níže): odstín (OKLCh)
#    v rozsahu druhu, u šedých a bílých tvorů (robot, labuť, pelikán) neutrální plocha v rozsahu světlosti a u černého peří (tučňák,
#    pštros, albatros, tukan, papuchalk, kos: rule 'dark', docs/obrazky/83-prebarveni.md) celé souvislé plochy barvy peří.
#    Oči se chrání samy (kromě rule 'dark', tam je chrání barva): kde se obrázek liší od těla se zavřenýma očima (duhovka, zornička, odlesk), barva zůstane; víčka a kůže
#    kolem očí jsou v obou stejné, takže se přebarví. Zobák, drápy, oheň, hřebínek a další se chrání rozsahem odstínu.
#  - Přebarvení drží stínování a sytost: v OKLab se odstín posune k cílovému (rozdíly odstínů těla se zachovají, jen zúžené),
#    sytost se přepočítá poměrem k průměru těla a světlost se posune o krok barvy. Žádné prosté otočení odstínu.
#  - Třpytivá barva má navíc jemně zesílené odlesky; vlastní třpyt (jiskřičky) dělá hra v CSS (src/input.css .hn-sparkle).
# Spuštění: python3 scripts/hnizdo-barvy.py [druh …] [--colors=barva,…] [--phases=2,3,…] [--layers=telo,mrk,…] [--jobs=N] [--preview=soubor.png] [--tints=soubor.png] [--dark] [--only-preview]   (Pillow, numpy, opencv; druhy paralelně)
import os, sys
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'icons', 'hnizdo')
OUT = os.path.join(SRC, 'barvy')
EXPRESSIONS = ['zavrene', 'stastne', 'smutne', 'velke', 'mrk']

# Barvy (stejná id jako nest.js COLORS): cílový odstín (stupně OKLCh), sytost (OKLab C), posun světlosti
COLORS = {
    'pulnocni': {'h': 268, 'c': 0.12, 'l': -0.07},
    'mechova': {'h': 128, 'c': 0.10, 'l': -0.03},
    'koralova': {'h': 28, 'c': 0.13, 'l': 0.04},
    'levandulova': {'h': 305, 'c': 0.10, 'l': 0.05},
    # Šest dalších běžných barev (přání hráče 30. 11. 2026, docs/SOVICKA.md oddíl 19)
    'slunecna': {'h': 93, 'c': 0.16, 'l': 0.15},
    'mandarinkova': {'h': 58, 'c': 0.15, 'l': 0.03},
    'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.02},
    'ruzova': {'h': 352, 'c': 0.12, 'l': 0.07},
    'cokoladova': {'h': 50, 'c': 0.07, 'l': -0.17},
    'popelava': {'h': 255, 'c': 0.018, 'l': 0.06},
    'rubinova': {'h': 12, 'c': 0.17, 'l': -0.06},
    'ledova': {'h': 215, 'c': 0.07, 'l': 0.12},
    'zlata': {'h': 84, 'c': 0.14, 'l': 0.06, 'shine': 1},
}
# Sovy (docs/SOVICKA.md oddíl 27): jen skutečné barevné formy druhu (rule 'forms') a fantazijní Měsíční (stříbřitě bílá, jen dospělá).
# Realistické odstíny: šedá forma je studeně šedá (ne modrá), rezavá teple rezavohnědá, tmavá kávově hnědá.
OWL_COLORS = {
    'seda': {'h': 250, 'c': 0.007, 'l': 0.0},
    'rezava': {'h': 50, 'c': 0.085, 'l': -0.03},
    'tmavoprsa': {'h': 60, 'c': 0.06, 'l': -0.05, 'cfloor': 0.08},
    'tmava': {'h': 55, 'c': 0.04, 'l': 0.0, 'lset': 0.45, 'lk': 0.8},
    'mesicni': {'h': 250, 'c': 0.03, 'l': 0.0, 'lset': 0.72, 'lk': 0.85, 'shine': 1},
}
OWL_TINTED = ['seda', 'rezava', 'tmavoprsa', 'tmava']
COMMON = ['pulnocni', 'mechova', 'koralova', 'levandulova', 'slunecna', 'mandarinkova', 'tyrkysova', 'ruzova', 'cokoladova', 'popelava']
RARE = ['rubinova', 'ledova']
# Tmavé (černé a tmavě šedé) peří (rule 'dark', docs/obrazky/83-prebarveni.md): posun světlosti by černou nechal skoro černou
# a světlé barvy by se o okraj rozsahu ořízly (fleky), proto má celá tmavá plocha pevný cíl: odstín h, sytost c a světlost L
# středu plochy. Stínování a kresba peří se zachovají jako odchylky od středu (zúžené jen tolik, aby se světlé barvy neořízly).
DARK_COLORS = {
    'pulnocni': {'h': 268, 'c': 0.12, 'L': 0.42},
    'mechova': {'h': 130, 'c': 0.10, 'L': 0.47},
    'koralova': {'h': 28, 'c': 0.13, 'L': 0.62},
    'levandulova': {'h': 303, 'c': 0.11, 'L': 0.56},
    'slunecna': {'h': 95, 'c': 0.15, 'L': 0.83},
    'mandarinkova': {'h': 58, 'c': 0.15, 'L': 0.66},
    'tyrkysova': {'h': 193, 'c': 0.10, 'L': 0.60},
    'ruzova': {'h': 352, 'c': 0.13, 'L': 0.65},
    'cokoladova': {'h': 50, 'c': 0.075, 'L': 0.40},
    'popelava': {'h': 255, 'c': 0.016, 'L': 0.64},
    'rubinova': {'h': 14, 'c': 0.15, 'L': 0.42},
    'ledova': {'h': 218, 'c': 0.06, 'L': 0.77},
    'zlata': {'h': 80, 'c': 0.135, 'L': 0.69, 'shine': 1},
    'mesicni': {'h': 250, 'c': 0.028, 'L': 0.79, 'shine': 1},
}
TINT_TOP = 0.3
TINT_FADE = 0.78
# Síla nádechu mladších fází (dospívající plně jako dřív) a vzácné barvy (jen jemná nápověda, ať nic přesně neprozradí)
TINT_PHASE = {2: 0.3, 3: 0.55, 4: 1.0}
TINT_RARE = 0.6
PHASES = (2, 3, 4, 5)

def oval(x, y, rx, ry):
    """Oko jako mnohoúhelník pro cut (body obrázku 512 × 512)."""
    return [(round(x + rx * np.cos(a)), round(y + ry * np.sin(a))) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)]


# Vínové oči roháče a goliáše (běžné barvy i Měsíční, která má vlastní cut)
ROHAC_EYES = [oval(332, 274, 21, 21), oval(388, 270, 16, 24), oval(316, 299, 13, 10)]
GOLIAS_EYE = oval(353, 317, 17, 17)

# Pravidla druhů: hue = rozsahy odstínu těla [(od, do)] (stupně, s měkkým okrajem SOFT), cmin = nejmenší sytost; neutral = šedé
# a bílé tvory obarví v rozsahu světlosti (lmin, lmax) jen málo sytou plochu (cmax);
# dark = černé a tmavě šedé peří (docs/obrazky/83-prebarveni.md): barva peří se najde sama, přebarví se celé souvislé plochy té barvy
# s pevným cílem DARK_COLORS (volitelně cmax, lmin, lmax, amin, big, ring, ldiff, feet, skip, cut, phases, popis u dark_region; line,
# lfloor, soft a gloss = barevný lesk černého peří, popis u dark_color a v build); u hue navíc keep (syté části v odstínu zůstanou), feet (nohy dole, i po fázích)
# a cut (mnohoúhelníky po fázích, popis u body_weight a v build), solid (souvislá hladká kůže, popis u solid_weight) a take (opak cut);
# eyes = kruh oka po fázích, který zůstane celý původní (i u dark, popis u eye_disc), cap = strop sytosti jako násobek cílové (u owl a hue);
# iris = (sytost, světlost[, dosah]) duhovky podobné kůži, která v očích zůstane vždy (s dosahem jen u bílých odlesků oka); csat = násobek cílové sytosti (tmavá srst s jasným bříškem by jinak křičela); over = vlastní cíl barvy pro druh, kde by obecný splynul s původní barvou (h, c, l)
# Volby pestrých ptáků (23. 12. 2026, docs/obrazky/83-prebarveni.md), většina i po fázích:
#  rim = (od, do[, odstín]) vínový obrys a kresba pod světlostí od až do zůstanou, i když je peří stejně tmavé;
#  white = (světlost od, do, sytost od, do) bílé peří zůstane; lmax = strop světlosti i u owl; ramp = šířka přechodu u lmin (výchozí 0,04);
#  eye = celé otevřené oko i s duhovkou v barvě peří zůstane (eye_ball); edge = bod na rozhraní dvou barev se smíchá znovu (clean_edges);
#  spread = podíl rozdílu odstínů, který po přebarvení zůstane (výchozí 0,55); sat = strop sytosti v násobku cíle;
#  free = ochrana očí není potřeba, peří od nich oddělí odstín (ledňáček, ještěrka s hnědým okem); takel = světlost od, do u take;
#  layer = jiné hodnoty jen pro jednu vrstvu ({fáze: {vrstva: {klíč: hodnota}}}, vzdálené křídlo ve stínu bývá tmavší než zbytek peří);
#  even = podíl srovnání sytosti a odstínu u skoro šedého peří; tone = posun světlosti ke středu DARK_COLORS (tmavě modrá vlaštovka).
SOFT = 8
# Měsíční pro bílé ptáky (labuť, pelikán, kakadu, čáp): stříbřitě bílá s jemným modrým nádechem, kresba peří zúžená jen mírně
MOON_WHITE = {'lset': 0.9, 'lk': 0.9, 'c': 0.03}
# Měsíční pro bezobratlé (docs/sovicka/97-bezobratli-vzacni.md): hladké krovky bez kresby peří, proto světlejší stříbrná
MOON_BUG = {'lset': 0.8, 'lk': 0.8, 'c': 0.024}
# Zobák, nohy a další části, které se u ptáků s pravidlem owl nesmí přebarvit (23. 12. 2026): mnohoúhelníky po fázích v bodech 512 × 512,
# vedené středem vínového obrysu. Barvou je oddělit nejde (šedý zobák vrabce a šedé peří, růžové nohy plameňáka a jeho křídla).
BIRD_CUT = {
    'kolibrik': {
        2: [[(326, 236), (336, 228), (344, 220), (420, 214), (420, 232), (352, 244), (334, 242)],
            [(246, 390), (318, 390), (318, 425), (246, 425)]],
        3: [[(290, 182), (300, 174), (311, 163), (390, 158), (390, 178), (322, 190), (305, 188)],
            [(228, 368), (325, 360), (325, 395), (245, 395), (228, 392)]],
        4: [[(331, 174), (340, 165), (349, 153), (440, 145), (440, 164), (360, 178), (345, 177)],
            [(248, 360), (285, 352), (312, 350), (312, 385), (248, 385)]],
        5: [[(322, 177), (332, 171), (341, 161), (445, 148), (445, 166), (350, 181), (335, 181)],
            [(240, 370), (312, 370), (312, 402), (240, 402)]]},
    'husa': {
        2: [[(374, 139), (368, 143), (353, 143), (351, 148), (351, 160), (347, 167), (340, 171), (343, 178), (350, 187),
             (360, 190), (375, 189), (415, 195), (415, 150), (385, 130)],
            [(195, 384), (208, 386), (225, 390), (240, 388), (270, 387), (290, 383), (300, 384), (345, 395), (345, 460),
             (195, 460)]],
        3: [[(388, 125), (381, 127), (371, 127), (368, 131), (368, 142), (365, 148), (361, 153), (363, 160), (367, 166),
             (375, 169), (430, 175), (430, 135), (395, 115)],
            [(195, 384), (208, 386), (225, 390), (240, 388), (270, 387), (290, 383), (300, 384), (345, 395), (345, 460),
             (195, 460)]],
        4: [[(375, 110), (369, 112), (362, 112), (359, 117), (358, 126), (355, 133), (350, 139), (354, 144), (359, 149),
             (365, 150), (425, 155), (425, 120), (385, 100)],
            [(195, 384), (208, 386), (225, 390), (240, 388), (270, 387), (290, 383), (300, 384), (345, 395), (345, 460),
             (195, 460)]],
        5: [[(375, 110), (369, 112), (362, 112), (359, 117), (358, 126), (355, 133), (350, 139), (354, 144), (359, 149),
             (365, 150), (425, 155), (425, 120), (385, 100)],
            [(195, 384), (208, 386), (225, 390), (240, 388), (270, 387), (290, 383), (300, 384), (345, 395), (345, 460),
             (195, 460)]]},
    'kivi': {
        2: [[(339, 207), (346, 204), (353, 199), (359, 192), (365, 189), (372, 191), (379, 194), (400, 190), (425, 210),
             (425, 235), (390, 226), (372, 217), (355, 216), (349, 212)],
            [(165, 402), (180, 400), (200, 400), (214, 395), (240, 393), (262, 393), (270, 395), (330, 400), (330, 455),
             (165, 455)]],
        3: [[(324, 176), (335, 175), (341, 171), (347, 163), (355, 160), (363, 163), (374, 171), (395, 172), (470, 250),
             (470, 290), (430, 280), (395, 225), (362, 198), (339, 188), (333, 180)],
            [(150, 395), (168, 391), (190, 391), (215, 386), (236, 384), (262, 384), (272, 390), (340, 400), (340, 455),
             (150, 455)]],
        4: [[(323, 165), (337, 162), (343, 154), (352, 149), (359, 151), (370, 158), (395, 160), (450, 210), (450, 235),
             (420, 228), (385, 197), (358, 179), (338, 173), (333, 167)],
            [(160, 395), (176, 388), (198, 388), (215, 384), (232, 379), (256, 379), (265, 385), (340, 400), (340, 460),
             (160, 460)]],
        5: [[(324, 176), (338, 174), (345, 168), (350, 161), (355, 159), (363, 162), (375, 171), (395, 172), (470, 250),
             (470, 290), (430, 280), (395, 225), (362, 198), (340, 188), (333, 179)],
            [(150, 395), (168, 391), (190, 391), (215, 386), (236, 384), (262, 384), (272, 390), (340, 400), (340, 455),
             (150, 455)]]},
    'vrabec': {
        2: [[(382, 134), (372, 133), (367, 138), (365, 145), (359, 152), (350, 159), (340, 164), (336, 169), (340, 174),
             (352, 173), (358, 176), (365, 180), (380, 180), (430, 185), (430, 135)],
            [(212, 390), (230, 385), (247, 383), (280, 383), (303, 376), (312, 378), (365, 390), (365, 440), (212, 440)]],
        3: [[(363, 161), (353, 162), (347, 166), (345, 174), (334, 182), (324, 187), (323, 192), (332, 195), (340, 199),
             (348, 204), (365, 202), (405, 205), (405, 160)],
            [(205, 405), (222, 402), (240, 402), (282, 400), (298, 397), (310, 402), (360, 410), (360, 455), (205, 455)]],
        4: [[(367, 111), (357, 110), (352, 113), (351, 120), (339, 130), (324, 143), (334, 149), (342, 157), (351, 161),
             (365, 160), (420, 160), (420, 108)],
            [(200, 380), (217, 372), (233, 370), (268, 368), (288, 364), (300, 370), (360, 380), (360, 430), (200, 430)]],
        5: [[(360, 119), (343, 116), (341, 124), (328, 134), (318, 145), (325, 151), (335, 160), (358, 160), (410, 162),
             (410, 112)],
            [(190, 392), (206, 383), (222, 381), (264, 379), (284, 372), (295, 378), (350, 390), (350, 445), (190, 445)]]},
    'sykora': {
        2: [[(380, 173), (370, 176), (365, 180), (365, 185), (357, 192), (343, 198), (338, 204), (341, 210), (353, 206),
             (361, 206), (368, 210), (379, 210), (430, 215), (430, 170)],
            [(225, 412), (233, 406), (252, 403), (266, 411), (285, 406), (303, 400), (312, 402), (370, 410), (370, 450),
             (225, 450)],
            [(245, 202), (249, 190), (262, 186), (275, 185), (290, 187), (300, 192), (305, 199), (316, 203), (325, 201),
             (332, 195), (340, 192), (350, 192), (350, 212), (354, 214), (349, 226), (335, 235), (318, 241), (305, 243),
             (290, 240), (275, 237), (262, 229), (254, 221), (247, 212)]],
        3: [[(381, 147), (370, 148), (363, 152), (362, 159), (354, 166), (342, 171), (337, 178), (340, 183), (355, 182),
             (361, 185), (383, 185), (430, 190), (430, 142)],
            [(205, 398), (215, 393), (237, 395), (252, 399), (287, 396), (304, 391), (315, 397), (370, 405), (370, 455),
             (205, 455)],
            [(196, 155), (206, 125), (230, 95), (260, 80), (385, 80), (385, 218), (370, 228), (320, 232), (290, 225),
             (250, 221), (228, 214), (212, 203), (203, 188), (197, 172)]],
        4: [[(374, 128), (363, 130), (361, 137), (354, 146), (346, 153), (338, 160), (350, 157), (358, 162), (363, 164),
             (374, 164), (425, 168), (425, 122)],
            [(215, 380), (226, 373), (243, 371), (262, 367), (273, 369), (291, 364), (300, 370), (360, 390), (360, 445),
             (212, 445)],
            [(233, 135), (233, 115), (242, 92), (262, 60), (390, 60), (390, 190), (362, 205), (350, 212), (330, 206),
             (300, 196), (262, 192), (245, 186), (236, 175), (232, 160)]],
        5: [[(363, 141), (350, 143), (342, 152), (332, 160), (338, 169), (345, 173), (362, 174), (405, 176), (405, 135)],
            [(200, 388), (212, 381), (230, 379), (250, 384), (276, 381), (293, 376), (303, 380), (360, 395), (360, 445),
             (200, 445)],
            [(203, 140), (212, 115), (235, 80), (385, 60), (385, 190), (362, 202), (348, 218), (330, 222), (310, 212),
             (290, 207), (255, 203), (230, 197), (214, 188), (207, 175), (203, 160)]]},
    'vlastovka': {
        2: [[(379, 168), (368, 168), (360, 172), (356, 180), (346, 186), (330, 193), (325, 199), (329, 204), (342, 205),
             (377, 206), (430, 210), (430, 162)],
            [(212, 418), (226, 412), (242, 411), (262, 415), (286, 411), (303, 405), (312, 410), (350, 418), (350, 460),
             (210, 460)]],
        3: [[(378, 194), (366, 196), (360, 201), (356, 207), (341, 214), (332, 220), (333, 226), (352, 226), (367, 229),
             (379, 228), (430, 230), (430, 188)],
            [(212, 425), (227, 418), (243, 417), (262, 420), (287, 416), (303, 410), (312, 416), (345, 425), (345, 460),
             (208, 460)]],
        4: [[(371, 211), (362, 211), (356, 214), (349, 221), (339, 225), (332, 228), (337, 234), (351, 239), (371, 238),
             (415, 240), (415, 205)],
            [(235, 412), (247, 409), (258, 408), (268, 410), (280, 409), (290, 404), (300, 400), (312, 400), (340, 405),
             (345, 440), (235, 440)]],
        5: [[(404, 262), (397, 262), (392, 267), (383, 271), (373, 276), (387, 280), (404, 281), (440, 285), (440, 252)],
            [(270, 430), (284, 425), (298, 423), (322, 422), (335, 417), (345, 420), (385, 430), (385, 465), (270, 465)]]},
    'kachna': {
        2: [[(339, 143), (334, 150), (329, 152), (315, 147), (312, 150), (312, 160), (307, 168), (297, 174), (300, 180),
             (306, 189), (315, 193), (331, 194), (400, 200), (400, 165), (348, 140)],
            [(195, 385), (204, 379), (225, 379), (248, 382), (272, 380), (292, 373), (300, 378), (350, 390), (350, 455),
             (195, 455)]],
        3: [[(345, 143), (339, 147), (323, 142), (320, 145), (320, 155), (316, 167), (306, 173), (308, 180), (316, 189),
             (323, 192), (331, 193), (400, 200), (400, 165), (354, 140)],
            [(185, 388), (194, 381), (205, 382), (215, 383), (235, 386), (260, 384), (279, 378), (288, 383), (340, 395),
             (340, 455), (185, 455)]],
        4: [[(343, 138), (340, 142), (325, 137), (323, 141), (323, 151), (319, 159), (311, 164), (313, 171), (319, 178),
             (327, 180), (400, 195), (400, 155), (352, 136)],
            [(190, 380), (201, 373), (219, 372), (237, 373), (257, 370), (276, 362), (285, 368), (335, 390), (335, 455),
             (190, 455)]],
        5: [[(351, 121), (348, 127), (331, 121), (330, 126), (330, 138), (325, 145), (315, 150), (318, 155), (323, 160),
             (331, 164), (400, 185), (400, 150), (360, 118)],
            [(198, 392), (209, 385), (230, 385), (248, 386), (267, 383), (288, 377), (298, 382), (345, 395), (345, 460),
             (198, 460)]]},
    'plamenak': {
        2: [[(348, 129), (338, 126), (331, 128), (322, 138), (312, 145), (311, 151), (317, 161), (328, 171), (335, 173),
             (365, 205), (400, 205), (400, 140), (370, 125)],
            [(195, 366), (207, 361), (218, 362), (230, 360), (240, 354), (250, 357), (262, 358), (272, 352), (285, 360),
             (330, 400), (330, 460), (195, 460)]],
        3: [[(325, 102), (318, 101), (310, 107), (305, 114), (297, 119), (296, 125), (303, 133), (310, 142), (316, 145),
             (345, 180), (385, 180), (385, 110), (345, 95)],
            [(205, 345), (216, 332), (227, 334), (236, 332), (245, 327), (254, 327), (262, 329), (270, 328), (278, 335),
             (330, 400), (330, 460), (195, 460)]],
        4: [[(328, 79), (318, 82), (307, 83), (305, 89), (305, 96), (303, 102), (310, 111), (318, 121), (345, 160), (385, 160),
             (385, 90), (350, 70)],
            [(205, 320), (219, 309), (229, 310), (237, 308), (246, 303), (255, 305), (264, 304), (270, 312), (330, 400),
             (330, 460), (195, 460)]],
        5: [[(328, 72), (319, 75), (310, 75), (310, 82), (307, 89), (303, 91), (308, 98), (314, 107), (318, 112), (335, 150),
             (375, 150), (375, 80), (340, 60)],
            [(208, 320), (222, 306), (233, 308), (241, 306), (250, 300), (261, 305), (268, 304), (275, 312), (330, 400),
             (330, 460), (195, 460)]]},
    'hyl': {
        5: [[(155, 400), (212, 398), (220, 393), (232, 395), (245, 398), (282, 398), (288, 395), (298, 395), (304, 397),
             (330, 402), (330, 458), (155, 458)]]},
    'noh': {
        2: [[(206, 141), (198, 142), (188, 149), (188, 153), (181, 167), (181, 188), (186, 201), (190, 204),
            (193, 203), (196, 198), (201, 201), (212, 199), (220, 195), (232, 185), (241, 180), (240, 175),
            (231, 171), (226, 166), (217, 149)], [(175, 169), (168, 174), (168, 179), (174, 186), (177, 187),
            (180, 185), (180, 171)]],
        # Od fáze 3 celý obličej: hlava je bílá, takže se na něm nic nebarví (oči i zobák dohromady)
        3: [[(150, 82), (310, 82), (310, 160), (262, 190), (170, 190), (150, 160)]],
        4: [[(160, 80), (290, 80), (290, 150), (240, 172), (170, 172), (160, 150)]],
        5: [[(150, 74), (300, 74), (300, 150), (255, 180), (165, 180), (150, 160)],
            [(128, 400), (150, 402), (190, 398), (203, 395), (224, 395), (232, 400), (250, 412), (250, 456), (128, 456)],
            [(262, 416), (283, 415), (291, 408), (292, 400), (302, 402), (311, 399), (318, 404), (322, 416), (345, 420),
             (345, 458), (262, 458)]]}}
# Totéž u sov: zobák ve všech fázích, které barvu mají, nohy jen u dospělých (nádech mladších k nohám nedosáhne)
OWL_CUT = {
    'belavy': {
        2: [[(252, 201), (246, 204), (243, 209), (242, 217), (239, 219), (234, 222), (233, 225), (239, 231), (245, 235),
             (249, 241), (253, 242), (256, 239), (260, 233), (267, 229), (274, 223), (270, 219), (264, 218), (263, 209), (258, 204)]],
        3: [[(220, 201), (215, 203), (212, 208), (211, 214), (207, 216), (204, 219), (209, 225), (215, 230), (218, 235),
             (221, 236), (224, 234), (227, 228), (233, 223), (237, 218), (233, 214), (228, 212), (228, 207), (225, 203)]],
        4: [[(215, 150), (211, 152), (208, 156), (207, 161), (203, 164), (201, 167), (206, 172), (211, 177), (213, 182),
             (216, 184), (219, 180), (221, 174), (226, 170), (231, 166), (227, 162), (223, 159), (222, 154), (219, 151)]],
        5: [[(228, 198), (223, 200), (220, 205), (219, 210), (214, 213), (211, 217), (216, 222), (222, 227), (225, 231),
             (228, 233), (231, 231), (233, 226), (239, 221), (244, 216), (241, 212), (236, 209), (235, 203), (232, 199)],
            [(160, 420), (180, 419), (200, 418), (213, 421), (224, 425), (234, 427), (244, 428), (250, 440), (250, 460), (160, 460)],
            [(266, 434), (274, 429), (282, 427), (288, 427), (293, 425), (298, 422), (302, 426), (308, 428), (316, 427),
             (326, 427), (336, 431), (340, 436), (340, 462), (266, 462)]]},
    'bradaty': {
        5: [[(212, 180), (206, 182), (202, 187), (200, 195), (199, 202), (195, 205), (193, 209), (197, 213), (203, 217),
             (206, 224), (210, 229), (213, 226), (216, 221), (224, 217), (233, 210), (231, 205), (226, 201), (224, 194),
             (222, 187), (218, 182)],
            [(158, 430), (168, 418), (178, 415), (190, 414), (200, 414), (210, 416), (222, 420), (234, 422), (244, 430),
             (244, 460), (158, 460)],
            [(246, 432), (254, 424), (262, 420), (272, 420), (284, 420), (292, 421), (298, 423), (304, 421), (311, 421),
             (318, 427), (322, 434), (322, 462), (246, 462)]]},
    'rousny': {
        5: [[(212, 152), (206, 153), (203, 158), (203, 163), (204, 168), (201, 170), (196, 175), (192, 180), (197, 186),
             (204, 192), (209, 200), (213, 202), (216, 198), (219, 193), (228, 186), (236, 180), (233, 176), (227, 171),
             (222, 170), (219, 166), (221, 159), (219, 154)],
            [(140, 405), (186, 398), (192, 390), (200, 389), (210, 391), (220, 391), (230, 390), (238, 398), (248, 420),
             (248, 460), (140, 460)],
            [(244, 425), (266, 410), (274, 398), (282, 398), (292, 399), (302, 400), (312, 400), (320, 400), (326, 407),
             (340, 424), (340, 460), (244, 460)]]},
    'krahujova': {
        5: [[(200, 170), (194, 172), (191, 176), (190, 182), (189, 187), (184, 189), (182, 192), (188, 198), (195, 204),
             (199, 212), (201, 212), (205, 204), (212, 199), (219, 193), (217, 190), (212, 188), (210, 183), (209, 176),
             (206, 172)],
            [(155, 425), (170, 410), (192, 408), (196, 399), (204, 401), (214, 404), (224, 407), (234, 409), (246, 409),
             (256, 410), (266, 411), (275, 413), (282, 416), (286, 419), (298, 421), (306, 434), (306, 462), (155, 462)]]}}
# Společné pravidlo ptáků s owl v pohádkových barvách: vínový obrys (rim), čisté rozhraní (edge), oči (eye), strop sytosti (sat)
BIRD = {'owl': True, 'paint': True, 'cmax': 0.4, 'yellow': (380, 381), 'rim': (0.32, 0.40, 22), 'edge': True, 'eye': True, 'sat': 1.35}
# Sova s obrysem, zobákem, nohama a očima v původní barvě (vlastní barevné formy a Měsíční)
OWL = {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'rim': (0.32, 0.40, 22), 'edge': True, 'eye': True, 'sat': 1.35, 'q': -2}
SPECIES = {
    'dracek': {'hue': [(105, 175)], 'cmin': 0.05, 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    'fenix': {'hue': [(0, 62), (345, 360)], 'cmin': 0.09, 'over': {'koralova': {'h': 350, 'c': 0.15, 'l': 0.04}, 'rubinova': {'h': 355, 'c': 0.17, 'l': -0.1}, 'ruzova': {'h': 0, 'c': 0.08, 'l': 0.13}}},
    'axolotl': {'hue': [(320, 360), (0, 45)], 'cmin': 0.015, 'lmin': 0.45, 'over': {'koralova': {'h': 48, 'c': 0.11, 'l': 0.02}, 'mandarinkova': {'h': 64, 'c': 0.16, 'l': 0.0}}},
    # Tučňák: černá záda a hlava (dark), tmavé nohy dole (feet) a černý zobák bez obrysu u hlavy (cut, mnohoúhelníky po fázích) zůstanou
    'tucnak': {'dark': True, 'feet': (0.86, False), 'cut': {
        2: [[(203, 160), (215, 147), (232, 141), (250, 145), (262, 152), (266, 160), (250, 168), (230, 172), (210, 168)]],
        3: [[(192, 162), (205, 145), (222, 136), (240, 137), (255, 148), (264, 160), (250, 172), (228, 178), (205, 174)]],
        4: [[(158, 120), (170, 108), (186, 99), (202, 93), (216, 92), (228, 97), (242, 103), (251, 108), (245, 113), (225, 117), (200, 119), (180, 121), (165, 123)]],
        5: [[(156, 120), (166, 104), (182, 94), (198, 87), (206, 86), (213, 87), (222, 92), (232, 98), (244, 105), (240, 110), (220, 114), (200, 117), (180, 119), (164, 122)]]}},
    'robot': {'neutral': True, 'lmin': 0.42, 'lmax': 0.97, 'cmax': 0.04, 'over': {'rubinova': {'h': 10, 'c': 0.19, 'l': -0.22}, 'popelava': {'h': 60, 'c': 0.012, 'l': -0.3}}},
    'raptor': {'hue': [(40, 95)], 'cmin': 0.025, 'lmin': 0.3, 'iris': (0.1, 0.55), 'over': {'cokoladova': {'h': 38, 'c': 0.08, 'l': -0.24}}},
    'pterodaktyl': {'hue': [(170, 250)], 'cmin': 0.025, 'over': {'ledova': {'h': 240, 'c': 0.035, 'l': 0.22}, 'tyrkysova': {'h': 188, 'c': 0.12, 'l': 0.1}}},
    # Albatros: tmavá křídla a záda (dark), bílé mládě (fáze 2) nemá co přebarvit, dospívající má hnědá záda a šedá křídla (cmax 0,055)
    'albatros': {'dark': True, 'cmax': {2: 0.03, 3: 0.03, 4: 0.055, 5: 0.03}},
    'slepice': {'hue': [(40, 72)], 'cmin': 0.05, 'over': {'mandarinkova': {'h': 64, 'c': 0.17, 'l': 0.1}, 'cokoladova': {'h': 45, 'c': 0.07, 'l': -0.25}}},
    # Pštros: černé peří (dark), mládě (fáze 2) je pruhované a nejtmavší má nohy, proto až od fáze 3
    'pstros': {'dark': True, 'phases': (3, 4, 5)},
    'ptakopysk': {'hue': [(18, 95)], 'cmin': 0.03, 'lmin': 0.3, 'csat': 0.55, 'over': {'slunecna': {'h': 90, 'c': 0.2, 'l': 0.24}}},
    # Hýl: červené břicho a líce; obrys a tmavé letky (lmin), růžové nohy (cut), černá hlava, šedá a bílá křídla zůstanou. Nízký cmin
    # dospělého vezme i růžový přechod do bílého bříška (při 0,06 na něm v Popelavé a Slunečné zbyly růžové šmouhy), u mladších
    # vyšší: hnědý lem čepičky (4) a stín mezi okem a zobákem (2) by se obarvily jen zčásti
    'hyl': {'hue': [(0, 40), (340, 360)], 'cmin': {2: 0.1, 3: 0.06, 4: 0.06, 5: 0.035}, 'lmin': 0.5, 'ramp': 0.03, 'edge': True, 'cut': BIRD_CUT['hyl'], 'over': {'koralova': {'h': 55, 'c': 0.12, 'l': 0.04}, 'rubinova': {'h': 0, 'c': 0.16, 'l': -0.12}, 'mandarinkova': {'h': 66, 'c': 0.17, 'l': 0.08}}},
    # Novoroční želvička (docs/OBRAZKY.md oddíl 51): zelená kůže a zelenohnědý krunýř se přebarví, zlatá prskavka a čtyřlístek ne
    # (čtyřlístek na krunýři je také zelený a přebarví se s ním; po dodání obrázků zkontrolovat náhled --preview)
    'zelvicka': {'hue': [(100, 165)], 'cmin': 0.04, 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    # Legendární tvorové (docs/OBRAZKY.md oddíl 56): pták Noh má hnědé peří i s tmavými letkami a ocasem (přebarví se, od 23. 12. 2026
    # celé: dřív leželo tmavé peří na hraně odstínu a bylo flekaté). Obrys drží rim a lmin (leží v mezeře mezi obrysem 0,25 a letkami
    # od 0,3), bílou hlavu i se stínem white, zlatý zobák a nohy v odstínu peří i oči cut. Mládě je celé krémové, proto širší odstín,
    # eye a bez white.
    # Hipogryf je bílý a stříbrošedý jako albatros: přebarví se šedá srst a křídla (neutral),
    # bílá hruď a hlava zůstanou světlé, nebesky modré oči a žlutý zobák chrání sytost
    'noh': {'hue': {2: [(22, 95)], 3: [(22, 82)], 4: [(22, 82)], 5: [(22, 82)]}, 'cmin': 0.03, 'lmin': 0.285, 'ramp': 0.015, 'rim': (0.25, 0.31, 20),
            'edge': True, 'eye': {2: True}, 'white': {3: (0.74, 0.8, 0.085, 0.105), 4: (0.74, 0.8, 0.085, 0.105), 5: (0.74, 0.8, 0.085, 0.105)},
            'cut': BIRD_CUT['noh']},
    'hipogryf': {'neutral': True, 'lmin': 0.45, 'lmax': 0.9, 'cmax': 0.04},
    # Krtník (docs/OBRAZKY.md oddíl 73): zelené tělo, bodliny a mátové bříško se přebarví jako u dráčka (odstín zelené), hnědé oči
    # chrání odstín a iris, tmavý obrys lmin
    'krtnik': {'hue': [(100, 170)], 'cmin': 0.04, 'iris': (0.1, 0.55), 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    # Sovy (oddíl 27): owl = celé peří kromě obrysu (lmin), očí a zobáku (cmax, žlutá); forms = skutečné barevné formy druhu
    'pustik': {'owl': True, 'lmin': 0.22, 'cmax': 0.12, 'forms': ['seda', 'rezava']},
    'vyrecek': {'owl': True, 'lmin': 0.22, 'cmax': 0.12, 'forms': ['seda', 'rezava']},
    'palena': {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'forms': ['tmavoprsa'], 'cy': 0.42},
    # Puštík bělavý a bradatý, sýc rousný a sovice krahujová (23. 12. 2026): obrys (rim), zobák a nohy (cut) i oči (eye) zůstanou
    # Sýc má kolem očí černou masku, s ochranou celého oka by zůstaly původní i tečky na čele; žlutou duhovku drží sytost
    'belavy': {**OWL, 'cmax': 0.12, 'forms': ['tmava'], 'cut': OWL_CUT['belavy'], 'over': {'mesicni': {'lset': 0.735}}, 'stars': False,
               'balls': {'velke': {2: [(205, 183, 24.5, 24.5), (303, 183, 24.5, 24.5)], 3: [(183.5, 185.5, 20, 21.5), (262.5, 185.5, 21, 21.5)],
                                   4: [(187, 137, 15.5, 16.5), (251.5, 137, 16, 16.5)], 5: [(188.5, 182, 20.5, 22.5), (270, 182, 20.5, 22.5)]}}},
    'bradaty': {**OWL, 'cut': OWL_CUT['bradaty'], 'over': {'mesicni': {'lset': 0.74}}},
    'rousny': {**OWL, 'eye': False, 'cut': OWL_CUT['rousny'], 'over': {'mesicni': {'lset': 0.8}}},
    'krahujova': {**OWL, 'cut': OWL_CUT['krahujova'], 'over': {'mesicni': {'lset': 0.76}}},
    **{sp: {'owl': True, 'lmin': 0.22, 'cmax': 0.15} for sp in ['sycek', 'kalous', 'kulisek', 'snezna', 'vyr']},
    # Čtyři běžné sovy ze světa (docs/obrazky/98-nove-sovy.md): sýček králičí a výr virginský jako ostatní sovy
    'kralici': {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'eyeline': True},
    'virginsky': {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'eyeline': True, 'over': {'mesicni': {'ctop': 0.045}}},
    'brylaty': {'owl': True, 'dark': True, 'cmax': 0.045, 'lfloor': 0.255, 'line': (-0.11, -0.07), 'soft': 0.8, 'pale': (0.42, [(40, 95)], 0.06), 'lids': (72, 18, 36)},
    'americky': {'owl': True, 'lmin': 0.22, 'cmax': 0.4, 'forms': ['seda'], 'whole': True, 'over': {'mesicni': {'c': 0.014}}, 'eyeline': True},
    # Ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29): skutečné formy nemají, ale od 1. 12. 2026 dostanou pohádkové barvy jako super
    # tvorové (paint: všechny běžné, vzácné a třpytivé barvy, nádechy od mláděte, Měsíční). Co se přebarví a co zůstane:
    #  - výr Blakistonův, kulíšek trpasličí: celé hnědé peří jako u sov (owl); žluté oči a zobák chrání sytost (cmax), tmavý obrys lmin
    #  - ledňáček (od 23. 12. 2026): jen modré peří podle odstínu (hue), oranžové břicho a líc, bílé skvrny, černý zobák a červené nohy
    #    zůstanou; Půlnoční tmavší, Slunečná a Zlatá světlejší (over), jinak by se od původní nelišily nebo byly olivové
    #  - tukan: jen černé peří (dark), bílé hrdlo, oranžový zobák a modrý kroužek kolem oka zůstanou
    #  - plameňák (BIRD): růžové, u mláděte šedé peří; celý zobák a nohy v barvě peří chrání mnohoúhelníky (cut), žlutou duhovku eye
    'blakiston': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.15},
    'trpaslici': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.15},
    'lednacek': {'hue': [(140, 290)], 'paint': True, 'cmin': {2: 0.03, 3: 0.018, 4: 0.03, 5: 0.03}, 'lmin': 0.16, 'edge': True, 'spread': 0.4, 'free': True, 'takel': (0.26, 0.31), 'take': {
        # Šedá špička složeného křídla dospělého je skoro bez barvy, odstín ji mine
        5: [[(127, 379), (125, 392), (131, 394), (141, 391), (150, 388), (160, 384), (170, 380), (160, 377), (150, 378), (138, 379)]]}, 'over': {
        'pulnocni': {'l': -0.13}, 'slunecna': {'l': 0.24}, 'zlata': {'h': 80, 'l': 0.14}}},
    'tukan': {'dark': True, 'paint': True},
    'plamenak': {**BIRD, 'lmin': 0.36, 'even': {2: 0.8, 3: 0.8, 4: 0.8}, 'spread': 0.25, 'cut': BIRD_CUT['plamenak'], 'over': {'mesicni': {'lset': 0.93, 'lk': 0.9}}},
    # 9 nových vzácných ptáků (20. 12. 2026, schéma 83):
    # - papuchalk: černé peří i s temenem hlavy (dark), bílý obličej a bok, barevný zobák a oranžové nohy zůstanou
    'papuchalk': {'dark': True, 'paint': True},
    # - kivi, husa (BIRD, od 23. 12. 2026): hnědé a šedé peří; zobák a nohy cut, u husy zůstane i bílé peří u ocasu (white)
    # - kolibrik (od 23. 12. 2026): jen modré a zelené peří podle odstínu (hue), červené hrdlo a krémové břicho zůstanou. Tmavé letky a ocas
    #   jsou namodralé a málo syté, proto má širší odstín a nižší cmin (užší nechával na ocasu nepřebarvené ostrůvky), šedý zobák a nohy drží cut
    # - pav, ara: zatím starý posun odstínu celého tvora (owl), přebarví i zobák, nohy a obrys. Nové pravidlo podle odstínu
    #   (hue) je připravené a zapíše se spolu s novými křídly a přegenerovanými obrázky
    'kivi': {**BIRD, 'lmin': 0.22, 'rim': (0.31, 0.38, 20), 'cut': BIRD_CUT['kivi']},
    'pav': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'kolibrik': {'hue': [(105, 280)], 'paint': True, 'cmin': 0.014, 'lmin': 0.28, 'rim': (0.31, 0.38, 20), 'edge': True, 'free': True, 'spread': 0.3,
                 'cut': BIRD_CUT['kolibrik']},
    'husa': {**BIRD, 'lmin': 0.22, 'rim': (0.34, 0.43, 30), 'white': (0.84, 0.9, 0.02, 0.035), 'even': 0.8, 'spread': 0.2, 'cut': BIRD_CUT['husa'], 'over': {
        'mesicni': {'lset': 0.82}}},
    'ara': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    # - labut, pelikan, kakadu: převážně bílé peří (neutral jako hipogryf, zobáky/chocholky/nohy chrání sytost)
    #   Měsíční (MOON_WHITE) u bílého ptáka zůstane stříbřitě bílá, obecná Měsíční (světlost 0,72) by bílou ztmavila do šedé.
    #   Pelikán má černé letky se světlejšími odlesky až do světlosti 0,55: lmin 0,62 je celé nechá černé (při 0,45 se odlesky
    #   přebarvily jen zčásti a na letkách zůstaly olivové a modré šmouhy). Odrostlé mládě (fáze 3) má křídla šedá bez černé (lmin 0,4), dospívající šedé letky až do světlosti 0,64 (lmin 0,7).
    'labut': {'neutral': True, 'paint': True, 'lmin': 0.45, 'lmax': 0.96, 'cmax': 0.05, 'over': {'mesicni': MOON_WHITE}},
    'pelikan': {'neutral': True, 'paint': True, 'lmin': {2: 0.62, 3: 0.4, 4: 0.7, 5: 0.62}, 'lmax': 0.96, 'cmax': 0.06, 'over': {'mesicni': MOON_WHITE}},
    'kakadu': {'neutral': True, 'paint': True, 'lmin': 0.45, 'lmax': 0.96, 'cmax': 0.05, 'over': {'mesicni': MOON_WHITE}},
    # Chameleon pardálí (docs/OBRAZKY.md oddíl 74): tyrkysově zelené tělo a korálové pruhy (owl s vyšším cmax: oba odstíny se posunou
    # spolu a pruhování zůstane), bílý boční pruh zůstane světlý (nízká sytost), tmavý obrys lmin, oči chrání rozdíl proti zavřeným.
    # Pro původní barvu navíc 4 těla podle nálady (build_mood, hnizdo-chameleon-<1–5>-nalada-<stastne|velke|smutne|zavrene>.webp).
    'chameleon': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'mood': True},
    # Ještěrka obecná (docs/OBRAZKY.md oddíl 75): od 23. 12. 2026 jen zelená kůže podle odstínu (hue), hnědý pruh na zádech, bílé čárky,
    # hnědé oči a obrys zůstanou, světlé bříško dostane jen nádech.
    'jesterka': {'hue': [(88, 175)], 'paint': True, 'cmin': 0.03, 'lmin': 0.25, 'edge': True, 'free': True, 'spread': 0.3, 'over': {'mesicni': {'lset': 0.84}}},
    # Užovka stromová (docs/obrazky/97-uzovka-varan-jezura.md): olivová kůže podle odstínu, krémové břicho, čelist a žlutý
    # půlměsíc zůstanou. Kůže a stín na břiše mají skoro stejný odstín, dělí je až strop světlosti `lmax` podle fáze. `solid`
    # (tenké linky, mezery) uhladí okraj a dobarví malé světlé odlesky, ať na závitech nezůstanou olivové ostrůvky.
    # Varan krajkový: břidlicová kůže (`dark`), krémové pruhy, tečky a břicho zůstanou, tenké linky kresby drží obrys (`line`).
    # Ježura: hnědá srst, světlé bodliny a šedý rypáček zůstanou (`lmax` podle fáze odděluje bodliny).
    'uzovka': {'hue': [(48, 125)], 'cmin': 0.02, 'lmin': 0.3, 'lmax': {2: 0.755, 3: 0.67, 4: 0.67, 5: 0.65}, 'solid': (3, 9), 'paint': True, 'take': {
        4: [[(262, 110), (300, 110), (300, 134), (262, 134)]],
        5: [[(185, 360), (240, 360), (240, 369), (225, 374), (185, 374)], [(172, 394), (245, 394), (245, 407), (172, 409)],
            [(116, 423), (121, 423), (121, 428), (116, 428)]]}, 'cut': {
        5: [[(100, 417), (106, 424), (110, 428), (118, 432), (128, 436), (128, 452), (92, 452), (92, 417)],
            [(434, 406), (421, 418), (410, 426), (394, 432), (394, 452), (445, 452), (445, 406)],
            [(325, 394), (316, 398), (290, 414), (266, 424), (250, 430), (250, 440), (268, 436), (292, 424), (328, 398)]]}, 'over': {
        'rubinova': {'h': 14, 'c': 0.15, 'l': -0.05}}},
    'varan': {'dark': True, 'paint': True, 'cmax': 0.045, 'lmax': 0.76, 'lfloor': 0.2, 'line': (-0.32, -0.2), 'soft': 0.8, 'ring': 1.1, 'amin': 80},
    'jezura': {'hue': [(18, 66)], 'cmin': 0.03, 'lmin': 0.3, 'lmax': {2: 0.82, 3: 0.74, 4: 0.72, 5: 0.72}, 'csat': 0.75, 'over': {
        'slunecna': {'h': 84, 'c': 0.17, 'l': 0.22}, 'zlata': {'h': 78, 'c': 0.14, 'l': 0.13, 'shine': 1}, 'cokoladova': {'h': 45, 'c': 0.06, 'l': -0.1}}},
    # Beruška / slunéčko sedmitečné (docs/OBRAZKY.md oddíl 76): červené krovky (fáze 5), žlutooranžové krovky (fáze 4),
    # zlatooranžová kukla (fáze 3) i oranžové skvrny larvy (fáze 2) se přebarví přes hue + cmin; tmavohnědá hlava, nohy,
    # černé tečky, bílé skvrny na štítu a obrys zůstanou. Od 22. 12. 2026 je vzácná (paint, docs/sovicka/97-bezobratli-vzacni.md),
    # proto má i Měsíční; stejně osm bezobratlých níž.
    # Vínové oči mají barvu krovek, z přebarvení je vyřízne cut (spodek duhovky měnil barvu s krovkami). Kukla (fáze 3) má oranžovou
    # celou hlavu a oči tmavé, tam stačí lmin (iris by kolem očí a na víčkách nechala oranžové fleky)
    'beruska': {'hue': [(0, 100), (345, 360)], 'paint': True, 'cmin': 0.08, 'lmin': 0.28,
                'cut': {f: [oval(327, 331, 23, 24), oval(394, 321, 19, 22)] for f in (2, 4, 5)}, 'moon': {'hue': [(0, 100), (335, 360)], 'soft': 0.7}, 'over': {'mesicni': MOON_BUG}},
    # Legendární Nága (docs/OBRAZKY.md oddíl 77): tyrkysovo-smaragdové šupiny a kobří límec se přebarví přes hue;
    # zlatá korunka, krémové bříško, korálové drahokamy a tmavý obrys zůstanou.
    # Bez iris: oči jsou tmavě fialové, sytá je jen kůže, a ochrana duhovky nechávala kolem očí ve výrazech i při mrknutí tyrkysové fleky.
    'naga': {'hue': [(135, 225)], 'cmin': 0.05, 'lmin': 0.22},
    # 4 noví legendární tvorové (20. 12. 2026, schéma 89):
    # - salamandra: obsidiánově černé tělo (dark, docs/obrazky/83-prebarveni.md); žhavé zlatooranžové skvrny, krémové bříško, oči
    #   a obrys zůstanou. Hnědavé odlesky na temeni mláďat a šupinaté víčko smutných očí mají sytost až 0,05 (cmax), hlavu a špičku
    #   ocasu obklopují skvrny a ohnivý hřebínek (ring 0,6, zorničky v duhovce mají kolem sebe skoro jen sytou barvu). Stínování
    #   k vínovému obrysu přechází plynule (line od -0,13 do -0,01 pod světlostí těla) a barva se posuzuje na lehce rozmazané
    #   vrstvě (soft), jinak u obrysu zůstaly zubaté tmavé šmouhy.
    'salamandra': {'dark': True, 'cmax': 0.05, 'ring': 0.6, 'line': (-0.13, -0.01), 'soft': 0.8},
    # - kokatrice: zlatohnědé peří přes hue i se světle žlutými odlesky (do 95°); karmínový hřeben a laloky (keep: sytá červená
    #   a její stíny do 6 bodů), žlutý zobák (cut po fázích), nohy a smaragdový hadí ocas se žlutým bříškem (feet: od výšky
    #   ocasu žlutá, pod tělem i oranžově stínované nohy) a obrys zůstanou; duhovka jen u bílých odlesků otevřeného oka (iris),
    #   ať zlaté peří obličeje u zavřených očí nezůstane oranžové
    'kokatrice': {'hue': [(15, 95)], 'cmin': 0.08, 'lmin': 0.25, 'iris': (0.06, 0.35, 8), 'keep': [(0, 26, 0.105, 10, 38)],
                  'feet': {2: [(0.83, [(10, 115)])], 3: [(0.65, [(62, 115)]), (0.77, [(10, 115)])],
                           4: [(0.6, [(62, 115)]), (0.74, [(10, 115)])], 5: [(0.6, [(62, 115)]), (0.74, [(10, 115)])]},
                  'cut': {
                      2: [[(327, 147), (336, 139), (345, 131), (352, 127), (362, 128), (370, 133), (377, 142), (382, 152), (381, 159), (372, 157), (360, 154), (345, 152), (332, 152), (327, 150)]],
                      3: [[(326, 138), (334, 129), (344, 121), (352, 120), (360, 124), (368, 131), (376, 141), (378, 149), (368, 148), (356, 146), (342, 145), (330, 145), (326, 142)]],
                      4: [[(326, 116), (333, 109), (342, 104), (350, 104), (357, 108), (363, 115), (368, 125), (367, 131), (357, 127), (345, 124), (334, 123), (326, 121)]],
                      5: [[(317, 113), (325, 106), (335, 101), (345, 100), (352, 104), (358, 112), (363, 122), (362, 128), (352, 126), (340, 123), (328, 121), (318, 120)]]}},
    # - wyverna: tmavě safírové šupiny jako tmavé peří (dark, přes hue se přebarvily jen světlé skvrny na plecích): sytější
    #   modrá (cmax 0,08), stíny a vzdálené nohy pod 0,3 (lfloor 0,12), kresba šupin a víček širší (line); krémové bříško, zlaté
    #   rohy, oči a vínový obrys zůstanou. Složené křídlo (22. 12. 2026): kosti prstů obklopuje sytá oranžová blána, velké jsou
    #   už od 400 bodů (big), jinak by zůstaly modré; blána zůstává. Dospívající (fáze 4) má šupiny šedomodré skoro bez sytosti:
    #   střed barvy posunutý k jejich modrozeleným odleskům (ref) a užší cmax, jinak se přebarvily i rohy, oranžová ouška, horní
    #   část bříška a hnědá blána křídel (u ostatních fází blána zůstává). warm: kresbou je jen teplá vínová čára, studený tmavě
    #   modrý stín se přebarví (vzdálená noha, spodek boku, fleky na stehnech); amin 40 vezme i prst vzdálené nohy; hot: hnědá blána
    #   vzdáleného křídla dospělé zůstane; cut: šedý stín
    #   rohů ve fázích 2 a 3 navazuje na hlavu a bral se s ní (barevný pruh na rohu)
    'wyverna': {'dark': True, 'cmax': {2: 0.08, 3: 0.08, 4: 0.045, 5: 0.08}, 'ref': {4: (-0.015, -0.014)}, 'ring': 0.3,
                'cut': {2: [[(271, 92), (262, 104), (250, 111), (237, 114), (226, 117), (220, 122), (218, 128), (221, 134), (228, 139), (234, 140), (238, 136), (242, 131), (255, 127), (265, 120), (272, 110), (276, 97)],
                            [(207, 93), (200, 104), (193, 109), (183, 112), (175, 117), (171, 123), (170, 126), (176, 125), (182, 126), (187, 121), (194, 118), (198, 119), (199, 121), (204, 116), (209, 108), (211, 99)]],
                        3: [[(266, 130), (271, 143), (280, 155), (290, 160), (305, 161), (318, 164), (330, 172), (338, 180), (331, 181), (328, 185), (326, 190), (322, 194), (318, 195), (313, 191), (306, 186), (296, 182), (283, 179), (273, 172), (266, 160), (262, 150), (263, 138)],
                            [(323, 131), (327, 141), (333, 149), (340, 155), (350, 157), (360, 159), (370, 163), (377, 169), (381, 175), (383, 179), (378, 177), (374, 176), (368, 175), (365, 177), (360, 173), (355, 171), (351, 173), (349, 174), (343, 172), (338, 171), (333, 168), (327, 161), (323, 153), (320, 140)]]},
                
                'big': 400, 'amin': 40, 'line': (-0.13, -0.01), 'warm': (0.008, 0.02), 'hot': {5: (340, 40, 512, 265)}, 'soft': 0.8,
                'lfloor': 0.12},
    # - amfisbaena: smaragdové šupiny jako tmavé peří (dark, přes hue zůstávaly tmavší šupiny nepřebarvené): i světlé šupiny
    #   (lmax 0,85), kresba šupin širší (line); perlové bříško, hnědá pera, zlaté prvky, oči a obrys zůstanou (cmax 0,08).
    #   Smaragdové krovky křídel obklopují zlatohnědá pera: velké jsou už od 400 bodů (big), jinak zůstaly nepřebarvené
    #   (zdvižené vzdálené křídlo dospělého, pruhy per mláďat)
    'amfisbaena': {'dark': True, 'cmax': 0.08, 'ring': 0.3, 'big': 400, 'lmax': 0.85, 'line': (-0.25, -0.1), 'soft': 0.8,
                   'lfloor': 0.2},
    # 8 nových super vzácných bezobratlých (21. 12. 2026, schéma 93, docs/obrazky/90-hmyz-a-bezobratli.md):
    # Kontrola 22. 12. 2026: vážka a sklípkan bez iris (ta nechává světlá sytá místa v okolí očí, u nich zelenou hlavu šťastné vážky
    # a tyrkysová víčka sklípkana), oči s hnědou duhovkou se chrání i tak; vážka od 90° i se žlutozeleným obličejem
    # Měsíční (22. 12. 2026) zesvětlí i tmavé stíny krovek, takže má u druhů s odstínem vlastní úpravy pravidla (moon, popis u moon_rule).
    # Sklípkan: rozsah od -20, ať se přebarví i čistě červená (odstín kolem 0), jinak na zadečku zůstal růžový flek.
    # Světluška: hnědý štít dospělé zůstane celý (cut; dřív se zbarvila jen jeho tmavší půlka), nohy vedle svítícího zadečku se berou
    # (ring), článek mezi nimi s přechodem do zelena ne, a dospívající má původní oči, obrysy (maroon) i hnědé krovky
    # Vážka: fáze 4 je světle mátová (sytost 0,05) a s prahem 0,06 byla flekatá; nižší práh by vzal i průsvitná křídla, ta oddělí odstín
    'vazka': {'hue': {2: [(90, 240)], 3: [(90, 240)], 4: [(90, 178)], 5: [(90, 240)]}, 'paint': True, 'eyeline': True, 'cmin': {2: 0.06, 3: 0.06, 4: 0.02, 5: 0.06}, 'lmin': 0.25,
              # zvednutá křídla za hlavou: průsvitná blána je u hranice odstínu a v barvách měla skvrnky
              'cut': {4: [[(276, 256), (288, 249), (300, 246), (322, 247), (330, 244), (343, 241), (354, 237), (363, 233), (376, 235), (383, 239), (391, 240), (400, 243),
                           (405, 249), (408, 257), (408, 268), (404, 279), (440, 285), (440, 120), (290, 120)]]},
              'moon': {'cmin': 0.03, 'lmin': 0.3, 'soft': 0.7}, 'over': {'mesicni': MOON_BUG}},
    'svetluska': {'dark': True, 'paint': True, 'cmax': 0.06, 'lmax': 0.72, 'maroon': {4: 0.03, 5: 0.04}, 'ring': 0.6, 'amin': 40, 'soft': 0.8,
                  'line': (-0.22, -0.08),
                  'cut': {5: [[(281, 250), (300, 238), (330, 232), (352, 233), (372, 239), (386, 249), (391, 261), (384, 264), (368, 259), (350, 259), (330, 265), (316, 276), (305, 290), (294, 299), (279, 301), (266, 295), (260, 281), (264, 266)],
                              [(170, 372), (184, 365), (205, 359), (226, 351), (228, 363), (233, 376), (241, 387), (225, 382), (210, 385), (203, 392), (194, 388), (180, 392)]]}},
    'tarantule': {'hue': [(-20, 360)], 'paint': True, 'cmin': 0.06, 'lmin': 0.22, 'eyeline': True, 'over': {'mesicni': {'lset': 0.74, 'lk': 0.55, 'c': 0.02}},
                  'moon': {'cmin': 0.01, 'lmin': 0.24, 'soft': 0.7, 'maroon': 0}},
    # Roháč a goliáš: vínové oči mají barvu kusadel a krovek, proto je z přebarvení vyřízne cut (jinak měnily barvu s tělem)
    # (v Měsíční moon.cut vlastní, oči jsou v něm znovu)
    'rohac': {'hue': [(0, 45), (330, 360)], 'paint': True, 'cmin': 0.05, 'lmin': 0.18, 'iris': (0.1, 0.55), 'cut': {f: ROHAC_EYES for f in (4, 5)}, 'over': {'mesicni': MOON_BUG}, 'moon': {
        'hue': [(0, 70), (330, 360)], 'cmin': 0.03, 'lmin': 0.3, 'soft': 1.0,
        'full': {5: [[(100, 350), (109, 326), (127, 305), (150, 288), (175, 275), (200, 267), (220, 266), (232, 272), (239, 283), (241, 297), (236, 312), (225, 322), (205, 330), (180, 339), (150, 349), (125, 355), (105, 357)]]},
        'cut': {5: [*ROHAC_EYES, [(244, 286), (250, 264), (262, 251), (280, 244), (303, 240), (303, 330), (272, 335), (252, 316)], [(302, 247), (322, 245), (342, 237), (362, 237), (388, 244), (400, 262), (400, 305), (340, 318), (300, 305)], [(95, 366), (125, 359), (150, 353), (182, 343), (208, 334), (229, 325), (243, 312), (250, 300), (300, 330), (450, 340), (450, 460), (60, 460), (60, 366)]]}}},
    'snek': {'hue': [(25, 85)], 'paint': True, 'cmin': 0.05, 'lmin': 0.30, 'iris': (0.1, 0.55), 'moon': {'hue': [(0, 110), (340, 360)], 'cmin': 0.015, 'lmin': 0.36, 'soft': 0.7}, 'over': {'mesicni': {'lset': 0.8, 'lk': 0.75, 'c': 0.022}}},
    # Bez iris: oči jsou černé a ochrana duhovky nechávala u dospívající (fáze 4) kolem očí a nad víčky červené fleky
    'rumenice': {'hue': [(0, 55), (340, 360)], 'paint': True, 'cmin': 0.09, 'lmin': 0.30, 'moon': {'hue': [(0, 55), (330, 360)], 'cmin': 0.07, 'lmin': 0.3}, 'over': {'mesicni': MOON_BUG}},
    # Tesařík: dospělému zůstávalo při 0,03 světlé čelo a lem kolem oka šedé
    'tesarik': {'hue': [(190, 265)], 'paint': True, 'cmin': {2: 0.03, 3: 0.03, 4: 0.03, 5: 0.012}, 'lmin': 0.32, 'iris': (0.1, 0.55), 'moon': {'cmin': 0.015}, 'over': {'mesicni': {'lset': 0.84, 'lk': 0.7, 'c': 0.014}}},
    'golias': {'hue': [(0, 40), (335, 360)], 'paint': True, 'cmin': 0.06, 'lmin': 0.18, 'iris': (0.1, 0.55), 'cut': {5: [GOLIAS_EYE]}, 'over': {'mesicni': MOON_BUG}, 'moon': {
        'hue': [(0, 45), (330, 360)], 'lmin': 0.32, 'soft': 1.0,
        'full': {5: [[(88, 332), (94, 306), (104, 286), (119, 267), (141, 247), (166, 233), (190, 226), (215, 224), (223, 228), (231, 238), (235, 250), (232, 268), (231, 285), (234, 297), (226, 305), (200, 306), (190, 308), (170, 316), (150, 326), (130, 333), (110, 336), (93, 336)]]},
        'cut': {5: [GOLIAS_EYE, [(80, 352), (110, 351), (150, 341), (185, 322), (205, 317), (235, 314), (243, 300), (262, 312), (285, 325), (330, 330), (345, 345), (460, 345), (460, 450), (60, 450)], [(330, 330), (336, 300), (362, 284), (400, 276), (440, 276), (440, 345), (330, 345)]]}}},
    # Běžní ptáci (docs/OBRAZKY.md oddíl 78, schéma 83), pohádkové barvy jako vzácní ptáci (paint):
    #  - sýkora (BIRD): žluté bříško, olivová záda a modrošedá křídla; bílá líc, ve fázích 3 až 5 celá černá hlava, zobák a nohy cut
    #  - kos: jen černé (u mláďat hnědé) peří (dark), tenké tmavé nohy dole (feet) a zobák odrostlého mláděte (skip) zůstanou,
    #    žlutooranžový zobák a kroužek kolem oka chrání barva
    #  - vrabec (BIRD): hnědé a šedé peří, černá náprsenka lmin, bílý pruh na křídle white, zobák a nohy cut
    #  - čáp: bílé peří (neutral ve světlé části), černé letky, červený zobák a nohy zůstanou
    #  - vlaštovka (BIRD): modrá záda a hlava; rezavé čelo a hrdlo i krémové bříško zůstanou (yellow od 5 do 100°, lmax), zobák a nohy cut
    #  - kachna (BIRD): zelená hlava, hnědá hruď a šedé tělo se posunou k jedné barvě, bílý límec white, zobák a nohy cut
    'sykora': {**BIRD, 'lmin': {2: 0.36, 3: 0.41, 4: 0.41, 5: 0.375}, 'ramp': {3: 0.015, 4: 0.015, 5: 0.02}, 'spread': 0.12, 'layer': {5: {'kridla': {'lmin': 0.29, 'ramp': 0.04}}}, 'white': {
        2: (0.86, 0.915, 0.062, 0.072), 3: (0.86, 0.915, 0.062, 0.072), 4: (0.86, 0.915, 0.062, 0.072), 5: (0.86, 0.92, 0.03, 0.05)}, 'cut': BIRD_CUT['sykora']},
    'kos': {'dark': True, 'paint': True, 'feet': (0.72, True), 'skip': {3: [(335, 115, 420, 170)]}},
    'vrabec': {**BIRD, 'lmin': 0.3, 'layer': {5: {'zavrene': {'lmin': 0.8}, 'stastne': {'lmin': 0.8}}}, 'white': (0.89, 0.93, 0.03, 0.045), 'even': {2: 0.8, 3: 0.8, 4: 0.8}, 'spread': 0.25, 'cut': BIRD_CUT['vrabec'], 'over': {
        'mesicni': {'lset': 0.84}}},
    'cap': {'neutral': True, 'paint': True, 'lmin': 0.55, 'lmax': 1.1, 'cmax': 0.04, 'over': {'popelava': {'h': 255, 'c': 0.025, 'l': -0.2}, 'mesicni': MOON_WHITE}},
    'vlastovka': {**BIRD, 'lmin': {2: 0.22, 3: 0.32, 4: 0.34, 5: 0.3}, 'ramp': {3: 0.02, 4: 0.02, 5: 0.03}, 'layer': {5: {'kridla': {'lmin': 0.335, 'ramp': 0.02}}},
        'lmax': 0.7, 'yellow': (5, 100), 'even': 0.7, 'tone': 0.75, 'spread': 0.15, 'cut': BIRD_CUT['vlastovka']},
    'kachna': {**BIRD, 'lmin': 0.22, 'layer': {5: {'kridla': {'white': (0.945, 0.965, 0.02, 0.035)}}}, 'white': (0.9, 0.95, 0.02, 0.035), 'spread': 0.08, 'cut': BIRD_CUT['kachna'], 'over': {'mesicni': {'lset': 0.84}}},
    # Noví běžní ptáci (docs/obrazky/99-novi-bezni-ptaci.md), zobák každé fáze je v cut (v poměru k peří ho barva neodliší):
    #  - červenka: olivohnědá záda a oranžová hruď se posunou spolu (owl), bílé břicho zůstane, cap drží sytost hrudi, nohy feet, ve fázi 5 v cut
    #  - stehlík: pískové až hnědé peří (hue), žlutý pruh na křídlech keep, červená maska, černá a bílá zůstanou
    #  - sojka: růžovohnědé peří (hue přes nulu), modrá zrcátka, černé letky a bílá zůstanou, ve fázi 5 jsou v cut hnědé nohy
    #  - strakapoud: jen černé peří (dark), červená, bílá, zobák a nohy zůstanou
    #  - straka: černé peří i s modrým a zeleným leskem (dark a gloss), ve fázi 5 jsou v cut i černé nohy a tmavá uzdička
    #  - holub: modrošedé peří (dark se středem barvy ref a prahy po fázích), vínová hruď, bílá skvrna a zobák zůstanou
    #  - brhlík: modrošedá záda (dark), rezavé břicho, černý pruh přes oko a bílé tváře zůstanou
    #  - poštolka: rezavohnědé peří (hue), šedá hlava a ocas dospělého, černé skvrny a zuby zobáku zůstanou, ve fázi 5 nohy v cut
    'cervenka': {'cap': 1.4, 'owl': True, 'paint': True, 'lmin': 0.34, 'cmax': 0.4, 'yellow': (380, 381), 'feet': (0.8, [(0, 50), (330, 360)]),
                 'eyes': {2: (285.5, 183.5, 19.5, 282, 187, 29), 3: (289, 146, 24.5, 288, 145, 31.5), 4: (301, 163, 21, 301, 164, 26.5), 5: (301, 156, 16.2, 298, 159.2, 25.6)},
                 'cut': {2: [[(315, 197), (318, 192), (330, 186), (338, 178), (342, 171), (348, 168), (365, 166), (410, 165), (410, 208), (365, 201), (353, 202), (340, 203), (331, 200), (318, 202)]],
                         3: [[(327, 160), (328, 156), (336, 151), (344, 146), (350, 141), (354, 135), (362, 133), (420, 131), (420, 172), (374, 163), (356, 165), (347, 165), (337, 162), (328, 164)]],
                         4: [[(336, 172), (340, 168), (352, 161), (359, 153), (367, 150), (430, 152), (430, 182), (387, 175), (369, 178), (360, 178), (350, 173)]],
                         5: [[(331, 168), (343, 161), (353, 151), (360, 147), (430, 149), (430, 180), (385, 172), (362, 174), (350, 172), (340, 168)],
                             [(203, 408), (212, 380), (238, 380), (255, 388), (278, 388), (294, 383), (310, 378), (365, 395), (365, 460), (200, 460)]]}},
    'stehlik': {'keep': [(69, 115, 0.105, 12, 115), (50, 70, 0.112, 4, 70)], 'hue': [(38, 100)], 'cmin': {1: 0.02, 2: 0.02, 3: 0.02, 4: 0.045, 5: 0.032}, 'paint': True, 'lmin': 0.4,
                'eyes': {2: (300, 168.5, 22, 297, 171, 28), 3: (313, 166, 24, 309, 167, 30.5), 4: (301.5, 152, 19.5, 295, 153.5, 30.5), 5: (303, 144.5, 16, 294.5, 150, 26.5)},
                'cut': {2: [[(327, 188), (334, 182), (346, 172), (349, 168), (349, 161), (352, 156), (357, 153), (363, 154), (371, 155), (440, 150), (440, 205), (369, 201), (350, 204), (346, 207), (346, 200), (344, 194), (339, 190), (330, 189)]],
                        3: [[(343, 183), (352, 177), (361, 169), (361, 161), (366, 154), (371, 152), (380, 154), (450, 150), (450, 192), (392, 191), (379, 196), (363, 197), (359, 191), (353, 185)]],
                        4: [[(330, 167), (342, 164), (347, 158), (341, 152), (346, 142), (358, 139), (430, 150), (430, 185), (364, 181), (338, 183), (338, 174)],
                            [(359, 250), (480, 250), (480, 350), (356, 350)]],
                        5: [[(331, 160), (340, 154), (347, 149), (339, 147), (344, 139), (357, 136), (430, 142), (430, 180), (385, 172), (357, 177), (339, 176), (337, 168)],
                            [(372, 250), (480, 250), (480, 350), (370, 350)]]}},
    # Sojka: světlé temeno fáze 4 má sytost 0,02, s prahem 0,02 bylo kostičkované (jako dřív vážka 4)
    'sojka': {'hue': [(0, 80), (345, 360)], 'cmin': {1: 0.02, 2: 0.02, 3: 0.02, 4: 0.012, 5: 0.02}, 'paint': True, 'lmin': 0.36,
              'cut': {5: [[(215, 393), (232, 390), (245, 389), (262, 387), (275, 383), (290, 379), (360, 395), (360, 455), (215, 455)]]}},
    'strakapoud': {'dark': True, 'paint': True, 'soft': 0.8, 'line': (-0.1, -0.03), 'amin': 60,
                   # špička složeného křídla: vínové čárky mezi bílými skvrnami dělaly ve světlých barvách tmavé šmouhy
                   'full': {5: [[(131, 340), (140, 334), (205, 334), (204, 344), (190, 353), (176, 361), (164, 368), (151, 376), (137, 381), (124, 388), (113, 394), (109, 393),
                                 (113, 384), (119, 373), (125, 366), (127, 358)]]},
                   'eyes': {2: (287, 192, 22, 283, 192, 27), 3: (284.5, 162, 24.5, 281.5, 161.5, 28.5), 4: (294, 171, 20, 292, 170.5, 23), 5: (290.5, 151.5, 14.5, 284, 154, 27)},
                   'cut': {2: [[(311, 212), (314, 207), (326, 200), (333, 192), (337, 183), (346, 179), (420, 178), (420, 210), (365, 216), (350, 220), (335, 221), (325, 215)]],
                           3: [[(314, 183), (325, 174), (337, 167), (341, 155), (346, 149), (440, 149), (440, 185), (372, 188), (342, 193), (334, 190)]],
                           4: [[(310, 189), (320, 180), (330, 173), (333, 162), (340, 158), (440, 158), (440, 186), (365, 194), (334, 197), (326, 194)]],
                           5: [[(311, 170), (320, 161), (325, 157), (330, 148), (337, 142), (440, 142), (440, 175), (350, 182), (332, 183), (322, 177)]]}},
    'straka': {'dark': True, 'paint': True, 'soft': 0.8, 'line': (-0.1, -0.03), 'cmax': 0.03, 'gloss': [(-0.03, -0.07, 0.05), (-0.07, 0.03, 0.05), (-0.03, 0.0, 0.03), (0.02, -0.04, 0.026)],
               'eyes': {5: (330, 169.5, 14, 324, 171.5, 23)},
               'lids': {'line': (62, 20, 34), 'eye': {3: (276.5, 160, 30), 4: (292, 155, 22), 5: (328.5, 168, 23)}},
               'cut': {2: [[(304, 206), (309, 197), (330, 192), (345, 184), (347, 166), (355, 165), (430, 165), (430, 215), (345, 221), (335, 217), (329, 212), (310, 214)]],
                       3: [[(302, 181), (308, 174), (322, 167), (330, 162), (333, 149), (343, 142), (358, 145), (420, 145), (420, 190), (365, 187), (330, 191), (324, 187), (305, 188)]],
                       4: [[(308, 170), (318, 164), (330, 158), (331, 143), (337, 138), (345, 139), (352, 141), (420, 141), (420, 185), (368, 179), (332, 181), (320, 173)]],
                       5: [[(349, 183), (360, 177), (376, 173), (384, 167), (379, 158), (440, 158), (440, 195), (380, 195), (376, 190), (356, 188)],
                           [(236, 403), (252, 402), (268, 401), (290, 396), (318, 396), (375, 415), (375, 470), (236, 470)],
                           [(343, 158), (352, 153), (366, 151), (376, 152), (384, 167), (376, 174), (360, 178), (349, 183), (376, 192), (376, 196), (352, 196), (345, 186)]]}},
    'holub': {'dark': True, 'paint': True, 'cmax': {2: 0.03, 3: 0.03, 4: 0.03, 5: 0.0195}, 'ref': {5: (-0.018, -0.036)}, 'lmax': 0.82, 'lfloor': {2: 0.36, 3: 0.36, 4: 0.36, 5: 0.47}, 'line': (-0.25, -0.1), 'soft': 0.8, 'ring': 0.6,
              'cut': {2: [[(322, 174), (325, 169), (333, 167), (340, 160), (348, 155), (355, 153), (368, 153), (440, 150), (440, 200), (375, 199), (358, 198), (353, 195), (346, 194), (340, 189), (333, 183), (324, 179)]],
                      3: [[(324, 171), (326, 167), (335, 167), (339, 161), (346, 154), (353, 150), (365, 148), (440, 146), (440, 194), (355, 192), (345, 191), (341, 185), (336, 180), (326, 177)]],
                      4: [[(325, 176), (327, 172), (334, 172), (338, 166), (345, 163), (353, 161), (359, 162), (365, 169), (440, 165), (440, 200), (362, 196), (350, 192), (343, 192), (339, 187), (333, 181), (327, 178)]],
                      5: [[(325, 156), (333, 154), (338, 148), (347, 144), (356, 144), (362, 151), (440, 145), (440, 186), (372, 180), (352, 172), (343, 171), (335, 161)]]}},
    'brhlik': {'dark': True, 'paint': True, 'cmax': 0.03, 'lmax': 0.82, 'lfloor': {2: 0.38, 3: 0.38, 4: 0.38, 5: 0.36}, 'line': {2: (-0.25, -0.1), 3: (-0.25, -0.1), 4: (-0.25, -0.1), 5: (-0.35, -0.25)}, 'soft': 0.8, 'ring': 0.6,
               'cut': {2: [[(325, 208), (333, 203), (341, 198), (350, 193), (342, 192), (340, 187), (343, 183), (352, 181), (440, 176), (440, 222), (375, 214), (343, 215), (337, 210)]],
                       3: [[(312, 200), (317, 190), (329, 184), (344, 178), (351, 176), (339, 175), (334, 172), (339, 165), (347, 163), (430, 161), (430, 205), (371, 199), (340, 204), (337, 197), (323, 196)]],
                       4: [[(331, 143), (339, 137), (351, 130), (363, 124), (351, 122), (349, 119), (352, 115), (361, 113), (450, 102), (450, 150), (391, 144), (349, 150), (348, 146), (341, 143)]],
                       5: [[(336, 178), (343, 172), (358, 164), (367, 158), (354, 156), (358, 151), (366, 149), (450, 143), (450, 190), (385, 184), (365, 185), (351, 184), (345, 180)]]}},
    'postolka': {'cap': 1.35, 'hue': [(20, 100)], 'cmin': 0.03, 'paint': True, 'lmin': 0.36, 'feet': (0.8, [(55, 115)]),
                 'eyes': {2: (306, 140, 25, 304, 142.5, 30), 3: (295, 171, 26, 293, 174, 33), 4: (301, 168, 22, 296, 170, 29), 5: (306, 148, 18.5, 299, 154, 25.5)},
                 'cut': {2: [[(330, 171), (341, 162), (349, 155), (351, 148), (353, 140), (359, 136), (366, 134), (375, 138), (440, 138), (440, 185), (369, 182), (361, 182), (353, 179), (346, 172)]],
                         3: [[(326, 196), (340, 186), (343, 178), (346, 170), (351, 165), (358, 164), (366, 168), (440, 165), (440, 214), (378, 213), (371, 207), (361, 209), (351, 208), (344, 203), (338, 199)]],
                         4: [[(315, 194), (319, 190), (328, 187), (334, 180), (335, 172), (341, 166), (348, 164), (356, 168), (440, 165), (440, 215), (364, 213), (357, 205), (346, 205), (337, 202), (333, 198), (327, 196), (319, 197)]],
                         5: [[(319, 170), (325, 166), (334, 160), (335, 153), (339, 147), (347, 143), (356, 146), (440, 143), (440, 190), (364, 187), (358, 180), (348, 180), (340, 177), (333, 173), (325, 172)],
                             [(205, 412), (225, 409), (236, 406), (245, 401), (252, 399), (263, 410), (275, 403), (282, 401), (290, 397), (297, 395), (310, 405), (350, 405), (350, 455), (205, 455)]]}},
    # Pustovka má slámově žluté peří (odstín 70–85): za zobák a oči (žlutá) se bere až od odstínu 95, ať Měsíční zbělá celá
    'pustovka': {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'yellow': (95, 125)},
}


# --- OKLab (Björn Ottosson) ---
def srgb_to_lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055) * 255.0


def to_oklab(rgb):
    r, g, b = [srgb_to_lin(rgb[..., i]) for i in range(3)]
    l = np.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = np.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = np.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return np.stack([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s], -1)


def from_oklab(lab):
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return np.stack([lin_to_srgb(r), lin_to_srgb(g), lin_to_srgb(bb)], -1)


def in_gamut(lab):
    rgb = from_oklab(lab)
    return rgb


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA')).astype(np.float32)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hue_weight(h, ranges):
    w = np.zeros_like(h)
    for lo, hi in ranges:
        inside = smooth(h, lo - SOFT, lo + SOFT) * (1 - smooth(h, hi - SOFT, hi + SOFT)) if lo > 0 else (1 - smooth(h, hi - SOFT, hi + SOFT))
        if hi >= 360: inside = smooth(h, lo - SOFT, lo + SOFT)
        w = np.maximum(w, inside)
    return w


def maroon(lab, cmin):
    """Vínové obrysy, zorničky a čáry kresby (rule 'maroon' = nejmenší sytost, od které se berou): tmavé body teplého odstínu, 0–1."""
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C, h = np.hypot(a, b), (np.degrees(np.arctan2(b, a)) + 360) % 360
    w = hue_weight(h, [(0, 36), (345, 360)]) * (1 - smooth(L, 0.38, 0.46)) * (1 - smooth(C, 0.065, 0.09))
    return w * smooth(C, cmin - 0.006, cmin + 0.006) if cmin else w


def body_weight(rgb, rule, y=None):
    lab = to_oklab(rgb)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b)
    h = (np.degrees(np.arctan2(b, a)) + 360) % 360
    if rule.get('owl'):
        # Sova: celé peří uvnitř obrysu kromě tmavého obrysu (lmin), sytých očí (cmax) a žlutého zobáku, prstů a duhovek
        yellow = hue_weight(h, [rule.get('yellow', (80, 125))]) * smooth(C, 0.05, 0.08)
        k = rule.get('ramp', 0.04)
        w = smooth(L, rule['lmin'] - k, rule['lmin'] + k) * (1 - smooth(C, rule['cmax'] * 0.85, rule['cmax'] * 1.15)) * (1 - yellow)
        if 'lmax' in rule: w = w * (1 - smooth(L, rule['lmax'] - 0.04, rule['lmax'] + 0.04))
    elif rule.get('neutral'):
        w = (1 - smooth(C, rule['cmax'] * 0.7, rule['cmax'] * 1.3)) * smooth(L, rule['lmin'] - 0.03, rule['lmin'] + 0.03)
        w = w * (1 - smooth(L, rule['lmax'] - 0.04, rule['lmax'] + 0.04))
    else:
        w = hue_weight(h, rule['hue']) * smooth(C, rule['cmin'] * 0.6, rule['cmin'] * 1.4)
        k = rule.get('ramp', 0.04)
        if 'lmin' in rule: w = w * smooth(L, rule['lmin'] - k, rule['lmin'] + k)
        # Vínové obrysy, oči a úsměv zůstanou, i když se přebarvují všechny odstíny (sklípkan má i malé oči, které se ve výrazech nemění)
        if 'maroon' in rule: w = w * (1 - maroon(lab, rule['maroon']))
        # Světlé části stejného odstínu zůstanou (žluté bříško užovky, krémové bodliny ježury)
        if 'lmax' in rule: w = w * (1 - smooth(L, rule['lmax'] - 0.04, rule['lmax'] + 0.04))
        for lo, hi, c0, grow, hi2 in rule.get('keep', []):
            # Syté části v daném odstínu zůstanou (kokatrice: červený hřebínek a laloky, hnědé peří stejného odstínu je méně syté);
            # do vzdálenosti grow bodů od velkých sytých ploch zůstanou i jejich méně syté a oranžovější stíny (odstín do hi2)
            hw = hue_weight(h, [(lo, hi)])
            core = ((hw > 0.5) & (C > c0)).astype(np.uint8)
            n, cc, st, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
            big = np.isin(cc, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 150]).astype(np.uint8)
            near = cv2.GaussianBlur(cv2.dilate(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1, 2 * grow + 1))).astype(np.float32), (0, 0), 1)
            w = w * (1 - np.maximum(hw * smooth(C, c0 - 0.015, c0 + 0.015), hue_weight(h, [(lo, hi2)]) * near * smooth(C, 0.03, 0.05)))
    if 'rim' in rule:
        # Obrys a kresba jsou tmavě vínové: vyřadí je barva (teplý odstín a sytost) pod světlostí rim = (od, do), takže tmavě modré
        # nebo hnědé peří stejné světlosti se přebarví a obrys zůstane (samotný lmin 0,22 ho bral s peřím)
        w = w * (1 - hue_weight(h, [(325, 360), (0, (rule['rim'] + (36,))[2])]) * smooth(C, 0.02, 0.04) * (1 - smooth(L, *rule['rim'][:2])))
    if 'white' in rule:
        # Bílé peří zůstane bílé i se slabým nádechem a stínem: světlé (od, do) a málo syté (od, do)
        l0, l1, c0, c1 = rule['white']
        w = w * (1 - smooth(L, l0, l1) * (1 - smooth(C, c0, c1)))
    if 'feet' in rule and not rule.get('neutral'):
        # Nohy ve spodní části tvora (od podílu výšky y0) v daném odstínu zůstanou (červené nožky ledňáčka, růžové nohy plameňáka,
        # žluté nohy a břišní šupiny hadího ocasu kokatrice); y = podíl výšky těla od jeho vršku, stejný pro tělo, výrazy i křídla.
        # Víc pásem = seznam dvojic (y0, odstíny): níž pod tělem se drží i oranžově stínované nohy
        yy = y if y is not None else np.repeat((np.arange(rgb.shape[0], dtype=np.float32) / rgb.shape[0])[:, None], rgb.shape[1], axis=1)
        feet = rule['feet']
        for y0, ranges in ([feet] if isinstance(feet[0], (int, float)) else feet):
            w = w * (1 - smooth(yy, y0 - 0.03, y0 + 0.03) * hue_weight(h, ranges) * smooth(C, 0.05, 0.08))
    return w, lab, C, h


def solid_weight(w, L, full, rule, inside, Lc):
    """Souvislá plocha těla (rule 'solid' = (tenké, mezery) v bodech) u druhů s hue: tenké čáry v odstínu těla mimo plochu (linky mezi
    břišními šupinami užovky) zůstanou, malé světlé tečky a odlesky uvnitř plochy se přebarví s ní, jinak kolem nich zbyl lem původní barvy.
    full = váha celého tvora (vrstva složená přes tělo), Lc = jeho světlost, takže výrazy navazují na tělo."""
    thin, gap = rule['solid']
    disk = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    core = cv2.morphologyEx((full > 0.5).astype(np.uint8), cv2.MORPH_OPEN, disk(thin))
    fill = cv2.morphologyEx(core, cv2.MORPH_CLOSE, disk(gap)) & (1 - core)
    # Větší odlesky, které plocha celé obklopuje (pruh lesku na smyčce hada), se vezmou také
    count, cc, st, _ = cv2.connectedComponentsWithStats(1 - core, connectivity=4)
    fill |= np.isin(cc, [i for i in range(1, count) if st[i, cv2.CC_STAT_AREA] < 600]).astype(np.uint8) & (1 - core)
    # Úzký světlý lem podél obrysu (do 6 bodů, slabší než krémová čelist a břicho) patří k ploše, jinak na závitech zbyly hnědé proužky.
    # Krátké čárky mezi břišními šupinami, které na plochu navazují, naopak zůstanou s břichem.
    free = ((inside > 0.5) & (core == 0) & (Lc > 0.36)).astype(np.uint8)
    belly = cv2.dilate(cv2.morphologyEx(free, cv2.MORPH_OPEN, disk(7)), disk(7)) & free
    rim = free & (1 - belly) & (Lc < 0.87) & cv2.dilate(core, disk(9))
    seam = core & (1 - cv2.dilate(cv2.morphologyEx(core, cv2.MORPH_OPEN, disk(7)), disk(3))) & cv2.dilate(belly, disk(5))
    core, rim = core & (1 - seam), rim & (1 - cv2.dilate(seam, disk(3)))
    fill |= rim.astype(np.uint8)
    near = cv2.GaussianBlur(np.maximum(cv2.dilate(core, disk(3)), fill).astype(np.float32), (0, 0), 0.7)
    hole = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 0.8) * smooth(L, rule['lmin'] - 0.04, rule['lmin'] + 0.04)
    return np.maximum(w * near, hole * near)


def dark_color(lab, rule, ref, edge=False):
    """Podobnost s tmavým peřím (rule 'dark'): vzdálenost v rovině a, b od barvy peří (ref) a rozsah světlosti. Obrys je tmavě
    vínový (sytost asi 0,06, teplý odstín), takže se od šedočerného peří (sytost do 0,02) liší barvou, ne světlostí. S edge=True
    (výsledná váha uvnitř oblasti peří) se berou i světlé body až do 0,9: měkký přechod peří do bílé (hruď papuchalka) se přebarví
    plynule, jinak by mezi barvou a bílou zůstal šedý zubatý lem. 0–1."""
    L = lab[..., 0]
    if ref.get('none'): return np.zeros_like(L)
    dist = np.hypot(lab[..., 1] - ref['a'], lab[..., 2] - ref['b'])
    # Hnědé peří mláďat (kos, albatros, pštros) má sytost blízko obrysu: obrys (světlost do 0,3) pak odliší světlost
    # lfloor = vlastní dolní mez světlosti místo 0,3 u barevného peří (wyverna: obrys je vínový a odliší ho barva, tmavě modré
    # stínované vzdálené nohy jsou pod 0,3 a bez ní by zůstaly nepřebarvené)
    cm, lmax = ref.get('cm', 0.03), rule.get('lmax', 0.64)
    lmin = rule['lfloor'] if 'lfloor' in rule else max(rule.get('lmin', 0.14), 0.3 if np.hypot(ref['a'], ref['b']) > 0.03 else 0)
    top = (1 - smooth(L, 0.86, 0.94)) if edge else (1 - smooth(L, lmax - 0.05, lmax + 0.05))
    # Kresba (čáry víček, obočí a zavřených očí, peříčka): tmavší než peří a do vínova i při malé sytosti, zůstane původní.
    # line = (od, do) posun světlosti vůči peří, ve kterém kresba plynule přechází v peří (širší rozsah u stínování k obrysu)
    l0, l1 = rule.get('line', (-0.07, -0.03))
    line = smooth(dist, 0.01, 0.022) * (1 - smooth(L, ref['L'] + l0, ref['L'] + l1)) if 'L' in ref else 0
    # warm = (od, do) složky a: kresbou je jen teplá (vínová) čára, studený tmavě modrý stín patří k peří a přebarví se (wyverna:
    # vzdálená noha, spodek boku a prsty zůstávaly v barvách modré)
    if 'warm' in rule: line = line * smooth(lab[..., 1], *rule['warm'])
    if 'maroon' in rule: line = np.maximum(line, maroon(lab, rule['maroon']))
    # gloss = [(a, b, dosah)]: barevný lesk černého peří (modrá křídla a zelený ocas straky) patří k peří. Jeden široký cmax by
    # s leskem vzal i vínový obrys, který je na opačné straně
    near = dist / cm
    for ga, gb, gc in rule.get('gloss', []): near = np.minimum(near, np.hypot(lab[..., 1] - ga, lab[..., 2] - gb) / gc)
    return (1 - smooth(near, 0.7, 1.3)) * smooth(L, lmin - 0.03, lmin + 0.03) * top * (1 - line)


def dark_ref(body, inside, rule, phase=None):
    """Barva tmavého peří (nejčastější a, b mezi tmavými málo sytými body těla) a jeho světlost: střed, stíny a odlesky."""
    lab = to_oklab(body[..., :3])
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    if phase not in rule.get('phases', PHASES): return {'a': 0.0, 'b': 0.0, 'none': True, 'L': 0.5, 'lo': 0.4, 'hi': 0.6}
    cand = (inside > 0.5) & (body[..., 3] > 200) & (L > rule.get('lmin', 0.14) + 0.08) & (L < rule.get('lmax', 0.64)) & (np.hypot(a, b) < 0.06)
    H, xe, ye = np.histogram2d(a[cand], b[cand], bins=48, range=[[-0.06, 0.06], [-0.06, 0.06]])
    H = cv2.GaussianBlur(H.astype(np.float32), (0, 0), 1.0)
    i, j = np.unravel_index(int(np.argmax(H)), H.shape)
    ref = {'a': float((xe[i] + xe[i + 1]) / 2), 'b': float((ye[j] + ye[j + 1]) / 2), 'cm': rule.get('cmax', 0.03)}
    if 'ref' in rule:
        # Vlastní střed barvy (a, b) místo nejčastější: šedomodré šupiny s modrozelenými odlesky a teplým krémovým bříškem
        # na opačné straně (wyverna, fáze 4), posunutý střed vezme odlesky a bříško, rohy a ouška nechá
        ref['a'], ref['b'] = (float(v) for v in rule['ref'])
    near = L[cand & (np.hypot(a - ref['a'], b - ref['b']) < 0.02)]
    if np.hypot(ref['a'], ref['b']) > 0.045 and np.median(near) < 0.32:
        # Nejčastější tmavá barva je obrys: fáze tmavé peří nemá (bílé mládě albatrosa), nic se nepřebarví
        return dict(ref, none=True, L=0.5, lo=0.4, hi=0.6)
    # Předběžná světlost peří (medián bodů blízko barvy peří), přesná z oblasti peří
    pre = dict(ref, L=float(np.median(near)))
    reg = dark_region(lab, inside, rule, pre, phase)
    sel = (dark_color(lab, rule, pre) * reg > 0.6) & (body[..., 3] > 200)
    Ls = L[sel] if sel.any() else L[cand]
    ref.update(L=float(np.median(Ls)), lo=float(np.percentile(Ls, 3)), hi=float(np.percentile(Ls, 97)))
    return ref


def dark_region(lab, inside, rule, ref, phase=None):
    """Oblast tmavého peří (rule 'dark'): souvislé plochy podobné peří, ale bez částí zobáku, nohou a očí. Plocha se nevezme, když je
    malá (amin), když ji obklopuje sytá barva (zobák, duhovka, barevné nohy: podíl ring) nebo když je o ldiff světlejší než peří
    (šedý zobák a nohy mláďat); vlastní výjimky po fázích skip (obdélníky x0, y0, x1, y1 v obrázku 512 × 512 pro střed plochy).
    Oblast se rozšíří o 3 body, aby se přebarvil i vyhlazený přechod k obrysu a k bílé (o něm rozhodne barva), a lehce rozmaže. 0–1."""
    L = lab[..., 0]
    C = np.hypot(lab[..., 1], lab[..., 2])
    core = ((dark_color(lab, rule, ref) > 0.5) & (inside > 0.5)).astype(np.uint8)
    n, cc, st, cen = cv2.connectedComponentsWithStats(core, connectivity=8)
    colorful = (C > 0.05) & (L > 0.32) & (np.hypot(lab[..., 1] - ref['a'], lab[..., 2] - ref['b']) > 0.05)
    skip = rule.get('skip', {}).get(phase, [])
    rows = np.nonzero((inside > 0.5).any(axis=1))[0]
    ytop, yh = (rows.min(), max(1, rows.max() - rows.min())) if len(rows) else (0, 1)
    keep = []
    for i in range(1, n):
        x, y, w, hh, area = st[i]
        if area < rule.get('amin', 150): continue
        if any(x0 <= cen[i][0] <= x1 and y0 <= cen[i][1] <= y1 for x0, y0, x1, y1 in skip): continue
        ys, xs = slice(max(0, y - 6), y + hh + 6), slice(max(0, x - 6), x + w + 6)
        m = (cc[ys, xs] == i).astype(np.uint8)
        ring = (cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0) & (m == 0) & (inside[ys, xs] > 0.5)
        # Velká plocha je vždy peří (kropenaté mládě kosa má kolem sebe světlé skvrnky), sytý lem hlídá jen menší kusy
        if area < rule.get('big', 4000) and ring.any() and colorful[ys, xs][ring].mean() > rule.get('ring', 0.15): continue
        if 'feet' in rule and (cen[i][1] - ytop) / yh > rule['feet'][0]:
            # Tmavé nohy dole zůstanou (feet = (podíl výšky, jen tenké)): u kosa jen tenké (po zúžení o 3 body z nich skoro nic
            # nezbude, z ocasu ve stejné výšce ano), u tučňáka všechny plochy dole
            if not rule['feet'][1] or cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).sum() < 0.3 * area: continue
        if np.median(L[ys, xs][m > 0]) > ref['L'] + rule.get('ldiff', 0.12): continue
        keep.append(i)
    region = np.isin(cc, keep).astype(np.uint8)
    region = cv2.dilate(region, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    region = cv2.GaussianBlur(region.astype(np.float32), (0, 0), 0.8)
    cut = rule.get('cut', {}).get(phase, [])
    if cut:
        # Části spojené s peřím bez obrysu (černý zobák tučňáka): mnohoúhelníky po fázích vedené středem vínové čáry zobáku, okraj
        # změkčený asi o bod (víc rozmaže kořen zobáku do šmouhy)
        m = np.zeros(region.shape, np.uint8)
        cv2.fillPoly(m, [np.array(poly, np.int32) for poly in cut], 1)
        region = region * (1 - cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8))
    return region


def recolor_dark(rgb, weight, lab, rule, target, ref, strength=1.0):
    """Tmavé peří: střed plochy dostane světlost, sytost a odstín cíle, stíny a kresba zůstanou jako odchylky od středu."""
    L = lab[..., 0]
    Lt = target['L']
    s = rule.get('contrast', 1.0) * (1.15 if target.get('shine') else 1.0)
    s = min(s, (0.965 - Lt) / max(ref['hi'] - ref['L'], 0.03), (Lt - 0.1) / max(ref['L'] - ref['lo'], 0.03))
    nL = np.clip(Lt + (L - ref['L']) * s, 0.04, 0.975)
    nc = target['c'] * np.clip(nL / Lt, 0.5, 1.15)
    nh = np.full_like(L, target['h'])
    new = np.stack([nL, nc * np.cos(np.radians(nh)), nc * np.sin(np.radians(nh))], -1)
    # Body světlejší než odlesky peří jsou směs peří s bílou (vyhlazený přechod do bílého hrdla nebo hrudi): posunou se o podíl peří
    # (t) stejně jako nejsvětlejší peří, jinak by na přechodu vznikl přesvětlený a přesycený lem
    Lh = Lt + (ref['hi'] - ref['L']) * s
    ch = target['c'] * min(max(Lh / Lt, 0.5), 1.15)
    shift = np.array([Lh - ref['hi'], ch * np.cos(np.radians(target['h'])) - ref['a'], ch * np.sin(np.radians(target['h'])) - ref['b']])
    t = np.clip((0.97 - L) / max(0.97 - ref['hi'], 0.05), 0, 1)[..., None]
    light = (L > ref['hi']).astype(np.float32)
    # Světlý barevný lesk (gloss) je peří, ne směs s bílou: bez toho by na přebarveném ocase straky zůstala jeho původní zeleň
    if 'gloss' in rule: light = light * (1 - smooth(np.hypot(lab[..., 1], lab[..., 2]), 0.025, 0.045))
    light = light[..., None]
    new = light * (lab + t * shift) + (1 - light) * new
    for _ in range(8):
        out = from_oklab(new)
        bad = ((out < -0.5) | (out > 255.5)).any(-1)
        if not bad.any(): break
        new[bad, 1:] *= 0.85
    out = np.clip(from_oklab(new), 0, 255)
    w = (weight * strength)[..., None]
    return rgb * (1 - w) + out * w


def pale_belly(rgb, lab, pale, target, y, inside):
    """Barevné břicho u tmavého peří (rule 'pale' = (od výšky, odstíny, cmin), puštík brýlatý): v Měsíční zbělá do stříbřita, stínování
    zůstane. Nohy a zobák mají menší sytost, oči jsou nad danou výškou."""
    y0, ranges, cmin = pale
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    h = (np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) + 360) % 360
    w = hue_weight(h, ranges) * smooth(C, cmin * 0.75, cmin * 1.25) * smooth(L, 0.4, 0.55) * smooth(y, y0 - 0.01, y0 + 0.01)[:, None] * inside
    sel = w > 0.6
    if not sel.any(): return rgb
    # Měkký přechod mezi břichem a obrysem i tmavým peřím má méně barvy: vezme se podle podílu sytosti břicha
    nL = np.clip(0.93 + (L - np.median(L[sel])) * 0.75, 0.05, 0.98)
    k = min(target['c'], 0.03) * 0.5
    new = np.stack([nL, k * np.cos(np.radians(np.full_like(L, target['h']))), k * np.sin(np.radians(np.full_like(L, target['h'])))], -1)
    w = w[..., None]
    return rgb * (1 - w) + np.clip(from_oklab(new), 0, 255) * w


def dark_lids(rgb, lab, comp, body, line, target, inside):
    """Čáry zavřených a šťastných očí tmavého tvora jsou světlé (puštík brýlatý: béžová na tmavě hnědé hlavě). Na světlé Měsíční by nebyly
    vidět, proto dostanou barvu obrysu (rule 'lids'). Čára = světlá teplá místa, kterými se vrstva liší od těla, i s měkkým krajem."""
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    core = (np.abs(comp[..., :3] - body[..., :3]).max(axis=2) > 20) & (L > 0.55) & (C > 0.045) & (lab[..., 2] > 0.03) & (inside > 0.5)
    n, cc, st, _ = cv2.connectedComponentsWithStats(core.astype(np.uint8), connectivity=8)
    core = np.isin(cc, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 40]).astype(np.uint8)
    if not core.any(): return rgb
    near = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    base = np.array(from_oklab(np.array([[[target['L'], target['c'] * np.cos(np.radians(target['h'])), target['c'] * np.sin(np.radians(target['h']))]]]))[0, 0])
    t = smooth(L, 0.38, 0.6)[..., None]
    k = cv2.GaussianBlur(near.astype(np.float32), (0, 0), 0.7)[..., None] * (near > 0)[..., None]
    return rgb * (1 - k) + (base * (1 - t) + np.array(line, np.float32) * t) * k


def clean_lids(rgb, lab, at, line, keep, around, paint):
    """Zavřené a šťastné oči tvora s černou hlavou (straka, rule 'lids' = {'line': barva čáry, 'eye': {fáze: (x, y, poloměr)}}): na černém
    peří nejsou vidět zbytky obrysu oka ani tmavší víčko, v barvě ano. Místo oka se proto vyrovná na barvu peří kolem oka a čára se nakreslí
    znovu: na světlé barvě barvou obrysu, na tmavé světlá jako v originálu. keep = místa z cut (uzdička u zobáku), ta zůstanou, jen konec
    čáry v nich na světlé barvě ztmavne. around = tělo (vrstva výrazu má jen oko), paint přebarví jeho barvu pravidlem druhu."""
    x, y, r = at
    yy, xx = np.mgrid[0:lab.shape[0], 0:lab.shape[1]].astype(np.float32)
    d = np.hypot(xx - x, yy - y)
    ring = (around[..., 3] > 242) & (keep < 0.02) & (d > r + 2) & (d < 1.5 * r) & (to_oklab(around[..., :3])[..., 0] < 0.36)
    if ring.sum() < 40: return rgb
    base = paint(np.median(around[..., :3][ring], axis=0))
    pale = to_oklab(base[None, None].astype(np.float32))[0, 0, 0] > 0.5
    k = ((1 - smooth(d, r - 1.5, r + 1.5)) * (1 - keep))[..., None]
    t = smooth(lab[..., 0], 0.4, 0.64)[..., None]
    ink = np.array(line, np.float32) if pale else np.array([196, 184, 178], np.float32)
    out = rgb * (1 - k) + (base * (1 - t) + ink * t) * k
    if not pale: return out
    end = (smooth(lab[..., 0], 0.3, 0.45) * keep * (d < 2 * r))[..., None]
    return out * (1 - end) + ink * end


def recolor(rgb, weight, lab, C, h, rule, target, ref, strength=1.0):
    L = lab[..., 0]
    if rule.get('neutral'):
        # Šedá / černá plocha: přidá se sytost cílové barvy (u tmavých méně, ať černá zůstane hluboká) a posun světlosti
        k = 0.55 + 0.45 * np.clip(L / 0.6, 0, 1)
        nc = target['c'] * k
        nh = np.full_like(L, target['h'])
        nL = L + target['l'] * 0.6
    else:
        dh = ((h - ref['h'] + 180) % 360) - 180
        # spread = podíl původního rozdílu odstínů: u pestrých ptáků menší, jinak rubínová dala fialové břicho a hnědá křídla
        nh = target['h'] + dh * rule.get('spread', 0.55)
        nc = C * (target['c'] * rule.get('csat', 1) / max(ref['c'], 0.02))
        nc = np.minimum(nc, 0.32)
        # cap = strop sytosti jako násobek cíle: oranžová hruď červenky je mnohem sytější než olivová záda a svítila by
        if 'cap' in rule: nc = np.minimum(nc, target['c'] * rule['cap'])
        # sat = strop sytosti v násobku cíle: u málo sytého peří (husa) svítil slabě sytější proužek u obrysu, u pestrého žluté břicho
        if 'sat' in rule: nc = np.minimum(nc, target['c'] * rule['sat'])
        if 'even' in rule:
            # Skoro šedé peří (mládě plameňáka, vrabce a husy): sytost a odstín zdroje jsou tu jen šum, po vynásobení byly fialové proužky
            # u obrysu a šmouhy nad zavřeným okem. even = podíl srovnání k barvě plochy, bílé odlesky zůstanou.
            f = np.clip(C / max(ref['c'], 0.004), 0, 2)
            f = f + (1 - f) * rule['even'] * smooth(f, 0.05, 0.25)
            nc = np.minimum(target['c'] * f, target['c'] * rule.get('sat', 1.35))
            nh = target['h'] + dh * rule.get('spread', 0.55) * (1 - rule['even'])
        # Strop sytosti: rezavý závoj výra virginského na šedém peří by v Měsíční zářil sytě modře
        if 'ctop' in target: nc = np.minimum(nc, target['ctop'])
        if 'solid' in rule:
            # Souvislá plocha (solid): kolísání sytosti a odstínu zdroje (bloky z komprese) se srovná, jinak jsou na hladké kůži
            # fleky (nejvíc na Rubínové). Bílé odlesky s malou sytostí zůstanou. Přechod k sytějšímu bříšku nesmí být sytější
            # než plocha sama, jinak kolem něj svítí proužek.
            f = C / max(ref['c'], 0.02)
            f = f + (1 - f) * 0.75 * np.where(L < ref['L'] + 0.06, smooth(f, 0.1, 0.35), smooth(f, 0.45, 0.75))
            nc = np.minimum(target['c'] * rule.get('csat', 1) * f, target['c'] * rule.get('csat', 1) * 1.2)
            nh = target['h'] + dh * 0.25
        nL = L + target['l']
    if 'cfloor' in target:
        # Bílá plocha dostane barvu (tmavoprsá sova pálená: bílá hruď okrová), jen od výšky cy dolů (obličej zůstane světlý)
        nc = np.maximum(nc, target['cfloor'] * target.get('yk', 1.0))
    if 'lset' in target:
        # Celé peří posunout k dané světlosti a kontrast kresby zúžit (lk): tmavá forma puštíka bělavého, Měsíční stříbřitá
        nL = target['lset'] + (L - ref['L']) * target['lk']
    if target.get('shine'):
        # Zlatá třpytivá: odlesky jasnější (kontrast světlosti kolem průměru těla)
        nL = ref['L'] + (nL - ref['L']) * 1.18
    nL = np.clip(nL, 0.02, 0.985)
    new = np.stack([nL, nc * np.cos(np.radians(nh)), nc * np.sin(np.radians(nh))], -1)
    # Mimo gamut: sytost se zmenšuje, dokud barva nesedí
    for _ in range(6):
        out = from_oklab(new)
        bad = ((out < -0.5) | (out > 255.5)).any(-1)
        if not bad.any(): break
        new[bad, 1:] *= 0.85
    out = np.clip(from_oklab(new), 0, 255)
    w = (weight * strength)[..., None]
    return rgb * (1 - w) + out * w


def clean_edges(rgb, new, w, inside, reach=4):
    """Rozhraní přebarveného peří a toho, co zůstává (obrys, líc, zobák, rule 'edge'): bod na rozhraní je směs obou barev, sám o sobě
    skoro šedý, takže se nepřebarvil a kolem oranžové líce vlaštovky zbyla šedá linka, u obrysu fialová. Tady se podíl směsi spočítá
    z nejbližší čisté barvy na obou stranách a bod se smíchá znovu z nové barvy peří a původní barvy druhé strany."""
    k3 = np.ones((3, 3), np.uint8)
    a = cv2.erode(((w > 0.9) & (inside > 0.9)).astype(np.uint8), k3)
    b = cv2.erode(((w < 0.08) & (inside > 0.9)).astype(np.uint8), k3)
    if not a.any() or not b.any(): return new
    # Přechod mezi krémovým bříškem a obrysem je směs dvou barev, které obě zůstávají, ale světlostí vypadá jako peří: bez peří
    # poblízku zůstane původní (jinak podél břicha vlaštovky svítila v nové barvě tenká nitka)
    L = to_oklab(rgb)[..., 0]
    keep = (w < 0.08) & (inside > 0.9)
    seam = cv2.dilate((keep & (L > 0.7)).astype(np.uint8), k3) & cv2.dilate((keep & (L < 0.4)).astype(np.uint8), k3)
    seam &= 1 - cv2.dilate(cv2.morphologyEx((w > 0.5).astype(np.uint8), cv2.MORPH_OPEN, k3), k3)
    new = np.where((seam > 0)[..., None], rgb, new)
    band = (a == 0) & (b == 0) & (inside > 0.02)

    def side(mask, *layers):
        m = mask.astype(np.float32)
        d, lab = cv2.distanceTransformWithLabels(1 - mask, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.nonzero(mask)
        look = np.zeros((lab.max() + 1, 2), np.int32)
        look[lab[ys, xs]] = np.stack([ys, xs], 1)
        at = look[lab[band]]
        n = cv2.GaussianBlur(m, (0, 0), 1.2) + 1e-4
        return d[band], [(cv2.GaussianBlur((q * m[..., None]).astype(np.float32), (0, 0), 1.2) / n[..., None])[at[:, 0], at[:, 1]] for q in layers]

    da, (ao, an) = side(a, rgb, new)
    db, (bo,) = side(b, rgb)
    p, q = rgb[band], new[band]
    ab = ao - bo
    len2 = np.maximum((ab ** 2).sum(1), 1)
    t = np.clip(((p - bo) * ab).sum(1) / len2, 0, 1)[:, None]
    rest = p - (t * ao + (1 - t) * bo)
    # Bod, který směsí obou stran není (jiná barva, tenká čára), si nechá běžný výsledek
    k = (1 - smooth(np.abs(rest).max(1), 24, 48)) * (1 - smooth(np.maximum(da, db), reach - 1, reach + 1)) * smooth(np.sqrt(len2), 30, 60)
    out = new.copy()
    out[band] = q + (np.clip(t * an + (1 - t) * bo + rest.mean(1, keepdims=True), 0, 255) - q) * k[:, None]
    return out


def eye_protect(over_base, closed, img_rgb, skin, iris=None):
    """Duhovka a odlesky: kde se obrázek (složený přes tělo) liší od těla se zavřenýma očima A barvou se nepodobá kůži či peří
    kolem očí (skin = vzorek barev OKLab z okolí očí, které se přebarví). Víčka, obočí a tváře nového výrazu mají barvu kůže,
    takže se přebarví s tělem; jinak by kolem očí zůstaly skvrny původní barvy. 0–1."""
    d = np.abs(over_base[..., :3] - closed[..., :3]).max(axis=2)
    region = smooth(d, 14, 34)
    ys, xs = np.nonzero(region > 0.05)
    p = np.zeros(region.shape, np.float32)
    if len(ys) and len(skin):
        lab = to_oklab(img_rgb[ys, xs])
        dist = np.sqrt(((lab[:, None, :] - skin[None, :, :]) ** 2).sum(-1)).min(axis=1)
        p[ys, xs] = region[ys, xs] * smooth(dist, 0.045, 0.085)
        if iris:
            # Duhovka podobná kůži (raptor: jantarová v hnědé): jasná a sytá místa v očích zůstanou vždy
            C = np.hypot(lab[:, 1], lab[:, 2])
            keep = region[ys, xs] * smooth(C, iris[0] - 0.015, iris[0] + 0.015) * smooth(lab[:, 0], iris[1] - 0.03, iris[1] + 0.03)
            if len(iris) > 2:
                # Jen do vzdálenosti iris[2] bodů od bílých odlesků v místě očí (otevřené oko je má, zavřené ne): zlaté peří obličeje
                # kokatrice má barvu duhovky a jinak by kolem zavřených a přivřených očí zůstaly oranžové skvrny
                lab_o = to_oklab(over_base[..., :3])
                shine = ((lab_o[..., 0] > 0.95) & (np.hypot(lab_o[..., 1], lab_o[..., 2]) < 0.03) & (region > 0.3)).astype(np.uint8)
                r = int(iris[2])
                zone = cv2.dilate(shine, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
                # Velké oko (výraz velke) má odlesků víc: obal skupiny vyplní i duhovku mezi nimi
                n, cc = cv2.connectedComponents(zone)
                zone = shine.copy()
                for i in range(1, n):
                    if shine[cc == i].sum() >= 30:
                        cv2.fillPoly(zone, [cv2.convexHull(cv2.findNonZero(((cc == i) & (shine > 0)).astype(np.uint8)))], 1)
                # Od odlesků se šíří jen přes světlé body: tmavý obrys oka zastaví, peří kolem oka zůstane mimo
                light = (lab_o[..., 0] > 0.33).astype(np.uint8)
                for _ in range(r): zone = cv2.dilate(zone, np.ones((3, 3), np.uint8)) & light
                zone = zone.astype(np.float32)
                keep = keep * cv2.GaussianBlur(zone, (0, 0), 1)[ys, xs]
            p[ys, xs] = np.maximum(p[ys, xs], keep)
    p = cv2.dilate(p, np.ones((3, 3), np.uint8))
    return cv2.GaussianBlur(p, (0, 0), 0.8)


def eye_disc(lab, spec, expr, dark=0.44):
    """Oko ptáka z profilu (rule 'eyes' = {fáze: (x, y, poloměr otevřeného oka, xv, yv, poloměr velkého oka)} v obrázku 512 × 512): celý
    kruh oka zůstane původní, i duhovka v barvě peří. U smutného oka jen oko samo (tmavé a bílé body), víčko přes něj se přebarví. 0–1."""
    x, y, r = spec[3:] if expr == 'velke' else spec[:3]
    if expr in ('zavrene', 'stastne'): return np.zeros(lab.shape[:2], np.float32)
    yy, xx = np.mgrid[:lab.shape[0], :lab.shape[1]].astype(np.float32)
    disc = np.clip(r + 0.5 - np.hypot(xx - x, yy - y), 0, 1)
    if expr != 'smutne': return disc
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    eye = np.maximum(1 - smooth(L, dark, dark + 0.06), smooth(L, 0.8, 0.86) * (1 - smooth(C, 0.03, 0.05)))
    return disc * cv2.GaussianBlur(eye.astype(np.float32), (0, 0), 0.6)


def eye_ball(comp, closed, skin, lids=False):
    """Celé otevřené oko (rule 'eye'): duhovka v barvě peří (šedá u husy, hnědá u kiviho a vrabce, žlutá u plameňáka) by se s ním
    přebarvila. Oko je tmavá plocha kolem bílých odlesků zornice (ne hvězdičky kolem hlavy) a tmavý kroužek kolem ní v místě, kde se
    vrstva liší od zavřených očí. V jejím obalu zůstane všechno, co tmavá čára uzavírá (duhovka, bělmo, odlesky), dál všechno tmavé
    a všechno, co se nepodobá peří kolem očí (víčko a místo pod obočím se přebarví). Vrací ochranu 0–1.
    lids = smutné oko: přebarví se i víčko trochu jiné barvy než peří."""
    region = smooth(np.abs(comp[..., :3] - closed[..., :3]).max(axis=2), 14, 34)
    p = np.zeros(region.shape, np.float32)
    lab = to_oklab(comp[..., :3])
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    here = region > 0.3
    n, cc, st, at = cv2.connectedComponentsWithStats(((L > 0.9) & (C < 0.04) & here).astype(np.uint8), connectivity=8)
    # Obrys oka i kousek vedle: kde se kryje s čarou zavřeného víčka, vrstva se od zavřených očí neliší
    wide = cv2.dilate(here.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    m, dd = cv2.connectedComponents((((L < 0.5) & here) | ((L < 0.36) & wide)).astype(np.uint8), connectivity=8)
    size = np.bincount(dd.ravel(), minlength=m)
    hull, top, half = np.zeros(region.shape, np.uint8), region.shape[0], region.shape[0]
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 4: continue
        g = (cc == i).astype(np.uint8)
        ring = (cv2.dilate(g, np.ones((7, 7), np.uint8)) > 0) & (g == 0)
        if (L[ring] < 0.5).mean() < 0.35: continue
        near = [k for k in np.unique(dd[ring]) if k and size[k] >= 30]
        if not near: continue
        wide = cv2.dilate(np.isin(dd, near).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0
        near = [k for k in np.unique(dd[wide]) if k and size[k] >= 30]
        top, half = min(top, st[i, cv2.CC_STAT_TOP]), min(half, at[i][1])
        cv2.fillPoly(hull, [cv2.convexHull(cv2.findNonZero((np.isin(dd, near) | (g > 0)).astype(np.uint8)))], 1)
    if not hull.any(): return p
    # Uzavřené plochy: světlejší místa, která celá leží v obalu oka (víčko a peří pod obočím sahají ven). Víc mezí světlosti: tmavě
    # hnědá duhovka vrabce je pod vyšší, slabý obrys oka plameňáka naopak propustí nižší. Víčko uzavřené mezi čarou řas a záhybem
    # (smutná kachna, vrabec) leží nad odleskem a má barvu peří, to se přebarví.
    closed_in, lid = np.zeros(region.shape, bool), np.zeros(region.shape, bool)
    for t in (0.36, 0.45, 0.55):
        _, parts, box, mid = cv2.connectedComponentsWithStats((L >= t).astype(np.uint8), connectivity=4)
        for i in np.setdiff1d(np.unique(parts[hull > 0]), np.append(np.unique(parts[hull == 0]), 0)):
            a = parts == i
            far = np.median(np.sqrt(((lab[a][:, None, :] - skin[None, :, :]) ** 2).sum(-1)).min(axis=1)) if mid[i][1] < half and len(skin) else 1
            if mid[i][1] < top and far < 0.05: continue
            if lids and box[i, cv2.CC_STAT_AREA] >= 100 and far < 0.085: lid |= a
            else: closed_in |= a
    # Vnější kraj oka je vínová čára (rim): jen vnitřek, jinak kolem oka zbyl proužek původního peří
    inner = cv2.erode(hull, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    ys, xs = np.nonzero(inner)
    if len(ys) and len(skin):
        dist = np.sqrt(((lab[ys, xs][:, None, :] - skin[None, :, :]) ** 2).sum(-1)).min(axis=1)
        p[ys, xs] = np.maximum(smooth(dist, 0.02, 0.05), 1 - smooth(L[ys, xs], 0.32, 0.4))
    p[(cv2.dilate(lid.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (L > 0.4)] = 0
    p[cv2.dilate((closed_in & ~lid).astype(np.uint8), np.ones((3, 3), np.uint8)) * hull > 0] = 1
    return cv2.GaussianBlur(p, (0, 0), 0.7)


def skin_sample(body, closed, w_body, n=700):
    """Barvy kůže či peří kolem očí (prstenec kolem místa, kde se oči mění), které se přebarví: vzorek OKLab."""
    d = np.abs(body[..., :3] - closed[..., :3]).max(axis=2) > 20
    m = d.astype(np.uint8)
    ring = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))) & (1 - cv2.dilate(m, np.ones((5, 5), np.uint8)))
    ys, xs = np.nonzero((ring > 0) & (w_body > 0.5))
    # Víčka zavřených očí jsou taky kůže
    ys2, xs2 = np.nonzero(d & (to_oklab(closed[..., :3])[..., 0] > 0.3))
    pts = np.concatenate([to_oklab(body[ys, xs, :3]), to_oklab(closed[ys2, xs2, :3])]) if len(ys) or len(ys2) else np.zeros((0, 3))
    if len(pts) > n: pts = pts[np.random.default_rng(1).choice(len(pts), n, replace=False)]
    return pts


def over(top, bottom):
    a = top[..., 3:4] / 255
    rgb = top[..., :3] * a + bottom[..., :3] * (1 - a)
    return np.dstack([rgb, np.maximum(top[..., 3], bottom[..., 3])])


def species_frames(sp, phase):
    base = f'hnizdo-{sp}-{phase}'
    names = [base] + [f'{base}-{e}' for e in EXPRESSIONS]
    if os.path.exists(os.path.join(SRC, f'{base}-kridla.webp')): names.append(f'{base}-kridla')
    return base, names


def phase_colors(phase, sp=None):
    """Barvy, které má fáze: dospělý všechny, mladší nádechy běžných a vzácných barev; sova jen své formy (nádech) a dospělá i Měsíční."""
    rule = SPECIES.get(sp, {})
    # Ptáci s pohádkovými barvami (paint): všechno jako super tvorové a k tomu Měsíční dospělého
    if rule.get('paint'): return list(COLORS) + ['mesicni'] if phase == 5 else COMMON + RARE
    if rule.get('owl'): return rule.get('forms', []) + (['mesicni'] if phase == 5 else [])
    return list(COLORS) if phase == 5 else COMMON + RARE


def color_def(col):
    return OWL_COLORS[col] if col in OWL_COLORS else COLORS[col]


PHASED = ('hue', 'cmin', 'lmin', 'lmax', 'lfloor', 'cmax', 'feet', 'ref', 'gloss', 'soft', 'line', 'maroon', 'rim', 'white', 'yellow', 'even', 'eye', 'ramp',
          'layer')


def phase_rule(rule, phase):
    """Pravidlo druhu pro jednu fázi: klíče z PHASED (hue, cmin, lmin, lmax, cmax, feet, ref, rim a další) mohou být po fázích ({fáze: hodnota}), když se mládě kreslí
    jinak než dospělý (fáze, která ve slovníku chybí, klíč nemá)."""
    return {k: (v[phase] if k in PHASED and isinstance(v, dict) else v) for k, v in rule.items()
            if not (k in PHASED and isinstance(v, dict) and phase not in v)}


def moon_rule(rule):
    """Pravidlo druhu s odstínem jen pro Měsíční: klíče z rule['moon'] přebijí běžné (ostatní barvy se nemění). Měsíční má pevnou světlost,
    takže zesvětlí i tmavý stín krovek, který se od vínového obrysu skoro neliší, a prozradí hranaté bloky komprese v barvě. Navíc proto umí:
    soft = σ: barva se posoudí na lehce rozmazané vrstvě složené přes tělo; full = mnohoúhelníky po fázích vedené těsně uvnitř obrysu,
    ve kterých se přebarví celá plocha."""
    return {**{k: v for k, v in rule.items() if k != 'moon'}, **rule['moon']} if 'moon' in rule and not rule.get('dark') else None


def blur_inside(rgb, inside, sigma):
    """Rozmazání jen z bodů uvnitř samolepky (inside), ať se do obrysu nepřimíchá krémový okraj."""
    k = np.clip(inside, 0, 1).astype(np.float32)[..., None]
    return np.where(k > 0.02, cv2.GaussianBlur(rgb * k, (0, 0), sigma) / np.maximum(cv2.GaussianBlur(k, (0, 0), sigma)[..., None], 1e-3), rgb)


def poly_mask(shape, polys):
    """Mnohoúhelníky jako maska 0–1 s okrajem změkčeným asi o bod."""
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(poly, np.int32) for poly in polys], 1)
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)


def build(sp, colors=None, write=True, phases=PHASES, layers=None):
    made = {}
    for phase in phases:
        rule = phase_rule(SPECIES[sp], phase)
        base, names = species_frames(sp, phase)
        if layers:
            # Jen vybrané vrstvy (--layers=mrk: po překreslení pootevřeného oka stačí přebarvit jen je)
            names = [n for n in names if ('telo' if n == base else n[len(base) + 1:]) in layers]
        body = load(base)
        scene = load(f'{base}-scena')[..., 3] / 255
        closed = over(load(f'{base}-zavrene'), body)
        inside_b = scene
        dark = rule.get('dark')
        rows = np.nonzero((body[..., 3] > 127).any(axis=1))[0]
        top, height = rows.min(), rows.max() - rows.min() + 1
        y = (np.arange(body.shape[0], dtype=np.float32) - top) / height
        ymap = np.repeat(y[:, None], body.shape[1], axis=1)
        if dark:
            # Tmavé peří: barva peří a jeho oblast z těla, výrazy a křídla podle stejné barvy peří (stejný výsledek ve všech vrstvách)
            ref = dark_ref(body, inside_b, rule, phase)
            lab_b = to_oklab(body[..., :3])
            region_b = dark_region(lab_b, inside_b, rule, ref, phase)
            w_b = dark_color(lab_b, rule, ref, True) * region_b * inside_b
        else:
            w_b, lab_b, C_b, h_b = body_weight(body[..., :3], rule, ymap)
            w_b = w_b * inside_b
            moon = moon_rule(rule) if phase == 5 else None
            sel = w_b > 0.6
            ref = {'h': float(np.degrees(np.arctan2(np.median(lab_b[..., 2][sel]), np.median(lab_b[..., 1][sel]))) % 360) if sel.any() else 0.0,
                   'c': float(np.median(C_b[sel])) if sel.any() else 0.05, 'L': float(np.median(lab_b[..., 0][sel])) if sel.any() else 0.5}
        # Nádech mladších: plná barva nahoře, dolů odezní (podle obrysu těla, stejné pro tělo, výrazy i křídla)
        # whole: přirozená forma na celém těle i u mladších (výreček americký: šedá hlava s rezavými křídly by vypadala jako dva ptáci)
        tint4 = np.repeat((1 - smooth(y, TINT_TOP, TINT_FADE))[:, None], body.shape[1], axis=1) if not rule.get('whole') else np.ones(body.shape[:2], np.float32)
        skin = skin_sample(body, closed, w_b)
        for name in names:
            img = body if name == base else load(name)
            if name.endswith('-kridla'):
                inside = load(f'{base}-kridla-scena')[..., 3] / 255
                prot = np.zeros(inside.shape, np.float32)
                comp, inside_r = over(img, body), np.maximum(inside, scene)
            else:
                inside = scene
                # Pootevřené oko (mrk) leží přes zavřené oči, ostatní výrazy přes tělo
                comp, inside_r = (body if name == base else over(img, closed if name.endswith('-mrk') else body)), scene
                # Tmavé peří oči nechrání: zorničky a duhovky jsou vínové nebo barevné a vyřadí je barva (rule 'dark'); ochrana by
                # nechala tmavý zubatý lem kolem čar víček a obočí výrazů na přebarvené hlavě
                prot = np.zeros(inside.shape, np.float32) if dark or rule.get('free') else eye_protect(comp, closed, img[..., :3], skin, rule.get('iris'))
                if rule.get('eye') and not dark:
                    # Mimo oko (stín u oka, místo zavřeného víčka) je peří: chrání se tam jen tmavé čáry a bílé hvězdičky
                    Lc = to_oklab(comp[..., :3])[..., 0]
                    # (stars: False = výrazy bez hvězdiček: u krémového obličeje by kolem čar víček zbyl světlý proužek)
                    stars = smooth(Lc, 0.9, 0.95) if rule.get('stars', True) else 0
                    prot = np.maximum(prot * np.maximum(stars, 1 - smooth(Lc, 0.36, 0.44)), eye_ball(comp, closed, skin, name.endswith('-smutne')))
                    # Bělmo stejně světlé jako obličej, které od něj dělí jen slabá čára: elipsy očí (střed, poloosy) po vrstvách a fázích
                    for cx, cy, rx, ry in rule.get('balls', {}).get(name[len(base) + 1:], {}).get(phase, []):
                        m = np.zeros(inside.shape, np.float32)
                        cv2.ellipse(m, ((cx, cy), (2 * rx, 2 * ry), 0), 1, -1)
                        prot = np.maximum(prot, cv2.GaussianBlur(m, (0, 0), 0.8))
                if phase in rule.get('eyes', {}): prot = np.maximum(prot, eye_disc(to_oklab(img[..., :3]), rule['eyes'][phase], name[len(base) + 1:], 0.29 if dark else 0.44))
            if dark:
                # Oblast peří se hledá na vrstvě složené přes tělo (víčka a křídla navazují na peří těla), barva podle vrstvy samotné
                lab = to_oklab(img[..., :3])
                # soft = σ: barva se posoudí na lehce rozmazané vrstvě složené přes tělo, ať stínování k obrysu nezůstane zubaté
                labc = to_oklab(cv2.GaussianBlur(comp[..., :3], (0, 0), rule['soft'])) if rule.get('soft') else lab
                w = dark_color(labc, rule, ref, True) * (region_b if name == base else dark_region(to_oklab(comp[..., :3]), inside_r, rule, ref, phase))
                if rule.get('full', {}).get(phase) and not name.endswith('-kridla'): w = np.maximum(w, poly_mask(w.shape, rule['full'][phase]))
                hot = rule.get('hot', {}).get(phase) if name.endswith('-kridla') else None
                if hot:
                    # Hnědá blána ve stínu (vzdálené křídlo wyverny) je tmavá a málo sytá jako peří, ale teplejší: v obdélníku (x0, y0, x1, y1)
                    # se teplé plochy ve snímku křídel nepřebarví, okraj změkčený, ať kosti nejsou zubaté
                    x0, y0, x1, y1 = hot
                    warm = smooth(cv2.GaussianBlur(to_oklab(comp[..., :3])[..., 1].astype(np.float32), (0, 0), 1.0), 0.012, 0.034)
                    w[y0:y1, x0:x1] *= 1 - cv2.GaussianBlur(warm.astype(np.float32), (0, 0), 0.6)[y0:y1, x0:x1]
                C = h = None
            else:
                def hue_part(rule):
                    """Co se z vrstvy přebarví podle odstínu (0–1) a její barvy; pro Měsíční se volá s moon_rule."""
                    # layer = jiné meze jen pro jednu vrstvu (vzdálené křídlo ve stínu bývá tmavší než zbytek peří)
                    own = {**rule, **rule.get('layer', {}).get(name[len(base) + 1:], {})}
                    w, lab, C, h = body_weight(img[..., :3], own, ymap)
                    if 'soft' in rule: w = body_weight(blur_inside(comp[..., :3], inside_r, rule['soft']), own, ymap)[0]
                    if 'solid' in rule: w = solid_weight(w, lab[..., 0], body_weight(comp[..., :3], rule, ymap)[0] * inside_r, rule, inside_r, to_oklab(comp[..., :3])[..., 0])
                    take = rule.get('take', {}).get(phase, [])
                    if take and not (name.endswith('-kridla') and rule.get('edge')):
                        # Světlejší místa uvnitř plochy, která se přebarví celá (široký lem s odleskem na závitu užovky): mnohoúhelníky po fázích
                        m = np.zeros(w.shape, np.uint8)
                        cv2.fillPoly(m, [np.array(poly, np.int32) for poly in take], 1)
                        w = np.maximum(w, cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8) * smooth(lab[..., 0], *rule.get('takel', (0.36, 0.44))))
                    cut = rule.get('cut', {}).get(phase, [])
                    if cut:
                        # Části v odstínu peří, které zůstanou (žlutý zobák kokatrice): mnohoúhelníky po fázích, okraj změkčený
                        m = np.zeros(w.shape, np.uint8)
                        # Po jednom: společné volání překryv dvou mnohoúhelníků zase vyřízne (sudá a lichá výplň)
                        for poly in cut: cv2.fillPoly(m, [np.array(poly, np.int32)], 1)
                        m = m.astype(np.float32)
                        # Snímek křídel: mnohoúhelník platí jen uvnitř siluety těla, křídlo vykreslené za zobákem se přebarví celé
                        if name.endswith('-kridla') and rule.get('edge'): m *= scene > 0.5
                        w = w * (1 - cv2.GaussianBlur(m, (0, 0), 0.8))
                    if rule.get('full', {}).get(phase): w = np.maximum(w, poly_mask(w.shape, rule['full'][phase]))
                    return w, lab, C, h
                w, lab, C, h = hue_part(rule)
            # Tmavé zorničky a duhovky v místě očí (kde se vrstva liší od zavřených očí): barvy s pevnou světlostí (lset, Měsíční)
            # by je zesvětlily do šedé a v těle i ve výrazech by oko vypadalo vybledle, mrkací vrstva s tmavším okem by pak problikla
            eye_dark = None
            if not dark and not name.endswith('-kridla') and not rule.get('free'):
                eye = smooth(np.abs(comp[..., :3] - closed[..., :3]).max(axis=2), 14, 34)
                eye_dark = cv2.GaussianBlur(cv2.dilate((eye * (1 - smooth(lab[..., 0], 0.3, 0.42))).astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), 0.8)
            w = w * inside * (1 - prot)
            w_moon = hue_part(moon)[0] * inside * (1 - prot) if not dark and moon and 'mesicni' in (colors or phase_colors(phase, sp)) else w
            for col in (colors or phase_colors(phase, sp)):
                if col not in phase_colors(phase, sp): continue
                strength = 1.0 if phase == 5 else tint4 * TINT_PHASE[phase] * (TINT_RARE if col in RARE else 1.0)
                if dark:
                    target = {**DARK_COLORS[col], **rule.get('over', {}).get(col, {})}
                    rgb = recolor_dark(img[..., :3], w, lab, rule, target, ref, strength)
                    if 'pale' in rule: rgb = pale_belly(rgb, lab, rule['pale'], target, y, inside)
                    if 'lids' in rule and name.endswith(('-zavrene', '-stastne')):
                        if isinstance(rule['lids'], tuple): rgb = dark_lids(rgb, lab, comp, body, rule['lids'], target, inside)
                        elif phase in rule['lids']['eye']:
                            keep = np.zeros(w.shape, np.uint8)
                            polys = rule.get('cut', {}).get(phase, [])
                            if polys: cv2.fillPoly(keep, [np.array(poly, np.int32) for poly in polys], 1)
                            ex, ey = rule['lids']['eye'][phase][:2]
                            power = float(np.broadcast_to(strength, w.shape)[int(ey), int(ex)])
                            def paint(c):
                                flat = np.array(c, np.float32).reshape(1, 1, 3)
                                return recolor_dark(flat, np.ones((1, 1), np.float32), to_oklab(flat), rule, target, ref, power)[0, 0]
                            rgb = clean_lids(rgb, lab, rule['lids']['eye'][phase], rule['lids']['line'], cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 0.8), body, paint)
                else:
                    target = {**color_def(col), **rule.get('over', {}).get(col, {})}
                    # tone = podíl posunu k pevné světlosti barvy (DARK_COLORS): tmavě modrá vlaštovka by se samotným posunem byla ve
                    # Zlaté a Slunečné olivově hnědá
                    if 'tone' in rule and 'lset' not in target: target['l'] = (DARK_COLORS[col]['L'] - ref['L']) * rule['tone']
                    if 'cfloor' in target: target['yk'] = smooth(y, rule.get('cy', 0.4) - 0.06, rule.get('cy', 0.4) + 0.06)[:, None]
                    wm = w_moon if col == 'mesicni' else w
                    wc = wm * (1 - eye_dark) if 'lset' in target and eye_dark is not None else wm
                    rgb = recolor(img[..., :3], wc, lab, C, h, rule, target, ref, strength)
                    if rule.get('eyeline') and 'lset' in target and eye_dark is not None:
                        # Vínové čáry kolem očí (víčko, řasy) k šedému peří: tmavé zůstanou, jen bez barvy, a jejich měkký kraj přejde do
                        # nové barvy peří (jinak kolem nich zůstane rezavý proužek)
                        g = lab.copy(); g[..., 1:] *= 0.2
                        k = (np.clip(wm, 0, 1) * eye_dark * np.clip(strength, 0, 1))[..., None]
                        full = recolor(img[..., :3], wm, lab, C, h, rule, target, ref, strength)
                        rgb = full * (1 - k) + from_oklab(g) * k
                    if rule.get('edge'): rgb = clean_edges(img[..., :3], rgb, wm, inside)
                arr = np.dstack([rgb, img[..., 3]])
                out_name = f'{name}-{col}'
                made[out_name] = arr
                if write:
                    os.makedirs(OUT, exist_ok=True)
                    q = (84 if name == base or name.endswith('-kridla') else 82) + rule.get('q', 0)  # rule 'q': složka barev má strop
                    # method 4: stejná velikost (rozdíl do 1 %) a kvalita jako method 6, ten ale průhlednost zkouší asi stokrát déle
                    Image.fromarray(arr.round().clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, out_name + '.webp'), 'WEBP', quality=q, alpha_quality=100, method=4)
    return made


# Změna barvy kůže chameleona podle nálady (docs/OBRAZKY.md oddíl 74): jen pro původní barvu, všechny fáze 1–5.
# Každý posun pracuje v OKLab nad přesně stejnou siluetou (bílý boční pruh, tmavé obrysy a oči zůstanou nedotčené).
MOOD_SHIFTS = {
    'stastne': {'dh': -6.0, 'cmul': 1.48, 'dl': 0.04},     # živá tropická tyrkysová a syté ohnivé pruhy
    'velke': {'dh': -42.0, 'cmul': 1.38, 'dl': 0.07},     # jasně limetková a oranžová (hladový, nadšený)
    'smutne': {'dh': -28.0, 'cmul': 0.28, 'dl': -0.10},   # tlumená olivově šedá (smutný, nemocný)
    'zavrene': {'dh': 34.0, 'cmul': 0.34, 'dl': 0.11},    # bledá šedomodrá (spí, odpočívá)
}


def build_mood(sp, write=True):
    """Těla podle nálady pro druhy s rule['mood'] = True: hnizdo-<sp>-<1..5>-nalada-<vyraz>.webp."""
    rule = SPECIES[sp]
    if not rule.get('mood'): return {}
    made = {}
    for phase in (1, 2, 3, 4, 5):
        base = f'hnizdo-{sp}-{phase}'
        body = load(base)
        scene = load(f'{base}-scena')[..., 3] / 255
        closed = over(load(f'{base}-zavrene'), body)
        lab = to_oklab(body[..., :3])
        L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
        C = np.hypot(a, b)
        h = (np.degrees(np.arctan2(b, a)) + 360) % 360
        # Chránit bílý pruh (nízká sytost), tmavý obrys (nízká světlost) a duhovku/zornici očí
        w_body = smooth(L, 0.22, 0.30) * smooth(C, 0.032, 0.065) * scene
        skin = skin_sample(body, closed, w_body)
        prot = eye_protect(body, closed, body[..., :3], skin, rule.get('iris'))
        w = (w_body * (1 - prot))[..., None]
        for mood_id, spec in MOOD_SHIFTS.items():
            nh = (h + spec['dh']) % 360
            nc = np.minimum(C * spec['cmul'], 0.32)
            nL = np.clip(L + spec['dl'], 0.04, 0.96)
            new = np.stack([nL, nc * np.cos(np.radians(nh)), nc * np.sin(np.radians(nh))], -1)
            for _ in range(6):
                out = from_oklab(new)
                bad = ((out < -0.5) | (out > 255.5)).any(-1)
                if not bad.any(): break
                new[bad, 1:] *= 0.85
            rgb = body[..., :3] * (1 - w) + np.clip(from_oklab(new), 0, 255) * w
            arr = np.dstack([rgb, body[..., 3]])
            out_name = f'{base}-nalada-{mood_id}'
            made[out_name] = arr
            if write:
                os.makedirs(OUT, exist_ok=True)
                Image.fromarray(arr.round().clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, out_name + '.webp'), 'WEBP', quality=84, alpha_quality=100, method=4)
    return made


def build_one(args):
    sp, colors, phases, layers = args
    build(sp, colors, phases=phases, layers=layers)
    if SPECIES[sp].get('mood') and tuple(phases) == tuple(PHASES) and not layers: build_mood(sp)
    return sp


def preview(path, species, dark=False):
    """Mřížka druh × barva (dospělý, fáze 5) a vpravo nádechy dospívajícího (fáze 4), světlé nebo tmavé pozadí."""
    cell = 150
    cols = ['puvodni'] + list(COLORS)
    nad = COMMON
    bg = (30, 34, 40) if dark else (246, 241, 230)
    sheet = Image.new('RGB', (cell * (len(cols) + len(nad)) + 20, cell * len(species) + 30), bg)
    from PIL import ImageDraw
    d = ImageDraw.Draw(sheet)
    fg = (230, 230, 230) if dark else (40, 40, 40)
    for j, col in enumerate(cols + nad):
        d.text((j * cell + (20 if j >= len(cols) else 0) + 6, 8), (col if j < len(cols) else f'4: {col}'), fill=fg)
    for i, sp in enumerate(species):
        for j, col in enumerate(cols + nad):
            phase = 5 if j < len(cols) else 4
            name = f'hnizdo-{sp}-{phase}'
            im = Image.open(os.path.join(SRC, name + '.webp') if col == 'puvodni' else os.path.join(OUT, f'{name}-{col}.webp')).convert('RGBA').resize((cell, cell), Image.LANCZOS)
            sheet.paste(im, (j * cell + (20 if j >= len(cols) else 0), 30 + i * cell), im)
    sheet.save(path)
    print(path)


def tints_preview(path, species, dark=False, colors=('pulnocni', 'koralova', 'mechova', 'slunecna', 'rubinova', 'ledova')):
    """Nádechy podle fáze: řádek = druh, skupiny sloupců = barva (původní a několik barev), v každé fáze 2–5."""
    from PIL import ImageDraw
    cell = 96
    groups = ['puvodni'] + list(colors)
    gap = 14
    bg = (30, 34, 40) if dark else (246, 241, 230)
    width = len(groups) * (4 * cell + gap) + 90
    sheet = Image.new('RGB', (width, cell * len(species) + 44), bg)
    d = ImageDraw.Draw(sheet)
    fg = (230, 230, 230) if dark else (40, 40, 40)
    for g, col in enumerate(groups):
        x0 = 90 + g * (4 * cell + gap)
        d.text((x0 + 4, 4), col, fill=fg)
        for k, phase in enumerate((2, 3, 4, 5)):
            d.text((x0 + k * cell + 4, 22), f'fáze {phase}', fill=fg)
    for i, sp in enumerate(species):
        d.text((6, 44 + i * cell + cell // 2 - 6), sp, fill=fg)
        for g, col in enumerate(groups):
            x0 = 90 + g * (4 * cell + gap)
            for k, phase in enumerate((2, 3, 4, 5)):
                name = f'hnizdo-{sp}-{phase}'
                src = os.path.join(OUT, f'{name}-{col}.webp')
                if col == 'puvodni' or not os.path.exists(src): src = os.path.join(SRC, name + '.webp')
                im = Image.open(src).convert('RGBA').resize((cell, cell), Image.LANCZOS)
                sheet.paste(im, (x0 + k * cell, 44 + i * cell), im)
    sheet.save(path)
    print(path)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opts = dict(a[2:].split('=', 1) if '=' in a else (a[2:], '1') for a in sys.argv[1:] if a.startswith('--'))
    # Bez výčtu druhů jen druhy, které už mají obrázky (Novoroční želvička zatím kreslí zástupného ptakopyska, nest.js SPECIES.stand)
    species = args or [sp for sp in SPECIES if os.path.exists(os.path.join(SRC, f'hnizdo-{sp}-5.webp'))]
    if 'only-preview' not in opts:
        # Druhy paralelně (kódování WebP method 4, od 22. 12. 2026 místo 6: 0,03 s místo 2–3 s na soubor, velikost do pár procent stejná)
        from multiprocessing import Pool
        with Pool(min(len(species), int(opts.get('jobs', 0)) or max(1, (os.cpu_count() or 2)))) as pool:
            # --colors=a,b jen vybrané barvy (ostatní soubory zůstanou beze změny)
            only = [c for c in opts['colors'].split(',') if c in COLORS or c in OWL_COLORS] if 'colors' in opts else None
            # --phases=2,3 jen vybrané fáze
            phases = tuple(int(p) for p in opts['phases'].split(',') if p in '2345') if 'phases' in opts else PHASES
            # --layers=telo,mrk,kridla,zavrene,… jen vybrané vrstvy (telo = tělo samotné)
            layers = tuple(opts['layers'].split(',')) if 'layers' in opts else None
            for sp in pool.imap_unordered(build_one, [(sp, only, phases, layers) for sp in species]):
                print(sp, flush=True)
    if 'preview' in opts: preview(opts['preview'], species, 'dark' in opts)
    if 'tints' in opts: tints_preview(opts['tints'], species, 'dark' in opts)
