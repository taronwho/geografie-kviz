## 199. Kapky a kruhy na hladině (30. 12. 2026)

Kruhy na vodě byly dřív nízké ovály s rovnými stranami, které se jen zvětšily a zmizely. Teď vlnu počítá `nest-voda.js`.

- **Průběh:** sem tam (většinou po 2,5–9 s, občas dvě rychle po sobě) dopadne kapka pokaždé na jiné místo, hladina se zhoupne a rozběhne se několik vln za sebou. Čelo postupně zpomaluje a vlny slábnou s časem i vzdáleností. Kapka je vidět 4,6 s, najednou jsou nejvýš tři a tři poslední místa se neopakují.
- **Obraz ve vlně:** výřez pozadí se bod po bodu posune podle sklonu vlny, takže se odlesky, kořeny a lekníny pod vlnou lámou. Svah ke světlu zesvětlí, odvrácený ztmavne. Mimo vlnu je plátno průhledné, šev proto nevzniká.
- **Pohled šikmo:** kruh je zploštělý na 30 % (`FLAT`).
- **Místa kapek:** vrstva `ripple` v `SCENE` (`nest-domovy-ui.js`), střed boxu a jeho šířka. Musí ležet celá na volné vodě, ne na břehu, květu ani hnízdě. Domovy: jezírko, laguna, lotos, potok, jezero, bažina, vodopád, pahorek a Tajemná tůňka. Útes kruhy nemá, moře je tam hluboko pod ním.
- **Výkon:** jeden snímek kapky trvá asi 1 ms, kreslí se nejvýš 30× za sekundu a mezi kapkami nic neběží. Na skryté stránce a při „omezit pohyb“ nekape.
