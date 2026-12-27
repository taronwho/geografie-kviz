// Tipy od Mudrlanta (žárovka u sovy): čistá logika bez DOMu. Tip vysvětluje jednu funkci hry (jeden hráč i více hráčů).
// Chytré nastavení: na začátku hraní se tipy ukazují častěji (třikrát denně), pak čím dál méně; tip, který hráč už nepotřebuje
// (funkci používá), se nenabídne; každý tip se ukáže jen jednou a mezi tipy je odstup. Hráč je může v Nastavení vypnout.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantTips = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const MIN_GAP_MS = 20 * 60 * 1000;
    const num = (value) => Number.isFinite(value) ? value : 0;

    // after = kolik odpovědí má hráč mít za sebou, než se tip nabídne; ready = podmínka, aby tip dával smysl;
    // used = hráč funkci už zná (tip se neukáže); multi = tip o hře více hráčů; account = vyžaduje přihlášení
    // action: kam tlačítko „Zkusit“ zavede (settings, learn, progress, multi, single, quiz = Kvíz dne, mystery = Tajemná otázka dne, modes = okno Co hrát
    // s Bleskovkou a Přežitím, goals = cíle týdne a truhla, gold = okno Zlatá otázka, boss = Boss týdne, chain = Řetězovka dne, burza = okno Burza v Hnízdě)
    // news = novinka: pick ji nabídne před ostatními tipy (pořadí v poli platí jen mezi novinkami) a projde i pravidlem „po 60 spuštěních
    // jen jeden tip za 3 dny“; denní rozpočet a odstup MIN_GAP_MS platí dál. from = den RRRR-MM-DD, od kterého se tip smí nabídnout
    const TIPS = [
        // Burza v Hnízdě (docs/SOVICKA.md oddíl 34, nest-burza-ui.js): novinka od 11. 12. 2026 (přání správce), jen přihlášeným se zapnutými
        // výměnami (ctx.nestTrade) a s vejcem nebo tvorem v Hnízdě; kdo okno Burza otevřel (touch 'burza'), tip nepotřebuje. Kdo viděl
        // jednorázové okno Novinka: Burza v Hnízdě (nest-ohlaseni-ui.js), má tip zapsaný jako viděný (markSeen)
        { id: 'burza', icon: 'tag', news: true, from: '2026-12-11', account: true, after: 3, title: 'Burza v Hnízdě', text: 'Burzu otevřeš tlačítkem s košíkem a cenovkou nahoře v Hnízdě i v Tržnici. Vystavíš tam vejce, tvora nebo kartu za peříčka, s pevnou cenou nebo v dražbě, a koupíš, co nabízejí ostatní hráči i Mudrlant. Pomůže hledání a Jen co si můžu dovolit.',
            action: { kind: 'burza', label: 'Na Burzu' }, ready: (u) => u.nest && u.nestTrade, used: (u) => Boolean(u.visited.burza) },
        { id: 'napoveda', icon: 'lightbulb', after: 2, title: 'Nevíš si rady?', text: 'Klepni na žluté tlačítko Nápověda. Každá nápověda sice sníží body za správnou odpověď, ale často tě k ní dovede. Čím méně nápověd použiješ, tím víc bodů získáš.',
            used: (u) => num(u.counters.noHint) >= 15 },
        { id: 'dnesni', icon: 'calendar-days', after: 0, title: 'Dnešní otázky', text: 'Každý den máš z každého tématu jednu dnešní otázku. Když je hraješ několik dní po sobě, roste ti série a za ni dostáváš bonusové XP.',
            used: (u) => num(u.counters.bestStreak) >= 3 },
        { id: 'vyzva', icon: 'swords', multi: true, after: 8, title: 'Vyzvi kamaráda', text: 'Na záložce Soupeři otevři Výzvy a klepni na Vyzvat. Ty i kamarád dostanete stejných 10 otázek a uvidíte, kdo z vás je lepší.',
            guestText: 'Po přihlášení přes Google můžeš vyzvat kamaráda. Oba dostanete stejných 10 otázek a uvidíte, kdo z vás je lepší.',
            action: { kind: 'challenges', label: 'Zkusit' }, used: (u) => num(u.counters.created) + num(u.counters.challenges) > 0 },
        { id: 'kviz-dne', icon: 'timer', after: 4, title: 'Kvíz dne', text: 'Každý den čeká 10 otázek z různých témat, stejných pro všechny hráče. Máš na ně jen jeden pokus. Počítají se body i čas a na konci uvidíš své pořadí.',
            guestText: 'Každý den čeká 10 otázek z různých témat, stejných pro všechny hráče. Máš na ně jen jeden pokus. Po přihlášení uvidíš i své pořadí mezi všemi hráči a mezi přáteli.',
            action: { kind: 'quiz', label: 'Zahrát Kvíz dne' }, ready: (u) => u.quiz, used: (u) => num(u.counters.quizDone) > 0 },
        { id: 'tajemna', icon: 'telescope', art: 'sova-dalekohled', after: 9, title: 'Tajemná otázka dne', text: 'Na záložce Dnes je každý den tajemná otázka, stejná pro všechny. Nápovědy přibývají během dne, až po fotku. Máš 3 tipy a čím dřív uhodneš, tím víc bodů. Spleteš-li se jen v pravopisu, hra tě upozorní a tip se nepočítá.',
            action: { kind: 'mystery', label: 'Hádat' }, ready: (u) => u.mystery, used: (u) => num(u.counters.mysterySolved) > 0 },
        { id: 'psani', icon: 'keyboard', after: 12, title: 'Těžší varianta: psaní', text: 'Na záložce Já v Nastavení hry můžeš místo výběru z možností zvolit Psaní odpovědi. Za správnou odpověď dostaneš 1,5× víc bodů. Platí jen ve hře pro jednoho hráče, výzvy a turnaje mají vždy možnosti.',
            action: { kind: 'settings', tab: 'game', label: 'Otevřít Nastavení' }, used: (u) => num(u.counters.typedCorrect) > 0 },
        { id: 'uceni', icon: 'graduation-cap', after: 6, title: 'Učení', text: 'V Učení (záložka Hrát) si projdeš všechna témata a jejich okruhy a uvidíš, co už znáš a co ještě ne. Hodí se to i jako příprava na výzvu.',
            action: { kind: 'learn', label: 'Do Učení' }, used: (u) => Boolean(u.visited.learn) },
        { id: 'rezimy', icon: 'zap', after: 10, title: 'Bleskovka a Přežití', text: 'V Bleskovce máš 60 sekund na co nejvíc správných odpovědí. V Přežití máš 3 životy a každá chyba ti jeden vezme. Obě hry najdeš na záložce Hrát mezi Režimy, s jedním tématem v okně po klepnutí na jeho dlaždici. Rekordy se ti ukládají.',
            action: { kind: 'play', label: 'Na záložku Hrát' }, ready: (u) => u.modes, used: (u) => num(u.counters.blitzGames) + num(u.counters.survivalGames) > 0 },
        // Skládačka (puzzle.js): kdo ji už otevřel, tip nepotřebuje
        { id: 'skladacka', icon: 'puzzle', after: 8, title: 'Skládačka', text: 'Na záložce Hrát mezi Režimy je Skládačka: slož slavný obraz, stavbu, zvíře nebo vlajku ze 4 až 25 dílků, nebo prohazuj čtverce. Bez časovače. Poznáš dřív, co skládáš?',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: (u) => Boolean(u.visited.puzzle) },
        // Skládačka dne (puzzle.js): kdo ji už otevřel, tip nepotřebuje
        { id: 'skladacka-dne', icon: 'calendar-days', after: 14, title: 'Skládačka dne', text: 'Každý den čeká Skládačka dne, stejná pro všechny: každý den v týdnu jiný druh obrázku, 16 nebo 25 kousků, z dílků nebo na prohazování. Najdeš ji nahoře na úvodu Skládačky. Za složení jednou denně +15 XP, bez časovače.',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: (u) => Boolean(u.visited.puzzleDaily) },
        { id: 'turnaj', icon: 'trophy', multi: true, account: true, after: 14, title: 'Týdenní turnaj', text: 'Každý týden začíná turnaj. Každý den se hraje jedno kolo: 10 otázek proti jednomu soupeři a kdo vyhraje, postupuje do dalšího kola. Přihlásit se můžeš na záložce Soupeři v okně Turnaje.',
            action: { kind: 'tournaments', label: 'Zobrazit' }, used: (u) => num(u.counters.tourPlayed) > 0 },
        // Obrázek s umístěním po skončení turnaje: jen tomu, kdo už v turnaji hrál; kdo ho sdílel nebo stáhl, tip nepotřebuje
        { id: 'turnaj-obrazek', icon: 'share-2', multi: true, account: true, after: 30, title: 'Sdílej umístění z turnaje', text: 'Po skončení turnaje můžeš sdílet obrázek se svým umístěním: Mudrlant v barvě tvého obleku, místo v turnaji, počet hráčů a vyhraných zápasů. V okně turnaje stačí klepnout na Sdílet umístění.',
            action: { kind: 'tournaments', label: 'Zobrazit' }, ready: (u) => num(u.counters.tourPlayed) > 0, used: (u) => Boolean(u.visited.tourShare) },
        // Hlasování o tématu speciálního turnaje (schéma 31): jen s databází, která hlasování má; kdo už hlasoval, tip nepotřebuje
        { id: 'hlasovani', icon: 'sparkles', multi: true, account: true, after: 15, title: 'Hlasuj o speciálním turnaji', text: 'Na záložce Soupeři v okně Turnaje je hlasování o tématu dalšího speciálního turnaje. Vyber jedno ze 4 témat a hned uvidíš, jak hlasují ostatní. Hlas můžeš měnit, dokud hlasování běží.',
            action: { kind: 'tournaments', label: 'Hlasovat' }, ready: (u) => u.poll, used: (u) => Boolean(u.visited.poll) },
        { id: 'procvic', icon: 'repeat', after: 14, title: 'Procvičování chyb', text: 'Otázky, ve kterých chybuješ, se ti vrátí k procvičení po 1, 3, 7, 14 a 30 dnech. Najdeš je v Učení. Vypnout to můžeš na záložce Já v Nastavení hry.',
            action: { kind: 'learn', label: 'Do Učení' }, ready: (u) => u.reviewOn, used: (u) => num(u.counters.reviewed) > 0 || !u.reviewOn },
        { id: 'nahodny', icon: 'shuffle', multi: true, account: true, after: 20, title: 'Nemáš s kým hrát?', text: 'Na záložce Soupeři otevři Výzvy a klepni na Náhodný soupeř. Najdu ti jiného hráče a hra začne hned.',
            action: { kind: 'challenges', label: 'Zkusit' }, used: (u) => num(u.counters.challenges) >= 3 },
        { id: 'ciselne', icon: 'list-ordered', after: 16, title: 'Seřaď a Odhadni', text: 'Občas přijde otázka Seřaď nebo Odhadni. U Seřaď klepáním urči pořadí čtyř položek: za správné pořadí dostaneš 4 body, za jednu prohozenou sousední dvojici 2 body. U Odhadni napiš číslo: čím blíž správné hodnotě, tím víc bodů.',
            ready: (u) => num(u.counters.orderAnswered) + num(u.counters.estimateAnswered) > 0, used: (u) => num(u.counters.orderAnswered) + num(u.counters.estimateAnswered) >= 6 },
        { id: 'souvislosti', icon: 'hourglass', after: 20, title: 'Časové souvislosti', text: 'Občas přijde otázka na vztahy v čase: co bylo vynalezeno dřív, kdo z nabízených osobností se mohl potkat, co vzniklo až po něčí smrti. Nápověda ukáže dobu na časové ose a po odpovědi uvidíš všechny možnosti na jedné ose s roky.',
            ready: (u) => num(u.counters.timeAnswered) > 0, used: (u) => num(u.counters.timeAnswered) >= 6 },
        { id: 'mapa', icon: 'crosshair', after: 18, title: 'Ukaž na mapě', text: 'Klepni do slepé mapy tam, kde podle tebe hledané místo leží. Značku pak můžeš posunout a mapu přiblížit. Čím blíž se trefíš, tím víc bodů. Když získáš aspoň 1 bod, počítá se odpověď jako správná.',
            ready: (u) => num(u.counters.mapAnswered) > 0, used: (u) => num(u.counters.mapAnswered) >= 5 },
        { id: 'hvezdy', icon: 'star', after: 22, title: 'Mistrovství témat', text: 'V každém tématu sbíráš hvězdičky podle toho, kolik různých položek už znáš. Na záložce Postup otevři Mistrovství a klepni na téma: uvidíš, co ti k další hvězdičce chybí a co za ni dostaneš.',
            action: { kind: 'progress', label: 'Postup' }, used: (u) => Boolean(u.visited.progress) },
        { id: 'reakce', icon: 'sparkles', multi: true, account: true, after: 24, title: 'Reakce po zápase', text: 'Po dohrané výzvě nebo zápase v turnaji můžeš soupeři poslat reakci: 👍 🔥 😅 🤝.',
            ready: (u) => num(u.counters.challenges) >= 1, used: (u) => num(u.counters.challenges) >= 6 },
        { id: 'kviz-poradi', icon: 'trophy', account: true, after: 26, title: 'Pořadí Kvízu dne', text: 'Ve výsledku Kvízu dne si můžeš přepnout pořadí všech hráčů, nebo jen přátel. Rozhodují body, při shodě kratší čas. Prohlédnout si můžeš i pořadí z předchozích dnů.',
            ready: (u) => u.quiz && num(u.counters.quizDone) >= 1, used: (u) => num(u.counters.quizDone) >= 8 },
        { id: 'ostatni', icon: 'users', account: true, after: 30, title: 'Jak odpověděli ostatní', text: 'Po každé odpovědi uvidíš pod výsledkem, kolik procent hráčů na otázku odpovědělo správně. Tvoje odpovědi se do přehledu započítávají anonymně a pomáhají vybírat otázky přiměřené obtížnosti.',
            used: (u) => num(u.counters.answered) >= 600 },
        { id: 'sova', icon: 'sparkles', after: 28, title: 'Obleč si Mudrlanta', text: 'Za nové úrovně a odznaky získáváš doplňky a taláry pro Mudrlanta a také postavičky a rámečky pro svůj profil. Mudrlanta oblékneš na záložce Já v řádku Mudrlant.',
            action: { kind: 'settings', tab: 'owl', label: 'Obléct Mudrlanta' }, used: (u) => Boolean(u.visited.look) },
        { id: 'pratele', icon: 'users', multi: true, account: true, after: 30, title: 'Přátelé', text: 'Na záložce Soupeři klepni u Přátel na plus a najdi hráče podle přezdívky. V profilu, který se otevře, zvol Přidat do přátel. Přátele pak snadno vyzveš a uvidíš, kdy naposledy hráli.',
            action: { kind: 'friends', label: 'Najít hráče' }, ready: (u) => num(u.counters.challenges) >= 2, used: (u) => num(u.friends) > 0 },
        { id: 'ligy', icon: 'medal', multi: true, account: true, after: 36, title: 'Ligy', text: 'Za výhry ve výzvách ti roste rating a podle něj postupuješ ligami od Bronzu až po Mistra. Ligu a týdenní žebříček s nejlepšími hráči najdeš na záložce Soupeři v okně Výzvy.',
            action: { kind: 'challenges', label: 'Zobrazit' }, ready: (u) => num(u.counters.challenges) >= 3, used: (u) => num(u.counters.wins) >= 8 },
        { id: 'obrazek', icon: 'share-2', after: 34, title: 'Sdílej obrázek', text: 'Výsledek Kvízu dne, dnešních otázek, Bleskovky, Přežití i vyhrané výzvy můžeš sdílet jako obrázek s tvým Mudrlantem. Stačí u výsledku klepnout na Sdílet obrázek.',
            ready: (u) => num(u.counters.quizDone) + num(u.counters.blitzGames) + num(u.counters.survivalGames) + num(u.counters.dailyCorrect) > 0, used: (u) => num(u.counters.sharedImages) > 0 },
        { id: 'ochrana', icon: 'shield-check', after: 38, title: 'Ochrana série', text: 'Když vynecháš Kvíz dne, ochrana série se použije sama a série se nepřeruší. U Dnešních otázek ji použiješ ručně: když ti včera nevyšla série tématu, na záložce Dnes se nabídne Zachránit sérii. Máš nejvýš dvě, získáš je za 7 dní v řadě a v Truhle.',
            ready: (u) => num(u.counters.bestStreak) >= 2 || num(u.counters.quizBestStreak) >= 2 || num(u.freezes) > 0, used: (u) => num(u.counters.freezesUsed) > 0 },
        { id: 'serie-prehled', icon: 'calendar-days', after: 40, title: 'Přehled dnů Kvízu dne', text: 'Ve výsledku Kvízu dne klepni na Moje série. V kalendáři je série vidět jako pás, štít ukáže den zachráněný ochranou a klepnutí na den řekne, kdy byl kvíz dohraný. Den končí o půlnoci.',
            ready: (u) => num(u.counters.quizDone) >= 3, used: (u) => num(u.counters.quizStreakViewed) > 0 },
        { id: 'cile', icon: 'target', after: 45, title: 'Týdenní cíle', text: 'Na záložce Postup máš každý týden tři nové cíle. Když splníš všechny tři, dostaneš bonusové XP, odznak a Truhlu Mudrlanta s novou věcí pro Mudrlanta.',
            action: { kind: 'goals', label: 'Ukázat cíle' }, used: (u) => num(u.counters.weeksDone) > 0 },
        { id: 'truhla', icon: 'sparkles', after: 60, title: 'Truhla Mudrlanta', text: 'Truhlu dostaneš, když splníš všechny tři cíle týdne. Vždycky v ní najdeš něco, co ještě nemáš: doplněk, barvu, rámeček, talár nebo barevné téma aplikace, které by se ti jinak odemklo až později. Často v ní je i ochrana série.',
            action: { kind: 'goals', label: 'Ukázat cíle' }, ready: (u) => u.goals, used: (u) => num(u.counters.chestsOpened) > 0 },
        { id: 'diplomy', icon: 'award', after: 50, title: 'Diplomy', text: 'Když v tématu získáš všech 5 hvězdiček, dostaneš diplom s Mudrlantem a svým jménem. Najdeš ho na záložce Postup pod dlaždicí Diplomy a můžeš ho sdílet nebo stáhnout.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => num(u.maxStars) >= 3, used: (u) => Boolean(u.visited.diplomas) },
        // art = obrázek místo sovy s žárovkou (icons/topics/<art>.webp, docs/OBRAZKY.md č. 133, 148, 150)
        { id: 'sezona', icon: 'sparkles', art: 'sezona', after: 30, title: 'Sezóna Mudrlanta', text: 'Každý měsíc běží nová Sezóna Mudrlanta. Za XP z hraní postupuješ po 20 stupních a na každém dostaneš odměnu. Na 10. stupni čeká rámeček měsíce, na 20. Sezónní truhla s rámečkem, doplňkem, postavičkou a titulem. Získat je jde jen v daném měsíci.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => u.season, used: (u) => Boolean(u.visited.season) },
        { id: 'album', icon: 'book-open', art: 'album', after: 70, title: 'Album sbírky', text: 'Na záložce Postup najdeš Album sbírky se vším, co můžeš pro Mudrlanta a svůj profil získat. Uvidíš, co ti ještě chybí, a za každý milník sbírky dostaneš odznak Sběratel.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => u.album, used: (u) => Boolean(u.visited.album) },
        // Cestovní pas (passport.js): razítka za poznané státy; kdo pas otevřel, tip nepotřebuje
        { id: 'pas', icon: 'stamp', after: 25, title: 'Cestovní pas', text: 'Za každý stát, který poznáš v Zeměpisu nebo ve Vlajkách a znacích (stát, vlajku, státní znak či hlavní město), dostaneš razítko do pasu. Najdeš ho na záložce Postup.',
            action: { kind: 'progress', label: 'Postup' }, used: (u) => Boolean(u.visited.passport) },
        { id: 'kronika', icon: 'book-open', after: 40, title: 'Mudrlantova kronika', text: 'Každou neděli večer ti Mudrlant shrne uplynulý týden: kolik otázek máš za sebou, téma a titul týdne a tvoje nové objevy. Kroniku najdeš i na záložce Postup a můžeš ji sdílet jako obrázek.',
            action: { kind: 'chronicle', label: 'Otevřít kroniku' }, ready: (u) => u.chronicle && num(u.counters.days) >= 2, used: (u) => Boolean(u.visited.chronicle) },
        { id: 'statistiky', icon: 'chart-column', after: 80, title: 'Statistiky pro nadšence', text: 'V Postupu v okně Mistrovství najdeš Statistiky: přesnou úspěšnost po tématech a okruzích, kalendář hraní, vývoj po týdnech, co si nejčastěji pleteš a rekordy ze všech her.',
            action: { kind: 'stats', label: 'Otevřít statistiky' }, ready: (u) => u.stats && num(u.counters.days) >= 3, used: (u) => Boolean(u.visited.stats) },
        { id: 'ligove-sezony', icon: 'calendar-days', art: 'ligova-sezona', multi: true, account: true, after: 40, title: 'Ligové sezóny', text: 'Každý kalendářní měsíc je jedna ligová sezóna. Po jejím skončení dostaneš rámeček profilu podle nejvyšší ligy, které v ní dosáhneš, od Stříbra až po Mistra. Rámeček ti zůstane navždy. Výsledky sezón si můžeš vystavit ve vitríně.',
            action: { kind: 'leagueSeasons', label: 'Ligové sezóny' }, ready: (u) => u.leagueSeasons && num(u.counters.challenges) >= 2, used: (u) => Boolean(u.visited.leagueSeasons) },
        // Postavičky (look.js AVATARS, i další z NEW_AVATARS): odměny z různých částí hry; kdo skupinu Postavičky otevřel, tip nepotřebuje
        { id: 'postavicky', icon: 'sparkles', account: true, after: 20, title: 'Postavičky za odměny', text: 'Na profilový obrázek si můžeš dát postavičky. Odemkneš je úrovněmi, odznaky z různých částí hry, v truhle, za pozvané kamarády i za prestiž. Najdeš je na záložce Já v řádku Profil pod Postavy, klepnutí na zamčenou řekne, jak ji získat.',
            action: { kind: 'settings', tab: 'profile', label: 'Ukázat postavičky' }, used: (u) => Boolean(u.visited.characters) },
        { id: 'legendy', icon: 'graduation-cap', after: 55, title: 'Legendární postavičky', text: 'Když získáš diplom z tématu (všech 5 hvězdiček), odemkne se ti legendární postavička pro profilový obrázek. Každé téma má vlastní. Najdeš je na záložce Já v řádku Profil, v části Profilový obrázek pod Legendy.',
            action: { kind: 'settings', tab: 'profile', label: 'Ukázat Legendy' }, ready: (u) => num(u.maxStars) >= 3, used: (u) => Boolean(u.visited.legends) },
        { id: 'stari', icon: 'hourglass', after: 85, title: 'Mudrlant stárne s tebou', text: 'Tvůj Mudrlant stárne podle toho, kolik dní hraješ. Po roce z něj bude Zkušený mudrc, pak Šedivějící mudrc, Stařešina a po pěti letech hraní Pradávný Mudrlant. Kolik zbývá, uvidíš pod sovou v Nastavení.',
            action: { kind: 'settings', tab: 'owl', label: 'Ukázat Mudrlanta' }, ready: (u) => num(u.counters.days) >= 5, used: () => false },
        { id: 'roboti', icon: 'bot', account: true, after: 70, title: 'Roboti jako postavičky', text: 'Poraž robota (bota v Dobývání) třikrát a získáš ho jako profilovku. Každý bot je jiný robot. Až budeš mít všech 27, odemknou se i Robosovy. Roboty najdeš v Profilu pod Roboti, u zamčených je vidět postup.',
            action: { kind: 'settings', tab: 'profile', label: 'Ukázat roboty' }, ready: (u) => u.conquest && num(u.counters.conquestWins) > 0, used: (u) => Boolean(u.visited.robots) },
        { id: 'sady', icon: 'sparkles', after: 65, title: 'Celý look tématu', text: 'Každé téma má sadu tří doplňků pro Mudrlanta: za 3 hvězdičky v tématu, za 300 a za 1000 správných odpovědí. Když Mudrlanta oblékneš do celé sady, získá look tématu (třeba Cestovatel), který uvidí i ostatní. Sady najdeš na záložce Postup v Mistrovství u témat.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => num(u.maxStars) >= 3, used: (u) => Boolean(u.visited.looks) },
        { id: 'skupiny', icon: 'users', art: 'skupiny', multi: true, account: true, after: 25, title: 'Skupiny', text: 'Založ si skupinu s kamarády, rodinou nebo spolužáky. Budete mít společné výzvy, vlastní týdenní žebříček a přehled, kdo z vás hrál. Ostatní pozveš odkazem.',
            action: { kind: 'groups', label: 'Skupiny' }, ready: (u) => num(u.counters.challenges) >= 1, used: (u) => Boolean(u.visited.groups) },
        { id: 'vitrina', icon: 'gem', art: 'vitrina', multi: true, account: true, after: 80, title: 'Vitrína v profilu', text: 'Na záložce Postup si ve Vitríně vyber až 3 trofeje, které ostatní uvidí ve tvém profilu: odznak, diplom, výsledek ligové sezóny, titul nebo věc ze Sezóny Mudrlanta.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => u.showcase, used: (u) => Boolean(u.visited.showcase) },
        // Zlatá otázka (gold.js): art = stejný obrázek jako gold.js ART.owl (hlídá tests/gold.test.js)
        { id: 'zlata', icon: 'sparkles', art: 'zlata-otazka', after: 12, title: 'Zlatá otázka', text: 'Zhruba jednou za 50 otázek přijde Zlatá otázka se zlatým rámečkem. Dává trojnásobek XP a za správnou odpověď bez nápovědy i zlatý střípek. Pět střípků otevře Zlatou truhlu se vzácnou věcí.',
            action: { kind: 'gold', label: 'Ukázat střípky' }, ready: (u) => u.gold, used: (u) => Boolean(u.visited.gold) || num(u.counters.goldCorrect) >= 3 },
        // Boss týdne (boss.js); obrázek do dodání portrétu bosse (docs/NOVE-MODY.md č. 215) sova s výzvou
        { id: 'boss', icon: 'swords', art: 'sova-vyzva', after: 8, title: 'Boss týdne', text: 'Každý týden tě vyzve jiný boss, Mudrlant v převleku. Sraz mu odpověďmi životy (700 až 1000), rychlé odpovědi zasáhnou víc. Máš 3 pokusy, do souboje si vezmi až dvě pomůcky. Za výhru emblém, titul a 150 XP.',
            action: { kind: 'boss', label: 'Do arény' }, ready: (u) => u.boss, used: (u) => num(u.counters.bossFights) > 0 },
        { id: 'dobyvani', icon: 'swords', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Dobývání', text: 'Na záložce Soupeři najdeš Dobývání: s dalšími hráči dobýváte mapu otázkami o stavbách, osobnostech, dílech a místech napadených území a opevňujete svá území. Přidej se k Rychlé hře v Lobby, nebo založ vlastní a pozvi kamarády kódem.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, used: (u) => Boolean(u.visited.conquest) },
        // Dobývání (schéma 23): ztracený hrad stojí tah, upozornění na útoky; pro toho, kdo už Dobývání otevřel (pravidlo je nové pro všechny)
        { id: 'dobyvani-hrad', icon: 'castle', art: 'hrad-domov', multi: true, account: true, after: 20, title: 'Braň svůj hrad', text: 'V Dobývání se vyplatí opevnit domovský hrad: s každým stupněm roste a Pevnost na něm dává +1 tah za období. Kdo o hrad přijde, má v dalším období o 1 tah méně. Se zapnutými upozorněními ti o útoku dáme vědět.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 26): rychlé hry a další kolo; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-blesk', icon: 'zap', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Dobývání za 20 minut', text: 'Při zakládání hry v Dobývání zvol tempo Blesk: hra trvá 20 minut a kola 5 minut. Když všichni dohrají své tahy dřív, klepnou na Chci další kolo a další začne po odpočtu 10 s.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 25): bitvy o území; pro toho, kdo Dobývání už otevřel (pravidlo je nové pro všechny)
        { id: 'dobyvani-bitvy', icon: 'swords', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Bitvy o území', text: 'Když v Dobývání někdo zaútočí na území, se kterým sousedíš, uvidíš na mapě bitvu a můžeš se přidat. Všichni dostanou stejnou otázku a 60 s, území získá nejrychlejší správná odpověď. Riskantní: správně, ale pomaleji znamená tah bez zisku.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 30): pomůcky Tah navíc a 50/50 a odkud se berou; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-pomucky', icon: 'zap', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Pomůcky do Dobývání', text: 'Za Bosse týdne a 15. stupeň Sezóny dostaneš Tah navíc: o tah víc v jednom kole. Kvíz dne bez chyby, celá Řetězovka nebo výhra v Dobývání dají 50/50: odebere dvě špatné odpovědi. Každou jde v jedné hře použít jen jednou.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 39): Ankh vzkříšení místo Návratu do hry; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-vzkriseni', icon: 'heart-pulse', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Ankh vzkříšení v Dobývání', text: 'Když v Dobývání přijdeš o všechna území, pomůcka Ankh vzkříšení tě vrátí na volné nebo neopevněné území, které je pak 60 s chráněné. Jeden dostaneš hned, další za dohrané hry, sérii Kvízu dne a Sezónu.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 38): výplně území a vzácné znaky a odkud se berou; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-vzory', icon: 'brush', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Výplně území a vzácné znaky', text: 'Vybarvi svá území v Dobývání vzorem: výplně území a vzácné znaky získáš za výhry, bitvy a území dobytá přes moře, ale i za Bosse týdne, sérii v Kvízu dne nebo celé Řetězovky. V okně Barva a znak uvidíš i zamčené a co k nim chybí.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 41): stavby na území (strážní věž, důl) místo opevnění; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-stavby', icon: 'castle', art: 'vez', multi: true, account: true, after: 20, title: 'Stavby v Dobývání', text: 'Na svém území v Dobývání klepni na Postavit. Se strážní věží území ubráníš odkudkoli, když máš hru zrovna otevřenou a odpovíš nejrychleji. Důl dává na konci hry 2 body místo 1 a při dobytí ho získá dobyvatel. Palisáda útok zdrží.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 42): boti pro všechny; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-boti', icon: 'bot', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Boti v Dobývání', text: 'Nemáš s kým hrát? Založ hru v Dobývání a přidej do ní boty: Mudrlátko, Mudrlant, nebo Super Mudrlant. Tahy si rozloží do kola a přidávají se do bitev jako lidé. XP za hru se počítají podle průměru obtížnosti botů.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 40): sady hradů a jak je získat; pro toho, kdo Dobývání už otevřel
        { id: 'dobyvani-hrady', icon: 'castle', art: 'hrad-domov', multi: true, account: true, after: 20, title: 'Sady hradů v Dobývání', text: 'Hrad i stavby v Dobývání můžeš mít v jiném stylu: Gotický, Orientální, Japonský, Perníkový, Parostrojní nebo Ledový. Získáš je za úspěchy v Dobývání, Sezóně, Kvízu dne a nad Bossem týdne. Vybereš je v okně Barva a znak.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest), used: () => false },
        // Dobývání (schéma 24): pozvánky přátel; pro toho, kdo Dobývání už otevřel a přátele má; kdo přátele už pozval, tip nepotřebuje
        { id: 'dobyvani-pratele', icon: 'user-plus', art: 'dobyvani', multi: true, account: true, after: 20, title: 'Pozvi přátele do Dobývání', text: 'Při zakládání hry v Dobývání klepni na Pozvat přátele a vyber je ze seznamu. Pozvánka jim přijde do aplikace a přidají se i do soukromé hry bez kódu.',
            action: { kind: 'conquest', label: 'Otevřít Dobývání' }, ready: (u) => Boolean(u.visited.conquest) && num(u.friends) > 0, used: (u) => Boolean(u.visited.conquestInvite) },
        // Kamarádské sázky (bets.js): obrázek č. 243 sova-sazka (bets.js ART.owl)
        { id: 'sazky', icon: 'gem', art: 'sova-sazka', multi: true, account: true, after: 30, title: 'Kamarádské sázky', text: 'V okně Výzvy na záložce Soupeři klepni na Vyzvat a vyber konkrétního hráče. V řádku Sázka můžeš vsadit 10, 25 nebo 50 XP a přidat vtipnou hlášku. Kdo vyhraje, vklad získá. Úroveň ti nikdy neklesne.',
            action: { kind: 'challenges', label: 'Zkusit' }, ready: (u) => u.bets && num(u.counters.challenges) >= 2, used: (u) => Boolean(u.visited.bets) || num(u.counters.bets) > 0 },
        // Řetězovka dne (chain.js); art = č. 212 retezovka (jako chain.js ART.tile)
        { id: 'retezovka', icon: 'trophy', art: 'retezovka', after: 7, title: 'Řetězovka dne', text: 'Mezi dnešními výzvami čeká Řetězovka: 7 otázek z různých oborů, odpověď na jednu je začátkem další. U otázky je fotka a pár vět o předchozí odpovědi. Článek 7 dává sedm bodů, špatná odpověď řetěz přetrhne, jednou za hru pomůže Záchrana.',
            action: { kind: 'chain', label: 'Zkusit Řetězovku' }, ready: (u) => u.chain, used: (u) => num(u.counters.chainDone) > 0 },
        // Minihra Seřaď to (sorting.js): dlaždice na záložce Hrát mezi Režimy, Řazení dne i mezi dnešními výzvami na záložce Dnes
        { id: 'serad-to', icon: 'list-ordered', after: 12, title: 'Seřaď to', text: 'Na záložce Hrát mezi Režimy najdeš Seřaď to: v Mudrlantově knihovně řadíš knihy podle výšky, roku nebo rozlohy, bez časovače. Okruhy si vybereš. Řazení dne, stejné pro všechny, čeká i mezi dnešními výzvami na záložce Dnes.',
            action: { kind: 'sorting', label: 'Zkusit' }, ready: (u) => u.sorting, used: (u) => num(u.sortingGames) > 0 },
        // Pořadí dne v Řazení dne a Skládačce dne (minigame-rank.js, schéma 53): pro přihlášené, kdo už Seřaď to hrál; kdo okno pořadí otevřel, tip nepotřebuje
        { id: 'minihry-poradi', icon: 'list-ordered', account: true, after: 14, title: 'Pořadí v Minihrách dne', text: 'Řazení dne a Skládačka dne mají pořadí jako Kvíz dne. Po dohrání uvidíš ve výsledku své místo a v okně Pořadí ostatní hráče i přátele. Srovnává se jen stejná vlastnost nebo stejný obrázek, ať je to fér.',
            action: { kind: 'single', label: 'Na záložku Dnes' }, ready: (u) => u.sorting && num(u.sortingGames) > 0, used: (u) => Boolean(u.visited.minigameRank) },
        // Pomůcka Záchrana navíc do Řetězovky (schéma 37): pro přihlášené, kdo Řetězovku už pár dní hraje
        { id: 'retezovka-zachrana', icon: 'shield-plus', art: 'retezovka', account: true, after: 25, title: 'Záchrana navíc', text: 'Když už je v Řetězovce Záchrana použitá a znovu odpovíš špatně, pomůcka Záchrana navíc podrží řetěz: dostaneš jinou otázku na stejný článek, za 0 bodů. Mít můžeš jen jednu. Získáš ji třeba za milníky Řetězovky nebo 12. stupeň Sezóny.',
            action: { kind: 'chain', label: 'Do Řetězovky' }, ready: (u) => u.chain && num(u.counters.chainDone) >= 3, used: () => false },
        // Motivace (blok 32): tematické víkendy (weekend.js), prestiž (prestige.js), Pozvi kamarády (referral.js), reakce a vítězné efekty
        // (friends.js) a vlastní barva obleku od úrovně 20 (robe-color.js)
        { id: 'vikend', icon: 'calendar-days', art: 'vikend', after: 15, title: 'Tematické víkendy', text: 'Každý víkend má jedno téma, třeba Víkend historie. Od pátku 18:00 do neděle 24:00 dávají otázky z něj dvojnásobek XP. Které téma to je, ukáže pruh na záložce Dnes.',
            action: { kind: 'single', label: 'Na záložku Dnes' }, ready: (u) => u.weekend, used: () => false },
        { id: 'prestiz', icon: 'star', art: 'sova-prestiz-hvezda', after: 100, title: 'Prestiž po úrovni 100', text: 'Na úrovni 100 můžeš na záložce Postup (Úrovně a tituly) přejít do prestiže. Úroveň se ti ukáže znovu od 1 s hvězdou ★ a získáš rámeček Prestižní a postavičku Avokádo jogín. XP, odznaky ani nic odemčeného neztratíš.',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => num(u.level) >= 90, used: (u) => num(u.prestige) > 0 },
        // Medailon prestiže (prestige.js medalHtml): kdo je v prestiži, nebo se k ní blíží (úroveň 90+)
        { id: 'medailon', icon: 'medal', after: 100, title: 'Medailon prestiže', text: 'Každá prestiž ti dá medailon v rohu profilového obrázku, který uvidí i ostatní hráči. Jde od bronzu (★1) přes stříbro, zlato, smaragd, ametyst, rubín, safír, obsidián a hvězdnou noc až po legendární (★10 a výš, s číslem).',
            action: { kind: 'progress', label: 'Postup' }, ready: (u) => num(u.prestige) >= 1 || num(u.level) >= 90, used: () => false },
        { id: 'pozvi', icon: 'user-plus', art: 'sova-pozvanka', multi: true, account: true, after: 25, title: 'Pozvi kamarády', text: 'Na záložce Soupeři klepni u Přátel na plus a zvol Pozvi kamarády. Pošli odkaz nebo kód přítele. Až si kamarád zahraje, oba dostanete rámeček Přátelský a XP navíc. Za 3 a 10 kamarádů jsou další odměny.',
            action: { kind: 'friends', label: 'Pozvat kamarády' }, ready: (u) => u.referral, used: (u) => Boolean(u.visited.referral) || num(u.invited) > 0 },
        { id: 'reakce-plus', icon: 'sparkles', multi: true, account: true, after: 40, title: 'Nové reakce a vítězné efekty', text: 'S vyšší úrovní, odznaky a Sezónou Mudrlanta odemykáš další reakce po zápase a vítězné efekty. Efekt, který si vybereš, uvidíš ty i soupeř po tvé vyhrané výzvě.',
            action: { kind: 'multi', label: 'Soupeři' }, ready: (u) => u.perks && num(u.counters.challenges) >= 3, used: (u) => Boolean(u.visited.perks) },
        { id: 'barva-obleku', icon: 'sparkles', after: 30, title: 'Vlastní barva obleku', text: 'Od úrovně 20 si na záložce Já v řádku Mudrlant namícháš vlastní barvu obleku: posuvníky odstínu a světlosti. Stínování i obrys sovy zůstanou.',
            action: { kind: 'settings', label: 'Nastavení', tab: 'owl' }, ready: (u) => num(u.level) >= 20, used: (u) => Boolean(u.visited.robeColor) },
        // Nové téma: kdo v něm už odpověděl správně, tip nepotřebuje
        { id: 'technika', icon: 'cog', after: 5, title: 'Nové téma Technika a vynálezy', text: 'Na záložce Hrát přibylo téma Technika a vynálezy: vynálezci, auta, vlaky, letadla, lodě, počítače, software, elektrárny a slavné firmy. Poznáš Tatru 87 nebo Concorde podle fotky?',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: (u) => num((u.counters.topics || {}).technika) > 0 },
        // Nové téma Jídlo a pití (topics/jidlo.js): kdo v něm už odpověděl správně, tip nepotřebuje
        { id: 'jidlo', icon: 'utensils', after: 5, title: 'Nové téma Jídlo a pití', text: 'Na záložce Hrát přibylo téma Jídlo a pití: pokrmy, sýry, ovoce, zelenina, koření, káva a čaj, víno, pivo i slavní kuchaři. Poznáš svíčkovou, hermelín nebo espresso?',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: (u) => num((u.counters.topics || {}).jidlo) > 0 },
        // Téma Sport se rozrostlo na Sport a hry (topics/sport.js, scripts/lib/sport-hry.mjs): nové kategorie her
        { id: 'hry', icon: 'dices', after: 5, title: 'Sport a hry: nové kategorie', text: 'Téma Sport se rozrostlo na Sport a hry: přibyly deskové a karetní hry, šachy a videohry. Poznáš Dostihy a sázky, Sicilskou obranu nebo Mafii?',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: () => false },
        // Jednohubka (snack.js): čip u nadpisu Režimy na záložce Hrát; kdo ji otevřel, tip nepotřebuje
        { id: 'jednohubka', icon: 'cookie', after: 6, title: 'Jednohubka', text: 'Máš chvilku? Na záložce Hrát klepni u Režimů na Jednohubku: hned jedna otázka, odpověď a výsledek. Pak Ještě jednu, nebo Hotovo a jsi zpátky. Žádný čas, žádné tresty, jen série správných v řadě.',
            action: { kind: 'play', label: 'Na záložku Hrát' }, used: (u) => Boolean(u.visited.snack) },
        // Hnízdo (nest.js, nest-ui.js): kdo má vejce nebo sovičku a obrazovku Hnízda ještě neotevřel
        { id: 'hnizdo', icon: 'bird', after: 3, title: 'Hnízdo', text: 'Na záložce Dnes je řádek Hnízdo. Stačí jedna krátká návštěva denně: odškrtej, co sovička dnes potřebuje (vejce hřeje pletená dečka). Věci na péči dostaneš za Kvíz dne a další hry. Když odjedeš, pohlídá ji babička sova.',
            action: { kind: 'single', label: 'Na záložku Dnes' }, ready: (u) => Boolean(u.nest), used: (u) => Boolean(u.visited.nest) },
        // Vypuštění sovy z lesa (nest.js release): kdo má v Sovím lese aspoň 2 sovy
        { id: 'hnizdo-divocina', icon: 'feather', after: 10, title: 'Vypustit sovu do divočiny', text: 'Sovu v Sovím lese můžeš vypustit do divočiny. Klepni na ni, otevře se její profil, a dole pod Další zvol Vypustit do divočiny. Odletí natrvalo, vzpomínka na ni zůstane a na rozloučenou ti nechá pár peříček.',
            ready: (u) => num(u.nestForest) >= 2, used: () => false },
        // Stěhování sovy na jinou větev (nest.js movePerch): kdo má v Sovím lese aspoň 2 sovy
        { id: 'hnizdo-vetve', icon: 'map-pin', after: 8, title: 'Sovy na větvích', text: 'Sovy v Sovím lese si můžeš rozsadit, jak chceš. Klepni na sovu a v jejím profilu zvol Přestěhovat. Ukážou se volné větve, i na dalších stránkách (šipky vpravo dole). Klepnutím na jinou sovu si místa vymění.',
            ready: (u) => num(u.nestForest) >= 2, used: () => false },
        // Lék přetažením na tvora (nest-ui.js cureDrag): kdo Hnízdo má
        { id: 'hnizdo-lek', icon: 'heart-pulse', after: 5, title: 'Lék přetažením', text: 'Když je sovička nemocná, otevře se pod obrázkem záložka Léky. Chyť lék a přetáhni ho prstem přímo na ni, nebo na něj jen klepni. Lék do ní vletí a hned se jí uleví. Funguje to i s lékárničkou, s vejcem a ve Vánočním krmítku.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Péče přetažením (nest-ui.js careDrag): krmení, koupel, hračky, lampička, dečka i posilovače jdou z karty přetáhnout na tvora
        { id: 'hnizdo-pece-tazenim', icon: 'hand', after: 6, title: 'Péče přetažením', text: 'Nejen lék, ale každou věc na péči můžeš přetáhnout přímo na tvora. Vyber pod obrázkem Nakrmit, Vykoupat, Pohrát nebo Uspat, chyť kartu a pusť ji na sovičku. Stejně jde i úklid, posilovač nebo babička sova ze záložek dole.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Stěhování přetažením v Sovím lese (nest-ui.js perchDrag): kdo má v lese aspoň 2 tvory
        { id: 'hnizdo-presun-tazenim', icon: 'trees', after: 9, title: 'Stěhování prstem', text: 'V Sovím lese chyť sovu prstem a přetáhni ji na jinou větev. Volné větve se rozsvítí, na obsazené si místa vymění. Když ji podržíš u kraje obrázku, přepne se další stránka lesa.',
            ready: (u) => num(u.nestForest) >= 2, used: () => false },
        // Uspání s lampičkou či polštářkem, pohrát si a uspat znovu (nest.js care, REPEAT_NEEDS): kdo Hnízdo má
        { id: 'hnizdo-uspani', icon: 'moon', after: 4, title: 'Uspávání a hraní', text: 'Na první uspání za den potřebuješ věc na spaní, třeba lampičku nebo polštářek. Když žádnou nemáš, dá ti ji denní balíček za Kvíz dne. Pohrát si a uspat pak můžeš kolikrát chceš, zdarma a jen pro radost.',
            action: { kind: 'quiz', label: 'Zahrát Kvíz dne' }, ready: (u) => Boolean(u.nest), used: () => false },
        // Inventář pod scénou Hnízda (nest-ui.js invHtml, záložky potřeb): kdo Hnízdo má
        { id: 'hnizdo-zasoba', icon: 'archive', after: 7, title: 'Zásoba pod obrázkem', text: 'Řádek Co dnes potřebuje pod obrázkem Hnízda je zároveň zásoba. Záložky Nakrmit, Vykoupat, Pohrát, Uspat a Napojit ukazují zeleným proužkem, jak na tom sovička je. Dole visí nepovinné věci, třeba Uklidit. Při nemoci přibudou nahoře Léky.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Barvy tvorů a barevné pamlsky (nest.js COLORS, ITEMS[…].tone): kdo Hnízdo má
        { id: 'hnizdo-barvy', icon: 'palette', after: 8, title: 'Barevné pamlsky', text: 'Plameňáci jsou růžoví díky barvivům z potravy. Dávej tvorovi od mláděte do dospívání každý den stejný barevný pamlsek z Tržnice a skoro jistě se podle něj zbarví. Bez pamlsků je barva překvapení, občas vzácná nebo třpytivá.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Barevné formy sov (nest.js OWL_FORMS, docs/SOVICKA.md oddíl 27): kdo Hnízdo má
        { id: 'hnizdo-sovy-formy', icon: 'feather', after: 5, title: 'Barevné formy sov', text: 'Některé sovy mají v přírodě různé barevné formy, třeba puštík šedou a rezavou. Ve skutečnosti ji určují geny, ve hře skoro jistě Kaštanová, Maková nebo Oříšková kulička, když ji sova dostává každý den. Vzácně vyroste i vymyšlená Měsíční sova.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Noví skuteční ptáci ze vzácných vajec (nest.js SPECIES, docs/SOVICKA.md oddíl 29): kdo Hnízdo má
        { id: 'hnizdo-novi-ptaci', icon: 'bird', after: 7, title: 'Rekordmani ze vzácných vajec', text: 'Ze vzácného vejce se může vylíhnout i výr Blakistonův, největší sova světa, nebo kulíšek trpasličí, nejmenší sova světa. A taky ledňáček říční, který pro rybičku skáče hlavou napřed. Ve hře se můžou zbarvit i do pohádkových barev.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Proměna do další fáze (nest-promena.js, docs/SOVICKA.md oddíl 26): kdo Hnízdo má
        { id: 'hnizdo-promena', icon: 'sparkles', after: 6, title: 'Proměna tvora', text: 'Když tvor povyroste, při další návštěvě hnízda uvidíš jeho proměnu: zahalí se do světla a jisker a vynoří se větší, v dospělosti už ve své barvě. Kdo spěchá, proměnu klepnutím přeskočí.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Oblíbené jídlo a hračka podle druhu (nest.js FAVS, docs/SOVICKA.md oddíl 22): kdo Hnízdo má
        { id: 'hnizdo-oblibene', icon: 'heart', after: 7, title: 'Oblíbené jídlo a hračka', text: 'Každý tvor má oblíbené jídlo a hračku. Tučňák třeba rybičky, slepice semínka. Zkoušej různé věci: oblíbená dá peříčko navíc a radost, na kartě se pak objeví srdíčko a Mudrlant prozradí, proč to tvor jí.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Miska s vodou: od verze 6 pátá povinná potřeba (nest.js NEEDS.voda, docs/SOVICKA.md oddíl 22 a 23): kdo Hnízdo má
        { id: 'hnizdo-voda', icon: 'waves', after: 3, title: 'Miska s vodou', text: 'Mládě v Hnízdě potřebuje každý den i misku s vodou. Je zdarma v záložce Napojit a počítá se do Co dnes potřebuje. Robot nepije, dostává olejíček. Kdo by dlouho neměl vodu, dostane žízeň a pomůže čerstvá voda s minerály.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Potřeby navíc: učení, úklid, teplo v zimě (nest.js EXTRA_NEEDS, spodní záložky nest-zalozky-ui.js): kdo Hnízdo má
        { id: 'hnizdo-navic', icon: 'star', after: 8, title: 'Potřeby navíc', text: 'Záložky dole v Hnízdě nejsou povinné: Učit se přinese občas zvědavou otázku, Uklidit čeká po pár dnech a Zahřát jen v zimě. Dají peříčka a tvor si zapamatuje, co se naučil. Jen úklid dlouho neodkládej, v nepořádku se zabydlí paraziti.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Profil tvora (nest-profile.js, docs/SOVICKA.md oddíl 31): kdo Hnízdo má
        { id: 'hnizdo-profil', icon: 'bird', after: 4, title: 'Profil tvora', text: 'V Hnízdě klepni na jméno tvora nad obrázkem a otevře se jeho profil: povaha, oblíbené věci, schopnosti a všechny jeho karty. V Sovím lese stačí klepnout na sovu. Profil si pamatuje poslední záložku.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Schopnosti tvorů (oddíl 23): vlastnosti, obory, talent a znamení
        { id: 'hnizdo-schopnosti', icon: 'sparkles', after: 9, title: 'Schopnosti tvora', text: 'Každý tvor má čtyři vlastnosti: Moudrost, Odvahu, Hravost a Pouto. Rostou, když hraješ a staráš se o něj. Nikdy neklesají. Najdeš je v profilu tvora: v Hnízdě klepni na jeho jméno nad obrázkem.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Mazlení podržením prstu (oddíl 23, Nest.pet): první pomazlení dne dá 2 body péče, velká péče posílí Pouto; kdo Hnízdo má
        { id: 'hnizdo-mazleni', icon: 'heart', after: 3, title: 'Mazlení', text: 'Podrž prst na tvorovi a pomazli se s ním. První pomazlení dne posílí Pouto.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Parťák (oddíl 23, Nest.hintAllowed): trénink a procvičování, v Kvízu dne jednou za kvíz za bod méně
        { id: 'hnizdo-partak', icon: 'graduation-cap', after: 12, title: 'Parťák pomáhá', text: 'Za tvé správné odpovědi sbírá tvor kapky v tématech. Když dospívá, dostane obor: téma s nejvíc kapkami. V otázce z oboru ti škrtne jednu špatnou odpověď: v tréninku víckrát denně, v Kvízu dne jednou za kvíz. Otázka je pak za bod méně.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Strážce hnízda (oddíl 23, talent druhu): kdo má v lese aspoň jednoho dospělého
        { id: 'hnizdo-strazce', icon: 'shield-check', after: 13, title: 'Strážce hnízda', text: 'V Sovím lese klepni na dospělého tvora a v jeho profilu zvol Za strážce. Občas přinese mláděti dárek, třeba žížalky nebo dečku. Čím víc má Pouta, tím častěji. Vybrat jde i ve Víc.',
            ready: (u) => num(u.nestForest) >= 1, used: () => false },
        // Další hnízda ze stavby (nest.js buildStage, docs/SOVICKA.md oddíl 25): kdo Hnízdo má a ještě je co stavět
        { id: 'hnizdo-stavba', icon: 'hammer', after: 7, title: 'Stavba dalších hnízd', text: 'Za hraní a péči sbíráš větvičky, mech a chomáčky vlny. Z nich postavíš po šesti krocích hnízdo v lípě u potoka a pak ve skalním výklenku. V každém hnízdě může růst jeden tvor, takže vychováš víc tvorů naráz. Stavbu najdeš na cedulce v Hnízdě.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Karty tvorů (oddíl 24, nest-cards.js): kdo má v lese aspoň jednoho dospělého
        { id: 'hnizdo-karty', icon: 'layers', after: 14, title: 'Styly karet', text: 'Když tvor dospěje, dostane sběratelskou kartu. Karta může mít jeden z mnoha stylů, některé jsou vzácnější, ty Mega vzácné padají jen výjimečně. Za peříčka a splněný úkol ji můžeš vyleštit na vzácnější styl.',
            ready: (u) => num(u.nestForest) >= 1, used: () => false },
        // Otáčení velké karty (nest-tilt.js, docs/SOVICKA.md oddíl 24): kdo má v lese aspoň jednoho dospělého
        { id: 'hnizdo-karta-otaceni', icon: 'hand', after: 15, title: 'Karta jako skutečná', text: 'Velkou kartu v albu, v profilu tvora i po odhalení můžeš otáčet prstem na všechny strany. Přes bok uvidíš rub s Mudrlantem. Dvojklepnutí nebo tlačítko v rohu ji vrátí zpátky čelem.',
            ready: (u) => num(u.nestForest) >= 1, used: () => false },
        // Rub karty podle vzácnosti (nest-cards.js backOf): kdo má v lese aspoň jednoho dospělého
        { id: 'hnizdo-ruby', icon: 'layers', after: 15, title: 'Rub napoví', text: 'Nová karta přiletí rubem a už podle rubu poznáš, jak je vzácná. Prostá lepenka patří nejběžnějším kartám, zlato, perleť a třpyt těm nejvzácnějším. Duhová mlhovina je úplný zázrak.',
            ready: (u) => num(u.nestForest) >= 1, used: () => false },
        // Výzdoba hnízda (nest.js placeDeco): kdo Hnízdo má
        { id: 'hnizdo-vyzdoba', icon: 'flag', after: 12, title: 'Výzdoba hnízda', text: 'Hnízdo si můžeš vyzdobit: věneček, kamínky, lucernička a vlaječky jsou v Tržnici za peříčka. Kupují se jednou, umístíš je ve Víc pod Výzdobou a tvora ani tlačítka nikdy nezakryjí.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Foťák (nest-photo.js): kdo Hnízdo má
        { id: 'hnizdo-fotak', icon: 'image', after: 10, title: 'Foťák v Hnízdě', text: 'Cedulka s obrázkem vpravo dole na scéně Hnízda udělá hezkou fotku tvora i s výzdobou, jménem a druhem. Vedle fotky je Karta, ta otevře jeho karty v profilu. Obojí můžeš poslat přes sdílení v telefonu, nebo si stáhnout.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Album sbírky (nest-album.js, nest-binder.js): kdo Hnízdo má
        { id: 'hnizdo-album', icon: 'book-open', after: 11, title: 'Album sbírky', text: 'V Hnízdě pod tlačítkem Víc je Album sbírky. Je jako opravdové album: v kapsách jsou karty tvých tvorů z hnízda, z lesa i ze vzpomínek. Listuješ šipkami nebo prstem, klepnutím kartu vyjmeš a můžeš s ní otáčet. Co dalšího se může vylíhnout, zůstává překvapením.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Karty vzácných vajec a karty fází (docs/SOVICKA.md oddíl 30): kdo Hnízdo má
        { id: 'hnizdo-karty-vajec', icon: 'egg', after: 12, title: 'Karty vajec a věků', text: 'Každé vejce dostane v hnízdě svou sběratelskou kartu. Mladý tvor si v každém věku může jednou uložit kartu: v jeho profilu na záložce Karty klepni na Uložit kartu. Tečka na záložce napoví, že to jde.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Odměna do Hnízda za umístění v turnaji (nest.js tournamentReward): kdo Hnízdo má; vejce za turnaj je pozastavené
        // (nest.js TOURNAMENT_EGG_PAUSED), tip se proto neukazuje
        { id: 'turnaj-vejce', icon: 'trophy', multi: true, account: true, after: 10, title: 'Vzácné vejce za turnaj', text: 'Za 1. až 3. místo v týdenním turnaji dostaneš odměnu do Hnízda. Vítěz většinou získá vzácné vejce a šanci na něj mají i druhé a třetí místo. Jinak jsou to peříčka.',
            action: { kind: 'tournaments', label: 'Turnaje' }, ready: () => false, used: () => false },
        // Super vzácní tvorové a sváteční vejce (nest.js quizEggs): kdo Hnízdo má
        { id: 'hnizdo-super', icon: 'sparkles', after: 6, title: 'Super vzácná vejce', text: 'Z některých vajec se vylíhne super vzácný tvor: dráček, tučňák, robot Šroubek a další. Taková vejce padají vzácně za Kvíz dne nebo za dlouhou sérii. O Vánocích, Velikonocích a Halloweenu přináší Kvíz dne sváteční vejce.',
            action: { kind: 'quiz', label: 'Zahrát Kvíz dne' }, ready: (u) => Boolean(u.nest), used: () => false },
        // Legendární vejce (nest.js LEGEND_CHANCE, docs/SOVICKA.md oddíl 28): kdo Hnízdo má; tvory nejmenuje, ať zůstane překvapení
        { id: 'hnizdo-legendy', icon: 'crown', after: 15, title: 'Legendární vejce', text: 'Mezi super vzácnými vejci jsou tři úplně nejvzácnější: obří těžké jako balvan, stříbřité s peříčky a šedozelené s hrbolky. Padají jen asi v jednom ze sedmnácti super vajec. Vylíhne se z nich tvor z pověstí a pohádek.',
            action: { kind: 'quiz', label: 'Zahrát Kvíz dne' }, ready: (u) => Boolean(u.nest), used: () => false },
        // Vánoční vejce a Vánoční krmítko (nest.js deliverEgg): jen o Vánocích a jen tomu, kdo Hnízdo má
        { id: 'hnizdo-krmitko', icon: 'bell', after: 4, title: 'Vánoční krmítko', text: 'O Vánocích může Kvíz dne přinést Vánoční vejce. Patří do Vánočního krmítka, hnízda navíc. Staráš se o něj vedle sovičky, do krmítka vede cedulka v Hnízdě vpravo nahoře.',
            action: { kind: 'quiz', label: 'Zahrát Kvíz dne' }, ready: (u) => Boolean(u.nest) && Boolean(u.nestXmas), used: () => false },
        // Mládě z Vánočního vejce roste rychleji než sovy (nest.js SPECIES.hyl.grow): jen o Vánocích a jen tomu, kdo Hnízdo má. Kdo se
        // z vejce vylíhne, tip neřekne (oddíl 72)
        { id: 'hnizdo-hylek', icon: 'sprout', after: 6, title: 'Vánoční vejce má naspěch', text: 'Z Vánočního vejce se mládě vylíhne už po 3 dnech tepla a dospělé je asi po 3 týdnech péče. Kdo se o ně stará hned od začátku, vychová ho ještě do konce Vánoc.',
            ready: (u) => Boolean(u.nest) && Boolean(u.nestXmas), used: () => false },
        // Páry v Sovím lese a adopce (nest-par.js, docs/SOVICKA.md oddíl 37): kdo má v lese aspoň dva dospělé stejného druhu, který pár tvoří
        // (ne super vzácný); kdo už pár má, tip nepotřebuje. Šance a lhůty tip neříká
        { id: 'hnizdo-par', icon: 'heart', after: 10, title: 'Pár v Sovím lese', text: 'Dva dospělí tvorové stejného druhu, kteří v Sovím lese sedí na sousedních větvích (1 a 2, 3 a 4, 5 a 6) a mají dost Pouta, tvoří pár. Pár časem snese nebo adoptuje vejce, které ve skladu nevychladne. Rodiče ukáže Rodokmen v profilu.',
            ready: (u) => u.nest && u.nestPairable, used: (u) => Boolean(u.nestPaired) },
        // Rodné jméno a zvykání na nové jméno (nest-jmeno.js, docs/SOVICKA.md oddíl 41): kdo má v lese aspoň jednoho dospělého
        { id: 'hnizdo-jmeno', icon: 'pencil', after: 12, title: 'Nové jméno pro dospělého', text: 'Jméno tvora změníš tužkou u jména v jeho profilu. Mládě se přejmenuje hned. Dospělý si na nové jméno 14 dní zvyká a do té doby se jmenuje jako dřív. Jméno, které měl v den dospění, zůstane v profilu jako rodné.',
            ready: (u) => u.nest && num(u.nestForest) >= 1, used: () => false },
        // Balíčky karet (nest-karty.js, docs/SOVICKA.md oddíl 32): kdo Hnízdo má a balíček ještě neotevřel
        { id: 'hnizdo-balicky', icon: 'layers', after: 15, title: 'Balíčky karet', text: 'Za velké úspěchy dostaneš do Hnízda balíček karet: za plné mistrovství tématu, za Mistra v ligové sezóně nebo za rok série. Otevřeš ho na cedulce v Hnízdě. Všech 5 karet přibude do Sbírky karet a z jednoho tvora dostaneš vejce.',
            ready: (u) => Boolean(u.nest), used: (u) => Boolean(u.nestPackOpened) },
        // Prodej v Tržnici (nest.js sellItem, docs/SOVICKA.md oddíl 36): kdo Hnízdo má
        { id: 'hnizdo-prodej', icon: 'archive', after: 12, title: 'Prodej v Tržnici', text: 'Věci ze zásoby, které nepotřebuješ, můžeš prodat za peříčka. V Hnízdě otevři Tržnici a záložku Prodat. Dostaneš o něco méně, než věc stála, takže koupit a hned prodat se nevyplatí.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Upozornění z Hnízda (nest-upozorneni.js, docs/SOVICKA.md oddíl 38): přihlášený s Hnízdem, který má upozornění na tomhle zařízení vypnutá
        // (ctx.nestPush 'off'; dokud aplikace stav nezná, tip se nenabídne)
        { id: 'hnizdo-upozorneni', icon: 'bell', account: true, after: 10, title: 'Upozornění z Hnízda', text: 'Zapni si na záložce Já Upozornění. Když tvor v Hnízdě onemocní nebo mu hrozí odlet, přijde ti zpráva. Jen při problému, kvůli běžné péči nikdy. V Nastavení hry jde Hnízdo vypnout zvlášť.',
            ready: (u) => u.nest && u.nestPush === 'off', used: (u) => u.nestPush === 'on' },
        // Dárky a výměny s kamarády (nest-vymeny.js, docs/SOVICKA.md oddíl 33 a 33b): přihlášený se zapnutými výměnami, Hnízdem a aspoň jedním přítelem
        { id: 'hnizdo-kamaradi', icon: 'send', multi: true, account: true, after: 15, title: 'Dárky a výměny s kamarády', text: 'Na Burze na záložce Kamarádi můžeš kamarádovi darovat vejce ze skladu nebo dospělého tvora ze Sovího lesa a vyměnit s ním tvora nebo kartu. Dar i výměnu najdeš také v profilu tvora pod Další.',
            ready: (u) => u.nest && u.nestTrade && num(u.friends) >= 1, used: () => false },
        // Posilovače (nest.js boost, nest-ui.js SHELVES posily): kdo Hnízdo má; kdo už posilovač dal (c.boost u některého tvora), tip nepotřebuje
        { id: 'hnizdo-posilovace', icon: 'sparkles', after: 8, title: 'Posilovače', text: 'Teplý kámen vylíhne vejce o den dřív. Vitamíny a zlatý pamlsek přidají mláděti den růstu, takže dospěje o den dřív. Dát jde jeden posilovač za den. Když nějaký máš, čeká v Hnízdě dole v záložce Posílit. Koupit je jde v Tržnici v Lékárně.',
            ready: (u) => Boolean(u.nest), used: (u) => Boolean(u.nestBoosted) },
        // Výchova (nest-vychova.js, oddíl 135): co jídlo a hraní dělá s tvorem pro Karetní duel
        { id: 'hnizdo-vychova', icon: 'swords', after: 9, title: 'Výchova do duelu', text: 'Jídlo a hraní rozhodnou, jaký bude tvor v Karetním duelu. Maso, ryby a hmyz mu zvýší útok, rostliny, semínka a sušenky výdrž. Hračky ho učí schopnost. Dostane to, co bude mít nejvíc dní, než vyroste. Jak na tom je, uvidíš v jeho profilu pod Duel.',
            ready: (u) => Boolean(u.nest), used: () => false },
        // Půlnoční výzva (midnight.js): jen v jejím čase (31. 12. od 18:00 do 1. 1.); tvora z vejce neprozradí
        { id: 'pulnocni-vyzva', icon: 'moon-star', after: 1, title: 'Půlnoční výzva', text: 'Do konce 1. ledna čeká na záložce Dnes Půlnoční výzva: silvestrovský kvíz s 12 otázkami. Za 8 správných odpovědí dostaneš Novoroční vejce, které jinde nezískáš. Pokusů máš, kolik chceš.',
            ready: (u) => Boolean(u.midnight), used: () => false },
        // Můj obor a odškrtávací seznam okruhu (obor.js); kdo stránku Můj obor otevřel, tip nepotřebuje
        { id: 'obor', icon: 'target', after: 25, title: 'Můj obor', text: 'V Učení si vyber okruh a klepni na Udělat z toho můj obor. Projdeš ho celý popořadě a příště navážeš, kde hra skončila. Seznam ukáže, co už umíš, a za 100 % dostaneš zlatou pečeť.',
            action: { kind: 'learn', label: 'Do Učení' }, used: (u) => Boolean(u.visited.obor) }
    ];
    const BY_ID = new Map(TIPS.map(tip => [tip.id, tip]));

    const EMPTY = { seen: [], day: '', n: 0, lastAt: 0, off: false, visited: {} };
    // Navštívené části hry (tip o nich už není potřeba): Učení, Postup, Vzhled, Diplomy, Sezóna, Album, Vitrína, Kronika týdne, skupina Postavičky…
    const VISITED = ['nest', 'burza', 'learn', 'progress', 'look', 'diplomas', 'season', 'album', 'showcase', 'leagueSeasons', 'legends', 'looks', 'groups', 'chronicle', 'gold', 'conquest', 'bets', 'conquestInvite', 'poll', 'referral', 'perks', 'robeColor', 'characters', 'tourShare', 'robots', 'snack', 'obor', 'stats', 'puzzle', 'puzzleDaily', 'passport', 'minigameRank'];
    const parse = (value) => {
        const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        const visited = {};
        for (const key of VISITED) if (v.visited && v.visited[key] === true) visited[key] = true;
        return {
            seen: Array.isArray(v.seen) ? [...new Set(v.seen.filter(id => typeof id === 'string' && BY_ID.has(id)))] : [],
            day: typeof v.day === 'string' ? v.day.slice(0, 10) : '', n: Math.max(0, Math.floor(num(v.n))), lastAt: Math.max(0, num(v.lastAt)),
            off: v.off === true, visited
        };
    };

    // Kolik tipů za den: na začátku hraní tři, pak dva, pak jeden; dlouholetí hráči jen občas (viz allowedToday)
    const dailyBudget = (launches) => launches <= 8 ? 3 : launches <= 30 ? 2 : 1;
    const dayNumber = (day) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day || ''); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN; };
    // Po 60 spuštěních jen jeden tip za tři dny (kdo hraje dlouho, tipy ho nerozptylují)
    const underBudget = (state, today, launches) => (state.day === today ? state.n : 0) < dailyBudget(launches);
    const resting = (state, today, launches) => launches > 60 && state.day !== today && Number.isFinite(dayNumber(state.day)) && dayNumber(today) - dayNumber(state.day) < 3;
    const allowedToday = (state, today, launches) => underBudget(state, today, launches) && !resting(state, today, launches);
    // Novinky (news) mají přednost před ostatními tipy, jinak platí pořadí v poli
    const ORDER = [...TIPS.filter(tip => tip.news), ...TIPS.filter(tip => !tip.news)];

    // ctx = { counters, today, now, launches, signedIn, multiAvailable, reviewOn, friends, quiz, modes, goals (části hry, které aplikace má),
    // freezes (počet ochran série), maxStars (nejvíc hvězd mistrovství v některém tématu), nest, nestForest, nestXmas, midnight, nestTrade,
    // nestPairable, nestPaired, nestPackOpened, nestBoosted, nestPush (Hnízdo, viz u níž) }
    // Vrátí další tip, který se má nabídnout, nebo null
    const pick = (stateInput, ctx) => {
        const state = parse(stateInput);
        if (state.off) return null;
        const today = ctx.today;
        const launches = num(ctx.launches);
        if (!underBudget(state, today, launches)) return null;
        if (ctx.now - state.lastAt < MIN_GAP_MS) return null;
        // Po 60 spuštěních jen jeden tip za 3 dny; novinka (news) tímhle pravidlem projde
        const onlyNews = resting(state, today, launches);
        const u = { counters: ctx.counters || {}, visited: state.visited, reviewOn: ctx.reviewOn !== false, friends: ctx.friends, signedIn: Boolean(ctx.signedIn),
            quiz: ctx.quiz !== false, mystery: ctx.mystery !== false, modes: ctx.modes !== false, goals: ctx.goals !== false, freezes: ctx.freezes, maxStars: ctx.maxStars,
            season: ctx.season !== false, album: ctx.album !== false, showcase: ctx.showcase !== false, chronicle: ctx.chronicle !== false, stats: ctx.stats !== false, leagueSeasons: Boolean(ctx.leagueSeasons),
            gold: ctx.gold !== false,
            boss: ctx.boss !== false,
            bets: Boolean(ctx.bets),
            poll: ctx.poll !== false,
            chain: ctx.chain !== false,
            sorting: Boolean(ctx.sorting), sortingGames: num(ctx.sortingGames),
            weekend: ctx.weekend !== false, level: ctx.level, prestige: ctx.prestige, referral: Boolean(ctx.referral), invited: ctx.invited, perks: ctx.perks !== false,
            // Hnízdo (app.js nextTip): vejce či tvor, počet tvorů v lese, Vánoce, Půlnoční výzva, zapnuté výměny a Burza, pár v lese,
            // otevřený balíček karet, upozornění na tomhle zařízení ('on' | 'off' | '' = neznámé)
            nest: Boolean(ctx.nest), nestForest: num(ctx.nestForest), nestXmas: Boolean(ctx.nestXmas), midnight: Boolean(ctx.midnight),
            nestTrade: Boolean(ctx.nestTrade), nestPairable: Boolean(ctx.nestPairable), nestPaired: Boolean(ctx.nestPaired),
            nestPackOpened: Boolean(ctx.nestPackOpened), nestBoosted: Boolean(ctx.nestBoosted), nestPush: typeof ctx.nestPush === 'string' ? ctx.nestPush : '' };
        const answered = num(u.counters.answered);
        return ORDER.find(tip => {
            if (state.seen.includes(tip.id)) return false;
            if (onlyNews && !tip.news) return false;
            if (tip.from && !(String(today || '') >= tip.from)) return false;
            if (tip.multi && !ctx.multiAvailable) return false;
            if (tip.account && !u.signedIn) return false;
            if (answered < tip.after) return false;
            if (tip.ready && !tip.ready(u)) return false;
            return !tip.used(u);
        }) || null;
    };
    const textFor = (tip, signedIn) => (!signedIn && tip.guestText) || tip.text;
    // Tip se ukázal: zapíše se jako přečtený a započítá do dne
    const markShown = (stateInput, id, today, now) => {
        const state = parse(stateInput);
        return { ...state, seen: state.seen.includes(id) ? state.seen : [...state.seen, id], day: today, n: (state.day === today ? state.n : 0) + 1, lastAt: now };
    };
    // Tip už není potřeba (hráč se to dozvěděl jinde, např. z okna Novinka: Burza v Hnízdě): zapíše se jako viděný bez započítání do dne
    const markSeen = (stateInput, id) => {
        const state = parse(stateInput);
        return !BY_ID.has(id) || state.seen.includes(id) ? state : { ...state, seen: [...state.seen, id] };
    };
    const touch = (stateInput, feature) => {
        const state = parse(stateInput);
        return VISITED.includes(feature) && !state.visited[feature] ? { ...state, visited: { ...state.visited, [feature]: true } } : state;
    };
    const setOff = (stateInput, off) => ({ ...parse(stateInput), off: Boolean(off) });
    const reset = (stateInput) => ({ ...EMPTY, off: parse(stateInput).off, visited: parse(stateInput).visited });

    return { TIPS, BY_ID, EMPTY, MIN_GAP_MS, parse, dailyBudget, allowedToday, pick, textFor, markShown, markSeen, touch, setOff, reset };
});
