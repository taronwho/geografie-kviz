## 103. Kontrola Hnízda: čas, odměny a dvě zařízení (24. 12. 2026)

Po chybě s vychladlými vejci (oddíl [102](102-zchladla-vejce.md)) prošla kontrola celé Hnízdo: dny a péči, odměny a jejich sčítání, sloučení
zařízení s účtem a hry přes půlnoc. Tady je, co se našlo a opravilo. Databáze se kvůli tomu nemění.

| Chyba | Co hráč viděl | Oprava |
|---|---|---|
| Hnízdo se k novému dni usadilo dřív, než přišel stav z účtu | telefon, který pár dní ležel, založil nemoci, uklidil vejce do skladu nebo nechal tvora odletět, i když se o něj hráč na druhém zařízení staral | první usazení dne počká na synchronizaci, nejvýš 6 s (`nest-usazeni.js`). Bez účtu a bez sítě hned |
| Samočinná změna měla čas zařízení a vyhrála nad hráčem | vejce od páru, vložené a zahřáté na telefonu, se vrátilo do skladu | samočinná změna zvedne čas jen o 1, takže cokoli, co udělal hráč, má přednost |
| Nemoc ze starého zařízení přežila sloučení | nemocný tvor, i když měl péči každý den | nemoc, kterou vyvrací péče na druhém zařízení, při sloučení neplatí |
| Oprava z oddílu 102 vracela i vejce, které se na druhém zařízení vylíhlo nebo leží v hnízdě | vejce zmizelo z hnízda do skladu | vrací se jen vejce, které jinde není |
| Sloučení počítalo domovy podle dne nejnovějšího vejce, ne podle dneška | tvor se po synchronizaci mohl přestěhovat | sloučení dostane dnešní den |
| Klíče jednorázových odměn se po 150 dnech sečetly a smazaly | koupený tvor přišel podruhé, prodej na Burze se vyplatil znovu | jednorázové klíče se nesčítají nikdy (`nest-odmeny.js`) |
| Hranice sečtení se brala z nejnovější odměny | po hře s posunutým datem přestaly chodit odměny | hranice se počítá podle dneška, hranice v budoucnosti se sníží na zítřek |
| Postup účtu časem přerostl limit serveru (400 000 znaků) a hra napsala, že účet není dostupný | změny se přestaly ukládat a hráč nevěděl proč | denní odměny se sčítají už po 60 dnech (s velkým počtem hnízd po 30), „příliš velký“ postup má vlastní hlášku |
| Hlídání zrušené v den začátku se smazalo | po synchronizaci s druhým zařízením hlídání zase běželo a babička ze zásoby zmizela | zruší se zápisem s koncem den před začátkem. Nepočítá se, péče zůstane, babička se vrátí a znovu jde zapnout zítra |
| Mládě od babičky, z výměny a z Burzy mělo poslední úklid ze dne, kdy bylo naposledy doma | parazité v den příchodu, když tvor čekal 20 a víc dní | úklid se stejně jako péče počítá od včerejška. Nemoc, kterou už měl, zůstane |
| Den vložení vejce ze skladu byl včerejšek | vejce zchladlo už 13. den | `vl` je dnešek, na zahřátí je celých 14 dní |
| Hnízdo otevřené přes půlnoc zůstalo na včerejším dni | nový den se ukázal až po odchodu a novém otevření | po půlnoci a po návratu do aplikace se samo překreslí, ne pod otevřeným oknem |
| Hra dne dohraná po půlnoci brala dnešní odměnu | za dnešní hru už odměna do Hnízda nepřišla | každá hra dne předá svůj den. Včerejší odměna přijde za včerejšek, dnešní zůstane. Hry z archivu dál nic nedávají |
| Předané vejce se vrátilo ze zařízení, které ho mezitím dalo do hnízda | vejce zpátky a peříčka k tomu | předání je konečné vždy, i když se hráč na druhém zařízení o vejce staral ještě další dny (`FINAL_ENDS` v `nest-presuny.js`, oddíl [104](104-kontrola-vymen.md)) |
| Tvor z dárku, výměny, Burzy nebo ze stažené nabídky měl na každém zařízení čas svého příchodu | na telefonu ho hráč dal do hnízda, druhé zařízení si ho převzalo později a tvor byl po synchronizaci zpátky v lese, vejce ve skladu | příchod a návrat je samočinná změna (`landAt` v `nest-vymeny.js`), přednost má, kam ho dal hráč |
| Přesun ptáka na jinou větev dal ostatním čas 0 | po synchronizaci se ptáci v lese přeskládali a páry se rozešly | zapamatovaná větev má čas o 1 vyšší než dřív |
| Karta stažená z Burzy a týž den znovu vystavená | karta byla ve sbírce i na Burze, po prodeji zůstala | při stejném dni má přednost záznam, který není stažený. Návrat ze staré nabídky novější záznam nepřepíše |
| Po srovnání hodin, které šly napřed, prohrávaly nové změny se starými | tvor se vracel tam, odkud ho hráč přesunul, staré jméno i pořadí v albu | čas změny je vždy aspoň o 1 vyšší než předchozí (`bump` v `nest.js`) |
| Přes 200 balíčků karet se zahodil i záznam o balíčku za mistrovství tématu | balíček přišel podruhé, už rozdaný a bez možnosti ho otevřít | záznam zůstává, zahazují se nejstarší otevřené |

### Pravidla pro další úpravy

- **Nový klíč odměny:** když se odměna může opakovat každý den, má v klíči den (`<den>|<co>`). Bez dne je jednorázová, zůstává
  uložená navždy a nesmí jich přibývat bez omezení. Výjimka je prodej v Tržnici (`trhp|`), jehož klíč má čas.
- **Čas změny** (`at`, `peAt`, `nameAt`, `ptAt`, `gdAt`, `dzAt`, `wa` a `t` u alb) se zapisuje jen přes `bump(předchozí, now)`. Změna, kterou
  hra udělá sama, volá `bump(předchozí)` bez času. Jediná výjimka je `keepPerch` v `nest-par.js` (oddíl [105](105-okna-po-navratu.md)).
- **Nová událost při usazení:** důležitá patří do `KINDS`, `live` a `rows` v `nest-udalosti-ui.js`, drobná do `newsOf` v `nest-pece-ui.js`.
  Jinak se neukáže.
- **Odměna ze hry dne** dostane den hry (`nestGame(hra, { day })`), ne den, kdy hra skončila.
- **Každý nový den v tvorovi** má test se sloučením v obou směrech (oddíl 102).

### Známé, zatím bez opravy

- Výzvy dohrané ve stejný den na dvou zařízeních bez synchronizace mezi nimi se nesčítají, platí zařízení, kde jich bylo víc (3 peříčka
  za výzvu). Klíč s označením zařízení by zase pustil víc výzev, než je denní strop.
- Totéž vejce koupené v Tržnici na dvou zařízeních bez synchronizace se zaplatí dvakrát.
- Náhradní vejce, které přišlo za odlétlého tvora, zůstane, i když se tvor po sloučení vrátí.

Testy: `tests/nest-kontrola.test.js` (každý bez opravy padá), `tests/e2e-nest-usazeni.test.js` a „postup přes limit serveru“
v `tests/e2e-bonus-sync.test.js`.
