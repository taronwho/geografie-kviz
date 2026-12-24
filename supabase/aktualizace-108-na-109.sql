-- Aktualizace databáze ze schématu 108 na 109 (24. 12. 2026): kontrola Dobývání (docs/DOBYVANI-KONTROLA.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny oproti
-- schématu 108, ve stejném pořadí jako schema.sql:
-- - odměny: conquest_claim s potvrzením (conquest_claim_ack), nejvýš tři hry s odměnou denně, hra ve dvou od 20 minut, XP podle průměru botů,
--   shodu bodů i času rozhodnou vyhrané bitvy (conquest_players.reward a acked_at, conquest_games.players_start),
-- - hra: vyřazený ji smí opustit (conquest_quit), správce lobby odebrat hráče (conquest_kick, tabulka conquest_kicks), férové sady domovů
--   (conquest_home_sets), útok jen bitvou, bitva končí nejpozději s hrou, poslední kolo počká na Ankh vzkříšení,
-- - provoz: jedno pořadí zámků (conquest_player_lock, hry podle id), minutový běh dohraje i hry jen s lidmi a chyba jedné hry nezastaví ostatní,
--   limit pozvánek počítá i zrušené hry (tabulka conquest_invite_log),
-- - upozornění „Dobývání: hra začala“ (conquest_start_push_items), konec upozornění „Útok na tvé území, braň ho!“,
-- - Hnízdo: nákup, příhoz, sázka a výměna mají společný zámek, z jedněch peříček nejde zaplatit dvakrát.
-- Dohrané hry si nechají výsledek, u odměny se jednou zapíše, jak dopadla podle pravidel, která platila. Rozehrané hry běží dál. Nic se nemaže.
-- Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 109.

-- Co poslat: (a) dnešní neodehraný turnajový zápas, (b) nevyřízená příchozí výzva mladší než 3 dny a výsledek výzvy, kterou hráč založil, (c) nepřečtená zpráva o turnaji,
-- (e) útoky soupeřů v Dobývání (conquest_push_items, blok 23), (f) pozvánky přátel do hry Dobývání (conquest_invite_push_items, blok 24),
-- (g) kola v Dobývání: všichni dohráli kolo a kolo brzy končí (conquest_round_push_items, blok 29),
-- (h) nový speciální turnaj s otevřenými přihláškami (tournament_special_push_items, blok 31),
-- (i) hra Dobývání, do které se hráč přidal, začala (conquest_start_push_items, blok 109),
-- (j) Hnízdo: tvor doma dnes onemocní nebo mu hrozí odlet (nest_push_items, blok 62),
-- (k) Hnízdo: přišel dárek od Mudrlanta nebo od kamaráda (nest_gift_push_items, blok 63),
-- (l) přítel zve na Karetní duel a čeká v aplikaci (duel_invite_push_items, blok 102).
-- Jeden řádek na odběr (zařízení); z každého druhu nejvýš jedna věc na hráče a běh a nic, co téhož druhu dostal v poslední hodině
-- (útoky a pozvánky v Dobývání: v posledních 10 minutách, období hry bývá jen hodina a pozvaný se má přidat, dokud je místo;
-- kola v Dobývání a pozvánka na Karetní duel: v posledních 3 minutách, kolo rychlé hry trvá 5 minut a pozvánka platí 10).
-- push_pending() je interní (bez ověření tajemství a bez posunu turnajů): totéž, co by teď vrátilo push_due, a totéž, podle čeho
-- push_kick pozná, že je co poslat – pravidla jsou tak na jednom místě. Práva volajícího (spouští ji jen push_due a push_kick), přes API nejde.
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
        -- (i) „Dobývání: hra začala“ (druh 'conquest_start', klíč cqs:), blok 109
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.conquest_start_push_items() c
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
                    when i.kind in ('conquest_round', 'conquest_ending', 'conquest_start', 'duel_invite') then interval '3 minutes'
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
            when 'cqs' then 'conquest_start' when 'cqd' then 'conquest_defend' when 'tsp' then 'tournament_special' when 'nest' then 'nest' when 'gift' then 'gift' when 'dui' then 'duel_invite' end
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

-- Kontrola Dobývání (blok 109): players_start = kolik hráčů hru začalo (odměna se podle něj řídí, i když si někdo mezitím smaže účet; starší hry
-- null = počet řádků), started_by = kdo hru spustil (nedostane upozornění „hra začala“); quit_at = kdy vyřazený hráč hru opustil
-- (conquest_quit; místo ze šesti se mu uvolnilo)
alter table public.conquest_games add column if not exists players_start smallint;

alter table public.conquest_games add column if not exists started_by uuid references public.profiles (id) on delete set null;

alter table public.conquest_players add column if not exists quit_at timestamptz;

-- Odměna za hru (blok 109): reward = rozhodnutí o odměně hráče po konci hry (conquest_rewards_settle; null = ještě nepadlo, '' = odměna je,
-- jinak proč není: 'limit', 'kratka', 'nic', 'malo'), acked_at = kdy ji aplikace potvrdila uloženou (conquest_claim_ack), do té doby ji
-- conquest_claim vrací znovu. Hry dohrané před schématem 109 se jen jednou, při přidání sloupců, rozhodnou podle tehdejších pravidel
-- a vyzvednuté odměny se označí za potvrzené, ať je nikdo nedostane podruhé.
do $$ begin
    if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'conquest_players' and c.column_name = 'reward') then
        alter table public.conquest_players add column reward text;
        update public.conquest_players c set reward = case when c.score > 0
                and ((select count(*) from public.conquest_players o where o.game_id = c.game_id) >= 3 or coalesce(g.duration_minutes, g.duration_hours * 60) >= 24 * 60)
                and (select count(*) from public.conquest_moves m where m.game_id = c.game_id and m.user_id = c.user_id and m.kind in ('attack', 'fortify', 'defend')) >= 3
            then '' else 'malo' end
          from public.conquest_games g where g.id = c.game_id and g.status = 'finished';
    end if;
    if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'conquest_players' and c.column_name = 'acked_at') then
        alter table public.conquest_players add column acked_at timestamptz;
        update public.conquest_players set acked_at = now() where claimed;
    end if;
end $$;

alter table public.conquest_players drop constraint if exists conquest_players_reward;

alter table public.conquest_players add constraint conquest_players_reward check (reward is null or reward in ('', 'limit', 'kratka', 'nic', 'malo'));

-- Hráči, které správce odebral z lobby (blok 109, conquest_kick): do stejné hry se vrátí jen na pozvání. Nikdo ji nečte ani nepíše přímo.
create table if not exists public.conquest_kicks (
    game_id uuid not null references public.conquest_games (id) on delete cascade,
    user_id uuid not null references public.profiles (id) on delete cascade,
    at timestamptz not null default now(),
    primary key (game_id, user_id)
);

create index if not exists conquest_kicks_user_idx on public.conquest_kicks (user_id);

alter table public.conquest_kicks enable row level security;

revoke all on public.conquest_kicks from public, anon, authenticated;

-- Domovy na začátku hry (blok 109): pro mapu a počet hráčů sady domovů, ve kterých má každý hráč podobnou šanci vyhrát. Dřív dostal první hráč
-- náhodné území a každý další co nejdál od ostatních, takže z okrajových domovů (Island, Irsko, Portugalsko: celý region pár kroky, málo sousedů)
-- se vyhrávalo i desetkrát častěji než ze středu mapy. Sady našel a ověřil hrami botů stejné síly scripts/dobyvani-domovy.js (postup a čísla jsou
-- v docs/DOBYVANI-KONTROLA.md); po změně mapy, regionů nebo pravidel se hledají znovu. Sady odděluje |, domovy v sadě mezera.
create or replace function public.conquest_home_sets(map_id text, players integer) returns table (homes text[])
language sql immutable set search_path = public as $$
    select string_to_array(x, ' ') from (values
        ('evropa', 2, 'Q36 Q221|Q36 Q41|Q215 Q221|Q215 Q1246|Q213 Q1246|Q213 Q219|Q212 Q219|Q224 Q217|Q40 Q236|Q38 Q55|Q39 Q191|Q222 Q37'),
        ('evropa', 3, 'Q43 Q213 Q1246|Q43 Q212 Q1246|Q34 Q38 Q55|Q211 Q38 Q55|Q225 Q214 Q229|Q211 Q183 Q41|Q217 Q229 Q236|Q43 Q215 Q184|Q36 Q219 Q215|Q224 Q213 Q217|Q159 Q183 Q41|Q221 Q217 Q40'),
        ('evropa', 4, 'Q236 Q43 Q214 Q217|Q215 Q213 Q221 Q217|Q1246 Q43 Q214 Q217|Q35 Q33 Q222 Q39|Q35 Q211 Q222 Q39|Q215 Q213 Q221 Q212'),
        ('evropa', 5, 'Q39 Q32 Q211 Q55 Q35|Q32 Q33 Q222 Q55 Q35|Q39 Q33 Q222 Q55 Q35|Q32 Q191 Q38 Q55 Q35|Q1246 Q33 Q32 Q55 Q35|Q32 Q33 Q219 Q55 Q35'),
        ('evropa', 6, 'Q229 Q35 Q33 Q55 Q32 Q39|Q1246 Q35 Q33 Q55 Q32 Q39|Q224 Q34 Q191 Q55 Q32 Q39|Q218 Q35 Q33 Q55 Q32 Q39|Q215 Q35 Q191 Q55 Q32 Q39|Q225 Q35 Q191 Q55 Q32 Q39'),
        ('afrika', 2, 'Q1032 Q986|Q1030 Q1041|Q1008 Q954|Q115 Q1013|Q971 Q1014|Q916 Q1014|Q962 Q1019|Q958 Q1029|Q1044 Q967|Q1028 Q1000|Q1020 Q912|Q1049 Q1006'),
        ('afrika', 3, 'Q79 Q114 Q916|Q115 Q1019 Q1030|Q986 Q1019 Q983|Q977 Q1036 Q983|Q929 Q114 Q953|Q657 Q967 Q1030|Q79 Q1045 Q916|Q117 Q1041 Q948|Q977 Q945 Q262|Q117 Q1025 Q1049|Q1000 Q958 Q1037|Q1044 Q1005 Q1028'),
        ('afrika', 4, 'Q117 Q974 Q977 Q262|Q1013 Q945 Q1028 Q967|Q117 Q974 Q977 Q948|Q1013 Q962 Q948 Q1020|Q1013 Q945 Q1028 Q924|Q965 Q114 Q262 Q1037|Q962 Q114 Q262 Q1037'),
        ('afrika', 5, 'Q916 Q1049 Q912 Q924 Q117|Q79 Q1005 Q1007 Q954 Q1050|Q79 Q1008 Q1007 Q954 Q1050|Q1013 Q1005 Q948 Q963 Q1014|Q916 Q986 Q912 Q924 Q117|Q983 Q958 Q977 Q1007 Q1014|Q983 Q958 Q977 Q1025 Q965|Q1013 Q1005 Q1000 Q963 Q1014|Q79 Q1008 Q1044 Q954 Q1050|Q916 Q986 Q912 Q1037 Q117'),
        ('afrika', 6, 'Q948 Q1030 Q958 Q1007 Q1019 Q1005|Q948 Q1030 Q115 Q1007 Q1020 Q1005|Q965 Q1019 Q1013 Q1041 Q1014 Q1050|Q1050 Q1008 Q929 Q1016 Q1013 Q1041|Q945 Q1019 Q1037 Q1041 Q1014 Q1050|Q1050 Q1008 Q929 Q1016 Q1013 Q1007|Q948 Q1030 Q114 Q1007 Q1020 Q1044|Q117 Q1030 Q115 Q262 Q1020 Q1005|Q954 Q1019 Q1037 Q1041 Q1014 Q1028|Q958 Q1006 Q262 Q916 Q924 Q1005'),
        ('afrika', 7, 'Q1041 Q258 Q1044 Q79 Q1020 Q945 Q1019|Q1041 Q258 Q1044 Q79 Q1020 Q962 Q1019|Q958 Q1007 Q945 Q963 Q1005 Q1045 Q1013|Q1050 Q1037 Q1049 Q1028 Q1007 Q1013 Q1005|Q1019 Q1037 Q1049 Q1028 Q1006 Q954 Q1005|Q954 Q1044 Q1008 Q79 Q967 Q1050 Q1025|Q1050 Q1037 Q1049 Q1028 Q1007 Q1013 Q1014|Q1029 Q1044 Q1008 Q79 Q967 Q1030 Q1025|Q1019 Q1037 Q115 Q1028 Q1006 Q954 Q1005'),
        ('afrika', 8, 'Q1005 Q1006 Q1028 Q1050 Q971 Q965 Q1020 Q1013|Q1005 Q1006 Q1028 Q1050 Q929 Q965 Q1020 Q1013|Q1005 Q1006 Q1028 Q1050 Q1000 Q117 Q1020 Q1013|Q954 Q1019 Q79 Q945 Q1014 Q1041 Q1036 Q971|Q954 Q1019 Q79 Q945 Q1014 Q1041 Q1036 Q1045|Q1005 Q1006 Q1028 Q1050 Q1000 Q965 Q1020 Q1013'),
        ('asie', 2, 'Q711 Q252|Q884 Q874|Q902 Q794|Q424 Q159|Q842 Q17|Q858 Q148|Q846 Q230|Q810 Q668|Q423 Q574|Q232 Q796|Q854 Q865|Q148 Q817'),
        ('asie', 3, 'Q884 Q399 Q863|Q17 Q846 Q863|Q884 Q858 Q227|Q17 Q846 Q889|Q902 Q423 Q43|Q902 Q423 Q805|Q928 Q424 Q574|Q265 Q854 Q801|Q805 Q858 Q227|Q854 Q230 Q889|Q884 Q711 Q794|Q902 Q232 Q43'),
        ('asie', 4, 'Q423 Q17 Q878 Q265|Q232 Q884 Q837 Q854|Q423 Q17 Q399 Q843|Q837 Q858 Q805 Q854|Q865 Q884 Q159 Q889|Q865 Q17 Q265 Q854'),
        ('asie', 5, 'Q921 Q928 Q846 Q796 Q889|Q921 Q928 Q846 Q796 Q227|Q917 Q43 Q232 Q878 Q854|Q917 Q43 Q232 Q878 Q837|Q423 Q711 Q843 Q836 Q881|Q423 Q711 Q843 Q399 Q863|Q423 Q17 Q843 Q399 Q863|Q917 Q837 Q805 Q878 Q854|Q921 Q928 Q822 Q842 Q17'),
        ('asie', 6, 'Q252 Q813 Q842 Q17 Q921 Q801|Q252 Q813 Q851 Q17 Q921 Q801|Q232 Q817 Q711 Q921 Q805 Q928|Q230 Q817 Q836 Q252 Q805 Q928|Q232 Q817 Q711 Q921 Q810 Q928|Q858 Q227 Q836 Q252 Q805 Q928|Q159 Q854 Q837 Q796 Q842 Q917|Q423 Q232 Q711 Q917 Q865 Q837'),
        ('asie', 7, 'Q819 Q265 Q878 Q805 Q921 Q399 Q928|Q819 Q265 Q878 Q252 Q810 Q399 Q928|Q846 Q921 Q928 Q424 Q43 Q902 Q810|Q822 Q921 Q928 Q668 Q889 Q227 Q810|Q805 Q858 Q252 Q227 Q232 Q836 Q921|Q878 Q159 Q252 Q836 Q805 Q884 Q921'),
        ('asie', 8, 'Q711 Q17 Q928 Q805 Q921 Q252 Q846 Q813|Q711 Q227 Q928 Q817 Q921 Q252 Q846 Q813|Q889 Q227 Q928 Q817 Q921 Q252 Q846 Q813|Q889 Q227 Q928 Q817 Q921 Q252 Q846 Q884|Q837 Q227 Q928 Q817 Q921 Q252 Q846 Q813|Q889 Q227 Q928 Q817 Q921 Q252 Q846 Q232'),
        ('amerika', 2, 'Q778 Q792|Q717 Q223|Q242 Q734|Q754 Q800|Q774 Q736|Q16 Q739|Q783 Q223|Q242 Q811|Q96 Q733|Q241 Q736|Q241 Q730|Q804 Q792'),
        ('amerika', 3, 'Q736 Q734 Q792|Q223 Q754 Q792|Q223 Q754 Q783|Q811 Q734 Q778|Q800 Q783 Q766|Q804 Q16 Q774|Q790 Q16 Q774|Q800 Q241 Q3769|Q736 Q730 Q792|Q811 Q242 Q778|Q77 Q754 Q419|Q298 Q786 Q77'),
        ('amerika', 4, 'Q730 Q736 Q242 Q223|Q730 Q736 Q783 Q223|Q774 Q736 Q734 Q223|Q733 Q242 Q16 Q77|Q419 Q242 Q16 Q77|Q778 Q804 Q792 Q1183|Q778 Q739 Q792 Q1183|Q733 Q96 Q16 Q77|Q754 Q792 Q241 Q804|Q774 Q739 Q734 Q223|Q778 Q804 Q811 Q1183|Q783 Q800 Q786 Q241'),
        ('amerika', 5, 'Q778 Q717 Q800 Q792 Q1183|Q77 Q778 Q792 Q419 Q96|Q783 Q766 Q786 Q778 Q804|Q736 Q766 Q786 Q3769 Q800|Q298 Q16 Q811 Q96 Q733|Q790 Q717 Q800 Q792 Q1183|Q734 Q766 Q786 Q3769 Q804|Q790 Q717 Q800 Q783 Q1183'),
        ('amerika', 6, 'Q298 Q792 Q241 Q242 Q786 Q77|Q778 Q242 Q736 Q733 Q3769 Q792|Q16 Q811 Q736 Q77 Q734 Q96|Q16 Q783 Q736 Q3769 Q734 Q96|Q16 Q783 Q736 Q3769 Q733 Q96|Q16 Q811 Q736 Q77 Q730 Q96'),
        ('amerika', 7, 'Q77 Q1183 Q242 Q298 Q778 Q733 Q792|Q3769 Q786 Q750 Q811 Q774 Q736 Q241'),
        ('amerika', 8, 'Q241 Q786 Q736 Q792 Q3769 Q77 Q242 Q800|Q241 Q1183 Q419 Q792 Q3769 Q733 Q242 Q800|Q241 Q1183 Q419 Q783 Q3769 Q733 Q242 Q800|Q241 Q1183 Q419 Q792 Q3769 Q77 Q242 Q800'),
        ('cesko', 2, 'Q190930 Q192536|Q188373 Q193266|Q192697 Q190550|Q1085 Q192702|Q193307 Q193266|Q191091 Q188399|Q190930 Q190550|Q193307 Q193295|Q188399 Q192697|Q46070 Q192702|Q188373 Q192536'),
        ('cesko', 3, 'Q188373 Q193266 Q190550|Q190550 Q193266 Q190930|Q46070 Q192702 Q193307|Q46070 Q192702 Q1085|Q188399 Q191091 Q192536|Q193295 Q188373 Q192536|Q193295 Q190930 Q192536|Q193266 Q191091 Q193307|Q190550 Q192697 Q193295|Q192697 Q192702 Q1085|Q46070 Q193307 Q1085|Q188399 Q191091 Q192697'),
        ('cesko', 4, 'Q193307 Q192702 Q46070 Q1085|Q190550 Q192702 Q46070 Q1085|Q193266 Q190550 Q188373 Q191091|Q193266 Q188373 Q192536 Q191091|Q192536 Q192702 Q46070 Q1085|Q192536 Q192702 Q193295 Q190930|Q193266 Q191091 Q190930 Q193307|Q188373 Q193295 Q190550 Q191091'),
        ('cesko', 5, 'Q193266 Q190550 Q190930 Q191091 Q1085|Q193266 Q190550 Q192697 Q191091 Q1085|Q46070 Q193295 Q192702 Q192536 Q190930|Q1085 Q193295 Q192702 Q192536 Q188373|Q46070 Q193295 Q192702 Q193307 Q190930|Q193266 Q190550 Q188373 Q191091 Q1085|Q192697 Q193295 Q192702 Q190550 Q46070|Q193266 Q193307 Q188373 Q191091 Q1085|Q46070 Q1085 Q192702 Q192536 Q190930|Q46070 Q193295 Q190550 Q190930 Q192702|Q188373 Q193317 Q193266 Q191091 Q1085|Q193307 Q191091 Q1085 Q193295 Q188373'),
        ('cesko', 6, 'Q193307 Q192702 Q190930 Q46070 Q193295 Q1085|Q193295 Q1085 Q192702 Q46070 Q190550 Q192697|Q1085 Q190550 Q193266 Q192697 Q192702 Q46070|Q192536 Q190550 Q1085 Q190930 Q192702 Q46070|Q192536 Q190550 Q193295 Q190930 Q192702 Q46070|Q192536 Q1085 Q193266 Q190930 Q192702 Q46070')
    ) v(map, n, sets), regexp_split_to_table(v.sets, '\|') x where v.map = map_id and v.n = players
$$;

-- Domovy pro hru: náhodná sada (ze semínka hry) v náhodném pořadí, takže pořadí v lobby o ničem nerozhoduje. Sada s územím, které na mapě není,
-- se vynechá; bez použitelné sady null (conquest_start pak domovy vybírá po jednom přes conquest_far_territory).
create or replace function public.conquest_homes(g public.conquest_games, players integer) returns text[]
language plpgsql stable set search_path = public as $$
declare pick text[];
begin
    select s.homes into pick from public.conquest_home_sets(g.map, players) s
     where cardinality(s.homes) = players
       and (select count(distinct r.territory) from public.conquest_regions r where r.map = g.map and r.territory = any (s.homes)) = players
     order by md5(g.seed || array_to_string(s.homes, ' ')) limit 1;
    if pick is null then return null; end if;
    return (select array_agg(x order by md5(g.seed || 'domov' || x)) from unnest(pick) x);
end;
$$;

-- Začátek hry: území, domovy (férová sada v náhodném pořadí, conquest_homes), poklady (pokud možno ne vedle domova), body
create or replace function public.conquest_start(gid uuid) returns void
language plpgsql set search_path = public as $$
declare g public.conquest_games; p record; home_id text; treasure_count integer; homes text[]; i integer := 0;
begin
    select * into g from public.conquest_games where id = gid for update;
    if g.id is null or g.status <> 'lobby' then return; end if;
    update public.conquest_games set status = 'running', started_at = public.conquest_now(), ends_at = public.conquest_now() + make_interval(mins => public.conquest_minutes(g)),
        round_no = 0, round_at = null, round_prev_at = null, players_start = (select count(*) from public.conquest_players c where c.game_id = gid), started_by = auth.uid()
    where id = gid returning * into g;
    insert into public.conquest_territories (game_id, territory) select gid, r.territory from public.conquest_regions r where r.map = g.map on conflict do nothing;
    homes := public.conquest_homes(g, g.players_start);
    for p in select * from public.conquest_players where game_id = gid order by md5(g.seed || user_id) loop
        i := i + 1;
        home_id := coalesce(homes[i], public.conquest_far_territory(gid, p.user_id::text));
        update public.conquest_territories set owner = p.user_id, home = true, level = 0, captured_at = public.conquest_now() where game_id = gid and territory = home_id;
        insert into public.conquest_moves (game_id, user_id, period, kind, territory, success, result, at) values (gid, p.user_id, 0, 'home', home_id, true, 'home', public.conquest_now());
    end loop;
    select m.treasures into treasure_count from public.conquest_maps m where m.id = g.map;
    update public.conquest_territories t set treasure = true where t.game_id = gid and t.territory in (
        select c.territory from public.conquest_territories c where c.game_id = gid and c.owner is null
        order by exists (select 1 from public.conquest_links l join public.conquest_territories h on h.game_id = gid and h.territory = l.b and h.home where l.map = g.map and l.a = c.territory),
            md5(g.seed || 'poklad' || c.territory)
        limit treasure_count);
    for p in select * from public.conquest_players where game_id = gid loop perform public.conquest_rescore(gid, p.user_id); end loop;
    -- Pozvánky do hry (blok 24) začátkem hry končí
    if to_regclass('public.conquest_invites') is not null then delete from public.conquest_invites where game_id = gid; end if;
    if g.preset is not null then perform public.conquest_ensure_lobbies(); end if;
end;
$$;

-- Vyhrané bitvy hráče ve hře (dobytí, pobourání opevnění a obrana, která útok odrazila; blok 109: rozhodnou shodu bodů i času)
create or replace function public.conquest_battles_won(gid uuid, uid uuid) returns integer
language sql stable set search_path = public as $$
    select count(*)::integer from public.conquest_moves m
     where m.game_id = gid and m.user_id = uid and m.kind in ('attack', 'defend') and m.result in ('capture', 'breach', 'repel')
$$;

-- Konec hry v ends_at: pořadí podle bodů, při shodě dřív dosažené body; hráči bez bodů (bez území) podle toho, kdo vydržel déle (o poslední
-- území přišel později; blok 39). Když je stejný i čas, rozhodne víc vyhraných bitev (blok 109), a když ani ty ne, dělí se hráči o místo.
-- Jednou (další volání nic nezmění). Otevřené bitvy (blok 25) se napřed vyhodnotí s odpověďmi, které do té doby přišly (kdo neodpověděl,
-- prohrál). Odměny rozhodne až conquest_rewards_settle, když si pro ně hráč přijde (conquest_lobby, conquest_claim).
create or replace function public.conquest_finish(gid uuid) returns void
language plpgsql set search_path = public as $$
declare g public.conquest_games;
begin
    select * into g from public.conquest_games where id = gid for update;
    if g.id is null or g.status <> 'running' or public.conquest_now() < g.ends_at then return; end if;
    if to_regprocedure('public.conquest_sieges_due(uuid, boolean)') is not null then perform public.conquest_sieges_due(gid, true); end if;
    update public.conquest_players pl set place = x.place from (
        select c.user_id, rank() over (order by c.score desc, case when c.score > 0 then c.score_at end nulls last,
            case when c.score = 0 then c.score_at end desc nulls last, public.conquest_battles_won(gid, c.user_id) desc)::smallint as place
          from public.conquest_players c where c.game_id = gid
    ) x where pl.game_id = gid and pl.user_id = x.user_id;
    update public.conquest_games set status = 'finished' where id = gid;
end;
$$;

-- Tahy hráče v tomto období: základ + celé regiony + poklady dobyté v tomto období (i Ankhem vzkříšení na území s pokladem, blok 39; rozhoduje
-- čas dobytí, takže poklad z bitvy, která začala v minulém kole a skončila až v tomhle, dá tah tady, blok 109) + kořist (domovská území soupeřů dobytá v minulém období)
-- + pevnost (fortress 1, když hráč drží domovské území opevněné na Pevnost; blok 25) − ztráta hradu (penalty 1, když hráči soupeř v minulém
-- období dobyl domovské území; blok 23) + extra (1, když hráč v tomto období použil pomůcku Tah navíc; blok 30); nikdy méně než 0.
-- Použité tahy (used) = zapsané útoky a opevnění období + reserved = účasti v otevřených bitvách přidaných v tomto období (blok 25;
-- po vyhodnocení bitvy je místo nich zapsaný tah téhož období).
-- period_ends_at = konec období (začátek dalšího kola, i předčasný, blok 26; nejpozději konec hry).
create or replace function public.conquest_budget(gid uuid, uid uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare g public.conquest_games; p integer; regions integer; treasures integer; loot integer; used integer; penalty integer; total integer;
    fortress integer; reserved integer := 0; extra integer;
begin
    select * into g from public.conquest_games where id = gid;
    if g.id is null or g.status <> 'running' then return null; end if;
    p := public.conquest_period(g);
    regions := public.conquest_regions_owned(gid, g.map, uid);
    select count(*) filter (where m.treasure and m.result in ('capture', 'respawn') and m.at >= public.conquest_period_start(g, p)),
           count(*) filter (where m.period = p - 1 and m.home and m.result = 'capture'),
           count(*) filter (where m.period = p and m.kind in ('attack', 'fortify', 'defend')),
           least(1, count(*) filter (where m.period = p and m.kind = 'extra'))
      into treasures, loot, used, extra
      from public.conquest_moves m where m.game_id = gid and m.user_id = uid and m.period >= p - 1;
    -- Ztracený hrad: o 1 tah méně, nejvýš o jeden (rychle díky indexu conquest_moves_home_lost_idx z bloku 23)
    penalty := case when uid is not null and exists (select 1 from public.conquest_moves m where m.game_id = gid and m.victim = uid and m.period = p - 1
        and m.home and m.result = 'capture' and m.user_id is distinct from uid) then 1 else 0 end;
    -- Pevnost na domovském území: +1 tah, dokud ji hráč drží (opevnění na Pevnost platí hned, pobourání nebo dobytí ji hned bere)
    fortress := case when uid is not null and exists (select 1 from public.conquest_territories t where t.game_id = gid and t.owner = uid and t.home and t.level = 3)
        then 1 else 0 end;
    if to_regclass('public.conquest_siege_players') is not null then
        select count(*) into reserved from public.conquest_sieges s join public.conquest_siege_players sp on sp.siege_id = s.id
         where s.game_id = gid and s.status = 'open' and sp.user_id = uid and sp.period = p;
    end if;
    used := used + reserved;
    total := greatest(0, g.actions + regions + treasures + loot + fortress + extra - penalty);
    return jsonb_build_object('period', p, 'base', g.actions, 'regions', regions, 'treasures', treasures, 'loot', loot, 'fortress', fortress, 'penalty', penalty,
        'extra', extra, 'used', used, 'reserved', reserved, 'total', total, 'left', greatest(0, total - used),
        'period_ends_at', public.conquest_period_end(g, p));
end;
$$;

-- Souhrn hry: nastavení, hráči (veřejné údaje profilu, barva hry flag_color, znak, výplň území pattern z bloku 38, sada hradů castle z bloku 40,
-- připravenost, body, místo);
-- kód soukromé hry jen hráčům;
-- invited = čekající pozvaní přátelé (jen hráčům, conquest_invited_json). Délka hry: minutes u každé hry (blok 26), hours jen u her
-- na hodiny a dny (u rychlé hry na minuty null). Bot (blok 42) má u sebe bot = obtížnost ('easy', 'medium', 'hard'), člověk null;
-- xp_share = kolik procent XP hra dává (conquest_xp_share: s boty podle jejich průměru). Od bloku 109 reward_rule (conquest_reward_rule: dá hra
-- odměnu, nebo se hraje ve dvou), rewards_left (kolik odměn hráči dnes zbývá, jen v jeho hrách), can_quit (vyřazený smí hru opustit)
-- a u hráčů quit (hru opustil) a can_kick (správce ho smí z lobby odebrat).
-- XP za hru s boty (blok 42, od bloku 109 podle průměru botů): Super Mudrlant 100 %, Mudrlant 50 %, Mudrlátko 20 %, průměr na celá procenta
-- (jeden Super Mudrlant a dvě Mudrlátka tedy 47 %); bez botů 100 %.
create or replace function public.conquest_xp_share(gid uuid) returns integer
language sql stable set search_path = public as $$
    select coalesce(round(avg(case c.bot_level when 'hard' then 100 when 'medium' then 50 else 20 end)), 100)::integer
      from public.conquest_players c where c.game_id = gid and c.bot_level is not null
$$;

-- Jak dlouho hra opravdu trvala (nebo má trvat): od začátku do konce, zkrácená o přeskočené zbytky kol a předčasný konec (blok 109)
create or replace function public.conquest_real_length(g public.conquest_games) returns interval
language sql immutable set search_path = public as $$
    select coalesce(g.ends_at - g.started_at, make_interval(mins => public.conquest_minutes(g)))
$$;

-- Kolik hráčů se počítá do odměny (blok 109): kolik jich hru začalo, i když si někdo mezitím smazal účet (starší hry: kolik jich tam je);
-- v lobby kolik jich tam právě čeká, dokud je tam jeden, tak kolik se jich do hry vejde
create or replace function public.conquest_reward_players(g public.conquest_games) returns integer
language sql stable set search_path = public as $$
    select case when g.status <> 'lobby' then coalesce(g.players_start, x.n) when x.n < 2 then g.max_players else x.n end::integer
      from (select count(*) as n from public.conquest_players c where c.game_id = g.id) x
$$;

-- Dá hra odměnu? 'ok' = aspoň tři hráči (i boti), nebo hra ve dvou, která opravdu trvala aspoň 20 minut; 'aspon20' = hrají dva a rozhodne
-- skutečná délka; 'kratka' = hrají dva a 20 minut už to nebude (blok 109)
create or replace function public.conquest_reward_rule(g public.conquest_games) returns text
language sql stable set search_path = public as $$
    select case when public.conquest_reward_players(g) >= 3 then 'ok'
        when public.conquest_real_length(g) < interval '20 minutes' then 'kratka'
        when g.status = 'finished' or (g.status = 'running' and public.conquest_now() - g.started_at >= interval '20 minutes') then 'ok'
        else 'aspon20' end
$$;

-- Kolik odměn hráči dnes (pražský den) ještě zbývá: nejvýš tři hry denně, počítá se den, kdy hra skončila. Hra, která opravdu trvala
-- aspoň 12 hodin, se do tří nepočítá a odměnu dostane vždy (blok 109)
create or replace function public.conquest_reward_day(uid uuid, d date) returns integer
language sql stable set search_path = public as $$
    select count(*)::integer from public.conquest_players c join public.conquest_games g on g.id = c.game_id
     where c.user_id = uid and c.reward = '' and g.status = 'finished' and (g.ends_at at time zone 'Europe/Prague')::date = d
       and public.conquest_real_length(g) < interval '12 hours'
$$;

create or replace function public.conquest_rewards_left(uid uuid) returns integer
language sql stable set search_path = public as $$
    select greatest(0, 3 - public.conquest_reward_day(uid, (public.conquest_now() at time zone 'Europe/Prague')::date))
$$;

-- Smí hráč hru opustit (blok 109)? Jen vyřazený v běžící hře: nemá žádné území a nebojuje v otevřené bitvě (výhrou by se vrátil)
create or replace function public.conquest_can_quit(g public.conquest_games, uid uuid) returns boolean
language plpgsql stable set search_path = public as $$
begin
    if uid is null or g.status <> 'running' or not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid and c.quit_at is null)
        or exists (select 1 from public.conquest_territories t where t.game_id = g.id and t.owner = uid) then return false; end if;
    return not exists (select 1 from public.conquest_sieges s join public.conquest_siege_players p on p.siege_id = s.id
        where s.game_id = g.id and s.status = 'open' and p.user_id = uid);
end;
$$;

create or replace function public.conquest_summary(g public.conquest_games, uid uuid) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('id', g.id, 'map', g.map, 'max_players', g.max_players, 'hours', g.duration_hours, 'minutes', public.conquest_minutes(g), 'period', g.period, 'actions', g.actions,
        'visibility', g.visibility, 'preset', g.preset, 'status', g.status, 'created_at', g.created_at, 'started_at', g.started_at, 'ends_at', g.ends_at,
        'mine', exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid), 'creator', g.creator is not null and g.creator = uid,
        'code', case when g.visibility = 'public' or exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid) then g.code end,
        'players', coalesce((select jsonb_agg(public.group_player_json(p) || jsonb_build_object('seat', c.seat, 'flag_color', c.color, 'emblem', c.emblem, 'pattern', c.pattern, 'castle', c.castle,
                'ready', c.ready, 'score', c.score, 'score_at', c.score_at, 'place', c.place, 'me', c.user_id = uid, 'bot', c.bot_level, 'quit', c.quit_at is not null,
                'can_kick', g.status = 'lobby' and a.adm is not distinct from uid and c.user_id is distinct from uid and c.bot_level is null and not c.ready,
                'admin', g.status = 'lobby' and c.user_id is not distinct from a.adm) order by c.seat)
            from public.conquest_players c join public.profiles p on p.id = c.user_id where c.game_id = g.id), '[]'::jsonb),
        'invited', public.conquest_invited_json(g, uid), 'xp_share', public.conquest_xp_share(g.id), 'reward_rule', public.conquest_reward_rule(g),
        'rewards_left', case when exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid) then public.conquest_rewards_left(uid) end,
        'can_quit', public.conquest_can_quit(g, uid),
        'admin', g.status = 'lobby' and uid is not null and a.adm is not distinct from uid)
      from (select public.conquest_lobby_admin(g.id) as adm) a
$$;

-- Zámek hráče (blok 109): limity hráče (šest her, pozvánky, odměny za den) se počítají pod ním, ať je dvě zařízení neobejdou. Bere se vždycky
-- jako první, před zámkem hry (hry podle id, zámek Rychlých her jako poslední); stejné pořadí všude = žádné uváznutí.
create or replace function public.conquest_player_lock(uid uuid) returns void
language sql set search_path = public as $$ select pg_advisory_xact_lock(hashtext('conquest:' || uid::text)) $$;

-- Proč hráč nesmí do lobby hry g (česky), nebo null, když smí (blok 109): zakladatel ho blokuje (nebo on jeho), ve veřejné hře (i Rychlé) čeká
-- blokovaný hráč, nebo ho z ní správce odebral a nikdo ho pak znovu nepozval
create or replace function public.conquest_entry_block(g public.conquest_games, uid uuid) returns text
language plpgsql stable set search_path = public as $$
begin
    if exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid) then return null; end if;
    if (g.creator is not null and public.is_blocked(g.creator, uid)) or (g.visibility = 'public' and exists (select 1 from public.conquest_players c
            where c.game_id = g.id and c.bot_level is null and public.is_blocked(c.user_id, uid))) then return 'Do téhle hry se přidat nemůžeš.'; end if;
    if exists (select 1 from public.conquest_kicks k where k.game_id = g.id and k.user_id = uid and not exists (select 1 from public.conquest_invites i
            where i.game_id = g.id and i.user_id = uid and i.declined_at is null)) then
        return 'Z téhle hry tě odebral správce lobby. Vrátit se můžeš jen na pozvání.';
    end if;
    return null;
end;
$$;

-- Je lobby ještě živé? Zmizí 7 dní po založení nebo po posledním přidání člověka (blok 109: Rychlá hra otevřená týden by jinak zmizela
-- i tomu, kdo se do ní před hodinou přidal)
create or replace function public.conquest_lobby_fresh(g public.conquest_games) returns boolean
language sql stable set search_path = public as $$
    select greatest(g.created_at, (select max(c.joined_at) from public.conquest_players c where c.game_id = g.id and c.bot_level is null))
        >= public.conquest_now() - interval '7 days'
$$;

-- Otevřená Rychlá hra pro každou předvolbu (bez zakladatele); souběžné volání hlídá zámek. S hráčem uid (conquest_lobby) taková, do které smí:
-- když v jediné otevřené čeká blokovaný hráč nebo ho z ní správce odebral, založí se vedle další (blok 109). Zámek se bere, jen když něco chybí.
drop function if exists public.conquest_ensure_lobbies();

create or replace function public.conquest_ensure_lobbies(uid uuid default null) returns void
language plpgsql set search_path = public as $$
declare p record; attempt integer;
begin
    for attempt in 1 .. 2 loop
        for p in select x.* from public.conquest_presets() x join public.conquest_maps m on m.id = x.map
                  where not exists (select 1 from public.conquest_games g where g.preset = x.preset and g.status = 'lobby'
                        and (uid is null or public.conquest_entry_block(g, uid) is null)) loop
            -- Napřed zámek, pak znovu podívat (mezitím ji mohl založit někdo jiný), teprve ve druhém kole zakládat
            if attempt = 1 then perform pg_advisory_xact_lock(hashtext('conquest:lobbies')); exit; end if;
            insert into public.conquest_games (creator, map, max_players, duration_hours, duration_minutes, period, actions, visibility, code, preset, created_at)
            values (null, p.map, p.max_players, p.hours, p.minutes, p.period, p.actions, 'public', public.conquest_new_code(), p.preset, public.conquest_now());
        end loop;
        exit when not found;
    end loop;
end;
$$;

-- Hry, ve kterých hráč je (rozehrané a otevřené, bez těch, které jako vyřazený opustil, blok 109), proti limitu 6; zámek hráče drží volající
create or replace function public.conquest_active_count(uid uuid) returns integer
language sql stable set search_path = public as $$
    select count(*)::integer from public.conquest_players c join public.conquest_games g on g.id = c.game_id
     where c.user_id = uid and c.quit_at is null and g.status in ('lobby', 'running')
$$;

-- Lobby: otevřené veřejné hry (Rychlé hry napřed; jen ty, do kterých hráč smí, conquest_entry_block) a moje hry (otevřené, rozehrané s mými
-- tahy a majiteli území bez těch, které hráč opustil, dohrané do 7 dnů). Od bloku 109: unclaimed = id dohraných her, za které hráči patří
-- odměna a aplikace ji ještě nepotvrdila (nejstarší první, nejvýš 20, do 60 dnů po konci), rewards_left = kolik odměn dnes zbývá,
-- kicked = [{ id, map, at }] her, ze kterých hráče za posledních 24 hodin odebral správce a zpátky v nich není.
-- Pořadí zámků: hráč, jeho hry podle id, Rychlé hry (viz conquest_player_lock).
create or replace function public.conquest_lobby() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); gid uuid;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform public.conquest_player_lock(uid);
    -- Uklízí se jen to, co zrovna nikdo nedrží (jinak příště)
    delete from public.conquest_games where id in (select g.id from public.conquest_games g where g.status = 'lobby'
        and g.created_at < public.conquest_now() - interval '7 days' and not public.conquest_lobby_fresh(g) order by g.id for update skip locked);
    for gid in select g.id from public.conquest_games g join public.conquest_players c on c.game_id = g.id and c.user_id = uid where g.status = 'running' order by g.id loop
        perform public.conquest_housekeep(gid);
    end loop;
    perform public.conquest_rewards_settle(uid);
    perform public.conquest_ensure_lobbies(uid);
    -- Startovní Ankh vzkříšení (blok 39): jednou pro každého hráče
    if to_regprocedure('public.conquest_revive_starter(uuid)') is not null then perform public.conquest_revive_starter(uid); end if;
    return jsonb_build_object(
        -- Zásoba pomůcek (Tah navíc, 50/50; blok 30; Ankh vzkříšení, blok 39), dokud blok 30 neproběhl null
        'items', case when to_regprocedure('public.player_items_json(uuid)') is not null then public.player_items_json(uid) end,
        -- Výplně území a vzácné znaky (blok 38: co hráč má, nově odemčené, postup), dokud blok 38 neproběhl null
        'looks', case when to_regprocedure('public.conquest_looks_json(uuid)') is not null then public.conquest_looks_json(uid) end,
        'rewards_left', public.conquest_rewards_left(uid),
        'unclaimed', coalesce((select jsonb_agg(x.id order by x.ends_at, x.id) from (select g.id, g.ends_at from public.conquest_players c
                join public.conquest_games g on g.id = c.game_id and g.status = 'finished'
            where c.user_id = uid and c.reward = '' and c.acked_at is null and g.ends_at > public.conquest_now() - interval '60 days'
            order by g.ends_at, g.id limit 20) x), '[]'::jsonb),
        'kicked', coalesce((select jsonb_agg(jsonb_build_object('id', k.game_id, 'map', g.map, 'at', k.at) order by k.at desc, k.game_id)
            from public.conquest_kicks k join public.conquest_games g on g.id = k.game_id
            where k.user_id = uid and k.at > public.conquest_now() - interval '24 hours'
                and not exists (select 1 from public.conquest_players c where c.game_id = k.game_id and c.user_id = uid)), '[]'::jsonb),
        'open', coalesce((select jsonb_agg(public.conquest_summary(x, uid) order by x.preset is null, (select count(*) from public.conquest_players c where c.game_id = x.id) desc, x.created_at desc)
            from public.conquest_games x where x.id in (select y.id from public.conquest_games y where y.status = 'lobby' and y.visibility = 'public'
                and public.conquest_entry_block(y, uid) is null order by y.preset is null, y.created_at desc limit 40)), '[]'::jsonb),
        'mine', coalesce((select jsonb_agg(public.conquest_summary(g, uid) || jsonb_build_object('budget', public.conquest_budget(g.id, uid), 'claimed', c.claimed,
                'owners', case when g.status <> 'lobby' then (select jsonb_object_agg(t.territory, o.seat) from public.conquest_territories t join public.conquest_players o on o.game_id = t.game_id and o.user_id = t.owner where t.game_id = g.id) end,
                -- Pomník vítěze v náhledu dohrané hry (blok 41): domovské území hráče na 1. místě, pokud ho drží
                'monument', case when g.status = 'finished' then (select t.territory from public.conquest_territories t join public.conquest_players w on w.game_id = t.game_id and w.user_id = t.owner and w.place = 1
                    where t.game_id = g.id and t.home order by t.territory limit 1) end)
            order by case g.status when 'running' then 0 when 'lobby' then 1 else 2 end, g.ends_at, g.created_at desc)
            from public.conquest_games g join public.conquest_players c on c.game_id = g.id and c.user_id = uid
            where g.status = 'lobby' or (g.status = 'running' and c.quit_at is null)
                or (g.status = 'finished' and g.ends_at > public.conquest_now() - interval '7 days')), '[]'::jsonb));
end;
$$;

create or replace function public.conquest_create(map_id text, players integer, hours integer, per text, actions_per integer, vis text, colour text, emblem_id text,
    minutes integer default null, pattern_id text default null, castle_id text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.conquest_maps; g public.conquest_games; fast boolean := per in ('min10', 'min5');
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into m from public.conquest_maps where id = map_id;
    if m.id is null then raise exception 'Tahle mapa neexistuje.' using errcode = '22023'; end if;
    if players is null or players < 2 or players > m.max_players then raise exception 'Na mapě % může hrát 2 až % hráčů.', m.title, m.max_players using errcode = '22023'; end if;
    if per is null or per not in ('day', 'hour', 'min10', 'min5') then raise exception 'Kolo trvá den, hodinu, 10 minut, nebo 5 minut.' using errcode = '22023'; end if;
    if fast then
        if minutes is null or not (minutes = any (array[20, 30, 45, 60, 90, 120])) then raise exception 'Vyber délku hry z nabídky.' using errcode = '22023'; end if;
        if make_interval(mins => minutes) < 3 * public.conquest_period_length(per) then
            raise exception 'Hra musí mít aspoň 3 kola. Zvol delší hru, nebo kratší kolo.' using errcode = '22023';
        end if;
    elsif hours is null or not (hours = any (array[6, 12, 24, 48, 72, 120, 168])) then raise exception 'Vyber délku hry z nabídky.' using errcode = '22023';
    end if;
    if actions_per is null or actions_per < 1 or actions_per > 10 then raise exception 'Tahů za období může být 1 až 10.' using errcode = '22023'; end if;
    if vis is null or vis not in ('public', 'private') then raise exception 'Hra je veřejná, nebo soukromá.' using errcode = '22023'; end if;
    perform public.conquest_check_look(colour, emblem_id);
    perform public.conquest_player_lock(uid);
    if (select count(*) from public.conquest_games x where x.creator = uid and x.status = 'lobby' and exists (select 1 from public.conquest_players c where c.game_id = x.id and c.user_id = uid)) >= 2 then
        raise exception 'Otevřené můžeš mít nejvýš 2 vlastní hry. Počkej, až některá začne, nebo z ní odejdi.' using errcode = 'P0001';
    end if;
    if public.conquest_active_count(uid) >= 6 then raise exception 'Hrát můžeš nejvýš 6 her najednou. Nejdřív nějakou dohraj, nebo z lobby odejdi.' using errcode = 'P0001'; end if;
    insert into public.conquest_games (creator, map, max_players, duration_hours, duration_minutes, period, actions, visibility, code, created_at)
    values (uid, m.id, players, case when fast then null else hours end, case when fast then minutes end, per, actions_per, vis, public.conquest_new_code(), public.conquest_now())
    returning * into g;
    perform public.conquest_add_player(g, uid, colour, emblem_id, pattern_id, castle_id);
    select * into g from public.conquest_games where id = g.id;
    return public.conquest_summary(g, uid);
end;
$$;

create or replace function public.conquest_join(game uuid, join_code text, colour text, emblem_id text, pattern_id text default null, castle_id text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; c text := upper(regexp_replace(coalesce(join_code, ''), '[\s-]', '', 'g')); invites boolean := to_regclass('public.conquest_invites') is not null;
    invited boolean := false; block text;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform public.conquest_player_lock(uid);
    if c <> '' then select * into g from public.conquest_games where code = c for update;
    elsif game is not null then select * into g from public.conquest_games where id = game for update; end if;
    if g.id is not null and invites then
        invited := exists (select 1 from public.conquest_invites i where i.game_id = g.id and i.user_id = uid and i.declined_at is null);
    end if;
    if g.id is null or (c = '' and g.visibility = 'private' and not invited and not exists (select 1 from public.conquest_players p where p.game_id = g.id and p.user_id = uid)) then
        raise exception 'Hra s tímhle kódem není. Zkontroluj ho.' using errcode = '22023';
    end if;
    if exists (select 1 from public.conquest_players p where p.game_id = g.id and p.user_id = uid) then return public.conquest_summary(g, uid); end if;
    if g.status <> 'lobby' then raise exception 'Tahle hra už začala. Vyber jinou, nebo založ vlastní.' using errcode = 'P0001'; end if;
    block := public.conquest_entry_block(g, uid);
    if block is not null then raise exception '%', block using errcode = 'P0001'; end if;
    perform public.conquest_add_player(g, uid, colour, emblem_id, pattern_id, castle_id);
    if invites then delete from public.conquest_invites where game_id = g.id and user_id = uid; end if;
    delete from public.conquest_kicks where game_id = g.id and user_id = uid;
    select * into g from public.conquest_games where id = g.id;
    return public.conquest_summary(g, uid);
end;
$$;

-- Odchod z lobby (rozehranou hru smí opustit jen vyřazený, conquest_quit); prázdná vlastní hra zmizí (i když v ní zůstali jen boti, blok 42),
-- Rychlá hra zůstane otevřená (boti z ní odejdou s posledním člověkem). Když všichni zbylí chtějí hrát, hra hned začne (blok 109)
create or replace function public.conquest_leave(game uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.conquest_games where id = game for update;
    if g.id is null or not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid) then raise exception 'Tuhle hru nehraješ.' using errcode = '42501'; end if;
    if g.status <> 'lobby' then raise exception 'Rozehranou hru opustit nejde.' using errcode = 'P0001'; end if;
    delete from public.conquest_players where game_id = game and user_id = uid;
    if not exists (select 1 from public.conquest_players where game_id = game and bot_level is null) then
        -- Rychlá hra zůstane otevřená bez botů (přidal je správce, který odešel)
        if g.preset is null then delete from public.conquest_games where id = game; else delete from public.conquest_players where game_id = game; end if;
    else
        perform public.conquest_bot_lobby_start(game);
    end if;
end;
$$;

-- Opustit rozehranou hru (blok 109): jen vyřazený hráč (conquest_can_quit: bez území a ne uprostřed bitvy), i když má Ankh vzkříšení (návratu se tím
-- vzdá). Místo ze šesti se mu hned uvolní, hra se mu mezi rozehranými přestane ukazovat a běží dál bez něj. O odměnu, na kterou má nárok,
-- nepřijde: po konci hry ji dostane jako ostatní (unclaimed v conquest_lobby). Opakované volání nic nezmění.
create or replace function public.conquest_quit(game uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.conquest_games where id = game for update;
    if g.id is null or not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid) then raise exception 'Tuhle hru nehraješ.' using errcode = '42501'; end if;
    if g.status = 'lobby' then raise exception 'Hra ještě nezačala. Z lobby odejdeš tlačítkem Odejít.' using errcode = 'P0001'; end if;
    perform public.conquest_housekeep(game);
    select * into g from public.conquest_games where id = game;
    if g.status = 'running' and exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid and p.quit_at is null) then
        if not public.conquest_can_quit(g, uid) then
            raise exception '%', case when exists (select 1 from public.conquest_territories t where t.game_id = game and t.owner = uid)
                then 'Hru jde opustit, jen když ti na mapě nezbylo žádné území.' else 'Ještě bojuješ v bitvě. Opustit hru půjde, až skončí.' end using errcode = 'P0001';
        end if;
        update public.conquest_players set quit_at = public.conquest_now() where game_id = game and user_id = uid;
        delete from public.conquest_round_marks where game_id = game and user_id = uid;
        update public.conquest_games set round_rev = round_rev + 1 where id = game;
        -- Poslední kolo už na jeho návrat čekat nemusí (conquest_revive_wait)
        perform public.conquest_housekeep(game);
        select * into g from public.conquest_games where id = game;
    end if;
    return public.conquest_summary(g, uid);
end;
$$;

-- Odebrat hráče z lobby (blok 109): jen správce lobby (conquest_lobby_admin) a jen člověka, který ještě neklikl na Chci hrát (boty odebírá
-- conquest_remove_bot). Odebraný se do téhle hry vrátí jen na pozvání (conquest_kicks, conquest_entry_block) a v lobby dostane zprávu (kicked).
-- Když všichni zbylí chtějí hrát, hra hned začne. Vrací souhrn hry. Opakované volání nic nezmění.
create or replace function public.conquest_kick(game uuid, player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; who public.conquest_players;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.conquest_games where id = game for update;
    if g.id is null or not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid) then raise exception 'Tuhle hru nehraješ.' using errcode = '42501'; end if;
    if g.status <> 'lobby' then raise exception 'Odebrat hráče jde jen ve hře, která ještě nezačala.' using errcode = 'P0001'; end if;
    if public.conquest_lobby_admin(game) is distinct from uid then
        raise exception 'Hráče může odebrat jen správce lobby: kdo hru založil, v Rychlé hře kdo je v lobby nejdéle.' using errcode = '42501';
    end if;
    select * into who from public.conquest_players p where p.game_id = game and p.user_id = player;
    if who.user_id is null then return public.conquest_summary(g, uid); end if;
    if player = uid then raise exception 'Sebe odebrat nejde. Z lobby odejdeš tlačítkem Odejít.' using errcode = '22023'; end if;
    if who.bot_level is not null then raise exception 'Bota odebereš v okně Boti.' using errcode = '22023'; end if;
    if who.ready then raise exception 'Kdo klikl na Chci hrát, toho odebrat nejde.' using errcode = 'P0001'; end if;
    delete from public.conquest_players where game_id = game and user_id = player;
    delete from public.conquest_invites where game_id = game and user_id = player;
    insert into public.conquest_kicks (game_id, user_id, at) values (game, player, public.conquest_now())
    on conflict (game_id, user_id) do update set at = excluded.at;
    perform public.conquest_bot_lobby_start(game);
    select * into g from public.conquest_games where id = game;
    return public.conquest_summary(g, uid);
end;
$$;

-- Tah hráče: stavba na vlastním území (udělá ji conquest_move_by); vrací stav hry a výsledek tahu (move). Útok jde od bloku 109 jen přes bitvu
-- (conquest_siege_begin): dřívější útok jedním voláním obcházel sousedy i strážní věž a aplikace ho od schématu 25 nepotřebuje.
create or replace function public.conquest_move(game uuid, target text, move_kind text, is_correct boolean, source text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); mv public.conquest_moves;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if move_kind = 'attack' then raise exception 'Útok začíná bitvou. Obnov aplikaci a zkus to znovu.' using errcode = 'P0001'; end if;
    mv := public.conquest_move_by(uid, game, target, move_kind, is_correct, source);
    return public.conquest_state(game) || jsonb_build_object('move', public.conquest_move_json(mv));
end;
$$;

-- Odměny za dohrané hry (blok 109). Rozhodnutí o odměně padne jednou (conquest_players.reward) a už se nemění: '' = odměna je, jinak proč ne:
--  'kratka' = hra ve dvou (i s botem) opravdu trvala méně než 20 minut (conquest_reward_rule),
--  'nic'    = hráč ve hře nedobyl ani jedno území,
--  'malo'   = méně než 3 vlastní tahy, nebo na konci 0 bodů,
--  'limit'  = čtvrtá a další hra s odměnou v tom pražském dni; počítá se den a pořadí konce hry (ne vyzvednutí) a hra, která opravdu trvala
--             aspoň 12 hodin, odměnu dostane vždy a do tří se nepočítá.
-- Odměna = XP za místo (150, 100, 50, poslední místo nic, krát conquest_xp_share), odznak za 1. místo, pomůcka Ankh vzkříšení (klíč revive:<hra>)
-- a za 1. místo pomůcka 50/50 (klíč conquest:<hra>, do bloku 109 ji vítěz dostal i za hru, která jinak odměnu nedala). Pomůcky připíše server tady.
-- Volá se pod zámkem hráče (conquest_player_lock) z conquest_lobby a conquest_claim; rozhoduje hry hráče od nejdřív skončené.
create or replace function public.conquest_rewards_settle(uid uuid) returns void
language plpgsql set search_path = public as $$
declare gid uuid; g public.conquest_games; me public.conquest_players; verdict text;
begin
    if uid is null or public.dev_is_bot(uid) then return; end if;
    for gid in select x.id from public.conquest_players c join public.conquest_games x on x.id = c.game_id and x.status = 'finished'
                where c.user_id = uid and c.reward is null order by x.ends_at, x.id loop
        select * into g from public.conquest_games where id = gid;
        select * into me from public.conquest_players where game_id = gid and user_id = uid for update;
        verdict := case
            when public.conquest_reward_rule(g) <> 'ok' then 'kratka'
            when not exists (select 1 from public.conquest_moves m where m.game_id = gid and m.user_id = uid and m.kind = 'attack' and m.result = 'capture') then 'nic'
            when me.score <= 0 or (select count(*) from public.conquest_moves m where m.game_id = gid and m.user_id = uid and m.kind in ('attack', 'fortify', 'defend')) < 3 then 'malo'
            when public.conquest_real_length(g) < interval '12 hours'
                and public.conquest_reward_day(uid, (g.ends_at at time zone 'Europe/Prague')::date) >= 3 then 'limit'
            else '' end;
        update public.conquest_players set reward = verdict where game_id = gid and user_id = uid;
        if verdict = '' then
            perform public.player_item_grant(uid, 'revive', 'revive:' || gid, false);
            if me.place = 1 then perform public.player_item_grant(uid, 'fifty', 'conquest:' || gid, false); end if;
        end if;
    end loop;
end;
$$;

-- Pomůcka, kterou hráč za hru dostal (kind, granted = přibyla, full = zásoba už byla plná, count = zásoba teď, max), nebo null
create or replace function public.conquest_reward_item(uid uuid, grant_key text) returns jsonb
language plpgsql stable set search_path = public as $$
begin
    return (select jsonb_build_object('kind', x.kind, 'granted', x.granted, 'full', not x.granted,
            'count', coalesce((select i.count from public.player_items i where i.user_id = uid and i.kind = x.kind), 0), 'max', public.player_item_cap(x.kind))
        from public.player_item_grants x where x.user_id = uid and x.key = grant_key);
end;
$$;

-- Výsledek po konci: place, players (kolik jich hru začalo), score, moves, reward (true/false) a reason (viz conquest_rewards_settle), xp = konečné XP
-- po podílu botů (xp_share), items = pole získaných pomůcek (conquest_reward_item), rewards_left = kolik odměn dnes ještě zbývá a looks
-- (vzory a znaky z bloku 38, i nově odemčené touto hrou).
-- confirm = true (aplikace od schématu 109): odměna se vrací při každém volání stejně s pevným klíčem key ('dobyvani|<id hry>') a claimed_now true,
-- dokud ji aplikace nepotvrdí (conquest_claim_ack); klíč hlídá, aby ji dvě zařízení nepřipsala dvakrát. Po potvrzení je key null a claimed_now false.
-- Bez confirm (starší aplikace): claimed_now je true jen při prvním volání a hra se tím hned potvrdí; eligible = reward, item (50/50) a revive_item
-- (Ankh) jen s claimed_now.
drop function if exists public.conquest_claim(uuid);

create or replace function public.conquest_claim(game uuid, confirm boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; me public.conquest_players; total integer; moves integer; paid boolean; fresh boolean; share integer; gid uuid;
    fifty jsonb; revive jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform public.conquest_player_lock(uid);
    -- Hry, kterým vypršel čas, napřed skončí všechny (pořadí odměn za den je podle konce hry)
    for gid in select x.id from public.conquest_games x join public.conquest_players c on c.game_id = x.id and c.user_id = uid
                where x.status = 'running' and x.ends_at <= public.conquest_now() order by x.id loop
        perform public.conquest_finish(gid);
    end loop;
    select * into g from public.conquest_games where id = game;
    if g.id is null or not exists (select 1 from public.conquest_players c where c.game_id = game and c.user_id = uid) then
        raise exception 'Tahle hra neexistuje, nebo ji nehraješ.' using errcode = '42501';
    end if;
    if g.status <> 'finished' then raise exception 'Hra ještě neskončila.' using errcode = 'P0001'; end if;
    perform public.conquest_rewards_settle(uid);
    select * into me from public.conquest_players where game_id = game and user_id = uid for update;
    total := public.conquest_reward_players(g);
    share := public.conquest_xp_share(game);
    select count(*) into moves from public.conquest_moves where game_id = game and user_id = uid and kind in ('attack', 'fortify', 'defend');
    paid := coalesce(me.reward, 'malo') = '';
    fresh := case when coalesce(confirm, false) then me.acked_at is null else not me.claimed end;
    if fresh then
        update public.conquest_players set claimed = true, acked_at = case when coalesce(confirm, false) then acked_at else public.conquest_now() end
         where game_id = game and user_id = uid;
    end if;
    if paid then
        fifty := public.conquest_reward_item(uid, 'conquest:' || game);
        revive := public.conquest_reward_item(uid, 'revive:' || game);
    end if;
    return jsonb_build_object('place', me.place, 'players', total, 'score', me.score, 'moves', moves, 'eligible', paid, 'claimed_now', fresh, 'xp_share', share,
            'key', case when fresh and coalesce(confirm, false) then 'dobyvani|' || game end, 'reward', paid, 'reason', coalesce(me.reward, 'malo'),
            'xp', case when paid and me.place <= 3 and (me.place = 1 or me.place < total) then round((array[150, 100, 50])[me.place] * share / 100.0)::integer else 0 end,
            'items', case when fifty is null then '[]'::jsonb else jsonb_build_array(fifty) end || case when revive is null then '[]'::jsonb else jsonb_build_array(revive) end,
            'rewards_left', public.conquest_rewards_left(uid))
        || case when fresh and fifty is not null then jsonb_build_object('item', fifty) else '{}'::jsonb end
        || case when fresh and revive is not null then jsonb_build_object('revive_item', revive) else '{}'::jsonb end
        || case when to_regprocedure('public.conquest_looks_json(uuid)') is not null then jsonb_build_object('looks', public.conquest_looks_json(uid)) else '{}'::jsonb end;
end;
$$;

-- Aplikace odměnu uložila (blok 109): conquest_claim ji už nenabízí a hra zmizí z unclaimed. Opakované volání nic nezmění; nepřevzatou hru nepotvrdí.
create or replace function public.conquest_claim_ack(game uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if not exists (select 1 from public.conquest_players c where c.game_id = game and c.user_id = uid) then
        raise exception 'Tahle hra neexistuje, nebo ji nehraješ.' using errcode = '42501';
    end if;
    update public.conquest_players set acked_at = public.conquest_now() where game_id = game and user_id = uid and claimed and reward is not null and acked_at is null;
end;
$$;

-- Oprávnění: hráč volá jen funkce hry (anon nic); pomocné funkce zvenčí nikdo, conquest_is_player a conquest_is_open jen kvůli pravidlům řádků
revoke all on function public.conquest_now(), public.conquest_colors(), public.conquest_emblems(), public.conquest_presets(), public.conquest_check_look(text, text),
    public.conquest_new_code(), public.conquest_period_length(text), public.conquest_period(public.conquest_games), public.conquest_regions_owned(uuid, text, uuid),
    public.conquest_minutes(public.conquest_games), public.conquest_period_start(public.conquest_games, integer), public.conquest_period_end(public.conquest_games, integer),
    public.conquest_rescore(uuid, uuid), public.conquest_far_territory(uuid, text), public.conquest_start(uuid), public.conquest_finish(uuid), public.conquest_respawn(uuid),
    public.conquest_housekeep(uuid), public.conquest_budget(uuid, uuid), public.conquest_invited_json(public.conquest_games, uuid), public.conquest_summary(public.conquest_games, uuid), public.conquest_ensure_lobbies(uuid),
    public.conquest_active_count(uuid), public.conquest_add_player(public.conquest_games, uuid, text, text, text, text), public.conquest_move_json(public.conquest_moves),
    public.conquest_besieged(uuid), public.conquest_attack_check(public.conquest_games, uuid, text, text), public.conquest_attack_apply(uuid, uuid, text, text, integer, boolean),
    public.conquest_xp_share(uuid), public.conquest_lobby_admin(uuid), public.conquest_battles_won(uuid, uuid), public.conquest_real_length(public.conquest_games),
    public.conquest_reward_players(public.conquest_games), public.conquest_reward_rule(public.conquest_games), public.conquest_reward_day(uuid, date),
    public.conquest_rewards_left(uuid), public.conquest_rewards_settle(uuid), public.conquest_reward_item(uuid, text), public.conquest_can_quit(public.conquest_games, uuid),
    public.conquest_homes(public.conquest_games, integer), public.conquest_home_sets(text, integer), public.conquest_player_lock(uuid), public.conquest_entry_block(public.conquest_games, uuid), public.conquest_lobby_fresh(public.conquest_games)
    from public, anon, authenticated;

revoke all on function public.conquest_is_player(uuid), public.conquest_is_open(uuid), public.conquest_lobby(), public.conquest_create(text, integer, integer, text, integer, text, text, text, integer, text, text),
    public.conquest_join(uuid, text, text, text, text, text), public.conquest_set_look(uuid, text, text, text, text), public.conquest_ready(uuid, boolean), public.conquest_leave(uuid),
    public.conquest_state(uuid), public.conquest_move(uuid, text, text, boolean, text), public.conquest_claim(uuid, boolean),
    public.conquest_claim_ack(uuid), public.conquest_quit(uuid), public.conquest_kick(uuid, uuid) from public, anon;

grant execute on function public.conquest_is_player(uuid), public.conquest_is_open(uuid), public.conquest_lobby(), public.conquest_create(text, integer, integer, text, integer, text, text, text, integer, text, text),
    public.conquest_join(uuid, text, text, text, text, text), public.conquest_set_look(uuid, text, text, text, text), public.conquest_ready(uuid, boolean), public.conquest_leave(uuid),
    public.conquest_state(uuid), public.conquest_move(uuid, text, text, boolean, text), public.conquest_claim(uuid, boolean),
    public.conquest_claim_ack(uuid), public.conquest_quit(uuid), public.conquest_kick(uuid, uuid) to authenticated;

-- Upozornění na útoky soupeřů (řádky ve tvaru položek push_pending); volá ho jen push_pending
create or replace function public.conquest_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    with sent as (
        select s.user_id, split_part(s.dedupe_key, ':', 2) as game, max(split_part(s.dedupe_key, ':', 4)::bigint) as last_id
        from public.push_sent s
        where s.kind = 'conquest' and s.dedupe_key ~ '^cq:[0-9a-f-]{36}:[0-9a-f-]{36}:[0-9]{1,18}$'
        group by s.user_id, split_part(s.dedupe_key, ':', 2)
    ), hits as (
        select m.id, m.game_id, m.victim, m.user_id as attacker, m.territory, m.level, m.at, g.map, g.code,
            case when g.period in ('min10', 'min5') then 'V dalším kole' else 'V dalším období' end as next_round,
            case when m.result = 'capture' and m.home then 4 when m.result = 'capture' then 3 when m.result = 'breach' then 2 else 1 end as severity
        from public.conquest_moves m
        join public.conquest_games g on g.id = m.game_id and g.status = 'running'
        join public.profiles me on me.id = m.victim and me.push_conquest
        left join sent s on s.user_id = m.victim and s.game = m.game_id::text
        where m.kind = 'attack' and m.victim is not null and m.at > now() - interval '12 hours'
            and m.at > now() - case g.period when 'hour' then interval '2 hours' when 'min10' then interval '30 minutes' when 'min5' then interval '30 minutes'
                else interval '12 hours' end
            -- bez 'outrun' (prohraná bitva, blok 25): bitvu ohlásí tah jejího vítěze
            and m.user_id is distinct from m.victim and m.result in ('capture', 'breach', 'fail')
            and m.id > coalesce(s.last_id, 0) and not public.dev_is_bot(m.victim)
            -- hráč, který hru opustil (blok 109), o ní už zprávy nedostává
            and not exists (select 1 from public.conquest_players q where q.game_id = m.game_id and q.user_id = m.victim and q.quit_at is not null)
    ), ranked as (
        select h.*, row_number() over (partition by h.game_id, h.victim order by h.severity desc, h.id desc) as rk,
            count(*) over (partition by h.game_id, h.victim) as total,
            count(*) filter (where h.severity = 3) over (partition by h.game_id, h.victim) as captures,
            max(h.id) over (partition by h.game_id, h.victim) as top_id,
            min(h.at) over (partition by h.game_id, h.victim) as first_at
        from hits h
    )
    select r.victim, 'conquest'::text,
        'Dobývání: ' || case r.severity
            when 4 then 'padl tvůj domovský hrad'
            when 3 then case when r.captures = 1 then 'jedno tvé území padlo' when r.captures <= 4 then 'padla ' || r.captures || ' tvá území' else 'padlo ' || r.captures || ' tvých území' end
            when 2 then 'tvoje ' || (array['palisáda', 'hradba', 'pevnost'])[least(r.level + 1, 3)] || ' je pobořená'
            else 'útok na tvé území odražen' end
            || public.conquest_push_more((r.total - case when r.severity = 3 then r.captures else 1 end)::integer),
        'Útočník: ' || coalesce(nullif(btrim(a.display_name), ''), 'Soupeř') || '. ' || case
            when r.severity = 4 and not x.landed then 'Všechna tvá území padla. Vrátit se můžeš pomůckou Ankh vzkříšení.'
            when r.severity = 4 then r.next_round || ' máš o tah méně. Opevni se, nebo vrať úder.'
            when r.severity = 3 and not x.landed then 'Všechna tvá území padla. Vrátit se můžeš pomůckou Ankh vzkříšení.'
            when r.severity = 3 and r.captures = 1 and x.near then 'Území sousedí s tvými, můžeš ho dobýt zpět.'
            when r.severity = 3 then 'Opevni ostatní území, nebo vrať úder.'
            when r.severity = 2 and r.level > 0 then 'Zbývá ' || (array['palisáda', 'hradba', 'pevnost'])[least(r.level, 3)] || ', opevni se znovu.'
            when r.severity = 2 then 'Další úspěšný útok území dobude, opevni se.'
            else 'Možná to zkusí znovu, opevni se.' end,
        './?dobyvani=' || r.code,
        'cq:' || r.game_id || ':' || r.victim || ':' || r.top_id,
        r.first_at::text
    from ranked r
    left join public.profiles a on a.id = r.attacker
    -- landed = hráč ve hře ještě něco drží; near = dobyté území sousedí s některým jeho územím (jde dobýt zpět)
    cross join lateral (select
        exists (select 1 from public.conquest_territories t where t.game_id = r.game_id and t.owner = r.victim) as landed,
        exists (select 1 from public.conquest_links l join public.conquest_territories t on t.game_id = r.game_id and t.territory = l.b and t.owner = r.victim
            where l.map = r.map and l.a = r.territory) as near) x
    where r.rk = 1
$$;

-- „Dobývání: hra začala“ (blok 109; druh 'conquest_start', klíč cqs:hra:hráč, jednou za hru): hra čeká v lobby třeba dny a začne sama, když se
-- zaplní nebo když chtějí všichni hrát, takže ten, kdo zrovna nemá aplikaci otevřenou, by o prvních tazích nevěděl. Dostane ho každý člověk ve hře
-- kromě toho, kdo ji svým klepnutím spustil (started_by) a kdo už táhl nebo bojuje; jen čerstvě po začátku (rychlá hra 5 minut, hra po hodinách
-- 1 hodinu, hra po dnech 12 hodin, ať přijde i po nočním klidu).
create or replace function public.conquest_start_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language plpgsql stable set search_path = public as $$
begin
    return query select c.user_id, 'conquest_start'::text, 'Dobývání: hra začala'::text,
        'Hra ' || m.title || ' na ' || coalesce(g.duration_minutes || ' minut', public.conquest_push_length(g.duration_hours)) || ' právě běží. Zahraj první tahy, než kolo skončí.',
        './?dobyvani=' || g.code,
        'cqs:' || g.id || ':' || c.user_id,
        g.started_at::text
    from public.conquest_games g
    join public.conquest_maps m on m.id = g.map
    join public.conquest_players c on c.game_id = g.id and c.bot_level is null and c.quit_at is null and c.user_id is distinct from g.started_by
    join public.profiles me on me.id = c.user_id and me.push_conquest
    where g.status = 'running' and g.ends_at > public.conquest_now() and not public.dev_is_bot(c.user_id)
        and g.started_at > public.conquest_now() - case g.period when 'day' then interval '12 hours' when 'hour' then interval '1 hour' else interval '5 minutes' end
        and not exists (select 1 from public.conquest_moves v where v.game_id = g.id and v.user_id = c.user_id and v.kind <> 'home')
        and not exists (select 1 from public.conquest_sieges s join public.conquest_siege_players p on p.siege_id = s.id where s.game_id = g.id and p.user_id = c.user_id);
end;
$$;

revoke all on function public.conquest_push_more(integer), public.conquest_push_items(), public.conquest_start_push_items() from public, anon, authenticated;

-- Kolik pozvánek hráč za poslední hodinu poslal (blok 109): samostatný zápis, protože pozvánky zmizí s hrou, začátkem hry i přidáním, takže
-- by se limit 30 za hodinu dal obejít zakládáním a rušením her
create table if not exists public.conquest_invite_log (
    user_id uuid not null references public.profiles (id) on delete cascade,
    at timestamptz not null default now()
);

create index if not exists conquest_invite_log_user_idx on public.conquest_invite_log (user_id, at);

alter table public.conquest_invite_log enable row level security;

revoke all on public.conquest_invite_log from public, anon, authenticated;

-- Pozvat přátele do hry: jen hráč hry, která ještě nezačala; friends = id přátel (nejvýš 7 najednou). Kdo už ve hře je nebo pozvánku
-- čeká, se přeskočí, odmítnutá pozvánka se obnoví. Vrací souhrn hry (s pozvanými v invited).
create or replace function public.conquest_invite(game uuid, friends uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; wanted uuid[]; seats integer; waiting integer;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform public.conquest_player_lock(uid);
    select * into g from public.conquest_games where id = game for update;
    if g.id is null or not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = uid) then raise exception 'Tuhle hru nehraješ.' using errcode = '42501'; end if;
    if g.status <> 'lobby' then raise exception 'Pozvat jde jen do hry, která ještě nezačala.' using errcode = 'P0001'; end if;
    wanted := array(select distinct f from unnest(coalesce(friends, '{}'::uuid[])) f where f is not null);
    if cardinality(wanted) = 0 then raise exception 'Vyber, koho chceš pozvat.' using errcode = '22023'; end if;
    if cardinality(wanted) > 7 then raise exception 'Najednou jde pozvat nejvýš 7 přátel.' using errcode = '22023'; end if;
    if exists (select 1 from unnest(wanted) f where not exists (select 1 from public.friendships s where s.status = 'accepted'
            and ((s.user_id = uid and s.friend_id = f) or (s.user_id = f and s.friend_id = uid)))) then
        raise exception 'Pozvat můžeš jen své přátele.' using errcode = '22023';
    end if;
    -- Noví pozvaní: ne hráči, ne s čekající pozvánkou, ne blokovaní se zakladatelem (do hry by se stejně nepřidali)
    wanted := array(select f from unnest(wanted) f
        where not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = f)
            and not exists (select 1 from public.conquest_invites i where i.game_id = game and i.user_id = f and i.declined_at is null)
            and not (g.creator is not null and public.is_blocked(g.creator, f)));
    if cardinality(wanted) > 0 then
        seats := g.max_players - (select count(*) from public.conquest_players p where p.game_id = game);
        waiting := (select count(*) from public.conquest_invites i where i.game_id = game and i.declined_at is null
            and not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = i.user_id));
        if seats - waiting <= 0 then raise exception 'Volná místa ve hře už čekají na pozvané přátele.' using errcode = 'P0001'; end if;
        if waiting + cardinality(wanted) > seats then raise exception 'Volná místa ve hře: %. Vyber méně přátel.', seats - waiting using errcode = 'P0001'; end if;
        delete from public.conquest_invite_log where user_id = uid and at < now() - interval '1 day';
        if (select count(*) from public.conquest_invite_log l where l.user_id = uid and l.at > now() - interval '1 hour') + cardinality(wanted) > 30 then
            raise exception 'Pozvánek je teď moc. Zkus to za chvíli.' using errcode = 'P0001';
        end if;
        insert into public.conquest_invite_log (user_id, at) select uid, now() from unnest(wanted);
        insert into public.conquest_invites (game_id, user_id, invited_by, created_at)
        select game, f, uid, now() from unnest(wanted) f
        on conflict (game_id, user_id) do update set invited_by = excluded.invited_by, created_at = excluded.created_at, declined_at = null;
    end if;
    return public.conquest_summary(g, uid);
end;
$$;

-- Moje čekající pozvánky (nejnovější první, nejvýš 20): souhrn hry, kód, kdo zve (veřejné údaje profilu) a kdy. Jen hry, které ještě
-- nezačaly, mají volné místo a nejsem v nich; bez pozvánek od blokovaných a do her blokovaného zakladatele.
create or replace function public.conquest_invites_mine() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return coalesce((select jsonb_agg(public.conquest_summary(x.g, uid) || jsonb_build_object('code', (x.g).code, 'invited_at', x.created_at,
            'invited_by', case when a.id is null then null else public.group_player_json(a) end) order by x.created_at desc)
        from (select g, i.created_at, i.invited_by from public.conquest_invites i join public.conquest_games g on g.id = i.game_id and g.status = 'lobby'
              where i.user_id = uid and i.declined_at is null and public.conquest_lobby_fresh(g)
                  and not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid)
                  and (select count(*) from public.conquest_players c where c.game_id = g.id) < g.max_players
                  and not (g.creator is not null and public.is_blocked(g.creator, uid)) and not public.is_blocked(i.invited_by, uid)
              order by i.created_at desc limit 20) x
        left join public.profiles a on a.id = x.invited_by), '[]'::jsonb);
end;
$$;

-- Konec hry utne i bitvu (blok 109): termín odpovědi ani konec bitvy nesmí být později než konec hry a bitva, na kterou by zbylo jen pár sekund,
-- se nezačne (20 s) ani se do ní nejde přidat (10 s)
create or replace function public.conquest_siege_deadline(gid uuid, joined timestamptz) returns timestamptz
language sql stable set search_path = public as $$
    select least(joined + public.conquest_siege_window(), (select g.ends_at from public.conquest_games g where g.id = gid))
$$;

create or replace function public.conquest_siege_too_late(g public.conquest_games, joining boolean default false) returns boolean
language sql stable set search_path = public as $$
    select g.ends_at - public.conquest_now() < case when joining then interval '10 seconds' else interval '20 seconds' end
$$;

-- Bitva pro hráče uid (veřejné údaje, bez otázky): území, stav, termíny (join_until, ends_at, defend_until = do kdy se může bránit majitel
-- se strážní věží, blok 42), needs_question (bitva bota zatím bez otázky: kdo se přidá, pošle ji), vítěz a výsledek bitvy (outcome);
-- účastníci podle přidání s veřejnými údaji profilu (jako group_player_json), barvou hry (flag_color), znakem, územím útoku, kdy se přidali,
-- svým termínem, jestli už odpověděli a jestli použili pomůcku 50/50 (fifty, blok 30; které možnosti zmizely, vidí jen on sám) –
-- po vyhodnocení i správnost, čas odpovědi (answer_ms), výsledek (result), vítěz a id zapsaného tahu; u volajícího mine, answered, joined_at a deadline.
create or replace function public.conquest_siege_json(s public.conquest_sieges, uid uuid) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('id', s.id, 'game', s.game_id, 'territory', s.territory, 'status', s.status, 'started_by', s.started_by,
        'started_at', s.started_at, 'join_until', s.join_until, 'ends_at', s.ends_at, 'resolved_at', s.resolved_at, 'winner', s.winner, 'outcome', s.outcome,
        'mine', me.user_id is not null, 'answered', me.answered_at is not null, 'joined_at', me.joined_at, 'deadline', public.conquest_siege_deadline(s.game_id, me.joined_at),
        'defend_until', public.conquest_siege_defend_until(s), 'needs_question', s.needs_question,
        'participants', coalesce((select jsonb_agg(public.group_player_json(p) || jsonb_build_object('seat', c.seat, 'flag_color', c.color, 'emblem', c.emblem,
                'source', sp.source, 'joined_at', sp.joined_at, 'deadline', public.conquest_siege_deadline(s.game_id, sp.joined_at), 'answered', sp.answered_at is not null,
                'fifty', sp.fifty is not null, 'defender', sp.defender, 'me', sp.user_id = uid, 'bot', c.bot_level)
                || case when s.status = 'resolved' then jsonb_build_object('correct', coalesce(sp.is_correct, false),
                    'answer_ms', (extract(epoch from (sp.answered_at - sp.joined_at)) * 1000)::integer, 'result', sp.result,
                    'winner', coalesce(sp.user_id = s.winner, false), 'move', sp.move_id) else '{}'::jsonb end
            order by sp.joined_at, sp.user_id)
            from public.conquest_siege_players sp join public.profiles p on p.id = sp.user_id
            left join public.conquest_players c on c.game_id = s.game_id and c.user_id = sp.user_id
            where sp.siege_id = s.id), '[]'::jsonb))
    from (select 1) one left join public.conquest_siege_players me on me.siege_id = s.id and me.user_id = uid
$$;

-- Bitva pro účastníka: conquest_siege_json, čas serveru (now) a jen účastníkovi otázka (bez správné odpovědi), moje odpověď (answer: choice,
-- correct, answer_ms, late), můj výsledek a tah po vyhodnocení (result, move), index správné možnosti (correct_choice), až když jsem
-- odpověděl nebo je bitva vyhodnocená, a možnosti odebrané pomůckou 50/50 (removed, blok 30; jinak null)
create or replace function public.conquest_siege_view(s public.conquest_sieges, uid uuid) returns jsonb
language sql stable set search_path = public as $$
    select public.conquest_siege_json(s, uid) || jsonb_build_object('now', public.conquest_now())
        || case when me.user_id is null then '{}'::jsonb else jsonb_build_object(
            -- název odpovědi (answerItem, podle něj aplikace neopakuje otázky) až po mé odpovědi: dřív by ji prozradil (blok 109)
            'question', case when me.answered_at is not null or s.status = 'resolved' then s.question else s.question - 'answerItem' end,
            'answer', case when me.answered_at is not null then jsonb_build_object('choice', me.picked, 'correct', coalesce(me.is_correct, false),
                'answer_ms', (extract(epoch from (me.answered_at - me.joined_at)) * 1000)::integer,
                'late', me.answered_at > me.joined_at + public.conquest_siege_window() + public.conquest_siege_grace()) end,
            'correct_choice', case when me.answered_at is not null or s.status = 'resolved' then s.correct_choice end,
            'removed', to_jsonb(me.fifty),
            'result', me.result,
            'move', (select public.conquest_move_json(m) from public.conquest_moves m where m.id = me.move_id)) end
    from (select 1) one left join public.conquest_siege_players me on me.siege_id = s.id and me.user_id = uid
$$;

-- Proč se hráč do bitvy přidat nemůže (česky), nebo null, když může (blok 109: jediné místo, podle kterého can_join v conquest_sieges_json
-- slibuje i conquest_siege_join přijímá). Útočník do join_until a jen dokud někdo z bitvy ještě neodpověděl, se sousedním územím; majitel území
-- se strážní věží (blok 41) do defend_until, i když útočníci už odpověděli; oba s tahem a ne těsně před koncem hry. Kdo už v bitvě je, sem nepatří.
create or replace function public.conquest_siege_join_block(s public.conquest_sieges, g public.conquest_games, uid uuid) returns text
language plpgsql stable set search_path = public as $$
declare t public.conquest_territories; defending boolean; tower boolean; now_ts timestamptz := public.conquest_now();
begin
    if g.status <> 'running' then return 'Hra už skončila.'; end if;
    select * into t from public.conquest_territories x where x.game_id = s.game_id and x.territory = s.territory;
    defending := t.owner is not distinct from uid;
    tower := defending and t.building is not distinct from 'tower';
    if s.status <> 'open' or now_ts >= (case when tower then public.conquest_siege_defend_until(s) else s.join_until end)
            or (not defending and not exists (select 1 from public.conquest_siege_players p where p.siege_id = s.id and p.answered_at is null)) then
        return 'Bitva už skončila.';
    end if;
    if coalesce((public.conquest_budget(s.game_id, uid) ->> 'left')::integer, 0) <= 0 then return 'Tahy na tohle období už nemáš. Další přibudou v příštím období.'; end if;
    if defending and not tower then return 'Na vlastní území útočit nejde. Bránit se jde jen na území se strážní věží.'; end if;
    if public.conquest_siege_too_late(g, true) then return 'Hra za chvíli skončí, bitva by se nestihla.'; end if;
    if not defending and not exists (select 1 from public.conquest_territories o join public.conquest_links l on l.map = g.map and l.a = o.territory and l.b = s.territory
            where o.game_id = s.game_id and o.owner = uid) then
        return 'Útočit jde jen na území, které sousedí s tvým.';
    end if;
    return null;
end;
$$;

-- Otevřené bitvy hry pro hráče uid (nejstarší první) a can_join: smí se volající teď přidat (conquest_siege_join_block, a ještě v ní není);
-- can_defend = přidal by se jako obránce
create or replace function public.conquest_sieges_json(gid uuid, uid uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare g public.conquest_games; list jsonb;
begin
    if not exists (select 1 from public.conquest_sieges s where s.game_id = gid and s.status = 'open') then return '[]'::jsonb; end if;
    select * into g from public.conquest_games where id = gid;
    select coalesce(jsonb_agg(public.conquest_siege_json(x.s, uid) || jsonb_build_object('can_join', x.can, 'can_defend', x.can and x.owner is not distinct from uid)
        order by (x.s).started_at, (x.s).id), '[]'::jsonb) into list
    from (select s, t.owner, not exists (select 1 from public.conquest_siege_players sp where sp.siege_id = s.id and sp.user_id = uid)
                and public.conquest_siege_join_block(s, g, uid) is null as can
          from public.conquest_sieges s left join public.conquest_territories t on t.game_id = gid and t.territory = s.territory
          where s.game_id = gid and s.status = 'open') x;
    return list;
end;
$$;

-- Začátek obléhání: kontrola jako u útoku (hra běží, tah zbývá, cizí území sousedící s vlastním, source = vlastní sousední území, nepovinné)
-- a na území nesmí být jiná bitva. question = otázka bez správné odpovědi, correct = index správné možnosti (conquest_siege_question).
-- Rezervuje tah. Vrací bitvu pro účastníka (conquest_siege_view: id, territory, joined_at, deadline, join_until, ends_at, now, …) a budget.
create or replace function public.conquest_siege_begin(game uuid, target text, question jsonb, correct smallint, source text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; clean jsonb; budget jsonb; s public.conquest_sieges; now_ts timestamptz := public.conquest_now();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    clean := public.conquest_siege_question(question, correct);
    g := public.conquest_siege_game(game, uid, true);
    if not exists (select 1 from public.conquest_territories c where c.game_id = game and c.territory = target) then raise exception 'Tohle území na mapě není.' using errcode = '22023'; end if;
    perform 1 from public.conquest_territories c where c.game_id = game and c.territory = target for update;
    budget := public.conquest_budget(game, uid);
    if (budget ->> 'left')::integer <= 0 then raise exception 'Tahy na tohle období už nemáš. Další přibudou v příštím období.' using errcode = 'P0001'; end if;
    if public.conquest_siege_too_late(g) then raise exception 'Hra za chvíli skončí, bitva by se nestihla.' using errcode = 'P0001'; end if;
    perform public.conquest_attack_check(g, uid, target, source);
    if target = any (public.conquest_besieged(game)) then raise exception 'Na území právě probíhá bitva. Můžeš se přidat.' using errcode = 'P0001'; end if;
    insert into public.conquest_sieges (game_id, territory, started_by, question, correct_choice, started_at, join_until, ends_at)
    values (game, target, uid, clean, correct, now_ts, public.conquest_siege_deadline(game, now_ts), public.conquest_siege_deadline(game, now_ts))
    returning * into s;
    insert into public.conquest_siege_players (siege_id, user_id, source, period, joined_at) values (s.id, uid, source, (budget ->> 'period')::integer, now_ts);
    update public.conquest_games set siege_rev = siege_rev + 1 where id = game;
    -- Boti (blok 42) si naplánují, jestli se přidají nebo budou bránit
    if to_regprocedure('public.conquest_bot_react(uuid)') is not null then perform public.conquest_bot_react(s.id); end if;
    return public.conquest_siege_view(s, uid) || jsonb_build_object('budget', public.conquest_budget(game, uid));
end;
$$;

create or replace function public.conquest_siege_join(siege uuid, source text default null, question jsonb default null, correct smallint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); gid uuid; g public.conquest_games; s public.conquest_sieges; budget jsonb; src text := source; now_ts timestamptz := public.conquest_now();
    t public.conquest_territories; defending boolean; clean jsonb; block text;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select x.game_id into gid from public.conquest_sieges x where x.id = siege;
    g := public.conquest_siege_game(gid, uid, true);
    select * into s from public.conquest_sieges x where x.id = siege for update;
    if exists (select 1 from public.conquest_siege_players p where p.siege_id = siege and p.user_id = uid) then
        return public.conquest_siege_view(s, uid) || jsonb_build_object('budget', public.conquest_budget(gid, uid));
    end if;
    select * into t from public.conquest_territories x where x.game_id = gid and x.territory = s.territory;
    defending := t.owner is not distinct from uid;
    block := public.conquest_siege_join_block(s, g, uid);
    if block is not null then raise exception '%', block using errcode = 'P0001'; end if;
    budget := public.conquest_budget(gid, uid);
    -- Bitva bota (blok 42): otázku pošle první člověk, který se přidá
    if s.needs_question then
        if question is null then raise exception 'Otázku k bitvě se nepodařilo připravit.' using errcode = '22023'; end if;
        clean := public.conquest_siege_question(question, correct);
        update public.conquest_sieges set question = clean, correct_choice = correct, needs_question = false where id = siege returning * into s;
    end if;
    if defending then
        insert into public.conquest_siege_players (siege_id, user_id, source, period, joined_at, defender) values (siege, uid, null, (budget ->> 'period')::integer, now_ts, true);
        update public.conquest_sieges set ends_at = greatest(ends_at, public.conquest_siege_deadline(gid, now_ts)) where id = siege returning * into s;
        update public.conquest_games set siege_rev = siege_rev + 1 where id = gid;
        return public.conquest_siege_view(s, uid) || jsonb_build_object('budget', public.conquest_budget(gid, uid));
    end if;
    perform public.conquest_attack_check(g, uid, s.territory, src);
    if src is null then
        select o.territory into src from public.conquest_territories o join public.conquest_links l on l.map = g.map and l.a = o.territory and l.b = s.territory
         where o.game_id = gid and o.owner = uid order by o.level desc, o.territory limit 1;
    end if;
    insert into public.conquest_siege_players (siege_id, user_id, source, period, joined_at) values (siege, uid, src, (budget ->> 'period')::integer, now_ts);
    update public.conquest_sieges set ends_at = greatest(ends_at, public.conquest_siege_deadline(gid, now_ts)) where id = siege returning * into s;
    update public.conquest_games set siege_rev = siege_rev + 1 where id = gid;
    return public.conquest_siege_view(s, uid) || jsonb_build_object('budget', public.conquest_budget(gid, uid));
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
        -- Poslední kolo je dohrané a na Ankh vyřazeného se už nečeká: hra skončí hned, i když se jinak nic nemění (blok 109)
        if (round_info ->> 'last')::boolean and (round_info ->> 'done')::boolean and round_info ->> 'wait_until' is null then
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

-- Oprávnění: hráč volá jen obléhání, přidání, odpověď, stav bitvy a puls (anon nic); pomocné funkce jen interně
revoke all on function public.conquest_siege_window(), public.conquest_bot_join_window(), public.conquest_siege_grace(), public.conquest_version(public.conquest_games),
    public.conquest_siege_question(jsonb, integer), public.conquest_siege_json(public.conquest_sieges, uuid), public.conquest_siege_view(public.conquest_sieges, uuid),
    public.conquest_siege_defend_wait(text), public.conquest_siege_defend_until(public.conquest_sieges),
    public.conquest_sieges_json(uuid, uuid), public.conquest_siege_resolve(uuid, boolean), public.conquest_sieges_due(uuid, boolean),
    public.conquest_siege_tick(public.conquest_games), public.conquest_siege_game(uuid, uuid, boolean),
    public.conquest_siege_deadline(uuid, timestamptz), public.conquest_siege_too_late(public.conquest_games, boolean),
    public.conquest_siege_join_block(public.conquest_sieges, public.conquest_games, uuid) from public, anon, authenticated;

-- Dohrál hráč kolo? Když nemá žádné území (je mimo hru, vrátit se může Ankhem vzkříšení; blok 39), nemá tah, nebo nemá co
-- hrát (žádné cizí sousední území a všechno má opevněné naplno; území s dolem nebo věží opevnit nejde, blok 109); bot (od bloku 42 stejně jako člověk) i tehdy, když v kole neměl co hrát
-- (bot_idle). Otevřené bitvy hlídá conquest_round_done.
create or replace function public.conquest_round_player_done(g public.conquest_games, uid uuid) returns boolean
language plpgsql stable set search_path = public as $$
begin
    if public.dev_is_bot(uid) and exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid and c.bot_idle = public.conquest_period(g)) then
        return true;
    end if;
    if not exists (select 1 from public.conquest_territories t where t.game_id = g.id and t.owner = uid) then return true; end if;
    if coalesce((public.conquest_budget(g.id, uid) ->> 'left')::integer, 0) <= 0 then return true; end if;
    return not exists (select 1 from public.conquest_territories s join public.conquest_links l on l.map = g.map and l.a = s.territory
            join public.conquest_territories c on c.game_id = g.id and c.territory = l.b and c.owner is distinct from uid
            where s.game_id = g.id and s.owner = uid)
        and not exists (select 1 from public.conquest_territories t where t.game_id = g.id and t.owner = uid
            and coalesce(t.building, 'wall') = 'wall' and t.level < case when t.home then 3 else 2 end);
end;
$$;

-- Rozhoduje hráč o dalším kole klepnutím na „Chci další kolo“? Člověk s územím vždycky; vyřazený jen tehdy, když žádný člověk na mapě území nemá
-- (zbyli jen boti), jinak by na každé kolo musel čekat do jeho konce (blok 109). Bot a kdo hru opustil nikdy.
create or replace function public.conquest_round_voter(g public.conquest_games, uid uuid) returns boolean
language sql stable set search_path = public as $$
    select uid is not null and not public.dev_is_bot(uid)
        and exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid and c.quit_at is null)
        and (not public.conquest_round_auto(g, uid)
            or not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.bot_level is null and not public.conquest_round_auto(g, c.user_id)))
$$;

-- Do kdy dohrané poslední kolo počká na vyřazeného s Ankhem vzkříšení (blok 109): 60 s od posledního tahu, nejpozději do konce hry; null = nečeká se.
-- Počítá se člověk bez území, který hru neopustil a Ankh teď použít může (conquest_revive_block). Bez toho by hra skončila ve chvíli, kdy o poslední
-- území přišel, a na Ankh by neměl ani vteřinu.
create or replace function public.conquest_revive_wait(g public.conquest_games) returns timestamptz
language plpgsql stable set search_path = public as $$
declare until timestamptz;
begin
    if g.status <> 'running' then return null; end if;
    until := least(g.ends_at, (select max(m.at) from public.conquest_moves m where m.game_id = g.id) + interval '60 seconds');
    if until is null or until <= public.conquest_now() or not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.bot_level is null
            and c.quit_at is null and public.conquest_revive_block(g, c.user_id) is null) then return null; end if;
    return until;
end;
$$;

-- Kolo pro hráče uid (jen běžící hra, jinak null): číslo, začátek a konec, done, kdo chce další kolo (ready: hráči bez území vždy, boti, až kolo
-- dohrají, blok 42), začátek dalšího
-- kola během odpočtu (next_at), jestli volající teď může chtít další kolo (can_ready; conquest_round_voter, tedy přesně to, co přijme conquest_round_ready),
-- jestli je kolo poslední (last) a do kdy dohrané poslední kolo ještě čeká na vyřazeného s Ankhem (wait_until, conquest_revive_wait)
create or replace function public.conquest_round_json(g public.conquest_games, uid uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare p integer; now_ts timestamptz := public.conquest_now(); next_at timestamptz; ends timestamptz; done boolean; is_last boolean; human boolean; marked boolean;
begin
    if g.id is null or g.status <> 'running' then return null; end if;
    p := public.conquest_period(g);
    next_at := case when g.round_at > now_ts then g.round_at end;
    ends := public.conquest_period_end(g, p);
    is_last := next_at is null and ends >= g.ends_at;
    done := public.conquest_round_done(g);
    human := public.conquest_round_voter(g, uid);
    marked := exists (select 1 from public.conquest_round_marks r where r.game_id = g.id and r.period = p and r.user_id = uid);
    return jsonb_build_object('period', p, 'started_at', public.conquest_period_start(g, p), 'ends_at', ends, 'done', done,
        'ready', coalesce((select jsonb_agg(c.user_id order by c.seat) from public.conquest_players c where c.game_id = g.id
            and ((public.conquest_round_auto(g, c.user_id) and case when public.dev_is_bot(c.user_id) then public.conquest_round_player_done(g, c.user_id)
                    else not public.conquest_round_voter(g, c.user_id) end)
                or exists (select 1 from public.conquest_round_marks r where r.game_id = g.id and r.period = p and r.user_id = c.user_id))), '[]'::jsonb),
        'next_at', next_at, 'can_ready', human and done and not is_last and next_at is null and not marked, 'last', is_last,
        'wait_until', case when is_last and done then public.conquest_revive_wait(g) end);
end;
$$;

-- Chci další kolo (ready = true), nebo už ne (false): jen hráč běžící hry. Chtít jde, až všichni kolo dohráli (done) a když kolo není
-- poslední; přestat chtít jde, dokud neběží odpočet. Opakované volání nic nezmění. Napřed se hra uklidí a boti dohrají své tahy (když lidé
-- dohráli). Když chtějí všichni lidé (boti a lidé bez území se počítají sami), začne odpočet: další kolo začne za 10 s (nejpozději v řádném začátku dalšího
-- kola), staré značky zmizí. Vrací kolo (conquest_round_json).
create or replace function public.conquest_round_ready(game uuid, ready boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.conquest_games; p integer; now_ts timestamptz := public.conquest_now(); changed integer := 0;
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
    if coalesce(ready, true) then
        -- Odpočet už běží: všichni chtějí, beze změny
        if g.round_at is not null and g.round_at > now_ts then return public.conquest_round_json(g, uid); end if;
        if not public.conquest_round_done(g) then raise exception 'Další kolo jde chtít, až všichni dohrají své tahy.' using errcode = 'P0001'; end if;
        if public.conquest_period_end(g, p) >= g.ends_at then raise exception 'Tohle kolo je poslední. Hra skončí, až ho všichni dohrají.' using errcode = 'P0001'; end if;
        if not public.conquest_round_voter(g, uid) then raise exception 'Další kolo chtějí hráči, kteří mají na mapě území.' using errcode = 'P0001'; end if;
        insert into public.conquest_round_marks (game_id, period, user_id, at) values (game, p, uid, now_ts) on conflict do nothing;
        get diagnostics changed = row_count;
        if not exists (select 1 from public.conquest_players c where c.game_id = game and not public.conquest_round_auto(g, c.user_id)
                and not exists (select 1 from public.conquest_round_marks r where r.game_id = game and r.period = p and r.user_id = c.user_id)) then
            -- Zbytek kola, který všichni přeskočili, se odečte i z celkové délky hry (počet kol zůstane stejný; schéma 28)
            update public.conquest_games set round_prev_at = public.conquest_period_start(g, p), round_no = p + 1,
                round_at = least(now_ts + public.conquest_round_countdown(), public.conquest_period_end(g, p)),
                ends_at = g.ends_at - greatest(interval '0 seconds', public.conquest_period_end(g, p) - (now_ts + public.conquest_round_countdown()))
            where id = game;
            delete from public.conquest_round_marks where game_id = game and period < p;
            changed := 1;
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

-- Oprávnění: hráč volá jen Chci další kolo (anon nic); pomocné funkce jen interně
revoke all on function public.conquest_round_countdown(), public.conquest_round_player_done(public.conquest_games, uuid), public.conquest_round_done(public.conquest_games),
    public.conquest_round_json(public.conquest_games, uuid), public.conquest_round_auto(public.conquest_games, uuid),
    public.conquest_round_voter(public.conquest_games, uuid), public.conquest_revive_wait(public.conquest_games) from public, anon, authenticated;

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
        where not r.last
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

-- Statistiky hráče pro odemykání (jen z dat serveru, tedy i zpětně). Bot nebo neznámý hráč {}.
-- Boti (blok 42, proti sbírání odemčení na botech): hry a tahy Dobývání se počítají jen ze her aspoň dvou lidí (humans) a do „aspoň
-- 3 hráčů“ se Mudrlátka nepočítají (players). Hra s jedním člověkem a boty dá XP (conquest_claim, podle průměru botů), ale odemčení ne.
-- Hráči se počítají podle začátku hry (players_start, blok 109): smazaný účet soupeře nikomu odemčení nevezme.
create or replace function public.conquest_look_stats(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p public.profiles; games jsonb; streak integer; counted_games uuid[];
begin
    select * into p from public.profiles where id = uid;
    if p.id is null or public.dev_is_bot(uid) then return '{}'::jsonb; end if;
    select coalesce(array_agg(x.gid), '{}') into counted_games
      from (select c.game_id as gid from public.conquest_players c where c.user_id = uid
            union select m.game_id from public.conquest_moves m where m.user_id = uid) x
     where (select coalesce(max(g.players_start), count(*)) - count(*) filter (where o.bot_level is not null or public.dev_is_bot(o.user_id))
              from public.conquest_games g join public.conquest_players o on o.game_id = g.id where g.id = x.gid) >= 2;
    with played as (
        select g.id, g.map, coalesce(g.duration_minutes, g.duration_hours * 60) as minutes, c.place, public.conquest_real_length(g) as lasted,
            public.conquest_reward_players(g) - (select count(*) from public.conquest_players o where o.game_id = g.id and o.bot_level = 'easy') as players
        from public.conquest_players c join public.conquest_games g on g.id = c.game_id
        where c.user_id = uid and g.status = 'finished' and c.score > 0 and g.id = any (counted_games)
            and (select count(*) from public.conquest_moves m where m.game_id = g.id and m.user_id = uid and m.kind in ('attack', 'fortify', 'defend')) >= 3
    ), counted as (
        select x.*,
            exists (select 1 from public.conquest_moves m where m.game_id = x.id and m.user_id = uid and m.kind in ('respawn', 'revive')) as comeback,
            exists (select 1 from public.conquest_moves m where m.game_id = x.id and m.victim = uid and m.home and m.result = 'capture') as lost_home
        from played x where x.players >= 3 or x.lasted >= interval '20 minutes'
    )
    select jsonb_build_object('games', count(*), 'wins', count(*) filter (where place = 1), 'wins4', count(*) filter (where place = 1 and players >= 4),
            'win_evropa', count(*) filter (where place = 1 and map = 'evropa'), 'win_afrika', count(*) filter (where place = 1 and map = 'afrika'),
            'win_asie', count(*) filter (where place = 1 and map = 'asie'), 'win_amerika', count(*) filter (where place = 1 and map = 'amerika'),
            'win_cesko', count(*) filter (where place = 1 and map = 'cesko'), 'win_blesk', count(*) filter (where place = 1 and minutes = 20),
            'win_comeback', count(*) filter (where place = 1 and comeback), 'safe_home', count(*) filter (where not lost_home),
            'regions', coalesce(sum(public.conquest_regions_owned(id, map, uid)), 0))
        into games from counted;
    -- Nejdelší série dní v Kvízu dne (dny po sobě s pokusem)
    select coalesce(max(n), 0) into streak from (
        select count(*) as n from (select d.day - (row_number() over (order by d.day))::integer as grp from public.daily_quiz_results d where d.user_id = uid) x group by grp
    ) y;
    return games || jsonb_build_object(
        -- vyhrané bitvy: dobytí a pobourání, od bloku 41 i odražený útok strážní věží (obrana s výsledkem 'repel')
        'battles', (select count(*) from public.conquest_moves m where m.user_id = uid and m.kind in ('attack', 'defend') and m.result in ('capture', 'breach', 'repel')
            and m.game_id = any (counted_games)),
        'sea', (select count(*) from public.conquest_moves m join public.conquest_games g on g.id = m.game_id
            join public.conquest_links l on l.map = g.map and l.a = m.source and l.b = m.territory and l.sea
            where m.user_id = uid and m.kind = 'attack' and m.result = 'capture' and m.game_id = any (counted_games)),
        'boss', (select count(*) from public.boss_results b where b.user_id = uid and b.defeated),
        'daily_streak', greatest(streak, case when public.badge_owned(p.badges, 'kviz-serie-100') then 100 when public.badge_owned(p.badges, 'kviz-serie-30') then 30 else 0 end),
        'chains', greatest((select count(*) from public.chain_results r where r.user_id = uid and r.links = 7)::integer,
            case when public.badge_owned(p.badges, 'retezovka-cela-15') then 15 when public.badge_owned(p.badges, 'retezovka-cela-5') then 5 else 0 end),
        'gold', case when public.badge_owned(p.badges, 'zlatokop-100') then 100 when public.badge_owned(p.badges, 'zlatokop-50') then 50
            when public.badge_owned(p.badges, 'zlatokop-10') then 10 else 0 end,
        'winter15', case when exists (select 1 from public.player_item_grants x where x.user_id = uid and x.key ~ '^season:\d{4}-(12|01|02):15$') then 1 else 0 end,
        'chest', case when exists (select 1 from public.player_item_grants x where x.user_id = uid and public.conquest_chest_pattern(uid, x.key)) then 1 else 0 end,
        'level', public.level_of_xp(p.xp),
        -- Sady hradů (blok 40): kolikrát hráč postavil Pevnost (3. stupeň, jen domovský hrad) v kterékoli hře a v kolika sezónách
        -- dosáhl 15. stupně Sezóny Mudrlanta (zdroj pomůcky season:<RRRR-MM>:15 v player_item_grants)
        'home_fortress', (select count(*) from public.conquest_moves m where m.user_id = uid and m.kind = 'fortify' and m.result = 'fortify' and m.level = 3
            and m.game_id = any (counted_games)),
        'season15', (select count(distinct x.key) from public.player_item_grants x where x.user_id = uid and x.key ~ '^season:\d{4}-\d{2}:15$'));
end;
$$;

-- Proč teď nejde použít Ankh vzkříšení (česky), nebo null, když jde. Zámek hry drží volající (conquest_use_revive), conquest_items_json jen čte.
create or replace function public.conquest_revive_block(g public.conquest_games, uid uuid) returns text
language plpgsql stable set search_path = public as $$
begin
    if g.id is null or not exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid) then return 'Tuhle hru nehraješ.'; end if;
    if g.status <> 'running' then return 'Hra neběží.'; end if;
    if public.dev_is_bot(uid) then return 'Boti pomůcky nepoužívají.'; end if;
    if exists (select 1 from public.conquest_players c where c.game_id = g.id and c.user_id = uid and c.quit_at is not null) then return 'Hru už máš opuštěnou, vrátit se do ní nejde.'; end if;
    if exists (select 1 from public.conquest_territories t where t.game_id = g.id and t.owner = uid) then
        return 'Ankh vzkříšení jde použít, jen když ti nezbylo žádné území.';
    end if;
    if coalesce((select i.count from public.player_items i where i.user_id = uid and i.kind = 'revive'), 0) < 1 then return 'Ankh vzkříšení teď nemáš.'; end if;
    if public.conquest_now() >= g.ends_at then return 'Hra právě skončila.'; end if;
    if cardinality(public.conquest_revive_targets(g, uid)) = 0 then return 'Na mapě teď není žádné volné ani neopevněné území.'; end if;
    return null;
end;
$$;

-- Upozornění „Útok na tvé území, braň ho!“ (druh 'conquest_defend') se od bloku 109 neposílá: na obranu je 15 nebo 30 sekund a upozornění dorazí
-- za 1 až 3 minuty, takže vždycky přišlo pozdě. Věž brání, když má majitel hru otevřenou (can_defend v conquest_pulse).
drop function if exists public.conquest_defend_push_items();

revoke all on function public.conquest_siege_defender_due(public.conquest_sieges) from public, anon, authenticated;

-- Odebrat bota z lobby (správce lobby). Vrací souhrn hry.
create or replace function public.conquest_remove_bot(game uuid, bot uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.conquest_games;
begin
    g := public.conquest_bot_game(game);
    if not exists (select 1 from public.conquest_players p where p.game_id = game and p.user_id = bot and p.bot_level is not null) then
        raise exception 'Takový bot ve hře není.' using errcode = '22023';
    end if;
    delete from public.conquest_players where game_id = game and user_id = bot;
    -- Všichni zbylí chtějí hrát: hra hned začne (blok 109; lobby, které uvázlo po odchodu hráče ještě před ním, tím ožije)
    perform public.conquest_bot_lobby_start(game);
    select * into g from public.conquest_games where id = game;
    return public.conquest_summary(g, auth.uid());
end;
$$;

-- Boti v bitvě (zámek hry drží volající, volá conquest_siege_resolve): naplánovaná přidání, jejichž čas nastal, se zapíšou s tímto časem
-- (jako by se bot přidal přesně tehdy: jen když tehdy ještě někdo neodpověděl, nebo jde o obranu, a bot pořád smí útočit a má tah),
-- odpovědi botů, jejichž čas nastal, také (answered_at = bot_answer_at). Vrací true, když se něco změnilo.
create or replace function public.conquest_bot_siege_sync(sid uuid) returns boolean
language plpgsql set search_path = public as $$
declare s public.conquest_sieges; g public.conquest_games; pl public.conquest_bot_plans; t public.conquest_territories; lvl text; changed boolean := false;
    allowed boolean; n integer;
begin
    select * into s from public.conquest_sieges where id = sid;
    if s.id is null or s.status <> 'open' then return false; end if;
    for pl in select * from public.conquest_bot_plans b where b.siege_id = sid and b.join_at <= public.conquest_now() order by b.join_at loop
        delete from public.conquest_bot_plans where siege_id = sid and user_id = pl.user_id;
        changed := true;
        select * into g from public.conquest_games where id = s.game_id;
        select * into t from public.conquest_territories where game_id = s.game_id and territory = s.territory;
        select coalesce(c.bot_level, 'medium') into lvl from public.conquest_players c where c.game_id = g.id and c.user_id = pl.user_id;
        allowed := g.status = 'running' and pl.join_at < case when pl.defender then public.conquest_siege_defend_until(s) else s.join_until end and lvl is not null
            and coalesce((public.conquest_budget(g.id, pl.user_id) ->> 'left')::integer, 0) > 0
            and not exists (select 1 from public.conquest_siege_players p where p.siege_id = sid and p.user_id = pl.user_id);
        if allowed and pl.defender then
            allowed := t.owner = pl.user_id and t.building = 'tower' and pl.join_at < public.conquest_siege_defend_until(s);
        elsif allowed then
            allowed := t.owner is distinct from pl.user_id
                and exists (select 1 from public.conquest_siege_players p where p.siege_id = sid and coalesce(p.answered_at, p.bot_answer_at, 'infinity'::timestamptz) > pl.join_at)
                and exists (select 1 from public.conquest_territories o where o.game_id = g.id and o.territory = pl.source and o.owner = pl.user_id);
        end if;
        continue when not allowed;
        insert into public.conquest_siege_players (siege_id, user_id, source, period, joined_at, defender, bot_answer_at, bot_correct)
        values (sid, pl.user_id, pl.source, public.conquest_period(g), pl.join_at, pl.defender, pl.join_at + public.conquest_bot_answer_delay(lvl),
            public.conquest_bot_correct(pl.user_id, lvl, case when pl.defender then 0 else t.level end));
        update public.conquest_sieges set ends_at = greatest(ends_at, public.conquest_siege_deadline(s.game_id, pl.join_at)) where id = sid returning * into s;
    end loop;
    update public.conquest_siege_players set answered_at = bot_answer_at, is_correct = coalesce(bot_correct, false)
     where siege_id = sid and answered_at is null and bot_answer_at <= public.conquest_now();
    get diagnostics n = row_count;
    if n > 0 then changed := true; end if;
    if changed then update public.conquest_games set siege_rev = siege_rev + 1 where id = s.game_id; end if;
    return changed;
end;
$$;

-- Poslední kolo hry dohráli všichni (conquest_round_done: žádná otevřená bitva, každý hráč bez tahu, bez území, nebo nemá co hrát; boti, až
-- odehrají svůj rozvrh): hra skončí hned (ends_at = teď) a conquest_finish ji uzavře stejně jako po čase (pořadí, odměny, pomník, upozornění).
-- Volá ho conquest_housekeep. Během odpočtu do dalšího kola nic (kolo poslední není); na vyřazeného s Ankhem vzkříšení chvíli počká (conquest_revive_wait).
create or replace function public.conquest_end_early(gid uuid) returns void
language plpgsql set search_path = public as $$
declare g public.conquest_games; p integer; now_ts timestamptz := public.conquest_now();
begin
    select * into g from public.conquest_games where id = gid;
    if g.id is null or g.status <> 'running' or now_ts >= g.ends_at or (g.round_at is not null and g.round_at > now_ts) then return; end if;
    p := public.conquest_period(g);
    if public.conquest_period_end(g, p) < g.ends_at or not public.conquest_round_done(g) or public.conquest_revive_wait(g) is not null then return; end if;
    update public.conquest_games set ends_at = now_ts where id = gid and status = 'running';
end;
$$;

-- Dohráli kolo všichni lidé (boti pak zbytek odehrají hned)? Dokud běží bitva, ve které je člověk, ještě ne (blok 109): boti by si jinak při jeho
-- posledním tahu hned vyplýtvali tahy, takže by se naplánované obraně strážní věží ani přidání do bitvy nedostalo.
create or replace function public.conquest_round_humans_done(g public.conquest_games) returns boolean
language sql stable set search_path = public as $$
    select not exists (select 1 from public.conquest_players pl where pl.game_id = g.id and pl.bot_level is null and not public.dev_is_bot(pl.user_id)
        and not public.conquest_round_player_done(g, pl.user_id))
        and not exists (select 1 from public.conquest_sieges s join public.conquest_siege_players p on p.siege_id = s.id
            where s.game_id = g.id and s.status = 'open' and not public.dev_is_bot(p.user_id))
$$;

-- Dobývání každou minutu (volá tournament_tick: otevření aplikace, odesílání upozornění, pg_cron): boti ve všech rozehraných hrách i s odpověďmi
-- v bitvách a od bloku 109 také hry jen s lidmi, kterým vypršel čas nebo v nich zůstala bitva po termínu (aplikaci zrovna nikdo nemusí mít otevřenou).
-- Hry se zamykají podle id jako v conquest_lobby (jinak se dva souběžné běhy zablokují navzájem) a chyba jedné hry nezastaví ostatní, turnaje
-- ani upozornění.
create or replace function public.conquest_bots_tick() returns void
language plpgsql set search_path = public as $$
declare gid uuid; now_ts timestamptz := public.conquest_now();
begin
    for gid in select g.id from public.conquest_games g where g.status = 'running' and (g.ends_at <= now_ts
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

-- Koupit (přepisuje blok 58, nová podoba s p_rev): p_rev = verze nabídky, kterou hráč viděl (rev z nest_market_json); jiná = „Nabídka
-- se mezitím změnila.“ Jinak beze změny (zámek kupujícího, pak řádek nabídky; limit 5 koupí za den; zůstatek nest_market_wallet).
create or replace function public.nest_market_buy(p_id uuid, p_rev integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.nest_market; w jsonb; k text; n integer; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_id is null then raise exception 'Neplatná nabídka.' using errcode = '22023'; end if;
    -- Napřed zámek výměn (nest_swap_offer, blok 109): z jedněch peříček nejde naráz koupit i nabídnout výměnu
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
    perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.status = 'sold' and m.buyer_id = uid then return public.nest_market_json(m, uid); end if;
    if m.seller_id = uid then raise exception 'Vlastní nabídku koupit nejde.' using errcode = 'P0001'; end if;
    if public.is_blocked(uid, m.seller_id) then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.mode = 'auction' then
        raise exception '%', case when m.rev <> coalesce(p_rev, 0) then 'Nabídka se mezitím změnila.' else 'Tohle je dražba. Koupit jde jen příhozem.' end using errcode = 'P0001';
    end if;
    if m.status = 'sold' then raise exception 'Tohle už koupil někdo jiný.' using errcode = 'P0001'; end if;
    if not public.nest_market_live(m) then raise exception 'Nabídka už neplatí.' using errcode = 'P0001'; end if;
    if m.rev <> coalesce(p_rev, 0) then
        raise exception '%', case when p_rev is null then 'Nabídka se mezitím změnila. Obnov aplikaci a zkus to znovu.' else 'Nabídka se mezitím změnila.' end using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_market x where x.buyer_id = uid and x.status = 'sold' and x.mode = 'fixed' and (x.done_at at time zone 'Europe/Prague')::date = d) >= 5 then
        raise exception 'Dnes už je koupených všech 5 nabídek. Další zítra.' using errcode = 'P0001';
    end if;
    if m.kind = 'mlady' and not public.nest_market_house(uid, m.payload -> 'c' ->> 'sp') then
        raise exception '%', case when m.payload -> 'c' ->> 'sp' = 'hyl' then 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.'
            else 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.' end using errcode = 'P0001';
    end if;
    w := public.nest_market_wallet(uid);
    if (w ->> 'f')::numeric < m.price_f then raise exception 'Na tohle nemáš dost peříček.' using errcode = 'P0001'; end if;
    for k, n in select e.key, (e.value #>> '{}')::integer from jsonb_each(public.nest_market_obj(m.price -> 'i')) e loop
        if coalesce((w -> 'i' ->> k)::numeric, 0) < n then raise exception 'Na tohle nemáš dost věcí v zásobě.' using errcode = 'P0001'; end if;
    end loop;
    update public.nest_market set status = 'sold', buyer_id = uid, done_at = now() where id = m.id returning * into m;
    return public.nest_market_json(m, uid);
end;
$$;

-- Přihodit (přepisuje blok 58, nová podoba s p_rev): jako koupě, verze nabídky musí sedět; jinak beze změny
create or replace function public.nest_market_bid(p_id uuid, p_amount integer, p_rev integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.nest_market; w jsonb; k text; n integer; mn integer; t timestamptz;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_id is null or p_amount is null or p_amount <= 0 or p_amount > 1000000 then raise exception 'Neplatný příhoz.' using errcode = '22023'; end if;
    -- Napřed zámek výměn (nest_swap_offer, blok 109): z jedněch peříček nejde naráz koupit i nabídnout výměnu
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
    perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.seller_id = uid then raise exception 'Do vlastní dražby přihodit nejde.' using errcode = 'P0001'; end if;
    if public.is_blocked(uid, m.seller_id) then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.mode <> 'auction' then
        raise exception '%', case when m.status = 'open' and m.rev <> coalesce(p_rev, 0) then 'Nabídka se mezitím změnila.' else 'Tohle není dražba.' end using errcode = 'P0001';
    end if;
    t := clock_timestamp();
    if m.status <> 'open' or m.ends_at <= t then raise exception 'Dražba už skončila.' using errcode = 'P0001'; end if;
    if m.rev <> coalesce(p_rev, 0) then
        raise exception '%', case when p_rev is null then 'Nabídka se mezitím změnila. Obnov aplikaci a zkus to znovu.' else 'Nabídka se mezitím změnila.' end using errcode = 'P0001';
    end if;
    if m.bidder_id = uid then raise exception 'Teď vedeš. Přihodit půjde, až tě někdo přehodí.' using errcode = 'P0001'; end if;
    if m.bid_f >= 1000000 then raise exception 'Výš už přihodit nejde.' using errcode = 'P0001'; end if;
    mn := least(1000000, case when m.bid_f > 0 then m.bid_f + greatest(10, ceil(m.bid_f * 5 / 100.0)::integer) else greatest(m.price_f, 10) end);
    if p_amount < mn then raise exception 'Příhoz musí být aspoň % peříček.', mn using errcode = 'P0001'; end if;
    if m.kind = 'mlady' and not public.nest_market_house(uid, m.payload -> 'c' ->> 'sp') then
        raise exception '%', case when m.payload -> 'c' ->> 'sp' = 'hyl' then 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.'
            else 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.' end using errcode = 'P0001';
    end if;
    w := public.nest_market_wallet(uid);
    if (w ->> 'f')::numeric < p_amount then raise exception 'Na takový příhoz nemáš.' using errcode = 'P0001'; end if;
    for k, n in select e.key, (e.value #>> '{}')::integer from jsonb_each(public.nest_market_obj(m.price -> 'i')) e loop
        if coalesce((w -> 'i' ->> k)::numeric, 0) < n then raise exception 'Na takový příhoz nemáš dost věcí v zásobě.' using errcode = 'P0001'; end if;
    end loop;
    insert into public.nest_market_bids (market_id, bidder_id, amount) values (m.id, uid, p_amount);
    update public.nest_market set bid_f = p_amount, bidder_id = uid, bids = bids + 1,
        ends_at = case when ends_at - t < interval '5 minutes' then greatest(ends_at, least(t + interval '5 minutes', ends_first + interval '24 hours')) else ends_at end
    where id = m.id returning * into m;
    return public.nest_market_json(m, uid);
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
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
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
            perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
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

-- 81: vzácní ptáci tukan obrovský a plameňák růžový (vzacne, malba) v katalogu Hnízda (nest_admin_catalog).
-- 82: legendární tvor Nága a Nefritové vejce (nefritove, legend: true) se vzorem Chrámová v katalogu Hnízda (nest_admin_catalog).
-- 83: běžní ptáci sýkora koňadra, kos černý, vrabec domácí, čáp bílý, vlaštovka obecná a kachna divoká (bezne, malba) v katalogu Hnízda.
-- 84: 16 nových tvarů a vzorů vzácných vejec (shapes, vzacne) v katalogu Hnízda (nest_admin_catalog).
-- 86: devět vzácných ptáků (papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara) v katalogu Hnízda (nest_admin_catalog).
-- 87: pořadí dne ve Vahách dne (minigame_results s hodnotou integer, hra 'vahy', minigame_is_best), viz blok 87.
-- 88: archiv denních her: chain_day_stats, minigame_board a minigame_friends čtou kterýkoli den od 1. 11. 2026 (dřív 30 dní), viz blok 88.
-- 89: legendární tvorové ohnivá salamandra (Magmatické vejce), kokatrice (Erbovní), wyverna (Safírové) a amfisbaena (Dvojhlavé vejce)
--     se vzory Solární, Královská, Astrální a Porcelánová v katalogu Hnízda (nest_admin_catalog).
-- 90: pořadí dne v hádankách Hádej, co jsem a Hádej, kde jsem (minigame_results s hrami 'hadej-co' a 'hadej-kde'), viz blok 90.
-- 91: speciální domovy tvorů: nest_domov_of, nest_domov_ids, nest_market_item a nest_market_house znají domovy, viz blok 91.
-- 92: Čistý den: tabulka clean_days, claim_clean_day a clean_days_list, odznak cisty-mesic (badge_catalog, badge_tiers), export_my_data
--     má 'ciste_dny', viz blok 92.
-- 93: super vzácní bezobratlí tvorové vážka (Vážčí vajíčko), světluška (Světélkující), tarantule (Pavoučí kokon), roháč (Dubové),
--     šnek (Šnečí), ruměnice (Ruměnicové), tesařík (Bukové) a goliáš (Goliášovo vejce) v katalogu Hnízda (nest_admin_catalog).
-- 94: nový speciální domov Starý kmen (kmen) pro tesaříka a roháče: nest_domov_of a nest_domov_ids v bloku 91 (změněné na místě).
-- 95: vzory super vzácných tvorů Sopečná (pterodaktyl), Polární (tučňák), Plechová (robot), Bažantí (raptor), Příbojová (albatros),
--     Kraslicová (slepice), Žirafí (pštros), Svítivá (ptakopysk), Perníková (hýl) a Paprsčitá (želvička) v katalogu Hnízda
--     (nest_admin_catalog, barvy druhu).
-- 96: pestré dárky za Čistý den (clean_day_gifts: peříčka, materiál, posilovače, babička sova, ozdoba) a balíčky dne (clean_day_pack_kind:
--     Pískový jen s běžnými kartami bez vejce, milníky 60, 120 a 360 čistých dnů v řadě); clean_days má v, items a pk, viz blok 96.
-- 97: vzácní plazi užovka stromová (uzovka) a varan krajkový (varan) a super vzácná ježura (jezura, Bodlinkové vejce) v katalogu
--     Hnízda (nest_admin_catalog) a jejich domovy v nest_domov_of (užovka Kamenná zídka, varan a ježura Australský potok), blok 91
--     změněný na místě.
-- 98: nový speciální domov Blahovičníkový háj (haj) pro varana a ježuru: nest_domov_of a nest_domov_ids v bloku 91 (změněné na místě)
--     a vzor Pastelková (pastelkova) ježury v katalogu Hnízda (nest_admin_catalog, barvy druhu).
-- 99: čtyři běžné sovy ze světa v katalogu Hnízda (nest_admin_catalog): sýček králičí (kralici), výr virginský (virginsky), puštík
--     brýlatý (brylaty) a výreček americký (americky, s formou Šedá).
-- 100: osm běžných ptáků v katalogu Hnízda (nest_admin_catalog, malba): červenka obecná (cervenka), stehlík obecný (stehlik), sojka
--     obecná (sojka), straka obecná (straka), strakapoud velký (strakapoud), holub hřivnáč (holub), brhlík lesní (brhlik) a poštolka
--     obecná (postolka).
-- 101: devět bezobratlých ze super vzácných mezi vzácné v katalogu Hnízda (nest_admin_catalog): beruska, vazka, svetluska, tarantule,
--     rohac, snek, rumenice, tesarik a golias mají barvy jako ostatní vzácní i s Měsíční, beruška dál i Zlatotečku a Vitrážovou.
--     Jejich starší vejce (jantarove, vazci, svetelkujici, kokon, dubove, sneci, rumenicove, bukove, goliasovo) zůstávají super vzácná,
--     takže vejce, tvorové i nabídky v Burze, které hráči mají, se nemění.
-- 102: Karetní duel proti lidem (tabulky a funkce duel_*), pozvánka na duel v upozorněních (push_pending, push_mark), duel v exportu dat
--     (export_my_data), důvod nahlášení Jméno tvora a číslo hry u nahlášení (player_reports), viz blok 102. Hrát smí zatím jen dev_admins
--     a zkušební účty (duel_settings). Dál rámečky ligy duelu a deset nových (unlock_catalog, unlock_ok), sprostá slova ve jménech
--     (slova_spatne: přezdívka, název skupiny, jméno tvora pro ostatní) a oprava limitu tří her za týden v lize výzev (rate_challenge).
-- 103: míchání balíčků před Odvetou v Karetním duelu proti lidem (duel_rematch s p_michat, duel_rematch_ready, duel_rematch_leave, sloupce
--     mix_until, seed, again_mix, again_new a left_at) a sprosté psané odpovědi, které v Rozpisu otázek vidí jen jejich autor (answer_shown
--     v challenge_details, tournament_details a daily_quiz_details), viz blok 103.
-- 104: naplánovaný dárek od Mudrlanta (nest_admin_grants.deliver_at, dev_nest_grant s p_when): do času doručení o něm hráč neví (schránka,
--     přijetí, upozornění na telefon, export_my_data), správce ho vidí v přehledu nahoře a může ho stáhnout, viz blok 104. Dárek i Burza
--     od Mudrlanta navíc umí skutečné vejce druhu (re), všech 12 balíčků karet a tvory v balíčku věcí (nest_admin_item, nest_admin_box).
-- 105: ochrana série a pomůcky (Dobývání, Řetězovka, Boss) v dárku od Mudrlanta (nest_admin_box verze 4): připíše je server při přijetí
--     (nest_gift_claim, player_item_grants s klíčem gift:<id dárku>, profiles.rewards), co se nevejde, zůstane ve schránce, viz blok 105.
-- 106: dárek v obalu s vlastní scénou (Vánoční) jen pro aplikaci, která scénu umí (nest_gift_inbox s p_app, starší vidí zástupce), a úprava
--     nepřijatého dárku od Mudrlanta (dev_nest_grant_edit, sloupce edits, edited_at a edited_by), viz blok 106.
-- 107: nic se cestou mezi hráči neztratí: tvor, který už odešel k jinému hráči, nejde nabídnout podruhé ani po ztracené odpovědi
--     (nest_market_busy, nest_left_after), první vejce dvou hráčů se nepletou (nest_same_creature), schránky darů a výměn vrací nevyřízené
--     bez limitu 60 dnů (nest_gift_inbox, nest_trade_inbox, nest_card_inbox, nest_swap_inbox) a po smazání účtu se druhé straně
--     nabídky uzavřou (nest_closed, nest_close_account), export_my_data má 'hnizdo_uzavrene', viz blok 107. Karetní duel: hry nad limit
--     se do počtu her a výher nepřidají, pauza jen za hry s cizím soupeřem, zámek při potvrzení (duel_*, 98.28).
-- 108: čtyři noví realističtí tvorové havran polní (běžný), krkavec velký, kareta obrovská a chobotnice karibská (vzácní, laguna)
--     v nest_admin_catalog() a nest_domov_of().
-- 109: kontrola Dobývání (docs/DOBYVANI-KONTROLA.md): odměna se vrací, dokud ji aplikace nepotvrdí (conquest_claim s confirm, conquest_claim_ack,
--     unclaimed v conquest_lobby), nejvýš tři hry s odměnou denně, hra ve dvou aspoň 20 minut, XP podle průměru botů, shodu rozhodnou vyhrané bitvy
--     (conquest_rewards_settle, conquest_reward_rule, conquest_battles_won), vyřazený smí hru opustit (conquest_quit), správce lobby smí odebrat
--     hráče (conquest_kick), férovější domovy (conquest_homes), blokovaní hráči se ve veřejné hře nepotkají (conquest_entry_block), pořadí zámků
--     bez uváznutí (conquest_player_lock), útok jen bitvou, upozornění „hra začala“ (conquest_start_push_items) místo „Útok na tvé území“.
--     Hnízdo: nákup, příhoz, sázka a výměna mají společný zámek, z jedněch peříček nejde zaplatit dvakrát.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 109 $$;
