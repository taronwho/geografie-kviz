## 154. Vlastní mapa ve výsledku otázky (28. 12. 2026)

Hra půjde do Google Play a má vydělávat. Dlaždice ze serveru OpenStreetMap pro takové užití nejsou, proto záložku **Mapa** ve výsledku
otázky kreslí hra sama z vlastních dat. Nic nestojí, nepotřebuje cizí server a popisky jsou česky (dlaždice měly místní písma).

### Co hráč vidí

- Pevnina, moře s mělčinou u břehu, jezera, řeky, ledovce a hranice států. Stát, ve kterém místo leží, je zlatý. Od přiblížení 6
  přibudou hranice krajů a provincií a hustší síť měst, od 7 hory s trojúhelníkem.
- Popisky: státy, oceány a moře, hlavní města (kroužek), města (tečka), řeky podél toku, jezera, pohoří, ostrovy a kraje Česka. Nejmenší
  písmo je 11 px. Popisky se nepřekrývají navzájem, s připínáčkem ani s tlačítky a nejsou uříznuté okrajem. Stát místa má popisek vždy.
- Přiblížení 2 až 8, výchozí 5 (dřív 2 až 12; dál už podklad nic nového neukáže). Tlačítko na kraji rozsahu zešedne a nejde stisknout.
- Dole „Mapa: Natural Earth“ a odkaz **Otevřít mapu**, který otevře stejné místo na webu openstreetmap.org.
- Popis pro čtečky: „Mapa s polohou: Česko“, v moři „Mapa s polohou, nejblíž je Kiribati“.
- Snímek **Z družice** (NASA GIBS) se nezměnil.

### Data

| Soubor | Obsah | Velikost |
|---|---|---|
| `data/mapa-vysledku.json` | přehled světa pro přiblížení 2 až 5 | 256 kB (po kompresi asi 165 kB) |
| `data/mapa-vysledku/<z>-<x>-<y>.json` | 184 dílků podrobností pro přiblížení 6 až 8 | 3,6 MB, největší 58 kB |

- Zdroje: [Natural Earth](https://www.naturalearthdata.com) 5.1.2 (volné dílo; přehled z měřítka 1 : 50 mil., dílky 1 : 10 mil.) a data
  hry z Wikidat (CC0): jména, česká města, další města, hory a pohoří ze `zemepis.json`. Z OpenStreetMap ani z `data/mapa-tvary.json`
  (ODbL a CC BY) tu není nic.
- Sestavení: `BUILD_CACHE=/cesta/k/mezipameti npm run build:mapa-vysledku` (`scripts/build-mapa-vysledku.mjs` a `scripts/lib/mapa-vysledku-*.mjs`).
  Bez mezipaměti stáhne asi 120 MB z GitHubu Natural Earth. Stejný vstup dá stejné soubory.
- Souřadnice jsou celá čísla ve světě Mercatora (přehled 2^14, dílky 2^17 jednotek na svět, obrysy pro jména 2^12), zapsané jako rozdíly
  v base64url (`decodeNumbers` v `quiz-core.js`). Dílek je čtverec přiblížení 3 až 6: hustá místa se dělí, dokud se dílek nevejde do 58 kB.
  Kde dílek není, je jen moře.
- Klíče přehledu a dílků: `s` státy, `i` ostrůvky, `b` hranice, `d` sporné hranice (čárkovaně), `k` kraje, `l` jezera, `g` ledovce,
  `f` šelfové ledovce, `r` řeky, `c` města, `h` hory, `a` obrysy pro jména (o oceán, m moře, h pohoří, r krajina, i ostrov, j jezero,
  k kraj), jen v přehledu `states` jména států, `m` státečky (střed a poloměr) a `tiles` soupis dílků.
- Sousední státy sdílejí stejnou čáru (`simplifyShared`), proto mezi nimi po zjednodušení nejsou mezery. Hrana na 180. poledníku je
  vysunutá za okraj, ať na Čukotce, na Fidži a v Antarktidě není vidět šev.

### Česká jména

Natural Earth česká jména nemá (pole `NAME_CS` v datech 5.1.2 není). Jméno se bere v tomto pořadí: hra (`countries.json`, `zemepis.json`,
`hadej-kde.json` podle QID), slovníky v `scripts/lib/mapa-vysledku-jmena.mjs`, přepis do češtiny (`mapa-vysledku-prepis.mjs`: ruština
a ukrajinština z azbuky, čínština z pinyinu, japonština, arabština, perština, jazyky Indie), jinak místní název v latince. Co by nešlo
napsat latinkou, na mapě není. Státy se jmenují přesně jako ve hře. Hlavní města jsou ta ze hry, Východní Jeruzalém popisek nemá
(na jeho místě je Jeruzalém). Krym je u Ukrajiny (jako Simferopol, Jalta a Kerč ve hře) s čárkovanou hranicí.

### Kód

- `mapa-vysledku.js` (`MudrlantMapaVysledku`): projekce, rozbalení dat, výběr dílků, stát místa (`stateAt`), rozmístění popisků
  (`layoutLabels`), bez DOM.
- `mapa-vysledku-ui.js` (`MudrlantMapaVysledkuUi`): barvy světlého a tmavého režimu, HTML záložky (`pane`), kreslení na plátno, načítání
  (`create({ loadOverview, loadTile }).render(prvek, { lat, lon, zoom, prefer })`). V paměti zůstane posledních 24 dílků. Při změně
  velikosti nebo režimu se mapa překreslí.
- `app.js`: `renderMap` a `changeMapZoom`. `prefer` = Česko u místa, které je podle hry v Česku: Sněžka na hranici tak neskončí v Polsku.
- Rychlost po stažení dat (DPR 3, v kontejneru bez grafické karty, včetně dokreslení plátna): první otevření asi 60 až 80 ms, protože se
  rozbaluje přehled, další překreslení 4 až 25 ms, celý svět v přiblížení 2 do 66 ms. Měří to `tests/e2e-mapa-vysledku.test.js`. Proto se části
  obrysů mimo výřez vynechávají (`trace`) a jméno se hledá jen v obdélníku své oblasti.
- Přehled je v precache service workeru. Dílky se ukládají za běhu jako ostatní data. Bez připojení se zblízka ukáže zvětšený přehled.
- Z CSP, `soukromi.html` a `licence.html` zmizel server dlaždic.

### Známé meze

- Asi 200 menších ostrovů a krajin bez českého jména nemá popisek.
- Zámořské části států (Martinik, Réunion, Bonaire, Azory a další, tabulka `PARTS` v `mapa-vysledku.js`) mají svoje jméno, když je z jejich státu ve výřezu vidět jen ta část. Zvýrazněný stát s připínáčkem nese dál jméno státu.
- Zblízka je pobřeží hranaté (podklad je v měřítku 1 : 10 mil.), nejvíc v Antarktidě.

### Testy

`tests/mapa-vysledku.test.js` (projekce, 180. poledník, výběr dílků, velikosti, stát místa, jména, překryvy popisků na vzorku míst ze hry)
a `tests/e2e-mapa-vysledku.test.js` (záložka v prohlížeči, přiblížení, bez připojení, režimy, rychlost).

### Velké město u připínáčku (28. 12. 2026)

U zemětřesení v S’-čchuanu chybělo město Čcheng-tu, protože jeho místo zabralo jméno Čína. Ve státě, který zabírá aspoň třetinu výřezu, má
proto nejznámější město do 50 px od připínáčku přednost před jménem státu, které se vejde i jinam. Připínáček má místo jednoho obdélníku
hlavu a užší špičku, vedle špičky se vejde tečka města. Velké město, jehož tečku připínáček zakryje (Brno u Kounic v přiblížení 6), má jméno
hned vedle připínáčku na straně, kde město leží. Test: `tests/mapa-vysledku.test.js`.
