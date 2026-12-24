// Hádej, kde jsem: data/hadej-kde.json. Místa s polohou z dat témat (státy, města, hory, jezera, ostrovy, přírodní místa, stavby),
// řeky a velká území (pohoří, moře, pouště, národní parky) ne, protože jedna poloha je u nich zavádějící.
// Řádek: q, n (jméno), k (druh), la, lo, co (stát, jen jeden), ct (kontinent, u států na dvou kontinentech oba), t (úroveň 1 až 3,
// 0 = jen v našeptávači) a u hraných míst čísla do nápověd: p (obyvatelé), e (nadmořská výška), a (rozloha), d (hloubka),
// h (výška stavby), y (rok), ty (typ stavby nebo přírodního místa), c (město stavby), cap (hlavní město státu).
// Pole pro pravidla od 22. 12. 2026 a pohlednici (in, pa, ci, z, yz) doplní scripts/lib/hadej-kde-v2.mjs, pole pro nápovědy
// od 23. 12. 2026 (bb, hl, rg, mo, ja, eu, so, nb, sx) scripts/lib/hadej-kde-v3.mjs z data/hadej-co.json (zapsaného těsně
// předtím), data/mapa-tvary.json a hranic států z Wikidat (P47). Jiná jména, opravené údaje a místa navíc (jmena, opravy, navic)
// přidá scripts/lib/hadej-kde-v4.mjs z ručně ověřeného seznamu scripts/lib/hadej-kde-v4-data.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { TWO_CONTINENTS, AMBIGUOUS_STATES } from './hadej-misto.mjs';
import { extendKde } from './hadej-kde-v2.mjs';
import { extendKdeV3, BORDERS_QUERY } from './hadej-kde-v3.mjs';
import { applyKdeV4 } from './hadej-kde-v4.mjs';
import { sparql, cached, id } from './wikidata.mjs';
import { kdeTiers, kdePool, readFame } from './hadej-urovne.mjs';

const require = createRequire(import.meta.url);
const Kde = require('../../hadej-kde.js');

const NATURE_TYPES = new Set(['vodopád', 'jeskyně', 'kaňon', 'skála', 'skalní útvar', 'skalní suk', 'impaktní kráter', 'gejzír']);
const round = (value, digits) => (Number.isFinite(value) ? Math.round(value * 10 ** digits) / 10 ** digits : undefined);
const num = (value) => (Number.isFinite(value) && value > 0 ? value : undefined);

export const buildKde = async ({ photoOf, topics, countries, withCountry, sitelinks, buildingInfo, placeContinent, KIND_OF_TYPE, today }) => {
    const usable = (item) => !item.x;
    const zemepis = topics.zemepis.items.filter(usable);
    const rows = [];
    const seen = new Set();
    const push = (item, kind, extra = {}) => {
        if (seen.has(item.q) || !Number.isFinite(item.la) || !Number.isFinite(item.lo)) return;
        seen.add(item.q);
        const co = (item.co || []).length === 1 && countries[item.co[0]] ? item.co[0] : '';
        let ct;
        if (kind === 'stat') ct = AMBIGUOUS_STATES.has(item.q) || !countries[item.q] ? undefined : (TWO_CONTINENTS[item.q] || countries[item.q].continent);
        else ct = placeContinent(item) || undefined;
        const photo = photoOf(item);
        rows.push({ q: item.q, n: item.n, k: kind, la: round(item.la, 3), lo: round(item.lo, 3), co, ct, known: Boolean(item.k), sl: sitelinks.get(item.q) || 0, ...(photo ? { im: photo[0], ih: photo[1] } : {}), ...extra });
    };
    for (const item of zemepis.filter(i => i.c === 'stat')) push(item, 'stat', { p: num(item.f.pop), a: num(item.f.area), cap: item.f.cap });
    for (const item of zemepis.filter(i => i.c === 'mesto')) {
        const info = buildingInfo.get(item.q);
        const years = [item.f.year, ...(info ? [...info.years] : [])].filter(Number.isFinite);
        push(item, 'mesto', { p: num(item.f.pop), e: Number.isFinite(item.f.elev) ? item.f.elev : undefined, y: years.length ? Math.min(...years) : undefined });
    }
    for (const item of zemepis.filter(i => i.c === 'hora' && ['hora', 'stratovulkán', 'sopka', 'kopec'].includes(i.ty))) push(item, 'hora', { e: num(item.f.elev), ty: item.ty });
    for (const item of zemepis.filter(i => i.c === 'jezero' && ['jezero', 'laguna'].includes(i.ty))) push(item, 'jezero', { a: num(item.f.area), d: num(item.f.depth) });
    for (const item of zemepis.filter(i => i.c === 'ostrov' && i.ty === 'ostrov')) push(item, 'ostrov', { a: num(item.f.area), p: num(item.f.pop) });
    for (const item of zemepis.filter(i => i.c === 'priroda' && NATURE_TYPES.has(i.ty))) push(item, 'priroda', { ty: item.ty, e: Number.isFinite(item.f.elev) ? item.f.elev : undefined, h: num(item.f.h) });
    const byQ = new Map(zemepis.map(item => [item.q, item]));
    const buildings = [...topics.architektura.items.filter(i => usable(i) && ['stavby', 'hrady', 'mosty', 'mrakodrapy'].includes(i.c)),
        ...zemepis.filter(i => i.c === 'stavba'), ...topics.sport.items.filter(i => usable(i) && i.c === 'sportoviste').map(withCountry)];
    for (const item of buildings) {
        if (!KIND_OF_TYPE.has(item.ty)) continue;
        const other = byQ.get(item.q);
        const f = { ...((other && other.f) || {}), ...(item.f || {}) };
        const info = buildingInfo.get(item.q);
        const years = [f.y, f.year, f.opened, ...(info ? [...info.years] : [])].filter(Number.isFinite);
        // Rok jen když se zdroje shodnou na desetiletí (jinak by nápověda mohla lhát)
        const year = years.length && Math.max(...years) - Math.min(...years) <= 10 ? Math.min(...years) : undefined;
        const gone = info && info.gone;
        push({ ...item, k: item.k || (other && other.k) }, 'stavba', { ty: item.ty, h: num(f.h), y: year, c: typeof f.city === 'string' ? f.city : undefined, gone: gone ? 1 : undefined });
    }
    // Úrovně ve skupinách hry dne: známá místa Lehká nebo Střední podle známosti v Česku (scripts/lib/hadej-urovne.mjs, údaje
    // v scripts/hadej-cs-zobrazeni.json), méně známá Těžká
    const fame = readFame();
    const groupOf = new Map(Kde.GROUPS.flatMap(group => group.kinds.map(kind => [kind, group.id])));
    const known = rows.filter(row => row.ct && !row.gone && row.known && groupOf.has(row.k));
    const easy = kdeTiers(known.map(row => ({ q: row.q, group: groupOf.get(row.k), ...kdePool(row) })), fame);
    const out = [];
    for (const group of Kde.GROUPS) {
        const inGroup = rows.filter(row => group.kinds.includes(row.k)).sort((a, b) => b.sl - a.sl);
        const playable = inGroup.filter(row => row.ct && !row.gone);
        const tiers = new Map(playable.filter(row => row.known).map(row => [row.q, easy.get(row.q)]));
        playable.filter(row => !row.known).slice(0, Math.max(tiers.size, 120)).forEach(row => tiers.set(row.q, 3));
        for (const row of inGroup) {
            const t = tiers.get(row.q) || 0;
            const { known: _k, sl: _s, gone: _g, ...rest } = row;
            const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== ''));
            out.push(t ? { ...clean, t } : { q: clean.q, n: clean.n, k: clean.k, la: clean.la, lo: clean.lo, ...(clean.co ? { co: clean.co } : {}), ...(clean.ty ? { ty: clean.ty } : {}), t: 0 });
        }
    }
    out.sort((a, b) => a.q.localeCompare(b.q));
    const { items: extended, report } = await extendKde(out);
    console.log('Hádej, kde jsem: celky, města a znaky', report);
    const readData = (name) => JSON.parse(readFileSync(new URL(`../../data/${name}`, import.meta.url), 'utf8'));
    const stateQs = extended.filter(item => item.k === 'stat').map(item => item.q).sort();
    const borders = await cached('hadej-kde-hranice', async () => (await sparql(BORDERS_QUERY(stateQs))).map(row => ({ a: id(row.a.value), b: id(row.b.value) })));
    const { items: withHints, report: hintReport } = extendKdeV3(extended, { co: readData('hadej-co.json'), shapes: readData('mapa-tvary.json').shapes, borders });
    console.log('Hádej, kde jsem: pole nápověd od 23. 12. 2026', hintReport);
    const { data: whole, report: listReport } = applyKdeV4({ generated: today, items: withHints }, JSON.parse(readFileSync(new URL('./hadej-kde-v4-data.json', import.meta.url), 'utf8')));
    console.log(`Hádej, kde jsem: jiná jména, opravy a místa navíc\n${listReport.join('\n')}`);
    writeFileSync(new URL('../../data/hadej-kde.json', import.meta.url), JSON.stringify(whole));
    const counts = Object.fromEntries(Kde.GROUPS.map(group => [group.id, [1, 2, 3, 0].map(t => out.filter(row => group.kinds.includes(row.k) && row.t === t).length).join('/')]));
    console.log(`Hádej, kde jsem: ${out.length} míst (Lehká/Střední/Těžká/jen v našeptávači)`, counts);
};
