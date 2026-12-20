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
#    v rozsahu druhu, nebo u šedých a černých tvorů (robot, tučňák, pštros, albatros) neutrální plocha v rozsahu světlosti.
#    Oči se chrání samy: kde se obrázek liší od těla se zavřenýma očima (duhovka, zornička, odlesk), barva zůstane; víčka a kůže
#    kolem očí jsou v obou stejné, takže se přebarví. Zobák, drápy, oheň, hřebínek a další se chrání rozsahem odstínu.
#  - Přebarvení drží stínování a sytost: v OKLab se odstín posune k cílovému (rozdíly odstínů těla se zachovají, jen zúžené),
#    sytost se přepočítá poměrem k průměru těla a světlost se posune o krok barvy. Žádné prosté otočení odstínu.
#  - Třpytivá barva má navíc jemně zesílené odlesky; vlastní třpyt (jiskřičky) dělá hra v CSS (src/input.css .hn-sparkle).
# Spuštění: python3 scripts/hnizdo-barvy.py [druh …] [--colors=barva,…] [--phases=2,3,…] [--preview=soubor.png] [--tints=soubor.png] [--dark] [--only-preview]   (Pillow, numpy, opencv; druhy paralelně)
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
TINT_TOP = 0.3
TINT_FADE = 0.78
# Síla nádechu mladších fází (dospívající plně jako dřív) a vzácné barvy (jen jemná nápověda, ať nic přesně neprozradí)
TINT_PHASE = {2: 0.3, 3: 0.55, 4: 1.0}
TINT_RARE = 0.6
PHASES = (2, 3, 4, 5)

# Pravidla druhů: hue = rozsahy odstínu těla [(od, do)] (stupně, s měkkým okrajem SOFT), cmin = nejmenší sytost; neutral = šedé
# a černé tvory obarví v rozsahu světlosti (lmin, lmax) jen málo sytou plochu (cmax); thick = jen tlusté tmavé plochy (ne obrys);
# iris = (sytost, světlost) duhovky podobné kůži, která v očích zůstane vždy; csat = násobek cílové sytosti (tmavá srst s jasným bříškem by jinak křičela); over = vlastní cíl barvy pro druh, kde by obecný splynul s původní barvou (h, c, l)
SOFT = 8
SPECIES = {
    'dracek': {'hue': [(105, 175)], 'cmin': 0.05, 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    'fenix': {'hue': [(0, 62), (345, 360)], 'cmin': 0.09, 'over': {'koralova': {'h': 350, 'c': 0.15, 'l': 0.04}, 'rubinova': {'h': 355, 'c': 0.17, 'l': -0.1}, 'ruzova': {'h': 0, 'c': 0.08, 'l': 0.13}}},
    'axolotl': {'hue': [(320, 360), (0, 45)], 'cmin': 0.015, 'lmin': 0.45, 'over': {'koralova': {'h': 48, 'c': 0.11, 'l': 0.02}, 'mandarinkova': {'h': 64, 'c': 0.16, 'l': 0.0}}},
    'tucnak': {'neutral': True, 'lmin': 0.0, 'lmax': 0.42, 'cmax': 0.05, 'thick': 4, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
                 'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    'robot': {'neutral': True, 'lmin': 0.42, 'lmax': 0.97, 'cmax': 0.04, 'over': {'rubinova': {'h': 10, 'c': 0.19, 'l': -0.22}, 'popelava': {'h': 60, 'c': 0.012, 'l': -0.3}}},
    'raptor': {'hue': [(40, 95)], 'cmin': 0.025, 'lmin': 0.3, 'iris': (0.1, 0.55), 'over': {'cokoladova': {'h': 38, 'c': 0.08, 'l': -0.24}}},
    'pterodaktyl': {'hue': [(170, 250)], 'cmin': 0.025, 'over': {'ledova': {'h': 240, 'c': 0.035, 'l': 0.22}, 'tyrkysova': {'h': 188, 'c': 0.12, 'l': 0.1}}},
    'albatros': {'neutral': True, 'lmin': 0.0, 'lmax': 0.62, 'cmax': 0.05, 'thick': 4, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
                 'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    'slepice': {'hue': [(40, 72)], 'cmin': 0.05, 'over': {'mandarinkova': {'h': 64, 'c': 0.17, 'l': 0.1}, 'cokoladova': {'h': 45, 'c': 0.07, 'l': -0.25}}},
    'pstros': {'neutral': True, 'lmin': 0.0, 'lmax': 0.5, 'cmax': 0.05, 'thick': 3, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
                 'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    'ptakopysk': {'hue': [(18, 95)], 'cmin': 0.03, 'lmin': 0.3, 'csat': 0.55, 'over': {'slunecna': {'h': 90, 'c': 0.2, 'l': 0.24}}},
    'hyl': {'hue': [(0, 40), (340, 360)], 'cmin': 0.06, 'over': {'koralova': {'h': 55, 'c': 0.12, 'l': 0.04}, 'rubinova': {'h': 0, 'c': 0.16, 'l': -0.12}, 'mandarinkova': {'h': 66, 'c': 0.17, 'l': 0.08}}},
    # Novoroční želvička (docs/OBRAZKY.md oddíl 51): zelená kůže a zelenohnědý krunýř se přebarví, zlatá prskavka a čtyřlístek ne
    # (čtyřlístek na krunýři je také zelený a přebarví se s ním; po dodání obrázků zkontrolovat náhled --preview)
    'zelvicka': {'hue': [(100, 165)], 'cmin': 0.04, 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    # Legendární tvorové (docs/OBRAZKY.md oddíl 56): pták Noh má zlatohnědé peří (přebarví se), krémovou hlavu a zlatožlutý zobák
    # a nohy (zůstanou, odstín nad 80); hipogryf je bílý a stříbrošedý jako albatros: přebarví se šedá srst a křídla (neutral),
    # bílá hruď a hlava zůstanou světlé, nebesky modré oči a žlutý zobák chrání sytost
    'noh': {'hue': [(38, 80)], 'cmin': 0.03, 'lmin': 0.28, 'iris': (0.1, 0.55)},
    'hipogryf': {'neutral': True, 'lmin': 0.45, 'lmax': 0.9, 'cmax': 0.04},
    # Krtník (docs/OBRAZKY.md oddíl 73): zelené tělo, bodliny a mátové bříško se přebarví jako u dráčka (odstín zelené), hnědé oči
    # chrání odstín a iris, tmavý obrys lmin
    'krtnik': {'hue': [(100, 170)], 'cmin': 0.04, 'iris': (0.1, 0.55), 'over': {'mechova': {'h': 165, 'c': 0.08, 'l': -0.06}}},
    # Sovy (oddíl 27): owl = celé peří kromě obrysu (lmin), očí a zobáku (cmax, žlutá); forms = skutečné barevné formy druhu
    'pustik': {'owl': True, 'lmin': 0.22, 'cmax': 0.12, 'forms': ['seda', 'rezava']},
    'vyrecek': {'owl': True, 'lmin': 0.22, 'cmax': 0.12, 'forms': ['seda', 'rezava']},
    'palena': {'owl': True, 'lmin': 0.22, 'cmax': 0.15, 'forms': ['tmavoprsa'], 'cy': 0.42},
    'belavy': {'owl': True, 'lmin': 0.22, 'cmax': 0.12, 'forms': ['tmava']},
    **{sp: {'owl': True, 'lmin': 0.22, 'cmax': 0.15} for sp in ['sycek', 'kalous', 'kulisek', 'rousny', 'krahujova', 'snezna', 'bradaty', 'vyr']},
    # Ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29): skutečné formy nemají, ale od 1. 12. 2026 dostanou pohádkové barvy jako super
    # tvorové (paint: všechny běžné, vzácné a třpytivé barvy, nádechy od mláděte, Měsíční). Co se přebarví a co zůstane:
    #  - výr Blakistonův, kulíšek trpasličí: celé hnědé peří jako u sov (owl); žluté oči a zobák chrání sytost (cmax), tmavý obrys lmin
    #  - ledňáček: modré a oranžové peří (owl s vyšším cmax, odstíny se posunou spolu, takže zůstane dvoubarevný), bílé skvrny na krku
    #    zůstanou světlé (malá sytost); černý zobák chrání lmin, oči rozdíl proti zavřeným, červené nožky feet (odstín 0–34 ve spodní pětině)
    #  - tukan: jen černé peří (neutral a thick jako tučňák, stejné cíle over), bílé hrdlo, oranžový zobák a modrý kroužek kolem oka zůstanou
    #  - plameňák: růžové (u mláděte šedé) peří (owl s vyšším cmax); černou špičku zobáku chrání lmin, růžové nohy feet (spodní 40 %
    #    výšky, odstín růžové); světlá část zobáku se přebarví s peřím. Tukan a plameňák zatím obrázky nemají (po 28. 12. 2026 zkontrolovat
    #    náhled --preview a případně upravit feet a cmax)
    'blakiston': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.15},
    'trpaslici': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.15},
    'lednacek': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'feet': (0.8, [(0, 34), (350, 360)])},
    'tukan': {'neutral': True, 'paint': True, 'lmin': 0.0, 'lmax': 0.42, 'cmax': 0.05, 'thick': 4, 'main': True, 'rim': True, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
              'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    'plamenak': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'feet': (0.6, [(330, 360), (0, 40)])},
    # 9 nových vzácných ptáků (20. 12. 2026, schéma 83):
    # - papuchalk: černobílé peří a oranžový zobák (neutral + thick pro černé peří jako tukan, bílý bok a barevný zobák zůstanou)
    'papuchalk': {'neutral': True, 'paint': True, 'lmin': 0.0, 'lmax': 0.42, 'cmax': 0.05, 'thick': 4, 'main': True, 'rim': True, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
                  'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    # - kivi, pav, kolibrik, husa, ara: pestré/hnědé/modré peří (owl s vyšším cmax posune hlavní odstíny spolu)
    'kivi': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'pav': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'kolibrik': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'husa': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'feet': (0.8, [(0, 45), (345, 360)])},
    'ara': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    # - labut, pelikan, kakadu: převážně bílé peří (neutral jako hipogryf, zobáky/chocholky/nohy chrání sytost)
    'labut': {'neutral': True, 'paint': True, 'lmin': 0.45, 'lmax': 0.96, 'cmax': 0.05},
    'pelikan': {'neutral': True, 'paint': True, 'lmin': 0.45, 'lmax': 0.96, 'cmax': 0.06},
    'kakadu': {'neutral': True, 'paint': True, 'lmin': 0.45, 'lmax': 0.96, 'cmax': 0.05},
    # Chameleon pardálí (docs/OBRAZKY.md oddíl 74): tyrkysově zelené tělo a korálové pruhy (owl s vyšším cmax: oba odstíny se posunou
    # spolu a pruhování zůstane), bílý boční pruh zůstane světlý (nízká sytost), tmavý obrys lmin, oči chrání rozdíl proti zavřeným.
    # Pro původní barvu navíc 4 těla podle nálady (build_mood, hnizdo-chameleon-<1–5>-nalada-<stastne|velke|smutne|zavrene>.webp).
    'chameleon': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'mood': True},
    # Ještěrka obecná (docs/OBRAZKY.md oddíl 75): zelené boky a hnědý pruh na zádech se přebarví spolu (owl s vyšším cmax), krémové bříško
    # a bílé čárky zůstanou světlé, tmavý obrys lmin, oči chrání rozdíl proti zavřeným.
    'jesterka': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    # Beruška / slunéčko sedmitečné (docs/OBRAZKY.md oddíl 76): červené krovky (fáze 5), žlutooranžové krovky (fáze 4),
    # zlatooranžová kukla (fáze 3) i oranžové skvrny larvy (fáze 2) se přebarví přes hue + cmin; tmavohnědá hlava, nohy,
    # černé tečky, bílé skvrny na štítu a obrys zůstanou (bez mesicni, protože je to super tvor).
    'beruska': {'hue': [(0, 100), (345, 360)], 'cmin': 0.08, 'lmin': 0.28, 'iris': (0.1, 0.55)},
    # Legendární Nága (docs/OBRAZKY.md oddíl 77): tyrkysovo-smaragdové šupiny a kobří límec se přebarví přes hue;
    # zlatá korunka, krémové bříško, korálové drahokamy a tmavý obrys zůstanou.
    'naga': {'hue': [(135, 225)], 'cmin': 0.05, 'lmin': 0.22, 'iris': (0.1, 0.55)},
    # 4 noví legendární tvorové (20. 12. 2026, schéma 88):
    # - salamandra: obsidiánové tělo (neutral + main + rim) proti žhavým zlatým skvrnám
    'salamandra': {'neutral': True, 'lmin': 0.0, 'lmax': 0.38, 'cmax': 0.08, 'thick': 3, 'main': True, 'rim': True, 'iris': (0.1, 0.55)},
    # - kokatrice: zlatohnědé peří i smaragdový hadí ocas se přebarví přes hue; karmínový hřeben a obrys zůstanou
    'kokatrice': {'hue': [(15, 70), (120, 195)], 'cmin': 0.08, 'lmin': 0.25, 'iris': (0.1, 0.55)},
    # - wyverna: safírovo-tyrkysové šupiny přes hue; krémové bříško, zlaté rohy a obrys zůstanou
    'wyverna': {'hue': [(165, 255)], 'cmin': 0.06, 'lmin': 0.20, 'iris': (0.1, 0.55)},
    # - amfisbaena: nefritovo-smaragdové šupiny přes hue (stejně jako Nága); perlové bříško a zlaté prvky zůstanou
    'amfisbaena': {'hue': [(130, 215)], 'cmin': 0.06, 'lmin': 0.24, 'iris': (0.1, 0.55)},
    # Běžní ptáci (docs/OBRAZKY.md oddíl 78, schéma 83), pohádkové barvy jako vzácní ptáci (paint):
    #  - sýkora: žluté bříško, olivová záda a modrošedá křídla (owl s vyšším cmax, žlutá se nechrání), černá hlava a bílé tváře zůstanou
    #  - kos: jen černé peří jako tukan (neutral, main, rim); žlutooranžový zobák a kroužek kolem oka zůstanou
    #  - vrabec: hnědé a šedé peří (owl s vyšším cmax), černá náprsenka lmin, růžové nožky feet
    #  - čáp: bílé peří (neutral ve světlé části), černé letky, červený zobák a nohy zůstanou
    #  - vlaštovka: modrá záda a rezavé hrdlo se posunou spolu (owl s vyšším cmax), světlé bříško zůstane světlé
    #  - kachna: zelená hlava, hnědá hruď a šedé tělo (owl s vyšším cmax); žlutozelený zobák chrání yellow, oranžové nohy feet
    'sykora': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'kos': {'neutral': True, 'paint': True, 'lmin': 0.0, 'lmax': 0.42, 'cmax': 0.05, 'thick': 4, 'main': True, 'rim': True, 'over': {'zlata': {'h': 86, 'c': 0.16, 'l': 0.55}, 'ledova': {'h': 215, 'c': 0.06, 'l': 0.36},
            'slunecna': {'h': 95, 'c': 0.15, 'l': 0.95}, 'mandarinkova': {'h': 58, 'c': 0.16, 'l': 0.45}, 'tyrkysova': {'h': 195, 'c': 0.10, 'l': 0.40}, 'ruzova': {'h': 352, 'c': 0.13, 'l': 0.50}, 'cokoladova': {'h': 50, 'c': 0.09, 'l': 0.22}, 'popelava': {'h': 255, 'c': 0.02, 'l': 0.55}}},
    'vrabec': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381), 'feet': (0.78, [(0, 40), (340, 360)])},
    'cap': {'neutral': True, 'paint': True, 'lmin': 0.55, 'lmax': 1.1, 'cmax': 0.04, 'over': {'popelava': {'h': 255, 'c': 0.025, 'l': -0.2}}},
    'vlastovka': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (380, 381)},
    'kachna': {'owl': True, 'paint': True, 'lmin': 0.22, 'cmax': 0.4, 'yellow': (85, 125), 'feet': (0.78, [(35, 80)])},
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


def body_weight(rgb, rule, thick_ok=None, y=None):
    lab = to_oklab(rgb)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b)
    h = (np.degrees(np.arctan2(b, a)) + 360) % 360
    if rule.get('owl'):
        # Sova: celé peří uvnitř obrysu kromě tmavého obrysu (lmin), sytých očí (cmax) a žlutého zobáku, prstů a duhovek
        yellow = hue_weight(h, [rule.get('yellow', (80, 125))]) * smooth(C, 0.05, 0.08)
        w = smooth(L, rule['lmin'] - 0.04, rule['lmin'] + 0.04) * (1 - smooth(C, rule['cmax'] * 0.85, rule['cmax'] * 1.15)) * (1 - yellow)
        if 'feet' in rule:
            # Nohy ve spodní části tvora (od podílu výšky y0) v daném odstínu zůstanou (červené nožky ledňáčka, růžové nohy plameňáka)
            # (y = podíl výšky těla od jeho vršku, stejný pro tělo, výrazy i křídla)
            y0, ranges = rule['feet']
            yy = y if y is not None else np.repeat((np.arange(rgb.shape[0], dtype=np.float32) / rgb.shape[0])[:, None], rgb.shape[1], axis=1)
            w = w * (1 - smooth(yy, y0 - 0.03, y0 + 0.03) * hue_weight(h, ranges) * smooth(C, 0.05, 0.08))
    elif rule.get('neutral'):
        w = (1 - smooth(C, rule['cmax'] * 0.7, rule['cmax'] * 1.3)) * smooth(L, rule['lmin'] - 0.03, rule['lmin'] + 0.03)
        if not (rule.get('rim') and thick_ok is not None): w = w * (1 - smooth(L, rule['lmax'] - 0.04, rule['lmax'] + 0.04))
        if thick_ok is not None: w = w * thick_ok
    else:
        w = hue_weight(h, rule['hue']) * smooth(C, rule['cmin'] * 0.6, rule['cmin'] * 1.4)
        if 'lmin' in rule: w = w * smooth(L, rule['lmin'] - 0.04, rule['lmin'] + 0.04)
    return w, lab, C, h


def thick_open(rgb, rule, inside):
    lab = to_oklab(rgb)
    dark = ((lab[..., 0] < rule['lmax'] + 0.04) & (inside > 0.5)).astype(np.uint8)
    r = rule['thick']
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.morphologyEx(dark, cv2.MORPH_OPEN, k)


def main_mask(rgb, rule, inside):
    """Jen největší souvislá tmavá plocha těla (rule 'main'): černá špička zobáku a zorničky jsou samostatné a zůstanou beze změny."""
    opened = thick_open(rgb, rule, inside)
    n, cc, stats, cen = cv2.connectedComponentsWithStats(opened, connectivity=8)
    if n < 2: return None
    best = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    rows = np.nonzero((inside > 0.5).any(axis=1))[0]
    ylow = rows.min() + 0.6 * (rows.max() - rows.min())
    # ocas je od těla oddělený obrysem: patří k tělu každá větší plocha v dolních 40 % výšky (špička zobáku a oko jsou nahoře)
    keep = [best] + [i for i in range(1, n) if i != best and cen[i][1] > ylow and stats[i, cv2.CC_STAT_AREA] > 500]
    m = np.isin(cc, keep).astype(np.uint8)
    return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))).astype(np.float32)


def thick_mask(rgb, rule, inside, main=None):
    """Tlusté tmavé plochy (záda tučňáka, peří pštrosa), ne tenký obrys: otevření tmavé masky kruhem o poloměru thick.
    rule 'rim': maska se místo rozšíření o bod o bod zúží, takže tmavý obrys zůstane celý původní (bez střapatého okraje)."""
    opened = thick_open(rgb, rule, inside)
    if rule.get('rim'):
        # Malé díry (odlesk na křídle) se zalepí, jinak by zůstaly šedé skvrny, a okraj se zúží o dva body, aby obrys zůstal celý původní
        n, cc, st, _ = cv2.connectedComponentsWithStats(1 - opened, connectivity=4)
        small = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] < 700]
        filled = np.maximum(opened, np.isin(cc, small).astype(np.uint8))
        grown = cv2.erode(filled, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        out = cv2.GaussianBlur(grown.astype(np.float32), (0, 0), 1.6)
    else:
        grown = cv2.dilate(opened, np.ones((3, 3), np.uint8))
        out = cv2.GaussianBlur(grown.astype(np.float32), (0, 0), 1.2)
    return out * main if main is not None else out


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
        nh = target['h'] + dh * 0.55
        nc = C * (target['c'] * rule.get('csat', 1) / max(ref['c'], 0.02))
        nc = np.minimum(nc, 0.32)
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
            p[ys, xs] = np.maximum(p[ys, xs], region[ys, xs] * smooth(C, iris[0] - 0.015, iris[0] + 0.015) * smooth(lab[:, 0], iris[1] - 0.03, iris[1] + 0.03))
    p = cv2.dilate(p, np.ones((3, 3), np.uint8))
    return cv2.GaussianBlur(p, (0, 0), 0.8)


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


def build(sp, colors=None, write=True, phases=PHASES):
    rule = SPECIES[sp]
    made = {}
    for phase in phases:
        base, names = species_frames(sp, phase)
        body = load(base)
        scene = load(f'{base}-scena')[..., 3] / 255
        closed = over(load(f'{base}-zavrene'), body)
        inside_b = scene
        main_b = main_mask(body[..., :3], rule, inside_b) if rule.get('main') else None
        thick_b = thick_mask(body[..., :3], rule, inside_b, main_b) if rule.get('thick') else None
        rows = np.nonzero((body[..., 3] > 127).any(axis=1))[0]
        top, height = rows.min(), rows.max() - rows.min() + 1
        y = (np.arange(body.shape[0], dtype=np.float32) - top) / height
        ymap = np.repeat(y[:, None], body.shape[1], axis=1)
        w_b, lab_b, C_b, h_b = body_weight(body[..., :3], rule, thick_b, ymap)
        w_b = w_b * inside_b
        sel = w_b > 0.6
        ref = {'h': float(np.degrees(np.arctan2(np.median(lab_b[..., 2][sel]), np.median(lab_b[..., 1][sel]))) % 360) if sel.any() else 0.0,
               'c': float(np.median(C_b[sel])) if sel.any() else 0.05, 'L': float(np.median(lab_b[..., 0][sel])) if sel.any() else 0.5}
        # Nádech mladších: plná barva nahoře, dolů odezní (podle obrysu těla, stejné pro tělo, výrazy i křídla)
        tint4 = np.repeat((1 - smooth(y, TINT_TOP, TINT_FADE))[:, None], body.shape[1], axis=1)
        skin = skin_sample(body, closed, w_b)
        for name in names:
            img = body if name == base else load(name)
            if name.endswith('-kridla'):
                inside = load(f'{base}-kridla-scena')[..., 3] / 255
                prot = np.zeros(inside.shape, np.float32)
            else:
                inside = scene
                # Pootevřené oko (mrk) leží přes zavřené oči, ostatní výrazy přes tělo
                prot = eye_protect(body if name == base else over(img, closed if name.endswith('-mrk') else body), closed, img[..., :3], skin, rule.get('iris'))
            thick = thick_mask(img[..., :3], rule, inside, None if name.endswith('-kridla') else main_b) if rule.get('thick') else None
            w, lab, C, h = body_weight(img[..., :3], rule, thick, ymap)
            w = w * inside * (1 - prot)
            for col in (colors or phase_colors(phase, sp)):
                if col not in phase_colors(phase, sp): continue
                target = {**color_def(col), **rule.get('over', {}).get(col, {})}
                if 'cfloor' in target: target['yk'] = smooth(y, rule.get('cy', 0.4) - 0.06, rule.get('cy', 0.4) + 0.06)[:, None]
                strength = 1.0 if phase == 5 else tint4 * TINT_PHASE[phase] * (TINT_RARE if col in RARE else 1.0)
                rgb = recolor(img[..., :3], w, lab, C, h, rule, target, ref, strength)
                arr = np.dstack([rgb, img[..., 3]])
                out_name = f'{name}-{col}'
                made[out_name] = arr
                if write:
                    os.makedirs(OUT, exist_ok=True)
                    q = 84 if name == base or name.endswith('-kridla') else 82
                    Image.fromarray(arr.round().clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, out_name + '.webp'), 'WEBP', quality=q, alpha_quality=100, method=6)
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
                Image.fromarray(arr.round().clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, out_name + '.webp'), 'WEBP', quality=84, alpha_quality=100, method=6)
    return made


def build_one(args):
    sp, colors, phases = args
    build(sp, colors, phases=phases)
    if SPECIES[sp].get('mood') and tuple(phases) == tuple(PHASES): build_mood(sp)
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
        # Druhy paralelně (každý druh asi 2–5 minut, kódování WebP method 6)
        from multiprocessing import Pool
        with Pool(min(len(species), max(1, (os.cpu_count() or 2)))) as pool:
            # --colors=a,b jen vybrané barvy (ostatní soubory zůstanou beze změny)
            only = [c for c in opts['colors'].split(',') if c in COLORS or c in OWL_COLORS] if 'colors' in opts else None
            # --phases=2,3 jen vybrané fáze
            phases = tuple(int(p) for p in opts['phases'].split(',') if p in '2345') if 'phases' in opts else PHASES
            for sp in pool.imap_unordered(build_one, [(sp, only, phases) for sp in species]):
                print(sp, flush=True)
    if 'preview' in opts: preview(opts['preview'], species, 'dark' in opts)
    if 'tints' in opts: tints_preview(opts['tints'], species, 'dark' in opts)
