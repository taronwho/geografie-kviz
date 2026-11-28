# Ikony témat: branding/ikony/<téma>.png (obrázek z generátoru na tmavém pozadí #2d3034) → icons/topics/<téma>.webp
# Pozadí se vyřízne jako u loga (scripts/logo-cutout.py), ikona se ořízne a vloží do čtverce 192×192 s malým okrajem.
# Spuštění: python3 scripts/topic-icons.py [téma …]   (Pillow, numpy)
import sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 192
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# Záře kolem předmětu mimo krémový obrys (sova-titul-9: tyrkysová záře kolem plovoucí knihy): v zadaném výřezu (podíl šířky
# a výšky: x0, y0, x1, y1) se odstraní vše, kam se od okraje dostane výplň bez přechodu přes krémový obrys nebo tmavě vínovou čáru
GLOW = {'sova-titul-9': (0.52, 0.0, 0.92, 0.40)}
# Samolepka s uzavřeným krémovým okrajem (sova-titul-11: kulatý odznak s tmavou galaxií): uvnitř okraje nic průhledné není
# (tmavě modré nebe má skoro barvu pozadí, ale mezera to není) a vně okraje zmizí vše (jiskry se září vedle žezla).
# truhla-otevrena: jiskry kolem a světlo z mezery pod víkem by na světlém pozadí nechaly tmavé lemy; jiskry a záři kreslí CSS (.chest-*)
# Zlatá otázka (č. 206–211): jiskry a záře kolem zlatých předmětů (otazník, truhly, střípek, rýžovací miska) zmizí stejně
# ligova-sezona: konfety kolem poháru, sova-kronika: jiskry kolem knihy
STICKER = {'sova-titul-11', 'truhla-otevrena', 'ligova-sezona', 'sova-kronika', 'zlata-otazka', 'zlata-truhla', 'zlata-truhla-otevrena', 'zlaty-stripek', 'zlatokop', 'vzkriseni', 'tah-navic', 'pul-na-pul', 'sova-prestiz', *(f'prestiz-{n}' for n in range(1, 10))}

def cream_like(a, bg, cream, full):
    # Barva na přímce pozadí → krémový obrys (full=False: i přechod z pozadí do krémové, full=True: jen skoro krémová)
    d = cream - bg
    t = ((a - bg) * d).sum(axis=-1) / (d * d).sum()
    perp = np.sqrt((((a - bg) - t[..., None] * d) ** 2).sum(axis=-1))
    return (perp < 35) & (t > (0.85 if full else 0.15)) & (t < 1.15)

def cut(path, name='', crop=True):
    # crop=False: bez oříznutí, ve stejném rámu jako zdroj (scripts/hnizdo-art.py: sovy a vejce musí sedět na sebe)
    img = Image.open(path).convert('RGB')
    a = np.asarray(img).astype(np.float32)
    H, W, _ = a.shape
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    dark = Image.fromarray(((dist < 40) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(dark, (3, 3), 128)
    outside = np.asarray(dark) == 128
    out0 = Image.fromarray((outside * 255).astype(np.uint8))
    band0 = (np.asarray(out0.filter(ImageFilter.MaxFilter(21))) > 0) & ~(np.asarray(out0.filter(ImageFilter.MaxFilter(7))) > 0)
    cream0 = np.median(a[band0], axis=0)
    # Uzavřené mezery uvnitř ikony (mezi drahami elektronů, uvnitř ucha…) mají také barvu pozadí a s okrajem nesouvisí:
    # i ty jsou průhledné, ale jen dostatečně velké, opravdu barvy pozadí a lemované krémovým obrysem
    # (drobné tmavé detaily kresby a tmavé plochy uvnitř předmětu, např. inkoust v kalamáři, zůstanou)
    near = (dist < 22) & ~outside
    near_img = Image.fromarray((near * 255).astype(np.uint8))
    core = np.asarray(near_img.filter(ImageFilter.MinFilter(5))) > 0
    holes = Image.fromarray((near * 255).astype(np.uint8)).copy()
    remaining = core.copy()
    while remaining.any():
        y, x = np.unravel_index(np.argmax(remaining), remaining.shape)
        ImageDraw.floodfill(holes, (int(x), int(y)), 100)
        comp = np.asarray(holes) == 100
        ys, xs = np.nonzero(comp)
        y0, y1, x0, x1 = max(0, ys.min() - 12), min(H, ys.max() + 13), max(0, xs.min() - 12), min(W, xs.max() + 13)
        piece = comp[y0:y1, x0:x1]
        rim = (np.asarray(Image.fromarray((piece * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0) & ~piece & ~near[y0:y1, x0:x1]
        lined = rim.any() and cream_like(a[y0:y1, x0:x1][rim], bg, cream0, False).mean() > 0.5
        ImageDraw.floodfill(holes, (int(x), int(y)), 50 if lined else 60)
        remaining &= ~comp
    if name not in STICKER: outside = outside | (np.asarray(holes) == 50)
    glow = np.zeros((H, W), bool)
    if name in GLOW:
        gx0, gy0, gx1, gy1 = GLOW[name]
        box = np.zeros((H, W), bool)
        box[int(gy0 * H):int(gy1 * H), int(gx0 * W):int(gx1 * W)] = True
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        maroon = (r - g > 25) & (r - b > 8) & (r < 140) & (g < 80)
        # Zůstane krémový obrys, tmavě vínové čáry a jasné plochy (stránky knihy, hvězdičky); tmavá záře zmizí
        wall = cream_like(a, bg, cream0, True) | maroon | (a.max(axis=-1) > 190)
        # Bariéra o dva pixely širší: uzavře šev mezi krémovým obrysem a čárou, tenké čáry mezi stránkami i úhlopříčné mezery
        wall = np.asarray(Image.fromarray((wall * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
        open_img = Image.fromarray((((~wall & box) | outside) * 255).astype(np.uint8)).copy()
        ImageDraw.floodfill(open_img, (3, 3), 128)
        glow = (np.asarray(open_img) == 128) & box
        outside = outside | glow
    if name in STICKER:
        # Samolepka = souvislá oblast se středem obrázku, kam se výplň od okraje nedostane přes skoro krémový okraj
        # (o dva pixely širší, ať šev neprosákne); co zbyde vně ní (jiskry a jejich záře), je průhledné, jen pozadí do čtyř
        # pixelů od ní ne (měkký přechod okraje zůstane jako u ostatních ikon)
        wall = np.asarray(Image.fromarray((cream_like(a, bg, cream0, True) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
        open_img = Image.fromarray(((~wall | outside) * 255).astype(np.uint8)).copy()
        ImageDraw.floodfill(open_img, (3, 3), 128)
        inner = Image.fromarray(((np.asarray(open_img) != 128) * 255).astype(np.uint8)).copy()
        ImageDraw.floodfill(inner, (W // 2, H // 2), 128)
        sticker = np.asarray(inner) == 128
        close = np.asarray(Image.fromarray((sticker * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
        glow = ~sticker & (~close | ~outside)
        outside = outside | glow
    out_img = Image.fromarray((outside * 255).astype(np.uint8))
    ring = np.asarray(out_img.filter(ImageFilter.MaxFilter(7))) > 0
    band = (np.asarray(out_img.filter(ImageFilter.MaxFilter(21))) > 0) & ~ring
    cream = np.median(a[band], axis=0)
    span = np.sqrt(((cream - bg) ** 2).sum())
    edge = np.clip((dist - 14.0) / (span * 0.92 - 14.0), 0, 1)
    alpha = np.ones((H, W), np.float32)
    alpha[ring] = edge[ring]
    alpha[glow] = 0
    rgb = a.copy()
    m = ring & (alpha > 0.02)
    rgb[m] = np.clip((a[m] - (1 - alpha[m])[:, None] * bg) / alpha[m][:, None], 0, 255)
    rgb[ring & (alpha <= 0.02)] = cream
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), 'RGBA')
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()) if crop else im

# Předměty do souboje s bossem týdne (docs/BOSS-PREDMETY.md): samolepky s krémovým okrajem
STICKER |= {'boss-zmrazeni', 'boss-napoveda', 'boss-dvojity-uder', 'boss-srdce', 'boss-vybava', 'boss-pokus'}

# Zavřená Zlatá truhla: teplá záře kolem truhly má skoro barvu krémového okraje, takže by v ikoně zůstala jako šedý lem.
# Předmět se proto vymezí tmavě vínovým obrysem kresby (výplň od okraje obrázku se přes něj nedostane) a k němu se přidá
# krémový okraj těsně vně; záře a jiskry kolem zmizí, okraj se jen lehce změkčí.
OUTLINE_CUT = {'zlata-truhla'}

def outline_cut(path):
    def fill_from(mask, seed):
        im = Image.fromarray((mask * 255).astype(np.uint8)).copy(); ImageDraw.floodfill(im, seed, 128); return np.asarray(im) == 128
    def grow(m, k): return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    H, W, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dark = (g < 60) & (r > 40) & (r - g > 25)
    outside = fill_from(~grow(dark, 5), (3, 3))
    subject = fill_from(~outside, (W // 2, H // 2))
    cream = (r > 235) & (g > 200) & (b > 130) & (b < 215)
    subject = subject | (grow(subject, 41) & cream)
    subject = ~fill_from(~subject, (3, 3))
    alpha = Image.fromarray((subject * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.5))
    im = Image.fromarray(np.dstack([a, np.asarray(alpha)]).round().astype(np.uint8), 'RGBA')
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())

def icon(path, name=''):
    # Vyříznutá ikona ve čtverci SIZE×SIZE (sova v pózách 320×320, zobrazuje se velká); používá i scripts/building-art.py
    im = outline_cut(path) if name in OUTLINE_CUT else cut(path, name)
    size = 320 if name.startswith('sova-') else SIZE
    inner = size - 8
    scale = inner / max(im.size)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im)
    return canvas

def main(wanted):
    for path in sorted(glob.glob(os.path.join(root, 'branding', 'ikony', '*.png'))):
        name = os.path.splitext(os.path.basename(path))[0]
        if (wanted and name not in wanted) or name.startswith('avatar-'): continue  # avatary: scripts/avatar-icons.py
        canvas = icon(path, name)
        out = os.path.join(root, 'icons', 'topics', name + '.webp')
        canvas.save(out, 'WEBP', quality=90, method=6)
        print(name, os.path.getsize(out), 'B')

if __name__ == '__main__':
    main(sys.argv[1:])
