// Kód rozdělený po tématech do více souborů: testy, které hledají v kódu (např. „nest-ui.js kreslí ikonu X“), čtou celek –
// hlavní soubor a jeho části (moduly s create(ctx), které hlavní soubor skládá). Nová část = nový řádek v PARTS.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PARTS = {
    'nest-ui.js': ['nest-ui.js', 'nest-burza-ui.js', 'nest-burza-karta-ui.js', 'nest-burza-filtr-ui.js', 'nest-smena-ui.js', 'nest-misto-ui.js', 'nest-sbirka-ui.js', 'nest-kad-ui.js', 'nest-les-ui.js', 'nest-trznice-ui.js', 'nest-zasoba-ui.js', 'nest-nalezy-ui.js', 'nest-udalosti-ui.js', 'nest-bozske-ui.js', 'nest-vzory-ui.js', 'nest-pece-ui.js', 'nest-domov-stavba-ui.js', 'nest-stavba-ui.js', 'nest-domovy-ui.js', 'nest-zazitek-ui.js', 'nest-voda.js', 'nest-snih.js', 'nest-ozdoby-mista.js', 'nest-hovor.js', 'nest-neporadek-ui.js', 'nest-zalozky-ui.js', 'nest-sklad-ui.js', 'nest-ukazatele-ui.js',
        'nest-dev-vejce-ui.js', 'nest-dev-ui.js', 'nest-prechody-ui.js', 'nest-krajina-ui.js', 'nest-obyvatele-ui.js', 'nest-mrizka-ui.js', 'nest-mudrlant-vyber-ui.js', 'nest-mudrlant-kdy-ui.js', 'nest-mudrlant-komu-ui.js', 'nest-mudrlant-prani-ui.js', 'nest-prani-ui.js', 'nest-mudrlant-ui.js', 'nest-par-ui.js', 'nest-balicek-ui.js', 'nest-rozbaleni-ui.js', 'nest-balicek-obsah-ui.js', 'nest-balicky-ui.js', 'nest-pomucky-ui.js', 'nest-jmeno-ui.js', 'nest-pruvodce-ui.js', 'nest-ohlaseni-ui.js', 'nest-duel-ui.js', 'nest-duel-odmeny-ui.js', 'nest-dobyvani-odmeny-ui.js', 'nest-realvejce-ui.js', 'nest-atlas-ui.js', 'nest-zpet-ui.js', 'nest-lihnuti-ui.js', 'nest-schopnost-ui.js', 'nest-vychova-ui.js', 'nest-prani-dne-ui.js', 'nest-strazce-ui.js', 'nest-uceni-otazky.js', 'nest-uceni-ui.js', 'nest-bublina-ui.js', 'nest-hlasy.js'],
    'nest.js': ['nest.js', 'nest-zima.js', 'nest-karty.js', 'nest-trznice.js', 'nest-kraje.js', 'nest-les.js', 'nest-vymeny.js', 'nest-spojeni.js', 'nest-presuny.js', 'nest-smena.js', 'nest-sazky.js', 'nest-cisty.js', 'nest-odmeny.js', 'nest-hlidani.js', 'nest-serie.js', 'nest-duel-odmeny.js', 'nest-dobyvani-odmeny.js', 'nest-domov-stavba.js', 'nest-stavba.js', 'nest-domovy.js', 'nest-pomucky.js', 'nest-mudrlant.js', 'nest-obaly.js', 'nest-par.js', 'nest-upozorneni.js', 'nest-balicky.js', 'nest-jmeno.js', 'nest-napovedy.js', 'nest-talent.js', 'nest-partak.js', 'nest-pouto.js', 'nest-vychova.js', 'nest-prani-dne-texty.js', 'nest-pohadky-stred.js', 'nest-pohadky-zapad.js', 'nest-pohadky-vychod.js', 'nest-pohadky.js', 'nest-prani-dne.js', 'nest-predmety.js', 'nest-nalezy.js', 'nest-strazce.js', 'nest-nater.js', 'nest-zrani.js', 'nest-bozske.js', 'nest-vzory.js', 'nest-skupiny.js', 'nest-realvejce.js'],
    'app.js': ['app.js', 'postup-klice.js', 'postup-ucty.js', 'postup-zapojeni.js', 'postup-jiny-ui.js', 'prenos.js', 'prenos-ui.js', 'duel-nacteni.js', 'duel-liga-ui.js', 'photo-source-ui.js', 'gold-ui.js', 'zvuky-hra-ui.js', 'hudba.js', 'hudba-ui.js', 'odznaky-ui.js', 'vitrina-ui.js', 'passport-razitko.js', 'passport-mapa.js', 'passport-ui.js', 'pulnoc-vyber.js', 'pulnoc-ui.js', 'denni-vzhled.js', 'zajimavost.js', 'dnes-hraj-dal.js', 'dnes-ui.js', 'dnes-archiv.js', 'dnes-archiv-ui.js', 'daily-quiz-archiv.js', 'daily-quiz-druhy.js', 'boss-odpovedi.js', 'gift-notice.js', 'nest-ucty.js', 'nest-usazeni.js', 'cas-serveru.js', 'partak-rada-ui.js', 'profilovka-vyzva.js', 'vstup-ucet.js', 'cisty-den.js', 'cisty-den-ui.js', 'weekend-quiz-ui.js', 'pohyb.js', 'hlavicka-pohyb.js', 'cisty-den-darky.js', 'cisty-den-anim.js', 'cisty-den-tapeta.js', 'prehled-dne.js', 'prehled-dne-ui.js'],
    // Dobývání: odměny a jejich vyplacení (logika i obrazovky), paměť otázek a okna lobby
    'conquest.js': ['conquest.js', 'conquest-otazky.js', 'conquest-odmena.js', 'conquest-vzhled.js', 'conquest-menu.js', 'conquest-deska.js'],
    'conquest-ui.js': ['conquest-ui.js', 'conquest-odmena.js', 'conquest-pamet.js', 'conquest-zvuky.js', 'conquest-lobby-ui.js', 'conquest-strany-ui.js'],
    // Popis s mnoha [***]: výběr vět úvodu, které se dobře čtou
    'quiz-core.js': ['quiz-core.js', 'popis-citelnost.js', 'jmena-obyvatel.js'],
    'chain.js': ['chain.js', 'chain-pestrost.js', 'chain-doplneni.js', 'chain-hotove.js', 'chain-nanecisto.js', 'chain-ui.js', 'chain-vysledek-ui.js'],
    // Ochrana série: sloučení počtu ochran a kdy se smí použít
    'rewards.js': ['rewards.js', 'ochrana-serie.js'],
    'season.js': ['season.js', 'season-vzhled.js'],
    // Medaile pořadí (medaile.js) používá i Řetězovka, Kvíz dne, Víkendový kvíz a skupiny: načte se dřív než všechny
    'minigame-rank.js': ['minigame-rank.js', 'medaile.js'],
    // Tajemná otázka: pořadí dne (místo ve výsledku a okno Všichni / Přátelé)
    'mystery.js': ['mystery.js', 'mystery-poradi.js'],
    // Hádej, co jsem: nabídka otázek (co už plyne z odpovědí) se načte před hrou
    'hadej-co.js': ['hadej-co.js', 'hadej-co-nabidka.js', 'hadej-co-druhy.js', 'hadej-co-odhad.js', 'hadej-co-jidlo.js'],
    'hadej-kde.js': ['hadej-kde.js', 'hadej-kde-napovedy.js', 'hadej-kde-mapa.js', 'hadej-kde-oblast.js', 'hadej-kde-psany.js', 'hadej-kde-jmena.js', 'hadej-kde-opravy.js'],
    // Hádej, kde jsem: okno Mapa tipů a sdílení výsledku se načte před obrazovkami hry
    'hadej-kde-ui.js': ['hadej-kde-ui.js', 'hadej-kde-vysledek-ui.js'],
    // Hádej, co jsem: psaný tip bez našeptávače (od 22. 12. 2026) se načte před obrazovkami hry
    'hadej-co-ui.js': ['hadej-co-ui.js', 'hadej-co-tip.js'],
    // Sdílený obrázek výsledku Bosse týdne (kind 'boss') se načte před share-card.js, který ho skládá
    'share-card.js': ['share-card.js', 'share-card-boss.js', 'share-card-den.js'],
};

const readSource = (file) => (PARTS[file] || [file]).map(name => fs.readFileSync(path.join(ROOT, name), 'utf8')).join('\n');

module.exports = { PARTS, readSource };
