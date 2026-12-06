## 64. Hnízdo – Luxusní karty, materiály a rub (č. 2006–2017)

**Stav: vygenerováno a zapojeno (6. 12. 2026).** Podklady deseti stylů nejvyšší vzácnosti **Luxusní** (`nest-card-luxus.js`, `docs/SOVICKA.md` oddíl 24) a její rub. **Záměrně jiná sada promptů než zbytek dokumentu**: žádný kreslený styl, žádná příloha `branding/sova-original.jpg`, žádné postavy ani ornamenty. Jsou to klidné fotografie povrchu materiálu (makro produktové fotografie), přes které plátno kreslí tvora, vlasový rám, kovové jméno a panely. Ostatní nové styly 46–75 z téhož dne se kreslí jen kódem a obrázky nemají.

Vznikly v Seedream 5.5 (ElevenLabs) ve flow **„Mudrlant – Luxusní karty“ `hMLGFWm65AZ41x6Xm9vq`**, **čtyři materiály na list 2 × 2** (vlastní rozměr 2000 × 2800, 2K, neprůhledné pozadí, jedna varianta, bez příloh). Celkem **3 generace po 196 kreditech = 588 kreditů**, žádná se neopakovala ani neopravovala. Stav účtu před: 117 962 použitých kreditů z 121 359.

Zdrojové listy jsou uložené jako `branding/karty/luxus-list-{a,b,c}.jpg` (2000 × 2800, JPEG q88). Převod: mezery listů leží na x ≈ 992–1008 a y ≈ 1394–1411; z každé čtvrtiny se vzal výřez s okrajem 30 px od kraje listu a od mezer, uprostřed oříznutý na poměr karty 5 : 7, a uložil se jako WebP q80 ve velikosti 720 × 1008 (karta ho roztáhne na 1080 × 1512; materiál je jemný a klidný, větší rozlišení nebylo potřeba). Rub je 480 × 672 jako ostatní ruby (oddíl 61), WebP q95 (při q80 měl černý lak jen 8 kB a ztrácel vločky). Podklady se načtou líně, nejsou v předem ukládaném seznamu `sw.js`. Do načtení kreslí plátno přechod v barvách materiálu.

| č. | soubor | materiál | list |
| --- | --- | --- | --- |
| 2006 | `icons/karty/luxus-chrom.webp` (12 kB) | Černý chrom | A vlevo nahoře |
| 2007 | `icons/karty/luxus-zlato.webp` (43 kB) | Zlato | A vpravo nahoře |
| 2008 | `icons/karty/luxus-stribro.webp` (28 kB) | Stříbro | A vlevo dole |
| 2009 | `icons/karty/luxus-platina.webp` (165 kB) | Platina | A vpravo dole |
| 2010 | `icons/karty/luxus-obsidian.webp` (41 kB) | Obsidián | B vlevo nahoře |
| 2011 | `icons/karty/luxus-perlet.webp` (27 kB) | Perleť | B vpravo nahoře |
| 2012 | `icons/karty/luxus-ruzovezlato.webp` (62 kB) | Růžové zlato | B vlevo dole |
| 2013 | `icons/karty/luxus-karbon.webp` (62 kB) | Karbon | B vpravo dole |
| 2014 | `icons/karty/luxus-mramor.webp` (25 kB) | Mramor se zlatem | C vlevo nahoře |
| 2015 | `icons/karty/luxus-titan.webp` (79 kB) | Titan | C vpravo nahoře |
| 2016 | `icons/textury/karta-rub-luxus.webp` (27 kB) | Rub Luxusní: černý klavírní lak se zlatými vločkami | C vlevo dole |
| 2017 | (nepoužito) | Slonovinová kůže, rezerva pro případný další materiál | C vpravo dole |

Platina má velký soubor kvůli jemné pískované struktuře; je pod limitem testů 350 kB a načítá se jen s kartou.

Každý list níže obsahuje celý prompt tak, jak šel do uzlu. Společný úvod je na všech třech listech stejný, liší se jen popisy čtyř čtvrtin.

### List A (č. 2006–2009)

Uzel `pk0Wjtxk1rssjHnylNpq`, generace `XF5s9VVjtpBUQeSSMGCf`, 196 kreditů. Bez příloh. Vlastní rozměr 2000 × 2800, 2K, neprůhledné pozadí.

```text
Sheet of four separate luxury material surface photographs arranged in a strict 2 × 2 grid of four equal portrait rectangles (top left, top right, bottom left, bottom right), each rectangle filled completely edge to edge with one material, flat straight-on view, no perspective, separated by thin straight pure black gaps. Each rectangle is a calm, minimalist, premium surface meant as the background of an elegant collectible card: even soft studio lighting with one gentle diagonal highlight, very fine realistic detail, large calm areas, nothing lying on the surface. No objects, no ornaments, no frames, no figures, no animals, no people, no characters, no text, no letters, no numbers, no logos, no watermark. Photorealistic macro material photography, high-end product design, restrained and elegant. Top left: polished black chrome metal, deep mirror-like black with soft smoky graphite reflections and one smooth silvery highlight band, a slight gradient from near-black to dark graphite. Top right: solid brushed yellow gold, very fine straight horizontal brushing lines, warm rich 18-carat gold with a soft bright highlight and deeper amber-gold shading towards the edges. Bottom left: sterling silver with a very fine satin brushed finish, cool bright white-silver with soft grey shading and a gentle diagonal reflection. Bottom right: matte satin platinum, cool pale grey-white metal with a fine soft bead-blasted texture, very subtle and even, with a faint cool blue-grey tint. Portrait image, 2000 × 2800 px.
```

### List B (č. 2010–2013)

Uzel `q8EQAY9QHJ1i3uaAiyrk`, generace `XMy6RvacfJETPP1NIu1e`, 196 kreditů. Nastavení jako list A.

```text
Sheet of four separate luxury material surface photographs arranged in a strict 2 × 2 grid of four equal portrait rectangles (top left, top right, bottom left, bottom right), each rectangle filled completely edge to edge with one material, flat straight-on view, no perspective, separated by thin straight pure black gaps. Each rectangle is a calm, minimalist, premium surface meant as the background of an elegant collectible card: even soft studio lighting with one gentle diagonal highlight, very fine realistic detail, large calm areas, nothing lying on the surface. No objects, no ornaments, no frames, no figures, no animals, no people, no characters, no text, no letters, no numbers, no logos, no watermark. Photorealistic macro material photography, high-end product design, restrained and elegant. Top left: polished black volcanic obsidian glass, deep glossy black with a few subtle smooth curved conchoidal reflections and a faint dark green-grey sheen. Top right: mother-of-pearl nacre surface, soft luminous cream white with gentle shifting iridescent pink, mint and pale blue tones in fine wavy natural layers, delicate and calm. Bottom left: brushed rose gold metal, warm pink-copper gold with very fine straight vertical brushing lines and a soft blush highlight. Bottom right: glossy carbon fiber twill weave under clear lacquer, dark charcoal black, a small fine regular diagonal woven pattern with subtle silver-grey highlights. Portrait image, 2000 × 2800 px.
```

### List C (č. 2014–2017)

Uzel `cnc2FdYgEl71l4tuwvPS`, generace `neFaKVluNkSxyZfQihRQ`, 196 kreditů. Nastavení jako list A.

```text
Sheet of four separate luxury material surface photographs arranged in a strict 2 × 2 grid of four equal portrait rectangles (top left, top right, bottom left, bottom right), each rectangle filled completely edge to edge with one material, flat straight-on view, no perspective, separated by thin straight pure black gaps. Each rectangle is a calm, minimalist, premium surface meant as the background of an elegant collectible card: even soft studio lighting with one gentle diagonal highlight, very fine realistic detail, large calm areas, nothing lying on the surface. No objects, no ornaments, no frames, no figures, no animals, no people, no characters, no text, no letters, no numbers, no logos, no watermark. Photorealistic macro material photography, high-end product design, restrained and elegant. Top left: polished white Calacatta marble, mostly calm white with soft grey veining and a few thin elegant veins of real gold leaf running diagonally through it. Top right: brushed titanium, cool dark grey metal with fine straight brushing lines and a very subtle heat-tinted gradient of muted blue and bronze along one edge. Bottom left: deep black piano lacquer with a very fine sparse scattering of tiny gold flakes, mirror-smooth and calm. Bottom right: ivory white satin leather with a fine natural grain, soft and warm. Portrait image, 2000 × 2800 px.
```

Na kartě se materiál nikdy neukazuje sám: plátno přes něj kreslí vinětaci, dvojitý vlasový rám v barvě kovu (zlato, stříbro, růžové zlato, grafit, bronz), tvora, jméno kovovým přechodem a jemnou podložku textů. Světlé materiály (zlato, stříbro, platina, perleť, růžové zlato, mramor) mají tmavé písmo, tmavé (chrom, obsidián, karbon, titan) světlé písmo; drobný text má jemnou auru, aby zůstal čitelný přes odlesk.
