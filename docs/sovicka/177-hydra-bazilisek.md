## 177. Hydra a bazilišek: dva legendární tvorové a domov Bažina u platanu (29. 12. 2026, schéma 131)

Dva bájní tvorové ze seznamu v oddílu 58 (celkem 115 druhů v `nest.js`). Oba jsou `tier: 'super'` s legendárním vejcem. `LEGEND_CHANCE` ani ostatní šance se nemění, legendárních vajec je 15 a o 6 % se dělí rovným dílem.

| | Hydra (`hydra`) | Bazilišek (`bazilisek`) |
| --- | --- | --- |
| Předloha | řecké báje, vodní had z bažin u Lerny | středověký bestiář, král hadů s korunkou (ne ještěr bazilišek zelený) |
| Vejce | Bismutové (`bismutove`) | Rozetové (`rozetove`) |
| Vzor | Antická váza (`anticka`) | Iluminovaná (`iluminovana`) |
| Domov | Bažina u platanu (`bazina`, nový) | Hradní zřícenina (`hrad`) |
| Jídlo a hračka | rybička, bubliny | myší sušenka, zrcátko |
| Talent | Víc hlav víc ví (rybička a 3 peříčka) | Korunovaný strážce (myší sušenka a 3 peříčka) |
| Půjčený hlas (`PUJCENE`) | Lochneska | Nága |
| Karta v duelu | 5 luceren, 3/5, na konci tahu se jí vrátí všechna výdrž | 5 luceren, 3/4, po zahrání ubere tvorovi 2 výdrže, slabší proti savcům (lasička) |

- **Vývoj:** Hydře s věkem přibývají hlavy, baziliškovi roste korunka a mění se postoj. Křídla nemá ani jeden.
- **Odlišení:** bazilišek je had bez kohoutí hlavy a bez křídel, aby se nepletl s kokatricí.
- **Prozrazení:** jméno, vzhled ani popis vejce neříká, kdo se vylíhne. Popis Bažiny Hydru nejmenuje.
- **Bažina** (34. místo k bydlení v `DOMOVY` včetně lotosu a nory): den, soumrak a noc, vlastní nepořádek a zážitek Poslouchat rákosí. Platan a pramen jsou podle Pausania, který pod nimi lernskou Hydru popisuje. V Tajemné tůňce prozradí Hydra jen vodní prostředí (`WATER_SP`).
- **Zážitek s animací** v `nest-zazitek-ui.js` zatím není, tvorové mají běžnou péči domova s obrázkem.
- **Duel** (`node scripts/duel-sim.js 60000`, stav s vlhou pestrou): Hydra 49,5 %, bazilišek 49,8 %, legendární tvorové dohromady 50,4 %. Mimo 47 až 53 % jsou Lochneska 53,9 % a pralesnička dvoubarevná 54 %. Před přidáním měly 52,3 % a 53 % a mimo rozsah byla červenka (46,8 %), která se vrátila dovnitř. Hydra patří mezi vodní tvory posílené Lesním jezírkem.
- **Server** (schéma 131, `supabase/aktualizace-130-na-131.sql`): `nest_admin_catalog`, `nest_domov_of`, `nest_domov_ids`. Engine duelu (`duel.js`) se nemění, mění se katalog karet.

Zdroje k bájím: heslo Hydra v Encyclopædia Britannica 1911, Perseus (Herakles, Hydra) a Theoi (Drakon Hydra, Basiliskoi). Kohoutí zakokrhání a souhvězdí Hydry (největší z 88) jsou z obecných znalostí, při téhle práci se znovu neověřovaly.

Obrázky, prompty a kontrola: `docs/obrazky/136-hydra-bazilisek.md`.
