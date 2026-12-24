## 35. Kožené album, přeskládání karet a vlastní alba (6. 12. 2026)

Přání hráče (snímek z telefonu: „Album vzhledově pořád nevypadá vůbec tak hezky, jak jsem chtěl, je to jenom načrtnuté“, „ať si
hráč může v albu karty přeskládávat přetažením, jak chce“, „ať je možné vytvořit ještě další vlastní album, které si hráč pojmenuje,
jak chce“). Logika `nest.js` (oddíl „Oddíl 35“: `cleanAlbums`, `mergeAlbums`, `arrange`, `albumOrder`, `setAlbumOrder`,
`autoAlbumOrder`, `createAlbum`, `editAlbum`, `deleteAlbum`, `albumCard`), HTML `nest-album.js` (`albumTabs`, `orderedCards`,
`albumHtml`, `menuHtml`, `formHtml`, `pickHtml`), kniha a přetahování `nest-binder.js`, okno `nest-ui.js` (`openAlbum`,
`openAlbumForm`, `openAlbumDelete`), styly `src/input.css` (`.hn-book*`, `.hn-binder*`, `.hn-pocket*`, `.hn-drag*`), obrázky
`docs/OBRAZKY.md` oddíl 66, testy `tests/nest-album-poradi.test.js` a `tests/e2e-nest-album.test.js`.

- **Vzhled** (místo „náčrtu“ s čárkovaným rámečkem): okno přes celou výšku na dřevěném stole (světle světlý dub, tmavě tmavý ořech
  a nad albem teplé světlo lampy). **Kožené desky** v barvě alba (textura kůže v jasu, barvu dává `--hn-leather`), tmavší hřbet,
  prošití po obvodu, čtyři **mosazné rohy** (`album-roh.webp`). **Kroužková vazba**: mosazná mechanika se třemi kroužky
  (`album-krouzky.webp`) prochází dírkami v levém okraji listu (poloha a velikost se dopočítá podle listu). **List** z krémového
  kartonu (`album-list.webp`) se stínem kroužků, pod ním hrany dalších listů, dole vytištěné **číslo strany** (~ 3 ~). **Kapsy**:
  průhledná fólie s leskem, horní okraj kapsy s výřezem na palec, svařené okraje, karta se stínem; u vzácných stylů dál třpyt.
  Tmavě je list pod lampou (teplejší, k okrajům šero) a kůže tmavší. Listování mosaznými knoflíky, mezi nimi **Strana N z M**
  a knoflík nabídky. Album stylů karet má stejnou knihu (bez záložek a titulního listu).
- **Titulní list**: před první stranou (šipka zpět, „Titulní list“) zlatý erb (`album-erb.webp`) s názvem alba, znak Mudrlanta,
  „Hnízdo · sběratelské album“ a počet karet. Při otevření Alba sbírky se kožené desky s erbem **otevřou** (přetočí se kolem kroužků,
  jen ozdoba, nic neblokuje; při „omezit pohyb“ ne). Prázdné album ukáže zavřené desky s erbem a papírovým štítkem s textem.
- **Otočení listu**: list se ve 3D přetočí kolem kroužků (`rotateY`, osa v dírkách), ve druhé polovině je vidět rub listu (holý
  karton), na listu pod ním stín, který zmizí; zpět se list přiletí zleva. Jen transform a opacity, při „omezit pohyb“ prolnutí.
- **Záložky** (místo přepínače): kožené záložky vyčnívající nad horní okraj desek, každá v barvě svého alba (Mí tvorové lahvově
  zelená, Sbírka karet vínová, vlastní alba svou barvou), vybraná je vytažená a podtržená zlatou nití; nakonec papírová záložka
  **+ Nové album** (do 10 alb). Když se záložky nevejdou, řada se posouvá do strany (stránka ne).
- **Přeskládání přetažením** (vestavěná i vlastní alba; Album stylů zůstává podle vzácnosti): kartu stačí **podržet ~300 ms**
  (prst i myš), zvedne se (lehce natočená, stín, telefon krátce zabzučí) a jde za prstem; ostatní karty se plynule **posunou**
  (vložit a posunout, prázdná kapsa svítí). U **okraje listu** chvíli podržet a list se otočí na další nebo předchozí stranu (okraj
  zazáří). Puštěním se pořadí uloží. **Klepnutí** dál kartu zvětší a **přejetí** dál listuje (pohyb do 300 ms podržení je přejetí);
  puštění karty ji nezvětší; Escape přetahování zruší. Volba **Seřadit automaticky** v nabídce alba vrátí dnešní řazení (Mí tvorové:
  hnízdo, les a řada vývoje tvora; Sbírka karet od nejvzácnějšího stylu; vlastní album podle Mých tvorů, pak Sbírky karet).
- **Nové karty po přeskládání**: nová karta tvora, který už v albu je (třeba karta fáze nebo karta po vylíhnutí), přijde hned za
  jeho poslední kartu, ať řada vývoje zůstane pohromadě; jinak na konec.
- **Vlastní alba**: záložka + Nové album otevře formulář: název (nejvýš 24 znaků, mezery se ořežou a sloučí, povolená písmena, číslice
  a běžná interpunkce jako u jmen tvorů; filtr nevhodných slov repo nemá, alba vidí jen hráč) a barva kožených desek ze šesti
  (Lahvově zelená, Vínová, Půlnoční modrá, Oříšková, Medová, Švestková). Album je jen **výběr**: karta se nekopíruje, může být ve
  více albech. **Přidání**: přetažením karty na záložku vlastního alba (záložka svítí) nebo u vyjmuté karty **Přidat do alba**
  (seznam vlastních alb se zaškrtnutím, klepnutí přidá či vyjme, i Nové album, kam se karta hned přidá). Ve vlastním albu má vyjmutá
  karta i **Vyjmout z alba**. Nabídka vlastního alba: Seřadit automaticky, velikost karet, **Přejmenovat a barva desek**, **Smazat
  album** (potvrzení „Karty zůstanou v Mých tvorech a ve Sbírce karet, zmizí jen tohle album.“). Stropy: 10 alb, 300 karet v albu
  (počítají se jen karty, které jsou vidět, oddíl [109](109-karty-a-ochrana-serie.md)).
- **Karty vzpomínek v albech nejsou** (přání hráče 11. 12. 2026): karty tvora, který je ve Vzpomínkách (vypuštěný, odletěný,
  předaný, vychladlé vejce), se neukazují v Mých tvorech ani ve vlastních albech, ať tam nejsou „mrtvé“ kapsy. Do vlastního alba jde
  vložit karta tvora (klíč `t:<id>` nebo `t:<id>:<karta>`) i karta ze Sbírky karet (`b:<klíč>`); když tvor odejde do Vzpomínek,
  jeho klíč ve vlastním albu **zůstane v datech** (přeskládání ani Seřadit automaticky ho nesmažou, nepočítá se do počtu karet na
  deskách), jen se nekreslí. Vrátí-li se tvor (výměna zpět), karta je zase na svém místě, tedy za kartou, za kterou byla. Kartu tvora ve Vzpomínkách do alba přidat
  nejde (`Nest.albumCard`: „Karta tvora ve Vzpomínkách do alba nejde.“). Karty ze Sbírky karet jsou samostatné a zůstávají vždy.
  Vlastní vypuštěné a odletěné tvory jde rozkliknout ve **Vzpomínkách** (oddíl 24, Karta vzpomínky).
- **Velikost karet**: výchozí rozvržení jako dosud (3 × 3, když jsou karty skoro stejně velké jako při 2 × 3); v nabídce **Velké
  karty: 4 na stranu** (2 × 2) pro čitelnost, pamatuje si jen zařízení (`localStorage` `mudrlant.nestAlbumBig`, v try/catch).
- **Stav** `state.ab` (nepovinný, verze uložení se nemění): `o.tvorove` a `o.sbirka` = `{ k: [klíče karet], t: čas úpravy }`
  (prázdné `k` = automaticky), `v.<id>` = `{ n název, c barva, k: [klíče], t úprava, z založení }`, `x.<id>` = čas smazání.
  Klíč karty `t:<id tvora>`, `t:<id>:<e|f1–f4>` (karta vejce či fáze), `b:<klíč Sbírky karet>`. **Čištění**: jen platné klíče
  a id, bez opakování, pořadí nejvýš 3000 klíčů, alba nejvýš 10 (nejstarší zůstanou), karty v albu nejvýš 300, název přes stejný
  filtr, neznámá barva = zelená, náhrobků nejvýš 60. Karty, které už nejsou (předaný tvor, ořezaná sbírka), se nezobrazí a při další
  úpravě alba zmizí. **Sloučení zařízení**: pořadí každého vestavěného alba i každé vlastní album celé z **novější úpravy**; smazání
  vyhraje nad starší úpravou (album se po sloučení nevrátí), novější úprava na jiném zařízení nad smazáním. Pořadí se synchronizuje
  s Hnízdem do účtu (`bonus-sync.js`, schéma beze změny).
- **Co zůstává**: Album stylů karet (mosazný štítek „Album stylů N“ v záhlaví), řada vývoje tvora, zvětšení a otáčení karty,
  tlačítko Karta do profilu, prázdná sbírka s větou, odkud karty přibývají, a **žádný celkový počet druhů** („z kolika“).
