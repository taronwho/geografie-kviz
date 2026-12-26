## 124. Tajemná otázka: známé věci a revize nápověd (26. 12. 2026, platí od 28. 12.)

Přání hráče 26. 12. 2026: „Taky to bude chtít udělat revizi hry .. ale tady to nemůže být až moc lehký samozřejmě... Ale to co se hledá by
docela známé mělo být.“ Vše platí od `ZNAME_FROM` (28. 12. 2026), dny do 27. 12. a uložené otázky se nemění.

- **Hledá se jen známá věc** z ručně vybraného seznamu: 3 659 položek v 16 okruzích (nejvíc Film 412 a Biologie 387, nejméně Vlajky 66).
  Měřítko: jméno zná většina dospělých v Česku a něco jim řekne. Seznam se upravuje podle názvů v `scripts/build-mystery-zname.js`, ten
  hlásí chybějící a nejednoznačné názvy, málo faktů i stejnou věc ve dvou okruzích a zapíše `mystery-zname.js` (`--kontrola` jen ověří).
- **Výběr** (`znameCandidates` v `mystery.js`): podmínky počtu faktů a pravidlo bez opakování zůstaly. Bez modulu nebo s méně než 25 věcmi
  v okruhu platí dosavadní pravidlo. Dřív vynechané části Mytologie (náboženství, světci, záhady) jsou v seznamu schválně.
- **Okruhy**: nový řádek `TOPIC_PLANS` podle velikosti seznamu, každý okruh v průměru jednou za 9 až 36 dní. Film a Vlajky jsou srovnané.
- **Aspoň šest let bez opakování** (přání hráče 26. 12. 2026, hlídá test): simulace 12 let dala nejbližší návrat stejné věci po 10 letech, jen
  u Vlajek (66 věcí, váha 105) po 6,3 roku.
- **Druh v první nápovědě** (`KINDS` ve skriptu, `kindOf`): večerníček místo animovaného seriálu, stavba místo obchodního domu u Paláce
  Lucerna, prezident bez země, sportovkyně místo jména sportu, které věc rovnou prozradilo. Jinde platí druh z dat.
- **První tři nápovědy jsou obecné**: související jméno, text, písmena odpovědi a fakta, která věc skoro pojmenují (`NAMING_LABELS`:
  Architekti, Zakladatel, Využití, Kdy se slaví), jdou až za slabší nápovědy (`generalFirst`). Fakt s letopočtem je vždy až po době.
- **Nic dvakrát** (`factReview`): vypadne údaj, který už řeklo ano/ne, vzdálenost od Prahy nebo časová osa (Ohrožení: málo dotčený po „Je to
  ohrožený druh? Ne“, Narození a Úmrtí vedle osy) a věta, která jen opakuje druh (Státní symbol u vlajky).
- **Nic zavádějícího ani prázdného**: neúplné hodnoty, „chybí údaje“, délka 0,1 km, otázka na 100 a víc let u filmů, her a programů. Hmotnost,
  délka a výška divokých zvířat se neukazují, protože data míchají mláďata a dospělé (jaguár 800 g).
- **Nic neprozradí jméno**: fakt nebo indicie se slovem, které začíná stejně jako odpověď, se vynechá (zakladatel u Buddhismu).
- Testy: `tests/mystery-zname.test.js` (zamrzlý výběr 1. – 27. 12., šest let bez opakování, vzorek nápověd ze všech okruhů), upravené
  `tests/mystery-plan.test.js` a `tests/mystery-opakovani.test.js`.
