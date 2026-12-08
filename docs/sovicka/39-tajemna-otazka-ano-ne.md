## 39. Tajemná otázka: ano/ne vždy před údajem, který na ni odpoví (8. 12. 2026, platí od 9. 12.)

Hlášení hráče k Tajemné otázce dne 8. 12. 2026 (Architektura, hledal se Královský hrad na Wawelu): 2. nápověda „Ano, nebo ne · Doba“
ukázala najednou „Je to starší než 2 000 let? Ne“ a pod tím „Doba vzniku: 1. polovina 11. století“. „Je škoda dát zároveň obě indicie
v nápovědě číslo dva. Ta otázka ‚starší než 2000‘ tím ztrácí smysl, když je ve stejné nápovědě přesné časové období.“

- **Příčina**: `buildClues` (`mystery.js`) seřadí kousky nápověd od nejslabšího (ano/ne, doba, vzdálenost od Prahy, indicie, fakta, věty
  popisu, mapa) a když je materiálu víc než hodin, spojí sousední malé kousky do jedné nápovědy. Ano/ne i doba platily za „hrubé“
  nápovědy, takže se spojit směly; hlídalo se jen, aby se hrubá nápověda nespojila s přesným faktem (rok vedle doby). Doba ale na otázku
  o stáří odpoví. Stejně první nápověda (nejslabší fakt) mohla otázku ano/ne zodpovědět předem („Kontinent: Asie“ a pak „Je to v Evropě?“,
  „Založení: 1916“ a pak „Je to starší než 100 let?“, „Zápis do UNESCO: 1989“ a pak „Je na seznamu UNESCO?“) a vzdálenost od Prahy se
  spojila s „Je to v Evropě?“.
- **Pravidlo od 9. 12. 2026** (`YESNO_FROM`; dnešní a starší hádanky zůstávají přesně, jak byly, protože je hráči už vidí): otázka ano/ne
  je hrubá a dřívější indicie. Údaj, který na ni odpoví, přijde až v některé pozdější nápovědě, nikdy ve stejné ani v dřívější.
  - Stáří („Je to starší než 100 let?“, „Stalo se to před víc než 200 lety?“, „Je objev starší než 200 let?“, „Žije ještě?“): doba vzniku, objevu,
    trvání, působení či vlády, časová osa, fakt s rokem nebo stoletím (Vznik, Založení, Narození, Uvedení na trh, Století a podobně) a věta
    s letopočtem nebo stoletím.
  - Kde („Je to v Evropě?“, „Je to na jižní polokouli?“): stát, země, kontinent, město a další fakta o poloze, slepá mapa, mapa
    rozšíření, vzdálenost a směr od Prahy, nejbližší známé místo, související jméno a věta s národností nebo vlastním jménem.
  - Čísla a vlastnosti: počet obyvatel, rozloha, výška, délka, hmotnost, ohrožení, zápis do UNESCO, skupina prvků a periodická tabulka
    (kov, plyn), tvrdost a stupnice tvrdosti, Nobelova cena, Oscar, olympijské zlato, skupina FCI (domácí zvíře).
- **Jak se to zajistí**: výrok ano/ne se nespojí s nápovědou, která na něj odpoví (ani v nouzi, když je materiálu moc), v pořadí přijde před
  ni, první nápověda si nevezme fakt, který na ni odpoví (vezme slabší jiný, nebo žádný), a výrok, na který odpoví už druh („Hledáme: řecký
  chrám“ × „Je to v Evropě?“), se neukáže. Záložní výrok ano/ne (chudá otázka) se vybere jen tehdy, když na něj neodpoví první nápověda
  ani nápověda, před kterou ho nejde zařadit. Text se posuzuje tak, jak ho hráč uvidí (letopočty a místa jsou od 1. 12. vidět).
  Pojistka na konci: výrok, na který by přesto odpověděl údaj ve stejné nebo dřívější nápovědě, vypadne.
- **Doba před přesným rokem**: od 9. 12. přijdou po době (Doba vzniku: 30. léta 20. století) i další přesné údaje o čase (Založení: 1937,
  Uvedení na trh, Výroba od, V provozu od, První let), ne před ní.
- **Proč takhle, a ne bez otázky na stáří**: ano/ne je nejslabší nápověda a hra má jít od hrubého k přesnému. Otázka „starší než 2 000 let?“
  v 2. nápovědě, doba v 3. a rok až potom dávají tři různé kroky, každý něco přidá. Vynechat otázku by ubralo nápovědu a v nápovědě
  s dobou by místo ní stejně musela stát jiná. Hrad 8. 12. by od 9. 12. vypadal takto: 2. „Je to starší než 2 000 let? Ne“, 3. „Doba
  vzniku: 1. polovina 11. století“, 4. „Vznik: 1001“ a vzdálenost od Prahy, dál popis, mapa a fotky.
- Styl (Sloh: gotika, Římská antika) a obor jsou indicie, ne přesná doba: zůstávají, i když zkušenému hráči něco o stáří napoví.
- Testy: `tests/mystery-yesno.test.js` (hrad 8. 12. beze změny, od 9. 12. ano/ne zvlášť a před dobou; denní výběr na čtvrt roku od 9. 12.
  s možnostmi jako ve hře, všechny položky, které tajemná otázka může vybrat, a položky s úvodem z Wikipedie: žádný výrok ano/ne
  zodpovězený stejnou ani dřívější nápovědou; zamrzlé otázky 24. 11. až 8. 12. v `tests/mystery-frozen-rounds.json` dávají přesně
  stejné nápovědy jako před změnou).
