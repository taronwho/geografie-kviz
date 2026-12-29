## 131. Hnízdo: záložky péče nahoře i dole, vlastní ikonky (27. 12. 2026)

Uživatel si z návrhů (oddíl 130.2, rozvržení A) vybral: „Co kdyby to bylo nějak takhle, ale aniž by se zmenšovalo pole s tvorem? Spíš třeba trochu zmenšit ty věci, kterými se o něj stará hráč, a bez tlačítka postarat se o vše“ a z podob pak „asi varianta 1, ale vytvořil bych originální ikonky pro každou záložku“.

### Jak to vypadá

- **Nahoře pět povinných potřeb**: Nakrmit, Vykoupat, Pohrát, Napojit, Uspat (uspání poslední od 29. 12. 2026, přání uživatele, robot Namazat, vejce jen Zahřát). Ikonka, název a zelený ukazatel, hotová má pečeť. **Léky** jsou jen při nemoci, první zleva a červeně.
- **Zespodu na stejné polici visí nepovinné záložky**, vždy jen ty, které mají dnes smysl: Uklidit (nejdřív 4 dny po úklidu, `extrasOf`), Učit se (nejdřív za 2 dny), Zahřát (jen v zimě, tučňák má hlášku, tvorové pod vodou místo toho Odhrnout, oddíl 150), Užít si (speciální domovy), Hlídání (babička sova) a Posílit (jen když hráč má posilovač pro tohoto tvora). Pořadí drží `ORDER`. Spěchající úklid (`mess` 3 a víc) má červený lem, hotová záložka je mechová s pečetí.
- Dřívější společná záložka Navíc zanikla. Dolů patří každá potřeba navíc zvlášť, ať je z názvu hned vidět, co se tam dělá.
- **Žádná čísla na záložkách.** Uživatel se u návrhu ptal, co znamená „+2 +1“. Odměna je proto napsaná slovy vedle karty: „Dostaneš 2 peříčka.“ (`noteText`).
- **Karty jsou nižší**: obrázek vlevo s počtem v rohu, název a popisek vedle něj. Vejdou se dvě a kousek třetí, řada se posouvá uvnitř.
- Vpravo v nadpisu je místo stálého „Táhni na dráčka“ to, co dnes poroste: „Dnes poroste Moudrost“, u dvou vlastností „Poroste Moudrost a Pouto“ (`Nest.skillsView`, jen vlastnosti, které ještě rostou). Nápověda k přetažení je jen u nováčka: dokud nic nepřetáhl a nemá dospělého tvora (`Nest.dragHintFor`, `nap.tazeni`, přes účet).
- Prázdná záložka: krátká věta, Koupit a Tržnice jen obrázkem, vše v jednom řádku.
- Tlačítko „Postarat se o vše“ schválně není.

### Pole s tvorem se nezmenšilo

Oddíl `.hn-inv` má pevnou celkovou výšku 11,45 rem (na nízkém displeji 10,5 rem), stejnou jako dřív, police uvnitř vyplní zbytek. Scéna má dál 364×368 px na 390×780 a 342×255 px na 360×640. Od pěti spodních záložek je ikonka nad názvem, do čtyř vedle něj (`MANY`).

### Kód

- `nest-zalozky-ui.js`: `tabsOf` (které záložky), `defaultTab` (nemoc, první nesplněná potřeba, první čekající záložka dole), `growsText`, `create(ctx)` → `topHtml`, `bottomHtml`, `noteHtml`. Karty skládá dál `nest-ui.js` (`invCards`).
- Po splnění potřeby navíc přejde police na další nesplněnou potřebu, stejně jako u povinných.
- Nová potřeba navíc = řádek v `Nest.EXTRA_NEEDS`, místo v `ORDER`, ikonka `zalozka-<id>.webp` (oddíl 122 obrázků) a barva `hn-cat-<id>` ve světlém i tmavém režimu. Hlídá `tests/nest-zalozky.test.js`.
- Pravidla péče, odměny ani schéma se nezměnily.
