## 67. Psaná odpověď: kratší tvary a další názvy s pojistkami (20. 12. 2026)

Hráč napsal v Bossovi týdne „guláš“ u Gulášové polévky a „sušenka štěstí“ u Koláčku štěstí a hra neuznala ani jedno. Příčina: psaná
odpověď znala jen název položky, další názvy tématu a kratší tvar bez pár pevných slov (Hrad, Bitva, jezero), polévku ani omáčku ne.
Další název z úvodu článku („Koláček štěstí, také sušenka štěstí, je křupavá sušenka“) se jen zakrýval, jako odpověď neplatil. Platí to pro všechny
psané odpovědi: trénink (do 28. 12. 2026, oddíl 152), Boss týdne i Tajemnou otázku (`quiz-core.js` `checkAnswer`).

Co se nově uzná:
- **Kratší tvar bez obecného slova druhu.** Přívlastek bez druhu na konci (Gulášová polévka: gulášová, Sacherův dort: Sacherův,
  Oravský hrad: oravský), jméno bez druhu na začátku (Letiště Keflavík: Keflavík, Mlhovina Trifid: Trifid) i jiný pád a překlep
  (gulášovou). Obecné slovo je z pevného seznamu (polévka, omáčka, dort, koláč, sušenka, salát, chléb, sýr, pivo, čaj, hrad, zámek,
  most, katedrála, kostel, jezero, řeka, ostrov, poloostrov, záliv, pohoří, válka, bitva, říše, království a další) nebo je to druh
  položky z dat (`ty`: nerv, kost, jev, písmo, letiště, stadion).
- **Hovorový tvar polévky a omáčky** z přívlastku -ová, -ový, -ové: gulášovka, hrachovka, koprovka.
- **Další názvy z úvodu článku**: „X, také Y“, „též“, „zvaný“, „neboli“, „čili“, „nebo“ a názvy v závorce úvodní věty (sušenka štěstí,
  Sulfan čili sirovodík, Hřib žlutomasý neboli babka). Platí v jiném pádě a s překlepem, ale jen celé (samotná „sušenka“ ne).
  Doplní se i tehdy, když se úvod článku načte až po zobrazení otázky.
- Koláček štěstí má i pevný další název sušenka štěstí (`topics/jidlo.js`), takže projde i bez Wikipedie.

Pojistky, aby kratší tvar neukázal na jinou věc:
- Neprojde název jiné položky tématu ani jeho překlep, jiný pád nebo další název (příjmení osoby). Proto „guláš“ u Gulášové polévky
  **dál neprojde**: Guláš je v tématu Jídlo samostatný pokrm. Naopak „gulášová“ u Guláše také ne. Projde „gulášová“ i „gulášovka“.
- Neprojde slovo nebo kratší tvar jiného názvu tématu (botnický u Botanického zálivu kvůli Botnickému zálivu, desetiletá u Devítileté
  války, Doppler u Dopplerova jevu kvůli Christianu Dopplerovi) ani přívlastek, který mají i jiné názvy tématu (kuřecí: Kuřecí
  polévka i Kuřecí nugeta, tatarská: Tatarská omáčka i Tatarský biftek).
- Čísla a římské číslice dál přesně (Ludvík XV. u Ludvíka XIV. ne), název jiného státu ani jako překlep (Slovinsko u Slovenska ne).
- Jednoslovný kratší tvar má aspoň pět písmen (Kost, Réva ne). Obecný přívlastek kratším tvarem není (Malá, Horní, Zimní, Velká,
  Sociální, Světový, Virtuální).
- Vlastní jméno díla, skupiny nebo postavy se nezkracuje (skupina Visací zámek, film Prokletý ostrov, Žebrácká opera, Divadelní
  román, Drážďanský triptych) a stavba s předložkou také ne (Kostel na Hrázi).
- Další název z článku jen u článku o položce samé: název článku i podmět úvodní věty odpovídají názvu (ne Dannebrog u Dánska, kde je
  článek o vlajce, ne povídka Proměna u Řehoře Samsy). Ne samotné křestní jméno nebo přezdívka víceslovného jména (Josip, Chromý),
  ne zkratka titulu (CBE), ne „špatně přeloženo“, ne cizí písmo, ne údaj s číslem, nejvýš šest slov a osm názvů.

Ověření (skript nad všemi `data/*.json`, otázka na název): nový přijímaný tvar získalo 1 193 otázek z 46 300 (1 232 tvarů), nejvíc
architektura (324), zeměpis (295) a historie (187); film a chemie žádný, díla v literatuře, hudbě a umění skoro žádný. Odpověď jedné
položky uznaná u jiné (stejné téma, vstup = název, další názvy a kratší tvary) se nepřidala žádná, naopak jich 769 ubylo (dřív třeba
„Panny Marie“ u každé katedrály Panny Marie). Další názvy z úvodu článku přibyly u 205 z 1 128 uložených úvodů (264 názvů). Náhodný
vzorek 70 nových tvarů prošel ručně: 67 správně, sporné jen „německý“ u Řádu německých rytířů a „cílená“ u Biologické léčby (obecný
přívlastek z dalšího názvu) a technický tvar „dršťk“, díky kterému projde „dršťka“ u Dršťkové polévky.

Technika: `shortAnswerForms`, `looseAnswerForms`, `textAnswerAliases` a `checkAnswer(input, question, scope)` v `quiz-core.js`;
`scope = { item, items, aliases }` (položka, položky tématu a jejich další názvy) zapne pojistky, hra ho skládá v `typedScope`
(`app.js`) a rejstřík tématu sestaví už při načtení otázky (`prepareAnswerScope`). Další názvy z článku nese otázka jako
`question.textAliases` (`composeRound`, později `applyWikiText`). Testy: `tests/quiz-core.test.js`, `tests/jidlo.test.js`.
