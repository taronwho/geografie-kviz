## 172. Animace zážitku v Hnízdě: koupání u vody (zkouška, 29. 12. 2026)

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

Ostatní zážitky mají dál dosavadní reakci. Nepatří sem déšť v pralese, lov z větve a do vaku, dívání na hladinu ani stín v oáze.

### Průběh

- Celá 4 s (pod vodou 3,7 s): kopie scény se prolne na stejném místě, tvor se přesune k vodě a kamera s ním, voda mu zakryje spodek těla, stříkance a kruhy, plavání nebo potopení, oklepání s kapkami, spokojený výraz a stejnou cestou zpět do pelíšku.
- Přesun (přání uživatele 29. 12. 2026, ptáci mají mávat): alkoun, kachna, labuť, plameňák a vážka letí a střídají složená a zvednutá křídla ve svém rytmu (`LETCI`), před letem se otočí po směru (`HLEDI`). Holátko bez vrstvy křídel (1. fáze) skočí obloukem. Mládě alkouna skočí z útesu do moře, zpět nevyletí a scéna se jen prolne. Ostatní dojdou nebo sklouznou nízko při zemi.
- Krátká 1,5 s: ptáci přiletí s máváním, holátko skočí, ostatní vklouznou ze strany. Pak stříkance a oklepání.
- Celá je jen první za den bez ohledu na tvora a zážitek (`mudrlant.zazitekDen`, jen v telefonu).
- Omezit pohyb: tvor sedí ve vodě a usmívá se, scéna se jen prolne (1,9 s).
- Lehčí podoba na slabém telefonu: méně kapek a hladina bez masky, pohyb i délka stejné. Zapne se při nejvýš 2 GB paměti nebo 2 jádrech, nebo když se minulá celá animace trhala (přes 34 ms na snímek, `mudrlant.zazitekLite`), a sama se vypne pod 20 ms.
- Klepnutí kamkoli nebo klávesa animaci ukončí. Tlačítko mimo scénu při tom udělá i svoji práci, ve scéně klepnutí jen přeskočí.
- Péče a peříčka se zapíšou před začátkem animace. Překreslení obrazovky na stejném místě animace přečká, odchod jinam ji uklidí.

### Jak je to postavené (`nest-zazitek-ui.js`, `src/input.css` `.hn-zz-*`)

- `ZAZITKY`: obrázek zážitku z `Nest.careOf` (`zazitek-…`) → typ, místo a kousek (`plavani`, `preklop`, `ponor`, `brod`), případně podle druhu.
- `MISTA`: kde je v obrázku místa voda a kam ji kamera přiveze.
- `TYPY`: předpis typu v čase (kamera, tvor, oči, křídla, částice, zvuky). Nový typ je nový předpis a řádky v `ZAZITKY`.
- Obrys tvora se měří z jeho obrázku, takže velikost, střed i hladina sedí každému druhu a fázi bez tabulek.
- Voda před tvorem je týž kus pozadí místa s obloukem kolem těla. Žádné nové obrázky. Pohyb jen `transform` a `opacity`.
- Test `tests/nest-zazitek-ui.test.js`, v prohlížeči `tests/e2e-nest-zazitek.test.js`.

### Plynulost

Měřeno 29. 12. 2026 ze záznamu skutečně vykreslených snímků při čtyřikrát zpomaleném procesoru: axolotl průměr 16,7 až 16,8 ms, nejdelší mezera 32 až 37 ms (dřív 68 až 80 ms). Pomohlo, že částice vznikají až těsně před svou chvílí a po doběhnutí se odstraní. Přiblížení scény, maska hladiny ani kapky se v měření výrazně neprojevily, nejvíc stojí vrstvy tvora. Starší čísla 48 až 180 ms zkreslila zátěž stroje a měřicí smyčka `requestAnimationFrame`. Skutečný slabý telefon změřený není.

### Zvuky

Vybrané nahrávky z oddílu 96: `hnizdo-kridla` a `hnizdo-koupel` pro ptáky, `pohyb-splouch` a `pohyb-bublinky`. Nahrávka křídel má náběh 0,3 s a koupel nejsilnější cákanec po 0,65 s, proto začínají o to dřív a údery sednou na mávnutí a do vody. Nic nového se negenerovalo (0 kreditů). Vypnuté zvuky v nastavení platí i tady.
