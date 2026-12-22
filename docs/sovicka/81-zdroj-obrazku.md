## 81. Zdroj obrázku ve všech hrách: „i“ u každého obrázku z Wikimedia Commons, okno s víc obrázky, věta o úpravách a záloha ze seznamu licencí (22. 12. 2026)

Přání uživatele 22. 12. 2026: hra bude i komerční a obrázky z Wikimedia Commons pod CC BY a CC BY-SA chtějí uvést autora
a licenci. Malé „i“ (oddíl o otázkách, `photo-source.js`) bylo jen u fotek a obrázků v otázkách, ve výsledku, v okně s popisem
a v atlasu. Teď je u každého obrázku z Commons ve všech hrách a obrazovkách. Vlastní ilustrace, ikony, tvorové a karty Hnízda
ani dlaždice z NASA „i“ nemají (nejsou z Commons).

### Kde „i“ je

| Místo | Podoba a umístění | Před odpovědí (okno ukáže jen licenci) |
| --- | --- | --- |
| Fotka v otázce, nápovědě, výsledku, kartě a okně s popisem, vlajka, mapa rozšíření, vzorec (dřív) | tmavé kolečko vlevo dole | dokud otázka není zodpovězená |
| Zvětšená fotka (nové) | tmavé kolečko vlevo dole | stejně jako fotka, ze které se zvětšení otevřelo |
| Rozmazaná fotka Tajemné otázky i v archivu (nové) | tmavé kolečko vpravo dole (vlevo dole je štítek Rozmazaná fotka) | dokud záhada není vyřešená |
| Fotka předchozí odpovědi v Řetězovce (nové) | malé tmavé kolečko vlevo dole | dokud otázka není rozhodnutá (správně, nebo přetržený řetěz) |
| Obrázek otázky Mudrlanta v Dobývání (nové) | tmavé kolečko vlevo dole (vlevo nahoře je štítek druhu) | dokud hráč neodpověděl a správná možnost není známá |
| Vlajky a znaky v možnostech Dobývání (nové) | jedno světlé kolečko v záhlaví listu vedle hvězd, pro všechny čtyři | stejně, v okně jen Obrázek 1 až 4 |
| Vlajka ve Skládačce (nové) | světlé kolečko v horním řádku za počtem tahů | dokud vlajka není složená nebo uhodnutá |
| Malá vlajka u názvu v závěru Skládačky (nové, i u obrysu státu) | světlé kolečko za názvem | nikdy (hra je hotová) |
| Vlajky v Cestovním pasu (nové) | jedno světlé kolečko v záhlaví stránky kontinentu, pro všechny získané vlajky na stránce | nikdy (stát je napsaný) |
| Vlaječka sovy (nové) | světlé kolečko vedle výběru vlajky v Nastavení, Mudrlant | nikdy (stát je ve výběru) |
| Fotka připíchnutá na spisu v Hádej, co jsem (nové) | malý papírový štítek vpravo dole na fotce (připínáček je nahoře) | nikdy, fotka je až ve výsledku |
| Pohlednice v Hádej, kde jsem (nové) | jeden malý papírový štítek vlevo dole na fotce (vpravo dole je znak) pro fotku, vlajku i znak, které se načetly | nikdy, pohlednice je až ve výsledku |
| Miniatury v číselných otázkách (nové) | Seřaď: jedno světlé kolečko v záhlaví karty (řádky jsou samy tlačítkem), Odhadni: malé kolečko v rohu miniatury | dokud otázka není zodpovězená |
| Miniatury v časových otázkách (nové) | osobnost: malé kolečko v rohu miniatury, čtyři obrázky možností: malé kolečko vlevo dole v každé dlaždici | dokud otázka není zodpovězená |

Kolečko má na pohled 24 px (malé 20 px), na dotyk vždy 44 px. Ukáže se, až se obrázek načte. Hádej, Dobývání, Skládačka,
Řetězovka, pas a vlaječka si tajnost určují samy (`photo-source.js` `attach` a `setSources` se `secret`), ostatní místa
rozhoduje okno podle obrazovky (otázka bez odpovědi, Tajemná otázka nevyřešená). Na sově samé (v záhlaví, v pořadí, u přátel)
je vlajka jen malá ozdoba, její zdroj je u výběru vlajky a na stránce Zdroje a licence.

### Okno

- Před odpovědí: licence s odkazem na její text, „Zdroj Wikimedia Commons“ a věta „Autora, název souboru a odkaz uvidíš po
  odpovědi.“ Žádný autor, popis, datum, název souboru ani odkaz na soubor (u obrazu je autor odpovědí, název souboru bývá
  názvem místa nebo státu).
- Po odpovědi: autor, datum, popis, původ, licence, zdroj, název souboru a tlačítko Otevřít na Wikimedia Commons.
- Víc obrázků jedním „i“ (pohlednice, stránka pasu, možnosti v Dobývání, karta Seřaď): nadpis Zdroje obrázků, každý obrázek
  v rámečku. Před odpovědí jen „Obrázek 1“, „Obrázek 2“ s licencí, po odpovědi název (Vlajka: Česko), autor, licence a odkaz.
  Metadata všech souborů se stáhnou jedním dotazem na Commons.
- Vždy dole: „Ve hře může být obrázek oříznutý, rozmazaný, zčásti zakrytý nebo rozdělený na dílky.“ a odkaz Zdroje a licence.
- Když Commons neodpovídají, okno vezme autora a licenci ze seznamu `data/licenses.json` (nejdřív z mezipaměti service workeru,
  jinak ze sítě) a napíše „Wikimedia Commons teď neodpovídají, údaje jsou ze seznamu Zdroje a licence.“ Před odpovědí i tak jen
  licence. Bez obojího „Podrobnosti se teď nepodařilo načíst.“, po odpovědi zůstane název souboru a odkaz.

### Kód a testy

- `photo-source.js`: podoby tlačítka (`buttonHtml` s `place`, `tone`, `small`), zdroje a tajnost jen v paměti (`setSources`,
  `sourcesOf`, `isSecret`), pomocníci `attach`, `showWith` a `wireThumbs`, víc souborů v dotazu (`load.many`, `parseMany`),
  záloha (`licenseEntry`, `createLicenseLookup`) a obsah okna (`bodyHtml`, `listHtml`).
- `photo-source-ui.js`: okno vyčleněné z `app.js` (část app.js v `tests/source-read.js`).
- Papírový štítek je třída `photo-info-paper` v `src/input.css`.
- `tests/photo-source-hry.test.js` hlídá, že každé místo s obrázkem z Commons má své „i“ a že žádný další soubor aplikace
  adresy obrázků z Commons neskládá. Nové místo s obrázkem z Commons = „i“ přes `attach` a řádek v seznamu toho testu.
