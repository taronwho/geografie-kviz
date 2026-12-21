## 71. Tajemná otázka: čím je to známé až v poslední nápovědě (21. 12. 2026, platí od 22. 12.)

Hlášení k Tajemné otázce dne 21. 12. 2026 (Technika a vynálezy, hledal se Alexander Graham Bell): 1. nápověda „Co hledáme“ ukázala
vedle druhu „vědec“ fakt „Známé dílo: telefon“. „Je blbý dát hned do první nápovědy telefon, hlavní věc proč je Bell známý.“ „To měla
být úplně poslední nápověda spíš.“

- **Příčina**: první nápověda bere k druhu nejslabší fakt otázky (`buildClues` v `mystery.js`, `weight(fact) <= OPENER_MAX`). Síla
  faktu (`factScore`) se počítá z vlastních jmen a čísel, a tak hodnota psaná malými písmeny („telefon“, „penicilin“, „žárovka“) vyšla
  jako slabá. Štítky `KNOWN_FOR_LABELS` (čím je položka známá) dřív zvedaly sílu jen záložním faktům na doplnění chudé otázky.
- **Pravidlo od 22. 12. 2026** (`KNOWN_LAST_FROM`, `KNOWN_LAST_LABELS`, `knownLastOf`; 21. 12. a starší dny zůstávají přesně, jak
  byly, protože je hráči už vidí): fakt, který říká, čím je položka známá, není v první ani v žádné dřívější nápovědě a je úplně
  poslední, osmou nápovědou „Čím je to známé“, i za ostrou fotkou. Počet nápověd zůstane osm, ostatní se posunou o jedno místo dřív
  (rozmazaná a ostrá fotka jsou 6. a 7.). Položka bez takového faktu se nemění.
  - **Štítky**: `KNOWN_FOR_LABELS` (Známé dílo, Známé objevy a díla, Cesty a objevy, Rekord a další) a stejná fakta z dalších témat:
    Slavné dílo, Slavná díla, Dílo (literární postava), Slavná stavba (architekt), Film a Filmy (herec, režisér), Módní domy, Písma
    a díla. Ne: Kapela, Členové, Slavné stavby slohu, Ve filmech (herci postavy), Autor, Země, Slavná erupce (letopočet).
  - **Víc takových faktů**: všechna jsou spolu v poslední nápovědě, každý štítek jednou (z faktů otázky, ze záložních faktů z dat,
    i „Rekord“, který jinak jen doplňuje chudou otázku).
  - **Co ještě dílo neprozradí dřív**: věta popisu nebo úryvku z článku, fakt, indicie, související jméno a jméno postavy, které
    dílo zmíní, se v dřívějších nápovědách neukáže a místo nich přijde jiná nápověda (stejně jako u vět bez nové informace). Text
    dílo zmíní, když má všechna obsahová slova jeho názvu (u názvu s víc než dvěma slovy aspoň polovinu, nejméně dvě), bez slov druhu
    a tématu a plnicích slov. U rekordu stačí 2. stupeň („nejvyšší hora světa“ × „Nejvyšší hora na Zemi.“). Související jméno, které
    je samo tímto dílem (Souvislost: Proměna u Franze Kafky), se také neukáže.
- **Příklad od 22. 12.** (Thomas Alva Edison, bez úvodu z Wikipedie): 1. Co hledáme (vědec), 2. Ano, nebo ne, 3. Délka odpovědi,
  4. Doba, 5. Z popisu, 6. Rozmazaná fotka, 7. Ostrá fotka, 8. Čím je to známé (Známé dílo: žárovka, fonograf). Franz Kafka: Proměna
  zmizí ze Souvislosti a je až v 8. nápovědě (Slavné dílo: Proměna). Bez fotky (Leonardo da Vinci) jde 8. nápovědou Slavná díla: Mona
  Lisa, Poslední večeře, Vitruviánský muž.
- **Co pravidlo nepozná**: dílo popsané jinými slovy (Fernão de Magalhães: „první plavba kolem světa“ × „obeplutí zeměkoule“). Výroky
  ano/ne, nejbližší známé místo a „Co to není“ se nefiltrují (výroky se skládají z dat a dílo neobsahují). Kapela (John Lennon × The
  Beatles) do pravidla schválně nepatří, je to spíš souvislost než dílo. Hledání slov může vynechat i větu, která jen sdílí dvě slova
  víceslovného názvu, nebo u rekordu každou větu s 2. stupněm: místo ní přijde jiná nápověda.
- **Dopad** (každá druhá položka všech témat, s úvodem z Wikipedie i bez něj): 21. 12., 14. 12. a 29. 11. beze změny (3 867 sad
  nápověd shodných do písmene), 22. 12. se změní 194 z 1 289 položek (architektura 11, biologie 7, film 33, historie 9, hudba 31,
  literatura 49, technika 6, umění 36, zeměpis 12), všechny mají osm nápověd a dílo jen v poslední.
- **Test**: `tests/mystery-known.test.js` (Bell 21. 12. beze změny a 22. 12. s telefonem až v poslední nápovědě, zamrzlé otázky
  v `tests/mystery-known-rounds.json`, starší zamrzlé otázky 24. 11. – 8. 12. a Baggio beze změny, vzorek skutečných dat všech
  témat).
