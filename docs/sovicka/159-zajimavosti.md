## 159. Zajímavost dne: 366 předem ověřených textů „Tento den v dějinách“ (28. 12. 2026)

### 159.1 Co se změnilo

Žárovka u sovy ukazuje každý den jednu událost, která se stala přesně v ten den. Dřív ji v noci psal jazykový model (Gemini přes GitHub
Actions) bez lidské kontroly a byly v ní chyby: posunuté datum a kostrbatá čeština. Teď je 366 textů připravených předem, každý údaj je
ověřený ve dvou nezávislých zdrojích a všechno je uložené přímo ve hře. Nic se v noci nespouští, hra nevolá žádný jazykový model.
Každý text nezávisle ověřil někdo jiný, než kdo ho psal. Existence všech odkazovaných článků na české Wikipedii je ověřená.

Texty jsou každý rok stejné, dokud nevznikne další sada (159.5). Jen „před kolika lety“ se počítá z dnešního roku.

### 159.2 Kde co je

| Soubor | Co v něm je |
| --- | --- |
| `data/zajimavosti/<MM>.json` | texty měsíce, klíč je den `"01"` až `"31"` (únor do `"29"`), jeden den na řádek |
| `docs/zajimavosti-zdroje/<MM>.json` | zdroje ke každému dni, do hry se nenasazují (`pages.yml` složku `docs` nekopíruje) |
| `zajimavost.js` | logika bez DOMu: soubor měsíce, výběr dne, řádek „před 131 lety · 4. ledna 1896“, řádek o původu |
| `app.js` (`loadDailyFact`, `openFact`) | načtení, žárovka a okno |
| `scripts/zajimavosti.js` | pravidla textů, kontrola a vložení do hry |

Tvar jednoho dne: `{ "year", "title", "text", "url", "page", "category" }`. Zdroje: `{ "event", "sources": [{ "url", "says" }, …], "numbers" }`.

### 159.3 Jak to funguje ve hře

- Den je pražský (`getDayKey`). Načte se jen soubor dnešního měsíce a v paměti zůstane celý, text se vybírá při každém použití podle
  dnešního dne. Po půlnoci je tak hned nový text a žárovka znovu svítí, i když hra zůstala otevřená (nový den se hlídá po návratu do hry a
  každou půl minutu). V novém měsíci se načte další soubor.
- Bez internetu: všech dvanáct souborů (asi 220 kB, po kompresi polovina) je v předběžné mezipaměti service workeru. Aktuální a příští
  měsíc by nestačily hráči, který hru delší dobu neotevře s internetem. Nezměněné soubory se při nové verzi nestahují znovu.
- 29. únor má svůj text, ukáže se jen v přestupném roce.
- Okno: titulek, „před kolika lety“ s celým datem, text, tlačítko **Číst víc na Wikipedii** a řádek o původu: „Zdroj: Wikipedie, článek X.
  Text připravila umělá inteligence, údaje jsou ověřené ve dvou zdrojích.“ S nejdelším dovoleným textem se vejde bez posouvání na 360×640.
- Bez textu pro dnešní den, s poškozeným souborem nebo s odkazem jinam než na českou Wikipedii se žárovka jen neukáže.
- Přečtení (`mudrlant.fakt`), podmínka Čistého dne a panel „sova má pro tebe ještě zprávu“ na Dnes jsou beze změny.
- Automatické testy zajímavost vidí jen se značkou `mudrlant.faktTest` (`tests/fakt-dne.js`), jinak by jim skutečné texty každý den měnily
  úvod.
- Starší nainstalovaná verze hledá `data/fakt.json`. Ten po nasazení zmizí a žárovka se v ní neukáže, dokud se hra sama neobnoví.

### 159.4 Pravidla a oprava textu

- **Událost:** stala se přesně v ten den a měsíc, zdroje se na datu shodují. Zajímavá pro širokou českou veřejnost, konkrétní příběh věci,
  vynálezu, místa, zvířete nebo rekordu má přednost před bitvami a smlouvami. Narození nejvýš 5× a úmrtí 2× za měsíc, neštěstí a války
  nejvýš 4×, aspoň 6 událostí v měsíci z českých zemí nebo o Češích a Slovácích.
- **Text:** 3 až 4 věty, 220 až 430 znaků, titulek do 55 znaků bez tečky. První věta řekne, co se stalo a kdy (rok musí být v textu). Čtenář
  všemu rozumí napoprvé. Bez středníku, tří teček, dlouhé pomlčky a „Věděli jste, že“.
- **Nic, co platí jen letos:** žádné „před 100 lety“, „letos“, „dodnes nepřekonaný“, „nejnovější“. Rekord nebo počet jen s rokem, ke kterému platí.
- **Kategorie:** sedm, každá v měsíci 3× až 7×, nejvýš dvakrát za sebou. Během roku se neopakuje titulek ani událost.
  Dvě různé události ze stejného článku kontrola jen ohlásí (POZOR).
- **Ověření:** den, měsíc, rok, každé číslo a jméno ve dvou nezávislých zdrojích, aspoň jeden mimo Wikipedii. Co se nepotvrdí, do textu
  nesmí. `url` je existující článek české Wikipedie, `page` jeho přesný název.

Oprava jednoho dne:

1. Ověřit údaj ve dvou zdrojích a upravit řádek dne v `data/zajimavosti/<MM>.json` i v `docs/zajimavosti-zdroje/<MM>.json`.
2. `node scripts/zajimavosti.js` (pravidla) a `node --test tests/zajimavosti.test.js`.
3. Nasadit jako každou změnu. Hráči dostanou opravu s novou verzí hry.

### 159.5 Další roční sada

1. Nové texty psát mimo hru do jedné složky: `<MM>.json` a `<MM>-zdroje.json` (tvar v 159.2). Práce se dá rozdělit po měsících mezi víc
   agentů. Jako zadání slouží 159.4 a dosavadní sada, ať se události neopakují.
2. Po dopsání druhé čtení: jiný agent ověří datum, rok, čísla a jména každého textu znovu, nezávisle na tom, kdo ho psal, a
   že odkazovaný článek na české Wikipedii existuje.
3. V `scripts/zajimavosti.js` posunout `LAST_YEAR` na rok před vznikem sady.
4. `node scripts/zajimavosti.js --vloz <složka>` zkontroluje a zapíše texty i zdroje a vypíše, kolik dnů se změnilo. Měsíc s chybou
   nezapíše, řekne proč a ve hře zůstane dosavadní. Hotovo je při poslední větě „všech 366 dnů je v pořádku“ a návratovém kódu 0. Druhé
   spuštění musí hlásit samé nuly. Jen některé měsíce: `--vloz <složka> 01 02`.
5. `node --test tests/zajimavosti.test.js` a `tests/e2e-fact.test.js` (všechny texty bez posouvání na 360×640 a 390×780).
6. Nasadit. Předchozí sada zůstává v historii repozitáře.

### 159.6 Testy

- `tests/zajimavosti.test.js`: výběr dne, skloňování, 29. únor, pravidla všech 366 textů a zdrojů, opakování, mezipaměť.
- `tests/e2e-fact.test.js`: okno, přečtení, půlnoc a konec roku s otevřenou hrou, délka textů na obou telefonech. `tests/e2e-balicky.test.js`:
  zajímavost bez internetu. `tests/e2e-cisty-den.test.js`: Čistý den a zpráva od sovy.
