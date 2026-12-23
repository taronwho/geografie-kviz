// Míchání balíčků před Odvetou nad skutečnou databází (schéma 103): stejné případy jako databáze v paměti (tests/duel-odveta-pripady.js),
// k tomu oprávnění a hra rozehraná před aktualizací. PGHOST=/tmp PGPORT=5439 node --test tests/sql-duel-odveta.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Db = require('./duel-lide-db.js');
const { world, cases } = require('./duel-odveta-pripady.js');

test('schéma 103: míchání balíčků před Odvetou', { skip: Db.available ? false : 'PostgreSQL neběží' }, async (t) => {
    const db = Db.open('duel_odveta');
    t.after(() => db.drop());
    db.setup();
    // Každý případ začíná bez zbytků po předchozím
    const reset = () => db.q("delete from public.duel_games; delete from public.duel_queue; delete from public.duel_invites; delete from public.duel_offers; delete from public.duel_motory; delete from public.player_blocks; delete from public.duel_rating_history; delete from public.duel_rating; delete from public.friendships; delete from auth.users; update public.duel_settings set value = 'null' where key = 'volani_stop'");
    for (const [name, run] of Object.entries(cases)) await t.test(name, async () => { reset(); await run(await world(db)); });

    await t.test('oprávnění: pomocné funkce API nevidí, hráčovy jen přihlášený', () => {
        const can = (role, fn) => db.q(`select has_function_privilege('${role}', 'public.${fn}', 'execute')`) === 't';
        for (const fn of ['duel_rematch(uuid, boolean)', 'duel_rematch_ready(uuid, boolean)', 'duel_rematch_leave(uuid)']) assert.deepEqual([can('anon', fn), can('authenticated', fn)], [false, true], fn);
        for (const fn of ['duel_again_open(uuid)', 'duel_mix_ok(duel_games)', 'duel_again_gone(duel_players, boolean)', 'duel_again_side(duel_games, duel_players)', 'duel_again_todo(uuid, smallint)', 'duel_again_step(uuid, smallint)', 'duel_again(duel_games, smallint)', 'duel_begin(uuid)', 'answer_shown(text, boolean)']) {
            assert.deepEqual([can('anon', fn), can('authenticated', fn)], [false, false], fn);
        }
        assert.equal(db.q("select count(*) from pg_proc where proname = 'duel_rematch'"), '1', 'stará podoba s jedním parametrem zmizela, volání není nejednoznačné');
        assert.match(db.q("select string_agg(prosrc, '') from pg_proc where proname in ('duel_rematch_ready', 'duel_rematch_leave')"), /Přihlas se/);
    });
    await t.test('hra rozehraná před aktualizací nemá uložené semínko, odveta s novým balíčkem jde i tak', async () => {
        reset();
        const w = await world(db);
        const { a, b, hra } = await w.pair();
        db.q(`update public.duel_players set seed = null where game_id = '${hra}'`);
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.deck(a, 'A2');
        await w.hrat(a, hra, { p_novy: true });
        const r = await w.hrat(b, hra);
        assert.deepEqual((await w.inGame(r.hra, a)).balicky, ['A2', 'B1']);
    });
    await t.test('úklid po hodině smaže balíčky i u her s odvetou', async () => {
        reset();
        const w = await world(db);
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.pryc(a, hra);
        db.clock.t += 3700000;
        db.q('select public.duel_cleanup()');
        assert.equal(db.q(`select count(*) from public.duel_players where game_id = '${hra}' and setup is not null`), '0');
        assert.equal((await w.look(b, hra)).do, 0);
    });
});
