## 43. Zásoba: k čemu věc je, a posilovače v Tržnici (11. 12. 2026)

Dvě přání hráče z 11. 12. 2026.

### Posilovače a lékárnička v Tržnici za 80 peříček

„Posilovače a lékárničku ať jde koupit v Tržnici za 80 peříček.“

- **Cena**: lékárnička, zlatý pamlsek, vitamíny a teplý kámen mají v `Nest.ITEMS` `price: 80`, takže jsou v `MARKET_ITEMS`
  a `buyItem` je prodá. Babička sova (`pomocnik-babicka-sova`) se dál nekupuje (hlídání zdarma 2× ročně, jinak vzácná věc).
- **Kde**: Tržnice › Zboží › **Lékárna** (dřív karta Léky, `MARKET_CATS` id `leky`): léky, lékárnička a posilovače. 11 dlaždic
  ve 3 sloupcích, stejně jako Jídlo, vejde se bez posouvání na 360×640. Lékárnička a posilovače mají zlatý rámeček (`hn-rare`),
  ostatní léky červený (`hn-cure-ring`); věta pod mřížkou: „Léky jsou v červeném rámečku, lékárnička a posilovače ve zlatém.
  Posilovač jde dát jeden za den.“ Nákup jako u jiných věcí s oknem Koupit (k čemu věc je, cena). Strop běžných věcí
  (oddíl 40) se jich netýká.
- **Prodej se nemění**: `itemSellPrice` bere hodnotu `SELL_VALUE` přednostně před cenou z Tržnice (`SELL_VALUE[id] || price`),
  takže lékárnička se prodá dál za 18 a posilovače za 14 (ne 56). Prodej vzácné věci se potvrzuje zaškrtnutím vždy.
- **Pořád jeden posilovač za den** (`Nest.boost`, `c.boost`): koupí se nic nezrychlí víc než o den denně.
- **Odměny beze změny**: týdenní vzácná věc (`BETTER_POOL`), talenty strážců, Mudrlant i Burza (věci v ceně podle id, ne podle
  ceny v Tržnici) zůstávají, jak byly.
- **Prázdná záložka Posilovače**: „Posilovač přidá mláděti den růstu, takže dospěje o den dřív. Za hraní přichází zhruba jednou
  za týden, v Tržnici stojí 80 peříček.“ a tlačítko Tržnice (koupě až po potvrzení tam, ne rovnou z police). Tip *Posilovače*
  končí „koupit je jde v Tržnici v Lékárně“.

### Klepnutí na věc v Zásobě ukáže, k čemu je

„Ať když kliknu na cokoli v zásobě, ukáže se k čemu to je.“

- **Okno Zásoba** (Víc › Zásoba, nový modul `nest-zasoba-ui.js`, dřív `openItems` v `nest-trznice-ui.js`): každá věc je
  tlačítko (`data-zasoba-item`). Pod mřížkou nově „Klepni na věc a uvidíš, k čemu je.“
- **Okno věci** (`data-zasoba-detail`): název, velký obrázek, druh (Běžná věc, Lék, Vzácná věc, Výbava, Výzdoba, Materiál na
  stavbu), „Máš N×“, cena v Tržnici (jen u věcí, které se teď prodávají) a k čemu věc je (`purpose`): popis z `ITEMS.note`,
  u léku podle čeho se nemoc pozná, u péče, kterou potřebu splní (a peříčko navíc), věc jen pro některé druhy, kam jde ozdoba.
  Stejný text ukazuje okno Koupit v Tržnici.
- **Akce** (`detail`, jen kde nějaká je): posilovač **Dát posilovač** hned (jen ten, který se hodí: vejce teplý kámen, mládě
  vitamíny či zlatý pamlsek), jídlo, péče, hračky a léky **Použít** (zavře okno a přepne na jejich záložku pod scénou, hláška
  „<věc>: přetáhni na tvora, nebo klepni.“), babička sova **Hlídání**, ozdoba **Výzdoba**. Materiál a věc pro záložku, která
  teď není (třeba krmení u vejce), akci nemají. **Zpět** vrátí do Zásoby.
- **Popis má každá věc**: jídlo, péče, hračky a léky, které ho neměly, dostaly krátký `note` (např. Žížalky „Čerstvé žížalky,
  oblíbená ptačí svačina.“, Bylinkový čaj „Teplý bylinkový čaj, vyléčí bolení bříška.“). Hlídá to test.
- **Testy**: `tests/nest-zasoba.test.js` (popisy, ceny, prodej, nákup posilovače, akce v okně věci) a
  `tests/e2e-nest-zasoba.test.js` (okno věci na 360×640 a 390×780, světlý i tmavý režim, Dát posilovač, Lékárna v Tržnici).
