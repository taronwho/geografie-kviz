// Dvě karty prohlížeče: v první se dosílají odpovědi účtu A a v druhé se mezitím přihlásí účet B. Přihlášení je pro celý prohlížeč jedno,
// takže další odpověď A by odešla pod jménem B. Každé odeslání se proto nejdřív zeptá, kdo je přihlášený. Běží tu skutečný kód z app.js
// a weekend-quiz-ui.js (pushQuiz, pushBossAttempts, push) a answer-stats.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Stats = require('../answer-stats.js');

const cut = (file, from, to) => { const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8'); const a = source.indexOf(from); const b = source.indexOf(to, a); assert.ok(a >= 0 && b > a, `v ${file} chybí ${from}`); return source.slice(a, b); };
const load = (source, name, env) => new Function('env', `with (env) { ${source}\nreturn ${name}; }`)(env);
// Prohlížeč: login = kdo je přihlášený, sent = [kdo, co]. change = po kolikátém odeslání se přihlásí B
const browser = (change) => {
    const b = { login: 'A', sent: [] };
    b.user = () => (b.login === 'A' ? { id: 'A' } : null); // postup v první kartě patří A, B v ní přihlášený není
    b.send = (what) => { b.sent.push([b.login, what]); if (b.sent.length === change) b.login = 'B'; };
    return b;
};
const attemptOf = () => ({ day: '2026-12-26', owner: 'A', synced: -1, results: [1, 2, 3, 4] });
const onlyA = (b, all) => { assert.deepEqual([...new Set(b.sent.map(([who]) => who))], ['A'], JSON.stringify(b.sent)); assert.ok(b.sent.length < all); };

for (const [name, file, from, to, fn, api] of [
    ['Kvíz dne', 'app.js', 'const pushQuiz = async', 'const syncQuiz = ', 'pushQuiz', 'dailyQuiz'],
    ['Víkendový kvíz', 'weekend-quiz-ui.js', 'const push = async', 'const syncNow = ', 'push', 'weekendQuiz']
]) test(`${name}: odpovědi účtu nepošle druhý účet a nic se neztratí`, async () => {
    for (let change = 1; change <= 5; change++) for (const bad of [false, true]) {
        const b = browser(change);
        const apply = (a, state) => { a.synced = state.answered; return true; };
        const server = {
            [`${api}Start`]: async () => { b.send('start'); return { answered: 0 }; },
            [`${api}Answer`]: async (day, i) => { b.send(i); if (bad && i === 1) throw Object.assign(new Error('jinak'), { status: 409 }); return { answered: i + 1 }; },
            [`${api}State`]: async () => { b.send('stav'); return { answered: 1, started: true }; }
        };
        const push = load(cut(file, from, to), fn, {
            signedUser: b.user, quizRanked: () => Boolean(b.user()), ranked: () => Boolean(b.user()), Social: server, ctx: { signedUser: b.user, Social: server },
            applyQuizServer: apply, applyServer: apply, celebrateItem: () => {}
        });
        const attempt = attemptOf();
        const done = await push(attempt);
        assert.ok(b.sent.every(([who]) => who === 'A'), `po ${change}: ${JSON.stringify(b.sent)}`);
        if (change < 5) assert.equal(done, false, 'zbytek čeká');
        assert.deepEqual([attempt.owner, attempt.results], ['A', [1, 2, 3, 4]]);
    }
});

test('Boss týdne: pokusy účtu nepošle druhý účet a zůstanou čekat', async () => {
    for (let change = 1; change <= 4; change++) {
        const b = browser(change);
        const state = { weeks: { w1: { attempts: [1, 2, 3].map(n => ({ damage: n, defeated: false, owner: 'A' })) } } };
        const push = load(cut('app.js', 'const pushBossAttempts = () => {', '// Stav serveru (společná lišta'), 'pushBossAttempts', {
            signedUser: b.user, bossRanked: () => Boolean(b.user()), bossSyncing: null, loadBoss: () => state, Boss: { weekOf: () => 'w1', ATTEMPTS: 3 }, BOSS_GRACE_MS: 0, celebrateItem: () => {},
            patchBossAttempt: (week, i, patch) => Object.assign(state.weeks[week].attempts[i], patch),
            Social: { bossWeekStats: async () => { b.send('stav'); return { me: { attempts: 0 } }; }, bossSubmit: async (week, idx, damage) => { b.send(damage); return {}; } }
        });
        await push();
        onlyA(b, 6);
        const submitted = b.sent.filter(([, what]) => what !== 'stav').length;
        assert.equal(state.weeks.w1.attempts.filter(a => a.synced).length, submitted, 'co neodešlo, čeká');
    }
});

test('Statistiky odpovědí: další dávku účtu nepošle druhý účet a fronta zůstane', async () => {
    const box = new Map();
    const storage = { getItem: (key) => (box.has(key) ? box.get(key) : null), setItem: (key, raw) => { box.set(key, raw); }, removeItem: (key) => { box.delete(key); } };
    const total = Stats.BATCH_MAX * 2 + 5;
    for (let i = 0; i < total; i++) Stats.record(storage, 'A', { topic: 'film', itemId: `Q${i + 1}`, kind: 'x', variant: 'typed', correct: true });
    const b = browser(1);
    const sent = await Stats.flush({ user: 'A', mine: () => Boolean(b.user()), storage, send: async (list) => { b.send(list.length); return list.length; } });
    onlyA(b, 2);
    assert.equal(Stats.pending(storage, 'A'), Math.min(total, Stats.QUEUE_MAX || total) - sent);
    assert.match(cut('app.js', 'const flushAnswerStats = () => {', '    };'), /mine: \(\) => \{ const now = statsUser\(\); return Boolean\(now\) && now\.id === user\.id; \}/);
});
