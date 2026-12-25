-- Aktualizace databáze ze schématu 111 na 112 (Skládačka dne: 25 dílků a prohazování v pořadí dne).
-- Obsahuje jen změny oproti schématu 111: omezení tabulky minigame_results, funkce minigame_is_best a minigame_submit a verzi (112).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 112.

alter table public.minigame_results drop constraint if exists minigame_results_values;
alter table public.minigame_results add constraint minigame_results_values check (
    (game = 'sorting' and value between 1 and 200 and variant ~ '^[a-z0-9-]{1,40}$')
    or (game = 'puzzle' and value between 1 and 2000 and (variant ~ '^[a-z]{1,12}-z(16|25):Q[0-9]{1,12}$'
        or (variant ~ '^[a-z]{1,12}-d25:Q[0-9]{1,12}$' and value >= 25) or (variant ~ '^[a-z]{1,12}:Q[0-9]{1,12}$' and value >= 16)))
    or (game = 'vahy' and value between 0 and 100003999 and variant ~ '^[a-z0-9-]{1,30}:[0-9]{1,5}$')
    or (game in ('hadej-co', 'hadej-kde') and value between 0 and 1999999 and variant ~ '^Q[0-9]{1,10}$'));

create or replace function public.minigame_is_best(p_game text, p_value integer, p_variant text) returns boolean
language sql immutable as $$
    select case when p_game = 'vahy' then p_variant ~ '^[a-z0-9-]{1,30}:[0-9]{1,5}$' and p_value / 10000 <= split_part(p_variant, ':', 2)::integer + 20
        when p_game in ('hadej-co', 'hadej-kde') then p_value < 1000000
        -- Skládačka (schéma 112): z dílků tah na dílek, při prohazování nejvýš o tah méně, než je čtverců
        when p_game = 'puzzle' then p_value <= case when p_variant ~ '-z25:' then 24 when p_variant ~ '-z16:' then 15 when p_variant ~ '-d25:' then 25 else 16 end
        else p_value = public.minigame_best_value(p_game) end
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
        or (p_game = 'puzzle' and (p_value < 1 or p_value > 2000 or p_variant !~ '^[a-z]{1,12}(-d25|-z16|-z25)?:Q[0-9]{1,12}$'
            or (p_variant ~ '-d25:' and p_value < 25) or (p_variant !~ '-' and p_value < 16)))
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

-- 112: pořadí Skládačky dne zná 25 dílků a prohazování (varianty -d25, -z16, -z25): omezení minigame_results_values, minigame_submit
--     a minigame_is_best v bloku 53, viz docs/sovicka/116-skladacka-dilky.md.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 112 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
