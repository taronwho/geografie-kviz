## 99. Sprostá slova ve jménech a psaných odpovědích (23. 12. 2026, schéma 102 a 103)

Přání uživatele 23. 12. 2026: „A vyloženě hodně sprostá slova už by to mělo hlídat nějak samo.“ Hodně sprosté slovo nejde uložit, aplikace hned řekne
„Tohle jméno použít nejde.“ a stejně rozhodne i server, takže se to nedá obejít.

### 99.1 Kde se hlídá

| Místo | Aplikace | Server |
|---|---|---|
| Přezdívka (Nastavení, první přezdívka) | `Social.saveProfile`, křestní jméno od Googlu se nenabídne | trigger `profiles_name_check`, jen když se přezdívka mění |
| Přezdívka při registraci z jména od Googlu | | `unique_display_name`: registrace nespadne, hráč dostane jméno Hráč |
| Název skupiny (nová i přejmenování) | `Groups.nameError` | trigger `groups_name_check`, jen když se název mění |
| Jméno tvora | `Nest.rename`, okno jména zůstane otevřené a řekne proč | Hnízdo v účtu se uloží vždycky, viz níž |
| Jméno tvora u jiného hráče: dárek, výměna, Burza | | `nest_carry_name` a `nest_trade_item`: jméno se nepošle, ostatní vidí druh |
| Jméno tvora v duelu proti lidem | | `duel-priprava.js`: soupeř vidí druh |
| Psaná odpověď soupeře v Rozpisu otázek (výzva, turnaj, Kvíz dne) | ukáže „Špatně“, u uznané odpovědi správnou odpověď ze zadání | `answer_shown` (schéma 103) místo textu pošle prázdnou hodnotu |

- **Dřív uložené se nemění.** Přezdívku ani název skupiny nikdo nepřejmenuje a Hnízdo se nezahodí. Aktualizace databáze jen odstraní sprosté jméno
  z dárků, výmen a nabídek, které už jsou na cestě. Přezdívky a skupiny vypíše správci okno Nahlášení hráči (`dev_spatna_jmena`).
- **Psaná odpověď** jde uložit vždycky a její autor ji v rozpisu vidí celou. Správnost, body, nápovědy a čas se nemění, jen text neuvidí nikdo jiný.
- **Nehlídá se** to, co vidí jen hráč (album, vlastní upozornění), a poznámky k nahlášení (čte je správce).

### 99.2 Co je sprosté

Jen vyloženě sprostá česká a slovenská slova a nejhorší anglická. Mírná slova (debil, hajzl, prdelka, hovínko) projdou. Slova jsou v `slova.js` jako
kořeny bez háčků, s popisem po skupinách, a databáze má ve funkci `slova_spatne` stejné vzory znak po znaku.

- **Obcházení:** bez háčků, číslice místo písmen (0, 1, 3, 4, 5, 7, @, $), w místo v, y místo i, opakovaná písmena, písmena oddělená mezerou, tečkou nebo
  pomlčkou, slovo rozdělené na kousky a dvě slova dohromady s velkým písmenem uprostřed.
- **Falešné poplachy** jsou hlavní riziko, proto se většina slov hledá jako celá slova s koncovkou, ne jako kousek uvnitř. Projdou tak Kapička,
  Opičák, Sekunda, Kundera, Smrdutka, Hovnivál i Niger. Výjimky (Pico, píce, Fučka, Sukač, kokotice, Kokotsko) jsou v `FREE`.
- **Vědomě neprojdou** příjmení, která jsou zároveň sprostým slovem: Kunda, Kokot, Pica a Picka. Nejde je poznat od nadávky.

### 99.3 Kontrola falešných poplachů (23. 12. 2026)

| Co se zkusilo | Textů | Zásahy, které nejsou sprosté |
|---|---|---|
| jména tvorů, kostka Jiné jméno, druhy, i všechny dvojice jmen | 474 a 124 609 | žádné |
| texty z dat hry (země, města, hory, zvířata, lidé, odpovědi) | 214 143 | rody ptáků Pica a Picus, slovo jebák a názvy souborů |
| česká a slovenská jména a příjmení, i s iniciálou | 2 466 a 221 850 | Kunda |
| dvojice jmen a příjmení | 402 304 | jen s Kundou |
| názvy měst a ulic | 5 935 | žádné |
| pravopisný slovník češtiny ve všech tvarech | 4 023 539 | pár řídkých příjmení (Píca, Picka) a skloňované tvary dalších (Jebáčka, Kokotka) |

Rozpis otázek hlídají `tests/sql-challenge-details.test.js`, `tests/sql-daily-quiz.test.js` a `tests/e2e-challenge-breakdown.test.js`.
`tests/slova.test.js` hlídá první dva řádky, seznam záludných slov, shodu vzorů s databází a všechna místa v aplikaci. `tests/sql-slova.test.js` porovná
rozhodnutí aplikace a databáze na 20 000 náhodných složeninách a zkusí přezdívku, skupinu, dárek, výměnu, Burzu i aktualizaci.

**Při změně** uprav `slova.js`, stejné vzory ve funkci `slova_spatne` (nový blok schématu a aktualizace databáze) a přidej slovo do testu.
