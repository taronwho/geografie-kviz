// Hnízdo: přání nových tvorů pro Mudrlanta, čistá logika (docs/sovicka/119-prani-tvoru.md). Hráč píše vlastními slovy, kontrola podle dat
// Biologie (data/biologie.json) pozná savce, rostliny a houby (z vejce se nelíhnou, kromě ptakořitných) a napoví
// skutečná zvířata. Přát si jde i tvora, který už ve hře je. Neznámé jméno (bájný tvor, méně známý druh) projde, poslední slovo má správce. Bez DOMu a bez sítě.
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
    const STATUS = { open: 'Čeká', plan: 'Chystá se', done: 'Splněno', no: 'Nejde' };
    const ANIMALS = ['ptaci', 'savci', 'plazi', 'plemena', 'hmyz', 'ryby', 'bezobratli', 'pravek'];
    const PLANTS = ['rostliny', 'houby'];
    // Savci, které hráč napíše běžným slovem nebo v datech nejsou
    const MAMMALS = ('bobr clovek delfin fretka gepard gorila hroch jezek jezevcik jezevec kocka kocour kote klokan koala kobyla kone kosatka koza krava kralik krecek krtek krysa kun '
        + 'lama lenochod lev levhart liska los mamut medved morce mroz mys netopyr nosorozec opice osel ovce panda pantera pes pejsek potkan prase puma rys slon srna stene surikata sob '
        + 'simpanz tele tygr tulen vlk velbloud velryba veverka vydra zajic zebra zirafa zubr').split(' ');
    const fold = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const clean = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX);
    const starts = (name, query) => name === query || name.startsWith(`${query} `);
    // Do tří se počítají všechna přání kromě těch, která nejdou
    const active = (items) => (items || []).filter(w => w.status !== 'no');
    // Bájní tvorové, kteří v bájích vejce snášejí nebo k němu mají tělem blízko (ptáci, plazi, vodní obludy); plivníka, raroha a šotka si
    // podle českých pověstí lidé vyseděli z vejce. Jednorožec, pegas a yetti jsou tu navíc: bájný tvor projde každý (hlášení uživatele 25. 12. 2026)
    const MYTHS = ['Alkonost', 'Amfisbéna', 'Bazilišek', 'Čínský drak', 'Drak', 'Dvouhlavý orel', 'Fénix', 'Garuda', 'Gryf', 'Harpyje', 'Hromový pták', 'Hydra', 'Jednorožec', 'Kokatrice', 'Kraken', 'Ledový drak',
        'Leviatan', 'Lochnesská příšera', 'Mořský had', 'Obří pavouk', 'Ohnivý drak', 'Ohnivý mlok', 'Opeřený had', 'Pegas', 'Plivník', 'Pták Noh', 'Pták Ohnivák', 'Raroh', 'Saň', 'Simurg', 'Šotek', 'Třínohá vrána',
        'Vodní drak', 'Wyverna', 'Yetti', 'Zmok'].map(name => ({ name, key: fold(name), kind: 'vejce', known: true }));
    // Běžná jména, která v datech Biologie nejsou nebo jsou jen pod odborným názvem
    const COMMON = ['Dinosaurus', 'Dodo', 'Hvězdice mořská', 'Ježek mořský', 'Kapr koi', 'Koník mořský', 'Kohout', 'Krevetka', 'Kuře', 'Langusta', 'Medúza', 'Mnohonožka', 'Mořská hvězdice', 'Mořská sasanka', 'Mořský ježek',
        'Mořský koník', 'Mosasaurus', 'Pakobylka', 'Pterodaktyl', 'Slepice', 'Šnek', 'T-rex', 'Tarantule', 'Zebřička'].map(name => ({ name, key: fold(name), kind: 'vejce', known: true }));
    // Seznam z dat Biologie: { name, key, kind: vejce | savec | rostlina, known }
    const animals = (items) => (items || []).filter(item => item && item.n && (ANIMALS.includes(item.c) || PLANTS.includes(item.c))).map(item => {
        const f = item.f || {};
        const mammal = (item.c === 'savci' || item.c === 'plemena' || f.cls === 'savci') && !/ptakořit/.test(f.ord || '');
        return { name: item.n, key: fold(item.n), kind: PLANTS.includes(item.c) ? 'rostlina' : mammal ? 'savec' : 'vejce', known: Boolean(item.k) };
    });
    // Proč přání nejde ('' = jde). list = animals(), have = jména tvorů ve hře (ti z vejce jsou vždy), mine = přání hráče
    const problem = (raw, { list = [], have = [], mine = [] } = {}) => {
        const text = clean(raw);
        const key = fold(text);
        if (key.length < 2) return 'Napiš jméno tvora.';
        if (/[<>{}@/\\:;|=[\]]/.test(text)) return 'Napiš jen jméno tvora.';
        if (Slova && Slova.bad(text)) return Slova.MESSAGE;
        if (active(mine).some(w => fold(w.text) === key)) return 'Tohle přání už tu máš.';
        const hits = list.filter(a => a.kind !== 'rostlina' && starts(a.key, key));
        const lays = hits.some(a => a.kind === 'vejce');
        const own = have.find(name => starts(fold(name), key));
        // Ježek mořský a podobná jména, která jen znějí jako savec
        if (own || COMMON.some(a => a.key === key)) return '';
        if (!lays && (hits.length || MAMMALS.includes(key.split(' ')[0]) || list.some(a => a.kind === 'savec' && starts(key, a.key)))) return 'Savci se z vejce nelíhnou. Zkus ptáka, plaza, dinosaura, rybu nebo hmyz.';
        if (!hits.length && list.some(a => a.kind === 'rostlina' && a.key === key)) return 'Tohle není zvíře. Zkus tvora, který se líhne z vejce.';
        return '';
    };
    // Je tvor už ve hře (správce ho může rovnou darovat)
    const known = (text, have) => (have || []).some(name => starts(fold(name), fold(text)));
    // Nápověda při psaní: skutečná zvířata i bájní tvorové, známí napřed, jen ti, kteří projdou
    const suggest = (raw, ctx = {}) => {
        const key = fold(clean(raw));
        if (key.length < 2) return [];
        const seen = new Set();
        return [...COMMON, ...MYTHS, ...(ctx.list || [])].filter(a => a.kind === 'vejce' && a.key !== key && a.name.length <= TEXT_MAX && (a.key.startsWith(key) || a.key.includes(` ${key}`)))
            .sort((a, b) => Number(b.key.startsWith(key)) - Number(a.key.startsWith(key)) || Number(b.known) - Number(a.known) || a.name.localeCompare(b.name, 'cs'))
            .filter(a => !seen.has(a.key) && seen.add(a.key)).slice(0, 12).filter(a => !problem(a.name, ctx)).slice(0, SUGGEST).map(a => a.name);
    };
    return { active, animals, clean, COMMON, fold, known, MAX, MYTHS, problem, STATUS, suggest, TEXT_MAX };
});
