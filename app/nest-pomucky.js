// Hnízdo: ochrana série a pomůcky v dárku od Mudrlanta (schéma 105, docs/sovicka/34b-mudrlant.md), část logiky nest.js. V balíčku od
// Mudrlanta mají klíč u ({ druh: počet }) a verzi obsahu 4; samotná pomůcka je balíček jen s ní (jako samotný balíček karet). Do Hnízda
// nic nepřidávají: připíše je server při přijetí (nest_gift_claim) do zásoby pomůcek a do odměn účtu, aplikace si pak obojí znovu načte.
// Stropy jsou stejné jako ve hře (conquest.js ITEMS, rewards.js MAX_FREEZES, player_item_cap na serveru). Co se nevejde, čeká ve schránce
// (full a stuck u řádku schránky, left ve výsledku přijetí). Názvy a obrázky hlídá proti conquest.js tests/nest-pomucky.test.js.
// Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest-mudrlant.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPomucky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Skupiny ve výběru (kde se pomůcka používá)
    const POMUCKA_GROUPS = { serie: 'Série', dobyvani: 'Dobývání', retezovka: 'Řetězovka', boss: 'Boss týdne' };
    // max = kolik jich hráč může mít naráz, what = co dělá (jedna krátká věta do skládačky a k rozbalení)
    const POMUCKY = {
        serie: { name: 'Ochrana série', max: 2, art: 'ochrana-serie', group: 'serie', what: 'Zachrání sérii, když jeden den vynecháš.' },
        extra_move: { name: 'Tah navíc', max: 1, art: 'tah-navic', group: 'dobyvani', what: 'O 1 tah víc v jednom kole Dobývání.' },
        fifty: { name: '50/50', max: 2, art: 'pul-na-pul', group: 'dobyvani', what: 'V Dobývání odebere dvě špatné odpovědi.' },
        revive: { name: 'Ankh vzkříšení', max: 3, art: 'vzkriseni', group: 'dobyvani', what: 'Vrátí tě do Dobývání, když přijdeš o všechno.' },
        chain_rescue: { name: 'Záchrana navíc', max: 1, art: 'zachrana-navic', group: 'retezovka', what: 'Zachrání Řetězovku dne ještě jednou.' },
        double_hit: { name: 'Dvojitý úder', max: 2, art: 'boss-dvojity-uder', group: 'boss', what: 'Správná odpověď ubere bossovi dvojnásobek.' },
        freeze: { name: 'Zmrazení času', max: 2, art: 'boss-zmrazeni', group: 'boss', what: 'V souboji s bossem zastaví čas na 10 sekund.' },
        heart: { name: 'Srdce navíc', max: 1, art: 'boss-srdce', group: 'boss', what: 'Do souboje s bossem čtyři srdce místo tří.' },
        free_hint: { name: 'Nápověda zdarma', max: 2, art: 'boss-napoveda', group: 'boss', what: 'V souboji s bossem odemkne nápovědu zdarma.' },
        attempt: { name: 'Další pokus', max: 1, art: 'boss-pokus', group: 'boss', what: 'Čtvrtý pokus na Bosse týdne.' }
    };
    const POMUCKA_IDS = Object.keys(POMUCKY);
    const isPomucka = (id) => Object.prototype.hasOwnProperty.call(POMUCKY, id);
    const pomuckaArt = (id) => `icons/topics/${POMUCKY[id].art}.webp`;
    const pomuckaGroup = (id) => POMUCKA_GROUPS[POMUCKY[id].group];
    // Obsah u: { druh: počet 1 až strop } v pevném pořadí; neznámý druh či počet = null (balíček nejde přečíst a dárek počká ve schránce)
    const cleanPomucky = (raw) => {
        if (raw === undefined) return {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        if (Object.entries(raw).some(([id, n]) => !isPomucka(id) || !Number.isInteger(n) || n < 1 || n > POMUCKY[id].max)) return null;
        return Object.fromEntries(POMUCKA_IDS.filter(id => raw[id]).map(id => [id, raw[id]]));
    };
    const czech = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    // Části věty o obsahu balíčku: ['1 ochrana série', '3 pomůcky']
    const pomuckyParts = (u) => {
        const serie = (u && u.serie) || 0;
        const rest = Object.entries(u || {}).reduce((sum, [id, n]) => sum + (id === 'serie' ? 0 : n), 0);
        return [serie ? czech(serie, 'ochrana série', 'ochrany série', 'ochran série') : '', rest ? czech(rest, 'pomůcka', 'pomůcky', 'pomůcek') : ''].filter(Boolean);
    };
    // Přidat jednu pomůcku do u: { u, error }
    const pomuckaAdd = (u, id) => {
        if (!isPomucka(id)) return { u: { ...u }, error: '' };
        const { name, max } = POMUCKY[id];
        const have = (u && u[id]) || 0;
        if (have >= max) return { u: { ...u }, error: `${name}: víc než ${max} hráč mít nemůže.` };
        return { u: cleanPomucky({ ...u, [id]: have + 1 }), error: '' };
    };
    // Dárek čeká, protože se z něj teď nevejde nic (full = co se nevejde): věta místo tlačítka Přijmout
    const pomuckyWait = (full) => {
        const ids = Object.keys(full || {}).filter(isPomucka);
        const serie = ids.includes('serie');
        if (!ids.length) return '';
        const { name, max } = POMUCKY[ids[0]];
        if (ids.length === 1 && max === 1) return `${name}: jednu takovou pomůcku už máš a víc mít nejde. Dárek počká, až ji použiješ.`;
        const what = ids.length === 1 ? `${name}: máš plný počet (${max}).` : serie ? 'Pomůcky i ochrany série máš plné.' : 'Pomůcky máš plné.';
        return `${what} Dárek počká, až ${serie ? 'se nějaká použije' : 'nějakou použiješ'}.`;
    };
    // Zbytek dřív rozbaleného dárku (rest u řádku schránky): o obsahu hráč ví z rozbalení, proto má jméno a obrázek pomůcky. art = první
    // pomůcka, title, what = co dělá, text = proč čeká (stuck), nebo že už se vejde
    const pomuckyRest = (u, stuck) => {
        const ids = POMUCKA_IDS.filter(id => u && u[id] > 0);
        if (!ids.length) return null;
        const n = ids.reduce((sum, id) => sum + u[id], 0);
        const one = ids.length === 1 ? POMUCKY[ids[0]] : null;
        const serie = ids.includes('serie');
        const wait = one && one.max === 1 ? 'Jednu takovou pomůcku už máš a víc mít nejde. Tahle počká, až tu svou použiješ.'
            : `${one && serie ? `Ochrany série máš ${one.max} a víc mít nejde.` : one ? `Těchto pomůcek máš plný počet (${one.max}).` : 'Takových pomůcek máš plný počet.'} ${n === 1 ? 'Tahle počká' : 'Tyhle počkají'}, až ${serie ? 'se nějaká použije' : 'nějakou použiješ'}.`;
        return {
            art: ids[0], title: one ? `${one.name}${n > 1 ? ` ${n}×` : ''}` : czech(n, 'pomůcka', 'pomůcky', 'pomůcek'), what: one ? one.what : '',
            text: stuck ? wait : `Předtím se ${n === 1 ? 'nevešla' : 'nevešly'}, teď už na ${n === 1 ? 'ni' : 'ně'} místo máš.`
        };
    };
    // Co se z rozbaleného dárku nevešlo a zůstalo ve schránce (left z přijetí): věta k obsahu
    const pomuckyLeft = (u) => {
        const ids = Object.keys(u || {}).filter(isPomucka);
        if (!ids.length) return '';
        const n = ids.reduce((sum, id) => sum + u[id], 0);
        const what = ids.length === 1 ? `${POMUCKY[ids[0]].name}${n > 1 ? ` ${n}×` : ''} se nevejde` : `${czech(n, 'pomůcka', 'pomůcky', 'pomůcek')} se ${n <= 4 ? 'nevejdou' : 'nevejde'}`;
        return `${what}, máš plný počet. ${ids.length > 1 && n <= 4 ? 'Počkají' : 'Počká'} na tebe v Dárcích.`;
    };
    // Kde přijaté pomůcky jsou (věta pod obsahem): ['ochrana série už hlídá tvoji sérii', 'pomůcky jsou připravené do hry']
    const pomuckyWhere = (u) => {
        const serie = (u && u.serie) || 0;
        const rest = Object.entries(u || {}).reduce((sum, [id, n]) => sum + (id === 'serie' ? 0 : n), 0);
        return [serie ? `${serie === 1 ? 'ochrana série už hlídá' : 'ochrany série už hlídají'} tvoji sérii` : '', rest ? `${rest === 1 ? 'pomůcka je připravená' : 'pomůcky jsou připravené'} do hry` : ''].filter(Boolean);
    };
    return { POMUCKA_GROUPS, POMUCKA_IDS, POMUCKY, cleanPomucky, isPomucka, pomuckaAdd, pomuckaArt, pomuckaGroup, pomuckyLeft, pomuckyParts, pomuckyRest, pomuckyWait, pomuckyWhere };
});
