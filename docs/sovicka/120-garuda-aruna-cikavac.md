## 120. Garuda, Aruna a cikavac: vejce, které potřebuje trpělivost (25. 12. 2026)

Přání uživatele: legendární Garuda z Indie i se zdvojením („Předčasné rozbití dá místo něj Arunu, nedovyvinutého vozataje Slunce, tedy
tajnou variantu. Pro hinduisty i buddhisty je posvátný, proto bych ho ve hře pojal jako ptáka z rodu Garudů.“) a legendární cikavac ze
srbských pověstí („uhlově černé vejce od černé slepice, černé kuřátko → dlouhý zobák a vak jako pelikán, domov včelín, péče ochutnat med“).

| Tvor | Vejce | Vlastní vzor | Domov | Schopnost dospělého |
|---|---|---|---|---|
| `garuda` Pták z rodu Garudů | Vejce věků (`veku`), když dozraje | Zlatotepaná | Štít nad oblaky (`usvit`) | masíčko a 3 peříčka |
| `aruna` Aruna, pták úsvitu | Vejce věků, když mu hráč pomůže hned | Perleťová | Štít nad oblaky | datle a 3 peříčka |
| `cikavac` Cikavac | Uhlové vejce (`uhlove`) | Medová | Kvetoucí včelín (`vcelin`), péče Ochutnat med | malinová kulička a 3 peříčka |

**Volba u Vejce věků** (`nest-zrani.js`, okno `askRipe` v `nest-ui.js`):

- Vejce se zahřívá 7 dní jako každé jiné. Pak se chvěje a klepnutí na něj otevře okno Vejce se chvěje se dvěma tlačítky: Nechat dozrát
  a Pomoct mu ven. Okno říká, že na volbě záleží, kdo se vylíhne, ale neřekne kdo. Zavřít okno jde bez následků, vejce počká.
- **Pomoct mu ven** = hned se líhne Aruna. **Nechat dozrát** = 5 dní tepla navíc (`ZRANI`, za každé století jeden) a vylíhne se Garuda.
  Dny dozrávání se počítají do růstu, dospělý je tedy za stejně dlouho jako ostatní.
- V datech je jediné nové pole `c.zr` (den, kdy hráč nechal vejce dozrát). Druh `c.sp` je u vejce vždy `garuda` a o výsledku nerozhoduje,
  rozhodne `hatchSpecies` podle `zr`. Tvar vejce má v `SUPER_EGGS` k `sp` i `alt`.
- **Dvě zařízení:** volba dozrát se neztratí. Když se vejce na jednom už vylíhlo, platí vylíhlý tvor. Když na každém jiný, platí Garuda.
- **Barva zvolená předem** (dárek od Mudrlanta): vzor druhého tvora se při líhnutí změní na jeho vlastní, běžná barva zůstane.
- **Další Vejce věků** hra nabízí jako chybějící, dokud hráč nemá oba tvory. Dokud leží nevylíhnuté, další nehledá.
- Hráčům se tajná varianta nikde neprozrazuje, ani v balíčcích karet.

**Šance:** legendární vejce dál padají dohromady v 6 % super vajec (`LEGEND_CHANCE`), každé z deseti asi v 0,6 %.

**Karetní duel** (oddíl 85): všichni tři mají kartu, druhů je 87. Garuda za 6 luceren (útok 5, výdrž 4) útočí přes Hlídku a po zahrání ubere
tvorovi 2 výdrže, plazovi a obojživelníkovi 3. Aruna za 4 (3 a 4) útočí přes Hlídku a dává každý tah lucernu navíc. Cikavac za 5 (3 a 5) léčí
hrdinu o 2 výdrže za tah a za správnou odpověď dá kartu. Simulace 60 000 her: Garuda 52,8 %, cikavac 52,9 %, Aruna 48,4 %. Páv
klesl na 45,9 %, proto má výdrž 4 místo 3 a vychází na 47,5 %. Všichni ostatní jsou mezi 47,4 a 53,4 %.

**Server** (schéma 115, `supabase/aktualizace-114-na-115.sql`): katalog, kontrola dárku (z Vejce věků smí být i vylíhnutý Aruna, vejce ne)
a oba domovy.

Obrázky, prompty a ceny: `docs/obrazky/113-garuda-aruna-cikavac.md`. Testy: `tests/nest-zrani.test.js`, `tests/e2e-nest-zrani.test.js`.
