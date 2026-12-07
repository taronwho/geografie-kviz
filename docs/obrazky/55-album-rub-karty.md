## 55. Hnízdo – sběratelské album a rub karty (č. 1580–1581)

**Stav: vygenerováno, zapojeno (1. 12. 2026).** Přání hráče: karty jako ve skutečném sběratelském albu a hezčí odhalení karty (`docs/SOVICKA.md` oddíl 24, `nest-binder.js`, `nest-reveal.js`). Vygenerovaly se jen dvě věci, které CSS ani plátno hezky neudělají: kožené desky alba a ozdobný rub karty. List papíru je dřívější `textura-pergamen-svetly.webp` (tmavě jen CSS přechody), kapsy, lesk fólie, třpyt, paprsky, jiskry a déšť jisker jsou CSS.

Vznikly v Seedream 5.5 (ElevenLabs, flow `z9RwWAm8DBjyQtzr0wQv`, uzly pojmenované `<č.> <soubor>`), vždy jedna varianta, neprůhledné pozadí, rozlišení 1K. Celkem **2 generace = 146 kreditů** (2 × 73; stav účtu před a po: 97 474 → 97 620 z 121 359), žádná se neopakovala ani neopravovala.

Převod (Pillow): kůže zmenšená na 512 × 512 a navazující do všech stran (prolnutí se stejným obrázkem posunutým o půl, váha podle vzdálenosti od okraje), WebP kvalita 78 → `icons/textury/textura-kuze.webp` (3 kB, v CSS `background-size: 256px`). Rub ořezaný o bílé zaoblené rohy (18 a 25 px), zmenšený na 480 × 672 (5 : 7), WebP kvalita 78 → `icons/textury/karta-rub.webp` (77 kB). Logo Mudrlanta (`icons/logo.webp`) se do prázdného medailonu vkládá v CSS (`.hn-card-back-logo`), takže zůstane vždy aktuální. Oba soubory jsou v předběžném seznamu `sw.js` (bezešvé textury).

### 1580. `textura-kuze.webp` – kožené desky sběratelského alba

Kam: desky alba kolem listu (`.hn-binder-cover`), světle i tmavě. 1 : 1, 1K. Uzel `tndL918TIXWFUF4U2GOf`.

```text
Seamless tileable texture, top-down flat scan, no perspective, no lighting gradient, even illumination across the whole square: rich deep bottle-green bookbinding leather of an old collector's album cover, fine natural pebble grain, subtle tiny creases and pores, very slightly worn, soft matte sheen. No objects, no stitching, no border, no frame, no text, no logo, no vignette. The pattern must tile seamlessly on all four edges.
```

### 1581. `karta-rub.webp` – rub sběratelské karty

Kam: rub karty při odhalení (přílet, třes, záře) a kapsa stylu, který už žádný tvor nemá (`.hn-card-back`); v medailonu logo Mudrlanta. 1000 × 1400 px (vlastní rozměr), 1K. Uzel `jF2Hus58PF2lFC61swbN`.

```text
The back side of a premium collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Deep midnight indigo-violet background with a fine engraved guilloche pattern of thin concentric gold lines, a symmetric ornate gold filigree frame with small feathers and leaves along the border, delicate tiny stars, and in the exact center a large empty round medallion (plain dark velvet circle with a thin double gold ring), left completely empty for a logo to be placed later. Elegant, magical, cozy fantasy game quality, crisp details, perfectly symmetric left-right and top-bottom. No text, no letters, no numbers, no logo, no owl, no characters.
