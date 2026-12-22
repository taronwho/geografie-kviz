## 22. Oblíbené věci, potřeby navíc, výzdoba a foťák (30. 11. 2026)

Výběr hráče z brainstormu (logika `nest.js` oddíl „Oddíl 22“, obrazovky `nest-ui.js`, foťák `nest-photo.js`, vzhled `src/input.css`,
testy `tests/nest-novinky.test.js` a `tests/e2e-nest-novinky.test.js`, obrázky `docs/OBRAZKY.md` oddíl 52, vygenerované a zapojené).

**Změna 30. 11. 2026 večer (přání hráče, verze uložení 6): miska s vodou je pátá povinná potřeba**, už ne bonus v záložce Navíc.
Počítá se do „Co dnes potřebuje 0/5“ (Hnízdo, krmítko i Dnes), do růstu, do jisker z oddílu 23 i do zanedbání; 5 dní bez vody =
nemoc **Žízeň** („Má sucho v krku a nechce si hrát.“), lék **Čerstvá voda s minerály** (12 peříček, chybějící dá denní balíček)
nebo lékárnička. Miska je zdarma (`FREE_NEEDS`) a má vlastní záložku **Napojit** se zeleným ukazatelem mezi základními potřebami
(osm záložek v jednom řádku, `hn-itabs-full`). **Robot nepije**: tutéž potřebu má jako **olejíček** (záložka Namazat, `WATER_NEED`).
Vejce potřebuje dál jen teplo. Starší uložení: voda dostane den poslední dosavadní péče (nepočítá se zpětně, den přechodu nikoho
nepotrestá, dosavadní růst platí). Text níže o „čtyřech“ potřebách platí od té doby o pěti.

**Hlavní zásada: víc věcí, ne víc povinností.** Čtyři základní potřeby (hlad, čistota, nálada, odpočinek; u vejce teplo) zůstávají
jediné povinné: jen ony jsou v „Co dnes potřebuje X/Y“ (na Dnes i v Hnízdě), jen ony počítají růst a jen z nich přichází nemoc,
smutek, varování a odlet. Všechno nové je **bonus**: dá peříčka a radost, nikdy nic nezhorší, nezastaví růst ani nezpůsobí nemoc
(ani zima). Den péče ani zanedbání se podle nich nepočítá (`lastCare` bere jen základní potřeby), takže pravidla oddílu 5 platí beze změny.

- **Oblíbené jídlo a hračka podle druhu** (`FAVS`, jeden řádek na druh; nový tvor = jeden řádek, bez řádku
  oblíbené věci nemá): realistické a naučné – sovy myší sušenku, sýček a výreček brouky (hodně loví hmyz), tučňák, albatros
  a pterodaktyl rybičku, hýl, slepice a pštros semínka, axolotl žížalky, ptakopysk krevetkovou kuličku (loví sladkovodní krevety),
  robot olejničku, dráček pálivou papričku, fénix datle, raptor masíčko, Želvička pampelišku (želvy jsou býložravé). Hračky: šiška, zrcátko, bubliny, míček z peří (nové) a klubíčko,
  peříčko na proutku, zvoneček. Péče podle druhu: písková koupel (slepice, pštros – skutečně se koupou v prachu), sněhová koupel
  (tučňák), leštidlo (robot); tyhle věci mají `only`, jiným druhům se v inventáři neukážou a Tržnice to řekne.
  Oblíbená věc (jídlo, hračka, péče) dá **peříčko navíc** a radost (větší shluk srdíček). Poprvé se **objeví** (`c.fv`: potřeba →
  den objevu) v **okně Objev!** (`nest-ui.js` `openFound`, od 1. 12. 2026 po hlášení hráče, že krátká hláška zmizela dřív, než
  ji dočetl): obrázek tvora se šťastnýma očima, srdíčko a obrázek věci, věta „Šiška má nejradši žížalky“, u jídla pravdivý fakt
  od Mudrlanta (proč to druh jí) a tlačítko **Super**. Okno samo nezmizí, otevře se až po animaci péče, srdíčkách a přeletu
  peříček (asi 1,6 s) a počká, když je otevřené jiné okno (dospělost, karta). Hlášky a bubliny Mudrlanta, které mezitím přijdou (fakt
  o barevném pamlsku, „Na dnes je vše hotovo“; od 14. 12. 2026 v bublině ve scéně, oddíl 48), se ukážou až po jeho zavření, jedna
  po druhé. Teprve pak má karta
  srdíčko a „oblíbené“ a řadí se první; Víc ukáže „Má nejradši: …“ jen u objevených. Nedá se vyfarmit: krmí se jednou denně.
  Věci podle druhu dává Kvíz dne a Dnešní otázky s šancí 30 % (jen ty, které se mladému tvorovi doma hodí), jinak Tržnice (6–7 peříček).
- **Potřeby navíc** (`EXTRA_NEEDS`, jen vylíhnutý mladý tvor doma, ne vejce, dospělý ani při hlídání), všechny v jedné záložce
  **Navíc** (za potřebami, s hvězdičkou a počtem toho, co dnes čeká; vše hotovo = pečeť). Výchozí záložka se na Navíc přepne až po
  splnění základní péče. Na Dnes se nic nemění.
  - **Miska s vodou** (od verze 6 základní potřeba, viz výše): každý den, zdarma, 1 peříčko. Speciality: tučňák ledová voda a albatros
    (oba pijí mořskou vodu, sůl vylučují žlázou), axolotl a ptakopysk čerstvá voda s faktem; robot místo vody olejíček.
  - **Učení** (otázka z kvízu): **občas, ne denně** – objeví se nejdřív 2 dny po posledním naučení (od vylíhnutí), tedy asi 3× týdně.
    Otázka je jedna výběrová otázka připravená stejně jako Jednohubka (`deps.question` v `app.js`, náhodné téma z Mixu, krátký
    popis do 200 znaků po celých větách, nikdy třemi tečkami); bez sítě záložní otázky o přírodě z `nest.js` (`LEARN_BANK`).
    Správně = potřeba splněná, 2 peříčka, tvor si větu zapamatuje (`c.ln`: den → věta, posledních 12) a občas (35 % při příchodu
    do Hnízda, hned po naučení) ji řekne v bublině „Pamatuju si: …“ (6,5 s, delší věta déle, asi 60 ms na znak).
    **K čemu otázka je (14. 12. 2026)**: karta v Navíc má popisek „Roste Moudrost“ (dřív „Správně = peříčka“) a okno pod otázkou
    jednu větu, jen než hráč odpoví: „Za správnou odpověď: 2 peříčka, Moudrost a věta, kterou bude občas říkat.“ (dospělý v lese
    „Za správnou odpověď: Moudrost a věta, kterou si zapamatuje.“; `nest-pece-ui.js` `rewardLine`, `data-learn-reward`). Učení
    mláděte se do záznamu dne pro schopnosti počítá jako **5 správných odpovědí** (`Nest.LEARN_ACT`, dřív 1, oddíl 23); učení
    dospělého v lese zůstává za 1. Hotovo: „Na dnes už hotovo. Další otázka za pár dní.“ (v lese „… zítra.“).
    **Méně opakování (přání hráče 14. 12. 2026, „ty otázky mi přijdou, že se dost opakují“)**, `nest-uceni-ui.js`, testy
    `tests/nest-uceni.test.js`:
    - Měření v prohlížeči (`deps.question`, skutečná síť): Wikipedie tu odpovídala 429, takže otázky měly jen krátký popis
      z Wikidat; z 45 učení dostalo otázku z kvízu jen 4 (9 %), zbytek záložní: 24× popis bez zakryté odpovědi v 1. větě, 17× bez
      textu (vlajky, prázdný popis), časový limit ani chyba sítě ani jednou (medián 145 ms). Se skutečnými úvody článků (250 volání)
      62 (25 %), z úvodů článků 32 z 38. Opakování dělalo hlavně 8 záložních otázek (výběr ze semínka a dne) a paměť položek jen do
      zavření aplikace.
    - Otázka z kvízu se zkusí **až 3×** (`TRIES`), všechny pokusy dohromady nejvýš 8 s (`QUESTION_WAIT`), pak záložní.
    - Věta: první ze **dvou prvních vět** se zakrytou odpovědí; dlouhou větu zkrátí na **celou hlavní větu** (odřízne vedlejší
      větu za čárkou před který, kde, protože…, za středníkem či pomlčkou; před vztažnou větou za „nejdelší“, „první“, „jediný“…
      neodřezává). Věta k zapamatování je z **nezakrytého textu** (správné tvary: „Karlův most v Praze“, ne „v Praha“), nikdy se
      nevezme věta, ve které je zakrytá jiná možnost (kvíz zakrývá i jména nesprávných možností, dosazení by dalo nepravdu), věta
      vytržená z kontextu („Jeho…“) ani otázka, kterou kvíz označil za nejednoznačnou. Bez textu odpovědi (krátký popis z Wikidat)
      jen úvodní věta se zakrytým podmětem jako dřív. Dál platí `Nest.cleanFact` a `LEARN_KEEP`.
    - **Trvalá paměť** (`mudrlant.nestLearn` v úložišti aplikace): posledních 200 položek z kvízu („téma:položka“), které se při
      učení objevily, a kolo záložních otázek. Položky se neopakují ani po restartu; záložní otázky se **nejdřív vystřídají všechny**
      a nikdy nepřijde stejná dvakrát po sobě. Ručně psané otázky se nepřidávají. Tvor doma i sovy v Sovím lese berou z jedné paměti.
    - Po opravě (stejné měření): skutečná síť 7 ze 45 (16 %), s úvody článků 59 ze 120 (49 %; pokusy z úvodu článku 54 z 67
      v pořádku). Se skutečnou Wikipedií u hráčů vychází otázka z kvízu skoro vždy (3 pokusy po asi 80 %).
    Krátké hlášky (`app.js` `showToast`, od 14. 12. 2026 nahoře, se zavřením křížkem i klepnutím, oddíl 48) svítí 2,5 s, delší
    text déle podle délky, asi 60 ms na znak, nejvýš 12 s. Fakt od Mudrlanta po pamlsku či misce vody je v bublině ve scéně
    a zůstane, dokud ji hráč nezavře. Špatně = bez trestu: ukáže se správná odpověď a „Jiná otázka“.
  - **Úklid hnízda**: po 4 dnech od posledního (od vylíhnutí), zdarma, 2 peříčka. Na mechu se objeví pár stébel a pírek; karta
    **Vymést hnízdo** jde přetáhnout na hnízdo (nebo klepnout), kousky odletí do stran a nepořádek zmizí. Název karty, nástroj,
    hláška i vzhled nepořádku jsou od 22. 12. 2026 podle místa a tvora (oddíl 90).
    Nepořádek přibývá na pohled ve čtyřech úrovních (`Nest.MESS_LEVELS`, dny bez úklidu): 4 dny trochu, 7 dní víc (druhá kopie
    obrázku, karta „Víc nepořádku“), 14 dní hodně (tři kopie, karta „Hrozí paraziti“, do 14. 12. 2026 „Hodně nepořádku · hrozí
    paraziti“), 20 dní zanesené hnízdo (karta „Paraziti“; pět kopií, tmavší
    `hn-mess-grime`, nemoc Paraziti). Úroveň je v `data-nest-mess` (1–4).
  - **Teplo v zimě**: prosinec až únor (pražský den), každý den, 1 peříčko. Zahřeje **pletená šála** (nespotřebuje se; první dá
    Mudrlant v zimě jednou pod pevným klíčem, kdo ji nemá, koupí ji v Tržnici za 15) nebo dečka (spotřebuje se). „Mírně“ = jen bonus, žádná rýma ani
    smutek. **Tučňák zimu miluje**: potřebu nemá a v záložce Navíc má hlášku o hloučku tučňáků v antarktické zimě.
- **Výzdoba hnízda** (Víc › Výzdoba, v Tržnici na kartě Zboží › Výzdoba): věneček, kamínky, lucernička, vlaječky za 20–30 peříček,
  kupují se jednou a nespotřebují se. Každá ozdoba má své pozice (`ITEMS[…].deco`: věneček a lucernička vlevo či vpravo na stěně
  dutiny, kamínky na mechu vlevo či vpravo, vlaječky nahoře); pozice jsou v souřadnicích pozadí (`nest-photo.js` `DECO_AT`) na
  okrajích, mimo box tvora i rohy s cedulkami, a vrstva leží **za tvorem** (nikdy ho nezakryje). Hnízdo a Vánoční krmítko se zdobí
  zvlášť. Stav `state.dz` (`místo|pozice` → ozdoba) a `dzAt` (čas poslední změny; sloučení zařízení vezme novější výzdobu celou).
- **Foťák** (cedulka s obrázkem vpravo dole na scéně vedle Víc, `nest-photo.js`): plátno 1080 × 1350 – dřevěný rámeček, scéna podle
  denní doby stejným výřezem jako na obrazovce, výzdoba, tvor se šťastnýma očima (nebo vejce), přední okraj mechu přes nohy, pod
  scénou pergamen se jménem, druhem, fází a barvou (nebo povahou), Mudrlant a logo. Jen obrázky ze stejného původu a plátno (CSP beze
  změny), žádný server. Okno ukáže náhled a nabídne **Sdílet** (`navigator.share` se souborem PNG, kde to jde) a **Stáhnout**.
- **Tržnice**: karta Zboží má kategorie Jídlo, Péče, Hračky, Spánek (i šála), Léky (od 11. 12. 2026 Lékárna i s posilovači, oddíl 43), Výzdoba, ať se vše vejde bez posouvání.
- **Telefon**: na 360×640 i 390×780 (světle i tmavě) bez posouvání; sedm záložek v jednom řádku (s Navíc o stupeň menší písmo a užší
  okraje), Víc má Sklad vajec a Výzdobu vedle sebe a přejmenování je tužka u jména. Animace jen transform a opacity (napití,
  vymetení, bublina se jen prolne), při „omezit pohyb“ se nic nehýbe.
- **Starší uložení** (verze 5): nic se nepřepočítává, nová pole (`c.fv`, `c.ln`, `dz`, `dzAt`) jsou nepovinná a `parse` zahodí neznámé
  hodnoty. Sloučení: objevy oblíbených věcí dřívějším dnem, naučené věty sjednocené po dnech, výzdoba z novějšího zařízení, odměny
  pod pevnými klíči (`p|tvor|den|voda`…) se nesečtou. Účet ukládá Hnízdo dál přes `bonus-sync.js`, schéma databáze se nemění.
- **Obrázky** (`docs/OBRAZKY.md` oddíl 52, Seedream 5.5, 30. 11. 2026): každá nová věc má vlastní `icons/hnizdo/predmet-<id>.webp`
  (vlaječky jsou široké, aby vyplnily pozici nahoře přes dutinu), karty Navíc bez předmětu mají misku s vodou, otázku z kvízu
  (kniha s otazníkem) a koště (`nest-ui.js` `EXTRA_CARD.art`), cedulka Foťáku `ikona-fotak.webp` a nepořádek byl jeden široký obrázek
  (od 22. 12. 2026 dva pásy podle místa a tvora, oddíl 90); zástupné obrázky (`ph`) jsou pryč.
- **Tipy Mudrlanta**: Oblíbené jídlo a hračka, Potřeby navíc, Výzdoba hnízda, Foťák.
