## 20. Inventář pod scénou: záložky potřeb (30. 11. 2026)

Přání hráče, vybraný návrh 3 „Záložky potřeb“ (`nest-ui.js` `invHtml`, `SHELVES`, vzhled `src/input.css` `.hn-itab`, `.hn-card`, testy
`tests/e2e-nest.test.js`). Zásoby se používají přímo na hlavní obrazovce Hnízda i Vánočního krmítka, bez oken:
- **Řádek „Co dnes potřebuje 0/4“ je přepínač inventáře.** Pod ním jsou záložky **Nakrmit, Vykoupat, Pohrát, Uspat** (podle
  dnešního seznamu péče tvora; vejce má jen **Zahřát**), **Léky** a **Posilovače**. Záložky potřeb si nechaly dosavadní zelené
  ukazatele (drážka, mech/med/jantar/šípek s texturou, plynulé plnění) a stav splněno (mechová dlaždice s pečetí, která se
  odškrtne); Léky a Posilovače mají místo ukazatele odznak s počtem kusů, Léky při nemoci šípkový lem. Vybraná záložka splyne
  s policí pod ní (papír, v tmavém režimu dřevo) a má nahoře proužek barvy druhu. Vpravo v řádku „Táhni na sovičku“ (hýlka, vejce…).
- **Výchozí záložka**: při nemoci Léky, jinak první nesplněná potřeba. Po splnění potřeby (nebo po léku) inventář sám přejde na
  další nesplněnou. Volba záložky platí, dokud hráč neodejde k jinému tvorovi; přepnutí nepřekresluje scénu (tvor dál dýchá).
- **Karty věcí**: obrázek, název, počet a účinek („Hlad +1 · peříčko navíc“, „Na rýmu“, „Na každou nemoc“, „Dospěje o den dřív“ (dřív „Růst o den navíc“),
  „Líhnutí o den dřív“, „Hlídá až 14 dní“), rámeček podle vzácnosti (běžná, lék, vzácná zlatě). Lék, který teď pomůže, je první
  a svítí; nepomůže-li žádný z mých, první karta nabídne koupi toho správného. Hotová péče („Na dnes hotovo“) a nepoužitelná věc
  jsou zašedlé a klepnutí řekne proč (od 14. 12. 2026 kartou zatřese a důvod ukáže v bublince u karty, oddíl 48). Pohrát a Uspat po splnění nabídnou „Pohladit znovu“ / „Uspat znovu“ zdarma a věci se
  nespotřebují (oddíl 17); Pohrát má vždy i „Pomazlit se“ zdarma.
- **Přetažení i klepnutí**: kartu jde chytit prstem či myší a pustit na tvora (stejná logika jako lék přetažením: zvednutí, záře,
  tvor zvedne hlavu, let do tvora, minutí → návrat na kartu); klepnutí je záloha. Puštění udělá totéž co klepnutí: péče se
  svou animací a peříčky, lék s úlevou, posilovač, u babičky sovy okno hlídání s potvrzením. Karty mají `touch-action: pan-x`:
  přejetí do strany posouvá **řádek karet uvnitř police** (stránka se neposouvá, čtvrtá karta vykukuje), tah nahoru věc zvedne.
- **Prázdná záložka**: krátká výzva, kde věc vzít („Nic k jídlu. Krmení dávají Kvíz dne a Dnešní otázky, nebo je v Tržnici.“),
  koupě té nejlevnější rovnou z police a tlačítko Tržnice. Posilovače mají jen tlačítko Tržnice (od 11. 12. 2026 je
  Tržnice prodává za 80 peříček, oddíl 43).
- **Kategorie, které nedávají smysl, se skryjí**: vejce nemá Nakrmit, Vykoupat, Pohrát ani Uspat; v Posilovačích je u vejce jen
  teplý kámen, u vylíhnutého tvora jen vitamíny a zlatý pamlsek. Babička sova je v záložce Navíc (viz níže). Dospělý tvor
  a hlídání babičkou inventář nemají (nic nepotřebují).
- **Nový druh věcí**: věc patří do záložky podle `Nest.ITEMS` – `need` → záložka té potřeby (např. pamlsek s `need: 'hlad'` se
  ukáže pod Nakrmit bez úprav UI; barevné pamlsky z oddílu 19 tam jsou, karta ukáže „Hlad +1 · k modré a fialové“, nebo „jen chutná“), `cure` → Léky, `boost` → Posilovače, `sit` → Navíc. Úplně nový druh = řádek v `SHELVES` (id, název,
  ikona, které věci, co karta udělá) a barva třídou `hn-cat-<id>`.
- **Zrušeno**: košík Zásoba na scéně, okno výběru předmětu (Nakrmit…), lišta nemoci s tlačítkem Podat lék a pruh „Vejce hřeje
  pletená dečka“. **Zásoba ve Víc** zůstala jen jako přehled všeho (i věcí, jejichž záložka teď není vidět) s vysvětlením, že se
  věci používají v záložkách. Od 11. 12. 2026 klepnutí na věc ukáže, k čemu je, a akci (oddíl 43, `nest-zasoba-ui.js`).
- **Telefon**: vše se vejde bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu, scéna s tvorem zůstane velká (aspoň
  38 % výšky displeje), záložky v jednom řádku, texty se nezkracují (zalomí se, jednopísmenné předložky drží se slovem). Animace
  jen transform a opacity (karty po přepnutí záložky vyjedou, léky se pohupují); při „omezit pohyb“ nic nejede.
- **Tipy Mudrlanta**: Zásoba pod obrázkem, Lék přetažením a Péče přetažením mluví o záložkách.
- **Co dělají posilovače (přání hráče 10. 12. 2026)**: „Hráči by se měli dozvědět, co dělají vitamíny a zlatý pamlsek.“ Podle
  `Nest.boost`: vitamíny i zlatý pamlsek přidají vylíhnutému mláděti před dospělostí den růstu (`c.boost`), takže dospěje o den
  dřív; teplý kámen přidá den vejci, vylíhne se o den dřív. Každý tvor dostane nejvýš jeden posilovač za den (i vejce), nemocný
  až po léku. Vitamíny a zlatý pamlsek dělají totéž (liší se jen obrázkem a tím, odkud přicházejí).
  - **Popisy v `ITEMS`**: vitamíny a zlatý pamlsek „Mládě vyroste o den navíc, takže dospěje o den dřív. Jen jeden posilovač za
    den.“, teplý kámen „Vejce se vylíhne o den dřív. Jen jeden posilovač za den.“ (dřív „Sovička vyroste o den navíc.“).
  - **Karta**: účinek „Dospěje o den dřív“ (vitamíny, zlatý pamlsek), „Líhnutí o den dřív“ (teplý kámen). S posilovačem v zásobě
    je za kartami ještě karta **K čemu jsou** (ikona i, „Klepni“, `data-card-how`): klepnutí řekne (Mudrlant v bublině ve scéně,
    oddíl 48) „Vitamíny i zlatý pamlsek
    přidají mláděti den růstu, takže dospěje o den dřív. Jeden posilovač za den.“, u vejce „Teplý kámen přidá vejci den, takže se
    vylíhne o den dřív. Jeden posilovač za den.“ (`BOOST_HOW`). Od 11. 12. 2026 (přání hráče) jen do prvního klepnutí, pak natrvalo
    zmizí (`nap.posilovace` ve stavu Hnízda, přes účet; oddíl 42).
  - **Prázdná záložka**: „Posilovač přidá mláděti den růstu, takže dospěje o den dřív. Za hraní přichází zhruba jednou za týden,
    v Tržnici stojí 80 peříček.“ (u vejce začíná „Teplý kámen vylíhne vejce o den dřív.“) a tlačítko Tržnice (od 11. 12. 2026,
    dřív „Posilovače jsou vzácné věci, za hraní přicházejí zhruba jednou za týden.“ bez Tržnice; oddíl 43).
  - **Hláška po použití**: u sovy „Sovička povyrostla o den. Dospěje o den dřív.“, u jiného tvora „<jméno> povyrostl(a) o den. Dospěje o den dřív.“,
    u vejce „Vejce je o den blíž k líhnutí. Další posilovač zase zítra.“
- **Babička sova v Navíc (přání hráče 11. 12. 2026)**: „Babička sova by měla být spíš v Navíc než v Posilovačích.“ Karta
  hlídání (`pomocnik-babicka-sova`, akce `sit`, klepnutí i přetažení otevře okno hlídání jako dřív) je teď v záložce **Navíc**
  za potřebami navíc (`nest-ui.js` `sitCards`), u vejce i u mláděte. Ukáže se, když je babička v zásobě, nebo zbývá hlídání
  zdarma („Zdarma ještě 2×“); pak je záložka Navíc vidět, i když dnes žádná potřeba navíc není. Do odznaku Navíc se nepočítá
  (odznak dál ukazuje jen potřeby navíc, které dnes čekají). **Posilovače** mají jen posilovače (vejce: teplý kámen; mládě:
  vitamíny, zlatý pamlsek); odznak počítá jen je a prázdná záložka ukazuje dosavadní text. Karta K čemu jsou o babičce nemluví.
