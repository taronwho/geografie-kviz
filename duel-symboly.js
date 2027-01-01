// Karetní duel: symboly schopností na kartě (docs/sovicka/85-karetni-duel.md, oddíl 85.41). Co karta umí, je vidět bez klepnutí.
// - Velký symbol říká, co karta umí, malý znak v rohu kolik nebo komu: číslo v srdci = výdrž, číslo v drápech = útok (stejně jako
//   čísla karty), znak skupiny = na koho. Stejný symbol znamená na všech kartách totéž
// - Co ještě platí, říká duel-texty.js (partsOf): na poli zmizí účinky při zahrání, bonus za odpověď i to, co už tvor vyčerpal
// - Stejný symbol je v detailu karty u věty, kterou zastupuje, a v návodu (SYMBOLS), takže se ho hráč naučí
// API: list(karta, { foe }) → [{ key, sym, ne, bonus, c: [{ i, n }], title }], html(…) = sloupec symbolů, one(symbol) = jeden symbol,
// forRow(karta, řádek detailu, blok) = symbol k větě
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelSymboly = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Texty) => {
    'use strict';
    // Symbol → obrázek icons/duel/<soubor>.webp
    const FILES = {
        straz: 'stav-straz', skryty: 'stav-skryty', jed: 'stav-jed', stit: 'stav-stit', utok: 'stat-utok', vydrz: 'stat-vydrz', karta: 'rub', lucerna: 'lucerna-sviti', kniha: 'typ-vedeni',
        blesk: 'sym-blesk', kridlo: 'sym-kridlo', zivot: 'sym-zivot', pohar: 'sym-pohar', ostny: 'sym-ostny', zzz: 'sym-zzz', prorazi: 'sym-prorazi', terc: 'sym-terc', naplast: 'sym-naplast',
        klicek: 'sym-klicek', vlajka: 'sym-vlajka', zasah: 'sym-zasah', plamen: 'sym-plamen', koruna: 'sym-koruna', oko: 'sym-oko', kuratko: 'sym-kuratko', spravne: 'sym-spravne', znovu: 'sym-znovu',
        sova: 'skupina-sovy', ptak: 'skupina-ptaci', plaz: 'skupina-plazi', bezob: 'skupina-bezobratli', savec: 'skupina-savci', baj: 'skupina-bajni'
    };
    // Zápis: 'symbol', '!symbol' = škrtnutý, za mezerou nejvýš dva znaky do rohu: 'vydrz1' = číslo 1 v srdci, '2' = samotné číslo
    const make = (text) => {
        const [main, ...corners] = text.split(' ');
        const ne = main[0] === '!';
        return { sym: ne ? main.slice(1) : main, ne, c: corners.map(x => { const m = x.match(/^(!?)([a-z]*)(.*)$/); return { i: m[2], n: m[3], ne: Boolean(m[1]) }; }) };
    };
    const TRAITS = {
        hlidka: 'straz', skryty: 'skryty', restealth: 'skryty znovu', restealthOnce: 'skryty znovu', jed: 'jed', jedptaci: 'jed ptak', ocas: 'stit', pancir: 'stit 1', svine: 'stit 2',
        rychly: 'blesk', vypad: 'blesk !koruna', prelet: 'kridlo', feign: 'zivot', first: 'pohar stit', vejir: 'ostny utok−2', nospell: '!kniha', noface: '!koruna', dvojity: 'utok 2×', skrceni: 'zzz'
    };
    // Účinky druhů ve stejném pořadí jako EFFECTS v duel-texty.js. Lov druhu (hunt v katalogu) se bere z katalogu, proto tu je ''
    const HEAL = 'naplast 1';
    const EFFECTS = {
        sycek: [''], vyrecek: [''], kralici: ['zzz', ''], virginsky: ['prorazi'], brylaty: ['terc utok2'], americky: [HEAL], trpaslici: [''], krahujova: [''], cap: [''], varan: [''], gekon: [''], agama: ['zzz'], vazka: [''],
        palena: ['zasah 1'], kalous: ['vlajka vydrz1 sova'], kulisek: ['vlajka utok1 sova'], rousny: [HEAL], belavy: ['klicek utok1'], bradaty: ['oko', ''], vyr: ['zasah 2'], blakiston: ['pohar vydrz2'],
        kos: ['vlajka vydrz1'], spacek: ['vlajka vydrz1'], mandarinka: ['vlajka vydrz1'], kvesal: [HEAL], vrabec: ['kuratko'], plamenak: ['klicek vydrz1'], papuchalk: ['pohar karta'], kolibrik: [HEAL], husa: ['vlajka vydrz1 ptak'], labut: ['koruna vydrz1'],
        kakadu: ['vlajka utok1'], ara: ['prorazi'], sojka: ['oko', ''], strakapoud: ['prorazi'], dlask: ['prorazi'], holub: [HEAL], brhlik: ['klicek vydrz1'], postolka: [''], albatros: ['koruna zasah1'], slepice: ['kuratko'],
        pstros: ['terc utok2'], jesterka: ['klicek utok1'], zelvicka: ['lucerna 1'], raptor: ['pohar blesk'], pterodaktyl: ['zasah 1'], axolotl: ['naplast'], hydra: ['naplast'], bazilisek: ['zasah 2'], svetluska: ['lucerna 1'], garuda: ['zasah 2'], aruna: ['lucerna 1'], cikavac: ['koruna vydrz2'], jednorozec: ['naplast 2'], tarantule: ['zzz'],
        snek: ['klicek vydrz1'], rumenice: ['ostny 1'], dracek: ['plamen 1'], fenix: ['zivot'], bennu: ['zivot'], robot: ['naplast 2'], cinskydrak: ['naplast 2'], noh: ['karta znovu'], krtnik: ['koruna zasah4'], salamandra: ['plamen 1'],
        kokatrice: ['ostny zzz'], motyl: ['ostny 2'], jezura: ['ostny 1'], tinama: [HEAL], sokol: [''],
        mlok: ['ostny 1'], barvirska: ['ostny 1'], trojbarva: [''], rohatka: [''], rosnicka: [''], yatagarasu: ['vlajka utok1'],
        koi: ['vlajka vydrz1 plaz'], krevetka: ['vlajka vydrz1 bezob'], stegosaurus: ['ostny 2'], brachiosaurus: ['oko', ''], archaeopteryx: ['']
    };
    // Pomůcky, Prostředí a Lsti: [hlavní, další …], za '+' bonus za správnou odpověď
    const CARDS = {
        rybicka: ['vlajka utok2'], decka: ['vlajka vydrz3'], lekarnicka: ['koruna vydrz5', '+naplast 2'], lampicka: ['zzz'], vitaminy: ['vlajka utok1 vydrz1', '+vlajka 2×'], paprika: ['vlajka utok2', 'blesk'],
        sisky: ['zasah 2'], mapa: ['karta 2'], lupa: ['oko', 'karta 1'], encyklopedie: ['karta 1', '+karta 3'], vichrice: ['plamen 2'], 'teply-kamen': ['lucerna 1'],
        louka: ['vlajka vydrz1 bezob'], jezirko: ['vlajka utok1'], prales: ['vlajka utok1 skryty'], zidka: ['vlajka utok1 plaz'], dub: ['vlajka vydrz1 sova'], skala: ['stit 1 straz'], kra: ['vlajka utok−1'], sopka: ['plamen 1'], zrod: ['vlajka vydrz1'], svitani: ['karta 1'], cesta: ['naplast 1'],
        ostruzini: ['ostny 3'], 'mrtvy-brouk': ['zivot'], ukryt: ['stit'], 'varovne-barvy': ['ostny 2'], 'kukacci-vejce': ['kuratko'], hejno: ['kuratko 2'], ozvena: ['!kniha'], mlha: ['zzz']
    };

    // Bonus druhu za správnou odpověď: zelená fajfka a v rohu, co přinese. Výdrž navíc z výchovy má skoro každý druhý vlastní tvor, proto
    // symbol nemá (řekne ji detail). Naučená schopnost (oddíl 136) ho má: zase fajfka a v rohu, co přinese (LEARNED), u druhu, který ji umí
    // sám, jeho náhrada (SWAP). V detailu karty má řádek schopnosti symbol bez fajfky (SKILLS)
    const LEARNED = { r: 'spravne blesk', l: 'spravne zasah1', s: 'spravne zzz', p: 'spravne vlajka', b: `spravne stit${K.RULES.SKILLS.b.shield}`, c: 'spravne naplast' };
    const SKILLS = { r: 'blesk', l: 'zasah 1', s: 'zzz', p: 'vlajka vydrz1', b: `stit ${K.RULES.SKILLS.b.shield}`, c: `naplast koruna${K.RULES.SKILLS.c.heal}` };
    const SWAP = { r: 'utok1' };
    const vedeniOf = (id) => (K.SPECIES[id] && K.SPECIES[id].ab.vedeni) || null;
    const bonusOf = (id) => {
        const v = vedeniOf(id);
        if (!v) return '';
        return ['spravne', v.atk ? `utok${v.atk}` : '', v.hp ? `vydrz${v.hp}` : '', v.draw ? `karta${v.draw}` : '', v.heroHp ? `koruna${v.heroHp}` : ''].filter(Boolean).join(' ');
    };

    const onField = (card) => Number.isFinite(card.h) && (Number.isFinite(card.a) || Number.isFinite(card.eg));
    const list = (card, { foe = Boolean(card.foe) } = {}) => {
        const other = CARDS[card.id];
        const texts = Texty.partsOf(card, { foe });
        if (other) return other.map((x, i) => ({ key: x[0] === '+' ? 'bonus' : 'e0', bonus: x[0] === '+', title: x[0] === '+' ? '' : i ? '' : texts[0].text, ...make(x.replace('+', '')) }));
        if (!K.SPECIES[card.id]) return [];
        const board = onField(card);
        const out = [];
        for (const p of texts) {
            if (p.off || (board && p.w === 'play')) continue;
            const text = p.trait ? TRAITS[p.trait] : (EFFECTS[card.id] || [])[p.i];
            if (text) out.push({ key: p.trait || `e${p.i}`, title: p.text, bonus: false, ...make(text) });
        }
        // Skrytý tvor, který se umí skrýt znovu, má jen jeden keř (se šipkou)
        const again = out.some(b => b.sym === 'skryty' && b.c.length);
        const hunt = K.SPECIES[card.id].ab.hunt;
        if (hunt) out.push({ key: 'hunt', title: '', bonus: false, ...make(`terc ${hunt.join(' ')}`) });
        const bonus = board ? '' : bonusOf(card.id);
        if (bonus) out.push({ key: 'bonus', title: '', bonus: true, ...make(bonus) });
        const learned = board || !Duel.skillOf(card) ? '' : Duel.swapOf(card) ? `spravne ${SWAP[card.sk]}` : LEARNED[card.sk];
        if (learned) out.push({ key: 'umi', title: '', bonus: true, ...make(learned) });
        // Ochrana je vidět i na poli, dokud ji tvor má (sh z enginu): stejný štít jako u Pancíře, číslo říká, o kolik méně ztratí
        if (board && card.sh) out.push({ key: 'umi', title: Texty.shieldLine(card, foe), bonus: false, ...make(SKILLS.b) });
        return out.filter(b => !(again && b.key === 'skryty'));
    };

    const img = (id) => `<img src="icons/duel/${FILES[id]}.webp" alt="" draggable="false" decoding="sync">`;
    const no = '<i class="ds-ne"></i>';
    const esc = (text) => String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    // Číslo je ve vlastnosti data-n a kreslí ho CSS, aby se nepletlo do textu karty a detailu (čtečka má celou větu vedle)
    // Jeden symbol. b = z list(), nebo zápis jako v tabulkách nahoře. cls navíc (velikost podle místa)
    const one = (b, cls = '') => {
        const { sym, ne, c, title = '', bonus = false } = typeof b === 'string' ? make(b) : b;
        const corner = ({ i, n, ne: off }, k) => `<span class="ds-c ds-c${k + 1}${i ? '' : ' ds-cislo'}">${i ? img(i) : ''}${n ? `<b data-n="${n}"></b>` : ''}${off ? no : ''}</span>`;
        return `<span class="ds${bonus ? ' ds-bonus' : ''}${cls ? ` ${cls}` : ''}" data-ds="${sym}"${title ? ` title="${esc(title)}"` : ''}>${img(sym)}${ne ? no : ''}${c.map(corner).join('')}</span>`;
    };
    // Sloupec symbolů na kartě. bonus: 'on' = odpověď byla správná a bonus teď platí, 'off' = nebyla, '' = ještě se neví
    const html = (card, { foe, bonus = '', cls = '' } = {}) => {
        const all = list(card, { foe });
        return all.length ? `<span class="dk-umi${cls ? ` ${cls}` : ''}" data-n="${all.length}" aria-hidden="true">${all.map(b => one(b, b.bonus && bonus ? `ds-${bonus}` : '')).join('')}</span>` : '';
    };
    // Symbol k větě v detailu: řádek z Texty.blocks má trait (vlastnost) nebo i (pořadí účinku), bloky bonus a silny jsou jen jednou
    const forRow = (card, row, block) => {
        if (block === 'silny') return '';
        if (block === 'vychova') return row.sk ? one(SKILLS[row.sk], 'du-exp-art') : row.vy === 'o2' ? one('utok vydrz', 'du-exp-art') : '';
        // Karta se dvěma účinky v jedné větě (Paprika, Lupa) má u ní oba symboly
        if (row.main && CARDS[card.id]) return CARDS[card.id].filter(x => x[0] !== '+').map(x => one(x, 'du-exp-art')).join('');
        const text = block === 'bonus' ? (CARDS[card.id] ? (CARDS[card.id].find(x => x[0] === '+') || '').slice(1) : bonusOf(card.id))
            : row.trait ? TRAITS[row.trait] : row.i !== undefined && K.SPECIES[card.id] ? (EFFECTS[card.id] || [])[row.i] : '';
        return text ? one(text, 'du-exp-art') : '';
    };

    // Návod: každý symbol a co znamená. Obrázek je skutečný příklad z karty i s malými znaky a věta říká, co znamenají zrovna „tady“. Když
    // malý znak mění význam (šipka, škrtnutá koruna), má symbol vlastní řádek. Texty jsou obecné, přesné znění má karta
    const SYMBOLS = [
        ['straz', 'Hlídka', 'Dokud je na poli, smí soupeř útočit jen na tvory s Hlídkou.'],
        ['skryty', 'Keř', 'Je skrytý. Dokud nezaútočí, nikdo na něj zaútočit nesmí.'],
        ['skryty znovu', 'Keř se šipkou', 'Útokem se prozradí. Na začátku tvého příštího tahu se zase skryje, sovice sněžná jen jednou.'],
        ['blesk', 'Blesk', 'Smí zaútočit hned v tahu, kdy ho zahraješ.'],
        ['blesk !koruna', 'Blesk s přeškrtnutou korunou', 'Hned smí zaútočit na tvora nebo na vejce, na hrdinu až ve tvém příštím tahu.'],
        ['kridlo', 'Křídlo', 'Smí zaútočit na kohokoli, i když má soupeř Hlídku.'],
        ['terc ptak', 'Terč se znakem skupiny', 'Útočí silněji na skupinu, kterou ukazuje malý znak. Tady na ptáky.'],
        ['terc utok2', 'Terč s drápy', 'Útočí silněji na každého tvora, tady o 2.'],
        ['utok 2×', 'Dvojí drápy', 'Smí zaútočit dvakrát za tah.'],
        ['jed', 'Zelená kapka', 'Komu v boji ubere výdrž, ten je hned poražený.'],
        ['jed ptak', 'Zelená kapka se znakem skupiny', 'Hned porazí jen tvory z té skupiny. Tady každého ptáka, se kterým bojuje.'],
        ['stit 1', 'Modrý štít s číslem', 'Ztratí o tolik výdrže méně, kolik říká číslo. Tady vždy o 1.'],
        ['stit', 'Modrý štít bez čísla', 'Když má poprvé ztratit výdrž, neztratí nic.'],
        ['prorazi', 'Rozbitý štít', 'Modrý štít proti němu nepomůže.'],
        ['zivot', 'Srdce se šipkou', 'Když má být poprvé poražený, zůstane na poli.'],
        ['ostny 1', 'Ostny', 'Kdo na něj zaútočí, doplatí na to. Malý znak říká jak, tady ztratí navíc 1 výdrž.'],
        ['pohar vydrz2', 'Pohár', 'Když útokem porazí tvora, dostane odměnu. Malý znak říká jakou, tady se mu vrátí 2 výdrže.'],
        ['zzz', 'Modré ZZZ', 'Tvor soupeře nesmí v příštím tahu útočit. Kterého se to týká, řekne detail karty.'],
        ['zasah 1', 'Výbuch', 'Vybraný tvor soupeře ztratí tolik výdrže, kolik říká číslo.'],
        ['plamen 1', 'Plamen', 'Všichni tvorové soupeře ztratí tolik výdrže, kolik říká číslo. U Sopky i tvoji.'],
        ['naplast 1', 'Náplast', 'Vrátí tolik ztracené výdrže, kolik říká číslo. Bez čísla vrátí všechnu.'],
        ['klicek vydrz1', 'Klíček', 'Sám sílí. Malé srdce znamená výdrž, malé drápy útok a číslo říká o kolik.'],
        ['vlajka utok1 sova', 'Vlajka', 'Posílí jiné tvory. Malé znaky říkají čím a koho, tady mají sovy útok o 1 vyšší.'],
        ['koruna vydrz1', 'Koruna', 'Působí na hrdinu. Malé srdce vrátí výdrž tvému hrdinovi, malý výbuch ji ubere hrdinovi soupeře.'],
        ['!koruna', 'Přeškrtnutá koruna', 'Na hrdinu útočit nesmí.'],
        ['oko', 'Oko', 'Odhalí Lsti a skryté tvory soupeře.'],
        ['kuratko', 'Kuřátko', 'Přivede do hry dalšího malého tvora.'],
        ['karta 1', 'Karta s číslem', 'Vezmeš si z balíčku tolik karet, kolik říká číslo.'],
        ['karta znovu', 'Karta se šipkou', 'Vybraného tvora vrátí soupeři do ruky.'],
        ['lucerna 1', 'Lucerna', 'Dostaneš tolik luceren navíc, kolik říká číslo.'],
        ['!kniha', 'Přeškrtnutá kniha', 'Pomůcka neudělá nic.'],
        ['spravne karta1', 'Zelená fajfka', 'Bonus, když v tom tahu odpovíš správně. Malý znak říká jaký, tady 1 karta z balíčku.']
    ].map(([mark, name, text]) => ({ mark, name, text }));

    return { FILES, TRAITS, EFFECTS, CARDS, LEARNED, SKILLS, SYMBOLS, list, one, html, forRow, bonusOf };
});
