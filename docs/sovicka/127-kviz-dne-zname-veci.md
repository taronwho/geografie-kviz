## 127. Kvíz dne a Dnešní otázky jen ze známých věcí, bez opakování (od 28. 12. 2026)

Přání uživatele 26. 12. 2026: „Udělej ještě kontrolu kvízu dne a denních otázek“ (stejně jako Váhy, Tajemná otázka a Seřaď to: opravdu známé věci, nic se nemá vracet, žádné chyby).

**Co kontrola ukázala** (871 otázek od 11. 11. do 26. 12. 2026 a 4 912 odpovědí hráčů): 20 věcí se za 46 dní objevilo dvakrát, otázky na neznámé věci měly 33 % správně (známé 60 %), některé druhy otázek byly jen tip (desetiletí 27 %, autor uměleckého díla 26 %, při náhodném výběru je to 25 %) a u 23 % věcí vypadla nejpodobnější možnost (Neptun dostal Sextant místo Saturnu).

### Výběr (`denni-vyber.js`, od `FROM` = 28. 12. 2026)

- **Seznam známých věcí:** `scripts/denni-zname.txt` (9 479 věcí v 16 tématech), z něj `node scripts/build-denni-zname.js` sestaví `denni-zname.js`. Úroveň 1 zná skoro každý, úroveň 2 zná většina lidí nebo ji z popisu a možností odvodí. **Změna seznamu přeskládá naplánované dny**, po 28. 12. 2026 ji proto dělej jen s novým datem.
- **Dnešní otázky** projdou celý seznam tématu, teprve pak se něco vrátí. **Kvíz dne** má první čtyři otázky z úrovně 1 a zbytek z úrovně 2, každá úroveň se střídá dokola. Stejná věc není v obou hrách blíž než 30 dní od sebe (`APART`). Nejkratší odstup téže věci v jedné hře jsou tři čtvrtiny kola (`RECENT`).
- **Jak dlouho to vydrží bez opakování:** Dnešní otázky geologie 213 dní, vlajky 333, umění 349, mytologie 356, ostatní 1,1 až 3,7 roku. Kvíz dne vlajky 8 měsíců, geologie 10 měsíců, ostatní 1,3 až 3,5 roku, biologie přes 5 let.
- **Bez hádacích druhů** (`isGuess`): desetiletí, tvůrce, studio, vzorec, sloh, pořadatel, zakladatel, mýtus, skupina. Století jen od 18. století. Časové otázky jen čtyř druhů (kdo se mohl a nemohl potkat, kdo se narodil dřív, co bylo dřív) a bez jmen, která mají dvě věci z různých let (Bídníci román a muzikál).
- **Ukaž na mapě a Seřaď** dál nejméně jednou za tři dny (oddíl o druzích, `daily-quiz-druhy.js`), také jen ze seznamu.
- Dny do 27. 12. 2026 a archiv zůstávají beze změny.

### Otázky a možnosti

- Možnosti od 28. 12. nevypadnou kvůli stejnému krátkému popisu (`composeRound` s `daily`, `choiceConflict` se `sameText: false`): k Uranu jsou zase Saturn, Mars a Merkur.
- Popis: iniciály a zkratky nekončí větu („David O. Selznick“), popis nezačíná uprostřed článku bez jména odpovědi, věta se jménem nesprávné možnosti se vynechá místo zakrytí.
- Jídlo: na zemi původu se neptá u sporných věcí (`NO_ORIGIN`: halušky, vafle, whisky, chilli con carne), k sýrům není možnost Indie, možnosti jsou jen země, ze kterých v tématu něco je.
- Znění podle druhu: Které souhvězdí to je, Která skupina látek to je, Co je to za zařízení. Včelka Mája je seriál, ne anime. V mytologii „Kdo to je?“ jako ve všech tématech.
- Panovníci s dvěma trůny v různých stoletích (Napoleon, František I., Zikmund, Rudolf Habsburský) nemají otázku na století. Lidové pohádky (Popelka, Červená karkulka, Šípková Růženka) nemají otázku na autora.
- Druh a jeho zástupce nejsou spolu mezi možnostmi (`PART_OF` v `quiz-core.js`: antibiotikum a penicilin, avantgarda a kubismus).

### Opravy dat (`scripts/oprava-dat.mjs`)

Hmotnosti vajec a mláďat místo dospělých zvířat (70 položek bez hmotnosti), vznik Shakespearových her místo roku tisku 1623, Hledání ztraceného času, Satirikon, Zlatý osel, vzorce (HCN), jednotky, země původu (salát Caesar Mexiko, brownie USA), délka Harryho Pottera a Návratu krále, rozměry Poslední večeře, Oldřich Nový narozen 1899, překlepy. Patnáct známých zvířat (zebra stepní, klokan obrovský, mamut srstnatý), Emil Hácha a Boleslav II. jsou nově mezi známými. Opravy platí v denních hrách od 28. 12. 2026 (`pu`, `ks`). Po novém sestavení dat témat se skript pustí znovu a po něm kalendář řetězů.

Chybné hmotnosti byly i ve hře Hádej, co jsem (Vážíš víc než 1 kilogram?): 36 zvířat odpovídalo opačně (čáp bílý, vydra říční, tučňák císařský), 11 na hranici kilogramu teď odpoví, že se to nedá jednoznačně říct. Opraveno i Salát Caesar, Brownie, Hledání ztraceného času a názvy Mochi, iCarly a Bluey (`scripts/hadej-co-opravy.json`, `.mjs`). Hádanky dne zůstávají stejné.

### Rychlost

Výběr nesprávných možností (`buildItemChoices`) porovnával každou položku kategorie s každou. Teď skončí u třetí možnosti: z 19 ms na 3,6 ms na otázku, výsledek je stejný (ověřeno na 2 365 otázkách). Týká se všech kvízů.

VZHLED

### Kontroly

`tests/denni-vyber.test.js`, `tests/daily-quiz*.test.js`, `tests/denni-sameness.test.js`, `tests/jednoznacnost.test.js`, `node scripts/build-denni-zname.js --kontrola`.
