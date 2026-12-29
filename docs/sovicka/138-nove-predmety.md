## 138. Nové předměty, nabídka dne, vitrína nálezů a Bylinka zapomnění (27. 12. 2026, s obrázky od 28. 12. 2026)

Uživatel schválil 27. 12. 2026 seznam z oddílu 135.3 v širší podobě. Obrázky jsou ze sedmi archů z ElevenLabs (`docs/obrazky/127-nove-predmety.md`).

### Co přibylo

| Skupina | Věci | K čemu |
|---|---|---|
| Jídlo na útok | losos 8, sardinky 7, krabí klepeto 8, sušené maso 7, larvy 6, kobylky 6 | `FOOD_BODY` 'a' |
| Jídlo na výdrž | houby 6, řepa 6, hrozny 6, jahody 7, ořechový koláč 8, plástev medu 8 | `FOOD_BODY` 'h' |
| Hračky, každá za 6 | houpačka (rychlost), papírový drak a schovaný poklad (lov), duhový hranol (uspávání), bubínek a loutka (pomoc), tunel, dřevěný štít a stan z větví (ochrana), pohádková knížka, doktorský kufřík a plyšový medvídek (léčení) | `TOY_SKILL`, každou schopnost učí aspoň tři hračky |
| Koupání | pěna do koupele 7, kartáč 7 | jako hřebínek a koupel |
| Spánek | kapradinová peřinka 6, ukolébavka v mušli 6 | jako lampička a polštářek |
| Výzdoba | zvonkohra z mušlí 30, ptačí budka 30, větrník 25, květináč s levandulí 25, kamenná mohylka 20, sněhulák 25 (prosinec až únor), květinový věnec 25 | věci na mechu se `stands` stojí, ostatní visí po stranách |
| Bylinka zapomnění | 120 | nejdražší věc v Tržnici, karta Lékárna |

Data jsou v `nest-predmety.js` (`ITEMS`, `FAVS2`, `GAME_ITEMS`, `SPECIES_ITEMS`), `nest.js` je připojí k dosavadní tabulce. Nový předmět = řádek tam, řádek v `FOOD_BODY` nebo `TOY_SKILL` (`nest-vychova.js`), u jídla a hraček tvary v `TVARY` (`nest-prani-dne-texty.js`), id v `nest_admin_item_ids` v databázi a obrázek `predmet-<id>`.

### Kdo co jí

Pole `not` = druhy, které věc nejedí. Schválně jen jasné případy: želva, husa, triceratops, stegosaurus, brachiosaurus a další přísní býložravci bez masa, ryb a hmyzu, tarantule, užovka, chobotnice, archaeopteryx, mlok, žáby, mořský koník a další lovci bez rostlin, robot jí dál jen olej. Ptáci a sovy ochutnají cokoli, stejně jako dnes semínka. Každý druh kromě robota má jídlo na útok i na výdrž, takže výchova jde vždy oběma směry (hlídá test). V potvrzení nákupu hra předem řekne, že tvor v hnízdě tuhle věc nejí.

### Druhé oblíbené jídlo

Dosavadní oblíbené věci (`FAVS`) se nemění nikomu. U 45 druhů, kde to sedí s přírodou, přibylo druhé jídlo z nových (`FAVS2`) s vlastní zajímavostí, třeba tučňák a sardinky nebo krkavec a sušené maso. Objev se pamatuje zvlášť (`c.fv.hlad2`), bonus za oblíbené je dál nejvýš jednou denně.

### Zásoba a odměny

- **Strop běžných věcí je 90** (dřív 60), protože běžných druhů je 62 místo 34. Zásoba ve Víc je seřazená podle skupin a její seznam se posouvá (viz Posouvané seznamy).
- **Odměny za hry jsou pestřejší, ne větší.** Zásobníky mají stejný poměr skupin (jídlo 6 : koupání 3 : hračky 3 : spaní 2) a průměrná cena věci zůstala do 8 % (hlídá test). Šance na vzácné věci se nezměnila a Bylinka v odměnách není. Dá se jen koupit, dostat od Mudrlanta nebo vyměnit.
- První uspání za den vezme kteroukoli věc na spaní, ne jen lampičku a polštářek.

### Tržnice

- Nahoře **nabídka dne**: jedno jídlo, jedna hračka a jedna věc do hnízda (koupání, spánek, výzdoba). `Nest.dayOffer(den)` je pro všechny hráče stejná, projde celou skupinu, než se začne opakovat, a nikdy nedá totéž dva dny po sobě. Od 29. 12. 2026 jsou tyhle tři věci **asi o desetinu levnější** (přání uživatele: „jinak to není žádná nabídka“), zaokrouhleno dolů, takže vždy aspoň o 1 peříčko (6 → 5, 25 → 22). Stará cena je vedle přeškrtnutá, odpočet tam není. Sleva platí všude, kde se věc dá koupit (`Nest.priceOf`), a hned prodat se nevyplatí (hlídá test). Sezónní věci, věci jen pro některé druhy a barevné kuličky v ní nejsou.
- Zboží v kategorii se posouvá (viz Posouvané seznamy), na místě zůstává nadpis, záložky, nabídka dne, kategorie i věta pod seznamem.
- U jídla je vidět „Útok“ nebo „Výdrž“, u hračky schopnost. Bez čísel a bez znaménka plus.

### Posouvané seznamy (`.hn-list`, `watchList` v `nest-zasoba-ui.js`)

Tržnice (záložky Zboží a Prodat) a Zásoba měly nejdřív stránky se šipkami. Uživatel si 27. 12. 2026 přál seznam posouvat, je to výjimka z pravidla, že se okna vejdou bez posouvání. Na 360×640 jsou v Tržnici vidět čtyři celé řady a kus další.

- Posouvá se jen seznam, prstem, kolečkem i tabulátorem. Stránka ani okno pod ním se nehnou (`overscroll-behavior: contain`).
- Dokud pod okrajem něco je, dolní okraj se prolíná do pozadí. Na konci a u krátkých seznamů prolnutí není (`--hn-fade`).
- Po koupi, po prodeji, po okně věci a po návratu z vitríny zůstane seznam, kde byl. Jiná kategorie, Zásoba otevřená z Víc a Prodat z okna Zásoba je plná začínají nahoře.
- Vitrína se vejde celá a neposouvá se.

### Vitrína nálezů (`nest-nalezy.js`, `nest-nalezy-ui.js`)

Dvanáct nálezů, které nejdou koupit: trilobit, jantar s muškou, římská mince, perla, meteorit, pravěký zub, sopečné sklo, starý klíč, dopis v lahvi, vzácné pírko, křišťál, mapa pokladu. Každý má pravdivou zajímavost.

- **Kdy:** v den, kdy se hráč o někoho doma postará (péče nebo pohlazení dospělého), přinese tvor nález s pravděpodobností 1 : 7 podle semínka a dne, po 14 takových dnech jistě. Nejvýš jeden denně, úplně první nejdřív třetí den. V průměru za 6 dní péče, celá sada asi za 75.
- **Vynechaný den nic nebere** a dny nemusí jít po sobě. Dokud vitrína není plná, je to vždy kus, který v ní ještě není.
- Nese ho ten, o koho se hráč právě stará. Když je doma jen vejce, den se počítá a nález počká.
- **Za celou sadu** dá Mudrlant jednou Zlatý glóbus do Výzdoby. Není to uložená věc, dopočítá se z plné vitríny, takže se nemůže zdvojit ani ztratit.
- **Nejde darovat, prodat ani vyměnit** nález ani glóbus. Vitrína je vzpomínka na péči: kdyby se dala koupit na Burze, ztratila by smysl a hráči by se do ní tlačili za peříčka. Proto o nálezech server vůbec neví a glóbus není v `ITEM_IDS` (`bound`).
- Vitrína neříká, kolik chybí. Prázdná místa jsou polštářky bez obrysu a bez otazníku.
- Cesta: Víc, Zásoba, Vitrína nálezů. Když tvor něco přinese, ukáže se okno až po animaci péče a po ostatních oknech.

**Uložení:** `state.nl = { f: { nález: { d: den, c: id tvora } }, d: [dny péče od posledního nálezu] }`.

| Co když | Co se stane |
|---|---|
| Dvě zařízení | Sjednotí se nálezy (u stejného dřívější den) i dny péče. Na pořadí nezáleží. Dvě zařízení bez spojení můžou za den přinést dva různé nálezy, oba zůstanou. |
| Tvor, který nález přinesl, odejde | Nález zůstane, místo jména je jen datum. |
| Hodiny napřed | Nález z budoucnosti se posune na včerejšek, dny péče z budoucnosti se zahodí. |
| Cizí nebo poškozená data | Neznámé nálezy a neplatné dny zmizí, ostatní zůstane. |
| Vývojářský režim | Dny se posunou s ostatními. Nálezy od zkušebních tvorů se do účtu nezapíšou. |

### Bylinka zapomnění (`nest-vychova.js`)

Dospělý tvor s hotovou výchovou si ji vybere znovu, posílení (útok, výdrž, nebo obojí) i schopnost. **Spotřebuje se až s hotovou volbou.** Kdo okno zavře, o nic nepřijde: Bylinka zůstane v zásobě a tvor umí, co uměl. Stejnou volbu, jakou už má, hra nevezme, aby ji nikdo neutratil omylem.

**Na obrazovce** (`nest-vychova-ui.js`): na záložce Duel v profilu dospělého přibude pod výchovou řádek „S Bylinkou zapomnění můžeš posílení i schopnost změnit.“ a tlačítko **Změnit**, jen když ji hráč má. Na Burze a bez Bylinky tam není. Na nízkém displeji mu ustoupí okénko Co umí celý druh, stejně jako řádku s volbou (celé vysvětlení je po klepnutí na kartu). Otevře se stejné okno jako u volby v oddílu 135.6, jen pro toho jednoho tvora. Předvybrané je, co umí teď, a má to značku „teď“. Místo „Volba je napořád.“ tam stojí „Bylinka se spotřebuje, až volbu potvrdíš.“ Po potvrzení hláška řekne, co tvor umí teď (stejná věta jako u oznámení, že se výchova ustálila). Když hráč potvrdí totéž, okno zůstane otevřené, řekne proč a Bylinka zůstane.

- `Nest.forgetInfo(state, id)` → `null` (nedospělý, vzpomínka, výchova ještě není hotová), jinak `{ t, s, n, have }`: co umí teď, kolikrát se už vybíralo znovu a kolik Bylinek hráč má.
- `Nest.forgetVychova(state, id, { t, s })` → `{ ok, state, id }` nebo `{ ok: false, reason }`. Zapíše `c.vy.n + 1`.
- Dvě zařízení: vyšší `n` vyhraje. Při stejném `n` a různé volbě platí na obou jedna z nich celá, nikdy směs.

### Obchodování a server (schéma 123)

- Všech 36 nových předmětů z tabulky nahoře jde darovat, prodat i vyměnit, i Bylinka. Server je zná z `nest_admin_item_ids` (`supabase/aktualizace-122-na-123.sql`). Prodej Bylinky zpět do Tržnice dá 28 peříček, jako u ostatních vzácných věcí je to málo.
- Zlatý glóbus v seznamu není. Kdyby ho někdo do nabídky podstrčil, hra i server ho odmítnou.

### Testy

`tests/nest-predmety.test.js`, `tests/nest-nalezy.test.js`, `tests/e2e-nest-predmety.test.js`, tlačítko a okno Bylinky `tests/nest-vychova-ui.test.js` a `tests/e2e-vychova.test.js`. Dokud nejsou obrázky, hlásí chybějící soubory `tests/nest.test.js`, `tests/nest-novinky.test.js` a `tests/nest-predem.test.js`.
