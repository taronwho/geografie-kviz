# Hádej, co jsem a Hádej, kde jsem: obrázky z generátoru (branding/hadej/, docs/obrazky/84-hadej.md) → icons/hadej/*.webp
# Scény (detektivova pracovna, cestovatel v krajině) se jen zmenší na šířku 960 px. Předměty na tmavém pozadí #2d3034 se vyříznou
# jako ikony témat (scripts/topic-icons.py cut()): kompas (anglická písmena N, E, S, W se vymažou, české S, V, J, Z kreslí CSS),
# střelka kompasu, lupa (sklo je poloprůhledné, aby pod ním byl vidět text), pohlednice a spis.
# Ikony her (branding/ikony/hadej-co.png, hadej-kde.png) převádí scripts/topic-icons.py.
# Spuštění: python3 scripts/hadej-art.py   (Pillow, numpy, opencv)
import importlib.util, os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'hadej')
OUT = os.path.join(ROOT, 'icons', 'hadej')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(ROOT, 'scripts', 'topic-icons.py'))
icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(icons)

def save(im, name, width):
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, f'{name}.webp'), 'WEBP', quality=84, method=6)
    print(name, im.size)

def scene(name):
    save(Image.open(os.path.join(SRC, f'{name}.jpg')).convert('RGB'), name, 960)

def compass():
    # Písmena na ciferníku (střed a poloměr v px zdroje 1024 × 1024) se zalijí okolím (inpaint)
    img = cv2.imread(os.path.join(SRC, 'kompas.jpg'))
    mask = np.zeros(img.shape[:2], np.uint8)
    for x, y in [(511, 318), (719, 527), (510, 735), (299, 523)]:
        cv2.rectangle(mask, (x - 22, y - 22), (x + 22, y + 22), 255, -1)
    clean = cv2.inpaint(img, mask, 9, cv2.INPAINT_TELEA)
    tmp = os.path.join(OUT, '_kompas.png')
    cv2.imwrite(tmp, clean)
    im = icons.cut(tmp, 'kompas', crop=False)
    os.remove(tmp)
    box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    cx, cy = 511, 522
    print('kompas: střed ciferníku v ořezu', round((cx - box[0]) / (box[2] - box[0]) * 100, 2), '%', round((cy - box[1]) / (box[3] - box[1]) * 100, 2), '%',
          'písmena (S, V, J, Z) v %:', [(round((x - box[0]) / (box[2] - box[0]) * 100, 1), round((y - box[1]) / (box[3] - box[1]) * 100, 1)) for x, y in [(511, 318), (719, 527), (510, 735), (299, 523)]])
    save(im.crop(box), 'kompas', 360)

def needle():
    im = icons.cut(os.path.join(SRC, 'strelka.jpg'), 'strelka')
    # Střelka je souměrná, otáčí se kolem středu ořezu
    save(im, 'strelka', 120)

def magnifier():
    im = icons.cut(os.path.join(SRC, 'lupa.jpg'), 'lupa')
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    # Sklo: světle krémová plocha uvnitř obruby (jas nad 200, nízká sytost) → poloprůhledná, odlesk (skoro bílý) zůstane
    light = rgb.mean(axis=2)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    glass = (light > 200) & (sat < 60) & (alpha > 200)
    h, w = light.shape
    yy, xx = np.mgrid[0:h, 0:w]
    ys, xs = np.nonzero(glass)
    cy, cx = np.median(ys), np.median(xs)
    r = np.sqrt(((ys - cy) ** 2 + (xs - cx) ** 2)).max()
    inside = ((yy - cy) ** 2 + (xx - cx) ** 2) < (r * 0.96) ** 2
    shine = light > 245
    alpha = np.where(glass & inside & ~shine, 70, alpha)
    out = np.dstack([rgb, alpha]).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(out, 'RGBA'), 'lupa', 192)

def flat(name, width):
    save(icons.cut(os.path.join(SRC, f'{name}.jpg'), name), name, width)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    scene('detektiv')
    scene('cestovatel')
    compass()
    needle()
    magnifier()
    flat('pohlednice', 640)
    flat('spis', 360)
