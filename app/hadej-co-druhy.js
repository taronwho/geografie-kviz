// Hádej, co jsem: otázky na druh (část hadej-co.js, od hádanky dne 23. 12. 2026, ve volné hře hned, v archivu podle dne).
// Přání hráče 22. 12. 2026: po Jsi zvíře? Ne, Máš na mapě své pevné místo? Ano, Jsi stavba? Ne a obecných otázkách zbyla v nabídce
// jen Co jsi zač? (6 bodů), i když by stačilo Jsi město?, Jsi hora?, Jsi ostrov?. Druh se teď dá zúžit levnými otázkami ano a ne
// po stromu okruh → podskupina → druh: osobnost (kultura, věda, dějiny, sport, pak obor), zvíře (savec, pták, plaz a další), místo (stát,
// město, hora, jezero, ostrov), stavba (most, hrad, věž a další), dílo (film, seriál, kniha, obraz), jídlo (nápoj, alkohol, sýr, sladkost)
// a Jsi chemický prvek?. Odpověď plyne z druhu věci (stejně jako Co jsi zač?), data se nemění: yes = druhy s odpovědí Ano, scope =
// druhy, u kterých otázka dává smysl (Ne), jinde odpověď není. Otázka je v nabídce, až když všechny druhy, které ještě připadají
// v úvahu, jsou v jejím scope, a zmizí, když z nich odpověď plyne (hadej-co-nabidka.js). Když zbude jeden druh, hráč ho zná
// (hadej-co.js odhalí druh jako po Co jsi zač?). Výjimky (natural): věc, u které skutečnost nesedí s druhem v datech (Darwin je
// osobnost z dějin, Platón z literatury, Baťův mrakodrap stavba), odpoví podle druhu, aby závěry seděly, a text řekne obojí:
// Svým způsobem ano, ale druhem patřím jinam. (hodnota 'jinam') nebo Přesně vzato ne, ale druhem sem patřím. (hodnota 'sem').
// Každá věc tak má odpověď na každou otázku na druh ve svém okruhu a nabídka nikdy nevyschne.
// Testy: tests/hadej-co-druhy.test.js. Popis: docs/sovicka/74-hadej-stupne.md (Otázky na druh).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoDruhy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    const QUESTIONS_V3_FROM = '2026-12-23';

    const CULTURE = ['herec', 'reziser', 'skladatel', 'hudebnik', 'spisovatel', 'umelec'];
    const SCIENCE = ['filozof', 'fyzik', 'astronom', 'chemik', 'vynalezce'];
    const HISTORY = ['panovnik', 'statnik', 'dejiny'];
    const PERSON = [...CULTURE, ...SCIENCE, ...HISTORY, 'sportovec'];
    const ANIMAL = ['savec', 'ptak', 'plaz', 'obojzivelnik', 'ryba', 'hmyz', 'pravek'];
    const PLACE = ['stat', 'mesto', 'hora', 'jezero', 'ostrov'];
    const BUILDING = ['most', 'hrad', 'vez', 'chram', 'palac', 'stadion', 'budova'];
    const WORK = ['film', 'animak', 'serial', 'kniha', 'obraz'];
    const FOOD = ['pokrm', 'sladkost', 'syr', 'napoj', 'alkohol'];

    // --- Výjimky: skutečnost jiná než druh v datech (q z Wikidat, jméno v komentáři) ---
    const set = (list) => new Set(list);
    // Osobnosti z dějin, které proslavila hlavně věda nebo filozofie: Darwin, Komenský, Pascal, Grotius, Herder, Priestley, Bolzano,
    // Galbraith, Agnesiová, Gercen, Berlin, Engels, Franklin, Spinoza, Montaigne, Erasmus, Ockham, Anselm, Laplace, Haeckel, Proudhon,
    // Kropotkin, Humboldt, Wegener, Berkeley, Cousteau, Leibniz, Marx, Tomáš Akvinský, Tocqueville, Machiavelli. A osobnosti, které druh
    // řadí jinam: Platón, Nietzsche, Sartre, Rousseau, Voltaire (literatura), Leonardo da Vinci (výtvarné umění)
    const SCIENCE_TOO = set(['Q1035', 'Q12735', 'Q1290', 'Q154959', 'Q155547', 'Q159636', 'Q184735', 'Q186042', 'Q200392', 'Q201221',
        'Q205162', 'Q34787', 'Q34969', 'Q35802', 'Q41568', 'Q43499', 'Q43936', 'Q43939', 'Q44481', 'Q48246', 'Q5749', 'Q5752', 'Q6694',
        'Q76323', 'Q82049', 'Q83233', 'Q9047', 'Q9061', 'Q9438', 'Q140694', 'Q1399', 'Q859', 'Q9358', 'Q9364', 'Q6527', 'Q9068', 'Q762']);
    // Osobnosti z dějin, které proslavila hlavně literatura nebo umění: Dante, Bunyan, Gorkij, Büchner, Herder, Gercen, Sterne,
    // Lessing, Blake, Montaigne, Chateaubriand, Mistralová, Coleridge, Cousteau (filmy), Erasmus
    const CULTURE_TOO = set(['Q1067', 'Q108206', 'Q12706', 'Q154014', 'Q155547', 'Q201221', 'Q218960', 'Q34628', 'Q41513', 'Q41568',
        'Q49767', 'Q80871', 'Q82409', 'Q83233', 'Q43499']);
    // René Descartes (fyzika i filozofie)
    const PHILOSOPHY_TOO = set(['Q9191']);
    // José Mourinho (trenér) a José Raúl Capablanca (šachista) jsou v datech osobnosti z dějin
    const SPORT_TOO = set(['Q79983', 'Q160702']);
    // Vládli, i když je data řadí mezi osobnosti z dějin: Ašóka, Jošt Moravský, Bokassa, Husajn ibn Alí, Husrav I., Alí,
    // Abdulláh ibn az-Zubajr, Bohdan Chmelnický, Mohamed. Marie Luisa (osobnost z politiky) vládla Parmě.
    const RULED = set(['Q8589', 'Q158181', 'Q162708', 'Q112128', 'Q207381', 'Q39619', 'Q307665', 'Q203808', 'Q9458', 'Q157491']);
    // Hlava státu nebo vlády mezi osobnostmi z dějin: vládci výš, Abiy Ahmed, Ortega, Kiir, Bandaranaike, Lumumba, Tiso,
    // Talleyrand, Richelieu
    const HEAD_TOO = set([...RULED, 'Q50365049', 'Q57402', 'Q57315', 'Q194291', 'Q161672', 'Q154346', 'Q160499', 'Q26702']);
    // Osobnosti z politiky, které hlavou státu ani vlády nebyly: Kofi Annan, Belisar, Tomáš Becket, José Martí, Võ Nguyên Giáp,
    // Christine Lagardeová, Thomas More, Hermann Göring
    const NOT_HEAD = set(['Q1254', 'Q174943', 'Q192236', 'Q103285', 'Q179910', 'Q484605', 'Q42544', 'Q47906']);
    // Obor osobnosti z dějin v datech (Čím je tvé jméno známé?): věda, vynálezy, filozofie a lety do vesmíru jsou věda,
    // literatura je kultura
    const SCIENCE_FIELDS = set(['vědou', 'vynálezy', 'filozofií', 'lety do vesmíru']);
    const historyField = (item) => (item.kind === 'dejiny' && item.a ? item.a.obor : undefined);
    // Stavba, jejíž jméno ukazuje na jiný druh stavby (Westminsterský palác je v datech stavba, Tower Bridge most, Tower hrad)
    const BUILDING_WORDS = {
        most: /\b(most|mosty|bridge|ponte|pont|puente|brucke|lavka|viadukt|akvadukt)\b/,
        hrad: /\b(hrad|zamek|castle|castello|chateau|schloss|burg|alcazar|kreml|pevnost|citadela|tvrz|zricenina|fortress)\b/,
        vez: /\b(vez|tower|torre|tour|turm|mrakodrap|rozhledna|minaret|pagoda)\b/,
        chram: /\b(kostel|katedrala|chram|bazilika|kaple|klaster|mesita|synagoga|svatyne|church|cathedral|cathedrale|duomo|dom|basilica|temple|tempel|mosque|abbey|opatstvi|pagoda|stupa)\b/,
        palac: /\b(palac|palace|palazzo|palais|palacio|palast)\b/,
        stadion: /\b(stadion|stadium|stadio|stade|estadio|arena|hala|velodrom)\b/
    };
    const plain = (text) => String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
    const namedAs = (kind) => (item) => (item.kind !== kind && BUILDING_WORDS[kind].test(plain(item.n)) ? 1 : undefined);
    const yesIf = (test) => (item) => (test(item) ? 1 : undefined);
    // Městské státy (Monako, Vatikán, Singapur) jsou i města
    const CITY_STATES = set(['Q235', 'Q237', 'Q334']);
    // Archaeopteryx: pravěký plaz i první pták
    const ARCHAEOPTERYX = set(['Q100196']);
    // Raclette a smažený sýr: jídla ze sýra
    const CHEESE_DISHES = set(['Q20748', 'Q590739']);

    // --- Otázky v pořadí nabídky (první ta, která rozdělí nejvíc věcí). tier 1 = obecná otázka za bod (ano a ne) ---
    const Q = {
        jePrvek: { text: 'Jsi chemický prvek?', yes: ['prvek'], scope: null },
        // Osobnosti: kultura, věda, dějiny, sport (podle popisků druhů z Co jsi zač?), pak obor
        osKultura: { text: 'Jsi osobnost z filmu, hudby, literatury nebo výtvarného umění?', yes: CULTURE, scope: PERSON, natural: yesIf(item => CULTURE_TOO.has(item.q) || historyField(item) === 'literaturou') },
        osDejiny: { text: 'Jsi osobnost z dějin nebo politiky?', yes: HISTORY, scope: PERSON },
        osVeda: { text: 'Jsi osobnost z vědy, techniky nebo filozofie?', yes: SCIENCE, scope: PERSON, natural: yesIf(item => SCIENCE_TOO.has(item.q) || SCIENCE_FIELDS.has(historyField(item))) },
        osSport: { text: 'Jsi osobnost ze sportu?', yes: ['sportovec'], scope: PERSON, natural: yesIf(item => SPORT_TOO.has(item.q)) },
        osLiteratura: { text: 'Jsi osobnost z literatury?', yes: ['spisovatel'], scope: CULTURE },
        osHudba: { text: 'Jsi osobnost z hudby?', yes: ['skladatel', 'hudebnik'], scope: CULTURE },
        osFilm: { text: 'Jsi osobnost z filmu?', yes: ['herec', 'reziser'], scope: CULTURE },
        osUmeni: { text: 'Jsi osobnost z výtvarného umění?', yes: ['umelec'], scope: CULTURE },
        osHerectvi: { text: 'Proslavilo tě hlavně herectví?', yes: ['herec'], scope: ['herec', 'reziser'] },
        osSkladba: { text: 'Proslavilo tě hlavně skládání hudby?', yes: ['skladatel'], scope: ['skladatel', 'hudebnik'] },
        osFyzika: { text: 'Jsi osobnost z fyziky?', yes: ['fyzik'], scope: SCIENCE },
        osFilozofie: { text: 'Jsi osobnost z filozofie?', yes: ['filozof'], scope: SCIENCE, natural: yesIf(item => PHILOSOPHY_TOO.has(item.q)) },
        osTechnika: { text: 'Jsi osobnost z techniky a vynálezů?', yes: ['vynalezce'], scope: SCIENCE },
        osAstronomie: { text: 'Jsi osobnost z astronomie nebo kosmonautiky?', yes: ['astronom'], scope: SCIENCE },
        osChemie: { text: 'Jsi osobnost z chemie?', yes: ['chemik'], scope: SCIENCE },
        osPanovnik: { text: 'Jsi vládce nebo vládkyně?', yes: ['panovnik'], scope: HISTORY, natural: yesIf(item => RULED.has(item.q)) },
        osHlava: { text: 'Patříš mezi hlavy států nebo vlád?', yes: ['panovnik', 'statnik'], scope: HISTORY, natural: (item) => (HEAD_TOO.has(item.q) ? 1 : NOT_HEAD.has(item.q) ? 0 : undefined) },
        // Zvířata (dinosauři a pravěcí plazi jsou plazi)
        jeSavec: { text: 'Jsi savec?', yes: ['savec'], scope: ANIMAL },
        jePtak: { text: 'Jsi pták?', yes: ['ptak'], scope: ANIMAL, natural: yesIf(item => ARCHAEOPTERYX.has(item.q)) },
        jeRyba: { text: 'Jsi ryba?', yes: ['ryba'], scope: ANIMAL },
        jePlaz: { text: 'Jsi plaz?', yes: ['plaz', 'pravek'], scope: ANIMAL },
        jeHmyz: { text: 'Jsi hmyz?', yes: ['hmyz'], scope: ANIMAL },
        jeObojzivelnik: { text: 'Jsi obojživelník?', yes: ['obojzivelnik'], scope: ANIMAL },
        jePravek: { text: 'Jsi dinosaurus nebo jiný pravěký plaz?', yes: ['pravek'], scope: ANIMAL },
        // Místa (stavba také není stát ani město). Hora, jezero a ostrov až po Ne na Jsi stát? (ostrovní stát není ostrov)
        jeMesto: { text: 'Jsi město?', yes: ['mesto'], scope: [...PLACE, ...BUILDING], natural: yesIf(item => CITY_STATES.has(item.q)) },
        jeStat: { text: 'Jsi stát?', yes: ['stat'], scope: [...PLACE, ...BUILDING] },
        jeHora: { text: 'Jsi hora?', yes: ['hora'], scope: ['mesto', 'hora', 'jezero', 'ostrov', ...BUILDING] },
        jeOstrov: { text: 'Jsi ostrov?', yes: ['ostrov'], scope: ['mesto', 'hora', 'jezero', 'ostrov', ...BUILDING] },
        jeJezero: { text: 'Jsi jezero?', yes: ['jezero'], scope: ['mesto', 'hora', 'jezero', 'ostrov', ...BUILDING] },
        // Stavby (stavba = ostatní)
        jeChram: { text: 'Jsi kostel, chrám nebo jiná náboženská stavba?', yes: ['chram'], scope: BUILDING, natural: namedAs('chram') },
        jeStadion: { text: 'Jsi stadion nebo aréna?', yes: ['stadion'], scope: BUILDING, natural: namedAs('stadion') },
        jeHrad: { text: 'Jsi hrad nebo zámek?', yes: ['hrad'], scope: BUILDING, natural: namedAs('hrad') },
        jeVez: { text: 'Jsi věž nebo mrakodrap?', yes: ['vez'], scope: BUILDING, natural: namedAs('vez') },
        jeMost: { text: 'Jsi most?', yes: ['most'], scope: BUILDING, natural: namedAs('most') },
        jePalac: { text: 'Jsi palác?', yes: ['palac'], scope: BUILDING, natural: namedAs('palac') },
        // Díla (animovaný film je film)
        jeFilm: { text: 'Jsi film?', yes: ['film', 'animak'], scope: WORK },
        jeKniha: { text: 'Jsi kniha?', yes: ['kniha'], scope: WORK },
        jeSerial: { text: 'Jsi seriál?', yes: ['serial'], scope: WORK },
        jeObraz: { text: 'Jsi obraz?', yes: ['obraz'], scope: WORK },
        jeAnimak: { text: 'Jsi animovaný film?', yes: ['animak'], scope: WORK },
        // Jídlo a pití: Jsi nápoj? (piti, odpověď je v datech od 22. 12. 2026) a tři otázky
        piti: { own: true, yes: ['napoj', 'alkohol'], scope: FOOD },
        jeSladkost: { text: 'Jsi sladkost nebo pečivo?', yes: ['sladkost'], scope: FOOD },
        jeSyr: { text: 'Jsi sýr?', yes: ['syr'], scope: FOOD, natural: yesIf(item => CHEESE_DISHES.has(item.q)) },
        jeAlkohol: { text: 'Jsi alkoholický nápoj?', yes: ['alkohol'], scope: FOOD }
    };
    const IDS = Object.keys(Q);
    // Otázky, které jsou nové v QUESTIONS (piti už tam je)
    const NEW_IDS = IDS.filter(id => !Q[id].own);
    // Obecná otázka (v nabídce mezi obecnými, za Jsi jídlo nebo pití?), ostatní jsou otázky na druh
    const GENERAL3 = ['jePrvek'];
    const GENERAL3_AFTER = { jePrvek: 'jidlo' };
    const TIER = 1;

    // Odpověď věci, u které skutečnost nesedí s druhem: řídí se druhem (závěry sedí), text řekne obojí
    const BENT = { jinam: 'Svým způsobem ano, ale druhem patřím jinam.', sem: 'Přesně vzato ne, ale druhem sem patřím.' };
    const valueOf = (value) => (value === 'jinam' ? 0 : value === 'sem' ? 1 : value);
    const textOf = (value, yesNo) => BENT[value] || yesNo(value);

    // Odpověď druhu: 1 = Ano, 0 = Ne, undefined = otázka se k druhu nehodí
    const kindValue = (kind, id) => {
        const def = Q[id];
        if (!def || (def.scope && !def.scope.includes(kind))) return undefined;
        return def.yes.includes(kind) ? 1 : 0;
    };
    // Odpovědi věci na nové otázky (piti má věc v datech)
    const answersOf = (item) => {
        const out = {};
        for (const id of NEW_IDS) {
            const value = kindValue(item.kind, id);
            if (value === undefined) continue;
            const natural = Q[id].natural ? Q[id].natural(item) : undefined;
            out[id] = natural === undefined || natural === value ? value : value === 0 ? 'jinam' : 'sem';
        }
        return out;
    };
    // Otázka připadá v úvahu, když jsou všechny možné druhy v jejím scope
    const fits = (id, kinds) => kinds.length > 0 && kinds.every(kind => kindValue(kind, id) !== undefined);

    // Odpověď, která patří jedinému druhu (od hádanky 26. 12. 2026): druh stavby, druh jídla a řád zvířete. Klášter je náboženská
    // stavba, takže Jsi kostel, chrám nebo jiná náboženská stavba? ani Co jsi zač? už nic neřekne. Úplnost hlídá
    // tests/hadej-co-odhad.test.js (každá hodnota v datech je v tabulce u druhu, který ji má, jiné druhy ji nemají).
    const VALUE_KINDS = {
        typStavby: {
            chram: 'klášter, mešita, chrám, katedrála, kostel, bazilika, rotunda, synagoga, kaple, mandir', hrad: 'hrad, zámek, pevnost', stadion: 'stadion, aréna',
            budova: 'divadlo, knihovna, radnice, vila, nádraží, kancelářská budova, obchodní dům, hrobka, přehrada, brána, budova parlamentu, hotel, operní scéna, mauzoleum, pyramida',
            vez: 'mrakodrap, věž', most: 'most', palac: 'palác'
        },
        druhJidla: {
            alkohol: 'likér, koktejl, víno, destilát, pivo', syr: 'sýr, plísňový sýr', napoj: 'kávový nápoj, čaj, nealkoholický nápoj, mléčný nápoj',
            pokrm: 'omáčka, těstoviny, polévka, salát', sladkost: 'sladké pečivo, cukroví, dort, dezert, mražený dezert, zákusek, cukrovinka, pečivo'
        },
        rad: {
            savec: 'sudokopytníci, primáti, hlodavci, letuchy, šelmy, kunovci, sirény, kytovci, chobotnatci, vačice, ptakořitní, lichokopytníci, letouni, zajícovci, luskouni, dvojitozubci, damani, bandikuti, hrabáči, pásovci',
            ptak: 'pěvci, brodiví a pelikáni, krátkokřídlí, dravci, papoušci, brodiví, dlouhokřídlí, tučňáci, sovy, vrubozobí, sokoli, šplhavci, měkkozobí, srostloprstí, plameňáci, potápky, potáplice, kukačky, hoacinové, nanduové, kasuárové, terejové, trubkonosí, svišťouni, zoborožci, lelkové, kiviové, trogoni',
            ryba: 'obrouni, máloostní, trnobřiší, ostnoploutví, hrdloploutví, ostnojazyční, sumci, štikotvární, halančíkovci, lososotvární, žralouni, bezostní, jeseteři, čtverzubci, šedouni, nahohřbetí, ďasové, holobřiší, slizouni, praví rejnoci, maloústí, jehlotvární, pilobřiši, malotlamci',
            plaz: 'želvy, šupinatí, krokodýli', obojzivelnik: 'ocasatí, žáby', hmyz: 'blanokřídlí, brouci, dvoukřídlí, motýli, strašilky, polokřídlí, vážky, škvoři, kudlanky, rovnokřídlí, švábi'
        }
    };
    const VALUE_IDS = Object.keys(VALUE_KINDS);
    const kindByValue = new Map(VALUE_IDS.map(id => [id, new Map(Object.entries(VALUE_KINDS[id]).flatMap(([kind, list]) => list.split(', ').map(value => [value, kind])))]));
    const kindOfValue = (id, value) => (kindByValue.has(id) ? kindByValue.get(id).get(value) : undefined);

    return {
        VALUE_KINDS, VALUE_IDS, kindOfValue, QUESTIONS_V3_FROM, Q, IDS, NEW_IDS, GENERAL3, GENERAL3_AFTER, TIER, PERSON, ANIMAL, PLACE, BUILDING, WORK, FOOD, CULTURE, SCIENCE, HISTORY,
        BUILDING_WORDS, BENT, valueOf, textOf, kindValue, answersOf, fits
    };
});
