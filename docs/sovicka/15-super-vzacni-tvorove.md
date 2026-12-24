## 15. Super vzácní tvorové (30. 11. 2026)

Návrh z oddílu 6 („jiný tvor“) postavený (`nest.js` `SPECIES` s `tier: 'super'`, `SUPER_EGGS`, obrázky `docs/OBRAZKY.md` oddíl 46). Rozhodnutí:
- **Jedenáct tvorů**, každý z vlastního vejce, které ho **vylíhne vždy** (druh je daný už ve vejci, `c.sp`): dráček (Šupinaté vejce), fénix (Ohnivé),
  axolotl mexický (Vodní), tučňák císařský (Ledové), robot Šroubek (Kovové), velociraptor (Vejce s otisky), pterodaktyl (Zkamenělé),
  albatros stěhovavý (Nebeské), slepice domácí (Zlaté), pštros dvouprstý (Obří), ptakopysk podivný (Říční). Gryf a jednorožec ne
  (bez naučného faktu by do Mudrlanta nepasovali). Každý má krátký pravdivý fakt pro děti; pohádkoví (dráček, fénix, robot) ho mají
  napsaný jako pohádkový či vymyšlený („skuteční draci nikdy nežili…“, robot: slovo vymyslel Josef Čapek pro R.U.R.).
- **Stejná péče jako sovička** (čtyři potřeby, nemoci, tolerance, růst 7/14/21/21 dní, jen Vánoční hýlek rychleji, oddíl 17; Soví les, dárky, vypuštění, vzpomínky). Fáze
  se u tvorů jmenují Mláďátko, Mládě, Odrostlé mládě, Dospívající, Dospělý (slepice Dospělá); texty mají rod podle tvora (`SPECIES.g`).
  Tvorové bez křídel (axolotl, robot, raptor, ptakopysk) nemají snímek křídel a protřepou se kódem jako holátko.
- **Zdroje (deterministicky ze semínka hráče, stejné na všech zařízeních, každé pod vlastním klíčem odměny):**
  - vzácné vejce z her (jedna z „lepších věcí“, které padají zhruba jednou za 2–3 týdny) je v **1 ze 6** případů super vzácné,
  - **Kvíz dne: šance 1 : 200** každý den (asi jednou za půl roku hraní),
  - **série Kvízu dne 100 a 365 dní:** jisté super vzácné vejce (jednou za život, kdo už má delší sérii, dostane je při nejbližším Kvízu dne),
  - **turnaj:** vejce za umístění je super vzácné u vítěze ve 25 %, u 2. místa v 15 %, u 3. místa v 10 % případů (od 9. 12. 2026 je vejce za turnaj pozastavené, za 1.–3. místo jsou jen peříčka 30/20/15; zapíná se v `nest.js` `TOURNAMENT_EGG_PAUSED`),
  - **nikdy v Tržnici** (nabídka zná jen běžná a vzácná vejce).
  Vybírá se tvor, kterého hráč ještě nemá (ani ve vzpomínkách), aby šla sbírka dokončit; když má všechny, kterýkoli celoroční.
- **Sváteční vejce** jen v období svátku a jen přes Kvíz dne, **nejvýš jedno za sezónu**: Vánoce 1. 12.–6. 1. (Vánoční vejce → tučňák, od Vánoc 2026 hýlek, oddíl 16),
  Halloween 20. 10.–2. 11. (Halloweenské → dráček), Velikonoce od soboty dva týdny před Velikonoční nedělí do Velikonočního pondělí
  (Velikonoční → slepice; datum Velikonoc se počítá, `easter`). Každý Kvíz dne v období má šanci 25 %, nejpozději 7. dohraný Kvíz dne
  v období ho dá jistě (kdo hraje, dostane ho; kdo nehraje, nepřijde o nic jiného).
- **Super vzácné vejce nikdy nevychladne:** ve skladu nemá 60denní lhůtu a sklad ho přijme i nad limit 5; v hnízdě bez péče nezchladne,
  Mudrlant ho po 14 dnech uklidí do skladu (teplo, které už mělo, mu zůstane). Vylíhnutý tvor se ale chová jako sovička (může odletět).
  Ve skladu nevychladne ani vejce z balíčku karet, z dárku, výměny či Burzy a od páru z lesa. Pravidlo je na jednom místě
  (`Nest.storeKeeps`), berou ho hra i texty v profilu, v Tržnici a v okně Vložit vejce do hnízda (od 24. 12. 2026).
- **Hodnota:** předání do dobrých rukou 150 peříček za vejce (vylíhnutý +100 proti běžné sově), vypuštění 60 peříček.
- **Ve hře:** super vejce má vlastní obrázek (nepřebarvuje se), v hnízdě zlatou záři a jiskry, krátký popis vejce (od 30. 11. bez hádání tvora, žádné spoilery) a v nadpisu své
  jméno; líhne se z vlastních skořápek. Zisk oslaví karta s obrázkem vejce (série, štěstí, svátek, turnaj), ve skladu má řádek
  „Nikdy nevychladne“ (fialový lem). Vývojářský režim umí libovolné super vejce i tvora.
- **Obrázky:** 5 fází × 4 výrazy + křídla jako u sov. Výrazy jsou nově **vrstvy jen s očima** pro všechny druhy (i sovy), aby se
  `icons/hnizdo` vešlo pod 18 MB; hra je vždy klade přes tělo, takže vypadají stejně.
