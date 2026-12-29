## 142. Řetězovka: Mudrlantova kovárna, přehlednější obrazovky (27. 12. 2026)

Přání uživatele: revize Řetězovky podobně jako u Seřaď to, Vah a Tajemné otázky, hezký a promyšlený vzhled a žádný zmatek. Tenhle oddíl
je o obrazovkách. Pravidla, body, Záchrana, odměny, ukládání a databáze se nezměnily, výběr řetězů a otázek popisuje vlastní oddíl.
Navíc jde po přetržení řetěz dohrát nanečisto.

### Co vadilo dřív

- U řetězu nebylo napsané, na kolikátém článku hráč je, a začátek cesty se schoval za tři tečky.
- Jméno předmětu bylo na obrazovce třikrát, otázka až pod fotkou a přes fotku šel vodoznak.
- Po chybě možnosti zmizely, takže nebylo vidět, co hráč zvolil a co bylo správně.
- Výsledek ukázal jen názvy, ne čím spolu věci souvisejí. Úvod měl pět odstavců pravidel.

### Obrazovky

- **Úvod:** tmavá zeď kovárny, sova za kovadlinou, žhavý článek, datum, série a řetěz sedmi článků s dnešním stavem. Pod tím tři krátké řádky
  pravidel, jedno hlavní tlačítko (Začít řetěz, Hrát dál, Ukázat výsledek), Cvičná řetězovka a Minulé dny. Ukáže se před první hrou,
  potom vede na něj otazník vpravo dole ve hře. V cvičné hře a v archivu otevře otazník jen okno Jak se hraje.
- **Hra:** nahoře „Článek 3 ze 7 · za 3 body“, body celkem a řetěz, celý na šířku displeje i na 360 px. Hotový článek je zlatý, zachráněný tyrkysový,
  aktuální rozžhavený, zbylé jsou z tmavého železa. Klepnutí na řetěz otevře okno Cesta řetězu od začátku.
- **Řetěz je malovaný a provlečený.** V první verzi tohoto oddílu ho nahradilo sedm kreslených článků s ikonou nebo číslem. Uživatel to ještě
  týž den odmítl („Ty jsi dal pryč ten hezky řetěz to nechci“), proto se vrátil dřívější zlatý řetěz: čtyři články čelem a tři bokem
  (`celem.webp`, `bokem.webp`), bližší polovina čelního článku leží přes boční. Při dalších úpravách vzhledu zůstává. Číslo článku je
  v nadpisu nad řetězem.
- Karta otázky: „Jdeme od“, jméno a malá fotka (bez fotky zlatá destička s ikonou druhu), hned pod tím otázka. Jméno je mimo otázku jen jednou.
  Přes fotku ani otázku nic neleží, zdroj fotky je malé „i“ v rohu. Krátký úvod z Wikipedie je pod tlačítkem s knížkou v okně.
- Pod čtyřmi možnostmi je jedna řádka, jak je na tom Záchrana.
- **Po odpovědi** zůstanou všechny čtyři možnosti: správná zelená s fajfkou, zvolená špatná červená s křížkem, ostatní ustoupí. Místo
  „Jdeme od“ je zpráva s větou, čím spolu věci souvisejí, a dole tlačítko „Dál na 4. článek“. Nic se nepřepíná samo, každý si větu přečte
  svým tempem.
- **Záchrana:** „Vedle, článek praská“, věta, co klepnutí udělá, a dvě tlačítka: Ukončit (kolik bodů zůstane) a Použít Záchranu (nová otázka).
  Žádná rovnice ani „+1“. Když se Záchrana ptá na stejnou odpověď, správná se neprozradí a zpráva to řekne. Záchrana navíc má stejnou
  obrazovku s obrázkem pomůcky.
- **Výsledek:** body, dosažené články, série, řetěz, XP, pořadí dne a pod tím celý řetěz pod sebou. U každé věci je věta, čím je spojená
  s předchozí (starší řetězy bez vět mají otázku), a jak článek dopadl. Věci za místem přetržení jsou vidět jako dřív, jen šedé a čárkovaně.
  Stránka se posouvá, tlačítka Cvičná řetězovka (v archivu Archiv) a Zpět domů drží dole.
- **Okno článku:** odkud, otázka, čtyři možnosti vyznačené stejně jako ve hře, věta o spojení a jak to dopadlo. **Pořadí dne** má u hráčů malý
  řetěz s počtem článků. **Obrázek ke sdílení** má místo čtverců stejný malovaný řetěz (`share-card.js`, pole `links`, odstíny v `LINK_TINT`).

### Dohrání nanečisto

Rozhodnutí uživatele 27. 12. 2026: po přetržení se hra zeptá „Chceš dohrát nanečisto?“.

- Dotaz přijde, až když nepomůže ani Záchrana (nebo ji hráč nepoužije), a až po zápisu: `closeOut` v tu chvíli zapíše den, XP a odznaky
  a odešle výsledek přesně jako dřív, jen hned místo až na výsledku. Oslavy (úroveň, odznak) počkají na obrazovku výsledku.
- Je to řádek pod možnostmi se dvěma tlačítky, žádné okno. Hlavní je Ukázat výsledek (má i zaměření klávesnice), vedle něj Dohrát nanečisto.
  Odchod ze hry znamená platný výsledek.
- Hrají se zbylé články od správné odpovědi přetrženého článku. Bez bodů, bez Záchrany, chyba nic nepřetrhne, článek se jen označí a jde se dál.
  Celou dobu svítí nahoře štítek Nanečisto, články jsou ocelové a karta má modrý rám. Tlačítko Výsledek skončí kdykoli.
- Výsledek je beze změny (body, články, řetěz, série, pořadí, sdílení). U řetězu pod sebou přibude poznámka „Nanečisto správně 2 ze 3, do
  výsledku se to nepočítá“ a u dohraných článků značka nanečisto, stejně i v okně článku.
- Logika je v `chain-nanecisto.js` a platný pokus jen čte. Zkouška žije v paměti ovladače, nikdy se neukládá ani neodesílá. Po obnovení
  stránky nebo novém otevření je vidět platný výsledek bez nabídky.
- Stejně v archivu a v cvičné řetězovce. Bez dotazu zůstává přetržení na sedmém článku (není co dohrát), dokončený řetěz a výsledek otevřený
  znovu nebo dohraný na jiném zařízení.

### Kde co je

- `chain-ui.js` (úvod, skládání, hra) a `chain-vysledek-ui.js` (výsledek, okna, pořadí), vzor `create(ctx)`, jen HTML. V `chain.js` zůstala
  logika a ovladač. Načítají se před `chain.js`.
- Vzhled: `src/input.css`, oddíl „Řetězovka: Mudrlantova kovárna“, třídy `ret-*`, barvy v proměnných `--ret-*`. Řetěz skládá `stripHtml` v `chain-ui.js`
  z obrázků `icons/retez/celem.webp`, `bokem.webp`, `prasknuty.webp` a `bokem-prasknuty.webp` (vyrábí je `scripts/chain-links.py`), odstíny stavů
  dělají filtry `.ret-oko-*`. Prasklý článek je stejně velký a provlečený jako ostatní (hlášení hráče 27. 12. 2026, dřív byl menší a jen položený
  přes řetěz): velký má lom vpravo, tenký z boku je přelomený uprostřed. Kreslené články (`linkHtml`)
  zůstaly jen v řádcích cesty, výsledku a pravidel, kovadlina je SVG v kódu.
- `fitCard` v `chain.js`: když se dlouhá zpráva s dlouhou otázkou nevejde, karta zmenší písmo (`ret-tesno`, `ret-tesno-2`). Nic se neořezává.
- Pohyb: zacvaknutí článku, spojka, záře a prasknutí jen přes `transform` a `opacity`. S omezeným pohybem se stav jen ukáže.
- Dohraný řetěz se zapíše a odešle hned po poslední odpovědi, i když hráč výsledek neotevře (`closeOut`, jen jednou za pokus).

### Testy

`tests/chain.test.js` (stavba obrazovek, texty, vyznačení možností, výsledek), `tests/chain-nanecisto.test.js` (platný pokus se jen čte, do
uloženého stavu se zkouška nedostane, obrazovky), `tests/e2e-chain.test.js` (celá hra na 360×640 a 390×780, světle
i tmavě: sedm malovaných provlečených článků na displeji, čtyři možnosti po odpovědi, nic přes otázku, hlavní tlačítka výsledku vidět hned i po
doposunutí, dohrání nanečisto nezmění nic v zařízení a na server nejde druhý zápis), `tests/e2e-archiv.test.js` (řetěz minulého dne).
- Sova výsledku (přání uživatele 29. 12. 2026, oslava se ke krátkému řetězu nehodila): celý řetěz drží pohár (`sova-vitez`), 5 a 6 článků jásá (`sova-radost`), 2 až 4 články se jen povzbudivě usměje (`sova-prohra`), 0 a 1 článek je smutná (`sova-smutek`). Stejná sova je na sdíleném obrázku (`poseFor` v `chain.js`).
