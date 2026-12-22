## 94. Atlas vajec: sbírka vajec v kožených deskách jako alba karet, i se super vzácnými vejci (22. 12. 2026)

**Stav: hotovo 22. 12. 2026, bez změny schématu.** Přání uživatele: „Atlas vajec musí vypadat stejně hezký jako alba karet... A klidně tam
můžou být i super vzácná vejce“. Okno je v modulu `nest-atlas-ui.js`, logika `Nest.eggAtlas` v `nest-realvejce.js`, vzhled `.hn-at-*` ve
`src/input.css`, obrázky `docs/obrazky/102-atlas-vajec.md`, testy `tests/nest-atlas.test.js` a `tests/e2e-nest-atlas.test.js`.

### Kniha

- **Společné s alby karet** (`nest-binder.js`): velikost okna, medové desky s prošitím a mosaznými rohy, kroužky, kartonový list, otočení
  listu, záložky, mosazné knoflíky a titulní list s erbem. Kvůli tomu se z pořadače vyčlenily funkce `placeRings` a `turnPage`, album
  karet se chová stejně jako dřív.
- **Vlastní nápad:** přírodovědná sbírka. Místo kapes jsou v listu hluboká okénka vystlaná podle vzácnosti (běžná mech, vzácná hnízdo
  z trávy, super vzácná švestkový samet) a pod vejcem je štítek psaný rukou (písmo Caveat, ve `@font-face` jako `Atlas Ruka`).
- **Jedna souvislá kniha:** titulní list, pak běžná, vzácná a super vzácná vejce. Záložky jsou rozdělovníky, listuje se šipkami, tažením
  a klávesami. Na listu je 6 okének (2 × 3), na širokém okně 3 × 2, na telefonu na šířku jedna řada.
- **Velikost podle skutečnosti:** objevené vejce je v okénku tak velké, jak odpovídá jeho délce v centimetrech, stlačeně (kolibří vejce má
  62 % největšího, `sizeOf`). U neobjeveného se velikost bere jen z obrázku, aby podle ní nešel druh odhadnout.
- **Přírodní vejce bez kresleného obrysu:** skořápku vyřízne maska scény zmenšená o 11 px (`TRIM`), vejce tak vypadá jako skutečné.

### Co je objevené

Nic nového se neukládá, objevení se počítá ze stavu, takže platí i zpětně pro starší hráče.

- **Běžné a vzácné:** druh se hráči vylíhl (stejně jako dřív, `Nest.albumKeys`).
- **Super vzácné:** hráč takové vejce má nebo měl (i darované, prodané a ve vzpomínkách), nebo se mu vylíhl jeho tvor. Tvor vylíhnutý
  z jiného vejce (překvapení, starší vejce) objeví hlavní vejce svého druhu, tedy nesváteční, má-li takové.
- **Pořadí super vzácných:** celoroční, sváteční, legendární. Legendární má zlatý rám.
- Seznamy se berou vždy z `REAL_EGGS` a `EGG_SHAPES`: nový druh nebo vejce se v atlasu objeví samo.

### Neobjevené vejce

Tmavý otisk ve výstelce ve tvaru vejce s otazníkem a krátká nápověda na štítku („Bílé, skoro kulaté“). Jméno druhu ani vejce se nikde nepíše,
ani v `aria-label`. U přírodních vajec se ukazuje jen barva a tvar (`shortHint`), protože celý popis může prozradit skupinu („protáhlejší než
u jiných sov“). U super vzácných je v detailu celý `hint` z `EGG_SHAPES` a u svátečních i to, kdy se objevují.

### Velké vejce

Klepnutí otočí list na velké vejce: vlevo pravítko v centimetrech podle délky vejce, vpravo dole dospělý tvor, nahoře den objevení. Pod
obrázkem je jméno, latinsky, vzhled a řádky Velikost, Snůška a Sezení a zajímavost skupiny. U super vzácného jméno vejce, popis, kdo se
z něj líhne a jeho zajímavost (`SPECIES.fact`). Super vzácné vejce, které se ještě nevylíhlo, jméno tvora neprozradí. Šipky listují po
vejcích, klepnutí na vejce ho zakolébá.

**Zpět** (i systémové, `nest-zpet-ui.js`): z velkého vejce na stránku s tím vejcem, ze stránky do alba karet, pak Víc. Atlas si do konce
relace pamatuje naposledy otevřenou stránku.

### Pro radost

Celá objevená strana dostane zlatou pečeť s jiskrami a po skořápkách přejede lesk. Při omezeném pohybu je vše v klidu a list se jen prolne.

### Volání z kódu

`openAtlas(what)`: bez hodnoty naposledy otevřená stránka, `bezne`, `vzacne` a `super` první list oddílu, druh (`sycek`) nebo tvar (`ohnive`)
rovnou velké vejce. Háčky pro testy: `[data-atlas]`, `[data-atlas-tab]`, `[data-atlas-egg]`, `[data-atlas-got]`, `[data-atlas-detail]`,
`[data-atlas-grid]`, `[data-atlas-albums]`, `[data-atlas-rock]` a společné `[data-binder-prev]`, `[data-binder-next]`, `[data-binder-page-no]`.
