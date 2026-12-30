#!/usr/bin/env python3
# Nevyříznuté krémové mezery v maskách scény tvorů Hnízda (docs/obrazky/101-mezery-v-maskach.md)
#
# Obrázek tvora je samolepka s krémovým okrajem. Ve scéně (Hnízdo, Soví les, fotka) ho odřízne maska
# icons/hnizdo/hnizdo-<druh>-<fáze>[-kridla]-scena.webp (scripts/hnizdo-art.py, scene_alpha). Výplň od okraje tam ale sahá jen
# SCENE_REACH pixelů, takže hlubší kouty a uzavřené mezery (mezi nohama, mezi drápy, ve smyčce ocasu, pod kusadly, mezi pery)
# zůstanou krémové. Tento skript je z hotových masek vyřízne. Mění jen průhlednost masek, obrázky tvorů, výrazy ani barvy ne
# (všechny výrazy a barvy sdílejí masku základu, Nest.maskArt).
#
#  - MEZERY: schválené mezery po obrázku, bod výplně (x, y) v pixelech obrázku 512 × 512. Z bodu se krémová plocha vylije k tmavému
#    obrysu, řez navazuje na jeho vnitřek stejně hluboko a stejně měkce jako zbytek masky (žádné halo, neukousnutý obrys). Už vyříznutá
#    mezera se přeskočí, takže opakované spuštění nic nezmění. Třetí číslo = největší vzdálenost výplně od bodu (px), když je
#    mezera spojená s krémovou částí těla.
#  - ZBYTKY: šmouhy mimo obrys tvora (zbytek po přechodu křídel), kruh (x, y, poloměr) se z masky vymaže.
#    Delší zápis (x1, y1, x2, y2, x3, y3 a další) je mnohoúhelník: mezera, kterou má základ vybarvenou jinak než krémově.
#  - VRATIT: opačná chyba, průsvitná škvíra nebo díra v křídle u obrysu těla (přechod křídel vzal i kus kresby). Bod (x, y) leží
#    ve škvíře, celá uzavřená škvíra se vrátí do plného krytí.
#  - Drobné krémové tečky v koutech obrysu (do CRUMB px², dotýkají se řezu) vyřízne skript ve všech maskách sám.
#  - NENI: místa, která jako mezera vypadají, ale patří tvorovi (odlesk oka, bílé pero, bříško). Kontrola je už nehlásí.
#  - Snímek křídel (-kridla) má vlastní seznam. Kde vrstva křídel nic nekreslí (je vidět tělo), platí navíc maska těla.
#
# Spuštění:
#   python3 scripts/hnizdo-mezery.py [tesarik-2 …]                      vyřízne schválené mezery (bez názvů ve všech maskách)
#   python3 scripts/hnizdo-mezery.py --kontrola [tesarik …]             vypíše jasné mezery, které nejsou v MEZERY ani v NENI, a masky,
#                                                                       které po novém převodu ještě nejsou dořezané (u -kridla i podle těla)
#   python3 scripts/hnizdo-mezery.py --arch=soubor.png tesarik-2 …      arch: maska na tmavém a světlém pozadí, kandidáti v rámečku
# Po každém běhu scripts/hnizdo-art.py, který masku vyrobí znovu, se skript musí spustit také znovu.   (Pillow, numpy, opencv)
import glob, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import cv2
from PIL import Image, ImageDraw

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'hnizdo')
K = 2                 # výpočet ve dvojnásobném rozlišení (jako zdroje 1024 × 1024 v hnizdo-art.py)
CREAM = (251, 234, 212)   # barva okraje, když ji nejde změřit na obrázku
CREAM_TOL = 26        # největší odchylka od barvy okraje (skutečný okraj je jednolitý, kresba těla má stíny)
OUTLINE = (62, 24, 34)    # tmavě vínový obrys
CUT = 90              # od této průhlednosti masky (0–255) je pixel ve scéně vidět
ISLAND = 150          # do kolika px² zmizí i zbytek pozadí uprostřed mezery (tmavý klínek), který je celý obklopený řezem
CRUMB = 8             # do kolika px² je krémová tečka v koutě obrysu, která se dotýká řezu, vždy zbytek okraje (vyřízne se sama)
SEE = 40              # od této průhlednosti masky je vidět i taková tečka
INSET = 5             # zúžení do obrysu (průměr elipsy ve dvojnásobném rozlišení), stejně hluboko jako SCENE_INSET v hnizdo-art.py
SLIT = 200            # pod touto průhledností masky je škvíra v křídle vidět (VRATIT)
SOFT = 1.1            # vyhlazení kraje jako v hnizdo-art.py

# --- data ---
MEZERY = {
    # Kvesal a mandarinka (30. 12. 2026): mezi nohama
    'kvesal-2': [(249, 432)],
    'kvesal-2-kridla': [(249, 432)],
    'kvesal-3': [(275, 425), (268, 418), (282, 432)],
    'kvesal-3-kridla': [(275, 425), (268, 418), (282, 432)],
    'mandarinka-1': [(244, 428)],
    # Alkoun tlustozobý (30. 12. 2026): mezi nohama, i se šmouhou uprostřed
    'tlustozoby-2': [(234, 410), (228, 400)],
    'tlustozoby-2-kridla': [(234, 410), (228, 400)],
    'tlustozoby-3': [(206, 419)],
    'tlustozoby-3-kridla': [(206, 419)],
    # Mlynařík dlouhoocasý (30. 12. 2026): uzavřené krémové mezery mezi nohama, drápy a u zobáku v křídlech
    'mlynarik-1': [(245, 429), (269, 422)],
    'mlynarik-2': [(251, 425), (229, 433)],
    'mlynarik-2-kridla': [(251, 425), (229, 433)],
    'mlynarik-3': [(269, 424), (258, 430), (224, 432), (256, 435)],
    'mlynarik-3-kridla': [(269, 424), (258, 430), (224, 432), (256, 435), (322, 264), (324, 274)],
    'mlynarik-4': [(268, 420), (257, 428), (221, 430)],
    'mlynarik-4-kridla': [(268, 420), (257, 428), (221, 430)],
    'mlynarik-5': [(270, 418), (262, 426), (222, 430)],
    'mlynarik-5-kridla': [(270, 418), (262, 426), (222, 430), (150, 217)],
    # Zvonek zelený, čížek lesní a dlask tlustozobý (30. 12. 2026): uzavřené krémové mezery mezi nohama a letkami
    'cizek-1': [(240, 436)],
    'cizek-3-kridla': [(110, 266)],
    'cizek-5': [(263, 428)],
    'cizek-5-kridla': [(90, 198), (263, 428)],
    'dlask-2-kridla': [(122, 239), (410, 254)],
    'dlask-4-kridla': [(116, 242)],
    'dlask-5': [(269, 428)],
    'dlask-5-kridla': [(92, 171), (269, 428)],
    'zvonek-1': [(269, 440)],
    'zvonek-2-kridla': [(134, 318)],
    'zvonek-3': [(264, 433)],
    'zvonek-3-kridla': [(264, 433)],
    'zvonek-4-kridla': [(96, 240), (336, 294)],
    'zvonek-5-kridla': [(99, 204), (333, 250)],
    # Dudek (29. 12. 2026): mezi nohama, u drápů a mezi špičkami chocholky mláděte
    'dudek-2': [(272, 192), (298, 192), (272, 407), (235, 414), (267, 420), (230, 432), (268, 434), (260, 448)],
    'dudek-2-kridla': [(119, 189), (95, 199), (83, 219), (84, 244), (223, 262), (420, 264), (90, 266), (330, 284), (417, 282), (169, 358), (272, 192), (298, 192), (272, 407), (235, 414), (267, 420), (230, 432), (268, 434), (260, 448)],
    # Dinosauři a kapr koi (28. 12. 2026): mezi nohama, u rohů, mezi vousky a hlavou a u ploutví
    'triceratops-3': [(202, 420), (294, 428)],
    'triceratops-4': [(178, 384), (274, 428)],
    'triceratops-5': [(396, 198)],
    'archaeopteryx-1': [(234, 428)],
    'koi-3': [(184, 374), (382, 410)],
    'koi-4': [(77, 273), (176, 376)],
    'koi-5': [(182, 346), (384, 394)],
    # Osm ptáků s pestrými vejci (26. 12. 2026)
    'alkoun-2': [(250, 422)],
    'alkoun-2-kridla': [(234, 252), (334, 250)],
    'alkoun-4-kridla': [(124, 386)],
    'alkoun-3': [(248, 420)],
    'alkoun-3-kridla': [(246, 412)],
    'alkoun-4': [(255, 417)],
    'alkoun-5': [(254, 414)],
    'alkoun-5-kridla': [(238, 408)],
    'cetie-2': [(238, 406), (286, 438), (292, 424)],
    'cetie-2-kridla': [(114, 150), (129, 260), (133, 132), (236, 432), (244, 228), (264, 420), (288, 440), (292, 403), (372, 276)],
    'drozd-1': [(226, 430)],
    'sokol-1': [(236, 422)],
    'sokol-2': [(267, 426)],
    'sokol-2-kridla': [(79, 146), (88, 178), (90, 110), (98, 208), (231, 212), (268, 426)],
    'albatros-2-kridla': [(366, 294)],
    'albatros-5': [(229, 423)],
    'albatros-5-kridla': [(229, 422)],
    'amfisbaena-2': [(258, 398)],
    'amfisbaena-2-kridla': [(187, 217), (399, 161)],
    'amfisbaena-3-kridla': [(252, 229)],
    'amfisbaena-4': [(147, 246)],
    'amfisbaena-4-kridla': [(141, 211), (148, 211)],
    'amfisbaena-5-kridla': [(104, 173)],
    'ara-1': [(259, 434)],
    'ara-2': [(266, 425)],
    'ara-3': [(280, 386)],
    'axolotl-1': [(95, 216), (110, 170), (358, 190), (362, 242)],
    'axolotl-2': [(98, 208), (108, 149), (118, 159), (376, 152), (376, 216)],
    'axolotl-3': [(110, 221), (113, 160), (119, 168), (361, 167), (368, 160), (368, 224)],
    'axolotl-4': [(100, 202), (104, 146), (112, 155), (352, 208), (356, 146)],
    'axolotl-5': [(102, 208), (106, 149), (114, 157), (347, 160), (358, 149), (358, 210)],
    'belavy-1': [(244, 414), (278, 416)],
    'belavy-2-kridla': [(394, 375)],
    'belavy-3-kridla': [(365, 366)],
    'belavy-4': [(248, 404)],
    'beruska-1': [(254, 432), (291, 436), (385, 242)],
    'beruska-2': [(166, 418)],
    'blakiston-1': [(184, 411), (330, 414)],
    'blakiston-2': [(162, 422), (176, 399), (246, 417)],
    'blakiston-2-kridla': [(372, 368)],
    'blakiston-3': [(170, 426), (186, 405), (256, 419)],
    'blakiston-3-kridla': [(191, 406), (372, 176)],
    'blakiston-4': [(175, 422), (260, 411)],
    'blakiston-4-kridla': [(368, 376), (400, 376)],
    'blakiston-5': [(166, 422), (254, 410)],
    'blakiston-5-kridla': [(459, 265)],
    'bradaty-1': [(254, 412), (322, 424)],
    'bradaty-2-kridla': [(94, 200), (384, 372), (456, 242)],
    'bradaty-3': [(182, 416)],
    'bradaty-3-kridla': [(55, 246), (100, 236), (392, 221), (462, 232), (466, 264)],
    'bradaty-4': [(314, 421)],
    'bradaty-4-kridla': [(122, 214)],
    'bradaty-5': [(176, 412)],
    'brylaty-2-kridla': [(365, 222)],
    'cap-1': [(236, 410)],
    'cap-2': [(242, 396)],
    'cap-2-kridla': [(240, 372)],
    'cap-3-kridla': [(324, 182)],
    'chameleon-1': [(204, 406), (247, 428), (258, 424), (384, 374)],
    'chameleon-2': [(117, 365), (214, 422), (300, 426), (337, 390)],
    'chameleon-3': [(126, 358), (214, 422), (300, 426), (315, 403), (336, 390)],
    'chameleon-4': [(94, 300), (262, 402), (278, 422)],
    'chameleon-5': [(94, 300), (196, 414), (199, 404), (289, 226)],
    'chobotnice-2': [(132, 372), (186, 332), (382, 348)],
    'chobotnice-3': [(134, 378), (219, 404), (348, 400), (353, 403)],
    'chobotnice-4': [(124, 349)],
    'chobotnice-5': [(103, 362), (181, 314), (215, 401)],
    'dracek-1': [(156, 398), (178, 262), (226, 430), (315, 252), (331, 298)],
    'dracek-2': [(194, 252), (306, 249), (308, 427), (328, 292), (328, 418)],
    'dracek-2-kridla': [(166, 286), (192, 250), (306, 248), (322, 292)],
    'dracek-3': [(160, 384), (166, 280), (168, 214), (186, 225), (205, 87), (242, 414), (263, 421), (281, 83), (296, 423),
        (306, 240), (330, 280), (336, 404)],
    'dracek-3-kridla': [(166, 281), (168, 213), (186, 225), (326, 280)],
    'dracek-4': [(207, 78), (224, 408), (288, 420), (296, 226), (322, 271), (324, 403)],
    'dracek-4-kridla': [(196, 224), (300, 225), (324, 270)],
    'dracek-5': [(164, 373), (216, 67), (227, 406), (236, 398), (308, 226), (332, 272)],
    'dracek-5-kridla': [(164, 373), (196, 220), (216, 67), (310, 228), (326, 274)],
    'fenix-2': [(165, 430), (186, 404), (223, 81), (241, 418), (256, 442), (296, 418), (367, 383)],
    'fenix-2-kridla': [(139, 250), (339, 247), (430, 268)],
    'fenix-3': [(198, 347), (218, 62), (234, 408), (237, 355), (238, 436), (309, 427), (349, 387), (354, 343)],
    'fenix-3-kridla': [(94, 250), (198, 347), (321, 318), (376, 288), (404, 256), (420, 214)],
    'fenix-4': [(226, 348), (228, 435), (242, 332), (287, 97), (296, 430), (340, 382), (342, 332)],
    'fenix-4-kridla': [(100, 202), (382, 240), (403, 198)],
    'fenix-5': [(217, 62), (225, 432), (232, 397), (247, 336), (284, 103), (304, 428), (355, 378), (361, 332)],
    'fenix-5-kridla': [(384, 226), (398, 184)],
    'golias-1': [(211, 332), (241, 333), (268, 337)],
    'golias-2': [(120, 424), (200, 420), (234, 414), (252, 428), (274, 378)],
    'golias-3': [(153, 434)],
    'golias-4': [(116, 377), (204, 385), (302, 373), (392, 358)],
    'golias-5': [(202, 381), (298, 370), (392, 288), (410, 288)],
    'havran-2': [(264, 421)],
    'havran-2-kridla': [(264, 421), (366, 236), (404, 227)],
    'havran-3-kridla': [(374, 232)],
    'havran-4-kridla': [(382, 184), (409, 175)],
    'hipogryf-1': [(178, 428), (192, 394), (268, 428)],
    'hipogryf-2': [(156, 416), (172, 376), (238, 370), (240, 418), (242, 370), (294, 424), (386, 316)],
    'hipogryf-2-kridla': [(156, 416), (172, 376), (240, 418), (294, 424), (424, 224), (448, 200)],
    'hipogryf-3': [(152, 416), (240, 372), (243, 420), (250, 76), (294, 426)],
    'hipogryf-3-kridla': [(152, 416), (243, 420), (250, 76), (294, 426), (416, 219), (435, 196)],
    'hipogryf-4': [(178, 336), (222, 366), (236, 416), (289, 425), (334, 256), (379, 300), (430, 338)],
    'hipogryf-4-kridla': [(176, 336), (220, 364), (234, 415), (287, 424), (330, 254), (411, 202), (438, 176), (448, 142)],
    'hipogryf-5': [(146, 417), (182, 337), (230, 368), (240, 418), (293, 425), (350, 258), (365, 272), (388, 300), (416, 331)],
    'hipogryf-5-kridla': [(146, 417), (182, 337), (240, 418), (293, 425), (338, 252), (433, 169), (452, 100), (457, 134)],
    'hyl-1': [(212, 396), (234, 406), (298, 406), (315, 418), (403, 364)],
    'hyl-2': [(228, 413), (272, 417), (400, 375)],
    'hyl-2-kridla': [(359, 324)],
    'hyl-3': [(226, 414), (282, 407), (388, 370)],
    'hyl-3-kridla': [(452, 209)],
    'hyl-4': [(219, 410), (238, 428)],
    'hyl-4-kridla': [(364, 326), (446, 313)],
    'hyl-5': [(226, 410), (278, 404), (293, 419)],
    'hyl-5-kridla': [(370, 326)],
    'jesterka-1': [(320, 428)],
    'jesterka-3': [(152, 419), (169, 440), (202, 424), (211, 426), (314, 417), (325, 444), (391, 404)],
    'jesterka-4': [(152, 419), (152, 436), (169, 440), (211, 426), (314, 418), (390, 404)],
    'jesterka-5': [(151, 436), (152, 419), (169, 440), (210, 426), (314, 418), (368, 382)],
    'kachna-2-kridla': [(338, 202), (231, 214)],
    'kachna-3-kridla': [(316, 208)],
    'kachna-4-kridla': [(318, 196)],
    'kakadu-1': [(206, 430), (218, 152), (239, 430), (299, 424)],
    'kakadu-2': [(258, 430)],
    'kakadu-2-kridla': [(81, 126), (82, 198), (210, 428), (248, 110), (258, 430), (278, 108), (312, 422), (362, 176)],
    'kakadu-3': [(257, 426)],
    'kakadu-3-kridla': [(82, 146), (88, 110), (90, 186), (99, 218), (174, 290), (178, 138), (192, 114), (222, 428), (356, 272)],
    'kakadu-4': [(252, 423)],
    'kakadu-4-kridla': [(83, 152), (86, 188), (96, 220), (98, 124), (106, 248), (120, 270), (208, 108), (223, 426), (273, 420), (360, 254), (400, 98)],
    'kakadu-5': [(272, 421)],
    'kakadu-5-kridla': [(90, 141), (92, 178), (104, 107), (113, 214), (122, 242), (138, 264), (199, 114), (222, 427), (400, 94)],
    'kalous-1': [(178, 435), (195, 439), (199, 406), (255, 416), (312, 406), (316, 439), (332, 434)],
    'kalous-2': [(180, 436), (192, 411), (196, 440), (317, 440), (322, 412), (333, 436)],
    'kalous-2-kridla': [(118, 210)],
    'kalous-3': [(193, 416)],
    'kalous-3-kridla': [(365, 372), (436, 222), (445, 260)],
    'kalous-4': [(302, 420)],
    'kalous-4-kridla': [(336, 346)],
    'kalous-5': [(195, 414)],
    'kalous-5-kridla': [(360, 366)],
    'kokatrice-3-kridla': [(361, 149)],
    'kolibrik-2': [(127, 418), (280, 410), (312, 398)],
    'kolibrik-2-kridla': [(174, 240), (226, 221), (279, 410)],
    'kolibrik-3-kridla': [(152, 191), (194, 181)],
    'kolibrik-4': [(154, 390), (280, 366)],
    'kolibrik-4-kridla': [(169, 438), (171, 176), (238, 182)],
    'kolibrik-5': [(137, 402), (149, 440)],
    'kolibrik-5-kridla': [(150, 176), (176, 440), (219, 182)],
    'kos-1': [(262, 420)],
    'kos-2': [(260, 394)],
    'kos-2-kridla': [(251, 394)],
    'krahujova-1': [(236, 419), (336, 423)],
    'krahujova-2': [(238, 422)],
    'krahujova-2-kridla': [(50, 222), (114, 210), (395, 204), (460, 224)],
    'krahujova-3': [(186, 418)],
    'krahujova-3-kridla': [(112, 224)],
    'krahujova-4-kridla': [(84, 288), (104, 316), (307, 186), (440, 168), (442, 228), (450, 198)],
    'krahujova-5': [(236, 416), (298, 422)],
    'krahujova-5-kridla': [(450, 252)],
    'krkavec-3-kridla': [(372, 194)],
    'kulisek-1': [(166, 442), (196, 443), (318, 443), (344, 442)],
    'kulisek-2': [(199, 445), (309, 446)],
    'kulisek-2-kridla': [(70, 312), (76, 253)],
    'kulisek-3-kridla': [(40, 268), (392, 367), (472, 271), (472, 308)],
    'kulisek-4-kridla': [(361, 346), (441, 234)],
    'kulisek-5': [(152, 405), (155, 428)],
    'kulisek-5-kridla': [(35, 270), (41, 298), (350, 186), (373, 361), (454, 173), (467, 268), (476, 238), (478, 202)],
    'labut-4-kridla': [(340, 162)],
    'lednacek-1': [(184, 124), (308, 420)],
    'lednacek-2': [(110, 382), (296, 398)],
    'lednacek-2-kridla': [(294, 398), (436, 331)],
    'lednacek-3': [(198, 418), (248, 413), (283, 400)],
    'lednacek-3-kridla': [(161, 198), (198, 418), (248, 413), (282, 400)],
    'lednacek-4': [(202, 412), (210, 410), (243, 405), (264, 412), (274, 388)],
    'lednacek-4-kridla': [(55, 208), (202, 412), (264, 412), (274, 390)],
    'lednacek-5': [(198, 416), (244, 409), (254, 434), (258, 420), (276, 392)],
    'lednacek-5-kridla': [(49, 192), (52, 227), (126, 325), (162, 190), (197, 416), (254, 434), (258, 420), (276, 392), (424, 291)],
    'naga-1': [(212, 308), (346, 310)],
    'naga-3': [(256, 307)],
    'naga-4': [(255, 308), (292, 116)],
    'naga-5': [(256, 307), (293, 117)],
    'noh-1': [(192, 406), (226, 410), (286, 414), (330, 413)],
    'noh-2': [(226, 405), (381, 356)],
    'noh-2-kridla': [(328, 201), (443, 179)],
    'noh-3': [(276, 414), (323, 414), (368, 364)],
    'noh-3-kridla': [(449, 186), (455, 224)],
    'noh-4': [(246, 386), (280, 418), (318, 418), (327, 420), (356, 368)],
    'noh-5': [(246, 380), (284, 412), (327, 414), (367, 362)],
    'palena-1': [(183, 410), (242, 424), (328, 424), (390, 412)],
    'palena-2': [(192, 410), (246, 424), (320, 424), (388, 420)],
    'palena-3': [(216, 403), (260, 418), (323, 424)],
    'palena-3-kridla': [(360, 367), (369, 208)],
    'palena-4': [(302, 420)],
    'palena-4-kridla': [(92, 384), (303, 420), (336, 345), (378, 391), (410, 386)],
    'palena-5': [(261, 414), (302, 420), (364, 421)],
    'palena-5-kridla': [(358, 366), (364, 421)],
    'papuchalk-3-kridla': [(336, 216)],
    'papuchalk-4-kridla': [(338, 214)],
    'pav-4': [(297, 131)],
    'pav-4-kridla': [(114, 124), (298, 132), (283, 135)],
    'pelikan-1': [(240, 425)],
    'plamenak-2': [(235, 370)],
    'plamenak-2-kridla': [(236, 192), (312, 188)],
    'pstros-1': [(244, 208)],
    'pstros-4': [(341, 276)],
    'pstros-4-kridla': [(361, 230)],
    'pstros-5': [(342, 293)],
    'pterodaktyl-1': [(224, 410)],
    'pterodaktyl-2': [(132, 291), (138, 308), (224, 412)],
    'pterodaktyl-2-kridla': [(224, 412)],
    'pterodaktyl-3': [(135, 302)],
    'pterodaktyl-3-kridla': [(108, 250), (160, 242), (218, 406), (384, 208)],
    'pterodaktyl-4': [(144, 281), (208, 367), (318, 390)],
    'pterodaktyl-4-kridla': [(148, 212)],
    'pterodaktyl-5': [(118, 285)],
    'pterodaktyl-5-kridla': [(108, 260), (373, 188)],
    'pustik-1': [(186, 413), (323, 414)],
    'pustik-2': [(190, 416)],
    'pustik-2-kridla': [(374, 382)],
    'pustik-3': [(195, 411)],
    'pustik-4': [(300, 420)],
    'pustik-5': [(182, 432), (197, 408)],
    'pustik-5-kridla': [(366, 380), (374, 388)],
    'pustovka-1': [(186, 417), (324, 418)],
    'pustovka-2': [(186, 418), (328, 419)],
    'pustovka-2-kridla': [(123, 244), (328, 418), (386, 243)],
    'pustovka-3': [(170, 427), (184, 405), (248, 420)],
    'pustovka-3-kridla': [(358, 358), (441, 243)],
    'pustovka-4-kridla': [(296, 169), (456, 168)],
    'pustovka-5': [(174, 428), (195, 404), (250, 418), (316, 428)],
    'pustovka-5-kridla': [(350, 367), (458, 223)],
    'raptor-1': [(176, 306), (178, 318)],
    'raptor-2': [(178, 301), (184, 318)],
    'raptor-3': [(176, 300), (183, 316)],
    'raptor-4': [(170, 285), (178, 302)],
    'raptor-5': [(158, 302), (162, 290), (172, 307)],
    'robot-1': [(180, 402), (202, 384), (210, 310), (302, 310), (310, 351), (310, 386), (331, 402)],
    'robot-2': [(170, 389), (197, 326), (198, 370), (202, 282), (307, 282), (312, 370), (338, 388)],
    'robot-3': [(170, 382), (194, 318), (196, 348), (210, 266), (300, 266), (313, 348), (340, 384)],
    'robot-4': [(188, 352), (210, 290), (231, 230), (278, 229), (300, 288), (322, 352)],
    'robot-5': [(169, 384), (200, 340), (214, 260), (298, 260), (312, 340), (342, 384)],
    'rohac-2': [(238, 344), (243.5, 364), (265, 356)],
    'rousny-2-kridla': [(120, 350)],
    'rousny-3': [(376, 401)],
    'rousny-4': [(259, 403)],
    'rousny-4-kridla': [(331, 416)],
    'rousny-5': [(250, 408)],
    'salamandra-1': [(112, 270), (215, 422), (245, 428), (308, 424), (310, 234), (312, 323), (332, 276)],
    'salamandra-2': [(162, 396), (260, 238), (274, 215), (275, 252), (282, 276), (282, 406), (285, 188), (290, 221), (306, 200),
        (354, 384)],
    'salamandra-3': [(156, 402), (271, 406), (276, 294), (282, 238), (282, 276), (294, 244), (301, 245.5), (324, 228),
        (352, 377), (400, 212)],
    'salamandra-4': [(166, 408), (260, 406), (317, 268), (322, 294), (348, 378)],
    'salamandra-5': [(212, 296), (256, 280), (288, 403), (291, 284), (299, 201.5), (300, 176), (313, 230), (314, 166),
        (314, 203), (314, 282), (326, 201), (326, 268), (328, 173), (328, 254)],
    'slepice-3': [(297, 222)],
    'slepice-3-kridla': [(298, 224), (409, 209)],
    'slepice-5-kridla': [(427, 260), (444, 212)],
    'snezna-1': [(188, 410), (324, 409)],
    'snezna-2': [(180, 412), (330, 412)],
    'snezna-3': [(180, 410)],
    'snezna-3-kridla': [(190, 410), (382, 366)],
    'snezna-4-kridla': [(436, 208)],
    'snezna-5': [(182, 412)],
    'snezna-5-kridla': [(382, 372)],
    'svetluska-3': [(209, 351)],
    'sycek-1': [(174, 435), (199, 408), (317, 410), (338, 438)],
    'sycek-2': [(188, 412), (322, 414)],
    'sycek-2-kridla': [(188, 405), (328, 407), (456, 287)],
    'sycek-3': [(188, 402), (324, 420)],
    'sycek-3-kridla': [(82, 232), (366, 355), (377, 190), (406, 187), (451, 212)],
    'sycek-4': [(252, 422), (306, 404)],
    'sycek-4-kridla': [(334, 181), (438, 262), (442, 203), (447, 232)],
    'sycek-5': [(179, 425), (202, 400), (310, 413)],
    'sycek-5-kridla': [(437, 190)],
    'sykora-2': [(276, 416)],
    'sykora-3': [(278, 411)],
    'sykora-3-kridla': [(386, 187)],
    'tesarik-2': [(298, 394)],
    'trpaslici-1': [(193, 410), (236, 420), (274, 422), (320, 419)],
    'trpaslici-2': [(198, 407), (255, 421), (316, 422)],
    'trpaslici-2-kridla': [(99, 351), (360, 365), (433, 274), (434, 238)],
    'trpaslici-3': [(188, 410), (248, 422)],
    'trpaslici-3-kridla': [(60, 256), (68, 287), (110, 216), (360, 354), (439, 288), (448, 256)],
    'trpaslici-4': [(254, 412), (308, 418)],
    'trpaslici-4-kridla': [(251, 412), (314, 416), (362, 376), (436, 310)],
    'trpaslici-5': [(253, 412), (312, 417)],
    'tucnak-1': [(121, 357)],
    'tucnak-2': [(264, 433)],
    'tucnak-3': [(264, 430)],
    'tucnak-4': [(162, 343), (270, 422)],
    'tucnak-5': [(159, 340), (273, 421)],
    'tukan-2': [(248, 368)],
    'tukan-2-kridla': [(336, 197)],
    'tukan-3-kridla': [(338, 206)],
    'tukan-4': [(226, 366)],
    'tukan-4-kridla': [(226, 366)],
    'vlastovka-3-kridla': [(384, 230)],
    'vlastovka-5': [(312, 430)],
    'vlastovka-5-kridla': [(312, 430)],
    'vrabec-2': [(273, 392)],
    'vrabec-2-kridla': [(262, 391)],
    'vrabec-3': [(277, 410)],
    'vrabec-4': [(258, 382)],
    'vrabec-4-kridla': [(254, 378)],
    'vyr-2': [(193, 416), (326, 418)],
    'vyr-2-kridla': [(73, 310), (438, 311)],
    'vyr-3': [(189, 412)],
    'vyr-3-kridla': [(196, 410), (367, 377), (437, 340)],
    'vyr-4': [(249, 418)],
    'vyr-4-kridla': [(430, 302), (434, 263)],
    'vyr-5': [(193, 410), (384, 400)],
    'vyr-5-kridla': [(368, 373), (434, 350)],
    'vyrecek-1': [(196, 408), (314, 409)],
    'vyrecek-2': [(179, 412), (335, 414)],
    'vyrecek-2-kridla': [(184, 414), (335, 414)],
    'vyrecek-3': [(180, 415)],
    'vyrecek-3-kridla': [(370, 382)],
    'vyrecek-4': [(301, 416)],
    'vyrecek-4-kridla': [(348, 355), (450, 287)],
    'vyrecek-5': [(182, 414)],
    'wyverna-1': [(194, 296)],
    'wyverna-2': [(221, 409), (270, 404)],
    'wyverna-2-kridla': [(182, 227)],
    'wyverna-3': [(233, 421)],
    'wyverna-4': [(261, 397)],
    'zelvicka-1': [(224, 415)],
    'zelvicka-2': [(227, 412)],
    'zelvicka-3': [(230, 413)],
    'zelvicka-4': [(231, 408), (306, 245), (316, 256)],
    'zelvicka-5': [(215, 414), (276, 256), (288, 265), (334, 368), (387, 372), (405, 276, 6), (406, 266), (411, 253, 6),
        (419, 258, 6)],
    # Bájní ptáci (docs/obrazky/113-garuda-aruna-cikavac.md): mezi nohama mláďat, mezi krkem a zvednutým křídlem a pod zobákem
    'garuda-2': [(258, 412)], 'garuda-2-kridla': [(258, 412)], 'garuda-3-kridla': [(361, 232)],
    'aruna-2-kridla': [(174, 291)], 'aruna-3-kridla': [(254, 244), (244, 217)], 'aruna-4-kridla': [(200, 294)],
    'cikavac-2': [(256, 412)], 'cikavac-2-kridla': [(256, 412)], 'cikavac-4-kridla': [(351, 220)],
    # Lochneska a jednorožec (docs/obrazky/115-lochneska-jednorozec.md): u ploutví, ve smyčce ocasu, v hřívě a mezi nohama. Výplň krémové
    # (SCENE_CREAM_FLOOD) mít nemohou, prošla by rohem, kopyty a bílou srstí
    'lochneska-2': [(342, 183), (265, 319), (208, 424)], 'lochneska-3': [(302, 288)],
    'lochneska-4': [(95, 228), (145, 258), (134, 380), (272, 212)], 'lochneska-5': [(294, 141), (285, 184), (296, 225), (314, 260), (352, 98), (134, 212), (310, 278), (118, 382), (224, 400)],
    'jednorozec-1': [(329, 213), (252, 442), (235, 340), (169, 354)], 'jednorozec-2': [(320, 320), (172, 422), (270, 441)],
    'jednorozec-3': [(363, 132), (244, 250), (116, 348), (156, 350), (186, 394), (290, 396), (296, 431)],
    'jednorozec-4': [(236, 306), (102, 332), (110, 346), (147, 355), (185, 337), (153, 427), (204, 417), (118, 382), (382, 111), (358, 108), (152, 268), (312, 385), (290, 431)],
    'jednorozec-5': [(385, 108), (408, 252), (320, 385), (163, 246), (438, 68), (388, 198), (356, 334), (192, 346), (148, 348), (144, 396), (326, 430), (154, 429), (298, 434)],
    # Hydra a bazilišek (docs/obrazky/136-hydra-bazilisek.md): mezi krky, za ploutvemi, mezi cípy koruny, mezi šupinami na šíji a u ocasu
    'hydra-5': [(370, 258), (245, 268), (400, 280), (225, 302), (245, 345)],
    'bazilisek-1': [(144, 397)],
    'bazilisek-2': [(364, 188), (338, 190), (382, 336)],
    'bazilisek-3': [(360, 178), (334, 182), (279, 336), (378, 330)],
    'bazilisek-4': [(369, 131), (336, 135), (310, 146), (304, 343)],
    'bazilisek-5': [(386, 105), (346, 106), (363, 104), (335, 109), (310, 113), (290, 173), (280, 196), (276, 222), (278, 245), (283, 266),
        (290, 287), (302, 336), (116, 262), (118, 276)],
    # Pět legendárních (docs/obrazky/137-pet-legendarnich.md): mezi pery ocasu a chocholky, mezi nohama, v hřívě a mezi záhyby papíru
    'bennu-2': [(232, 418)],
    'bennu-2-kridla': [(232, 418)],
    'bennu-4': [(300, 206)],
    'bennu-4-kridla': [(246, 150), (268, 199)],
    'bennu-5-kridla': [(222, 91)],
    'bennu-3-kridla': [(78, 102), (78, 120), (164, 134), (188, 138), (82, 142), (206, 160), (246, 212), (177, 286)],
    'cinskydrak-1': [(224, 316), (198, 358), (190, 412), (204, 428)],
    'cinskydrak-2': [(269, 326), (134, 386), (84, 383), (352, 385), (440, 385)],
    'cinskydrak-3': [(306, 267), (272, 286), (246, 315), (350, 386), (222, 428)],
    'cinskydrak-4': [(324, 190), (335, 180), (199, 408), (349, 416)],
    'cinskydrak-5': [(192, 321), (205, 398), (345, 182), (336, 200), (355, 188), (343, 200), (368, 205), (302, 192), (317, 217)],
    'ohnivak-1': [(251, 200), (196, 308), (322, 412)],
    'ohnivak-2': [(326, 128), (342, 149), (311, 152), (122, 280), (112, 310), (196, 306), (174, 348), (250, 426), (276, 415)],
    'ohnivak-2-kridla': [(215, 232), (176, 248), (261, 236), (168, 274), (276, 415), (146, 345), (242, 394)],
    'ohnivak-3': [(342, 172), (386, 223), (258, 300), (218, 344), (290, 386), (321, 392), (334, 430), (196, 245), (107, 290), (140, 332), (340, 142), (327, 153), (334, 134), (345, 149), (332, 157), (337, 140)],
    'ohnivak-3-kridla': [(216, 134), (205, 154), (342, 172), (186, 188), (386, 223), (215, 344), (290, 386), (321, 392), (334, 430), (332, 226), (196, 245), (106, 290), (258, 300), (136, 334), (340, 142), (327, 153), (334, 134), (345, 149), (332, 157), (337, 140)],
    'ohnivak-4': [(366, 138), (393, 196), (216, 398), (331, 377), (172, 412), (111, 416)],
    'ohnivak-4-kridla': [(235, 130), (366, 138), (228, 166), (296, 168), (393, 196), (230, 200), (241, 232), (257, 258), (260, 273), (254, 342), (354, 228), (216, 398), (331, 377), (172, 410), (111, 416), (226, 353)],
    'ohnivak-5': [(204, 166), (382, 166), (294, 308), (80, 326), (352, 395), (365, 431), (148, 180), (256, 238), (150, 246), (140, 297), (154, 343), (167, 384), (384, 136), (372, 144), (235, 266), (272, 294), (215, 280), (215, 305), (387, 148), (385, 159), (233, 257), (240, 270)],
    'ohnivak-5-kridla': [(250, 140), (227, 143), (204, 166), (382, 166), (294, 308), (80, 326), (352, 395), (365, 431), (150, 182), (256, 238), (151, 246), (140, 297), (154, 343), (167, 384), (384, 136), (372, 144), (387, 148), (385, 159), (233, 257), (240, 270)],
    'origami-2': [(334, 286), (284, 339)],
    'origami-3': [(119, 354)],
    'origami-4': [(202, 256), (306, 330), (168, 334)],
    'origami-5': [(200, 240), (140, 300), (311, 320)],
    # Mořský koník, mlok skvrnitý, Yatagarasu a 5 jedovatých žab (docs/obrazky/123-konik-mlok-yatagarasu-zaby.md)
    'dvoubarva-5': [(144, 402)],
    'mlok-3': [(261, 426)], 'mlok-5': [(258, 418)],
    'rohatka-3': [(309, 421)], 'rohatka-4': [(302, 414)], 'rohatka-5': [(308, 410)],
    'strasna-4': [(154, 410)],
    'trojbarva-4': [(304, 392), (318, 411)], 'trojbarva-5': [(310, 384), (324, 405)],
    'yatagarasu-1': [(238, 441)],
    'yatagarasu-2': [(231, 422)], 'yatagarasu-2-kridla': [(231, 422)],
    'yatagarasu-3': [(253, 432)], 'yatagarasu-3-kridla': [(253, 432)],
    'yatagarasu-5-kridla': [(334, 431), (377, 174), (396, 178), (404, 174), (420, 170)],
    # Tři božští (docs/obrazky/139-bozska-vejce.md): mezi tykadly, mezi nohama, mezi křídlem a krkem, mezi rohy a pod tlapami
    'motyl-1': [(334, 250), (302, 254), (362, 260), (249, 294), (346, 414), (187, 431), (278, 438)],
    'motyl-2': [(342, 187), (367, 188), (294, 192), (264, 218), (250, 251), (246, 283), (250, 312), (242, 338), (218, 349), (182, 350), (112, 358), (177, 436), (146, 438), (292, 439), (378, 150)],
    'motyl-3': [(302, 90), (270, 92), (294, 122), (314, 190), (154, 198)],
    'motyl-4': [(94, 154), (356, 116), (362, 116), (370, 128), (348, 128), (344, 136), (209, 142), (197, 146), (418, 144), (422, 144), (112, 146), (228, 146), (194, 148), (138, 150), (100, 150), (330, 152), (428, 166), (174, 174), (322, 158), (84, 172), (247, 172), (253, 223), (424, 184), (290, 188), (413, 198), (286, 196), (284, 200), (280, 209), (386, 211), (277, 222), (361, 213), (328, 230), (342, 246), (100, 262), (348, 252), (352, 258), (91, 271), (360, 274), (82, 290), (364, 288), (86, 310), (120, 334), (361, 328), (334, 358), (116, 380), (120, 387), (314, 403), (136, 406), (278, 419), (178, 430), (254, 426), (319, 424), (138, 430), (321, 433), (288, 432), (216, 436), (143, 439), (317, 436), (196, 437), (299, 437), (146, 441), (258, 443), (154, 444), (232, 449), (252, 449), (306, 216)],
    'motyl-4-kridla': [(428, 166), (412, 150), (327, 230), (362, 283), (334, 358), (137, 406), (321, 431), (307, 216), (177, 428)],
    'motyl-5': [(224, 79), (138, 238), (324, 271), (345, 272), (370, 276), (336, 276), (357, 352), (352, 372), (178, 384), (352, 404), (313, 398), (269, 413), (248, 410), (201, 414), (385, 232), (336, 420)],
    'motyl-5-kridla': [(180, 96), (128, 274), (369, 276), (356, 352), (350, 374), (314, 398), (269, 406), (248, 409), (188, 426), (379, 238), (336, 418), (352, 408)],
    'cheprer-1': [(243, 432), (294, 434)],
    'cheprer-2': [(406, 291), (413, 309), (380, 414), (296, 432), (233, 430), (181, 434), (342, 426)],
    'cheprer-4': [(376, 263), (408, 296), (116, 382), (326, 398), (198, 402), (140, 404), (237, 406), (137, 416), (394, 277)],
    'cheprer-4-kridla': [(164, 398), (283, 404), (338, 243), (354, 246), (376, 263), (116, 287), (408, 296), (112, 384), (326, 398), (198, 402), (140, 404), (237, 406), (138, 414), (394, 277)],
    'cheprer-5': [(393, 246), (98, 379), (334, 396), (192, 401), (414, 261)],
    'cheprer-5-kridla': [(88, 237), (394, 246), (98, 379), (334, 396), (192, 401), (176, 195), (414, 261)],
    'kejhal-1': [(222, 311)],
    'kejhal-2': [(258, 260), (265, 435), (242, 396)],
    'kejhal-2-kridla': [(206, 231), (168, 287), (265, 435), (242, 396)],
    'kejhal-3': [(322, 190), (276, 432)],
    'kejhal-3-kridla': [(152, 130), (322, 190), (186, 264), (276, 432), (262, 226)],
    'kejhal-4': [(260, 358), (283, 434)],
    'kejhal-4-kridla': [(184, 90), (260, 358), (283, 434), (290, 168)],
    'kejhal-5': [(299, 430)],
    'kejhal-5-kridla': [(306, 211), (142, 262), (299, 430)],
    'pchanku-1': [(364, 334)],
    'pchanku-2': [(256, 426)],
    'pchanku-3': [(254, 87), (324, 230), (260, 426)],
    'pchanku-4': [(238, 410)],
    'pchanku-5': [(346, 58), (376, 61), (96, 167), (60, 250), (368, 357), (344, 390), (248, 394), (198, 411)],
}
NENI = {
    'mlynarik-3': [(170, 329), (133, 379)],  # bílé proužky na křídle a ocase
    'mlynarik-3-kridla': [(133, 379)],
    'dudek-1': [(273, 285)],               # odlesk oka
    'dudek-3-kridla': [(106, 280), (118, 301), (130, 316), (150, 332), (166, 338)],   # bílé konce per s obrysem
    'dudek-4-kridla': [(140, 312), (158, 326), (402, 327)],
    'dudek-5-kridla': [(100, 280), (110, 297), (126, 316)],
    'koi-2': [(412, 376), (408, 378)],      # světlý vousek u tlamy
    'koi-3': [(435, 368)],
    'koi-4': [(458, 349)],
    'koi-5': [(441, 346)],
    'belavy-4-kridla': [(328, 351)],
    'beruska-5': [(306, 246)],
    'dvoubarva-4': [(320, 225)],
    'kokatrice-5': [(359, 420)],
    'kokatrice-5-kridla': [(359, 420)],
    'labut-3-kridla': [(188, 158)],
    'pstros-5': [(158, 49)],
    'pstros-5-kridla': [(158, 49)],
    'trojbarva-1': [(324, 371)],
    'trojbarva-2': [(333, 316)],
    'trojbarva-4': [(328, 224)],
}
ZBYTKY = {
    # Krémový klínek mezi stehnem a chodidlem pralesniček (27. 12. 2026): kvůli světlejší barvě ho výplň nenašla
    'barvirska-4': [(150, 404, 154, 406.5, 158, 409, 153, 409.5)],
    'barvirska-5': [(137, 399, 141, 400.5, 146, 403.5, 141, 404.5)],
    'dvoubarva-4': [(153.5, 403, 157, 404, 160.5, 407, 168, 409.5, 161, 411, 156.5, 409)],
    'strasna-4': [(168, 410.5, 172, 410.8, 178, 412.8, 172, 414.5, 168, 414.5)],
    'strasna-5': [(131, 395, 137, 396.5, 155, 403.5, 169, 407.5, 150, 408.2, 137.5, 407)],
    'trojbarva-4': [(151, 405.5, 156, 407.5, 164.5, 412, 158, 413.5, 153.5, 410.5)],
    'trojbarva-5': [(138, 398.5, 145, 401.5, 154, 406.5, 145, 408, 141.5, 405)],
    'amfisbaena-4-kridla': [(269.8, 360.8, 1.4), (270.2, 358.3, 1.6)],
    'cap-5': [(236, 353, 5), (238, 346, 6)],
    'kivi-1': [(239, 424.5, 6), (247, 425.5, 5)],
    'kulisek-5-kridla': [(417, 441, 3), (422, 441, 3), (427, 440.5, 3), (431, 440, 2.5)],
    'naga-3': [(292, 118.5, 2), (292, 121.5, 2)],
    'naga-5': [(293, 121.5, 1.8)],
    'noh-2-kridla': [(134, 224, 2.5)],
    'palena-4-kridla': [(108, 228, 3), (146, 116, 3), (148, 114, 3), (150, 112, 3), (152, 110, 3), (154, 108, 3), (156, 106, 3),
        (158, 104, 3), (160, 102, 3), (162, 100.5, 3), (164, 99, 3), (166, 97, 3), (168, 95, 3), (170, 93.5, 3), (172, 92, 3),
        (174, 90.5, 3), (176, 89, 3), (178, 87.5, 3), (180, 86, 3), (193, 79, 3), (196, 75, 3)],
    'plamenak-1': [(226.5, 404, 246.5, 404, 246.5, 430, 241, 430.5, 230, 427.5)],
    'pstros-2-kridla': [(262, 186, 3.5), (267, 187, 3)],
    'postolka-3-kridla': [(377, 261.5, 383, 261.2, 386, 258.8, 387.8, 255, 386, 251, 377, 254)],
    'pstros-3-kridla': [(376, 266, 3.5)],
    'pstros-4-kridla': [(370, 235, 3.5)],
    'pustik-3': [(203, 50, 4)],
    'pustik-3-kridla': [(203, 50, 4), (432, 235, 6), (439, 232, 5)],
    'robot-2': [(197, 327, 2.5)],
    'rousny-2-kridla': [(117, 354, 4), (120, 359, 4), (123, 364, 3.5), (125, 361, 3.5)],
    'rousny-3-kridla': [(381, 415, 3)],
    'svetluska-5': [(98, 383, 10), (100, 399, 9.5), (104, 408, 9), (106, 416, 10), (113, 421, 9.5), (122, 425, 7),
        (128, 432, 10), (137, 433, 8.5), (147, 437, 10), (162, 437, 9.5)],
    'sycek-3': [(162, 76, 3), (190, 68, 3)],
    'sycek-3-kridla': [(162, 76, 3), (190, 68, 3)],
    'tesarik-2': [(234, 421, 6)],
    'trpaslici-4-kridla': [(197, 436, 2.5), (200, 439, 3)],
    'virginsky-4-kridla': [(189, 326, 191, 327, 192.3, 336.5, 188, 336.5)],
    'vyr-2-kridla': [(142, 372, 2.5)],
    'vyrecek-2-kridla': [(381, 380, 2.5), (384, 374, 3), (385, 369, 3)],
    'yatagarasu-5-kridla': [(413, 168, 386, 170, 385, 173, 377, 176, 376, 187, 379, 187, 392, 178, 406, 174, 413, 170)],
    'zelvicka-4': [(319.5, 260, 2)],
    # Klínek mezi křídlem a krkem housete a mezi blankami křídel brouka (oddíl 139)
    'kejhal-2-kridla': [(236.5, 233, 241, 234, 248, 234, 252.1, 228, 255.2, 231.2, 261.6, 260.0, 254.4, 260.0, 249.4, 249.2, 242.2, 242.4)],
    'cheprer-4-kridla': [(79, 162.5, 89.0, 161, 94, 151, 97.5, 151, 98.0, 156.2, 101.2, 168.8, 105.2, 178.2, 94.4, 171.5)],
}
VRATIT = {
    'belavy-2-kridla': [(106, 321), (110, 261)],
    'bradaty-5-kridla': [(119, 253)],
    'palena-4-kridla': [(143, 247), (144, 257), (146, 226), (160, 304)],
    'palena-5-kridla': [(136, 261), (157, 324)],
}
# --- konec dat ---


def ellipse(d): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))


def load(name): return np.asarray(Image.open(os.path.join(ART, f'hnizdo-{name}.webp')).convert('RGBA')).astype(np.float32)


def mask_path(name): return os.path.join(ART, f'hnizdo-{name}-scena.webp')


def load_mask(name): return np.asarray(Image.open(mask_path(name)).convert('RGBA'))[..., 3].astype(np.float32)


def over(below, top):
    a, b = top[..., 3:] / 255, below[..., 3:] / 255
    out = a + b * (1 - a)
    return np.dstack([(top[..., :3] * a + below[..., :3] * b * (1 - a)) / np.maximum(out, 1e-6), out * 255])


def picture(name):
    """Obrázek pod maskou: tělo, u -kridla tělo s vrstvou křídel přes něj (tak ho kreslí hra)."""
    if not name.endswith('-kridla'): return load(name)
    return over(load(name[:-len('-kridla')]), load(name))


class Sheet:
    """Obrázek s maskou ve dvojnásobném rozlišení a krémové plochy, které maska nechává vidět."""
    def __init__(self, im, mask):
        big = self.up(im, cv2.INTER_CUBIC).clip(0, 255)
        self.rgb, self.alpha = big[..., :3], big[..., 3]
        rim = (self.alpha > 250) & (self.up(mask, cv2.INTER_LINEAR) < 6) & (self.rgb.min(axis=2) > 170)
        self.cream = np.median(self.rgb[rim], axis=0) if rim.sum() > 200 else np.array(CREAM, np.float32)
        diff = self.rgb - self.cream
        self.light = (np.abs(diff).max(axis=2) < CREAM_TOL) & (self.alpha > 200)
        # Přechod krémové do obrysu: jen barvy na cestě mezi nimi, do poloviny cesty
        way = np.array(OUTLINE, np.float32) - self.cream
        t = (diff @ way) / (way @ way)
        self.soft = (t < 0.5) & (np.abs(diff - t[..., None] * way).max(axis=2) < 34) & (self.alpha > 120)
        self.use(mask)

    @staticmethod
    def up(a, how): return cv2.resize(a, None, fx=K, fy=K, interpolation=how)

    def use(self, mask):
        self.small, self.mask = mask, self.up(mask, cv2.INTER_LINEAR)
        self.count, self.labels, self.stats, _ = cv2.connectedComponentsWithStats((self.light & (self.mask > CUT)).astype(np.uint8), connectivity=4)

    def at(self, x, y):
        """Číslo krémové plochy v bodě (nejvýš 3 px vedle), 0 = tam žádná vidět není."""
        cx, cy, r = int(round(x * K)), int(round(y * K)), 3 * K
        y0, x0 = max(0, cy - r), max(0, cx - r)
        part = self.labels[y0:cy + r + 1, x0:cx + r + 1]
        ys, xs = np.nonzero(part)
        if not len(ys): return 0
        i = np.argmin((ys + y0 - cy) ** 2 + (xs + x0 - cx) ** 2)
        return int(part[ys[i], xs[i]])

    def hole(self, core):
        """Měkká díra (0–1, dvojnásobné rozlišení) z krémové plochy core."""
        c = core.astype(np.uint8)
        # Krémová hned vedle, kterou dosavadní maska skoro odřízla: bez ní by po jejím měkkém kraji zůstala slabá čára
        c |= ((cv2.dilate(c, ellipse(13)) > 0) & self.light & (self.mask <= CUT)).astype(np.uint8)
        soft = self.soft.astype(np.uint8)
        for _ in range(3 * K): c |= cv2.dilate(c, ellipse(3)) & soft
        contours, tree = cv2.findContours(c, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for i, node in enumerate(tree[0] if tree is not None else []):
            if node[3] >= 0 and cv2.contourArea(contours[i]) < ISLAND * K * K: cv2.drawContours(c, contours, i, 1, -1)
        return cv2.GaussianBlur(cv2.dilate(c, ellipse(INSET)).astype(np.float32), (0, 0), SOFT)

    def cut(self, core):
        """Maska (0–255, 512 × 512) bez krémové plochy core."""
        return (self.small * (1 - cv2.resize(self.hole(core), None, fx=1 / K, fy=1 / K, interpolation=cv2.INTER_AREA))).round()

    def crumbs(self, keep=()):
        """Drobné krémové tečky v koutech obrysu, které zbyly hned vedle řezu."""
        out = np.zeros(self.light.shape, bool)
        # Vedle musí být už odříznutá krémová téhož okraje: světlá šupina nebo pero za obrysem zůstanou
        cut = self.soft & (self.mask <= CUT)
        beside = cv2.dilate(cut.astype(np.uint8), ellipse(9)) > 0
        for tone, limit in ((self.light, CRUMB), (self.soft, 2 * CRUMB)):   # čistá krémová, pak i s přechodem do obrysu
            _, labels, stats, mid = cv2.connectedComponentsWithStats((tone & (self.mask > SEE)).astype(np.uint8), connectivity=8)
            for i in np.unique(labels[beside]):
                x, y, w, h, area = stats[i]
                if not i or not 2 <= area < limit * K * K or any(np.hypot(*(mid[i] / K - p)) < 4 for p in keep): continue
                y0, y1, x0, x1 = max(0, y - 12), y + h + 12, max(0, x - 12), x + w + 12
                c = (labels[y0:y1, x0:x1] == i).astype(np.uint8)
                ring = (cv2.dilate(c, ellipse(13)) > 0) & (cv2.dilate(c, ellipse(7)) == 0)
                gone = self.mask[y0:y1, x0:x1] < CUT
                if ((cv2.dilate(c, ellipse(9)) > 0) & cut[y0:y1, x0:x1]).sum() < 3: continue
                if gone[ring].mean() >= 0.2 and ((self.rgb[y0:y1, x0:x1].max(axis=2) < 135) | gone)[ring].mean() >= 0.9: out |= labels == i
        return out

    def candidates(self):
        """Krémové plochy, které by mohly být mezera: plocha px², vnitřní bod, podíl okolí s obrysem nebo řezem (dark), podíl okolí
        s řezem (edge) a rozptyl barvy (noise)."""
        for i in range(1, self.count):
            x, y, w, h, area = self.stats[i]
            if area < 3 * K * K: continue
            y0, y1, x0, x1 = max(0, y - 12), y + h + 12, max(0, x - 12), x + w + 12
            c = (self.labels[y0:y1, x0:x1] == i).astype(np.uint8)
            ring = (cv2.dilate(c, ellipse(13)) > 0) & (cv2.dilate(c, ellipse(7)) == 0)
            px, gone = self.rgb[y0:y1, x0:x1], self.mask[y0:y1, x0:x1] < CUT
            deep = cv2.distanceTransform(cv2.copyMakeBorder(c, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1]
            j = np.unravel_index(deep.argmax(), deep.shape)
            yield {'id': i, 'area': area / K / K, 'x': round((x0 + j[1]) / K), 'y': round((y0 + j[0]) / K), 'box': [v / K for v in (x, y, x + w, y + h)],
                   'dark': float(((px.max(axis=2) < 135) | gone)[ring].mean()), 'edge': float(gone[ring].mean()), 'noise': float(px[c > 0].std(axis=0).mean())}


def sure(c):
    """Jasná mezera: jednolitá krémová plocha, kolem dokola obrys nebo řez a dotýká se řezu (nevyříznutý kout okraje)."""
    return c['edge'] >= 0.08 and c['dark'] >= 0.85 and c['area'] < 400 and c['noise'] < 14


def enclosed(c):
    """Nejspíš mezera, ale může to být i kresba (odlesk oka, světlé pero): celá uvnitř obrysu, bez dotyku s řezem."""
    return c['dark'] >= 0.9 and c['area'] >= 12 and c['noise'] < 14


def large(c):
    """Velká jednolitá krémová plocha s obrysem dokola, která se dotýká řezu: mezera mezi nohama a ocasem, nebo světlé břicho."""
    return c['edge'] >= 0.02 and c['dark'] >= 0.85 and c['area'] >= 400 and c['noise'] < 10


def restore(mask, points):
    """Vrátí plné krytí uzavřeným průsvitným škvírám, ve kterých leží bod z VRATIT (už plné místo nechá být)."""
    labels = cv2.connectedComponents((mask < SLIT).astype(np.uint8), connectivity=8)[1]
    for x, y in points:
        i = labels[y, x]
        if not i or i == labels[0, 0]: continue
        slit = cv2.dilate((labels == i).astype(np.uint8), ellipse(9)).astype(np.float32)
        mask = np.maximum(mask, 255 * np.clip(cv2.GaussianBlur(slit, (0, 0), 1) * 2, 0, 1)).round()
    return mask


def new_mask(name, body_mask=None, seeds=None):
    """Maska s vyříznutými mezerami (0–255). body_mask = hotová maska těla pro snímek křídel."""
    mask = load_mask(name)
    if body_mask is not None:
        clear = cv2.erode((load(name)[..., 3] < 1).astype(np.uint8), ellipse(7)) > 0
        mask = np.where(clear, np.minimum(mask, body_mask), mask)
    mask = restore(mask, VRATIT.get(name, []))
    for shape in ZBYTKY.get(name, []):
        disk = np.zeros((512 * K, 512 * K), np.uint8)
        if len(shape) == 3: cv2.circle(disk, tuple(int(round(v * K)) for v in shape[:2]), int(round(shape[2] * K)), 1, -1)
        else: cv2.fillPoly(disk, [np.round(np.array(shape, np.float32).reshape(-1, 2) * K).astype(np.int32)], 1)
        mask = np.minimum(mask, 255 * (1 - cv2.resize(cv2.GaussianBlur(disk.astype(np.float32), (0, 0), SOFT), None, fx=1 / K, fy=1 / K, interpolation=cv2.INTER_AREA))).round()
    sheet, hole = Sheet(picture(name), mask), None
    for seed in MEZERY.get(name, []) if seeds is None else seeds:
        i = sheet.at(*seed[:2])
        if not i: continue
        core = sheet.labels == i
        if len(seed) > 2:
            disk = np.zeros(core.shape, np.uint8)
            cv2.circle(disk, (int(round(seed[0] * K)), int(round(seed[1] * K))), int(round(seed[2] * K)), 1, -1)
            core &= disk > 0
        hole = core if hole is None else hole | core
    # Plochy, které na sebe navazují (dva kouty jedné mezery), se řežou najednou
    if hole is not None: sheet.use(sheet.cut(hole))
    for _ in range(4):
        hole = sheet.crumbs([p[:2] for p in NENI.get(name, [])])
        if not hole.any(): break
        sheet.use(sheet.cut(hole))
    return sheet.small


def save_mask(name, mask):
    a = mask.round().clip(0, 255).astype(np.uint8)
    if np.array_equal(a, load_mask(name).astype(np.uint8)): return False
    Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), 'RGBA').save(mask_path(name), 'WEBP', lossless=True, quality=100, method=4)
    return True


def names(wanted=()):
    """Obrázky s maskou scény; wanted = druh, druh-fáze nebo druh-fáze-kridla (tělo i křídla druhu nebo fáze)."""
    found = [m.group(1) for m in (re.match(r'hnizdo-([a-z]+-[1-5](?:-kridla)?)-scena\.webp$', os.path.basename(p)) for p in sorted(glob.glob(mask_path('*')))) if m]
    return [n for n in found if not wanted or any(n == w or n.startswith(f'{w}-') for w in wanted)]


def apply(name):
    """Tělo a po něm jeho snímek křídel (potřebuje hotovou masku těla)."""
    changed = [name] if save_mask(name, new_mask(name)) else []
    wings = f'{name}-kridla'
    if os.path.exists(mask_path(wings)) and save_mask(wings, new_mask(wings, load_mask(name))): changed.append(wings)
    return changed


def shaken(name):
    """Obrázek pro kontrolu: snímek křídel kreslí hra vždy přes šťastný výraz, zbytky mohou být i kolem něj."""
    base = name[:-len('-kridla')]
    if base == name or not os.path.exists(os.path.join(ART, f'hnizdo-{base}-stastne.webp')): return picture(name)
    return over(over(load(base), load(f'{base}-stastne')), load(name))


def open_candidates(name, test=sure):
    known = [s[:2] for s in MEZERY.get(name, []) + NENI.get(name, [])]
    sheet = Sheet(shaken(name), load_mask(name))
    skip = {sheet.at(*p) for p in known}
    return [c for c in sheet.candidates() if test(c) and c['id'] not in skip]


def stale(name):
    """Místa (x, y, px²), která by skript ještě vyřízl: schválené mezery, řez podle masky těla a tečky. Po novém převodu
    (scripts/hnizdo-art.py) je maska zase celá krémová, i když mezery v MEZERY jsou, a obrázek na tmavém pozadí má bílé plochy."""
    wings = name.endswith('-kridla')
    late = load_mask(name) - new_mask(name, load_mask(name[:-len('-kridla')]) if wings else None) > 60
    _, _, stats, mid = cv2.connectedComponentsWithStats(late.astype(np.uint8))
    return [(round(x), round(y), int(s[4])) for (x, y), s in zip(mid[1:], stats[1:]) if s[4] >= 6]


def check(name):
    spots = lambda test: [(c['x'], c['y'], round(c['area'])) for c in open_candidates(name, test)]
    return name, stale(name), spots(sure), spots(lambda c: not sure(c) and (enclosed(c) or large(c)))


def contact(path, wanted, size=480):
    out = Image.new('RGB', (4 * size, size * ((len(wanted) + 1) // 2)))
    for i, name in enumerate(wanted):
        im, mask = picture(name), load_mask(name)
        a = im[..., 3:] * mask[..., None] / 65025
        for j, back in enumerate([(20, 40, 90), (225, 238, 250)]):
            cell = Image.fromarray((im[..., :3] * a + np.array(back) * (1 - a)).round().clip(0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
            d = ImageDraw.Draw(cell)
            d.text((6, 6), name, fill=(255, 200, 0) if j == 0 else (160, 60, 0))
            for c in open_candidates(name, lambda c: sure(c) or enclosed(c)) if j == 0 else []:
                x0, y0, x1, y1 = [v * size / 512 for v in c['box']]
                d.rectangle((x0 - 3, y0 - 3, x1 + 3, y1 + 3), outline=(255, 0, 255) if sure(c) else (255, 230, 0))
                d.text((x1 + 5, y0 - 4), f"{c['x']},{c['y']}", fill=(255, 230, 0))
            out.paste(cell, ((i % 2 * 2 + j) * size, i // 2 * size))
    out.save(path)


def main(args):
    cv2.setNumThreads(1)
    wanted = [a for a in args if not a.startswith('--')]
    todo = names(wanted)
    if not todo: sys.exit('Žádný takový obrázek s maskou scény.')
    sheet = next((a[len('--arch='):] for a in args if a.startswith('--arch=')), '')
    if sheet: return contact(sheet, todo)
    with ProcessPoolExecutor(max_workers=2) as pool:
        if '--kontrola' in args:
            bad = 0
            for name, late, certain, maybe in pool.map(check, todo, chunksize=4):
                if late: print(f'{name}: maska není dořezaná, spusť skript bez --kontrola (x, y, px²) {late}')
                if certain: print(f'{name}: mezera (x, y, px²) {certain}')
                if maybe: print(f'{name}: posoudit na archu {maybe}')
                bad += len(certain) + len(late)
            print(f'{len(todo)} masek, {bad} nevyříznutých mezer')
            return sys.exit(1 if bad else 0)
        changed = [n for part in pool.map(apply, sorted({n.replace('-kridla', '') for n in todo}), chunksize=4) for n in part]
    print('\n'.join(changed) or 'Beze změny.')


if __name__ == '__main__': main(sys.argv[1:])
