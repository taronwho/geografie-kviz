## 137. Přání dne (27. 12. 2026, s obrázky od 28. 12. 2026)

Uživatel schválil Přání dne z oddílu 135.4 podle tohoto příkladu: „Pírko má dnes v bublině: Dnes bych si chtěla hrát s papírovým drakem. Pohrát si s ní potřebuješ tak jako tak. Když k tomu použiješ draka, přání je splněné, Pírko se zaraduje a ty dostaneš 2 peříčka.“

Není to totéž co „tři přání“ z oddílu 119. Tam si hráč vybírá tvory, které by chtěl od Mudrlanta (`nest-prani.js`). Tady si tvor přeje drobnost na dnešek (`nest-prani-dne.js`, všude s koncovkou Dne).

### Pravidla

- **Jedno přání za den na hráče.** Vysloví ho jeden vylíhnutý tvor doma (hnízdo, lípa, skála, krmítko, speciální domovy, Tajemné hnízdo). Mladí mají přednost před dospělými, zdraví mladí před nemocnými, a mezi sebou se střídají podle toho, kdo si přál nejdéle. Po dvou přáních od mladých promluví jednou i dospělý, takže i ten, kdo má doma pořád mládě, uslyší všechny. Vejce, tvor v lese, u babičky nebo ve skladu si nepřeje nic. Když hlídá babička sova, přání není.
- **Šest druhů přání:** určité jídlo, určitá hračka, procházka, pohádka před spaním, pomazlení a fotka. Jídlo a hračka se splní běžnou péčí, ostatní vlastní akcí a jsou zdarma.
- **Jen co jde splnit.** Jídlo a hračka jen ze zásoby, jen co druh smí, nikdy barevná kulička (řídí barvu) a jen když ta potřeba dnes ještě čeká. Holátko ještě nechodí ven. Nemocný si přeje jen pohádku nebo pomazlení. Dospělý už péči nepotřebuje, takže jen věci zdarma.
- **Nikdy proti výchově** (oddíl 135). Když péče už vede k útoku nebo k výdrži (jídlo) nebo k některé schopnosti (hraní), tvor si nepřeje jídlo ani hračku, která by posílila něco jiného. Když ještě nic nevede, smí cokoli.
- **Přání se za den nemění,** ani když věc dojde nebo přibude nová. Druh se neopakuje dva dny po sobě, a když je z čeho vybírat, ani obden. Předmět a věta jsou vždy ty, které nejdéle nebyly. Za rok vyjde zhruba 43 % přání na jídlo a hračky, 34 % na procházky a pohádky, zbytek na mazlení a fotky.
- **Odměna jsou 2 peříčka jednou za den.** Do růstu, výchovy, Pouta ani nemocí přání nezasahuje. Nesplněné nic nebere a zítra je jiné. Žádný odpočet a žádné upozornění.
- **Hračka jde i podruhé.** Kdo si s tvorem už dnes hrál s něčím jiným, může si s vytouženou hračkou zahrát znovu pro radost. Přání se splní a hračka se nespotřebuje. U jídla to nejde, krmí se jednou za den.

### Co když

| Situace | Co se stane |
|---|---|
| Tvor během dne odejde (les, dárek, výměna) | Přání zmizí, zítra si řekne jiný. |
| Tvor dospěje a přál si jídlo nebo hračku | Stav `over`, tvor řekne, že dnes nic nepotřebuje. |
| Věc mezitím došla | Stav `missing`. Když ji hráč do večera získá, jde přání splnit. |
| Snědl něco jiného | Stav `over`. |
| Doma není nikdo a odpoledne se někdo vylíhne | Přání má hned. |
| Hodiny v telefonu napřed | Přání z budoucnosti se zapomenou (den rezervy kolem půlnoci zůstává). Odměna má klíč podle dne, takže podruhé nepřijde. |
| Vývojářský režim, +1 den | Dny přání se posunou s ostatními. Peříčka se tentýž den podruhé nepřičtou. |
| Dvě zařízení | Ráno vyberou totéž (semínko, den, stejný stav). Když ne, platí splněné, jinak první podle abecedy, na pořadí nezáleží. |

### Uložení

- `state.pd` = `{ den: { id, k, i, v, s, x } }`: tvor, druh, předmět, číslo věty, splněno, id zážitku nebo pohádky. Drží se posledních 21 dnů kvůli střídání.
- `state.pdt` = `{ 'p-<id>' | 'b-<id>': den }`: které procházky a pohádky hráč už viděl. Vybírá se vždy z těch, které viděl nejdéle, takže se nic nezopakuje, dokud nevyjdou všechny vhodné. Zážitky k ročnímu období mají dvojnásobnou váhu.
- Odměna má klíč `prani-dne|<den>`. Po čase se sečte do `base` jako ostatní denní odměny. Schéma databáze se nemění.

### Texty (`nest-prani-dne-texty.js`)

- Věty přání v první osobě a v rodě tvora, nejvýš 60 znaků. Rod se píše `{Potkala|Potkal}`, předmět `[c4]`, `[c6]`, `[c7]`, co se s hračkou dělá `[v] [r] [o]`.
- **Nové jídlo nebo hračka = řádek v `TVARY`** (4. a 7. pád, u jídla i 6.). Bez něj si předmět nikdo nepřeje a test spadne. Tvary pro předměty z oddílu 135.3 už tam jsou. Když se některý bude jmenovat jinak, test to řekne.
- 63 zážitků z procházek, každý s jednou skutečnou zajímavostí o naší přírodě, 45 z nich jen v některých měsících. Kdyby některý na druh neseděl, dostane pole `ne`.
- **Výlet pod hladinou** (`Nest.isWaterSp`: kapr koi, krevetka, mořský koník, axolotl, chobotnice): kdo dýchá pod vodou, má místo procházky vlastní věty (`PRANI_VODA`, `DIKY_VODA`), 21 vlastních zážitků (`kde: 'voda'`, třeba škeble, plovatka nebo bublinky kyslíku) a 6 společných se souší (`kde: 'vse'`). Okno se jmenuje Výlet pod hladinou a má obrázek mušle, nový obrázek není potřeba. Papírového draka, pohádkovou knížku ani houpačku si nepřeje (`sucho` v `TVARY`), hrát si s nimi v běžné péči ale jde dál. Kareta a Lochneska dýchají vzduch a mají domov na břehu, ty mají procházku jako ostatní. `praniDne` i `prani` to říkají polem `voda`.
- Pohádky mají vlastní soubor a vlastní pravidla, viz Pohádky níž.
- Hráč nemá v textech rod (proto nikde „šli jsme“) a přání, poděkování a procházky nejmenují žádného tvora ze hry, protože ho hráč ještě nemusel objevit. Pro pohádky tohle od 28. 12. 2026 neplatí: staré příběhy bez lišek a havranů nejdou. Přibude-li druh, který už v textech je (třeba skřivan), test to ohlásí a text se vymění.
- Id zážitků a pohádek se ukládají u hráče, proto se nemění a nepoužívají znovu.

### API pro obrazovku

- `Nest.praniDne(state, dnes)` → `null`, nebo `{ day, id, place, kind, item, need, status, text, note, feathers, thanks, story }`. `kind`: `jidlo`, `hracka`, `prochazka`, `pohadka`, `mazleni`, `fotka`. `status`: `open`, `done`, `missing`, `over`. `text` je věta do bubliny, `note` vysvětlení u `missing` a `over`, `feathers` kolik splnění ještě přinese (2, nebo 0), `thanks` poděkování a `story` `{ id, title, text, origin }` splněné procházky (bez názvu a původu) nebo pohádky (`origin` = popisek původu, třeba Ezopova bajka).
- `Nest.splnPraniDne(state, dnes)` splní procházku, pohádku, pomazlení nebo fotku → `{ state, ok, prani }`. Podruhé vrátí totéž s `again: true` a bez peříček, takže jde pohádku otevřít znovu.
- `prani` = `{ id, kind, item, feathers, thanks, story }` vrací i `Nest.care` (jinak `null`) a `Nest.pet`.
- **Pozor u opakovaného hraní:** `Nest.care` s `repeat: true` dosud vracel nezměněný stav a obrazovka ho neukládala. Když vrátí `prani`, musí se `result.state` uložit a další zápis (`Nest.note`) navázat na něj.
- Přání vybírá `Nest.settle`, obrazovka nic nezakládá.

### Na obrazovce (`nest-prani-dne-ui.js`)

- **Bublina tvora ve scéně**, jen tam, kde tvor bydlí. Na jiných místech o přání nic neupozorňuje. U věci, která mezitím došla, stojí pod přáním i vysvětlení (když se obojí nevejde, jen vysvětlení s obrázkem věci), u propadlého přání jen vysvětlení. Splněné přání bublinu nemá.
- **Kam si sedne:** pod tvora nad tlačítka scény, a když tam sahají jeho nohy nebo ocas, nad hlavu. Místo se počítá z obrázku tvora ve zmenšené masce (průhledné okraje se nepočítají, co schová přední okraj pelíšku, taky ne), z cedulek míst, štítků a rodiče na návštěvě. Tvora tedy nezakryje a scéna je stejně vysoká jako bez přání. Bublina je nejužší, jaká má pořád stejně řádků. Ozdobu nahoře ve scéně smí na chvíli zakrýt (jako bublina Mudrlanta), tvora a tlačítka nikdy. Když se nevejde nikam (hodně nízké okno), zbude kulatá ikona a přání řekne hláška po klepnutí.
- **Klepnutí:**

| Přání | Co se stane |
|---|---|
| jídlo, hračka | Otevře se záložka Nakrmit nebo Pohrát. Vytoužená věc je v ní první a má růžový okraj, i když hráč na bublinu neklepl. Koupi nic nenabízí. |
| procházka, pohádka | Okno s příběhem, poděkováním a peříčky. Přání je tím splněné. |
| mazlení | Totéž jako klepnutí na tvora. Splní ho i pohlazení bez bubliny. |
| fotka | Otevře se Foťák. Přání splní hotová fotka toho, kdo si ji přál, i když hráč fotil tlačítkem ve scéně. |
| propadlé | Bublina se do konce návštěvy schová. |

- **Poděkování** s „+2“ je ve stejné bublině, přijde po animaci péče, zmizí samo a nejde na něj klepnout. Doba čtení běží, jen když je vidět (ne pod oknem Nález nebo Fotka).
- **Kdo mluví první:** Mudrlant a věta „Pamatuju si“ jsou nahoře ve scéně. Bublina nad hlavou se pod nimi na chvíli schová a pak se vrátí. Poděkování naopak dokončí tvor a Mudrlant (třeba „Na dnes je vše hotovo“) i štítek výchovy počkají.
- Obrázky procházky a pohádky jsou `icons/hnizdo/predmet-prochazka.webp` a `predmet-pohadka.webp`. Dokud nejsou, ukáže se místo nich ikona (stopy, kniha).

### Pohádky (`nest-pohadky.js`, od 28. 12. 2026)

První pohádky (29) byly vymyšlené a uživatel hned poznal, že je psala AI: věc, která něco cítí, nahodilý nesmysl a vtípek na konec. Všechny šly pryč a místo nich jsou skutečné staré příběhy.

- **Pohádky se nevymýšlejí.** Každá je skutečný starý příběh, který je volný k použití, a děj, postavy i pointa odpovídají předloze. Nová pohádka = nejdřív ověřit předlohu, pak vyprávět vlastními slovy (moderní překlady se neopisují) a přidat řádek do tabulky zdrojů níž. Bez něj test spadne.
- **Vypráví se prostě,** jak by to večer řekl člověk: obyčejná slova a slovosled, jasný děj, skutečná pointa. Žádné ozdobné obraty, žádné zosobňování navíc, žádný závěrečný vtípek ani ponaučení, žádné středníky a pomlčky. Délky vět a začátky se střídají.
- **Čtou se před spaním,** takže bez krutých a smutných konců. Konec, který takový v předloze je, se nepřepisuje. Buď se příběh vypráví jen po místo, kde je všechno dobré (Zlatovláska, O dvanácti měsíčkách, Čert a Káča), nebo se vezme jiný.
- **Původ** stojí pod textem malým písmem (`PUVOD`, pole `o` u pohádky). Hráč tak vidí, že jde o Ezopa, bratry Grimmovy nebo Boženu Němcovou.
- **Délka:** nejvýš `POHADKA_MAX` znaků. Změřeno v prohlížeči na 360×640 i s původem a nejdelším poděkováním (vejde se asi 450), na 390×780 je místa dost. V nízkém okně jsou obrázky u pohádky menší.
- **Id se ukládají u hráče,** proto se nemění a zrušená se nepoužívají znovu (`STARA_ID`). Viděné staré pohádky se z `state.pdt` samy uklidí. Kdo měl den se změnou splněný starou pohádkou, uvidí místo ní jinou, po celý den stejnou.
- Říkadla a ukolébavky zatím chybí. Musela by být doslova podle ověřeného znění a to se nepodařilo ověřit.

Testy: `tests/nest-pohadky.test.js` (texty), `tests/nest-prani-dne.test.js`, `tests/nest-prani-dne-ui.test.js`, `tests/e2e-nest-prani-dne.test.js`.

### Zdroje pohádek

Perry = číslo v Perryho rejstříku Ezopových bajek, KHM = číslo v pohádkách bratří Grimmů. Tabulku hlídá `tests/nest-pohadky.test.js` (id, název a původ musí sedět s `nest-pohadky.js`).

| Id | Název | Původ | Zdroj |
| --- | --- | --- | --- |
| `lev-mys` | Lev a myš | Ezopova bajka | Perry 150 |
| `vrana-dzban` | Vrána a džbán | Ezopova bajka | Perry 390 |
| `liska-hrozny` | Liška a hrozny | Ezopova bajka | Perry 15 |
| `vitr-slunce` | Vítr a Slunce | Ezopova bajka | Perry 46 |
| `zajic-zelva` | Zajíc a želva | Ezopova bajka | Perry 226 |
| `havran-syr` | Havran a liška | Ezopova bajka | Perry 124 |
| `hermes-sekera` | Zlatá sekera | Ezopova bajka | Perry 173 |
| `mravenec-holubice` | Mravenec a holubice | Ezopova bajka | Perry 235 |
| `mys-mesto` | Polní a městská myš | Ezopova bajka | Perry 352 |
| `liska-cap` | Liška a čáp | Ezopova bajka | Perry 426 |
| `krab` | Krab a jeho matka | Ezopova bajka | Perry 322 |
| `kohout-vratny` | Kohout, pes a liška | Ezopova bajka | Perry 252 |
| `pes-odraz` | Pes a jeho odraz | Ezopova bajka | Perry 133 |
| `liska-dutina` | Přejedená liška | Ezopova bajka | Perry 24 |
| `liska-ocas` | Liška bez ocasu | Ezopova bajka | Perry 17 |
| `hvezdar` | Hvězdář | Ezopova bajka | Perry 40 |
| `pruty` | Svazek prutů | Ezopova bajka | Perry 53 |
| `vinice` | Poklad ve vinici | Ezopova bajka | Perry 42 |
| `medved-pratele` | Dva přátelé a medvěd | Ezopova bajka | Perry 65 |
| `sekera-cesta` | Nalezená sekera | Ezopova bajka | Perry 67 |
| `pasacek-vlci` | Pasáček a vlci | Ezopova bajka | Perry 210 |
| `osel-sul` | Osel a sůl | Ezopova bajka | Perry 180 |
| `osel-lvi-kuze` | Osel ve lví kůži | Ezopova bajka | Perry 188 |
| `kavka-peri` | Kavka v cizím peří | Ezopova bajka | Perry 101 |
| `pav-jerab` | Páv a jeřáb | Ezopova bajka | Perry 294 |
| `komar-byk` | Komár a býk | Ezopova bajka | Perry 137 |
| `zaby-studna` | Dvě žáby | Ezopova bajka | Perry 43 |
| `rada-mysi` | Rada myší | Ezopova bajka | Perry 613 |
| `kuzle-strecha` | Kůzle na střeše | Ezopova bajka | Perry 98 |
| `kuzle-pistala` | Kůzle a vlk | Ezopova bajka | Perry 97 |
| `vlk-obojek` | Vlk a pes | Ezopova bajka | Perry 346 |
| `vlk-jerab` | Vlk a jeřáb | Ezopova bajka | Perry 156 |
| `matka-vlk` | Matka a vlk | Ezopova bajka | Perry 158 |
| `stary-lev` | Starý lev a liška | Ezopova bajka | Perry 142 |
| `pastyr-more` | Pastýř a moře | Ezopova bajka | Perry 207 |
| `lakomec` | Lakomec | Ezopova bajka | Perry 225 |
| `herkules-vuz` | Herkules a vozka | Ezopova bajka | Perry 291 |
| `skrivanek` | Skřivánčí hnízdo | Ezopova bajka | Perry 325 |
| `starena-lekar` | Stařena a lékař | Ezopova bajka | Perry 57 |
| `orisky` | Chlapec a oříšky | Ezopova bajka | Townsend |
| `satyr` | Člověk a satyr | Ezopova bajka | Perry 35 |
| `mesic-saty` | Šaty pro Měsíc | Ezopova bajka | Perry 468 |
| `paruka` | Jezdec a paruka | Ezopova bajka | Perry 375 |
| `pes-zvonec` | Pes se zvoncem | Ezopova bajka | Perry 332 |
| `pes-zajic` | Pes a zajíc | Ezopova bajka | Perry 331 |
| `liska-drevorubec` | Liška a dřevorubec | Ezopova bajka | Perry 22 |
| `platan` | Poutníci a platan | Ezopova bajka | Perry 175 |
| `hermes-sochar` | Hermes a sochař | Ezopova bajka | Perry 88 |
| `vestec` | Věštec na trhu | Ezopova bajka | Perry 161 |
| `rhodos` | Skok na Rhodu | Ezopova bajka | Perry 33 |
| `dve-dcery` | Dvě dcery | Ezopova bajka | Perry 94 |
| `kocka-lekar` | Kočka doktorem | Ezopova bajka | Perry 7 |
| `osel-stin` | Oslův stín | Ezopova bajka | Perry 460 |
| `osel-zkouska` | Osel na zkoušku | Ezopova bajka | Perry 237 |
| `ztracene-tele` | Ztracené tele | Ezopova bajka | Perry 49 |
| `lev-slon` | Lev a slon | Ezopova bajka | Perry 259 |
| `clovek-lev` | Člověk a lev | Ezopova bajka | Perry 284 |
| `zlodej-kabat` | Zloděj a hostinský | Ezopova bajka | Perry 419 |
| `splaseny-kun` | Splašený kůň | Ezopova bajka | Perry 457 |
| `androkles` | Androklés a lev | Ezopova bajka | Perry 563 |
| `zelva-dum` | Proč želva nosí dům | Ezopova bajka | Perry 106 |
| `kohout-perla` | Kohout a perla | Phaedrova bajka | Phaedrus III.12, Perry 503 |
| `pav-juno` | Páv a bohyně Juno | Phaedrova bajka | Phaedrus III.18, Perry 509 |
| `hora-mys` | Hora a myš | Phaedrova bajka | Phaedrus IV.24, Perry 520 |
| `sasek-sele` | Šašek a sele | Phaedrova bajka | Phaedrus V.5, Perry 527 |
| `zlodej-pes` | Zloděj a pes | Phaedrova bajka | Phaedrus I.23 |
| `svec-lekar` | Švec lékařem | Phaedrova bajka | Phaedrus I.14, Perry 475 |
| `zalud-dyne` | Žalud a dýně | Podle Jeana de La Fontaina | Fables IX.4 |
| `svec-bohac` | Švec a boháč | Podle Jeana de La Fontaina | Fables VIII.2 |
| `volavka` | Vybíravá volavka | Podle Jeana de La Fontaina | Fables VII.4 |
| `ustrice` | Dva poutníci a ústřice | Podle Jeana de La Fontaina | Fables IX.9 |
| `mysacek` | Myšák poprvé venku | Podle Jeana de La Fontaina | Fables VI.5 |
| `moucha-kocar` | Moucha a kočár | Podle Jeana de La Fontaina | Fables VII.9 |
| `zajic-zaby` | Zajíc a žáby | Podle Jeana de La Fontaina | Fables II.14 |
| `kozy-lavka` | Dvě kozy na lávce | Podle Jeana de La Fontaina | Fables XII.4 |
| `mlekarka` | Mlékařka Perrette | Podle Jeana de La Fontaina | Fables VII.10 |
| `mlynar-osel` | Mlynář, syn a osel | Podle Jeana de La Fontaina | Fables III.1, Perry 721 |
| `labut-rak-stika` | Labuť, rak a štika | Podle I. A. Krylova | Лебедь, Щука и Рак, 1814 |
| `kvarteto` | Zvířecí kvarteto | Podle I. A. Krylova | Квартет, 1811 |
| `slon-mopslik` | Slon a mops | Podle I. A. Krylova | Слон и Моська, 1808 |
| `opice-bryle` | Opice a brýle | Podle I. A. Krylova | Мартышка и Очки, 1815 |
| `truhlicka` | Truhlička | Podle I. A. Krylova | Ларчик, 1808 |
| `demjan` | Demjanova polévka | Podle I. A. Krylova | Демьянова уха, 1813 |
| `triska` | Triškův kabát | Podle I. A. Krylova | Тришкин кафтан, 1815 |
| `zvedavec` | Návštěva v muzeu | Podle I. A. Krylova | Любопытный, 1814 |
| `osel-slavik` | Osel a slavík | Podle I. A. Krylova | Осёл и Соловей, 1811 |
| `kocour-kuchar` | Kocour a kuchař | Podle I. A. Krylova | Кот и Повар, 1812 |
| `prase-dub` | Prase pod dubem | Podle I. A. Krylova | Свинья под Дубом, 1823 |
| `hrnecku-var` | Hrnečku, vař! | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `kohoutek` | O kohoutkovi a slepičce | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `zlatovlaska` | Zlatovláska | Podle K. J. Erbena | K. J. Erben, České pohádky |
| `kdo-hloupejsi` | Kdo je hloupější? | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `cert-kaca` | Čert a Káča | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `horakyne` | Chytrá horákyně | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `dvanact-mesicku` | O dvanácti měsíčkách | Podle Boženy Němcové | B. Němcová, Slovenské pohádky a pověsti |
| `smolicek` | Smolíček | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `lesni-panna` | Lesní panna | Podle Boženy Němcové | B. Němcová, Národní báchorky a pověsti |
| `budulinek` | Budulínek | Česká lidová pohádka | P. Fillmore, The Shoemaker’s Apron (1920) |
| `repa` | O veliké řepě | Ruská lidová pohádka | A. N. Afanasjev, č. 89 |
| `kase-sekera` | Kaše ze sekery | Ruská lidová pohádka | Каша из топора, ruská lidová |
| `koblizek` | O Koblížkovi | Ruská lidová pohádka | Колобок, A. N. Afanasjev, č. 36 |
| `rjaba` | Kropenatá slepička | Ruská lidová pohádka | Курочка Ряба, K. D. Ušinskij 1864 |
| `vrsky-korinky` | Vršky a kořínky | Ruská lidová pohádka | Вершки и корешки, ruská lidová |
| `zajic-chaloupka` | Zajíčkova chaloupka | Ruská lidová pohádka | Заюшкина избушка, ruská lidová |
| `rukavicka` | Rukavička | Ukrajinská lidová pohádka | Рукавичка, ukrajinská lidová |
| `slameny-bycek` | Slaměný býček | Ukrajinská lidová pohádka | Солом’яний бичок, ukrajinská lidová |
| `car-trojan` | Car Trojan má kozí uši | Srbská lidová pohádka | V. S. Karadžić, přel. B. Němcová |
| `mraz-slunce` | Mráz, Slunce a Vítr | Běloruská lidová pohádka | K. J. Erben, Vybrané báje a pověsti |
| `deleni-husy` | Jak sedlák dělil husu | Podle L. N. Tolstého | Как мужик гусей делил |
| `zlata-rybka` | O rybáři a zlaté rybce | Podle A. S. Puškina | Сказка о рыбаке и рыбке, 1833 |
| `muzikanti` | Brémští muzikanti | Podle bratří Grimmů | KHM 27 |
| `svec-skritci` | Švec a skřítci | Podle bratří Grimmů | KHM 39 |
| `stastny-honza` | Šťastný Honza | Podle bratří Grimmů | KHM 83 |
| `hvezdne-tolary` | Hvězdné tolary | Podle bratří Grimmů | KHM 153 |
| `tri-pradleny` | Tři přadleny | Podle bratří Grimmů | KHM 14 |
| `zajic-jezek` | Zajíc a ježek | Podle bratří Grimmů | KHM 187 |
| `zlata-husa` | Zlatá husa | Podle bratří Grimmů | KHM 64 |
| `pani-zima` | Paní Zima | Podle bratří Grimmů | KHM 24 |
| `slama-uhlik` | Sláma, uhlík a fazole | Podle bratří Grimmů | KHM 18 |
| `sipkova-ruzenka` | Šípková Růženka | Podle bratří Grimmů | KHM 50 |
| `protancovane` | Protancované střevíce | Podle bratří Grimmů | KHM 133 |
| `strizlik-medved` | Medvěd a střízlík | Podle bratří Grimmů | KHM 102 |
| `zabi-kral` | Žabí král | Podle bratří Grimmů | KHM 1 |
| `rumplcimprcampr` | Rumplcimprcampr | Podle bratří Grimmů | KHM 55 |
| `dedecek-vnuk` | Dědeček a vnuk | Podle bratří Grimmů | KHM 78 |
| `vseved` | Doktor Vševěd | Podle bratří Grimmů | KHM 98 |
| `zlaty-klic` | Zlatý klíč | Podle bratří Grimmů | KHM 200 |
| `pasacek-hadanky` | Pasáček a král | Podle bratří Grimmů | KHM 152 |
| `strizlik-kral` | Střízlík králem | Podle bratří Grimmů | KHM 171 |
| `kralova-repa` | Řepa pro krále | Podle bratří Grimmů | KHM 146 |
| `hrasek` | Princezna na hrášku | Podle H. C. Andersena | Prinsessen på ærten, 1835 |
| `cisarovy-saty` | Císařovy nové šaty | Podle H. C. Andersena | Kejserens nye klæder, 1837 |
| `cisaruv-slavik` | Císařův slavík | Podle H. C. Andersena | Nattergalen, 1843 |
| `pet-slepic` | To je docela jisté | Podle H. C. Andersena | Det er ganske vist!, 1852 |
| `co-tatinek` | Co tatínek udělá | Podle H. C. Andersena | Hvad fatter gør, det er altid det rigtige, 1861 |
| `kacatko` | Ošklivé káčátko | Podle H. C. Andersena | Den grimme ælling, 1843 |
| `uspavac-ole` | Uspávač Ole | Podle H. C. Andersena | Ole Lukøje, 1841 |
| `tri-prani` | Tři přání | Podle Charlese Perraulta | Les Souhaits ridicules, 1693 |
| `kocour-boty` | Kocour v botách | Podle Charlese Perraulta | Le Maître chat, 1697 |
| `zajic-slon` | Zajíc a měsíční jezero | Z indické Paňčatantry | Paňčatantra III.2 |
| `modry-sakal` | Modrý šakal | Z indické Paňčatantry | Paňčatantra I.11 |
| `ctyri-pratele` | Čtyři přátelé | Z indické Paňčatantry | Paňčatantra II, rámec |
| `vahy-mysi` | Myši, které snědly váhy | Z indické Paňčatantry | Paňčatantra I.28 |
| `mys-divka` | Ženich pro myšku | Z indické Paňčatantry | Paňčatantra III.13 |
| `brahman-koza` | Bráhman a koza | Z indické Paňčatantry | Paňčatantra III.4 |
| `zpivajici-osel` | Zpívající osel | Z indické Paňčatantry | Paňčatantra V.5 |
| `opice-krokodyl` | Opice a krokodýl | Starý indický příběh | Suṃsumāra džátaka č. 208, Paňčatantra IV |
| `zajic-praskot` | Zajíc a konec světa | Starý indický příběh | Daddabha džátaka č. 322 |
| `opice-zahrada` | Opice zalévají zahradu | Starý indický příběh | Ārāmadūsaka džátaka č. 46 |
| `kdo-nejstarsi` | Kdo je nejstarší | Starý indický příběh | Tittira džátaka č. 37 |
| `papousek-strom` | Papoušek a fíkovník | Starý indický příběh | Mahāsuka džátaka č. 429 |
| `zajic-mesic` | Zajíc na měsíci | Starý indický příběh | Sasa džátaka č. 316 |
| `byk-sazka` | Býk a sto vozů | Starý indický příběh | Nandivisāla džátaka č. 28 |
| `vdecny-slon` | Vděčný slon | Starý indický příběh | Alīnačitta džátaka č. 156 |
| `slepci-slon` | Slepci a slon | Starý indický příběh | Udāna 6.4 |
| `zelva-reka` | Jak se želva zachránila | Starý indický příběh | Kaččhapa džátaka č. 178, E. C. Babbitt (1912) |
| `hodza-kotel` | Kotel, který měl mládě | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-osel` | Komu věříš? | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-kabat` | Jez, kabátku | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-prsten` | Ztracený prsten | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-mesic` | Měsíc ve studni | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-kazani` | Hodžovo kázání | Příběh Nasreddina Hodži | Wikipedia, Nasreddin |
| `hodza-vune` | Vůně polévky | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-osli` | Osm oslů | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-jogurt` | Jogurt z jezera | Příběh Nasreddina Hodži | turkishculture.org, Nasreddin Hoca |
| `hodza-pravda` | Všichni mají pravdu | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-snura` | Mouka na šňůře | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-kosile` | Prostřelená košile | Příběh Nasreddina Hodži | D. L. Ashliman, Nasreddin Hodja |
| `hodza-polevka` | Polévka z polévky | Příběh Nasreddina Hodži | learningtogive.org, Soup of the Soup |
| `starec-hory` | Stařec a dvě hory | Starý čínský příběh | Lie-c’, kap. 5 |
| `ztraceny-kun` | Ztracený kůň | Starý čínský příběh | Chuaj-nan-c’, kap. 18 |
| `had-nohy` | Had s nohama | Starý čínský příběh | Čan-kuo cche |
| `zaba-more` | Žába a moře | Starý čínský příběh | Čuang-c’, kap. 17 |
| `zlodej-zvon` | Zloděj a zvon | Starý čínský příběh | Lü-š’ čchun-čchiou |
| `ostep-stit` | Oštěp a štít | Starý čínský příběh | Chan Fej-c’ |
| `sazenice` | Netrpělivý sedlák | Starý čínský příběh | Meng-c’ 2A.2 |
| `draci-oci` | Draci bez očí | Starý čínský příběh | Čang Seng-jou, Li-taj ming-chua ťi |
| `kastany` | Tři ráno, čtyři večer | Starý čínský příběh | Čuang-c’, kap. 2 |
| `zvazit-slona` | Jak zvážit slona | Starý čínský příběh | Cchao Čchung, San-kuo č’ |
| `tygr-kaki` | Tygr a sušené kaki | Korejská lidová pohádka | Horangi-wa kotgam |
| `bratri-ryze` | Dva bratři a rýže | Korejská lidová pohádka | korea.net, pověst z Jesanu |
| `kasa-dzizo` | Klobouky pro sochy | Japonská lidová pohádka | Kasa Džizó |
| `anansi` | Anansi a hrnec moudrosti | Pohádka z Ghany | R. S. Rattray, Akan-Ashanti Folk-Tales (1930) |
| `slunce-voda` | Proč je Slunce na nebi | Pověst z Nigérie | E. Dayrell, Folk Stories from Southern Nigeria (1910) |
| `tiddalik` | Žabák Tiddalik | Pověst původních Australanů | Wikipedia, Tiddalik |
| `tri-kozlici` | Tři kozlíci | Norská lidová pohádka | Asbjørnsen a Moe, De tre bukkene Bruse |
| `muz-domacnost` | Muž, který zůstal doma | Norská lidová pohádka | Asbjørnsen a Moe, Mannen som skulle stelle hjemme |
| `more-slane` | Proč je moře slané | Norská lidová pohádka | Asbjørnsen a Moe, Kvernen som står og maler på havsens bunn |
| `tri-medvedi` | Tři medvědi | Anglická lidová pohádka | R. Southey, The Story of the Three Bears (1837) |
| `gotham-kukacka` | Kukačka v ohradě | Anglická lidová pohádka | J. Jacobs, The Wise Men of Gotham |
| `gotham-uhor` | Potrestaný úhoř | Anglická lidová pohádka | J. Jacobs, The Wise Men of Gotham |
| `swaffham` | Sen o pokladu | Anglická lidová pohádka | The Peddler of Swaffham |
| `cerveny-podvazek` | Červený podvazek | Irská lidová pohádka | J. Jacobs, The Field of Boliauns (1892) |
| `radnice` | Radnice bez oken | Staré německé vyprávění | Die Schildbürger (1598) |
| `krakonos-repa` | Jak Krakonoš počítal řepu | Podle J. K. A. Musäuse | J. K. A. Musäus, Legenden vom Rübezahl (1783) |
| `kupec-papousek` | Kupec a papoušek | Podle perského básníka Rúmího | Rúmí, Masnaví I |
| `koza-chalupa` | Koza v chalupě | Židovské lidové vyprávění | lidové vyprávění z východní Evropy |
| `choni` | Choni a rohovník | Příběh z Talmudu | Taanit 23a |
| `filemon` | Filemon a Baukis | Řecká báje | Ovidius, Proměny VIII |

Kde byly děje ověřené (28. 12. 2026):

- Ezop a Phaedrus: [Perryho rejstřík](https://en.wikipedia.org/wiki/Perry_Index), překlady [Townsend](https://www.gutenberg.org/files/21/21-h/21-h.htm) a [Vernon Jones](https://www.gutenberg.org/files/11339/11339-h/11339-h.htm)
- La Fontaine: články jednotlivých bajek na fr.wikipedia.org (kniha a číslo jsou v tabulce)
- Krylov: `ru.wikisource.org/wiki/<Název>_(Крылов)`
- Erben, Němcová, srbská a běloruská pohádka: cs.wikisource.org a cs.wikipedia.org, [Zlatovláska](https://clanky.rvp.cz/wp-content/upload/prilohy/2749/priloha_c_1.pdf), anglické převyprávění [Czechoslovak Fairy Tales](https://www.gutenberg.org/ebooks/32217) a [The Shoemaker’s Apron](https://www.gutenberg.org/ebooks/33002)
- Ruské a ukrajinské: ru.wikipedia.org a en.wikipedia.org podle názvu, [Tolstoj](https://nukadeti.ru/skazki/tolstoj-kak-muzhik-gusej-delil), [Rukavička](https://en.wikipedia.org/wiki/The_Mitten_(folk_tale)), [Slaměný býček](https://en.wikipedia.org/wiki/Straw_Bull)
- Grimmové: [Gutenberg 2591](https://www.gutenberg.org/ebooks/2591) a `sites.pitt.edu/~dash/grimm<číslo>.html`
- Andersen: [andersen.sdu.dk](https://andersen.sdu.dk/) (překlad J. Hersholta) a en.wikipedia.org, Perrault en.wikipedia.org
- Paňčatantra: [seznam příběhů](https://en.wikipedia.org/wiki/List_of_Panchatantra_stories) a sites.pitt.edu/~dash, džátaky [Babbitt](https://www.gutenberg.org/ebooks/62514) a ancient-buddhist-texts.net
- Nasreddin Hodža: [sites.pitt.edu/~dash/hodja.html](https://sites.pitt.edu/~dash/hodja.html), [en.wikipedia.org](https://en.wikipedia.org/wiki/Nasreddin)
- Ostatní: en.wikipedia.org podle názvu, [Norsko](https://sites.pitt.edu/~dash/norway010.html), [Swaffham](https://sites.pitt.edu/~dash/type1645.html), [Červený podvazek](https://www.gutenberg.org/ebooks/7885), [Kupec a papoušek](http://www.dar-al-masnavi.org/n-I-1547.html), Radnice a Krakonoš projekt-gutenberg.org
