## 30. Karty vajec a karty fází (1. 12. 2026)

> **Od 26. 12. 2026 (přání uživatele) dostane kartu každé vejce, i běžné** (`EGG_CARD_TIERS` v `nest-karty.js`). Běžné vejce losuje se
> šancemi běžné sovy (třída `sova`, v okně Šance „Běžné vejce“), jinak platí vše níž: odhalení, leštění, album, pojistka. Vejce, které
> už v hnízdě leží, kartu dostane při příštím otevření Hnízda. Tvorům, kteří se z běžného vejce vylíhli dřív, se karta nedoplňuje.
> Nadpis okna je „Karta vejce“. Druh se do vylíhnutí neprozradí.

Rozhodnutí hráče (závazné): vzácná vejce dostanou vlastní sběratelskou kartu a mladý tvor si v každém věku může jednou uložit kartu
fáze; v albu leží karty jednoho tvora u sebe jako řada vývoje. (Logika `nest-cards.js` `EGG_STYLE_TIER`, `rollExtra`, `eggChances`,
`cleanExtras`, `mergeExtras`, `albumOf`; `nest.js` „Oddíl 30“ `settleCards`, `savePhaseCard`, `phaseCardInfo`, `extraView`, `seeExtra`,
`extraUnseen`, `devExtraCard`, `cardData` s druhem karty `kind`; kreslení vaječných stylů `nest-card-eggs.js`, přebarvení vejce `nest-card.js`
`tintedBody`; okna `nest-ui.js` `openExtraCard`, `savePhase`, `openReveal({ kind })`, `revealCards`; album `nest-album.js` `albumCards`;
obrázky `docs/OBRAZKY.md` oddíl 60; testy `tests/nest-karty.test.js`, `tests/e2e-nest-karty.test.js`, `tests/e2e-nest-album.test.js`.)

- **Karta vejce**: jakmile v hnízdě (v dubu, lípě, skále) nebo ve Vánočním krmítku leží vzácné nebo super vzácné vejce (i legendární
  Balvanové, Peřité a Hrbolaté a vzácná vejce, ze kterých se líhnou ptáci), dostane kartu (`c.ke.e`) a ta se odhalí stejně jako karta tvora:
  přilétne rubem, třese se a září v barvě vzácnosti a otočí se (nadpis okna „Karta vzácného vejce“, nad kartou „Karta vejce: Modré
  vzácné vejce“). Vejce ve skladu dostane kartu až v hnízdě. Po vylíhnutí karta zůstane jako památka: na kartě i v okně
  je „Vylíhl se z něj Uhlík.“, do vylíhnutí jen „Co se z něj vylíhne?“ a druh se neprozradí. Na kartě je jméno vejce, vzácnost vejce,
  odkdy leží v hnízdě, popis (u super vejce jeho popis, u vzácného tvar a vzor) a číslo `VEJ-RR-XXXX`. Vzácné vejce se na kartě
  přebarví stejně jako ve hře (vrstvy skořápky a vzoru v hard-light).
- **Migrace (verze uložení 9)**: vejce, které v hnízdě leží už před kartami vajec, dostane kartu při příštím usazení stavu, tedy při
  příštím otevření Hnízda, a odhalí se otočením. Nic dalšího se nepřepočítává, pole `ke` je nepovinné.
- **Karta fáze**: v každé fázi před dospělostí (1 holátko či mláďátko, 2 mládě, 3 mladá sova či odrostlé mládě, 4 dospívající; názvy
  podle druhu z `phaseNames`) si hráč může jednou uložit kartu (`c.ke.f1`–`f4`). Tlačítko je od 2. 12. 2026 v profilu tvora na záložce Karty
  (oddíl 31; dřív v okně karty mladého tvora): „Uložit kartu: Mládě“ a pod ním „V každém věku si můžeš uložit jednu kartu. Ukáže, jak teď vypadá.“;
  když už je uložená, „Ukázat kartu: Mládě“. Jen když je tvor doma (hnízdo, krmítko, u babičky). Karta ukáže tvora v té fázi (obrázek
  fáze s nádechem barvy a s vlastní pózou karty: oči, mrknutí, od mláděte křídla, zrcadlově, větší, náklon). Dospělá karta funguje
  jako dosud (padne v dospělosti, milník, leštění, styly).
- **Styly a šance**: karty vajec i fází losují vzácnost stylu stejně jako ostatní karty (stejné šance podle vzácnosti tvora, pojistka
  počítá i tyto karty, Mega vzácná i Luxusní se stejnou šancí). Karta fáze má třídu tvora (sova běžná, sova vzácná či vzácný pták, super tvor;
  barva se ustálí až v dospělosti). Karta vejce má třídu podle vejce: vzácné vejce jako vzácná sova, super vejce jako super tvor
  v běžné barvě, legendární vejce jako super tvor ve vzácné barvě. Los je ze semínka hráče a id tvora (`<id>|karta|e`, `|f2`), stejný
  na všech zařízeních. Pojistka počítá jen losy, ne vyleštěné styly.
- **Věta o šanci a popisek** (31. 12. 2026, dotaz uživatele „Šance na vzácnost základní karty 1 %?“): Základní karta z legendárního vejce má
  opravdu šanci 1 %, věta z ní ale dělala vzácnou. „Šance na tuto vzácnost byla X %“ je proto v odhalení každé karty až od Neobvyklé, celá
  tabulka zůstává v okně Šance. Na kartě vejce je „Vejce · Legendární vejce“ místo dvakrát stejného nápisu.
- **Vaječné styly** (jen pro karty vajec, jediná tabulka `EGG_STYLE_TIER`, čísla 36–45 a od 6. 12. 2026 i 86–103, celkem 28):
  - Obyčejná: Mechové hnízdo, Slaměné hnízdo v dubu, Hnízdo v rozkvetlé louce, Hnízdo pod střechou.
  - Neobvyklá: Sněžné hnízdo, Pouštní hnízdo, Podzimní hnízdo, Hnízdo v květináči na okně.
  - Vzácná: Rákosové hnízdo u rybníka, Vánoční krmítko, Hnízdo v knihovně starých map, Hnízdo na majáku.
  - Epická: Skalní orlí hnízdo, Hnízdo v pralese, Hodinové mosazné hnízdo, Sopečné hnízdo.
  - Legendární: Hvězdné hnízdo, Zlaté legendární hnízdo, Hnízdo v krystalové jeskyni, Hnízdo v rajské zahradě.
  - Extrémně vzácná: Hnízdo v korálovém útesu, Ledové hnízdo pod polární září. Neuvěřitelně vzácná: Galaktické hnízdo, Hnízdo
    v měsíčním kráteru. Mega vzácná: Fénixí hnízdo, Hnízdo na duhovém mostě. Tyto tři úrovně mají stejnou třpytivou živou vrstvu
    jako ostatní styly té úrovně (`live: 'glint'`).
  - Luxusní: Klenotnické hnízdo (zlatý filigrán s drahokamy na vínovém sametu), Sametové hnízdo (perly na půlnočním sametu),
    kovový odlesk `live: 'lux'`. Luxusní vaječné styly nejsou v Albu stylů mezi dosažitelnými a neplatí pro ně milník 50.

  Karta vejce losuje v 90 % z vaječných stylů (`EGG_POOL`), v 10 % z běžných stylů karet (pak se kreslí v kterémkoli běžném stylu
  s vejcem místo tvora). Vaječné styly nemají Základní, proto se v jejich sadě šance Základní přičte Obyčejné; každá vyšší vzácnost
  už má vlastní vaječné styly. Okno Šance karty vejce ukáže obě sady dohromady (`eggChances`). Karta tvora ani karta fáze vaječný styl
  nikdy nedostanou, ani leštěním (čištění stavu ho z nich vyhodí). V Albu stylů karet se vaječné styly ukazují jen objevené, jako ostatní.
- **Leštění karet vajec a fází (6. 12. 2026)**: Vyleštit je v okně karty vejce a fáze (řádek pod Stáhnout, Sdílet a Šance, vedle Karty
  tvora; na 360 × 640 bez posouvání) a v profilu tvora na záložce Karty u každé karty navíc. Pravidla jako u karty tvora (oddíl 24):
  o stupeň nad nejvyšší vzácnost karty, nejvýš na Legendární, peříčka, úkol 3 dny se správnou odpovědí a nejvýš jednou za 7 dní, výběr
  ze tří stylů s náhledy, Extrémně, Neuvěřitelně, Mega vzácné a Luxusní styly leštěním nejdou. **Každá karta má svůj úkol a odpočet**
  (`c.ke.<druh>.q` dny úkolu, `.l` leštění `[{ d, s, t }]`); správná odpověď se zapíše do všech karet tvora, takže se nečeká postupně.
  **Karta fáze se leští běžnými styly** (ukazuje tvora jako karta tvora), **karta vejce vaječnými styly** (karta vejce má ukazovat
  hnízdo; každá vzácnost Obyčejná až Legendární má teď 4 vaječné styly, takže je vždy z čeho vybrat tři). Karta vejce se leští
  v hnízdě i po vylíhnutí (i vychladlé ve Vzpomínkách); úkol u vejce zní „zatímco vejce leží v hnízdě“ a správná odpověď se zapíše,
  když vejce s kartou leží doma. Karta pak nosí nejvzácnější vyleštěný styl (`Cards.extraStyle`), všechny styly z losu i leštění
  se počítají v Albu stylů jako objevené (`Cards.extraStyles`, `albumOf`). Pojistka počítá dál jen losy. Sloučení zařízení
  leštění i dny úkolu sjednotí.
- **Kreslení**: pět původních stylů (36–40) a 14 nových (86–99) kreslí jen kód (pozadí, rám, hnízdo z tahů za vejcem a před ním, ozdoby: kapradí a rosa, kůra dubu, dubové
  listy a žaludy, vločky a rampouchy, duny, slunce a kaktusy, rákos, lekníny a světlušky; u nových květiny a motýli, střecha a okno,
  listí a houby, květináče, mapa a knihy, maják, hodiny a ozubená kola, sopka s lávou, krystaly, rajská brána, korály a rybky,
  polární záře, galaxie, Měsíc a Země; prompty k možným malovaným podkladům `docs/OBRAZKY.md` oddíl 67). **Malovaný podklad**
  `icons/karty/vejce-<id>.webp` z ElevenLabs má devět stylů: 41–45 (Vánoční krmítko, Skalní orlí hnízdo, Hnízdo v pralese, Hvězdné
  hnízdo, Zlaté legendární hnízdo; prompty oddíl 60) a od 6. 12. 2026 obě Mega vzácné a obě Luxusní (100 Fénixí hnízdo, 101 Hnízdo
  na duhovém mostě, 102 Klenotnické hnízdo, 103 Sametové hnízdo; prompty oddíl 67). Hnízdo je v obrázku, plátno do změřené misky
  (`nest: { x, y, rx, ry }`) usadí vejce, přední okraj misky přes spodek vejce znovu nakreslí z podkladu a přidá texty; Luxusní
  navíc kreslí vlasový rám, Mega vzácné a Luxusní mají dál živou vrstvu (glint, lux). Bez načteného podkladu (chyba sítě) kreslí
  41–45 přechod v barvách stylu a 100–103 své původní kreslené pozadí s hnízdem. Podklady se načtou líně, nejsou v `sw.js`.
  Vejce kreslených stylů sedí uprostřed se spodkem v 60 % výšky, dole tmavý či světlý panel s texty.
- **Album sbírky**: karty jednoho tvora leží v kapsách vedle sebe jako řada vývoje: karta vejce, karty fází od holátka, karta tvora.
  Vejce s kartou, které se ještě nevylíhlo, je za vylíhnutými tvory své skupiny (vejce doma V hnízdě, vychladlé ve Vzpomínkách).
  Vyjmutá karta vejce či fáze otevře své okno (náhled, Stáhnout, Sdílet, Šance, Vyleštit, Karta tvora). Album stylů pozná, na které kartě styl
  je (`albumOf` vrací `ck`).
- **Sloučení zařízení**: karta každého druhu jednou; kdyby se zařízení lišila, vyhraje dřívější. Viděná na kterémkoli zařízení =
  viděná. Jde s tvorem do účtu (`bonus-sync.js`, schéma beze změny), připravené pro budoucí výměnu.
- **Vývojář**: v panelu Vývojář sekce „Karty vejce a fází“: vybrat vejce nebo tvora, Karta vejce nebo Fáze 1–4 a styl (Los jako ve
  hře, kterýkoli vaječný nebo běžný styl), „Dát kartu“ ji hned odhalí (`devExtraCard`).
- **Tip Mudrlanta**: Karty vajec a věků (kdo má Hnízdo).
