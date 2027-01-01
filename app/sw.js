// Service worker: aplikace se otevře i bez internetu (témata, jejich data i obrysy států jsou v mezipaměti)
// Nasazení sem dosadí zkratku stromu souborů commitu (obsahu, ne commitu: vývojová větev a její sloučení do main se stejným obsahem jsou
// jedna verze, ne dvě aktualizace za sebou) – každá nová verze je tak nový service worker, který se nainstaluje a otevřenou aplikaci
// obnoví (jinak by se o nové verzi nedozvěděla)
const CACHE_NAME = 'mudrlant-1316241';
// Symboly odznaků (icons/topics/odznak-<skupina>.webp); stejný seznam má app.js (BADGE_ART), hlídá tests/badge-art.test.js
const PRESTIGE_ART = [...Array.from({ length: 10 }, (_, i) => `prestiz-${i + 1}`), 'sova-prestiz',
    ...['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet'].map(color => `prestiz-10-gem-${color}`)];
const BADGE_ART = ['vikend-kviz', 'vikend-perfekt', 'cisty-mesic', 'sberatel', 'odpovedi', 'rada', 'serie', 'dny', 'dokonale', 'dnes', 'bez-napovedy', 'tezke', 'chyby', 'vyzvy', 'vyhry', 'vyhry-v-rade', 'zalozene',
    'perfektni-vyzvy', 'uroven', 'poznane', 'vsestrannost', 'hvezdy', 'vsechna-temata', 'turnaje', 'turnaj-postupy', 'tydenni-cile', 'kviz-dne',
    'kviz-serie', 'kviz-perfekt', 'bleskovka', 'preziti', 'mapa', 'odhad', 'serad', 'detektiv', 'dobyvatel', 'retezovka', 'retezovka-cela', 'sazky-v-rade'];
// Postavičky (profilové obrázky za odměny, icons/avatars/<id>.webp); stejný seznam má look.js (AVATARS s parts), hlídá tests/avatars.test.js.
// Vrstvy přebarvených částí (<id>-<část><barva>.webp) se uloží až při použití.
const AVATAR_ART = ['cervik', 'axolot', 'kaktus', 'drak', 'mamut', 'meduza', 'lenoch', 'tukan', 'lev', 'fenix', 'krecek', 'rytir', 'narval', 'zelva',
    'hodiny', 'chamel', 'gepard', 'zelvus', 'tucnak', 'zabak', 'myval',
    // Legendární postavičky za diplomy témat
    'albatr', 'gryf', 'slon', 'sfinga', 'jelen', 'golem', 'liska', 'chobot', 'pav', 'bobr', 'vlk', 'kndrak', 'panda', 'klokan', 'mraven', 'medved',
    // Další postavičky (look.js NEW_AVATARS, docs/OBRAZKY.md č. 317–408)
    'vacice', 'spisov', 'pstros', 'koala', 'toust', 'krokod', 'brokol', 'netopy', 'plamak', 'vajko', 'pizza', 'jezek', 'zirafa', 'vydra', 'hroch', 'lama',
    'pavouk', 'krava', 'velbl', 'kapyba', 'zmrzl', 'kosatk', 'avokad',
    // č. 341–357
    'ponozk', 'mrak', 'priser', 'zombie', 'kohout', 'kostli', 'havran', 'holub', 'medoj', 'buldok', 'nosoro', 'duch', 'mumie', 'kocka', 'vlkodl',
    'krysa', 'dynak',
    // č. 379–408 (absurdní)
    'kafe', 'holubz', 'kachna', 'slepic', 'nuget', 'kaktik', 'husa', 'tousto', 'racek', 'sandal', 'aligat', 'zralok', 'snob', 'rohlik', 'komar', 'trpas',
    'tchyne', 'kuryr', 'kocov', 'gauc', 'podnaj', 'upir', 'plivak', 'bricho', 'papous', 'syr', 'prd', 'jednor', 'kure', 'smrtka', 'brokik', 'zampio', 'chrest', 'celerb', 'candid', 'hrozny', 'sob', 'cocka', 'pazitk', 'brusin', 'pivonk', 'kaprad', 'husita', 'hermel', 'krab',
    // Sezónní postavičky ze Sezónní truhly (look.js SEASON_AVATARS)
    'ramp', 'kobliz', 'snezen', 'kapka', 'pampel', 'vysved', 'meloun', 'hvezda', 'aktovk', 'drakpa', 'caj', 'pernik'];
// Zvířátka (základní profilové obrázky zdarma, icons/zviratka/<id>.webp); stejný seznam má social.js (ANIMALS), hlídá tests/zviratka.test.js
const ANIMAL_ART = ['liska', 'panda', 'zaba', 'sova', 'chobotnice', 'jednorozec', 'tygr', 'opice', 'koala', 'tucnak', 'motyl', 'zelva', 'delfin', 'vcela',
    'jezek', 'velryba', 'kralik', 'kocka', 'pes', 'vydra'];
// Obrázkové rámečky profilu (icons/frames/<id>.webp); stejný seznam má look.js (FRAMES s art: true), hlídá tests/look-frames.test.js
const FRAME_ART = ['bronz', 'stribro', 'zlato', 'vavrin', 'plamen', 'diamant', 'medailista', 'mistr-turnaje', 'liga-stribro', 'liga-zlato', 'liga-platina', 'liga-diamant', 'liga-mistr', 'jiskra', 'stovka',
    'vecny-ohen', 'sezona-01', 'sezona-01-b', 'sezona-02', 'sezona-02-b', 'sezona-03', 'sezona-03-b', 'sezona-04', 'sezona-04-b', 'sezona-05', 'sezona-05-b', 'sezona-06', 'sezona-06-b', 'sezona-07', 'sezona-07-b', 'sezona-08', 'sezona-08-b', 'sezona-09', 'sezona-09-b', 'sezona-10', 'sezona-10-b', 'sezona-11', 'sezona-11-b', 'sezona-12', 'sezona-12-b',
    'sberatel', 'ohen', 'more', 'soukoli', 'galaxie', 'kralovsky-vavrin', 'blesk', 'led', 'drak', 'dobyvatel', 'duha-mracky', 'ruze', 'pratelsky', 'parta', 'prestiz',
    'duel-stribro', 'duel-zlato', 'duel-platina', 'duel-diamant', 'duel-mistr', 'hnizdo', 'plny-les', 'bajna-kridla', 'karetni-vejir', 'karetni-koruna', 'srdce-robota', 'bublinky', 'zlate-koste', 'arena', 'poklad'];
// Karetní duel (docs/sovicka/85-karetni-duel.md, oddíl 85.39): s otevřeným duelem patří skripty hry do precache (asi 205 kB, 1 % celku), ať
// jsou vždy ze stejného nasazení jako aplikace a po každé nové verzi jde duel i bez internetu. Než se otevře, stahuje je jen vývojářský
// účet až při otevření. DUEL_OPEN se zapíná spolu s OPEN v duel-nacteni.js a seznam je stejný jako SCRIPTS a LIDE tam (hlídá tests/duel-nacteni.test.js).
// Ostatní obrázky hry (icons/duel, asi 2,6 MB) se ukládají až při použití a nová verze je nemaže.
const DUEL_OPEN = true;
const DUEL = ['icons/duel/dlazdice.webp',
    'duel-katalog.js', 'duel-okruhy.js', 'duel.js', 'duel-balicek.js', 'duel-hnizdo.js', 'duel-karta-alba-ui.js', 'duel-texty.js',
    'duel-skorapky-ui.js', 'duel-symboly.js', 'duel-karta-ui.js', 'duel-profil-ui.js', 'duel-boti.js', 'duel-odmeny.js', 'duel-hnizdo-ui.js', 'duel-portrety.js',
    'duel-portret-ui.js', 'duel-mrizka-ui.js', 'duel-hrdina-ui.js', 'duel-odmeny-ui.js', 'duel-deska-ui.js', 'duel-kroky.js',
    'duel-zaznam-ui.js', 'duel-efekty-ui.js', 'duel-pohyb-ui.js', 'duel-tahani-ui.js', 'duel-nahled-ui.js', 'duel-otazka-ui.js', 'duel-navod-ui.js',
    'duel-lekce.js', 'duel-lekce-ui.js', 'duel-sestava-ui.js', 'duel-vejce-ui.js', 'duel-losovani.js', 'duel-vyber-ui.js', 'duel-predem.js', 'duel-ui.js',
    // Hra proti lidem (LIDE v duel-nacteni.js), od 25. 12. 2026 ji smí hrát každý přihlášený
    'duel-verze.js', 'duel-server.js', 'duel-lide.js', 'duel-pauza-ui.js', 'duel-lide-hra-ui.js', 'duel-lide-odveta-ui.js', 'duel-lide-michani.js', 'duel-lide-michani-ui.js',
    'duel-hledani.js', 'duel-hledani-ui.js', 'duel-lide-ui.js'];
// Řetězovka: předem sestavené řetězy jsou po měsících v data/retezovka/ (chain-hotove.js, od 30. 12. 2026 do 31. 12. 2031). Do mezipaměti jde
// tento a příští měsíc, ostatní se stáhnou, až když jsou potřeba (archiv, cvičná řetězovka)
const CHAIN_MONTHS = [0, 1].map(add => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + add, 1)).toISOString().slice(0, 7); })
    .filter(month => month >= '2026-12' && month <= '2031-12').map(month => `data/retezovka/${month}.json`);
// Zajímavost dne na celý rok (zajimavost.js, asi 220 kB, po kompresi polovina): všech dvanáct měsíců, ať je i bez internetu každý den
// a v novém roce znovu. Texty se mezi nasazeními nemění, takže se podle otisku nestahují znovu
const FACT_MONTHS = Array.from({ length: 12 }, (_, i) => `data/zajimavosti/${String(i + 1).padStart(2, '0')}.json`);
const APP_SHELL = [
    './', 'index.html', 'styles.css', 'start-hlidac.js', 'config.js', 'friends.js', 'groups.js', 'soukromi.html', 'licence.html', 'licence.js', 'question-report.js', 'answer-stats.js', 'monitor.js', 'auth.js', 'slova.js', 'social.js', 'icons.js', 'popis-citelnost.js', 'jmena-obyvatel.js', 'quiz-core.js', 'meny-zajimavosti.js', 'mystery-zname.js', 'mystery-poradi.js', 'psany-tip.js', 'mystery.js', 'mystery-story.js', 'photo-source.js', 'photo-source-ui.js', 'visuals.js', 'question-map.js', 'mapa-vysledku.js', 'mapa-vysledku-ui.js', 'numeric-questions.js', 'time-questions.js', 'data/souvislosti.json', 'look-flags.js', 'look.js', 'look-themes.js', 'look-robes.js', 'look-frames.js', 'look-ramecky.js', 'look-ramecky-okno-ui.js', 'look-owl.js', 'doplnky-barva.js', 'look-satnik.js', 'look-ucet.js', 'hlavicka-pohyb.js', 'rating.js', 'league-seasons.js', 'showcase.js', 'prestige.js', 'weekend.js', 'referral.js', 'robe-color.js', 'tournament.js', 'turnaj-pripominka.js', 'review.js', 'goals.js', 'chronicle.js', 'tips.js', 'tutorial.js', 'push.js', 'denni-zname.js', 'denni-vyber.js', 'daily-quiz.js', 'daily-quiz-druhy.js', 'quiz-streak.js', 'weekend-quiz.js', 'share-card-boss.js', 'share-card-den.js', 'prehled-dne.js', 'prehled-dne-ui.js', 'share-card.js', 'ochrana-serie.js', 'postup-klice.js', 'postup-ucty.js', 'postup-zapojeni.js', 'postup-jiny-ui.js', 'prenos.js', 'prenos-ui.js', 'rewards.js', 'season-vzhled.js', 'season.js', 'app.js', 'gold-ui.js', 'zvuky-hra-ui.js', 'hudba.js', 'hudba-ui.js', 'odznaky-ui.js', 'vitrina-ui.js', 'denni-vzhled.js', 'zajimavost.js', 'dnes-hraj-dal.js', 'dnes-ui.js', 'dnes-archiv.js', 'dnes-archiv-ui.js', 'daily-quiz-archiv.js', 'boss-odpovedi.js', 'vikend-vyber.js', 'vikend-otazka.js', 'weekend-quiz-ui.js', 'gift-notice.js', 'nest-ucty.js', 'nest-usazeni.js', 'cas-serveru.js', 'partak-rada-ui.js', 'profilovka-vyzva.js', 'vstup-ucet.js', 'cisty-den.js', 'cisty-den-ui.js', 'manifest.webmanifest', 'album.js', 'gold.js', 'boss.js', 'bets.js', 'chain-pestrost.js', 'chain-doplneni.js', 'chain-hotove.js', 'chain-nanecisto.js', 'chain-ui.js', 'chain-vysledek-ui.js', 'chain.js', 'chain-legacy.js', 'data/retezovka.json', 'data/retezovka-kalendar.json', ...CHAIN_MONTHS, ...FACT_MONTHS, 'serad-zname.js', 'sorting.js', 'statistiky.js', 'passport.js', 'passport-razitko.js', 'passport-mapa.js', 'passport-ui.js',
    'topics/zemepis.js', 'data/zemepis.json', 'topics/historie.js', 'data/historie.json', 'topics/biologie.js', 'data/biologie.json',
    'topics/chemie.js', 'data/chemie.json', 'topics/fyzika.js', 'data/fyzika.json',
    'topics/vlajky.js', 'data/vlajky.json', 'topics/mytologie.js', 'data/mytologie.json', 'topics/geologie.js', 'data/geologie.json',
    'topics/umeni.js', 'data/umeni.json', 'topics/architektura.js', 'data/architektura.json', 'topics/hudba.js', 'data/hudba.json',
    'topics/literatura.js', 'data/literatura.json', 'topics/film.js', 'data/film.json', 'topics/sport.js', 'data/sport.json',
    'topics/technika.js', 'data/technika.json',
    'topics/jidlo.js', 'data/jidlo.json',
    'data/countries.json', 'data/world.json', 'data/mapa.json', 'data/mapa-vysledku.json', 'data/mapa-tvary.json', 'data/mapa-opravy.json', 'data/regiony.json', 'data/photo-text.json', 'data/photo-masks.json',
    // Režimy Bleskovka a Přežití, zvuky a vibrace
    'modes.js', 'nest-hlasy.js', 'zvuky.js', 'sound.js',
    // Půlnoční výzva (silvestrovský kvíz za Novoroční vejce) a její silvestrovské otázky
    'midnight.js', 'pulnoc-vyber.js', 'pulnoc-ui.js', 'data/pulnoc.json',
    // Jednohubka (jedna otázka na jedno klepnutí)
    'snack.js',
    // Odškrtávací seznam okruhu a Můj obor v Učení
    'obor.js',
    // Skládačka (puzzle.js): tvary dílků, výběr fotek, hra a stůl (obrysy států jsou v data/mapa-tvary.json výš)
    'puzzle-dilky.js', 'puzzle-obrazky.js', 'puzzle.js', 'icons/skladacka/stul.webp',
    // Pořadí dne v Řazení dne, Skládačce dne a Vahách dne (minigame-rank.js)
    'minigame-rank.js',
    // Vizuál starších her (docs/obrazky/85-vizual-her.md): medaile za 1. až 3. místo v pořadích (medaile.js), scény v pruhu úvodu
    // Seřaď to a Skládačky (třída hra-hero) a sova na chybových obrazovkách. Sova bez signálu ve všech barvách obleku, protože se ukazuje
    // právě bez internetu (ostatní pózy v jiných barvách se uloží až při použití)
    'medaile.js',
    ...['medaile-zlato', 'medaile-stribro', 'medaile-bronz', 'sova-oprava', 'sova-bez-signalu',
        ...['zelena', 'modra', 'ruzova', 'fialova', 'cerna', 'zlata', 'bila'].map(robe => `sova-bez-signalu-${robe}`)].map(id => `icons/topics/${id}.webp`),
    'icons/uvody/skladacka.webp',
    // Pohyb výsledků (pohyb.js, docs/sovicka/70-pohyb-vysledku.md) a scény v úvodech uvítání, Kvízu dne, Víkendového kvízu, Bleskovky
    // a Přežití (třída hra-hero, jen na vysokém displeji)
    'pohyb.js',
    ...['uvitani', 'kviz-dne', 'vikend', 'bleskovka', 'preziti'].map(id => `icons/uvody/${id}.webp`),
    // Oslava Čistého dne (cisty-den-anim.js a dárky na padácích cisty-den-darky.js, docs/obrazky/89-cisty-den.md): Mudrlant v letu,
    // obálka, ozdoby, kraslice, mraky, les, padáky a dárky ve třech vrstvách (asi 260 kB)
    'cisty-den-darky.js', 'cisty-den-anim.js',
    ...['mudrlant-leti', 'obalka-zavrena', 'obalka-otevrena', 'obalka-predek', 'ozdoba-cervena', 'ozdoba-zlata', 'ozdoba-modra', 'ozdoba-hvezda',
        'kraslice-cervena', 'kraslice-zluta', 'kraslice-modra', 'kraslice-zelena', 'mrak-velky', 'mrak-maly', 'les', 'padak-cerveny', 'padak-zluty', 'padak-modry',
        'darek-cerveny-zavreny', 'darek-cerveny-otevreny', 'darek-cerveny-viko', 'darek-zeleny-zavreny', 'darek-zeleny-otevreny', 'darek-zeleny-viko',
        'darek-modry-zavreny', 'darek-modry-otevreny', 'darek-modry-viko'].map(id => `icons/cisty-den/${id}.webp`),
    // Váhy (vahy.js logika, vahy-ui.js obrazovky): stánek s Mudrlantem, díly váhy a 12 závaží (docs/obrazky/81-vahy.md)
    'vahy-zname.js', 'vahy.js', 'vahy-stanek-ui.js', 'vahy-ui.js',
    ...['trh', 'stanek', 'lucerna', 'lem', ...['klid', 'mrk', 'zira', 'radost', 'drbe'].map(id => `mudrlant-${id}`), 'stojan', 'rameno', 'miska', 'miska-okraj', ...['mosazne', 'litinove', 'sudove', 'kamenne', 'patinove', 'stribrne', 'bronzove', 'cervene', 'pohary', 'zelezne', 'pytel', 'kralovske'].map(id => `zavazi-${id}`)].map(id => `icons/vahy/${id}.webp`),
    // Karetní duel: dlaždice a načtení, hra jen s otevřeným duelem (DUEL výš)
    'duel-nacteni.js', 'duel-liga-ui.js', 'profil-hrace-ui.js', ...(DUEL_OPEN ? DUEL : []),
    // Hádej, co jsem a místa Hádej, kde jsem (hadej.js společná logika, hadej-co.js a hadej-kde.js hry, hadej-co-druhy.js otázky na hranici, druh, hadej-co-nabidka.js nabídka otázek, hadej-co-odhad.js co hráč po odpovědích čeká, hadej-kde-napovedy.js nápovědy Kde jsem, hadej-kde-oblast.js oblast ze všech tipů, hadej-kde-psany.js napsané město, hadej-kde-mapa.js směr podle mapy, hadej-kde-jmena.js jiná jména míst, hadej-kde-opravy.js opravy hadej-co-tip.js psaný tip, hadej-ui.js, hadej-co-ui.js
    // a hadej-kde-ui.js obrazovky), data z scripts/build-hadej.mjs a obrázky (docs/obrazky/84-hadej.md)
    'hadej.js', 'hadej-co-druhy.js', 'hadej-co-nabidka.js', 'hadej-co-odhad.js', 'hadej-co-jidlo.js', 'hadej-co.js', 'hadej-co-tip.js', 'hadej-kde-napovedy.js', 'hadej-kde-mapa.js', 'hadej-kde-oblast.js', 'hadej-kde-psany.js', 'hadej-kde-jmena.js', 'hadej-kde-opravy.js', 'hadej-kde.js', 'hadej-ui.js', 'hadej-co-ui.js', 'hadej-kde-vysledek-ui.js', 'hadej-kde-ui.js', 'mapa-hra.js', 'mapa-hra-ui.js', 'data/hadej-co.json', 'data/hadej-kde.json',
    ...['detektiv', 'cestovatel', 'kompas', 'strelka', 'lupa', 'pohlednice', 'spis'].map(id => `icons/hadej/${id}.webp`),
    // Nový vzhled her Hádej (docs/obrazky/88-hadej-vzhled.md, asi 420 kB): papíry stop a nápověd, pečeti, žetony ceny, špendlíky, sponka, páska,
    // zalepená obálka, korková nástěnka, stará mapa, pruhy hlaviček, razítka se zrnem a Mudrlant detektiv a cestovatel (celý cestovatel je
    // v záloze, nepoužívá se). Písma strojopisu a ručního písma (fonts/courier-prime-bold-*, fonts/kalam-bold-*) se stáhnou až při použití
    ...[...['svitek', 'pergamen', 'kartoteka', 'listek', 'telegram', 'denik', 'vystrizek', 'letenka', 'stitek', 'mapa', 'jizdenka', 'obalka', 'zapisnik', 'desky'].map(id => `papir-${id}`),
        'pecet-zelena', 'pecet-cervena', 'pecet-zlata', 'pecet-modra', 'zeton-bronz', 'zeton-stribro', 'zeton-zlato', 'spendlik-cerveny', 'spendlik-zluty', 'spendlik-modry',
        'sponka', 'paska', 'obalka-zavrena', 'korek', 'korek-ram', 'mapa-podklad', 'pas-pracovna', 'pas-cesta', 'razitko-zelene', 'razitko-cervene', 'razitko-zrno',
        'sova-detektiv', 'sova-detektiv-hlava', 'sova-cestovatel-hlava', 'tlacitko-kulate', 'otaznik', 'vlajka', 'stitek-mosazny'].map(id => `icons/hadej/${id}.webp`),
    // Seřaď to: Mudrlantova knihovna (docs/obrazky/118-razeni-knihovna.md, asi 110 kB)
    ...['kniha-0', 'kniha-1', 'kniha-2', 'kniha-3', 'kniha-4', 'kniha-5', 'kniha-6', 'kniha-ok', 'knihovna', 'knihovnik', 'knihovnik-hlava'].map(id => `icons/razeni/${id}.webp`),
    // Hnízdo (nest.js logika, nest-ui.js obrazovky); obrázky icons/hnizdo/ (i speciálních domovů, oddíl 87) a podklady mega vzácných karet icons/karty/ (asi 1 MB) se uloží
    // až při použití (minihra je dobrovolná, mega karta vzácná)
    'nest-cards.js', 'nest-karty-ukazky.js', 'nest-karty.js', 'nest-trznice.js', 'nest-kraje.js', 'nest-les.js', 'nest-vymeny.js', 'nest-spojeni.js', 'nest-presuny.js', 'nest-smena.js', 'nest-sazky.js', 'nest-cisty.js', 'nest-odmeny.js', 'nest-hlidani.js', 'nest-serie.js', 'nest-duel-odmeny.js', 'nest-dobyvani-odmeny.js', 'nest-domov-stavba.js', 'nest-stavba.js', 'nest-domovy.js', 'nest-pomucky.js', 'nest-mudrlant.js', 'nest-obaly.js', 'nest-upozorneni.js', 'nest-balicky.js', 'nest-par.js', 'nest-jmeno.js', 'nest-napovedy.js', 'nest-talent.js', 'nest-strazce.js', 'nest-partak.js', 'nest-pouto.js', 'nest-vychova.js', 'nest-prani-dne-texty.js', 'nest-pohadky-stred.js', 'nest-pohadky-zapad.js', 'nest-pohadky-vychod.js', 'nest-pohadky.js', 'nest-prani-dne.js', 'nest-predmety.js', 'nest-nalezy.js', 'nest-nater.js', 'nest-zrani.js', 'nest-bozske.js', 'nest-vzory.js', 'nest-skupiny.js', 'nest-realvejce.js', 'nest.js', 'nest-tilt.js', 'nest-binder.js', 'nest-album.js', 'nest-reveal.js', 'nest-odhaleni-predem.js', 'nest-promena.js', 'nest-photo.js', 'cisty-den-tapeta.js', 'nest-skills.js', 'nest-talent-ui.js', 'nest-strazce-ui.js', 'nest-uceni-otazky.js', 'nest-uceni-ui.js', 'nest-card.js', 'nest-card-styles.js', 'nest-card-mega.js', 'nest-card-mega-dalsi.js', 'nest-card-more.js', 'nest-card-luxus.js', 'nest-card-dalsi.js', 'nest-card-obrazy.js', 'nest-card-eggs.js', 'nest-cards-ui.js', 'nest-profile.js', 'nest-predem.js', 'nest-ui.js', 'nest-pack.js', 'nest-burza-ui.js', 'nest-burza-karta-ui.js', 'nest-burza-filtr-ui.js', 'nest-smena-ui.js', 'nest-misto-ui.js', 'nest-sbirka-ui.js', 'nest-kad-ui.js', 'nest-les-ui.js', 'nest-trznice-ui.js', 'nest-zasoba-ui.js', 'nest-nalezy-ui.js', 'nest-udalosti-ui.js', 'nest-bozske-ui.js', 'nest-vzory-ui.js', 'nest-pece-ui.js', 'nest-domov-stavba-ui.js', 'nest-stavba-ui.js', 'nest-domovy-ui.js', 'nest-zazitek-ui.js', 'nest-voda.js', 'nest-snih.js', 'nest-zima.js', 'nest-ozdoby-mista.js', 'nest-hovor.js', 'nest-neporadek-ui.js', 'nest-zalozky-ui.js', 'nest-sklad-ui.js', 'nest-ukazatele-ui.js', 'nest-mrizka-ui.js', 'nest-mudrlant-vyber-ui.js', 'nest-mudrlant-kdy-ui.js', 'nest-mudrlant-komu-ui.js', 'nest-prani.js', 'nest-prani-ui.js', 'nest-mudrlant-prani-ui.js', 'nest-mudrlant-ui.js', 'nest-dev-vejce-ui.js', 'nest-dev-ui.js', 'nest-prechody-ui.js', 'nest-krajina-ui.js', 'nest-obyvatele-ui.js', 'nest-par-ui.js', 'nest-balicek-ui.js', 'vanocni-darek.js', 'nest-rozbaleni-ui.js', 'nest-balicek-obsah-ui.js', 'nest-balicky-ui.js', 'nest-pomucky-ui.js', 'nest-jmeno-ui.js', 'nest-pruvodce-ui.js', 'nest-ohlaseni-ui.js', 'nest-duel-ui.js', 'nest-duel-odmeny-ui.js', 'nest-dobyvani-odmeny-ui.js', 'nest-realvejce-ui.js', 'nest-atlas-ui.js', 'nest-zpet-ui.js', 'nest-lihnuti-ui.js', 'nest-bublina-ui.js', 'nest-schopnost-ui.js', 'nest-vychova-ui.js', 'nest-prani-dne-ui.js',
    // Písma sběratelské karty (fonts/, nest-card.js) se tu nepřednačítají: stáhnou se, až hráč kartu poprvé vytvoří (networkFirst níž)
    // Postup bonusových funkcí v účtu (bonus-sync.js, schéma 52)
    'bonus-sync.js',
    // Fotky otázek jako blob: bez názvu souboru (photo-blob.js; samotné fotky z Commons se do mezipaměti neukládají)
    'photo-blob.js',
    // Dobývání (conquest.js, conquest-ui.js) a jeho mapy (scripts/build-dobyvani.js)
    'conquest-odmena.js', 'conquest-pamet.js', 'conquest-zvuky.js', 'conquest-otazky.js', 'data/dobyvani-otazky.json', 'conquest-lobby-ui.js', 'conquest-vzhled.js', 'conquest-menu.js', 'conquest-deska.js', 'conquest-strany-ui.js', 'conquest.js', 'conquest-ui.js', 'data/dobyvani-evropa.json', 'data/dobyvani-afrika.json', 'data/dobyvani-asie.json', 'data/dobyvani-amerika.json', 'data/dobyvani-cesko.json',
    // Záložka Dnes (dnes-ui.js): pozadí banneru Hnízda (les) a obrázky karty Hraj dál (dnes-hraj-dal.js, asi 300 kB), jsou na hlavní
    // obrazovce, proto i offline
    'icons/dnes/banner-les.webp', ...['hraj-karty', 'hraj-houpacka', 'souperi-souboj', 'souperi-mapa', 'souperi-duel'].map(id => `icons/dnes/${id}.webp`),
    // Masky loga (čepice, ruka, obojí: bez načtené masky by se sova nevykreslila) a logo bez monoklu
    'icons/logo.webp', 'icons/logo-maska.webp', 'icons/logo-maska-ruka.webp', 'icons/logo-maska-oba.webp', 'icons/logo-bez-monoklu.webp', ...[2, 3, 4, 5].flatMap(n => [`icons/logo-vek${n}.webp`, `icons/logo-vek${n}-bez-monoklu.webp`]), ...['zemepis', 'vlajky', 'historie', 'mytologie', 'biologie', 'geologie', 'chemie', 'fyzika', 'umeni', 'architektura', 'hudba', 'literatura', 'film', 'sport', 'technika', 'jidlo', 'mix', 'chyby', 'dnes', 'vyzva', 'napoveda', 'stopky', 'serie', 'sova-radost', 'sova-smutek', 'sova-premysleni', 'sova-oslava', 'sova-vitez', 'sova-prohra', 'sova-vitej', 'sova-retez', 'sova-vyzva', 'sova-serie', 'sova-spi', 'liga-bronz', 'liga-stribro', 'liga-zlato', 'liga-platina', 'liga-diamant', 'liga-mistr', 'turnaj', 'nahodny', 'kod', 'cile', 'procvicovani', 'sova-tip', 'sova-titul-1', 'sova-titul-2', 'sova-titul-3', 'sova-titul-4', 'sova-titul-5', 'sova-titul-6', 'sova-titul-7', 'sova-titul-8', 'sova-titul-9', 'sova-titul-10', 'sova-titul-11', 'truhla', 'ochrana-serie', 'diplom', 'truhla-otevrena', 'sampion-sezony',
        // Režimy, Učení, Skupiny, Archiv turnajů a pózy sovy do prázdných míst (docs/OBRAZKY.md č. 79–89)
        'rezim-bleskovka', 'rezim-preziti', 'rezim-mapa', 'ucit-prohlizet', 'ucit-procvicit', 'skupiny', 'archiv-turnaju', 'sova-zvonek', 'sova-dalekohled', 'sova-ceka', 'sova-prazdna-posta', 'sova-cisty-sesit', 'sova-prach',
        // Skládačka, Seřaď to, Jednohubka a Cestovní pas (docs/OBRAZKY.md č. 1304–1307)
        'skladacka', 'serad-to', 'jednohubka', 'cestovni-pas',
        // Váhy (vahy.js ART) a ikona závaží na tlačítku Zvážit (docs/obrazky/81-vahy.md)
        'vahy', 'vahy-zavazi',
        // Hádej, co jsem a Hádej, kde jsem (hadej-co.js a hadej-kde.js ART, docs/obrazky/84-hadej.md)
        'hadej-co', 'hadej-kde',
        // Sezóna, album sbírky a vitrína (docs/OBRAZKY.md č. 133, 148, 150; odznak Sběratel č. 149 je v BADGE_ART)
        'sezona', 'album', 'vitrina',
        // Sezónní truhly podle ročního období (season.js CHEST_READY, docs/OBRAZKY.md č. 175–176)
        'truhla-zima', 'truhla-zima-otevrena', 'truhla-jaro', 'truhla-jaro-otevrena', 'truhla-leto', 'truhla-leto-otevrena', 'truhla-podzim', 'truhla-podzim-otevrena',
        // Ligová sezóna a Mudrlantova kronika (docs/OBRAZKY.md č. 147 a 205)
        'ligova-sezona', 'sova-kronika',
        // Zlatá otázka (gold.js ART, č. 206–209 a 211)
        'zlata-otazka', 'zlaty-stripek', 'zlata-truhla', 'zlata-truhla-otevrena', 'zlatokop',
        // Dobývání (conquest.js ART, č. 234–239 a 260–263)
        'dobyvani', 'hrad-domov', 'poklad', 'vetrna-ruzice', 'plachetnice', 'morska-prisera', 'kartuse-sirka',
        'pecet', 'vavrin', 'sova-dobyvatel', 'mince', 'mince-hromadka', 'sova-sazka',
        // Řetězovka (chain.js ART a výsledek, č. 212 a 214: sova s řetězem, prasklý článek)
        'retezovka', 'clanek-prasknuty',
        // Pomůcka Záchrana navíc (conquest.js ITEMS.chain_rescue, č. 360)
        'zachrana-navic', 'boss-dvojity-uder', 'boss-zmrazeni', 'boss-srdce', 'boss-napoveda', 'boss-pokus', 'boss-vybava',
        // Pomůcka Ankh vzkříšení (conquest.js ITEMS.revive, č. 361)
        'vzkriseni',
        // Pomůcky Tah navíc a 50/50 (conquest.js ITEMS, č. 309 a 310)
        'tah-navic', 'pul-na-pul',
        // Motivace (č. 311, 315, 316): sova s hvězdou prestiže, sova s pozvánkou, tematický víkend
        'sova-prestiz-hvezda', 'sova-pozvanka', 'vikend',
        // Zlatá pečeť Mého oboru a pohár vítěze turnaje (docs/obrazky/161)
        'zlata-pecet', 'turnaj-pohar'].map(id => `icons/topics/${id}.webp`),
    // Medailony prestiže ★1–★10, sova prestiže (prestige.js ART, app.js PRESTIGE_OWL_ART, č. 368–378) a barvy krystalu ★10
    // pro rozsvěcování od ★11 (scripts/prestige-gem.py)
    ...PRESTIGE_ART.map(id => `icons/topics/${id}.webp`),
    // Boss týdne (boss.js ART): čtyři stupně každého bosse a jeho aréna
    ...['kapitan', 'rytir', 'alchymista', 'amper', 'maestro', 'druid', 'olympan', 'reziser', 'herold', 'permonik', 'stavitel', 'malir', 'kronikar', 'trener', 'vynalezce', 'sefkuchar'].flatMap(id => [`boss-${id}`, `boss-${id}-zraneny`, `boss-${id}-vkoncich`, `boss-${id}-porazeny`, `arena-${id}`]).map(id => `icons/topics/${id}.webp`),
    // Stavby na mapě Dobývání (conquest.js BUILDINGS, scripts/building-art.py): základ a vrstva střech a vlaječek v barvě hráče
    // a základní stavby a ozdoby z bloku 41 (strážní věž, důl, tábor obléhatelů, pomník vítěze; zřícenina bez vrstvy barvy). Stavby v sadách
    // hradů (vez-<sada>, dul-<sada>, zricenina-<sada>) se uloží až při použití jako ostatní obrázky sad
    ...['palisada', 'hradba', 'pevnost', 'hrad-domov', 'hrad-domov-1', 'hrad-domov-2', 'hrad-domov-3', 'vez', 'dul', 'tabor', 'pomnik'].flatMap(id => [`icons/stavby/${id}.webp`, `icons/stavby/${id}-barva.webp`]),
    'icons/stavby/zricenina.webp',
    // Článek na kovadlině v Řetězovce (chain-ui.js sceneHtml, scripts/chain-links.py)
    ...['celem', 'bokem', 'prasknuty', 'bokem-prasknuty'].map(id => `icons/retez/${id}.webp`),
    // Bezešvé textury (zlatá fólie Zlaté otázky, pergamen a moře map Dobývání; č. 210, 232, 233)
    ...['textura-zlato', 'textura-pergamen', 'textura-pergamen-svetly', 'textura-more', 'textura-akvarel', 'textura-kuze', 'karta-rub'].map(id => `icons/textury/${id}.webp`),
    // Okna záložky Postup (docs/obrazky/128-postup.md): kovy medailí, zlatý medailon, skříň Vitríny a stránka cestovního pasu
    ...['medaile-bronze', 'medaile-silver', 'medaile-gold', 'medaile-brand', 'medaile-diamond', 'medailon', 'vitrina', 'pas-strana'].map(id => `icons/postup/${id}.webp`),
    // Sezóna v náladě měsíce: cesta na kopec s truhlou pro každý měsíc (season-vzhled.js artSrc, docs/OBRAZKY.md oddíl 69, asi 150 kB)
    ...Array.from({ length: 12 }, (_, i) => `icons/sezona/mesic-${String(i + 1).padStart(2, '0')}.webp`),
    // Výplně území a vzácné znaky Dobývání (icons/vzory, icons/znaky; conquest.js PATTERNS, RARE_EMBLEMS) tu nejsou: jsou to odměny
    // jen některých hráčů (asi 0,6 MB), uloží se až při použití (networkFirst níže). Stejně sady hradů (icons/stavby/hrad-<sada>-*
    // a opevneni-<sada>-*, conquest.js CASTLE_SETS, asi 0,26 MB): uloží se, až je hráč nebo soupeř na mapě poprvé má
    ...BADGE_ART.map(id => `icons/topics/odznak-${id}.webp`), ...AVATAR_ART.map(id => `icons/avatars/${id}.webp`), ...ANIMAL_ART.map(id => `icons/zviratka/${id}.webp`), ...FRAME_ART.map(id => `icons/frames/${id}.webp`), 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
// Nasazení sem dosadí balíky skriptů a stylů s otiskem v názvu (scripts/balicky.js, docs/sovicka/140-start-balicky.md):
// { files: balíky, inside: soubory, které jsou v nich }. Ukládají se balíky a soubory z nich už zvlášť ne
const BALIKY = {"files":["styl-16b0cf37e522.css","js/1-94bb58ac92bf.js","js/2-d6b7ef24eaf7.js","js/3-0c31acc8ee4d.js","js/4-2faa71822e8c.js","js/5-1cc9a6dd43e9.js","js/6-14b9d79a5935.js","js/7-46b056556e22.js","js/8-8608d2703f1c.js"],"inside":["styles.css","config.js","monitor.js","auth.js","slova.js","social.js","question-report.js","answer-stats.js","icons.js","popis-citelnost.js","jmena-obyvatel.js","quiz-core.js","medaile.js","pohyb.js","cisty-den-darky.js","cisty-den-anim.js","photo-source.js","photo-source-ui.js","photo-blob.js","visuals.js","question-map.js","mapa-vysledku.js","mapa-vysledku-ui.js","numeric-questions.js","time-questions.js","look-flags.js","look.js","look-themes.js","robe-color.js","look-robes.js","look-frames.js","look-ramecky.js","look-ramecky-okno-ui.js","doplnky-barva.js","look-owl.js","look-satnik.js","hlavicka-pohyb.js","rating.js","league-seasons.js","showcase.js","prestige.js","weekend.js","referral.js","tournament.js","turnaj-pripominka.js","review.js","goals.js","chronicle.js","statistiky.js","nest-hlasy.js","zvuky.js","sound.js","modes.js","midnight.js","snack.js","tips.js","friends.js","groups.js","tutorial.js","push.js","denni-zname.js","denni-vyber.js","pulnoc-vyber.js","pulnoc-ui.js","daily-quiz.js","daily-quiz-druhy.js","quiz-streak.js","weekend-quiz.js","mystery-zname.js","mystery-poradi.js","psany-tip.js","mystery.js","mystery-story.js","boss.js","share-card-boss.js","share-card-den.js","share-card.js","ochrana-serie.js","postup-klice.js","prenos.js","postup-ucty.js","postup-zapojeni.js","postup-jiny-ui.js","rewards.js","season-vzhled.js","season.js","album.js","passport.js","passport-razitko.js","passport-mapa.js","passport-ui.js","gold.js","conquest-odmena.js","conquest-pamet.js","conquest-zvuky.js","conquest-otazky.js","conquest-lobby-ui.js","conquest-vzhled.js","conquest-menu.js","conquest-deska.js","conquest-strany-ui.js","conquest.js","conquest-ui.js","bets.js","obor.js","topics/zemepis.js","meny-zajimavosti.js","topics/vlajky.js","topics/historie.js","topics/mytologie.js","topics/biologie.js","topics/geologie.js","topics/chemie.js","topics/fyzika.js","topics/umeni.js","topics/architektura.js","topics/hudba.js","topics/literatura.js","topics/film.js","topics/sport.js","topics/technika.js","topics/jidlo.js","chain-pestrost.js","chain-doplneni.js","chain-hotove.js","chain-nanecisto.js","chain-ui.js","chain-vysledek-ui.js","chain.js","serad-zname.js","sorting.js","puzzle-dilky.js","puzzle-obrazky.js","puzzle.js","minigame-rank.js","vahy-zname.js","vahy.js","vahy-stanek-ui.js","vahy-ui.js","duel-nacteni.js","duel-liga-ui.js","profil-hrace-ui.js","hadej.js","hadej-co-druhy.js","hadej-co-nabidka.js","hadej-co-odhad.js","hadej-co-jidlo.js","hadej-co.js","hadej-kde-napovedy.js","hadej-kde-mapa.js","hadej-kde-oblast.js","hadej-kde-psany.js","hadej-kde-jmena.js","hadej-kde-opravy.js","hadej-kde.js","hadej-ui.js","hadej-co-tip.js","hadej-co-ui.js","hadej-kde-vysledek-ui.js","hadej-kde-ui.js","mapa-hra.js","mapa-hra-ui.js","nest-cards.js","nest-karty.js","nest-trznice.js","nest-kraje.js","nest-les.js","nest-vymeny.js","nest-domov-stavba.js","nest-stavba.js","nest-zima.js","nest-domovy.js","nest-pomucky.js","nest-mudrlant.js","nest-obaly.js","nest-par.js","nest-upozorneni.js","nest-balicky.js","nest-spojeni.js","nest-presuny.js","nest-smena.js","nest-sazky.js","nest-cisty.js","nest-odmeny.js","nest-hlidani.js","nest-serie.js","nest-duel-odmeny.js","nest-dobyvani-odmeny.js","nest-jmeno.js","nest-napovedy.js","nest-talent.js","nest-strazce.js","nest-partak.js","nest-pouto.js","nest-vychova.js","nest-prani-dne-texty.js","nest-pohadky-stred.js","nest-pohadky-zapad.js","nest-pohadky-vychod.js","nest-pohadky.js","nest-prani-dne.js","nest-predmety.js","nest-nalezy.js","nest-vzory.js","nest-nater.js","nest-zrani.js","nest-bozske.js","nest-skupiny.js","nest-realvejce.js","nest.js","nest-tilt.js","nest-binder.js","nest-album.js","nest-promena.js","nest-ozdoby-mista.js","nest-photo.js","cisty-den-tapeta.js","nest-skills.js","nest-talent-ui.js","nest-strazce-ui.js","nest-uceni-otazky.js","nest-uceni-ui.js","nest-card.js","nest-card-styles.js","nest-card-mega.js","nest-card-mega-dalsi.js","nest-card-more.js","nest-card-luxus.js","nest-card-dalsi.js","nest-card-obrazy.js","nest-card-eggs.js","nest-cards-ui.js","nest-reveal.js","nest-odhaleni-predem.js","nest-profile.js","nest-pack.js","nest-karty-ukazky.js","nest-burza-karta-ui.js","nest-burza-filtr-ui.js","nest-smena-ui.js","nest-misto-ui.js","nest-burza-ui.js","nest-vychova-ui.js","nest-prani-dne-ui.js","nest-sbirka-ui.js","nest-kad-ui.js","nest-les-ui.js","nest-zasoba-ui.js","nest-nalezy-ui.js","nest-trznice-ui.js","nest-udalosti-ui.js","nest-vzory-ui.js","nest-bozske-ui.js","nest-hovor.js","nest-pece-ui.js","nest-domov-stavba-ui.js","nest-stavba-ui.js","nest-domovy-ui.js","nest-zazitek-ui.js","nest-voda.js","nest-snih.js","nest-neporadek-ui.js","nest-zalozky-ui.js","nest-sklad-ui.js","nest-ukazatele-ui.js","nest-mrizka-ui.js","nest-mudrlant-vyber-ui.js","nest-mudrlant-kdy-ui.js","nest-mudrlant-komu-ui.js","nest-prani.js","nest-prani-ui.js","nest-mudrlant-prani-ui.js","nest-mudrlant-ui.js","nest-dev-vejce-ui.js","nest-dev-ui.js","nest-prechody-ui.js","nest-krajina-ui.js","nest-obyvatele-ui.js","nest-par-ui.js","nest-balicek-ui.js","vanocni-darek.js","nest-rozbaleni-ui.js","nest-balicek-obsah-ui.js","nest-balicky-ui.js","nest-pomucky-ui.js","nest-jmeno-ui.js","nest-pruvodce-ui.js","nest-ohlaseni-ui.js","nest-duel-ui.js","nest-duel-odmeny-ui.js","nest-dobyvani-odmeny-ui.js","nest-realvejce-ui.js","nest-atlas-ui.js","nest-zpet-ui.js","nest-lihnuti-ui.js","nest-bublina-ui.js","nest-schopnost-ui.js","nest-predem.js","nest-ui.js","look-ucet.js","bonus-sync.js","gold-ui.js","zvuky-hra-ui.js","hudba.js","hudba-ui.js","odznaky-ui.js","vitrina-ui.js","denni-vzhled.js","zajimavost.js","dnes-hraj-dal.js","dnes-ui.js","prehled-dne.js","prehled-dne-ui.js","dnes-archiv.js","dnes-archiv-ui.js","daily-quiz-archiv.js","boss-odpovedi.js","vikend-vyber.js","vikend-otazka.js","weekend-quiz-ui.js","gift-notice.js","nest-ucty.js","nest-usazeni.js","cas-serveru.js","partak-rada-ui.js","profilovka-vyzva.js","vstup-ucet.js","cisty-den.js","cisty-den-ui.js","prenos-ui.js","app.js"]};
if (BALIKY) APP_SHELL.splice(0, APP_SHELL.length, ...APP_SHELL.filter(entry => !BALIKY.inside.includes(entry)), ...BALIKY.files);

// cache: 'no-cache' – soubor ze sítě se ověří u serveru (GitHub Pages je jinak nechává platit 10 minut), nezměněný vrátí jen krátké 304
const shellRequest = (entry, mode = 'no-cache') => new Request(entry, { cache: mode });
// Otisky obsahu (precache.json, vzniká při nasazení: scripts/precache-manifest.js): soubor, který se od minulé verze nezměnil, se při
// instalaci vezme z mezipaměti předchozí verze (otisk se ověří přímo na uloženém obsahu, takže se verze nesmíchají) a ze sítě se
// stáhne jen to, co se změnilo. Dřív se při každém nasazení ověřovalo u serveru všech ~680 souborů (~36 MB): na mobilu to trvalo
// dlouho, instalace občas selhala a aplikace se pak po nasazení obnovovala několikrát za sebou. Rozpracovaná instalace téže verze
// (přerušená, selhaná) pokračuje tam, kde skončila. Bez otisků (vývoj, starý precache.json z mezipaměti serveru) se stáhne vše.
const MANIFEST = 'precache.json';
const SHELL_WORKERS = 6;
const sha1 = async (buffer) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', buffer))].map(byte => byte.toString(16).padStart(2, '0')).join('');
const loadManifest = () => fetch(MANIFEST, { cache: 'no-cache' })
    .then(response => (response.ok ? response.json() : null))
    .then(data => (data && data.cache === CACHE_NAME && data.files && typeof data.files === 'object' ? data.files : null))
    .catch(() => null);
// Soubor ze sítě; když obsah nesedí s otiskem (zastaralá kopie v mezipaměti serveru), zkusí se ještě jednou úplně bez mezipaměti.
// Nesedí-li ani pak, uloží se, co server vrací (jako dřív bez otisků): instalace kvůli otisku nikdy neselže, aplikace se aktualizuje
const fetchChecked = async (cache, entry, want) => {
    let response = await fetch(shellRequest(entry));
    if (response.ok && want && await sha1(await response.clone().arrayBuffer()) !== want) response = await fetch(shellRequest(entry, 'reload'));
    if (!response.ok) throw new Error(`${entry}: ${response.status}`);
    await cache.put(shellRequest(entry), response);
};
// Stejný obsah v mezipaměti této verze (rozpracovaná instalace) nebo předchozí: 'own' = už je na místě, 'copied', nebo '' = stáhnout
const reuseShell = async (cache, sources, entry, want) => {
    for (const source of sources) {
        const response = await source.match(shellRequest(entry));
        if (!response || !response.ok || await sha1(await response.clone().arrayBuffer()) !== want) continue;
        if (source === cache) return 'own';
        await cache.put(shellRequest(entry), response);
        return 'copied';
    }
    return '';
};
const installShell = async () => {
    const cache = await caches.open(CACHE_NAME);
    const hashes = self.crypto && crypto.subtle ? await loadManifest() : null;
    if (!hashes) {
        await cache.addAll(APP_SHELL.map(entry => shellRequest(entry)));
        return;
    }
    const keys = await caches.keys();
    const older = keys.filter(key => key !== CACHE_NAME && key.startsWith('mudrlant-') && !key.startsWith('mudrlant-obrazky-') && !key.startsWith('mudrlant-album-'));
    const sources = [cache, ...await Promise.all(older.map(key => caches.open(key)))];
    const queue = APP_SHELL.slice();
    await Promise.all(Array.from({ length: SHELL_WORKERS }, async () => {
        while (queue.length) {
            const entry = queue.shift();
            const want = hashes[entry];
            if (!want || !await reuseShell(cache, sources, entry, want)) await fetchChecked(cache, entry, want);
        }
    }));
};
// Otisky všech obrázků mimo APP_SHELL (obrazky.bin, vzniká při nasazení: scripts/precache-manifest.js; asi 4 bajty na obrázek):
// seřazená čísla = první 4 bajty SHA-1 z „cesta\nobsah“, první číslo v souboru je otisk názvu verze. Uložený obrázek, jehož otisk
// v seznamu je, se nezměnil a ukáže se bez sítě; překreslený se vezme hned ze sítě (imageFirst). Bez seznamu (vývoj, chyba stahování)
// platí ověření na pozadí jako dřív.
const IMAGE_LIST = 'obrazky.bin';
const firstWord = async (buffer) => new DataView(await crypto.subtle.digest('SHA-1', buffer)).getUint32(0);
const readImageList = async (response) => {
    if (!response || !response.ok) return null;
    const view = new DataView(await response.arrayBuffer());
    if (view.byteLength < 8 || view.byteLength % 4 || view.getUint32(0) !== await firstWord(new TextEncoder().encode(CACHE_NAME))) return null;
    const words = new Uint32Array(view.byteLength / 4 - 1);
    for (let i = 0; i < words.length; i++) words[i] = view.getUint32(4 + i * 4);
    return words;
};
const installImageList = async () => {
    if (!self.crypto || !crypto.subtle) return;
    try {
        for (const mode of ['no-cache', 'reload']) {
            const response = await fetch(IMAGE_LIST, { cache: mode });
            if (!await readImageList(response.clone())) continue;
            await (await caches.open(CACHE_NAME)).put(shellRequest(IMAGE_LIST), response);
            return;
        }
    } catch (error) { /* bez seznamu se obrázky ověřují na pozadí */ }
};
self.addEventListener('install', (event) => {
    event.waitUntil(Promise.all([installShell(), installImageList()]).then(() => self.skipWaiting()));
});

// Obrázky, písma, zvuky (zvuky/) a hudba (hudba/) mimo APP_SHELL (icons/hnizdo asi 100 MB, icons/karty, icons/doplnky, fonts/): vlastní mezipaměť, která přežije
// nasazení. Dřív je každé nasazení (i několikrát denně) smazalo a každé okno s obrázky je pak při prvním otevření stahovalo znovu,
// na slabém signálu až NETWORK_WAIT. Uložený obrázek se teď vrátí hned; po novém nasazení se jednou porovná se seznamem otisků
// (obrazky.bin) a překreslený se hned stáhne. Dřív se nejdřív ukázal starý a nový až při dalším otevření (22. 12. 2026: hlava wyverny
// se při úsměvu přebarvila, i když oprava byla den nasazená). Bez seznamu se ověří na pozadí u serveru. Nejvýš IMAGE_MAX souborů
// (nejdéle uložené jdou pryč první). Jiný název IMAGE_CACHE = celá mezipaměť obrázků se smaže (activate).
const IMAGE_CACHE = 'mudrlant-obrazky-v1';
const IMAGE_MAX = 6000;
const IMAGE_TRIM_EVERY = 100;
const SAVED = 'x-mudrlant-ulozeno';
// Otisk uloženého obrázku (číslo ze seznamu obrazky.bin) v hlavičce: po nasazení stačí zjistit, jestli v seznamu nové verze je.
// Dřív se každý obrázek po každém nasazení při prvním použití celý přečetl, spočítal a znovu zapsal
const WORD = 'x-mudrlant-otisk';
const DEPLOYED_KEY = 'sw-nasazeno';
const isImage = (url) => /\.(?:webp|png|jpe?g|gif|svg|avif|woff2?|ttf|otf|mp3)$/i.test(new URL(url).pathname);
const deployedKey = () => new URL(DEPLOYED_KEY, scopeUrl()).href;

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        const images = await caches.open(IMAGE_CACHE);
        // Obrázky, které stará verze uložila do své mezipaměti, se přenesou (bez data uložení: na pozadí se jednou ověří)
        const older = keys.filter(key => key !== CACHE_NAME && !key.startsWith('mudrlant-obrazky-') && !key.startsWith('mudrlant-album-'));
        for (const key of older) {
            const old = await caches.open(key);
            for (const request of await old.keys()) {
                if (!isImage(request.url) || inShell(request.url) || await images.match(request)) continue;
                const response = await old.match(request);
                if (response && response.ok) await images.put(request, response);
            }
        }
        await images.put(deployedKey(), new Response(String(Date.now())));
        // Malé karty alba (nest-binder.js, mudrlant-album-…) přežijí novou verzi: jinak by se po každém nasazení kreslily znovu;
        // jejich staré verze uklízí nest-binder.js sám
        await Promise.all(keys.filter(key => key !== CACHE_NAME && key !== IMAGE_CACHE && !key.startsWith('mudrlant-album-')).map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

// Jen vlastní soubory aplikace; Wikipedie, fotky a mapy jdou přímo na síť
// Soubory aplikace z APP_SHELL (skripty, data témat, obrázky) se berou rovnou z mezipaměti této verze: instalace je stáhla všechny
// najednou, takže kód i data jsou vždy ze stejného nasazení (dřív síť s přednostní mohla po nasazení smíchat nový skript se starými daty
// a dva hráči pak dostali jinou dnešní otázku) a hlavně se nic nestahuje znovu – na pomalé síti se dřív každé téma (stovky kB) stahovalo
// při každém spuštění až NETWORK_WAIT. Nová verze = nový service worker (jiný CACHE_NAME), který po instalaci stránku obnoví (app.js).
// Stránka (navigace) také z mezipaměti této verze, ať k ní patří skripty. Ostatní soubory (třeba verze) a vše, co v mezipaměti
// chybí: síť má přednost, bez internetu, nebo když síť visí déle než NETWORK_WAIT (slabý signál), poslouží mezipaměť; čerstvá odpověď
// ze sítě ji pak stejně aktualizuje.
const NETWORK_WAIT = 4000;
const plainUrl = (url) => { const { origin, pathname } = new URL(url); return `${origin}${pathname}`; };
const shellCache = () => caches.open(CACHE_NAME);
const scopeUrl = () => (self.location && self.location.href) || `${self.location.origin}/`;
let shellPaths = null;
const inShell = (url) => {
    if (!shellPaths) shellPaths = new Set(APP_SHELL.map(entry => new URL(entry, scopeUrl()).pathname));
    return shellPaths.has(new URL(url).pathname);
};
self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    if (inShell(request.url)) {
        // Jen z mezipaměti této verze (caches.match by během instalace nové verze sáhl i do její rozpracované mezipaměti). Hledá se přesnou
        // adresou bez parametrů, ne přes ignoreSearch: to prochází celou mezipaměť (viz imageFirst)
        const own = shellCache().then(cache => cache.match(plainUrl(request.url))).catch(() => undefined);
        event.respondWith(own.then(cached => cached || networkFirst(event)));
        return;
    }
    event.respondWith(isImage(request.url) ? imageFirst(event) : networkFirst(event));
});
// Čas posledního nasazení (activate) jednou za běh service workeru
let deployedAt = null;
const lastDeploy = (cache) => {
    if (!deployedAt) deployedAt = cache.match(deployedKey()).then(response => (response ? response.text() : '0')).then(Number).catch(() => 0);
    return deployedAt;
};
// Seznam otisků této verze (jednou za běh service workeru) a porovnání uloženého obrázku s ním: true = nezměněný, false = změněný
// nebo smazaný, null = seznam není
let imageList = null;
const loadImageList = () => {
    if (!imageList) imageList = caches.open(CACHE_NAME).then(cache => cache.match(shellRequest(IMAGE_LIST))).then(readImageList).catch(() => null);
    return imageList;
};
const listed = (list, word) => {
    let low = 0;
    let high = list.length - 1;
    while (low <= high) {
        const middle = (low + high) >> 1;
        if (list[middle] === word) return true;
        if (list[middle] < word) low = middle + 1; else high = middle - 1;
    }
    return false;
};
const canHash = () => Boolean(self.crypto && crypto.subtle);
const wordOf = async (request, buffer) => {
    const name = decodeURIComponent(new URL(request.url).pathname.slice(new URL('./', scopeUrl()).pathname.length));
    const head = new TextEncoder().encode(`${name}\n`);
    const body = new Uint8Array(buffer);
    const both = new Uint8Array(head.length + body.length);
    both.set(head);
    both.set(body, head.length);
    return firstWord(both.buffer);
};
const sameImage = async (request, cached) => {
    const list = canHash() ? await loadImageList() : null;
    if (!list) return null;
    const word = cached.headers.get(WORD);
    return listed(list, word ? Number(word) : await wordOf(request, await cached.clone().arrayBuffer()));
};
let imageSaves = 0;
// Uloží obrázek s časem uložení (jen skutečný obrázek: přihlašovací stránka Wi-Fi, HTML místo obrázku, se neuloží)
const storeImage = async (cache, request, response) => {
    if (!response.ok || response.status !== 200 || /text\/html/i.test(response.headers.get('content-type') || '')) return;
    const headers = new Headers(response.headers);
    headers.set(SAVED, String(Date.now()));
    const body = await response.blob();
    if (canHash()) headers.set(WORD, String(await wordOf(request, await body.arrayBuffer())));
    await cache.put(request, new Response(body, { status: 200, statusText: response.statusText, headers }));
    if (++imageSaves % IMAGE_TRIM_EVERY === 0) await trimImages(cache);
};
// Po nasazení na pozadí jednou za verzi (zprávu obrazky-obnov posílá nest-predem.js, až má aplikace klid): uložené obrázky, které nová
// verze překreslila, se stáhnou znovu, takže hráč po klepnutí nečeká ani na ně. Smazaný obrázek (404) se z mezipaměti odstraní.
const REFRESHED_KEY = 'sw-obrazky-obnovene';
const REFRESH_BLOCK = 40;
let refreshing = null;
const refreshImages = async () => {
    const list = canHash() ? await loadImageList() : null;
    const own = await shellCache();
    if (!list || await own.match(new URL(REFRESHED_KEY, scopeUrl()).href)) return 0;
    const cache = await caches.open(IMAGE_CACHE);
    const requests = (await cache.keys()).filter(request => request.url !== deployedKey());
    let count = 0;
    for (let i = 0; i < requests.length; i += REFRESH_BLOCK) {
        await Promise.all(requests.slice(i, i + REFRESH_BLOCK).map(async request => {
            const cached = await cache.match(request);
            const word = cached && cached.headers.get(WORD);
            if (!word || listed(list, Number(word))) return;
            const response = await fetch(request.url, { cache: 'no-cache' });
            if (response.status === 404) await cache.delete(request); else await storeImage(cache, request, response);
            count++;
        }));
    }
    await own.put(new URL(REFRESHED_KEY, scopeUrl()).href, new Response(String(count)));
    return count;
};
// Obrázek ze sítě (stránka ho dostane hned, uložení doběhne na pozadí); mode 'no-cache' = ověřit u serveru (nezměněný vrátí jen 304)
const fetchImage = (event, cache, mode) => fetch(event.request, mode ? { cache: mode } : undefined).then(response => {
    event.waitUntil(storeImage(cache, event.request, response.clone()).catch(() => {}));
    return response;
});
// Nad IMAGE_MAX souborů jdou pryč ty nejdéle uložené (cache.keys vrací pořadí uložení; nezměněný obrázek se neukládá znovu)
const trimImages = async (cache) => {
    const keys = (await cache.keys()).filter(request => request.url !== deployedKey());
    await Promise.all(keys.slice(0, Math.max(0, keys.length - IMAGE_MAX)).map(request => cache.delete(request)));
};
// Uložený obrázek se hledá přesnou adresou (hledání podle klíče, desetiny ms). Možnost ignoreSearch se tu nesmí použít: prohlížeč pak
// prochází všechny uložené záznamy a u 3 000 obrázků trvalo jedno okno 0,5 až 2,5 s, i když bylo všechno v telefonu (hlášení
// 23. 12. 2026, docs/sovicka/52-obrazky-predem.md). Adresa s otiskem (?v=…: přední vrstvy Hnízda nesou svůj výřez, nest-domovy-ui.js
// frontSrc) je jiný soubor a stáhne se hned, starý by s novým kódem neseděl (jiný rozměr výřezu). Adresa bez parametrů smí najít
// uložený obrázek s parametry až jako poslední možnost bez internetu.
const findOffline = async (request) => await caches.match(request) || (new URL(request.url).search ? undefined : caches.match(request, { ignoreSearch: true }));
const imageFirst = (event) => (async () => {
    const cache = await caches.open(IMAGE_CACHE);
    const cached = await cache.match(event.request);
    if (!cached) return fetchImage(event, cache);
    // Uložený obrázek hned; uložený před posledním nasazením se jednou ověří: podle seznamu otisků (nezměněný bez sítě, změněný
    // rovnou ze sítě, na slabém signálu a bez internetu poslouží uložený), bez seznamu na pozadí u serveru
    const saved = Number(cached.headers.get(SAVED)) || 0;
    if (saved >= await lastDeploy(cache)) return cached;
    const same = await sameImage(event.request, cached).catch(() => null);
    // Nezměněný: jen obrázek uložený ještě bez otisku se jednou zapíše znovu i s ním
    if (same) { if (!cached.headers.get(WORD)) event.waitUntil(storeImage(cache, event.request, cached.clone()).catch(() => {})); return cached; }
    const fresh = fetchImage(event, cache, 'no-cache');
    if (same === null) { event.waitUntil(fresh.catch(() => {})); return cached; }
    const wait = new Promise(resolve => setTimeout(() => resolve(null), NETWORK_WAIT));
    const response = await Promise.race([fresh.catch(() => null), wait]);
    event.waitUntil(fresh.catch(() => {}));
    return response && response.ok ? response : cached;
})().catch(() => findOffline(event.request).then(cached => cached || Response.error()));
const networkFirst = (event) => {
    const { request } = event;

    // Uložení čerstvé odpovědi do mezipaměti se dokončí, i když stránka mezitím dostala verzi z mezipaměti
    let saving = Promise.resolve();
    // Vždy ověřit u serveru (no-cache: nezměněný soubor vrátí jen krátké 304), ne brát z mezipaměti prohlížeče
    const fresh = request.mode === 'navigate'
        ? fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(response => response.redirected ? fetch(request) : response)
        : fetch(request, { cache: 'no-cache' });
    const fromNetwork = fresh.then(response => {
        // Do mezipaměti jen skutečný soubor: přihlašovací stránka Wi-Fi (HTML místo skriptu nebo dat) by ji jinak otrávila
        const type = response.headers.get('content-type') || '';
        const wrongType = request.mode !== 'navigate' && /text\/html/i.test(type) && !/\.html?$/i.test(new URL(request.url).pathname);
        if (response.ok && !wrongType) {
            const copy = response.clone();
            saving = caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
    });
    event.waitUntil(fromNetwork.then(() => saving).catch(() => {}));
    // Nejdřív přesnou adresou a adresou bez parametrů (rychlé), procházení celé mezipaměti (ignoreSearch) až bez internetu
    const saved = async () => await caches.match(request) || await caches.match(plainUrl(request.url)) || (request.mode === 'navigate' ? caches.match('index.html') : undefined);
    const lastResort = () => caches.match(request, { ignoreSearch: true }).then(cached => cached || Response.error());
    return (async () => {
        const cached = await saved();
        if (!cached) return fromNetwork.catch(lastResort);
        const slow = new Promise(resolve => setTimeout(() => resolve(cached), NETWORK_WAIT));
        return Promise.race([fromNetwork.catch(() => cached), slow]);
    })();
};

// Web push (odesílá GitHub Actions, viz docs/SUPABASE.md): ukáže upozornění a po klepnutí otevře aplikaci na záložce Soupeři (adresa ?tab=multi)
// (upozornění k výzvě rovnou výzvu, upozornění na útok v Dobývání rovnou hru: parametry vyzva a dobyvani)
const pushText = (value, max, fallback) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback);
// Jedna funkce pro skutečný push i pro zkoušku z vývojářského režimu (zpráva push-test od stránky): stejné ořezání textů, ikona, tag a adresa
const showPush = (data) => {
    const value = data && typeof data === 'object' ? data : {};
    const kind = pushText(value.kind, 30, 'mudrlant');
    return self.registration.showNotification(pushText(value.title, 80, 'Mudrlant'), {
        body: pushText(value.body, 200, ''), icon: 'icons/icon-192.png', tag: kind, data: { url: pushText(value.url, 200, './'), kind }
    });
};
self.addEventListener('push', (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (error) { data = {}; }
    event.waitUntil(showPush(data));
});
// Zkouška bez serveru (Nastavení → Vývojářský režim → Zkusit upozornění v tomto zařízení): zprávu smí poslat jen stránka téže aplikace
// (prohlížeč doručí service workeru zprávy jen z vlastního původu); odpověď (ukázáno / chyba) jde zpět přes předaný port
self.addEventListener('message', (event) => {
    const message = event.data;
    if (message && message.type === 'obrazky-obnov') {
        if (!refreshing) refreshing = refreshImages().catch(() => 0).then(() => { refreshing = null; });
        if (event.waitUntil) event.waitUntil(refreshing);
        return;
    }
    if (!message || message.type !== 'push-test') return;
    const port = event.ports && event.ports[0];
    const reply = (answer) => { if (port) port.postMessage(answer); };
    const shown = Promise.resolve().then(() => showPush(message.payload)).then(() => reply({ ok: true }), (error) => reply({ ok: false, error: `${error && error.name ? error.name : 'Error'}: ${error && error.message ? error.message : ''}` }));
    if (event.waitUntil) event.waitUntil(shown);
});
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const scope = new URL(self.registration.scope);
    let target = new URL((event.notification.data && event.notification.data.url) || './', scope);
    if (target.origin !== scope.origin) target = scope;
    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const open = windows.find(client => new URL(client.url).origin === scope.origin);
        if (open) {
            await open.focus();
            // hnizdo: upozornění z Hnízda (./?hnizdo=1) otevře Hnízdo
            // duel: pozvánka do Karetního duelu (./?tab=multi&duel=<id>)
            open.postMessage({ type: 'push-open', tab: target.searchParams.get('tab') || '', duel: target.searchParams.get('duel') || '', vyzva: target.searchParams.get('vyzva') || '', dobyvani: target.searchParams.get('dobyvani') || '',
                hnizdo: target.searchParams.has('hnizdo'), kind: pushText(event.notification.data && event.notification.data.kind, 30, '') });
        } else {
            await self.clients.openWindow(target.href);
        }
    })());
});
