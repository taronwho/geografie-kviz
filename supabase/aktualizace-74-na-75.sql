-- Aktualizace databáze ze schématu 74 na 75 (sázka o peříčka ve výzvě).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 74 (vyjmuto ze schema.sql): blok 75 (sloupec challenges.stake_unit, sázka o peříčka, zůstatek nest_market_wallet
-- bez peříček v sázkách) a verzi schématu. V bloku 21 se navíc jen uvolnila kontrola vkladu (5 kvůli opakovanému spuštění celého
-- souboru); přesnou kontrolu nastaví blok 75, proto tady chybí.
-- Spouští se jen na databázi se schématem 74 (nejdřív aktualizace-73-na-74.sql); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 75.

-- ===== 75: Sázka o peříčka (docs/sovicka/55-sazka-o-pericka.md) — ZAČÁTEK BLOKU =====
-- Ve výzvě konkrétnímu hráči jde od 18. 12. 2026 vsadit místo XP peříčka z Hnízda: 5, 10, 25 nebo 50 (challenges.stake_unit = 'f';
-- prázdné = XP jako dosud). Nabídka challenge_offer_stake_f (XP dál challenge_offer_stake), odpověď a vyrovnání stejnými funkcemi
-- jako u XP. Vsadit i přijmout jde nejvýš tolik volných peříček, kolik ukazuje zůstatek Hnízda v účtu (nest_market_wallet, nejvýš 50).
-- Úschova: zůstatek odečte vklad zakladateli od nabídky (do 7 dní, pak nabídka vyprší) a oběma od přijetí, dokud si svou část
-- nevyrovnají; po vyrovnání drží jen prohru (navždy, stake_delta_* < 0). Výhru si vítězova aplikace zapíše do Hnízda (odměna
-- sazka|<kód>, nest-sazky.js), takže ji zůstatek přičte, až se Hnízdo uloží do účtu. Sázka o peříčka platí 14 dní: když oba
-- nedohrají do 14 dní od založení výzvy, propadne (void) a peříčka se vrátí. Remíza nic. XP sázka o peříčka nemění a do limitu XP
-- (stake_open) se nepočítá. Bilance sázek (stake_stats) má XP v 'balance' a peříčka zvlášť v 'balance_f'. Jde spustit opakovaně.
alter table public.challenges add column if not exists stake_unit text;
alter table public.challenges drop constraint if exists challenges_stake_values;
alter table public.challenges add constraint challenges_stake_values check (
    ((stake is null and stake_state is null and taunt is null and stake_unit is null)
        or (stake_state in ('offered', 'accepted', 'declined') and (taunt is null or taunt between 0 and 7)
            and ((stake_unit is null and stake in (10, 25, 50)) or (stake_unit = 'f' and stake in (5, 10, 25, 50)))))
    and (stake_state = 'accepted' or not (stake_settled_creator or stake_settled_opponent))
    and (stake_delta_creator is null or stake_delta_creator between -50 and 50)
    and (stake_delta_opponent is null or stake_delta_opponent between -50 and 50));
create index if not exists challenges_stake_f_creator_idx on public.challenges (creator_id) where stake_unit = 'f';
create index if not exists challenges_stake_f_invited_idx on public.challenges (invited_id) where stake_unit = 'f';

-- Založení výzvy klientem: sloupce sázky (i jednotka) vždy prázdné
create or replace function public.guard_challenge_stake() returns trigger
language plpgsql set search_path = public as $$
begin
    if current_user in ('authenticated', 'anon') then
        new.stake := null;
        new.stake_state := null;
        new.stake_unit := null;
        new.taunt := null;
        new.stake_settled_creator := false;
        new.stake_settled_opponent := false;
        new.stake_delta_creator := null;
        new.stake_delta_opponent := null;
    end if;
    return new;
end;
$$;

-- Limit XP sázek: jen sázky o XP (sázka o peříčka drží peříčka, ne XP)
create or replace function public.stake_open(uid uuid, skip text default null) returns integer
language sql stable set search_path = public as $$
    select coalesce(sum(c.stake), 0)::integer from public.challenges c
    where c.stake is not null and c.stake_unit is null and c.created_at > now() - interval '7 days' and c.id is distinct from skip
      and ((c.creator_id = uid and c.stake_state in ('offered', 'accepted') and not c.stake_settled_creator)
        or (c.invited_id = uid and c.stake_state = 'accepted' and not c.stake_settled_opponent))
$$;

-- Sázka o peříčka propadla: přijatá, oba ji nedohráli do 14 dní od založení výzvy a ta lhůta už uběhla
create or replace function public.stake_f_void(c public.challenges) returns boolean
language sql stable set search_path = public as $$
    select coalesce(c.stake_unit = 'f' and c.stake_state = 'accepted' and c.created_at <= now() - interval '14 days'
        and (select count(*) from public.challenge_results r where r.challenge_id = c.id and r.user_id in (c.creator_id, c.invited_id)
            and r.finished_at <= c.created_at + interval '14 days') < 2, false)
$$;

-- Kolik peříček sázka drží hráči uid (zůstatek nest_market_wallet): vklad v úschově, po vyrovnání jen prohra
create or replace function public.stake_f_held(c public.challenges, uid uuid) returns integer
language sql stable set search_path = public as $$
    select case when c.stake_unit is distinct from 'f' or c.stake is null then 0
        when uid = c.creator_id then case
            when c.stake_state = 'offered' then case when c.created_at > now() - interval '7 days' then c.stake else 0 end
            when c.stake_state <> 'accepted' then 0
            when c.stake_settled_creator then greatest(-coalesce(c.stake_delta_creator, 0), 0)
            when public.stake_f_void(c) then 0
            else c.stake end
        when uid = c.invited_id then case
            when c.stake_state <> 'accepted' then 0
            when c.stake_settled_opponent then greatest(-coalesce(c.stake_delta_opponent, 0), 0)
            when public.stake_f_void(c) then 0
            else c.stake end
        else 0 end
$$;

-- Zůstatek hráče (blok 74) minus peříčka v sázkách
create or replace function public.nest_market_wallet(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare h jsonb; bz jsonb; f numeric;
begin
    select b.data -> 'hnizdo' into h from public.bonus_progress b where b.user_id = p_uid;
    h := public.nest_market_obj(h);
    bz := public.nest_market_obj(h -> 'bz');
    f := public.nest_market_num(h -> 'base' -> 'f')
        + coalesce((select sum(public.nest_market_num(g.value -> 'f')) from jsonb_each(public.nest_market_obj(h -> 'g')) g), 0)
        - coalesce((select sum(public.nest_market_num(d.value -> 'f')) from jsonb_each(public.nest_market_obj(h -> 'dev')) d), 0)
        - coalesce((select sum(public.nest_market_num(p.value -> 'f')) from jsonb_each(bz) p), 0)
        - coalesce((select sum(m.price_f) from public.nest_market m where m.buyer_id = p_uid and m.status = 'sold' and not (bz ? m.id::text)), 0)
        - coalesce((select sum(m.bid_f) from public.nest_market m where m.bidder_id = p_uid and m.status = 'open' and m.mode = 'auction'), 0)
        - coalesce((select sum(public.nest_market_num(s.give -> 'f')) from public.nest_swaps s where s.from_id = p_uid
            and (s.status = 'accepted' or (s.status = 'offered' and s.created_at > now() - interval '7 days'))), 0)
        - coalesce((select sum(public.nest_market_num(s.back -> 'f')) from public.nest_swaps s where s.to_id = p_uid and s.status = 'accepted'), 0)
        - coalesce((select sum(public.stake_f_held(c, p_uid)) from public.challenges c where c.stake_unit = 'f' and c.creator_id = p_uid), 0)
        - coalesce((select sum(public.stake_f_held(c, p_uid)) from public.challenges c where c.stake_unit = 'f' and c.invited_id = p_uid), 0);
    return jsonb_build_object('f', f, 'i', coalesce((select jsonb_object_agg(t.k, t.n) from (
        select x.k, sum(x.n) as n from (
            select e.key as k, public.nest_market_num(e.value) as n from jsonb_each(public.nest_market_obj(h -> 'base' -> 'i')) e
            union all select e.key, public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'g')) g cross join lateral jsonb_each(public.nest_market_obj(g.value -> 'i')) e
            union all select e.key, public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'dev')) d cross join lateral jsonb_each(public.nest_market_obj(d.value -> 'b')) e
            union all select e.key, -public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'dev')) d cross join lateral jsonb_each(public.nest_market_obj(d.value -> 'u')) e
            union all select e.key, -public.nest_market_num(e.value) from jsonb_each(bz) p cross join lateral jsonb_each(public.nest_market_obj(p.value -> 'i')) e
            union all select s.item, -s.n from jsonb_each(public.nest_market_obj(h -> 'bd')) b
                join (values ('lipa|1', 'vetvicky', 40), ('lipa|1', 'mech', 10), ('lipa|2', 'vetvicky', 20), ('lipa|2', 'mech', 30),
                    ('lipa|3', 'vetvicky', 10), ('lipa|3', 'mech', 15), ('lipa|3', 'vlna', 20), ('skala|1', 'vetvicky', 45), ('skala|1', 'mech', 12),
                    ('skala|2', 'vetvicky', 25), ('skala|2', 'mech', 37), ('skala|3', 'vetvicky', 10), ('skala|3', 'mech', 15), ('skala|3', 'vlna', 25),
                    -- První krok etapy (poloviční klíč), jen když hraniční klíč etapy chybí
                    ('lipa|1a', 'vetvicky', 25), ('lipa|2a', 'vetvicky', 15), ('lipa|2a', 'mech', 12), ('lipa|3a', 'vetvicky', 5), ('lipa|3a', 'mech', 7),
                    ('lipa|3a', 'vlna', 7), ('skala|1a', 'vetvicky', 28), ('skala|2a', 'vetvicky', 18), ('skala|2a', 'mech', 15), ('skala|3a', 'vetvicky', 5),
                    ('skala|3a', 'mech', 7), ('skala|3a', 'vlna', 10))
                    as s (stage, item, n) on s.stage = b.key
                where not (b.key like '%a' and public.nest_market_obj(h -> 'bd') ? left(b.key, -1))
            union all select e.key, -(e.value #>> '{}')::numeric from public.nest_market m cross join lateral jsonb_each(public.nest_market_obj(m.price -> 'i')) e
                where (m.buyer_id = p_uid and m.status = 'sold' and not (bz ? m.id::text)) or (m.bidder_id = p_uid and m.status = 'open' and m.mode = 'auction')
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.give -> 'i')) e
                where s.from_id = p_uid and (s.status = 'accepted' or (s.status = 'offered' and s.created_at > now() - interval '7 days'))
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.back -> 'i')) e
                where s.to_id = p_uid and s.status = 'accepted'
        ) x group by x.k) t), '{}'::jsonb));
end;
$$;

-- Volná peříčka na sázku (nejvýš 50): zůstatek Hnízda v účtu (už bez peříček v jiných sázkách)
create or replace function public.stake_f_available(uid uuid) returns integer
language sql stable set search_path = public as $$
    select least(50, greatest(0, floor(coalesce((public.nest_market_wallet(uid) ->> 'f')::numeric, 0))))::integer
$$;

-- Sázka jako JSON (blok 21) a navíc jednotka (xp, f) a propadnutí sázky o peříčka (void, pak bez výsledku)
create or replace function public.stake_json(c public.challenges, uid uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare
    creator boolean := uid = c.creator_id;
    other uuid := case when uid = c.creator_id then c.invited_id else c.creator_id end;
    mine public.challenge_results; theirs public.challenge_results; void boolean := public.stake_f_void(c);
begin
    select * into mine from public.challenge_results r where r.challenge_id = c.id and r.user_id = uid;
    select * into theirs from public.challenge_results r where r.challenge_id = c.id and r.user_id = other;
    return jsonb_build_object(
        'id', c.id, 'stake', c.stake, 'state', c.stake_state, 'taunt', c.taunt, 'role', case when creator then 'creator' else 'opponent' end,
        'unit', case when c.stake_unit = 'f' then 'f' else 'xp' end, 'void', void,
        'other', other, 'created_at', c.created_at,
        'expired', coalesce(c.stake_state = 'offered' and c.created_at <= now() - interval '7 days', false),
        'settled', case when creator then c.stake_settled_creator else c.stake_settled_opponent end,
        'delta', case when creator then c.stake_delta_creator else c.stake_delta_opponent end,
        'other_settled', case when creator then c.stake_settled_opponent else c.stake_settled_creator end,
        'done', mine.user_id is not null, 'other_done', theirs.user_id is not null,
        'outcome', case when mine.user_id is not null and theirs.user_id is not null and not void then public.stake_outcome(mine.points, mine.correct, theirs.points, theirs.correct) end);
end;
$$;

-- Nabídka sázky o peříčka: stejná pravidla jako challenge_offer_stake (blok 21), vklad 5, 10, 25 nebo 50 do volných peříček
create or replace function public.challenge_offer_stake_f(code text, amount integer, taunt_id integer default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.challenges; free integer;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into c from public.challenges ch where ch.id = code for update;
    if c.id is null then raise exception 'Výzva neexistuje.' using errcode = '22023'; end if;
    if c.creator_id <> uid then raise exception 'Tuhle sázku nabídnout nemůžeš: výzva není tvoje.' using errcode = '42501'; end if;
    if c.invited_id is null or exists (select 1 from public.group_challenges g where g.challenge_id = c.id) then
        raise exception 'Sázka jde jen ve výzvě konkrétnímu hráči.' using errcode = '22023';
    end if;
    if c.stake is not null then
        if c.stake_unit = 'f' and c.stake = amount and c.taunt is not distinct from taunt_id::smallint then return public.stake_json(c, uid); end if;
        raise exception 'Sázka už je nabídnutá.' using errcode = '22023';
    end if;
    if amount is null or amount not in (5, 10, 25, 50) then raise exception 'Vsadit jde 5, 10, 25 nebo 50 peříček.' using errcode = '22023'; end if;
    if taunt_id is not null and (taunt_id < 0 or taunt_id > 7) then raise exception 'Neplatná hláška.' using errcode = '22023'; end if;
    if exists (select 1 from public.challenge_progress p where p.challenge_id = c.id) or exists (select 1 from public.challenge_results r where r.challenge_id = c.id) then
        raise exception 'Sázku jde nabídnout jen před začátkem hry.' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(hashtext('stake:' || uid::text));
    perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
    free := public.stake_f_available(uid);
    if amount > free then
        raise exception 'Vsadit můžeš nejvýš % peříček (tolik volných máš v Hnízdě).', free using errcode = 'P0001';
    end if;
    update public.challenges set stake = amount, stake_state = 'offered', stake_unit = 'f', taunt = taunt_id where id = c.id returning * into c;
    return public.stake_json(c, uid);
end;
$$;

-- Odpověď vyzvaného (blok 21): u sázky o peříčka přijetí do volných peříček
create or replace function public.challenge_answer_stake(code text, accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.challenges; free integer; wanted text := case when accept then 'accepted' else 'declined' end;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if accept is null then raise exception 'Chybí odpověď.' using errcode = '22023'; end if;
    select * into c from public.challenges ch where ch.id = code for update;
    if c.id is null then raise exception 'Výzva neexistuje.' using errcode = '22023'; end if;
    if c.invited_id is distinct from uid then raise exception 'Na tuhle sázku odpovědět nemůžeš.' using errcode = '42501'; end if;
    if c.stake_state is null then raise exception 'U téhle výzvy žádná sázka není.' using errcode = '22023'; end if;
    if c.stake_state = wanted then return public.stake_json(c, uid); end if;
    if c.stake_state <> 'offered' then raise exception 'Na sázku už je odpověď.' using errcode = '22023'; end if;
    if exists (select 1 from public.challenge_progress p where p.challenge_id = c.id and p.user_id = uid) or exists (select 1 from public.challenge_results r where r.challenge_id = c.id and r.user_id = uid) then
        raise exception 'Na sázku jde odpovědět jen před začátkem hry.' using errcode = '22023';
    end if;
    if c.created_at <= now() - interval '7 days' then raise exception 'Nabídka sázky vypršela.' using errcode = '22023'; end if;
    if accept then
        perform pg_advisory_xact_lock(hashtext('stake:' || uid::text));
        if c.stake_unit = 'f' then
            perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
            free := public.stake_f_available(uid);
            if c.stake > free then
                raise exception 'Vsadit můžeš nejvýš % peříček (tolik volných máš v Hnízdě).', free using errcode = 'P0001';
            end if;
        else
            free := public.stake_available(uid, c.id);
            if c.stake > free then
                raise exception 'Vsadit můžeš nejvýš % XP (tolik máš z posledních 7 dní).', free using errcode = 'P0001';
            end if;
        end if;
    end if;
    update public.challenges set stake_state = wanted where id = c.id returning * into c;
    return public.stake_json(c, uid);
end;
$$;

-- Vyrovnání (blok 21): sázka o peříčka jen zapíše vyrovnání a změnu (výhra +vklad, prohra −vklad, remíza 0), XP nemění;
-- peříčka mění zůstatek (stake_f_held) a vítězovo Hnízdo (odměna sazka|<kód>). Propadlá sázka se nevyrovnává.
create or replace function public.challenge_settle_stake(code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid(); c public.challenges; info jsonb; creator boolean; outcome text;
    old_xp integer; new_xp integer; delta integer; p public.profiles;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into c from public.challenges ch where ch.id = code for update;
    if c.id is null then raise exception 'Výzva neexistuje.' using errcode = '22023'; end if;
    if uid is distinct from c.creator_id and uid is distinct from c.invited_id then raise exception 'Tahle sázka ti nepatří.' using errcode = '42501'; end if;
    info := public.stake_json(c, uid);
    if c.stake_state is distinct from 'accepted' or (info ->> 'outcome') is null then return info || jsonb_build_object('fresh', false); end if;
    creator := uid = c.creator_id;
    if (creator and c.stake_settled_creator) or (not creator and c.stake_settled_opponent) then return info || jsonb_build_object('fresh', false); end if;
    outcome := info ->> 'outcome';
    if c.stake_unit = 'f' then
        delta := case outcome when 'win' then c.stake when 'loss' then -c.stake else 0 end;
        if creator then update public.challenges set stake_settled_creator = true, stake_delta_creator = delta where id = c.id returning * into c;
        else update public.challenges set stake_settled_opponent = true, stake_delta_opponent = delta where id = c.id returning * into c; end if;
        return public.stake_json(c, uid) || jsonb_build_object('fresh', true);
    end if;
    select xp into old_xp from public.profiles where id = uid for update;
    if old_xp is null then raise exception 'Profil chybí.' using errcode = '22023'; end if;
    new_xp := case outcome when 'win' then least(old_xp + c.stake, 500000)
        when 'loss' then old_xp - least(c.stake, greatest(old_xp - public.stake_level_floor(old_xp), 0)) else old_xp end;
    delta := new_xp - old_xp;
    update public.profiles set xp = new_xp, bet_won = bet_won + greatest(delta, 0), bet_lost = bet_lost + greatest(-delta, 0) where id = uid returning * into p;
    if delta < 0 then
        update public.xp_weekly set gained = greatest(0, gained + delta) where user_id = uid and week = public.group_week_start(public.daily_quiz_today());
    end if;
    if creator then update public.challenges set stake_settled_creator = true, stake_delta_creator = delta where id = c.id returning * into c;
    else update public.challenges set stake_settled_opponent = true, stake_delta_opponent = delta where id = c.id returning * into c; end if;
    return public.stake_json(c, uid) || jsonb_build_object('fresh', true, 'xp', p.xp, 'won', p.bet_won, 'lost', p.bet_lost);
end;
$$;

-- Statistika sázek (blok 21): počty ze všech rozhodnutých sázek, bilance XP jen ze sázek o XP, peříčka zvlášť (balance_f)
create or replace function public.stake_stats(uid uuid) returns jsonb
language sql stable set search_path = public as $$
    with s as (
        select c.id, c.stake_unit, greatest(m.finished_at, o.finished_at) as decided_at,
            public.stake_outcome(m.points, m.correct, o.points, o.correct) as outcome,
            case when c.creator_id = uid then c.stake_delta_creator else c.stake_delta_opponent end as delta
        from public.challenges c
        join public.challenge_results m on m.challenge_id = c.id and m.user_id = uid
        join public.challenge_results o on o.challenge_id = c.id and o.user_id = case when c.creator_id = uid then c.invited_id else c.creator_id end
        where c.stake_state = 'accepted' and (c.creator_id = uid or c.invited_id = uid) and not public.stake_f_void(c)
    ), islands as (
        select outcome, row_number() over (order by decided_at, id) - row_number() over (partition by outcome = 'win' order by decided_at, id) as grp from s
    )
    select jsonb_build_object(
        'bets', (select count(*) from s), 'wins', (select count(*) from s where outcome = 'win'),
        'losses', (select count(*) from s where outcome = 'loss'), 'draws', (select count(*) from s where outcome = 'draw'),
        'balance', (select coalesce(sum(delta), 0) from s where stake_unit is null),
        'balance_f', (select coalesce(sum(delta), 0) from s where stake_unit = 'f'),
        'best', coalesce((select max(n) from (select count(*) as n from islands where outcome = 'win' group by grp) runs), 0),
        'streak', (select count(*) from s where outcome = 'win' and decided_at > coalesce((select max(decided_at) from s where outcome <> 'win'), '-infinity'::timestamptz)))
$$;

-- Moje sázky (blok 21) a navíc kolik peříček můžu vsadit (limit_f)
create or replace function public.challenge_stakes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object(
        'limit', public.stake_available(uid), 'week_xp', public.stake_week_xp(uid), 'open', public.stake_open(uid),
        'limit_f', public.stake_f_available(uid),
        'stats', public.stake_stats(uid),
        'rows', coalesce((select jsonb_agg(public.stake_json(c, uid) order by c.created_at desc) from public.challenges c where c.id in (
            select r.id from public.challenges r
            where r.stake is not null and (r.creator_id = uid or r.invited_id = uid)
              and (r.created_at > now() - interval '30 days' or (r.stake_state = 'accepted' and not (case when r.creator_id = uid then r.stake_settled_creator else r.stake_settled_opponent end)))
            order by r.created_at desc limit 40)), '[]'::jsonb));
end;
$$;

revoke all on function public.stake_f_void(public.challenges), public.stake_f_held(public.challenges, uuid), public.stake_f_available(uuid),
    public.nest_market_wallet(uuid) from public, anon, authenticated;
revoke all on function public.challenge_offer_stake_f(text, integer, integer) from public, anon;
grant execute on function public.challenge_offer_stake_f(text, integer, integer) to authenticated;
-- ===== 75: Sázka o peříčka — KONEC BLOKU =====

-- 75: sázka o peříčka ve výzvě (challenges.stake_unit = 'f', 5/10/25/50; challenge_offer_stake_f, stake_f_held, stake_f_void,
--     stake_f_available; nest_market_wallet odečte peříčka v sázkách; challenge_stakes má limit_f, stake_stats balance_f).
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 75 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
