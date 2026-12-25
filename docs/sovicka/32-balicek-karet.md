## 32. Balíček karet (6. 12. 2026)

Odměna za velké úspěchy: balíček s pěti kartami tvorů, z nichž si hráč jednoho vybere a dostane jeho vejce. Logika `nest.js`
(oddíl „Balíček karet“), HTML `nest-pack.js`, průběh okna `nest-ui.js` (`openPack`), styly `src/input.css` (`.hn-pack*`).

- **Název podle barvy** (8. 12. 2026): balíčky se jmenují podle barvy obalu, ne podle místa, kde se dají získat: za ligovou
  sezónu **Vínový balíček**, za mistrovství tématu **Zelený balíček**, za 365 dní Kvízu dne **Červený balíček**, za 365 dní
  Dnešních otázek **Modrý balíček**, ze Zlaté truhly **Zlatý balíček** (`nest-karty.js` `PACK_NAMES`, totéž `Nest.PACK_TYPE_NAMES`
  a `Nest.packTypeName` na Burze a Od Mudrlanta). Interní klíče typů (`liga`, `mistr`, `serie`, `dnes-serie`, `zlata`), uložené
  balíčky, klíče odměn a server se nemění. `Nest.packView` vrací `title` (název podle barvy) a `from` (odkud balíček je:
  `PACK_KINDS`, u balíčků od Mudrlanta „Z Burzy“ či „Dárek od Mudrlanta“). Název je nadpis okna balíčku, nápis nad obalem je
  podtitul odkud (`data-pack-from`, „Za Mistra v ligové sezóně: listopad 2026“, „Za plné mistrovství tématu: Zeměpis“). Oslava
  má nadpis podle barvy a první větu odkud („Za Mistra v ligové sezóně. Otevřeš ho v Hnízdě…“), Zlatá truhla „Zlatý balíček“
  a „Ze Zlaté truhly.“; cedulka v Hnízdě „Vínový balíček. Otevřít“ (u více balíčků „Balíčky karet: 2“), okno Mistrovství tématu
  „a Zelený balíček do Hnízda“, Ligové sezóny „Mistr: Vínový balíček“ (`app.js` `packName`). Hledání na Burze najde nové názvy
  (vínový, zelený, červený, modrý, zlatý), staré názvy podle místa už nic.

- **Za co** (každý klíč jen jednou, i na více zařízeních):
  - ligová sezóna, ve které hráč došel až na Mistra (celá cesta lig), klíč `liga|RRRR-MM`; za každou takovou skončenou sezónu jeden;
  - **nižší ligové balíčky** (18. 12. 2026, přání hráče „balíčky i za Platinu a Diamant, nižší, s menší šancí na dobré karty“):
    vrchol skončené sezóny **Diamant** dá **Tyrkysový balíček** (klíč `liga|RRRR-MM-diamant`, šance 70 % běžný, 26 % vzácný,
    4 % super vzácný tvor, aspoň jeden vzácný), **Platina** **Stříbrný balíček** (`liga|RRRR-MM-platina`, 80 % / 18 % / 2 %, bez
    pojistky, může být i celý z běžných tvorů). Za sezónu jen jeden balíček podle vrcholu (Mistr Vínový, ne navíc nižší). Druh
    balíčku zůstává `liga` (klíče karet `liga|RRRR-MM-platina#k` zná server i Burza beze změny schématu); vzhled `look`
    (`nest-karty.js` `LEAGUE_PACKS`, `packLook`, `Nest.packView` vrací `look`, `title` a `from` „Za Platinu v ligové sezóně“
    či „Za Diamant v ligové sezóně“) dává barvu obalu (`hn-pack-tint-platina` stříbrná, `hn-pack-tint-diamant` tyrkysová),
    název a šance. Nevystavuje je Mudrlant (typy na Burze a v dárku zůstávají pět původních). Platí i zpětně pro skončené sezóny,
    které server vrací. Okno Ligové sezóny ukazuje ikonku balíčku v barvě u Platiny, Diamantu a Mistra, v nadpisu „Od Platiny
    i balíček“ a v popisku dlaždice název („Platinová sezóna a Stříbrný balíček do Hnízda“; `league-seasons.js` `packIds`,
    `PACK_LOOKS`, `h.pack(cls, look)`, `h.packName(look)` = `app.js` `packLookName`); nápověda lig dodá „od Platiny i balíček
    karet do Hnízda“;
  - plné mistrovství tématu (5 hvězdiček), klíč `mistr|<téma>`, navíc k odznaku; v okně Mistrovství tématu u 5 hvězdiček;
  - 365 dní série Kvízu dne (`serie|365`) a zvlášť Dnešních otázek (`dnes-serie|365`), navíc k super vzácnému vejci; v takovém
    balíčku je jistě aspoň jeden super vzácný tvor (`PACK_MIN`);
  - Zlatá truhla: když by jinak nedala nic, s šancí 10 % balíček (asi 5 % všech zlatých truhel, `CHEST_PACK`), klíč `zlata|n<truhla>`.
    Truhla Mudrlanta balíček nedává.
  - Čistý den (oddíl 77): do schématu 95 Blankytný balíček za každých 7 čistých dnů v řadě (`liga|cisty-RRRR-MM-DD`), od schématu 96
    občas **Pískový balíček** jen s běžnými tvory **bez vejce** (`liga|cisty-RRRR-MM-DD-karty`, `LEAGUE_PACKS.cistyk` s `egg: false`:
    `Nest.packEggs` = false, okno s pravidlem „Jen karty do Sbírky“, tlačítko Uložit karty do Sbírky až po otočení všech karet,
    `Nest.openPack` jen označí balíček otevřený a dá 5 karet do Sbírky, žádný tvor) a za milníky série 60, 120 a 360 čistých dnů
    v řadě Bronzový, Ametystový a Duhový balíček s vejcem (`-m60`, `-m120`, `-m360`, šance jako Tyrkysový, Vínový a Červený).
    Druh zůstává `liga` (klíče karet do 40 znaků zná server i Burza beze změny).
  - Karetní duel (oddíl [114](114-odmeny-za-duel.md)): za 7 výher v týdnu **Olivový balíček** jen s kartami bez vejce (`liga|duel-<pondělí>`, šance
    jako Pískový), za 75 výher ve čtvrtletí **Korálový balíček** i s vejcem (`liga|duel-RRRR-q1` až `q4`, šance jako Tyrkysový). Vzhledy jsou
    v `DUEL_PACKS`, Mudrlant je nenabízí.
- **Udělení**: jen s rozehraným Hnízdem (jako ostatní odměny). Mistrovství a ligu kontroluje `app.js` `nestPacks()` po každé hře,
  po načtení ligových sezón a chvíli po spuštění; podmínka trvá, takže kdo Hnízdo začne později, balíček dostane potom. Nový
  balíček oslaví karta s názvem podle barvy („Vínový balíček“) a obrázkem obalu.
- **Karty**: pět různých druhů losovaných při udělení ze semínka hráče a klíče (`packCards`): vzácnost 60 % běžný, 32 % vzácný, 8 %
  super vzácný tvor (legendární jen s `LEGEND_CHANCE`), aspoň jeden vzácný; super tvor přednostně ten, kterého hráč ještě nemá.
  Sváteční tvorové a druhy bez obrázků nepadají. Karty se uloží, takže se nedají přelosovat.
- **Stav**: `state.bal` = klíč → `{ d: den udělení, c: [5 druhů], o: den otevření, p: vybraná karta 0–4 }`. Čištění (`cleanPacks`)
  bere jen známé klíče, platné druhy a nejvýš 200 balíčků; `bal` se nezkracuje jako odměny `g`. Sloučení zařízení: klíče z obou
  (nic se nezdvojí); otevřený vyhrává nad neotevřeným; když se tentýž balíček otevřel na dvou zařízeních různě, platí dřívější
  (pak menší volba) a vejce (stejné id `packId`) i tvor, který se z něj už vylíhl, dostanou druh a vzhled podle ní (oddíl
  [109](109-karty-a-ochrana-serie.md)).
- **Otevření v Hnízdě**: neotevřené balíčky ukazuje cedulka s obalem vpravo nahoře ve scéně (pod cedulkami dalších míst, s počtem).
  Okno: obal balíčku se jemně kolébá a hráč ho roztrhne tahem prstem přes vršek (podrobnosti níž, **Obal a roztržení**); zatřese
  se, horní pruh se utrhne a odletí, tělo sjede dolů. Pak pět karet rubem nahoru vedle sebe:
  rub podle vzácnosti (`Cards.backOf`: běžný = Obyčejná, vzácný = Vzácná, super = Legendární), aktivní karta uprostřed, ostatní
  zešedlé (další vpravo vykukuje); přejetí prstem (řada s přichycením), šipky nebo klávesy. Klepnutí na aktivní kartu ji otočí
  stejnými fázemi jako nová karta tvora (`nest-reveal.js`: rub čeká a pulzuje, třes a záře, otočení, paprsky u vzácných); líc
  je hotová sběratelská karta ze Sbírky karet (podrobnosti níž, **Hotové karty v balíčku**). Vybrat jde jen otočenou kartu
  (vybírá se vejce, karty má hráč všechny); dokud nejsou otočené všechny, volba se potvrdí.
  Zavřené okno nic nevybere, balíček počká. Při „omezit pohyb“ se obal i karty jen prolnou.
- **Obal a roztržení** (6. 12. 2026): obal je obrázek od hráče, fóliový balíček se sovou Mudrlantem (`icons/hnizdo/balicek-obal.webp`,
  docs/OBRAZKY.md oddíl 65, `Pack.PACK_ART`), i v malých ikonkách (`packIcon`: cedulka v Hnízdě, oslava, okna Mistrovství tématu
  a Ligových sezón). Barvu má podle důvodu: celý obrázek včetně Mudrlanta přebarví CSS filtr třídy `.hn-pack-tint-<důvod>` (liga
  vínová = původní, mistrovství tématu smaragdové, série Kvízu dne ohnivá, série Dnešních otázek modrá, Zlatá truhla zlatá;
  `Pack.TINTS`; podle barvy se balíček i jmenuje). Nápis důvodu nad balíčkem zůstává jako podtitul (`view.from`). Obrázek je v obalu dvakrát (horní pruh a tělo, `clip-path` podél stejné
  klikaté čáry v 10 % výšky pod horním svárem, `Pack.TEAR_LINE`).
  - **Tah** (`nest-ui.js` `openPack` › `bindTear`, pointer events, prst i myš): tah musí začít v horním pásu obalu (do 30 % výšky,
    `TEAR_ZONE`), zleva doprava nebo zprava doleva (směr podle prvních 8 px, `data-pack-rip` r/l). Trhlina roste za prstem
    (`--hn-crack`), pruh se odchlipuje podle ujeté dráhy (`--hn-rip`, otáčí se kolem ještě přidržené strany), za prstem odletují
    malé cáry fólie (DOM, jen transform a opacity, nejvýš 19 naráz) a telefon krátce zabzučí (`navigator.vibrate`, je-li).
    Proměnné jen přes `style.setProperty` (přísná CSP). Po 65 % šířky (`TEAR_DONE`) se pruh utrhne a odletí ve směru tahu,
    balíček se zatřese a pokračují karty.
  - **Puštění dřív** (nebo tah přes tělo balíčku): pruh se vrátí, balíček se neotevře a nápověda „Táhni prstem přes vršek
    balíčku“ se znovu ukáže se zachvěním (`data-pack-hint="again"`). Klepnutí bez tahu, Enter a mezerník balíček otevřou rovnou
    (přístupnost). Dokud balíček nikdo netáhne, po čáře trhliny přejíždí světelná tečka (kudy táhnout).
  - **Omezit pohyb**: bez cárů, třesení, kolébání a tečky; tah funguje, po dotržení se obal jen prolne.
- **Co hráč dostane**: vejce vybraného tvora s druhem napevno (`openPack`; super tvor ze svého celoročního vejce). Do volného
  hnízda (s 2 dečkami na zahřátí), jinak do skladu, i nad limit skladu. Vejce z balíčku (`c.bal = 1`) ve skladu nikdy
  nevychladne a neroste, dokud mu hráč neuvolní místo a nevloží ho do hnízda.
- **Luxusní karta v balíčku** (6. 12. 2026): každá karta s šancí 1 % nesla luxusní styl (`bal.x`, los ze semínka a klíče při
  udělení); vybraný tvor ji dostane v dospělosti. Od 8. 12. 2026 zrušeno (`LUX_PACK = 0`, Luxusní nejvýš 0,01 %): nové balíčky
  luxusní kartu navíc nemají, dřív udělené si ji nechají. Podrobnosti v oddílu 24 (Luxusní, další cesty).
- **Sbírka karet** (6. 12. 2026, přání hráče): otevřený balíček dá hráči navíc **všech 5 karet** jako hotové sběratelské karty
  dospělé podoby druhu (bez živého tvora). Volba vejce zůstává beze změny. Logika `nest.js` (`packCollection`, `fillCollection`,
  `cleanCollection`, `mergeCollection`, `collectionList`, `sbCardData`), los stylu `nest-cards.js` (`packCardRoll`), album
  `nest-album.js` (`albumTabs`, `collectionHtml`) a `nest-ui.js` (`openAlbum(tab)`), testy `tests/nest-balicek.test.js`,
  `tests/nest-karty.test.js`, `tests/e2e-nest-balicek.test.js`.
  - **Los**: styl ze semínka hráče, klíče balíčku a pořadí karty (`<klíč>|sbirka|<k>`), stejné na všech zařízeních. Vzácnost stylu
    podle šancí tvora jako u běžných karet (`CLASSES`, `classOf` podle vzácnosti druhu; forma sovy vzácnost nemění), **bez pojistky**
    (karty sbírky se do ní nepočítají, pojistka zůstává jen pro karty tvorů). Vaječné styly ne. **Luxusní karta balíčku** (`bal.x`)
    je ve sbírce rovnou luxusní kartou v tom stylu **a k tomu** ji vybraný tvor dál dostane v dospělosti (rozhodnutí: hráč o nic
    nepřijde, sbírka ukáže luxusní kartu hned). **Forma**: sova s barevnými formami (puštík, výreček, sova pálená, puštík bělavý)
    dostane formu losem podle skutečné četnosti (`OWL_FORMS`, bez vymyšlené Měsíční), ostatní druhy (i super tvorové) jsou
    v původní barvě. Póza ze semínka a klíče karty.
  - **Stav**: `state.sb` = `<klíč balíčku>#<pořadí 0–4>` → `{ sp druh, s styl, c forma (jen když není Původní), d den otevření }`.
    Karty se uloží (pozdější změna tabulek je nezmění). Čištění: jen platné klíče, známé druhy, styly karet, formy, které druh má;
    nejvýš `SB_MAX` = 1000 karet z balíčků (200 balíčků × 5), zůstanou nejnovější. Koupené a vyměněné karty se nepočítají, mají jen
    pojistku `SB_OWN_MAX` = 2000. Sloučení zařízení: klíče z obou, stejný klíč jednou (dřívější
    den, pak menší zápis), takže se nic nezdvojí. **Zpětně**: balíčky otevřené před sbírkou se doplní při usazení (`settleCards`,
    stejný los, den = den otevření), hráč o karty nepřijde.
  - **Karta**: kreslí ji `nest-card.js` jako dospělý druh (`ck: 'b'`): jméno druhu, latinsky, fakt, talent druhu; vlastnosti,
    povaha a obor nejsou (žádný tvor je nezažil). Místo „Vylíhl se“ „Z balíčku“ a den otevření, poznámka „Sběratelská karta
    z balíčku karet.“, v novinách titulek „Z balíčku karet: …“, v pasu Původ „Balíček karet“.
  - **Výsledek otevření**: pod větou o vejci „Všech 5 karet z balíčku přibylo do Sbírky karet v Albu.“ a tlačítko Sbírka karet
    (otevře Album na té záložce). Obal balíčku a roztržení se nemění.
  - **Album sbírky má dvě záložky**: **Mí tvorové** (dosavadní obsah, karty vychovaných tvorů) a **Sbírka karet** (karty z balíčků).
    Ve sbírce jen nasbírané karty od nejvzácnějšího stylu, pak od nejvzácnějšího druhu, pak podle druhu; **žádné „X z Y“** ani
    prázdná místa za chybějící druhy (tvorové budou přibývat), nad albem jen „Nasbírané karty: N · z balíčků, Burzy a výměn“. Stejné
    sběratelské album (`nest-binder.js`, mezipaměť `balicky`), klepnutí kartu zvětší (bez tlačítka Karta, karta nemá tvora).
    Prázdná sbírka: „Zatím tu žádná karta není. Karty přibývají z balíčků karet: z každého otevřeného balíčku sem přijde všech 5 karet.
    Další koupíš na Burze nebo vyměníš s kamarádem.“
  - **Hotové karty v balíčku** (6. 12. 2026, přání hráče: ať balíček působí jako opravdový balíček karet): líc každé z 5 karet
    je přesně ta karta, která přibude do Sbírky karet, kreslená `nest-card.js` v losovaném stylu (rám, pozadí, tvor ve formě a póze,
    jméno, sériové číslo, luxusní materiál). Data dává `nest-pack.js` `previewCards`: kopie stavu s dnešním dnem otevření,
    `fillCollection` a `sbCardData`, takže styl, forma, póza, číslo i LIST Č. jsou totožné s kartou ve sbírce po otevření (test
    `tests/nest-balicek.test.js`, v prohlížeči styl a číslo líce proti `state.sb`). Stav se tím nemění.
    - **Kreslení předem** (`nest-ui.js` `openPack` › `prepFaces`): hned po otevření okna, během čekání na roztržení, jedna karta po
      druhé s pauzou (`requestIdleCallback`), během tahu prstem se čeká; plátno 1080 × 1512 se zmenší na šířku karty podle hustoty
      pixelů a uloží jako WebP (`blob:` URL, uvolní se při dalším balíčku). Do nakreslení je na líci zástupce (dřívější líc: tvor na
      barevném přechodu se štítkem vzácnosti tvora a jménem); otočení vždy počká na nakreslený líc (`nest-reveal.js` `ready`, oddíl 118).
    - **Štítky pod kartami** (aktivní karta, jeden řádek bez přetečení): vzácnost stylu karty (Obyčejná karta až Luxusní karta,
      barvy `.hn-tier` jako v okně karty) až po otočení, vzácnost tvora (Běžný, Vzácný, Super vzácný, Legendární tvor) i před ním
      (rub ji napoví). Karta v luxusním stylu má dál kovový odlesk (`.hn-reveal-sheen`), i když styl padl losem.
    - **Texty**: nahoře stále zvýrazněné pravidlo „Z balíčku si vybereš jen jedno vejce“ (data-pack-rule, 7. 12. 2026), pod ním úvodní věta „Všech 5 karet přibude do Sbírky karet.“ (1 řádek na
      360 px), po otočení „Klepnutím kartu zvětšíš. Přejeď prstem na další kartu.“, tlačítko „Vejce tohoto tvora: <druh>“; při
      potvrzení je otázka ve větě nad kartami a dole jen „Ještě ne“ a „Ano, toto vejce“ (okno se nezvětší). Pod obalem „Všech 5 karet
      přibude do Sbírky karet. Jednoho tvora si vybereš jako vejce.“
    - **Zvětšení**: klepnutí na otočenou aktivní kartu ji zvětší jako v albu (`nest-binder.js` `zoomHtml` s tlačítkem „Zpět ke
      kartám“, otáčení prstem `nest-tilt.js`, živé vrstvy nejvzácnějších stylů); Escape nebo Zpět ji vrátí. Přejíždění řadou se
      nemění (klepnutí na neaktivní kartu ji jen přisune doprostřed). Zvětšená karta bez druhého tlačítka má tlačítko zpět přes celou
      šířku (i ve Sbírce karet v albu).
    - **Velikost**: výšku řady (`--hn-pack-h`) dopočítá `fitRow` tak, aby se okno vešlo bez posouvání a karta byla co největší
      (nejvýš 78 % šířky řady, další karta vykukuje): na 360×640 asi 223 × 312 px, na 390×780 asi 247 × 346 px; přepočet při změně
      velikosti okna. Snímky `tests/e2e-nest-balicek.test.js` (skutečné obrázky tvorů, 360×640 světle, 390×780 tmavě).
  - **Album stylů**: styly ze sbírky jsou **objevené styly** (zapíšou se do `state.ka`, `cardAlbum` je ukáže), takže se počítají
    i do milníku 50 stylů (luxusní karta). Styl, který hráč má jen ve sbírce, ukáže v kapse kartu ze sbírky.
