-- Aktualizace databáze ze schématu 141 na 142 (vstup do účtu: věk, podmínky, první přezdívka a doby uložení;
-- docs/sovicka/189-vstup-do-uctu.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 141. Stávající účty ani jejich data se nemění. Po spuštění: select schema_version(); musí vrátit 142.

-- ===== 142: Vstup do účtu: věk, podmínky a doby uložení =====
-- docs/sovicka/189-vstup-do-uctu.md. account_terms drží jen to, že hráč potvrdil věk aspoň 16 let a kterou verzi podmínek přijal. Datum
-- narození se na server neposílá. osobni_uklid() maže osobní údaje, kterým vypršela doba ze zásad (soukromi.html).
create table if not exists public.account_terms (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    version text not null,
    accepted_at timestamptz not null default now()
);
alter table public.account_terms drop constraint if exists account_terms_version_format;
alter table public.account_terms add constraint account_terms_version_format check (version ~ '^\d{4}-\d{2}-\d{2}$');
alter table public.account_terms enable row level security;
revoke all on public.account_terms from public, anon, authenticated;

-- Kterou verzi podmínek hráč přijal (null = ještě žádnou)
create or replace function public.my_terms() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
    if auth.uid() is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object('version', (select t.version from public.account_terms t where t.user_id = auth.uid()));
end;
$$;

-- Potvrzení věku a podmínek. Bez potvrzeného věku se nezapíše nic.
create or replace function public.accept_terms(p_version text, p_age_ok boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_age_ok is not true then raise exception 'Účet je od 16 let.' using errcode = '22023'; end if;
    if p_version is null or p_version !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Neplatná verze podmínek.' using errcode = '22023'; end if;
    insert into public.account_terms (user_id, version) values (uid, p_version)
    on conflict (user_id) do update set version = excluded.version, accepted_at = now() where account_terms.version < excluded.version;
    return public.my_terms();
end;
$$;

-- Nahlášený hráč: provozovatel (dev_admins) dostane upozornění na každé nevyřešené nahlášení z posledních 3 dnů. Vlastní nahlášení taky,
-- ať jde cesta vyzkoušet. Jména v textu nejsou, najde je ve vývojářském režimu.
create or replace function public.report_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    select a.user_id, 'report'::text, 'Nahlášený hráč'::text,
        case r.reason when 'prezdivka' then 'Důvod: přezdívka.' when 'obrazek' then 'Důvod: obrázek.' when 'jmeno' then 'Důvod: jméno tvora.'
            when 'podvadeni' then 'Důvod: podvádění.' when 'obtezovani' then 'Důvod: obtěžování.' else 'Jiný důvod.' end || ' Podívej se na nahlášení ve vývojářském režimu.',
        './'::text, 'rep:' || r.id || ':' || a.user_id, r.created_at::text
    from public.player_reports r cross join public.dev_admins a
    where r.resolved_at is null and r.created_at > now() - interval '3 days'
$$;

-- Doby uložení ze zásad: hlášení o technických chybách 90 dní, nahlášení hráčů a otázek rok, ochrana statistik 2 hodiny, záznamy
-- o odeslaných upozorněních 14 dní. Vrací, kolik řádků smazal.
create or replace function public.osobni_uklid() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; total integer := 0;
begin
    delete from public.client_errors where created_at < now() - interval '90 days'; get diagnostics n = row_count; total := total + n;
    delete from public.player_reports where created_at < now() - interval '1 year'; get diagnostics n = row_count; total := total + n;
    delete from public.question_reports where created_at < now() - interval '1 year'; get diagnostics n = row_count; total := total + n;
    delete from public.answer_stats_limits where window_start < now() - interval '1 hour'; get diagnostics n = row_count; total := total + n;
    delete from public.push_sent where sent_at < now() - interval '14 days'; get diagnostics n = row_count; total := total + n;
    return total;
end;
$$;

revoke all on function public.my_terms(), public.accept_terms(text, boolean), public.report_push_items(), public.osobni_uklid() from public, anon, authenticated;
grant execute on function public.my_terms(), public.accept_terms(text, boolean) to authenticated;
do $$ begin
    if to_regnamespace('cron') is not null then execute $q$select cron.schedule('osobni-uklid', '37 * * * *', 'select public.osobni_uklid()')$q$; end if;
exception when others then raise notice 'Úklid osobních údajů se do pg_cron nezapsal: %', sqlerrm;
end $$;
-- ===== 142: Vstup do účtu: věk, podmínky a doby uložení — KONEC BLOKU =====

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    begin
        insert into public.profiles (id, display_name) values (new.id, public.unique_display_name('Hráč ' || (1000 + floor(random() * 9000))::int)) on conflict (id) do nothing;
    exception when unique_violation then
        -- souběžná registrace se stejným číslem: jiná náhodná přezdívka, registrace se nikdy nezablokuje
        insert into public.profiles (id, display_name) values (new.id, 'Hráč ' || substr(md5(new.id::text), 1, 8)) on conflict (id) do nothing;
    end;
    return new;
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
        union all
        -- (m) „Nahlášený hráč“ provozovateli (druh 'report', klíč rep:), blok 142
        select c.user_id, c.kind, c.title, c.body, c.url, c.dedupe_key, c.sort_at from public.report_push_items() c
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
            when 'cqs' then 'conquest_start' when 'cqd' then 'conquest_defend' when 'tsp' then 'tournament_special' when 'nest' then 'nest' when 'gift' then 'gift' when 'dui' then 'duel_invite' when 'rep' then 'report' end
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

create or replace function public.question_reports_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(*) from public.question_reports where user_id = new.user_id and created_at > now() - interval '24 hours') >= 20 then
        raise exception 'Dnes už od tebe přišlo hodně hlášení. Zkus to zítra.' using errcode = 'P0001';
    end if;
    return new;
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
        'hnizdo_prani', coalesce((select jsonb_agg(jsonb_build_object('tvor', w.text, 'pridano', w.created_at) order by w.id) from public.nest_wishes w where w.user_id = uid), '[]'::jsonb),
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
        'souhlas', (select jsonb_build_object('podminky', x.version, 'potvrzeno', x.accepted_at) from public.account_terms x where x.user_id = uid),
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
        -- Dárky od Mudrlanta (schéma 60): přijaté i nepřijaté, bez správce, který je poslal. Naplánovaný (schéma 104) až od času doručení
        'hnizdo_od_mudrlanta', coalesce((select jsonb_agg(to_jsonb(a) - 'admin_id' - 'deliver_at' || jsonb_build_object('created_at', coalesce(a.deliver_at, a.created_at))
            order by coalesce(a.deliver_at, a.created_at)) from public.nest_admin_grants a where a.to_id = uid and public.nest_admin_grant_here(a)), '[]'::jsonb),
        -- Výměna čehokoliv s přáteli (schéma 69): nabídky odeslané i přijaté
        'hnizdo_vymeny_cehokoliv', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from public.nest_swaps s where s.from_id = uid or s.to_id = uid), '[]'::jsonb),
        -- Víkendový kvíz (schéma 73, tabulka na konci souboru): moje výsledky po víkendech (pátek)
        'vikendovy_kviz', coalesce((select jsonb_agg(to_jsonb(w) order by w.friday) from public.weekend_quiz_results w where w.user_id = uid), '[]'::jsonb)
    )
    -- Dary a výměny s hráčem, který si smazal účet (schéma 107): to, co se mi z nich ještě vrací nebo ke mně jde
    || jsonb_build_object('hnizdo_uzavrene', coalesce((select jsonb_agg(to_jsonb(z) - 'user_id' order by z.created_at) from public.nest_closed z where z.user_id = uid), '[]'::jsonb))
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

create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); auth_removed boolean := true;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if exists (select 1 from public.tournament_entries e join public.tournaments t on t.id = e.tournament_id
               where e.user_id = uid and t.status = 'running' and e.status = 'playing') then
        raise exception 'Právě hraješ turnaj. Účet půjde smazat, až z turnaje vypadneš nebo skončí.';
    end if;
    delete from public.push_sent where user_id = uid;
    delete from public.profiles where id = uid;
    begin
        delete from auth.users where id = uid;
    exception when insufficient_privilege then
        auth_removed := false;
        insert into public.profiles (id, display_name) values (uid, 'Hráč ' || substr(md5(uid::text), 1, 8)) on conflict (id) do nothing;
    end;
    return auth_removed;
end;
$$;

create or replace function public.on_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    new.created_at := now();
    new.resolved_at := null;
    new.note := nullif(btrim(regexp_replace(coalesce(new.note, ''), '[[:cntrl:]]', ' ', 'g')), '');
    if (select count(*) from public.player_reports where reporter = new.reporter and created_at > now() - interval '1 day') >= 10 then
        raise exception 'Pro dnešek je nahlášených hráčů už moc. Zkus to zítra.' using errcode = 'P0001';
    end if;
    return new;
end;
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 142 $$;
