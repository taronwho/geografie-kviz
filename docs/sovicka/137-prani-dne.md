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
- `Nest.splnPraniDne(state, dnes, autor)` splní procházku, pohádku, pomazlení nebo fotku → `{ state, ok, prani }`. `autor` (klíč do `AUTORI`) platí jen u pohádky, bez něj vybere hra. Podruhé vrátí totéž s `again: true` a bez peříček, takže jde pohádku otevřít znovu.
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
| procházka | Okno s příběhem, poděkováním a peříčky. Přání je tím splněné. |
| pohádka | Okno Od koho dnes číst (oddíl 162). Klepnutí na knížku otevře příběh s poděkováním a peříčky a přání je splněné. |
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
- **Původ** stojí pod textem malým písmem (`p` u autora v `AUTORI`, autor = pole `o` u pohádky). Hráč tak vidí, že jde o Ezopa, bratry Grimmovy nebo Boženu Němcovou.
- **Autora si hráč před čtením vždycky vybere** (oddíl 162, kde je i tabulka zdrojů).
- **Délka:** nejvýš `POHADKA_MAX` znaků. Změřeno v prohlížeči na 360×640 i s původem a nejdelším poděkováním (vejde se asi 450), na 390×780 je místa dost. V nízkém okně jsou obrázky u pohádky menší.
- **Id se ukládají u hráče,** proto se nemění a zrušená se nepoužívají znovu (`STARA_ID`). Viděné staré pohádky se z `state.pdt` samy uklidí. Kdo měl den se změnou splněný starou pohádkou, uvidí místo ní jinou, po celý den stejnou.
- Říkadla a ukolébavky zatím chybí. Musela by být doslova podle ověřeného znění a to se nepodařilo ověřit.

Testy: `tests/nest-pohadky.test.js` (texty), `tests/nest-prani-dne.test.js`, `tests/nest-prani-dne-ui.test.js`, `tests/e2e-nest-prani-dne.test.js`.
