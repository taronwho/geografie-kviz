// Karetní duel: návod Jak se hraje (docs/sovicka/85-karetni-duel.md, oddíl 85.31). Čtrnáct stránek po obrázcích: každá má nahoře živý
// obrázek ze hry (karty a hrdinové stejnými funkcemi jako na ploše, žádné snímky) s popisky a šipkami a pod ním nejvýš tři věty.
// - Otevírá ho ovladač (duel-ui.js): sám při úplně prvním otevření duelu, tlačítkem Jak se hraje před hrou a z nabídky hry.
//   Hru nezastavuje: když běží čas na otázku, návod to řekne (clock).
// - Čísla na obrázcích se berou z katalogu a z pravidel, takže sedí i po změně rovnováhy. Texty mají slova jako karty (duel-texty.js).
// - Listuje se tlačítky, tečkami, tažením do strany a šipkami na klávesnici. Šipky mezi popiskem a tím, co popisuje, dokreslí
//   drawArrows podle skutečných poloh, protože velikost obrázku závisí na displeji.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-deska-ui.js') : root.MudrlantDuelDeska,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina,
        isNode ? require('./duel-symboly.js') : root.MudrlantDuelSymboly
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelNavod = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta, Texty, Deska, Alba, Hrdina, Symboly) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const MINE = 'kalous'; // tvor hráče na obrázcích
    const PREY = 'kos'; // tvor soupeře, kterého porazí
    const GUARD = 'labut'; // tvor soupeře s Hlídkou
    const EXAMPLES = [['pomucka', 'vitaminy'], ['prostredi', 'louka'], ['lest', 'ostruzini'], ['vejce', 'vejce-vzacne']];
    const CARDS = [MINE, PREY, GUARD, 'vyr', ...EXAMPLES.map(x => x[1])].map(id => ({ id }));
    const lower = (text) => text[0].toLowerCase() + text.slice(1);

    // Příklad karty: jen hlavní účinek, bonus a platnost pro obě strany vysvětluje text vedle
    const exampleOf = (id) => Texty.short({ id }).split(/ (?=Bonus za|Platí pro)/)[0];

    // --- Kousky obrázků ---
    // name = na co může ukázat šipka popisku (tag s to: name)
    const spot = (name, html, cls = '') => `<span class="nv-spot${cls ? ` ${cls}` : ''}" data-nv="${name}">${html}</span>`;
    const tag = (text, { to = '', cls = '' } = {}) => `<span class="nv-tag${cls ? ` ${cls}` : ''}"${to ? ` data-nv-to="${to}"` : ''}>${esc(text)}</span>`;
    const card = (id, options, more) => `<span class="du-c${(K.SPECIES[id] || { kw: [] }).kw.includes('hlidka') ? ' du-guard' : ''}${more && more.op ? ' du-odkryty' : ''}">${Karta.face({ id, ...more }, options)}</span>`;
    const pop = (text, tone, cls) => `<span class="du-num du-num-${tone} nv-num ${cls}"><b>${esc(text)}</b></span>`;
    const hero = (side, info, name) => {
        const mine = side === 'me';
        const face = mine ? Deska.meFace(info.hero) : Deska.foeFace(info.foe);
        return `<span class="du-hero du-hero-${side} nv-hero nv-hero-${side}" data-nv="${name}">${face}${img(`${ART}/${mine ? 'ram-hrac' : 'ram-souper'}.webp`, 'du-frame')}<span class="du-hp" data-nv="${name}-hp">${img(`${ART}/stat-vydrz.webp`)}<b>${R.HERO_HP}</b></span></span>`;
    };
    const lamp = (file, cls = '') => img(`${ART}/${file}.webp`, cls);
    const step = (n, art, text) => `<li><i>${n}</i><span class="nv-step-art">${art}</span><span>${esc(text)}</span></li>`;
    const note = (art, text) => `<li><span class="nv-step-art">${art}</span><span>${esc(text)}</span></li>`;
    const icon = (art, text) => `<li><span class="nv-icon">${art}</span><span>${text}</span></li>`;

    // --- Stránky ---
    // { id, title, alt = co je na obrázku (čtečka), art(info) → HTML, lines = věty pod obrázkem, scroll = seznam se smí posouvat }
    const mine = K.SPECIES[MINE];
    const prey = K.SPECIES[PREY];
    // Na stránce Kdo je na koho silnější je na jméno skupiny málo místa: stejná slova v pořadí, které se vejde na dva řádky (ne na tři)
    const GROUP_NAMES = { plaz: 'Plazi, ryby a obojživelníci' };
    const groupName = (g) => GROUP_NAMES[g] || K.GROUPS[g].name;
    const PAGES = [
        {
            id: 'cil', title: 'Jak vyhraješ',
            alt: `Nahoře hrdina soupeře, dole tvůj hrdina, každý má výdrž ${R.HERO_HP}. Tvoje karta útočí na hrdinu soupeře.`,
            art: (info) => `${hero('foe', info, 'souper')}${spot('utocnik', card(MINE, { cost: false }), 'nv-hit')}${hero('me', info, 'ja')}
                ${tag('Hrdina soupeře', { to: 'souper' })}${tag('Jeho výdrž', { to: 'souper-hp', cls: 'nv-r' })}${tag('Tvůj hrdina', { to: 'ja', cls: 'nv-low' })}${tag('Tvoje výdrž', { to: 'ja-hp', cls: 'nv-r nv-low' })}
                <span class="nv-shot" data-nv-from="utocnik" data-nv-to="souper"></span>${pop(`−${Texty.vydrze(mine.a)}`, 'hit', 'nv-num-foe')}`,
            lines: ['Ty i soupeř máte svého hrdinu. Číslo v srdci je jeho výdrž.', 'Zahraj karty tvorů a útoč s nimi. Vyhraješ, když hrdina soupeře přijde o všechnu výdrž.', `Za každého tvého poraženého tvora ztratí tvůj hrdina ${Texty.vydrze(R.ODKRYTI.loss)}. Totéž platí pro soupeře.`]
        },
        {
            id: 'karta', title: 'Co je na kartě',
            alt: `Karta ${Karta.nameOf(MINE)}: cena ${mine.c}, útok ${mine.a}, výdrž ${mine.h}. Vlevo symbol toho, co umí.`,
            art: () => `<span class="nv-spot nv-big" data-nv="karta">${Karta.face({ id: MINE })}<i data-nv="cena"></i><i data-nv="umi"></i><i data-nv="utok"></i><i data-nv="vydrz"></i><i data-nv="znak"></i></span>
                ${tag('Cena', { to: 'cena' })}${tag('Co umí', { to: 'umi', cls: 'nv-umi' })}${tag('Útok', { to: 'utok', cls: 'nv-low' })}${tag('Výdrž', { to: 'vydrz', cls: 'nv-r nv-low' })}${tag('Skupina tvora', { to: 'znak', cls: 'nv-mid' })}`,
            lines: ['Za zahrání karty zaplatíš tolik luceren, kolik ukazuje cena.', 'Útok říká, kolik výdrže tvor v boji ubere. Když o všechnu svou výdrž přijde, zmizí z pole.', 'Symbol vlevo říká, co karta umí. Podrž ji a hra ti ho vysvětlí.']
        },
        {
            id: 'tah', title: 'Co dělat ve svém tahu', alt: '',
            art: () => `<ol class="nv-steps">
                ${step(1, img(`${ART}/mudrlant-otazka.webp`), `Vyber si okruh a do ${R.ANSWER_SECONDS} sekund odpověz na otázku.`)}
                ${step(2, `<span class="nv-lamps">${lamp('lucerna-sviti')}${lamp('lucerna-sviti')}${lamp('lucerna-zlata')}</span>`, 'Dostaneš lucerny a 1 kartu z balíčku. Za správnou odpověď máš o 1 lucernu víc.')}
                ${step(3, `<span class="nv-play">${card(MINE)}</span>`, 'Přetáhni kartu do pole, nebo na ni klepni a potom na Zahrát. Platíš lucernami.')}
                ${step(4, `<span class="nv-swords">${lamp('stat-utok')}</span>`, `Zaútoč tvory z minulých tahů. Po správné odpovědi mají útok o ${R.ODKRYTI.atk} vyšší.`)}
                ${step(5, '<span class="du-end nv-end"><span>Konec tahu</span></span>', 'Klepni na Konec tahu. Potom hraje soupeř.')}</ol>`,
            lines: [`V prvním tahu dostaneš 1 lucernu a v každém dalším o 1 víc, nejvýš ${R.MANA_MAX}.`, 'Lucerny, které nepoužiješ, na konci tahu zmizí.']
        },
        {
            id: 'utok', title: 'Jak zaútočit',
            alt: `${Karta.nameOf(MINE)} útočí na soupeřova tvora ${Karta.nameOf(PREY)}. ${Karta.nameOf(PREY)} ztratí ${Texty.vydrze(mine.a)} a je poražený, ${Karta.nameOf(MINE)} ztratí ${Texty.vydrze(prey.a)}.`,
            art: () => `${spot('cil', card(PREY, { cost: false }))}${spot('utocnik', card(MINE, { cost: false }), 'nv-hit')}
                ${tag('Tvor soupeře', { to: 'cil' })}${tag('Tvůj tvor', { to: 'utocnik', cls: 'nv-r nv-low' })}<span class="nv-shot" data-nv-from="utocnik" data-nv-to="cil"></span>
                ${pop(`−${Texty.vydrze(mine.a)}`, 'hit', 'nv-num-foe')}${mine.a >= prey.h ? pop('Poražený', 'dead', 'nv-num-end') : ''}${pop(`−${Texty.vydrze(prey.a)}`, 'hit', 'nv-num-me')}`,
            lines: ['Táhni prstem od svého tvora na tvora nebo hrdinu soupeře. Nebo klepni na svého tvora a potom na cíl.', 'Zahraný tvor smí zaútočit až ve tvém příštím tahu, a to jednou za tah. Na odkrytého tvora smí hned.', 'Když bojují dva tvorové, výdrž ztratí oba. Jak dopadnou, vidíš předem na cíli. Hrdina útok nevrací.']
        },
        {
            id: 'odkryti', title: 'Odkrytý tvor',
            alt: `Soupeřův tvor ${Karta.nameOf(PREY)} je odkrytý. Tvůj právě zahraný tvor ${Karta.nameOf(MINE)} na něj útočí a neztratí nic. ${Karta.nameOf(PREY)} ztratí ${Texty.vydrze(mine.a)} a je poražený.`,
            art: () => `${spot('cil', card(PREY, { cost: false, states: true }, { op: true }))}${spot('utocnik', card(MINE, { cost: false }), 'nv-hit')}
                ${tag('Zaútočil na tvého hrdinu', { to: 'cil' })}${tag('Právě zahraný tvor', { to: 'utocnik', cls: 'nv-r nv-low' })}<span class="nv-shot" data-nv-from="utocnik" data-nv-to="cil"></span>
                ${pop(`−${Texty.vydrze(mine.a)}`, 'hit', 'nv-num-foe')}${pop('Neztratí nic', 'heal', 'nv-num-me')}`,
            lines: ['Tvor, který zaútočí na hrdinu, se odkryje. Do svého dalšího tahu se nebrání.', 'Kdo na odkrytého zaútočí, neztratí nic. Smí to hned i právě zahraný tvor.', 'Platí to i pro tvoje tvory. Když ale soupeř nemá na poli žádného tvora, útokem na jeho hrdinu se neodkryjí.']
        },
        {
            id: 'hlidka', title: 'Hlídka',
            alt: `Soupeř má na poli tvora ${Karta.nameOf(PREY)} a tvora ${Karta.nameOf(GUARD)}, který má Hlídku. Zaútočit jde jen na tvora s Hlídkou.`,
            art: (info) => `${hero('foe', info, 'souper')}${spot('jiny', card(PREY, { cost: false, states: true }))}${spot('hlidka', card(GUARD, { cost: false, states: true }))}${spot('utocnik', card(MINE, { cost: false }))}
                <b class="nv-no nv-no-hero" aria-hidden="true"></b><b class="nv-no nv-no-prey" aria-hidden="true"></b>
                ${tag('Na ně teď zaútočit nejde.', { to: 'jiny' })}${tag('Má Hlídku. Zaútoč na ni.', { to: 'hlidka', cls: 'nv-r' })}<span class="nv-shot" data-nv-from="utocnik" data-nv-to="hlidka"></span>`,
            lines: ['Dokud má soupeř na poli tvora s Hlídkou, nesmíš zaútočit na nikoho jiného. Smí to jen tvor, který to má na kartě.', 'Poznáš ho podle hnědého okraje a znaku s listem.', 'Tvůj tvor s Hlídkou stejně chrání tvého hrdinu a ostatní tvory.']
        },
        {
            id: 'karty', title: 'Další karty', alt: '',
            art: () => `<ul class="nv-kinds">${EXAMPLES.map(([kind, id]) => `<li class="nv-kind-${kind}">${card(id)}<span><b>${esc(K.OTHER_KINDS[kind])}</b>${esc(KIND_TEXT[kind])}${kind === 'vejce' ? '' : `<em>${esc(`${Karta.nameOf(id)}: ${lower(exampleOf(id))}`)}</em>`}</span></li>`).join('')}</ul>`,
            lines: ['Za všechny karty platíš lucernami. V balíčku smí být nejvýš jedno vejce.']
        },
        {
            id: 'meze', title: 'Na co si dát pozor', alt: '',
            art: () => `<ul class="nv-steps nv-note">
                ${note(lamp('rub'), `V ruce můžeš mít nejvýš ${R.HAND_MAX} karet. Karta, která se nevejde, se zahodí.`)}
                ${note(`<span class="nv-lamps">${lamp('stat-vydrz')}<b class="nv-ubyva">−1<br>−2<br>−3</b></span>`, 'Když si máš vzít kartu a balíček je prázdný, tvůj hrdina ztratí výdrž. Poprvé 1, podruhé 2, potřetí 3.')}
                ${note(lamp('stav-lest'), `Nastražené můžeš mít ${R.SECRETS_MAX} různé Lsti. Na poli smíš mít ${R.BOARD_MAX} karty, počítá se i vejce.`)}
                ${note(`<span class="nv-play">${card('kure', { cost: false })}</span>`, 'Za kuřátko a vrabce, které přivedla jiná karta, tvůj hrdina výdrž neztratí.')}
                ${note(`<span class="nv-lamps">${lamp('stat-vydrz')}${lamp('stat-vydrz')}</span>`, `Když oba hrdinové přijdou o všechnu výdrž najednou, je to remíza. Po ${R.TURN_CAP} tazích vyhraje, kdo jí má víc.`)}</ul>`,
            lines: ['Když by karta přišla nazmar, hra ti to napíše u jejího jména dřív, než ji zahraješ.']
        },
        {
            id: 'skupiny', title: 'Kdo je na koho silnější', alt: '',
            art: () => `<ul class="nv-groups">${Object.keys(K.GROUPS).map(g => `<li><span>${Karta.medal(g)}<b>${esc(groupName(g))}</b></span><i data-lucide="arrow-right"></i><span>${K.GROUPS[g].prey.map(p => `${Karta.medal(p)}<b>${esc(groupName(p))}</b>`).join('')}</span></li>`).join('')}</ul>`,
            lines: ['Když tvor zaútočí na tvora ze skupiny za šipkou, ubere mu o 1 výdrž víc.', 'Platí to jen při útoku. Terč na kartě znamená, že druh má ještě jednu výhodu navíc.']
        },
        {
            // Výchova z Hnízda (oddíl 136): stejné symboly a stejné věty jako na kartě. Dvě stránky, ať se osm řádků vejde i na nízký displej
            id: 'vychova', title: 'Tvoji tvorové z Hnízda', alt: '',
            art: () => `<ul class="nv-steps nv-note">${[
                ...Object.keys(R.BODY_FROM_NEST).map(t => [t === 'V' ? `<span class="nv-lamps nv-lamps-two">${lamp('stat-vydrz')}${lamp('stat-utok')}</span>` : lamp(t === 'a' ? 'stat-utok' : 'stat-vydrz'), Texty.bodyName(t), Texty.bodyText(t)]),
                [lamp('sym-spravne'), 'Schopnost', 'Něco navíc, když tvora zahraješ po správné odpovědi. Co která umí, je na další stránce.']
            ].map(([art, name, text]) => icon(art, `<b>${esc(name)}.</b> ${esc(text)}`)).join('')}</ul>`,
            lines: ['Jídlo posiluje útok, nebo výdrž. Maso, ryby a hmyz posilují útok, rostliny, semínka a sušenky výdrž.', 'Když tvor aspoň dvě třetiny dnů jí na jednu stranu, posílí se jen ta, jinak obojí. Hraní učí schopnost, každá hračka jednu.', 'Posílení má tvor, až dospívá, schopnost až v dospělosti.']
        },
        {
            id: 'schopnosti', title: 'Schopnosti z hraní', alt: '',
            art: () => `<ul class="nv-steps nv-note">${Object.keys(R.SKILLS).map(sk => { const x = Texty.skillDone(sk, MINE, false); return icon(Symboly.one(Symboly.LEARNED[sk]), `<b>${esc(x.name)}.</b> ${esc(`${Karta.cap(x.text)}.`)}`); }).join('')}</ul>`,
            lines: ['Schopnost se projeví, jen když tvora zahraješ v tahu, kdy správně odpovíš.', 'Lov a Uspávání: když má nejvyšší útok víc tvorů, najdou toho s nižší výdrží.']
        },
        {
            id: 'hrdina', title: 'Tvůj hrdina', alt: '',
            art: (info) => `<div class="nv-hrdina-in"><div>${Hrdina.portraitHtml({ hp: R.HERO_HP, ...info.hero })}<b>${esc((info.hero && info.hero.name) || 'Mudrlant')}</b></div>${Hrdina.infoHtml(info.hero || {})}</div>`,
            lines: ['Hrdinou může být každý tvor, který se ti v Hnízdě vylíhl. Vybereš ho před hrou.', 'Parťáka v Hnízdě tím nezměníš.', 'Bez tvora za tebe hraje Mudrlant.']
        },
        {
            id: 'symboly', title: 'Symboly na kartách', alt: '', scroll: true,
            art: () => `<ul class="nv-icons" tabindex="0" aria-label="Symboly na kartách">${Symboly.SYMBOLS.map(s => icon(Symboly.one(s.mark), `<b>${s.name}.</b> ${s.text}`)).join('')}</ul>`,
            lines: ['Velký symbol říká, co karta umí. Malé znaky dole u něj říkají kolik, čím nebo na koho.']
        },
        {
            id: 'ikony', title: 'Ostatní ikony', alt: '', scroll: true,
            art: () => `<ul class="nv-icons" tabindex="0" aria-label="Ostatní ikony">${ICONS().join('')}</ul>`,
            lines: []
        }
    ];
    const KIND_TEXT = {
        pomucka: 'Zapůsobí hned, když ji zahraješ, a pak zmizí.',
        prostredi: 'Leží uprostřed a platí pro obě strany, dokud někdo nezahraje jiné.',
        lest: 'Soupeř nevidí, která to je. V jeho tahu se jednou sama spustí.',
        vejce: `Leží na poli a neútočí. Nejpozději za ${R.EGG_WAIT} tahy se z něj vylíhne náhodný tvor. Soupeř ho může předtím rozbít útokem.`
    };
    // Slovníček: ostatní ikony, které hráč ve hře potká, a jedna věta. Symboly schopností jsou na vlastní stránce
    const ICONS = () => [
        icon('<i data-lucide="lightbulb"></i>', '<b>Rada.</b> U otázky ti poradí tvůj hrdina, ale někdy se splete. Číslo říká, kolik rad ti ve hře zbývá.'),
        icon(lamp('lucerna-sviti'), '<b>Lucerna.</b> Platíš jí za karty.'),
        icon(lamp('lucerna-zhasnuta', 'nv-dim'), '<b>Zhasnutá lucerna.</b> Tu už máš v tomhle tahu utracenou.'),
        icon(lamp('lucerna-zlata'), '<b>Zlatá lucerna.</b> Je navíc, za správnou odpověď nebo za Čtyřlístek.'),
        icon(lamp('ctyrlistek'), '<b>Čtyřlístek.</b> Dostane ho, kdo hraje jako druhý. Jednou za hru dá 1 lucernu navíc.'),
        icon(lamp('stat-utok'), '<b>Útok.</b> Tolik výdrže tvor ubere, když bojuje.'),
        icon(lamp('stat-vydrz'), '<b>Výdrž.</b> S výdrží 0 je tvor poražený. Hrdina s výdrží 0 prohrává.'),
        icon('<span class="nv-tones"><b class="nv-up">4</b><b class="nv-down">2</b></span>', '<b>Barva čísla.</b> Zelené číslo je vyšší než obvykle, červené je nižší.'),
        icon('<span class="nv-glow"></span>', '<b>Zelený okraj.</b> Kartu můžeš hned zahrát, tvor může hned zaútočit.'),
        icon(lamp('stav-spanek'), '<b>Měsíc.</b> Tenhle tvor teď nesmí zaútočit.'),
        icon(Symboly.one('!stit'), '<b>Škrtnutý štít.</b> Tvor je odkrytý, protože zaútočil na hrdinu. Do svého dalšího tahu se nebrání.'),
        icon(lamp('stav-lest'), '<b>Nastražená Lest.</b> Spustí se sama v tahu toho, kdo proti ní hraje.'),
        icon(Karta.typeMark('vitaminy'), '<b>Kniha.</b> Znak Pomůcky. Vedle textu znamená bonus za správnou odpověď na otázku.'),
        icon(Karta.typeMark('louka'), '<b>Strom.</b> Znak Prostředí.'),
        icon(Karta.typeMark('ostruzini'), '<b>Maska.</b> Znak Lsti.'),
        icon(Karta.typeMark('vejce-vzacne'), '<b>Vejce.</b> Neútočí. Cedulka na kartě říká, kdy se z něj nejpozději vylíhne tvor. Popraskané se vylíhne hned v příštím tahu toho, kdo ho zahrál.'),
        icon(`<span class="nv-gems">${['bezna', 'vzacna', 'supervzacna', 'legendarni'].map(x => lamp(`drahokam-${x}`)).join('')}</span>`, '<b>Drahokam.</b> Vzácnost druhu: běžný, vzácný, super vzácný a legendární. Na boj nemá vliv.')
    ];

    // --- Okno ---
    // info = { hero (hrdina hráče), foe (soupeř na obrázku), clock() = běží teď čas na otázku,
    //   last = { act, text } tlačítko na konci, close = vedle něj ještě Zavřít }
    const linesHtml = (page) => (page.lines.length ? `<div class="nv-lines">${page.lines.map(line => `<p>${esc(line)}</p>`).join('')}</div>` : '');
    const pageHtml = (i, info) => {
        const page = PAGES[i];
        const end = i === PAGES.length - 1;
        const go = info.last || { act: 'close', text: 'Zavřít' };
        return `<header class="nv-head"><div><p>Jak se hraje, ${i + 1} z ${PAGES.length}</p><h2 tabindex="-1" data-nv-title>${esc(page.title)}</h2></div><button type="button" class="nv-x" data-duel-act="close" aria-label="Zavřít návod"><i data-lucide="x"></i></button></header>
            ${info.clock && info.clock() ? '<p class="nv-clock"><i data-lucide="timer"></i>Čas na otázku běží dál, i když čteš návod.</p>' : ''}
            <div class="nv-stage nv-${page.id}"${page.alt ? ` role="img" aria-label="${esc(page.alt)}"` : ''}${page.scroll ? ' data-scroll="1"' : ''}>${page.art(info)}<svg class="nv-lines-art" aria-hidden="true"></svg></div>
            ${linesHtml(page)}
            <nav class="nv-dots" aria-label="Stránky návodu">${PAGES.map((p, k) => `<button type="button" data-duel-act="navod" data-page="${k}" aria-label="${k + 1}. ${esc(p.title)}"${k === i ? ' aria-current="page"' : ''}></button>`).join('')}</nav>
            <div class="nv-foot">${i ? `<button type="button" class="dv-go dv-go-light" data-duel-act="navod" data-page="${i - 1}">Zpět</button>` : ''}${end ? `${info.close ? '<button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button>' : ''}<button type="button" class="dv-go" data-duel-act="${go.act}">${esc(go.text)}</button>` : `<button type="button" class="dv-go" data-duel-act="navod" data-page="${i + 1}">Další</button>`}</div>`;
    };
    const boxHtml = (info, i = 0) => `<div class="du-veil" data-duel-act="close"></div><div class="du-box nv" role="dialog" aria-modal="true" aria-label="Jak se hraje" data-navod="${i}">${pageHtml(i, info)}</div>`;

    // Jednorázové okno pro toho, kdo hrál před odkrytím (85.44). Kdy se ukáže, řídí duel-ui.js
    const newRulesHtml = () => {
        const { loss, atk } = R.ODKRYTI;
        const rows = [
            [Symboly.one('!stit'), 'Kdo zaútočí na hrdinu, do svého dalšího tahu se nebrání, pokud má druhá strana na poli tvora.'],
            [lamp('stat-vydrz'), `Za každého tvého poraženého tvora ztratí tvůj hrdina ${Texty.vydrze(loss)}, u soupeře to platí stejně.`],
            [lamp('lucerna-zlata'), `Po správné odpovědi mají tvoji tvorové na poli do konce tahu útok o ${atk} vyšší.`]
        ];
        return `<div class="du-veil" data-duel-act="close"></div><div class="du-box du-box-small" role="dialog" aria-modal="true" aria-label="Nová pravidla duelu" data-duel-pravidla>
            <h2>Nová pravidla duelu</h2><ul class="nv-icons nv-nove">${rows.map(([art, text]) => icon(art, esc(text))).join('')}</ul>
            <button type="button" class="dv-go" data-duel-act="close">Rozumím</button></div>`;
    };

    // --- Šipky ---
    // Bod na okraji obdélníku ve směru k bodu (tx, ty), gap = mezera od okraje
    const edge = (r, tx, ty, gap) => {
        const dx = tx - r.x;
        const dy = ty - r.y;
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(Math.abs(dx) > 0.01 ? (r.w / 2) / Math.abs(dx) : Infinity, Math.abs(dy) > 0.01 ? (r.h / 2) / Math.abs(dy) : Infinity, 1);
        return [r.x + dx * k + (dx / d) * gap, r.y + dy * k + (dy / d) * gap];
    };
    // Mírně prohnutá čára z a do b a hrot na konci
    const arrowPath = ([ax, ay], [bx, by], bend = 0.14, head = 7) => {
        const [dx, dy] = [bx - ax, by - ay];
        const [cx, cy] = [(ax + bx) / 2 - dy * bend, (ay + by) / 2 + dx * bend];
        const angle = Math.atan2(by - cy, bx - cx);
        const wing = (turn) => `${(bx - Math.cos(angle + turn) * head).toFixed(1)} ${(by - Math.sin(angle + turn) * head).toFixed(1)}`;
        return { line: `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`, head: `M${wing(0.55)}L${bx.toFixed(1)} ${by.toFixed(1)}L${wing(-0.55)}` };
    };
    const drawArrows = (stage) => {
        const svg = stage.querySelector('.nv-lines-art');
        if (!svg) return 0;
        const base = stage.getBoundingClientRect();
        const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top, w: r.width, h: r.height }; };
        const at = (name) => { const el = stage.querySelector(`[data-nv="${name}"]`); return el && rectOf(el); };
        svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
        svg.replaceChildren();
        const add = (d, cls) => { const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d); path.setAttribute('class', cls); path.setAttribute('pathLength', '1'); svg.appendChild(path); };
        let n = 0;
        stage.querySelectorAll('[data-nv-to]').forEach(el => {
            const to = at(el.dataset.nvTo);
            const shot = el.classList.contains('nv-shot');
            const from = shot ? at(el.dataset.nvFrom) : rectOf(el);
            if (!to || !from) return;
            const a = edge(from, to.x, to.y, shot ? 6 : 2);
            const b = edge(to, from.x, from.y, shot ? 8 : 3);
            const p = arrowPath(a, b, shot ? 0 : (b[0] - a[0]) * (b[1] - a[1]) > 0 ? -0.14 : 0.14, shot ? 15 : 7);
            for (const cls of shot ? ['nv-ink', 'nv-fire'] : ['nv-thin']) { add(p.line, cls); add(p.head, `${cls} nv-tip`); }
            n += 1;
        });
        return n;
    };

    // --- Ovládání ---
    // ctx: { renderIcons, reduced() }
    const create = (ctx) => {
        let box = null;
        let info = {};
        let at = 0;
        const size = () => {
            const stage = box && box.querySelector('.nv-stage');
            if (!stage) return;
            stage.style.setProperty('--nv-w', `${stage.clientWidth}px`);
            stage.style.setProperty('--nv-h', `${stage.clientHeight}px`);
            drawArrows(stage);
        };
        const show = (i, dir = 0) => {
            if (!box) return;
            at = Math.max(0, Math.min(PAGES.length - 1, i));
            box.dataset.navod = String(at);
            box.innerHTML = Karta.glueHtml(pageHtml(at, info));
            ctx.renderIcons(box);
            size();
            const calm = ctx.reduced();
            box.classList.toggle('nv-calm', calm);
            if (dir && !calm && box.animate) box.querySelectorAll('.nv-stage, .nv-lines, .nv-head > div').forEach(el => el.animate([{ transform: `translateX(${dir * 26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }));
            const title = box.querySelector('[data-nv-title]');
            if (title) title.focus({ preventScroll: true });
        };
        const isOpen = () => Boolean(box && box.isConnected);
        const go = (i) => { if (isOpen() && i !== at) show(i, i > at ? 1 : -1); };
        // Tažení do strany listuje (svislý posun patří slovníčku)
        const swipe = (el) => {
            let from = null;
            el.addEventListener('pointerdown', (event) => { from = [event.clientX, event.clientY]; });
            el.addEventListener('pointerup', (event) => {
                if (!from) return;
                const [dx, dy] = [event.clientX - from[0], event.clientY - from[1]];
                from = null;
                if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.6) go(at + (dx < 0 ? 1 : -1));
            });
            el.addEventListener('pointercancel', () => { from = null; });
        };
        // host = prvek, do kterého ovladač vložil boxHtml(info)
        const mount = (host, next) => {
            box = host.querySelector('[data-navod]');
            info = next;
            if (!box) return;
            Alba.prepare(CARDS, { first: true });
            show(Number(box.dataset.navod) || 0);
            swipe(box);
        };
        const key = (event) => {
            if (!isOpen() || !['ArrowRight', 'ArrowLeft'].includes(event.key)) return false;
            event.preventDefault();
            const next = at + (event.key === 'ArrowRight' ? 1 : -1);
            if (next >= 0 && next < PAGES.length) go(next);
            return true;
        };
        return { mount, go, key, isOpen, relayout: () => { if (isOpen()) size(); }, page: () => at };
    };

    return { PAGES, CARDS, ICONS, KIND_TEXT, newRulesHtml, boxHtml, pageHtml, edge, arrowPath, create };
});
