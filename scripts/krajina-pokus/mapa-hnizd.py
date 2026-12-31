"""Kde v krajině z dálky leží jednotlivá hnízda a domovy (docs/sovicka/198, oddíl 198.6). Souřadnice jsou procenta šířky a výšky obrazu
branding/krajina/krajina.webp. Na telefonu je vidět jen střed obrazu, proto x 12 až 88.
Použití: python3 mapa-hnizd.py <náhled.png> [id k vynechání …]"""
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
M = {
 'Domácí louka': ('#ffd94d', {'tun': ('Podvodní zahrada', 38, 61.5),  'dvorek': ('Kurník', 14, 64), 'zidka': ('Kamenná zídka', 15, 73),
   'louka': ('Rozkvetlá louka', 31, 67.4), 'vcelin': ('Kvetoucí včelín', 44, 68), 'sad': ('Sad se zlatými jablky', 33, 74), 'dilna': ('Vynálezcova dílna', 45, 75), 'ctyrlistky': ('Čtyřlístková louka', 36, 91)}),
 'Les': ('#8df58a', {'paseka': ('Kouzelná paseka', 71, 36), 'lipa': ('Lípa u potoka', 53, 62), 'nest': ('Hlavní dub', 61, 46), 'kmen': ('Starý kmen', 60, 57), 'koruna': ('Hnízdo ve větvích', 50, 40), 'jezirko': ('Lesní jezírko', 84, 42), 'bazina': ('Bažina u platanu', 70, 64), 'zeland': ('Novozélandský les', 86, 31), 'potok': ('Australský potok', 34, 38)}),
 'Pobřeží': ('#6fe0ff', {'laguna': ('Písečná pláž', 52, 82), 'utes': ('Mořský útes', 57, 91), 'jezero': ('Zátoka u jezera', 87, 69), 'mauricius': ('Ostrovní les', 86, 79)}),
 'Savana a poušť': ('#ffa23e', {'pahorek': ('První pahorek', 25, 32.5), 'oaza': ('Pouštní oáza', 13, 30), 'savana': ('Savana s akácií', 21, 20), 'duny': ('Zlaté duny', 13, 24), 'skaly': ('Vyhřáté skály', 13, 38), 'haj': ('Blahovičníkový háj', 17, 44)}),
 'Prales pod vodopádem': ('#ff8fd0', {'pravek': ('Pravěká mýtina', 52, 33.4), 'vodopad': ('Vodopád v soutěsce', 67, 19), 'prales': ('Deštný prales', 74, 26), 'lotos': ('Lotosová zahrada', 60, 27)}),
 'Hory v oblacích': ('#d9b8ff', {'skala': ('Hnízdo na skále', 44, 26), 'hrad': ('Hradní zřícenina', 50, 11), 'svatyne': ('Sluneční svatyně', 41, 16), 'krmitko': ('Krmítko', 40.4, 14), 'usvit': ('Štít nad oblaky', 68, 3.5), 'nebesa': ('Nebeská terasa', 80, 5.6), 'stit': ('Skalní štít ve vichru', 57, 7.6), 'hvezdnykruh': ('Hvězdný kruh', 45, 7), 'kra': ('Ledová kra', 16, 9), 'tundra': ('Severská tundra', 29, 11.5), 'horska': ('Horská louka', 61, 12.5), 'ohen': ('Ohnivé hnízdo', 87, 10),
   'sluj': ('Dračí sluj', 55, 19.8), 'nora': ('Krystalová nora', 50, 22), 'obsidian': ('Obsidiánová jeskyně', 80, 18), 'sopka': ('Sopečná jeskyně', 88, 23)}),
}
if __name__ == '__main__':
    ven = set(sys.argv[2:]); a = Image.open('branding/krajina/krajina.webp').convert('RGB').resize((1500, 2667), Image.LANCZOS)
    d = ImageDraw.Draw(a, 'RGBA'); F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 25); B = []; P = []
    V = [(k, i, n, x, y, c) for k, (c, m) in M.items() for i, (n, x, y) in m.items() if i not in ven]
    for k, i, n, x, y, c in V:
        X, Y = x * 15, y * 26.67; P.append((X, Y, i)); w = d.textlength(n, F); d.ellipse((X - 13, Y - 13, X + 13, Y + 13), fill=c, outline='#1b1408', width=4)
        for lx, ly in ((X - w / 2, Y + 17), (X - w / 2, Y - 48), (X + 19, Y - 15), (X - w - 19, Y - 15)):
            lx = min(max(lx, 8), 1492 - w); b = (lx - 7, ly - 2, lx + w + 7, ly + 31)
            if not any(b[0] < q[2] and q[0] < b[2] and b[1] < q[3] and q[1] < b[3] for q in B): break
        else: print('překryv', n)
        B.append(b); d.rounded_rectangle(b, 9, fill=(20, 16, 8, 190)); d.text((lx, ly), n, font=F, fill=c)
    print(len(V), 'míst, nejmenší vzdálenost', min((round(math.dist(p[:2], q[:2])), p[2], q[2]) for z, p in enumerate(P) for q in P[z + 1:]))
    a.save(sys.argv[1])
