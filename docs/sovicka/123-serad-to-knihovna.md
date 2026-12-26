## 123. Seřaď to: Mudrlantova knihovna a denní řazení ze známých věcí (26. 12. 2026)

Přání uživatele 26. 12. 2026: revize hry, hezčí vzhled, denní řazení má zvládnout běžný hráč, žádná nápověda navíc a hodně různých
řazení, ať se neopakují.

### Proč se denní řazení změnilo

Do 26. 12. 2026 se denně střídalo 21 vlastností z dat témat (střední obtížnost, položky `k: 1`). Mezi „známými“ položkami dat jsou ale
i věci, které zná jen odborník (bitvy, chemici, skladby). Výsledky na serveru od 28. 11. do 25. 12.: 61 dohraných řazení, napoprvé jen 2,
průměr kolem tří pokusů, nejtěžší den osm. Pro běžného hráče to bylo moc.

### Řazení dne od 27. 12. 2026

- Jen ručně vybrané známé věci v `serad-zname.js` (vyrábí `scripts/build-serad-zname.js`, ručně neupravovat):
  - `KNOWN`: u sedmi vlastností z dat (státy podle obyvatel a rozlohy, hory, řeky, česká města, filmy, knihy) seznam povolených položek,
  - `OWN`: 44 vlastních druhů s vlastními kartami (`znam-…`): události, prezidenti, hlasitost, teploty, sousedé států, míče, planety,
    kapely, seriály, pravěk, rychlosti a další. Roky před naším letopočtem jsou v nich jako záporné číslo, které se ukáže (−44 = 44 př. n. l.).
- Od 28. 12. 2026 platí nový plán se 153 druhy (oddíl 126). Původní plán `DAILY_PLANS` v `sorting.js`: **51 druhů dokola**, takže se druh vrátí nejdřív za 51 dní a pokaždé s jinou šesticí karet. Sousední dny
  jsou z jiného tématu a stejná věc jako ve Vahách dne nevychází na ten den ani den vedle (plán Vah má 17 dní, 51 = 3 × 17).
  Pořadí se nemění, jiný seznam = další plán s vlastním dnem začátku. Dny do 26. 12. 2026 (archiv) zůstaly, jak byly.
- Úroveň `zname`: šest karet, hodnoty aspoň 1,5násobek odstupu vlastnosti. Když se nesestaví, povolí se jen menší odstup, nikdy méně známá
  položka. Kdyby se druh nesestavil vůbec, vezme se další z plánu (test hlídá, že se to v plánu nestane).
- Bez nápovědy: hra neříká, kterým směrem kniha patří, ani neukazuje hodnoty během hraní. Správně umístěné knihy se dál zamknou.
- Server nic nového nepotřebuje: `minigame_results` bere jako druh řazení jakýkoli krátký kód (`znam-…` vyhoví).

### Volná hra

- Okruhy (Zeměpis, Historie, Zvířata, Jídlo, Věda, Technika, Stavby, Umění, Hudba, Film, Sport) jdou skládat, prázdná volba = Vše.
  U jednoho okruhu jde vybrat i konkrétní druh řazení. Uložená volba je `last.groups`, dřívější `last.topic` se převede na okruh.
- `pickSpec` nebere posledních 12 druhů a dvě kola po sobě ze stejného tématu, dokud je z čeho vybírat.
- Lehká bere jen druhy s vybranými známými položkami. Střední a Těžká jako dřív ze všech dat a k tomu i z vlastních druhů.

### Vzhled

Třídy `raz-*` na konci `src/input.css`, obrázky `icons/razeni` (`docs/obrazky/118-razeni-knihovna.md`, `scripts/razeni-art.py`).

- Karty jsou ležící kožené knihy ve skříni z ořechu, barva podle karty, takže kniha při přesunu barvu nemění. Zlaté číslo na hřbetu je místo,
  zamčená kniha je celá smaragdová se zlatým lemem a pečetí s fajfkou (`kniha-ok`, zelenou jinak žádná kniha nemá), vybraná září zlatě.
- Hlavička jako ve hrách Hádej: Mudrlant knihovník, co se řadí a mosazný štítek s počtem pokusů.
- Výsledek je stejná skříň, hodnoty jsou na papírových štítcích. Klepnutí na knihu otevře popis, jen když ji téma má (`card.link`).
- Úvod: scéna knihovny s Řazením dne, pod ní dlaždice okruhů. Na nízkém displeji je scéna menší a Minulé dny jsou jen ikona.
- Zhuštění `sort-fit` až `sort-fit-3` pro dlouhé názvy zůstalo.

Testy: `tests/sorting.test.js` (plán na 204 dní, okruhy, vlastní karty), `tests/e2e-sorting.test.js`.
