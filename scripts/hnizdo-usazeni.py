"""Kontrola usazení tvorů v Hnízdě (docs/sovicka/72-specialni-domovy.md): každé místo se složí stejně jako ve hře (nest-ui.js fitScene)
s vejcem, mláďaty a dospělým, ať je vidět, že stojí na dně pelíšku a uprostřed. Povinné po přidání tvora nebo domova.
Použití: python3 scripts/hnizdo-usazeni.py <složka> [domov …] [--doba=noc] [--faze=1,2,3,5] [--sp=druh]   (archy usazeni-N.png)"""
import json, pathlib, subprocess, sys
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parent.parent
ICONS = ROOT / 'icons/hnizdo'
opts = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out, wanted = pathlib.Path(args[0]), args[1:]
tod, phases = opts.get('doba', 'den'), [int(x) for x in opts.get('faze', '1,3,5').split(',')]
JS = """const N=require('./nest.js'),U=require('./nest-domovy-ui.js'),D=N.DOMOVY;
const first=(d)=>[...d.sp,...(d.hosts||[])].filter(s=>!['ptakopysk','chobotnice'].includes(s));
console.log(JSON.stringify({posun:Object.fromEntries(Object.entries(N.SPECIES).map(([k,v])=>[k,{s:v.sink||[],d:v.dx||[]}])),...Object.fromEntries(['nest','lipa','skala'].map(k=>[k,{sp:['kos'],x:0,y:0,b:0,bg:k==='nest'?'hnizdo':k}])),...Object.fromEntries(Object.keys(D).map(k=>[k,{sp:first(D[k]).length?first(D[k]):[...d(D[k])],x:U.bedX(k),y:U.bedY(k),b:U.bedPx(k),f:U.FRONT_PX[k]}]))}));function d(x){return [...x.sp,...(x.hosts||[])]}"""
data = json.loads(subprocess.run(['node', '-e', JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
# Zkouška nanečisto: --zkus='{"dilna":{"y":-75}}'
posun = data.pop('posun')  # tvor s ocasem pod nohama a mimo střed kresby (nest.js SPECIES sink, dx)
for key, change in json.loads(opts.get('zkus', '{}')).items():
    data[key].update(change)
at = lambda sp, key, phase: (posun[sp][key] + [0] * 6)[phase]
SCALES = [1, 0.5, 0.62, 0.74, 0.87, 1]
BOX = 697  # hn-spot (62 % výšky scény) v px pozadí 1080 × 1912 na běžném telefonu
CROP = (90, 760, 990, 1420)
tiles = []
for place, d in data.items():
    if wanted and place not in wanted:
        continue
    bg = Image.open(ICONS / f'{d.get("bg", "domov-" + place)}-{tod}.webp').convert('RGBA').resize((1080, 1912))
    front = ICONS / f'domov-{place}-{tod}-predek.webp'
    sp = opts.get('sp') or d['sp'][0]
    for phase in phases:
        im = bg.copy()
        k = SCALES[phase]
        size = round(BOX * k)
        owl = Image.open(ICONS / f'hnizdo-{sp}-{phase}.webp').convert('RGBA').resize((size, size))
        origin = 1147 + d['y'] + d['b'] * k + at(sp, 's', phase) * size
        im.alpha_composite(owl, (round(540 + d['x'] + at(sp, 'd', phase) * size - size / 2), round(origin - 0.88 * size)))
        if front.exists() and d.get('f'):
            x0, y0, x1, y1 = d['f']
            im.alpha_composite(Image.open(front).convert('RGBA').resize((x1 - x0, y1 - y0)), (x0, y0))
        t = im.crop(CROP).resize((450, 330)).convert('RGB')
        ImageDraw.Draw(t).text((6, 6), f'{place} {sp} {phase}', fill='white', stroke_width=2, stroke_fill='black')
        tiles.append(t)
cols, rows = len(phases), 8
for n in range(0, len(tiles), cols * rows):
    part = tiles[n:n + cols * rows]
    sheet = Image.new('RGB', (cols * 456, -(-len(part) // cols) * 336))
    for i, t in enumerate(part):
        sheet.paste(t, (i % cols * 456, i // cols * 336))
    sheet.save(out / f'usazeni-{n // (cols * rows)}.png')
