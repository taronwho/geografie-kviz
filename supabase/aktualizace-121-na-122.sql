-- Aktualizace databáze ze schématu 121 na 122 (pořadí dne v Tajemné otázce; docs/sovicka/153-poradi-tajemne.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 121: místo hráče v mystery_stats, nová funkce mystery_board, postavička Komár v kravatě
-- za odznak Pět víkendů místo zrušeného psaní (unlock_catalog_more, oddíl 152) a verze schématu (122).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 122.

-- Jak si vedli ostatní: hráči s aspoň jedním tipem, kolik uhodlo (a procenta), nejrychlejší vyřešení (pražský čas), průměr nápověd
-- u úspěšných, můj výsledek a od schématu 122 moje místo v pořadí dne (rank jako v mystery_board, null = neuhodl jsem); dnešek až
-- po dořešení (jinak jen { day, hidden: true }). Bez jmen hráčů.
create or replace function public.mystery_stats(for_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := coalesce(for_day, public.mystery_today()); result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if not public.mystery_visible(uid, d) then return jsonb_build_object('day', d, 'hidden', true); end if;
    select jsonb_build_object(
        'day', d, 'hidden', false,
        'players', count(*),
        'solved', count(*) filter (where r.solved),
        'solved_pct', case when count(*) > 0 then round(100.0 * count(*) filter (where r.solved) / count(*))::integer else 0 end,
        'fastest', to_char(min(r.solved_at) at time zone 'Europe/Prague', 'FMHH24:MI'),
        'avg_clues', round(avg(r.clues) filter (where r.solved), 1),
        'me', (select jsonb_build_object('solved', m.solved, 'clues', m.clues, 'guesses', m.guesses, 'points', m.points,
                'solved_at', to_char(m.solved_at at time zone 'Europe/Prague', 'FMHH24:MI'))
            from public.mystery_results m where m.user_id = uid and m.day = d),
        'rank', (select 1 + (select count(*) from public.mystery_results o where o.day = d and o.solved
                and (o.points > m.points or (o.points = m.points and o.solved_at < m.solved_at)))::integer
            from public.mystery_results m where m.user_id = uid and m.day = d and m.solved)
    ) into result
    from public.mystery_results r where r.day = d;
    return result;
end;
$$;

-- Pořadí dne mezi všemi hráči (schéma 122): jen kdo uhodl, víc bodů je výš, při stejném počtu bodů rozhoduje dřívější čas vyřešení.
-- players = kolik hráčů tipovalo, solved = kolik uhodlo, top = nejlepších N (výchozí 50, nejvýš 100), me = moje místo, i když v top nejsem
-- (null = neuhodl jsem). Jen veřejné údaje profilu; dnešek až po dořešení, minulé dny nejvýš 30 zpět.
create or replace function public.mystery_board(for_day date default null, top_n integer default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := coalesce(for_day, public.mystery_today()); n integer := least(greatest(coalesce(top_n, 50), 1), 100); result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if not public.mystery_visible(uid, d) then return jsonb_build_object('day', d, 'hidden', true); end if;
    with ranked as (
        select r.user_id, r.clues, r.guesses, r.points, to_char(r.solved_at at time zone 'Europe/Prague', 'FMHH24:MI') as clock,
            (rank() over (order by r.points desc, r.solved_at))::integer as place,
            (row_number() over (order by r.points desc, r.solved_at, r.user_id))::integer as pos
        from public.mystery_results r where r.day = d and r.solved
    )
    select jsonb_build_object(
        'day', d, 'hidden', false,
        'players', (select count(*) from public.mystery_results r where r.day = d),
        'solved', (select count(*) from ranked),
        'top', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'solved', true, 'clues', k.clues, 'guesses', k.guesses,
                'points', k.points, 'solved_at', k.clock, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= n), '[]'::jsonb),
        'me', (select jsonb_build_object('rank', k.place, 'solved', true, 'clues', k.clues, 'guesses', k.guesses, 'points', k.points, 'solved_at', k.clock)
            from ranked k where k.user_id = uid)
    ) into result;
    return result;
end;
$$;

revoke all on function public.mystery_stats(date), public.mystery_board(date, integer) from public, anon;
grant execute on function public.mystery_stats(date), public.mystery_board(date, integer) to authenticated;

create or replace function public.unlock_catalog_more() returns table (cat text, item text, rule text)
language sql immutable set search_path = public as $$
    select * from (values
        ('avatars', 'vacice', 'level:10'), ('avatars', 'spisov', 'level:17'), ('avatars', 'pstros', 'badge:tema-sport-25'), ('avatars', 'koala', 'badge:bleskovka-12'),
        ('avatars', 'toust', 'badge:dnes-50'), ('avatars', 'krokod', 'badge:chyby-50'), ('avatars', 'brokol', 'badge:tydenni-cile-5'), ('avatars', 'netopy', 'badge:detektiv-7'),
        ('avatars', 'plamak', 'badge:kviz-perfekt-5'), ('avatars', 'vajko', 'badge:sazkar'), ('avatars', 'pizza', 'badge:vyhry-5'), ('avatars', 'jezek', 'badge:sberatel-50'),
        ('avatars', 'zirafa', 'level:31'), ('avatars', 'vydra', 'badge:preziti-35'), ('avatars', 'hroch', 'badge:tezke-50'), ('avatars', 'lama', 'badge:tema-hudba-100'),
        ('avatars', 'pavouk', 'badge:retezovka-10'), ('avatars', 'krava', 'badge:dobyvatel-3'), ('avatars', 'velbl', 'badge:boss-kapitan'), ('avatars', 'kapyba', 'gift'),
        ('avatars', 'zmrzl', 'gift'), ('avatars', 'kosatk', 'referral:pritel-3'), ('avatars', 'avokad', 'prestige:1'),
        -- č. 341–357
        ('avatars', 'ponozk', 'badge:vsestrannost-3'), ('avatars', 'mrak', 'badge:odhad-5'), ('avatars', 'priser', 'level:14'), ('avatars', 'zombie', 'badge:poznane-100'),
        ('avatars', 'kohout', 'badge:kviz-serie-14'), ('avatars', 'kostli', 'badge:tema-biologie-100'), ('avatars', 'havran', 'badge:tema-literatura-100'),
        ('avatars', 'holub', 'badge:sazky-v-rade-3'), ('avatars', 'medoj', 'badge:vyzvy-25'), ('avatars', 'buldok', 'badge:turnaj-semifinale'),
        ('avatars', 'nosoro', 'badge:vyhry-v-rade-5'), ('avatars', 'duch', 'badge:retezovka-30'), ('avatars', 'mumie', 'badge:tema-historie-600'),
        ('avatars', 'kocka', 'badge:boss-alchymista'), ('avatars', 'vlkodl', 'badge:boss-druid'), ('avatars', 'krysa', 'badge:zlatokop-50'), ('avatars', 'dynak', 'gift'),
        -- č. 379–408 (absurdní postavičky)
        ('avatars', 'kafe', 'level:6'), ('avatars', 'holubz', 'badge:mapa-5'), ('avatars', 'kachna', 'badge:serad-5'), ('avatars', 'slepic', 'badge:zalozene-1'),
        ('avatars', 'nuget', 'badge:rada-5'), ('avatars', 'kaktik', 'referral:novacek,pritel-1'), ('avatars', 'husa', 'badge:turnaj-postupy-1'),
        ('avatars', 'tousto', 'level:22'), ('avatars', 'racek', 'badge:kviz-dne-10'), ('avatars', 'sandal', 'badge:tema-zemepis-100'),
        ('avatars', 'aligat', 'badge:tema-geologie-100'), ('avatars', 'zralok', 'badge:tema-film-100'), ('avatars', 'snob', 'badge:tema-umeni-100'),
        ('avatars', 'rohlik', 'level:33'), ('avatars', 'komar', 'badge:vikend-kviz-5'), ('avatars', 'trpas', 'badge:bez-napovedy-100'),
        ('avatars', 'tchyne', 'badge:retezovka-cela-5'), ('avatars', 'kuryr', 'level:45'), ('avatars', 'kocov', 'badge:serie-60'), ('avatars', 'gauc', 'badge:dny-100'),
        ('avatars', 'podnaj', 'badge:dobyvatel-25'), ('avatars', 'upir', 'badge:boss-reziser'), ('avatars', 'plivak', 'badge:boss-rytir'),
        ('avatars', 'bricho', 'badge:boss-olympan'), ('avatars', 'papous', 'badge:boss-maestro'), ('avatars', 'syr', 'badge:vsechna-temata-1'),
        ('avatars', 'prd', 'gift'), ('avatars', 'jednor', 'gift'), ('avatars', 'kure', 'referral:pritel-10'), ('avatars', 'smrtka', 'prestige:2'), ('avatars', 'brokik', 'badge:tema-chemie-100'), ('avatars', 'zampio', 'badge:boss-amper'), ('avatars', 'chrest', 'badge:tema-mytologie-100'), ('avatars', 'celerb', 'badge:hvezdy-2'), ('avatars', 'candid', 'badge:uroven-20'), ('avatars', 'hrozny', 'badge:tema-fyzika-100'), ('avatars', 'sob', 'badge:odpovedi-500'), ('avatars', 'cocka', 'badge:tema-vlajky-100'), ('avatars', 'pazitk', 'badge:dokonale-7'), ('avatars', 'brusin', 'badge:zbehly-mytologie-5'), ('avatars', 'pivonk', 'badge:zbehly-biologie-5'), ('avatars', 'kaprad', 'badge:zbehly-zemepis-5'), ('avatars', 'husita', 'badge:zbehly-historie-5'), ('avatars', 'hermel', 'badge:perfektni-vyzvy-5'), ('avatars', 'krab', 'badge:tema-jidlo-100'),
        -- Robotí postavičky z Dobývání (look.js ROBOT_AVATARS): 'gift' = dar v účtu za porážky robotů (rewards.js noteRobots)
        ('avatars', 'rliska', 'gift'), ('avatars', 'rmedv', 'gift'), ('avatars', 'rkocka', 'gift'), ('avatars', 'rzelva', 'gift'),
        ('avatars', 'rchobo', 'gift'), ('avatars', 'rdrak', 'gift'), ('avatars', 'rkudla', 'gift'), ('avatars', 'rslon', 'gift'),
        ('avatars', 'rbouri', 'gift'), ('avatars', 'rstras', 'gift'), ('avatars', 'rpanen', 'gift'), ('avatars', 'rhodin', 'gift'),
        ('avatars', 'rzubar', 'gift'), ('avatars', 'rhlub', 'gift'), ('avatars', 'rcert', 'gift'), ('avatars', 'rmor', 'gift'),
        ('avatars', 'rlout', 'gift'), ('avatars', 'rpauk', 'gift'), ('avatars', 'rklaun', 'gift'), ('avatars', 'rbrouk', 'gift'),
        ('avatars', 'rhrub', 'gift'), ('avatars', 'rlekar', 'gift'), ('avatars', 'rpest', 'gift'), ('avatars', 'rmask', 'gift'),
        ('avatars', 'rrez', 'gift'), ('avatars', 'rblaz', 'gift'), ('avatars', 'rtucn', 'gift'), ('avatars', 'rmudra', 'gift'),
        ('avatars', 'rmudrl', 'gift'), ('avatars', 'rsuper', 'gift')
    ) as t (cat, item, rule);
$$;
revoke all on function public.unlock_catalog_more() from public, anon, authenticated;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 122 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
