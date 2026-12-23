-- Aktualizace databáze ze schématu 101 na 102 (23. 12. 2026): Karetní duel proti lidem (docs/sovicka/98-duel-proti-lidem.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 101:
-- - blok 102: 12 nových tabulek duel_* (bez přístupu přes API) a jejich funkce. Hrát smí jen účty v dev_admins a zkušební účty v duel_settings,
--   takže se pro ostatní hráče nic nemění,
-- - push_pending a push_mark znají pozvánku na duel (druh duel_invite), export_my_data přidá část karetni_duel,
-- - player_reports: nový povolený důvod jmeno a sloupec duel_id,
-- - rámečky: 5 za ligu duelu a 10 nových (unlock_catalog, unlock_ok). Starší aplikace je jen neukáže,
-- - sprostá slova (slova_spatne): novou přezdívku a název skupiny s vyloženě sprostým slovem server odmítne, jméno tvora se jinému hráči
--   nepošle (dárek, výměna, Burza). Dřív uložené přezdívky, názvy skupin a Hnízda v účtech se nemění, vypíše je dev_spatna_jmena,
-- - rate_challenge: do limitu 3 her dvojice za 7 dní se počítají jen hry, které rating změnily. Minulé výsledky se nepřepočítávají,
-- - verze schématu 102 a úloha duel-uklid v pg_cron každých 10 minut.
-- Ze stávajících dat se mění jen dárky, výměny a nabídky, ve kterých je tvor se sprostým jménem: jméno z nich zmizí. Nic se nemaže.
-- Jde spustit opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 102. Potom nasadit Edge Function duel (docs/SUPABASE.md).

alter table public.player_reports drop constraint if exists player_reports_reason_list;
alter table public.player_reports add constraint player_reports_reason_list check (reason in ('prezdivka', 'obrazek', 'jmeno', 'podvadeni', 'obtezovani', 'jine'));

-- ===== 102: Karetní duel proti lidem (docs/sovicka/98-duel-proti-lidem.md) — ZAČÁTEK BLOKU =====
-- Hra dvou lidí kolo po kole. O hře rozhoduje Edge Function duel (supabase/functions/duel) se stejným enginem, jaký má aplikace. Databáze
-- drží stav, předává zprávy, páruje hráče a po hře zapíše výsledek, rating ligy a odměnu. Žádná pravidla karet tu nejsou.
-- - Tabulky mají zapnuté RLS bez jediného pravidla a odebraná práva: nikdo je nečte ani nepíše přímo, jen přes funkce níž. Celý stav hry
--   (duel_games.state) i skrytá úroveň (duel_offers.level, duel_queue.level) nesmí nikdy odejít do telefonu.
-- - Funkce pro hráče (role authenticated): duel_home, duel_offer, duel_queue_join, duel_queue_leave, duel_confirm, duel_invite,
--   duel_invite_answer, duel_invite_cancel, duel_pulse, duel_claim, duel_rematch, duel_league, duel_weekly_leaderboard, duel_balance.
-- - Funkce jen pro server (role service_role, volá je Edge Function): duel_prep_load, duel_prep_save, duel_motor_get, duel_motor_put,
--   duel_load, duel_commit. Kdo volá, ověří Edge Function z přihlášení a předá v p_user.
-- - Zápis tahu je optimistický: duel_commit projde jen se stejným číslem verze (ver), jaké funkce načetla, jinak vrátí null a nic nezmění.
-- - Chyby pro hráče mají v detailu krátký kód (zavreno, plno, balicek, verze, pauza, hra, pryc), podle kterého se aplikace rozhodne.
-- - Co se může změnit bez nového schématu, je v duel_settings: kdo smí hrát, jak často se telefon ptá, limity tarifu a rámečky z ligy.
-- Úklid: duel_cleanup každých 10 minut přes pg_cron (když je), jinak ho pustí otevření duelu. Jde spustit opakovaně.

-- ----- Tabulky -----
create table if not exists public.duel_settings (
    key text primary key,
    value jsonb not null,
    note text not null default ''
);
insert into public.duel_settings (key, value, note) values
    ('pristup', '"dev"', 'kdo smí hrát proti lidem: "dev" jen dev_admins a zkusebni, "vsichni" každý přihlášený'),
    ('zkusebni', '[]', 'uuid zkušebních účtů, které smí hrát i při pristup dev'),
    ('ptej', '{"ceka": 3000, "tah": 15000, "pozadi": 10000, "domu": 5000}', 'po kolika ms se telefon ptá, jestli je něco nového'),
    ('davka', '8000', 'po kolika ms nejpozději poslat dávku zahraných karet, 0 = až když rozhoduje náhoda nebo konec tahu'),
    ('volani_mesic', '500000', 'kolik volání Edge Function je v tarifu na měsíc'),
    ('volani_varovat', '70', 'od kolika procent varovat vývojářský účet (dev_duel_prehled)'),
    ('volani_stop', 'null', 'od kolika procent nejde založit další hru proti lidem, null = nikdy'),
    ('uklid', '"2026-01-01T00:00:00Z"', 'kdy naposledy proběhl úklid')
on conflict (key) do nothing;

-- Balíky s enginem podle otisku (scripts/duel-motor.js): rozehraná hra se dohraje na svém, i když mezitím vyjdou nové karty
create table if not exists public.duel_motory (
    otisk text primary key check (otisk ~ '^[0-9a-f]{32}$'),
    kod text not null check (octet_length(kod) between 1000 and 2000000),
    created_at timestamptz not null default now(),
    used_at timestamptz not null default now()
);
-- Příprava hráče: semínko nabídky karet a balíček ověřený serverem. Nová nabídka až po odehrané hře (duel_offer)
create table if not exists public.duel_offers (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    seed text not null,
    motor text,
    side jsonb,
    level real,
    created_at timestamptz not null default now(),
    saved_at timestamptz,
    used_at timestamptz
);
create table if not exists public.duel_queue (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    motor text not null,
    level real not null,
    rating integer not null,
    waiting boolean not null default false, -- mezitím hraje s botem, nalezenou hru musí potvrdit
    since timestamptz not null,
    seen_at timestamptz not null
);
create table if not exists public.duel_games (
    id uuid primary key default gen_random_uuid(),
    kind text not null check (kind in ('pritel', 'nahodny')),
    status text not null check (status in ('ceka', 'nova', 'hraje', 'konec', 'zrusena')),
    motor text not null,
    ver integer not null default 0,
    state jsonb, -- celá tajná hra (duel-server.js), po hře se maže
    turn smallint, -- strana na tahu, null při výměně karet a po hře
    deadline timestamptz,
    first smallint,
    confirm_until timestamptz, -- status ceka: do kdy potvrdit nalezeného soupeře
    again_of uuid,
    next_game uuid,
    win smallint, -- 0 nebo 1 vítěz, -1 remíza, null nerozhodnuto nebo zrušená
    why text,
    rated boolean not null default false,
    created_at timestamptz not null default now(),
    started_at timestamptz,
    changed_at timestamptz not null default now(),
    ended_at timestamptz,
    clean boolean not null default false -- stav, balíčky, pohledy a zprávy už úklid smazal
);
-- Index jen podle čísla hry, ať zápis tahu nemusí měnit žádný index
create index if not exists duel_games_open_idx on public.duel_games (id) where status in ('ceka', 'nova', 'hraje');
create index if not exists duel_games_dirty_idx on public.duel_games (ended_at) where not clean;
create index if not exists duel_games_ended_idx on public.duel_games (ended_at) where ended_at is not null;
create table if not exists public.duel_players (
    game_id uuid not null references public.duel_games (id) on delete cascade,
    side smallint not null check (side in (0, 1)),
    user_id uuid references public.profiles (id) on delete set null, -- null = Smazaný hráč, soupeři výsledek zůstane
    ok boolean not null default true,
    active boolean not null default true,
    setup jsonb, -- balíček a hrdina od začátku hry (i pro Odvetu), po hře se maže
    view jsonb, -- poslední zpráva pro tohohle hráče bez animací, po hře se maže
    seen_at timestamptz,
    device text, -- na kterém zařízení hraje
    klic text, -- číslo posledního přijatého volání, opakované se neprovede podruhé
    xp smallint not null default 0,
    claimed_at timestamptz,
    again_at timestamptz,
    primary key (game_id, side)
);
-- Najednou jen jedna hra proti člověku
create unique index if not exists duel_players_active_idx on public.duel_players (user_id) where active;
create index if not exists duel_players_user_idx on public.duel_players (user_id);
-- Zprávy pro soupeře toho, kdo hrál (události a mezistavy pro animace). Mizí, jakmile je má
create table if not exists public.duel_events (
    game_id uuid not null references public.duel_games (id) on delete cascade,
    side smallint not null,
    ver integer not null,
    msg jsonb not null,
    created_at timestamptz not null default now(),
    primary key (game_id, side, ver)
);
-- Záznam otázek kvůli nahlášení a podvádění: znění 7 dní, zbytek 90 dní
create table if not exists public.duel_answers (
    id bigint generated always as identity primary key,
    game_id uuid not null references public.duel_games (id) on delete cascade,
    user_id uuid not null references public.profiles (id) on delete cascade,
    turn smallint not null,
    topic text not null,
    item text not null,
    data jsonb,
    pick smallint not null, -- -1 = nestihl to
    good smallint not null,
    correct boolean not null,
    ms integer not null,
    advice boolean not null default false,
    created_at timestamptz not null default now()
);
create index if not exists duel_answers_user_idx on public.duel_answers (user_id, id desc);
create index if not exists duel_answers_game_idx on public.duel_answers (game_id);
create index if not exists duel_answers_data_idx on public.duel_answers (created_at) where data is not null;
create table if not exists public.duel_invites (
    id uuid primary key default gen_random_uuid(),
    from_id uuid not null references public.profiles (id) on delete cascade,
    to_id uuid not null references public.profiles (id) on delete cascade,
    motor text not null,
    status text not null default 'ceka' check (status in ('ceka', 'prijata', 'odmitnuta', 'zrusena')),
    created_at timestamptz not null default now(),
    seen_at timestamptz not null default now(), -- kdy se naposledy ozval ten, kdo zve
    preparing_at timestamptz, -- pozvaný si vybírá balíček
    game_id uuid,
    check (from_id <> to_id)
);
create unique index if not exists duel_invites_from_idx on public.duel_invites (from_id) where status = 'ceka';
create index if not exists duel_invites_to_idx on public.duel_invites (to_id) where status = 'ceka';
create index if not exists duel_invites_created_idx on public.duel_invites (created_at);
-- Liga duelu: vlastní rating (s ligou výzev se nemíchá) a historie změn. Hra se po 90 dnech maže, historie zůstává jako u výzev
create table if not exists public.duel_rating (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    rating integer not null default 1000 check (rating >= 100),
    games integer not null default 0,
    wins integer not null default 0,
    losses integer not null default 0,
    draws integer not null default 0,
    updated_at timestamptz not null default now()
);
create table if not exists public.duel_rating_history (
    game_id uuid not null,
    user_id uuid not null references public.profiles (id) on delete cascade,
    opponent_id uuid references public.profiles (id) on delete set null,
    outcome text not null check (outcome in ('win', 'loss', 'draw')),
    delta integer not null,
    rating_after integer not null,
    capped boolean not null default false,
    created_at timestamptz not null default now(),
    primary key (game_id, user_id)
);
create index if not exists duel_rating_history_week_idx on public.duel_rating_history (created_at desc);
create index if not exists duel_rating_history_user_idx on public.duel_rating_history (user_id, opponent_id, created_at desc);
-- Počet volání Edge Function po dnech kvůli limitu tarifu (osm řádků na den, ať na sebe volání nečekají)
create table if not exists public.duel_usage (
    day date not null,
    shard smallint not null,
    calls bigint not null default 0,
    primary key (day, shard)
);
do $$ declare t text; begin
    foreach t in array array['duel_settings', 'duel_motory', 'duel_offers', 'duel_queue', 'duel_games', 'duel_players', 'duel_events', 'duel_answers', 'duel_invites',
        'duel_rating', 'duel_rating_history', 'duel_usage'] loop
        execute format('alter table public.%I enable row level security', t);
        execute format('revoke all on public.%I from public, anon, authenticated', t);
    end loop;
end $$;

-- ----- Pomocné funkce (jen interně) -----
-- Čas: skutečný i po čekání na zámek (mudrlant.test_now používají jen testy)
create or replace function public.duel_now() returns timestamptz
language sql volatile set search_path = public as $$
    select coalesce(nullif(current_setting('mudrlant.test_now', true), '')::timestamptz, clock_timestamp())
$$;
create or replace function public.duel_ms(p_at timestamptz) returns bigint
language sql immutable set search_path = public as $$ select round(extract(epoch from p_at) * 1000)::bigint $$;
create or replace function public.duel_set(p_key text) returns jsonb
language sql stable set search_path = public as $$ select s.value from public.duel_settings s where s.key = p_key $$;
create or replace function public.duel_error(p_code text, p_text text) returns void
language plpgsql set search_path = public as $$ begin raise exception '%', p_text using errcode = 'P0001', detail = p_code; end $$;

-- Kdo smí hrát proti lidem (duel_settings pristup a zkusebni)
create or replace function public.duel_access(p_uid uuid) returns boolean
language sql stable set search_path = public as $$
    select p_uid is not null and (coalesce(public.duel_set('pristup') = '"vsichni"'::jsonb, false)
        or exists (select 1 from public.dev_admins a where a.user_id = p_uid)
        or coalesce(public.duel_set('zkusebni') ? p_uid::text, false))
$$;
-- Volání Edge Function v tomhle měsíci (pražský čas)
create or replace function public.duel_calls() returns bigint
language sql stable set search_path = public as $$
    select coalesce(sum(u.calls), 0)::bigint from public.duel_usage u
    where u.day >= date_trunc('month', public.duel_now() at time zone 'Europe/Prague')::date
$$;
create or replace function public.duel_count() returns void
language sql volatile set search_path = public as $$
    insert into public.duel_usage as u (day, shard, calls) values ((public.duel_now() at time zone 'Europe/Prague')::date, floor(random() * 8)::smallint, 1)
    on conflict (day, shard) do update set calls = u.calls + 1
$$;
create or replace function public.duel_full() returns boolean
language sql stable set search_path = public as $$
    select case when jsonb_typeof(public.duel_set('volani_stop')) = 'number'
        then public.duel_calls() * 100 >= (public.duel_set('volani_stop'))::numeric * (public.duel_set('volani_mesic'))::numeric else false end
$$;
-- Přihlášení, přístup a u nové hry i limit tarifu
create or replace function public.duel_check(p_uid uuid, p_new boolean default false) returns void
language plpgsql stable set search_path = public as $$
begin
    if p_uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if not public.duel_access(p_uid) then perform public.duel_error('zavreno', 'Hra proti lidem zatím není otevřená.'); end if;
    if p_new and public.duel_full() then perform public.duel_error('plno', 'Hry proti lidem mají do konce měsíce plno. S botem hrát můžeš dál.'); end if;
end;
$$;

-- Co o hráči vidí soupeř. Skrytá úroveň tu schválně není
create or replace function public.duel_person(p_uid uuid) returns jsonb
language sql stable set search_path = public as $$
    select coalesce((select jsonb_build_object('id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color, 'frame', p.frame,
            'title_pref', p.title_pref, 'xp', p.xp, 'owl', p.owl, 'prestige', p.prestige, 'rating', coalesce(r.rating, 1000),
            'liga', public.rating_league(coalesce(r.rating, 1000)), 'her', coalesce(r.games, 0))
        from public.profiles p left join public.duel_rating r on r.user_id = p.id where p.id = p_uid),
        jsonb_build_object('id', null, 'display_name', 'Smazaný hráč'))
$$;
-- Verze dvou telefonů: stejna, moje_stara, jeho_stara (podle toho, který balík přišel na server dřív)
create or replace function public.duel_versions(p_mine text, p_theirs text) returns text
language sql stable set search_path = public as $$
    select case when p_mine = p_theirs then 'stejna'
        when (select m.created_at from public.duel_motory m where m.otisk = p_mine) > (select m.created_at from public.duel_motory m where m.otisk = p_theirs) then 'jeho_stara'
        else 'moje_stara' end
$$;
-- Hotový balíček na hru: ověřený serverem nejvýš před hodinou a pro stejnou verzi karet, jakou má telefon
create or replace function public.duel_ready(p_uid uuid, p_motor text) returns public.duel_offers
language plpgsql set search_path = public as $$
declare o public.duel_offers;
begin
    select * into o from public.duel_offers d where d.user_id = p_uid;
    if o.side is null or o.saved_at < public.duel_now() - interval '1 hour' then perform public.duel_error('balicek', 'Nejdřív si připrav balíček.'); end if;
    if o.motor is distinct from p_motor then perform public.duel_error('verze', 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.'); end if;
    return o;
end;
$$;
-- Hra začne: balíčky jsou použité, hledání a vlastní čekající pozvánky končí
create or replace function public.duel_begin(p_game uuid) returns void
language plpgsql set search_path = public as $$
declare at timestamptz := public.duel_now(); ids uuid[];
begin
    update public.duel_games set status = 'nova', confirm_until = null, changed_at = at where id = p_game;
    select array_agg(p.user_id) into ids from public.duel_players p where p.game_id = p_game;
    update public.duel_offers set used_at = at where user_id = any (ids);
    delete from public.duel_queue where user_id = any (ids);
    update public.duel_invites set status = 'zrusena' where from_id = any (ids) and status = 'ceka';
    update public.duel_motory m set used_at = at from public.duel_games g where g.id = p_game and m.otisk = g.motor;
end;
$$;
-- Nová hra dvou hráčů. Kdo má ok = false, musí ji do 20 sekund potvrdit (mezitím hraje s botem)
create or replace function public.duel_make(p_kind text, p_motor text, p_a uuid, p_b uuid, p_setup_a jsonb, p_setup_b jsonb,
    p_ok_a boolean default true, p_ok_b boolean default true, p_first smallint default null, p_again uuid default null) returns uuid
language plpgsql set search_path = public as $$
declare gid uuid := gen_random_uuid(); at timestamptz := public.duel_now();
begin
    insert into public.duel_games (id, kind, status, motor, first, again_of, created_at, changed_at, confirm_until)
    values (gid, p_kind, 'ceka', p_motor, p_first, p_again, at, at, at + interval '20 seconds');
    insert into public.duel_players (game_id, side, user_id, ok, setup, seen_at) values (gid, 0, p_a, p_ok_a, p_setup_a, at), (gid, 1, p_b, p_ok_b, p_setup_b, at);
    if p_ok_a and p_ok_b then perform public.duel_begin(gid); end if;
    return gid;
end;
$$;

-- Rating po hře: stejný vzorec jako rate_challenge (ELO, K = 24, nejméně 100, součet změn nula). S týmž soupeřem se za 7 dní počítají
-- nejvýš 3 hry, další se zapíšou se změnou 0. Bez soupeře (smazaný účet) se nic nemění.
create or replace function public.duel_rate(p_game uuid) returns void
language plpgsql set search_path = public as $$
declare
    g public.duel_games;
    a uuid; b uuid; ra integer; rb integer; score numeric; da integer; is_capped boolean;
    at timestamptz := public.duel_now();
    out_a text; out_b text;
begin
    select * into g from public.duel_games x where x.id = p_game;
    if not g.rated or g.win is null then return; end if;
    select p.user_id into a from public.duel_players p where p.game_id = p_game and p.side = 0;
    select p.user_id into b from public.duel_players p where p.game_id = p_game and p.side = 1;
    if a is null or b is null then return; end if;
    insert into public.duel_rating (user_id, updated_at) values (a, at), (b, at) on conflict (user_id) do nothing;
    perform 1 from public.duel_rating r where r.user_id in (a, b) order by r.user_id for update;
    if exists (select 1 from public.duel_rating_history h where h.game_id = p_game) then return; end if;
    select r.rating into ra from public.duel_rating r where r.user_id = a;
    select r.rating into rb from public.duel_rating r where r.user_id = b;
    score := case g.win when 0 then 1 when 1 then 0 else 0.5 end;
    is_capped := (select count(*) from public.duel_rating_history h where h.user_id = a and h.opponent_id = b and not h.capped and h.created_at > at - interval '7 days') >= 3;
    da := case when is_capped then 0 else round(24 * (score - 1 / (1 + power(10::numeric, (rb - ra)::numeric / 400))))::integer end;
    da := least(greatest(da, 100 - ra), rb - 100);
    out_a := case when score = 1 then 'win' when score = 0 then 'loss' else 'draw' end;
    out_b := case when score = 1 then 'loss' when score = 0 then 'win' else 'draw' end;
    update public.duel_rating r set rating = r.rating + case when r.user_id = a then da else -da end, games = r.games + 1,
        wins = r.wins + (case when r.user_id = a then out_a else out_b end = 'win')::integer,
        losses = r.losses + (case when r.user_id = a then out_a else out_b end = 'loss')::integer,
        draws = r.draws + (out_a = 'draw')::integer, updated_at = at
    where r.user_id in (a, b);
    insert into public.duel_rating_history (game_id, user_id, opponent_id, outcome, delta, rating_after, capped, created_at)
    values (p_game, a, b, out_a, da, ra + da, is_capped, at), (p_game, b, a, out_b, -da, rb - da, is_capped, at);
end;
$$;
-- Konec hry: výsledek, odměny hráčů a rating v jedné transakci s posledním tahem. win null = zrušená
create or replace function public.duel_finish(p_game uuid, p_win smallint, p_why text, p_rated boolean, p_xp0 integer, p_xp1 integer) returns void
language plpgsql set search_path = public as $$
declare at timestamptz := public.duel_now();
begin
    update public.duel_games set status = case when p_win is null then 'zrusena' else 'konec' end, win = p_win, why = left(p_why, 20),
        rated = p_rated and p_win is not null, turn = null, deadline = null, ended_at = at, changed_at = at where id = p_game;
    update public.duel_players set active = false, xp = case side when 0 then greatest(0, p_xp0) else greatest(0, p_xp1) end where game_id = p_game;
    update public.duel_motory m set used_at = at from public.duel_games g where g.id = p_game and m.otisk = g.motor;
    perform public.duel_rate(p_game);
end;
$$;
-- Nedohrané hry jednoho hráče: nepotvrzený soupeř (kdo se neozval, přestane hledat, druhý hledá dál), hra, kterou nikdo nezačal, a hra, ve
-- které se 10 minut nikdo neozval (jinak ji zruší rozhodčí sám, tohle je pojistka, když se nikdo nevrátí)
create or replace function public.duel_tidy(p_uid uuid default null) returns integer
language plpgsql set search_path = public as $$
declare g record; n integer := 0; at timestamptz := public.duel_now();
begin
    -- Zamknou se jen hry, které se opravdu uklidí, a když některou právě drží někdo jiný, přeskočí se (rozehrané hry úklid nezdrží)
    for g in
        select x.id, x.status from public.duel_games x
        where ((x.status = 'ceka' and x.confirm_until < at) or (x.status in ('nova', 'hraje') and x.changed_at < at - interval '11 minutes'
                and not exists (select 1 from public.duel_players p where p.game_id = x.id and p.seen_at >= at - interval '11 minutes')))
            and (p_uid is null or exists (select 1 from public.duel_players p where p.game_id = x.id and p.user_id = p_uid and p.active))
        order by x.id for update of x skip locked
    loop
        if g.status = 'ceka' then
            delete from public.duel_queue q using public.duel_players p where p.game_id = g.id and p.user_id = q.user_id and not p.ok;
            delete from public.duel_games where id = g.id;
        else
            perform public.duel_finish(g.id, null, 'zrusena', false, 0, 0);
        end if;
        n := n + 1;
    end loop;
    return n;
end;
$$;

-- Úklid (98.10). Vrací počty, ať jde zkontrolovat
create or replace function public.duel_cleanup() returns jsonb
language plpgsql security definer set search_path = public as $$
declare at timestamptz := public.duel_now(); a integer; b integer; c integer; d integer; e integer; f integer; h integer;
begin
    update public.duel_settings set value = to_jsonb(at) where key = 'uklid';
    a := public.duel_tidy();
    delete from public.duel_queue q where q.seen_at < at - interval '30 seconds' and not exists (select 1 from public.duel_players p where p.user_id = q.user_id and p.active);
    get diagnostics b = row_count;
    delete from public.duel_invites i where i.created_at < at - interval '1 day';
    get diagnostics c = row_count;
    -- Hodinu po hře zmizí celý stav, balíčky, pohledy i nedoručené animace. Zůstane jen výsledek
    with done as (update public.duel_games g set state = null, clean = true where not g.clean and g.ended_at < at - interval '1 hour' returning g.id),
        players as (update public.duel_players p set setup = null, view = null, device = null, klic = null from done where p.game_id = done.id),
        events as (delete from public.duel_events v using done where v.game_id = done.id)
    select count(*) into d from done;
    update public.duel_answers w set data = null where w.data is not null and w.created_at < at - interval '7 days';
    get diagnostics e = row_count;
    delete from public.duel_games g where g.ended_at < at - interval '90 days';
    get diagnostics f = row_count;
    delete from public.duel_motory m where m.used_at < at - interval '2 days' and not exists (select 1 from public.duel_games g where g.motor = m.otisk and g.status in ('ceka', 'nova', 'hraje'));
    get diagnostics h = row_count;
    delete from public.duel_usage u where u.day < (at - interval '400 days')::date;
    return jsonb_build_object('hry', a, 'fronta', b, 'pozvanky', c, 'stavy', d, 'otazky', e, 'stare_hry', f, 'motory', h);
end;
$$;

-- ----- Pro hráče: příprava, hledání a pozvánky -----
-- Semínko nabídky půjčených a dalších karet. Nová nabídka je až po odehrané hře, zrušením přípravy se lepší nevylosuje. Se stejnou
-- nabídkou jde hrát znovu (balíček z minula). hotovo = balíček už server ověřil
create or replace function public.duel_offer(p_new boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); o public.duel_offers; at timestamptz := public.duel_now();
begin
    perform public.duel_check(uid);
    insert into public.duel_offers (user_id, seed, created_at) values (uid, replace(gen_random_uuid()::text, '-', ''), at) on conflict (user_id) do nothing;
    if p_new then
        update public.duel_offers set seed = replace(gen_random_uuid()::text, '-', ''), created_at = at, used_at = null, side = null, level = null, motor = null, saved_at = null
        where user_id = uid and used_at is not null;
    end if;
    select * into o from public.duel_offers d where d.user_id = uid;
    return jsonb_build_object('seminko', o.seed, 'pouzita', o.used_at is not null, 'hotovo', o.side is not null and o.saved_at > at - interval '1 hour', 'motor', o.motor);
end;
$$;

-- Jak dlouho hráč nemůže k cizímu soupeři: od třetí hry za den, kterou opustil dřív, než se začala počítat, 10 minut (98.14)
create or replace function public.duel_pause(p_uid uuid) returns bigint
language sql stable set search_path = public as $$
    select case when count(*) >= 3 then greatest(0, 600000 - (public.duel_ms(public.duel_now()) - public.duel_ms(max(g.ended_at)))) else 0 end
    from public.duel_players p join public.duel_games g on g.id = p.game_id
    where p.user_id = p_uid and g.status = 'konec' and not g.rated and g.why in ('concede', 'idle') and g.win = 1 - p.side
        and (g.ended_at at time zone 'Europe/Prague')::date = (public.duel_now() at time zone 'Europe/Prague')::date
$$;
-- O kolik se smí lišit skrytá úroveň podle délky hledání (85.19): 0,5 bodu, po 10 s 1 bod, po 20 s 2 body
create or replace function public.duel_window(p_since timestamptz) returns real
language sql stable set search_path = public as $$
    select case when public.duel_now() - p_since < interval '10 seconds' then 0.5 when public.duel_now() - p_since < interval '20 seconds' then 1 else 2 end::real
$$;
-- Hledání náhodného soupeře. Telefon volá opakovaně (nejdéle po 30 s, jinak hledání skončí) a při tom se hledá. p_waiting = mezitím hraje
-- s botem, nalezeného soupeře pak musí potvrdit (duel_confirm). Vrací { stav: 'hledam', od, pristi } nebo { stav: 'hra', hra }.
create or replace function public.duel_queue_join(p_motor text, p_waiting boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    at timestamptz;
    o public.duel_offers; me public.duel_queue; foe public.duel_queue; fo public.duel_offers;
    gid uuid; points integer; ms bigint;
begin
    perform public.duel_check(uid, true);
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    at := public.duel_now();
    perform public.duel_tidy(uid);
    select p.game_id into gid from public.duel_players p where p.user_id = uid and p.active;
    if found then return jsonb_build_object('stav', 'hra', 'hra', gid); end if;
    o := public.duel_ready(uid, p_motor);
    ms := public.duel_pause(uid);
    if ms > 0 then perform public.duel_error('pauza', 'Dnes už víckrát tvoje hra skončila hned na začátku. Další soupeř se najde za ' || ceil(ms / 60000.0) || ' min.'); end if;
    points := coalesce((select r.rating from public.duel_rating r where r.user_id = uid), 1000);
    insert into public.duel_queue as q (user_id, motor, level, rating, waiting, since, seen_at)
    values (uid, p_motor, o.level + greatest(-1, least(1, (points - 1000) / 200.0)), points, coalesce(p_waiting, false), at, at)
    on conflict (user_id) do update set motor = excluded.motor, level = excluded.level, rating = excluded.rating, waiting = excluded.waiting, seen_at = at,
        since = case when q.seen_at < at - interval '30 seconds' then at else q.since end
    returning * into me;
    select q.* into foe from public.duel_queue q
    where q.user_id <> uid and q.motor = me.motor and q.seen_at > at - interval '30 seconds'
        and abs(q.level - me.level) <= least(public.duel_window(q.since), public.duel_window(me.since))
        and not public.is_blocked(uid, q.user_id)
        and not exists (select 1 from public.duel_players p where p.user_id = q.user_id and p.active)
        and exists (select 1 from public.duel_offers d where d.user_id = q.user_id and d.side is not null and d.motor = q.motor)
    order by abs(q.rating - me.rating), q.since, q.user_id limit 1;
    if not found then return jsonb_build_object('stav', 'hledam', 'od', public.duel_ms(at) - public.duel_ms(me.since), 'pristi', (public.duel_set('ptej') -> 'ceka')); end if;
    select * into fo from public.duel_offers d where d.user_id = foe.user_id;
    gid := public.duel_make('nahodny', me.motor, uid, foe.user_id, o.side, fo.side, not me.waiting, not foe.waiting);
    return jsonb_build_object('stav', 'hra', 'hra', gid);
end;
$$;
create or replace function public.duel_queue_leave() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    delete from public.duel_queue where user_id = uid;
end;
$$;
-- Našel se soupeř a hráč mezitím hraje s botem: Hrát, nebo ne. Kdo odmítne nebo se do 20 s neozve, přestane hledat, druhý hledá dál
create or replace function public.duel_confirm(p_game uuid, p_yes boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    perform public.duel_tidy(uid);
    select x.* into g from public.duel_games x join public.duel_players p on p.game_id = x.id and p.user_id = uid where x.id = p_game;
    if not found then return jsonb_build_object('stav', 'neni'); end if;
    if g.status <> 'ceka' then return jsonb_build_object('stav', g.status); end if;
    if not coalesce(p_yes, false) then
        delete from public.duel_queue where user_id = uid;
        delete from public.duel_games where id = p_game;
        return jsonb_build_object('stav', 'neni');
    end if;
    update public.duel_players set ok = true, seen_at = public.duel_now() where game_id = p_game and user_id = uid;
    if not exists (select 1 from public.duel_players p where p.game_id = p_game and not p.ok) then
        perform public.duel_begin(p_game);
        return jsonb_build_object('stav', 'nova');
    end if;
    return jsonb_build_object('stav', 'ceka');
end;
$$;

-- Pozvánka platí 10 minut (15, když si pozvaný už vybírá balíček) a jen dokud ten, kdo zve, čeká v aplikaci
create or replace function public.duel_invite_alive(i public.duel_invites) returns boolean
language sql stable set search_path = public as $$
    select i.status = 'ceka' and i.seen_at > public.duel_now() - interval '45 seconds'
        and i.created_at > public.duel_now() - case when i.preparing_at is null then interval '10 minutes' else interval '15 minutes' end
$$;
-- Pozvat přítele. Vrací { stav: 'ceka', id }, nebo { stav: 'zve_te', id }, když mezitím pozval on
create or replace function public.duel_invite(p_friend uuid, p_motor text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz; i public.duel_invites;
begin
    perform public.duel_check(uid, true);
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    at := public.duel_now();
    perform public.duel_tidy(uid);
    if p_friend is null or public.is_blocked(uid, p_friend) or not exists (select 1 from public.friendships f where f.status = 'accepted'
        and ((f.user_id = uid and f.friend_id = p_friend) or (f.user_id = p_friend and f.friend_id = uid))) then
        perform public.duel_error('pritel', 'Pozvat jde jen přítele.');
    end if;
    if not public.duel_access(p_friend) then perform public.duel_error('zavreno', 'Tvůj přítel hru proti lidem zatím nemá otevřenou.'); end if;
    if exists (select 1 from public.duel_players p where p.user_id = uid and p.active) then perform public.duel_error('hra', 'Nejdřív dohraj rozehranou hru.'); end if;
    perform public.duel_ready(uid, p_motor);
    select * into i from public.duel_invites x where x.from_id = p_friend and x.to_id = uid and public.duel_invite_alive(x);
    if found then return jsonb_build_object('stav', 'zve_te', 'id', i.id); end if;
    select * into i from public.duel_invites x where x.from_id = uid and x.to_id = p_friend and x.motor = p_motor and public.duel_invite_alive(x);
    if found then
        update public.duel_invites set seen_at = at where id = i.id;
        return jsonb_build_object('stav', 'ceka', 'id', i.id);
    end if;
    if (select count(*) from public.duel_invites x where x.from_id = uid and x.created_at > at - interval '1 hour') >= 20 then
        perform public.duel_error('moc', 'Pozvánek už bylo moc. Zkus to za chvíli.');
    end if;
    update public.duel_invites set status = 'zrusena' where from_id = uid and status = 'ceka';
    insert into public.duel_invites (from_id, to_id, motor, created_at, seen_at) values (uid, p_friend, p_motor, at, at) returning * into i;
    return jsonb_build_object('stav', 'ceka', 'id', i.id);
end;
$$;
create or replace function public.duel_invite_cancel(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    update public.duel_invites set status = 'zrusena' where id = p_id and from_id = uid and status = 'ceka';
end;
$$;
-- Odpověď pozvaného: 'pripravuje' (vybírá si balíček, ten druhý to vidí), 'ano' (hra začne), 'ne'. Vrací { stav, hra }
create or replace function public.duel_invite_answer(p_id uuid, p_answer text, p_motor text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); i public.duel_invites; mine public.duel_offers; theirs public.duel_offers; gid uuid;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    perform public.duel_tidy(uid);
    select * into i from public.duel_invites x where x.id = p_id and x.to_id = uid for update;
    if i.status = 'prijata' then return jsonb_build_object('stav', 'hra', 'hra', i.game_id); end if;
    if i.id is null or not public.duel_invite_alive(i) or public.is_blocked(uid, i.from_id) then perform public.duel_error('pryc', 'Pozvánka už neplatí.'); end if;
    if p_answer = 'ne' then
        update public.duel_invites set status = 'odmitnuta' where id = i.id;
        return jsonb_build_object('stav', 'odmitnuta');
    end if;
    perform public.duel_check(uid, true);
    if p_answer = 'pripravuje' then
        update public.duel_invites set preparing_at = coalesce(preparing_at, public.duel_now()) where id = i.id;
        return jsonb_build_object('stav', 'ceka');
    end if;
    if p_answer is distinct from 'ano' then raise exception 'Neznámá odpověď.' using errcode = '22023'; end if;
    if exists (select 1 from public.duel_players p where p.user_id = uid and p.active) then perform public.duel_error('hra', 'Nejdřív dohraj rozehranou hru.'); end if;
    if exists (select 1 from public.duel_players p where p.user_id = i.from_id and p.active) then perform public.duel_error('pryc', 'Tvůj přítel už hraje s někým jiným.'); end if;
    if p_motor is distinct from i.motor then
        perform public.duel_error('verze', case public.duel_versions(p_motor, i.motor) when 'jeho_stara' then 'Čeká se, až si tvůj přítel aktualizuje aplikaci.'
            else 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.' end);
    end if;
    mine := public.duel_ready(uid, p_motor);
    select * into theirs from public.duel_offers d where d.user_id = i.from_id;
    if theirs.side is null or theirs.motor <> i.motor then perform public.duel_error('pryc', 'Pozvánka už neplatí.'); end if;
    update public.duel_invites set status = 'prijata' where id = i.id;
    gid := public.duel_make('pritel', i.motor, i.from_id, uid, theirs.side, mine.side);
    update public.duel_invites set game_id = gid where id = i.id;
    return jsonb_build_object('stav', 'hra', 'hra', gid);
end;
$$;

-- ----- Pro hráče: hra a výsledek -----
-- Výsledek očima jedné strany, i se změnou v lize (liga null = hra se do ligy nepočítala)
create or replace function public.duel_result(g public.duel_games, p_side smallint) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('vysledek', case when g.win is null then 'zrusena' when g.win = -1 then 'draw' when g.win = p_side then 'win' else 'loss' end,
        'proc', g.why, 'pocita', g.rated, 'xp', p.xp, 'vyzvednuto', p.claimed_at is not null,
        'liga', (select jsonb_build_object('zmena', h.delta, 'rating', h.rating_after, 'liga', public.rating_league(h.rating_after), 'nad_limit', h.capped)
            from public.duel_rating_history h where h.game_id = g.id and h.user_id = p.user_id))
    from public.duel_players p where p.game_id = g.id and p.side = p_side
$$;
-- Odveta: do 60 s po hře ji musí chtít oba (ja, on), do = kolik ms zbývá, hra = nová hra
create or replace function public.duel_again(g public.duel_games, p_side smallint) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('ja', (select p.again_at is not null from public.duel_players p where p.game_id = g.id and p.side = p_side),
        'on', (select p.again_at is not null from public.duel_players p where p.game_id = g.id and p.side = 1 - p_side),
        'do', greatest(0, 60000 - (public.duel_ms(public.duel_now()) - public.duel_ms(g.ended_at))), 'hra', g.next_game)
$$;
-- Je něco nového? Volá hráč ve hře každé 3 s (pristi). p_ver = poslední verze, kterou telefon zná (0 = žádná). Vrací:
--   { stav, ver, zpravy: [{ ver, stari, m }] (co se stalo od p_ver, stari = před kolika ms), skok (něco chybí, zpravy jsou jen hotový stav),
--     pozde (termín vypršel, telefon má zavolat Edge Function), ticho (kolik ms se soupeř neozval), jinde (hraje se na jiném zařízení),
--     potvrdit (nalezený soupeř čeká na Hrát, do = ms), vysledek a odveta po hře, pristi }
-- Dotaz funkci na serveru nespouští a nepočítá se do limitu volání. Doručené zprávy se tím mažou.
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
-- Vyzvednout odměnu: claimed_now je true jen poprvé, i ze dvou zařízení. XP pak připíše aplikace do společného denního stropu s boty.
-- Nevyzvednutá odměna počká 7 dní
create or replace function public.duel_claim(p_game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me public.duel_players; g public.duel_games; fresh boolean := false; at timestamptz := public.duel_now();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid for update;
    if not found then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
    select * into g from public.duel_games x where x.id = p_game;
    if g.status not in ('konec', 'zrusena') then raise exception 'Hra ještě neskončila.' using errcode = '22023'; end if;
    if me.claimed_at is null and g.ended_at > at - interval '7 days' then
        update public.duel_players set claimed_at = at where game_id = p_game and side = me.side;
        fresh := true;
    end if;
    return public.duel_result(g, me.side) || jsonb_build_object('claimed_now', fresh);
end;
$$;
-- Odveta: stejné balíčky, začíná ten druhý. Hra vznikne, až ji do 60 s po hře chtějí oba
create or replace function public.duel_rematch(p_game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games; me public.duel_players; foe public.duel_players; gid uuid;
begin
    perform public.duel_check(uid, true);
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    select * into g from public.duel_games x where x.id = p_game for update;
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = uid;
    if not found then raise exception 'Tahle hra není tvoje.' using errcode = '42501'; end if;
    if g.next_game is not null then return public.duel_again(g, me.side); end if;
    select * into foe from public.duel_players p where p.game_id = p_game and p.side = 1 - me.side;
    if g.status <> 'konec' or g.ended_at < public.duel_now() - interval '60 seconds' or foe.user_id is null or me.setup is null or public.is_blocked(uid, foe.user_id)
        or exists (select 1 from public.duel_players p where p.user_id in (uid, foe.user_id) and p.active) then
        perform public.duel_error('pryc', 'Na odvetu už je pozdě.');
    end if;
    update public.duel_players set again_at = public.duel_now() where game_id = p_game and side = me.side and again_at is null;
    if foe.again_at is not null then
        gid := public.duel_make(g.kind, g.motor, case me.side when 0 then uid else foe.user_id end, case me.side when 0 then foe.user_id else uid end,
            case me.side when 0 then me.setup else foe.setup end, case me.side when 0 then foe.setup else me.setup end, true, true, (1 - g.first)::smallint, p_game);
        update public.duel_games set next_game = gid where id = p_game returning * into g;
    end if;
    return public.duel_again(g, me.side);
end;
$$;

-- ----- Liga duelu (98.18) -----
create or replace function public.duel_peaks(p_uid uuid) returns table (month text, peak integer, games integer)
language sql stable set search_path = public as $$
    select to_char(h.created_at at time zone 'Europe/Prague', 'YYYY-MM'), max(h.rating_after)::integer, count(*)::integer
    from public.duel_rating_history h where h.user_id = p_uid group by 1
$$;
-- Liga a sezóny hráče (bez parametru moje). month, seasons a best mají stejný tvar jako league_seasons u výzev
create or replace function public.duel_league(p_player uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
    uid uuid := coalesce(p_player, auth.uid());
    now_month text := to_char(public.duel_now() at time zone 'Europe/Prague', 'YYYY-MM');
    first_month text := to_char(date_trunc('month', public.duel_now() at time zone 'Europe/Prague') - interval '12 months', 'YYYY-MM');
    r public.duel_rating;
begin
    if auth.uid() is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into r from public.duel_rating x where x.user_id = uid;
    return jsonb_build_object('rating', coalesce(r.rating, 1000), 'liga', public.rating_league(coalesce(r.rating, 1000)), 'her', coalesce(r.games, 0),
        'vyhry', coalesce(r.wins, 0), 'prohry', coalesce(r.losses, 0), 'remizy', coalesce(r.draws, 0), 'month', now_month,
        'seasons', coalesce((select jsonb_agg(jsonb_build_object('month', p.month, 'league', public.rating_league(p.peak), 'peak', p.peak, 'games', p.games,
                'finished', p.month < now_month) order by p.month desc) from public.duel_peaks(uid) p where p.month >= first_month and p.month <= now_month), '[]'::jsonb),
        'best', (select jsonb_build_object('month', p.month, 'league', public.rating_league(p.peak), 'peak', p.peak)
            from public.duel_peaks(uid) p where p.month < now_month order by p.peak desc, p.month limit 1));
end;
$$;
-- Týdenní žebříček: 20 hráčů s největším ziskem od pondělí 00:00 (Praha), stejné sloupce jako weekly_leaderboard
drop function if exists public.duel_weekly_leaderboard();
create or replace function public.duel_weekly_leaderboard() returns table (
    id uuid, display_name text, avatar text, color text, frame text, title_pref text, xp integer,
    rating integer, league text, week_delta integer, week_wins integer, week_games integer, owl text, prestige integer
)
language sql stable security definer set search_path = public as $$
    with week as (
        select h.user_id, sum(h.delta)::integer as delta, (count(*) filter (where h.outcome = 'win'))::integer as wins, count(*)::integer as games
        from public.duel_rating_history h
        where h.created_at >= (date_trunc('week', public.duel_now() at time zone 'Europe/Prague') at time zone 'Europe/Prague')
        group by h.user_id
    )
    select p.id, p.display_name, p.avatar, p.color, p.frame, p.title_pref, p.xp, r.rating, public.rating_league(r.rating), w.delta, w.wins, w.games, p.owl, p.prestige::integer
    from week w join public.profiles p on p.id = w.user_id join public.duel_rating r on r.user_id = w.user_id
    where auth.uid() is not null
    order by w.delta desc, w.wins desc, r.rating desc, p.display_name
    limit 20;
$$;
-- Vzájemná bilance s jedním hráčem (třeba 3 : 2)
create or replace function public.duel_balance(p_player uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
    if auth.uid() is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return (select jsonb_build_object('win', count(*) filter (where h.outcome = 'win'), 'loss', count(*) filter (where h.outcome = 'loss'), 'draw', count(*) filter (where h.outcome = 'draw'))
        from public.duel_rating_history h where h.user_id = auth.uid() and h.opponent_id = p_player);
end;
$$;
-- Nejlepší liga skončené sezóny duelu (pořadí 1 = bronz … 6 = mistr, 0 = žádná). Odemyká rámečky duelu (pravidlo duel-league: v unlock_ok)
create or replace function public.duel_best_rank(uid uuid) returns integer
language sql stable security definer set search_path = public as $$
    select coalesce(max(array_position(array['bronz', 'stribro', 'zlato', 'platina', 'diamant', 'mistr'], public.rating_league(p.peak))), 0)::integer
    from public.duel_peaks(uid) p where p.month < to_char(public.duel_now() at time zone 'Europe/Prague', 'YYYY-MM');
$$;

-- ----- Přehled pro hráče -----
-- Volá otevření duelu a potom opakovaně, dokud hráč na někoho čeká (tím drží naživu i svou pozvánku). p_motor = verze karet v telefonu.
-- { pristup, ja (hráč a jeho rating), liga ({ nejlepsi: liga nejlepší skončené sezóny nebo null, vyhry: výhry nad lidmi celkem }), hra (rozehraná), odmeny (nevyzvednuté výsledky), zvou (kdo zve mě), pozval (moje pozvánka), hleda, pristi, davka }
create or replace function public.duel_home(p_motor text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz := public.duel_now(); g public.duel_games; me public.duel_players; mine public.duel_invites; q public.duel_queue;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if not public.duel_access(uid) then return jsonb_build_object('pristup', false); end if;
    if (public.duel_set('uklid') #>> '{}')::timestamptz < at - interval '10 minutes' then perform public.duel_cleanup(); end if;
    perform public.duel_tidy(uid);
    update public.duel_invites set seen_at = at where from_id = uid and status = 'ceka' and seen_at > at - interval '45 seconds';
    select * into mine from public.duel_invites i where i.from_id = uid and i.created_at > at - interval '15 minutes' order by i.created_at desc limit 1;
    select * into me from public.duel_players p where p.user_id = uid and p.active;
    if me.game_id is not null then select * into g from public.duel_games x where x.id = me.game_id; end if;
    select * into q from public.duel_queue x where x.user_id = uid and x.seen_at > at - interval '30 seconds';
    return jsonb_build_object('pristup', true, 'plno', public.duel_full(), 'ja', public.duel_person(uid),
        'liga', jsonb_build_object('nejlepsi', (array['bronz', 'stribro', 'zlato', 'platina', 'diamant', 'mistr'])[public.duel_best_rank(uid)],
            'vyhry', coalesce((select r.wins from public.duel_rating r where r.user_id = uid), 0)),
        'hra', case when g.id is not null then jsonb_build_object('id', g.id, 'stav', g.status, 'druh', g.kind, 'strana', me.side, 'potvrdit', not me.ok,
            'souper', public.duel_person((select p.user_id from public.duel_players p where p.game_id = g.id and p.side = 1 - me.side))) end,
        'odmeny', coalesce((select jsonb_agg(jsonb_build_object('hra', x.id, 'druh', x.kind, 'kdy', x.ended_at, 'souper', public.duel_person(f.user_id)) || public.duel_result(x, p.side) order by x.ended_at)
            from public.duel_players p join public.duel_games x on x.id = p.game_id join public.duel_players f on f.game_id = x.id and f.side = 1 - p.side
            where p.user_id = uid and p.claimed_at is null and x.status = 'konec' and x.ended_at > at - interval '7 days'), '[]'::jsonb),
        'zvou', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'od', public.duel_person(i.from_id), 'verze', public.duel_versions(p_motor, i.motor),
                'do', greatest(0, 600000 - (public.duel_ms(at) - public.duel_ms(i.created_at)))) order by i.created_at)
            from public.duel_invites i where i.to_id = uid and public.duel_invite_alive(i) and not public.is_blocked(uid, i.from_id)), '[]'::jsonb),
        'pozval', case when mine.id is not null then jsonb_build_object('id', mine.id, 'komu', public.duel_person(mine.to_id), 'hra', mine.game_id,
            'stav', case when mine.status = 'ceka' and not public.duel_invite_alive(mine) then 'vyprsela' when mine.status = 'ceka' and mine.preparing_at is not null then 'pripravuje' else mine.status end) end,
        'hleda', case when q.user_id is not null then jsonb_build_object('od', public.duel_ms(at) - public.duel_ms(q.since), 'bot', q.waiting) end,
        'pristi', public.duel_set('ptej') -> 'domu', 'davka', public.duel_set('davka'));
end;
$$;

-- ----- Jen pro Edge Function duel -----
-- Příprava balíčku: semínko nabídky, Hnízdo z účtu a dnešní den. Volání se počítá do limitu tarifu
create or replace function public.duel_prep_load(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o public.duel_offers;
begin
    perform public.duel_count();
    perform public.duel_check(p_user);
    insert into public.duel_offers (user_id, seed, created_at) values (p_user, replace(gen_random_uuid()::text, '-', ''), public.duel_now()) on conflict (user_id) do nothing;
    select * into o from public.duel_offers d where d.user_id = p_user;
    return jsonb_build_object('seminko', o.seed, 'den', to_char(public.duel_now() at time zone 'Europe/Prague', 'YYYY-MM-DD'),
        'hnizdo', (select b.data -> 'hnizdo' from public.bonus_progress b where b.user_id = p_user));
end;
$$;
-- Uloží ověřený balíček. false = nabídka se mezitím změnila (jiný telefon), balíček neplatí
create or replace function public.duel_prep_save(p_user uuid, p_seed text, p_motor text, p_side jsonb, p_level real) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    if not exists (select 1 from public.duel_motory m where m.otisk = p_motor) then raise exception 'Chybí engine %.', p_motor using errcode = '22023'; end if;
    update public.duel_offers set side = p_side, level = p_level, motor = p_motor, saved_at = public.duel_now() where user_id = p_user and seed = p_seed;
    if not found then return false; end if;
    update public.duel_motory set used_at = public.duel_now() where otisk = p_motor;
    return true;
end;
$$;
create or replace function public.duel_motor_get(p_otisk text) returns text
language sql stable security definer set search_path = public as $$ select m.kod from public.duel_motory m where m.otisk = p_otisk $$;
create or replace function public.duel_motor_put(p_otisk text, p_kod text) returns void
language sql volatile security definer set search_path = public as $$
    insert into public.duel_motory (otisk, kod, created_at, used_at) values (p_otisk, p_kod, public.duel_now(), public.duel_now())
    on conflict (otisk) do update set used_at = excluded.used_at
$$;
-- Hra pro jedno volání hráče: tajný stav, kdy se kdo ozval a serverový čas. null = hráč v téhle hře není. U nové hry místo stavu balíčky
create or replace function public.duel_load(p_game uuid, p_user uuid, p_device text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.duel_games; me public.duel_players; heard jsonb;
begin
    perform public.duel_count();
    select * into me from public.duel_players p where p.game_id = p_game and p.user_id = p_user;
    if not found then return null; end if;
    if p_device is not null and me.device is not null and me.device <> left(p_device, 60) then return jsonb_build_object('jinde', true); end if;
    select jsonb_agg(public.duel_ms(p.seen_at) order by p.side) into heard from public.duel_players p where p.game_id = p_game;
    update public.duel_players set seen_at = public.duel_now(), device = coalesce(device, left(p_device, 60)) where game_id = p_game and side = me.side returning * into me;
    select * into g from public.duel_games x where x.id = p_game;
    return jsonb_build_object('stav', g.status, 'druh', g.kind, 'strana', me.side, 'motor', g.motor, 'ver', g.ver, 'hra', g.state, 'zacina', g.first,
        'slyset', heard, 'ted', public.duel_ms(public.duel_now()), 'klic', me.klic, 'zprava', me.view,
        'strany', case when g.status = 'nova' then (select jsonb_agg(coalesce(p.setup, '{}'::jsonb) || jsonb_build_object('name', coalesce(u.display_name, 'Hráč')) order by p.side)
            from public.duel_players p left join public.profiles u on u.id = p.user_id where p.game_id = p_game) end);
end;
$$;
-- Uloží nový stav hry, zprávy hráčům, záznam otázek a při konci hry i výsledek s ratingem. Projde jen se stejnou verzí, jakou funkce načetla
-- (p_ver), jinak vrátí null a nic se nestane. p_data = { hra, tah, termin, zacina, zpravy: [strana 0, strana 1], odpovedi, konec, klic }
create or replace function public.duel_commit(p_game uuid, p_user uuid, p_ver integer, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.duel_games; me smallint; at timestamptz; fin jsonb := p_data -> 'konec'; msg jsonb; s smallint;
begin
    select * into g from public.duel_games x where x.id = p_game for update;
    if not found or g.status not in ('nova', 'hraje') or g.ver <> p_ver then return null; end if;
    select p.side into me from public.duel_players p where p.game_id = p_game and p.user_id = p_user;
    if not found then return null; end if;
    if (p_data #>> '{hra,ver}')::integer <> p_ver + 1 or jsonb_array_length(p_data -> 'zpravy') <> 2 then raise exception 'Neplatný zápis hry.' using errcode = '22023'; end if;
    at := public.duel_now();
    update public.duel_games set status = 'hraje', ver = p_ver + 1, state = p_data -> 'hra', turn = (p_data ->> 'tah')::smallint, deadline = to_timestamp((p_data ->> 'termin')::numeric / 1000.0),
        first = coalesce(first, (p_data ->> 'zacina')::smallint), started_at = coalesce(started_at, at), changed_at = at where id = p_game;
    for s in 0..1 loop
        msg := p_data -> 'zpravy' -> s::integer;
        update public.duel_players set view = msg || '{"steps": []}'::jsonb, klic = case when s = me then left(p_data ->> 'klic', 60) else klic end where game_id = p_game and side = s;
        if s <> me then insert into public.duel_events (game_id, side, ver, msg, created_at) values (p_game, s, p_ver + 1, msg, at); end if;
    end loop;
    insert into public.duel_answers (game_id, user_id, turn, topic, item, data, pick, good, correct, ms, advice, created_at)
    select p_game, p.user_id, (a ->> 'tah')::smallint, left(a #>> '{data,topic}', 24), left(a #>> '{data,id}', 80), a -> 'data', (a ->> 'pick')::smallint, (a ->> 'ok')::smallint,
        (a ->> 'pick') = (a ->> 'ok'), greatest(0, (a ->> 'ms')::integer), (a ->> 'rada')::boolean, at
    from jsonb_array_elements(coalesce(p_data -> 'odpovedi', '[]'::jsonb)) a join public.duel_players p on p.game_id = p_game and p.side = (a ->> 'side')::smallint and p.user_id is not null;
    if jsonb_typeof(fin) = 'object' then
        perform public.duel_finish(p_game, (fin ->> 'side')::smallint, fin ->> 'why', (fin ->> 'rated')::boolean, (fin #>> '{xp,0}')::integer, (fin #>> '{xp,1}')::integer);
        select * into g from public.duel_games x where x.id = p_game;
        return jsonb_build_object('ver', g.ver, 'vysledek', public.duel_result(g, me));
    end if;
    return jsonb_build_object('ver', p_ver + 1);
end;
$$;

-- ----- Upozornění, nahlášení a vývojářský přehled -----
-- Push pozvánka (druh 'duel_invite', klíč dui:<pozvánka>:<hráč>), vypíná ji předvolba výzev. Jen čerstvá pozvánka, ve které ten druhý čeká
create or replace function public.duel_invite_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    select i.to_id, 'duel_invite'::text, coalesce(nullif(btrim(a.display_name), ''), 'Kamarád') || ' tě zve na Karetní duel',
        'Čeká na tebe v aplikaci. Pozvánka platí 10 minut.'::text, './?tab=multi&duel=' || i.id, 'dui:' || i.id || ':' || i.to_id, i.created_at::text
    from public.duel_invites i
    join public.profiles me on me.id = i.to_id and me.push_challenge
    left join public.profiles a on a.id = i.from_id
    where i.status = 'ceka' and i.created_at > public.duel_now() - interval '8 minutes' and i.preparing_at is null and public.duel_invite_alive(i)
        and not public.is_blocked(i.from_id, i.to_id) and not exists (select 1 from public.duel_players p where p.user_id = i.to_id and p.active)
$$;
-- Nahlášení z okna výsledku nese číslo hry. Zapíše se jen hra, kterou ten, kdo hlásí, s nahlášeným opravdu hrál
alter table public.player_reports add column if not exists duel_id uuid;
create or replace function public.duel_report_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if not exists (select 1 from public.duel_players a join public.duel_players b on b.game_id = a.game_id and b.side <> a.side
        where a.game_id = new.duel_id and a.user_id = new.reporter and b.user_id = new.reported) then new.duel_id := null; end if;
    return new;
end;
$$;
drop trigger if exists player_reports_duel on public.player_reports;
create trigger player_reports_duel before insert on public.player_reports for each row when (new.duel_id is not null) execute function public.duel_report_check();

-- Provoz duelu pro vývojářský účet: volání za měsíc proti limitu (varovat), hry, podezřele přesní hráči (posledních 100 otázek, přes 97 %
-- správně a obvykle do 2 s) a hlášení s číslem hry. Nic se neděje samo
create or replace function public.dev_duel_prehled() returns jsonb
language plpgsql security definer set search_path = public as $$
declare calls bigint; lim numeric; pct numeric; at timestamptz := public.duel_now();
begin
    perform public.dev_check();
    calls := public.duel_calls();
    lim := (public.duel_set('volani_mesic'))::numeric;
    pct := round(100 * calls / nullif(lim, 0), 1);
    return jsonb_build_object('volani', jsonb_build_object('mesic', calls, 'limit', lim, 'procent', pct, 'varovat', coalesce(pct >= (public.duel_set('volani_varovat'))::numeric, false), 'plno', public.duel_full()),
        'hry', (select jsonb_build_object('ted', count(*) filter (where g.status = 'hraje'), 'den', count(*) filter (where g.created_at > at - interval '1 day'), 'tyden', count(*) filter (where g.created_at > at - interval '7 days'))
            from public.duel_games g),
        'podezreli', coalesce((select jsonb_agg(to_jsonb(t)) from (
            select u.id, u.display_name, s.n as otazek, s.ok as spravne, s.ms from (
                select a.user_id, count(*) as n, count(*) filter (where a.correct) as ok, percentile_cont(0.5) within group (order by a.ms)::integer as ms
                from (select x.*, row_number() over (partition by x.user_id order by x.id desc) as rn from public.duel_answers x) a where a.rn <= 100 group by a.user_id
            ) s join public.profiles u on u.id = s.user_id where s.n >= 100 and s.ok > 97 and s.ms <= 2000 order by s.ms) t), '[]'::jsonb),
        'hlaseni', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'hra', r.duel_id, 'koho', b.display_name, 'duvod', r.reason, 'poznamka', r.note, 'vyrizeno', r.resolved_at is not null) order by r.created_at desc)
            from public.player_reports r join public.profiles b on b.id = r.reported where r.duel_id is not null and r.created_at > at - interval '90 days'), '[]'::jsonb));
end;
$$;
-- Záznam jedné hry k hlášení: kdo hrál, jak to dopadlo a otázky (znění jen 7 dní)
create or replace function public.dev_duel_hra(p_game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    perform public.dev_check();
    return (select jsonb_build_object('hra', to_jsonb(g) - 'state', 'hraci', (select jsonb_agg(jsonb_build_object('strana', p.side, 'hrac', public.duel_person(p.user_id), 'xp', p.xp) order by p.side) from public.duel_players p where p.game_id = g.id),
        'otazky', coalesce((select jsonb_agg(to_jsonb(a) - 'game_id' order by a.id) from public.duel_answers a where a.game_id = g.id), '[]'::jsonb)) from public.duel_games g where g.id = p_game);
end;
$$;

-- ----- Sprostá slova ve jménech -----
-- Vyloženě sprosté slovo v textu (docs/sovicka/99-sprosta-slova.md). Stejné rozhodnutí jako Slova.bad v aplikaci (slova.js), kde je popsaný
-- postup i výjimky. Vzory jsou kopie ze slova.js znak po znaku a hlídá to tests/slova.test.js a tests/sql-slova.test.js: měnit vždy obojí.
create or replace function public.slova_spatne(p text) returns boolean
language plpgsql immutable set search_path = public as $$
declare
    c_low constant text := 'áàâäãåąăčćçďđéèêëęěíìîïĺľłňńñóòôöõőøŕřšśșťțúùûüűůýÿžźż';
    c_up constant text := 'ÁÀÂÄÃÅĄĂČĆÇĎĐÉÈÊËĘĚÍÌÎÏĹĽŁŇŃÑÓÒÔÖÕŐØŔŘŠŚȘŤȚÚÙÛÜŰŮÝŸŽŹŻ';
    c_base constant text := 'aaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzz';
    c_any constant text := 'kurv|kokot|zmrd|fuck|cocksuck';
    c_word constant text := 'kund(?:a|e|i|o|u|ou|am|ami|ach|ick[aeiou]|icek)|curak(?:a|e|i|o|u|em|um|ov[a-z]*)?|curac(?:i|ek|k[a-z]*|in[a-z]*|sk[a-z]*)|(?:do|na|vi|za)?pic(?:a|e|i|o|u|am|ami|ach|us[a-z]*|k[aieou]|ovin[a-z]*|ifuk[a-z]*)|(?:na|vi|za)picen[a-z]*|chuj(?:a|e|i|u|em|ov[a-z]*|ak)?|hovn(?:o[a-z]*|a|e|u|em|ous)|buzerant?[a-z]*|buzn(?:a|e|i|o|ou)|cunts?|bitch(?:es|i)?|(?:bul)?shit(?:s|i|head|hole)?|dickheads?';
    c_start constant text := 'do|na|ne|ob|od|o|pod|po|pre|pri|pro|roz|u|vi|v|za|z';
    c_verb constant text := 'mrd(?:a[a-z]*|k[aieou]|n[a-z]*)|jeb(?:a[ckmlnt][a-z]*|n[a-z]*|en[a-z]*|em|es|e|o|u|k[aiou]|l[aio]?)|pizd[a-z]*|srac(?:i|e|u|em|um|ek|k[a-z]*|sk[a-z]*)?|sra(?:t|n[aeio]|nej|nec[a-z]*|l[aio]?)|suk(?:at|ac|am|as|ani|ane|anim|ej)|chca(?:n|t|l)[a-z]*|prdel(?:e|i|ich|ma)?';
    c_twin constant text := 'nig{2,}(?:er|ers|a|as|az)|fag{2,}ots?|as{2,}holes?';
    c_free constant text := 'píc[eií]|píck[ay]|pica pica|pico|dopico|picky|fučk[aouyeů][a-zýáéíů]*|sukač[a-z]*|sukan[ýáé]|kokotic[a-z]*|kokotsk[ou]|kokotek|kokotkov[áé]|jebá[čl]ek|jebá[čl]kov[áé]|gorskokotarsk[a-zýáéí]*|kurvat[uú]r[a-z]*|kurvahošigutntag|hovno hoří|(?:shopping and|norman) fucking';
    c_whole constant text := '(?:super|mega|ultra)?(?:' || c_word || '|(?:' || c_start || '){0,2}(?:' || c_verb || '))';
    whole_re constant text := '^(?:' || c_whole || '|(?:' || c_any || ')[a-z]{0,3})$';
    raw text; form text; plain text; twin text; line text; words text[]; word text; run text; joined text; count integer; digits boolean;
begin
    if coalesce(p, '') = '' then return false; end if;
    raw := regexp_replace(normalize(left(p, 200), nfc), '[\u0300-\u036f]', '', 'g');
    foreach form in array array[raw, regexp_replace(raw, '([a-z' || c_low || '])([A-Z' || c_up || '])', '\1 \2', 'g')] loop
        plain := translate(regexp_replace(translate(form, c_up || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', c_low || 'abcdefghijklmnopqrstuvwxyz'),
            '(^|[^a-z' || c_low || '])(?:' || c_free || ')(?![a-z' || c_low || '])', '\1 ', 'g'), c_low, c_base);
        foreach digits in array array[true, false] loop
            twin := btrim(regexp_replace(translate(case when digits then translate(plain, '013457@$', 'oieastas') else plain end, 'yw', 'iv'), '[^a-z]+', ' ', 'g'));
            line := regexp_replace(twin, '([a-z])\1+', '\1', 'g');
            if twin ~ ('(?:^| )(?:' || c_twin || ')(?: |$)') or line ~ c_any or line ~ ('(?:^| )' || c_whole || '(?: |$)') then return true; end if;
            -- Písmena po jednom či po dvou („k u r a“) a krátký text dohromady („ku ra“)
            words := string_to_array(line, ' ');
            run := ''; count := 0;
            foreach word in array words || ''::text loop
                if char_length(word) between 1 and 2 then run := run || word; count := count + 1; continue; end if;
                if count >= 3 and regexp_replace(run, '([a-z])\1+', '\1', 'g') ~ whole_re then return true; end if;
                run := ''; count := 0;
            end loop;
            -- Iniciála a příjmení (J. Eben) ani Náš ráček se neskládají
            joined := array_to_string(words, '');
            if cardinality(words) > 1 and char_length(joined) < 9 and joined ~ whole_re
                and (joined ~ c_any or (char_length(words[1]) > 1 and joined !~ 'sra')) then return true; end if;
        end loop;
    end loop;
    return false;
end;
$$;
-- Přezdívka: hlídá se jen změna od hráče, dřív uložená zůstává (vypíše je dev_spatna_jmena). Aplikace posílá přezdívku při každém uložení profilu
create or replace function public.check_display_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.display_name is distinct from old.display_name and coalesce(current_setting('role', true), '') in ('authenticated', 'anon') and public.slova_spatne(new.display_name) then
        raise exception 'Tohle jméno použít nejde.' using errcode = '22023';
    end if;
    return new;
end;
$$;
drop trigger if exists profiles_name_check on public.profiles;
create trigger profiles_name_check before update of display_name on public.profiles for each row execute function public.check_display_name();
-- Přezdívka z jména od Googlu při registraci (přepisuje začátek souboru): registrace nikdy nespadne, místo sprostého jména je Hráč
create or replace function public.unique_display_name(base text) returns text
language plpgsql set search_path = public as $$
declare
    cleaned text := left(btrim(coalesce(nullif(btrim(regexp_replace(coalesce(base, ''), '[[:cntrl:]<>&"''`\\]', '', 'g')), ''), 'Hráč')), 24);
    candidate text;
    attempt integer := 0;
begin
    if char_length(cleaned) < 2 or public.slova_spatne(cleaned) then cleaned := 'Hráč'; end if;
    candidate := cleaned;
    while exists (select 1 from public.profiles where lower(display_name) = lower(candidate)) and attempt < 50 loop
        attempt := attempt + 1;
        candidate := left(cleaned, 20) || ' ' || (100 + floor(random() * 900))::int;
    end loop;
    return candidate;
end;
$$;
-- Název skupiny: nová skupina a změna názvu (změna jen ikony u starší skupiny projde)
create or replace function public.check_group_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if tg_op = 'UPDATE' then
        if new.name is not distinct from old.name then return new; end if;
    end if;
    if public.slova_spatne(new.name) then raise exception 'Tohle jméno použít nejde.' using errcode = '22023'; end if;
    return new;
end;
$$;
drop trigger if exists groups_name_check on public.groups;
create trigger groups_name_check before insert or update of name on public.groups for each row execute function public.check_group_name();
-- Jméno tvora při přenosu k jinému hráči (přepisuje blok 68): sprosté jméno se zahodí a ostatní uvidí jen druh. Hnízdo v účtu se nemění
create or replace function public.nest_carry_name(p jsonb) returns text
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(p) = 'string' and char_length(btrim(p #>> '{}')) between 1 and 16
        and btrim(p #>> '{}') !~ '[<>&"`\\{}[:cntrl:]]' and not public.slova_spatne(p #>> '{}') then btrim(p #>> '{}') else '' end
$$;
-- Dárky, výměny a nabídky uložené dřív: zmizí z nich jen sprosté jméno tvora (dárky, výměny a burzu vyčistí trigger nest_carry_names)
update public.nest_gifts g set payload = g.payload where public.slova_spatne(g.payload #>> '{c,name}') or public.slova_spatne(g.payload #>> '{c,rn}');
update public.nest_trades t set payload = t.payload, back_payload = t.back_payload where public.slova_spatne(t.payload #>> '{c,name}') or public.slova_spatne(t.payload #>> '{c,rn}')
    or public.slova_spatne(t.back_payload #>> '{c,name}') or public.slova_spatne(t.back_payload #>> '{c,rn}');
update public.nest_market m set payload = m.payload where public.slova_spatne(m.payload #>> '{c,name}') or public.slova_spatne(m.payload #>> '{c,rn}');
-- Balíček výměny čehokoliv ({ c: [{ payload: { c } }] }) s ověřenými jmény tvorů
create or replace function public.nest_swap_names(b jsonb) returns jsonb
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(b -> 'c') = 'array' then jsonb_set(b, '{c}', coalesce((select jsonb_agg(case when jsonb_typeof(x.v #> '{payload,c}') = 'object'
        then jsonb_set(x.v, '{payload,c}', public.nest_carry_creature(x.v #> '{payload,c}')) else x.v end order by x.o) from jsonb_array_elements(b -> 'c') with ordinality x(v, o)), '[]'::jsonb)) else b end
$$;
update public.nest_swaps s set give = public.nest_swap_names(s.give), back = public.nest_swap_names(s.back)
where exists (select 1 from jsonb_path_query(jsonb_build_array(s.give, s.back), '$[*].c[*].payload.c') c where public.slova_spatne(c ->> 'name') or public.slova_spatne(c ->> 'rn'));
-- Vývojářský přehled: přezdívky a názvy skupin uložené dřív, než se hlídaly (samy se nemění)
create or replace function public.dev_spatna_jmena() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
    perform public.dev_check();
    return jsonb_build_object(
        'prezdivky', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'jmeno', p.display_name) order by p.display_name) from public.profiles p where public.slova_spatne(p.display_name)), '[]'::jsonb),
        'skupiny', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'jmeno', g.name, 'vlastnik', (select p.display_name from public.profiles p where p.id = g.owner_id)) order by g.name)
            from public.groups g where public.slova_spatne(g.name)), '[]'::jsonb));
end;
$$;

-- ----- Oprávnění -----
revoke all on function public.duel_now(), public.duel_ms(timestamptz), public.duel_set(text), public.duel_error(text, text), public.duel_access(uuid), public.duel_calls(), public.duel_count(), public.duel_full(),
    public.duel_check(uuid, boolean), public.duel_person(uuid), public.duel_versions(text, text), public.duel_ready(uuid, text), public.duel_begin(uuid),
    public.duel_make(text, text, uuid, uuid, jsonb, jsonb, boolean, boolean, smallint, uuid), public.duel_rate(uuid), public.duel_finish(uuid, smallint, text, boolean, integer, integer),
    public.duel_tidy(uuid), public.duel_cleanup(), public.duel_pause(uuid), public.duel_window(timestamptz), public.duel_invite_alive(public.duel_invites), public.duel_result(public.duel_games, smallint),
    public.duel_again(public.duel_games, smallint), public.duel_peaks(uuid), public.duel_best_rank(uuid), public.duel_invite_push_items(), public.duel_report_check(),
    public.slova_spatne(text), public.check_display_name(), public.check_group_name(), public.nest_swap_names(jsonb),
    public.slova_spatne(text), public.check_display_name(), public.check_group_name(), public.nest_swap_names(jsonb),
    public.slova_spatne(text), public.check_display_name(), public.check_group_name(), public.nest_swap_names(jsonb),
    public.slova_spatne(text), public.check_display_name(), public.check_group_name(), public.nest_swap_names(jsonb),
    public.duel_prep_load(uuid), public.duel_prep_save(uuid, text, text, jsonb, real), public.duel_motor_get(text), public.duel_motor_put(text, text),
    public.duel_load(uuid, uuid, text), public.duel_commit(uuid, uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.duel_home(text), public.duel_offer(boolean), public.duel_queue_join(text, boolean), public.duel_queue_leave(), public.duel_confirm(uuid, boolean),
    public.duel_invite(uuid, text), public.duel_invite_answer(uuid, text, text), public.duel_invite_cancel(uuid), public.duel_pulse(uuid, integer, text, boolean, boolean), public.duel_claim(uuid),
    public.duel_rematch(uuid), public.duel_league(uuid), public.duel_weekly_leaderboard(), public.duel_balance(uuid), public.dev_duel_prehled(), public.dev_duel_hra(uuid), public.dev_spatna_jmena() from public, anon;
grant execute on function public.duel_home(text), public.duel_offer(boolean), public.duel_queue_join(text, boolean), public.duel_queue_leave(), public.duel_confirm(uuid, boolean),
    public.duel_invite(uuid, text), public.duel_invite_answer(uuid, text, text), public.duel_invite_cancel(uuid), public.duel_pulse(uuid, integer, text, boolean, boolean), public.duel_claim(uuid),
    public.duel_rematch(uuid), public.duel_league(uuid), public.duel_weekly_leaderboard(), public.duel_balance(uuid), public.dev_duel_prehled(), public.dev_duel_hra(uuid), public.dev_spatna_jmena() to authenticated;
-- Role service_role (tajný klíč, který má jen Edge Function) je v Supabase vždy, na zkušební databázi být nemusí
do $$ begin
    if exists (select 1 from pg_roles where rolname = 'service_role') then
        grant execute on function public.duel_prep_load(uuid), public.duel_prep_save(uuid, text, text, jsonb, real), public.duel_motor_get(text), public.duel_motor_put(text, text),
            public.duel_load(uuid, uuid, text), public.duel_commit(uuid, uuid, integer, jsonb) to service_role;
    end if;
end $$;
-- Úklid každých 10 minut přes pg_cron. Když rozšíření není, uklidí se při otevření duelu
do $$ begin
    if to_regnamespace('cron') is not null then execute $q$select cron.schedule('duel-uklid', '*/10 * * * *', 'select public.duel_cleanup()')$q$; end if;
exception when others then raise notice 'Úklid duelu se do pg_cron nezapsal: %', sqlerrm;
end $$;
-- ===== 102: Karetní duel proti lidem — KONEC BLOKU =====

create or replace function public.rate_challenge() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    other public.challenge_results%rowtype;
    a_id uuid; b_id uuid;
    ra integer; rb integer;
    score_a numeric; expected_a numeric;
    da integer; out_a text; out_b text;
    is_capped boolean;
begin
    perform pg_advisory_xact_lock(hashtext('rating:' || new.challenge_id));
    -- Výzvu skupině (schéma 8, tabulka je níž v souboru) hraje víc hráčů najednou: do ratingu se nepočítá
    if exists (select 1 from public.group_challenges gc where gc.challenge_id = new.challenge_id) then return null; end if;
    if (select count(*) from public.challenge_results where challenge_id = new.challenge_id) <> 2 then return null; end if;
    if exists (select 1 from public.rating_history where challenge_id = new.challenge_id) then return null; end if;
    select * into other from public.challenge_results where challenge_id = new.challenge_id and user_id <> new.user_id;
    if not found then return null; end if;
    -- A = ten, kdo výzvu dohrál první (stabilní pořadí), B = ten, kdo ji právě dohrál
    a_id := other.user_id; b_id := new.user_id;
    perform 1 from public.profiles where id in (a_id, b_id) order by id for update;
    select rating into ra from public.profiles where id = a_id;
    select rating into rb from public.profiles where id = b_id;
    if ra is null or rb is null then return null; end if;
    -- o vítězi rozhodnou body (nápovědy a psaní se počítají), při shodě víc správných odpovědí
    if other.points <> new.points then score_a := case when other.points > new.points then 1 else 0 end;
    elsif other.correct <> new.correct then score_a := case when other.correct > new.correct then 1 else 0 end;
    else score_a := 0.5; end if;
    is_capped := (select count(*) from public.rating_history where user_id = a_id and opponent_id = b_id and not capped and created_at > now() - interval '7 days') >= 3;
    expected_a := 1 / (1 + power(10::numeric, (rb - ra)::numeric / 400));
    da := case when is_capped then 0 else round(24 * (score_a - expected_a))::integer end;
    -- součet změn je nulový; rating neklesne pod 100
    da := greatest(da, 100 - ra);
    da := least(da, rb - 100);
    out_a := case when score_a = 1 then 'win' when score_a = 0 then 'loss' else 'draw' end;
    out_b := case when score_a = 1 then 'loss' when score_a = 0 then 'win' else 'draw' end;
    update public.profiles set rating = ra + da, rated_games = rated_games + 1 where id = a_id;
    update public.profiles set rating = rb - da, rated_games = rated_games + 1 where id = b_id;
    insert into public.rating_history (challenge_id, user_id, opponent_id, outcome, delta, rating_after, capped)
    values (new.challenge_id, a_id, b_id, out_a, da, ra + da, is_capped),
           (new.challenge_id, b_id, a_id, out_b, -da, rb - da, is_capped)
    on conflict do nothing;
    return null;
end;
$$;

create or replace function public.unlock_catalog() returns table (cat text, item text, rule text)
language sql immutable set search_path = public as $$
    select * from (values
        ('frames', 'zadny', 'free'), ('frames', 'bronz', 'level:5'), ('frames', 'stribro', 'level:15'), ('frames', 'zlato', 'level:25'),
        ('frames', 'vavrin', 'badge:vitez'), ('frames', 'plamen', 'badge:mesic'), ('frames', 'diamant', 'level:60'), ('frames', 'medailista', 'badge:turnaj-bronz'),
        ('frames', 'mistr-turnaje', 'badge:turnaj-zlato'), ('frames', 'liga-stribro', 'league:stribro'), ('frames', 'liga-zlato', 'league:zlato'), ('frames', 'liga-platina', 'league:platina'),
        ('frames', 'liga-diamant', 'league:diamant'), ('frames', 'liga-mistr', 'league:mistr'), ('frames', 'jiskra', 'badge:tyden'), ('frames', 'stovka', 'badge:serie-100'),
        ('frames', 'vecny-ohen', 'badge:serie-365'), ('frames', 'sezona-01', 'season-gift'), ('frames', 'sezona-01-b', 'season-gift'), ('frames', 'sezona-02', 'season-gift'),
        ('frames', 'sezona-02-b', 'season-gift'), ('frames', 'sezona-03', 'season-gift'), ('frames', 'sezona-03-b', 'season-gift'), ('frames', 'sezona-04', 'season-gift'),
        ('frames', 'sezona-04-b', 'season-gift'), ('frames', 'sezona-05', 'season-gift'), ('frames', 'sezona-05-b', 'season-gift'), ('frames', 'sezona-06', 'season-gift'),
        ('frames', 'sezona-06-b', 'season-gift'), ('frames', 'sezona-07', 'season-gift'), ('frames', 'sezona-07-b', 'season-gift'), ('frames', 'sezona-08', 'season-gift'),
        ('frames', 'sezona-08-b', 'season-gift'), ('frames', 'sezona-09', 'season-gift'), ('frames', 'sezona-09-b', 'season-gift'), ('frames', 'sezona-10', 'season-gift'),
        ('frames', 'sezona-10-b', 'season-gift'), ('frames', 'sezona-11', 'season-gift'), ('frames', 'sezona-11-b', 'season-gift'), ('frames', 'sezona-12', 'season-gift'),
        ('frames', 'sezona-12-b', 'season-gift'), ('frames', 'sberatel', 'badge:sberatel-100'), ('frames', 'ohen', 'level:37'), ('frames', 'more', 'level:49'),
        ('frames', 'soukoli', 'level:63'), ('frames', 'galaxie', 'level:77'), ('frames', 'kralovsky-vavrin', 'level:94'), ('frames', 'blesk', 'badge:bleskovka-20'),
        ('frames', 'led', 'badge:preziti-50'), ('frames', 'drak', 'badge:vsechna-temata-3'), ('frames', 'dobyvatel', 'badge:dobyvatel'), ('frames', 'duha-mracky', 'gift'),
        ('frames', 'ruze', 'gift'), ('frames', 'pratelsky', 'referral:novacek,pritel-1'), ('frames', 'parta', 'referral:pritel-10'), ('frames', 'prestiz', 'prestige:1'),
        ('frames', 'duel-stribro', 'duel-league:stribro'), ('frames', 'duel-zlato', 'duel-league:zlato'), ('frames', 'duel-platina', 'duel-league:platina'),
        ('frames', 'duel-diamant', 'duel-league:diamant'), ('frames', 'duel-mistr', 'duel-league:mistr'), ('frames', 'hnizdo', 'gift'), ('frames', 'plny-les', 'gift'),
        ('frames', 'bajna-kridla', 'gift'), ('frames', 'karetni-vejir', 'gift'), ('frames', 'karetni-koruna', 'gift'), ('frames', 'srdce-robota', 'gift'),
        ('frames', 'bublinky', 'gift'), ('frames', 'zlate-koste', 'gift'), ('frames', 'arena', 'gift'), ('frames', 'poklad', 'gift'),
        ('titles', 'sampion-sezony', 'season-gift'), ('robes', 'vinova', 'free'), ('robes', 'zelena', 'level:6'), ('robes', 'modra', 'level:12'),
        ('robes', 'ruzova', 'level:20'), ('robes', 'fialova', 'level:30'), ('robes', 'cerna', 'level:45'), ('robes', 'zlata', 'level:65'),
        ('robes', 'bila', 'level:100'), ('robes', 'vlastni', 'level:20'), ('accessories', 'bryle', 'level:4'), ('accessories', 'motylek', 'level:9'),
        ('accessories', 'sala', 'level:14'), ('accessories', 'slunecni-bryle', 'level:18'), ('accessories', 'lupa', 'level:24'), ('accessories', 'kvetina', 'level:32'),
        ('accessories', 'koruna', 'level:42'), ('accessories', 'sluchatka', 'level:50'), ('accessories', 'medaile', 'level:58'), ('accessories', 'vavrin', 'badge:vitez'),
        ('accessories', 'kompas', 'badge:zbehly-zemepis'), ('accessories', 'vlajka', 'badge:zbehly-vlajky'), ('accessories', 'svitek', 'badge:zbehly-historie'), ('accessories', 'helma', 'badge:zbehly-mytologie'),
        ('accessories', 'sitka', 'badge:zbehly-biologie'), ('accessories', 'prilba', 'badge:zbehly-geologie'), ('accessories', 'lab-bryle', 'badge:zbehly-chemie'), ('accessories', 'knir', 'badge:zbehly-fyzika'),
        ('accessories', 'baret', 'badge:zbehly-umeni'), ('accessories', 'metr', 'badge:zbehly-architektura'), ('accessories', 'mikrofon', 'badge:zbehly-hudba'), ('accessories', 'brk', 'badge:zbehly-literatura'),
        ('accessories', '3d-bryle', 'badge:zbehly-film'), ('accessories', 'celenka', 'badge:zbehly-sport'), ('accessories', 'cylindr', 'level:62'), ('accessories', 'letecke-bryle', 'level:68'),
        ('accessories', 'stetoskop', 'level:72'), ('accessories', 'kouzelnicky-klobouk', 'level:76'), ('accessories', 'zlaty-retez', 'level:84'), ('accessories', 'hulka', 'level:88'),
        ('accessories', 'svatozar', 'level:99'), ('accessories', 'piratsky-klobouk', 'badge:vyhry-25'), ('accessories', 'maska', 'badge:turnaj-zlato'), ('accessories', 'mec', 'badge:turnaj-postupy-15'),
        ('accessories', 'plast', 'badge:serie-100'), ('accessories', 'pochoden', 'league:diamant'), ('accessories', 'vrtulka', 'gift'), ('accessories', 'srdickove-bryle', 'gift'),
        ('accessories', 'vencek', 'gift'), ('accessories', 'paska', 'gift'), ('accessories', 'hrnek', 'gift'), ('accessories', 'cestovatelsky-klobouk', 'badge:tema-zemepis-300'),
        ('accessories', 'globus', 'badge:tema-zemepis-1000'), ('accessories', 'namornicka-cepice', 'badge:tema-vlajky-300'), ('accessories', 'praporky', 'badge:tema-vlajky-1000'),
        ('accessories', 'dvourohy-klobouk', 'badge:tema-historie-300'), ('accessories', 'krejzlik', 'badge:tema-historie-1000'),
        ('accessories', 'blesk', 'badge:tema-mytologie-300'), ('accessories', 'zlate-rouno', 'badge:tema-mytologie-1000'), ('accessories', 'hnizdo', 'badge:tema-biologie-300'), ('accessories', 'dalekohled', 'badge:tema-biologie-1000'),
        ('accessories', 'kladivko', 'badge:tema-geologie-300'), ('accessories', 'krystal', 'badge:tema-geologie-1000'), ('accessories', 'banka', 'badge:tema-chemie-300'), ('accessories', 'vybuch', 'badge:tema-chemie-1000'),
        ('accessories', 'magnet', 'badge:tema-fyzika-300'), ('accessories', 'jablko', 'badge:tema-fyzika-1000'), ('accessories', 'paleta', 'badge:tema-umeni-300'), ('accessories', 'dali-knir', 'badge:tema-umeni-1000'),
        ('accessories', 'plany', 'badge:tema-architektura-300'), ('accessories', 'tesarska-tuzka', 'badge:tema-architektura-1000'), ('accessories', 'hvezdne-bryle', 'badge:tema-hudba-300'), ('accessories', 'kytara', 'badge:tema-hudba-1000'),
        ('accessories', 'knihy', 'badge:tema-literatura-300'), ('accessories', 'pulmesicove-bryle', 'badge:tema-literatura-1000'), ('accessories', 'popcorn', 'badge:tema-film-300'), ('accessories', 'filmovy-pas', 'badge:tema-film-1000'),
        ('accessories', 'pistalka', 'badge:tema-sport-300'), ('accessories', 'pohar', 'badge:tema-sport-1000'),
        ('accessories', 'klic', 'badge:zbehly-technika'), ('accessories', 'ozubene-kolo', 'badge:tema-technika-300'), ('accessories', 'celovka', 'badge:tema-technika-1000'),
        ('accessories', 'kucharska-cepice', 'badge:zbehly-jidlo'), ('accessories', 'kucharsky-satek', 'badge:tema-jidlo-300'), ('accessories', 'panev', 'badge:tema-jidlo-1000'),
        ('accessories', 'cepice-zimni', 'season-gift'), ('accessories', 'karneval', 'season-gift'),
        ('accessories', 'jarni-venecek', 'season-gift'), ('accessories', 'destnik', 'season-gift'), ('accessories', 'konvalinky', 'season-gift'), ('accessories', 'slamak', 'season-gift'),
        ('accessories', 'snorchl', 'season-gift'), ('accessories', 'zmrzlina', 'season-gift'), ('accessories', 'tuzka', 'season-gift'), ('accessories', 'dyne', 'season-gift'),
        ('accessories', 'lampion', 'season-gift'), ('accessories', 'sala-zimni', 'season-gift'), ('colors', 'original', 'free'), ('colors', 'cervena', 'free'),
        ('colors', 'modra', 'free'), ('colors', 'zelena', 'level:8'), ('colors', 'oranzova', 'level:16'), ('colors', 'zluta', 'level:26'),
        ('colors', 'ruzova', 'level:38'), ('colors', 'fialova', 'level:52'), ('colors', 'cerna', 'level:60'), ('colors', 'vlastni', 'level:80'),
        ('poses', 'titul-1', 'free'), ('poses', 'titul-2', 'level:7'), ('poses', 'titul-3', 'level:12'), ('poses', 'titul-4', 'level:18'),
        ('poses', 'titul-5', 'level:27'), ('poses', 'titul-6', 'level:36'), ('poses', 'titul-7', 'level:45'), ('poses', 'titul-8', 'level:56'),
        ('poses', 'titul-9', 'level:68'), ('poses', 'titul-10', 'level:84'), ('poses', 'titul-11', 'level:100'), ('avatars', 'cervik', 'level:3'),
        ('avatars', '🦅', 'level:3'), ('avatars', 'axolot', 'level:8'), ('avatars', '🐺', 'level:8'), ('avatars', 'kaktus', 'level:13'),
        ('avatars', '🦈', 'level:13'), ('avatars', 'drak', 'level:20'), ('avatars', '🐉', 'level:20'), ('avatars', 'mamut', 'level:28'),
        ('avatars', '🦖', 'level:28'), ('avatars', 'meduza', 'level:36'), ('avatars', '🦚', 'level:36'), ('avatars', 'lenoch', 'level:44'),
        ('avatars', '🦩', 'level:44'), ('avatars', 'tukan', 'level:55'), ('avatars', '🐅', 'level:55'), ('avatars', 'lev', 'level:65'),
        ('avatars', '🦁', 'level:65'), ('avatars', 'fenix', 'level:80'), ('avatars', '👑', 'level:80'), ('avatars', 'krecek', 'badge:turnaj-ucast'),
        ('avatars', '🏅', 'badge:turnaj-ucast'), ('avatars', 'rytir', 'badge:turnaj-bronz'), ('avatars', '🥉', 'badge:turnaj-bronz'), ('avatars', 'narval', 'badge:turnaj-stribro'),
        ('avatars', '🥈', 'badge:turnaj-stribro'), ('avatars', 'zelva', 'badge:turnaj-zlato'), ('avatars', '🏆', 'badge:turnaj-zlato'), ('avatars', 'hodiny', 'badge:kviz-tyden'),
        ('avatars', '⏱️', 'badge:kviz-tyden'), ('avatars', '⏱', 'badge:kviz-tyden'), ('avatars', 'chamel', 'badge:kviz-perfekt'), ('avatars', '💯', 'badge:kviz-perfekt'),
        ('avatars', 'gepard', 'badge:bleskovka-16'), ('avatars', '⚡', 'badge:bleskovka-16'), ('avatars', 'zelvus', 'badge:preziti-20'), ('avatars', '🐻', 'badge:preziti-20'),
        ('avatars', 'tucnak', 'badge:mapa-25'), ('avatars', '🗺️', 'badge:mapa-25'), ('avatars', '🗺', 'badge:mapa-25'), ('avatars', 'zabak', 'badge:odhad-25'),
        ('avatars', '🎯', 'badge:odhad-25'), ('avatars', 'myval', 'badge:serad-25'), ('avatars', '🧩', 'badge:serad-25'), ('avatars', 'albatr', 'diploma:zemepis'),
        ('avatars', 'gryf', 'diploma:vlajky'), ('avatars', 'slon', 'diploma:historie'), ('avatars', 'sfinga', 'diploma:mytologie'), ('avatars', 'jelen', 'diploma:biologie'),
        ('avatars', 'golem', 'diploma:geologie'), ('avatars', 'liska', 'diploma:chemie'), ('avatars', 'chobot', 'diploma:fyzika'), ('avatars', 'pav', 'diploma:umeni'),
        ('avatars', 'bobr', 'diploma:architektura'), ('avatars', 'vlk', 'diploma:hudba'), ('avatars', 'kndrak', 'diploma:literatura'), ('avatars', 'panda', 'diploma:film'),
        ('avatars', 'klokan', 'diploma:sport'), ('avatars', 'mraven', 'diploma:technika'), ('avatars', 'medved', 'diploma:jidlo'), ('avatars', 'ramp', 'season-gift'), ('avatars', 'kobliz', 'season-gift'), ('avatars', 'snezen', 'season-gift'),
        ('avatars', 'kapka', 'season-gift'), ('avatars', 'pampel', 'season-gift'), ('avatars', 'vysved', 'season-gift'), ('avatars', 'meloun', 'season-gift'),
        ('avatars', 'hvezda', 'season-gift'), ('avatars', 'aktovk', 'season-gift'), ('avatars', 'drakpa', 'season-gift'), ('avatars', 'caj', 'season-gift'),
        ('avatars', 'pernik', 'season-gift'), ('reactions', '👍', 'free'), ('reactions', '🔥', 'free'), ('reactions', '😅', 'free'),
        ('reactions', '🤝', 'free'), ('reactions', '😮', 'level:5'), ('reactions', '🧠', 'level:15'), ('reactions', '🦉', 'level:30'),
        ('reactions', '🙌', 'level:50'), ('reactions', '🎯', 'badge:strelec'), ('reactions', '💪', 'badge:vyzvy-25'), ('reactions', '🎉', 'season:10'),
        ('reactions', '👑', 'season:20'), ('reactions', '🤗', 'referral:pritel-3'), ('fx', 'konfety', 'level:5'), ('fx', 'hvezdy', 'level:20'),
        ('fx', 'ohnostroj', 'level:40'), ('fx', 'koruna', 'badge:vyhry-25'), ('fx', 'blesky', 'badge:vyhry-v-rade-5'), ('fx', 'sezona', 'season:20'),
        ('fx', 'srdicka', 'referral:pritel-3')
    ) as t (cat, item, rule)
    union all select * from public.unlock_catalog_more();
$$;

create or replace function public.unlock_ok(p public.profiles, category text, wanted text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
    found_rule text;
    kind text;
    val text;
begin
    select u.rule into found_rule from public.unlock_catalog() u where u.cat = category and u.item = wanted;
    if found_rule is null then return category = 'avatars'; end if;
    kind := split_part(found_rule, ':', 1);
    val := substr(found_rule, length(kind) + 2);
    if kind = 'free' then return true; end if;
    -- Prestiž a pozvaní kamarádi: jen podle serveru
    if kind = 'prestige' then return coalesce(p.prestige, 0) >= val::integer; end if;
    if kind = 'referral' then return exists (select 1 from public.referral_rewards rr where rr.user_id = p.id and rr.reward = any (string_to_array(val, ','))); end if;
    -- Ostatní: podmínka, kterou zná server, nebo dar v účtu (Truhla Mudrlanta dává věci za úroveň dřív; dary drží aplikace)
    if public.unlock_gift(p.rewards, category, wanted) then return true; end if;
    if kind = 'level' then return public.level_of_xp(p.xp) >= val::integer; end if;
    if kind = 'badge' then return public.badge_owned(p.badges, val); end if;
    if kind = 'league' then return public.league_best_rank(p.id) >= coalesce(array_position(array['bronz', 'stribro', 'zlato', 'platina', 'diamant', 'mistr'], val), 99); end if;
    -- Rámečky ligy Karetního duelu proti lidem (blok 102)
    if kind = 'duel-league' then return public.duel_best_rank(p.id) >= coalesce(array_position(array['bronz', 'stribro', 'zlato', 'platina', 'diamant', 'mistr'], val), 99); end if;
    if kind = 'diploma' then return coalesce(jsonb_typeof(p.rewards -> 'diplomas') = 'object' and (p.rewards -> 'diplomas') ? val, false); end if;
    if kind = 'season' then
        if val::integer >= 20 then return public.unlock_gift(p.rewards, 'titles', 'sampion-sezony'); end if;
        return exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(p.rewards -> 'gifts' -> 'frames') = 'array' then p.rewards -> 'gifts' -> 'frames' else '[]'::jsonb end) f
            where f ~ '^sezona-(0[1-9]|1[0-2])-b$');
    end if;
    return false;
end;
$$;

create or replace function public.nest_trade_item(p_uid uuid, p_creature text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare acc jsonb; k text; saved timestamptz; busy text; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if p_creature is null or p_creature !~ '^[a-z0-9-]{1,40}$' then return jsonb_build_object('error', 'Neplatný tvor.'); end if;
    select b.data -> 'hnizdo' -> 'c' -> p_creature, b.updated_at into acc, saved from public.bonus_progress b where b.user_id = p_uid;
    if acc is null or jsonb_typeof(acc) <> 'object' then return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.'); end if;
    k := case when coalesce(acc ->> 'hatched', '') = '' and acc ->> 'w' = 'sklad' then 'egg'
        when coalesce(acc ->> 'hatched', '') <> '' and acc ->> 'w' = 'forest' then 'tvor' end;
    if k is null then return jsonb_build_object('error', 'Vyměnit jde vejce ze skladu nebo dospělý tvor ze Sovího lesa.'); end if;
    if acc ->> 'dr' is not null and (acc ->> 'dr') ~ '^\d{4}-\d{2}-\d{2}$' and (acc ->> 'dr')::date > d - 30 then
        return jsonb_build_object('error', 'Tvora od kamaráda jde vyměnit až po 30 dnech.');
    end if;
    busy := public.nest_market_busy(p_uid, p_creature, acc);
    if busy is not null then return jsonb_build_object('error', busy); end if;
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.status in ('sent', 'declined'))
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        return jsonb_build_object('error', 'Tenhle tvor už je nabídnutý nebo na cestě.');
    end if;
    -- Odešel dřív, než se Hnízdo znovu uložilo do účtu (kopie v účtu je starší než dar, výměna či nabídka na burze)
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status in ('offered', 'accepted') and t.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.to_id = p_uid and t.back_creature = p_creature and t.status = 'accepted' and t.done_at > saved)
        or exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.created_at > saved) then
        return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.');
    end if;
    if exists (select 1 from public.nest_gifts n where n.to_id = p_uid and n.creature_id = p_creature and n.status = 'claimed' and n.done_at > now() - interval '30 days')
        or exists (select 1 from public.nest_trades t where t.status = 'accepted' and t.done_at > now() - interval '30 days'
            and ((t.to_id = p_uid and t.creature_id = p_creature) or (t.from_id = p_uid and t.back_creature = p_creature))) then
        return jsonb_build_object('error', 'Tvora od kamaráda jde vyměnit až po 30 dnech.');
    end if;
    return jsonb_build_object('kind', k, 'payload', jsonb_build_object('v', 1,
        'c', public.nest_carry_creature(acc - array['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet', 'done', 'sick', 'cured'])));
end;
$$;

create or replace function public.push_pending() returns table (
    user_id uuid, endpoint text, p256dh text, auth text, kind text, title text, body text, url text, dedupe_key text
)
language plpgsql stable set search_path = public as $$
declare today date := public.tournament_today(); part text := public.push_day_part();
begin
    return query
    with items as (
        -- speciální turnaj (blok 31): kolo končí v daný čas, připomínka jednou za zápas
        select m.p as user_id, 'tournament'::text as kind,
            case when t.kind = 'special' then 'Speciální turnaj: hraješ ' else 'Turnaj: dnes hraješ ' end || public.push_round_name(t.size, m.round, m.third) as title,
            'Soupeř: ' || coalesce(op.display_name, 'Hráč') || '. ' || case when t.kind = 'special'
                then 'Kolo musíš odehrát ' || public.tournament_push_until(public.tournament_round_end(t, m.round)) || '.' else 'Kolo musíš odehrát do půlnoci.' end as body,
            './?tab=multi'::text as url,
            'tour:' || m.id || ':' || m.p || ':' || case when t.kind = 'special' then 'special' else today || ':' || part end as dedupe_key, m.id::text as sort_at
        from (
            select mm.id, mm.tournament_id, mm.round, mm.third, mm.p1 as p, mm.p2 as other from public.tournament_matches mm where mm.winner is null
            union all
            select mm.id, mm.tournament_id, mm.round, mm.third, mm.p2, mm.p1 from public.tournament_matches mm where mm.winner is null
        ) m
        join public.tournaments t on t.id = m.tournament_id and t.status = 'running' and public.tournament_round_phase(t, m.round) = 'open'
        join public.profiles me on me.id = m.p and me.push_tournament
        left join public.profiles op on op.id = m.other
        where not exists (select 1 from public.tournament_results r where r.match_id = m.id and r.user_id = m.p)
        union all
        select c.invited_id, 'challenge', coalesce(cr.display_name, 'Hráč') || ' tě vyzývá',
            'Výzva na ' || c.count || ' otázek čeká v aplikaci. Zahraj si ji, než vyprší.', './?tab=multi&vyzva=' || c.id,
            'chal:' || c.id || ':' || c.invited_id, c.created_at::text
        from public.challenges c
        join public.profiles me on me.id = c.invited_id and me.push_challenge
        left join public.profiles cr on cr.id = c.creator_id
        where c.invited_id is not null and c.created_at > now() - interval '3 days'
            and not exists (select 1 from public.challenge_results r where r.challenge_id = c.id and r.user_id = c.invited_id)
        union all
        -- výsledek soupeře jen zakladateli, který výzvu už sám dohrál (jinak by věděl, kolik potřebuje, a mohl taktizovat)
        select c.creator_id, 'challenge', coalesce(op.display_name, 'Hráč') || ' odehrál tvoji výzvu',
            case when exists (select 1 from public.challenge_results mine where mine.challenge_id = c.id and mine.user_id = c.creator_id)
                then 'Dal ' || r.correct || ' z ' || c.count || ' správně. Podívej se, jak jsi na tom ty.'
                else 'Jeho výsledek uvidíš, až výzvu dohraješ i ty.' end, './?tab=multi&vyzva=' || c.id,
            'chalr:' || c.id || ':' || c.creator_id, r.finished_at::text
        from public.challenges c
        join public.challenge_results r on r.challenge_id = c.id and r.user_id = c.invited_id
        join public.profiles me on me.id = c.creator_id and me.push_challenge
        left join public.profiles op on op.id = c.invited_id
        where c.invited_id is not null and c.invited_id <> c.creator_id and r.finished_at > now() - interval '3 days'
        union all
        select n.user_id, 'notice',
            case n.kind when 'excluded_full' then 'Turnaj bez tebe' when 'cancelled' then 'Turnaj se zrušil' when 'eliminated_noplay' then 'Konec v turnaji' else 'Turnaj skončil' end,
            case n.kind
                when 'excluded_full' then 'Hrají jen nejdřív přihlášení' || case when n.detail ~ '^\d{1,3}$' then ' (' || n.detail || ' hráčů)' else '' end || ', tentokrát nehraješ. Do příštího se přihlas hned při otevření přihlášek.'
                when 'cancelled' then 'Přihlásilo se ' || case when n.detail ~ '^\d{1,3}$' then 'jen ' || n.detail else 'málo' end || ' hráčů, potřeba je aspoň 8. Přihlas se do dalšího turnaje.'
                when 'eliminated_noplay' then 'Kolo zůstalo neodehrané, prohráváš kontumačně. Příště si ho zahraj v den kola.'
                else case when n.detail ~ '^\d{1,3}$' then 'Tvoje umístění: ' || n.detail || '. místo.' || case when n.detail::integer <= 3 then ' Gratulace!' else '' end else 'Podívej se na konečné pořadí.' end end,
            './?tab=multi', 'notice:' || n.id || ':' || n.user_id, n.created_at::text
        from public.tournament_notices n
        join public.profiles me on me.id = n.user_id and me.push_tournament
        where not n.seen and n.created_at > now() - interval '7 days' and n.kind in ('excluded_full', 'cancelled', 'eliminated_noplay', 'result')
        union all
        -- (d) zkušební upozornění z vývojářského režimu (dev_push_test): bez předvoleb a bez hodinového limitu, každá žádost jednou
        select pt.user_id, 'test', 'Zkušební upozornění Mudrlanta', 'Funguje to! Klepni sem a otevře se záložka Soupeři.', './?tab=multi',
            public.push_test_key(pt.user_id, pt.requested_at), pt.requested_at::text
        from public.push_tests pt
        where pt.requested_at > now() - interval '1 day'
        union all
        -- (e) útoky soupeřů v Dobývání: jedno souhrnné upozornění za hru (tabulky Dobývání vznikají níž, plpgsql je hledá až při běhu)
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.conquest_push_items() c
        union all
        -- (f) pozvánky přátel do hry Dobývání: jedno upozornění za pozvánku (druh 'conquest_invite', blok 24)
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.conquest_invite_push_items() c
        union all
        -- (g) kola v Dobývání: všichni dohráli kolo (druh 'conquest_round') a kolo brzy končí (druh 'conquest_ending'), blok 29
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.conquest_round_push_items() c
        union all
        -- (h) „Začíná speciální turnaj: …“ (druh 'tournament_special', klíč tsp:), blok 31
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.tournament_special_push_items() c
        union all
        -- (i) „Útok na tvé území, braň ho!“ majiteli strážní věže (druh 'conquest_defend', klíč cqd:), blok 41
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.conquest_defend_push_items() c
        union all
        -- (j) „Pírko je nemocná“, „Pírko brzy odletí“ z dat problémů Hnízda (druh 'nest', klíč nest:), blok 62
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.nest_push_items() c
        union all
        -- (k) „Máš dárek v Hnízdě“ (druh 'gift', klíč gift:), blok 63
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.nest_gift_push_items() c
        union all
        -- (l) „Karel tě zve na Karetní duel“ (druh 'duel_invite', klíč dui:), blok 102
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.duel_invite_push_items() c
    ), fresh as (
        select i.*, row_number() over (partition by i.user_id, i.kind order by i.sort_at, i.dedupe_key) as rn
        from items i
        where not exists (select 1 from public.push_sent s where s.dedupe_key = i.dedupe_key)
            and (i.kind = 'test' or not exists (select 1 from public.push_sent s where s.user_id = i.user_id and s.kind = i.kind
                and s.sent_at > now() - case when i.kind in ('conquest', 'conquest_invite') then interval '10 minutes'
                    when i.kind in ('conquest_round', 'conquest_ending', 'duel_invite') then interval '3 minutes' when i.kind = 'conquest_defend' then interval '1 minute'
                    else interval '55 minutes' end))
    )
    select f.user_id, s.endpoint, s.p256dh, s.auth, f.kind, f.title, f.body, f.url, f.dedupe_key
    from fresh f join public.push_subscriptions s on s.user_id = f.user_id and s.fails < 3
    where f.rn = 1
    order by f.user_id, f.kind, s.endpoint;
end;
$$;

create or replace function public.push_mark(secret text, keys text[], ok_endpoints text[] default '{}', failed_endpoints text[] default '{}', gone_endpoints text[] default '{}') returns integer
language plpgsql security definer set search_path = public as $$
declare removed integer := 0;
begin
    perform public.push_check_secret(secret);
    insert into public.push_sent (dedupe_key, user_id, kind)
    select k, case when split_part(k, ':', 3) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(k, ':', 3)::uuid end,
        case split_part(k, ':', 1) when 'tour' then 'tournament' when 'chal' then 'challenge' when 'chalr' then 'challenge' when 'notice' then 'notice' when 'test' then 'test'
            when 'cq' then 'conquest' when 'cqi' then 'conquest_invite' when 'cqr' then 'conquest_round' when 'cqe' then 'conquest_ending'
            when 'cqd' then 'conquest_defend' when 'tsp' then 'tournament_special' when 'nest' then 'nest' when 'gift' then 'gift' when 'dui' then 'duel_invite' end
    from unnest(coalesce(keys, '{}')) k where char_length(k) between 1 and 200
    on conflict (dedupe_key) do nothing;
    -- Odeslaná zkušební zpráva je vyřízená; novější žádost (jiný čas, jiný klíč) zůstane čekat. Nevyřízené žádosti starší než den se zahodí.
    delete from public.push_tests t where public.push_test_key(t.user_id, t.requested_at) = any (coalesce(keys, '{}')) or t.requested_at < now() - interval '1 day';
    update public.push_subscriptions set last_ok = now(), fails = 0 where endpoint = any (coalesce(ok_endpoints, '{}'));
    update public.push_subscriptions set fails = least(fails + 1, 100) where endpoint = any (coalesce(failed_endpoints, '{}'));
    delete from public.push_subscriptions where endpoint = any (coalesce(gone_endpoints, '{}')) or fails >= 3;
    get diagnostics removed = row_count;
    delete from public.push_sent where sent_at < now() - interval '14 days';
    return removed;
end;
$$;

create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select jsonb_build_object(
        'vytvoreno', now(),
        'ucet', (select jsonb_build_object('id', u.id, 'email', u.email, 'vytvoren', u.created_at, 'posledni_prihlaseni', u.last_sign_in_at) from auth.users u where u.id = uid),
        'profil', (select to_jsonb(p) from public.profiles p where p.id = uid),
        'vyzvy_zalozene', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.challenges c where c.creator_id = uid), '[]'::jsonb),
        'vyzvy_vysledky', coalesce((select jsonb_agg(to_jsonb(r) order by r.finished_at) from public.challenge_results r where r.user_id = uid), '[]'::jsonb),
        'rating_historie', coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at) from public.rating_history h where h.user_id = uid), '[]'::jsonb),
        'turnaje_prihlasky', coalesce((select jsonb_agg(to_jsonb(e) order by e.joined_at) from public.tournament_entries e where e.user_id = uid), '[]'::jsonb),
        'turnaje_zapasy', coalesce((select jsonb_agg(to_jsonb(m)) from public.tournament_matches m where uid in (m.p1, m.p2)), '[]'::jsonb),
        'turnaje_vysledky', coalesce((select jsonb_agg(to_jsonb(t) order by t.started_at) from public.tournament_results t where t.user_id = uid), '[]'::jsonb),
        'turnaje_zpravy', coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at) from public.tournament_notices n where n.user_id = uid), '[]'::jsonb),
        -- Hlasování o tématu speciálního turnaje (schéma 31, tabulka na konci souboru)
        'turnaje_hlasovani', coalesce((select jsonb_agg(jsonb_build_object('hlasovani', v.poll_id, 'tema', v.theme, 'cas', v.voted_at, 'zmen', v.changes) order by v.voted_at)
            from public.tournament_votes v where v.user_id = uid), '[]'::jsonb),
        -- Sociální vrstva a hlášení (tabulky jsou níž v tomto souboru; tělo funkce se kontroluje až při volání)
        'posledni_aktivita', (select s.last_seen from public.player_seen s where s.user_id = uid),
        'pratele', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at) from public.friendships f where uid in (f.user_id, f.friend_id)), '[]'::jsonb),
        'zablokovani_hraci', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from public.player_blocks b where b.blocker = uid), '[]'::jsonb),
        'reakce', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.match_reactions r where uid in (r.from_id, r.to_id)), '[]'::jsonb),
        'nahlaseni_hracu', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.player_reports r where r.reporter = uid), '[]'::jsonb),
        'hlaseni_otazek', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.question_reports r where r.user_id = uid), '[]'::jsonb),
        'upozorneni_odbery', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'vytvoren', s.created_at)) from public.push_subscriptions s where s.user_id = uid), '[]'::jsonb),
        -- Průběh výzev a zápasů turnaje (odpovědi po otázkách) a vyplacené XP za vyhrané zápasy (schéma 3, tabulky na konci souboru)
        'vyzvy_prubeh', coalesce((select jsonb_agg(to_jsonb(p) order by p.answered_at, p.challenge_id, p.idx) from public.challenge_progress p where p.user_id = uid), '[]'::jsonb),
        'turnaje_odpovedi', coalesce((select jsonb_agg(to_jsonb(a) order by a.answered_at, a.idx) from public.tournament_answers a where a.user_id = uid), '[]'::jsonb),
        'turnaje_xp', coalesce((select jsonb_agg(to_jsonb(x) order by x.claimed_at) from public.tournament_xp_claims x where x.user_id = uid), '[]'::jsonb),
        -- Kvíz dne (schéma 7, tabulka na konci souboru)
        'kviz_dne', coalesce((select jsonb_agg(to_jsonb(k) order by k.day) from public.daily_quiz_results k where k.user_id = uid), '[]'::jsonb),
        -- Skupiny (schéma 8): moje členství (u skupiny jen její údaje, ne ostatní členové), výzvy, které jsem poslal skupině, a XP po týdnech
        'skupiny', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'nazev', g.name, 'ikona', g.icon, 'kod', g.code, 'zakladatel', g.owner_id = uid,
            'zalozena', g.created_at, 'clenem_od', m.joined_at) order by m.joined_at) from public.group_members m join public.groups g on g.id = m.group_id where m.user_id = uid), '[]'::jsonb),
        'skupiny_vyzvy', coalesce((select jsonb_agg(jsonb_build_object('vyzva', gc.challenge_id, 'skupina', gc.group_id, 'vytvoreno', gc.created_at) order by gc.created_at)
            from public.group_challenges gc join public.challenges c on c.id = gc.challenge_id where c.creator_id = uid), '[]'::jsonb),
        'xp_tydny', coalesce((select jsonb_agg(to_jsonb(x) order by x.week) from public.xp_weekly x where x.user_id = uid), '[]'::jsonb),
        -- Zamrzlé otázky (schéma 17), které hráč sestavil jako první (jen semínko a čas; otázka sama osobní údaj není)
        'zamrzle_otazky', coalesce((select jsonb_agg(jsonb_build_object('seminko', s.seed, 'vytvoreno', s.created_at) order by s.created_at)
            from public.question_snapshots s where s.created_by = uid), '[]'::jsonb),
        -- Tajemná otázka dne (schéma 19): moje tipy po dnech (bez odpovědí, ty server nezná)
        'tajemna_otazka', coalesce((select jsonb_agg(to_jsonb(m) order by m.day) from public.mystery_results m where m.user_id = uid), '[]'::jsonb),
        -- Boss týdne (schéma 21): moje výsledky po týdnech (nejlepší poškození, výhra, pokusy, vyzvednutý společný bonus)
        'boss_tydne', coalesce((select jsonb_agg(to_jsonb(b) order by b.week) from public.boss_results b where b.user_id = uid), '[]'::jsonb),
        -- Řetězovka dne (schéma 21): moje výsledky po dnech
        'retezovka', coalesce((select jsonb_agg(to_jsonb(r) order by r.day) from public.chain_results r where r.user_id = uid), '[]'::jsonb),
        -- Pomůcky do Dobývání (schéma 30): zásoba a odkud přišly
        'pomucky', jsonb_build_object(
            'zasoba', coalesce((select jsonb_agg(to_jsonb(i) order by i.kind) from public.player_items i where i.user_id = uid), '[]'::jsonb),
            'ziskane', coalesce((select jsonb_agg(to_jsonb(x) order by x.at) from public.player_item_grants x where x.user_id = uid), '[]'::jsonb),
            -- Použitá Záchrana navíc v Řetězovce (schéma 37)
            'pouzite', coalesce((select jsonb_agg(to_jsonb(u) order by u.at) from public.player_item_uses u where u.user_id = uid), '[]'::jsonb)),
        -- Výplně území a vzácné znaky do Dobývání (schéma 38): co hráč odemkl a kdy to aplikace ohlásila
        'dobyvani_vzhled', coalesce((select jsonb_agg(to_jsonb(l) order by l.unlocked_at, l.kind, l.item) from public.conquest_looks l where l.user_id = uid), '[]'::jsonb),
        -- Pozvi kamarády (schéma 32): můj kód přítele, kdo mě pozval, koho jsem pozval a vyzvednuté odměny (prestiž a vítězný efekt jsou v profilu)
        'pozvanky', jsonb_build_object(
            'kod', (select c.code from public.referral_codes c where c.user_id = uid),
            'pozval_me', (select jsonb_build_object('hrac', r.inviter, 'kdy', r.created_at) from public.referrals r where r.invitee = uid),
            'pozvani', coalesce((select jsonb_agg(jsonb_build_object('hrac', r.invitee, 'kdy', r.created_at) order by r.created_at) from public.referrals r where r.inviter = uid), '[]'::jsonb),
            'odmeny', coalesce((select jsonb_agg(to_jsonb(x) order by x.claimed_at) from public.referral_rewards x where x.user_id = uid), '[]'::jsonb)),
        -- Postup bonusových funkcí (schéma 52, tabulka na konci souboru): pas, poznané položky, obory, Skládačka, Seřaď to, Jednohubka, Statistiky
        'bonusovy_postup', (select jsonb_build_object('data', b.data, 'verze', b.rev, 'zmeneno', b.updated_at) from public.bonus_progress b where b.user_id = uid),
        -- Řazení dne a Skládačka dne (schéma 53, tabulka na konci souboru): moje výsledky po dnech (pokusy / tahy, varianta)
        'minihry_dne', coalesce((select jsonb_agg(jsonb_build_object('hra', m.game, 'den', m.day, 'vysledek', m.value, 'varianta', m.variant, 'odeslano', m.created_at)
            order by m.day, m.game) from public.minigame_results m where m.user_id = uid), '[]'::jsonb),
        -- Hnízdo mezi hráči (schéma 55–59, tabulky na konci souboru): dárky, výměny tvorů, burza, příhozy v dražbách a výměny karet,
        -- odeslané i přijaté (tabulky se tu jen čtou, plpgsql je hledá až při spuštění)
        'hnizdo_darky', coalesce((select jsonb_agg(to_jsonb(g) order by g.created_at) from public.nest_gifts g where g.from_id = uid or g.to_id = uid), '[]'::jsonb),
        'hnizdo_vymeny', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.nest_trades t where t.from_id = uid or t.to_id = uid), '[]'::jsonb),
        'hnizdo_burza', coalesce((select jsonb_agg(to_jsonb(k) order by k.created_at) from public.nest_market k where k.seller_id = uid or k.buyer_id = uid), '[]'::jsonb),
        'hnizdo_burza_prihozy', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from public.nest_market_bids b where b.bidder_id = uid), '[]'::jsonb),
        'hnizdo_vymeny_karet', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.nest_card_trades c where c.from_id = uid or c.to_id = uid), '[]'::jsonb),
        -- Dárky od Mudrlanta (schéma 60): přijaté i nepřijaté, bez správce, který je poslal
        'hnizdo_od_mudrlanta', coalesce((select jsonb_agg(to_jsonb(a) - 'admin_id' order by a.created_at) from public.nest_admin_grants a where a.to_id = uid), '[]'::jsonb),
        -- Výměna čehokoliv s přáteli (schéma 69): nabídky odeslané i přijaté
        'hnizdo_vymeny_cehokoliv', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from public.nest_swaps s where s.from_id = uid or s.to_id = uid), '[]'::jsonb),
        -- Víkendový kvíz (schéma 73, tabulka na konci souboru): moje výsledky po víkendech (pátek)
        'vikendovy_kviz', coalesce((select jsonb_agg(to_jsonb(w) order by w.friday) from public.weekend_quiz_results w where w.user_id = uid), '[]'::jsonb)
    )
    -- Čistý den (schéma 92, tabulka na konci souboru): moje čisté dny s odměnou a sérií (zvlášť, ať první objekt nepřesáhne 100 argumentů)
    || jsonb_build_object('ciste_dny', coalesce((select jsonb_agg(to_jsonb(d) - 'user_id' order by d.day) from public.clean_days d where d.user_id = uid), '[]'::jsonb))
    -- Karetní duel proti lidem (schéma 102, tabulky na konci souboru): připravený balíček, hry a výsledky, moje odpovědi, pozvánky, liga
    || jsonb_build_object('karetni_duel', jsonb_build_object(
        'balicek', (select jsonb_build_object('balicek', o.side, 'ulozeno', o.saved_at) from public.duel_offers o where o.user_id = uid),
        'hry', coalesce((select jsonb_agg(jsonb_build_object('hra', g.id, 'druh', g.kind, 'zacatek', g.created_at, 'konec', g.ended_at, 'stav', g.status, 'xp', p.xp, 'vyzvednuto', p.claimed_at,
            'vysledek', case when g.win is null then null when g.win = -1 then 'remiza' when g.win = p.side then 'vyhra' else 'prohra' end) order by g.created_at)
            from public.duel_players p join public.duel_games g on g.id = p.game_id where p.user_id = uid), '[]'::jsonb),
        'odpovedi', coalesce((select jsonb_agg(to_jsonb(a) - 'user_id' order by a.id) from public.duel_answers a where a.user_id = uid), '[]'::jsonb),
        'pozvanky', coalesce((select jsonb_agg(to_jsonb(i) - 'motor' order by i.created_at) from public.duel_invites i where uid in (i.from_id, i.to_id)), '[]'::jsonb),
        'liga', (select to_jsonb(r) - 'user_id' from public.duel_rating r where r.user_id = uid),
        'liga_historie', coalesce((select jsonb_agg(to_jsonb(h) - 'user_id' order by h.created_at) from public.duel_rating_history h where h.user_id = uid), '[]'::jsonb)))
    into result;
    return result;
end;
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 102 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
