## 24. Styly karet: padání, vzácnosti a leštění (30. 11. 2026)

Hráč schválil systém padání a vylepšování stylů sběratelské karty podle návrhu `system-karet.md` (logika `nest-cards.js`, napojení
`nest.js` „Oddíl 24“, kreslení stylů 6–30 `nest-card-styles.js`, okna `nest-cards-ui.js` a `nest-ui.js`, styly `src/input.css`,
testy `tests/nest-karty.test.js` a `tests/e2e-nest-karty.test.js`). Styl je jen vzhled: nic nepřidává, v soutěžích nehraje roli,
nekupuje se a nic se neztrácí.

- **Mudrlant na rubu** (přání hráče 6. 12. 2026): logo uprostřed rubu má pevnou barvu obleku sladěnou s rubem, ne barvu z Nastavení
  (`Cards.BACK_LOGO`, `backOf(tier).logo`, obrázek s `data-keep`, look-robes.js ho nepřebarví): Základní vínová, Obyčejná černá,
  Neobvyklá zelená, Vzácná modrá, Epická fialová, Legendární zlatá, Extrémně vzácná růžová, Neuvěřitelně vzácná bílá, Mega vzácná
  fialová, Luxusní zlatá.
- **30 stylů** podle návrhů 1–30 (styly 1–5 v `nest-card.js`, 6–30 v `nest-card-styles.js`, kreslí se plátnem 1080 × 1512 ze
  skutečných dat tvora; CSS efekty návrhů napodobuje plátno: šum a zrno, rastr novin, plakátování linorytu, křížkový steh, lavírování,
  rozmazání skla, Voroného vitráž a mozaika, hologram s barevným posunem, ražba, záře). Nová písma (Abril Fatface, Old Standard TT,
  Kalam, Patrick Hand, Shantell Sans, Bebas Neue, Playfair Display, UnifrakturMaguntia, Lilita One, JetBrains Mono, Fredoka, Comfortaa,
  Dancing Script, Chakra Petch, Rubik) jsou nezměněná woff2 z Google Fonts pod SIL OFL 1.1 (`licence.html`, `licence.js`,
  `fonts/OFL.txt`) a načtou se jen pro styl, který se právě kreslí.
- **Mega vzácná (1. 12. 2026, přání hráče)**: nová nejvyšší, 9. vzácnost s 5 styly 31–35 (`nest-card-mega.js`): **Kosmická
  mlhovina** (temný kovový rám se zářícími souhvězdími, průhled do vesmíru se spirální galaxií; výrazně jiná než 29 Kosmický klenot:
  žádné zlato ani planety), **Zrcadlový labyrint** (stříbrný rám, nekonečné odrazy), **Bouřkové nebe** (tvor na vrcholu skály nad
  mraky, blesky, kované stříbro s bouřkovými krystaly), **Duhový vodopád** (tvor na mechové skále pod vodopádem s duhou, rám z mechu,
  květin a perel) a **Strom života** (zlatý strom, kořeny a větve tvoří rám, drahokamy místo plodů). Pozadí s rámem a ornamenty jsou
  malované podklady z ElevenLabs (`icons/karty/mega-*.webp`, 1080 × 1512, prompty `docs/OBRAZKY.md` oddíl 58, načtou se líně, ne
  v předem ukládaných souborech `sw.js`); tvora, duhový štítek Mega vzácná, jméno, vlastnosti (hvězdy, kosočtverce, blesky, perly,
  drahokamy), talent a obor kreslí plátno přes ně na panelech, jako u ostatních stylů. Šance: běžná sova **1 : 6 667** (0,015 %; do 8. 12. 2026 1 : 20 000, 0,005 %),
  vzácná sova 1 : 5 000, super tvor 1 : 2 500, vzácná barva 1 : 1 250, třpytivá barva či vzor 1 : 333 (0,3 %); ubrala se jen
  Extrémně vzácné (0,08 → 0,075, 0,3 → 0,28, 0,7 → 0,66, 1,2 → 1,12, 3,5 → 3,2), ostatní vzácnosti beze změny, každý sloupec 100 %.
  Okno Šance ukáže malé šance na tisíciny a „1 : 6 667“ (`CardsUi.odds`). **Pojistka na ni neplatí, leštěním nejde.** Štítek je
  duhový přechod (`.hn-tier-mega`). **Odhalení** je nejdramatičtější: po klepnutí karta potemní, za tmou se otočí, vybuchne duhové
  světlo, pak duhové paprsky, jiskry a duhový nápis MEGA VZÁCNÁ (`.hn-reveal-dark`, `.hn-reveal-burst`, jen transform a opacity, při
  „omezit pohyb“ jen prolnutí). **V okně karty** (vrstvy nad plátnem): galaxie se pomalu otáčí a hvězdy v rámu blikají, přes zrcadla
  přejíždí odlesk, občas blikne blesk a krystaly jiskří, voda teče a duha se třpytí, listí se třpytí a drahokamy pulzují; sdílený
  PNG je statický se statickými jiskrami. Vývojář je vybere v mřížce stylů a ukáže v odhalení jako ostatní.
- **Víc stylů v každé vzácnosti (6. 12. 2026, přání hráče)**: 30 nových stylů kreslených jen kódem (žádný obrázek, žádné kredity),
  čísla 46–75 (36–45 mají vaječné styly). Základní 46–50 jsou další scény jediné šablony Základní v `nest-card-styles.js` (Hory,
  Moře, Sníh, Pole, Noc). Ostatní jsou v `nest-card-more.js` se společnou kostrou (štítek vzácnosti, okno nebo záře tvora, jméno,
  podtitul, dva panely s vlastnostmi a talentem): Obyčejná 51–55 Modrotisk, Kostkovaný ubrus, Origami, Školní tabule, Lidový ornament;
  Epická 56–60 Kaleidoskop, Neonová noc, Modrý porcelán, Paví pera, Papírové lucerny; Legendární 61–65 Opál, Smaragdová fólie,
  Ohňostroj, Zlatý list, Duhový hranol; Extrémně vzácná 66–70 Lávový proud, Svítící hlubina, Ledovcová jeskyně, Korálový útes,
  Fata morgána; Neuvěřitelně vzácná 71–75 Černá díra, Zatmění Slunce, Supernova, Prstence Saturnu, Kometa. Nové Extrémně
  a Neuvěřitelně vzácné styly mají v okně živou vrstvu `glint` (jiskry v rozích a u tvora, občas přejede lesk). Počty stylů:
  Základní 5 → 10, Obyčejná 5 → 10, Neobvyklá 5, Vzácná 4, Epická 3 → 8, Legendární 3 → 8, Extrémně vzácná 3 → 8, Neuvěřitelně
  vzácná 2 → 7, Mega vzácná 5. Šance vzácností se nemění, styly uvnitř vzácnosti mají stejnou šanci; Album stylů je bere z tabulky.
- **Velké rozšíření: 117 malovaných stylů (25. 12. 2026, přání uživatele)**: čísla 127–243, stylů karty je teď 215. Každá vzácnost má
  vlastní kostru, ať jde poznat na první pohled:
  - Základní 216–235 (šablona Základní, scéna je malovaný obrázek okna): Jezero, Řeka, Pláž, Poušť, Ostrov, Zahrada, Jabloňový sad, Vinice, Mokřad, Skalní město, Jeskyně, Déšť, Duha, Mlha, Svítání, Soumrak, Jaro, Léto, Podzim, Zima.
  - Obyčejná 196–215 (dva papírky a jméno na proužku papíru): Pohlednice, Stará jízdenka, Trhací kalendář, Rodinný recept, Notový papír, Křížovka, Dopis v obálce, Kartonové divadlo, Korková nástěnka, Milimetrový papír, Filmový pás, Rodinné album, Sešit se samolepkami, Křídou na chodníku, Vodovky, Krabička knoflíků, Prošívaná deka, Džínovina, Rozsypané puzzle, Stavebnice.
  - Neobvyklá 181–195 (řemesla, jeden široký panel): Glazovaná keramika, Ražená kůže, Proutěný košík, Macramé, Kované železo, Kachlová kamna, Zdobený perník, Batika, Plstěná krajina, Říční oblázky, Včelí vosk, Papírové spirály, Barevný písek, Lidová řezba, Smaltovaná cedule.
  - Vzácná 171–180 (panel s dvojitou linkou): Staré divadlo, Kresba tuší, Zlatý herbář, Leknínové jezírko, Zlatě spravené, Secesní zahrada, Antická freska, Astroláb, Terárium, Hrací strojek.
  - Epická 159–170 (panel se svítícím okrajem): Čarodějova věž, Vesmírná stanice, Vzducholoď, Stínohra, Sklárna, Hvězdárna, Noc v Benátkách, Vesnice v korunách, Růžový labyrint, Vílí mýtina, Trpasličí důl, Zenová zahrada.
  - Legendární 147–158 (zlatý svítící rám, jiskry): Mystický ostrov, Pirátský poklad, Rytířský hrad, Zapomenutá pyramida, Vikinská loď, Divoký západ, Olymp, Tisíc a jedna noc, Kamenný kruh, Kapitánova ponorka, Noční expres, Ztracený pravěk.
  - Extrémně vzácná 127–133 (růžový rám, vlastní pohyb): Duhový pramen, Vlnitý kaňon, Nebeské zrcadlo, Levandulový soumrak, Javorový oheň, Půlnoční slunce, Zářící příliv.
  - Neuvěřitelně vzácná 134–146 (tyrkysový rám s drahokamy, vlastní pohyb): Světluščí les, Křišťálová jeskyně, Ledový palác, Skleník orchidejí, Srdce lastury, Oáza pod hvězdami, Zlatý les, Sněžítko, Mýdlové bubliny, Balónové ráno, Duhový most, Ohnivé květy, Skleněná vlna.
  - Luxusní 236–240: Diamant, Lapis lazuli, Damašková ocel, Černá perleť, Císařský nefrit.
  - Mega vzácná 241–243 (malovaný rám): Královská klenotnice, Měsíční palác, Chrám živlů.

  Kreslí je `nest-card-obrazy.js` (tabulky `TOP`, `ROW` a `PAPER`), Základní `nest-card-styles.js`, Luxusní `nest-card-luxus.js` a Mega
  `nest-card-mega-dalsi.js`. Pohyb v okně karty jsou společné vrstvy `.hn-live-obr-*` (pára, prach, hvězdy, světlušky, listí, sníh,
  okvětí, bubliny, zlato, jiskry, živly), jen transform a opacity, při „omezit pohyb“ stojí. Podklady a prompty
  `docs/obrazky/116-nove-karty.md`. Počty stylů: Základní 30, Obyčejná 30, Neobvyklá 25, Vzácná 20, Epická 20, Legendární 20, Extrémně
  vzácná 15, Neuvěřitelně vzácná 20, Mega vzácná 20, Luxusní 15. **Šance vzácností se nemění**, styly uvnitř vzácnosti mají stejnou
  šanci a karty, které hráči už mají, zůstaly. Zároveň písma Lilita One a Fredoka, která nemají č, ě, ř, ň, zastoupilo na kartách
  Baloo 2, takže jména už nejsou napůl náhradním písmem. Schéma 117 přidává styly do katalogu dárků od Mudrlanta.
- **Dalších dvanáct Mega vzácných (25. 12. 2026, přání uživatele)**: styly 115–126 v `nest-card-mega-dalsi.js`, Mega vzácných je
  teď 17. **Dračí poklad** (rám z dračích šupin s rubíny ve zlatých drápech), **Létající ostrovy** (mramor, květiny, ostrovy
  s vodopády), **Ztracená Atlantida** (bronz s perlami, potopené město), **Stroj času** (mosazná kola, zářící prstenec), **Houbový
  hvozd** (svítící houby), **Kouzelná knihovna** (svíčky ve vzduchu), **Noc třešňových květů** (měsíc a most), **Alchymická dílna**
  (lektvary v rámu), **Chrám slunce** (zlato a lapis), **Cukrové království** (lízátka), **Brána světů** (led vlevo, láva vpravo)
  a **Noční karneval** (žárovky, ruské kolo). Podklady `icons/karty/mega-*.webp` (`docs/obrazky/114-dalsi-mega-karty.md`), kostra
  z `nest-card-mega.js` (`C.MEGA_KIT.drawMega`), vlastní tvar značky vlastností u každého stylu (mince, obláček, lastura, ozubené
  kolo, houba, kniha, květ, baňka, slunce, lízátko, krystal, hvězda) a vlastní živá vrstva v okně karty (`LIVE`, `.hn-live-dragon`
  až `.hn-live-fair`: stoupající jiskry a bubliny, padající lístky a konfety, světlo na prstenci, blikající žárovky, vír v bráně).
  **Celková šance na Mega vzácnou se nemění**, styly uvnitř ní mají stejnou šanci. Karty, které hráči už mají, zůstaly. Schéma 116
  přidává styly do katalogu dárků od Mudrlanta.
- **Další Neobvyklé a Vzácné (7. 12. 2026)**: 11 stylů kreslených jen kódem (žádný obrázek, žádné kredity) v `nest-card-dalsi.js`
  na stejné kostře jako `nest-card-more.js` (`C.MORE_KIT`), čísla 104–114 (86–103 mají vaječné styly). Neobvyklá 104–108, řemeslné
  materiály: **Intarzie** (javorová dýha, kompasová růžice, ořechová cedulka se jménem), **Terakota** (pálená hlína, černý pás
  s meandrem, vavříny a palmety), **Sgrafito** (psaníčková bosáž, vlysy, vápenný pás se jménem), **Tepaná měď** (důlky po kladívku,
  patina, nýtovaný okraj a průzor), **Pletený svetr** (očka pleteniny, norské hvězdy, pruhy). Vzácná 109–114, o stupeň bohatší:
  **Paličkovaná krajka** (síťka, pikoty a krajkový ubrousek kolem okna na modrém sametu), **Filigrán** (stříbrné drátky, spirály
  a zrnka na petrolejovém sametu), **Lakovaná skříňka** (černý lak se zlatým práškem, větve švestky, rumělkový rám), **Tapiserie**
  (tkaná rudá půda s tisícem kvítků, modrý ostrůvek, stromy, prapor se jménem), **Hedvábný šátek** (kašmírový vzor, lesk záhybů,
  tyrkysová bordura), **Malachit** (pruhované uzliny, zlacený rám s mušlemi). Bez živé vrstvy (ta je až od Extrémně vzácné). Počty
  stylů: Neobvyklá 5 → 10, Vzácná 4 → 10, ostatní beze změny; šance vzácností se nemění. **Staré karty si styl nechají**: styl
  se losuje jen jednou a hned uloží (`c.card`, `c.kr.r`, `c.kr.s`, karty vajec a fází `c.ke`, Sbírka karet `state.sb`), usazení
  ani sloučení zařízení už uložený los nepřelosuje; nové styly jsou na konci tabulky, staré si v seznamu vzácnosti drží pořadí.
  Jiné budou jen nové losy a nabídka leštění, která ještě nebyla vybraná. Katalog stylů pro dárky správce (`nest_admin_catalog()`
  v `supabase/schema.sql`) zná nové styly po novém spuštění schématu. Testy `tests/nest-karty-dalsi.test.js`.
- **Luxusní (6. 12. 2026, přání hráče)**: samostatná nejvyšší, 10. vzácnost (id `luxus`) s 10 styly 76–85 (`nest-card-luxus.js`):
  **Černý chrom, Zlato, Stříbro, Platina, Obsidián, Perleť, Růžové zlato, Karbon, Mramor se zlatem, Titan**. Střídmé a minimalistické,
  bez postav a figur: fotografický podklad materiálu (`icons/karty/luxus-*.webp`, `docs/OBRAZKY.md` oddíl 64, vlastní sada
  promptů, ne kreslený styl her; načte se líně), dvojitý vlasový rám s kosočtverci v rozích, nahoře LUXUSNÍ a název materiálu
  (Cinzel), tvor s měkkým stínem, jméno kovovým přechodem (Cormorant), jemný panel s vlastnostmi jako kovové kosočtverce, talentem
  a oborem. Šance **0,01 % (1 : 10 000) u každého tvora stejně**; ubralo se jen 0,01 z nejběžnější vzácnosti sloupce (Základní
  55 → 54,99, 35 → 34,99, 20 → 19,99, 10 → 9,99, u třpytivé Obyčejná 5 → 4,99), ostatní vzácnosti beze změny, každý sloupec 100 %.
  Pojistka na ni neplatí, leštěním nejde. Štítek šampaňský kovový přechod (`.hn-tier-luxus`). **Rub**: černý klavírní lak se
  zlatými vločkami (`icons/textury/karta-rub-luxus.webp`, č. 2016) s pomalejším třpytem. **Odhalení** je schválně elegantnější
  a tišší než u Mega vzácné: žádné paprsky, déšť ani stoupající jiskry; karta při otočení potichu ztmavne (`.hn-reveal-hush`), přes
  líc pomalu přejedou dva kovové odlesky (`.hn-reveal-sheen`) a nápis LUXUSNÍ má kovový přechod; při „omezit pohyb“ jen prolnutí.
  V okně karty živá vrstva `lux`: široký a úzký kovový odlesk přejedou jednou za devět vteřin (při „omezit pohyb“ klidný šikmý lesk).
  **Další cesty k Luxusní kartě (6. 12. 2026, rozhodnutí majitele)**, logika `nest.js` (oddíl 24, `settleLux`, `useLux`), pravidla
  `nest-cards.js` (`LUX_ALBUM`, `LUX_PACK`, `luxStyle`, `packLux`, `c.kr.x`), okna `nest-cards-ui.js` (`luxLineHtml`, `luxGiftHtml`,
  `luxPickHtml`) a `nest-ui.js` (`openLuxGift`, `openLuxPick`, `openReveal` s `lux`), testy `tests/nest-karty.test.js`,
  `tests/nest-balicek.test.js`, `tests/e2e-nest-album.test.js`, `tests/e2e-nest-balicek.test.js`:
  - **Milník Alba stylů: 50 objevených stylů** = jednorázová luxusní karta. Počítají se objevené styly v Albu stylů (`state.ka`
    a karty tvorů, i vaječné styly a vyleštěné styly karet vajec a fází), **luxusní se nepočítají** (`Cards.albumLuxCount`);
    dosažitelných je 102 (`Cards.ALBUM_REACHABLE`: 76 neluxusních běžných a 26 neluxusních vaječných stylů, od 7. 12. 2026). Udělí se při usazení
    pod idempotentním klíčem `lux|album50` (`state.lx['lux|album50'] = { d }`). Hnízdo ji jednou oslaví (okno s rubem Luxusní
    a pomalým kovovým odleskem, „Objeveno 50 stylů karet!“, tlačítka Později a Vybrat tvora; `n: 1` = ohlášená). Hráč pak vybere
    **jednoho dospělého tvora** (doma i v lese, ne vzpomínku; po 6 na stránce, bez posouvání okna), styl se **vylosuje** ze semínka
    a klíče, přednostně luxusní styl, který hráč ještě nemá (výběr stylu by byl další okno navíc). Karta se tvorovi přidá do sbírky
    stylů (`c.kr.x = [{ k: 'lux|album50', d, s }]`), nasadí se a odhalí stejně jako Luxusní z losu (rub, ztmavnutí, kovový odlesk);
    místo šance věta „Odměna za 50 objevených stylů karet.“ Když hráč dá Později, v Albu stylů čeká tlačítko „Luxusní karta čeká:
    vyber tvora“. Do milníku ukazuje Album stylů pod počtem řádek s tenkým kovovým ukazatelem „Objeveno 37 z 50: pak luxusní karta“.
  - **Sloučení zařízení**: záznam `lx` se sjednotí (udělená jen jednou); použitá vyhrává nad nepoužitou; když ji dvě zařízení použila
    u různých tvorů dřív, než se potkala, platí dřívější den, pak menší id tvora, a u druhého tvora karta zmizí (`luxReconcile`: styl
    zmizí ze sbírky, pokud ho karta nemá odjinud, a nasadí se nejvzácnější zbylý styl). Luxusní karta, kterou
    tvor dostal u předchozího hráče, má svůj klíč `lux|od|…` (oddíl [109](109-karty-a-ochrana-serie.md)) a zůstane mu vždycky. Viděné odhalení na kterémkoli zařízení = viděné.
  - **Balíček karet** (od 8. 12. 2026 zrušeno, přání hráče: Luxusní je nejvzácnější, nejvýš 0,01 %): dřív každá karta s šancí 1 %
    (`LUX_PACK = 0,01`) nesla luxusní styl. Teď je `LUX_PACK = 0`, karta balíčku je luxusní jen se šancí stylu tvora (0,01 %)
    a nové balíčky `bal.x` nemají. Balíčky udělené dřív si luxusní kartu nechají a vše níž pro ně platí dál. Los byl ze semínka, klíče
    balíčku a pořadí karty (`packLux`) při udělení a uloží se do balíčku (`bal.x`: pořadí karty → styl), takže se nedá přelosovat
    a starší balíčky ho nemají. Líc karty má tmavé pozadí s kovovým rámečkem a štítek „Luxusní karta“, po otočení přes ni pomalu
    přejede kovový odlesk (`.hn-pack-lux`); pod kartami „Luxusní karta! Když si tohoto tvora vybereš, dostane ji v dospělosti.“,
    ve výsledku „V dospělosti dostane luxusní kartu.“ Vejce ani mládě kartu tvora nemá (vejce běžného tvora tehdy nemělo ani kartu vejce, proto
    až v dospělosti): když tvor z balíčku (`packId`) dospěje, dostane k běžné kartě za dospělost i luxusní kartu (klíč
    `lux|bal|<klíč balíčku>`), ta se nasadí a po okně Dospělost odhalí s větou „Luxusní karta z balíčku karet.“ Od Sbírky karet
    (oddíl 32) je luxusní karta balíčku navíc hned po otevření ve Sbírce karet jako luxusní karta toho druhu (všech 5 karet balíčku).
  - **Styly ze Sbírky karet** (oddíl 32, karty z balíčků bez živého tvora) jsou taky objevené styly: počítají se do Alba stylů
    i do milníku 50 stylů; v kapse Alba stylů je pak karta ze sbírky.
- **10 vzácností stylů**: Základní, Obyčejná, Neobvyklá, Vzácná, Epická, Legendární, Extrémně vzácná, Neuvěřitelně vzácná, Mega vzácná, Luxusní. Zařazení
  stylů je **jediná tabulka `STYLE_TIER`** v `nest-cards.js` (id stylu → vzácnost, číslo návrhu v komentáři). Přesun stylu = přepsat
  řádek; šance platí pro vzácnost, uvnitř vzácnosti mají styly stejnou šanci, nápisy vzácnosti na kartách (Hologram, Ražba, 26–30) se
  berou z tabulky. Prázdná vzácnost (kdyby tabulka přesunula všechny její styly) předá šanci nejbližší nižší.
- **Šance podle vzácnosti tvora** (`CLASSES`, každý sloupec 100 %): sova běžná 55/25/12/5/2,3/0,6/0,08/0,02, sova vzácná
  35/28/20/10/5/1,6/0,3/0,1, super tvor v běžné barvě 20/25/25/16/9,5/3,6/0,7/0,2, vzácná barva 10/18/25/24/15/6,5/1,2/0,3,
  třpytivá barva či vzor 0/5/20/30/25/15/3,5/1,5 (od 1. 12. 2026 s Mega vzácnou: sova běžná 55/25/12/5/2,3/0,6/0,075/0,02/0,005,
  sova vzácná 35/28/20/10/5/1,6/0,28/0,1/0,02, super tvor 20/25/25/16/9,5/3,6/0,66/0,2/0,04, vzácná barva
  10/18/25/24/15/6,5/1,12/0,3/0,08, třpytivá 0/5/20/30/25/15/3,2/1,5/0,3). Od 6. 12. 2026 přibyl 10. sloupec Luxusní 0,01 a první nenulová vzácnost každého sloupce je o 0,01 menší. Od 8. 12. 2026 (přání
  hráče: Luxusní je u každého tvora nejvzácnější) má běžná sova Mega vzácnou 0,015 místo 0,005 a Základní 54,98 místo 54,99. Okno karty (tlačítko Šance) je ukáže pro daného tvora, nic není skryté.
- **Kdy karta padne**: jednou, když tvor dospěje (los `d`, styl se nasadí), druhý los za **milník** (Pouto 5 nebo obor ★★★ Mistr, los
  `m`, nejvýš jednou; hráč při odhalení vybere Nasadit, nebo Ponechat dosavadní). Los je ze semínka hráče a id tvora (stejný na všech
  zařízeních, nejde přelosovat). Vzpomínky a mláďata se nelosují; mládě má do dospělosti náhled v jednom ze Základních stylů.
- **Dospělí z doby před kartami** (rozhodnutí podle `system-karet.md`: „jeden los, stejná pravidla“): dostanou jeden los `g`. Navíc jim
  zůstane dosavadní výchozí styl podle vzácnosti (sova list, super tvor čokoláda, vzácná barva souhvězdí, třpytivá a vzory fólie),
  protože ho hráč už viděl a sdílel, a karta nosí vyšší z obou. Kdo už milník má, dostane i druhý los hned. Takové karty se neodhalují
  okny (při prvním otevření Hnízda by jich přišla řada), ale jednou krátkou zprávou; najdou se v Albu sbírky.
- **Pojistka proti smůle** (od 1. 12. 2026 se hráči nevysvětluje, mechanika platí dál): počítadlo losů hráče ze všech tvorů. Nejpozději každá 8. karta je
  aspoň Vzácná, každá 25. aspoň Epická (šance nižších vzácností se přičtou zaručené); na tři nejvyšší vzácnosti (Extrémně,
  Neuvěřitelně a Mega vzácná) pojistka není. Los, kterému
  pojistka pomohla, má značku `p` (okno ji nezmiňuje).
- **Odhalení** (přání hráče 1. 12. 2026, `nest-reveal.js` fáze, `nest-cards-ui.js` `revealHtml`, `src/input.css` `.hn-reveal`):
  karta **přiletí rubem své vzácnosti** (s logem Mudrlanta v medailonu), takže rub vzácnost napoví už při příletu (přání hráče
  1. 12. 2026). Devět rubů `icons/textury/karta-rub-<id vzácnosti>.webp` (`docs/OBRAZKY.md` oddíl 61, č. 1960–1968) má s vyšší
  vzácností dražší materiál a bohatší ornament v barvě vzácnosti: Základní prostá lepenka, Obyčejná světlé plátno s cínovými rohy,
  Neobvyklá zelené plátno s mosaznými rohy, Vzácná modrý samet se stříbrnou výšivkou, Epická fialová s ametysty, Legendární tmavě
  rudá kůže se zlatou ražbou, Extrémně vzácná růžová perleť se zlatem a drahokamy, Neuvěřitelně vzácná opál s hvězdami, Mega
  vzácná duhová mlhovina se stříbrným rámem. Rub vybírá jediná funkce `Cards.backOf(tier)` (`nest-cards.js`: id, třídy
  `hn-card-back hn-card-back-<id>`, cesta); od Legendární se rub jemně třpytí (`.hn-card-back-shine`, přejíždějící lesk, jen
  transform a opacity, při „omezit pohyb“ stojí). Obrázky se načtou až s rubem (nejsou v předběžném seznamu `sw.js`); starý
  společný rub `karta-rub.webp` (oddíl 55) zůstává jako náhrada pro neznámou vzácnost. Vývojář vidí všech 9 rubů v nástrojích
  karet (řádek Ruby karet podle vzácnosti) a v ukázce odhalení stylu každé vzácnosti.
  Karta se **třese a září** v barvě vzácnosti s rostoucí intenzitou (Základní až Neobvyklá 1,2 s, Vzácná a Epická 1,6 s, od Legendární
  2,1 s) a pak se **sama otočí**. Při otočení záblesk a rozlet jisker z prostředku karty; od Vzácné točící se paprsky; od Legendární
  pomalejší dramatičtější otočení s nadzvednutím (1,5 s), velký záblesk a stoupající jiskry; u dvou nejvyšších vzácností navíc
  **déšť jisker** (Extrémně vzácná zlatý, Neuvěřitelně vzácná duhový) a nápis vzácnosti. **Klepnutí urychlí**: během příletu a záře
  kartu hned otočí, během otočení ho zrychlí. Otočení vždy počká na nakreslený líc (oddíl 118). Fáze jsou v `data-phase` (fly, charge,
  flip, done), animace jen transform a opacity; při **„omezit pohyb“** karta nepřiletí ani se netřese, rub chvíli stále září a pak
  se rub a líc prolnou. Navazuje na proměnu tvora (`nest-promena.js`, oddíl 26): nejdřív proměna, pak okno Dospělost s odhalením.
  Pod kartou styl, vzácnost a „Šance na tuto vzácnost byla X %“, tlačítka Do alba a Karta (u milníku Nechat starou a Vzít novou).
- **Leštění** (tlačítko Vyleštit u karty): o jeden stupeň nad nejvyšší vzácnost, kterou karta má (od Základní až po Legendární), za
  peříčka (→ Obyčejná 20, → Neobvyklá 40, → Vzácná 80, → Epická 150, → Legendární 300) **a úkol**: 3 dny se správnou odpovědí v kvízu,
  kdy je tvor doma nebo parťák (`c.kr.q`, zapisuje `Nest.note`). Nejvýš jednou za 7 dní. Hráč vybere ze **tří stylů** cílové vzácnosti
  (nejdřív ty, které karta ještě nemá, pořadí ze semínka) s náhledy karty tvora v každém z nich, výsledek je jistý. Extrémně,
  Neuvěřitelně a Mega vzácné styly se leštěním nezískají. Peříčka se nevracejí, nic se nerozebírá.
  **Od 6. 12. 2026 se leští i karta vejce a karty fází** (oddíl 30, `Cards.polishExtraInfo`, `Nest.polishExtra`): stejná pravidla
  (o stupeň výš, nejvýš Legendární, stejné ceny, úkol 3 dny, nejvýš jednou za 7 dní, výběr ze tří s náhledy), ale **každá karta má
  vlastní úkol a odpočet** (`c.ke.<druh>.q` a `.l`). Správná odpověď se zapíše do úkolu všech karet tvora najednou.
- **Okna pro nováčka (1. 12. 2026)**: Šance je jen nadpis, věta „Když tvor dospěje, dostane kartu. Čím vzácnější tvor, tím větší
  šance na vzácnou kartu.“ a tabulka. Vyleštit: „Karta dostane vzácnější styl. Vyber si jeden ze tří.“, „Potřebuješ N peříček (máš M)
  a splněný úkol.“, úkol jen jednou („Úkol: 3 různé dny správně odpověz v kvízu, zatímco je tvor v hnízdě nebo je tvůj parťák
  (hotovo 0 z 3).“) a když tlačítko nejde, jedna věta proč („Zatím nejde: další leštění půjde za 3 dny, úkol ještě není hotový
  a chybí 260 peříček.“; `polishInfo` vrací `wait` a `short`). Žádné věty o pojistce, „styl je jen vzhled“ ani „peříčka se nevracejí“.
  Druhý los se v odhalení jmenuje „Karta navíc“ s tlačítky Nechat starou a Vzít novou.
- **Animace leštění** (`polishFxHtml`, `openPolishFx`): po vyleštění se stará karta zaleskne pruhem světla a zvedne, přetočí se na
  nový styl, záblesk v barvě nové vzácnosti, stoupající jiskry (u Legendární i paprsky) a druhý lesk přes novou kartu; pak styl
  a Hotovo. Jen transform a opacity, při „omezit pohyb“ se karty prolnou. Paprsky a záblesk ořízne obal `.hn-card-clip`, okno se
  nikdy neposouvá do strany (hlídá e2e kontrola, že nadpis ani karta nepřesahují viewport).
- **Póza tvora na kartě** (`c.kr.o`, `Cards.poseOf`, 1. 12. 2026): další náhodná vlastnost karty ze semínka hráče a id tvora (stejná
  na všech zařízeních), uloží se při usazení (i zpětně u dřívějších karet), leštění ji nemění, sloučení ji zachová a jde s kartou do
  účtu i při budoucí výměně. Nezávislé kombinace: oči otevřené asi 88 %, zavřené (`zavrene`) 10 %, mrknutí (`mrk`) 2 %; moment 5 %:
  roztažená křídla (vrstva `-kridla`), u druhů bez křídel šťastné (`stastne`) nebo velké lesklé oči (`velke`); zrcadlově 15 %;
  navíc levné zvláštnosti bez nových obrázků: větší tvor 8 % a mírný náklon 6 %. `nest-card.js` složí tělo, výraz a křídla do
  jednoho obrázku (`posedBody`), takže pózu kreslí všech 30 stylů, náhledy, album, leštění i sdílené PNG; prskavka želvičky je
  součástí obrázku a zrcadlí se s ním. Okno karty ukáže jednu větu jen u vzácných póz („Mrká na tebe! Taková karta je vzácná.“,
  „Roztáhl křídla! Taková karta je vzácná.“). Dřív karta kreslila vždy šťastné oči ^ ^, hráč to vnímal jako zavřené oči.
  **Opravy 1. 12. 2026** (hlášení z ukázky odhalení, Kostlivý dráček): mrknutí se kreslilo s oběma očima otevřenýma, protože vrstva
  `-mrk` je jen jedno pootevřené oko, které se klade přes zavřené oči (`scripts/hnizdo-art.py` WINK); karta teď skládá tělo, zavřené oči
  a přes ně `-mrk` (`cardData` `eyes` + `wink`). „Větší tvor“ zvětšuje kolem spodku tvora a jen tolik, aby tvor i s rohy, chocholem,
  křídly, náklonem a zrcadlením zůstal v obrázku s okrajem 2 % (`nest-card.js` `poseFit` podle obrysu tvora), takže ho okno žádného
  stylu neusekne; tvor až po horní okraj obrázku (pštros) se nezvětší. Hlídá to e2e test s kontrolou pixelů ve všech 30 stylech.
- **Vývojář** (okno Vývojář v Hnízdě, záložky Tvor a Karty, oddíl [95](95-okno-vyvojar.md); vše jde vrátit přes Vrátit můj postup): Barva tvora (mřížka tvora v barvách a vzorech druhu,
  `devColor`, mladý „Dospělý v této barvě“; styl karty a album zůstanou), Karty (libovolnému tvorovi z hnízda, lesa i krmítka
  kterýkoli z 30 stylů z mřížky náhledů podle vzácnosti `devCard`, Vyleštit hned bez peříček, úkolu a čekání `devPolish`, póza
  a zrcadlení `devPose`, ukázka odhalení pro zvolený styl bez uložení).
- **Styly karty** (tlačítko Styly N): všechny styly, které karta kdy měla, klepnutím se nasadí.
- **Sběratelské album** (přání hráče 1. 12. 2026, `nest-binder.js`): **Album sbírky** (Hnízdo › Víc) i **Album stylů karet** vypadají
  jako skutečné album. Kožené desky (`icons/textury/textura-kuze.webp`), list papíru (světle pergamen, tmavě tmavý list) s dírkami
  u hřbetu a průhledné kapsy s leskem fólie; v nich skutečné malé karty nakreslené kódem hry (`nest-card.js`) v jejich stylu a póze,
  se zaoblenými rohy a stínem, u Vzácné a vyšších vzácností jemný třpyt (přejíždějící lesk a blikající hvězdička). List má 3 × 3
  kapes, když se karty vejdou skoro stejně velké jako při 2 × 3, jinak 2 × 3 (na hodně nízkém okně 2 × 2); výška alba se dopočítá,
  aby se okno vešlo bez posouvání. **Pořadí** v Albu sbírky: tvorové v hnízdech (i krmítko a čekající), pak Soví les, uvnitř podle
  vylíhnutí; karty tvorů ve Vzpomínkách v albu nejsou (přání hráče 11. 12. 2026, viz Karta vzpomínky); v Albu stylů objevené styly od
  nejvzácnějších. **Jen objevené**: žádné siluety ani „X z Y“, prázdné kapsy na konci posledního listu jsou jen fólie. Nad albem jeden
  řádek (Objeveno druhů a barev N, pak kolik karet je V hnízdě a V Sovím lese, prázdná skupina se nepíše; objevy zůstávají i po
  odchodu tvora; v Albu stylů počet a nejvzácnější vzácnost). **Listování** šipkami, tažením prstem nebo myší do strany a klávesami
  (šipky, Page Up/Down): list se otočí kolem hřbetu (jen transform a opacity, další listování rozpracované otočení hned dokončí),
  při „omezit pohyb“ se listy prolnou. **Klepnutí** kartu vyjme z kapsy a zvětší (doletí z místa kapsy doprostřed), prstem nebo
  myší se dá otáčet (viz Otáčení karty); u nejvzácnějších stylů běží animované vrstvy. Tlačítka Do alba
  (i Escape a klepnutí vedle) a Karta (okno karty se sdílením, styly a leštěním; v Albu stylů ve zvoleném stylu). Styl, který
  už žádný tvor nemá, ukáže rub karty své vzácnosti (pokud ho nemá karta ve Sbírce karet). **Dvě záložky** Alba sbírky (6. 12. 2026):
  Mí tvorové (všechno výše) a Sbírka karet (karty z balíčků, oddíl 32). **Výkon**: malé karty se kreslí líně jen pro viditelný list a pak tiše pro další, jedna po
  druhé s pauzou (`requestIdleCallback`), zmenšené na velikost kapsy jako WebP; mezipaměť (nejvýš 160 karet) vydrží mezi otevřeními
  alba, klíč obsahuje záznam tvora, takže se změněná karta překreslí. **Rychlejší první otevření** (7. 12. 2026, „první načítání alba
  a karet je dlouhé“): malé karty leží i v trvalé mezipaměti (Cache Storage `mudrlant-album-<album>-v<STORE_V>`, přežije zavření
  aplikace) a klíč je otisk dat karty (`Nest.cardData`) a stylu (`nest-sbirka-ui.js` `binderKey`), takže se karta překreslí, jen když
  se na ní něco změní (dřív klíč nesl celý záznam tvora a dnešní den a karty se kreslily znovu každý den a po každé péči). Service
  worker při nové verzi aplikace mezipaměť alba nemaže (dřív ji mazal při každém nasazení); staré verze kreslení (jiné `STORE_V`)
  uklidí `nest-binder.js`. Při změně kreslení karet nebo obrázku pod stejným jménem se zvedne `STORE_V` v `nest-binder.js`.
- **Karta vzpomínky** (přání hráče 11. 12. 2026): ve **Vzpomínkách** (Soví les, čip s pírkem) jde klepnout na dlaždici vlastního
  tvora, který **odletěl** nebo byl **vypuštěn do divočiny**: otevře se jeho karta v nasazeném stylu (okno karty, otáčení prstem jako
  jinde, Stáhnout a Sdílet) **jen ke čtení**: řádek „Vzpomínka · V divočině · 7. 12.“, Zpět na Vzpomínky a **Styly N** (seznam stylů
  bez nasazení a bez výměny); Šance, Vyleštit ani uložení karty fáze tu nejsou a logika je odmítne (`wearCard`, `polishCard`).
  Vychladlé vejce s kartou vejce otevře kartu vejce. Tvor **předaný** jinému hráči (dar, výměna, prodej, Burza) nebo do dobrých rukou
  v Tržnici si karty **odnesl s sebou**: dlaždice se neotvírá (pod mřížkou věta „Předaní tvorové si karty odnesli s sebou.“), stejně
  jako vejce bez karty. Dlaždice s kartou je tlačítko (`aria-label` „Jméno: V divočině · 7. 12. – ukázat kartu“, ikona karet v rohu,
  kurzor ruky a jemné zmáčknutí, `.hn-memory-tile`). Pravidlo je `Album.memoryCard(c)` v `nest-album.js` (`'d'`, `'e'` nebo nic).
- **Otáčení karty** (přání hráče 1. 12. 2026: „přidej možnost si s kartou jen tak otáčet, aby byl dojem, že je trojrozměrná“,
  `nest-tilt.js`, `src/input.css` `.hn-spin-*`): velká karta se chová jako skutečný předmět. Kde: **vyjmutá karta v albu**
  (`Tilt.zoom`), **okno karty** (náhled `[data-card-box]` obalí `Tilt.wrap`) a **odhalená karta** až po dokončení odhalení
  (`Tilt.reveal` čeká na `data-phase="done"`, ať nic neruší přílet, záři ani otočení). Malé karty v kapsách alba ne.
  Tažení prstem nebo myší kartu volně otáčí kolem svislé i vodorovné osy (otočení se skládá jako čtveřice, takže karta jde vždy za
  prstem, i když je už natočená; přes celou šířku karty asi o 180°), po puštění jemně **doběhne** (setrvačnost, zpomaluje se).
  Přes 90° je vidět **rub** (stejný jako v odhalení: `karta-rub.webp` s logem, v odhalení i s rámečkem vzácnosti), mezi lícem
  a rubem tenká **hrana** ze 6 vrstev (`translateZ`, tloušťka asi 1,6 % šířky karty, 3 až 7 px) a po líci i rubu se podle úhlu
  posouvá **odlesk**. **Dvojklepnutí** nebo kulaté tlačítko v pravém dolním rohu (ukáže se, jen když je karta natočená víc než o 20°)
  kartu plynule vrátí čelem. Tip pro nováčka „Kartou můžeš otáčet prstem“ (s myší „myší“) leží jako malý štítek dole na kartě,
  takže se vejde všude bez posouvání; zmizí po prvním otočení a pak už se neukáže (`localStorage` `mudrlant.nestSpinTip`).
  Jen transform a opacity, hodnoty přes `style.setProperty` (CSP). `touch-action: none` jen na otáčené kartě: listování albem
  tažením i posouvání stránky zůstává, otáčí se jen vyjmutá karta. **„Omezit pohyb“**: jen náklon do ±15° přesně za prstem, bez
  setrvačnosti, bez dobíhání a bez animovaného návratu (dvojklepnutí kartu narovná hned). Důvod: velké otáčení celé plochy
  a dobíhání po puštění je přesně pohyb, který lidem citlivým na pohyb vadí; malý náklon pod prstem je přímá odezva na dotyk
  a pocit trojrozměrné karty (hrana, odlesk) zůstane. Hlídá `tests/e2e-nest-otaceni.test.js` (360×640 a 390×780, světle i tmavě).
- **Animace nejvzácnějších stylů** (Polární záře, Jantar, Geoda, Kosmický klenot, Sluneční koruna a Mega vzácné 31–35 a 115–126): v okně karty se plátno nakreslí bez
  pohyblivých prvků a nad ním běží vrstvy (`.hn-live`: vlnící se záře, lesk a bublinky, blikající jiskry, planety na drahách, otáčející
  se paprsky, stoupající uhlíky; jen transform a opacity, při „omezit pohyb“ stojí). Sdílení a stažení je vždy statický PNG.
- **Data** (`c.kr`, `nest-cards.js` clean a merge): `s` styly karty (styl → den), `r` losy `{ k, d, s, t, p }`, `l` leštění, `q` dny
  úkolu, `v` kolik losů hráč viděl odhalit, `wa` kdy hráč naposledy zvolil styl (`c.card`). Album stylů hráče `ka` (styl → den) zůstane,
  i když tvor odejde. **Sloučení zařízení** nic neztratí: styly a dny úkolu sjednocené, losy po druzích (stejné ze semínka), leštění
  sjednocená, viděné na maximum, nasazený styl z novější volby. Karta jde s tvorem do účtu (`bonus-sync.js`, schéma beze změny), takže
  budoucí výměna ji předá celou i se všemi dřívějšími styly.
- **Tipy Mudrlanta**: Styly karet (kdo má v lese dospělého), Album sbírky (album s kapsami, listování a vyjmutí karty).
