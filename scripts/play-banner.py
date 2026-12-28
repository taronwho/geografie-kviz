#!/usr/bin/env python3
"""Banner pro Google Play (1024×500): branding/google-play-banner.png přesně z obrázků, které jsou ve hře.

Mudrlant s knihami je icons/topics/sova-titul-3.webp a ikonky okruhů jsou icons/topics/*.webp, takže se nic nekreslí znovu
a nestojí to žádné kredity. Přání uživatele 28. 12. 2026: banner i obrázky do obchodu mají mít přesně stejné ikonky jako hra
(dřívější banner byl ze Seedream 5.5 a ikonky měl namalované jinak) a popisek nesmí vyjmenovat jen 6 okruhů z 16. Text je proto
stejný jako v náhledu odkazu (scripts/og-image.py). Písmo Inter (systémové fonty), bez něj DejaVu Sans.
Spuštění: python3 scripts/play-banner.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'branding' / 'google-play-banner.png'
W, H = 1024, 500
DARK = (45, 48, 52)          # stejné tmavé pozadí jako zdroje obrázků
BRAND = (110, 27, 50)        # vínová značky
CREAM = (254, 226, 176)      # cream #fee2b0
GOLD = (240, 185, 60)
HEAD = 'Víš, nebo hádáš?'
CHIPS = ['16 okruhů', 'denní hry', 'tvorové v Hnízdě']
# Ikonka okruhu: střed x, y, velikost, natočení
ICONS = [
    ('historie', 74, 178, 100, 5), ('zemepis', 70, 296, 104, 0), ('chemie', 78, 414, 98, 5),
    ('biologie', 134, 66, 94, 0), ('vlajky', 246, 52, 92, 0), ('fyzika', 358, 58, 96, 0),
    ('technika', 460, 80, 94, 0), ('film', 440, 190, 96, 0), ('umeni', 540, 164, 94, 0),
    ('architektura', 442, 302, 98, 0), ('literatura', 544, 272, 98, 0), ('sport', 436, 416, 96, 0),
    ('mytologie', 540, 384, 100, 0),
]


def font(weight, size):
    for path in (f'/usr/share/fonts/opentype/inter/Inter-{weight}.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def paste(image, art, cx, cy):
    """Vloží samolepku na střed cx, cy s měkkým stínem."""
    x, y = round(cx - art.width / 2), round(cy - art.height / 2)
    shadow = Image.new('RGBA', image.size, (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 110), (x + 3, y + 5), art.getchannel('A'))
    image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(5)))
    image.alpha_composite(art, (x, y))


def main():
    # Přechod zleva doprava, mírně šikmo
    ramp = Image.new('RGBA', (W, H))
    px = ramp.load()
    for y in range(H):
        for x in range(W):
            t = min(1, max(0, (x + (y - H / 2) * .35 - 330) / 620))
            t = t * t * (3 - 2 * t)
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(DARK, BRAND)) + (255,)
    owl = Image.open(ROOT / 'icons' / 'topics' / 'sova-titul-3.webp').convert('RGBA')
    owl = owl.crop(owl.getchannel('A').getbbox())
    owl = owl.resize((round(owl.width * 384 / owl.height), 384), Image.LANCZOS)
    for name, cx, cy, size, turn in ICONS:
        art = Image.open(ROOT / 'icons' / 'topics' / f'{name}.webp').convert('RGBA')
        art = art.resize((size, size), Image.LANCZOS)
        if turn:
            art = art.rotate(turn, Image.BICUBIC, expand=True)
        paste(ramp, art, cx, cy)
    paste(ramp, owl, 256, 296)
    left = 616
    title = font('Black', 88)
    probe = ImageDraw.Draw(ramp)
    while probe.textlength('Mudrlant', font=title) > W - 34 - left:
        title = font('Black', title.size - 1)
    # Měkký stín pod nadpisem
    shadow = Image.new('RGBA', ramp.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).text((left + 2, 126 + 5), 'Mudrlant', font=title, fill=(0, 0, 0, 150))
    ramp.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(5)))
    draw = ImageDraw.Draw(ramp)
    draw.text((left, 126), 'Mudrlant', font=title, fill=CREAM)
    draw.text((left + 2, 236), HEAD, font=font('ExtraBold', 41), fill=(255, 255, 255))
    # Štítky: co se nevejde, jde na další řádek
    chip, x, y = font('Bold', 25), left + 2, 306
    for text in CHIPS:
        w = draw.textlength(text, font=chip) + 34
        if x + w > W - 30:
            x, y = left + 2, y + 54
        draw.rounded_rectangle([x, y, x + w, y + 44], radius=22, fill=(70, 14, 32), outline=GOLD, width=3)
        draw.text((x + 17, y + 6), text, font=chip, fill=CREAM)
        x += w + 12
    ramp.convert('RGB').save(OUT, optimize=True)
    print(OUT, ramp.size)


if __name__ == '__main__':
    main()
