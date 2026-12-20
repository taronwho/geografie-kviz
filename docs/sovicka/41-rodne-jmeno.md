## 41. Rodné jméno a zvykání na nové jméno (8. 12. 2026)

Přání správce hry: „Také by se mělo držet rodné jméno sov, když už dospějí. Jméno půjde změnit, ale změna bude trvat třeba 14 dní,
než si na nové jméno zvykne, a někde bude vedeno původní jméno.“ Týká se všech tvorů v Hnízdě (sovy, ptáci i super vzácní tvorové).
Logika `nest-jmeno.js` (část `nest.js`, `create(ctx)`), okno jména `nest-jmeno-ui.js` (část `nest-ui.js`), řádek v profilu
`nest-profile.js`, rodokmen `nest-par-ui.js`. Testy `tests/nest-jmeno.test.js` a `tests/e2e-nest-jmeno.test.js`. Bez změny schématu.

### Pravidla
- **Mládě** (před dospěním) jde přejmenovat hned jako dřív (tužka u jména v profilu tvora, `Nest.rename`).
- **Rodné jméno** (`c.rn`) je jméno, které tvor má v den dospění. Uloží se natrvalo a už se nemění, ani dalším přejmenováním.
  Zapíše ho `settle` (v den, kdy tvor dospěje nebo kdy se dospělost poprvé usadí) a `cleanCreature` při načtení stavu: dospělý se
  jménem, který rodné jméno ještě nemá (starší uložení, záloha, starší zařízení, přijatý tvor ze starších dat), dostane za rodné své
  současné jméno. Nic se nepřepočítává ani neztrácí, verze stavu se nemění.
- **Přejmenování dospělého** nezmění jméno hned: začne **zvykání na nové jméno, 14 dní** (`JMENO_DNY`). Ukládá se
  `c.nz = { n: nové jméno, d: den začátku }`. Po celou dobu se všude ukazuje dosavadní jméno (hnízdo, les, karty, upozornění,
  Burza). Od dne `d + 14` přepne `settle` jméno samo (`c.name = nz.n`, `nz` zmizí) a Hnízdo to při otevření řekne krátkou zprávou
  „Hůhů si zvykl na nové jméno Pírko.“ (událost `jmeno`).
- **Během zvykání** jde nové jméno zrušit (tlačítko Zrušit nové jméno nebo zadání dosavadního jména, `Nest.cancelRename`) nebo
  zadat jiné: zvykání pak začne znovu od nuly. Stejné nové jméno znovu zvykání nerestartuje. Zpátky na rodné jméno to jde taky,
  zase přes zvykání.
- **Tvor bez jména** (dospělý, který přišel od jiného hráče bez jména) dostane první jméno hned a to se stane jeho rodným jménem.

### Texty
- Okno jména u dospělého (`[data-name-form="dospely"]`): popisek „Nové jméno“ a jedna věta „Hůhů si na nové jméno bude 14 dní
  zvykat a do té doby se bude jmenovat jako teď.“ (`[data-name-note]`). Během zvykání nahoře „Zvyká si na jméno Pírko, ještě 9 dní.“
  s tlačítkem **Zrušit nové jméno** (`[data-name-zvyka]`, `[data-name-cancel]`) a pod polem „Jiné jméno začne zvykání znovu, zase
  na 14 dní.“ Po uložení krátká zpráva „Zvyká si na jméno Pírko, ještě 14 dní.“, po zrušení „Zůstane jméno Hůhů.“
- Ve vývojářském režimu je v okně navíc „Vývojář: zvykání hned hotové“ (`Nest.devNameNow`, zkouška se zálohou Hnízda); „+1 den“
  v okně Vývojář posouvá i zvykání.
- Mládě a okno po vylíhnutí jsou beze změny („Jak se bude jmenovat?“).

### Kde je rodné jméno vidět
- **Profil tvora, záložka O tvorovi**: řádek nad „Vylíhla se / Vylíhl se“, jen když je co ukázat. Když se rodné jméno liší od
  současného: „Rodné jméno“ a jméno (`[data-name-born]`), během zvykání pod ním „Zvyká si na jméno Pírko, ještě 9 dní.“
  (`[data-name-next]`, `[data-name-left]`). Když se neliší a tvor si zvyká: „Jméno“, současné jméno a stejná věta. Na nízkém
  displeji a ve zhuštěném okně (`fit-short`) se popisek píše na řádek se jménem („Rodné jméno: Hůhů“) a obecná věta o druhu nad
  řádky se schová (`hn-pf-hide-short`), aby se záložka vešla bez posouvání. Nadpis profilu je vždy současné jméno.
- **Rodokmen** (oddíl 37): u rodiče, který je ještě ve hře, se ukazuje současné jméno a pod ním „Rodné jméno: Hůhů“
  (`[data-pedigree-born]`), když se liší (obojí). Rodič, který už odešel, má jméno zapsané v den snesení vejce (`rd.p[].n`, beze
  změny).

### Sloučení dvou zařízení a účet
- `c.nameAt` je okamžik posledního rozhodnutí o jménu (přejmenování mláděte, začátek zvykání, zrušení). Samotné přepnutí po zvykání
  ho nemění. Při sloučení (`mergeJmeno`) vyhrává novější rozhodnutí celé: jméno i zvykání. Při stejném `nameAt` má přednost
  zařízení, kde zvykání už skončilo (jméno = nové); chybí-li `nz` jen proto, že druhé zařízení má starší verzi aplikace (jméno
  dosavadní), zvykání zůstane.
- Rodné jméno se po uložení nepřepíše: má-li ho jen jedno zařízení, platí to. Mají-li obě různé (souběh bez spojení), platí to
  od dřívější dospělosti, při stejné dospělosti to dřív v abecedě, takže je výsledek na obou zařízeních stejný.

### Přenos jinému hráči
- Dar, výměna a Burza: s tvorem jde **jméno i rodné jméno** a nový majitel je uvidí. Rozpracované zvykání (`nz`) se nepřenáší:
  odstraní ho server (blok 68, `nest_carry_creature` v triggerech na `nest_gifts`, `nest_trades` a `nest_market`) i příjem
  v `nest-vymeny.js` (`giftCreature`). Vrácený dar či stažená nabídka obnoví místní vzpomínku i se zvykáním, kopii z nabídky
  (bez `nz`) vezme, jen když vzpomínka chybí.
  Přijatý dospělý se jménem: platí jeho jméno a `rn`, chybí-li `rn` (starší data), stane se rodným jeho současné jméno.
  Přejmenování u nového majitele se řídí pravidly dospělého (14 dní zvykání).
- Dokud uživatel nespustí schéma 68, server jméno tvora z Burzy maže: takový tvor přijde bez jména a první jméno od nového
  majitele platí hned a je rodné. Mládě bez jména se pojmenuje hned a rodné jméno dostane až v dospělosti.
- Vejce od páru a adopce (oddíl 37) jsou nová vejce bez jména, pravidla se jich netýkají.
- Server obsah tvora při daru, výměně ani na Burze jinak po klíčích nevaliduje, schéma 68 ale jméno i `rn` ověří
  (`nest_carry_name`: 1 až 16 znaků bez ``<>&"`\{}`` a řídicích znaků, jinak prázdné) a `nz` zahodí. Formulář správce
  (`nest_admin_item`, dárek i nabídka Mudrlanta) má seznam povolených klíčů bez `rn` a `nz`: jméno od správce projde, rodné jméno
  dostane dospělý se jménem až u příjemce (`cleanJmeno`). Proto je nepošle ani Poslat do mého účtu ze zkoušky (`Nest.mudrlantItem`,
  `SEND_DROP`); dřív server takového dospělého odmítl („Tvor nezná vlastnost: rn.“).
- Profil nabízeného tvora na Burze (jen pro čtení, oddíl [31](31-profil-tvora.md)) ukáže řádek Rodné jméno, když ho tvor nese
  a liší se od jména; zvykání tam není nikdy (patří prodávajícímu).

### Tvar dat
- `c.rn`: řetězec jako `name` (`cleanName`: písmena, číslice, mezera, `.'-`, nejvýš 16 znaků), jen u vylíhnutého tvora.
- `c.nz = { n, d }`: `n` jako jméno (jiné než současné), `d` den `RRRR-MM-DD`; jen u tvora s rodným jménem, jinak se při čištění
  zahodí. Zkušební režim (záloha stavu), uložení do účtu (`forAccount`) i export dat (Moje data) pole drží beze změny.
- Veřejné API: `Nest.JMENO_DNY`, `Nest.rename(state, id, jméno, now, today)` (`{ ok, now | next + left | cancel | same }`),
  `Nest.cancelRename`, `Nest.nameInfo(c, today)` (`{ name, born, next, left, at, adult }`), `Nest.devNameNow`, `Nest.namesFor(druh)` a `Nest.nameFor(druh, id)` (návrhy jmen).

### Návrhy jmen podle druhu (20. 12. 2026)
Dřív dostal každý vylíhnutý tvor jméno ze sovího seznamu (Hůhů, Sovinka, Mžourek), i chameleon nebo robot, což uživateli přišlo divné.
Teď má každý druh vlastní návrhy (`nest-jmeno.js`): sovy původní seznam `NAMES`, ptáci a plazi svůj podle rodu (`g`, Zobáček a Švitorka,
Šupínek a Šupinka), každý super tvor vlastní (dráček Plamínek, robot Šroubek, tučňák Fráček, beruška Tečka). Nový druh bez seznamu
dostane jména bez sového nádechu. Jméno při vylíhnutí vybere `nameFor` podle id tvora (stejné na všech zařízeních). V okně jména je
vedle pole tlačítko s kostkou (Jiné jméno), které nabídne další jméno ze seznamu druhu. Už pojmenovaní tvorové se nepřejmenují.

