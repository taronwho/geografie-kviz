# Zvířátka (základní profilové obrázky zdarma, social.js ANIMALS): branding/ikony/zvire-<id>.png (Gemini, samolepka na tmavém pozadí #2d3034)
# → icons/zviratka/<id>.webp (192 × 192, průhledné pozadí). Stejné vyříznutí a usazení jako u postaviček (scripts/avatar-icons.py base_image):
# celá samolepka s uzavřeným krémovým okrajem (topic-icons.py STICKER, vně okraje zmizí vše), delší strana na 23/24 plátna, na střed.
# Zvířátka se nepřebarvují (nemají části). Spuštění: python3 scripts/zviratka-icons.py [id] (Pillow, numpy; bez id všech dvacet)
import os, sys, importlib.util
from PIL import Image

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(root, 'scripts', 'topic-icons.py'))
topic_icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(topic_icons)

SIZE = 192
WORK = 768
# Pořadí jako social.js AVATARS (emoji → id)
ANIMALS = ['liska', 'panda', 'zaba', 'sova', 'chobotnice', 'jednorozec', 'tygr', 'opice', 'koala', 'tucnak', 'motyl', 'zelva', 'delfin', 'vcela',
           'jezek', 'velryba', 'kralik', 'kocka', 'pes', 'vydra']

def build(aid):
    name = f'zvire-{aid}'
    topic_icons.STICKER.add(name)
    im = topic_icons.cut(os.path.join(root, 'branding', 'ikony', f'{name}.png'), name)
    inner = WORK - WORK // 24
    scale = inner / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (WORK, WORK), (0, 0, 0, 0))
    canvas.paste(im, ((WORK - im.width) // 2, (WORK - im.height) // 2), im)
    out_dir = os.path.join(root, 'icons', 'zviratka')
    os.makedirs(out_dir, exist_ok=True)
    small = canvas.convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
    small.save(os.path.join(out_dir, f'{aid}.webp'), 'WEBP', quality=88, method=6)
    return small.size

if __name__ == '__main__':
    for aid in (sys.argv[1:] or ANIMALS):
        print(aid, build(aid))
