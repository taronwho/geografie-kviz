## 26. Úroveň moudrosti dospělých v Sovím lese (6. 12. 2026)

> Od 13. 12. 2026 (oddíl 47) je jen jedna Moudrost: učení v lese přidává jiskry Moudrosti (2 správné odpovědi = jiskra), hráč
> nevidí žádnou úroveň. Úrovně níže zůstaly jen uvnitř jako milníky dárků za učení a častějších dárků z lesa (podle počtu
> správných odpovědí `c.mw`); odznak v lese i pečeť na kartě ukazují pírka Moudrosti. Podrobnosti v oddílu 47.

Rozhodnutí hráče: dospělí tvorové v Sovím lese se můžou dál učit. Mládě se učí doma jako potřeba navíc (oddíl 22, `EXTRA_NEEDS.uceni`),
dospělý v lese stejnou otázkou z kvízu (stejné okno, stejná záložní otázka `learnQuestion` bez sítě) a každá správná odpověď mu
přidá **bod moudrosti**.

- **Kde**: profil sovy v lese (klepnutí na kartičku vybrané sovy, `openOwlInfo`) má blok **Úroveň moudrosti N** s hvězdičkami 1–10,
  ukazatelem k další úrovni (`<progress>`, žádný inline styl), větou „Ještě X správných odpovědí do úrovně N+1, ta přinese …“
  a tlačítkem **Učit se: otázka z kvízu**. Kartička sovy v lese má u jména zlatý odznak **★N** (jen když se už učila) a čepičku,
  když se dnes ještě může učit. Sběratelská karta (`nest-card.js render`) nakreslí v pravém horním rohu malou zlatou pečeť
  s hvězdou a číslem úrovně, nad všemi 30 styly stejně (`cardData.wisdom`, 0 = neučil se, karta beze změny; `canvas.dataset.wisdom`).
- **Jednou denně a tvora** (`wisdomReady`: dospělý, `c.w === 'forest'`, dnes se ještě neučil). Špatná odpověď nic nebere, dá jinou
  otázku. Samotná správná odpověď peříčka nedává (proti farmení), jen bod, naučenou větu (`c.ln`/`c.lt` jako u mláděte, tvor ji
  pak má na kartě) a aktivitu Moudrost pro schopnosti (`addAct m`).
- **Úrovně** (`WISDOM_XP`, body od kterých úroveň platí): 1 = 0, 2 = 2, 3 = 5, 4 = 9, 5 = 14, 6 = 20, 7 = 27, 8 = 35, 9 = 44,
  10 = 54. Rozestupy rostou o jeden bod, úroveň 10 je asi za 54 dní učení. Úroveň 1 má každý dospělý.
- **Dárky za úroveň** (`WISDOM_REWARDS`, přes `grant` pod klíčem `moud|tvor|úroveň`, takže každý jen jednou, i po sloučení dvou
  zařízení): sudé úrovně peříčka (2: 3, 4: 5, 6: 8, 8: 10, 10: 20 a k tomu předmět), liché úrovně 3, 5, 7, 9 předmět z Tržnice
  (`GAME_ITEMS.basic`, losovaný ze semínka; nad stropem běžných předmětů se promění v peříčko) a 2 peříčka.
- **Dárky z lesa**: moudrý obyvatel nosí dárek častěji (`giftReady`): úroveň 5 a víc 30 %, úroveň 8 a víc 35 % (jinak 25 %).
  Vyzvednutí zůstává jednou za den a tvora (`dar|tvor|den`).
- **Uložení**: `c.mw` (body, strop 9999) a `c.mwd` (den posledního učení v lese); nepovinná pole, `parse` je zachová, `mergeCreature`
  bere maximum bodů i pozdější den. Verze uložení se nemění (nic se nepřepočítává).
- **Texty** podle rodu tvora (`Nest.isMasc`, sovy „ona“, raptor „on“): „Dnes už se učila/učil. Další otázka zítra.“
  Odmítnutí v `Nest.forestLearn` a hláška po klepnutí: „Na dnes už hotovo. Další otázka zítra.“ (od 14. 12. 2026).
- **Otázky (14. 12. 2026, oddíl 22)**: les bere otázky stejně jako mládě doma (`nest-uceni-ui.js`: až 3 pokusy o otázku z kvízu,
  pak záložní) a ze **stejné trvalé paměti** `mudrlant.nestLearn` (200 položek a kolo záložních otázek), takže se otázka neopakuje
  ani mezi tvorem doma a sovami v lese. Pod otázkou je jedna věta o odměně: „Za správnou odpověď: Moudrost a věta, kterou si
  zapamatuje.“ Aktivita Moudrost za učení v lese zůstává 1 (mládě doma 5, `Nest.LEARN_ACT`).
- **Testy**: `tests/nest-moudrost.test.js` (úrovně, jednou denně, dárky jednou, parse a sloučení, častější dárky, HTML profilu),
  `tests/e2e-nest-moudrost.test.js` (odznak a čepička v lese, profil na 360×640 i 390×780 světle i tmavě bez posouvání, učení
  v prohlížeči, pečeť na kartě).
