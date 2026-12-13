# Spuštění z kořene repozitáře: python3 scripts/balicek-maska.py [obal.webp] [maska.webp] [náhled.png]
# Maska obalu balíčku karet (icons/hnizdo/balicek-obal-maska.webp): jen vínové plochy (talár, čepice, diagonální pruhy),
# ne zlatá, šedá fólie, obličej, zobák, ruce ani tenké obrysy sovy. Místně z obrázku obalu, nic se negeneruje.
# 1. přísná maska: vínový odstín (312–360 a 0–4 °), sytost aspoň 0.25, jas aspoň 0.14 (tmavé obrysy ne)
# 2. otevření 9 px: zůstanou jen velké plochy (talár, čepice, pruhy), tenké obrysy a oči zmizí
# 3. v oblasti hlavy sovy (elipsa ve zlomcích obrázku) volná maska (i tmavé stíny) jen do 10 px od velkých ploch, u ruky i od
#    ploch po otevření 5 px (úzký rukáv pod prstem), mimo ně
#    volná maska všude (tenké pruhy mezi zlatými linkami); okraj lehce rozmazaný
import sys
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else "icons/hnizdo/balicek-obal.webp"
out = sys.argv[2] if len(sys.argv) > 2 else "icons/hnizdo/balicek-obal-maska.webp"
preview = sys.argv[3] if len(sys.argv) > 3 else ""
im = Image.open(src).convert('RGBA')
a = np.asarray(im).astype(np.float32) / 255
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
d = mx - mn
s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
h = np.zeros_like(mx)
m = d > 1e-6
rr = (mx == r) & m; gg = (mx == g) & m & ~rr; bb = m & ~rr & ~gg
h[rr] = ((g - b)[rr] / d[rr]) % 6
h[gg] = (b - r)[gg] / d[gg] + 2
h[bb] = (r - g)[bb] / d[bb] + 4
h = h * 60
wine_hue = (h >= 312) | (h <= 4)
hue_soft = np.where(wine_hue, 1.0, np.clip(1 - np.minimum(np.abs(h - 4), np.abs(h - 312)) / 8, 0, 1))
sat = np.clip((s - 0.25) / 0.15, 0, 1)
strict = hue_soft * sat * np.clip((mx - 0.14) / 0.08, 0, 1) * al
loose = hue_soft * sat * np.clip((mx - 0.04) / 0.06, 0, 1) * al
L = lambda x: Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8), 'L')
A = lambda i: np.asarray(i).astype(np.float32) / 255
big = L(strict > 0.5).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
near = A(big.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(2)))
H, W = mx.shape
yy, xx = np.mgrid[0:H, 0:W]
ell = lambda cx, cy, rx, ry: ((xx / W - cx) / rx) ** 2 + ((yy / H - cy) / ry) ** 2 <= 1
head = ell(0.5, 0.5, 0.26, 0.115)
hand = ell(0.24, 0.56, 0.14, 0.11) & ~head
small = A(L(strict > 0.5).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)))
mask = np.where(head, loose * near, np.where(hand, loose * np.maximum(near, small), loose))
mimg = L(mask).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
rgba = Image.new('RGBA', im.size, (255, 255, 255, 0)); rgba.putalpha(mimg)
rgba.save(out, 'WEBP', lossless=True, quality=100, method=6)
if preview:
    prev = Image.new("RGB", im.size, (0, 0, 0)); prev.paste((255, 255, 255), mask=mimg); prev.save(preview)
