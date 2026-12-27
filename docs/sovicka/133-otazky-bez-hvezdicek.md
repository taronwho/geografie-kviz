## 133. Otázky bez záplavy hvězdiček, vlastní zajímavosti měn (27. 12. 2026, otázky dne od 29. 12.)

Přání hráče 27. 12. 2026 k otázce na vietnamský dong: odpověď se podle štítků dala určit správně, ale „celkově ta otázka zní hrozně
nepříjemně, když je tam tolik hvězdiček v zadání“ a hodila by se jiná věta, spíš zajímavost, u měny třeba původ. Na snímku:
„[***] je měna používaná ve [***] od 3. března 1978. Vydává ji Státní banka [***]. Její symbol je [***].“

### Kdy se popis čte špatně

`popis-citelnost.js` (`isStarry`) měří hustotu: podíl zakrytých míst na všech slovech popisu. Nad hranicí je, když má:

| Zakrytých míst | Podmínka | Příklad |
|---|---|---|
| 6 a víc | vždy | Energie (osm míst v pěti větách) |
| 4 až 5 | aspoň 11 % slov (každé deváté) | dong ze snímku (čtyři místa, třináct slov) |
| 3 | aspoň 14 % slov (každé sedmé) | „Hlavní město [***] je [***] a úředním jazykem [***].“ |
| 2 | víc než 15 % slov, tedy zhruba do 11 slov | „[***] je druh ryby z čeledi [***].“ |

Dlouhý popis se třemi až pěti místy, který hodně říká, se čte dobře a zůstane beze změny.

### Pravidlo (`calmerTexts` v `quiz-core.js`, `pick` v `popis-citelnost.js`)

Raději popis beze změny než popis bez hlavního údaje. První verze (hranice 4 místa vždy, 3 uvnitř vět) vyměnila popis i tam, kde byl dobrý:
Výmarská republika přišla o roky 1918 a 1933, Válka v Gaze o 27. prosinec, Pepřovník černý o koření. Proto platí:

- Nad hranicí se popis složí znovu z vět úvodu (prvních 12, nejvýš 5 vět, 620 znaků a 5 zakrytých míst). Zkusí se všechny kombinace a vyhraje
  ta, která nejvíc říká (obsahová slova, jména, čísla) a má nejmíň zakrytých míst uvnitř vět. Výsledek je pod hranicí, nebo má aspoň o polovinu
  zakrytých míst méně, jinak popis zůstane jako dřív.
- **Věta, která něco říká, nevypadne:** první ukázaná, když má zakrytý jen podmět, nebo má aspoň 5 obsahových slov, číslo či jméno a zakrytou
  nejvýš dvě jedenáctiny slov (definice „[***] je…“ čtvrtinu), dál každá věta s rokem, datem nebo stoletím a nejvýš šestinou zakrytých slov
  a výčet jmen (sousední státy, dynastie). Často je to jediný údaj, který odliší nesprávnou možnost.
- **Vypouští se dřív, než se přidává:** nová věta z hloubi úvodu přijde, jen když ze samých ukázaných vět čitelný popis složit nejde a popis bez
  ní má méně než 20 slov. Nesmí odkazovat dozadu, jmenovat nesprávnou možnost ani opakovat ukázaný fakt. Celý popis smí nahradit jen nové
  věty bez zakrytých míst (nejvýš podmět), a to když je zakrytá víc než šestina původního (Mariánský oltář v Krakově).
- Věta, která po zakrytí nic neříká, vypadne: „Její symbol je [***].“, „Vydává ji Státní banka [***].“, „Hlavním městem je [***].“
- Věta, která stojí na předchozí („Jeho jméno“, „Po tomto neúspěchu“, věta bez podmětu), se ukáže jen hned za ní. Kus věty rozdělené
  za řadovou číslovkou („na 1.“ a „Mezinárodním sjezdu“) patří k předchozí větě (`joinOrdinals`).
- Popis nikdy nezůstane prázdný. Má aspoň 14 slov, u kratšího úvodu 60 % původních (věty bez obsahu se nepočítají).
- Možnosti se nemění, je to jen zobrazení. Popis, po kterém by otázka přestala být jednoznačná, se nepoužije.
- Totéž pravidlo má další nápověda z textu a text načtený až po sestavení (`retextRound`). Tajemná otázka má vlastní nápovědy a zůstává.

**Platnost:** otázky dne od 29. 12. 2026 (`STARS_FROM`; `legacyStars` v `createRoundData` podle dne otázky, výzvy podle dne hraní),
trénink hned.

### Měření

`node scripts/audit-hvezdicky.mjs` (asi 45 s, bez sítě; `--left` vypíše, co zůstalo nad hranicí, `--meny=vse` všechny měny).
Otázky na název z 1 128 uložených úvodů článků:

| Téma | Otázek | Nad hranicí před → po | Průměr [***] před → po |
|---|---|---|---|
| Architektura | 74 | 4 → 4 | 1,66 → 1,66 |
| Biologie | 90 | 7 → 5 | 2,04 → 2,01 |
| Fyzika | 107 | 14 → 6 | 2,74 → 2,42 |
| Geologie | 40 | 6 → 4 | 1,65 → 1,52 |
| Historie | 133 | 16 → 6 | 2,11 → 1,92 |
| Hudba | 107 | 0 → 0 | 1,60 → 1,60 |
| Chemie | 81 | 1 → 1 | 1,79 → 1,79 |
| Film | 81 | 0 → 0 | 1,43 → 1,43 |
| Literatura | 83 | 2 → 0 | 1,93 → 1,87 |
| Mytologie | 50 | 0 → 0 | 2,14 → 2,14 |
| Sport | 81 | 2 → 2 | 1,69 → 1,69 |
| Umění | 81 | 3 → 1 | 1,43 → 1,37 |
| Vlajky | 40 | 1 → 1 | 1,00 → 1,00 |
| Zeměpis | 80 | 9 → 5 | 2,41 → 2,25 |
| **Celkem** | **1 128** | **65 → 35** | **1,89 → 1,81** |

Změněný popis má 32 z 1 128 otázek (ukázky prošly ruční kontrolou jedna po druhé), změněných možností 0, nejednoznačných otázek stejně (66)
a otázek bez popisu také (20). Co zůstalo nad hranicí, je krátký úvod, ve kterém lepší věta není („[***] je velký druh [***], ptáka z řádu
svišťounů.“), nebo popis, jehož hlavní údaj by vypadl (Kaolinit, Libye se sousedními státy).

Příklady: u Elektrické kapacity zůstala definice a vypadla věta o kondenzátorech se třemi zakrytými místy, u Karbonu vypadlo „Dělení [***]
se stále vyvíjí“, u Koncentračního tábora Osvětim dvě věty o dalších částech se šesti místy.

### Měny: vlastní zajímavosti

U měn se zakrývá název, stát, symbol i kód, takže z úvodu článku zbudou samá prázdná místa a jiné věty v něm často nejsou. Proto má
112 ze 199 měn a mincí v `meny-zajimavosti.js` vlastní zajímavost (1–2 věty, klíč = id položky). Ukáže se u otázky na název i na stát
(`topics/vlajky.js` `zajimavost`), vždy místo úvodu, i bez Wikipedie. U otázky na symbol zůstává úvod.
Má ji všech 52 měn ze seznamu známých věcí pro Kvíz dne a Dnešní otázky (oddíl 127).

Dong: „Její název znamená měď a připomíná staré mince z mědi a bronzu, kterými se tu kdysi platilo.“

Pravidla pro nové zajímavosti (hlídá `tests/popis-citelnost.test.js`):
- bez názvu měny, státu, světadílu a přídavných jmen z nich, nejvýš 200 znaků a dvě věty, v ženském rodě (měna, mince),
- pomůže přemýšlet, odpověď sama neprozradí,
- platí jen o jedné měně: „název znamená kulatá“ sedí na jen, jüan, won i tugrik, a proto ji ty měny nemají; kwachy se liší názvem setiny,
- když jmenuje jinou možnost („vyměnilo se za jedno euro“ mezi možnostmi s eurem), hra ji nepoužije a popis složí obecné pravidlo.

**Ověření:** každý údaj je dohledaný webovým hledáním (27. 12. 2026), hlavně na stránkách centrálních bank (Rumunsko, Maroko, Mongolsko,
Arménie, Polsko, Německo, Estonsko), v numismatických katalozích a slovnících. Česká Wikipedie u dongu píše, že francouzský piastr byl
měděný, byl ale stříbrný, a proto se tu o piastru nepíše. Vynechané jako sporné: původ slova peseta a kuruş, 240 denárů v livře, tetri,
ngultrum, litas, statér.

**Bez zajímavosti (87 měn)** jsou hlavně měny, u kterých se nenašel jasný a jednoznačný údaj: peso (Argentina, Chile, Kolumbie, Filipíny,
Uruguay, Dominikána), rijály, většina dinárů a rupií, africké franky a šilinky, malé dolary, lei Moldavska, lat, litas, naira. Tam platí obecné
pravidlo: „[***] je měna používaná v [***] od roku 1993.“ bez vět o kódu, bance a symbolu, a štítky s fakty.

Testy: `tests/popis-citelnost.test.js`.
