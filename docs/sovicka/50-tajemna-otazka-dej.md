## 50. Tajemná otázka: nápovědy bez opakování, děj a postavy, méně rozmazaná fotka (14. 12. 2026, platí od 15. 12.)

Hlášení hráče k Tajemné otázce dne 14. 12. 2026 (Literatura, hledala se Zimní pohádka): „V podstatě tři nápovědy za sebou říkají jen
to, že je to Shakespeare. Plus teda datum, ale první polovina 17. století byla už druhá nápověda. A ta rozmazaná fotka je až moc
rozmazaná, je to nápověda k ničemu. Určitě musí být v popisu víc věcí, které mohly sloužit jako nápovědy, třeba úryvky z děje, jména
postav, zápletka.“ Nápovědy tehdy byly: Indicie „Shakespearovy hry · Drama“, Souvislost „William Shakespeare“, Z popisu „[***] je hra
Williama Shakespearea, napsaná pravděpodobně v roce 1610 nebo 1611.“ a fotka rozmazaná na beztvarou skvrnu.

Od 15. 12. 2026 (`STORY_FROM` v `mystery.js`; 14. 12. a starší hádanky zůstávají přesně, jak byly, protože je hráči už viděli):

- **Indicie se stejným kmenem jako související jméno se neukáže** (Shakespearovy hry × William Shakespeare). Nic nového neřekne.
- **Věta popisu nebo článku, která nic nového neřekne, se neukáže.** Odečtou se slova, která už říkají ostatní nápovědy (druh, téma,
  zadání otázky, indicie, související jméno, doba, fakta), plnicí slova definice („napsaná“, „pravděpodobně“, „v roce“, „známý“,
  „dílo“) a letopočty, když dobu už říká jiná nápověda. Rozměry a počty letopočty nejsou („1500×1250 km“). Když nezbude žádné obsahové
  slovo, místo věty přijde jiná nápověda. Na 1 128 položkách s úvodem z Wikipedie (`tests/wiki-intros.json`) se takových vět najde
  jen pár: věta o Shakespearovi, „Vládl v letech 1213–1203 př. n. l.“ vedle doby, „[***] je název opery Vincenza Belliniho z roku 1831.“
  vedle souvislosti Bellini.
- **Děj a postavy u děl s příběhem**: knihy, divadelní hry, pohádky, filmy, animované filmy, seriály, večerníčky, komiksy a opery
  (`mystery-story.js` `CATEGORIES`). Při sestavení otázky dne se kromě úvodu načte celý článek jako prostý text s nadpisy oddílů
  (`app.js` `loadWikiStory`). Z oddílu o ději (Děj, Obsah, Příběh, Synopse, Zápletka, Nástin děje…, i s pododdíly jednání) se vezme
  začátek příběhu: věty z první části děje (nejméně čtyři, jinak tři pětiny), bez přímé řeči, bez vět o knize (kapitoly, vypravěč,
  autor) a bez vět o konci příběhu („nakonec“, „vyjde najevo“, „ukáže se“). Z oddílu Postavy (Hlavní postavy, Osoby, ne obsazení)
  nanejvýš tři první jména. Vše se zakryje jako ostatní text otázky (odpověď a její tvary) a uloží do dat otázky (`data.story`), takže
  ho dostanou všichni hráči stejně (otázka dne zamrzne na serveru).
  - **Postavy**: jména jako štítky (Leontes, Hermiona, Perdita), síla 1,0 (hned po souvisejícím jménu).
  - **Z děje**: první věta, která nestojí na předchozí, a k ní nanejvýš jedna další, která jde hned po ní ve stejném odstavci (do 240
    znaků): „Děj začíná na Sicílii. Český král Polixenes je přemlouván sicilským králem Leontem a jeho ženou Hermionou, aby zůstal
    déle.“ Síla 1,15. Druhý úryvek děje (síla 1,3) jen na vlastní místo: když by se musel spojit s jinou nápovědou, neukáže se.
  - Otázka dne sestavená bez děje (starší verzí aplikace nebo když se článek nenačetl) dostane děj při otevření, jen dokud hráč
    neviděl víc než první nápovědu a netipoval. Uloží se do otázky dne v zařízení.
- **Rozmazaná fotka** (předposlední nápověda) je rozmazaná 6 px místo 16 px: je poznat, co na ní zhruba je (postavy, lůžko, květ),
  podrobnosti ne. Hodně rozmazaná fotka (záložní nápověda u otázky bez dat) zůstává.

Zimní pohádka by od 15. 12. vypadala takto: Co hledáme (komedie) / Ano, nebo ne / Délka odpovědi · Doba / Indicie (Drama) /
Souvislost · Postavy / Z děje / Rozmazaná fotka / Ostrá fotka.

**Kolik dní to zasáhne**: děj a postavy přibudou jen u otázek na díla s příběhem. V kalendáři od 15. 12. 2026 na 200 dní je jich pět
(4. 3. 2027 Pinocchiova dobrodružství, 30. 4. Alchymista, 22. 5. Odysseia, 17. 6. Ilias, 22. 6. Nabucco). Pravidlo o opakování a méně
rozmazaná fotka platí každý den.

**Test**: `tests/mystery-story.test.js` (článek Zimní pohádka v `tests/mystery-story-zimni-pohadka.txt`; 14. 12. beze změny, od 15. 12.
bez opakování, s postavami a dějem a s méně rozmazanou fotkou).

**Popisek na ostré fotce** (hlášení hráče 14. 12. 2026): rytina k Zimní pohádce (John Opie, Boydell) má dole tištěný popisek
„SHAKSPEARE. Winter's Tale, Act II. Scene III.“, který prozradí odpověď. Drobné skloněné písmo OCR (`npm run audit:photo-text`)
nepřečte, proto má fotka ruční zakrytí celého spodního pruhu (`scripts/photo-masks-manual.json`, `data/photo-masks.json`). Ostrá
fotka se ukáže se zakrytím, nápovědy ani jejich pořadí se nemění. Test: `tests/question-content.test.js`.

**Pohyb po tipu** (20. 12. 2026, `mystery.js` `motionOf`, `src/input.css` blok „Tajemná otázka: pohyb“): po správném tipu se
rozmazaná fotka během 0,9 s zaostří, sova s dalekohledem se vymění za slavící (zmizí za 0,24 s, nová poskočí 0,56 s), jméno
odpovědi vyskočí (0,42 s) a za 1. nebo 2. nápovědu krátce zaprší zlato (14 jiskřiček za sovou, asi 1 s). Po špatném tipu se hláška
zatřese (0,45 s, nejvýš o 6 px) a nový čip tipu vyskočí. Nápověda, která přibyla od poslední návštěvy, jednou zazáří fialovou
září (1,4 s); co už zazářilo, si zařízení pamatuje v `mudrlant.mystery-zare`. Pohyb dostane jen čerstvý tip (`tip.at` mladší než
4 s) a měří se monotónními hodinami od prvního vykreslení, takže překreslení během pohybu (třeba pořadí přátel po vyřešení) ho
dovede dál (`mys-skip-N`) a pozdější překreslení ukáže rovnou konečný stav. Jméno, souhrn i tipy jsou v HTML hned, pohybují se jen
`transform`, `opacity` a `filter`, rozměry se nemění. Při „omezit pohyb“ (`prefers-reduced-motion: reduce`) se žádné třídy pohybu
nepřidají. Testy: `tests/mystery.test.js` (pohyb), `tests/e2e-mystery.test.js` (pohyb na 360×640 a 390×780, světle i tmavě).
