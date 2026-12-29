-- Aktualizace databáze ze schématu 128 na 129 (Dobývání: další kolo rychlé hry začne samo, odpočet 5 s, docs/sovicka/167-dobyvani-revize.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 128: blok 129, jedenáct upravených funkcí Dobývání, započítaná délka hry ve dvou a verzi schématu (129). Tabulky ani data hráčů se nemění, rozehrané
-- hry pokračují a dohrané kolo rychlé hry se posune při nejbližším pulsu.
-- Po spuštění: select schema_version(); musí vrátit 129.

-- ===== 129: Dobývání – další kolo začne v rychlé hře samo (docs/sovicka/167-dobyvani-revize.md) — ZAČÁTEK BLOKU =====
-- Rychlá hra = kolo po 5 nebo 10 minutách ('min5', 'min10'). Jakmile kolo dohrají všichni, začne odpočet 5 s (conquest_round_countdown) do dalšího
-- kola bez klepnutí na „Chci další kolo“. Hry s koly po hodině a po dni dál čekají na klepnutí všech (blok 26), odpočet mají také 5 s.
--   * Dohrané kolo (conquest_round_done): neběží žádná bitva a každý hráč nemá tah, nemá území, nemá co hrát, nebo klepl na „Chci další kolo“
--     (značka v conquest_round_marks, conquest_round_passed). Nevyužité tahy tedy kolo drží, dokud se jich hráč sám nevzdá, nebo do konce kola.
--     Kdo klepl, smí zbylé tahy do začátku dalšího kola ještě zahrát (otevřená bitva začátek zdrží) a klepnutí může vzít zpět (Ještě ne). Tah navíc
--     a Ankh vzkříšení značku smažou, takže se na hráče zase čeká.
--   * Boti: jakmile dohrají (nebo klepnou) všichni lidé, odehrají zbylé tahy hned (conquest_bots_due) a kolo je dohrané.
--   * Vyřazený hráč kolo nedrží. Ankh může použít během odpočtu i v dalším kole. Jen když na mapě nezbyl žádný člověk (kola botů se pak střídají
--     po 5 s), počká se v kole, ve kterém byl vyřazen, 60 s od posledního tahu (conquest_round_wait). Zkrátí to klepnutí na „Chci další kolo“.
--   * Poslední kolo: nic nezačne, hru ukončí conquest_end_early (blok 42) jako dosud.
--   * Jen jednou: začátek dalšího kola běží pod zámkem hry a znovu ověří, že kolo je dohrané a odpočet ještě neběží. Dva hráči, kteří dohrají ve
--     stejnou chvíli, ho tedy posunou jen o jedno.
--   * Kdo to spustí: úklid hry (conquest_housekeep: tah, stav hry, pomůcky), tahy botů, puls hry a každou minutu conquest_bots_tick, takže kolo
--     začne, i když aplikaci nikdo otevřenou nemá. Hra rozehraná před aktualizací pokračuje stejně: dohrané kolo se posune při nejbližším pulsu.
--   * Upozornění „všichni dohráli kolo“ (blok 29) se v rychlé hře neposílá, není na co klepnout.
-- Starší aplikace: round má stejná pole jako dřív (navíc jen auto a hold_until), odpočet ukáže podle next_at a na nic klepat nemusí.
create or replace function public.conquest_round_fast(g public.conquest_games) returns boolean
language sql stable set search_path = public as $$ select public.conquest_period_length(g.period) <= interval '10 minutes' $$;

-- Klepl hráč v tomto kole rychlé hry na „Chci další kolo“? Na jeho zbylé tahy se pak nečeká.
create or replace function public.conquest_round_passed(g public.conquest_games, uid uuid) returns boolean
language sql stable set search_path = public as $$
    select public.conquest_round_fast(g) and exists (select 1 from public.conquest_round_marks r
        where r.game_id = g.id and r.period = public.conquest_period(g) and r.user_id = uid)
$$;

-- Do kdy dohrané kolo rychlé hry počká na právě vyřazeného s Ankhem vzkříšení; null = nečeká se. Jen když na mapě nezbyl žádný člověk, jen v kole,
-- ve kterém byl hráč vyřazen (lost_period), a jen dokud neklepl na „Chci další kolo“: 60 s od posledního tahu, nejpozději do konce kola.
create or replace function public.conquest_round_wait(g public.conquest_games) returns timestamptz
language plpgsql stable set search_path = public as $$
declare until timestamptz; p integer := public.conquest_period(g);
begin
    if g.status <> 'running' then return null; end if;
    if exists (select 1 from public.conquest_players c where c.game_id = g.id and c.bot_level is null and not public.conquest_round_auto(g, c.user_id)) then return null; end if;
    until := least(public.conquest_period_end(g, p), (select max(m.at) from public.conquest_moves m where m.game_id = g.id) + interval '60 seconds');
    if until is null or until <= public.conquest_now() or not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.bot_level is null
            and c.quit_at is null and c.lost_period = p and not public.conquest_round_passed(g, c.user_id)
            and public.conquest_revive_block(g, c.user_id) is null) then return null; end if;
    return until;
end;
$$;

-- Začátek dalšího kola po odpočtu (nejpozději v jeho řádném začátku); staré značky zmizí. Zbytek kola, který všichni přeskočili, se odečte
-- i z celkové délky hry (počet kol zůstane stejný; schéma 28). Vrací false, když odpočet už běží, kolo je poslední nebo hra neběží.
create or replace function public.conquest_round_begin_next(gid uuid) returns boolean
language plpgsql set search_path = public as $$
declare g public.conquest_games; p integer; ends timestamptz; now_ts timestamptz := public.conquest_now();
begin
    select * into g from public.conquest_games where id = gid for update;
    if g.id is null or g.status <> 'running' or now_ts >= g.ends_at or (g.round_at is not null and g.round_at > now_ts) then return false; end if;
    p := public.conquest_period(g);
    ends := public.conquest_period_end(g, p);
    if ends >= g.ends_at then return false; end if;
    update public.conquest_games set round_prev_at = public.conquest_period_start(g, p), round_no = p + 1,
        round_at = least(now_ts + public.conquest_round_countdown(), ends),
        ends_at = g.ends_at - greatest(interval '0 seconds', ends - (now_ts + public.conquest_round_countdown())),
        round_rev = round_rev + 1
    where id = gid;
    delete from public.conquest_round_marks where game_id = gid and period < p;
    return true;
end;
$$;

-- Má v rychlé hře začít další kolo samo? Kolo je dohrané, není poslední, odpočet neběží a na vyřazeného s Ankhem se nečeká.
create or replace function public.conquest_round_auto_due(g public.conquest_games) returns boolean
language plpgsql stable set search_path = public as $$
declare now_ts timestamptz := public.conquest_now();
begin
    if g.id is null or g.status <> 'running' or not public.conquest_round_fast(g) then return false; end if;
    if now_ts >= g.ends_at or (g.round_at is not null and g.round_at > now_ts) then return false; end if;
    if public.conquest_period_end(g, public.conquest_period(g)) >= g.ends_at then return false; end if;
    return public.conquest_round_done(g) and public.conquest_round_wait(g) is null;
end;
$$;
-- Další kolo rychlé hry samo: napřed bez zámku (běžný dotaz na nic nečeká), pak znovu pod zámkem hry
create or replace function public.conquest_round_auto_next(gid uuid) returns void
language plpgsql set search_path = public as $$
declare g public.conquest_games;
begin
    select * into g from public.conquest_games where id = gid;
    if not public.conquest_round_auto_due(g) then return; end if;
    select * into g from public.conquest_games where id = gid for update;
    if public.conquest_round_auto_due(g) then perform public.conquest_round_begin_next(gid); end if;
end;
$$;
-- Jen interně, hráč nic z toho nevolá
revoke all on function public.conquest_round_fast(public.conquest_games), public.conquest_round_passed(public.conquest_games, uuid),
    public.conquest_round_wait(public.conquest_games), public.conquest_round_begin_next(uuid), public.conquest_round_auto_due(public.conquest_games),
    public.conquest_round_auto_next(uuid) from public, anon, authenticated;
-- ===== 129: Dobývání – další kolo začne v rychlé hře samo — KONEC BLOKU =====

-- Upravené funkce (ve schema.sql na svém místě v blocích 21, 25, 26, 29 a 42)
-- Odpočet do předčasného začátku dalšího kola (do schématu 128 10 s)
create or replace function public.conquest_round_countdown() returns interval
language sql immutable as $$ select interval '5 seconds' $$;

-- Dohráli kolo všichni? Hra běží, žádná otevřená bitva a každý hráč kolo dohrál (v rychlé hře i ten, kdo na zbylé tahy nechce čekat,
-- blok 129, conquest_round_passed); během odpočtu do dalšího kola ano.
create or replace function public.conquest_round_done(g public.conquest_games) returns boolean
language plpgsql stable set search_path = public as $$
begin
    if g.id is null or g.status <> 'running' then return false; end if;
    if g.round_at is not null and g.round_at > public.conquest_now() then return true; end if;
    if exists (select 1 from public.conquest_sieges s where s.game_id = g.id and s.status = 'open') then return false; end if;
    return not exists (select 1 from public.conquest_players pl where pl.game_id = g.id and not public.conquest_round_passed(g, pl.user_id)
        and not public.conquest_round_player_done(g, pl.user_id));
end;
$$;

-- Kolo pro hráče uid (jen běžící hra, jinak null): číslo, začátek a konec, done, kdo chce další kolo (ready: hráči bez území vždy, boti, až kolo
-- dohrají, blok 42), začátek dalšího
-- kola během odpočtu (next_at), jestli volající teď může chtít další kolo (can_ready; conquest_round_voter, tedy přesně to, co přijme conquest_round_ready),
-- jestli je kolo poslední (last), jestli další kolo začne samo (auto, rychlá hra, blok 129) a do kdy dohrané kolo ještě čeká na vyřazeného
-- s Ankhem (wait_until v posledním kole, conquest_revive_wait; hold_until v jiném kole rychlé hry, conquest_round_wait). V rychlé hře má v ready být i každý,
-- kdo kolo dohrál, a can_ready má jen ten, komu zbývají tahy, nebo na koho se čeká.
create or replace function public.conquest_round_json(g public.conquest_games, uid uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare p integer; now_ts timestamptz := public.conquest_now(); next_at timestamptz; ends timestamptz; done boolean; is_last boolean; human boolean; marked boolean;
    fast boolean; hold timestamptz;
begin
    if g.id is null or g.status <> 'running' then return null; end if;
    fast := public.conquest_round_fast(g);
    p := public.conquest_period(g);
    next_at := case when g.round_at > now_ts then g.round_at end;
    ends := public.conquest_period_end(g, p);
    is_last := next_at is null and ends >= g.ends_at;
    done := public.conquest_round_done(g);
    human := public.conquest_round_voter(g, uid);
    marked := exists (select 1 from public.conquest_round_marks r where r.game_id = g.id and r.period = p and r.user_id = uid);
    if done and next_at is null then hold := case when is_last then public.conquest_revive_wait(g) when fast then public.conquest_round_wait(g) end; end if;
    return jsonb_build_object('period', p, 'started_at', public.conquest_period_start(g, p), 'ends_at', ends, 'done', done, 'auto', fast,
        'ready', coalesce((select jsonb_agg(c.user_id order by c.seat) from public.conquest_players c where c.game_id = g.id
            and ((public.conquest_round_auto(g, c.user_id) and case when public.dev_is_bot(c.user_id) then public.conquest_round_player_done(g, c.user_id)
                    else not public.conquest_round_voter(g, c.user_id) end)
                or (fast and not public.conquest_round_auto(g, c.user_id) and public.conquest_round_player_done(g, c.user_id))
                or exists (select 1 from public.conquest_round_marks r where r.game_id = g.id and r.period = p and r.user_id = c.user_id))), '[]'::jsonb),
        'next_at', next_at, 'can_ready', human and not is_last and next_at is null and not marked
            and case when fast then hold is not null or not public.conquest_round_player_done(g, uid) else done end,
        'last', is_last, 'wait_until', case when is_last then hold end, 'hold_until', case when not is_last then hold end);
end;
$$;

-- Chci další kolo (ready = true), nebo už ne (false): jen hráč běžící hry, ne v posledním kole a dokud neběží odpočet. Ve hře s koly po hodině
-- nebo po dni až tehdy, když všichni kolo dohráli (done). V rychlé hře (blok 129) kdykoli: hráč tím říká, že se na jeho zbylé tahy nemá čekat
-- (do začátku dalšího kola je ještě může zahrát). Opakované volání nic nezmění. Napřed se hra uklidí a boti dohrají své tahy (když lidé
-- dohráli). Když chtějí všichni lidé (boti a lidé bez území se počítají sami), v rychlé hře když každý dohrál nebo chce další kolo, začne odpočet
-- (conquest_round_begin_next). Vrací kolo (conquest_round_json).
create or replace function public.conquest_round_ready(game uuid, ready boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; p integer; now_ts timestamptz := public.conquest_now(); changed integer := 0; fast boolean;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.conquest_games where id = game for update;
    if g.id is null or not exists (select 1 from public.conquest_players c where c.game_id = game and c.user_id = uid) then
        raise exception 'Tahle hra neexistuje, nebo ji nehraješ.' using errcode = '42501';
    end if;
    if g.status = 'lobby' then raise exception 'Hra ještě nezačala.' using errcode = 'P0001'; end if;
    perform public.conquest_housekeep(game);
    perform public.conquest_bots_due(game);
    select * into g from public.conquest_games where id = game;
    if g.status <> 'running' then raise exception 'Hra už skončila.' using errcode = 'P0001'; end if;
    p := public.conquest_period(g);
    fast := public.conquest_round_fast(g);
    if coalesce(ready, true) then
        -- Odpočet už běží: všichni chtějí, beze změny
        if g.round_at is not null and g.round_at > now_ts then return public.conquest_round_json(g, uid); end if;
        if not fast and not public.conquest_round_done(g) then raise exception 'Další kolo jde chtít, až všichni dohrají své tahy.' using errcode = 'P0001'; end if;
        if public.conquest_period_end(g, p) >= g.ends_at then raise exception 'Tohle kolo je poslední. Hra skončí, až ho všichni dohrají.' using errcode = 'P0001'; end if;
        if not public.conquest_round_voter(g, uid) then raise exception 'Další kolo chtějí hráči, kteří mají na mapě území.' using errcode = 'P0001'; end if;
        insert into public.conquest_round_marks (game_id, period, user_id, at) values (game, p, uid, now_ts) on conflict do nothing;
        get diagnostics changed = row_count;
        if fast then
            -- Byl poslední, na koho se čekalo: boti dohrají hned a začne odpočet
            perform public.conquest_bots_due(game);
            perform public.conquest_round_auto_next(game);
        elsif not exists (select 1 from public.conquest_players c where c.game_id = game and not public.conquest_round_auto(g, c.user_id)
                and not exists (select 1 from public.conquest_round_marks r where r.game_id = game and r.period = p and r.user_id = c.user_id)) then
            perform public.conquest_round_begin_next(game);
        end if;
    else
        if g.round_at is not null and g.round_at > now_ts then raise exception 'Odpočet už běží, další kolo začne za chvíli.' using errcode = 'P0001'; end if;
        delete from public.conquest_round_marks where game_id = game and period = p and user_id = uid;
        get diagnostics changed = row_count;
    end if;
    if changed > 0 then update public.conquest_games set round_rev = round_rev + 1 where id = game; end if;
    select * into g from public.conquest_games where id = game;
    return public.conquest_round_json(g, uid);
end;
$$;

-- Dohráli kolo všichni lidé (boti pak zbytek odehrají hned)? Dokud běží bitva, ve které je člověk, ještě ne (blok 109): boti by si jinak při jeho
-- posledním tahu hned vyplýtvali tahy, takže by se naplánované obraně strážní věží ani přidání do bitvy nedostalo.
-- Dohrál i ten, kdo v rychlé hře na zbylé tahy nechce čekat (blok 129, conquest_round_passed).
create or replace function public.conquest_round_humans_done(g public.conquest_games) returns boolean
language plpgsql stable set search_path = public as $$
begin
    return not exists (select 1 from public.conquest_players pl where pl.game_id = g.id and pl.bot_level is null and not public.dev_is_bot(pl.user_id)
        and not public.conquest_round_passed(g, pl.user_id) and not public.conquest_round_player_done(g, pl.user_id))
        and not exists (select 1 from public.conquest_sieges s join public.conquest_siege_players p on p.siege_id = s.id
            where s.game_id = g.id and s.status = 'open' and not public.dev_is_bot(p.user_id));
end;
$$;

-- Upozornění ke kolům (řádky ve tvaru položek push_pending); volá ho jen push_pending. Čas hry podle conquest_now (testy ho nastaví).
create or replace function public.conquest_round_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    with people as (
        -- lidé v běžících hrách, kteří upozornění z Dobývání chtějí a mají kam je poslat
        select pl.game_id, pl.user_id
        from public.conquest_players pl
        join public.conquest_games g on g.id = pl.game_id and g.status = 'running'
        join public.profiles me on me.id = pl.user_id and me.push_conquest
        where exists (select 1 from public.push_subscriptions s where s.user_id = pl.user_id and s.fails < 3)
            and not public.dev_is_bot(pl.user_id)
    ), rounds as (
        -- běžící kolo těchto her (bez odpočtu do dalšího kola): číslo, začátek, konec a jestli je poslední
        select g, m.title as map_title, x.p, x.starts, x.ends, x.ends >= g.ends_at as last, x.now_ts
        from public.conquest_games g
        join public.conquest_maps m on m.id = g.map
        cross join lateral (select y.p, public.conquest_period_start(g, y.p) as starts, public.conquest_period_end(g, y.p) as ends, y.now_ts
            from (select public.conquest_period(g) as p, public.conquest_now() as now_ts) y) x
        where g.status = 'running' and g.ends_at > x.now_ts and (g.round_at is null or g.round_at <= x.now_ts)
            and exists (select 1 from people c where c.game_id = g.id)
    ), done as (
        select r.* from rounds r
        where not r.last and public.conquest_period_length((r.g).period) > interval '10 minutes'
            and exists (select 1 from people c where c.game_id = (r.g).id
                and not exists (select 1 from public.conquest_round_marks k where k.game_id = c.game_id and k.period = r.p and k.user_id = c.user_id))
            and public.conquest_round_done(r.g)
    ), ending as (
        select r.* from rounds r
        where r.ends > r.now_ts and r.ends - r.now_ts <= public.conquest_push_warn((r.g).period) and r.now_ts - r.starts >= public.conquest_push_warn((r.g).period)
    )
    select c.user_id, 'conquest_round'::text, 'Dobývání: všichni dohráli kolo'::text,
        'Hra ' || d.map_title || ': chceš další kolo hned? Klepni na „Chci další kolo“.',
        './?dobyvani=' || (d.g).code,
        'cqr:' || (d.g).id || ':' || c.user_id || ':' || d.p,
        d.starts::text
    from done d
    join people c on c.game_id = (d.g).id
    where not exists (select 1 from public.conquest_round_marks k where k.game_id = c.game_id and k.period = d.p and k.user_id = c.user_id)
        -- hráč bez území (blok 39) další kolo chce sám, upozornění nedostane (jen když na mapě žádný člověk nezbyl, blok 109)
        and public.conquest_round_voter(d.g, c.user_id)
    union all
    select c.user_id, 'conquest_ending'::text,
        case when e.last then 'Dobývání: hra brzy končí' else 'Dobývání: kolo brzy končí' end,
        'Hra ' || e.map_title || ': ' || public.conquest_push_moves(b.moves) || ', ' || case when e.last then 'hra' else 'kolo' end
            || ' skončí za ' || public.conquest_push_time(e.ends - e.now_ts) || '.',
        './?dobyvani=' || (e.g).code,
        'cqe:' || (e.g).id || ':' || c.user_id || ':' || e.p,
        e.ends::text
    from ending e
    join people c on c.game_id = (e.g).id
    cross join lateral (select coalesce((public.conquest_budget((e.g).id, c.user_id) ->> 'left')::integer, 0) as moves) b
    where b.moves > 0 and not public.conquest_round_player_done(e.g, c.user_id)
$$;

-- Boti hry odehrají, co jim podle rozvrhu kola (conquest_bot_slots) patří: tah, jehož čas nastal, jako obléhání, když bot zrovna nečeká
-- na svou odpověď (jeden za volání); tah víc než 2 minuty po čase (hru nikdo neotevřel) okamžitě, nejvýš co rozvrh dovolí. play_all
-- (vývojář) nebo dohrané kolo všech lidí: všechno, co zbývá, hned a okamžitě. throttle (conquest_pulse): nejvýš jednou za 4 s na hru.
-- Bot, který nemá co hrát, má kolo dohrané (bot_idle). Spící boti (hra na den, 23:00–7:00 pražského času, conquest_bot_asleep) nehrají
-- vůbec, ani když lidé kolo dohráli (zbytek odehrají ráno); jen play_all (vývojář). Tah, jehož čas nastal až těsně před spaním (do 2 minut),
-- je okamžitý, ať bitva nezasáhne do noci. Vrací počet tahů.
create or replace function public.conquest_bots_due(gid uuid, play_all boolean default false, throttle boolean default false) returns integer
language plpgsql set search_path = public as $$
declare g public.conquest_games; p integer; b record; budget jsonb; slots timestamptz[]; used integer; made integer := 0; steps integer; hurry boolean;
    instant boolean; now_ts timestamptz := public.conquest_now();
begin
    select * into g from public.conquest_games where id = gid;
    if g.id is null or g.status <> 'running' then return 0; end if;
    if throttle and g.bot_tick_at > now_ts - interval '4 seconds' then return 0; end if;
    if not exists (select 1 from public.conquest_players pl where pl.game_id = gid and (pl.bot_level is not null or public.dev_is_bot(pl.user_id))) then return 0; end if;
    select * into g from public.conquest_games where id = gid for update;
    if throttle and g.bot_tick_at > now_ts - interval '4 seconds' then return 0; end if;
    update public.conquest_games set bot_tick_at = now_ts where id = gid;
    perform public.conquest_housekeep(gid);
    select * into g from public.conquest_games where id = gid;
    if g.status <> 'running' then return 0; end if;
    p := public.conquest_period(g);
    if not play_all and public.conquest_bot_asleep(g, now_ts) then return 0; end if;
    hurry := play_all or public.conquest_round_humans_done(g);
    for b in select pl.user_id, pl.bot_idle from public.conquest_players pl where pl.game_id = gid and (pl.bot_level is not null or public.dev_is_bot(pl.user_id)) order by pl.seat loop
        continue when b.bot_idle is not distinct from p;
        steps := 0;
        loop
            exit when steps >= 15;
            budget := public.conquest_budget(gid, b.user_id);
            exit when coalesce((budget ->> 'left')::integer, 0) <= 0;
            if hurry then instant := true;
            else
                used := (budget ->> 'used')::integer;
                slots := public.conquest_bot_slots(g, b.user_id, p, (budget ->> 'total')::integer);
                exit when used >= coalesce(cardinality(slots), 0) or slots[used + 1] > now_ts;
                instant := now_ts - slots[used + 1] > interval '2 minutes' or public.conquest_bot_asleep(g, now_ts + interval '2 minutes');
                exit when not instant and public.conquest_bot_busy(gid, b.user_id);
            end if;
            if not public.conquest_bot_move(gid, b.user_id, not instant) then
                -- Nemá co hrát: kolo má dohrané (dočasně obléhané cíle se počítají, jen když žádná bitva neběží)
                if hurry or not exists (select 1 from public.conquest_sieges s where s.game_id = gid and s.status = 'open') then
                    update public.conquest_players set bot_idle = p where game_id = gid and user_id = b.user_id;
                end if;
                exit;
            end if;
            steps := steps + 1;
            made := made + 1;
            exit when not instant;
        end loop;
    end loop;
    -- Boti dohráli poslední kolo: hra může skončit hned (conquest_end_early v úklidu)
    if made > 0 then perform public.conquest_housekeep(gid); else perform public.conquest_round_auto_next(gid); end if;
    return made;
end;
$$;

-- Dobývání každou minutu (volá tournament_tick: otevření aplikace, odesílání upozornění, pg_cron): boti ve všech rozehraných hrách i s odpověďmi
-- v bitvách a od bloku 109 také hry jen s lidmi, kterým vypršel čas nebo v nich zůstala bitva po termínu, od bloku 129 i rychlé hry jen s lidmi (další kolo; aplikaci zrovna nikdo nemusí mít otevřenou).
-- Hry se zamykají podle id jako v conquest_lobby (jinak se dva souběžné běhy zablokují navzájem) a chyba jedné hry nezastaví ostatní, turnaje
-- ani upozornění.
create or replace function public.conquest_bots_tick() returns void
language plpgsql set search_path = public as $$
declare gid uuid; now_ts timestamptz := public.conquest_now();
begin
    for gid in select g.id from public.conquest_games g where g.status = 'running' and (g.ends_at <= now_ts or public.conquest_round_fast(g)
                or exists (select 1 from public.conquest_players pl where pl.game_id = g.id and (pl.bot_level is not null or public.dev_is_bot(pl.user_id)))
                or exists (select 1 from public.conquest_sieges s where s.game_id = g.id and s.status = 'open' and s.ends_at + public.conquest_siege_grace() < now_ts))
              order by g.id loop
        begin
            perform public.conquest_bots_due(gid);
            perform public.conquest_housekeep(gid);
        exception when others then raise warning 'Dobývání, hra %: %', gid, sqlerrm;
        end;
    end loop;
end;
$$;

-- Puls hry (aplikace ho volá každé 1,5–3 s, levný): čas serveru (now), stav a konec hry, značka verze (version; když se změní, načíst
-- conquest_state), otevřené bitvy (sieges: conquest_siege_json + can_join), moje bitvy vyhodnocené v posledních 2 minutách (results)
-- a kolo (round: conquest_round_json, blok 26; jen hráčům běžící hry, jinak null).
-- Bitvy po termínu a konec hry napřed líně uklidí. Stejná pravidla viditelnosti jako conquest_state (ne hráčům jen otevřená veřejná hra).
create or replace function public.conquest_pulse(game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; member boolean; now_ts timestamptz := public.conquest_now(); round_info jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.conquest_games where id = game;
    member := g.id is not null and exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid);
    if g.id is null or (not member and not (g.status = 'lobby' and g.visibility = 'public')) then raise exception 'Tahle hra neexistuje, nebo ji nehraješ.' using errcode = '42501'; end if;
    if member and g.status = 'running' then
        -- Boti (blok 42): tahy podle plánu kola, nejvýš jednou za 4 s na hru (conquest_bots_due s throttle)
        if to_regprocedure('public.conquest_bots_due(uuid, boolean, boolean)') is not null then perform public.conquest_bots_due(game, false, true); end if;
        perform public.conquest_siege_tick(g);
        select * into g from public.conquest_games where id = game;
    end if;
    if member and to_regprocedure('public.conquest_round_json(public.conquest_games, uuid)') is not null then
        round_info := public.conquest_round_json(g, uid);
        -- Kolo je dohrané a na Ankh vyřazeného se už nečeká: poslední kolo = hra skončí hned, i když se jinak nic nemění (blok 109),
        -- jiné kolo rychlé hry = začne odpočet do dalšího kola (blok 129)
        if ((round_info ->> 'last')::boolean or (round_info ->> 'auto')::boolean) and (round_info ->> 'done')::boolean
            and round_info ->> 'next_at' is null and round_info ->> 'wait_until' is null and round_info ->> 'hold_until' is null then
            perform public.conquest_housekeep(game);
            select * into g from public.conquest_games where id = game;
            round_info := public.conquest_round_json(g, uid);
        end if;
    end if;
    return jsonb_build_object('id', g.id, 'now', now_ts, 'status', g.status, 'ends_at', g.ends_at, 'version', public.conquest_version(g), 'round', round_info,
        'sieges', case when member then public.conquest_sieges_json(game, uid) else '[]'::jsonb end,
        'results', case when member then coalesce((select jsonb_agg(public.conquest_siege_json(s, uid) order by s.resolved_at, s.id)
            from public.conquest_sieges s where s.game_id = game and s.status = 'resolved' and s.started_at > now_ts - interval '5 minutes'
                and s.resolved_at > now_ts - interval '2 minutes'
                and exists (select 1 from public.conquest_siege_players sp where sp.siege_id = s.id and sp.user_id = uid)), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;

-- Úklid hry: bitvy po termínu (blok 25), poslední kolo dohrané všemi = konec hry hned (blok 42, conquest_end_early), konec hry
-- (Návrat do hry do schématu 38); v rychlé hře po dohraném kole začne odpočet do dalšího kola sám (blok 129, conquest_round_auto_next)
create or replace function public.conquest_housekeep(gid uuid) returns void
language plpgsql set search_path = public as $$
begin
    if to_regprocedure('public.conquest_sieges_due(uuid, boolean)') is not null then perform public.conquest_sieges_due(gid, false); end if;
    if to_regprocedure('public.conquest_end_early(uuid)') is not null then perform public.conquest_end_early(gid); end if;
    perform public.conquest_finish(gid);
    perform public.conquest_respawn(gid);
    if to_regprocedure('public.conquest_round_auto_next(uuid)') is not null then perform public.conquest_round_auto_next(gid); end if;
end;
$$;

-- Odměna hry ve dvou: přeskočené zbytky kol se do 20 minut počítají (ve schema.sql v bloku 21 za conquest_real_length)
-- Délka hry započítaná do odměny ve dvou (blok 129): v rychlé hře se přeskočený zbytek kola počítá, jako by se odehrál (hráči ho přeskočili tím,
-- že dohráli), a kdo se dostal do posledního kola, má celou délku hry. Hry s koly po hodině a po dni počítají skutečný čas. until = konec, nebo teď
create or replace function public.conquest_counted_length(g public.conquest_games, until timestamptz) returns interval
language sql stable set search_path = public as $$
    select case when g.started_at is null then make_interval(mins => public.conquest_minutes(g))
        when public.conquest_period_length(g.period) > interval '10 minutes' then until - g.started_at
        when x.counted >= x.planned - public.conquest_period_length(g.period) then x.planned
        else x.counted end
      from (select g.round_no * public.conquest_period_length(g.period) + (until - coalesce(g.round_at, g.started_at)) as counted,
        make_interval(mins => public.conquest_minutes(g)) as planned) x
$$;
-- Dá hra odměnu? 'ok' = aspoň tři hráči (i boti), nebo hra ve dvou, která má započítaných aspoň 20 minut (conquest_counted_length); 'aspon20' =
-- hrají dva a rozhodne skutečná délka; 'kratka' = hrají dva a 20 minut už to nebude (blok 109, přeskočené zbytky kol blok 129)
create or replace function public.conquest_reward_rule(g public.conquest_games) returns text
language sql stable set search_path = public as $$
    select case when public.conquest_reward_players(g) >= 3 then 'ok'
        when public.conquest_counted_length(g, g.ends_at) < interval '20 minutes' then 'kratka'
        when g.status = 'finished' or (g.status = 'running' and public.conquest_counted_length(g, public.conquest_now()) >= interval '20 minutes') then 'ok'
        else 'aspon20' end
$$;
revoke all on function public.conquest_counted_length(public.conquest_games, timestamptz) from public, anon, authenticated;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 129 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
