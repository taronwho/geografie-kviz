// Hnízdo: přání nových tvorů pro Mudrlanta, čistá logika (docs/sovicka/119-prani-tvoru.md). Hráč píše vlastními slovy, kontrola podle dat
// Biologie (data/biologie.json) pozná savce, rostliny a houby (z vejce se nelíhnou, kromě ptakořitných) a tvora, který už v Hnízdě je,
// a napoví skutečná zvířata. Neznámé jméno (bájný tvor, méně známý druh) projde, poslední slovo má správce. Bez DOMu a bez sítě.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./slova.js') : root.MudrlantSlova);
    if (node) module.exports = api;
    else root.MudrlantNestPrani = api;
})(typeof self !== 'undefined' ? self : this, (Slova) => {
    'use strict';
    const MAX = 3;
    const TEXT_MAX = 40;
    const SUGGEST = 4;
    const STATUS = { open: 'Čeká', plan: 'Chystá se', done: 'Už je ve hře', no: 'Do Hnízda nejde' };
    const ANIMALS = ['ptaci', 'savci', 'plazi', 'plemena', 'hmyz', 'ryby', 'bezobratli', 'pravek'];
    const PLANTS = ['rostliny', 'houby'];
    // Savci, které hráč napíše běžným slovem nebo v datech nejsou (i bájní s tělem savce)
    const MAMMALS = ('bobr clovek delfin fretka gepard gorila hroch jednorozec jezek jezevcik jezevec kocka kocour kote klokan koala kobyla kone kosatka koza krava kralik krecek krtek krysa kun '
        + 'lama lenochod lev levhart liska los mamut medved morce mroz mys netopyr nosorozec opice osel ovce panda pantera pegas pes pejsek potkan prase puma rys slon srna stene surikata sob '
        + 'simpanz tele tygr tulen upir vlk vlkodlak velbloud velryba veverka vydra yetti yeti zajic zebra zirafa zubr').split(' ');
    const fold = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const clean = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX);
    const starts = (name, query) => name === query || name.startsWith(`${query} `);
    // Seznam z dat Biologie: { name, key, kind: vejce | savec | rostlina, known }
    const animals = (items) => (items || []).filter(item => item && item.n && (ANIMALS.includes(item.c) || PLANTS.includes(item.c))).map(item => {
        const f = item.f || {};
        const mammal = (item.c === 'savci' || item.c === 'plemena' || f.cls === 'savci') && !/ptakořit/.test(f.ord || '');
        return { name: item.n, key: fold(item.n), kind: PLANTS.includes(item.c) ? 'rostlina' : mammal ? 'savec' : 'vejce', known: Boolean(item.k) };
    });
    // Proč přání nejde ('' = jde). list = animals(), have = jména tvorů, kteří už v Hnízdě jsou, mine = přání hráče
    const problem = (raw, { list = [], have = [], mine = [] } = {}) => {
        const text = clean(raw);
        const key = fold(text);
        if (key.length < 2) return 'Napiš jméno tvora.';
        if (/[<>{}@/\\:;|=[\]]/.test(text)) return 'Napiš jen jméno tvora.';
        if (Slova && Slova.bad(text)) return Slova.MESSAGE;
        if (mine.some(w => fold(w.text) === key)) return 'Tohle přání už tu máš.';
        const hits = list.filter(a => a.kind !== 'rostlina' && starts(a.key, key));
        const lays = hits.some(a => a.kind === 'vejce');
        const own = have.find(name => starts(fold(name), key));
        // „Tučňák“ znamená tučňáka, který už tu je; celé jméno jiného druhu projde
        if (own) return `${own} už ve hře je.${fold(own) === key ? '' : ' Jiný druh napiš celým jménem.'}`;
        if (!lays && (hits.length || MAMMALS.includes(key.split(' ')[0]) || list.some(a => a.kind === 'savec' && starts(key, a.key)))) return 'Savci se z vejce nelíhnou. Zkus ptáka, plaza, dinosaura, rybu nebo brouka.';
        if (!hits.length && list.some(a => a.kind === 'rostlina' && a.key === key)) return 'Tohle není zvíře. Zkus tvora, který se líhne z vejce.';
        return '';
    };
    // Nápověda při psaní: známá zvířata napřed, jen ta, která projdou
    const suggest = (raw, ctx = {}) => {
        const key = fold(clean(raw));
        if (key.length < 2) return [];
        const seen = new Set();
        return (ctx.list || []).filter(a => a.kind === 'vejce' && a.key !== key && a.name.length <= TEXT_MAX && (a.key.startsWith(key) || a.key.includes(` ${key}`)))
            .sort((a, b) => Number(b.key.startsWith(key)) - Number(a.key.startsWith(key)) || Number(b.known) - Number(a.known) || a.name.localeCompare(b.name, 'cs'))
            .filter(a => !seen.has(a.key) && seen.add(a.key)).slice(0, 12).filter(a => !problem(a.name, ctx)).slice(0, SUGGEST).map(a => a.name);
    };
    const active = (items) => (items || []).filter(w => w.status === 'open' || w.status === 'plan');
    return { active, animals, clean, fold, MAX, problem, STATUS, suggest, TEXT_MAX };
});
