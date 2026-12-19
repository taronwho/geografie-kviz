## 56. Vzácný tvor chameleon pardálí (19. 12. 2026, schéma 78)

První vzácný tvor v Hnízdě, který není sova ani pták: **chameleon pardálí** (*Furcifer pardalis*) ze severu a východu Madagaskaru.
Padá ze stejného obecného vzácného vejce jako vzácné sovy a ledňáček (`tier: 'vzacne'`, `reptile: true`, `g: 'm'`, `wings: false`).
Obrázky jsou popsané v `docs/obrazky/74-chameleon.md`.

### Výzkum (každý údaj ze dvou zdrojů)

| Údaj | Ve hře | Zdroje |
| --- | --- | --- |
| Výskyt a vzhled | Sever a východ Madagaskaru, pestrobarevný (tyrkysově zelený s oranžovočervenými pruhy a bílým bočním pruhem) | [en.wikipedia Panther chameleon](https://en.wikipedia.org/wiki/Panther_chameleon); [cs.wikipedia Chameleon pardálí](https://cs.wikipedia.org/wiki/Chameleon_pard%C3%A1l%C3%AD) |
| Změna barvy | Mění barvu během několika minut hlavně podle nálady, stresu, tepla a komunikace (ne jen kvůli maskování). Umožňují to vrstvy drobných krystalků (iridoforů) v buňkách kůže, které odrážejí různé vlnové délky světla | Teyssier a kol. 2015 (*Nature Communications*, „Photonic crystals cause active colour change in chameleons“); en.wikipedia Panther chameleon |
| Oči a jazyk | Oči se pohybují nezávisle na sobě, hmyz chytá dlouhým lepkavým jazykem delším než tělo | en.wikipedia Chameleon; cs.wikipedia Chameleon pardálí |
| Potrava | Hmyz (brouci, cvrčci) | en.wikipedia Panther chameleon; cs.wikipedia Chameleon pardálí |

### Pravidla ve hře

- **Fáze a texty:** používá `CREATURE_PHASES` (`Vejce`, `Mláďátko`, `Mládě`, `Odrostlé mládě`, `Dospívající`, `Dospělý`), vlastní hlášky (`PET_CALLS`: `Pst!`, `Šup-šup!`, `Mmm-pohoda!`, `Hops!`), 4. pád `chameleona`, bez křídel (`wings: false`). Na sběratelské kartě má třídu `Vzácný tvor`.
- **Pohádkové barvy (`paint: true`):** stejná pravidla a šance jako vzácní ptáci (`colorsFor`: běžné, vzácné, Zlatá a Měsíční), s poctivým faktem od Mudrlanta, že skutečný chameleon barvu nemění podle jídla, ale díky krystalkům v kůži podle nálady.
- **Změna barvy podle nálady (`moodCol: true`):** pro původní barvu se ve scéně Hnízda pod vrstvou očí plynule prolínají čtyři přebarvená těla (`icons/hnizdo/barvy/hnizdo-chameleon-<1–5>-nalada-<stastne|velke|smutne|zavrene>.webp`, `Nest.moodArt`):
  - `base` (klidný): přirozená tyrkysově zelená s korálovými pruhy;
  - `stastne` (spokojený, pohlazený): živá sytá tyrkysová a ohnivě oranžovočervené pruhy;
  - `velke` (hladový, nadšený): jasně limetková s růžovofialovými pruhy;
  - `smutne` (smutný, nemocný, slabý): tlumená olivově šedá;
  - `zavrene` (spí, odpočívá, hlídá babička): bledá šedomodrá.
  Mrkání (`hn-blink`) mění jen vrstvu očí, takže kůže při mrknutí nebliká.
- **Katalog serveru (schéma 78):** řádek `('chameleon', 'vzacne', 70, 'malba', '[]', false, false)` v `nest_admin_catalog()` (`supabase/schema.sql`, `supabase/aktualizace-77-na-78.sql`).
