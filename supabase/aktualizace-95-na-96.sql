-- Aktualizace databáze ze schématu 95 na 96 (pestré dárky za Čistý den a milníky série, docs/sovicka/77-cisty-den.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- čísla 96 (vyjmuto ze schema.sql): blok 96 (sloupce v, items a pk v clean_days, nová kontrola hodnot, funkce clean_day_items_ok,
-- clean_day_gifts, clean_day_pack_kind a clean_day_milestone_each_series, nové clean_day_json, claim_clean_day a clean_days_list)
-- a verzi schématu. Změněné místo v bloku 92 (stará kontrola hodnot se při opakovaném spuštění celého souboru už nevrací) nic
-- v databázi nemění, proto tu není. Stávající řádky clean_days zůstanou, jak jsou (v = 1), starší dny se nepřepočítávají.
-- Spouští se na databázi se schématem 95 (nebo 94, schéma 95 tyto části nemění); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 96.

-- ===== 96: Pestré dárky za Čistý den a milníky série (docs/sovicka/77-cisty-den.md) — ZAČÁTEK BLOKU =====
-- Přání hráče 22. 12. 2026: místo samých peříček ve třech dárcích každý dárek něco jiného, hlavně věci, které nejdou koupit, a celková
-- hodnota zhruba jako dřív. Balíček karet už není každý 7. den v řadě: občas (5 % čistých dnů) padne slabý Pískový balíček jen
-- s běžnými kartami, které jdou jen do Sbírky karet (vejce z nich není), a lepší balíčky jsou za milníky série 60, 120 a 360 čistých
-- dnů v řadě (Bronzový, Ametystový, Duhový; vejce jde vybrat). Nové dny mají v = 2, starší dny (v = 1: 20 / 30 / 40 peříček, balíček
-- každý 7. den) se nepřepočítávají. Odměna dne podle hráče a dne (md5, stejná při každém volání), clean_day_gifts:
--   dárek 1: peříčka 10 (40 %), 15 (35 %), 20 (25 %);
--   dárek 2: materiál na stavbu hnízd, 2 nebo 3 kusy (50 / 50 %): větvičky (40 %), mech (35 %), chomáček vlny (25 %);
--   dárek 3: posilovač (10 %: vitamíny 30, zlatý pamlsek 30, teplý kámen 20, lékárnička 20), hlídací babička sova (1 %), ozdoba
--     mimo sezónu (12 %, 'ozdoba': konkrétní ozdobu, kterou hráč ještě nemá, vybere aplikace, jinak 10 peříček), jinak (77 %) 2 kusy
--     materiálu jiného druhu než v dárku 2.
-- Aplikace (nest-cisty.js) připíše vše do Hnízda pod odměnou cisty|RRRR-MM-DD (jednou, z druhého zařízení nic navíc); materiál, když
-- už není co stavět, promění v peříčka (3 za kus). Balíček dne (clean_day_pack_kind, sloupec pk): 'm60', 'm120' a 'm360' ve dni, kdy
-- série dosáhne 60, 120 a 360, jinak 'karty' s šancí 5 %. Aplikace ho přidá pod klíčem liga|cisty-RRRR-MM-DD-<pk> (nest-karty.js
-- LEAGUE_PACKS). Milník jednou za sérii (po přerušení série a novém dosažení znovu); clean_day_milestone_each_series() = false by ho
-- dávalo jen jednou za život hráče. Jde spustit opakovaně.
alter table public.clean_days add column if not exists v smallint not null default 1;
alter table public.clean_days add column if not exists items jsonb not null default '{}'::jsonb;
alter table public.clean_days add column if not exists pk text;

-- Předměty dne: jen známé věci (materiál, posilovače, babička sova, ozdoba), každá 1 až 9 kusů
create or replace function public.clean_day_items_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
    select p is not null and jsonb_typeof(p) = 'object' and not exists (
        select 1 from jsonb_each(p) e
        where e.key not in ('vetvicky', 'mech', 'vlna', 'vitaminy', 'zlaty-pamlsek', 'teply-kamen', 'lekarnicka', 'pomocnik-babicka-sova', 'ozdoba')
            or case when jsonb_typeof(e.value) = 'number' then (e.value #>> '{}')::numeric not in (1, 2, 3, 4, 5, 6, 7, 8, 9) else true end)
$$;
revoke all on function public.clean_day_items_ok(jsonb) from public, anon, authenticated;

alter table public.clean_days drop constraint if exists clean_days_values;
alter table public.clean_days add constraint clean_days_values check (
    streak between 1 and 100000 and (
        (v = 1 and feathers in (20, 30, 40) and pack = (streak % 7 = 0) and items = '{}'::jsonb and pk is null)
        or (v = 2 and feathers in (10, 15, 20) and not pack and public.clean_day_items_ok(items)
            and (pk is null or pk in ('karty', 'm60', 'm120', 'm360')))));

-- Odměna dne (dárky): { f: peříčka, i: { předmět: kusy } } podle hráče a dne
create or replace function public.clean_day_gifts(p_uid uuid, p_day date) returns jsonb
language sql immutable set search_path = public as $$
    with h as (select md5(p_uid::text || '|cisty-dar|' || p_day::text) as h),
    r as (
        select ('x' || substr(h, 1, 7))::bit(28)::integer % 100 as rf, ('x' || substr(h, 8, 7))::bit(28)::integer % 100 as rm,
            ('x' || substr(h, 15, 7))::bit(28)::integer % 100 as rn, ('x' || substr(h, 22, 7))::bit(28)::integer % 100 as rs,
            ('x' || substr(h, 29, 4))::bit(16)::integer % 100 as rd
        from h),
    m as (select r.*, case when rm < 40 then 'vetvicky' when rm < 75 then 'mech' else 'vlna' end as m1 from r)
    select jsonb_build_object('f', case when rf < 40 then 10 when rf < 75 then 15 else 20 end,
        'i', jsonb_build_object(m1, case when rn < 50 then 2 else 3 end)
            || case when rs < 10 then jsonb_build_object(case when rd < 30 then 'vitaminy' when rd < 60 then 'zlaty-pamlsek' when rd < 80 then 'teply-kamen' else 'lekarnicka' end, 1)
                when rs < 11 then jsonb_build_object('pomocnik-babicka-sova', 1)
                when rs < 23 then jsonb_build_object('ozdoba', 1)
                else jsonb_build_object((case m1 when 'vetvicky' then array['mech', 'vlna'] when 'mech' then array['vetvicky', 'vlna'] else array['vetvicky', 'mech'] end)[case when rd < 50 then 1 else 2 end], 2) end)
    from m
$$;
revoke all on function public.clean_day_gifts(uuid, date) from public, anon, authenticated;

-- Balíček dne: milník série (60, 120, 360 dnů v řadě), jinak Pískový balíček jen s běžnými kartami s šancí 5 %, jinak nic
create or replace function public.clean_day_pack_kind(p_uid uuid, p_day date, p_streak integer) returns text
language sql immutable set search_path = public as $$
    select case when p_streak in (60, 120, 360) then 'm' || p_streak
        when ('x' || substr(md5(p_uid::text || '|cisty-balicek|' || p_day::text), 1, 7))::bit(28)::integer % 1000 < 50 then 'karty' end
$$;
revoke all on function public.clean_day_pack_kind(uuid, date, integer) from public, anon, authenticated;
-- Milník jednou za sérii (true), nebo jen jednou za život hráče (false)
create or replace function public.clean_day_milestone_each_series() returns boolean
language sql immutable as $$ select true $$;
revoke all on function public.clean_day_milestone_each_series() from public, anon, authenticated;

-- Řádek čistého dne pro aplikaci: { day, feathers, streak, pack, fresh, items, pk }
create or replace function public.clean_day_json(r public.clean_days, p_fresh boolean) returns jsonb
language sql immutable set search_path = public as $$
    select jsonb_build_object('day', r.day, 'feathers', r.feathers, 'streak', r.streak, 'pack', r.pack, 'fresh', p_fresh, 'items', r.items, 'pk', r.pk)
$$;
revoke all on function public.clean_day_json(public.clean_days, boolean) from public, anon, authenticated;

-- Zápis čistého dne (podmínky jako v bloku 92): nový den má v = 2, dárky z clean_day_gifts a balíček z clean_day_pack_kind
create or replace function public.claim_clean_day(p_day date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    at_local timestamp := public.tournament_now() at time zone 'Europe/Prague';
    today date := public.daily_quiz_today();
    r public.clean_days;
    prev integer;
    n integer;
    k integer;
    g jsonb;
    kind text;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_day is null then raise exception 'Chybí den.' using errcode = '22023'; end if;
    select * into r from public.clean_days c where c.user_id = uid and c.day = p_day;
    if found then return public.clean_day_json(r, false); end if;
    if not (p_day = today or (p_day = today - 1 and at_local < today::timestamp + interval '10 minutes')) then
        raise exception 'Čistý den jde zapsat jen ten den.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.daily_quiz_results q where q.user_id = uid and q.day = p_day and q.finished_at is not null) then
        raise exception 'Nejdřív dohraj Kvíz dne.' using errcode = '22023';
    end if;
    -- Série = čisté dny po sobě (včerejší řádek, i starší v = 1); zmeškaný den ji přeruší
    select c.streak into prev from public.clean_days c where c.user_id = uid and c.day = p_day - 1;
    n := least(coalesce(prev, 0) + 1, 100000);
    g := public.clean_day_gifts(uid, p_day);
    kind := public.clean_day_pack_kind(uid, p_day, n);
    if kind in ('m60', 'm120', 'm360') and not public.clean_day_milestone_each_series()
        and exists (select 1 from public.clean_days c where c.user_id = uid and c.pk = kind) then
        kind := null;
    end if;
    insert into public.clean_days (user_id, day, feathers, streak, pack, v, items, pk)
    values (uid, p_day, (g ->> 'f')::smallint, n, false, 2, g -> 'i', kind)
    on conflict (user_id, day) do nothing;
    get diagnostics k = row_count;
    select * into r from public.clean_days c where c.user_id = uid and c.day = p_day;
    return public.clean_day_json(r, k > 0);
end;
$$;
revoke all on function public.claim_clean_day(date) from public, anon;
grant execute on function public.claim_clean_day(date) to authenticated;

-- Kalendář: { today, streak, days: [{ d, f, s, p[, i předměty][, k balíček] }] } (i a k jen u nových dnů s dárky a balíčkem)
create or replace function public.clean_days_list(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := public.daily_quiz_today(); s integer;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 400 then
        raise exception 'Špatný rozsah dnů.' using errcode = '22023';
    end if;
    select c.streak into s from public.clean_days c where c.user_id = uid and c.day in (today, today - 1) order by c.day desc limit 1;
    return jsonb_build_object('today', today, 'streak', coalesce(s, 0),
        'days', coalesce((select jsonb_agg(jsonb_build_object('d', c.day, 'f', c.feathers, 's', c.streak, 'p', c.pack)
                || case when c.items <> '{}'::jsonb then jsonb_build_object('i', c.items) else '{}'::jsonb end
                || case when c.pk is not null then jsonb_build_object('k', c.pk) else '{}'::jsonb end order by c.day)
            from public.clean_days c where c.user_id = uid and c.day between p_from and p_to), '[]'::jsonb));
end;
$$;
revoke all on function public.clean_days_list(date, date) from public, anon;
grant execute on function public.clean_days_list(date, date) to authenticated;
-- ===== 96: Pestré dárky za Čistý den a milníky série — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 96 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
