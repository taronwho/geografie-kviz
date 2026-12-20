-- Aktualizace databáze ze schématu 88 na 89 (pořadí dne v hádankách Hádej, co jsem a Hádej, kde jsem).
-- Obsahuje celý blok 53 (pořadí dne v minihrách) ve znění schématu 89: omezení minigame_results_values, minigame_submit, minigame_board,
-- minigame_friends a minigame_is_best berou i hry 'hadej-co' a 'hadej-kde', a nový blok 89 s popisem. Data ani tabulky se nemění.
-- Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 89.

-- ===== 53: Pořadí dne v Řazení dne a Skládačce dne (minigame-rank.js) =====
-- (Od schématu 87 i Váhy dne, blok 87, od schématu 89 i hádanky dne Hádej, co jsem a Hádej, kde jsem, blok 89.)
-- Obě minihry dne jsou stejné pro všechny; přihlášený hráč po dohrání pošle jedno číslo: Řazení dne počet pokusů do správného pořadí
-- (1–200), Skládačka dne počet tahů (4 × 4 dílky: 16–2000, každé položení je tah). variant = co přesně hrál: u Řazení vlastnost dne
-- (id ze sorting.js), u Skládačky varianta a stát ('flag:Q…' / 'outline:Q…'; bez internetu se místo vlajky skládá obrys). Pořadí se počítá
-- jen mezi hráči se stejnou variantou (jiný obrázek není stejně těžký), ostatní se jen spočítají ('other'). Jeden řádek na hráče, hru a den:
-- první odeslaný výsledek platí, další (druhé zařízení, synchronizace bonus-sync.js) se jen vrátí. Den určuje server (Praha): dnešek,
-- po půlnoci do 1:00 ještě včerejšek (hra dohraná těsně před půlnocí). Tabulku hráč jen čte (svůj řádek), zapisuje jen minigame_submit.
-- Pořadí dne (minigame_board, minigame_friends) za kterýkoli den od 1. 11. 2026 (archiv, blok 88) jen s veřejnými údaji profilu. Smazání účtu řádky smaže s profilem
-- (on delete cascade), export_my_data je má v 'minihry_dne'.
create table if not exists public.minigame_results (
    game text not null,
    day date not null,
    user_id uuid not null references public.profiles (id) on delete cascade,
    value integer not null,
    variant text not null,
    created_at timestamptz not null default now(),
    primary key (user_id, game, day)
);
-- Schéma 87: hodnota je integer (Váhy dne v ní mají přesnost, zvážení i čas, viz blok 87); na integeru nic neudělá
alter table public.minigame_results alter column value type integer;
alter table public.minigame_results drop constraint if exists minigame_results_values;
alter table public.minigame_results add constraint minigame_results_values check (
    (game = 'sorting' and value between 1 and 200 and variant ~ '^[a-z0-9-]{1,40}$')
    or (game = 'puzzle' and value between 16 and 2000 and variant ~ '^(flag|outline):Q[0-9]{1,12}$')
    or (game = 'vahy' and value between 0 and 100003999 and variant ~ '^[a-z0-9-]{1,30}:[0-9]{1,5}$')
    or (game in ('hadej-co', 'hadej-kde') and value between 0 and 1999999 and variant ~ '^Q[0-9]{1,10}$'));
create index if not exists minigame_results_day on public.minigame_results (game, day, variant, value, created_at);
alter table public.minigame_results enable row level security;
drop policy if exists "minihry dne: vlastní řádky" on public.minigame_results;
create policy "minihry dne: vlastní řádky" on public.minigame_results for select to authenticated using (user_id = auth.uid());
revoke all on public.minigame_results from anon, authenticated;
grant select on public.minigame_results to authenticated;

-- Den miniher (Praha); čas z mystery_now (testy ho nastaví přes mudrlant.test_now)
create or replace function public.minigame_today() returns date
language sql stable set search_path = public as $$
    select (public.mystery_now() at time zone 'Europe/Prague')::date
$$;
-- Nejlepší možný výsledek (napoprvé / bez chybného tahu); Váhy ho mají v každé variantě jiný (minigame_is_best)
create or replace function public.minigame_best_value(p_game text) returns integer
language sql immutable as $$
    select case p_game when 'sorting' then 1 when 'puzzle' then 16 else null end
$$;
-- Výsledek „napoprvé“ (first v pořadí): u Váh Trefa, tedy odchylka (value / 10000 v setinách procenta) nejvýš o 0,2 procentního bodu
-- horší než nejlepší možná odchylka dne, kterou nese varianta za dvojtečkou (schéma 87); u hádanek dne vyřešeno (hodnota pod 1 000 000, schéma 89)
create or replace function public.minigame_is_best(p_game text, p_value integer, p_variant text) returns boolean
language sql immutable as $$
    select case when p_game = 'vahy' then p_variant ~ '^[a-z0-9-]{1,30}:[0-9]{1,5}$' and p_value / 10000 <= split_part(p_variant, ':', 2)::integer + 20
        when p_game in ('hadej-co', 'hadej-kde') then p_value < 1000000
        else p_value = public.minigame_best_value(p_game) end
$$;
-- Můj výsledek s místem mezi hráči stejné varianty (místo = počet lepších + 1, stejný výsledek = stejné místo)
create or replace function public.minigame_json(r public.minigame_results) returns jsonb
language sql stable set search_path = public as $$
    select case when r.user_id is null then null else jsonb_build_object('day', r.day, 'value', r.value, 'variant', r.variant,
        'rank', 1 + (select count(*) from public.minigame_results o where o.game = r.game and o.day = r.day and o.variant = r.variant and o.value < r.value)) end
$$;

-- Odeslání výsledku: odeslání podruhé nic nezmění a vrátí uložený výsledek
create or replace function public.minigame_submit(p_game text, for_day date, p_value integer, p_variant text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); now_prague timestamp := public.mystery_now() at time zone 'Europe/Prague'; d date := now_prague::date; r public.minigame_results;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_game is null or p_game not in ('sorting', 'puzzle', 'vahy', 'hadej-co', 'hadej-kde') then raise exception 'Neznámá minihra.' using errcode = '22023'; end if;
    if for_day is null or not (for_day = d or (for_day = d - 1 and now_prague::time < time '01:00')) then
        raise exception 'Výsledek se dá poslat jen za dnešní den.' using errcode = '22023';
    end if;
    if p_value is null or p_variant is null or length(p_variant) > 40
        or (p_game = 'sorting' and (p_value < 1 or p_value > 200 or p_variant !~ '^[a-z0-9-]{1,40}$'))
        or (p_game = 'puzzle' and (p_value < 16 or p_value > 2000 or p_variant !~ '^(flag|outline):Q[0-9]{1,12}$'))
        or (p_game = 'vahy' and (p_value < 0 or p_value > 100003999 or p_variant !~ '^[a-z0-9-]{1,30}:[0-9]{1,5}$'))
        or (p_game in ('hadej-co', 'hadej-kde') and (p_value < 0 or p_value > 1999999 or p_variant !~ '^Q[0-9]{1,10}$')) then
        raise exception 'Neplatný výsledek.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.profiles where id = uid) then raise exception 'Profil neexistuje.' using errcode = '42501'; end if;
    insert into public.minigame_results (game, day, user_id, value, variant) values (p_game, for_day, uid, p_value, p_variant)
    on conflict (user_id, game, day) do nothing;
    select * into r from public.minigame_results m where m.user_id = uid and m.game = p_game and m.day = for_day;
    return public.minigame_json(r);
end;
$$;

-- Varianta, ve které se pořadí ukazuje: moje, jinak nejčastější toho dne (při shodě abecedně první)
create or replace function public.minigame_group(p_game text, d date, uid uuid) returns text
language sql stable set search_path = public as $$
    select coalesce(
        (select m.variant from public.minigame_results m where m.user_id = uid and m.game = p_game and m.day = d),
        (select m.variant from public.minigame_results m where m.game = p_game and m.day = d group by m.variant order by count(*) desc, m.variant limit 1))
$$;

-- Pořadí dne: hráči mé varianty (players), kolik hrálo jinou (other), kolik to dalo nejlépe možně (first, first_pct), nejlepší výsledek,
-- můj výsledek s místem a nejlepších 10 (při shodě dřívější odeslání výš)
create or replace function public.minigame_board(p_game text, for_day date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := public.minigame_today(); d date := coalesce(for_day, public.minigame_today()); grp text; mine public.minigame_results; result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_game is null or p_game not in ('sorting', 'puzzle', 'vahy', 'hadej-co', 'hadej-kde') then raise exception 'Neznámá minihra.' using errcode = '22023'; end if;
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
    if p_game is null or p_game not in ('sorting', 'puzzle', 'vahy', 'hadej-co', 'hadej-kde') then raise exception 'Neznámá minihra.' using errcode = '22023'; end if;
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

-- Pomocné funkce jen interně; hráč volá jen odeslání a pořadí (anon nic)
revoke all on function public.minigame_today(), public.minigame_best_value(text), public.minigame_is_best(text, integer, text), public.minigame_json(public.minigame_results),
    public.minigame_group(text, date, uuid) from public, anon, authenticated;
revoke all on function public.minigame_submit(text, date, integer, text), public.minigame_board(text, date), public.minigame_friends(text, date) from public, anon;
grant execute on function public.minigame_submit(text, date, integer, text), public.minigame_board(text, date), public.minigame_friends(text, date) to authenticated;
-- ===== 53: Pořadí dne v minihrách — KONEC BLOKU =====

-- ===== 89: Pořadí dne v hádankách Hádej, co jsem a Hádej, kde jsem (docs/sovicka/66-hadej.md) — ZAČÁTEK BLOKU =====
-- Hádanky dne ('hadej-co', 'hadej-kde') mají pořadí dne v minigame_results jako ostatní minihry dne (blok 53 výš je kvůli tomu upravený
-- na místě: omezení minigame_results_values, minigame_submit, minigame_board, minigame_friends a minigame_is_best berou i obě hádanky).
-- Hodnota (menší = lepší) skládá tři kritéria v pořadí důležitosti: value = (nevyřešeno ? 1 000 000 : 0) + body × 1000 + sekundy, kde body
-- jsou u Hádej, co jsem otázky a špatné tipy, u Hádej, kde jsem všechny tipy (0 až 999) a sekundy čas hry (0 až 999), tedy 0 až 1 999 999
-- (hadej.js rankValue). Varianta je věc nebo místo dne (Q…): pořadí je jen mezi hráči stejné hádanky. minigame_is_best u nich znamená
-- vyřešeno (pořadí to ukazuje jako first, „vyřešilo 40 %“). Jde spustit opakovaně.
-- ===== 89: Pořadí dne v hádankách — KONEC BLOKU =====

-- 89: pořadí dne v hádankách Hádej, co jsem a Hádej, kde jsem (minigame_results s hrami 'hadej-co' a 'hadej-kde'), viz blok 89.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 89 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
