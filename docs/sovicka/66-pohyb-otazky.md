## 66. Pohyb otázky: okamžik odpovědi, verdikt, příchod otázky a razítko odznaku (20. 12. 2026)

Přání uživatele (20. 12. 2026): hezké profesionální animace, ale zachovat styl a nepřeplácat. Podle stylového průvodce vizuálu starších her
(méně, ale přesně, každý pohyb něco říká o ději hry) dostala nejčastější interakce aplikace vlastní okamžik odpovědi. Vše je v `app.js`
a v bloku „Odpověď a oslava“ v `src/input.css`.

### Okamžik odpovědi

- Po klepnutí na možnost se **stav zapíše hned** (`submitAnswer`: body, čas zápasu turnaje, statistiky, Kvíz dne, výzva i Víkend na server,
  uložená relace) a hned zazní zvuk. Čeká jen **vykreslení výsledku**: správně **450 ms**, špatně **600 ms**, při „omezit pohyb“ **200 ms**
  (`ANSWER_PAUSE`). Výsledek se vykreslí, jen když je hráč pořád u téže otázky (`holdResult`, kontrola obrazovky, kola a otázky).
- Zvolená **správná** možnost zezelená a krátce nadskočí (`ans-hop`, 280 ms), zvolená **špatná** zčervená a zatřese se (`ans-shake`,
  `chainShake` 420 ms) a **správná** se po chybě rozsvítí zeleně (`ans-lit`, záře přes `filter` 550 ms po 150 ms). Ostatní možnosti
  ztlumí. V rohu správné možnosti vyskočí fajfka, u zvolené špatné křížek (`ans-mark`, `modePop` 300 ms): tvar pomůže i bez rozlišení barev.
  Barvy jsou stejné jako v Bleskovce a Přežití (`ANSWER_TONE`), značky jsou absolutně v rohu, takže tlačítko nezmění rozměr.
- **Psaná odpověď:** okraj pole krátce zezelená, nebo zčervená a pole se zatřese. Pole a odeslání do výsledku nejdou použít.
- Během chvíle se na otázce nic dalšího nezmáčkne (Nevím, nápověda), posouvat jde. Lišta dole se ukáže až s výsledkem a oslavy (úroveň,
  odznak) počkají na výsledek (`answerReveal.held`), ať nezakryjí obarvené možnosti.
- Platí pro všechny hry s běžnou otázkou: trénink, Dnešní otázky, Učení a procvičování, Kvíz dne, Víkendový kvíz, výzva i zápas turnaje.
  **Boss týdne** obarví možnosti stejným pomocníkem (`markChoiceButtons`, výsledek zůstává na místě jako dřív, Nevím a vypršený čas jen
  rozsvítí správnou) a psaná odpověď v souboji nadskočí nebo se zatřese. **Bleskovka, Přežití a Půlnoční výzva** mají stejné barvy,
  značky i pohyb (časy z `modes.js` se nemění). Bez pauzy zůstává Nevím, otázka na mapě a číselné otázky.

### Verdikt výsledku

- Výsledek se jen krátce prolne (`res-in`, 200 ms, bez posunu), ať vynikne verdikt.
- Správně: sova vyskočí (`modePop` 300 ms) a štítek „+N XP“ i počítadlo bodů hry o 120 ms později.
- Špatně (i Nevím): sova se jemně skloní a vrátí (`verdictBow` 700 ms), rámeček Správná odpověď jednou měkce zazáří zeleně (1 s). Bez
  třesení, chyba už se ukázala na tlačítku.
- Pohyb jen při prvním vykreslení po odpovědi (`freshVerdicts`): překreslení výsledku (popis z Wikipedie, téma načtené později) ani
  znovu otevřený výsledek nic nepřehraje. Totéž platí pro značky fajfky a křížku na tlačítkách.

### Příchod otázky a nápověda

- Nová otázka přijede o 12 px zprava za 220 ms (`q-in`) místo obecného `fade-in`, i v Bleskovce a Přežití (tam jen poprvé, překreslení
  kvůli zlaté otázce nic nepřehraje). Překreslení po nápovědě stojí. Během příjezdu má `#app-content` skrytý vodorovný přesah, takže
  se neukáže posuvník. Testy, které měří přesah obrazovky, proto měří až po doběhnutí příjezdu (jako po `fade-in`).
- Právě odemčená nápověda: její zlatá tečka v počítadle „Nápovědy 2/4“ vyskočí a záložka jednou zazáří zlatě (900 ms), i v Bossovi.

### Oslava nového odznaku

- Karta oslavy (i malý štítek během hry) přijede shora (`cele-in`, 340 ms), protože je nahoře pod hlavičkou.
- „Nový odznak“ ukazuje místo obecné sovy **symbol odznaku** ve stejné medaili jako v Odznacích (`badgeCelebrationArt`, `medalHtml`,
  `icons/topics/odznak-*.webp`) a medaile dopadne jako razítko (`sealStamp` 600 ms po 150 ms, pak se rozejde zlatý kruh). Karta má stejnou
  výšku jako se sovou. Nový titul a úroveň dál slaví sova.

### Pravidla pohybu

- Animují se jen `scale`, `translate`, `rotate`, `opacity` a `filter`, rozměry se nemění, nic neuhne pod prstem.
- Při `prefers-reduced-motion: reduce` je hned konečný stav, zůstanou jen barvy a výsledek po 200 ms.
- Pohyby bez zpoždění nemají výplň `both`: posun, který by zůstal na obalu obrazovky, by z něj udělal rámec pro prvky s `position: fixed`.
- Žádné inline styly (přísné CSP), třídy jen v `src/input.css`.
- Test: `tests/e2e-question.test.js` (okamžik odpovědi, verdikt, nápověda a razítko odznaku s pohybem i bez něj).
