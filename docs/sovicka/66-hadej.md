## 66. Hádej, co jsem a Hádej, kde jsem: dvě hádanky s Mudrlantem (20. 12. 2026, schéma 90)

Dvě nové hry z návrhu hráče. Každá má hádanku dne (stejnou pro všechny, s pořadím dne na serveru a v archivu denních her)
a volnou hru se třemi úrovněmi. Na záložce Dnes i v Hrát jsou to dvě samostatné hry (Co jsem a Kde jsem). Vzorem byly Váhy
(oddíl 64): stejné XP, stejné ukládání a stejný tvar obrazovek.

- Logika bez DOMu: `hadej.js` (společné: dny, semínka, našeptávač, skóre pro pořadí, uložený stav, XP), `hadej-co.js`, `hadej-kde.js`.
- Obrazovky: `hadej-ui.js` (společný úvod, hlavička, řádek s tipem a našeptávačem, fotky, jiskry), `hadej-co-ui.js`, `hadej-kde-ui.js`.
- Data: `data/hadej-co.json` a `data/hadej-kde.json` ze skriptu `scripts/build-hadej.mjs` (pomocníci `scripts/lib/hadej-misto.mjs`
  a `scripts/lib/hadej-kde-data.mjs`).
- Vzhled: `src/input.css`, oddíl Hádej. Obrázky: oddíl 84 (`docs/obrazky/84-hadej.md`).
- Testy: `tests/hadej.test.js`, `tests/hadej-co.test.js` (i spolehlivost odpovědí), `tests/hadej-kde.test.js`, `tests/hadej-ui.test.js`,
  pořadí dne `tests/minigame-rank.test.js` a `tests/sql-minigame-rank.test.js`, archiv `tests/dnes-archiv.test.js`.

### Hádej, co jsem

Mudrlant (detektiv s lupou) si myslí věc z dat aplikace: osobnost, zvíře, stát, město, horu, jezero, ostrov, chemický prvek,
stavbu, film, seriál, knihu, obraz, jídlo nebo nápoj. Hráč se ptá z nabídky otázek, odpověď je slovo nebo ano a ne.

- **Na začátku je okruh tajný.** Nabízejí se jen obecné otázky: Jsi člověk? Jsi zvíře? Jsi místo na mapě? Jsi stavba? Jsi film,
  kniha nebo obraz? Jsi jídlo nebo pití? Existuješ ještě dnes? Pocházíš z doby před rokem 1900? Pocházíš z Evropy?
  Na jaké písmeno začíná tvé jméno? Kolik slov má tvé jméno?
- **Co jsi zač?** stojí bod jako každá otázka, prozradí druh („Jsem osobnost z fyziky“) a odemkne otázky k němu:
  - osobnosti: žena, kontinent původu, dnešní stát rodiště, století narození, Nobelova cena, u herců a režisérů Oscar za výkon,
    u sportovců sport,
  - zvířata: řád, čeleď, větší než člověk, ohrožený druh (pravěká zvířata jen velikost),
  - státy: kontinent, přístup k moři, přes 10 milionů obyvatel, větší než Česko, písmeno hlavního města, úřední jazyk,
  - města: stát, kontinent, hlavní město, přes milion obyvatel,
  - hory, jezera, ostrovy: kontinent, stát, nad 4 000 m, hlubší než 100 m, přes milion obyvatel,
  - stavby: stát, kontinent, město, vyšší než 100 m,
  - filmy a seriály: desetiletí, země, déle než dvě hodiny, Oscar za nejlepší film,
  - knihy a obrazy: století, původní jazyk, země, sbírka, technika,
  - jídlo: země původu, u sýrů mléko,
  - prvky: skupenství, kov, protonové číslo nad 20, písmeno značky.
- **Tip** se píše s našeptávačem nad všemi věcmi ve hře (diakritika ani velká písmena nevadí, překlep o jedno písmeno
  u slov od 4 písmen a o dvě od 8 písmen ještě najde). Tip mimo nabídku hra nepřijme a nic nestojí. Špatný tip stojí bod.
- **Body** = otázky + špatné tipy. Méně vyhrává, při shodě rychlejší čas. Limit není, jde jen Vzdát (dvě klepnutí).

**Spolehlivost odpovědí.** Odpovědi spočítal předem `scripts/build-hadej.mjs` jen z polí, která data opravdu znají (data témat
a Wikidata: pohlaví, úmrtí a rodiště osobností, Nobelovy ceny, vnitrozemské státy, úřední jazyky a hlavní města, zbořené stavby,
roky vzniku). Co by bylo sporné, věc otázku nedostane: hranice Evropy (Kavkaz, Kypr, Bospor, státy na dvou kontinentech podle
tabulky i polohy), města a stavby s rokem vzniku do 5 let od roku 1900 (nebo s rozpornými roky), přibližné roky obrazů blízko hranice století, hodnoty blízko
prahu (10 milionů obyvatel, rozloha Česka, 4 000 m), jména, která nezačínají písmenem. Do hry se dostane jen věc, která má odpověď na všechny povinné otázky (obecné
a povinné svého druhu, `GENERAL_REQUIRED` a `KINDS[druh].req`). Nabídka ukazuje jen otázky, na které věc odpověď má. Test
`tests/hadej-co.test.js` odpovědi porovná s daty témat a mezi sebou (žena a člověk, kontinent a Evropa, stát a kontinent).

**Hra dne** se točí po skupinách (osobnosti, zvířata, státy a města, stavby, filmy a knihy a obrazy, příroda, jídlo a pití,
od 21. 12. 2026), věc vybírá semínko dne ze známých věcí (úrovně 1 a 2). Okruh je ale i v hře dne až do otázky Co jsi zač? tajný.
**Volná hra**: Lehká = nejslavnější věci (podle počtu článků ve Wikipedii), Střední = ostatní známé, Těžká = méně známé.

| Skupina | Lehká | Střední | Těžká |
|---|---|---|---|
| osobnosti | 1 063 | 1 298 | 2 361 |
| zvířata | 330 | 403 | 733 |
| státy a města | 232 | 282 | 502 |
| stavby | 259 | 316 | 575 |
| díla | 383 | 466 | 849 |
| příroda | 103 | 124 | 227 |
| jídlo a pití | 82 | 100 | 89 |

Celkem 10 777 věcí, 8 947 z nich má fotku z Commons pro výsledek.

### Hádej, kde jsem

Mudrlant (cestovatel s mapou) je na místě z dat aplikace: stát, město, hora, jezero, ostrov, přírodní místo (vodopád, jeskyně,
kaňon) nebo stavba s polohou. Řeky a velká území (pohoří, moře, pouště) ve hře nejsou, jedna poloha je u nich zavádějící.

- **Nápovědy jen slovem**, od obecných ke konkrétním. Na začátku jsou 2 (`START_HINTS`), po každém špatném tipu přibude další.
  Pořadí: druh (Jsem sopka), kontinent, polokoule, pásmo (tropy, mírné pásmo, za polárním kruhem), první číslo (obyvatelé, výška,
  rozloha, rok vzniku), vzdálenost a směr od Prahy, druhé číslo, stát (u států písmeno hlavního města), nejbližší známé město,
  první písmeno jména, počet slov. Nápověda, která by prozradila jméno, se vynechá. Místa mají 7 až 11 nápověd (medián 10).
- Polokoule a pásmo se u míst blízko rovníku, poledníku a obratníků vynechají (rezerva podle velikosti místa, u států vždy).
- **Tip** s našeptávačem nad všemi místy (i nad 1 087 místy jen do nabídky, aby šlo tipnout i méně známé město).
  Po špatném tipu karta ukáže vzdálenost (zaokrouhlenou), od 3. špatného tipu (`DIRECTION_FROM`) i stranu světa a střelka
  kompasu se otočí k místu. Tip na stát, ve kterém místo leží, řekne „Jsem uvnitř tohoto státu“, tip na místo ve hledaném
  státě „To místo leží ve mně“.
- **Body** = počet tipů včetně správného. Méně vyhrává, při shodě rychlejší čas. Do 3 tipů XP navíc.

**Hra dne** se točí po týdnu: města, stavby, státy, příroda, města, stavby, příroda. Úrovně jako u Co jsem: 210/256/466 měst,
302/367/669 staveb, 68/81/43 států, 87/105/192 přírodních míst (Lehká/Střední/Těžká), 2 701 míst má fotku.

### Společné

- **XP** (jako Váhy): hádanka dne 20 XP, za skvělý výsledek (Co jsem do 8 bodů, Kde jsem do 3 tipů) +10 XP, vzdaná 2 XP.
  Volná hra 6/8/10 XP podle úrovně, za skvělý výsledek +4 XP, strop 60 XP za den.
- **Uložení**: `mudrlant.hadej-co` a `mudrlant.hadej-kde` (hry dne 60 dní zpět s celým zápisem, rozehraná hra se obnoví,
  posledních 40 věcí se ve volné hře neopakuje).
- **Pořadí dne** (`minigame-rank.js`, blok 53 a 90 v `supabase/schema.sql`): hodnota = (nevyřešeno ? 1 000 000 : 0) + body × 1000
  + sekundy (nejvýš 999), varianta je QID tajné věci nebo místa. Vyřešené jsou vždy před vzdanými. „Vyřešilo“ v pruhu = podíl
  hráčů, kteří hádanku uhodli. Hodnoty 0 až 1 999 999, varianta `^Q[0-9]{1,10}$`.
- **Archiv denních her** (`dnes-archiv.js`): obě hry od 20. 12. 2026, minulý den za půlku XP, nic se neukládá ani neposílá.
- **Záložka Dnes a Hrát**: řádky `hadej-co-card` a `hadej-kde-card` (krátce Co jsem a Kde jsem), dlaždice v Hrát.
- **Hnízdo:** dohrané kolo (hádanka dne i volná hra, ne archiv) dá jednou denně odměnu za každou hru zvlášť: Co jsem `hadej-co`
  (lampička, klubíčko nebo zvoneček), Kde jsem `hadej-kde` (peříčko na proutku, koupel nebo polštářek), `GAME_ITEMS` v `nest.js`.
  Obě hry se počítají mezi minihry dne pro Hravost (`MINIGAMES` v `nest-ui.js`).

### Obrazovky a pohyb

Úvod: nahoře scéna s Mudrlantem v roli (detektivova pracovna, cestovatel v krajině; na nízkých obrazovkách do 770 px skrytá,
v tmavém režimu ztlumená), karta Hádanka dne s odkazem Minulé dny, volná hra s úrovněmi a pravidla.

Hra Co jsem: karta s poslední odpovědí (při nové odpovědi se otočí a přejede ji lupa), zápis stop jako lístky ve spisu
(nejnovější nahoře), nabídka otázek jako štítky (Co jsi zač? zlatě, po odhalení otázky k druhu s příchodem po krocích) a dole
řádek s tipem. Špatný tip kartou zatřese.

Hra Kde jsem: kompas (české S, V, J, Z) se střelkou, která se od 3. špatného tipu otočí s mírným zákmitem, karta s tipem
(vzdálenost naběhne počítadlem), nápovědy s číslem (nová přijede, další je zamčená s počtem zbývajících) a tipy jako štítky
se vzdáleností a šipkou.

Výsledek: Co jsem uzavřený spis (manilová složka, fotka věci na kartičce, razítko Vyřešeno nebo Nevyřešeno), Kde jsem
pohlednice s fotkou místa a razítkem Nalezeno nebo Nenalezeno. Při skvělém výsledku zlaté jiskry z Vah. Pak hodnocení s XP,
pořadí dne a celý zápis. Při „omezit pohyb“ se nic nehýbe. Počítadlo vzdálenosti je jen překryv, skutečný text je v HTML od začátku.
Dlouhý název (Yamoussoukro, RheinEnergieStadion) se neláme uprostřed slova: písmo se zmenší, až se nejdelší slovo vejde
(`fitAnswer` v `hadej-ui.js`, nejmenší 10 px). Text pozdravu leží na papírovém podkladu, linky adresy pod ním vyblednou.
