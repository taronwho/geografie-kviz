#!/usr/bin/env python3
# Mávnutí Obsidiánového motýla z vlastního těla (docs/obrazky/149-obsidianovy-motyl.md): křídla se jako celek pootočí kolem kořene,
# tělo, hlava a nohy zůstanou na místě a krémový okraj samolepky se udělá znovu. Nic se negeneruje.
#   python3 scripts/motyl-kridla.py <složka> [alebrije]   z motyl-4.png a motyl-5.png zapíše tamtéž motyl-<fáze>-mavnuti.png, se jménem
#   vzoru z <vzor>.png (stejná poloha jako motyl-5.png) <vzor>-mavnuti.png (Pillow, numpy, scipy)
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

# Hranice křídel proti tělu (body obrázku), kořen, úhel proti směru hodin, zvětšení a posun za límec (dolů, doprava)
KRIDLA = {
    4: ([(300, 300), (300, 905), (440, 912), (500, 908), (560, 868), (592, 852), (598, 790), (625, 725), (680, 682), (740, 646), (780, 634), (815, 624), (815, 300)], (640, 740), 12, 1.05, (52, 34)),
    5: ([(150, 150), (150, 1200), (520, 1172), (575, 1140), (618, 1082), (700, 1042), (775, 1015), (802, 965), (850, 945), (868, 925), (890, 880), (925, 858), (962, 850), (985, 840), (1010, 700), (1010, 150)], (885, 905), 12, 1.03, (6, 4)),
}

# Límec a hlava, které leží před křídlem
LIMEC = {
    4: [(575, 0), (575, 800), (588, 858), (598, 905), (620, 960), (660, 1010), (660, 1551), (1551, 1551), (1551, 0)],
    5: [(855, 0), (855, 1551), (1551, 1551), (1551, 0)],
}


def flap(folder, phase, name):
    points, (cx, cy), angle, k, shift = KRIDLA[phase]
    a = np.asarray(Image.open(os.path.join(folder, f'{name}.png')).convert('RGB')).astype(np.float32)
    h, w = a.shape[:2]
    bg = np.median(a[:8].reshape(-1, 3), axis=0)
    # Krém samolepky: světlý a žlutavý, kresba je vše uvnitř jeho prstence
    cream = (a.min(axis=2) > 150) & (a[..., 0] - a[..., 2] > 25)
    labels, n = nd.label(cream); size = nd.sum(cream, labels, range(1, n + 1)); ring = labels == 1 + int(np.argmax(size))
    dark = nd.binary_opening(np.abs(a - bg).max(axis=2) < 22, iterations=2)
    empty = nd.binary_propagation(np.pad(np.zeros((h - 2, w - 2), bool), 1, constant_values=True), mask=dark | nd.binary_dilation(ring, iterations=2))
    body = nd.binary_opening(~empty, iterations=2)
    alpha = np.clip(nd.gaussian_filter(nd.binary_erosion(body).astype(np.float32), 1.1), 0, 1)
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).polygon(points, fill=255)
    part = nd.gaussian_filter(np.asarray(m).astype(np.float32) / 255, .8)
    # Křídlo: otočení a zvětšení kolem kořene
    t = np.radians(angle); inv = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]]) / k   # (y, x)
    offset = np.array([cy, cx]) - inv @ (np.array([cy, cx]) + shift)
    turn = lambda x: nd.affine_transform(x, inv, offset, order=1)
    wing_a = turn(alpha * part)
    wing = np.stack([turn(a[..., c] * alpha * part) for c in range(3)], axis=2)
    keep = alpha * (1 - part)
    drawn = np.clip(wing_a, 0, 1)
    # Okraj samolepky stejně široký jako u těla
    width = np.percentile(nd.distance_transform_edt(~body)[ring], 97)
    solid = np.maximum(drawn, keep) > .5
    rim = np.clip(width + .5 - nd.distance_transform_edt(~nd.binary_closing(solid, iterations=6)), 0, 1)[..., None]
    tone = np.median(a[ring], axis=0)
    img = bg * (1 - rim) + tone * rim
    # Pod křídlem zůstane tělo, hlava s límcem leží nad křídlem
    img = img * (1 - keep[..., None]) + a * keep[..., None]
    f = Image.new('L', (w, h)); ImageDraw.Draw(f).polygon(LIMEC[phase], fill=255)
    front = keep * nd.gaussian_filter(np.asarray(f).astype(np.float32) / 255, .8)
    img = img * (1 - drawn[..., None]) + wing
    img = img * (1 - front[..., None]) + a * front[..., None]
    Image.fromarray(img.round().clip(0, 255).astype(np.uint8)).save(os.path.join(folder, f'{name}-mavnuti.png'))


if len(sys.argv) > 2: flap(sys.argv[1], 5, sys.argv[2])
else:
    for p in KRIDLA: flap(sys.argv[1], p, f'motyl-{p}')
