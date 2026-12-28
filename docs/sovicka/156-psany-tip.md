## 156. Psané odpovědi: klub podle města, příbuzné slovo a tip, který je blízko (28. 12. 2026)

Podněty uživatele z jednoho dne: Tajemná otázka vzala tři pokusy za „mistrovství republiky v hokej“, „Česká extraliga“ a „extraliga
ceskeho hokeje“ (správně Extraliga ledního hokeje) a Boss týdne neuznal „Třinec“ u klubu HC Oceláři Třinec ani „atlet“ u atletiky.
Posouzení je v modulu `psany-tip.js` a volá se jen tam, kde se ještě píše (oddíl 152). Zadání, přijímané názvy ani zakrývání
textu se nemění, takže platí i pro otázky, které už jsou uložené na serveru.

### Uzná se navíc (Boss týdne a Tajemná otázka)

- **Klub podle města nebo přezdívky** (`clubMatch`): Třinec, Oceláři, Kometa, Boston. Zkratky (HC, FC, MFK) a čísla se neberou v úvahu.
  Neuzná se obecné slovo (United, City), přídavné jméno (Bílí), Praha a město nebo jméno, které má ve stejném sportu jiný stejně
  známý klub (Manchester, Madrid). Když je známý jen jeden z nich (Baník Ostrava proti Baníku Most), platí ten známý.
- **Sport** (`kindMatch`, jen boss): označení sportovce (atlet, hokejista, plavkyně), disciplína z dat (desetiboj) a běžná slova ze
  `SPORT_WORDS`. Slovo, které je názvem jiné možnosti, neprojde.
- **Část názvu u veličin, studií a výrobců** (`kindMatch`, jen boss): proud u elektrického proudu, Škoda u Škoda Transportation, pokud
  tu část nemá i jiná možnost.
- **Extraliga ledního hokeje**: Hokejová extraliga, Česká hokejová extraliga a Tipsport extraliga (`COMMON_NAMES` v `quiz-core.js`).

### Blízko (jen Tajemná otázka, i v archivu)

Tip, který je blízko, nestojí pokus a hra řekne, ať to hráč zkusí znovu trochu jinak. Dřívější strop dvou upozornění za den zmizel.
Hláška je jantarová, červená zůstává jen pro špatný tip. `isClose` vrací:

- `preklep`: název s větším překlepem (`isNearMiss`),
- `cast`: jen část názvu (`isPartialAnswer`), i název bez čísla (Karel u Karla IV.),
- `blizko`: tip obsahuje výrazné slovo názvu (i v jiném tvaru, hokejová a hokej, Petřín a petřínská) a všechna ostatní slova na
  hledanou věc sedí: jsou v jejím druhu, krátkém popisu nebo údajích, jsou národností její země, nebo znamenají stejný druh věci
  (`KIND_GROUPS`: mistrovství, liga a pohár jsou soutěž). Blízko je i celý název s jedním slovem navíc (Doktor Faust u Fausta).

Pokus dál stojí: přesný název jiné položky (Slovinsko u Slovenska), jiné číslo (Karel V. u Karla IV.), jiná země (Slovenská
extraliga), jiná osoba se stejným příjmením (Josef Čapek u Karla Čapka) a obecný tip bez slova z názvu (česká liga).

Testy: `tests/psany-tip.test.js` (skutečná data), `tests/e2e-mystery.test.js` (hláška a nepočítaný tip), `tests/e2e-boss.test.js`.
