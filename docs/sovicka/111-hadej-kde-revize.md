## 111. Hádej, kde jsem: revize hratelnosti, jména, směr podle mapy, opravené údaje, Mapa tipů a sdílení (24. 12. 2026, platí od 26. 12.)

Revize hratelnosti z 24. 12. 2026 našla tři věci, které hráče trestaly neprávem: hra odmítla správné jméno místa, směr si odporoval
s mapou a s nápovědou a část nápověd nic nepřidala. Uživatel k tomu týž den rozhodl, že neznámé místo nestojí pokus a že výsledek
dostane mapu s tipy a sdílení.

### Kdy pravidla platí

- **Hádanka dne od 26. 12. 2026** (`RULES_V4_FROM` v `hadej-kde-opravy.js`), **volná hra hned.** Archiv a uložené hry starších dnů beze
  změny: pravidla se berou podle dne hádanky (`rulesV4(round)`), ne podle dne hraní.
- **Dva pohledy na data.** `items` v `data/hadej-kde.json` zůstaly do posledního znaku stejné. Hádanka dne se vždy vybírá z nich, takže
  se výběr ani o den nepohnul. Opravy a místa navíc leží vedle (`opravy`, `navic`) a hra je použije jen v pohledu od 26. 12. (`Kde.dataOf`).
- **Hned všude** platí jen jiná jména v našeptávači (víc uznají, nic neubírají) a Mapa tipů. Zápis hry ukládá QID, takže přehrání nemění.
- `tests/hadej-kde-revize.test.js` přehraje hry z dnů před 26. 12. 2026 (i z archivu) a porovná je s otisky z kódu před revizí
  (`tests/hadej-kde-otisky.json`).

### Jména a místa

- **Jiná jména** (`jmena`, `hadej-kde-jmena.js`): 4 621 jmen u 2 653 míst, česká i mezinárodní (Himeji, Hoover Dam, Tower of London,
  Burj Khalifa, Svatopetrská bazilika, Štěpánský dóm, Celebes, USA, Holandsko, Mumbai). Zkratka „sv.“ platí za všechny tvary slova svatý.
  Slovo druhu smí přebývat i chybět (hrad, zámek, jezero, řeka, ostrov, hora, kostel, katedrála, most, město).
- **Nic se neuzná omylem:** jméno, které patří víc místům, dá nabídku. V datech má na začátku `~`. `tests/hadej-kde-jmena.test.js` projde
  všechna jména.
- **Místa jen pro tipování** (`navic`, 1 027): Sicílie, Grónsko, Kilimandžáro, Machu Picchu, Žilina, Kanárské ostrovy a další. Tip dostane
  vzdálenost, hledaným místem se nestanou.
- **Neznámé jméno nestojí pokus** (přání uživatele 24. 12. 2026): „Tohle místo hra nezná.“ Text v políčku zůstane k opravě, klávesnice
  se nezavře a do štítků, výsledku ani zápisu se nic nepřidá (`Kde.unknownText`, volba `unknown` v `attachGuess`). Známé špatné místo dál
  stojí pokus a nejednoznačné jméno dál dá nabídku.
- **Napsaná část státu** (Toskánsko u Florencie) je tip a karta řekne „Jsem v této oblasti.“ i u měst a států. Nadřazené oblasti jsou
  v poli `ob` (Wikidata P131).
- **Stejné jméno dvou míst:** tip na stát Irsko uzná i ostrov Irsko. Platí, jen když se místa jmenují stejně a jedno
  leží v druhém.

### Směr podle mapy

- **Dřív** šel směr nejkratší cestou po kouli. Z Prahy do Los Angeles vyšel na severozápad, i když Los Angeles leží jižněji, a hra si
  odporovala s vlastní nápovědou „Ležím jižněji než Praha.“.
- **Teď** je to úhel spojnice na Mercatorově mapě (`hadej-kde-mapa.js`), jak ji hráč vidí. Místo severněji má vždy směr se severní složkou,
  místo východněji s východní. Stejný směr má karta tipu, střelka, štítky, nápověda od Prahy, vyhodnocení toho, co hráč už ví
  (`hadej-kde-oblast.js`), i Mapa tipů.
- **Datová hranice:** přes okraj mapy jde směr, jen když by cesta po mapě měla víc než 210 stupňů délky (přes okraj tedy méně než 150).
  Z Tokia na Havaj na východ, protože na západ by to bylo přes Asii, Evropu a Ameriku. Mezi 150 a 180 stupni jsou obě cesty
  podobně dlouhé, tam zůstává mapa tak, jak visí na zdi (z Prahy na Samou na západ). Stejnou mez má nápověda „východněji než Praha“.
- **První dva tipy** dostanou směr zpětně, jakmile padne třetí špatný. Do té doby se směr neukazuje.
- `tests/hadej-kde-mapa.test.js` ověřuje na všech hledaných místech, že si nápovědy a tipy neodporují.

### Opravené údaje

Fakta mají oporu aspoň ve dvou zdrojích (Wikidata, česká a anglická Wikipedie). Co se rozcházelo, hra neříká.

| Údaj | Oprava |
|---|---|
| kontinent | Sulawesi, Borobudur, Lombok a další místa v Indonésii, Sinaj, klášter svaté Kateřiny a Panenská věž v Asii, Velikonoční ostrov v Austrálii a Oceánii, Melilla v Africe |
| rozloha | malé ostrovy v hektarech, chybné hodnoty opravené (Bosna, Seram, Jakušima, Syros), sporné vynechané |
| druh | 131 míst, hlavně stavby (Koloseum amfiteátr, Šikmá věž zvonice, Socha Svobody socha, Buckinghamský palác palác) |
| rok | nejisté roky jen jako století, u moderních staveb rok dokončení (Burdž Chalífa 2010, Hooverova přehrada 1936), u Tří soutěsek bez roku |
| nejbližší město | stavba, která ve městě stojí, řekne „Stojím ve městě“ |

Opravy jsou u 775 míst v poli `opravy`: `ct` kontinent, `ty` druh, `y` rok, `ys` století, `a` rozloha, `st` státy u hranice, `co` stát,
`in` celek, `ob` oblasti, `null` znamená údaj pryč.

### Nápovědy, které nic nepřidaly

- **Kontinent** se neukáže, když plyne ze vzdálenosti od Prahy (do 1 300 km jistě Evropa). Do 80 km od Prahy hra nedává ani stát.
- **Pásmo mezi obratníkem a polárním kruhem** není na začátku, nejdřív ve druhém stupni a nikdy spolu s rovnoběžkami.
- **Sousedství s Českem** je pryč.
- **První písmeno** se u jmen začínajících druhem (Kostel, Vila, Hora) nahradí prvním písmenem dalšího slova.
- **První písmeno státu** se do 300 km od Prahy nedává.

| V plánu 60 hádanek dne od 26. 12. 2026 | Dřív | Teď |
|---|---|---|
| kontinent nic nezúžil | 31 | 15 |
| mírné pásmo (z toho na začátku) | 38 (13) | 9 (0) |
| sousedství s Českem | 5 | 0 |
| první písmeno plynoucí z druhu | 6 | 0 |
| směr od Prahy proti straně od Prahy | 6 | 0 |

### Místa na hranici

Mont Blanc, Everest, Niagara, Sněžka a dalších 55 míst mají seznam států. Tip na kterýkoli z nich řekne „Ležím na hranici tohoto státu.“,
nápověda jmenuje všechny („Ležím na hranici států Nepál a Čína.“), pohlednice má všechny státy a jejich vlajky v razítku. U sporných
území (Jeruzalém, Krym, Kosovo) zůstal údaj, jaký byl.

### Mapa tipů (`hadej-kde-vysledek-ui.js`)

Od 30. 12. 2026 jsou na výsledku dvě tlačítka vedle sebe, **Mapa tipů** a **Nápovědy**. Seznam nápověd dřív vyplňoval zbylé místo, na telefonu z něj
zůstal úzký proužek, který se posouval sám. Teď se celý otevře v okně (`hadej-kde-napovedy`). Hádej, co jsem má stejně tlačítko **Zápis hádanky**
(`hadej-co-zapis`). Řádek tipů je na výsledku jen tehdy, když hra nemá mapu.

- Tlačítko **Mapa tipů** ve výsledku vedle štítků tipů otevře okno. Na výsledku samotném by se mapa na 360×640 nevešla. Je u výhry
  i prohry, u hádanky dne, v archivu, ve volné hře i u her uložených dřív. Bez špatného tipu tlačítko není.
- **Podklad** je svět z otázky Ukaž na mapě (`data/mapa.json`), nic se nestahuje odjinud. Tipy mají čísla v pořadí, jak padly, hledané
  místo má zelený špendlík s hvězdou. Do osmi tipů vede od každého čárka k místu.
- **Výřez** se přizpůsobí tipům. Přes datovou hranici mapa pokračuje druhým okrajem. Čísla blízko sebe se rozestoupí a čárka ukáže, kam patří.
- **Tipy pár kilometrů od sebe** (výřez pod 1,2 stupně) se kreslí na čistém podkladu s kruhy vzdálenosti. Pobřeží a hranice z mapy světa
  jsou na takové přiblížení moc hrubé a ležely by o kilometry vedle.
- **Směr čárky je stejný jako šipka** na štítku. U hádanek do 25. 12. 2026 vychází šipka na štítku z cesty po kouli, proto ji okno mapy neopakuje.

### Sdílení

- Tlačítko se značkou sdílení je jen u dnešní hádanky dne, ne ve volné hře ani v archivu. Text jde přes `ShareCard.shareText` jako
  u Řetězovky a Tajemné otázky, bez systémového sdílení se zkopíruje do schránky.
- Příklad: „Mudrlant · Hádej, kde jsem 3. 1. 2027 · 5 tipů · do 2 000 km ←, do 2 000 km ←, do 2 000 km ↑, přes 5 000 km ←, ✅ · odkaz“.
- **Proč jen pásma:** ze vzdáleností na kilometry jde místo dopočítat i bez jmen tipů (na polovinu zkoušených her sedělo jediné místo).
  I zaokrouhlení na dvě číslice někdy ukázalo jediné. Pásma do 500, do 2 000, do 5 000 a přes 5 000 km nechala v simulaci 60 dní vždy aspoň
  90 z 1 476 známých míst. Řada má nejvýš osm tipů, pak „a 4 další“.
- Kdo zná jména tipů, zúží si místo stejně, jako kdyby je napsal do hry. Text proto jména neobsahuje.

### Simulace před a po (60 hádanek dne od 26. 12. 2026)

| Hráč | Medián tipů | Do 3 tipů | Úsudek podle mapy vyloučil správné místo |
|---|---|---|---|
| začátečník | 6 → 6 | 20 → 22 % | 9 → 5 % |
| zkušený | 4 → 4 | 44 → 47 % | 4 → 2 % |
| tipuje jen státy | 7 → 7 | 10 → 9 % | 8 → 3 % |

Obtížnost zůstala, ubylo her pokažených chybou hry. Ze 907 jmen, která by hráč mohl napsat, hra rovnou uzná 722 (dřív 640) a nezná 70
(dřív 134). Zbylá neznámá jsou řeky, pohoří, moře a území, ta mezi místa nepatří a tip nestojí.

### Data a sestavení

- Zdroj je ručně ověřený seznam `scripts/lib/hadej-kde-v4-data.json` (jeden řádek na místo, dá se upravovat ručně), do dat hry ho
  přidá `node scripts/build-hadej-kde-v4.mjs`. Volá ho i celé sestavení (`scripts/lib/hadej-kde-data.mjs`).
- `data/hadej-kde.json` má 971 kB místo 740 kB (po kompresi asi 310 kB místo 231 kB).

### Testy

`tests/hadej-kde-jmena.test.js`, `tests/hadej-kde-mapa.test.js`, `tests/hadej-kde-opravy.test.js`, `tests/hadej-kde-revize.test.js`,
`tests/hadej-kde-vysledek.test.js` a v prohlížeči `tests/e2e-hadej.test.js`.
