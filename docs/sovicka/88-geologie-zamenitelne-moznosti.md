## 88. Geologie: útvary, které se pletou, se nabízejí navzájem a poznají se jen z fotky (22. 12. 2026, krápníky platí od 23. 12., tři dvojice od 24. 12.)

**Přání hráče (22. 12. 2026):** v Kvízu dne (Geologie, otázka 16/16) ukazovala otázka „Co je to za útvar nebo jev?“ fotku krápníků visících
ze stropu (správně Stalaktit) s možnostmi Cenote, Mogot a Polje. „Škoda že tady nebyly možnosti stalagmit a stalagnát.“ Rozlišit
tyhle tři krápníky je ta pravá znalost, kterou má otázka ověřit. Týž den přibylo rozhodnutí nechat u krápníků jen fotku (bez údaje
Vzhled pod otázkou) a přidat dvojice Gejzír a Termální pramen, Meandr a Mrtvé rameno, Říční delta a Estuár.

**Proč se nenabízely dřív:** dvojice byly v zákazu `cf` (`MORE_CONFLICTS` v `scripts/lib/geologie-sources.mjs`) jako možnosti, které by
na fotce mohly být obě správně. A i bez zákazu by je vyměnila jednoznačnost otázky (`quiz-core.js` `uniqueChoices`): fotka útvaru je
v Geologii jen ukázkou druhu (`exampleImage`), takže každou nesprávnou možnost musí vyvrátit údaj z dat.

**Skupiny (`VERSUS`):**

| Otázka na | Vždy nabídne | Další možnosti jen z |
| --- | --- | --- |
| Stalaktit, Stalagmit, Stalagnát | zbývající dva krápníky | Závrt, Polje, Mogot, Uvala, Ponor |
| Termální pramen | Gejzír | Stratovulkán, Podmořská sopka, Bahenní sopka, Lávové jezero, Štítová sopka, Lahar |
| Meandr | Mrtvé rameno | Říční delta, Estuár, Laguna, Vodopád, Korálový útes, Kosa |
| Mrtvé rameno | Meandr | Říční delta, Estuár, Vodopád, Tombolo, Kosa, Soutěska |
| Říční delta, Estuár | druhý z dvojice | Vodopád, Kaňon, Rokle, Soutěska, Obří hrnce, Tombolo |

- **Gejzír termální pramen nenabídne.** Gejzír je druh termálního pramene (říká to i jeho krátký popis), takže na fotce erupce by byly
  správně obě možnosti. Opačně to vychází: klidné jezírko bez erupce gejzír není. Proto má skupina `of: ['Termální pramen']` a u gejzíru
  zůstává zákaz `cf`. Vřídlo je zakázané v obou směrech (jedno konkrétní místo, které je termálním pramenem i gejzírem).
- **Další možnosti jsou uzavřený seznam (`VERSUS_OTHERS` → `f.vo`),** protože bez údaje pod fotkou musí každou z nich vyvrátit sama fotka.
  U krápníků proto chybí jeskyně (Krápníková, Punkevní, Koněpruské), propasti, brčko i jeskynní perla, u termálního pramene
  sopečné jezero, kaldera, vyvěračka a fumarola, u řek údolní niva a u meandru i kaňon, protože Saar teče hlubokým údolím.
- Krátké popisy (`FORM_DESCRIPTIONS`) i Vzhled (`FORM_LOOKS` → `f.vz`) jsou u každého člena jiné. Stejný popis by v denních módech
  (možnosti podle krátkého popisu) byl střetem s popisem a partner by vypadl.

**Jak to funguje:**
- `scripts/build-geologie.mjs` dá členům skupiny `f.vs` (partneři), `f.vo` (další povolené možnosti) a `f.vz` (Vzhled). `topics/geologie.js`
  `choiceSimilarity` přičte partnerům `VERSUS_BONUS` 12 (padnou vždy) a možnostem mimo `vo` dá `UNLISTED` -100 (nepadnou).
- `exampleImage` je u položek s `vs` false: fotka není jen ukázkou druhu, ale dokladem. Jednoznačnost pak nic neukazuje ani nevyměňuje.
- `photoDecides(položka)` vrátí Vzhled. `quiz-core.js` `composeRound` ho ukáže hned pod otázkou jen tehdy, když se fotka nenačetla
  (`shownMissing` z `app.js`). Možnosti jsou v obou případech stejné. Témat bez `photoDecides` se změna netýká.

**Co hráč uvidí:**

| Kde | Před odpovědí | Nápověda | Po odpovědi |
| --- | --- | --- | --- |
| Trénink, Dnešní otázka, Kvíz dne, Víkendový kvíz, Boss, výzva, turnaj | fotka a možnosti (nebo psaná odpověď) | Vzhled, pak Typické příklady, v tréninku i úvod článku se zakrytými jmény | Vzhled mezi fakty |
| Bleskovka, Přežití, Půlnoční výzva | fotka a možnosti | žádná | Vzhled mezi fakty |
| Fotka se nenačetla | otázka, Vzhled a možnosti | Typické příklady, úvod článku | Vzhled mezi fakty |
| Tajemná otázka | vlastní řada nápověd z dat, fotka je jednou z nich | Vzhled jako jeden z údajů | Vzhled mezi fakty |

Obrácená otázka (název a výběr z fotek) ani vlastní textová otázka pro útvary v aplikaci nejsou.

**Odehrané dny se nemění:** denní módy berou položky tak, jak byly ve hraný den (`quiz-core.js` `itemsAsOf`). Krápníky mají `pu`
do 23. 12. 2026, tři dvojice a gejzír (jen nápověda Vzhled) do 24. 12. 2026, s původním popisem a `f` (`from` ve `VERSUS` a `VERSUS_PAST`).
Server otázky dopředu nechystá: uloží ji první přihlášený hráč dne a přijme jen dnešek a včerejšek (Boss tento a minulý týden, Víkendový kvíz
jen o víkendu, `question_snapshot_claim` a `daily_snapshot_seed_ok`), takže stačí nasadit před začátkem dne platnosti. Boss týdne bere
položky k pondělí a Víkendový kvíz k pátku. Výběr Dnešní otázky, Kvízu dne, Tajemné otázky a Bosse je před změnou a po ní stejný (porovnáno
od 14. 12. 2026 do 22. 1. 2027). Trénink a výzvy berou novou podobu hned. Kalendář Řetězovky je po změně dat přepočítaný.

**Fotky (kontrola 22. 12. 2026, prohlédnuté i ve velikosti panelu na telefonu, kde se ukazují celé bez ořezu):** každý člen musí mít fotku
jen se svým útvarem. Náhrady jsou v `PHOTO_OVERRIDES`, licence v `data/licenses.json`. Platí pro všechny dny jako ostatní výměny fotek
(výběr otázky na nich nezávisí a stará fotka by bez položky v datech vypadla ze seznamu licencí). Jiná fotka znamená novou kontrolu, hlídá to
`tests/geologie.test.js`.
- Stalaktit (Blue John Cavern, Wikidata): jen krápníky a brčka visící ze stropu, dno není vidět. Zůstává.
- Stalagmit: Aven d'Orgnac z Wikidat měl v záběru i záclony ze stropu. Nově jeden stalagmit na dně Medvědí jeskyně v Kletně (Jacek Halicki,
  CC BY-SA 3.0 pl).
- Stalagnát (Mammoth Cave, Wikidata): výrazný sloup od dna ke stropu přes celý snímek, v pozadí na stropě drobné krápníky. Zůstává, osm
  prohlédnutých náhrad nebylo čistších.
- Gejzír (Pohutu, Wikidata): jasná erupce. Zůstává.
- Termální pramen: Churning Caldron z Wikidat stříkal jako gejzír. Nově Grand Prismatic Spring v Yellowstonu, klidná hladina s párou
  (Jim Peaco, National Park Service, volné dílo).
- Meandr: řeka Nowitna z Wikidat měla kolem sebe i mrtvá ramena. Nově Sárská smyčka z vyhlídky Cloef, souvislá řeka v oblouku
  (Gerd Eichmann, CC BY 4.0).
- Mrtvé rameno: Finna z Wikidat měla v záběru i samotnou řeku v zákrutu. Nově „Srdce Jugry“ na Sibiři, uzavřené rameno
  s oběma konci v záběru a bez řeky (Ted.ns, CC BY 4.0).
- Říční delta: delta Nilu z Wikidat neměla vidět ramena a připomínala záliv s lagunami. Nově delta Leny, vějíř ramen na snímku
  družice Landsat v nepravých barvách (volné dílo).
- Estuár: ústí Exe z Wikidat zavírala kosa. Nově ústí Temže z družice, nálevka otevřená do moře (NASA, volné dílo).

**Další skupina:** stačí ji přidat do `VERSUS` s datem platnosti, fakty Vzhled, vlastními popisy, seznamem dalších možností a původním stavem
ve `VERSUS_PAST`. Fotka každého člena musí ukazovat jen ten jeden útvar.

**Návrh dalších skupin (k rozhodnutí):** Kaňon × Soutěska × Rokle, Kaldera × Sopečný kráter × Maar, Závrt × Uvala × Polje, Kosa × Tombolo,
Svědecká hora × Stolová hora. Většina je dnes v zákazu `cf`, protože na fotce rozhoduje měřítko, které se nedá poznat.
