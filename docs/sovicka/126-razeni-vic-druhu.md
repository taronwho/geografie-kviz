## 126. Seřaď to: dalších 108 druhů, denní řazení se opakuje až po 153 dnech (26. 12. 2026)

Dotaz uživatele 26. 12. 2026: 51 druhů se vystřídá za necelé dva měsíce, to je málo.

- **Druhy:** k 51 druhům z oddílu 123 přibylo 108 nových, celkem 159. Jsou to jen obecně známé věci, ručně sepsané seznamy po 16 až 32 položkách, aby se šestice karet nevracela. Seznamy jsou v `scripts/serad-seznamy/` (`zemepis.js`, `historie-veda.js`, `priroda-sport.js`, `kultura.js`, každý 27 druhů), do hry je překládá `node scripts/build-serad-zname.js` → `serad-zname.js`. Jednotka je buď hotová (`rok`, `delka`, `cas`, `datum`), nebo vzor s `#` (`asi # kg`, `# {strana|strany|stran}`).
- **Denní řazení:** druhý plán v `DAILY_PLANS` (`sorting.js`) od 28. 12. 2026, 153 druhů dokola. Plán z oddílu 123 platil jediný den a zůstává kvůli archivu. Šest druhů je jen ve volné hře (hlubokyton, tezba, vlajkyrok, napeti, knihydelka, tani), jsou nejtěžší nebo nejméně zajímavé.
- **Jiné karty při návratu:** plán má `fresh: true`. Když se druh vrátí, vynechají se karty z posledních dvou výskytů (`lastCards`, `chooseCards` s `avoid`). U krátkých seznamů (planety, hlasitost) se omezení postupně uvolní.
- **Pořadí:** počítá `node scripts/serad-poradi.js` (153 je násobek kola Vah dne, 17). Sousední dny mají jiné téma, stejná věc není ve Váhách dne v ten den ani den vedle a podobné druhy jsou od sebe aspoň 16 dní. Pořadí v plánu se nemění, nový seznam je další plán na konec s dnem začátku.
- **Obtížnost** se nemění, nápověda ve hře není (rozhodnutí uživatele).
- Hodnoty prošly kontrolou agentů proti Wikipedii, `data/` a ČSÚ. Obvyklé přibližné hodnoty jsou označené „asi“ a mají větší odstupy karet. Průměrné dožití, věk prvorodiček a spotřeba se časem mírně posunou.
- Hlídá `tests/sorting.test.js`.
