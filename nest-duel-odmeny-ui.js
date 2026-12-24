// Hnízdo: odměny za Karetní duel (docs/sovicka/114-odmeny-za-duel.md), část ovladače nest-ui.js. Zapíše odměnu za dohranou hru
// (Nest.duelReward) a řekne duelu, co přišlo: peříčka, věci s obrázky a milníky s nadpisem, větou a velkým obrázkem. Okno výsledku i
// odhalení milníku kreslí duel-hnizdo-ui.js. Milník, který přišel až sloučením dvou zařízení, ohlásí krátká zpráva v Hnízdě (news).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDuelOdmenyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Za co milník je, stejná slova v odhalení i ve zprávě v Hnízdě
    const FOR = { posilovac: 'Za 3 výhry v duelu za týden', balicek: 'Za 7 výher v duelu za týden', vejce: 'Za 20 výher v duelu za měsíc', velky: 'Za 75 výher v duelu za čtvrtletí' };
    // ctx: { deps, eggImg, img, isHome, load, Nest, now, Pack, packNews(state, klíč), render(), save, superNews(state, vejce), today(), idle() = nic neběží, view() }
    const create = (ctx) => {
        const { eggImg, img, isHome, load, Nest, now, Pack, packNews, render, save, superNews, today, idle, view } = ctx;
        const BIG = 'h-32 w-32';
        const EGG = 'h-52 w-52 -my-4'; // vejce má v obrázku kolem sebe hodně místa
        const itemPic = (id) => img(Nest.itemArt(id), `${BIG} object-contain`);
        // Milník pro odhalení v duelu: { id, title, text, art }. Obrázek neprozradí víc než vejce nebo obal, které hráč uvidí i v Hnízdě
        const goalView = (state, e) => {
            if (e.goal === 'posilovac') return { id: e.goal, title: Nest.ITEMS[e.item].name, text: `${FOR.posilovac}. Posilovač čeká v zásobě v Hnízdě.`, art: itemPic(e.item) };
            if (e.pack) {
                const pack = packNews(state, e.pack);
                return { id: e.goal, title: pack.title, text: `${pack.from}. ${pack.egg ? 'Otevřeš ho v Hnízdě a vybereš si z něj jednoho tvora.' : 'Otevřeš ho v Hnízdě a karty přibudou do Sbírky. Vejce z něj není.'}`, art: Pack ? Pack.packIcon(Nest.packLook(e.pack), 'h-40 w-[7.15rem]') : '' };
            }
            if (e.waits) return { id: e.goal, waits: true, title: 'Vzácné vejce', text: `${FOR.vejce}. Sklad je plný, vejce počká, až v něm bude místo.`, art: img('icons/hnizdo/vejce-perite.webp', `${EGG} object-contain`) };
            const c = state.c[e.egg.id];
            const eg = Nest.eggLook(c);
            // Super vzácné vejce ohlásí stejná věta jako jinde (kde leží a nápověda k němu), nadpis řekne vzácnost
            const text = Nest.isSuperEgg(eg) ? superNews(state, e.egg).text : `${Nest.eggName(c)} čeká ve skladu v Hnízdě.`;
            return { id: e.goal, title: Nest.eggTierName(c), text: `${FOR.vejce}. ${text}`, art: eggImg(eg, EGG) };
        };
        // Odměna za dohraný duel. due = { id, level, result, at }, past = den hry, když neskončila dnes.
        // Vrací { none: true, later } bez Hnízda, jinak { f, items: [{ id, name, art, n }], goals: [milníky] }
        const reward = (due, past = '') => {
            const loaded = load();
            // (kdo vejce od Mudrlanta odložil, najde ho u Režimů na záložce Hrát)
            if (!Nest.started(loaded)) return { none: true, later: ctx.offerChip() };
            const r = Nest.duelReward(loaded, due, { today: today(), ...(past ? { day: past } : {}), now: now() });
            if (r.state !== loaded) save(r.state);
            const got = r.got || { f: 0, i: {} };
            const goals = r.events.map(e => goalView(r.state, e));
            if (isHome(view()) && idle()) render();
            return { f: got.f, items: Object.entries(got.i).map(([id, n]) => ({ id, n, name: Nest.ITEMS[id].name, art: Nest.itemArt(id) })), goals };
        };
        const newsText = (state, e) => {
            if (e.goal === 'posilovac') return `${FOR.posilovac} máš v zásobě posilovač: ${Nest.ITEMS[e.item].name}.`;
            if (e.pack) return `${FOR[e.goal]} máš ${Nest.packView(state, e.pack).title}.`;
            if (e.waits) return Nest.duelWaitText;
            return e.late ? Nest.duelEggText : `${FOR.vejce} máš nové vejce.`;
        };
        const news = (state, events) => events.filter(e => e.kind === 'duel-goal' && (!e.egg || state.c[e.egg.id])).map(e => newsText(state, e));
        return { reward, news };
    };
    return { FOR, create };
});
