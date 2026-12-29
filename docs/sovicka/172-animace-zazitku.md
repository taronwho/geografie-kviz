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

- Celá 4 s (pod vodou 3,7 s): kopie scény se prolne na stejném místě, kamera přijede k vodě, tvor skočí ze svého pelíšku, voda mu zakryje spodek těla, stříkance a kruhy, plavání nebo potopení, oklepání s kapkami (ptáci a vážka zvednou křídla), spokojený výraz a prolnutí zpět.
- Krátká 1,5 s: rovnou skok do vody, stříkance a oklepání.
- Celá je jen první za den bez ohledu na tvora a zážitek (`mudrlant.zazitekDen`, jen v telefonu).
- Omezit pohyb: tvor sedí ve vodě a usmívá se, scéna se jen prolne (1,9 s).
- Klepnutí kamkoli nebo klávesa animaci ukončí. Tlačítko mimo scénu při tom udělá i svoji práci, ve scéně klepnutí jen přeskočí.
- Péče a peříčka se zapíšou před začátkem animace. Překreslení obrazovky na stejném místě animace přečká, odchod jinam ji uklidí.

### Jak je to postavené (`nest-zazitek-ui.js`, `src/input.css` `.hn-zz-*`)

- `ZAZITKY`: obrázek zážitku z `Nest.careOf` (`zazitek-…`) → typ, místo a kousek (`plavani`, `preklop`, `ponor`, `brod`), případně podle druhu.
- `MISTA`: kde je v obrázku místa voda a kam ji kamera přiveze.
- `TYPY`: předpis typu v čase (kamera, tvor, oči, křídla, částice, zvuky). Nový typ je nový předpis a řádky v `ZAZITKY`.
- Obrys tvora se měří z jeho obrázku, takže velikost, střed i hladina sedí každému druhu a fázi bez tabulek.
- Voda před tvorem je týž kus pozadí místa s obloukem kolem těla. Žádné nové obrázky. Pohyb jen `transform` a `opacity`.
- Test `tests/nest-zazitek-ui.test.js`, v prohlížeči `tests/e2e-nest-zazitek.test.js`.

### Zvuky

Vybrané nahrávky z oddílu 96: `hnizdo-koupel` a `hnizdo-kridla` pro ptáky, `pohyb-splouch` a `pohyb-bublinky`. Nic nového se negenerovalo (0 kreditů). Vypnuté zvuky v nastavení platí i tady. Dokud soubory v aplikaci nejsou, je animace bez nich.
