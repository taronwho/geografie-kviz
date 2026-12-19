## 57. Vzácný tvor ještěrka obecná (19. 12. 2026, schéma 79)

Druhý vzácný plaz v Hnízdě: **ještěrka obecná** (*Lacerta agilis*). Padá ze stejného obecného vzácného vejce jako vzácné sovy, ledňáček a chameleon (`tier: 'vzacne'`, `reptile: true`, `g: 'f'`, `wings: false`, `paint: true`). Obrázky jsou popsané v `docs/obrazky/75-jesterka.md`.

### Výzkum (každý údaj ze dvou zdrojů)

| Údaj | Ve hře | Zdroje |
| --- | --- | --- |
| Výskyt a vzhled | Naše nejběžnější ještěrka na slunných loukách, mezích a stráních. Sameček je na jaře jasně zelený, samička hnědá; na zádech hnědý pruh se světlými čárkami | [cs.wikipedia Ještěrka obecná](https://cs.wikipedia.org/wiki/Je%C5%A1t%C4%9Brka_obecn%C3%A1); [en.wikipedia Sand lizard](https://en.wikipedia.org/wiki/Sand_lizard) |
| Autotomie ocasu | V nebezpečí umí pustit ocas, který jí časem znovu doroste | cs.wikipedia Ještěrka obecná; en.wikipedia Sand lizard |
| Potrava a teplo | Hmyz (brouci, cvrčci); jako studenokrevný plaz se ráno vyhřívá na slunci | cs.wikipedia Ještěrka obecná; en.wikipedia Sand lizard |

### Pravidla ve hře

- **Fáze a texty:** `CREATURE_PHASES` v ženském rodě (`Vejce`, `Mláďátko`, `Mládě`, `Odrostlé mládě`, `Dospívající`, `Dospělá`), hlášky `PET_CALLS` (`Šust-šust!`, `Na sluníčko!`, `Pst!`, `Šup do trávy!`), 4. pád `ještěrku`, bez křídel, na kartě třída `Vzácný tvor`, kód `JES`.
- **Pohádkové barvy (`paint: true`):** stejná pravidla a šance jako ledňáček a chameleon (14 barev včetně Měsíční), s poctivým faktem od Mudrlanta.
- **Katalog serveru (schéma 79):** řádek `('jesterka', 'vzacne', 70, 'malba', '[]', false, false)` v `nest_admin_catalog()` (`supabase/schema.sql`, `supabase/aktualizace-78-na-79.sql`).
