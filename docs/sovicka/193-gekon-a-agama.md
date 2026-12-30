## 193. Šest nových vzácných tvorů a Vyhřáté skály (30. 12. 2026, schéma 140)

Gekon leopardí a agama vousatá (přání uživatele, seznam v oddílu 58), alkoun tlustozobý a tři nejhezčí ptáci z plánu (oddíl 58, 1b). Celkové šance na vzácné vejce se nemění, šestice se dělí o podíl s ostatními vzácnými (54 druhů).

| Druh | Id | Domov | Vejce ve skutečnosti | Karta v duelu |
| --- | --- | --- | --- | --- |
| Gekon leopardí | `gekon` | Vyhřáté skály | bílé, kožovité, 28 × 15 mm | plaz |
| Agama vousatá | `agama` | Vyhřáté skály | bílé, kožovité, 23 až 29 × 17 až 18 mm, 11 až 30 kusů | plaz |
| Alkoun tlustozobý | `tlustozoby` | hnízdo, host na Útesu | jedno hruškovité, skoro bílé až modrozelené s hustou tmavou kresbou, 80 × 50 mm | 4 lucerny, 3/5, Hlídka |
| Kvesal chocholatý | `kvesal` | hnízdo, host v Pralese | světle modré, obvykle 2, asi 39 × 32 mm | 4 lucerny, 3/4, léčí tým |
| Mandelík fialovoprsý | `mandelik` | hnízdo, host na Savaně | bílé a lesklé, 2 až 4 | 3 lucerny, 3/4, výpad |
| Kachnička mandarinská | `mandarinka` | hnízdo, host na Jezírku | krémové, 9 až 12 | 3 lucerny, 2/4, posílí spoluhráče |

- **Vyhřáté skály** (`skaly`): společný domov gekona a agamy ve třech denních dobách, vlastní nepořádek a zážitek.
- **Pohlaví:** kvesal a mandarinka jsou nakreslení jako samci, proto pevné `m` ve `FIXED_SEX`. Druhá podoba podle pohlaví zatím není.
- **Zážitek hosta:** `art` v tabulce hostů vybere hotový obrázek domova nebo jiného druhu (alkoun tlustozobý má obrázek alkouna úzkozobého).
- **Duel** (`N=60000 node scripts/duel-sim.js`): gekon 48,8 %, agama 49,2 %, mandarinka 48,1 %, kvesal 49,4 %, mandelík 51,4 %, alkoun 52,1 %.
- **Server** (`supabase/aktualizace-139-na-140.sql`): `nest_admin_catalog`, `nest_domov_of`, `nest_domov_ids`, `nest_market_find` (vzory vajec, oddíl 195).

### Zdroje

- Gekon: heslo Leopard gecko na Wikipedii, Animal Diversity Web. Agama: Australian Museum, Perth Zoo, Wikipedie.
- Alkoun tlustozobý: heslo Thick-billed murre na Wikipedii, Animal Diversity Web, fotka vejce od uživatele.
- Kvesal: heslo Resplendent quetzal na Wikipedii, Animal Diversity Web. Kachnička: heslo Mandarin duck na Wikipedii, Animal Diversity Web. Mandelík: heslo Lilac-breasted roller na Wikipedii.

Obrázky a prompty: `docs/obrazky/145-gekon-agama.md` a `docs/obrazky/148-tri-ptaci.md`.
