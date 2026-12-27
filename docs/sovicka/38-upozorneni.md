## 38. Upozornění z Hnízda: nemoc a hrozící odlet (7. 12. 2026, schéma 62)

Rozhodnutí hráče (oddíl 13, kolo 6): upozornění **jen při problému** (nemoc, hrozí odlet), žádná denní připomínka. Upozornění chodí
přes stávající web push (Nastavení → Hra → Upozornění), stejně jako turnaje, výzvy a Dobývání. Logika `nest-upozorneni.js` (část
`nest.js`, veřejné API `Nest.alerts`, `Nest.withAlerts`, `Nest.cleanAlerts`), uložení `bonus-sync.js`, server blok 62 v
`supabase/schema.sql` (`nest_push_items`). Testy `tests/nest-upozorneni.test.js`, `tests/sql-nest-upozorneni.test.js`, předvolba
a klepnutí v `tests/push.test.js` a `tests/e2e-push.test.js`.

- **Kdo to počítá**: server Hnízdo nesimuluje. Aplikace při každém uložení Hnízda do účtu (sloučení v `bonus-sync.js`, k pražskému dni
  `getDayKey`) spustí skutečný engine na kopii stavu bez další péče (`settle` do dne, kdy by odletěl i tvor ošetřený dnes; dny hlídání
  babičkou sovou `addEff` přeskočí) a zapíše do stavu malé pole `state.up`. Simuluje se jen to, na čem nemoc a odlet závisí (tvorové
  doma, hlídání, verze, semínko, postavená hnízda), takže výpočet trvá i u velkého Hnízda pár milisekund.
- **Koho se týká**: každý tvor doma, tedy hnízdo v dubu, další hnízda a Vánoční krmítko, vejce i mládě. Dospělý tvor a vejce
  připravené k vylíhnutí se nezhoršují, tvorové v lese, ve skladu a čekající na místo se nepočítají.
- **Kdy přijde**:
  - *Nemoc* (`k: 'sick'`): první den, kdy by zdravý tvor onemocněl (5 dní bez péče o některou potřebu, u vejce rýma, 20 dní bez
    úklidu paraziti). Nemocný tvor další upozornění na nemoc nedostane, hlídá se už jen odlet.
  - *Hrozí odlet* (`k: 'away'`): den předem, tedy 13. započítaný den bez péče (jako „Hrozí odlet“ ve vývojářském zanedbání). U vejce
    jde o vychladnutí. Super vzácné vejce nevychladne (uklidí se do skladu), takže upozornění na odlet nemá.
  - Dnešek se nikdy nepočítá: stav se ukládá, když hráč aplikaci právě má otevřenou, a co je dnes, vidí v ní. Otevře-li hráč aplikaci
    v den upozornění dřív, než přijde, další uložení ho smaže.
  - Nejvýš jedno upozornění denně: odlet má přednost před nemocí, jinak tvor z prvního místa (hnízdo, lípa, skála, krmítko). V poli je
    nejvýš 8 dnů (`ALERT_MAX`).
- **Tvar dat** (`state.up`, v účtu `bonus_progress.data.hnizdo.up`): `[{ d: 'RRRR-MM-DD', k: 'sick' | 'away', n: jméno, g: 'f' | 'm' | 'e' }]`
  seřazené podle dne. `n` je jen jméno, které tvor dostal od hráče (při líhnutí výchozí), přes `cleanName` (písmena, číslice, mezera,
  `.'-`, nejvýš 16 znaků); u vejce prázdné. `g` je rod pro text (`isMasc`), `e` vejce. Bez problému pole chybí. Slovní filtr
  jmen aplikace nemá; upozornění jde jen na zařízení téhož hráče, žádné osobní údaje (e-mail, přezdívka) se do dat nedostanou.
- **Sloučení**: `Nest.merge` pole nebere (přepočítá se ze sloučeného stavu), `Nest.parse` a `forAccount` ho drží. Data se počítají ze
  sloučeného stavu všech zařízení, takže péče na jiném zařízení je v nich, jakmile se uloží do účtu. Liší-li se přepočítaná data od
  účtu (třeba druhý den, kdy jedna položka odpadla), uloží se znovu.
- **Texty** (server, `nest_push_items`): nemoc „Pírko je nemocná“ / „Hýlek je nemocný“ a „V Hnízdě uvidíš, který lék pomůže.“,
  odlet „Pírko brzy odejde“ (od schématu 122, dřív „brzy odletí“, což u tvorů bez křídel nesedělo) a „Postarej se o ni (o něj) dnes, ať v Hnízdě zůstane.“, vejce „Vejce v Hnízdě má rýmu“ (od oddílu 51 nechodí, vejce
  neonemocní) a „Vejce v Hnízdě brzy vychladne“ („Zahřej ho dnes dečkou, jinak vychladne.“). Jméno, které server nepřijme
  (značky, řídicí znaky, víc než 16 znaků), nahradí „Mládě v Hnízdě“.
- **Odeslání**: druh `nest`, klíč `nest:druh:hráč:den` (každé jednou), odkaz `./?hnizdo=1` otevře Hnízdo tam, kde dnes něco čeká (jako
  řádek na Dnes; rozehranou hru nepřeruší). Noční klid 21–7 a hodinový limit druhu platí jako u ostatních upozornění, upozornění na
  problém tak přijde nejdřív ráno daného dne.
- **Nastavení**: dlaždice **Hnízdo** (ptáček) vedle Turnaje, Výzvy a Dobývání, popis „Upozornění: nemoc, brzký odchod a dárky v Hnízdě“
  (dárky od 7. 12. 2026, blok 63: druh `gift`, odkaz `./?hnizdo=dary`, popis v oddílu 34b),
  sloupec `profiles.push_hnizdo` (výchozí zapnuto). Se starší databází (bez sloupce) se dlaždice neukáže.
