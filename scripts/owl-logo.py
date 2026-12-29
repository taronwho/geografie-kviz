# Logo sovy pro aplikaci: branding/sova.png (výřez ze scripts/logo-cutout.py) → icons/logo.webp 387 × 480. Velikost stačí i velké sově
# v okně Mudrlant na telefonu s trojnásobnou hustotou bodů. Ostatní loga si velikost berou z něj. Celý postup po změně:
#   python3 scripts/owl-logo.py                          logo.webp
#   python3 scripts/owl-accessories.py --logo            logo-bez-monoklu.webp
#   python3 scripts/owl-age.py                           logo-vek<2–5>[-bez-monoklu].webp
#   ONLY=logo,logo-bez-monoklu,logo-vek2,… python3 scripts/owl-robes.py     barvy obleku
# Masky čepice a ruky (logo-maska*.webp) ve stejné velikosti dělá scripts/oblekani/export.py --masky.
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SIZE = (387, 480)


def main():
    src = Image.open(os.path.join(ROOT, 'branding', 'sova.png')).convert('RGBA')
    span = SIZE[0] * src.height / SIZE[1]  # stejné měřítko v obou směrech (šířka je zaokrouhlená)
    wide = Image.new('RGBA', (int(np.ceil(span)) + 1, src.height))
    wide.paste(src, (0, 0))
    # zmenšení s barvou násobenou průhledností, ať na okraji neprosvítá barva pozadí
    a = np.asarray(wide).astype(np.float32)
    small = lambda channel: np.asarray(Image.fromarray(channel, 'F').resize(SIZE, Image.LANCZOS, box=(0, 0, span, src.height)))
    alpha = np.clip(small(a[..., 3]), 0, 255)
    rgb = np.dstack([small(a[..., i] * a[..., 3] / 255) for i in range(3)]) / np.maximum(alpha, 1)[..., None] * 255
    out = np.dstack([rgb, alpha]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(os.path.join(ROOT, 'icons', 'logo.webp'), 'WEBP', quality=88, alpha_quality=100, method=6)


main()
