# Nový tvor do Hnízda: co musí platit před nahráním

Návod pro každého, kdo přidává tvora (Claude, Antigravity i kdokoli další). Tvor je hotový, až platí všechno níž. Pravidla práce
v repozitáři jsou v `CLAUDE.md`, příklad celého postupu i s chybami, které se opravovaly, v `docs/obrazky/111-havran-krkavec-kareta-chobotnice.md`.

## 1. Údaje o druhu

- Vzácnost je jen v `SPECIES[druh].tier` v `nest.js`: `bezne`, `vzacne` nebo `super`. Legendární tvor má `super` a je v seznamu
  legendárních. Žádné okno ani text vzácnost neodvozuje z toho, že tvor není sova (`isCreatureSp` říká jen, jak o něm mluvit).
  Vzácnost konkrétního tvora vrací `Nest.rankOf`.
- Skupina podle skutečnosti: `bird`, `reptile`, `bug`. Rod `g` sedí s českým názvem i s texty.
- Zajímavosti a popis vejce jsou ověřené a česky. Vejce ani jeho popis neprozradí, kdo se vylíhne.
- Celková šance na vzácné, super vzácné a legendární tvory se novým tvorem nemění.
- **Co jí** (oddíl 138): přísný býložravec do `BYLOZRAVCI`, lovec bez rostlin do `MASOZRAVCI` v `nest-predmety.js`, ať mu hra nenabízí jídlo proti
  přírodě. Druhé oblíbené jídlo (`FAVS2`) jen když sedí se skutečností.
- **Kdo dýchá pod vodou** (`water` ve `SPECIES`), dostane sám: texty péče (oddíl 150), káď v Sovím lese a výlet pod hladinou místo procházky (oddíl 137).

## 2. Oči ve všech pěti fázích

- Výrazy `zavrene`, `stastne`, `smutne`, `velke` a mrknutí `mrk` mění jen oko. Tvář, zobák, šupiny i peří zůstanou na bod stejné
  jako na těle. Když generátor překreslí okolí, výraz se složí z vlastního těla předpisem v `EYES` v `scripts/hnizdo-vyrazy.py`.
- **Zavřené oko je víčko, ne čárka.** Má oblou plochu v odstínu hlavy, nahoře záhyb a dole tmavou linku řas. V černé nebo tmavě šedé
  hlavě se použije klíč `vicko` (havran, krkavec), samotná světlá čára na tmavém peří se nepoužívá.
- Při mrknutí je jedno oko otevřené a druhé zavřené. Oči jsou na stejném místě jako na těle.

## 3. Ořez

- Žádné zbytky pozadí mezi nohama, křídly a chapadly, žádné halo, nic useknutého. Tvor sedí ve všech fázích na stejném místě a každá
  fáze je zřetelně větší.
- **Fáze se poznají na první pohled** (přání uživatele 28. 12. 2026): nestačí jiná velikost, každá má vlastní postoj a znaky věku (rohy, límec, peří,
  barvu) a zároveň správné poměry druhu. Žádný dlouhý krk nebo tenké nohy navíc. Před zapojením náhled všech fází vedle sebe.
- **Tělo stojí nebo sedí v klidu** (dotaz uživatele 28. 12. 2026): stejné tělo ve hře i spí, takže běžící nebo klusající mládě by běželo se zavřenýma očima.
  Nohy na zemi, ocas volně, rozdíl fází dělá postoj (sedí, stojí), znaky věku a poměry, ne pohyb.
- Roztažená křídla mají stejné tělo, hlavu a nohy jako základní obrázek a není pod nimi vidět složené křídlo.

## 4. Barvy

- Barvy dělá jen `scripts/hnizdo-barvy.py` podle pravidla druhu, nikdy generátor. Oči, zobák, nohy, bílé peří a obrys zůstávají.
- Přebarví se celé peří, bez ostrůvků původní barvy. Stíny a odlesky musí zůstat vidět, tvor nesmí být plochá jednobarevná samolepka.
  Pták celý černý má `dark` a k tomu `sheen` (stíny skoro černé, barva na odlescích), viz `docs/obrazky/83-prebarveni.md`.
- Tělo, výrazy, mrknutí a křídla mají v každé barvě stejný odstín.

## 5. Kontrola před nahráním

1. Kontaktní archy ve zvětšení 2× na světlém i tmavém pozadí: všechny fáze, všechny výrazy, mrknutí, křídla a všechny barvy.
   Prohlédnout okem, ne jen spustit testy.
2. `python3 scripts/hnizdo-vyrazy.py <druh> --barvy` nehlásí žádný nález.
3. `python3 scripts/duel-portrety.py` po každé změně zavřených očí.
4. `node --test tests/nest-*.test.js tests/hnizdo-*.test.js tests/source-parts.test.js tests/no-ellipsis.test.js tests/docs.test.js`
5. Zápis promptů, ceny a oprav do nového souboru v `docs/obrazky/` a řádek v `docs/OBRAZKY.md`.

## 6. Karetní duel

Každý druh má kartu a duel zůstává vyrovnaný (pravidlo uživatele 25. 12. 2026):

1. Karta v `duel-katalog.js` (`SPECIES`), 4. pád v `duel-kroky.js`, texty v `duel-texty.js`, znaky v `duel-symboly.js`, výřez z `scripts/duel-portrety.py`
   a pozice v `tests/duel-texty.test.js`, na které se ověří, že karta dělá přesně to, co je na ní napsané.
2. `node scripts/duel-sim.js 60000`: každý druh má vyhrávat zhruba ve 47 až 53 % her. Zkontrolovat i ostatní druhy, nový tvor s nimi pohne.
3. Když některá skupina výrazně převáží nebo zaostane, napsat to uživateli a navrhnout, jaké typy tvorů doplnit.

Co se nepovedlo nebo nezkontrolovalo, napíše se do zápisu výslovně.

**Křídla (1. 1. 2027):** na snímku s roztaženými křídly nesmí na boku zůstat složené křídlo. Kontroluje se archem těla s vrstvou křídel ve všech fázích, vzor promptu je v `docs/obrazky/159-dvojita-kridla.md`.
