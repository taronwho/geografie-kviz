// Komu patří který klíč v telefonu (postup-klice.js, oddíl 113): hlídač nových klíčů, kopie pro druhý účet, spojení hosta s účtem
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Klice = require('../postup-klice.js');
const Goals = require('../goals.js');
const Rewards = require('../rewards.js');
const Vahy = require('../vahy.js');
const Archiv = require('../dnes-archiv.js');
const Liga = require('../league-seasons.js');

const ROOT = path.join(__dirname, '..');
const A = 'ucet-a', B = 'ucet-b';
const TODAY = '2026-12-24', YESTERDAY = '2026-12-23';
const k = (values) => Object.fromEntries(Object.entries(values).map(([name, value]) => [`mudrlant.${name}`, value]));
const reader = (values) => (name) => (values[name] === undefined ? null : values[name]);

test('Hlídač: každý klíč mudrlant.* z kódu má určeného vlastníka', () => {
    const unknown = {};
    let found = 0;
    for (const file of fs.readdirSync(ROOT).filter(name => name.endsWith('.js'))) {
        for (const [, key] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/['"`](mudrlant\.[A-Za-z][\w.-]*)/g)) {
            found++;
            if (!Klice.kindOf(key)) unknown[key] = file;
        }
    }
    assert.ok(found > 130, `prošlo se málo klíčů: ${found}`);
    assert.deepEqual(unknown, {}, 'Nový klíč patří do postup-klice.js. Postup hráče do SWAP (a do COPY, když je jen v telefonu), ostatní podle popisu nahoře v souboru');
});
test('Hlídač: každý klíč je v jednom seznamu a každý střídaný má jasno, odkud ho dostane druhý účet', () => {
    const all = [...Klice.SWAP, ...Klice.OWN, ...Klice.PHONE, ...Klice.WAIT, ...Klice.TEST, ...Klice.SIGN, ...Object.keys(Klice.INSIDE), ...Object.keys(Klice.MANY)];
    assert.equal(new Set(all).size, all.length);
    // Přijdou z účtu nebo z oddělených počítadel, kopie by do něj zapsala cizí
    const account = ['learned', 'passport', 'obor', 'rewards', 'prestige', 'prestige-seen', 'perks', 'statistiky', 'skladacka', 'sorting', 'snack', 'bonussync', 'owlAvatar', 'avatarColor', 'lookUcet'];
    assert.deepEqual([...Object.keys(Klice.COPY), ...account].map(name => `mudrlant.${name}`).sort(), [...Klice.SWAP].sort());
});

test('Kopie: série, rekordy a cíle ano, XP, odznaky, cizí pokusy a rámeček ne', () => {
    const attempt = (owner) => ({ day: '2026-12-24', owner, results: [1] });
    const phone = {
        progress: { xp: 5200, badges: { dny: '2026-11-01' }, counters: { answered: 1500, days: 60 } },
        stats: { daily: { zemepis: { '2026-12-23': { correct: true, points: 4 } } }, practice: { played: 9 } },
        learned: { zemepis: ['Q1', 'Q2', 'Q3'] }, passport: { stamps: { Q1: '' } }, rewards: { freezes: 2 }, statistiky: { v: 1 }, prestige: { n: 1 },
        goals: { week: '2026-12-21', snapshot: { learned: 1, answered: 1480 }, claimed: ['dny'], bonus: false, goals: ['a', 'b', 'c'] },
        dailyQuiz: { v: 1, days: { '2026-12-23': { score: 5 } }, attempt: attempt(A) }, chain: { v: 1, days: {}, attempt: attempt(B) },
        boss: { v: 1, weeks: { '2026-12-21': { boss: 'druid', attempts: [{ n: 1, owner: A }, { n: 2, owner: B }], xp: true }, '2026-12-14': { boss: 'amper', attempts: [{ n: 1, owner: A }] } }, open: { owner: A }, emblems: { druid: '2026-12-21' }, claims: { [A]: 'x' } },
        look: { theme: 'more', robe: 'modry', frame: 'bronz', title: 'dny', pose: 'level-5' }, duelXp: { day: '2026-12-24', xp: 60, paid: ['g1'], wins: { x: 5 } }, settings: { tier: 'all' }
    };
    const copy = Klice.copy(reader(phone), B, TODAY);
    assert.deepEqual(copy['mudrlant.progress'], { xp: 0, badges: {}, counters: phone.progress.counters, fresh: true });
    assert.deepEqual(copy['mudrlant.stats'], phone.stats);
    assert.deepEqual(copy['mudrlant.settings'], phone.settings);
    assert.equal(copy['mudrlant.dailyQuiz'].attempt, null);
    assert.deepEqual(copy['mudrlant.dailyQuiz'].days, phone.dailyQuiz.days);
    assert.equal(copy['mudrlant.chain'].attempt.owner, B);
    assert.deepEqual(Object.keys(copy['mudrlant.boss'].weeks), ['2026-12-21']);
    assert.deepEqual(copy['mudrlant.boss'].weeks['2026-12-21'].attempts, [{ n: 2, owner: B }]);
    assert.equal(copy['mudrlant.boss'].open, null);
    assert.deepEqual(copy['mudrlant.look'], { theme: 'more', robe: 'modry' });
    assert.deepEqual(copy['mudrlant.duelXp'], { paid: ['g1'] });
    for (const name of ['learned', 'passport', 'rewards', 'statistiky', 'prestige']) assert.equal(`mudrlant.${name}` in copy, false, name);
    // Dvě nové položky, které tenhle týden na společném telefonu poznal, mu v cíli zůstanou, i když sbírka přijde až z účtu
    const goals = copy['mudrlant.goals'];
    assert.equal(goals.snapshot.learned, -2);
    assert.equal(Goals.valueOf({ learned: 0 }, 'learned') - goals.snapshot.learned, 2);
    // Poškozené hodnoty nic neshodí
    const broken = Klice.copy(reader({ progress: 5, goals: 'x', boss: [], dailyQuiz: 'x', look: null }), B);
    assert.deepEqual(broken['mudrlant.progress'].counters, {});
    assert.deepEqual(broken['mudrlant.goals'], { fresh: true });
});

test('Spojení hosta s účtem: nic neklesne, XP platí vyšší, počty se sečtou, rekordy ne', () => {
    const mine = k({
        progress: { xp: 900, badges: { a: '2026-10-01' }, counters: { answered: 100, bestRun: 9, days: 10, lastDay: '2026-12-20', topics: { zemepis: 60 }, topicBest: { zemepis: 5 } } },
        stats: { daily: { zemepis: { '2026-12-20': { correct: true } } }, practice: { played: 5 } }, learned: { zemepis: ['Q1', 'Q2'] },
        modes: { day: '2026-12-20', xp: { blitz: 60 }, bonus: { blitz: true }, blitz: { best: { mix: 22 }, top: 22, games: 4, total: 50 } },
        gold: { since: 3, total: 40, shards: 2, ready: 1, last: '2026-12-01' }, look: { theme: 'more' }, rewards: { ...Rewards.empty(), diplomas: { zemepis: '2026-10-10' }, ucet: B },
        goals: { week: '2026-12-21', snapshot: { answered: 90, learned: 0, topics: { zemepis: 55 } }, claimed: ['dny'], bonus: false, goals: ['x', 'y', 'z'] },
        boss: { weeks: { '2026-12-21': { attempts: [{ n: 1, owner: B }] } }, emblems: { druid: '2026-11-09' }, claims: {} }
    });
    const guest = k({
        progress: { xp: 300, badges: { b: '2026-12-24' }, counters: { answered: 20, bestRun: 12, days: 2, lastDay: '2026-12-24', topics: { zemepis: 5, film: 3 }, topicBest: { zemepis: 7 } } },
        stats: { daily: { zemepis: { '2026-12-24': { correct: false } } }, practice: { played: 2 } }, learned: { zemepis: ['Q2', 'Q3'] },
        modes: { day: '2026-12-24', xp: { blitz: 10 }, bonus: { blitz: false }, blitz: { best: { mix: 30 }, top: 30, games: 1, total: 30 } },
        gold: { since: 1, total: 4, shards: 1, ready: 0, last: '2026-12-24' }, look: { theme: 'les' }, rewards: { ...Rewards.empty(), diplomas: { film: '2026-12-24' } }, tourXp: ['t1'],
        goals: { week: '2026-12-21', snapshot: { answered: 5, learned: 1, topics: {} }, claimed: ['spravne'], bonus: false, goals: ['x', 'y', 'z'] },
        boss: { weeks: { '2026-12-21': { attempts: [{ n: 1, owner: 'host' }] } }, emblems: { druid: '2026-12-21', amper: '2026-12-14' }, claims: {} }
    });
    const out = Klice.join(mine, guest, { add: true, rewards: Rewards.merge, bonus: (a, b) => ({ 'mudrlant.learned': { zemepis: [...new Set([...a['mudrlant.learned'].zemepis, ...b['mudrlant.learned'].zemepis])] } }) });
    const p = out['mudrlant.progress'];
    assert.equal(p.xp, 900);
    assert.deepEqual(p.badges, { a: '2026-10-01', b: '2026-12-24' });
    assert.deepEqual([p.counters.answered, p.counters.bestRun, p.counters.lastDay, p.counters.topics.zemepis, p.counters.topics.film, p.counters.topicBest.zemepis], [120, 12, '2026-12-24', 65, 3, 7]);
    assert.deepEqual(Object.keys(out['mudrlant.stats'].daily.zemepis).sort(), ['2026-12-20', '2026-12-24']);
    assert.equal(out['mudrlant.stats'].practice.played, 7);
    const modes = out['mudrlant.modes'];
    assert.deepEqual([modes.day, modes.xp.blitz, modes.bonus.blitz, modes.blitz.top, modes.blitz.games, modes.blitz.best.mix], ['2026-12-24', 10, false, 30, 5, 30]);
    assert.deepEqual([out['mudrlant.gold'].since, out['mudrlant.gold'].total, out['mudrlant.gold'].shards, out['mudrlant.gold'].last], [3, 44, 3, '2026-12-24']);
    assert.equal(out['mudrlant.look'].theme, 'more');
    assert.deepEqual(out['mudrlant.rewards'].diplomas, { film: '2026-12-24', zemepis: '2026-10-10' });
    assert.equal(out['mudrlant.rewards'].ucet, B);
    assert.deepEqual(out['mudrlant.tourXp'], ['t1']);
    assert.equal(out['mudrlant.boss'].weeks['2026-12-21'].attempts.length, 2);
    assert.deepEqual(out['mudrlant.boss'].emblems, { druid: '2026-11-09', amper: '2026-12-14' });
    // Cíle: splněný díl týdne je součet obou, nic se nesplní samo ani neztratí
    const g = out['mudrlant.goals'];
    assert.equal(p.counters.answered - g.snapshot.answered, 10 + 15);
    assert.equal(p.counters.topics.zemepis - g.snapshot.topics.zemepis, 5 + 5);
    assert.equal(3 - g.snapshot.learned, 2 + 1);
    assert.deepEqual(g.claimed, ['dny', 'spravne']);
});
test('Spojení dvou kopií (hrálo se ve starší verzi): větší číslo, nesčítá se a opakování nic nezmění', () => {
    const mine = k({ progress: { xp: 900, badges: {}, counters: { answered: 100 } }, stats: { daily: { film: { '2026-12-20': 1 } }, practice: { played: 5 } }, goals: { week: '2026-12-14', snapshot: { answered: 90 }, claimed: [], bonus: false }, learned: { film: ['Q1'] } });
    const copy = k({ progress: { xp: 0, badges: {}, counters: { answered: 130 }, fresh: true }, stats: { daily: { film: { '2026-12-24': 1 } }, practice: { played: 8 } }, goals: { week: '2026-12-21', snapshot: { answered: 125, learned: 0 }, claimed: [], bonus: false, fresh: true }, rewards: { x: 1 } });
    const once = Klice.join(mine, copy);
    assert.deepEqual([once['mudrlant.progress'].xp, once['mudrlant.progress'].counters.answered, once['mudrlant.stats'].practice.played], [900, 130, 8]);
    assert.equal('fresh' in once['mudrlant.progress'], false);
    assert.deepEqual([once['mudrlant.goals'].week, once['mudrlant.goals'].snapshot.answered, once['mudrlant.goals'].fresh], ['2026-12-21', 125, true]);
    assert.deepEqual(once['mudrlant.learned'], { film: ['Q1'] });
    assert.equal('mudrlant.rewards' in once, false, 'odměny přijdou z účtu');
    assert.deepEqual(Klice.join(once, copy), once);
});
test('Spojení nespadne na poškozených hodnotách a nechá, co v účtu bylo', () => {
    const mine = k({ progress: { xp: 5 }, stats: 'x', looks: ['a'], boss: { weeks: 3 }, modes: { day: '2026-12-01' }, daily: { film: null } });
    const out = Klice.join(mine, k({ progress: [], stats: { daily: 4 }, looks: { a: 1 }, boss: { weeks: { x: null }, emblems: 5 }, modes: { day: 8, xp: null }, daily: { film: { date: '2026-12-02' } }, goals: 7 }), { add: true });
    assert.equal(out['mudrlant.progress'].xp, 5);
    assert.equal(out['mudrlant.stats'], 'x');
    assert.deepEqual(out['mudrlant.looks'], ['a']);
});

test('Podoba Mudrlanta podle dní hraní patří hráči: nový účet ji slaví sám, známý dostane kopii, u spojení platí vyšší stupeň', () => {
    const key = 'mudrlant.ageSeen';
    assert.ok(Klice.SWAP.includes(key));
    assert.equal(key in Klice.blank(), false);
    assert.equal(Klice.copy((name) => (name === 'ageSeen' ? 3 : null), 'b')[key], 3);
    for (const add of [true, false]) assert.equal(Klice.join({ [key]: 2 }, { [key]: 3 }, { add })[key], 3);
});
test('Rozehraná hra a výzvy: kopie jen vlastních, při spojení se žádná neztratí a platí ta s víc odpověďmi', () => {
    const open = (code, owner, results = 1, more = {}) => ({ code, owner, count: 10, results: Array(results).fill({}), ...more });
    const phone = { session: { timestamp: 5, challenge: open('X', A) }, openChallenges: [open('X', A), open('Y', B), open('Z', null)], finishedChallenges: ['D'] };
    const copy = Klice.copy(reader(phone), B);
    assert.deepEqual([copy['mudrlant.session'], copy['mudrlant.openChallenges'].map(c => c.code), copy['mudrlant.finishedChallenges']], [undefined, ['Y', 'Z'], ['D']]);
    assert.equal(Klice.copy(reader({ ...phone, openChallenges: [open('X', A)] }), B)['mudrlant.openChallenges'], undefined);
    assert.equal(Klice.copy(reader(phone), A)['mudrlant.session'].timestamp, 5);
    const zapas = (mid, n) => open('T', B, n, { tournament: { mid } });
    const mine = k({ session: { timestamp: 9, id: 'mine' }, openChallenges: [open('Y', B, 2), zapas('m1', 1), zapas('m2', 4)], finishedChallenges: ['D', 'E'] });
    const other = k({ session: { timestamp: 12, id: 'other' }, openChallenges: [open('Y', B, 5), zapas('m2', 1), open('N', B)], finishedChallenges: ['E', 'F'] });
    for (const add of [true, false]) {
        const out = Klice.join(mine, other, { add });
        assert.equal(out['mudrlant.session'].id, 'other', 'novější');
        assert.deepEqual(out['mudrlant.openChallenges'].map(c => [c.tournament ? c.tournament.mid : c.code, c.results.length]), [['Y', 5], ['m1', 1], ['m2', 4], ['N', 1]]);
        assert.deepEqual(out['mudrlant.finishedChallenges'], ['D', 'E', 'F']);
    }
    assert.deepEqual(Klice.join(k({ openChallenges: 5 }), k({ openChallenges: [open('N', B)] }), { add: true })['mudrlant.openChallenges'], 5);
});
test('Tajemná otázka: druhý účet nedostane dnešek prvního, takže se pod ním neodešle cizí tip. Historie zůstane oběma', () => {
    const tip = (text, correct = false) => ({ text, correct, clues: 2, at: 5 });
    const entry = (tips, synced, more = {}) => ({ topic: 'film', q: 'Q1', name: 'Kolja', tips, synced, ...more });
    const phone = { mystery: { v: 1, days: { [YESTERDAY]: entry([tip('Kolja', true)], 1, { xp: 60 }), [TODAY]: entry([tip('Vlny'), tip('Samotáři')], 1) }, rounds: { [YESTERDAY]: { id: 'Q1' }, [TODAY]: { id: 'Q2' } } } };
    const copy = Klice.copy(reader(phone), B, TODAY)['mudrlant.mystery'];
    assert.deepEqual([Object.keys(copy.days), copy.rounds], [[YESTERDAY], phone.mystery.rounds]);
    assert.deepEqual(Klice.copy(reader(phone), B)['mudrlant.mystery'].days, {}, 'bez známého dneška radši nic');
    // Spojení: tipy dvou stran se nemíchají, otevřený den bez tipů ustoupí tomu s tipy
    const other = { v: 1, days: { [YESTERDAY]: entry([], 0), [TODAY]: entry([tip('Pelíšky')], 0) }, rounds: { '2026-12-22': { id: 'Q3' } } };
    const joined = (a, b) => Klice.join(k({ mystery: a }), k({ mystery: b }), { add: true })['mudrlant.mystery'];
    assert.deepEqual(joined(phone.mystery, other).days, phone.mystery.days);
    assert.deepEqual(Object.values(joined(other, phone.mystery).days).map(row => row.tips.length), [1, 1]);
    assert.deepEqual(Object.keys(joined(other, phone.mystery).rounds).sort(), ['2026-12-22', YESTERDAY, TODAY]);
});
test('Denní hry: druhý účet dostane historii a rekordy, dnešek, rozehraná hra dne a cizí pokus ne', () => {
    const row = { dev: 0.01, bestDev: 0.005, weighings: 2, ms: 900, grade: 'priste', spec: '', picks: [0, 2] };
    const guess = { solved: true, score: 3, ms: 5000, level: 'easy', q: 'Q5' };
    const quiz = (day, owner) => ({ v: 1, days: { '2026-12-11': { score: 5 }, '2026-12-18': { score: 7 }, [day]: { score: 9, done: true, xp: true } }, attempt: { day, owner, results: [1] } });
    const phone = {
        vahy: { v: 1, day: TODAY, xp: 40, games: 12, trefy: 3, daily: { [YESTERDAY]: row, [TODAY]: row }, play: { mode: 'daily', day: TODAY }, last: { topic: 'mix', spec: '', level: 'hard' } },
        'hadej-co': { v: 1, day: TODAY, xp: 9, games: 4, wins: 2, daily: { [YESTERDAY]: guess, [TODAY]: guess }, play: { mode: 'free', q: 'Q7' }, recent: ['Q1'], last: { level: 'hard' } },
        archiv: { v: 1, days: { [YESTERDAY]: { vahy: { at: TODAY, xp: 5, note: '', ok: true } } }, xp: { day: TODAY, games: 3 } },
        weekendQuiz: quiz('2026-12-25', A), dailyQuiz: quiz(TODAY, A), chain: quiz(TODAY, B),
        boss: { weeks: { '2026-12-21': { attempts: [{ n: 1, owner: A }, { n: 2, owner: B }] } }, open: { week: '2026-12-21', n: 3, owner: A } },
        bossOdpovedi: { v: 1, week: '2026-12-21', attempts: { 1: [{ id: 'a' }], 2: [{ id: 'b' }], 3: [{ id: 'c' }] } },
        cistyDen: { v: 1, u: A, days: { [TODAY]: {} } }, 'answerStats.queue': { user: B, list: [{ t: 'film' }] }
    };
    const copy = (today, id = B, from = phone) => { const all = Klice.copy(reader(from), id, today); return (name) => all[`mudrlant.${name}`]; };
    const b = copy(TODAY);
    const vahy = Vahy.parse(b('vahy'));
    assert.deepEqual([vahy.games, vahy.trefy, Object.keys(vahy.daily), vahy.play, Vahy.xpLeftToday(vahy, TODAY) > 40, vahy.last.level], [12, 3, [YESTERDAY], null, true, 'hard']);
    assert.deepEqual([b('hadej-co').games, Object.keys(b('hadej-co').daily), b('hadej-co').xp, b('hadej-co').play.q, b('hadej-co').recent], [4, [YESTERDAY], 0, 'Q7', ['Q1']]);
    assert.deepEqual([b('archiv').days, Archiv.xpLeft(Archiv.parse(b('archiv')), TODAY)], [phone.archiv.days, Archiv.XP_GAMES]);
    assert.deepEqual([b('dailyQuiz').attempt, Object.keys(b('dailyQuiz').days)], [null, ['2026-12-11', '2026-12-18']]);
    assert.deepEqual([b('chain').attempt.owner, TODAY in b('chain').days], [B, true], 'vlastní pokus zůstane i s hotovým dneškem');
    assert.deepEqual([b('bossOdpovedi').attempts, copy(TODAY, 'ucet-c')('bossOdpovedi')], [{ 2: [{ id: 'b' }] }, undefined]);
    assert.deepEqual([b('cistyDen'), b('answerStats.queue'), copy(TODAY, A)('cistyDen').u, copy(TODAY, A)('answerStats.queue')], [undefined, phone['answerStats.queue'], A, undefined]);
    // Víkendový kvíz trvá od pátku do neděle: ten běžící si druhý zahraje sám, od pondělí je to historie
    const weekend = (today) => Object.keys(copy(today)('weekendQuiz').days);
    for (const today of ['2026-12-25', '2026-12-26', '2026-12-27']) assert.deepEqual(weekend(today), ['2026-12-11', '2026-12-18'], today);
    assert.deepEqual(weekend('2026-12-28'), ['2026-12-11', '2026-12-18', '2026-12-25']);
});
test('Denní hry a drobný stav: spojení nic neztratí, výsledek dne ani čas se nesčítá', () => {
    const joined = (name, mine, other, add = true) => Klice.join(k({ [name]: mine }), k({ [name]: other }), { add })[`mudrlant.${name}`];
    const game = (day, xp, games, daily, more = {}) => ({ v: 1, day, xp, games, trefy: games, daily, play: null, recent: [`Q${games}`], last: { level: 'hard' }, ...more });
    const vahy = joined('vahy', game(YESTERDAY, 50, 3, { [TODAY]: { dev: 1 } }), game(TODAY, 20, 2, { [TODAY]: { dev: 2 }, [YESTERDAY]: { dev: 3 } }, { play: { mode: 'free' } }));
    assert.deepEqual([vahy.v, vahy.day, vahy.xp, vahy.games, vahy.daily, vahy.play, vahy.recent], [1, TODAY, 20, 5, { [TODAY]: { dev: 1 }, [YESTERDAY]: { dev: 3 } }, { mode: 'free' }, ['Q3', 'Q2']]);
    assert.equal(joined('vahy', game(TODAY, 5, 3, {}), game(TODAY, 5, 2, {}), false).games, 3, 'dvě kopie se nesčítají');
    const archiv = joined('archiv', { days: { [YESTERDAY]: { vahy: { xp: 5 } } }, xp: { day: TODAY, games: 1 } }, { days: { [YESTERDAY]: { vahy: { xp: 1 }, quiz: { xp: 2 } } }, xp: { day: TODAY, games: 2 } });
    assert.deepEqual(archiv, { days: { [YESTERDAY]: { vahy: { xp: 5 }, quiz: { xp: 2 } } }, xp: { day: TODAY, games: 3 } });
    assert.equal(joined('weekendQuiz', { days: {}, attempt: { day: '2026-12-18' } }, { days: { d: 1 }, attempt: { day: '2026-12-25' } }).attempt.day, '2026-12-25');
    const cisty = joined('cistyDen', { u: A, days: { [YESTERDAY]: {}, [TODAY]: { srv: 1 } }, seen: YESTERDAY }, { u: A, days: { [YESTERDAY]: { srv: 1, f: 10 }, [TODAY]: {} }, seen: TODAY });
    assert.deepEqual(cisty, { u: A, days: { [YESTERDAY]: { srv: 1, f: 10 }, [TODAY]: { srv: 1 } }, seen: TODAY });
    assert.deepEqual(joined('cistyDen', { u: A, days: {} }, { u: 'host', days: { [TODAY]: {} } }), { u: A, days: {} }, 'dny hosta se k účtu nepřidávají, jako dřív');
    assert.equal(joined('answerStats.queue', { user: A, list: [{ q: 'Q1' }] }, { user: A, list: [{ q: 'Q1' }, { q: 'Q2' }] }).list.length, 2);
    assert.deepEqual(joined('review', [{ topic: 'film', q: 'Q1', box: 3 }], [{ topic: 'film', q: 'Q1', box: 0 }, { topic: 'film', q: 'Q2', box: 1 }]).map(card => [card.q, card.box]), [['Q2', 1], ['Q1', 3]]);
    assert.deepEqual(joined('mistakes', ['film:Q1'], ['film:Q2', 'film:Q1']), ['film:Q1', 'film:Q2']);
    assert.deepEqual(joined('pulnoc', { v: 1, seasons: { 2027: { plays: 2, best: 9, xp: 90, passed: false } } }, { v: 1, seasons: { 2027: { plays: 1, best: 12, xp: 120, passed: true } } }), { v: 1, seasons: { 2027: { plays: 3, best: 12, xp: 120, passed: true } } });
    const asked = joined('conquestAsked', { g1: { a: ['x'], f: ['m'], t: 5, p: { m1: 1 } }, g2: { a: ['q'], t: 1 } }, { g1: { a: ['y'], f: ['n'], t: 9 }, g3: { a: ['z'], t: 2 } });
    assert.deepEqual(asked, { g1: { a: ['x', 'y'], f: ['n'], t: 9 }, g2: { a: ['q'], t: 1 }, g3: { a: ['z'], t: 2 } });
    assert.deepEqual([joined('conquest', { color: 'modra' }, { color: 'zelena', emblem: 'lev' }), joined('conquestInvitesSeen', { a: 1 }, { a: 5, b: 2 }), joined('conquestKicked', ['a'], ['a', 'b'])], [{ color: 'modra', emblem: 'lev' }, { a: 1, b: 2 }, ['a', 'b']]);
    // Poškozené hodnoty spojení ani kopii neshodí
    for (const name of [...Klice.SWAP].map(key => key.slice(9))) for (const bad of [{}, [], 5, 'x', { days: 5, daily: [], seasons: { 1: null }, attempts: 3 }, [null, 3]]) for (const good of [{}, [], { days: { d: null } }, [null]]) {
        joined(name, good, bad); joined(name, bad, good, false); Klice.copy(reader({ [name]: bad }), B, TODAY); Klice.prune(`mudrlant.${name}`, bad, () => true);
    }
});
test('Nejlepší liga: druhý účet dostane jen svoji a cizí rámečky se mu neodemknou', () => {
    const data = (league) => ({ month: '2026-12', seasons: [], best: league ? { month: '2026-10', league, peak: 1500 } : null });
    const shared = { v: 1, best: 'mistr', bestMonth: '2026-11', user: B, data: data('stribro'), at: 5 };
    assert.equal(Klice.copy(reader({ leagueSeasons: { ...shared, user: A } }), B, TODAY)['mudrlant.leagueSeasons'], undefined);
    const copy = Klice.copy(reader({ leagueSeasons: shared }), B, TODAY)['mudrlant.leagueSeasons'];
    assert.deepEqual([Liga.cachedBest(copy), Liga.cachedData(copy, B).month], ['stribro', '2026-12']);
    assert.deepEqual(Liga.adopt(copy, data('stribro'), B, 1, true).fresh, [], 'rámečky se neslaví podruhé');
    // Účet, který v telefonu zůstal: rozhodne server, jednou, a pak liga zase jen roste
    const first = Liga.adopt({ ...shared, user: A }, data('zlato'), A, 1, true);
    assert.deepEqual([first.cache.best, first.fresh], ['zlato', []]);
    assert.equal(Liga.adopt(first.cache, data(null), A, 1, true).cache.best, 'zlato');
    assert.equal(Liga.adopt(first.cache, data('stribro'), A, 1).cache.best, 'zlato');
    // Telefon s jedním účtem se nemění
    assert.deepEqual(Liga.adopt({ ...shared, user: A }, data('zlato'), A, 1).cache, { ...Liga.parseCache(shared), user: A, data: Liga.clean(data('zlato')), at: 1 });
});
test('Klíče s víc účty a s jedním účtem uvnitř: vlastní část a zbytek ostatních', () => {
    const part = (name, value) => { const p = Klice.MANY[`mudrlant.${name}`]; return [p.mine(value, A), p.rest(value, A)]; };
    assert.deepEqual(part('conquestPaid', { [A]: [1], [B]: [2] }), [{ [A]: [1] }, { [B]: [2] }]);
    assert.deepEqual(part('giftSeen', { [A]: [1] }), [{ [A]: [1] }, null]);
    assert.deepEqual(part('nickAsked', [A, B]), [[A], [B]]);
    assert.deepEqual(part('bets', { users: { [A]: { won: 1 } }, shown: ['kod'] }), [{ users: { [A]: { won: 1 } } }, { users: {}, shown: ['kod'] }]);
    assert.deepEqual(part('reports', [{ user: A, report: 1 }, { user: B, report: 2 }]), [[{ user: A, report: 1 }], [{ user: B, report: 2 }]]);
    assert.deepEqual(part('pendingSnapshots', { s1: { owner: A }, s2: { owner: B } }), [{ s1: { owner: A } }, { s2: { owner: B } }]);
    for (const { mine, rest } of Object.values(Klice.MANY)) for (const bad of [null, 5, 'x', [], {}]) { mine(bad, A); rest(bad, A); }
    const who = (name, value) => Klice.INSIDE[`mudrlant.${name}`](value);
    assert.deepEqual([who('quizAccount', { userId: A }), who('profileSnapshot', { id: B }), who('duelLide', A), who('duelHraje', { uid: B }), who('giftNotice', null)], [A, B, A, B, '']);
});
