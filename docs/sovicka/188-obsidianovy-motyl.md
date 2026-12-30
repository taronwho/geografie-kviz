## 188. Obsidiánový motýl a Obsidiánová jeskyně (30. 12. 2026, schéma 138)

Legendární tvor s úplně černým vejcem jako ze sopečného skla (přání uživatele). Druh `motyl`, `tier: 'super'`, `kind: 'pohadka'`, `bug: true`. `LEGEND_CHANCE` ani jiné šance se nemění, legendárních vajec je 24 a o 6 % se dělí rovným dílem.

| | |
| --- | --- |
| Předloha | motýl z aztéckých bájí, pojmenovaný podle obsidiánu. Hra píše jen „motýl z bájí“ |
| Vejce | Obsidiánové (`obsidianove`), popis říká jen vzhled kamene |
| Fáze | housenka, větší housenka s ostny, kukla, mladý motýl, dospělý |
| Křídla | `wingsFrom: 4`, housenka a kukla se protřepou kódem |
| Vzor | Alebrije (`alebrije`), podle pestře malovaných mexických sošek |
| Domov | Obsidiánová jeskyně (`obsidian`), 42. místo v `DOMOVY`, vlastní nepořádek a zážitek Dívat se do kamene |
| Jídlo a hračka | pampeliška, zrcátko |
| Talent | Černé zrcadlo (zrcátko a 3 peříčka) |
| Zvuk | společný zvuk hmyzích křídel (`pohyb-kridla`) |
| Karta v duelu | skupina Bájní, 5 luceren, 3/5, útočí i přes Hlídku, útočník ztratí navíc 2 výdrže |

- **Duel** (`node scripts/duel-sim.js 60000`): 50,2 % (s výdrží 4 to bylo 47,8 %). Všechny druhy 46,9 až 52,2 %, legendární dohromady 50,1 %.
- **Počítání bezobratlých:** motýl je bezobratlý, takže se počítá i do cíle Vejce Nilu (oddíl 180).
- **Server** (schéma 138, `supabase/aktualizace-137-na-138.sql`): `nest_admin_catalog`, `nest_domov_of`, `nest_domov_ids`.
- **Zážitek s animací** zatím nemá, péče domova ukazuje obrázek.
- Zároveň opravená rozpjatá křídla vzorů Bennu (Papyrusová) a Ohniváka (Chochlomská), která při mávnutí hnědla (`scripts/vzor-kridla.py`).

### Zdroje

- Jméno a zobrazení motýla: Visual Lexicon of Aztec Hieroglyphs (Itzpapalotl), heslo Ītzpāpālōtl na Wikipedii, John Pohl na FAMSI. Že měl hrany křídel z obsidiánu, uvádí jen fanouškovská wiki, hra to proto netvrdí.
- Obsidián a zrcadla: World History Encyclopedia (Obsidian in Mesoamerica), Metropolitní muzeum v New Yorku, Britské muzeum.
- Alebrije: Lam Museum of Anthropology, University of Kentucky (Alebrijes of Oaxaca), heslo Alebrije na Wikipedii.

Obrázky a prompty: `docs/obrazky/144-obsidianovy-motyl.md`.
