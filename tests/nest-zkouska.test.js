// Zkouška ve vývojářském režimu a účet (21. 12. 2026 se zkušební Hnízdo dostalo do účtu): stopy zkoušky (tvorové dev-…, dárky
// z nástrojů dev|…, dárky za péči o ně, stavby z nástroje, parťák ze zkoušky) do účtu nejdou, obnova v účtu (rs) při sloučení vyhraje
// celá a synchronizace v app.js po každém čekání na účet znovu ověří, že zkouška nezačala.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');
const { readSource } = require('./source-read.js');

const D0 = '2026-12-01';
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const json = (x) => JSON.parse(JSON.stringify(x));

// Skutečné Hnízdo a z něj zkouška: vejce z nástroje, dárek peříček z nástroje, stavba z nástroje, péče o tvora ze zkoušky, parťák
const trialOf = (real) => {
    const egg = Nest.devEgg(json(real), D0, { s: 'ovalne-hladke', c: 'modra', sp: 'sycek' }, Date.UTC(2026, 11, 1, 10), 'nest');
    assert.ok(egg.ok, egg.reason);
    const st = json(egg.state);
    const devId = Object.keys(st.c).find(id => id.startsWith('dev-'));
    assert.ok(devId, 'nástroj založí tvora dev-…');
    st.g['dev|mxak18ze'] = { d: D0, f: 500 };
    st.g['dev|stavba|lipa|1'] = { d: D0, i: { mech: 5 } };
    st.g[`p|${devId}|${D0}|hlad`] = { d: D0, f: 2 };
    st.g[`spanek|${devId}`] = { d: D0, i: { lampicka: 1 } };
    st.bd = { ...(st.bd || {}), 'lipa|1': D0 };
    st.pt = devId; st.ptAt = Date.UTC(2026, 11, 1, 11); st.ptd = D0;
    return { st, devId };
};

test('forAccount: tvorové, dárky, stavby ani parťák ze zkoušky do účtu nejdou, skutečné věci zůstanou', () => {
    const real = fresh();
    real.g['2026-12-01|kviz'] = { d: D0, f: 3 };
    const { st, devId } = trialOf(real);
    const acc = Nest.forAccount(st);
    assert.equal(acc.c[devId], undefined, 'tvor ze zkoušky');
    for (const key of ['dev|mxak18ze', 'dev|stavba|lipa|1', `p|${devId}|${D0}|hlad`, `spanek|${devId}`]) assert.equal(acc.g[key], undefined, key);
    assert.equal((acc.bd || {})['lipa|1'], undefined, 'stavba z nástroje');
    assert.equal(acc.pt, undefined, 'parťák ze zkoušky');
    assert.deepEqual(acc.g['2026-12-01|kviz'], { d: D0, f: 3 }, 'skutečný dárek zůstane');
    for (const id of Object.keys(real.c)) assert.ok(acc.c[id], `skutečný tvor ${id} zůstane`);
    // Zkouška sama (Nest.parse v zařízení) o své tvory nepřijde
    assert.ok(Nest.parse(st).c[devId], 'parse zkušební stav nemění');
});

test('sloučení přes bonus-sync: zkušební Hnízdo v zařízení nepřimíchá do účtu nic ze zkoušky', () => {
    const real = fresh();
    const { st, devId } = trialOf(real);
    const out = Sync.sync({ local: { hnizdo: st }, remote: { v: 1, hnizdo: Nest.forAccount(real) }, user: 'u1', today: D0 });
    assert.equal(out.doc.hnizdo.c[devId], undefined, 'do účtu ne');
    assert.equal(out.local.hnizdo.c[devId], undefined, 'ani zpátky do zařízení');
    assert.equal(out.doc.hnizdo.g['dev|mxak18ze'], undefined);
});

test('poznané položky: vymyšlené ze zkoušky (dev0, dev1…) do účtu nejdou a z účtu zmizí, skutečné zůstanou', () => {
    const remote = { v: 1, learned: { zemepis: ['cz-praha', 'dev0', 'dev319'], film: ['dev5'] } };
    const out = Sync.sync({ local: { learned: { zemepis: ['cz-brno', 'dev7'] } }, remote, user: 'u1', today: D0 });
    assert.deepEqual([...out.doc.learned.zemepis].sort(), ['cz-brno', 'cz-praha']);
    assert.equal(out.doc.learned.film, undefined, 'téma jen se zkušebními položkami zmizí celé');
    assert.ok(!out.local.learned.zemepis.some(id => /^dev\d+$/.test(id)), 'ani zpátky do zařízení');
    assert.ok(out.local.learned.zemepis.includes('cz-praha'));
});

test('obnova v účtu (rs): novější obnova vyhraje celá, stejná obnova se slučuje jako dřív', () => {
    const real = fresh();
    const { st } = trialOf(real);
    const dirty = Nest.parse(json(st));
    const restored = Nest.forAccount(real);
    restored.rs = Date.UTC(2026, 11, 21, 21);
    assert.equal(Nest.parse(json(restored)).rs, restored.rs, 'parse rs zachová');
    // Zařízení se starším stavem (bez rs) dostane obnovené Hnízdo celé, místní pole zůstanou
    const merged = Nest.merge(dirty, restored);
    assert.equal(merged.rs, restored.rs);
    assert.deepEqual(Object.keys(merged.c).sort(), Object.keys(restored.c).sort(), 'tvorové jen z obnovy');
    assert.equal(merged.g['dev|mxak18ze'], undefined, 'nic ze staršího stavu se nepřimíchá');
    assert.equal(merged.me, dirty.me, 'id zařízení z místního stavu');
    // Obráceně (účet starší, zařízení obnovené) vyhraje také obnova
    assert.equal(Nest.merge(restored, dirty).rs, restored.rs);
    // Po obnově se oba stavy slučují jako dřív a rs zůstane
    const later = json(merged);
    later.g['2026-12-21|kviz'] = { d: '2026-12-21', f: 2 };
    const again = Nest.merge(later, restored);
    assert.equal(again.rs, restored.rs);
    assert.deepEqual(again.g['2026-12-21|kviz'], { d: '2026-12-21', f: 2 }, 'nová odměna po obnově zůstane');
    // Přes bonus-sync: účet s obnovou přepíše zařízení a zapíše se zpátky i s rs
    const out = Sync.sync({ local: { hnizdo: dirty }, remote: { v: 1, hnizdo: restored }, user: 'u1', today: '2026-12-21' });
    assert.equal(out.local.hnizdo.rs, restored.rs);
    assert.equal(out.doc.hnizdo.rs, restored.rs);
    assert.deepEqual(Object.keys(out.local.hnizdo.c).sort(), Object.keys(restored.c).sort());
});

test('app.js: synchronizace s účtem po každém čekání na účet znovu ověří, že zkouška nezačala', () => {
    const app = readSource('app.js');
    const body = (name) => { const i = app.indexOf(`const ${name} = async`); assert.ok(i > 0, name); return app.slice(i, app.indexOf('\n    };', i)); };
    assert.match(body('syncBonus'), /getBonusProgress\(user\.id\);\s*\n(?:\s*\/\/.*\n)*\s*if \(!remote[^\n]*devActive\(\)\) return same;/);
    assert.match(body('syncBonus'), /if \(devActive\(\)\) return same;\s*\n\s*const saved = await Social\.saveBonusProgress/);
    assert.match(body('syncProgress'), /if \(!remote \|\| devActive\(\) \|\| !signedUser\(\)[^\n]*\) return;/);
    assert.match(body('syncProgress'), /!sameRemote && !devActive\(\)/);
    assert.match(body('syncRewards'), /getRewards\(user\.id\);\s*\n(?:\s*\/\/.*\n)*\s*if \(devActive\(\) \|\| !signedUser\(\)[^\n]*\) return;/);
});
