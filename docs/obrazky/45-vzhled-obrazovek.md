## 45. Hnízdo – vzhled obrazovek: textury a ozdoby (č. 982–986)

**Stav: dodáno, zapojeno.** Panely, dlaždice potřeb a tlačítka kolem malované scény Hnízda, Sovího lesa a Tržnice (`src/input.css`, třídy `.hn-*`, návrh v `docs/SOVICKA.md`, oddíl 14). Vznikly v Seedream 5.5 (ElevenLabs), čtverce 1024 × 1024 v rozlišení 1K; textury neprůhledné, ozdoby s průhledným pozadím (parametr generátoru `background: transparent`). U č. 983–934 byl přiložený obrázek `icons/hnizdo/hnizdo-den.webp` (vzor stylu). `python3 scripts/hnizdo-art.py` z textur udělá bezešvé dlaždice (posun o polovinu a prolnutí švů) 512 px (mech 256 px) a ozdoby ořízne na obsah (delší strana 192 px); všechno dohromady asi 45 kB. Uložit do `branding/hnizdo/`.

### 982. `textura-pergamen.png` – Pergamen (světlý režim)

Kam: Hnízdo, Soví les, Tržnice ve světlém režimu – podklad obrazovky, panely, dlaždice, čipy a řádky v oknech (vždy pod průsvitným světlým přechodem). Přiložit: nic

```text
Seamless tileable texture, flat top-down scan that fills the entire square frame edge to edge. Warm handmade parchment paper for a cozy storybook forest game: soft cream and pale honey tones (from #f5ecd7 to #ead9b8), very subtle painterly mottling, faint fine paper fibers and a few delicate soft-edged slightly lighter and slightly darker cloudy patches, gentle hand-painted brush texture like a digital painting from a Ghibli-style storybook. Very low contrast, evenly lit, no vignette, no dark corners, no edges, no border, no frame, no folds, no tears, no stains, no burnt edges, no text, no letters, no symbols, no objects. The left and right edges and the top and bottom edges continue seamlessly, so the texture can be repeated as wallpaper without visible seams. Square 1:1.
```

### 983. `textura-drevo.png` – Tmavé dřevo (tmavý režim, cedulky na scéně)

Kam: tmavý režim – podklad obrazovky, panely a dlaždice (pod tmavým přechodem); v obou režimech dřevěné cedulky na scéně (Soví les, Víc, Hnízdo, stránky voliéry). Přiložit: `icons/hnizdo/hnizdo-den.webp` (vzor stylu)

```text
Use the attached painting only as a reference for the painterly brushwork and the warm bark colors; do not copy its composition: no tree hollow, no leaves, no sky, no moss. Seamless tileable texture, flat front view without perspective, filling the entire square frame edge to edge: smooth dark oak wood with long, gently wavy horizontal wood grain, rich deep walnut and chocolate brown tones (from #3b2a1b to #261a10) with subtle warmer amber-brown highlights along the grain lines, soft hand-painted brush strokes like a cozy storybook forest illustration. Even soft lighting, low contrast, no strongly visible knots, no plank seams, no nails, no cracks, no vignette, no dark corners, no border, no frame, no text, no symbols, no objects. The grain runs horizontally and continues seamlessly across the left and right edges and the top and bottom edges, so it can be repeated as wallpaper without visible seams. Square 1:1.
```

### 984. `textura-mech.png` – Mech (hotová potřeba, plný ukazatel)

Kam: dlaždice hotové potřeby (pod světlým nebo tmavým mechovým přechodem) a výplň ukazatele potřeby, když je jí dost (mechová lišta). Přiložit: `icons/hnizdo/hnizdo-den.webp` (vzor stylu)

```text
Use the attached painting only as a reference for the painterly brushwork and the moss colors; do not copy its composition: no tree, no hollow, no leaves, no sky, no feathers. Seamless tileable texture, top-down view filling the entire square frame edge to edge: a soft lush cushion of forest moss, hand-painted in a cozy storybook style with many tiny painterly moss tufts and fronds in fresh moss greens (#6f9a3a, #8fb84e, #4f7a2a), soft warm yellow-green highlights and gentle darker green shadows between the tufts. Even soft lighting, medium-low contrast, uniform density everywhere. No flowers, no leaves, no twigs, no stones, no feathers, no vignette, no dark corners, no border, no frame, no text, no objects. All four edges continue seamlessly, so it can be repeated as wallpaper without visible seams. Square 1:1.
```

### 985. `ozdoba-vetvicka.png` – Dubová větvička se žaludem

Kam: nadpis „Co dnes potřebuje“ v Hnízdě (malá ozdoba před textem). Přiložit: `icons/hnizdo/hnizdo-den.webp` (vzor stylu). Pozadí průhledné.

```text
A single small decorative oak sprig for a game interface: a short slender brown twig lying horizontally, with three fresh green lobed oak leaves (the same leaf shape and painting style as the oak leaves in the attached painting) and one small acorn with its cap, hand-painted in exactly the painterly storybook style of the attached image: soft brush strokes, warm rim light, gentle shading, fresh moss and leaf greens with a touch of warm yellow-green. Centered, isolated on a fully transparent background, no shadow, no ground, no frame, no text, nothing else in the image. The sprig spans about 80 % of the frame width and is clearly readable when shown very small. Square 1:1.
```

### 986. `ozdoba-list.png` – Dubový lístek

Kam: roh široké dlaždice hotové potřeby (vejce má jedinou potřebu, Teplo). Přiložit: `icons/hnizdo/hnizdo-den.webp` (vzor stylu). Pozadí průhledné.

```text
A single fresh green oak leaf for a game interface badge: one lobed oak leaf (the same leaf shape and painting style as the oak leaves in the attached painting) with a short stem, slightly tilted, hand-painted in exactly the painterly storybook style of the attached image: soft brush strokes, a visible central vein, gentle shading, bright fresh moss green (#7fb342) with a warm yellow-green rim light. Centered, isolated on a fully transparent background, no shadow, no frame, no text, nothing else in the image. The leaf fills about 80 % of the frame and stays clearly readable when shown very small. Square 1:1.
```
