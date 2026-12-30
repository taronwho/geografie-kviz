## 197. Názvy fází podle druhu (30. 12. 2026)

Přání uživatele: „Odrostlé mládě“ nesedí na motýla, který se klube z kukly. Názvy fází 1 až 4 proto odpovídají obrázku a tomu, jak druh opravdu dospívá.

- **Tabulka** `FAZE` v `nest-skupiny.js`, druh bez záznamu má obecné názvy (`PHASES` sovy, `BIRD_PHASES` ptáci, `CREATURE_PHASES` ostatní).
- **Brouci:** Malá larva, Velká larva, Kukla, Mladý brouk. **Motýl:** Malá housenka, Velká housenka, Kukla, Mladý motýl.
- **Šídlo a ruměnice** kuklu nemají, mají nymfy. **Žáby:** Pulec, Pulec s nohama, Žabka s ocáskem, Mladá žába. **Mlok:** larvy.
- **Kachny, husy, kurové a běžci** mají káčátko, housátko a kuřátko, protože se nelíhnou holí. **Draci** dráče, **jednorožec** hříbě.
- Fáze 0 je vždy Vejce, fáze 5 vždy Dospělý či Dospělá podle pohlaví.
- **Vejce nic neprozradí:** před vylíhnutím hra ukazuje jen obecné názvy (`phaseNamesOf`).
- Při proměně v kuklu hra řekne „Zakuklil se!“ či „Zakuklila se!“. Nový druh s jiným dospíváním dostane řádek ve `FAZE`.
