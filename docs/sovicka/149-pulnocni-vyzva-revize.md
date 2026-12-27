## 149. Půlnoční výzva: známé věci, pestré otázky a silvestrovské otázky (27. 12. 2026)

Přání uživatele 27. 12. 2026: „A stejně tak raději zkontroluj blížící se silvestrovský kvíz“ (stejně jako Kvíz dne, oddíl [127](127-kviz-dne-zname-veci.md): opravdu známé věci, jednoznačné otázky, nic se nevrací) a „mysli i na rozmanitost otázek“. Rozhodnutí: pokusů je neomezeně, na Novoroční vejce je potřeba **8 správných z 12** (dřív 6) a o vejci se mluví otevřeně. Základní popis výzvy je v oddílu [21](21-zelvicka-pulnocni-vyzva.md).

**Co kontrola ukázala:** otázky se braly z `k === 1` a poslední čtyři ze všech věcí včetně neznámých, pravidla Kvízu dne tu neplatila, většina otázek zněla „Co to je?“ nebo „Kdo to je?“ a při dalším pokusu se mohly vrátit. Kulatá výročí před naším letopočtem byla o rok vedle (rok 0 neexistuje) a u starověku šlo o odhad. Karta na Dnes se v 18:00 ani po skončení sama nezměnila, posunuté hodiny telefonu výzvu otevřely dřív, přerušená hra propadla a po chybě spojení se posunulo pořadí otázek. Nehraná výzva navíc bránila tomu, aby byl den dohraný (Přehled dne, Čistý den).

### Výběr otázek (`pulnoc-vyber.js`)

- **Plán hry** (`plan`): 12 míst, každé má druh otázky a téma. Druhy jsou podle popisu, podle obrázku, na údaj (režisér, země, století), časová souvislost a silvestrovská. Stejný druh nejde nikdy po sobě, téma je ve hře nejvýš jednou, údaje jsou tři, časové otázky jedna až dvě a silvestrovské dvě až tři, každá v jiné třetině hry.
- **Obtížnost**: prvních osm otázek z úrovně 1 ručního seznamu známých věcí (`DenniVyber.levelOf`), poslední čtyři z úrovně 2. První čtyři otázky jsou jen podle popisu, podle obrázku nebo lehké silvestrovské. Vlajky jsou vždy z úrovně 1 (`JEN_ZNAME`).
- **Znění** (`wordingOf`): „Kdo to je?“, „Co je to za stavbu?“ a „Který film to je?“ jsou pro hráče tři druhy znění. Stejné je ve hře nejvýš dvakrát a ne po sobě, podruhé jinými slovy („Poznáš podle obrázku, co je to za stavbu?“).
- **Pravidla Kvízu dne** platí i tady (`DenniVyber.specialQuestion` pro 31. 12.: hádací druhy jen u známých věcí, desetiletí ob jedno, řád jen u zvířat). K tomu vlastní výjimky: tragédie, diktátoři a váleční zločinci, dnešní války a nemoci se na Silvestra neptají, stejně jako krajiny, které fotka neurčí (`VYNECHAT`, `VYNECHAT_KATEGORIE`), věci se sporným údajem nebo se dvěma správnými malíři nemají otázku na údaj (`BEZ_UDAJE`), architekti, vynálezci a výrobci jen u vyjmenovaných věcí (`UDAJ_JEN`), řády, které zná málokdo, nejsou správnou odpovědí (`NEZNAME_ODPOVEDI`), název nesmí prozrazovat odpověď (`givesAway`) a „kdo koho mohl potkat“ jen u osobností od roku 1400 (`fairTime`).
- **Kulatá výročí** (`VYROCI`, podle roku Silvestra): jen ruční seznam ověřený ve dvou zdrojích, ve hře nejvýš dvě. Další Silvestr potřebuje vlastní seznam, bez něj hra výročí nepřipomíná.
- **Nejednoznačná otázka** a otázka podle popisu, ke které se popis nenašel (hra by se ptala na pojem z fotky), se nahradí jiným tématem (`pulnoc-ui.js` `prepare`, nejvýš čtyři pokusy).
- **Paměť** (`mudrlant.pulnoc`, pole `videne`, nejvýš 3 000 klíčů): co už hráč v zařízení dostal, se nevrátí, dokud je něco nového, a pak se vrací nejstarší. Při přihlášení se sloučí podle `postup-klice.js`.

### Silvestrovské otázky (`data/pulnoc.json`)

- 115 ručně psaných otázek o Silvestru, Novém roce, kalendáři, zvycích doma i ve světě, hudbě, lidech narozených 1. ledna a začátku roku v dějinách. Každá má čtyři možnosti, krátké vysvětlení a zajímavost a každý fakt je ověřený ve dvou nezávislých zdrojích.
- Pole: `okruh` (dvě otázky jednoho okruhu v jedné hře nejsou), `skupina` (otázky, které si navzájem napovídají), `uroven` (1 lehká, 2 těžší), `rok` (jen pro ten Silvestr).
- Soubor se načte až při otevření výzvy a je v mezipaměti `sw.js`, takže funguje i bez internetu. Silvestrovská otázka nemá téma: nepočítá se do chyb, poznaných položek ani statistik témat.

### Hra a texty

- **Upoutávka** je na Dnes už 30. 12. („zítra od 18:00“) a 31. 12. dopoledne. Klepnutí otevře okénko s pravidly, bez odpočítávání. Karta se v 18:00, o půlnoci a na konci 1. 1. změní i v otevřené aplikaci (`watch`), čas je podle serveru (`nestClock`), ne podle hodin telefonu.
- **Rozehraná hra** počká do konce 1. 1. (i po zavření aplikace): karta ukáže Hrát dál, úvod Pokračovat nebo Začít znovu. Právě ukázaná otázka se ukáže znovu, zodpovězená ne. Místo Ukončit hru je tu Odejít.
- **Nesplněný pokus**: výsledek povzbudí, řekne, kolik správných chybí, a hlavní tlačítko je Zkusit znovu.
- **Do hotových her dne** se výzva počítá, až když má hráč Novoroční vejce. Upoutávka ani nehraná výzva nebrání Přehledu dne ani Čistému dni.
- **Vejce**: o vejci mluví každé místo, kde se hráč o výzvě dozví, ale jen slovem. Jak vypadá, uvidí až při předání. Co se vylíhne, neprozradí žádný text.
- **Vzhled**: horní řádek hry, silvestrovská otázka, úvod i výsledek jsou noční nebe s hvězdami a zlatým okrajem (`.midnight-sky`, `.pulnoc-stitek`), světle i tmavě stejně.

### Zkušební hry a testy

- 300 zkušebních her jednoho hráče po sobě (27. 12. 2026, celý výpis přečtený, zdroje a skripty mimo repozitář): 3 600 otázek, 2 784 různých věcí, bez nejednoznačné otázky. První otázka z tématu se vrátila ve 145. hře, silvestrovská ve 41. hře. Druhy: 26 % na údaj, 22 % silvestrovské, 20 % podle obrázku, 19 % podle popisu a 13 % časové. Doslova stejná otázka („Kdo to je?“) byla dvakrát ve 20 hrách z 300, víckrát nikdy.
- Obtížnost je naladěná výpočtem: kdo ví asi 60 % známých věcí, má v jedné hře kolem 8 správných a vejce získá zhruba napodruhé, slabší hráč nejvýš kolem pátého pokusu.
- Testy: `tests/midnight.test.js` (okno, texty, XP, vejce, rozehraná hra), `tests/pulnoc-vyber.test.js` (plán, výjimky, silvestrovské otázky a výročí), `tests/e2e-midnight.test.js` (karta a okénko podle data, změna v otevřené aplikaci, celá hra na 360×640 a 390×780 světle i tmavě, návrat do hry, 7 a 8 správných).
