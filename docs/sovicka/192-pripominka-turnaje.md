## 192. Připomínka neodehraného zápasu ve hře a stejně velké okno profilu tvora (30. 12. 2026)

**Připomínka turnaje** (přání uživatele: „Ve hře ať to vyskočí aspoň třikrát denně, dokud to neodehraje“, `turnaj-pripominka.js`):

- Okno na úvodu ukáže obrázek a jméno soupeře, název kola, kdy kolo končí a tlačítka Později a Hrát (u rozehraného zápasu Hrát dál).
- Vyskočí hned při prvním otevření hry v den kola a pak vždy nejdřív po hodině, nejvýš třikrát. Od 19:00 se ukáže ještě jednou. Po odehrání už nepřijde.
- Platí pro týdenní i speciální turnaj. Kdy okno bylo, si pamatuje telefon (`mudrlant.turnajPripominka`: zápas, den, počet, čas, večer). Nový zápas nebo nový den začíná znovu.
- Ukáže se jen na hlavní obrazovce, nikdy uprostřed otázky ani přes jiné okno. Kvůli připomínce se zápasy načtou i mimo záložku Soupeři, nejvýš jednou za 5 minut.
- Zpráva serveru `unplayed` (večer od 19:00) se už jako vlastní okno neukazuje, jen se označí jako přečtená. Upozornění do telefonu se nemění.
- Automatické testy okno vidí jen s `window.__mudrlantTurnaj`.

**Okno profilu tvora** (hlášení uživatele: okna mají různé velikosti a při přepínání to působí divně, `nest-sbirka-ui.js` `evenTabs`):

- Na všech záložkách je okno stejně vysoké. Portrét, řádek záložek i tlačítka dole stojí na místě.
- Při otevření profilu se každá záložka změří. Portrét je na všech stejně velký, a to největší, se kterým se všechny vejdou bez posouvání. Okno má výšku té nejdelší.
- Když se nevejde hlavička se štítky Parťák a Strážce, schovají se na všech záložkách. Měří se znovu jen při změně velikosti displeje nebo když se doplní záložka Duel.
