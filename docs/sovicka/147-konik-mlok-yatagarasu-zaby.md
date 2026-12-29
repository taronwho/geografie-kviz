## 147. Mořský koník, mlok skvrnitý, pět žab a legendární Yatagarasu: nový domov Sluneční svatyně, Sluneční vejce a vzor Kintsugi (27. 12. 2026)

Osm nových druhů v Hnízdě (celkem 105 druhů: 36 běžných, 41 vzácných a 28 super vzácných včetně 14 legendárních):

| Tvor | Vzácnost | Vejce | Domov | Schopnost dospělého |
|---|---|---|---|---|
| `konik` Mořský koník (*Hippocampus guttulatus*) | vzácný | přírodní (`G`, `XS`) | Písečná pláž (`laguna`) | krevetková kulička a 2 peříčka |
| `mlok` Mlok skvrnitý (*Salamandra salamandra*) | vzácný | přírodní (`G`, `XS`) | Lesní jezírko (`jezirko`) | žížalky a 2 peříčka |
| `strasna` Pralesnička strašná (*Phyllobates terribilis*) | vzácná | přírodní (`G`, `XS`) | Deštný prales (`prales`) | miska s brouky a 2 peříčka |
| `dvoubarva` Pralesnička dvoubarevná (*Phyllobates bicolor*) | vzácná | přírodní (`G`, `XS`) | Deštný prales (`prales`) | miska s brouky a 2 peříčka |
| `barvirska` Pralesnička barvířská (*Dendrobates tinctorius*) | vzácná | přírodní (`G`, `XS`) | Deštný prales (`prales`) | miska s brouky a zrcátko |
| `trojbarva` Pralesnička trojbarvá (*Epipedobates tricolor*) | vzácná | přírodní (`G`, `XS`) | Deštný prales (`prales`) | miska s brouky a 2 peříčka |
| `rohatka` Rohatka Boieova (*Proceratophrys boiei*) | vzácná | přírodní (`G`, `XS`) | Deštný prales (`prales`) | žížalky a 2 peříčka |
| `yatagarasu` Yatagarasu | legendární (`super`) | Sluneční vejce (`slunecni`) | Sluneční svatyně (`svatyne`), péče Pozdravit ranní slunce | datle a 3 peříčka |

**Biologický vývoj:** všech pět žab se líhne jako pulec (F1 bez nohou, F2 pulec se zadními nožičkami, F3 žabka s ocáskem, F4 dospívající žabka, F5 dospělá). Mlok skvrnitý prochází vývojem od vodní larvy s vnějšími keříčkovými žábrami (F1–F2) po suchozemského mloka. Mořský koník, mlok i všech pět žab jsou bezkřídlí (`wings: false`) a mají přírodní vejce ve skupině `G` (celkem 77 druhů v Atlasu vajec).

**Legendární Yatagarasu:**
- **Sluneční vejce** (`slunecni`): patří mezi 13 legendárních vajec (celková šance `LEGEND_CHANCE = 0,06` zůstává beze změny, každé legendární vejce má tedy asi 0,46 % ze super vajec). Popis ani vzhled vejce neprozrazují, kdo se vylíhne.
- **Vlastní vzor Kintsugi** (`kintsugi`, `tier: 'vzor'`): černé peří se zlatými kintsugi spoji a slunečním znakem na hrudi.
- **Nový speciální domov Sluneční svatyně** (`svatyne`, 29. domov v `DOMOV_IDS`): japonská svatyně s bránou torii a javorovými lístky (den, soumrak, noc + přední lem hnízda).

**Karetní duel** (oddíl 85): všech 8 tvorů má vlastní kartu (celkem 105 druhů):
- `konik` (3 lucerny, 2/4, Pancíř, Vědění: dobereš 1 kartu),
- `mlok` (3 lucerny, 2/5, Otrávená kůže / Trny 1),
- `strasna` (4 lucerny, 2/3, Jed, Výpad),
- `dvoubarva` (3 lucerny, 1/2, do 29. 12. 2026 1/3, Jed, Vědění: +1 výdrž),
- `barvirska` (4 lucerny, 2/5, Hlídka, Trny 1),
- `trojbarva` (2 lucerny, 2/3, Rychlý, Lovec bezobratlých),
- `rohatka` (5 luceren, 4/5, Výpad, Lovec bezobratlých),
- `yatagarasu` (5 luceren, 4/5, Přelet, po zahrání +1 útok ostatním tvým tvorům).
- Simulace 60 000 her (`node scripts/duel-sim.js 60000`, 28. 12. 2026): všech osm nových karet je v rozmezí 47 až 53 % (`trojbarva` 48,8 %, `barvirska` 49,1 %, `mlok` 49,7 %, `strasna` 51,5 %, `konik` 51,6 %, `yatagarasu` 51,7 %, `rohatka` 52,0 %, `dvoubarva` 53,0 %). Mimo rozmezí je jen starší ptakopysk (53,5 %), pravidla se neměnila.

**Opravy po nasazení (28. 12. 2026):**
- **Texty:** mlok neklade vajíčka, samice nosí larvy v sobě a klade je do potůčku (zajímavost i přírodní vejce v Atlasu). Pulce pralesniček odnáší sameček, jed pralesničky strašné je nejspíš z drobných broučků, epibatidin u trojbarvé je vzor pro léky proti bolesti. Popisy barev jsou bez slova tělo.
- **Jména:** tvorové s ženským jménem druhu dostávají jen ženská jména (Žlutěnka, Citronka, Proužka), Yatagarasu Úsvit, Paprsek a Javorek (`nest-jmeno.js`).
- **Duel, malá karta:** dlouhé jméno (Pralesnička dvoubarevná) stojí ve dvou řádcích, nejdelší slovo smí až na bod od kraje proužku a písmo neklesne pod 8 bodů (`nameFit` v `duel-mrizka-ui.js`, blok `.dv-two` v `src/input.css`).
- **Duel, detail karty:** vychovaný tvor s nejdelším vysvětlením se vejde i na 390×780 (`.du-detail-full` v `src/input.css`).
- **Obrázky:** oči, barvy, nohy a křídla Yatagarasu a mezery mezi nohama, podrobně v `docs/obrazky/125-konik-mlok-yatagarasu-zaby.md`.

**Server** (schéma 121, `supabase/aktualizace-120-na-121.sql`): aktualizovaný katalog `nest_admin_catalog()` pro všech 105 druhů, 77 přírodních vajec, 75 tvarů vajec a 29 domovů včetně `svatyne`.

Obrázky, prompty, ceny a kontrola: `docs/obrazky/125-konik-mlok-yatagarasu-zaby.md`.
