## 160. Jména obyvatel v popisu: „Rakušané“ u Rakouska (28. 12. 2026, otázky dne od 29. 12.)

Hlášení hráče 28. 12. 2026 z turnaje: otázka „Co je to za místo?“, možnosti Slovinsko, Slovensko, Rakousko a Česko. Popis z Wikipedie
„Většinu obyvatel tvoří Rakušané, největšími menšinami jsou Němci, Rumuni a Turci“ odpověď prozradil.

**Příčina:** zakrytí názvu (`getWordStems`, `maskLeaks` v `quiz-core.js`) skloňuje název a odvozuje z něj přídavná jména. Jméno obyvatel
má ale často jiný kmen (Rakousko – Rakušan, Polsko – Polák, Turecko – Turci, Řecko – Řek) nebo je tak krátké, že ho kontrola příbuzných
slov schválně nebere (Nor, Fin, Srb, Ir). Stejně zůstával jazyk (němčina, řečtina, polština, irština) a druhé jméno obyvatel (Vlámové
a Valoni u Belgie, Khmerové, Malgaši, Peršané, Skotové a Velšané).

### Seznam a pravidlo (`jmena-obyvatel.js`)

- `PLACES`: místo a slova v 1. pádě. Velkým písmenem obyvatel (`Rakušan`), malým písmenem přídavné jméno (`khmersk`) nebo začátek jména
  jazyka (`němčin`). Jen to, co se z názvu odvodit nedá. Tvary (pády, ženský tvar, přivlastnění, množné „-ští“, jazyk na „-ština“) si
  modul složí sám.
- Přídavná jména národností už zná `DEMONYMS` v `quiz-core.js` (holandský, britský), tady se neopakují. Že se s nimi kryje i seznam
  Řetězovky (`COUNTRY_WORDS`), hlídá test.
- Města, kraje a ostrovy mimo seznam: pravidlo název + měkká souhláska + „-an“ (Čaďan, Zlíňan, Olomoučan, Kapverďan) a složenina
  víceslovného názvu (telavivský). Jen když je odpovědí místo.
- Zaniklý stát s přídavným jménem v názvu (Rakouské císařství, České království) bere lidi a jazyk té země.

**Co se nezakryje schválně:**

- jména obyvatel nesprávných možností: „Češi“ v popisu Rakouska zůstanou i vedle možnosti Česko. Zakrývá se jen podle odpovědi,
- běžná slova podobná krátkému jménu: norma, finále, dánek, čechrat. Krátká jména se poznají jen velkým písmenem a s koncovkou pádu.
  „Řeka“ a „Řeky“ na začátku věty je řeka, uprostřed věty Řek,
- jazyk, který k názvu nepatří (němčina u Rakouska), a národ bez společného kmene s názvem (Sinhálci, Paštunové, Mapučové): jsou to
  poctivá vodítka,
- jiné místo uvnitř odpovědi: „Skotsko“ a „Wales“ u Spojeného království, „sovětský“ u Ruska, „uherský“ u Maďarska.

### Kde platí

`censorPeople` v `quiz-core.js` volá `hideAnswer` (popis, další věty, Tajemná otázka i její děj), `censorCountry` (otázka „Ve kterém
státě?“) a `factRevealsAnswer`: nápověda „Úřední jazyk: němčina“ se u Německa nenabídne. Stejně tak úvod předchozího článku v Řetězovce
(`subjectText`). Do `censorName` schválně nepatří: podle něj se vybírají možnosti i celé řetězy, takže kalendář Řetězovky ani Dobývání
se nemění.

**Platnost:** od 29. 12. 2026 (`PEOPLE_FROM`). Otázky dne před ním, archiv a rozehraný týden Bosse se sestaví celé jako dřív
(`composeRound` s `legacyPeople`), výzvy a turnaj se řídí dneškem, takže oba telefony mají stejnou otázku. Trénink, duel a Dobývání hned.
Text načtený až po sestavení otázky se řídí příznakem `peopleText`.

### Kontrola

`tests/jmena-obyvatel.json` má jména obyvatel, přídavná jména a jazyky 196 států a 118 území, krajů, měst, ostrovů a zaniklých států.
`tests/obyvatele-tvary.js` je skloňuje nezávisle na modulu (přes 12 tisíc tvarů). Před úpravou zůstal aspoň jeden tvar vidět u 33 států
a 23 dalších míst, po ní u žádného. Jména skutečně použitá v úvodech české Wikipedie (207 států a míst) ukázala totéž: 34 míst mělo
v úvodu slovo, které dřív prozradilo odpověď.

**Nový stát nebo území:** přidat řádek do `tests/jmena-obyvatel.json` (u státu to test vyžaduje) a do `PLACES` jen to, co test ohlásí.

Testy: `tests/answer-leak.test.js`.
