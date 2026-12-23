## 93. Blahovičníkový háj pro varana a ježuru a vzor Pastelková (22. 12. 2026, schéma 98)

Navazuje na oddíl 89 (tři noví tvorové). U Australského potoka bydleli tři tvorové (ptakopysk, varan krajkový a ježura), v jednom domově ale
žije vždy jen jeden mladý tvor, takže by na sebe čekali. Rozhodnutí uživatele 22. 12. 2026: varan a ježura dostanou společný nový domov,
ptakopysk zůstává u potoka, užovka na Kamenné zídce. Super vzácná ježura dostala vlastní vzor **Pastelková**. Obrázky, prompty a cena jsou
v `docs/obrazky/100-blahovicnikovy-haj.md`.

### Domov

- **Blahovičníkový háj** (`haj`, krátce Háj): „Suchý australský háj s vysokými blahovičníky, pruhy loupané kůry a termitištěm z červené hlíny.“
  Pelíšek je kruh holé hlíny s věncem suchého eukalyptového listí, za ním velké termitiště.
- **Oblíbená péče** Prozkoumat termitiště (ikona krumpáče, jednou denně 2 peříčka): „Ježura v termitišti chytá termity dlouhým lepkavým jazykem.
  Samice varana do něj klade vejce, protože uvnitř je stálé teplo.“ Potok má zpátky větu jen pro ptakopyska: Zalovit v potoce.
- **Obrazovka** (`nest-domovy-ui.js`): paprsky, prach a pyl ve dne, mlha za soumraku, měsíční svit, třpyt a světlušky v noci. Usazení `BED_PX`
  100 px, přední okraj z listí kryje dospělému drápy. Místa ozdob jako jinde (vlevo, vpravo a dvě na zemi).
- **Stavba, Tržnice a zima** se domovů netýkají: domov se nestaví ani nekupuje, hráč ho dostane, když se mu vylíhne první varan nebo ježura, a vločky
  má scéna společné pro všechna místa.
- **Nepořádek** (oddíl 90): `MESS_PLACE.haj` (karta Uklidit háj, koště, „Pelíšek pod blahovičníky je čistý a voní eukalyptem.“) a pás místa
  (list a tobolka blahovičníku, proužek kůry, hrudka termitiště). Ježura má vlastní skupinu `jezura` (vypadlé ostny, chomáček srsti, hromádka
  hlíny) místo společné s ptakopyskem, protože krunýře raků do suchého háje nepatří. Varan zůstává ve skupině `plaz`.

### Stěhování

`Domovy.MOVED` má navíc `varan: 'potok'` a `jezura: 'potok'`, pravidla jsou stejná jako u Starého kmene (oddíl 72). Kdo už varana nebo ježuru
u potoka má (mládě i dospělý), tomu se při otevření Hnízda přestěhují do háje, jakmile je volný. Napřed mláďata, pak dospělí. Vejce je v Tajemném hnízdě (oddíl 72).
Mění se jen místo, růst, jméno, karty ani předměty ne. Výzdoba potoka se do háje zkopíruje. Potok se dál ukazuje jen tomu, kdo má nebo měl
ptakopyska.

### Vzor Pastelková

Bodliny jsou ořezané pastelky, každá jiná než sousední, srst zůstává hnědá. Vzor padá jako u ostatních super vzácných tvorů spolu s třpytivou
barvou (`COLORS.pastelkova` v `nest.js`, `tier: 'vzor'`, `only: ['jezura']`), šance se tím nemění. Má ho dospělá ježura se všemi výrazy,
mladší fáze mají své běžné barvy. Album ho ukazuje jako další barvu ježury, má jich teď 15 jako ostatní super vzácní.

### Server (schéma 98)

`supabase/aktualizace-97-na-98.sql` mění jen tři funkce a číslo verze: `nest_admin_catalog()` (barva `pastelkova` u ježury, aby ji znala Burza
a šla dát jako dárek), `nest_domov_of()` (varan a ježura v háji) a `nest_domov_ids()` (háj na konci). Tabulky ani data hráčů se nemění.
Ověřeno: schéma 97 a aktualizace dává totéž co celé `schema.sql`. Než se aktualizace spustí, nejdou tvorové v háji nabídnout v Burze.

Testy: `tests/nest-domovy.test.js`, `tests/nest-neporadek.test.js`, `tests/nest.test.js`, `tests/hnizdo-art.test.js`,
`tests/sql-nest-domovy.test.js` a `tests/sql-nest-mudrlant.test.js`.
