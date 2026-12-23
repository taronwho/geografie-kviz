## 87. Záložka Dnes: karta Hraj dál místo prázdného místa (22. 12. 2026)

Přání uživatele 22. 12. 2026 (se snímkem Dnes, kde je všechno hotové a mezi řádkem Všechny hry a bannerem Hnízda zůstalo velké prázdné
místo): „Místo té prázdné stránky by tam mohl skočit nějaký hezký vygenerovaný velký obrázek, ať hráč hraje dál jen tak, který ho
přesměruje buď na záložku Soupeři nebo Hrát, může se to asi střídat to, kam to odkáže.“

### Karta

- Modul `dnes-hraj-dal.js` (`MudrlantDnesHrajDal`), kartu skládá `dnes-ui.js` (`ctx.hrajDal.html()`) mezi řádek Všechny hry a banner
  Hnízda. Akce `hraj-dal` v `app.js` přepne záložku (`goTab`): Hrát, nebo Soupeři, jen když je záložka Soupeři v liště (`multiOn`).
- Velký obrázek přes celou kartu (`object-fit: cover`, vlastní výřez každého obrázku), tmavý přechod zdola a zleva, štítek, nadpis,
  krátká věta a tlačítko vpravo dole jako na banneru Hnízda. Celá karta je jedno tlačítko. Obrázky jsou v `docs/obrazky/96-dnes-hraj-dal.md`.
- Pět karet, bez odměny a bez tlaku, jen pro radost (Karetní duel přidaný 23. 12. 2026 po schválení uživatelem, otevře rovnou hru a zpět
  z ní je záložka Soupeři):

| Karta | Záložka | Štítek | Nadpis | Věta | Tlačítko |
|---|---|---|---|---|---|
| `karty` (Mudrlant s kartičkami) | Hrát | Volná hra | Hraj dál jen tak | Otázky ze všech témat, jen pro radost | Hrát |
| `duel` (dvě sovy nad kartami zvířat) | Soupeři, rovnou duel | Soupeři | Karetní duel | Karetní hra s tvory | Hrát |
| `souboj` (dvě sovy u pařezu se zvonkem) | Soupeři | Soupeři | Přátelský souboj | Změř síly s přáteli nebo s kýmkoli | Vyzvat |
| `houpacka` (Mudrlant čte v houpací síti) | Hrát | Volná hra | Ještě chvilku? | Vyber si téma nebo režim podle nálady | Hrát |
| `mapa` (Dobývání nad mapou) | Soupeři | Soupeři | Dobývání a turnaje | Zahraj si s ostatními, jen tak pro radost | Hrát |

### Střídání

- Při každém příchodu na Dnes (přepnutí z jiné záložky, návrat ze hry, z Hnízda, nové spuštění aplikace) je další karta v pořadí
  karty, duel, houpačka, souboj, mapa. Hrát a Soupeři se tak většinou střídají a obrázky jdou dokola, žádný se neukáže dvakrát po sobě.
  Duel a Souboj mají stejný les, proto nejsou vedle sebe. Kartu duelu má jen ten, kdo má i jeho dlaždici v Soupeřích.
  Poslední karta se pamatuje v zařízení (`localStorage` `mudrlant.hrajDal` = `{ v: 1, last: '<id>' }`), takže se střídá i mezi spuštěními.
- Překreslení zobrazené záložky (doplněná data ze serveru, změna stavu) kartu nemění: když je karta v obsahu záložek už vidět,
  zůstane stejná a bez náběhu. Karta se tak nikdy nevymění hráči pod rukama.
- Proč ne podle dne: hráč, který má všechno hotové, se na Dnes vrací několikrát za den (po volné hře, z Hnízda) a celý den by viděl
  totéž. Proč ne náhodně: náhoda by často ukázala stejnou kartu dvakrát po sobě.
- Bez záložky Soupeři (aplikace bez Supabase) jen karty na Hrát (karty a houpačka).

### Kdy je vidět

- **Až po dohrání všech her dne** (přání uživatele 23. 12. 2026: „Tady ten obrázek volné hry se má ukazovat jen až hráč dohraje všechny
  denní hry“). Rozhodují počítané hry, stejně jako u panelu Dnes máš všechno hotové. Dřív se ukázala v každém volném místě, na vysokém
  telefonu třeba už při 3 hotových hrách z 10.
- Karta se vykreslí skrytá a ukáže ji až měření záložky (`dnes-ui.js` `squeeze` → `fitCard`), když se vejde celá (aspoň 9 rem,
  nejvýš 30 rem) a banner Hnízda kvůli ní nezmenší. Všechno ostatní má přednost (řádky Soutěže dne, dlaždice Her dne, plný banner),
  proto se měří až nakonec. Banner roste přednostně (`grow-[100]`), karta dostane jen místo, které zbude.
- Je asi 169 px vysoká na 360×640, 309 px na 390×780 a 444 px na 412×915.
- **Dokud hry zbývají,** zůstane místo mezi řádkem Všechny hry a bannerem prázdné. Banner Hnízda má pořád stejnou velikost (nejvýš
  184 px) a stojí dole na stejném místě jako po dohrání (přání uživatele 23. 12. 2026: „Banner by měl zůstat furt stejnej, prostě tam
  bude prázdné místo, dokud hráč nedohrane všechny hry“). Vyplnění místa větším bannerem a vyššími dlaždicemi se zkusilo v PR #465
  a hned se vrátilo.
- Stránka se dál nikdy neposouvá, vejde se na 360×640 i 390×780 ve světlém i tmavém režimu.

### Pohyb

- Nová karta jemně vyjede (0,55 s, posun o 12 px a prolnutí) a obrázek se pomalu posouvá a přibližuje (18 s tam a zpět, zvětšení
  1,04 až 1,1). Náběh jen jednou (po skončení se třída `hraj-dal-in` odebere, ať se nezopakuje při přeměření záložky). Při
  `prefers-reduced-motion: reduce` karta ani obrázek nejezdí. CSS `.hraj-dal-in`, `.hraj-dal-art` v `src/input.css`.

### Testy

- `tests/dnes-hraj-dal.test.js`: pořadí karet, střídání, karta při příchodu a při překreslení, bez Soupeřů, HTML bez inline stylů,
  obrázky 4 : 3, zapojení v `app.js`, `dnes-ui.js` a `sw.js`.
- `tests/e2e-dnes.test.js`: všechno hotové na 390×780 a 360×640 ve světlém i tmavém režimu (karta vidět, vyplní místo, banner v plné
  výšce, vejde se), klepnutí vede na Hrát, další příchod na Dnes ukáže kartu na Soupeře a ta vede na Soupeře, bez pohybu při
  omezení animací. Dokud hry zbývají, karta v obsahu není a banner má stejnou velikost a místo jako po dohrání.
