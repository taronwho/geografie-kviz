## 169. Oblékání Mudrlanta: šatník s velkou sovou, čisté ikonky a barvy (29. 12. 2026)

Přání hráče 29. 12. 2026: „Velkou revizi potřebuje oblékání mudrlanta funkčnost, přebarvování atd., včetně ikonek.“ Podmínky získání, uložené
volby (`mudrlant.look`) ani zápis sovy v profilu se nezměnily.

### Co hráč uvidí (Nastavení → Mudrlant)

- **Velká sova uprostřed**, kolem ní čtyři místa (Hlava, Obličej, Krk, Ruka) a pod ní **Oblek**. Každé tlačítko ukazuje, co má Mudrlant na sobě,
  ve skutečné barvě. Vybrané místo je zvýrazněné.
- **Pod sovou je vždy jen jeden výběr.** U místa řádek „Krk: Šála“ a „Máš 5 z 20“, dlaždice doplňků (nejdřív získané, pak zamčené) a hned
  pod nimi barvy. U Obleku devět dlaždic talárů.
- **Vlastní barva** doplňku má posuvník odstínu, vlastní oblek odstín a světlost. Posuvníky jsou vidět, jen když je vlastní barva nasazená, takže
  vždy ukazují barvu, kterou Mudrlant opravdu má. Při tažení se hned mění velká sova i ikonky, uloží se po puštění.
- **Zamčená věc** je zřetelná a má zámek. Po klepnutí se pod mřížkou ukáže karta s názvem a podmínkou. U odznaku i věta, co pro něj udělat.
  Karta zmizí po dalším klepnutí, po přepnutí místa a po zavření okna.
- **Nový telefon:** když má hráč sovu jako obrázek profilu a Mudrlant na telefonu nemá nic na sobě, oblékne se podle profilu
  (`adopt` v `look-satnik.js`). Co už na telefonu vybrané je, to se nepřepíše.

### Kód

- `look-satnik.js` (`MudrlantWardrobe`): celé okno, klepnutí, karta zamčené věci, živý náhled odstínu. Dřív to bylo v `look-owl.js`, který teď
  sovu jen kreslí (vrstvy, ikonky, zápis pro profil).
- `look-robes.js`: výběr obleku. Sekce má `panel: true`, takže ji `lookSections` v `app.js` samostatně nekreslí a zobrazí ji šatník.
- `doplnky-barva.js` (`MudrlantAccColor`): vlastní odstín doplňku. Vezme nejbližší hotovou barvu a otočí odstín jen u bodů, které se mezi hotovými
  barvami liší. Peří, obrys, zobák, kov a sklo jsou ve všech barvách stejné, proto se nezmění. Dřívější filtr `hue-rotate` barvil celou
  vrstvu včetně peří a ruky. Výsledek zůstává v paměti (nejvýš 60 obrázků), takže překreslení okna nebliká. Bez plátna zůstane nejbližší hotová barva.
- `look-owl.js`: pořadí vrstev je lemy (pod sovou), logo, předměty. Lem `<id>-lem.webp` dělá krémový okraj kolem celé oblečené sovy bez plátna.
  Stín (`drop-shadow`) patří na obal sovy (`wrapClass`), na samotném logu ho maska čepice uřízla a zůstal kolem něj šedý obdélník.
- Šedý a bílý Mudrlant drží předmět rukou ve své barvě: u předmětů s vlastní rukou (`hidesHand`, kladívko `drawsHand`) přidá `layersHtml` navrch
  vrstvu `<id>-ruka-vek4.webp` nebo `-vek5.webp` podle stupně stárnutí kreslené sovy, v okně, hlavičce, profilu i na obrázku hráče.
- `robe-color.js`: `ready()` vrátí už přebarvenou sovu hned, takže vlastní oblek po překreslení neproblikne vínovou. Přebarvuje i starší podoby (`logo-vek2` až `logo-vek5`).
- Obrázky a jejich výroba jsou v [oddílu 132 obrázků](../obrazky/132-ikony-oblekani.md).

### Testy

`tests/oblekani-vrstvy.test.js` (měření vrstev, barev a lemů, otisky souborů), `tests/e2e-oblekani.test.js` (bez posouvání na 390 × 780 a 360 × 640 ve světlém i tmavém režimu, barva ikonky a sovy, posuvníky, zamčené věci),
`tests/look-owl.test.js` (barvy, šatník, nový telefon), `tests/e2e-owl.test.js`, `tests/e2e-look-robes.test.js`, `tests/e2e-motivace.test.js`.

- **Nové podoby Mudrlanta podle dní hraní jsou překvapení** (přání uživatele 29. 12. 2026): okno sovy ani tipy neříkají, že zestárne ani kdy. Až se podoba změní, ukáže se oslava a pod sovou název podoby.
