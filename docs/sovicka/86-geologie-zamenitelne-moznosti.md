## 86. Geologie: stalaktit, stalagmit a stalagnát se nabízejí navzájem, záměrně zaměnitelné možnosti (22. 12. 2026, platí od 23. 12.)

**Přání hráče (22. 12. 2026):** v Kvízu dne (Geologie, otázka 16/16) ukazovala otázka „Co je to za útvar nebo jev?“ fotku krápníků visících
ze stropu (správně Stalaktit) s možnostmi Cenote, Mogot a Polje. „Škoda že tady nebyly možnosti stalagmit a stalagnát.“ Rozlišit
tyhle tři krápníky je ta pravá znalost, kterou má otázka ověřit.

**Proč tam nebyly:** trojice byla v zákazu `cf` (`MORE_CONFLICTS` v `scripts/lib/geologie-sources.mjs`) jako dvojice, které by
na fotce mohly být obě správně. To platí u nerostů a hornin, u krápníků ne: stalaktit visí ze stropu, stalagmit roste ze dna,
stalagnát je spojí ve sloup. A i bez zákazu by je vyměnila jednoznačnost otázky (`quiz-core.js` `uniqueChoices`): fotka útvaru je
v Geologii jen ukázkou druhu (`exampleImage`), takže každou nesprávnou možnost musí vyvrátit údaj z dat, a trojice měla stejný druh
(krasové jevy), stejné příklady (Moravský kras, Postojna) i stejný krátký popis „krasový jev“ (Wikidata).

**Nově: záměrně zaměnitelné možnosti (`f.vs`, opak `cf`):**
- Zdroj je `VERSUS` v `scripts/lib/geologie-sources.mjs` (skupiny názvů), `scripts/build-geologie.mjs` z něj dá každé položce
  skupiny pole `f.vs` se jmény ostatních. `topics/geologie.js` přičte k podobnosti `VERSUS_BONUS` 12 (víc než nejvyšší běžný
  součet známosti, druhu a okruhů), takže u otázky na jeden krápník padnou vždy oba zbývající a čtvrtá možnost je jiný krasový jev.
- Aby je jednoznačnost nevyměnila, má každý člen skupiny fakt **Vzhled** (`FORM_LOOKS` → `f.vz`): stalaktit „visí ze stropu jako
  rampouch“, stalagmit „roste ze dna vzhůru“, stalagnát „sloup od dna až ke klenbě“. Hodnoty nemají společné výrazné slovo
  (`textsDiffer` by je jinak nepovažoval za různé). Vzhled je rozlišujícím údajem, který se ukáže hned pod otázkou, a mezi
  nápovědami je hned za druhem.
- Každý má vlastní krátký popis (`FORM_DESCRIPTIONS`): „krápník visící ze stropu jeskyně“, „krápník vyrůstající ze dna jeskyně“,
  „krápníkový sloup“. Stejný popis by v denních módech (možnosti podle krátkého popisu) byl střetem s popisem a partner by vypadl.
- Brčko (tenký stalaktit) a jeskynní perla (malý stalagmit) zůstávají v zákazu se stalaktitem a stalagmitem.
- Další skupinu stačí přidat do `VERSUS` s fakty Vzhled a vlastními popisy; fotka každého člena musí ukazovat jen ten jeden útvar.

**Odehrané dny se nemění:** denní módy berou položky tak, jak byly ve hraný den (`quiz-core.js` `itemsAsOf`). Trojice má pole
`pu` s datem 23. 12. 2026 a původním popisem a `f` (`VERSUS_FROM` a `VERSUS_PAST` ve zdrojích), takže dny do 22. 12. včetně
(i místně sestavená otázka z archivu, když server otázku dne nemá uloženou) vyjdou jako dřív. Otázky uložené na serveru (zamrzlé
denní módy) se nemění vůbec. Trénink a výzvy berou novou podobu hned. Kalendář Řetězovky je po změně dat přepočítaný.

**Fotky (kontrola 22. 12. 2026):** každý z trojice musí mít fotku jen se svým útvarem, jinak by na ni pasovaly dvě možnosti.
- Stalaktit (Blue John Cavern, Wikidata): jen krápníky a brčka visící ze stropu, dno není vidět. Zůstává.
- Stalagmit: fotka z Wikidat (Aven d'Orgnac) měla vedle vysokých stalagmitů i záclony ze stropu a nejvyšší krápník sahal skoro
  ke klenbě (mohl by být stalagnát). Nová fotka (`PHOTO_OVERRIDES`): jeden stalagmit na dně Medvědí jeskyně v Kletně, bez stropu,
  autor Jacek Halicki, CC BY-SA 3.0 pl (zapsáno v `data/licenses.json`). Fotka platí pro všechny dny jako ostatní výměny fotek
  (výběr otázky na ní nezávisí a stará fotka by bez položky v datech vypadla ze seznamu licencí).
- Stalagnát (Mammoth Cave, Wikidata): výrazný sloup od dna ke stropu přes celý snímek, kolem jen drobné krápníky. Zůstává.

**Návrh dalších skupin (k rozhodnutí):** Kaňon × Soutěska × Rokle, Kaldera × Sopečný kráter × Maar, Gejzír × Termální pramen
(Vřídlo je jedno konkrétní místo), Závrt × Uvala × Polje, Meandr × Mrtvé rameno, Říční delta × Estuár, Kosa × Tombolo,
Svědecká hora × Stolová hora. Většina je dnes v zákazu `cf`, protože na fotce rozhoduje měřítko, které se nedá poznat.
