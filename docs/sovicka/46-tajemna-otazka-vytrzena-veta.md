## 46. Tajemná otázka: bez vět vytržených z kontextu (13. 12. 2026, platí od 14. 12.)

Hlášení hráče k Tajemné otázce dne 13. 12. 2026 (Sport, hledal se Roberto Baggio): 4. nápověda „Z článku · Souvislost“ ukázala
„[***] později označil tento moment za nejhorší ve své kariéře.“ a „Souvisí s: Juventus FC“. „4 nápověda je nic neříkající.“

- **Příčina**: úryvek z článku (`quiz-core.js` `composeRound`, nápověda `excerpt`) obsahoval jen poslední větu úvodu. Předchozí věta
  (nepromění penaltu ve finále MS 1994 proti Brazílii) v něm nebyla, takže „tento moment“ v nápovědě nic neznamenal. `buildClues`
  (`mystery.js`) bral věty z článku i popisu, pokud po zakrytí nesly aspoň nějaký údaj (`isBareText`), na odkaz dozadu se nedíval.
- **Pravidlo od 14. 12. 2026** (`CONTEXT_FROM`, `needsContext`; dnešní a starší hádanky zůstávají přesně, jak byly, protože je hráči
  už vidí): věta z článku nebo popisu, jejíž smysl stojí na předchozí větě, se v nápovědách neukáže a místo ní přijde jiná nápověda.
  Platí pro úryvek „Z článku“, věty popisu i záložní „Další věta popisu“. Výjimka: v úryvku smí závislá věta zůstat jako druhá hned za
  první, ze které vychází, protože se spojí do jedné nápovědy („První [***] používali Řekové a Římané. Ti ji nazývali…“). Závislá věta:
  - ukazovací zájmeno se slovem o události, čase nebo myšlence: „tento moment“, „tato událost“, „ten zápas“, „po tomto neúspěchu“,
    „v této době“, „toho roku“, „z tohoto důvodu“, „na tento akt“;
  - „téhož roku“, „tentýž“, „zmíněný“, „výše uvedený“;
  - věta, která začíná odkazem: „To…“, „Ten…“, „Ti…“, „Tím…“, „Tímto…“, „Tehdy…“, „Proto…“, „Přesto…“, „Zde…“, „Díky tomu…“,
    „Toto jsou…“.
- **Co zůstane**: „Tento druh žije…“, „Tato skladba patří…“, „Tento park nabízí…“ mluví o hledané věci, a tak smysl mají (slovo druhu
  z `typeLabel` se nepočítá vůbec). Odkaz vyřešený ve stejné větě také: „z roku 1975 a téhož roku i jako singl“, „Od doby svého vzniku…,
  z toho důvodu…“, odkaz za čárkou („…vynalezl olejomalbu, ačkoli toto tvrzení…“; ne však „v tomto roce“ bez letopočtu), „platí totéž
  co pro…“, „To, co dnes známe…“.
- **Proč vynechat, a ne spojit s předchozí větou**: předchozí věta v úryvku často není (u Baggia ji úryvek vynechal) a spojené věty by
  byly stěna textu. Vynechat je bezpečné: nápověd je pořád osm, místo věty přijde jiná nápověda z dat.
- **Dopad** (kalendář s úvodem z Wikipedie jako v aplikaci): od 14. 12. 2026 na 200 dní se změní nápovědy dvou otázek dne (7. 3. 2027
  Quentin Tarantino: „V té době považoval…“; 2. 4. 2027 Energie: „Proto součet…“), vždy jedna věta. Z 1 128 položek s uloženým úvodem
  (`tests/wiki-intros.json`) se nápovědy změní u 38. Za posledních 31 dní (13. 11. – 13. 12.) by pravidlo zasáhlo dvě nápovědy (12. 12.
  Henry Ford: „Díky tomu se model [***] T stal…“; 13. 12. Roberto Baggio), ty dny ale zůstávají beze změny.
- **Test**: `tests/mystery-context.test.js` (přesná věta z hlášení, zamrzlá otázka 13. 12. v `tests/mystery-baggio-round.json`
  a zamrzlé otázky 24. 11. – 8. 12.).
