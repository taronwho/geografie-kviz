# Dobývání – nové stavby, ozdoby a sady hradů (návrh)

Stav: **zapojeno** (schéma 41, `supabase/schema.sql` blok 41; obrázky docs/OBRAZKY.md oddíly 34–36, č. 409–458, zpracované
`scripts/building-art.py` do `icons/stavby`).

Upřesnění při zapojení:
- Stavba je tah fortify se stavbou (`conquest_territories.building`: `wall`, `tower`, `mine`); opevnění (Palisáda) je v nabídce Postavit
  jen na území bez stavby, Hradba se pak staví tlačítkem Opevnit. Stavba i obrana potřebují správnou odpověď na otázku jako opevnění.
- Bitva o území se strážní věží na majitele počká: dokud se může přidat (člověk s tahem; od schématu 42 jen 15 s od začátku
  obléhání v rychlé hře s koly 5 nebo 10 minut, jinak 30 s), útočníkova odpověď bitvu neukončí. Od schématu 42 brání i boti
  (docs/DOBYVANI-BOTI.md).
- Zřícenina je i po pobourání poslední úrovně opevnění mimo domov; ve stylu sady toho, komu stavba padla.
- Pomník vítěze se ukáže, jen když vítěz drží svůj domovský hrad.

## Stavby (místo opevnění)

Na svém území (ne na domovském hradu) si hráč tahem „Postavit“ vybere jednu stavbu. Opevnění (Palisáda → Hradba) je jedna
z možností, další jsou Strážní věž a Důl. Na území stojí vždy jen jedna stavba. Postavit ji stojí jeden tah, stejně jako opevnění,
a obléhané území stavět nejde.

### Strážní věž (č. 409)
- Když někdo zaútočí na území s věží a majitel má hru otevřenou, hra mu útok ukáže a smí se do bitvy přidat, i když s územím
  nesousedí. Se zavřenou aplikací věž nebrání: upozornění na telefon „Útok na tvé území, braň ho!“ od schématu 109 neposíláme,
  na obranu je 15 nebo 30 s a zpráva dorazila za 1 až 3 minuty. Odpovídá stejnou otázku se stejným časem (60 s) jako ostatní.
- Když majitel odpoví správně a nejrychleji ze všech, útok je odražen: území zůstane jeho a věž stojí dál. Do kroniky se zapíše
  „Útok odražen“.
- Když bitvu vyhraje útočník, území získá a věž padne (zůstane po ní na mapě Zřícenina do konce kola).
- Věž nemá úrovně opevnění: útočník ji nemusí bourat po stupních, stačí jedna vyhraná bitva. Je to tedy jiná volba než hradba:
  hradba odolá dvěma útokům bez obránce, věž dá šanci ubránit se pokaždé, ale jen když je majitel online.
- Obrana stojí obránce tah jen tehdy, když ho ještě v kole má; bez tahů se přidat nejde.

### Důl (č. 410)
- Na konci hry dává území s dolem 2 body místo 1.
- Důl při dobytí nepadá: dobyvatel ho získá i s bonusem. Je tedy lákavým cílem.
- Nemá žádnou obranu: padne první vyhranou bitvou.

## Ozdoby (bez účinku)

- **Zřícenina** (č. 411): na území, kde v tomto kole padlo opevnění nebo věž, do konce kola.
- **Tábor obléhatelů** (č. 412): u obléhaného území, dokud trvá bitva; praporky v barvě útočníků (vedle pečeti se zkříženými meči).
- **Pomník vítěze** (č. 413): na domovském území vítěze na konečné mapě, v přehrání a v náhledu dohrané hry.

## Nové sady hradů (č. 414–437)

Stejný systém jako Gotický hrad, Orientální palác a Japonský hrad: domovský hrad ve stupních 0–3 a opevnění ostatních území 1–2,
výběr v okně Barva a znak (záložka Hrad), odemknutí podle statistik serveru (`conquest_look_stats`).

| Sada | Styl | Jak ji získat (návrh) |
|---|---|---|
| Perníkový hrad | perník, poleva, cukrové hole a bonbony | Kvíz dne: série 100 dní |
| Parostrojní pevnost | měď, mosaz, ozubená kola, komíny s párou | Vyhraj 100 bitev o území |
| Ledový palác | ledové bloky, rampouchy, sníh | Poraz Bosse týdne 10× |

Hráč se sadou má ve stejném stylu i strážní věž, důl a zříceninu (docs/OBRAZKY.md oddíl 36, č. 438–458; základní styl č. 409–411). Tábor obléhatelů a pomník vítěze jsou pro všechny stejné. Praporky a střechy se barví barvou hráče.
