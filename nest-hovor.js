// Co tvorové říkají, když na ně hráč klepe (docs/sovicka/201-hovor.md, přání hráče 30. 12. 2026).
// Krátké hlášky: vlastní hlášky druhu (Nest.PET_CALLS) doplněné hláškami skupiny a společnými.
// Svěření: tvor, kterého hráč nepřestane otravovat, řekne ověřenou zajímavost o svém druhu (SPECIES.fact), nebo co má na srdci.
// Věty jsou v první osobě a bez rodu (platí pro něj i pro ni). Hra o svěřování nikde nepíše, je to překvapení.
(function (root) {
    'use strict';
    const CALLS = {
        vse: ['Hihi!', 'Ještě!', 'To lechtá!', 'Ahoj!', 'Jé!', 'Kuk!', 'Baf!', 'Heč!', 'Máš chvilku?', 'Víc vlevo!', 'Přesně tam!', 'Co je k jídlu?'],
        sova: ['Húúú!', 'Hu-hu-hú!', 'Vidím tě!', 'Pšt, poslouchám!', 'Kde je myš?'],
        ptak: ['Čip!', 'Čechrám peříčka!', 'Pozor, zobák!', 'Co je k zobání?'],
        hmyz: ['Šimrá to!', 'Lezu, lezu!', 'Pozor na nohy!', 'Kapka rosy!'],
        plaz: ['Sss!', 'Kde je slunce?', 'Hezky pomalu!', 'Vyhřívám se!'],
        vlhko: ['Čvacht!', 'Kde je louže?', 'Do mechu!', 'Hop do rosy!'],
        voda: ['Bubly-bubly!', 'Vlnka!', 'Pod hladinu!', 'Cák!'],
        pravek: ['Dup!', 'Kde je kapradí?', 'Pozor, ocas!', 'Hrrr!'],
        baje: ['Pšt, kouzlo!', 'Věříš na mě?', 'Bylo, nebylo!', 'Čáry máry!']
    };
    const FEELINGS = {
        vse: [
            'Když odejdeš, chvíli se za tebou koukám. Pak na misku.',
            'Ve tmě se nebojím. Jen si radši broukám.',
            'Mám tajemství. Ale už nevím jaké.',
            'Bojím se jen jedné věci. Prázdné misky.',
            'Zdálo se mi o obědě. Byl výborný, ale hlad mám pořád.',
            'Občas jen dělám, že spím. Pšt.',
            'Když prší, nikam se mi nechce. Když neprší, taky ne.',
            'Jednou se vydám na velkou cestu. Třeba zítra. Nebo po obědě.',
            'Mudrlant tvrdí, že ví všechno. Na moje jméno se ale ptal dvakrát.',
            'Ještě jednou, prosím. To předtím se nepočítá.',
            'Mám jen jedno přání. Ať je zítra jako dneska.',
            'Počítám tvoje klepnutí. Ztrácím se už u sedmi.',
            'Umím se tvářit nevinně. Zrovna to dělám.',
            'Zrovna vážně přemýšlím. Vypadá to stejně, jako když nemyslím na nic.',
            'Nejradši mám, když se nic neděje. A ty mi s tím pomáháš.',
            'Někdy se mi stýská po vejci. Bylo malé, ale moje.'
        ],
        zvidava: ['Jeden kámen zkoumám už týden. Zatím mlčí.', 'Chci vědět, co je za obzorem. Asi další obzor.'],
        vesela: ['Dneska je mi do zpěvu. Včera taky. Sousedi už to vědí.', 'Někdy se směju jen proto, že mi to jde.'],
        hrava: ['Kdo první mrkne, prohrál. Jejda. Tak ještě jednou.', 'Vážné věci počkají. Nejdřív míček.'],
        statecna: ['Nebojím se ničeho. Kdyby něco, schovám se za tebe.', 'Hlídám tohle hnízdo. Pouštím jen tebe a oběd.'],
        klidna: ['Nikam nespěchám. Jsem totiž už doma.', 'Dneska nemám v plánu nic. Zatím to jde podle plánu.'],
        mazliva: ['Kdyby šlo bydlet na klíně, už si balím.', 'Jedno pohlazení denně je málo. Dvě taky.'],
        mlsna: ['Moje srdce patří tobě. Žaludek kuchyni.', 'S prázdným břichem se špatně přemýšlí. S plným se zase chce spát.'],
        ospala: ['Pelíšek je nejkrásnější místo na světě. Dobrou.', 'Nejlepší nápady mám ve spánku. Škoda, že si je nepamatuju.'],
        sova: ['Všichni si myslí, že sovy vědí všechno. Kývám, ať to nezkazím.', 'V noci je takové ticho, že slyším růst mech.'],
        ptak: ['Svět je obrovský. Nejlepší výhled je ale z hnízda.', 'Každé ráno zkouším novou melodii. Vychází mi pořád ta samá.'],
        hmyz: ['Pro tebe je to stéblo trávy. Pro mě rozhledna.', 'Na svoji velikost mám docela velké plány.'],
        plaz: ['Když svítí slunce, nemám jediný problém.', 'Nemračím se. Takhle prostě vypadám.'],
        vlhko: ['Všichni utíkají před deštěm. Já mu jdu naproti.', 'Mech je nejlepší koberec. A nemusí se vysávat.'],
        voda: ['Mám za sebou koupel. Před sebou taky. A kolem vlastně taky.', 'Trochu se bojím, že svět venku nemá dost bublin.'],
        pravek: ['Svět se hodně změnil. Kapradí naštěstí zůstalo.', 'Za mých časů nebyly hodiny. Nikdo nechodil pozdě.'],
        baje: ['Říkají, že neexistuju. Stejně mi dneska chutnalo.', 'V pohádkách bývám větší. Vypravěči rádi přidávají.']
    };
    const VLHKO = ['mlok', 'rosnicka', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka'];
    const VODA = ['axolotl', 'chobotnice', 'krevetka', 'konik', 'koi', 'kareta'];
    const PTACI = ['tucnak', 'albatros', 'slepice', 'pstros', 'hyl', 'dodo'];
    // Skupina druhu ('' = jen společné: ptakopysk, ježura)
    const groupOf = (Nest, sp) => {
        const s = Nest.SPECIES[sp];
        if (!s) return '';
        if (s.kind === 'pravek') return 'pravek';
        if (s.kind) return 'baje';
        if (VODA.includes(sp)) return 'voda';
        if (VLHKO.includes(sp)) return 'vlhko';
        if (s.bug) return 'hmyz';
        if (s.reptile || sp === 'zelvicka') return 'plaz';
        if (s.bird || PTACI.includes(sp)) return 'ptak';
        return Nest.isCreatureSp(sp) ? '' : 'sova';
    };
    const pick = (list, rnd) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
    // Vybere větu, která nezazněla mezi posledními (seen si volající drží u tvora)
    const fresh = (list, seen, rnd) => {
        const left = list.filter(text => !seen.includes(text));
        const other = list.filter(text => text !== seen[0]);
        const text = pick(left.length ? left : other.length ? other : list, rnd);
        seen.unshift(text);
        seen.length = Math.min(seen.length, 8);
        return text;
    };

    // Krátká hláška místo own (vlastní hláška druhu z Nest.petCall): půl na půl vlastní, jinak skupina, nebo společná
    const call = (Nest, sp, own, seen = [], rnd = Math.random) => {
        const roll = rnd(), group = CALLS[groupOf(Nest, sp)];
        if (roll < 0.45 && !seen.includes(own)) { seen.unshift(own); seen.length = Math.min(seen.length, 8); return own; }
        return fresh(roll < 0.75 && group ? group : CALLS.vse, seen, rnd);
    };

    // Zajímavost po částech do 170 znaků, ať bublina není dlouhá. Věta, která navazuje na předchozí, zůstane s ní.
    const LINKED = /^(Z toho|Ten|Ta |To |Tato|Tento|Tak|Tam|Pak|Potom|Proto|Díky|Ale|A |I |Její|Jeho|Jejich|Říká|Stejně|Naopak|Osmnáct|Ve skutečnosti|Vylíhnou se z|Stal se|Nosili)/;
    const factParts = (fact) => {
        const sentences = String(fact || '').match(/.+?[.!?](?=\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ„]|$)/g) || [];
        const parts = [];
        sentences.map(s => s.trim()).forEach(s => {
            const last = parts[parts.length - 1];
            if (last && (LINKED.test(s) || last.length + s.length < 170)) parts[parts.length - 1] = `${last} ${s}`;
            else parts.push(s);
        });
        return parts;
    };

    // Po kolika otrávených klepnutích za sebou se tvor svěří
    const CONFIDE_AFTER = 6;
    // { who, text }: zajímavost o druhu, nebo niterný pocit. Božští tvorové o pocitech nežertují.
    const confide = (Nest, sp, { pers = '', seen = [], rnd = Math.random } = {}) => {
        const s = Nest.SPECIES[sp];
        if (!s) return null;
        const facts = factParts(s.fact);
        if (facts.length && (s.divine || rnd() < 0.5)) return { who: 'Tak já ti něco řeknu o svém druhu:', text: fresh(facts, seen, rnd) };
        const own = [...(FEELINGS[pers] || []), ...(FEELINGS[groupOf(Nest, sp)] || [])];
        return { who: 'Tak já se ti svěřím:', text: fresh(own.length && rnd() < 0.45 ? own : FEELINGS.vse, seen, rnd) };
    };

    const api = { CALLS, CONFIDE_AFTER, FEELINGS, call, confide, factParts, groupOf };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestHovor = api;
})(typeof window !== 'undefined' ? window : globalThis);
