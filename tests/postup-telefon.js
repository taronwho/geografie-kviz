// Telefon pro zkoušky postupu podle účtu (postup-ucty.test.js, postup-jiny.test.js): úložiště prohlížeče, přihlášení, karty a postup hráčů
const assert = require('node:assert/strict');
const Klice = require('../postup-klice.js');
const Ucty = require('../postup-ucty.js');

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333';
const { SWAP, OWNER, BUNDLE } = Klice;

// Úložiště prohlížeče. limit = kolik znaků se vejde, dieAt = po kolika zápisech se aplikace zavře (další zápisy už se nestanou),
// between(n) = co se stane před n-tou operací (jiná karta)
class Box {
    constructor(init = {}) { this.map = new Map(Object.entries(init)); this.writes = 0; this.ops = 0; this.limit = Infinity; this.dieAt = Infinity; this.between = null; }
    get length() { return this.map.size; }
    key(i) { return [...this.map.keys()][i] ?? null; }
    step() { this.ops++; if (this.between) { const run = this.between; this.between = null; if (run(this.ops) !== true) this.between = run; } }
    getItem(key) { this.step(); return this.map.has(key) ? this.map.get(key) : null; }
    setItem(key, value) {
        this.step();
        if (this.writes >= this.dieAt) return;
        const size = [...this.map].reduce((sum, [k, v]) => sum + (k === key ? 0 : k.length + v.length), key.length + String(value).length);
        if (size > this.limit) throw new Error('QuotaExceededError');
        this.writes++;
        this.map.set(key, String(value));
    }
    removeItem(key) { this.step(); if (this.writes >= this.dieAt) return; this.writes++; this.map.delete(key); }
    clone() { return new Box(Object.fromEntries(this.map)); }
    dump() { return Object.fromEntries([...this.map].sort(([a], [b]) => (a < b ? -1 : 1))); }
}
const auth = (box, id) => (id ? box.map.set('mudrlant.auth', JSON.stringify({ user: { id } })) : box.map.delete('mudrlant.auth'));
const authOf = (box) => { const raw = box.map.get('mudrlant.auth'); return raw ? JSON.parse(raw).user.id : ''; };
const tabOf = (box, more = {}) => { const tab = Ucty.create({ storage: () => box, uid: () => authOf(box), reload: () => { tab.reloads = (tab.reloads || 0) + 1; }, ...more }); return tab; };
const open = (box, more) => { const tab = tabOf(box, more); tab.start(); return tab; };
// Postup hráče: každý střídaný klíč, i s hodnotou, kterou by JSON nevrátil stejně, a s chybějícím klíčem
const life = (who, n = 1) => {
    const out = {};
    SWAP.forEach((key, i) => { if ((i + n) % 9 !== 0) out[key] = JSON.stringify({ who, key, n, pad: 'x'.repeat((i * 7 + n * 13) % 60) }); });
    out['mudrlant.progress'] = JSON.stringify({ xp: 100 * n, badges: { [who]: '2026-12-01' }, counters: { answered: 10 * n } });
    out['mudrlant.settings'] = `{ "tier": "all",  "who": "${who}" }`;
    out['mudrlant.stats'] = JSON.stringify({ daily: { zemepis: { [`2026-12-0${n}`]: 1 } }, who });
    out['mudrlant.bonussync'] = JSON.stringify({ v: 1, user: who, device: 'abcdefgh' });
    return out;
};
const plain = (values) => { const out = { ...values }; if (out['mudrlant.progress']) { const { u, ...rest } = JSON.parse(out['mudrlant.progress']); out['mudrlant.progress'] = JSON.stringify(rest); } return out; };
// Co má účet id v telefonu právě teď (na řadě v klíčích, jinak v balíčku)
const has = (box, id) => {
    const tab = open(box.clone(), { uid: () => '' });
    if (tab.owner() === id) return plain(Object.fromEntries(SWAP.map(key => [key, tab.read(key)]).filter(([, raw]) => raw !== null)));
    const bundle = tab.bundleOf(id);
    return bundle ? plain(Object.fromEntries(SWAP.map(key => [key, Ucty.unpack(bundle, key)]).filter(([, raw]) => raw !== null))) : null;
};
const sorted = (values) => values && Object.fromEntries(Object.entries(values).sort(([a], [b]) => (a < b ? -1 : 1)));
const same = (box, id, values, label) => assert.deepEqual(sorted(has(box, id)), sorted(plain(values)), label);
const phoneOf = (id, values, more = {}) => { const box = new Box({ ...values, 'mudrlant.sound': '1', ...more }); auth(box, id); return box; };
// Telefon, kde A i B mají svoje a na řadě je A
const both = () => {
    const box = phoneOf(A, life(A, 1));
    open(box); auth(box, B); open(box);
    for (const key of SWAP) box.map.delete(key);
    for (const [key, raw] of Object.entries(life(B, 2))) box.map.set(key, raw);
    open(box); auth(box, A); open(box);
    same(box, A, life(A, 1)); same(box, B, life(B, 2));
    return box;
};

module.exports = { A, B, C, Box, auth, authOf, tabOf, open, life, plain, has, sorted, same, phoneOf, both };
