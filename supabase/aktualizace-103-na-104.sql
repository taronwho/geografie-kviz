-- Aktualizace databáze ze schématu 103 na 104 (23. 12. 2026): naplánovaný dárek od Mudrlanta (docs/sovicka/34b-mudrlant.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 103:
-- - nest_admin_grants: sloupec deliver_at (čas doručení, null = přišel hned),
-- - dev_nest_grant má novou podobu s p_when (den a čas v pražském čase), starší podoby zůstávají a posílají hned,
-- - nest_gift_inbox, nest_gift_claim, nest_gift_decline, nest_gift_push_items a export_my_data: o naplánovaném dárku se hráč do času doručení nedozví,
-- - dev_nest_mudrlant: naplánované dárky nahoře s časem doručení,
-- - pomocné funkce nest_admin_grant_here, nest_admin_grant_plan a nest_admin_days_on, nest_admin_grant_json s časem doručení, verze schématu 104.
-- Uložená data se nemění a nic se nemaže. Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 104.

-- Export: všechna data hráče na serveru jako jeden JSON (aplikace ho nabídne ke stažení)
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
        -- Dárky od Mudrlanta (schéma 60): přijaté i nepřijaté, bez správce, který je poslal. Naplánovaný (schéma 104) až od času doručení
        'hnizdo_od_mudrlanta', coalesce((select jsonb_agg(to_jsonb(a) - 'admin_id' - 'deliver_at' || jsonb_build_object('created_at', coalesce(a.deliver_at, a.created_at))
            order by coalesce(a.deliver_at, a.created_at)) from public.nest_admin_grants a where a.to_id = uid and public.nest_admin_grant_here(a)), '[]'::jsonb),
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

-- ===== 104: Naplánovaný dárek od Mudrlanta (docs/sovicka/34b-mudrlant.md) — ZAČÁTEK BLOKU =====
-- Přání správce (23. 12. 2026): „Šlo by nastavit aby dárek od Mudrlanta mohl mít odložený odeslání... Že bych prostě nastavil kdy jakej den
-- v kolik hodin danému hráči přijde?“ Dárek má navíc čas doručení deliver_at (null = přišel hned jako dřív). Navazuje na bloky 60, 63, 68
-- a 70, jde spustit opakovaně a uložené dárky nemění.
-- • Do času doručení hráč o dárku neví: není ve schránce (nest_gift_inbox), v upozornění na telefon (nest_gift_push_items) ani v exportu dat
--   (export_my_data) a přijmout či odmítnout nejde (stejná hláška jako u dárku, který neexistuje).
-- • Od času doručení je to obyčejný dárek. created_at pro hráče je čas doručení (řazení, 3denní okno upozornění, nejnovější dárek) a že byl
--   naplánovaný, se hráč nedozví. Dárek stažený před doručením pro něj nikdy nebyl.
-- • Denní limit 50 a 50 nevyzvednutých u příjemce platí i pro naplánované, podle dne zadání (created_at v tabulce se nemění).
alter table public.nest_admin_grants add column if not exists deliver_at timestamptz;

-- Přišel už dárek k hráči? Bez času doručení ano, jinak až od něj; stažený před doručením nepřišel nikdy
create or replace function public.nest_admin_grant_here(a public.nest_admin_grants) returns boolean
language sql stable set search_path = public as $$
    select a.deliver_at is null or (a.deliver_at <= now() and (a.status <> 'cancelled' or a.done_at >= a.deliver_at))
$$;

-- Kdy dárek přijde, jen pro správce: planned = teprve přijde, when = den a čas doručení v pražském čase (RRRR-MM-DDTHH:MM, null = hned)
create or replace function public.nest_admin_grant_plan(a public.nest_admin_grants) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('planned', a.status = 'sent' and coalesce(a.deliver_at > now(), false),
        'when', to_char(a.deliver_at at time zone 'Europe/Prague', 'YYYY-MM-DD"T"HH24:MI'))
$$;

-- Dny v obsahu dárku posunuté o n dní dopředu: vejce či tvor naplánovaný dnes na Štědrý den má den získání, vylíhnutí i karty Štědrý den, jako
-- by ho správce poslal až tehdy. Bez posunu by přišel starší (Máš ho od, potřeby mladého tvora) a prozradil den zadání. Dny jdou od
-- nejpozdějšího, ať se posunutý den neposune znovu
create or replace function public.nest_admin_days_on(p jsonb, n integer) returns jsonb
language plpgsql immutable set search_path = public as $$
declare t text := p::text; d date;
begin
    if p is null or coalesce(n, 0) <= 0 then return p; end if;
    for d in select distinct public.nest_admin_day(to_jsonb(m.v[1])) as x from regexp_matches(t, '"(\d{4}-\d{2}-\d{2})"', 'g') as m (v)
        where public.nest_admin_day(to_jsonb(m.v[1])) is not null order by x desc loop
        t := replace(t, '"' || to_char(d, 'YYYY-MM-DD') || '"', '"' || to_char(d + n, 'YYYY-MM-DD') || '"');
    end loop;
    return t::jsonb;
end;
$$;

-- Dárek od Mudrlanta ve schránce (přepisuje blok 70): created_at = kdy dárek přišel
create or replace function public.nest_admin_grant_json(a public.nest_admin_grants) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', a.id, 'key', a.creature_id, 'creature', a.creature_id, 'kind', a.kind, 'status', a.status,
        'created_at', coalesce(a.deliver_at, a.created_at), 'done_at', a.done_at, 'payload', a.payload,
        'from', 'Mudrlant', 'from_id', null, 'from_avatar', '🦉', 'from_color', null,
        'to', (select p.display_name from public.profiles p where p.id = a.to_id), 'to_id', a.to_id,
        'system', true, 'note', a.note, 'young', a.kind = 'mlady', 'wrap', a.wrap)
$$;

-- Schránka dárků (přepisuje blok 60): naplánovaný dárek od Mudrlanta až od času doručení
create or replace function public.nest_gift_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.created_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'sent' and n.created_at > now() - interval '30 days' and not public.is_blocked(uid, n.from_id)
            union all select public.nest_admin_grant_json(a), coalesce(a.deliver_at, a.created_at), a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'sent' and public.nest_admin_grant_here(a)) x), '[]'::jsonb),
        'got', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.done_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'claimed' and n.done_at > now() - interval '60 days'
            union all select public.nest_admin_grant_json(a), a.done_at, a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'claimed' and a.done_at > now() - interval '60 days') x), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_gift_json(n) order by n.created_at) from public.nest_gifts n
            where n.from_id = uid and n.created_at > now() - interval '60 days'), '[]'::jsonb),
        'back', coalesce((select jsonb_agg(public.nest_gift_json(n) order by n.created_at) from public.nest_gifts n
            where n.from_id = uid and (n.status = 'declined' or (n.status = 'sent' and n.created_at <= now() - interval '30 days')
                or (n.status = 'returned' and n.done_at > now() - interval '60 days'))), '[]'::jsonb),
        'today', (select count(*) from public.nest_gifts n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'limit', 3);
end;
$$;

-- Přijmout dárek (přepisuje blok 60): naplánovaný dárek před doručením a dárek stažený před doručením pro hráče neexistuje
create or replace function public.nest_gift_claim(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; a public.nest_admin_grants;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.nest_gifts n where n.id = p_id for update;
    if not found then
        select * into a from public.nest_admin_grants x where x.id = p_id for update;
        if not found or a.to_id <> uid or not public.nest_admin_grant_here(a) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        if a.status = 'claimed' then return public.nest_admin_grant_json(a); end if;
        if a.status = 'cancelled' then raise exception 'Mudrlant si dárek vzal zpět.' using errcode = 'P0001'; end if;
        if a.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
        update public.nest_admin_grants set status = 'claimed', done_at = now() where id = a.id returning * into a;
        return public.nest_admin_grant_json(a);
    end if;
    if uid not in (g.from_id, g.to_id) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
    if g.to_id = uid then
        if g.status = 'claimed' then return public.nest_gift_json(g); end if;
        if g.status <> 'sent' or g.created_at <= now() - interval '30 days' then raise exception 'Dárek se už vrátil dárci.' using errcode = 'P0001'; end if;
        if public.is_blocked(uid, g.from_id) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        update public.nest_gifts set status = 'claimed', done_at = now() where id = g.id returning * into g;
        return public.nest_gift_json(g);
    end if;
    if g.status = 'returned' then return public.nest_gift_json(g); end if;
    if not (g.status = 'declined' or (g.status = 'sent' and g.created_at <= now() - interval '30 days')) then
        raise exception 'Dárek je ještě na cestě.' using errcode = 'P0001';
    end if;
    update public.nest_gifts set status = 'returned', done_at = now() where id = g.id returning * into g;
    return public.nest_gift_json(g);
end;
$$;

-- Odmítnout dárek (přepisuje blok 60): naplánovaný jako u přijetí
create or replace function public.nest_gift_decline(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; a public.nest_admin_grants;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.nest_gifts n where n.id = p_id for update;
    if not found then
        select * into a from public.nest_admin_grants x where x.id = p_id for update;
        if not found or a.to_id <> uid or not public.nest_admin_grant_here(a) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        if a.status = 'declined' then return public.nest_admin_grant_json(a); end if;
        if a.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
        update public.nest_admin_grants set status = 'declined', done_at = now() where id = a.id returning * into a;
        return public.nest_admin_grant_json(a);
    end if;
    if g.to_id <> uid then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
    if g.status = 'declined' then return public.nest_gift_json(g); end if;
    if g.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
    update public.nest_gifts set status = 'declined', done_at = now() where id = g.id returning * into g;
    return public.nest_gift_json(g);
end;
$$;

-- Upozornění na dárek (přepisuje blok 63): dárek od Mudrlanta až od času doručení, od kterého běží i 3 dny upozornění a pořadí dárků.
-- push_kick běží každou minutu, takže upozornění odejde do pár minut po čase doručení, v nočním klidu (21–7) ráno od 7:00
create or replace function public.nest_gift_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    with g as (
        select a.to_id as uid, a.id, coalesce(a.deliver_at, a.created_at) as created_at, 'Mudrlant'::text as who
        from public.nest_admin_grants a
        where a.status = 'sent' and public.nest_admin_grant_here(a) and coalesce(a.deliver_at, a.created_at) > now() - interval '3 days'
        union all
        select n.to_id, n.id, n.created_at,
            coalesce((select case when char_length(p.display_name) between 1 and 24 and p.display_name !~ '[[:cntrl:]<>&"\\{}]' then p.display_name end
                from public.profiles p where p.id = n.from_id), 'kamarád')
        from public.nest_gifts n
        where n.status = 'sent' and n.created_at > now() - interval '3 days'
    ), per as (
        select g.uid, count(*)::integer as n,
            (array_agg(g.id order by g.created_at desc, g.id desc))[1] as last_id,
            (array_agg(g.who order by g.created_at desc, g.id desc))[1] as last_who,
            max(g.created_at) as last_at
        from g group by g.uid
    )
    select p.uid, 'gift'::text,
        case when p.n = 1 then 'Máš dárek v Hnízdě'
            else 'Máš ' || p.n || case when p.n between 2 and 4 then ' dárky' else ' dárků' end || ' v Hnízdě' end,
        case when p.n = 1 then 'Od: ' || p.last_who || '. Přijmeš ho v Burze mezi dárky.'
            else 'Čekají v Burze mezi dárky. Nejnovější od: ' || p.last_who || '.' end,
        './?hnizdo=dary'::text,
        'gift:new:' || p.uid || ':' || p.last_id,
        to_char(p.last_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS')
    from per p
    join public.profiles me on me.id = p.uid and me.push_hnizdo
    where not public.dev_is_bot(p.uid)
$$;

-- Dárek od Mudrlanta na zvolený den a čas (jen dev_admins): p_when = 'RRRR-MM-DDTHH:MM' v pražském čase (server ho převede sám, na pásmu
-- telefonu nezáleží), null či prázdný = hned. Obsah, obal, limity a zápis jako dev_nest_grant s pěti parametry (blok 70), dny v obsahu se
-- posunou na den doručení. Hodina, která se při přechodu na letní čas přeskočí, se odmítne; při přechodu na zimní čas platí ta druhá.
-- Vrací dárek jako schránka a navíc planned a when (nest_admin_grant_plan)
create or replace function public.dev_nest_grant(p_to uuid, p_kind text, p_payload jsonb, p_note text, p_wrap text, p_when text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := btrim(coalesce(p_when, '')); l timestamp; t timestamptz; d date := (now() at time zone 'Europe/Prague')::date; g jsonb; a public.nest_admin_grants;
begin
    perform public.nest_admin_check();
    if w <> '' then
        begin
            if w ~ '^\d{4}-\d{2}-\d{2}[T ]([01]\d|2[0-3]):[0-5]\d$' then l := w::timestamp; end if;
        exception when others then
            l := null;
        end;
        if l is null then raise exception 'Vyber platný den a čas, kdy má dárek přijít.' using errcode = '22023'; end if;
        t := l at time zone 'Europe/Prague';
        if (t at time zone 'Europe/Prague') <> l then
            raise exception 'V tu hodinu se přechází na letní čas a hodiny ji přeskočí. Vyber jiný čas.' using errcode = '22023';
        end if;
        if t <= now() then raise exception 'Vybraný den a čas už byl. Vyber pozdější, nebo dárek pošli hned.' using errcode = '22023'; end if;
        if l::date > (d + interval '1 year')::date then raise exception 'Dárek jde naplánovat nejvýš rok dopředu.' using errcode = '22023'; end if;
    end if;
    g := public.dev_nest_grant(p_to, p_kind, p_payload, p_note, p_wrap);
    if t is not null then
        update public.nest_admin_grants x set deliver_at = t, payload = public.nest_admin_days_on(x.payload, l::date - d) where x.id = (g ->> 'id')::uuid;
    end if;
    select * into a from public.nest_admin_grants x where x.id = (g ->> 'id')::uuid;
    return public.nest_admin_grant_json(a) || public.nest_admin_grant_plan(a);
end;
$$;

-- Přehled pro správce (přepisuje blok 68): nahoře naplánované dárky (nejvýš 100) podle nejbližšího doručení, pak posledních 100 ostatních od
-- nejnovějšího (podle doručení). U každého dárku navíc planned a when
create or replace function public.dev_nest_mudrlant() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    perform public.nest_market_settle();
    return jsonb_build_object(
        'grants', coalesce((select jsonb_agg(public.nest_admin_grant_json(a) || public.nest_admin_grant_plan(a)
                || jsonb_build_object('admin', (select p.display_name from public.profiles p where p.id = a.admin_id)) order by a.deliver_at, a.id)
            from (select * from public.nest_admin_grants x where x.status = 'sent' and x.deliver_at > now() order by x.deliver_at, x.id limit 100) a), '[]'::jsonb)
            || coalesce((select jsonb_agg(public.nest_admin_grant_json(a) || public.nest_admin_grant_plan(a)
                || jsonb_build_object('admin', (select p.display_name from public.profiles p where p.id = a.admin_id))
                order by case when a.deliver_at <= now() then a.deliver_at else a.created_at end desc, a.id)
            from (select * from public.nest_admin_grants x where x.status <> 'sent' or x.deliver_at is null or x.deliver_at <= now()
                order by case when x.deliver_at <= now() then x.deliver_at else x.created_at end desc, x.id limit 100) a), '[]'::jsonb),
        'offers', coalesce((select jsonb_agg(public.nest_market_json(m, null) || jsonb_build_object('note', coalesce(x.note, ''), 'payload', m.payload,
                'admin', (select p.display_name from public.profiles p where p.id = x.admin_id),
                'buyer', (select p.display_name from public.profiles p where p.id = m.buyer_id),
                'bidder', (select p.display_name from public.profiles p where p.id = m.bidder_id),
                'editor', (select p.display_name from public.profiles p where p.id = x.edited_by),
                'edited_at', x.edited_at, 'edits', coalesce(x.edits, 0)) order by m.created_at desc, m.id)
            from (select * from public.nest_market y where y.system order by y.created_at desc, y.id limit 100) m
            left join public.nest_market_mudrlant x on x.market_id = m.id), '[]'::jsonb),
        'today_grants', (select count(*) from public.nest_admin_grants x where x.admin_id = uid and (x.created_at at time zone 'Europe/Prague')::date = d),
        'today_offers', (select count(*) from public.nest_market_mudrlant x where x.admin_id = uid and (x.created_at at time zone 'Europe/Prague')::date = d),
        'open_offers', (select count(*) from public.nest_market x where x.system and public.nest_market_live(x)),
        'limits', jsonb_build_object('grants_day', 50, 'pending', 50, 'offers_day', 50, 'offers_open', 200));
end;
$$;

revoke all on function public.nest_admin_grant_here(public.nest_admin_grants), public.nest_admin_grant_plan(public.nest_admin_grants),
    public.nest_admin_days_on(jsonb, integer), public.nest_admin_grant_json(public.nest_admin_grants), public.nest_gift_push_items() from public, anon, authenticated;
revoke all on function public.nest_gift_inbox(), public.nest_gift_claim(uuid), public.nest_gift_decline(uuid), public.dev_nest_mudrlant(),
    public.dev_nest_grant(uuid, text, jsonb, text, text, text) from public, anon;
grant execute on function public.nest_gift_inbox(), public.nest_gift_claim(uuid), public.nest_gift_decline(uuid), public.dev_nest_mudrlant(),
    public.dev_nest_grant(uuid, text, jsonb, text, text, text) to authenticated;
-- ===== 104: Naplánovaný dárek od Mudrlanta — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 104 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
