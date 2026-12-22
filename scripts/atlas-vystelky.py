#!/usr/bin/env python3
# Výstelky okének Atlasu vajec (docs/obrazky/102-atlas-vajec.md): branding/hnizdo/atlas-<mech|trava|samet>.jpg (1024 × 1024 z Gemini)
# → icons/hnizdo/atlas-<jméno>.webp (640 × 640). Výřez drží důlek přesně uprostřed (nest-atlas-ui.js ho podle toho klade pod vejce),
# vyrovná světlejší roh (dělení rozmazaným jasem) a zesvětlí tmavý mech a samet, ať vejce i otisk vyniknou.
# Spuštění: python3 scripts/atlas-vystelky.py (potřebuje Pillow a numpy)
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
# jméno: střed důlku x, y a strana výřezu ve zdroji, gama (pod 1 zesvětlí), sytost
LININGS = {'mech': (508, 508, 700, 0.62, 1.12), 'trava': (512, 520, 800, 0.95, 1.0), 'samet': (512, 512, 700, 0.78, 1.08)}
SIZE = 640

for name, (cx, cy, side, gamma, color) in LININGS.items():
    src = Image.open(ROOT / 'branding' / 'hnizdo' / f'atlas-{name}.jpg').convert('RGB')
    im = src.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2))
    a = np.asarray(im).astype(np.float32) / 255
    soft = Image.fromarray((a.mean(2) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(side * 0.22))
    light = np.asarray(soft).astype(np.float32) / 255
    even = (light.mean() / np.maximum(light, 0.02)) ** 0.7
    a = np.clip(a * even[..., None], 0, 1) ** gamma
    out = ImageEnhance.Color(Image.fromarray((a * 255).astype('uint8'))).enhance(color).resize((SIZE, SIZE), Image.LANCZOS)
    path = ROOT / 'icons' / 'hnizdo' / f'atlas-{name}.webp'
    out.save(path, quality=72, method=6)
    print(path.name, f'{path.stat().st_size // 1024} kB')
