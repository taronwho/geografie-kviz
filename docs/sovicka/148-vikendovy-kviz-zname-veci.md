## 148. Víkendový kvíz: pestré otázky ze známých věcí (od pátku 1. 1. 2027)

Přání uživatele 27. 12. 2026: „radši udělej i revizi víkendových kvízů“ a „mysli i na rozmanitost otázek. Tento víkend mi ty otázky přišly hodně monotematické, nebo jako strašně podobně položené vždycky. V okruhu vesmír může být určitě hodně druhů otázek“. Víkendový kvíz smí být o něco těžší než Kvíz dne, protože se drží jednoho tématu. Těžší má být znalost, ne neznámá věc ani tip.

**Co kontrola ukázala** (víkendy 18. 12. a 25. 12. 2026): správně bylo jen 37 a 33 % odpovědí, náhodný tip dá 25 %. Otázky byly na málo známé věci (`k = 1` v datech neznamená, že věc zná skoro každý) a o víkendu vesmíru mělo devět z deseti stejné znění „Co je to za těleso?“, i když šlo o hvězdokupu nebo souhvězdí. Otázkám na mapě a Seřaď chyběl v hlavičce čas. Oba víkendy i jejich archiv zůstaly beze změny.

### Okruhy a výběr (`vikend-vyber.js`, od `FROM` = 1. 1. 2027)

- **Téma** víkendu dál určuje `weekend.js` (kontroluje ho i server). **Okruh** je teď jedna věta, které hráč hned rozumí (Sluneční soustava, Mrakodrapy a věže, České pověsti). Okruhů je 105, šest až sedm na téma, a smí čerpat z více kategorií tématu. Úzké a málo známé okruhy zmizely nebo se spojily: lodě, vlaky a letadla, fotografové a design, chemici a objevy, lékaři přešli do lidského těla.
- **Deset otázek od snadnějších po těžší:** ručně psaných je nejméně šest, k nim nejvýš jedno Seřaď, dvě na mapě, dvě na název a dvě zvláštní druhy tématu (autor, režisér, stát, sloh). Kde okruh nemá dost ručně psaných, doplní ho další otázky z dat.
- **Pestrost hlídá test u všech víkendů let 2027 a 2028:** nejméně pět druhů otázek, stejné znění nejvýš třikrát, stejný druh nikdy dvakrát po sobě, žádná odpověď dvakrát. Kvůli střídání druhů smí jedna těžší otázka předběhnout snadnější.
- **Věci z dat** jsou jen ze seznamu známých věcí (`denni-zname.js`), nesprávné možnosti také. Platí stejná pravidla jako v Kvízu dne (`denni-vyber.js adjust`): desetiletí ob jedno, řád jen u zvířat, století od osmnáctého, sloh jen u staveb z ručního seznamu, popis bez jména odpovědi, `sameText: false`.
- **Bez opakování s denními hrami:** věc z Kvízu dne nebo z Dnešních otázek devět dní před pátkem a po něm ve víkendu není (`APART`). Denní hry se kvůli víkendu nemění, uhne vždy víkend.
- **Jak dlouho to vydrží:** stejný okruh se vrátí za 96 až 113 týdnů, tedy asi za dva roky. Stejná otázka přijde nejdřív ve stejnou dobu. Ve druhém kole okruhu je obvykle polovina otázek nová, každý okruh má v zásobě 13 až 25 otázek.

### Ručně psané otázky (`scripts/vikend/<téma>.txt`)

- Zdroj je textový soubor pro každé téma, `node scripts/build-vikend.js` z něj sestaví `data/vikend/<téma>.json`. Aplikace stáhne jen téma víkendu, až když se kvíz otevře (`loadVikendBank`), na velikost při startu to vliv nemá.
- Řádek: `druh|úroveň|otázka|správná|špatná|špatná|špatná|vysvětlení|položka nebo -|nápověda`. Druhy jsou co, kdo, kde, kdy, kolik, proč, jak, slovo (co znamená), nej, vetřelec (co sem nepatří), pravda a další podle `KINDS`. Úroveň 1 zná skoro každý, úroveň 2 většina lidí.
- Seřaď: `rada|úroveň|Seřaď od nejmenšího|podle čeho|Název=popisek|…` se čtyřmi položkami ve správném pořadí. `Název@Položka=popisek` napojí řádek na věc z dat.
- Řádky `nazev:`, `mapa:` a zvláštní druhy vyjmenují známé věci, na které se v okruhu smí ptát hra sama.
- Sestavení odmítne příliš dlouhý text (otázka 95 znaků, možnost 30, vysvětlení 160, nápověda 90), odpověď prozrazenou v otázce nebo nápovědě, dvě stejné možnosti, středník a tři tečky. `--kontrola` jen ověří, že data odpovídají textům.
- **Fakta ověřila druhá, nezávislá kontrola** (28. 12. 2026): všech 1 193 otázek i se špatnými možnostmi, vysvětlením a nápovědou, sporné údaje podle zdrojů na webu. Opraveno bylo asi 160 řádků: chybné údaje ve vysvětleních, znění se dvěma možnými odpověďmi, nápovědy, které odpověď prozradily, a čeština. Nová otázka musí projít stejnou kontrolou.
- Otázek je 1 196 (tři přibyly odpoledne 28. 12., jejich fakta jsou ověřená zvlášť). Každý víkend let 2027 a 2028 byl přečtený celý, i s tím, jestli jedna otázka neprozrazuje jinou. Výpis se do repozitáře nedává.
- **Otázky víkendu, který právě běží, se nemění.** Aplikace je skládá v zařízení a server drží první uloženou podobu, takže by různí hráči měli různé otázky. Další otázka do okruhu se přidává na konec, okruh na konec tématu.

### Otázka ve hře (`vikend-otazka.js`)

- Ručně psaná otázka má panel s obrázkem tématu, čtyři možnosti a jednu nápovědu za bod. Po odpovědi je pod verdiktem správná odpověď, krátké vysvětlení a odkaz na věc, které se týká. Do sbírky karet ani do statistiky položek se nepočítá, XP dává stejné.
- **Starší verze aplikace:** server drží otázku toho, kdo ji uložil první, a to může být i telefon, který se ještě neaktualizoval a vybral by ji postaru. Nová otázka má proto značku `vk: { v: 2 }` a nová verze uloženou otázku bez značky nehraje a vezme vlastní z plánu (`weekend-quiz-ui.js`). Starší verze dál hraje to, co je uložené, takže do aktualizace může mít jiné otázky ve stejném pořadí. Schéma databáze se nemění.

### Vzhled

- Víkendový kvíz má stejnou podobu jako Kvíz dne (oddíl 127): políčka postupu v hlavičce, kompaktní verdikt, výsledek s mřížkou, která otevře Moje odpovědi, a tlačítkem Dál. Poznat ho jde podle názvu okruhu, tématu víkendu s datem a zlatého štítku 2× XP.
- U otázky na mapě a u Seřaď běží v hlavičce čas jako u ostatních (`timedRound` v `app.js`).
- Když víkend skončí dřív, než se výsledek odešle, stojí u něj „Do pořadí se počítají jen odpovědi odeslané do neděle 24:00“. Dřív aplikace slibovala, že to zkusí znovu, server ale po konci víkendu nic nepřijme.

### Pravidla beze změny

Jeden pokus, čas běží i po zavření aplikace, nápovědy zůstanou. Host hraje v zařízení a po přihlášení se výsledek zapíše na účet, pokud tam ještě není. Nedohraný pokus se po konci víkendu počítá, jak stál. Odměny a pořadí jsou v oddílu 54.

### Opravy dat

`scripts/oprava-dat.mjs`: výška Empire State Building, délka a hloubka Loch Ness, rok prvního filmu s Mickey Mousem, nová oficiální výška Mont Blancu a překlep v popisu filmu. Oprava smí mít vlastní první den (`od`), aby se nezměnil den, který se už hraje nebo je připravený. Kvíz dne, Dnešní otázky, Váhy a Seřaď to mají na 125 dní od 28. 12. 2026 stejné zadání jako před změnou.

### Kontroly

`tests/vikend-vyber.test.js`, `tests/weekend-quiz.test.js`, `tests/e2e-weekend-quiz.test.js`, `node scripts/build-vikend.js --kontrola`.
