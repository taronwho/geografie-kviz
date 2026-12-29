// Dobývání, část pro conquest-ui.js (create(ctx)): obrazovky bez posouvání. Seznamy her listuje po stránkách podle volné výšky (Moje hry,
// Lobby) a na obrazovce hry nechá z kroniky pod pořadím jen celé řádky.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestStranyUI = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Nejmenší výška karty s kronikou, aby v ní byl nadpis a jeden celý řádek
    const RECENT_MIN = 52;
    // Kolik místa zabere na Mých hrách všechno kromě seznamu (záložky, pomůcky, stránkování): první odhad, ať se seznam nekreslí dvakrát
    const AROUND_LIST = 206;

    // ctx: { app, C, rowsFit(heights, room) }
    const create = (ctx) => {
        const { app, C, rowsFit } = ctx;
        const pages = {}; // { záložka: číslo stránky }
        let per = 0; // 0 = ještě se neměřilo
        let painted = null; // { hub, html, height }

        const page = (tab) => pages[tab] || 0;
        const setPage = (tab, value) => { pages[tab] = Math.max(0, Number(value) || 0); };
        const reset = () => { Object.keys(pages).forEach(tab => { pages[tab] = 0; }); };
        // Vykreslí rozcestník: build(per) vrací HTML, per = kolik dílů seznamu se vejde (změří se na místě a při změně se vykreslí
        // ještě jednou). quiet = obnovení na pozadí: stejné HTML se nepřekresluje (náhledy map jsou drahé a obrazovka by problikla).
        // Vrací, jestli se obrazovka změnila
        const paint = (build, { quiet = false } = {}) => {
            if (!per) per = C.unitsFor(app.clientHeight - AROUND_LIST);
            let html = build(per);
            const same = painted && painted.html === html && painted.hub === app.firstElementChild && painted.height === app.clientHeight;
            if (quiet && same) return false;
            app.innerHTML = html;
            const list = app.querySelector('[data-cq-list]');
            if (list) {
                const fitted = C.unitsFor(list.clientHeight);
                if (fitted !== per) { per = fitted; html = build(per); app.innerHTML = html; }
                // Velké písmo nebo hodně nízké okno: seznam si vezme místo, které potřebuje, a obrazovka se výjimečně posune
                const now = app.querySelector('[data-cq-list]');
                if (now && now.scrollHeight > now.clientHeight + 1) now.classList.add('cq-list-open');
            }
            painted = { hub: app.firstElementChild, html, height: app.clientHeight };
            return true;
        };
        // Otočení telefonu, klávesnice: jiná výška okna = jiný počet řádků
        const resized = () => Boolean(painted && painted.hub === app.firstElementChild && painted.height !== app.clientHeight && app.querySelector('[data-cq-list]'));

        // Kronika pod pořadím: řádky, které by se usekly, se schovají; když se nevejde ani jeden, schová se celá karta a místo dostane pořadí
        const fitRecent = () => {
            const panel = app.querySelector('[data-cq-panel]');
            const box = panel && panel.querySelector('[data-cq-recent]');
            if (!box) return;
            panel.classList.remove('cq-panel-bare');
            const list = box.querySelector('.cq-feed-list');
            const rows = list ? [...list.children] : [];
            rows.forEach(row => row.classList.remove('hidden'));
            const room = box.clientHeight;
            const count = list ? rowsFit(rows.map(row => row.offsetHeight), list.clientHeight) : 1;
            panel.classList.toggle('cq-panel-bare', room < RECENT_MIN || !count);
            rows.forEach((row, i) => row.classList.toggle('hidden', i >= count));
        };
        return { page, setPage, reset, paint, resized, fitRecent };
    };
    return { create, RECENT_MIN };
});
