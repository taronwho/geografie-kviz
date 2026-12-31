## 110. Hádej, kde jsem a Hádej, co jsem: hratelnost po hlášení hráče (24. 12. 2026)

Hlášení hráče 24. 12. 2026 (dva snímky z telefonu s otevřenou klávesnicí):

1. „Nová nápověda skočí vždycky tak, že se to skryje a musím scrollovat.“ (Hádej, kde jsem)
2. „Tady to nabízí část státu jako nejlepší nápovědu, a přitom už vím, že je to v Londýně.“ (Hádej, co jsem)

### Nová nápověda je vždy vidět

- **Nejnovější nahoře.** Nápovědy v Hádej, kde jsem se ve hře řadí od nejnovější, stejně jako stopy v Hádej, co jsem. Ve výsledku zůstávají
  od první. Číslo na pečeti a papír patří k nápovědě (třída `hadej-papir-N`), pořadí v seznamu je nemění.
- **Proč se dřív schovala:** po každém tipu se překreslila celá obrazovka i s políčkem. Klávesnice se zavřela a hned otevřela, posun na novou
  nápovědu se spočítal pro vysoký seznam a klávesnice ho pak zmenšila.
- **Políčko tipu se nepřekresluje** (`swapPlay` v `hadej-ui.js`): po tipu nebo otázce se vymění všechno kromě formuláře, takže klávesnice
  zůstane, jak byla. Potvrzení Vzdát zachová i rozepsaný tip a posunutý seznam (`keepScroll`), dřív se tip smazal.
- **Klepnutí na Tipnout nebo na místo v nabídce** nevezme políčku fokus (`holdFocus`), klávesnice tedy mezi tipy neposkakuje.
- **Hádej, co jsem po otázce klávesnici neotevírá**, fokus se nikam nevynucuje.

### Obrazovka s otevřenou klávesnicí

Telefon hráče má s klávesnicí k dispozici asi 360 × 469 px, z toho 73 px zabere lišta aplikace.

| Hra | Do výšky | Co se skryje | Proč to nevadí |
|---|---|---|---|
| Hádej, kde jsem | 620 px | zalepená obálka s další nápovědou | kolik nápověd zbývá, píše hlavička (nápověda 5 z 8) |
| Hádej, co jsem | 520 px | karta s poslední odpovědí | stejná odpověď je hned pod ní první ve stopách, čtečka obrazovky kartu čte dál |
| Hádej, co jsem | 520 px | prázdná nástěnka na začátku | žádná stopa na ní ještě není |

Bez toho se v Hádej, co jsem hlavička posunula pod lištu a na stopy zbylo 60 px.

### Po známém městě žádná otázka na polohu

- Od hádanky **25. 12. 2026** (`QUESTIONS_V4_FROM` v `hadej-co.js`), ve volné hře a v archivu hned po nasazení. Hádanka 24. 12. má nabídku jako dřív,
  aby se nikomu nezměnila uprostřed hraní.
- Jakmile hráč ví, ve kterém městě věc je (otázka na město, nebo tip, který ho prozradil), zmizí Kontinent, V Evropě, V Česku, EU, Soused, Část státu,
  strany od Prahy, jižní polokoule, tropy a Praha (`needless` a `AFTER_CITY` v `hadej-co-nabidka.js`). Místo nich se nabídnou otázky, které ještě něco řeknou.
- Dvě města jsou ve hře ve dvou státech (Řím s Vatikánem, anglický a americký Richmond), tam zůstává otázka na stát.
- Body ani přehrání uložených her se nemění: skrytá otázka se jen nenabízí.

### Testy

`tests/e2e-hadej.test.js` (hra na 360 × 469: nejnovější nápověda i stopa je celá vidět po každém tipu, políčko je pořád totéž a má fokus, rozepsaný
tip přežije Vzdát, nic nepřetéká), `tests/hadej-ui.test.js` a `tests/hadej-co-nabidka.test.js` (všechny věci s městem, hádanka 24. 12. beze změny).

### Odkaz na Wikipedii (31. 12. 2026)

Uživatel: „Tady by mělo jít prokliknout na odkaz na wikipedii o dané věci.“ Ve výsledku obou her je vedle Zápisu hádanky (Co jsem) a Mapy tipů
s Nápovědami (Kde jsem) tlačítko Wikipedie. Data mají jen číslo položky Wikidat, proto odkaz vede přes přesměrování
`Special:GoToLinkedPage/cswiki/<číslo>` rovnou na český článek (`wikiHtml` v `hadej-ui.js`). Během hádání odkaz není.
