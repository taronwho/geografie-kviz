## 51. Vejce neonemocní, jen chladne (14. 12. 2026)

Hráč nahlásil, že vejce v Hnízdě mělo rýmu a záložku Léky. Vejce ale nemoc mít nemá: bez tepla jen chladne a nakonec vychladne.

- **Logika** (`nest.js` settle): nemoc z neplněné potřeby (5 dní bez péče, oddíl 47 `guardSick`) dostane jen vylíhnutý tvor.
  Rýma holátka bez odpočinku (fáze 1) zůstává.
- **Vejce bez tepla**: náladu „Vejce chladne“ (od 3 dní) a varování mělo i dosud: od 3 dní „Vejce chladne a líhnutí stojí.“,
  od 5 dní „Vejce dlouho nikdo nezahřál.“, od 8 dní poslední varování. Po `END_AFTER` dnech vychladne. Super vzácné vejce dál jen
  uklidí Mudrlant do skladu.
- **Starší rýma vejce** (z dřívějška nebo z jiného zařízení se starší verzí) se při usazení vyléčí sama: `cured[nemoc] = sick[nemoc]`.
  Při sloučení platí pozdější den (`maxMap`), takže se znovu neobjeví. Vejce, které bylo nemocné, tak zase roste, protože nemocný
  tvor nepřibývá. Po vylíhnutí nemoc nezůstane.
- **Okno Hnízda**: vejce nemá záložku Léky, jen svoji potřebu Zahřát a Posilovače pro vejce. Nálada „Vejce má rýmu“ zmizela.
- **Statečný strážce** (oddíl 47): zpráva „hlídal(a) a vejce zatím nenastydlo“ zmizela, protože vejce už nemá co chytit.
- **Upozornění** (oddíl 38): „Vejce v Hnízdě má rýmu“ už nepřijde, protože vejce nemoc nedostane. Server text pořád zná (staré
  zařízení), ale bez nemoci ho nepošle. „Vejce v Hnízdě brzy vychladne“ zůstává.
- **Testy**: `tests/nest.test.js` (vejce bez tepla 5 dní je bez nemoci, chladne, stará rýma se vyléčí),
  `tests/nest-strazce.test.js` (strážce u vejce nic nehlásí) a `tests/e2e-nest.test.js` (vejce bez tepla bez rýmy a bez záložky Léky).
