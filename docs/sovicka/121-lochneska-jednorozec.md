## 121. Lochneska a jednorožec: tři vlastní vzory pro každého a dva nové domovy (25. 12. 2026)

Přání uživatele: „Lochnesská příšera a jednorožec, udělej je s extra krásnými vejci. Oba legendární vejce. A oba budou mít nějaký krásný
super vygenerovaný vzor“, ke všem šesti navrženým vzorům pak „líbí se mi všechny“.

| Tvor | Vejce | Vlastní vzory | Domov | Schopnost dospělého |
|---|---|---|---|---|
| `lochneska` Lochneska | Hlubinné vejce (`hlubinne`) | Polární záře, Skotský tartan, Keltský poklad | Zátoka u jezera (`jezero`), péče Dívat se na hladinu | rybička a 3 peříčka |
| `jednorozec` Jednorožec | Opálové vejce (`opalove`) | Opálová, Hvězdná noc, Růžová zahrada | Kouzelná paseka (`paseka`), péče Poslouchat les | mrkvová kulička a 3 peříčka |

**Tři vzory:** los v `drawColor` rozhodne nejdřív, jestli padne Zlatá nebo vzor (půl na půl jako u druhů s jediným vzorem), a teprve pak který
ze tří. Celková šance na vzor je tedy stejná jako u ostatních tvorů. Los druhů s jedním vzorem se nezměnil.

**Šance:** legendární vejce dál padají dohromady v 6 % super vajec (`LEGEND_CHANCE`), každé z dvanácti asi v 0,5 %. Popis vejce ani jeho
název neříká, kdo se vylíhne.

**Karetní duel** (oddíl 85): oba mají kartu, druhů je 89. Lochneska za 5 luceren (útok 4, výdrž 5) je Skrytá a po prvním útoku se ještě
jednou skryje, Deštný prales jí přidá útok. Jednorožec za 5 (4 a 5) vrátí po zahrání každému tvému tvorovi 2 ztracené výdrže a Pomůcky ani
Prostředí mu výdrž neuberou. Simulace 60 000 her: Lochneska 52,8 %, jednorožec 51,8 %, všichni ostatní 46,8 až 52,8 %, bájní tvorové dohromady vyrovnaní.

**Server** (schéma 118, `supabase/aktualizace-117-na-118.sql`): katalog Hnízda a oba domovy.

Obrázky, prompty a ceny: `docs/obrazky/115-lochneska-jednorozec.md`.
