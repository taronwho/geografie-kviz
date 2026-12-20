-- Aktualizace databáze ze schématu 87 na 88 (archiv denních her: pořadí dne i za starší dny).
-- Obsahuje funkce chain_day_stats (blok 21), minigame_board a minigame_friends (blok 53) ve znění schématu 88: čtou kterýkoli den
-- od 1. 11. 2026 do dneška (dřív jen 30 dní zpět), a nový blok 88 s popisem. Data, tabulky ani odesílání výsledků se nemění.
-- Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 88.

-- ===== Řetězovka dne (blok 21): pořadí dne =====
-- Jak si vedli ostatní za den (dnešek nebo kterýkoli minulý den od 1. 11. 2026, schéma 88 kvůli archivu denních her): počet hráčů, kolik dalo celý řetěz (a procenta), nejlepší body,
-- můj výsledek s místem a nejlepších 10 hráčů (místo podle bodů, při shodě dřívější odeslání výš)
create or replace function public.chain_day_stats(for_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := public.chain_today(); d date := coalesce(for_day, public.chain_today()); mine public.chain_results; result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if d > today or d < date '2026-11-01' then raise exception 'Pořadí Řetězovky je jen od 1. 11. 2026.' using errcode = '22023'; end if;
    select * into mine from public.chain_results c where c.user_id = uid and c.day = d;
    with ranked as (
        select c.user_id, c.links, c.score, c.rescued, c.created_at,
            (rank() over (order by c.score desc))::integer as place,
            (row_number() over (order by c.score desc, c.links desc, c.created_at, c.user_id))::integer as pos
        from public.chain_results c where c.day = d
    )
    select jsonb_build_object(
        'day', d,
        'players', (select count(*) from ranked),
        'full', (select count(*) from ranked where links = 7),
        'full_pct', coalesce((select round(100.0 * count(*) filter (where links = 7) / nullif(count(*), 0))::integer from ranked), 0),
        'best', coalesce((select max(score) from ranked), 0),
        'me', public.chain_json(mine),
        'top', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'links', k.links, 'score', k.score, 'rescued', k.rescued, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= 10), '[]'::jsonb)
    ) into result;
    return result;
end;
$$;
revoke all on function public.chain_day_stats(date) from public, anon;
grant execute on function public.chain_day_stats(date) to authenticated;

-- ===== 53: Pořadí dne v minihrách: pořadí dne a mezi přáteli =====
-- Pořadí dne: hráči mé varianty (players), kolik hrálo jinou (other), kolik to dalo nejlépe možně (first, first_pct), nejlepší výsledek,
-- můj výsledek s místem a nejlepších 10 (při shodě dřívější odeslání výš)
create or replace function public.minigame_board(p_game text, for_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := public.minigame_today(); d date := coalesce(for_day, public.minigame_today()); grp text; mine public.minigame_results; result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_game is null or p_game not in ('sorting', 'puzzle', 'vahy') then raise exception 'Neznámá minihra.' using errcode = '22023'; end if;
    if d > today or d < date '2026-11-01' then raise exception 'Pořadí je jen od 1. 11. 2026.' using errcode = '22023'; end if;
    grp := public.minigame_group(p_game, d, uid);
    select * into mine from public.minigame_results m where m.user_id = uid and m.game = p_game and m.day = d;
    with ranked as (
        select m.user_id, m.value, m.created_at,
            (rank() over (order by m.value))::integer as place,
            (row_number() over (order by m.value, m.created_at, m.user_id))::integer as pos
        from public.minigame_results m where m.game = p_game and m.day = d and m.variant = grp
    )
    select jsonb_build_object(
        'day', d, 'game', p_game,
        'players', (select count(*) from ranked),
        'other', (select count(*) from public.minigame_results m where m.game = p_game and m.day = d and m.variant is distinct from grp),
        'first', (select count(*) from ranked where public.minigame_is_best(p_game, value, grp)),
        'first_pct', coalesce((select round(100.0 * count(*) filter (where public.minigame_is_best(p_game, value, grp)) / nullif(count(*), 0))::integer from ranked), 0),
        'best', (select min(value) from ranked),
        'me', public.minigame_json(mine),
        'top', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'value', k.value, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= 10), '[]'::jsonb)
    ) into result;
    return result;
end;
$$;

-- Pořadí mezi přáteli (přijatá přátelství oběma směry) a mnou ve stejné variantě; friends = počet přátel, other = přátelé s jinou variantou
create or replace function public.minigame_friends(p_game text, for_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := public.minigame_today(); d date := coalesce(for_day, public.minigame_today()); grp text; result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_game is null or p_game not in ('sorting', 'puzzle', 'vahy') then raise exception 'Neznámá minihra.' using errcode = '22023'; end if;
    if d > today or d < date '2026-11-01' then raise exception 'Pořadí je jen od 1. 11. 2026.' using errcode = '22023'; end if;
    grp := public.minigame_group(p_game, d, uid);
    with circle as (
        select case when f.user_id = uid then f.friend_id else f.user_id end as id
        from public.friendships f where f.status = 'accepted' and uid in (f.user_id, f.friend_id)
    ), ranked as (
        select m.user_id, m.value,
            (rank() over (order by m.value))::integer as place,
            (row_number() over (order by m.value, m.created_at, m.user_id))::integer as pos
        from public.minigame_results m where m.game = p_game and m.day = d and m.variant = grp and (m.user_id = uid or m.user_id in (select id from circle))
    )
    select jsonb_build_object(
        'day', d, 'game', p_game,
        'friends', (select count(*) from circle),
        'other', (select count(*) from public.minigame_results m where m.game = p_game and m.day = d and m.variant is distinct from grp and m.user_id in (select id from circle)),
        'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'value', k.value, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= 200), '[]'::jsonb)
    ) into result;
    return result;
end;
$$;
revoke all on function public.minigame_board(text, date), public.minigame_friends(text, date) from public, anon;
grant execute on function public.minigame_board(text, date), public.minigame_friends(text, date) to authenticated;

-- ===== 88: Archiv denních her (docs/sovicka/65-archiv-dennich-her.md) — ZAČÁTEK BLOKU =====
-- Hráč si může zahrát minulé dny denních her (dnes-archiv.js) a po dohrání vidí, jak si ten den vedli ostatní. Pořadí dne Řetězovky
-- (chain_day_stats, blok 21 výš) a minihry dne (minigame_board a minigame_friends, blok 53 výš) proto čtou kterýkoli den od 1. 11. 2026
-- do dneška, dřív jen 30 dní zpět (obě místa jsou upravená na místě, data se nemažou). Odeslání výsledků (chain_submit, minigame_submit)
-- se nemění: výsledek z archivu se na server neposílá. Jde spustit opakovaně.
-- ===== 88: Archiv denních her — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 88 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
