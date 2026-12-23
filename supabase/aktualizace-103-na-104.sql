-- Aktualizace databáze ze schématu 103 na 104 (23. 12. 2026): dárek od Mudrlanta na zvolený čas a širší obsah dárků
-- (docs/sovicka/34b-mudrlant.md). Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“).
-- Tenhle soubor obsahuje jen změny oproti schématu 103:
-- - nest_admin_grants: sloupec deliver_at (čas doručení, null = přišel hned),
-- - dev_nest_grant má novou podobu s p_when (den a čas v pražském čase), starší podoby zůstávají a posílají hned,
-- - nest_gift_inbox, nest_gift_claim, nest_gift_decline, nest_gift_push_items, nest_admin_grant_json a export_my_data: o naplánovaném
--   dárku se hráč do času doručení nedozví, potom je to obyčejný dárek,
-- - dev_nest_mudrlant: naplánované dárky nahoře s časem doručení,
-- - nové pomocné funkce nest_admin_grant_here, nest_admin_grant_plan a nest_admin_days_on,
-- - nest_admin_catalog a nest_admin_item: skutečné vejce druhu (re),
-- - nest_admin_pack_types, nest_admin_pack a kontrola nest_market_pack: všech 12 typů balíčků karet,
-- - nest_admin_box a kontrola nest_market_box: v balíčku i tvorové (verze 3),
-- - nest_market_find: hledání najde všech 12 typů balíčků karet a tvora v balíčku věcí, verze schématu 104.
-- Uložená data se nemění a nic se nemaže. Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 104.

-- Export dat hráče: naplánovaný dárek od Mudrlanta až od času doručení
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

-- Obsah dárků a nabídek od Mudrlanta: skutečná vejce, všechny balíčky karet, tvorové v balíčku věcí
create or replace function public.nest_admin_catalog() returns jsonb
language sql immutable set search_path = public as $$
    select jsonb_build_object(
        'species', (select jsonb_object_agg(s.id, jsonb_build_object('tier', s.tier, 'adult', s.adult, 'season', s.season, 'legend', s.legend,
                'colors', case s.pal when 'sova' then '["puvodni"]'::jsonb || s.extra || '["mesicni"]'::jsonb
                    when 'malba' then b.c14 || s.extra || '["mesicni"]'::jsonb else b.c14 || s.extra end))
            from (select '["puvodni", "pulnocni", "mechova", "koralova", "levandulova", "slunecna", "mandarinkova", "tyrkysova", "ruzova",
                "cokoladova", "popelava", "rubinova", "ledova", "zlata"]'::jsonb as c14) b,
            (values ('sycek', 'bezne', 70, 'sova', '[]'::jsonb, false, false), ('pustik', 'bezne', 70, 'sova', '["seda", "rezava"]', false, false),
                ('palena', 'bezne', 70, 'sova', '["tmavoprsa"]', false, false), ('kalous', 'bezne', 70, 'sova', '[]', false, false),
                ('pustovka', 'bezne', 70, 'sova', '[]', false, false), ('vyrecek', 'bezne', 70, 'sova', '["seda", "rezava"]', false, false),
                ('kulisek', 'bezne', 70, 'sova', '[]', false, false), ('kralici', 'bezne', 70, 'sova', '[]', false, false),
                ('virginsky', 'bezne', 70, 'sova', '[]', false, false), ('brylaty', 'bezne', 70, 'sova', '[]', false, false),
                ('americky', 'bezne', 70, 'sova', '["seda"]', false, false), ('sykora', 'bezne', 70, 'malba', '[]', false, false),
                ('kos', 'bezne', 70, 'malba', '[]', false, false), ('vrabec', 'bezne', 70, 'malba', '[]', false, false),
                ('cap', 'bezne', 70, 'malba', '[]', false, false), ('vlastovka', 'bezne', 70, 'malba', '[]', false, false),
                ('kachna', 'bezne', 70, 'malba', '[]', false, false), ('cervenka', 'bezne', 70, 'malba', '[]', false, false),
                ('stehlik', 'bezne', 70, 'malba', '[]', false, false), ('sojka', 'bezne', 70, 'malba', '[]', false, false),
                ('straka', 'bezne', 70, 'malba', '[]', false, false), ('strakapoud', 'bezne', 70, 'malba', '[]', false, false),
                ('holub', 'bezne', 70, 'malba', '[]', false, false), ('brhlik', 'bezne', 70, 'malba', '[]', false, false),
                ('postolka', 'bezne', 70, 'malba', '[]', false, false), ('rousny', 'vzacne', 70, 'sova', '[]', false, false),
                ('belavy', 'vzacne', 70, 'sova', '["tmava"]', false, false), ('krahujova', 'vzacne', 70, 'sova', '[]', false, false),
                ('snezna', 'vzacne', 70, 'sova', '[]', false, false), ('bradaty', 'vzacne', 70, 'sova', '[]', false, false),
                ('vyr', 'vzacne', 70, 'sova', '[]', false, false), ('blakiston', 'vzacne', 70, 'malba', '[]', false, false),
                ('trpaslici', 'vzacne', 70, 'malba', '[]', false, false), ('lednacek', 'vzacne', 70, 'malba', '[]', false, false),
                ('tukan', 'vzacne', 70, 'malba', '[]', false, false), ('plamenak', 'vzacne', 70, 'malba', '[]', false, false),
                ('papuchalk', 'vzacne', 70, 'malba', '[]', false, false), ('kivi', 'vzacne', 70, 'malba', '[]', false, false),
                ('pav', 'vzacne', 70, 'malba', '[]', false, false), ('kolibrik', 'vzacne', 70, 'malba', '[]', false, false),
                ('husa', 'vzacne', 70, 'malba', '[]', false, false), ('labut', 'vzacne', 70, 'malba', '[]', false, false),
                ('pelikan', 'vzacne', 70, 'malba', '[]', false, false), ('kakadu', 'vzacne', 70, 'malba', '[]', false, false),
                ('ara', 'vzacne', 70, 'malba', '[]', false, false),
                ('chameleon', 'vzacne', 70, 'malba', '[]', false, false), ('jesterka', 'vzacne', 70, 'malba', '[]', false, false),
                ('uzovka', 'vzacne', 70, 'malba', '[]', false, false), ('varan', 'vzacne', 70, 'malba', '[]', false, false),
                ('beruska', 'vzacne', 70, 'malba', '["zlatotecka", "vitrazova"]', false, false),
                ('vazka', 'vzacne', 70, 'malba', '[]', false, false), ('svetluska', 'vzacne', 70, 'malba', '[]', false, false),
                ('tarantule', 'vzacne', 70, 'malba', '[]', false, false), ('rohac', 'vzacne', 70, 'malba', '[]', false, false),
                ('snek', 'vzacne', 70, 'malba', '[]', false, false), ('rumenice', 'vzacne', 70, 'malba', '[]', false, false),
                ('tesarik', 'vzacne', 70, 'malba', '[]', false, false), ('golias', 'vzacne', 70, 'malba', '[]', false, false),
                ('dracek', 'super', 70, 'super', '["kostliva"]', false, false), ('fenix', 'super', 70, 'super', '["duhova"]', false, false),
                ('axolotl', 'super', 70, 'super', '["hvezdna"]', false, false), ('tucnak', 'super', 70, 'super', '["polarni"]', false, false),
                ('robot', 'super', 70, 'super', '["plechova"]', false, false), ('raptor', 'super', 70, 'super', '["bazanti"]', false, false),
                ('pterodaktyl', 'super', 70, 'super', '["sopecna"]', false, false), ('albatros', 'super', 70, 'super', '["pribojova"]', false, false),
                ('slepice', 'super', 70, 'super', '["kraslicova"]', false, false), ('pstros', 'super', 70, 'super', '["zirafi"]', false, false),
                ('ptakopysk', 'super', 70, 'super', '["svitiva"]', false, false), ('hyl', 'super', 22, 'super', '["pernikova"]', true, false),
                ('zelvicka', 'super', 70, 'super', '["paprscita"]', true, false), ('noh', 'super', 70, 'super', '["bourkova"]', false, true),
                ('hipogryf', 'super', 70, 'super', '["jezdec"]', false, true), ('krtnik', 'super', 70, 'super', '["voskova"]', false, true),
                ('naga', 'super', 70, 'super', '["chramova"]', false, true),
                ('salamandra', 'super', 70, 'super', '["solarna"]', false, true),
                ('kokatrice', 'super', 70, 'super', '["kralovska"]', false, true),
                ('wyverna', 'super', 70, 'super', '["astralni"]', false, true),
                ('amfisbaena', 'super', 70, 'super', '["porcelanova"]', false, true),
                ('jezura', 'super', 70, 'super', '["pastelkova"]'::jsonb, false, false))
                as s (id, tier, adult, pal, extra, season, legend)),
        'shapes', '{"ovalne-hladke": {"tier": "bezne"}, "kulate-hladke": {"tier": "bezne"}, "velke-hladke": {"tier": "bezne"},
            "protahle-hladke": {"tier": "bezne"}, "ovalne-kropenate": {"tier": "vzacne"}, "kulate-kropenate": {"tier": "vzacne"},
            "velke-kropenate": {"tier": "vzacne"}, "ovalne-pruhovane": {"tier": "vzacne"}, "ovalne-mramorovane": {"tier": "vzacne"},
            "protahle-kropenate": {"tier": "vzacne"}, "kulate-pruhovane": {"tier": "vzacne"}, "velke-pruhovane": {"tier": "vzacne"},
            "protahle-pruhovane": {"tier": "vzacne"}, "kulate-mramorovane": {"tier": "vzacne"}, "velke-mramorovane": {"tier": "vzacne"},
            "protahle-mramorovane": {"tier": "vzacne"}, "ovalne-vlnkovane": {"tier": "vzacne"}, "kulate-puntikate": {"tier": "vzacne"},
            "ovalne-klikate": {"tier": "vzacne"}, "ovalne-hvezdickove": {"tier": "vzacne"}, "ovalne-kvetinove": {"tier": "vzacne"},
            "ovalne-listkove": {"tier": "vzacne"}, "ovalne-kosoctverne": {"tier": "vzacne"}, "ovalne-spiralove": {"tier": "vzacne"},
            "velke-srdickove": {"tier": "vzacne"},
            "ovalne-krystalove": {"tier": "vzacne"}, "ovalne-mrazive": {"tier": "vzacne"}, "ovalne-perlove": {"tier": "vzacne"},
            "ovalne-krajkove": {"tier": "vzacne"}, "ovalne-vitrazove": {"tier": "vzacne"}, "kulate-hvezdne": {"tier": "vzacne"},
            "ovalne-pavi": {"tier": "vzacne"}, "velke-mandalove": {"tier": "vzacne"}, "ovalne-girlandove": {"tier": "vzacne"},
            "ovalne-vejirove": {"tier": "vzacne"}, "protahle-plamenove": {"tier": "vzacne"}, "kulate-mesicni": {"tier": "vzacne"},
            "supinate": {"tier": "super", "sp": "dracek"}, "ohnive": {"tier": "super", "sp": "fenix"}, "vodni": {"tier": "super", "sp": "axolotl"},
            "ledove": {"tier": "super", "sp": "tucnak"}, "kovove": {"tier": "super", "sp": "robot"}, "otisky": {"tier": "super", "sp": "raptor"},
            "zkamenele": {"tier": "super", "sp": "pterodaktyl"}, "nebeske": {"tier": "super", "sp": "albatros"}, "zlate": {"tier": "super", "sp": "slepice"},
            "obri": {"tier": "super", "sp": "pstros"}, "ricni": {"tier": "super", "sp": "ptakopysk"},
            "vanocni": {"tier": "super", "sp": "hyl", "season": true}, "velikonocni": {"tier": "super", "sp": "slepice", "season": true},
            "halloweenske": {"tier": "super", "sp": "dracek", "season": true}, "novorocni": {"tier": "super", "sp": "zelvicka", "season": true},
            "balvanove": {"tier": "super", "sp": "noh", "legend": true}, "perite": {"tier": "super", "sp": "hipogryf", "legend": true},
            "hrbolate": {"tier": "super", "sp": "krtnik", "legend": true}, "jantarove": {"tier": "super", "sp": "beruska"},
            "nefritove": {"tier": "super", "sp": "naga", "legend": true},
            "magmaticke": {"tier": "super", "sp": "salamandra", "legend": true},
            "erbovni": {"tier": "super", "sp": "kokatrice", "legend": true},
            "safirove": {"tier": "super", "sp": "wyverna", "legend": true},
            "dvojhlave": {"tier": "super", "sp": "amfisbaena", "legend": true},
            "vazci": {"tier": "super", "sp": "vazka"}, "svetelkujici": {"tier": "super", "sp": "svetluska"},
            "kokon": {"tier": "super", "sp": "tarantule"}, "dubove": {"tier": "super", "sp": "rohac"},
            "sneci": {"tier": "super", "sp": "snek"}, "rumenicove": {"tier": "super", "sp": "rumenice"},
            "bukove": {"tier": "super", "sp": "tesarik"}, "goliasovo": {"tier": "super", "sp": "golias"},
            "bodlinkove": {"tier": "super", "sp": "jezura"}}'::jsonb,
        'egg_colors', '["kremova", "modra", "zelena", "ruzova", "fialova", "hneda", "zlata", "seda"]'::jsonb,
        'styles', '["list", "cokolada", "souhvezdi", "kronika", "folie", "znamka", "sesit", "noviny", "kolaz", "pas", "mapa", "linoryt",
            "vysivka", "akvarel", "akvarium", "mraz", "vitraz", "mozaika", "hologram", "razba", "les", "louka", "nebe", "drevo", "papir",
            "polarni", "jantar", "geoda", "klenot", "koruna", "mlhovina", "zrcadla", "bourka", "vodopad", "strom", "hory", "more", "snih",
            "pole", "noc", "modrotisk", "ubrus", "origami", "tabule", "lidovy", "kaleidoskop", "neon", "porcelan", "pavi", "lucerny", "opal",
            "smaragd", "ohnostroj", "zlatylist", "hranol", "lava", "hlubina", "ledovec", "koraly", "fatamorgana", "cernadira", "zatmeni",
            "supernova", "prstence", "kometa", "chrom", "zlato", "stribro", "platina", "obsidian", "perlet", "ruzovezlato", "karbon",
            "mramor", "titan", "intarzie", "terakota", "sgrafito", "med", "svetr", "krajka", "filigran", "lak", "tapiserie", "hedvabi",
            "malachit"]'::jsonb,
        'egg_styles', '["mechove", "slamene", "snezne", "poustni", "rakosove", "krmitko", "orli", "prales", "hvezdne", "zlate", "lucni",
            "strecha", "podzimni", "kvetinac", "mapove", "majak", "hodinove", "sopecne", "krystalove", "rajske", "koralove", "polarnizare",
            "galakticke", "mesicni", "fenixi", "duhove", "klenotnicke", "sametove"]'::jsonb,
        'real', '["sycek", "pustik", "palena", "kalous", "pustovka", "vyrecek", "kulisek", "kralici", "virginsky", "brylaty",
            "americky", "sykora", "kos", "vrabec", "cap", "vlastovka", "kachna", "cervenka", "stehlik", "sojka", "straka",
            "strakapoud", "holub", "brhlik", "postolka", "rousny", "belavy", "krahujova", "snezna", "bradaty", "vyr",
            "blakiston", "trpaslici", "lednacek", "tukan", "plamenak", "papuchalk", "kivi", "pav", "kolibrik", "husa", "labut",
            "pelikan", "kakadu", "ara", "chameleon", "jesterka", "uzovka", "varan", "beruska", "vazka", "svetluska", "tarantule",
            "rohac", "snek", "rumenice", "tesarik", "golias"]'::jsonb)
$$;

create or replace function public.nest_admin_item(p_kind text, p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
    cat jsonb := public.nest_admin_catalog();
    d date := (now() at time zone 'Europe/Prague')::date;
    c jsonb; k jsonb; eg jsonb; shp jsonb; spc jsonb; kr jsonb; ke jsonb; re jsonb; out jsonb;
    sp text; shape text; bad text; f text; cls text; got date; hat date; g integer; gn integer; adult integer;
begin
    if p_kind is null or p_kind not in ('egg', 'tvor', 'mlady', 'karta') then
        return jsonb_build_object('error', 'Druh je egg (vejce), tvor (dospělý), mlady (mladý tvor) nebo karta.');
    end if;
    if p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 16384 or p_payload -> 'v' is distinct from '1'::jsonb then
        return jsonb_build_object('error', 'Obsah musí být objekt { "v": 1, … } do 16 kB.');
    end if;
    if p_kind = 'karta' then
        k := p_payload -> 'k';
        if jsonb_typeof(k) is distinct from 'object' or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'k')) then
            return jsonb_build_object('error', 'Karta má tvar { "v": 1, "k": { "sp": druh, "s": styl, "c": barva, "o": póza } }.');
        end if;
        select string_agg(x, ', ' order by x) into bad from jsonb_object_keys(k) x where x not in ('sp', 's', 'c', 'o');
        if bad is not null then return jsonb_build_object('error', format('Karta nezná vlastnost: %s.', bad)); end if;
        sp := case when jsonb_typeof(k -> 'sp') = 'string' then k ->> 'sp' end;
        spc := cat -> 'species' -> sp;
        if spc is null then return jsonb_build_object('error', format('Neznámý nebo ještě nehotový druh karty: %s.', coalesce(k ->> 'sp', '(chybí)'))); end if;
        if not public.nest_admin_style(cat, k -> 's', false) then
            return jsonb_build_object('error', format('Neznámý styl karty: %s.', coalesce(k ->> 's', '(chybí)')));
        end if;
        if k ? 'c' and not coalesce(jsonb_typeof(k -> 'c') = 'string' and (spc -> 'colors') ? (k ->> 'c'), false) then
            return jsonb_build_object('error', format('Barva %s u druhu %s není.', k ->> 'c', sp));
        end if;
        if k ? 'o' and not public.nest_admin_pose(k -> 'o') then
            return jsonb_build_object('error', 'Póza karty (o): e jen "z" nebo "m", a jen "k", "s" nebo "v", f, z a t jen 1.');
        end if;
        return jsonb_build_object('kind', 'karta', 'cls', 'karta', 'sp', sp, 'payload', jsonb_build_object('v', 1, 'k', jsonb_build_object('sp', sp, 's', k ->> 's')
            || case when coalesce(k ->> 'c', 'puvodni') <> 'puvodni' then jsonb_build_object('c', k ->> 'c') else '{}'::jsonb end
            || case when coalesce(k -> 'o', '{}'::jsonb) <> '{}'::jsonb then jsonb_build_object('o', k -> 'o') else '{}'::jsonb end));
    end if;
    c := p_payload -> 'c';
    if jsonb_typeof(c) is distinct from 'object' or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'c')) then
        return jsonb_build_object('error', 'Tvor či vejce má tvar { "v": 1, "c": { "eg": { "s", "c" }, "sp", "got", … } }.');
    end if;
    select string_agg(x, ', ' order by x) into bad from jsonb_object_keys(c) x where x <> all (array['eg', 'sp', 'got', 'hatched', 'st', 'grown',
        'gn', 'boost', 'done', 'sick', 'cured', 'name', 'nameAt', 'pet', 'w', 'at', 'adult', 'end', 'endDay', 'endCare', 'pe', 'peAt', 'tr', 'col',
        'ps', 'fv', 'ln', 'sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'lt', 'zn', 'no', 'card', 'kr', 'ke', 'mw', 'mwd', 'bal', 'dr', 'od', 'gk', 'kd', 'tz', 'mk', 'dk', 're']);
    if bad is not null then return jsonb_build_object('error', format('Tvor nezná vlastnost: %s.', bad)); end if;
    select string_agg(e.key, ', ' order by e.key) into bad from jsonb_each(c) e where
        (e.key in ('eg', 'done', 'sick', 'cured', 'tr', 'fv', 'ln', 'sk', 'sb', 'pk', 'kp', 'lt', 'kr', 'ke', 're') and jsonb_typeof(e.value) <> 'object')
        or (e.key in ('grown', 'boost', 'ob') and jsonb_typeof(e.value) <> 'array')
        or (e.key in ('sp', 'got', 'hatched', 'name', 'adult', 'col', 'card', 'zn', 'no', 'skd', 'mwd', 'dk') and jsonb_typeof(e.value) <> 'string')
        or (e.key in ('gn', 'nameAt', 'mw', 'bal') and jsonb_typeof(e.value) <> 'number');
    if bad is not null then return jsonb_build_object('error', format('Špatný typ vlastnosti: %s.', bad)); end if;
    -- Vejce: tvar a barva; druh u super vejce daný tvarem
    eg := coalesce(c -> 'eg', '{}'::jsonb);
    shape := case when jsonb_typeof(eg -> 's') = 'string' then eg ->> 's' end;
    shp := cat -> 'shapes' -> shape;
    if shp is null or exists (select 1 from jsonb_object_keys(eg) x where x not in ('s', 'c')) then
        return jsonb_build_object('error', format('Neznámý tvar vejce (eg.s): %s.', coalesce(eg ->> 's', '(chybí)')));
    end if;
    if eg ? 'c' and not coalesce(jsonb_typeof(eg -> 'c') = 'string' and (cat -> 'egg_colors') ? (eg ->> 'c'), false) then
        return jsonb_build_object('error', format('Neznámá barva vejce (eg.c): %s.', eg ->> 'c'));
    end if;
    eg := jsonb_build_object('s', shape, 'c', coalesce(eg ->> 'c', 'kremova'));
    sp := coalesce(c ->> 'sp', '');
    if sp = '' and shp ? 'sp' then sp := shp ->> 'sp'; end if;
    if sp <> '' and not ((cat -> 'species') ? sp) then
        return jsonb_build_object('error', format('Neznámý nebo ještě nehotový druh: %s.', sp));
    end if;
    if shp ? 'sp' and sp <> shp ->> 'sp' then
        return jsonb_build_object('error', format('Z vejce %s se líhne jen %s.', shape, shp ->> 'sp'));
    end if;
    if p_kind <> 'egg' and sp = '' then return jsonb_build_object('error', 'Vylíhnutý tvor potřebuje druh (sp).'); end if;
    -- Schéma 104: skutečné vejce druhu (re) jen u běžného a vzácného vejce bez vlastního druhu ve tvaru
    re := c -> 're';
    if re is not null then
        if shp ? 'sp' or shp ->> 'tier' = 'super' then return jsonb_build_object('error', format('Vejce %s nemá skutečnou podobu (re).', shape)); end if;
        if exists (select 1 from jsonb_each(re) e where case e.key when 's' then not coalesce((cat -> 'real') @> e.value, false) or jsonb_typeof(e.value) <> 'string'
                when 't' then jsonb_typeof(e.value) <> 'string' when 'k' then jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}') !~ '^[0-9]{1,3}$'
                when 'u' then e.value <> '1'::jsonb when 'f' then e.value <> '1'::jsonb
                when 'n' then not (e.value in ('0'::jsonb, '1'::jsonb)) when 'p' then not (e.value in ('0'::jsonb, '1'::jsonb))
                when 'v' then not (e.value in ('0'::jsonb, '1'::jsonb)) else true end)
            or not (re ?& array['s', 't']) or re -> 't' is distinct from cat -> 'species' -> (re ->> 's') -> 'tier' then
            return jsonb_build_object('error', 'Skutečné vejce (re): s = druh se skutečným vejcem, t = jeho vzácnost, n, p, v = 0 nebo 1, k = 0 až 999, u, f jen 1.');
        end if;
        if p_kind = 'egg' and sp <> '' and sp <> re ->> 's' then return jsonb_build_object('error', format('Skutečné vejce druhu %s nemůže mít druh %s.', re ->> 's', sp)); end if;
        re := jsonb_build_object('n', 0, 'k', 0, 'p', 0, 'v', 0) || re;
        c := jsonb_set(c, '{re}', re);
    end if;
    spc := cat -> 'species' -> case when p_kind = 'egg' and sp = '' and re -> 'f' = '1'::jsonb then re ->> 's' else sp end;
    -- Dny: získání (bez got dnes), vylíhnutí (bez hatched v den získání), růst
    if c ? 'got' then
        got := public.nest_admin_day(c -> 'got');
        if got is null or got > d then return jsonb_build_object('error', 'got: den získání ve tvaru RRRR-MM-DD, nejpozději dnes.'); end if;
    else
        got := d;
    end if;
    if p_kind = 'egg' then
        if coalesce(c ->> 'hatched', '') <> '' then return jsonb_build_object('error', 'Vejce není vylíhnuté: hatched musí být prázdné.'); end if;
    elsif coalesce(c ->> 'hatched', '') = '' then
        hat := got;
    else
        hat := public.nest_admin_day(c -> 'hatched');
        if hat is null or hat < got or hat > d then
            return jsonb_build_object('error', 'hatched: den vylíhnutí ve tvaru RRRR-MM-DD, ne dřív než got a nejpozději dnes.');
        end if;
    end if;
    foreach f in array array['grown', 'boost'] loop
        if c ? f and (jsonb_array_length(c -> f) > 120
            or exists (select 1 from jsonb_array_elements(c -> f) e where public.nest_admin_day(e.value) is null or public.nest_admin_day(e.value) > d)
            or (select count(distinct e.value) from jsonb_array_elements(c -> f) e) <> jsonb_array_length(c -> f)) then
            return jsonb_build_object('error', format('%s: nejvýš 120 různých dní ve tvaru RRRR-MM-DD, nejpozději dnes.', f));
        end if;
    end loop;
    if c ? 'gn' and ((c ->> 'gn')::numeric <> floor((c ->> 'gn')::numeric) or (c ->> 'gn')::numeric < 0 or (c ->> 'gn')::numeric > 1000) then
        return jsonb_build_object('error', 'gn: celé číslo 0 až 1000.');
    end if;
    g := coalesce(jsonb_array_length(c -> 'grown'), 0) + coalesce(jsonb_array_length(c -> 'boost'), 0);
    gn := coalesce((c ->> 'gn')::numeric::integer, 0);
    adult := (spc ->> 'adult')::integer;
    if p_kind = 'egg' and g + gn > 0 then return jsonb_build_object('error', 'Vejce ještě neroste: grown, boost a gn musí být prázdné.'); end if;
    if p_kind = 'tvor' then
        if not (c ? 'gn') then gn := greatest(0, adult - g); end if;
        if g + gn < adult then
            return jsonb_build_object('error', format('Dospělý tvor (%s) potřebuje růst aspoň %s (gn + dny v grown a boost), má %s.', sp, adult, g + gn));
        end if;
    end if;
    if p_kind = 'mlady' and g + gn >= adult then
        return jsonb_build_object('error', format('Mladý tvor (%s) má růst nejvýš %s (gn + dny v grown a boost), má %s. Jinak je dospělý.', sp, adult - 1, g + gn));
    end if;
    -- Barva, den dospělosti, jméno, styl karty
    -- Blok 70: vejce a mladý tvor smí mít barvu, kterou dostane v dospělosti (předem zvolenou správcem), vejce jen se známým druhem
    if c ? 'col' and spc is null then return jsonb_build_object('error', 'Barvu dospělého (col) jde vejci dát jen se známým druhem (sp).'); end if;
    if c ? 'col' and not coalesce((spc -> 'colors') ? (c ->> 'col'), false) then
        return jsonb_build_object('error', format('Barva %s u druhu %s není.', c ->> 'col', coalesce(nullif(sp, ''), re ->> 's')));
    end if;
    if c ? 'adult' and (p_kind <> 'tvor' or public.nest_admin_day(c -> 'adult') is null or public.nest_admin_day(c -> 'adult') < hat
        or public.nest_admin_day(c -> 'adult') > d) then
        return jsonb_build_object('error', 'adult: den dospělosti jen u dospělého, mezi hatched a dneškem.');
    end if;
    if c ? 'name' and (char_length(c ->> 'name') > 16 or (c ->> 'name') ~ '[<>&"`\\{}[:cntrl:]]') then
        return jsonb_build_object('error', 'Jméno (name): nejvýš 16 znaků, bez < > & " ` \ { }.');
    end if;
    if c ? 'card' and not public.nest_admin_style(cat, c -> 'card', false) then
        return jsonb_build_object('error', format('Neznámý styl karty (card): %s.', c ->> 'card'));
    end if;
    -- Blok 72: vejce a mladý tvor smí mít kartu, kterou dostane v dospělosti (dk: styl karty tvora, ne styl vejce); dospělý ne (kartu má)
    if c ? 'dk' and p_kind = 'tvor' then return jsonb_build_object('error', 'Kartu v dospělosti (dk) jde dát jen vejci a mladému tvorovi.'); end if;
    if c ? 'dk' and not public.nest_admin_style(cat, c -> 'dk', false) then
        return jsonb_build_object('error', format('Neznámý styl karty v dospělosti (dk): %s.', c ->> 'dk'));
    end if;
    -- Karta tvora (kr) a karty navíc (ke): jen styly z katalogu; burza a výměna (kr.b, kr.g) se nepřenáší
    kr := c -> 'kr';
    if kr is not null then
        kr := kr - array['b', 'g'];
        if exists (select 1 from jsonb_object_keys(kr) x where x not in ('o', 's', 'r', 'l', 'q', 'v', 'wa', 'x'))
            or (kr ? 's' and case when jsonb_typeof(kr -> 's') <> 'object' then true
                else exists (select 1 from jsonb_each(kr -> 's') e where not public.nest_admin_style(cat, to_jsonb(e.key), false) or public.nest_admin_day(e.value) is null) end)
            or exists (select 1 from unnest(array['r', 'l', 'x']) a where kr ? a and case when jsonb_typeof(kr -> a) <> 'array' then true
                else exists (select 1 from jsonb_array_elements(kr -> a) e where jsonb_typeof(e.value) <> 'object' or not public.nest_admin_style(cat, e.value -> 's', false)) end)
            or (kr ? 'o' and not public.nest_admin_pose(kr -> 'o')) then
            return jsonb_build_object('error', 'Karta tvora (kr): s = { styl: den }, r, l, x = [{ "s": styl, … }], o = póza; styly jen z nest-cards.js.');
        end if;
        c := jsonb_set(c, '{kr}', kr);
    end if;
    ke := c -> 'ke';
    if ke is not null and exists (select 1 from jsonb_each(ke) e where case when e.key not in ('e', 'f1', 'f2', 'f3', 'f4') or jsonb_typeof(e.value) <> 'object'
            or not public.nest_admin_style(cat, e.value -> 's', e.key = 'e') then true
        when not (e.value ? 'l') then false
        when jsonb_typeof(e.value -> 'l') <> 'array' then true
        else exists (select 1 from jsonb_array_elements(e.value -> 'l') p where not public.nest_admin_style(cat, p.value -> 's', e.key = 'e')) end) then
        return jsonb_build_object('error', 'Karty navíc (ke): e, f1 až f4 = { "s": styl, … }; karta vejce (e) smí mít i styl vejce.');
    end if;
    c := c - array['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet', 'at', 'pe', 'peAt', 'end', 'endDay', 'endCare', 'ps', 'w'];
    if p_kind <> 'mlady' then c := c - array['done', 'sick', 'cured']; end if;
    c := c || jsonb_build_object('eg', eg, 'sp', sp, 'got', to_char(got, 'YYYY-MM-DD'), 'hatched', coalesce(to_char(hat, 'YYYY-MM-DD'), ''),
        'grown', coalesce(c -> 'grown', '[]'::jsonb), 'boost', coalesce(c -> 'boost', '[]'::jsonb), 'gn', gn,
        'name', coalesce(c ->> 'name', ''), 'nameAt', coalesce(c -> 'nameAt', '0'::jsonb),
        'w', case p_kind when 'egg' then 'sklad' when 'tvor' then 'forest' else 'nest' end);
    out := jsonb_build_object('v', 1, 'c', c);
    if octet_length(out::text) > 16384 then return jsonb_build_object('error', 'Obsah musí být objekt { "v": 1, … } do 16 kB.'); end if;
    -- Vzácnost jako nest.js marketClass (giftSpecial, jinak vzácnost tvaru vejce)
    cls := case
        when coalesce((shp ->> 'legend')::boolean, false) or coalesce((spc ->> 'legend')::boolean, false) then 'legend'
        when (shp ->> 'tier' = 'super' and coalesce((shp ->> 'season')::boolean, false)) or coalesce((spc ->> 'season')::boolean, false) then 'season'
        when shp ->> 'tier' = 'super' or coalesce(spc ->> 'tier' = 'super', false) then 'super'
        else coalesce(re ->> 't', shp ->> 'tier') end;
    return jsonb_build_object('kind', p_kind, 'cls', cls, 'sp', sp, 'payload', out);
end;
$$;

alter table public.nest_market drop constraint if exists nest_market_pack;
alter table public.nest_market add constraint nest_market_pack check (
    kind <> 'pack' or (system and card is null and (payload #>> '{p,t}') in ('liga', 'mistr', 'serie', 'dnes-serie', 'zlata', -- od schématu 104 i platina a další
        'platina', 'diamant', 'cisty', 'cistyk', 'cisty60', 'cisty120', 'cisty360')));

create or replace function public.nest_admin_pack_types() returns text[]
language sql immutable set search_path = public as $$
    select array['liga', 'mistr', 'serie', 'dnes-serie', 'zlata', 'platina', 'diamant', 'cisty', 'cistyk', 'cisty60', 'cisty120', 'cisty360']::text[]
$$;

create or replace function public.nest_admin_pack(p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
begin
    if p_payload is null or jsonb_typeof(p_payload) <> 'object' or p_payload -> 'v' is distinct from '1'::jsonb
        or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'p')) or jsonb_typeof(p_payload -> 'p') is distinct from 'object'
        or exists (select 1 from jsonb_object_keys(p_payload -> 'p') x where x <> 't') then
        return jsonb_build_object('error', 'Balíček karet má tvar { "v": 1, "p": { "t": typ } }.');
    end if;
    if jsonb_typeof(p_payload -> 'p' -> 't') is distinct from 'string' or not ((p_payload #>> '{p,t}') = any (public.nest_admin_pack_types())) then
        return jsonb_build_object('error', 'Typ balíčku karet je ' || array_to_string(public.nest_admin_pack_types(), ', ') || '.');
    end if;
    return jsonb_build_object('kind', 'pack', 'cls', 'karta', 'payload', jsonb_build_object('v', 1, 'p', jsonb_build_object('t', p_payload #>> '{p,t}')));
end;
$$;

create or replace function public.nest_admin_box(p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare b jsonb; i jsonb; f integer := 0; e record; n integer := 0; v integer; el jsonb; item jsonb;
    eggs jsonb := '[]'::jsonb; cards jsonb := '[]'::jsonb; packs jsonb := '[]'::jsonb; beings jsonb := '[]'::jsonb; grown jsonb;
begin
    v := case when p_payload is not null and jsonb_typeof(p_payload) = 'object' and p_payload -> 'v' in ('1'::jsonb, '2'::jsonb, '3'::jsonb)
        then (p_payload ->> 'v')::integer end;
    if v is null or octet_length(p_payload::text) > 8192
        or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'b')) or jsonb_typeof(p_payload -> 'b') is distinct from 'object' then
        return jsonb_build_object('error', 'Balíček má tvar { "v": 1, "b": { "f": peříčka, "i": { "vitaminy": 2 } } }, s vejci, kartami či balíčky karet { "v": 2, "b": { "e": [vejce], "k": [karty], "p": [typy] } }, s tvory { "v": 3, "b": { "t": [tvorové] } }.');
    end if;
    b := p_payload -> 'b';
    if exists (select 1 from jsonb_object_keys(b) x where x not in ('f', 'i', 'e', 'k', 'p', 't')) then
        return jsonb_build_object('error', 'V balíčku jsou jen peříčka (f), předměty (i), vejce (e), karty (k), balíčky karet (p) a tvorové (t).');
    end if;
    if v = 1 and (b ? 'e' or b ? 'k' or b ? 'p') then
        return jsonb_build_object('error', 'Vejce, karty a balíčky karet jsou jen v balíčku verze 2 ("v": 2).');
    end if;
    if v < 3 and b ? 't' then return jsonb_build_object('error', 'Tvorové jsou jen v balíčku verze 3 ("v": 3).'); end if;
    if b ? 'f' then
        if jsonb_typeof(b -> 'f') <> 'number' or (b ->> 'f') !~ '^[0-9]{1,5}$' or (b ->> 'f')::integer > 10000 then
            return jsonb_build_object('error', 'Peříček v balíčku je 0 až 10000.');
        end if;
        f := (b ->> 'f')::integer;
    end if;
    i := coalesce(b -> 'i', '{}'::jsonb);
    if jsonb_typeof(i) <> 'object' then return jsonb_build_object('error', 'Předměty jsou objekt { id: počet }.'); end if;
    for e in select key, value from jsonb_each(i) loop
        n := n + 1;
        if not (e.key = any (public.nest_admin_item_ids())) then
            return jsonb_build_object('error', format('Předmět %s v Hnízdě není.', left(e.key, 40)));
        end if;
        if jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}') !~ '^[0-9]{1,2}$' or (e.value #>> '{}')::integer < 1 then
            return jsonb_build_object('error', format('Počet předmětu %s je 1 až 99.', e.key));
        end if;
    end loop;
    if n > 12 then return jsonb_build_object('error', 'V balíčku je nejvýš 12 druhů předmětů.'); end if;
    -- Vejce: každé jako dárek vejce (nest_admin_item 'egg': tvar, barva, druh, den získání; nevylíhnuté)
    if b ? 'e' then
        if jsonb_typeof(b -> 'e') <> 'array' or jsonb_array_length(b -> 'e') > 5 then
            return jsonb_build_object('error', 'Vejce v balíčku jsou pole, nejvýš 5.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'e') a loop
            item := public.nest_admin_item('egg', jsonb_build_object('v', 1, 'c', el));
            if item ? 'error' then return jsonb_build_object('error', 'Vejce v balíčku: ' || (item ->> 'error')); end if;
            eggs := eggs || jsonb_build_array(item -> 'payload' -> 'c');
        end loop;
    end if;
    -- Karty: každá jako dárek karta (nest_admin_item 'karta': druh, styl, barva, póza)
    if b ? 'k' then
        if jsonb_typeof(b -> 'k') <> 'array' or jsonb_array_length(b -> 'k') > 5 then
            return jsonb_build_object('error', 'Karty v balíčku jsou pole, nejvýš 5.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'k') a loop
            item := public.nest_admin_item('karta', jsonb_build_object('v', 1, 'k', el));
            if item ? 'error' then return jsonb_build_object('error', 'Karta v balíčku: ' || (item ->> 'error')); end if;
            cards := cards || jsonb_build_array(item -> 'payload' -> 'k');
        end loop;
    end if;
    -- Balíčky karet: typy (nest_admin_pack_types)
    if b ? 'p' then
        if jsonb_typeof(b -> 'p') <> 'array' or jsonb_array_length(b -> 'p') > 3 then
            return jsonb_build_object('error', 'Balíčky karet v balíčku jsou pole typů, nejvýš 3.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'p') a loop
            if jsonb_typeof(el) <> 'string' or not ((el #>> '{}') = any (public.nest_admin_pack_types())) then
                return jsonb_build_object('error', 'Typ balíčku karet je ' || array_to_string(public.nest_admin_pack_types(), ', ') || '.');
            end if;
            packs := packs || jsonb_build_array(el);
        end loop;
    end if;
    -- Tvorové (schéma 104): dospělý či mladý, každý jako samostatný dárek (nest_admin_item 'tvor' či 'mlady' podle růstu)
    if b ? 't' then
        if jsonb_typeof(b -> 't') <> 'array' or jsonb_array_length(b -> 't') > 3 then
            return jsonb_build_object('error', 'Tvorové v balíčku jsou pole, nejvýš 3.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 't') a loop
            grown := public.nest_admin_item('tvor', jsonb_build_object('v', 1, 'c', el));
            item := case when grown ->> 'error' like 'Dospělý tvor (%' then public.nest_admin_item('mlady', jsonb_build_object('v', 1, 'c', el)) else grown end;
            if item ? 'error' then return jsonb_build_object('error', 'Tvor v balíčku: ' || (item ->> 'error')); end if;
            beings := beings || jsonb_build_array(item -> 'payload' -> 'c');
        end loop;
    end if;
    if n = 0 and f = 0 and eggs = '[]'::jsonb and cards = '[]'::jsonb and packs = '[]'::jsonb and beings = '[]'::jsonb then
        return jsonb_build_object('error', 'Balíček je prázdný: přidej peříčka, předměty, vejce, tvora, karty nebo balíček karet.');
    end if;
    return jsonb_build_object('kind', 'balicek', 'payload', jsonb_build_object(
        'v', case when beings <> '[]'::jsonb then 3 when eggs <> '[]'::jsonb or cards <> '[]'::jsonb or packs <> '[]'::jsonb then 2 else 1 end,
        'b', case when f > 0 then jsonb_build_object('f', f) else '{}'::jsonb end
            || case when n > 0 then jsonb_build_object('i', i) else '{}'::jsonb end
            || case when eggs <> '[]'::jsonb then jsonb_build_object('e', eggs) else '{}'::jsonb end
            || case when cards <> '[]'::jsonb then jsonb_build_object('k', cards) else '{}'::jsonb end
            || case when packs <> '[]'::jsonb then jsonb_build_object('p', packs) else '{}'::jsonb end
            || case when beings <> '[]'::jsonb then jsonb_build_object('t', beings) else '{}'::jsonb end));
end;
$$;

alter table public.nest_market drop constraint if exists nest_market_box;
alter table public.nest_market add constraint nest_market_box check (
    kind <> 'balicek' or (system and card is null and payload -> 'v' in ('1'::jsonb, '2'::jsonb, '3'::jsonb) and jsonb_typeof(payload -> 'b') = 'object'
        and (not (payload ? 's') or payload -> 's' = '1'::jsonb)));

-- Hledání na Burze
create or replace function public.nest_market_find(p_cls text, p_page integer, p_find jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); size integer := 20; page integer := greatest(0, least(coalesce(p_page, 0), 1000));
    q boolean; bs boolean; sp text[]; eg text[]; it text[]; kd text[]; pt text[]; nm text[]; af boolean; af_f numeric; af_i jsonb;
    tf boolean; td text[]; kf boolean; ks text[];
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_cls is not null and p_cls not in ('bezne', 'vzacne', 'super', 'season', 'legend', 'karta') then raise exception 'Neplatná vzácnost.' using errcode = '22023'; end if;
    if p_find is not null and (jsonb_typeof(p_find) <> 'object' or octet_length(p_find::text) > 32768) then raise exception 'Neplatné hledání.' using errcode = '22023'; end if;
    q := coalesce(p_find -> 'q' = 'true'::jsonb, false);
    bs := coalesce(p_find -> 'bs' = 'true'::jsonb, false);
    sp := public.nest_market_ids(p_find -> 'sp', 300);
    eg := public.nest_market_ids(p_find -> 'eg', 400);
    it := public.nest_market_ids(p_find -> 'i', 300);
    kd := public.nest_market_ids(p_find -> 'k', 6);
    pt := public.nest_market_ids(p_find -> 'pt', 12);
    nm := array(select w from unnest(public.nest_market_ids(p_find -> 'n', 5)) w where w ~ '^[a-z0-9]{1,16}$');
    af := coalesce(jsonb_typeof(p_find -> 'af') = 'object', false);
    af_f := public.nest_market_num(p_find -> 'af' -> 'f');
    af_i := public.nest_market_obj(p_find -> 'af' -> 'i');
    tf := coalesce(jsonb_typeof(p_find -> 't') = 'array', false);
    td := public.nest_market_ids(p_find -> 't', 6);
    kf := coalesce(jsonb_typeof(p_find -> 'ks') = 'array', false);
    ks := public.nest_market_ids(p_find -> 'ks', 200);
    perform public.nest_market_settle();
    return (with hits as (
        select m.* from public.nest_market m where public.nest_market_live(m) and m.seller_id is distinct from uid
            and (p_cls is null or m.cls = p_cls) and not public.is_blocked(uid, m.seller_id)
            and (not tf or m.kind = any (td))
            and (not kf or (m.kind = 'karta' and (m.payload #>> '{k,s}') = any (ks)))
            and (not q
                or m.kind = any (kd)
                or (bs and m.kind = 'balicek' and m.payload -> 's' = '1'::jsonb)
                or (m.kind = 'egg' and ((m.payload #>> '{c,eg,s}') = any (eg) or ((m.payload #>> '{c,eg,s}') || '~' || (m.payload #>> '{c,eg,c}')) = any (eg)))
                or (m.kind = 'karta' and (m.payload #>> '{k,sp}') = any (sp))
                or (m.kind = 'pack' and (m.payload #>> '{p,t}') = any (pt))
                or (m.kind not in ('egg', 'karta', 'pack', 'balicek') and (m.payload #>> '{c,sp}') = any (sp))
                or (m.kind in ('tvor', 'mlady') and cardinality(nm) > 0
                    and not exists (select 1 from unnest(nm) w where strpos(public.nest_fold(m.payload #>> '{c,name}'), w) = 0))
                or (m.kind = 'balicek' and not coalesce(m.payload -> 's' = '1'::jsonb, false) and (
                    exists (select 1 from jsonb_array_elements(case when jsonb_typeof(m.payload #> '{b,e}') = 'array' then m.payload #> '{b,e}' else '[]'::jsonb end) e
                        where (e.value #>> '{eg,s}') = any (eg) or ((e.value #>> '{eg,s}') || '~' || (e.value #>> '{eg,c}')) = any (eg))
                    or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(m.payload #> '{b,k}') = 'array' then m.payload #> '{b,k}' else '[]'::jsonb end) k
                        where (k.value ->> 'sp') = any (sp))
                    or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(m.payload #> '{b,t}') = 'array' then m.payload #> '{b,t}' else '[]'::jsonb end) c
                        where (c.value ->> 'sp') = any (sp))
                    or exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(m.payload #> '{b,p}') = 'array' then m.payload #> '{b,p}' else '[]'::jsonb end) p
                        where p.value = any (pt))
                    or exists (select 1 from jsonb_object_keys(public.nest_market_obj(m.payload #> '{b,i}')) x where x = any (it))))
                or exists (select 1 from jsonb_object_keys(public.nest_market_obj(m.price -> 'i')) x where x = any (it)))
            and (not af
                or (m.mode = 'auction' and m.bidder_id is not distinct from uid)
                or ((case when m.mode = 'auction'
                        then least(1000000, case when m.bid_f > 0 then m.bid_f + greatest(10, ceil(m.bid_f * 5 / 100.0)::integer) else greatest(m.price_f, 10) end)
                        else public.nest_market_num(m.price -> 'f') end) <= af_f
                    and not exists (select 1 from jsonb_each(public.nest_market_obj(m.price -> 'i')) e
                        where public.nest_market_num(af_i -> e.key) < public.nest_market_num(e.value))))
    )
    select jsonb_build_object(
        'rows', coalesce((select jsonb_agg(public.nest_market_json(s, uid) order by s.created_at desc, s.id) from (
            select * from hits h order by h.created_at desc, h.id offset page * size limit size) s), '[]'::jsonb),
        'total', (select count(*) from hits),
        'size', size,
        't', true));
end;
$$;

-- ===== 104: Dárek od Mudrlanta na zvolený čas (docs/sovicka/34b-mudrlant.md) — ZAČÁTEK BLOKU =====
-- Přání správce (23. 12. 2026): „Šlo by nastavit aby dárek od Mudrlanta mohl mít odložený odeslání... Že bych prostě nastavil kdy jakej den
-- v kolik hodin danému hráči přijde?“ Dárek má navíc čas doručení deliver_at (null = přišel hned jako dřív). Navazuje na bloky 60, 63, 68
-- a 70, jde spustit opakovaně a uložené dárky nemění.
-- • Do času doručení hráč o dárku neví: není ve schránce (nest_gift_inbox), v upozornění na telefon (nest_gift_push_items) ani v exportu dat
--   (export_my_data) a přijmout či odmítnout nejde (stejná hláška jako u dárku, který neexistuje).
-- • Od času doručení je to obyčejný dárek. created_at pro hráče je čas doručení (řazení, 3denní okno upozornění, nejnovější dárek) a že byl
--   naplánovaný, se hráč nedozví. Dárek stažený před doručením pro něj nikdy nebyl.
-- • Denní limit 50 a 50 nevyzvednutých u příjemce platí i pro naplánované, podle dne zadání (created_at v tabulce se nemění).
-- Druhá část schématu 104 je na místech, kde ta věc vznikla (přání správce „ať může Mudrlant darovat v podstatě cokoliv“): skutečné
-- vejce druhu (re v nest_admin_item, real v nest_admin_catalog), všech 12 balíčků karet (nest_admin_pack_types, nest_market_pack),
-- tvorové v balíčku věcí (nest_admin_box verze 3, nest_market_box) a jejich hledání na Burze (nest_market_find).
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
-- ===== 104: Dárek od Mudrlanta na zvolený čas — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 104 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
