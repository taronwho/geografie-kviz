## 115. Tajemná otázka s otevřenou klávesnicí (25. 12. 2026)

Hlášení hráče 25. 12. 2026 (dva snímky): s klávesnicí zbylo na obrazovku asi 360 × 408 px a políčko tipu bylo napůl schované pod
tlačítky Minulé dny a Zpět domů.

- **Při psaní** se schová sova, nadpis s datem, spodní tlačítka a spodní lišta. Zůstane úzký pruh se stavem a tipy, políčko a hned pod ním
  nejnovější nápověda. Políčko drží nahoře i při posouvání nápověd. Po zavření klávesnice je všechno zpět.
- **`kb-typing`** na `<html>` (`app.js` `syncKeyboard`): píše se a klávesnice ubrala místo. Chrome na Androidu s klávesnicí zmenší celé okno
  (`interactive-widget=resizes-content`), takže `kb-open` tam nevznikne a klávesnice se pozná podle výšky okna bez ní. Třída zmizí až
  s návratem výšky, ne se ztrátou zaměření, ať tlačítko neuhne pod prstem.
- **Políčko** je `type="search"` bez křížku: u obyčejného textu Chrome přidával nad klávesnici pruh s automatickým vyplňováním (60 px),
  i s `autocomplete="off"`. V testu se to ověřit nedá, jen na telefonu.
- Test: `tests/e2e-mystery.test.js` (klávesnice, 360×408 tmavý a 360×330 světlý režim).
