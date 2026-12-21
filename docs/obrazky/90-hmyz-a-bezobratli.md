## 90. Hnízdo – 8 bezobratlých tvorů a jejich věrná vajíčka přes Gemini (č. 2634–2845)

**Stav: vytvořeno, zapojeno (21. 12. 2026, schéma 93).** Osm super vzácných bezobratlých tvorů se skutečně věrnými tvary vajíček (všechna hladce oblá bez přesahů) a věrnou proměnou přes 5 fází:

- **Vážka obecná** (`vazka`, *Anax imperator*, `wings: true`) — *Vážčí vajíčko* (`vejce-vazci`, doutníkovitý jantarovo-krémový elipsoid)
- **Světluška větší** (`svetluska`, *Lampyris noctiluca*, `wings: false`) — *Světélkující vejce* (`vejce-svetelkujici`, kulaté s jemným vnitřním nazelenalým jasem)
- **Sklípkan barevný** (`tarantule`, *Caribena versicolor*, `wings: false`) — *Pavoučí kokon* (`vejce-kokon`, kulatý hladký hedvábný kokon)
- **Roháč obecný** (`rohac`, *Lucanus cervus*, `wings: false`) — *Dubové vajíčko* (`vejce-dubove`, baculatý slonovinový elipsoid)
- **Hlemýžď zahradní** (`snek`, *Helix pomatia*, `wings: false`) — *Šnečí vajíčko* (`vejce-sneci`, kulatá poloprůsvitná perlička)
- **Ruměnice pospolná** (`rumenice`, *Pyrrhocoris apterus*, `wings: false`) — *Ruměnicové vajíčko* (`vejce-rumenicove`, souměrný krémově narůžovělý elipsoid)
- **Tesařík alpský** (`tesarik`, *Rosalia alpina*, `wings: false`) — *Bukové vajíčko* (`vejce-bukove`, štíhlý vřetenovitý krémový elipsoid)
- **Goliáš obrovský** (`golias`, *Goliathus goliatus*, `wings: false`) — *Goliášovo vejce* (`vejce-goliasovo`, pevný baculatý krémově žlutý elipsoid)

### Model, dávky a cena

Vše generováno modelem **`gemini-3.1-flash-lite-image`** (1:1, 1K; Batch API ≈ 0,39 Kč/obrázek, standardní oprava ≈ 0,80 Kč/obrázek):

- **Batch #1 (`batches/dvienj6xf6ceyxh3lbcby4ujk5y56cb7g9op`, 16 obr., ≈ 6,24 Kč):** 8 dospělých (`hnizdo-*-5.png`) + 8 věrných vajíček (`vejce-*.png`), 16/16 úspěšných.
- **Jednotlivé opravy (5 obr., ≈ 4,00 Kč):**
  - `hnizdo-rumenice-5.png`: přegenerována jako protáhlá ploštice s typickým černo-červeným vzorem (první verze byla moc podobná berušce).
  - `hnizdo-snek-5.png`: odstraněny oči navíc na obličeji (ponechány jen 2 oči na vrcholcích horních tykadel).
  - `hnizdo-snek-1.png`: odstraněny 2 oči navíc na obličeji (ponechány jen 2 oči na vrcholcích horních tykadel).
  - `hnizdo-tarantule-5.png`: přegenerována jako barevný sklípkan (*Caribena versicolor*).
  - `hnizdo-svetluska-3-smutne.png`: dogenerován jediný chybějící snímek z Batch A.
- **Batch #2 (`batches/wmvwig88o0jb0ryh82vtvwo106pfjo1zg4l1`, 32 obr., ≈ 12,48 Kč):** fáze 1–4 všech 8 tvorů s věrným vývojem (nymfy, larvy, kukly, mladí jedinci), 32/32 úspěšných.
- **Batch #3 (`batches/rg8e3z84ih6zzvskk7x30ge5sxofgf80sqxd`, 84 obr., ≈ 32,76 Kč):** výrazy očí (`zavrene`, `stastne`, `smutne`, `velke`) pro `vazka`, `svetluska`, `tarantule`, `rohac` + křídla vážky F2–F5 (83/84 úspěšných; 1 chybějící dogenerován).
- **Batch #4 (`batches/ktlwmyo0t5ftroj3ckgkpdze2na8zq49536y`, 80 obr., ≈ 31,20 Kč):** výrazy očí pro `snek`, `rumenice`, `tesarik`, `golias`, 80/80 úspěšných.
- **Celková cena:** **216 obrázků**, cca **86,68 Kč** (přibližně 3,77 USD při kurzu 23 Kč/USD).

### Zásady promptů

- **Styl:** samolepka se silným tmavě vínovým obrysem (`#3b2322`), jemným stínováním, tenkým krémovým okrajem a plochým tmavě šedým pozadím (`#2d3034`), bez podlahy, stínu, textu a rekvizit.
- **Vajíčka:** skutečné biologické tvary (ne slepičí vejce!), zcela oblý obrys bez přesahů.
- **Výrazy očí:** částečné vrstvy měnící pouze všechna viditelná oka (i vzdálené), víčka jako jemný oblouček na přirozené barvě kůže/krunýře bez plochého disku a bez neonových linek; u šneka výhradně 2 oči na tykadlech.
- **Křídla:** v základním obrázku složená u těla, animace roztažení jen v `-kridla` (`vazka` F2–F5).

### Přebarvení

Barevné varianty dělá výhradně `scripts/hnizdo-barvy.py` podle pravidel v `SPECIES` (bez `mesicni`, jako u ostatních super tvorů).
