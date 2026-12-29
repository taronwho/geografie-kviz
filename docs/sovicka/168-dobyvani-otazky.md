## 168. Otázky v Dobývání: víc druhů, střídání oborů a chudá území (29. 12. 2026)

Přání uživatele 29. 12. 2026: revize Dobývání „hlavně otázky, typy a rozmanitost“. Logika hry, okna a vzhled mají vlastní oddíl,
tady je jen obsah otázek.

### Co bylo špatně (měřeno na 45 hrách na mapu a 300 semínkách na území)

- Hodně zeměpisu: 73 % otázek na Evropě, 83 % v Americe, 84 % v Česku, 87 % v Asii, 92 % v Africe. Stejný obor přišel dvakrát za sebou v 54–85 % případů.
- Malá území měla pár otázek: Guinea-Bissau 5 různých, Gambie, Katar a Brunej 7, Lucembursko 10. Méně než 40 různých mělo 48 ze 49 území Afriky.
- V další hře téhož hráče se vrátila stejná odpověď v 15–26 % případů a stejná otázka v 7–12 %.
- Chyby ve znění: „ve státě Mali“, „se státem Rusko (na této mapě)“, názvy děl bez uvozovek, „Kde v Praze leží Praha?“, možnosti
  s nesmyslným rokem (kapela z roku 1925), správný rok často poslední, hora vedle pohoří, fakta jen z čísel.

### Druhy otázek navíc (`conquest-otazky.js`)

Skupina `kviz`, 23 druhů, vždy čtyři textové možnosti a jedna správná:

| Oblast | Druhy |
|---|---|
| Život | `mena` měna (i před eurem), `jazyk` úřední jazyk, `veci` jídlo, nápoje, tance, hry, značky, seriály, památky UNESCO, `cizivec` co sem nepatří, `fakta` ručně psané otázky |
| Zeměpis | `tvrzeni` co o státu platí, `sousede` počet sousedů, `more`, `symbol` co je na vlajce, `usti` kam ústí řeka, `centrum` hlavní město regionu, `nej` nejvyšší, nejdelší, největší, `sever` které město leží nejseverněji, `cizi` co v území není, `mesto` ve kterém městě |
| Historie | `byvaly` dřívější název, `nadvlada` kdo tu vládl, `poradi` co bylo dřív, `dozil` kolika let se osobnost dožila |
| Kultura a sport | `kdo` čím osobnost byla, `autor`, `dilo`, `disciplina` |

Podíl skupin: otázky Mudrlanta 42 %, krátké otázky 34 %, stát 9 %, mapa a odhad 8 %, vztahové 7 %. Území bez položek pro některý
druh rozdělí jeho podíl mezi ostatní.

### Střídání a opakování

- Paměť hry (`conquest-pamet.js`) drží kromě odpovědí a forem i poslední 4 obory a 12 druhů a odpovědi z předchozích her.
- `buildQuestion` hledá nejdřív otázku, která nemá stejný druh ani obor jako předchozí a její odpověď nebyla ve hře ani v předchozích hrách.
  Když ji území nemá, pravidla po krocích povolí. Odpověď se v jedné hře neopakuje.
- V bitvě se nic nemění: otázku sestaví útočník, server ji předá ostatním celou, takže ji mají všichni stejnou.

### Data (`data/dobyvani-otazky.json`, 45 kB)

- Staví je `scripts/build-dobyvani-otazky.mjs` z dat aplikace a z ručních tabulek v `scripts/lib/dobyvani-otazky-fakta.mjs`
  (`--overit` ověří, že soubor odpovídá). 569 věcí, 76 ručních otázek, 356 rodáků krajů.
- Nový fakt se přidává jen se dvěma zdroji, zdroje jsou v posledním sloupci tabulky `FAKTA`. Sdílená data témat se nezměnila.
- Bez souboru (stará mezipaměť) hra běží dál, jen má druhů méně.
- Schválně se neptáme na: hlavní město Rovníkové Guineje (od 2. 1. 2026 se úředně stěhuje do Ciudad de la Paz), počet sousedů
  u států se spornou hranicí, řeku ve státě, kterým neteče a zasahuje tam jen její povodí (`RIVER_BASIN`).
- Hrady a stavby v Česku se zařazují podle okresu v popisu, teprve pak podle bodu na mapě (Pernštejn leží těsně u hranice Vysočiny).

### Obtížnost

Úroveň otázky 0–3 je opevnění území. Na úrovni 0–1 jsou odpovědi známé a možnosti daleko od sebe, výš jsou i méně známé a možnosti blízko.
Domovský hrad má otázku vždy aspoň úrovně 1, i bez hradeb (`prepare` v `conquest-ui.js`).

### Test

`tests/conquest-otazky.test.js`: soubor odpovídá skriptu, každý druh dá čtyři různé možnosti a odpověď není v otázce, žádný druh nemá
přes 25 %, zeměpis nejvýš 55 %, stejný obor za sebou nejvýš 12 %, odpověď se v jedné hře neopakuje, každé území má v 60 pokusech aspoň
10 různých otázek a 5 druhů.
