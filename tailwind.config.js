/** @type {import('tailwindcss').Config} */
// Barvy podle loga (sova v talároku): vínová (brand, přepínatelná tématem přes CSS proměnné v src/input.css) na hlavní akce a výběr, zlatá (gold) na zvýraznění,
// neutrální šedá podle tmavého pozadí loga. Šedá přepisuje Tailwind „slate“, takže třídy v kódu zůstávají slate-*;
// světlé odstíny mají teplý nádech krémového obrysu, tmavé jsou grafitové jako pozadí loga (#2d3034 = slate-800).
module.exports = {
    content: ['./index.html', './licence.html', './soukromi.html', './licence.js', './start-hlidac.js', './app.js', './turnaj-pripominka.js', './postup-klice.js', './postup-ucty.js', './postup-zapojeni.js', './postup-jiny-ui.js', './prenos.js', './prenos-ui.js', './duel-nacteni.js', './duel-liga-ui.js', './profil-hrace-ui.js', './duel-pauza-ui.js', './duel-lide-hra-ui.js', './duel-lide-odveta-ui.js', './duel-lide-michani-ui.js', './duel-hledani-ui.js', './duel-lide-ui.js', './duel-karta-alba-ui.js', './duel-skorapky-ui.js', './duel-symboly.js', './duel-karta-ui.js', './duel-profil-ui.js', './duel-portret-ui.js', './duel-hrdina-ui.js', './duel-odmeny-ui.js', './duel-hnizdo-ui.js', './duel-deska-ui.js', './duel-kroky.js', './duel-zaznam-ui.js', './duel-efekty-ui.js', './duel-pohyb-ui.js', './duel-tahani-ui.js', './duel-nahled-ui.js', './duel-otazka-ui.js', './duel-navod-ui.js', './duel-lekce-ui.js', './duel-mrizka-ui.js', './duel-sestava-ui.js', './duel-vejce-ui.js', './duel-vyber-ui.js', './duel-ui.js', './gold-ui.js', './zvuky-hra-ui.js', './hudba.js', './hudba-ui.js', './odznaky-ui.js', './vitrina-ui.js', './denni-vzhled.js', './zajimavost.js', './dnes-hraj-dal.js', './dnes-ui.js', './prehled-dne.js', './prehled-dne-ui.js', './dnes-archiv.js', './dnes-archiv-ui.js', './daily-quiz-archiv.js', './boss-odpovedi.js', './vikend-vyber.js', './vikend-otazka.js', './weekend-quiz-ui.js', './weekend-quiz.js', './gift-notice.js', './nest-ucty.js', './nest-usazeni.js', './cas-serveru.js', './partak-rada-ui.js', './profilovka-vyzva.js', './vstup-ucet.js', './cisty-den.js', './cisty-den-ui.js', './mystery.js', './mystery-poradi.js', './psany-tip.js', './mystery-story.js', './friends.js', './groups.js', './look*.js', './tutorial.js', './visuals.js', './photo-source.js', './photo-source-ui.js', './question-map.js', './mapa-vysledku-ui.js', './numeric-questions.js', './time-questions.js', './topics/*.js', './daily-quiz.js', './daily-quiz-druhy.js', './quiz-streak.js', './ochrana-serie.js', './rewards.js', './league-seasons.js', './showcase.js', './album.js', './season.js', './season-vzhled.js', './chronicle.js', './gold.js', './boss.js', './conquest-odmena.js', './conquest-pamet.js', './conquest-zvuky.js', './conquest-otazky.js', './conquest-deska.js', './conquest-vzhled.js', './conquest-menu.js', './conquest-strany-ui.js', './conquest-lobby-ui.js', './conquest.js', './conquest-ui.js', './bets.js', './chain-pestrost.js', './chain-doplneni.js', './chain-hotove.js', './chain-nanecisto.js', './chain-ui.js', './chain-vysledek-ui.js', './chain.js', './snack.js', './weekend.js', './prestige.js', './referral.js', './robe-color.js', './obor.js', './serad-zname.js', './sorting.js', './vahy-zname.js', './vahy.js', './vahy-stanek-ui.js', './vahy-ui.js', './hadej.js', './hadej-co-druhy.js', './hadej-co-nabidka.js', './hadej-co-odhad.js', './hadej-co-jidlo.js', './hadej-co.js', './hadej-co-tip.js', './hadej-kde-napovedy.js', './hadej-kde-mapa.js', './hadej-kde-oblast.js', './hadej-kde-psany.js', './hadej-kde-jmena.js', './hadej-kde-opravy.js', './hadej-kde.js', './hadej-ui.js', './hadej-co-ui.js', './hadej-kde-vysledek-ui.js', './hadej-kde-ui.js', './mapa-hra.js', './mapa-hra-ui.js', './statistiky.js', './puzzle-dilky.js', './puzzle-obrazky.js', './puzzle.js', './minigame-rank.js', './medaile.js', './pohyb.js', './hlavicka-pohyb.js', './cisty-den-darky.js', './cisty-den-anim.js', './passport.js', './passport-razitko.js', './passport-mapa.js', './passport-ui.js', './nest.js', './nest-karty-ukazky.js', './nest-karty.js', './nest-trznice.js', './nest-les.js', './nest-vymeny.js', './nest-spojeni.js', './nest-presuny.js', './nest-smena.js', './nest-sazky.js', './nest-cisty.js', './nest-odmeny.js', './nest-hlidani.js', './nest-serie.js', './nest-duel-odmeny.js', './nest-dobyvani-odmeny.js', './nest-domov-stavba.js', './nest-stavba.js', './nest-domovy.js', './nest-pomucky.js', './nest-mudrlant.js', './nest-obaly.js', './nest-upozorneni.js', './nest-balicky.js', './nest-par.js', './nest-jmeno.js', './nest-napovedy.js', './nest-talent.js', './nest-strazce.js', './nest-partak.js', './nest-pouto.js', './nest-vychova.js', './nest-prani-dne-texty.js', './nest-pohadky-stred.js', './nest-pohadky-zapad.js', './nest-pohadky-vychod.js', './nest-pohadky.js', './nest-prani-dne.js', './nest-predmety.js', './nest-nalezy.js', './nest-nater.js', './nest-zrani.js', './nest-bozske.js', './nest-vzory.js', './nest-skupiny.js', './nest-realvejce.js', './nest-talent-ui.js', './nest-strazce-ui.js', './nest-uceni-otazky.js', './nest-uceni-ui.js', './nest-tilt.js', './nest-binder.js', './nest-album.js', './nest-reveal.js', './nest-odhaleni-predem.js', './nest-promena.js', './nest-skills.js', './nest-cards-ui.js', './nest-profile.js', './nest-card-mega.js', './nest-card-mega-dalsi.js', './nest-card-more.js', './nest-card-luxus.js', './nest-card-dalsi.js', './nest-card-obrazy.js', './nest-card-eggs.js', './nest-predem.js', './nest-ui.js', './nest-hlasy.js', './nest-burza-ui.js', './nest-burza-karta-ui.js', './nest-burza-filtr-ui.js', './nest-smena-ui.js', './nest-misto-ui.js', './nest-sbirka-ui.js', './nest-kad-ui.js', './nest-les-ui.js', './nest-trznice-ui.js', './nest-zasoba-ui.js', './nest-nalezy-ui.js', './nest-udalosti-ui.js', './nest-bozske-ui.js', './nest-vzory-ui.js', './nest-pece-ui.js', './nest-domov-stavba-ui.js', './nest-stavba-ui.js', './nest-domovy-ui.js', './nest-zazitek-ui.js', './nest-voda.js', './nest-snih.js', './nest-zima.js', './nest-ozdoby-mista.js', './nest-hovor.js', './nest-neporadek-ui.js', './nest-zalozky-ui.js', './nest-ukazatele-ui.js', './nest-mrizka-ui.js', './nest-mudrlant-vyber-ui.js', './nest-mudrlant-kdy-ui.js', './nest-mudrlant-komu-ui.js', './nest-prani.js', './nest-prani-ui.js', './nest-mudrlant-prani-ui.js', './nest-mudrlant-ui.js', './nest-dev-vejce-ui.js', './nest-dev-ui.js', './nest-prechody-ui.js', './nest-par-ui.js', './nest-balicek-ui.js', './vanocni-darek.js', './nest-rozbaleni-ui.js', './nest-balicek-obsah-ui.js', './nest-balicky-ui.js', './nest-pomucky-ui.js', './nest-jmeno-ui.js', './nest-pruvodce-ui.js', './nest-ohlaseni-ui.js', './nest-duel-ui.js', './nest-duel-odmeny-ui.js', './nest-dobyvani-odmeny-ui.js', './nest-realvejce-ui.js', './nest-atlas-ui.js', './nest-zpet-ui.js', './nest-lihnuti-ui.js', './nest-bublina-ui.js', './nest-schopnost-ui.js', './nest-vychova-ui.js', './nest-prani-dne-ui.js', './midnight.js', './pulnoc-ui.js', './pulnoc-vyber.js', './nest-pack.js', './cisty-den-tapeta.js'],
    darkMode: 'media',
    // Najetí myší jen tam, kde myš je – na telefonu by po klepnutí „hover“ zůstal viset (bílé tlačítko v tmavém režimu)
    future: { hoverOnlyWhenSupported: true },
    theme: {
        extend: {
            colors: {
                slate: {
                    50: '#f7f6f3', 100: '#eeece8', 200: '#e1dfda', 300: '#c9c6c0', 400: '#9d9a95', 500: '#686a6e',
                    600: '#585b60', 700: '#41454a', 800: '#2d3034', 900: '#212326', 950: '#161719'
                },
                brand: {
                    50: 'rgb(var(--brand-50) / <alpha-value>)',
                    100: 'rgb(var(--brand-100) / <alpha-value>)',
                    200: 'rgb(var(--brand-200) / <alpha-value>)',
                    300: 'rgb(var(--brand-300) / <alpha-value>)',
                    400: 'rgb(var(--brand-400) / <alpha-value>)',
                    500: 'rgb(var(--brand-500) / <alpha-value>)',
                    600: 'rgb(var(--brand-600) / <alpha-value>)',
                    700: 'rgb(var(--brand-700) / <alpha-value>)',
                    800: 'rgb(var(--brand-800) / <alpha-value>)',
                    900: 'rgb(var(--brand-900) / <alpha-value>)',
                    950: 'rgb(var(--brand-950) / <alpha-value>)'
                },
                gold: {
                    50: '#fdf9ec', 100: '#faeecb', 200: '#f5dc93', 300: '#efc55c', 400: '#e8ae38', 500: '#d69725',
                    600: '#b9771b', 700: '#94571a', 800: '#7a461b', 900: '#673b1a', 950: '#3b1e0a'
                },
                cream: '#fee2b0'
            }
        }
    },
    // short: = nízký displej (telefon 360×640 a podobné, okno do 770 px výšky). Úvod a okna se na něm zhustí, aby se vešly bez posouvání;
    // vyšší displeje (390×780, 412×915) zůstávají beze změny. Vlastní varianta, ne položka v screens: s ní by přestaly fungovat max-[…]: varianty.
    // Třída fit-short na <html> zapne totéž zhuštění i na vyšším displeji, kde se úvod přesto nevejde (app.js fitHome: telefon
    // s aplikací až k okrajům, kde systémové lišty ukrojí z výšky okna, nebo úzký displej se zalomenými názvy)
    // tiny: = velmi nízký displej (320×568 a menší, do 600 px výšky): okno Co hrát se zhustí ještě víc (režimy s obrázkem vedle názvu)
    plugins: [({ addVariant }) => {
        addVariant('short', ['@media (max-height: 770px)', '.fit-short &']);
        addVariant('tiny', '@media (max-height: 600px)');
    }]
};
