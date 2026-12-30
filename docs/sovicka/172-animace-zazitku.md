## 172. Animace zážitku v Hnízdě: voda, vítr, květy, déšť a slunce (29. 12. 2026)

Přání uživatele: hráč má mít pocit, že tvorovi zážitek skutečně dal. Pár sekund, klepnutím jde přeskočit. Schváleno: celá animace jen poprvé za den, další týž den krátká, na zkoušku jeden typ, se zvukem.

### Které zážitky ji mají

| místo | zážitek | kdo | co dělá |
|---|---|---|---|
| Lesní jezírko | Zaplavat si | axolotl, mlok, vážka | plave ze strany na stranu |
| Lesní jezírko | Zaplavat si | kachna, labuť | hlava pod vodou, ocásek nahoře |
| Písečná pláž | Zabrouzdat si v mělčině | želvička, kareta, chobotnice, koník | plave v mělčině |
| Písečná pláž | Zabrouzdat si v mělčině | plameňák | brodí a sklání hlavu k vodě |
| Australský potok | Zalovit v potoce | ptakopysk | potopí se se zavřenýma očima a vynoří |
| Mořský útes | Ponořit se do vln | alkoun | skočí z útesu do moře a potopí se |
| Podvodní zahrada | Prohledat oblázky | koi, krevetka | zakrouží pod vodou a prohrabe oblázky |
| Hnízdo ve větvích | Houpat se ve větru | kos, stehlík, sojka, straka, holub, havran, krkavec, drozd, kolibřík, cetie | přeletí na větvičku, ta se pod ním zhoupne, v poryvech balancuje křídly a ozve se |
| Hnízdo ve větvích | Houpat se ve větru | holátko bez křídel | zůstane v hnízdě a houpe se celé hnízdo |
| Rozkvetlá louka | Poletovat mezi květy | stehlík | přeletí na kopretinu, čichá, práší se pyl, pak na jetel |
| Rozkvetlá louka | Prolézt se po květech | slunéčko, světluška, šnek, ruměnice | doleze na kopretinu a na vlčí mák |
| Deštný prales | Osvěžit se v dešti | kakadu, chameleon, tarantule, goliáš a pět žab | poskočí, nastaví dešti obličej (kakadu i křídla) a oklepe se |
| Kamenná zídka | Vyhřát se na kameni | červenka, ještěrka, užovka | slunce zesílí, tvor se rozplácne, zavře oči a dýchá, červenka roztáhne křídla |

Druhá dávka (vítr, květy, déšť, slunce) přibyla po schválení koupání. Ostatní zážitky mají dál dosavadní reakci: savana, kmen, háj, východ slunce, pravěk, dvorek, dílna, hrad, oheň, sopka, sluj, štít, horská louka, oáza, nebesa, lotos, nora, včelín, jezero, paseka, svatyně, tundra, Zéland a zážitky jednotlivých druhů (lov z větve, do vaku, let nad mořem).

### Průběh

- Celá u vody 4 s (pod vodou 3,7 s): kopie scény se prolne na stejném místě, tvor se přesune k vodě a kamera s ním, voda mu zakryje spodek těla, stříkance a kruhy, plavání nebo potopení, oklepání s kapkami, spokojený výraz a stejnou cestou zpět do pelíšku.
- Celá ve větru, na květech a v dešti 4 s, na slunci 3,8 s. Tvor skončí na svém místě a kouká stejně jako předtím. V dešti a na slunci se nikam nepřesouvá, jen se přiblíží kamera.
- V noci místo slunečních paprsků sálá jen teplý kámen.
- Přesun (přání uživatele 29. 12. 2026, ptáci mají mávat): alkoun, kachna, labuť, plameňák a vážka letí a střídají složená a zvednutá křídla ve svém rytmu (`LETCI`), před letem se otočí po směru (`HLEDI`). Holátko bez vrstvy křídel (1. fáze) skočí obloukem. Mládě alkouna skočí z útesu do moře, zpět nevyletí a scéna se jen prolne. Ostatní dojdou nebo sklouznou nízko při zemi.
- Krátká 1,5 s: ptáci přiletí s máváním, holátko skočí, ostatní vklouznou ze strany. Pak stříkance a oklepání.
- Celá je pokaždé (přání uživatele 29. 12. 2026), krátká se teď ve hře nepoužívá. Nápověda „Klepnutím přeskočíš“ se ukáže jen u prvních tří animací a zmizí hned, jak hráč jednou přeskočí (`mudrlant.zazitekRady`, jen v telefonu).
- Omezit pohyb: tvor sedí ve vodě, na větvi nebo na květu a usmívá se, déšť jen stojí na obrázku, scéna se jen prolne (1,9 s).
- Lehčí podoba na slabém telefonu: méně kapek, listí a pylu, jedna vrstva deště místo dvou a hladina bez masky, pohyb i délka stejné. Zapne se při nejvýš 2 GB paměti nebo 2 jádrech, nebo když se minulá celá animace trhala (přes 34 ms na snímek, `mudrlant.zazitekLite`), a sama se vypne pod 20 ms.
- Klepnutí kamkoli nebo klávesa animaci ukončí. Tlačítko mimo scénu při tom udělá i svoji práci, ve scéně klepnutí jen přeskočí.
- Péče a peříčka se zapíšou před začátkem animace. Překreslení obrazovky na stejném místě animace přečká, odchod jinam ji uklidí.

### Jak je to postavené (`nest-zazitek-ui.js`, `src/input.css` `.hn-zz-*`)

- `ZAZITKY`: obrázek zážitku z `Nest.careOf` (`zazitek-…`) → typ, místo a kousek (`plavani`, `preklop`, `ponor`, `brod`), případně podle druhu.
- `MISTA`: kam se tvor v obrázku místa dostane (hladina, větev, květ, druhý květ) a kam ten bod kamera přiveze. Bez bodu zůstane na svém místě. `houpe` = výřez pozadí, který se kývá kolem osy (větvička, nebo celé hnízdo i s tvorem).
- `TYPY`: předpis typu v čase (kamera, tvor, oči, křídla, částice, zvuky). Nový typ je nový předpis a řádky v `ZAZITKY`.
- Obrys tvora se měří z jeho obrázku, takže velikost, střed i hladina sedí každému druhu a fázi bez tabulek.
- Voda před tvorem je týž kus pozadí místa s obloukem kolem těla. Kývající se větev a hnízdo jsou také výřez pozadí s měkkým okrajem, přední okraj hnízda je obrázek `-predek` domova. Listí, pyl, déšť a slunce jsou z CSS. Žádné nové obrázky. Pohyb jen `transform` a `opacity`.
- Test `tests/nest-zazitek-ui.test.js`, v prohlížeči `tests/e2e-nest-zazitek.test.js`.

### Plynulost

Měřeno 29. 12. 2026 ze záznamu skutečně vykreslených snímků při čtyřikrát zpomaleném procesoru: axolotl průměr 16,7 až 16,8 ms, nejdelší mezera 32 až 37 ms (dřív 68 až 80 ms). Pomohlo, že částice vznikají až těsně před svou chvílí a po doběhnutí se odstraní. Přiblížení scény, maska hladiny ani kapky se v měření výrazně neprojevily, nejvíc stojí vrstvy tvora. Starší čísla 48 až 180 ms zkreslila zátěž stroje a měřicí smyčka `requestAnimationFrame`. Druhá dávka stejným postupem: nejdelší mezera kos 31 ms, stehlík 19 ms, kakadu 30 ms, užovka 25 ms (koupání v témže běhu 40 a 45 ms). Skutečný slabý telefon změřený není.

### Zvuky

Vybrané nahrávky z oddílu 96: `hnizdo-kridla` a `hnizdo-koupel` pro ptáky, `pohyb-splouch` a `pohyb-bublinky`. Nahrávka křídel má náběh 0,3 s a koupel nejsilnější cákanec po 0,65 s, proto začínají o to dřív a údery sednou na mávnutí a do vody. Pro koupání se nic nového negenerovalo (0 kreditů). Vypnuté zvuky v nastavení platí i tady.

Druhá dávka má čtyři nové zvuky prostředí z ElevenLabs (29. 12. 2026, model `eleven_text_to_sound_v3`, 5 s, `prompt_influence` 0,5, každý jednou). Cena 8,33 kreditu za zvuk, dohromady **33 kreditů**. Hotové zvuky prostředí z duelu mají jen 1,6 až 1,9 s, na čtyřvteřinovou scénu nestačí.

| soubor | flow | prompt |
|---|---|---|
| `zazitek-vitr` | `OvnCeVwvFiVLP5KiAvlu` | Gentle gust of wind swaying a leafy tree crown, leaves rustling in two soft waves, a thin branch creaking quietly, close-mic, no birds, no music, slowly fading out into complete silence, long natural decay |
| `zazitek-dest` | `AidOHmpxyCkCarTISjhG` | Warm tropical rain shower starting quickly, big drops tapping on broad jungle leaves, close-mic, no thunder, no animals, no music, rain easing off to a few last drops and slowly fading out into complete silence, long natural decay |
| `zazitek-louka` | `DY3Kyxphye0dcOpjzvXV` | Sunny flower meadow, one soft bumblebee buzzing past from flower to flower, light breeze in the grass, close-mic, no birds, no music, slowly fading out into complete silence, long natural decay |
| `zazitek-slunce` | `EwrLLysVXcy5iQHwceoe` | Hot sunny afternoon by an old stone wall, a few crickets chirping softly in dry grass, calm and warm, close-mic, no birds, no music, slowly fading out into complete silence, long natural decay |

- Úprava: bez hlubokého dunění (déšť pod 180 Hz, vítr a louka pod 90 Hz), 3,8 s, dozvuk 0,9 s, `scripts/zvuky-uprav.py`. Cvrčci přišli velmi tiše a v šumu, zůstaly z nich jen tóny nad 6 kHz s potlačeným šumem.
- Stahují se jen k tvorovi, který takový zážitek má. S koncem animace i při přeskočení se ztlumí (`Sound.hush`, `zvuky.js stop`), takže krátká podoba nenechá znít celé čtyři vteřiny.
- Ve větru se pták ozve svým hlasem (`hlas-<druh>`), při letu zní `hnizdo-kridla`.

## Plán (schváleno 29. 12. 2026, stavba od 3. 1. 2027)

- Zážitky dostanou všichni tvorové, i sovy na stromě. Každý tvor má tři, střídají se a dva dny po sobě není stejný.
- Společné základy (vítr, déšť, koupel, slunění a další), výjimeční tvorové navíc vlastní (dráček poklad, pták Noh let nad oblaka).
- Pohyb se řídí polohou tvora na obrázku: kdo stojí, skáče nebo letí, kdo leží, je stočený, sedí nebo plave, dostane pohyb vhodný pro svou polohu (klouzání, převalení, protažení, kývání). Poloha se určí pro každý druh a fázi podle obrázku a hotový zážitek se zkontroluje na pásu snímků u každého druhu ve všech fázích.
- Pořadí: hýl, pták Noh, wyverna a dráček, potom po skupinách ostatní.
- Po zážitcích (přání uživatele 29. 12. 2026): nové reakce na klepnutí na tvora, originálnější a podle druhu, polohy, fáze a povahy.

**Přibylo 30. 12. 2026:** zážitek má zatím jen obrázek a text, animaci je potřeba dodělat i pro nové domovy Bažina (Hydra), Sad se zlatými
jablky (Ohnivák), Vodopád v soutěsce (čínský drak) a Ostrovní les (dodo) a pro baziliška v Hradní zřícenině, Bennu v Pouštní oáze
a origami ptáčka ve Vynálezcově dílně. Želvička má od 30. 12. 2026 Čtyřlístkovou louku a péči Hledat čtyřlístek, také zatím bez animace.

### Živá prostředí hnízd (přání uživatele 30. 12. 2026, zatím plán)

Prostředí má působit jako živá příroda, ne jako obrázek. Zkouška na dvou základních hnízdech: dub a lípa u potoka. Nejdřív krátké video ke schválení, pak teprve ostatní domovy podle jejich prostředí.

1. **Pohyb samotného obrázku** (bez nových obrázků): vítr ve vlnách, tedy klid a sem tam poryv zleva doprava, listy u kraje víc a kmen stojí. Potok teče kolem kamenů, odlesky a odraz měsíce se vlní. Světlo mezi listím se posouvá, přes měsíc občas přejde mrak. Vrstvy se při přejetí prstem posunou každá jinak.
2. **Občasné události** nepravidelně po 20 až 60 s: padající list, veverka, brouček, netopýr, včely u květů, motýl, vážka, list na potoce, žába. Tvor se za nimi podívá. Asi 8 malých obrázků.
3. **Proměny dne:** ranní mlha, déšť, duha, jinovatka a sníh.
4. **Zvuky:** dlouhý podklad místa ze dvou vrstev různé délky, aby se spojení neopakovalo stejně, a k němu víc jednotlivých zvuků v náhodných rozestupech (ptáci, cvrčci, žába, datel, zapraskání větve). Zašumění listí zní zároveň s poryvem v obrázku. Ve dne, za soumraku a v noci jiná sada. Ztiší se při hlasu tvora a zážitku, vypíná se s ostatními zvuky a na pozadí mlčí.

Nic nezakryje tvora ani tlačítka. Slabší telefon dostane jednodušší pohyb, při omezených animacích zůstane klidný obrázek.

**Doplnění 30. 12. 2026:** hráč chce časem rozpohybovat **všechna** hnízda, „tam třeba i ten vodopád za drakem by měl padat fakt“. Pohyb musí vypadat skutečně, jednoduché kreslené tvary odmítl. Pořadí: ukázka dubu a lípy, po schválení ostatní. Vodopád v soutěsce bude opravdu padat (proudy vody posouvané v masce vodopádu, tříšť a mlha dole, kruhy na jezírku). Hotové první kousky: hladina (oddíl 199) a sníh (oddíl 200).
