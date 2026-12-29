## 178. Pět legendárních tvorů: Pták Ohnivák, čínský drak, Bennu, dodo a origami ptáček (29. 12. 2026, schéma 132)

Pět tvorů ze seznamu v oddílu 58 (celkem 120 druhů v `nest.js`). Všichni jsou `tier: 'super'` s legendárním vejcem. `LEGEND_CHANCE` ani ostatní šance se nemění, legendárních vajec je 20 a o 6 % se dělí rovným dílem.

| | Předloha | Vejce | Vzor | Domov |
| --- | --- | --- | --- | --- |
| Pták Ohnivák (`ohnivak`) | slovanská pohádka, u nás K. J. Erben | Filigránové (`filigranove`) | Chochlomská (`chochloma`) | Sad se zlatými jablky (`sad`, nový) |
| Čínský drak (`cinskydrak`) | čínské báje, kapr u Dračí brány | Seladonové (`celadonove`) | Brokátová (`brokatova`) | Vodopád v soutěsce (`vodopad`, nový) |
| Bennu (`bennu`) | báje starého Egypta | Fajánsové (`fajansove`) | Papyrusová (`papyrusova`) | Pouštní oáza (`oaza`) |
| Blboun nejapný, dodo (`dodo`) | skutečný vyhynulý pták z Mauricia | Ebenové (`ebenove`) | Sedmibarevná (`sedmibarevna`) | Ostrovní les (`mauricius`, nový) |
| Origami ptáček (`origami`) | vlastní nápad, japonské skládání papíru | Lakové (`lakove`) | Papír čijogami (`cijogami`) | Vynálezcova dílna (`dilna`) |

| | Jídlo a hračka | Talent | Půjčený hlas (`PUJCENE`) | Karta v duelu |
| --- | --- | --- | --- | --- |
| Ohnivák | malinová kulička, zvoneček | Zářivé pero (lampička a 3 peříčka) | páv | 5 luceren, 3/5, útočí i přes Hlídku, za správnou odpověď karta navíc |
| Čínský drak | rybička, klubíčko | Pán deště (koupel a 3 peříčka) | wyverna | 6 luceren, 4/6, na konci tahu vrátí jinému tvorovi 2 výdrže |
| Bennu | rybička, zrcátko | Načesaná chocholka (hřebínek a 3 peříčka) | plameňák | 6 luceren, 3/3, útočí i přes Hlídku, jednou se vrátí na pole |
| Dodo | datle, šiška | Sběrač plodů (oříšková kulička a 3 peříčka) | holub | 4 lucerny, 2/7, Hlídka, na hrdinu nesmí útočit |
| Origami | semínka, míček z peří | Šikovné sklady (peříčko na proutku a 3 peříčka) | stehlík | 4 lucerny, 3/3, útočí i přes Hlídku, první porážku přežije s 1 výdrží |

- **Odlišení:** Ohnivák nemá plameny (ty má fénix) a drží se zlatého peří a jablek. Čínský drak nemá křídla, roste z kapra a není azurový. Bennu je volavka se dvěma pery na hlavě, bez chrámů a uctívání.
- **Dodo** je skutečný druh, proto nemá `kind: 'pohadka'`, má vědecké jméno a v duelu patří mezi ptáky. Fakt říká, že je vyhynulý.
- **Křídla** (vrstvy `-kridla`) mají Ohnivák a Bennu.
- **Prozrazení:** jména a popisy vajec říkají jen materiál, popisy nových domovů tvora nejmenují. V Tajemné tůňce prozradí čínský drak jen vodní prostředí (`WATER_SP`).
- **Domovy:** Sad, Vodopád a Ostrovní les jsou 35. až 37. místo v `DOMOVY`. Každý má den, soumrak a noc, vlastní nepořádek a zážitek (Sesbírat jablka, Chytat vodní tříšť, Lehnout si pod palmu).
- **Zážitek s animací** v `nest-zazitek-ui.js` zatím nemají, péče domova ukazuje obrázek.
- **Duel** (`node scripts/duel-sim.js 60000`): Ohnivák 48,2 %, Bennu 48,7 %, čínský drak 50 %, origami ptáček 50,5 %, dodo 50,6 %. Bájní tvorové dohromady 49,9 %, ptáci 50,2 %, všechny druhy v rozmezí 47,3 až 52,9 %. Spolu s pěticí se doladily dvě karty: pralesnička dvoubarevná má výdrž 2 místo 3 (z 53,8 na 51,2 %) a vlha pestrá útok 3 místo 4 (z 53,4 na 49,7 %). Lochneska se vešla do rozmezí sama (52,2 %), její karta se neměnila.
- **Server** (schéma 132, `supabase/aktualizace-131-na-132.sql`): `nest_admin_catalog`, `nest_domov_of`, `nest_domov_ids`. Engine duelu (`duel.js`) se nemění.

### Zdroje

- Ohnivák: Afanasjevova pohádka o Ivanu careviči, ptáku Ohnivákovi a šedém vlku (Wikisource, Standard Ebooks), Encyclopedia.com (Firebird), popis Erbenovy pohádky na GoOut a záznam knihovny MZK.
- Čínský drak: World History Encyclopedia (The Dragon in Ancient China), hesla Longmen a Chinese dragon na Wikipedii, Gotheborg (kapr u Dračí brány), Confucius Institute for Scotland.
- Bennu: hesla Bennu a Bennu heron na Wikipedii, Global Egyptian Museum. Samostatný druh vyhynulé volavky je nejistý, popsaný je z části jediné kosti, proto fakt říká „nejspíš“.
- Dodo: Natural History Museum v Londýně, GBIF, heslo Dodo na Wikipedii. Poslední pozorování má víc dat (1662, 1680, 1681), fakt proto říká „kolem roku 1662“.
- Origami: Tokyo Metropolitan Library (kniha z roku 1797), Metropolitní muzeum v New Yorku, Cornell University Library a vládní web gov-online.go.jp (tisíc jeřábů).
- Sedm barev země v Chamarelu a pobřežní eben na Mauriciu: Atlas Obscura, Journal of Tropical Ecology.

Obrázky, prompty a kontrola: `docs/obrazky/137-pet-legendarnich.md`.
