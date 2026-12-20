## 29. Noví skuteční ptáci ze vzácných vajec (1. 12. 2026)

Přání hráče: ze vzácných vajec (tier `vzacne`, stejně jako vzácné sovy) se můžou vylíhnout i další skuteční ptáci: výr Blakistonův,
nejmenší sova světa, ledňáček říční, tukan a plameňák. Fakta pravdivá a srozumitelná dětem, každé aspoň ze dvou zdrojů; barvy jen
skutečné formy (pravidla oddílu 27). Obrázky hráč schválil pro výra Blakistonova, nejmenší sovu a ledňáčka hned, pro tukana a plameňáka
až po obnově kreditů 28. 12. 2026 (do té doby `ready: false`). Nakonec vznikli dřív, 20. 12. 2026 v Gemini, a líhnou se od
schématu 81 (`docs/OBRAZKY.md` oddíl 59, část „Tukan a plameňák v Gemini“). (Logika `nest.js` `SPECIES`, `isBirdSp`, `isCreatureSp`, `isReadySp`,
`READY_IDS`, `BIRD_PHASES`, `FORM_FACTS`, `FAVS`, `PET_CALLS`, `TALENTS`, `SPECIES_CODE`, `LATIN`; texty `nest-ui.js`, `nest-promena.js`;
obrázky `docs/OBRAZKY.md` oddíl 59, `scripts/hnizdo-art.py`, `scripts/hnizdo-barvy.py`; testy
`tests/nest-novi-ptaci.test.js`.)

### Česká jména

- **Výr Blakistonův** (*Ketupa blakistoni*, dřív *Bubo blakistoni*): ustálené české jméno, [cs.wikipedia Výr Blakistonův](https://cs.wikipedia.org/wiki/V%C3%BDr_Blakistonův).
- **Kulíšek trpasličí** (*Micrathene whitneyi*, anglicky elf owl): zadání navrhovalo „výreček malinký“, takové jméno ale žádný zdroj
  neuvádí. Oficiální české jméno podle českého názvosloví ptáků světa (uvádí ho Birds of the World/HBW v seznamu jmen ve všech jazycích,
  GBIF i [cs.wikipedia Kulíšek trpasličí](https://cs.wikipedia.org/wiki/Kul%C3%AD%C5%A1ek_trpasli%C4%8D%C3%AD)) je **kulíšek trpasličí**, proto ve hře tak.
  Fakt druhu zmiňuje anglické jméno elf owl („sova skřítek“). Klíč `trpaslici`.
- **Ledňáček říční** (*Alcedo atthis*), **Tukan obrovský** (*Ramphastos toco*, toco toucan), **Plameňák růžový** (*Phoenicopterus roseus*,
  greater flamingo): ustálená jména podle cs.wikipedia.

### Výzkum (každý údaj ze dvou zdrojů)

| Druh | Co je ve hře | Zdroje |
| --- | --- | --- |
| Výr Blakistonův | Největší sova světa: samice až 4,6 kg, rozpětí křídel skoro 2 m (178–190 cm, možná až 200 cm). Žije u řek v Japonsku (Hokkaidó) a na ruském a čínském Dálném východě. Loví hlavně ryby (lososy, pstruhy, štiky), číhá na břehu a vrhne se do mělké vody, nebo do ní vejde; v zimě loví u míst, kde řeka nezamrzá. Samice asi o čtvrtinu těžší. Oči žluté. Barevné formy žádný zdroj neuvádí. | [en.wikipedia Blakiston's fish owl](https://en.wikipedia.org/wiki/Blakiston%27s_fish_owl); [cs.wikipedia Výr Blakistonův](https://cs.wikipedia.org/wiki/V%C3%BDr_Blakistonův); [National Geographic: The world's biggest owl](https://www.nationalgeographic.com/animals/article/worlds-biggest-owl-is-endangered-but-its-not-too-late); [ministerstvo životního prostředí Japonska, Shiretoko](https://www.env.go.jp/nature/isan/worldheritage/en/shiretoko/area/a20.html) |
| Kulíšek trpasličí | Nejmenší sova světa, asi 12,5–14,5 cm, kolem 40 g. Jih USA a Mexiko; hnízdí v opuštěných dutinách po datlech, často v kaktusech saguaro. Jí hlavně hmyz (můry, cvrčky, brouky), i štíry. Pohlaví se liší hlavně hlasem (sameček má víc různých tónů). Barevné formy zdroje neuvádí. | [en.wikipedia Elf owl](https://en.wikipedia.org/wiki/Elf_owl); [cs.wikipedia Kulíšek trpasličí](https://cs.wikipedia.org/wiki/Kul%C3%AD%C5%A1ek_trpasli%C4%8D%C3%AD); [Texas Parks and Wildlife: Elf Owl](https://tpwd.texas.gov/huntwild/wild/species/elfowl) |
| Ledňáček říční | U nás celoročně u čistých vod. Číhá na větvi 1–2 m nad vodou a skočí po hlavě (obvykle do 25 cm hloubky); rybku omráčí o větev a polyká ji hlavou napřed. Samice má spodní polovinu zobáku oranžovočervenou, sameček zobák skoro celý černý. Modrá barva peří je strukturní (houbovitá stavba pírek bez barviva), oranžová je barvivo. Barevné formy zdroje neuvádí. | [cs.wikipedia Ledňáček říční](https://cs.wikipedia.org/wiki/Led%C5%88%C3%A1%C4%8Dek_%C5%99%C3%AD%C4%8Dn%C3%AD); [en.wikipedia Common kingfisher](https://en.wikipedia.org/wiki/Common_kingfisher); [University of Cambridge: Why does the kingfisher have blue feathers](https://www.cam.ac.uk/research/news/why-does-the-kingfisher-have-blue-feathers) (Stavenga a kol. 2011, J. Exp. Biol.) |
| Tukan obrovský | Největší tukan, Jižní Amerika (cs.wikipedia uvádí i Mexiko, to en.wikipedia ani další zdroje nepotvrzují, ve hře jen Jižní Amerika). Obří zobák je uvnitř dutý a lehký, odvádí teplo; ve spánku si ho schová pod křídlo. Jí hlavně ovoce, občas hmyz, vejce, ještěrky. Mladí mají kratší a bledší zobák. Barevné formy zdroje neuvádí (jen jednotlivé částečně bílé, leucistické kusy). | [en.wikipedia Toco toucan](https://en.wikipedia.org/wiki/Toco_toucan); [cs.wikipedia Tukan obrovský](https://cs.wikipedia.org/wiki/Tukan_obrovsk%C3%BD) |
| Plameňák růžový | Mláďata šedá, do růžova se vybarví až po několika letech. Růžová barva je z potravy (karotenoidy z drobných korýšů a řas); v zoo bez přidaných barviv blednou. Jí s hlavou dolů, zobákem cedí vodu. Hnízdo z bláta, jedno vejce. Barevné formy nemá (jak je růžový, záleží na potravě, ne na genech formy). | [en.wikipedia Greater flamingo](https://en.wikipedia.org/wiki/Greater_flamingo); [cs.wikipedia Plameňák růžový](https://cs.wikipedia.org/wiki/Plame%C5%88%C3%A1k_r%C5%AF%C5%BEov%C3%BD); [National Geographic: Flamingos](https://www.nationalgeographic.com/animals/birds/facts/flamingos) |

### Pravidla ve hře

- **Z vejce**: všech pět je `tier: 'vzacne'`, padají ze vzácného vejce jako vzácné sovy (`speciesFor`, rovnoměrně mezi hotovými druhy
  tieru). Druh s `ready: false` (tukan a plameňák do 20. 12. 2026) do výběru nevstupuje (`READY_IDS`), není ve vývojářských nástrojích a do Alba se
  nedostane. Hotové vzácné vejce, které ještě není vylíhnuté, se po aktualizaci může vylíhnout i v nový druh (druh je překvapení).
- **Sovy** (výr Blakistonův, kulíšek trpasličí) se chovají přesně jako ostatní sovy (fáze holátko až dospělá, „Hú!“, texty „sova“).
- **Ptáci, kteří nejsou sovy** (`bird: true`, `g: 'm'`, `wings: true`): fáze Holátko, Mládě, Odrostlé mládě, Dospívající, Dospělý
  (`BIRD_PHASES`), texty jako u tvorů („Ledňáček je dlouho bez péče.“, „Je z něj dospělý ledňáček!“, „Dospělý ledňáček“), vlastní
  hlášky místo „Hú“ (`PET_CALLS`: ledňáček „Tít!“, „Tít-tít!“, „Žbluňk!“, „Šup pro rybku!“; tukan „Krrrk!“, „Kvrr-kvrr!“, „Ťuk-ťuk!“,
  „Hrrk!“; plameňák „Ga-ga!“, „Gák!“, „Na jedné noze!“, „Čvach-čvach!“) a zvuk pohlazení jako tvorové (ne houkání). V Albu jsou
  jako ostatní tvorové v kapsách sběratelského alba (oddíl 24); karta má třídu šancí jako vzácná sova, jen se jmenuje „Vzácný pták“.
- **Barvy** (oddíl 27): žádný z pěti druhů nemá skutečné barevné formy. Původně měli jen **Původní** a vzácnou vymyšlenou **Měsíční**;
  od 1. 12. 2026 (rozhodnutí hráče) dostávají i **pohádkové barvy** jako super tvorové (`SPECIES.<druh>.paint`, `isPaintSp`, viz níže).
  Pravdivé věty o formách `FORM_FACTS` (např. plameňák: růžová závisí na potravě, v zoo přidávají barviva) a vlastní věta k Měsíční
  u ptáků („Měsíční ledňáček je vymyšlený, jen ve hře. Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.“).
- **Pohádkové barvy** (1. 12. 2026, `colorsFor`, `PAINT_CHANCE`, `PAINT_NATURAL`, `PAINT_REAL`, `PAINT_TREAT_FACT`): všech pět ptáků má
  barvy super tvorů (11 běžných včetně Původní, vzácné Rubínová a Ledová, třpytivá Zlatá) a k tomu Měsíční; vzory ne. Losuje se jako
  u super tvorů (barva vejce a pamlsky táhnou mezi běžnými, nádech od mláděte, oddíl 26), ale **šance jsou nižší**: vzácné vejce je mnohem
  běžnější než super vejce (Tržnice za 350 peříček, z her 1 : 6, super vejce 1 : 6 z vzácných a ještě vzácněji jinde), proto vzácná
  barva 15 % (super 25 %) a třpytivá 3 % (super 5 %), z toho Zlatá a Měsíční rovným dílem, takže Měsíční zůstává asi 1,5 % jako dosud.
  Původní (skutečné zbarvení) má mezi běžnými váhu navíc 3: s krémovým vejcem vychází asi 36 %, nejčastější barva. Všude je jasné, že
  jde o pohádku: info mladého ptáka „Ve skutečnosti barevné formy nemá, ve hře se ale může zbarvit do pohádkové barvy.“, pamlsek
  „Barevný pamlsek: k mechově zelené, pohádková barva jen ve hře.“, Mudrlant po započtení pamlsku „Ve skutečnosti barvu peří tomuhle ptákovi určují
  geny a stavba pírek a jídlem se nezmění. Pohádkové barvy jsou jen ve hře.“ (u plameňáka vlastní věta: růžový z potravy
  opravdu je, jiné barvy jsou jen ve hře), proměna „Je z něj Rubínový ledňáček!“ s podtitulem
  „Pohádková barva“ / „Vzácná pohádková barva“ / „Super vzácná pohádková barva“, okno Dospělost „Barva se ustálila: Rubínová, vzácná
  pohádková! Rubínová barva je pohádková, jen ve hře. Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.“. Pravdivé věty o skutečném zbarvení
  (`PAINT_REAL`, každá ze dvou zdrojů z tabulky výše: en.wikipedia a cs.wikipedia daného druhu): výr Blakistonův hnědý s tmavým
  čárkováním a žlutýma očima, kulíšek trpasličí šedohnědý se světlými skvrnkami a bílým obočím, ledňáček modrý a oranžový, tukan
  černobílý s oranžovým zobákem, plameňák růžový z potravy se šedými mláďaty. Karta: třída jako vzácná sova, třpytivá barva jako
  třpytivá (beze změny `nest-cards.js`). Ptáci, kteří už dospěli s Původní, si ji nechávají.
- **Oblíbené věci** (`FAVS`): výr Blakistonův rybička a bubliny, kulíšek trpasličí miska s brouky a zvoneček, ledňáček rybička
  a bubliny, tukan borůvková kulička a míček z peří, plameňák krevetková kulička (navazuje na fakt pamlsku: plameňáci jsou růžoví
  z potravy) a zrcátko. Fakt při objevení vždy o skutečné potravě druhu.
- **Talent strážce** (`TALENTS`): výr Blakistonův Rybář u řeky (rybička), kulíšek trpasličí Lovec v kaktusu (miska s brouky),
  ledňáček Střemhlavý skok (rybička), tukan Dlouhý zobák (borůvková kulička), plameňák Cedič z laguny (krevetková kulička).
- **Karta**: kódy BLK, TRP, LED, TUK, PLA, latinská jména (výr Blakistonův *Ketupa blakistoni*).
- **Obrázky** (`docs/OBRAZKY.md` oddíl 59): 87 obrázků (3 druhy × 29), 9 222 kreditů, nic se neopakovalo. Zpracování
  `python3 scripts/hnizdo-art.py` (těla, výrazy jako vrstvy s očima, mrk, křídla, maska scény) a `python3 scripts/hnizdo-barvy.py
  blakiston trpaslici lednacek` (všechny pohádkové barvy, nádechy fází 2–4 a Měsíční dospělého). Pravidla přebarvení druhů (`paint`):
  výr Blakistonův a kulíšek trpasličí celé peří jako sovy (žluté oči a zobák chrání sytost); ledňáček modré i oranžové peří (odstíny se
  posunou spolu, zůstane dvoubarevný), bílé skvrny zůstanou světlé, černý zobák chrání světlost, červené nožky odstín ve spodní pětině
  (`feet`); tukan jen černé peří (jako tučňák), bílé hrdlo, oranžový zobák a modrý kroužek kolem oka zůstanou; plameňák růžové (u mláděte
  šedé) peří, černá špička zobáku zůstane, růžové nohy chrání `feet` (spodní 40 %). Tukan a plameňák (20. 12. 2026, Gemini, 58 obrázků
  za asi 1,87 $): `python3 scripts/hnizdo-art.py hnizdo-tukan-1 … hnizdo-plamenak-5` a `python3 scripts/hnizdo-barvy.py tukan plamenak
  --preview=nahled.png`, náhled zkontrolovaný (pravidla přebarvení beze změny). Kreslení jako ledňáček: poloprofil se zobákem doprava,
  vidět je jedno oko, výrazy a mrk mění jen to. Katalog Hnízda na serveru je zná od schématu 81 (`nest_admin_catalog`, vzacne, malba),
  takže je Mudrlant může dát v dárku i vystavit na Burze. Šance: vzácné vejce dál dává vzácný druh rovnoměrně mezi hotovými druhy, nově
  13 místo 11, celková šance na vzácné vejce se nemění (pravidlo `CLAUDE.md` oddíl Herní rovnováha).
- **Oprava holátka ledňáčka** (1. 12. 2026, hlášení hráče): holátko mělo kromě křidélek na hrudi dvě ručky (prompt chtěl „tiny stubby
  limbs“). Prohlédnuté všechny fáze, výrazy, mrk, křídla a vzory ledňáčka, výra Blakistonova, kulíška trpasličího, ptáka Noha
  a hipogryfa: jinde chyba není. Přegenerované tělo holátka a jeho 4 výrazy (mrk vzniká z nich skriptem), 539 kreditů, prompty
  `docs/OBRAZKY.md` oddíl 59 (č. 1661 a výrazy holátka).
- **Velikost**: `icons/hnizdo/barvy` +1 029 souborů (343 na druh: 14 barev dospělého, 12 nádechů ve fázích 2–4, vždy tělo, 5 výrazů a křídla), asi 11,8 MiB, celkem asi 60,6 MiB. Tukan a plameňák (20. 12. 2026) +700 souborů, asi 4,7 MiB, celá složka pak asi 76 MiB (limit 84 MiB beze změny), v `icons/hnizdo` +86 souborů, asi 0,6 MiB, celkem asi 24 MiB (limit 25 MiB). Limit testu `nest-barvy` zvýšený z 50 na 72 MiB: hráč stahuje jen sadu svého tvora, složka zvětšuje jen nasazení; kvalita WebP 76 by ušetřila jen asi 18 %, nižší kvalita průhlednosti dělá zubaté okraje proti masce scény a bez nádechů mladších fází by se ptáci chovali jinak než ostatní tvorové.
- **Tip Mudrlanta**: Rekordmani ze vzácných vajec (kdo má Hnízdo).
