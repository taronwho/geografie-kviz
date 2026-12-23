-- Aktualizace databáze ze schématu 102 na 103 (23. 12. 2026): míchání balíčků před Odvetou v Karetním duelu proti lidem
-- (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.25) a sprosté psané odpovědi v Rozpisu otázek (docs/sovicka/99-sprosta-slova.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 102:
-- - duel_games: sloupec mix_until. duel_players: sloupce seed, again_mix, again_new a left_at,
-- - duel_rematch má nový nepovinný parametr p_michat (starší telefon ho neposílá a hraje odvetu se stejným balíčkem jako dosud), nové funkce
--   duel_rematch_ready a duel_rematch_leave, upravené duel_begin, duel_offer, duel_again a duel_pulse,
-- - challenge_details, tournament_details a daily_quiz_details: text cizí odpovědi s vyloženě sprostým slovem se neposílá (answer_shown),
-- - verze schématu 103.
-- Uložená data se nemění a nic se nemaže. Rozehrané hry běží dál. Jde spustit opakovaně. Edge Function duel se znovu nenasazuje.
-- Po spuštění: select schema_version(); musí vrátit 103.

-- Rozpis výzvy: moje odpovědi a odpovědi hráčů, kteří výzvu dohráli (u výzvy starší 7 dní i rozehrané). Jen pro hráče s vlastním výsledkem:
-- kdo výzvu nedohrál (nebo ji vůbec nehrál), dostane chybu a nedozví se ani to, jestli výzva existuje.
create or replace function public.challenge_details(code text)
returns table (user_id uuid, idx integer, correct boolean, points integer, answer text, hints integer, ms integer)
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.challenges; expired boolean;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if code is null or code !~ '^[A-Z0-9]{6}$' then raise exception 'Neplatný kód výzvy.' using errcode = '22023'; end if;
    select * into c from public.challenges ch where ch.id = code;
    if c.id is null or not exists (select 1 from public.challenge_results r where r.challenge_id = c.id and r.user_id = uid) then
        raise exception 'Rozpis otázek uvidíš, až výzvu dohraješ.' using errcode = '42501';
    end if;
    expired := c.created_at < now() - interval '7 days';
    return query
        select p.user_id, p.idx, p.correct, p.points, public.answer_shown(p.answer, p.user_id = uid), p.hints::integer, p.ms
        from public.challenge_progress p
        where p.challenge_id = c.id
            and (p.user_id = uid or expired or exists (select 1 from public.challenge_results r where r.challenge_id = c.id and r.user_id = p.user_id))
        order by p.user_id, p.idx
        limit 2000;
end;
$$;

-- Rozpis zápasu turnaje: jen pro jeho hráče, až ho sám dohraje; soupeřovy odpovědi, když zápas dohrál i soupeř, nebo je zápas rozhodnutý
create or replace function public.tournament_details(mid uuid)
returns table (user_id uuid, idx integer, correct boolean, points integer, answer text, hints integer, ms integer)
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.tournament_matches; rival uuid; open_rival boolean;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into m from public.tournament_matches tm where tm.id = mid;
    if m.id is null then raise exception 'Zápas neexistuje.' using errcode = '42501'; end if;
    if uid not in (m.p1, m.p2) then
        -- Cizí zápas (schéma 13): kdokoli přihlášený, až je rozhodnutý. Zápasy jednoho kola mají stejné otázky, proto ho neuvidí hráč,
        -- který má v tomtéž kole vlastní zápas ještě neodehraný (dokud ho nedohraje nebo se nerozhodne)
        if m.winner is null then raise exception 'Rozpis cizího zápasu uvidíš, až bude rozhodnutý.' using errcode = '42501'; end if;
        if exists (select 1 from public.tournament_matches x where x.tournament_id = m.tournament_id and x.round = m.round and uid in (x.p1, x.p2)
                and x.winner is null and not exists (select 1 from public.tournament_results tr where tr.match_id = x.id and tr.user_id = uid and tr.finished_at is not null)) then
            raise exception 'Rozpis zápasů tohoto kola uvidíš, až odehraješ svůj zápas.' using errcode = '42501';
        end if;
        return query
            select a.user_id, a.idx, a.correct, a.points, public.answer_shown(a.answer, false), a.hints::integer, a.ms
            from public.tournament_answers a
            where a.match_id = m.id and a.user_id in (m.p1, m.p2)
            order by a.user_id, a.idx
            limit 20;
        return;
    end if;
    -- Kontumace (blok 31): zápas, který hráč nedohrál (vzdal, vypršel mu čas, nebo ho vůbec nezačal), uvidí v rozpisu, až je rozhodnutý
    -- (dál už se hrát nedá) – s vlastními uloženými odpověďmi a se soupeřovými
    if m.winner is null and not exists (select 1 from public.tournament_results tr where tr.match_id = m.id and tr.user_id = uid and tr.finished_at is not null) then
        raise exception 'Rozpis otázek uvidíš, až zápas dohraješ.' using errcode = '42501';
    end if;
    rival := case when m.p1 = uid then m.p2 else m.p1 end;
    open_rival := m.winner is not null
        or exists (select 1 from public.tournament_results tr where tr.match_id = m.id and tr.user_id = rival and tr.finished_at is not null);
    return query
        select a.user_id, a.idx, a.correct, a.points, public.answer_shown(a.answer, a.user_id = uid), a.hints::integer, a.ms
        from public.tournament_answers a
        where a.match_id = m.id and (a.user_id = uid or (a.user_id = rival and open_rival))
        order by a.user_id, a.idx
        limit 20;
end;
$$;

-- Odpovědi hráčů z pořadí dne po otázkách (nejvýš 10 hráčů); cizí jen tomu, kdo kvíz toho dne dohrál, nebo za minulé dny
create or replace function public.daily_quiz_details(for_day date, players uuid[])
returns table (user_id uuid, idx integer, correct boolean, points integer, answer text, hints integer, ms integer)
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := public.daily_quiz_today();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if for_day is null or for_day > d or players is null or cardinality(players) > 10 then raise exception 'Neplatný dotaz.' using errcode = '22023'; end if;
    if exists (select 1 from unnest(players) p where p <> uid) and for_day = d
        and not exists (select 1 from public.daily_quiz_results r where r.user_id = uid and r.day = d and (r.finished_at is not null or r.answered >= 10)) then
        raise exception 'Odpovědi ostatních uvidíš, až dnešní kvíz dohraješ.' using errcode = '42501';
    end if;
    return query
        select a.user_id, a.idx, a.correct, a.points, public.answer_shown(a.answer, a.user_id = uid), a.hints::integer, a.ms
        from public.daily_quiz_answers a
        where a.day = for_day and a.user_id = any(players)
        order by a.user_id, a.idx
        limit 100;
end;
$$;

-- ===== 103: Míchání balíčků před Odvetou (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.25) a sprosté psané odpovědi — ZAČÁTEK BLOKU =====
-- Přepisuje z bloku 102: duel_begin, duel_offer, duel_again, duel_pulse a duel_rematch.
-- Odveta: oba ji musí chtít do 60 s po hře (again_at). Kdo ji zmáčkne, hned míchá. Jakmile ji chtějí oba, běží společných 60 s (mix_until).
-- - Hrát = hotovo (again_new true = nový balíček, false = minulý, null = ještě míchá). Hra vznikne, jakmile dají Hrát oba, jinak 5 s po konci
--   míchání, ať stihne dorazit výběr, který telefon poslal na poslední chvíli. Založí ji kterékoli volání (duel_pulse, duel_rematch,
--   duel_rematch_ready) pod stejným zámkem duel:par jako ostatní hry, a jen jednou.
-- - Nový balíček ověřuje Edge Function voláním balicek jako před každou hrou a uloží ho do duel_offers. Do odvety platí, jen když je ověřený až
--   po hře, se stejnou nabídkou karet a pro engine, na kterém se hrálo. Jinak se hraje s minulým. Když mezitím vyšly nové karty, míchat nejde.
-- - Semínko nabídky půjčených karet se pamatuje u hráče ve hře (seed) a během odvety se nabídka nemění, takže minulý balíček jde načíst.
-- - Kdo odejde (left_at: tlačítko, 30 s ticha, jiná hra, hledání soupeře), ukončí odvetu oběma. Blokace a zavřený provoz také. Soupeř vidí
--   jen, že odešel, a u míchání jen hotovo nebo ještě ne. Jestli se balíček změnil, nikde není.
-- - Starší telefon volá duel_rematch bez p_michat. Bere se jako hotový s minulým balíčkem a mlčení se u něj nehlídá, jako v bloku 102.
alter table public.duel_games add column if not exists mix_until timestamptz; -- do kdy se před odvetou míchá, null = ještě ji nechtějí oba
alter table public.duel_players add column if not exists seed text; -- nabídka karet, ze které je balíček
alter table public.duel_players add column if not exists again_mix boolean not null default false; -- telefon umí míchat před odvetou
alter table public.duel_players add column if not exists again_new boolean; -- Hrát před odvetou: true s novým balíčkem, false s minulým. Po založení hry podle skutečnosti
alter table public.duel_players add column if not exists left_at timestamptz; -- kdy z odvety odešel

-- Hra začne: balíčky jsou použité, hledání a vlastní čekající pozvánky končí. Přepisuje blok 102 (nově si pamatuje nabídku karet)
create or replace function public.duel_begin(p_game uuid) returns void
language plpgsql set search_path = public as $$
declare at timestamptz := public.duel_now(); ids uuid[];
begin
    update public.duel_games set status = 'nova', confirm_until = null, changed_at = at where id = p_game;
    select array_agg(p.user_id) into ids from public.duel_players p where p.game_id = p_game;
    update public.duel_players p set seed = o.seed from public.duel_offers o where p.game_id = p_game and o.user_id = p.user_id;
    update public.duel_offers set used_at = at where user_id = any (ids);
    delete from public.duel_queue where user_id = any (ids);
    update public.duel_invites set status = 'zrusena' where from_id = any (ids) and status = 'ceka';
    update public.duel_motory m set used_at = at from public.duel_games g where g.id = p_game and m.otisk = g.motor;
end;
$$;

-- Míchá hráč před odvetou? Do té doby se mu nabídka karet nezmění
create or replace function public.duel_again_open(p_uid uuid) returns boolean
language sql stable set search_path = public as $$
    select exists (select 1 from public.duel_players p join public.duel_games g on g.id = p.game_id join public.duel_players f on f.game_id = p.game_id and f.side = 1 - p.side
        where p.user_id = p_uid and p.again_at is not null and p.again_mix and p.left_at is null and f.left_at is null and g.status = 'konec' and g.next_game is null
            and public.duel_now() < coalesce(g.mix_until + interval '35 seconds', g.ended_at + interval '60 seconds'))
$$;
-- Semínko nabídky půjčených a dalších karet. Nová nabídka je až po odehrané hře, zrušením přípravy se lepší nevylosuje. Se stejnou
-- nabídkou jde hrát znovu (balíček z minula). hotovo = balíček už server ověřil. Přepisuje blok 102 (nově drží nabídku i při míchání před odvetou)
create or replace function public.duel_offer(p_new boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); o public.duel_offers; at timestamptz := public.duel_now();
begin
    perform public.duel_check(uid);
    insert into public.duel_offers (user_id, seed, created_at) values (uid, replace(gen_random_uuid()::text, '-', ''), at) on conflict (user_id) do nothing;
    if p_new and not public.duel_again_open(uid) then
        update public.duel_offers set seed = replace(gen_random_uuid()::text, '-', ''), created_at = at, used_at = null, side = null, level = null, motor = null, saved_at = null
        where user_id = uid and used_at is not null;
    end if;
    select * into o from public.duel_offers d where d.user_id = uid;
    return jsonb_build_object('seminko', o.seed, 'pouzita', o.used_at is not null, 'hotovo', o.side is not null and o.saved_at > at - interval '1 hour', 'motor', o.motor);
end;
$$;

-- Jde před odvetou míchat? Nový balíček server ověřuje proti enginu, který právě platí, a hra jela na g.motor. false = od začátku hry se
-- použil novější engine, takže mezitím vyšly nové karty
create or replace function public.duel_mix_ok(g public.duel_games) returns boolean
language sql stable set search_path = public as $$
    select not exists (select 1 from public.duel_motory m join public.duel_motory mine on mine.otisk = g.motor where m.created_at > mine.created_at and m.used_at > g.created_at)
$$;
-- Kdo odvetu chtěl a už tu není: smazaný účet, jiná hra, hledání soupeře, nebo 30 s ticha (p_quiet = hlídat i ticho)
create or replace function public.duel_again_gone(p public.duel_players, p_quiet boolean) returns boolean
language sql stable set search_path = public as $$
    select p.again_at is not null and (p.user_id is null or (p_quiet and p.again_mix and p.seen_at < public.duel_now() - interval '30 seconds')
        or exists (select 1 from public.duel_players o where o.user_id = p.user_id and o.active)
        or exists (select 1 from public.duel_queue q where q.user_id = p.user_id and q.seen_at > public.duel_now() - interval '30 seconds'))
$$;
-- Nový balíček do odvety: jen ověřený po hře, ze stejné nabídky a pro stejnou verzi karet. null = hraje se s minulým
create or replace function public.duel_again_side(g public.duel_games, p public.duel_players) returns jsonb
language sql stable set search_path = public as $$
    select o.side from public.duel_offers o
    where p.again_new is distinct from false and o.user_id = p.user_id and o.motor = g.motor and o.seed = coalesce(p.seed, o.seed) and o.saved_at >= g.ended_at
$$;
-- Co se má s odvetou stát, než dostane odpověď hráč na straně p_side: 'ja', 'on' nebo 'oba' = kdo z ní vypadl, 'hra' = začíná, null = nic
create or replace function public.duel_again_todo(p_game uuid, p_side smallint) returns text
language plpgsql stable set search_path = public as $$
declare g public.duel_games; me public.duel_players; foe public.duel_players; a boolean; b boolean; at timestamptz := public.duel_now();
begin
    select * into g from public.duel_games x where x.id = p_game;
    if g.status is distinct from 'konec' or g.next_game is not null or (g.mix_until is null and g.ended_at < at - interval '60 seconds') then return null; end if;
    select * into me from public.duel_players p where p.game_id = p_game and p.side = p_side;
    select * into foe from public.duel_players p where p.game_id = p_game and p.side = 1 - p_side;
    if me.left_at is not null or foe.left_at is not null or (me.again_at is null and foe.again_at is null) then return null; end if;
    a := public.duel_again_gone(me, false);
    b := public.duel_again_gone(foe, true);
    if a or b then return case when a and b then 'oba' when a then 'ja' else 'on' end; end if;
    if g.mix_until is null then return null; end if;
    if public.is_blocked(me.user_id, foe.user_id) or not public.duel_access(me.user_id) or not public.duel_access(foe.user_id) or public.duel_full() then return 'oba'; end if;
    if (me.again_new is not null and foe.again_new is not null) or at >= g.mix_until + interval '5 seconds' or not public.duel_mix_ok(g) then return 'hra'; end if;
    return null;
end;
$$;
-- Provede to. Volající musí držet zámek duel:par, proto hra nevznikne dvakrát a hráč nedostane dvě hry naráz
create or replace function public.duel_again_step(p_game uuid, p_side smallint) returns void
language plpgsql set search_path = public as $$
declare what text; g public.duel_games; a public.duel_players; b public.duel_players; gid uuid; sides jsonb[];
begin
    what := public.duel_again_todo(p_game, p_side);
    if what = 'hra' then
        select * into g from public.duel_games x where x.id = p_game;
        select * into a from public.duel_players p where p.game_id = p_game and p.side = 0;
        select * into b from public.duel_players p where p.game_id = p_game and p.side = 1;
        sides := array[public.duel_again_side(g, a), public.duel_again_side(g, b)];
        gid := public.duel_make(g.kind, g.motor, a.user_id, b.user_id, coalesce(sides[1], a.setup), coalesce(sides[2], b.setup), true, true, (1 - g.first)::smallint, p_game);
        update public.duel_players set again_new = sides[side + 1] is not null where game_id = p_game;
        update public.duel_players n set seed = coalesce(o.seed, n.seed) from public.duel_players o where n.game_id = gid and o.game_id = p_game and o.side = n.side;
        update public.duel_games set next_game = gid where id = p_game;
    elsif what is not null then
        update public.duel_players set left_at = public.duel_now() where game_id = p_game and (what = 'oba' or side = case what when 'ja' then p_side else 1 - p_side end);
    end if;
end;
$$;

-- Odveta očima jedné strany: ja a on = kdo ji chce, do = kolik ms zbývá na přijetí, michani = { do, ja, on } (konec míchání a kdo má hotovo,
-- null = nemíchá se), michat = jde sestavit nový balíček, odesel = soupeř odešel, hra = nová hra, novy = vznikla s mým
-- novým balíčkem (o soupeřově se nic neposílá). Kdo ji chtěl a má ja false, vypadl z ní sám
-- (dlouho se neozval, blokace, zavřený provoz). Přepisuje blok 102
create or replace function public.duel_again(g public.duel_games, p_side smallint) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('ja', me.again_at is not null and me.left_at is null, 'on', foe.again_at is not null and foe.left_at is null,
        'do', case when me.left_at is null and foe.left_at is null then greatest(0, 60000 - (public.duel_ms(public.duel_now()) - public.duel_ms(g.ended_at))) else 0 end,
        'michani', case when g.mix_until is not null and g.next_game is null and me.left_at is null and foe.left_at is null then jsonb_build_object(
            'do', greatest(0, public.duel_ms(g.mix_until) - public.duel_ms(public.duel_now())), 'ja', me.again_new is not null, 'on', foe.again_new is not null) end,
        'michat', public.duel_mix_ok(g), 'odesel', foe.left_at is not null and me.left_at is null, 'hra', g.next_game,
        'novy', case when g.next_game is not null then me.again_new end)
    from public.duel_players me join public.duel_players foe on foe.game_id = me.game_id and foe.side = 1 - me.side
    where me.game_id = g.id and me.side = p_side
$$;

-- Chci odvetu, začíná ten druhý. p_michat = telefon umí míchat balíček. Starší telefon parametr nepošle a hraje s minulým
drop function if exists public.duel_rematch(uuid);
create or replace function public.duel_rematch(p_game uuid, p_michat boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games; me public.duel_players; foe public.duel_players; at timestamptz; mix boolean := coalesce(p_michat, false);
begin
    perform public.duel_check(uid, true);
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    at := public.duel_now();
    select * into g from public.duel_games x where x.id = p_game;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid;
    if not found then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
    if g.next_game is not null then return public.duel_again(g, me.side); end if;
    if me.again_at is null then
        select * into foe from public.duel_players p where p.game_id = p_game and p.side = 1 - me.side;
        if foe.left_at is not null then perform public.duel_error('pryc', 'Soupeř už odešel.'); end if;
        if g.status <> 'konec' or g.ended_at < at - interval '60 seconds' or me.left_at is not null or foe.user_id is null or me.setup is null or public.is_blocked(uid, foe.user_id)
            or exists (select 1 from public.duel_players p where p.user_id in (uid, foe.user_id) and p.active) then
            perform public.duel_error('pryc', 'Na odvetu už je pozdě.');
        end if;
        -- Kdyby si hráč mezitím jinde vylosoval novou nabídku karet, vrátí se ta z dohrané hry, jinak by minulý balíček nešel načíst
        if mix then
            update public.duel_offers set seed = me.seed, side = null, level = null, motor = null, saved_at = null, used_at = at where user_id = uid and seed <> me.seed;
        end if;
        delete from public.duel_queue where user_id = uid;
        update public.duel_players set again_at = at, again_mix = mix, again_new = case when mix then null else false end where game_id = p_game and side = me.side;
        -- Starší telefon se minutu po hře přestane ptát, do té doby proti němu hra musí vzniknout
        if foe.again_at is not null then
            update public.duel_games set mix_until = least(at + interval '60 seconds', case when not mix or not foe.again_mix then g.ended_at + interval '55 seconds' end) where id = p_game;
        end if;
    end if;
    perform public.duel_again_step(p_game, me.side);
    update public.duel_players set seen_at = at where game_id = p_game and side = me.side;
    select * into g from public.duel_games x where x.id = p_game;
    return public.duel_again(g, me.side);
end;
$$;
-- Hrát před odvetou = mám hotovo. p_novy = s balíčkem, který právě ověřila Edge Function (balicek), jinak s minulým. Jde to i dřív, než odvetu
-- přijme soupeř, a znovu, platí poslední volba
create or replace function public.duel_rematch_ready(p_game uuid, p_novy boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games; me public.duel_players;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    select * into g from public.duel_games x where x.id = p_game;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid;
    if not found then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
    if g.next_game is null and me.left_at is null then
        if me.again_at is null then perform public.duel_error('pryc', 'Na odvetu už je pozdě.'); end if;
        update public.duel_players set again_new = coalesce(p_novy, false) where game_id = p_game and side = me.side;
        perform public.duel_again_step(p_game, me.side);
        update public.duel_players set seen_at = public.duel_now() where game_id = p_game and side = me.side;
        select * into g from public.duel_games x where x.id = p_game;
    end if;
    return public.duel_again(g, me.side);
end;
$$;
-- Hráč z odvety odešel, nebo o ni nestojí (zavřel okno výsledku). Nic se nezapočítá. Když už hra vznikla, vrátí ji
create or replace function public.duel_rematch_leave(p_game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games; me public.duel_players;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    select * into g from public.duel_games x where x.id = p_game;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid;
    if not found then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
    if g.status = 'konec' and g.next_game is null then
        update public.duel_players set left_at = public.duel_now() where game_id = p_game and side = me.side and left_at is null;
    end if;
    return public.duel_again(g, me.side);
end;
$$;
-- Je něco nového? Volá hráč ve hře každé 3 s (pristi). p_ver = poslední verze, kterou telefon zná (0 = žádná). Vrací:
--   { stav, ver, zpravy: [{ ver, stari, m }] (co se stalo od p_ver, stari = před kolika ms), skok (něco chybí, zpravy jsou jen hotový stav),
--     pozde (termín vypršel, telefon má zavolat Edge Function), ticho (kolik ms se soupeř neozval), jinde (hraje se na jiném zařízení),
--     potvrdit (nalezený soupeř čeká na Hrát, do = ms), vysledek a odveta po hře, pristi }
-- Dotaz funkci na serveru nespouští a nepočítá se do limitu volání. Doručené zprávy se tím mažou.
-- Přepisuje blok 102: po hře dotaz posune i odvetu (kdo z ní odešel, začátek hry). Zámek si bere, jen když se má něco stát, a dřív než řádky
create or replace function public.duel_pulse(p_game uuid, p_ver integer default 0, p_device text default null, p_take boolean default false, p_background boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid(); at timestamptz := public.duel_now();
    g public.duel_games; me public.duel_players; foe public.duel_players;
    dev text := left(p_device, 60); known integer := greatest(0, coalesce(p_ver, 0));
    out jsonb; list jsonb; n integer; jump boolean := false; ask jsonb := public.duel_set('ptej');
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid;
    if not found then
        if exists (select 1 from public.duel_games x where x.id = p_game) then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
        return jsonb_build_object('stav', 'neni');
    end if;
    if dev is not null and me.device is not null and me.device <> dev and not coalesce(p_take, false) then
        select * into g from public.duel_games x where x.id = p_game;
        return jsonb_build_object('stav', g.status, 'ver', g.ver, 'jinde', true, 'pristi', ask -> 'pozadi');
    end if;
    if public.duel_again_todo(p_game, me.side) is not null then
        perform pg_advisory_xact_lock(hashtext('duel:par'));
        perform public.duel_again_step(p_game, me.side);
    end if;
    update public.duel_players set seen_at = at, device = coalesce(dev, device) where game_id = p_game and side = me.side;
    delete from public.duel_events e where e.game_id = p_game and e.side = me.side and e.ver <= known;
    select * into g from public.duel_games x where x.id = p_game;
    select * into foe from public.duel_players p where p.game_id = p_game and p.side = 1 - me.side;
    out := jsonb_build_object('stav', g.status, 'ver', g.ver, 'strana', me.side, 'jinde', false,
        'pristi', case when coalesce(p_background, false) then ask -> 'pozadi' when g.status = 'hraje' and g.turn = me.side then ask -> 'tah' else ask -> 'ceka' end);
    if g.status = 'ceka' then
        return out || jsonb_build_object('potvrdit', not me.ok, 'do', greatest(0, public.duel_ms(g.confirm_until) - public.duel_ms(at)));
    end if;
    if g.ver > known then
        select coalesce(jsonb_agg(jsonb_build_object('ver', e.ver, 'stari', greatest(0, public.duel_ms(at) - public.duel_ms(e.created_at)), 'm', e.msg) order by e.ver), '[]'::jsonb), count(*)
        into list, n from public.duel_events e where e.game_id = p_game and e.side = me.side and e.ver <= g.ver;
        -- Chybí-li některá verze (první otevření, druhý telefon, ztracená odpověď), přijde jen hotový stav bez animací
        if known = 0 or n <> g.ver - known then
            jump := true;
            select p.view into me.view from public.duel_players p where p.game_id = p_game and p.side = me.side;
            list := case when me.view is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('ver', (me.view ->> 'ver')::integer, 'stari', greatest(0, public.duel_ms(at) - public.duel_ms(g.changed_at)), 'm', me.view)) end;
        end if;
        out := out || jsonb_build_object('zpravy', list, 'skok', jump);
    end if;
    if g.status = 'hraje' then
        out := out || jsonb_build_object('pozde', at > g.deadline + interval '3 seconds', 'ticho', case when foe.user_id is null then 600000 else greatest(0, public.duel_ms(at) - public.duel_ms(foe.seen_at)) end);
    elsif g.status in ('konec', 'zrusena') then
        out := out || jsonb_build_object('vysledek', public.duel_result(g, me.side), 'odveta', case when g.status = 'konec' then public.duel_again(g, me.side) end);
    end if;
    return out;
end;
$$;

-- ----- Sprosté psané odpovědi v Rozpisu otázek (docs/sovicka/99-sprosta-slova.md) -----
-- Text odpovědi, jak ho v rozpisu uvidí volající (challenge_details, tournament_details, daily_quiz_details). Vlastní odpověď vidí hráč celou,
-- u cizí se místo vyloženě sprostého textu pošle null: aplikace pak ukáže Špatně, u uznané odpovědi správnou odpověď ze zadání. Uložený
-- text, správnost ani body se nemění
create or replace function public.answer_shown(p_answer text, p_mine boolean) returns text
language sql immutable set search_path = public as $$
    select case when p_answer is null or p_mine or not public.slova_spatne(p_answer) then p_answer end
$$;

-- ----- Oprávnění -----
revoke all on function public.duel_again_open(uuid), public.duel_mix_ok(public.duel_games), public.duel_again_gone(public.duel_players, boolean),
    public.duel_again_side(public.duel_games, public.duel_players), public.duel_again_todo(uuid, smallint), public.duel_again_step(uuid, smallint),
    public.answer_shown(text, boolean) from public, anon, authenticated;
revoke all on function public.duel_rematch(uuid, boolean), public.duel_rematch_ready(uuid, boolean), public.duel_rematch_leave(uuid) from public, anon;
grant execute on function public.duel_rematch(uuid, boolean), public.duel_rematch_ready(uuid, boolean), public.duel_rematch_leave(uuid) to authenticated;
-- ===== 103: Míchání balíčků před Odvetou a sprosté psané odpovědi — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 103 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
