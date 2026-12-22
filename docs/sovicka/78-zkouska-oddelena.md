## 78. Zkouška ve vývojářském režimu oddělená od účtu a obnova Hnízda v účtu (21. 12. 2026)

**Co se stalo.** Hráč s vývojářským režimem měl v účtu po několik dní tvory, dárky, stavby, balíčky a poznané položky ze zkoušky.
Synchronizace s účtem (`syncBonus`, `syncProgress`, `syncRewards`, `syncPrestige` v `app.js`) kontrolovala zkoušku (`devActive()`)
jen na začátku. Když zkouška začala během čekání na odpověď účtu (nástroj Vývojář v Hnízdě volá `devBegin()`, ten přepne zařízení
na zkušební stav), synchronizace pak sloučila do účtu už zkušební stav. Hnízdo se v účtu slučuje sjednocením (nic se neztratí),
takže se zkušební tvorové a dárky už nedali odebrat a pustík Zděněk se ve zkoušce přestěhoval z dubu do lesa a v účtu vyhrál
novější přesun. Záloha zkoušky v zařízení se mezitím ztratila, a tak zkouška nešla vypnout.

**Oprava v aplikaci.**
- Každá synchronizace s účtem ověří `devActive()` znovu po každém čekání na účet (po načtení i těsně před zápisem). Ve zkoušce
  se do účtu nezapíše nic a z účtu se nic nezapíše do zařízení.
- `Nest.forAccount` vynechá všechno ze zkoušky: tvory `dev-*`, dárky s klíčem `dev|…` nebo `…|dev-…`, stavby postavené dárkem
  ze zkoušky (`dev|stavba|…`) a parťáka nebo dárce, který je tvor ze zkoušky. Zkoušce samotné (`parse`) zůstane všechno.
- Poznané položky ze zkoušky (`dev0`, `dev1`… z nástroje Vše) `bonus-sync.js` do účtu nepustí, z účtu je odstraní a odstraní je
  i ze zařízení mimo zkoušku (zbytky po ztracené záloze zkoušky).
- **Obnova Hnízda v účtu (`rs`).** Hnízdo v účtu může nést čas obnovy `rs`. Při sloučení dvou Hnízd s různým `rs` vyhraje celé to
  s novějším `rs` (bez sjednocení), stejné `rs` se slučuje jako dřív. Tak jde Hnízdo v účtu vrátit do čistého stavu a zařízení
  se starým Hnízdem ho převezme, místo aby zkoušku přimíchalo zpátky. `parse` značku zachová, nová verze ji vždy pošle.

**Obnova účtu (spuštěná 22. 12. 2026 ráno, se souhlasem hráče, revize 830 na 831).** Hnízdo v účtu se přepsalo vyčištěnou verzí se značkou `rs`: pryč tvorové
a vejce ze zkoušky (i vejce z balíčků Mistr oboru), dárky ze zkoušky, balíčky a karty Mistr oboru, všechny stavby (hráč měl
jen dub a krmítko), parťák ze zkoušky, druhy a barvy v albu, které zbylí tvorové nemají, styly karet v albu bez karty a 320
vymyšlených poznaných položek v každém tématu. Zůstali pustík Zděněk (zpátky v dubu), hýl Pan Jahoda v krmítku, pták Noh
v lese, dva dárky od Mudrlanta a vejce ze Zlaté truhly ve skladu. Záloha řádku před obnovou je v databázi v tabulce
`zaloha.bonus_progress_20261221` (schéma `zaloha` není přes API dostupné, data hráče do veřejného repozitáře nepatří).

**Zděněk zpátky dospívající (22. 12. 2026 dopoledne, na přání hráče, revize 834 na 835).** Zkouška ho udělala dospělým a obnova
to nechala (sloučení drží nejdřívější den dospělosti). V účtu má teď růst 49 (začátek fáze dospívající, `gn`, `adult` prázdné,
`ps` 4), šedá barva a karta zůstaly a dospělý pustík (šedý i původní) zmizel z alba, přibude zase v dospělosti. Hnízdo dostalo
novější značku `rs`, aby ho zařízení převzalo celé a nesloučilo zpátky dospělost. Ostatní tvorové a zbytek dat jsou beze změny
(ověřeno porovnáním se zálohou `zaloha.bonus_progress_20261222_zdenek`).

Starší verze aplikace značku `rs` nezná a sloučila by do účtu zkoušku znovu. Proto u tohoto účtu dočasně běží v databázi
spoušť `docasna_ochrana_hnizda` (není ve `schema.sql`): zápis Hnízda bez novější značky se přeskočí, aplikace to vezme jako souběh
a po třech pokusech přestane. Jakmile zařízení hráče převezme obnovu novou verzí, spoušť se odstraní
(`drop trigger docasna_ochrana_hnizda on public.bonus_progress; drop function public.docasna_ochrana_hnizda();`).

**Zkouška dál funguje.** Novou zkoušku spustí kterýkoli nástroj Vývojář v Hnízdě nebo přepínače ve vývojářském režimu. Zkouška si
uloží zálohu skutečného stavu a do účtu se z ní nic nedostane.

Testy: `tests/nest-zkouska.test.js` (vynechání zkoušky z účtu, sloučení přes `bonus-sync.js`, poznané položky, obnova `rs`
oběma směry a ověření `devActive()` po čekání v `app.js`).
