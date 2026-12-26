# Seřaď to, vzhled Mudrlantovy knihovny (docs/obrazky/118-razeni-knihovna.md): obrázky z generátoru v branding/razeni/ → icons/razeni/*.webp
# kniha-0 až kniha-6: hřbety sedmi knih pro border-image (kraj s vazem vlevo, hladký střed, konec vpravo; řez 150 vlevo a 36 vpravo),
# knihovna: rám skříně s podsvíceným vnitřkem (border-image, řez 102), knihovnik: scéna úvodu, knihovnik-hlava: medailon v hlavičce.
# Spuštění: python3 scripts/razeni-art.py   (Pillow, numpy)
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'razeni')
OUT = os.path.join(ROOT, 'icons', 'razeni')
os.makedirs(OUT, exist_ok=True)


def save(im, name, quality=84):
    path = os.path.join(OUT, f'{name}.webp')
    im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)
    print(f'{name}: {im.size[0]} × {im.size[1]}, {os.path.getsize(path) / 1024:.1f} kB')


# Knihy: bílé pozadí → průhlednost podle sytosti a tmavosti, řádky najde podle obsahu
sheet = Image.open(os.path.join(SRC, 'knihy.jpg')).convert('RGB')
a = np.asarray(sheet).astype(np.float32)
dark = 255 - a.min(axis=2)
rows = (dark[:, 300:720].mean(axis=1) > 60)
bands, start = [], None
for y, on in enumerate(rows):
    if on and start is None: start = y
    if not on and start is not None:
        if y - start > 40: bands.append((start, y))
        start = None
assert len(bands) == 7, bands
HEIGHT = 112


def recolour(rgb, hue, sat, light):
    # Přebarví jen kůži (zelené a tyrkysové odstíny), zlaté linky zůstanou
    hsv = np.asarray(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert('HSV')).astype(np.float32)
    leather = np.clip((hsv[..., 0] - 48) / 14, 0, 1)[..., None]
    out = np.dstack([np.full(hsv.shape[:2], hue * 255 / 360), np.clip(hsv[..., 1] * sat, 0, 255), np.clip(hsv[..., 2] * light, 0, 255)])
    return rgb * (1 - leather) + np.asarray(Image.fromarray(out.astype(np.uint8), 'HSV').convert('RGB')).astype(np.float32) * leather


# Zelená patří jen knize na správném místě (kniha-ok): lesní zelená → okrová, tyrkysová → grafitová
RECOLOUR = {2: [('kniha-2', 40, 1.35, 1.35), ('kniha-ok', 157, 1.9, 1.5)], 5: [('kniha-5', 215, 0.22, 0.95)]}
for index, (top, bottom) in enumerate(bands):
    top, bottom = top - 6, bottom + 6
    part = a[top:bottom]
    # Díly zleva: konec hřbetu se zlatou linkou, hladká kůže pod číslem, vaz, střed, konec vpravo
    middle = np.repeat(np.median(part[:, 340:700], axis=1, keepdims=True), 60, axis=1)
    smooth = part[:, 112:182]
    joined = np.concatenate([part[:, 40:58], smooth, part[:, 196:258], middle, part[:, 948:984]], axis=1)
    alpha = np.clip((255 - joined.min(axis=2) - 60) / 110, 0, 1)
    # Uvnitř knihy je vše plné (světlé zlato nesmí prosvítat)
    inner = np.zeros(alpha.shape, bool)
    inner[11:-11, 26:-26] = True
    alpha[inner] = 1
    for name, *change in RECOLOUR.get(index, [(f'kniha-{index}',)]):
        book = recolour(joined, *change) if change else joined
        # Lem bez bílého pozadí: barva okraje z ztmavené knihy
        edge = np.median(book[10:16, 150:210].reshape(-1, 3), axis=0) * 0.45
        colour = np.where(alpha[..., None] < 1, edge, book)
        im = Image.fromarray(np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')
        save(im.resize((im.width, HEIGHT), Image.LANCZOS), name, 88)

case = Image.open(os.path.join(SRC, 'knihovna.jpg')).convert('RGB')
save(case.resize((round(case.width * 0.8), round(case.height * 0.8)), Image.LANCZOS), 'knihovna', 80)
scene = Image.open(os.path.join(SRC, 'knihovnik.jpg')).convert('RGB')
save(scene.resize((880, round(880 * scene.height / scene.width)), Image.LANCZOS), 'knihovnik', 80)
w = scene.width / 880
save(scene.crop((round(148 * w), round(82 * w), round(292 * w), round(226 * w))).resize((144, 144), Image.LANCZOS), 'knihovnik-hlava', 84)
