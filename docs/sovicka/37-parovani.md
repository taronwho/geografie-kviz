## 37. Páry v Sovím lese, adopce, rodokmen a návštěvy rodičů (7. 12. 2026)

Dospělí tvorové stejného druhu, kteří sedí v Sovím lese na sousedních větvích a mají dost Pouta, spolu tvoří pár. Pár samečka a
samičky jednou za čas snese vejce, stejnopohlavní pár (jako tučňáci Roy a Silo) vejce adoptuje. Vejce i mládě má rodokmen (původ a
rodiče) a rodič se občas přiletí podívat do hnízda. Logika `nest-par.js` (část `nest.js`, `create(ctx)`), okna `nest-par-ui.js`
(část `nest-ui.js`). Testy `tests/nest-par.test.js` a `tests/e2e-nest-par.test.js`. Nové obrázky nejsou: rodiče, srdíčka i hosté
se kreslí existujícími obrázky a ikonami.

### Pohlaví
- **Pevné a neukládané** (`Nest.sexOf`): ♂ nebo ♀ podle hashe sériového čísla tvora (`c.no`, vzniká z id při vylíhnutí a cestuje s
  tvorem i při daru), takže se nikdy nezmění a nic se nemigruje. Rozdělení je asi půl na půl. Vejce pohlaví nemá.
- **Pevně podle obrázku** (`FIXED_SEX`): slepice je vždy samička, hýl (kreslený jako sameček) vždy sameček. Takové druhy pár
  opačného pohlaví netvoří (jen vzácný stejnopohlavní).
- **Kde je vidět**: v titulku profilu za jménem („Pírko ♂ · Kalous“, `[data-profile-sex]`, popisek „sameček“ / „samička“), na
  kartičce sovy v Sovím lese a v okně Rodokmen u tvora i rodičů.
- **Rod textů o tvorovi = jeho pohlaví** (`Nest.isMasc`, hlášení 10. 12. 2026): zájmena (ho/ji, o něj/o ni, mu/jí), příčestí
  (dostal/dostala, naučil se/naučila se, by nosil/nosila), přídavná jména (dospělý/dospělá, nemocný/nemocná), povaha (Zvídavý/Zvídavá),
  fáze dospělosti („Dospělý za 21 dní“), karty (`fem` v `Nest.cardData`) i upozornění z Hnízda. `isMasc` a `sexOf` počítá jedna
  funkce `Nest.creatureSex` (v `nest.js`), takže pro tentýž tvor nikdy nedají různý výsledek (`tests/nest-rody.test.js`). Vejce a
  cizí tvor bez sériového čísla (nabídka od Mudrlanta) pohlaví ještě nemají: texty jako dřív podle rodu druhu a profil z Burzy ♂/♀
  neukáže. Rod druhu (`Nest.nounMasc`, `SPECIES[…].g`) zůstává jen tam, kde se slovo shoduje s názvem druhu: „dospělá sova“, „Je
  z něj dospělá sova!“, „V hnízdě bydlí dospělý dráček“, „Sovička je spokojená“, varování „sovička je velmi slabá“, „Mladá sova“.
  Věty, kde je podmětem název druhu sovy (rod názvů sov v datech není), se píšou bez shody: „Puštík obecný se jmenuje Zděněk.“

### Pár
- **Podmínky** (`Nest.pairs`, `Nest.pairOf`): oba tvorové jsou dospělí, sedí v Sovím lese na dvojici sousedních větví (1 a 2, 3 a 4,
  5 a 6 na každé stránce lesa; větve `2k` a `2k + 1`), jsou stejného druhu a oba mají **Pouto aspoň 3** (`PAIR_POUTO`, ze 1–5
  pírek; běžný dospělý má kolem 3, mazlivý víc). Super vzácní tvorové pár netvoří (`pairSp`): zůstávají vzácní a líhnou se jen ze
  svých vajec. Kříženci nejsou (potřebovali by nové obrázky).
- **Stejnopohlavní pár**: dva sousedé stejného pohlaví tvoří pár jen se šancí **5,3 %** (`PAIR_SAME`, pevně pro dvojici podle
  semínka), takže mezi všemi páry je asi 5 % stejnopohlavních (test na 3000 dvojicích).
- **Vznik a rozpad**: `settlePairs` (volá ho `settle` po schopnostech, před kartami) zapíše oběma `c.pr = { i: partner, d: den
  vzniku }`. Když jeden odletí z větve, odejde z lesa nebo klesne pod podmínky, pár zanikne a `pr` se smaže. Přesazení zpět na
  sousední větve založí pár znovu s novým dnem.
  Od 24. 12. 2026 si oba při vzniku páru zapamatují svou větev (`pe`, `keepPerch`), i když si ji hráč nevybral, takže pár nerozpadne
  odchod jiného tvora z lesa (oddíl [105](105-okna-po-navratu.md)).
- **V lese** je mezi párem červené srdíčko (`[data-pair-heart]`, jemně tepe, při omezeném pohybu stojí) a kartička sovy má u druhu
  ♂/♀ a srdíčko (`[data-forest-pair]`). V den vzniku páru les jednou ohlásí „Hvězda a Kulich jsou teď pár.“

### Vejce od páru a adopce
- **Námluvy**: první vejce nejdřív **5 až 9 dní** po vzniku páru (`PAIR_COURT` 5 + 0 až 4 dny podle dvojice, `PAIR_SPREAD`).
- **Jak často**: samička snese nejvýš **jedno vejce za 90 dní** (`EGG_EVERY`, asi 3 měsíce; den posledního vejce `c.vj` u samičky),
  i když mezitím změní partnera. Stejnopohlavní pár adoptuje nejvýš jedno vejce za 90 dní na pár (`vj` u obou).
- **Vejce** jde do skladu vajec, je stejného druhu jako rodiče (vzhled vejce podle vzácnosti druhu) a **ve skladu nevychladne**
  (`keepsWarm`, jako dárek nebo vejce z balíčku). Do hnízda ho hráč vloží, až bude chtít. Je-li sklad plný (`STORE_MAX`, 5 vajec),
  vejce počká, až se místo uvolní (přijde totéž vejce, 90 dní se počítá až od něj); Rodokmen to napíše („Vejce počká, až bude ve
  skladu vajec místo.“).
- **Bez zdvojení**: id vejce je pevné, `r-<hash(semínko|vejce|samička|den posledního vejce)>`, u adopce
  `a-<hash(semínko|adopce|dvojice|den poslední adopce)>`. Dvě zařízení tak po sloučení mají jedno vejce.
- **Barva mláděte** (`parColor`, volá ho `rollColor`): u vejce od páru se v **90 %** (`INHERIT`) zdědí barva jednoho z rodičů
  (náhodně kterého), jinak běžné losování. Třpytivá barva nebo vzor rodiče se předá jen ve **25 %** těchto případů
  (`INHERIT_SHINY`), takže třpytivé mládě po třpytivém rodiči je asi ve 22 % (jinak běžné losování). Barva, kterou druh nemá, se
  nedědí. Adoptované vejce barvu po adoptivních rodičích nedědí.
- **Novinka**: při otevření Hnízda se jednou ukáže okno „Vejce od páru z lesa“ („Hvězda a Kulich mají vejce. Vylíhne se z něj
  kalous.“) nebo „Adoptované vejce“ s krátkým příběhem: dva samci tučňáka uzdičkového Roy a Silo v zoo v Central Parku v New Yorku
  zahřívali kámen, ošetřovatel jim dal vejce od páru, který by obě vejce nezahřál, a vylíhlo se mládě Tango. Tlačítka Rodokmen a
  Rozumím. Ohlášení se zapíše do `rd.v = 1` (`Nest.pairNews`, `Nest.seeNews`).

### Rodokmen
- **Uložení** (`c.rd`, jen u vejce od páru a adopce): `{ z: 'par' | 'adopce', d: den, h: značka semínka, p: [{ i, n, s, c, x }] }`,
  tedy původ, den a rodiče s id, jménem, druhem, barevnou formou a pohlavím (zápis zůstane, i když rodič později odejde). Značka
  semínka (`seedMark`, 6 znaků) říká, u kterého hráče vejce vzniklo: id rodičů platí jen tam, po daru jde rodokmen jen číst.
- **Původ ostatních tvorů** (`Nest.originOf`) se odvodí z id vejce a příznaků: Dárek od Mudrlanta, Od jiného hráče: jméno, Z
  balíčku karet, První vejce od Mudrlanta, Náhradní vejce od Mudrlanta, Z Tržnice, Odměna z turnaje, Vzácné vejce za hru, Za sérii v
  Kvízu dne / v Dnešních otázkách, Šťastné / Sváteční vejce z Kvízu dne, Z truhly, Za Půlnoční výzvu, Z vývojářských nástrojů, jinak
  „Původ se nezapsal“.
- **Okno Rodokmen** (`Nest.pedigree`): v hlavičce profilu vedle tužky je kulaté tlačítko s ikonou rodokmenu (`[data-profile-pedigree]`;
  čtvrtá záložka by se na nízký displej nevešla). Okno ukáže tvora (obrázek, jméno, ♂/♀, druh, původ a den), **Rodiče** nebo
  **Adoptivní rodiče** (obrázek podle druhu a barvy, jméno, ♂/♀, druh a barva, kde rodič je: v Sovím lese, v hnízdě, v divočině, už
  tu není, u jiného hráče; případně jeho rodiče), **Mláďata** (náhledy všech vajec a tvorů s tímto rodičem) a **stav páru** („V páru
  s tvorem Kulich od 17. 11. Další vejce nejdřív 5. 3.“, nebo proč pár není: mládě, není v lese, málo Pouta, volná nebo jiná
  sousední větev; s krátkou nápovědou pravidel). Bez rodičů: „Rodiče nejsou známí. Zapisují se jen u vajec od páru ze Sovího
  lesa.“ Dole „Zpět do profilu“.
- **Profil**: vejce od páru má v profilu „Vejce od páru ze Sovího lesa“ / „Vejce adoptoval pár ze Sovího lesa“ a „Ve skladu vajec ·
  nevychladne“.

### Návštěvy rodičů
- **Kdy** (`Nest.visitOf`): mládě nebo vejce od páru v hnízdě (i v jiném hnízdě), ne při hlídání. Každý den se šancí **30 %**
  (`VISIT_CHANCE`, asi jednou za 3 dny) přiletí jeden z rodičů, který je ještě ve hře (v Sovím lese, v divočině nebo v jiném
  hnízdě; ne od jiného hráče a ne ze vzpomínek). Nejvýš jedna návštěva denně u každého mláděte.
- **Jak vypadá**: rodič sedí vlevo ve scéně hnízda (obrázek svého druhu, barvy a fáze, mrká a pohupuje se), s dárkem má nad hlavou
  krabičku. Klepnutí ho pozdraví (`Nest.greetVisit`): toast „Máma Hvězda přinesla dárek: 3 peříčka.“ nebo „Táta Kulich se
  přišel podívat a zase odletěl.“ a rodič odletí. Bez pozdravu odletí sám po **60 s** (`VISIT_STAY`) bez dárku.
- **Dárek** u **35 %** návštěv (`VISIT_GIFT`): v 70 % 2–4 peříčka, jinak jedna běžná věc (jako v denní odměně). Odměna má pevný
  klíč `navsteva|<id>|<den>`, takže se připíše jen jednou i na dvou zařízeních.

### Uložení, sloučení a server
- Nová nepovinná pole tvora (`cleanPar`, `mergePar`): `pr` (partner a den vzniku páru; sloučení vezme u stejného partnera dřívější
  den, jinak novější pár), `vj` (den posledního vejce či adopce, sloučení bere pozdější), `rd` (rodokmen; ohlášení `v` a vývojářská
  návštěva `dv` z kteréhokoli zařízení). Pohlaví se neukládá.
- **Server**: obsah tvora v dárcích, výměnách a na Burze (bloky 55 až 58 v `supabase/schema.sql`) se nevaliduje po klíčích, jen
  velikost (16384 B), a rodokmen má pod 300 B; blok 60 hlídá jen obsah od Mudrlanta. SQL se proto nemění. Darovaný tvor si nese
  `rd`, `pr` a `vj`: pár u nového hráče `settle` hned přepočítá, rodokmen jde číst, ale nové novinky ani návštěvy se u něj
  neukazují (jiná značka semínka).

### Vývojářský režim
Okno Rodokmen má ve vývojářském režimu řádek tlačítek (před akcí se založí záloha zkušebního stavu): **Najít partnera** (nový
dospělý stejného druhu a opačného pohlaví na vedlejší větvi, oběma Pouto 3), **Stejnopohlavní pár**, **Vejce hned** (námluvy i 90
dní za párem) a u mláděte s rodokmenem **Návštěva teď** (rodič přiletí dnes s dárkem). Okno Vývojář (`nest-dev-ui.js`) se nemění.
