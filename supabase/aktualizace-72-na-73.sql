-- Aktualizace databáze ze schématu 72 na 73 (Víkendový kvíz).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 72 (vyjmuto ze schema.sql): katalog a skupiny odznaků (vikend-kviz, vikend-perfekt), export dat s Víkendovým kvízem,
-- blok 73 (tabulka weekend_quiz_results, funkce weekend_quiz_*, zamrzlé otázky víkendu) a verzi schématu.
-- Spouští se jen na databázi se schématem 72 (nejdřív aktualizace-69-na-70.sql, aktualizace-70-na-71.sql a aktualizace-71-na-72.sql);
-- jde spustit i opakovaně. Po spuštění: select schema_version(); musí vrátit 73.

-- Katalog odznaků (schéma 73: Víkendový kvíz)
create or replace function public.badge_catalog() returns text[]
language sql immutable set search_path = public as $$
    select array[
        'prvni-krok', 'odpovedi-10', 'odpovedi-50', 'stovka', 'odpovedi-250', 'odpovedi-500', 'tisicovka', 'odpovedi-2500', 'odpovedi-5000', 'odpovedi-10000',
        'rada-5', 'strelec', 'neomylny', 'rada-50', 'rada-100', 'rada-200',
        'serie-3', 'tyden', 'serie-14', 'mesic', 'serie-60', 'serie-100', 'serie-200', 'serie-365',
        'dny-5', 'dny-15', 'dny-30', 'dny-60', 'dny-100', 'dny-200', 'dny-365',
        'dokonaly-den', 'dokonale-3', 'dokonale-7', 'dokonale-14', 'dokonale-30', 'dokonale-60',
        'dnes-10', 'dnes-50', 'dnes-100', 'dnes-250', 'dnes-500', 'dnes-1000',
        'bez-napovedy-10', 'bez-napovedy', 'bez-napovedy-100', 'bez-napovedy-500', 'bez-napovedy-1000', 'bez-napovedy-2500',
        'psani-10', 'pisatel', 'psani-100', 'psani-500', 'psani-1000', 'psani-2500',
        'do-hloubky', 'tezke-50', 'tezke-200', 'tezke-500', 'tezke-1000',
        'chyby-10', 'chyby-50', 'chyby-200', 'chyby-500', 'chyby-1000',
        'soupere', 'vyzvy-5', 'vyzvy-25', 'vyzvy-100', 'vyzvy-250', 'vyzvy-500',
        'vitez', 'vyhry-5', 'gladiator', 'vyhry-25', 'vyhry-50', 'vyhry-100',
        'vyhry-v-rade-3', 'vyhry-v-rade-5', 'vyhry-v-rade-10', 'vyhry-v-rade-15', 'vyhry-v-rade-25',
        'zalozene-1', 'zalozene-10', 'zalozene-50', 'zalozene-100', 'zalozene-250',
        'perfektni-vyzvy-1', 'perfektni-vyzvy-5', 'perfektni-vyzvy-25', 'perfektni-vyzvy-50', 'perfektni-vyzvy-100',
        'uroven-5', 'znalec', 'uroven-20', 'mudrc', 'uroven-50', 'uroven-65', 'uroven-80', 'uroven-100',
        'poznane-100', 'poznane-500', 'poznane-1000', 'poznane-3000', 'poznane-5000', 'poznane-10000',
        'vsestrannost-3', 'vsestrannost-6', 'vsestrannost-9', 'vsestrannost-12', 'vsestranny',
        'hvezdy-1', 'hvezdy-2', 'hvezdar', 'hvezdy-4', 'mistr-oboru',
        'vsechna-temata-1', 'vsechna-temata-2', 'vsechna-temata-3', 'vsechna-temata-4', 'vsechna-temata-5',
        'tema-zemepis-25', 'tema-zemepis-100', 'tema-zemepis-300', 'tema-zemepis-600', 'tema-zemepis-1000',
        'tema-vlajky-25', 'tema-vlajky-100', 'tema-vlajky-300', 'tema-vlajky-600', 'tema-vlajky-1000',
        'tema-historie-25', 'tema-historie-100', 'tema-historie-300', 'tema-historie-600', 'tema-historie-1000',
        'tema-mytologie-25', 'tema-mytologie-100', 'tema-mytologie-300', 'tema-mytologie-600', 'tema-mytologie-1000',
        'tema-biologie-25', 'tema-biologie-100', 'tema-biologie-300', 'tema-biologie-600', 'tema-biologie-1000',
        'tema-geologie-25', 'tema-geologie-100', 'tema-geologie-300', 'tema-geologie-600', 'tema-geologie-1000',
        'tema-chemie-25', 'tema-chemie-100', 'tema-chemie-300', 'tema-chemie-600', 'tema-chemie-1000',
        'tema-fyzika-25', 'tema-fyzika-100', 'tema-fyzika-300', 'tema-fyzika-600', 'tema-fyzika-1000',
        'tema-umeni-25', 'tema-umeni-100', 'tema-umeni-300', 'tema-umeni-600', 'tema-umeni-1000',
        'tema-architektura-25', 'tema-architektura-100', 'tema-architektura-300', 'tema-architektura-600', 'tema-architektura-1000',
        'tema-hudba-25', 'tema-hudba-100', 'tema-hudba-300', 'tema-hudba-600', 'tema-hudba-1000',
        'tema-literatura-25', 'tema-literatura-100', 'tema-literatura-300', 'tema-literatura-600', 'tema-literatura-1000',
        'tema-film-25', 'tema-film-100', 'tema-film-300', 'tema-film-600', 'tema-film-1000',
        'tema-sport-25', 'tema-sport-100', 'tema-sport-300', 'tema-sport-600', 'tema-sport-1000',
        'tema-technika-25', 'tema-technika-100', 'tema-technika-300', 'tema-technika-600', 'tema-technika-1000',
        'tema-jidlo-25', 'tema-jidlo-100', 'tema-jidlo-300', 'tema-jidlo-600', 'tema-jidlo-1000',
        'zbehly-zemepis-5', 'zbehly-zemepis', 'zbehly-zemepis-25', 'zbehly-zemepis-50', 'zbehly-zemepis-100',
        'zbehly-vlajky-5', 'zbehly-vlajky', 'zbehly-vlajky-25', 'zbehly-vlajky-50', 'zbehly-vlajky-100',
        'zbehly-historie-5', 'zbehly-historie', 'zbehly-historie-25', 'zbehly-historie-50', 'zbehly-historie-100',
        'zbehly-mytologie-5', 'zbehly-mytologie', 'zbehly-mytologie-25', 'zbehly-mytologie-50', 'zbehly-mytologie-100',
        'zbehly-biologie-5', 'zbehly-biologie', 'zbehly-biologie-25', 'zbehly-biologie-50', 'zbehly-biologie-100',
        'zbehly-geologie-5', 'zbehly-geologie', 'zbehly-geologie-25', 'zbehly-geologie-50', 'zbehly-geologie-100',
        'zbehly-chemie-5', 'zbehly-chemie', 'zbehly-chemie-25', 'zbehly-chemie-50', 'zbehly-chemie-100',
        'zbehly-fyzika-5', 'zbehly-fyzika', 'zbehly-fyzika-25', 'zbehly-fyzika-50', 'zbehly-fyzika-100',
        'zbehly-umeni-5', 'zbehly-umeni', 'zbehly-umeni-25', 'zbehly-umeni-50', 'zbehly-umeni-100',
        'zbehly-architektura-5', 'zbehly-architektura', 'zbehly-architektura-25', 'zbehly-architektura-50', 'zbehly-architektura-100',
        'zbehly-hudba-5', 'zbehly-hudba', 'zbehly-hudba-25', 'zbehly-hudba-50', 'zbehly-hudba-100',
        'zbehly-literatura-5', 'zbehly-literatura', 'zbehly-literatura-25', 'zbehly-literatura-50', 'zbehly-literatura-100',
        'zbehly-film-5', 'zbehly-film', 'zbehly-film-25', 'zbehly-film-50', 'zbehly-film-100',
        'zbehly-sport-5', 'zbehly-sport', 'zbehly-sport-25', 'zbehly-sport-50', 'zbehly-sport-100',
        'zbehly-technika-5', 'zbehly-technika', 'zbehly-technika-25', 'zbehly-technika-50', 'zbehly-technika-100',
        'zbehly-jidlo-5', 'zbehly-jidlo', 'zbehly-jidlo-25', 'zbehly-jidlo-50', 'zbehly-jidlo-100',
        'turnaj-ucast', 'turnaj-ctvrtfinale', 'turnaj-semifinale', 'turnaj-bronz', 'turnaj-stribro', 'turnaj-zlato',
        'turnaj-postupy-1', 'turnaj-postupy-5', 'turnaj-postupy-15', 'turnaj-postupy-30', 'turnaj-postupy-60',
        'tydenni-cile', 'tydenni-cile-5', 'tydenni-cile-10', 'tydenni-cile-20', 'tydenni-cile-52',
        -- Schéma 9: Kvíz dne, Bleskovka, Přežití, Ukaž na mapě, Odhadni a Seřaď
        'kviz-dne', 'kviz-dne-10', 'kviz-dne-50', 'kviz-dne-100', 'kviz-dne-365',
        'kviz-serie-3', 'kviz-tyden', 'kviz-serie-14', 'kviz-serie-30', 'kviz-serie-100',
        'kviz-perfekt', 'kviz-perfekt-5', 'kviz-perfekt-20', 'kviz-perfekt-50', 'kviz-perfekt-100',
        -- Schéma 73: Víkendový kvíz
        'vikend-kviz', 'vikend-kviz-5', 'vikend-kviz-10', 'vikend-kviz-25', 'vikend-kviz-50', 'vikend-perfekt', 'vikend-perfekt-3', 'vikend-perfekt-5', 'vikend-perfekt-10', 'vikend-perfekt-25',
        'bleskovka-8', 'bleskovka-12', 'bleskovka-16', 'bleskovka-20', 'bleskovka-25',
        'preziti-10', 'preziti-20', 'preziti-35', 'preziti-50', 'preziti-75',
        'mapa-5', 'mapa-25', 'mapa-100', 'mapa-250', 'mapa-500', 'odhad-5', 'odhad-25', 'odhad-100', 'odhad-250', 'odhad-500',
        'serad-5', 'serad-25', 'serad-100', 'serad-250', 'serad-500',
        -- Schéma 18: Album sbírky (milníky sbírky a celé sekce alba)
        'sberatel-25', 'sberatel-50', 'sberatel-75', 'sberatel-100',
        'album-avatars', 'album-accessories', 'album-themes', 'album-badges', 'album-diplomas',
        -- Schéma 19: Tajemná otázka dne (vyřešené tajemné otázky)
        'detektiv', 'detektiv-7', 'detektiv-30', 'detektiv-100', 'detektiv-365',
        -- Schéma 21: Zlatá otázka (správně zodpovězené zlaté otázky)
        'zlatokop-10', 'zlatokop-50', 'zlatokop-100',
        -- Schéma 21: Boss týdne (emblémy poražených bossů)
        'boss-kapitan', 'boss-rytir', 'boss-alchymista', 'boss-amper', 'boss-maestro', 'boss-druid', 'boss-olympan', 'boss-reziser',
        -- Schéma 51: emblémy dalších bossů týdne předem (do hry je pustí až scripts/boss-zapoj.mjs, až budou mít obrázky)
        'boss-herold', 'boss-permonik', 'boss-stavitel', 'boss-malir', 'boss-kronikar', 'boss-trener', 'boss-vynalezce', 'boss-sefkuchar',
        -- Schéma 21: Dobývání (vyhrané hry)
        'dobyvatel', 'dobyvatel-3', 'dobyvatel-10', 'dobyvatel-25', 'dobyvatel-50',
        -- Schéma 21: Kamarádské sázky (rozhodnuté sázky a vyhrané sázky v řadě)
        'sazky-1', 'sazkar', 'sazky-15', 'sazky-30', 'sazky-60', 'sazky-v-rade-3', 'sazky-v-rade-5', 'sazky-v-rade-7', 'sazky-v-rade-10', 'sazky-v-rade-15',
        -- Schéma 36: Řetězovka dne (dohrané dny a celé řetězy bez Záchrany)
        'retezovka', 'retezovka-10', 'retezovka-30', 'retezovka-100', 'retezovka-365',
        'retezovka-cela', 'retezovka-cela-5', 'retezovka-cela-15', 'retezovka-cela-30', 'retezovka-cela-60'
    ]::text[];
$$;

-- Export dat (schéma 73: i 'vikendovy_kviz'); tabulku weekend_quiz_results založí blok 73 níž (plpgsql ji hledá až při spuštění)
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
    ) into result;
    return result;
end;
$$;

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- Skupiny odznaků (schéma 73: vikend-kviz a vikend-perfekt)
create or replace function public.badge_tiers() returns table (grp text, tiers text[])
language sql immutable set search_path = public as $$
    select * from (values
        ('odpovedi', array['prvni-krok', 'odpovedi-10', 'odpovedi-50', 'stovka', 'odpovedi-250', 'odpovedi-500', 'tisicovka', 'odpovedi-2500', 'odpovedi-5000', 'odpovedi-10000']),
        ('rada', array['rada-5', 'strelec', 'neomylny', 'rada-50', 'rada-100', 'rada-200']),
        ('serie', array['serie-3', 'tyden', 'serie-14', 'mesic', 'serie-60', 'serie-100', 'serie-200', 'serie-365']),
        ('dny', array['dny-5', 'dny-15', 'dny-30', 'dny-60', 'dny-100', 'dny-200', 'dny-365']),
        ('dokonale', array['dokonaly-den', 'dokonale-3', 'dokonale-7', 'dokonale-14', 'dokonale-30', 'dokonale-60']),
        ('dnes', array['dnes-10', 'dnes-50', 'dnes-100', 'dnes-250', 'dnes-500', 'dnes-1000']),
        ('bez-napovedy', array['bez-napovedy-10', 'bez-napovedy', 'bez-napovedy-100', 'bez-napovedy-500', 'bez-napovedy-1000', 'bez-napovedy-2500']),
        ('psani', array['psani-10', 'pisatel', 'psani-100', 'psani-500', 'psani-1000', 'psani-2500']),
        ('tezke', array['do-hloubky', 'tezke-50', 'tezke-200', 'tezke-500', 'tezke-1000']),
        ('chyby', array['chyby-10', 'chyby-50', 'chyby-200', 'chyby-500', 'chyby-1000']),
        ('vyzvy', array['soupere', 'vyzvy-5', 'vyzvy-25', 'vyzvy-100', 'vyzvy-250', 'vyzvy-500']),
        ('vyhry', array['vitez', 'vyhry-5', 'gladiator', 'vyhry-25', 'vyhry-50', 'vyhry-100']),
        ('vyhry-v-rade', array['vyhry-v-rade-3', 'vyhry-v-rade-5', 'vyhry-v-rade-10', 'vyhry-v-rade-15', 'vyhry-v-rade-25']),
        ('zalozene', array['zalozene-1', 'zalozene-10', 'zalozene-50', 'zalozene-100', 'zalozene-250']),
        ('perfektni-vyzvy', array['perfektni-vyzvy-1', 'perfektni-vyzvy-5', 'perfektni-vyzvy-25', 'perfektni-vyzvy-50', 'perfektni-vyzvy-100']),
        ('uroven', array['uroven-5', 'znalec', 'uroven-20', 'mudrc', 'uroven-50', 'uroven-65', 'uroven-80', 'uroven-100']),
        ('poznane', array['poznane-100', 'poznane-500', 'poznane-1000', 'poznane-3000', 'poznane-5000', 'poznane-10000']),
        ('vsestrannost', array['vsestrannost-3', 'vsestrannost-6', 'vsestrannost-9', 'vsestrannost-12', 'vsestranny']),
        ('hvezdy', array['hvezdy-1', 'hvezdy-2', 'hvezdar', 'hvezdy-4', 'mistr-oboru']),
        ('vsechna-temata', array['vsechna-temata-1', 'vsechna-temata-2', 'vsechna-temata-3', 'vsechna-temata-4', 'vsechna-temata-5']),
        ('tema-zemepis', array['tema-zemepis-25', 'tema-zemepis-100', 'tema-zemepis-300', 'tema-zemepis-600', 'tema-zemepis-1000']),
        ('tema-vlajky', array['tema-vlajky-25', 'tema-vlajky-100', 'tema-vlajky-300', 'tema-vlajky-600', 'tema-vlajky-1000']),
        ('tema-historie', array['tema-historie-25', 'tema-historie-100', 'tema-historie-300', 'tema-historie-600', 'tema-historie-1000']),
        ('tema-mytologie', array['tema-mytologie-25', 'tema-mytologie-100', 'tema-mytologie-300', 'tema-mytologie-600', 'tema-mytologie-1000']),
        ('tema-biologie', array['tema-biologie-25', 'tema-biologie-100', 'tema-biologie-300', 'tema-biologie-600', 'tema-biologie-1000']),
        ('tema-geologie', array['tema-geologie-25', 'tema-geologie-100', 'tema-geologie-300', 'tema-geologie-600', 'tema-geologie-1000']),
        ('tema-chemie', array['tema-chemie-25', 'tema-chemie-100', 'tema-chemie-300', 'tema-chemie-600', 'tema-chemie-1000']),
        ('tema-fyzika', array['tema-fyzika-25', 'tema-fyzika-100', 'tema-fyzika-300', 'tema-fyzika-600', 'tema-fyzika-1000']),
        ('tema-umeni', array['tema-umeni-25', 'tema-umeni-100', 'tema-umeni-300', 'tema-umeni-600', 'tema-umeni-1000']),
        ('tema-architektura', array['tema-architektura-25', 'tema-architektura-100', 'tema-architektura-300', 'tema-architektura-600', 'tema-architektura-1000']),
        ('tema-hudba', array['tema-hudba-25', 'tema-hudba-100', 'tema-hudba-300', 'tema-hudba-600', 'tema-hudba-1000']),
        ('tema-literatura', array['tema-literatura-25', 'tema-literatura-100', 'tema-literatura-300', 'tema-literatura-600', 'tema-literatura-1000']),
        ('tema-film', array['tema-film-25', 'tema-film-100', 'tema-film-300', 'tema-film-600', 'tema-film-1000']),
        ('tema-sport', array['tema-sport-25', 'tema-sport-100', 'tema-sport-300', 'tema-sport-600', 'tema-sport-1000']),
        ('tema-technika', array['tema-technika-25', 'tema-technika-100', 'tema-technika-300', 'tema-technika-600', 'tema-technika-1000']),
        ('tema-jidlo', array['tema-jidlo-25', 'tema-jidlo-100', 'tema-jidlo-300', 'tema-jidlo-600', 'tema-jidlo-1000']),
        ('zbehly-zemepis', array['zbehly-zemepis-5', 'zbehly-zemepis', 'zbehly-zemepis-25', 'zbehly-zemepis-50', 'zbehly-zemepis-100']),
        ('zbehly-vlajky', array['zbehly-vlajky-5', 'zbehly-vlajky', 'zbehly-vlajky-25', 'zbehly-vlajky-50', 'zbehly-vlajky-100']),
        ('zbehly-historie', array['zbehly-historie-5', 'zbehly-historie', 'zbehly-historie-25', 'zbehly-historie-50', 'zbehly-historie-100']),
        ('zbehly-mytologie', array['zbehly-mytologie-5', 'zbehly-mytologie', 'zbehly-mytologie-25', 'zbehly-mytologie-50', 'zbehly-mytologie-100']),
        ('zbehly-biologie', array['zbehly-biologie-5', 'zbehly-biologie', 'zbehly-biologie-25', 'zbehly-biologie-50', 'zbehly-biologie-100']),
        ('zbehly-geologie', array['zbehly-geologie-5', 'zbehly-geologie', 'zbehly-geologie-25', 'zbehly-geologie-50', 'zbehly-geologie-100']),
        ('zbehly-chemie', array['zbehly-chemie-5', 'zbehly-chemie', 'zbehly-chemie-25', 'zbehly-chemie-50', 'zbehly-chemie-100']),
        ('zbehly-fyzika', array['zbehly-fyzika-5', 'zbehly-fyzika', 'zbehly-fyzika-25', 'zbehly-fyzika-50', 'zbehly-fyzika-100']),
        ('zbehly-umeni', array['zbehly-umeni-5', 'zbehly-umeni', 'zbehly-umeni-25', 'zbehly-umeni-50', 'zbehly-umeni-100']),
        ('zbehly-architektura', array['zbehly-architektura-5', 'zbehly-architektura', 'zbehly-architektura-25', 'zbehly-architektura-50', 'zbehly-architektura-100']),
        ('zbehly-hudba', array['zbehly-hudba-5', 'zbehly-hudba', 'zbehly-hudba-25', 'zbehly-hudba-50', 'zbehly-hudba-100']),
        ('zbehly-literatura', array['zbehly-literatura-5', 'zbehly-literatura', 'zbehly-literatura-25', 'zbehly-literatura-50', 'zbehly-literatura-100']),
        ('zbehly-film', array['zbehly-film-5', 'zbehly-film', 'zbehly-film-25', 'zbehly-film-50', 'zbehly-film-100']),
        ('zbehly-sport', array['zbehly-sport-5', 'zbehly-sport', 'zbehly-sport-25', 'zbehly-sport-50', 'zbehly-sport-100']),
        ('zbehly-technika', array['zbehly-technika-5', 'zbehly-technika', 'zbehly-technika-25', 'zbehly-technika-50', 'zbehly-technika-100']),
        ('zbehly-jidlo', array['zbehly-jidlo-5', 'zbehly-jidlo', 'zbehly-jidlo-25', 'zbehly-jidlo-50', 'zbehly-jidlo-100']),
        ('turnaje', array['turnaj-ucast', 'turnaj-ctvrtfinale', 'turnaj-semifinale', 'turnaj-bronz', 'turnaj-stribro', 'turnaj-zlato']),
        ('turnaj-postupy', array['turnaj-postupy-1', 'turnaj-postupy-5', 'turnaj-postupy-15', 'turnaj-postupy-30', 'turnaj-postupy-60']),
        ('tydenni-cile', array['tydenni-cile', 'tydenni-cile-5', 'tydenni-cile-10', 'tydenni-cile-20', 'tydenni-cile-52']),
        ('kviz-dne', array['kviz-dne', 'kviz-dne-10', 'kviz-dne-50', 'kviz-dne-100', 'kviz-dne-365']),
        ('kviz-serie', array['kviz-serie-3', 'kviz-tyden', 'kviz-serie-14', 'kviz-serie-30', 'kviz-serie-100']),
        ('kviz-perfekt', array['kviz-perfekt', 'kviz-perfekt-5', 'kviz-perfekt-20', 'kviz-perfekt-50', 'kviz-perfekt-100']),
        ('vikend-kviz', array['vikend-kviz', 'vikend-kviz-5', 'vikend-kviz-10', 'vikend-kviz-25', 'vikend-kviz-50']),
        ('vikend-perfekt', array['vikend-perfekt', 'vikend-perfekt-3', 'vikend-perfekt-5', 'vikend-perfekt-10', 'vikend-perfekt-25']),
        ('bleskovka', array['bleskovka-8', 'bleskovka-12', 'bleskovka-16', 'bleskovka-20', 'bleskovka-25']),
        ('preziti', array['preziti-10', 'preziti-20', 'preziti-35', 'preziti-50', 'preziti-75']),
        ('mapa', array['mapa-5', 'mapa-25', 'mapa-100', 'mapa-250', 'mapa-500']),
        ('odhad', array['odhad-5', 'odhad-25', 'odhad-100', 'odhad-250', 'odhad-500']),
        ('serad', array['serad-5', 'serad-25', 'serad-100', 'serad-250', 'serad-500']),
        ('detektiv', array['detektiv', 'detektiv-7', 'detektiv-30', 'detektiv-100', 'detektiv-365']),
        ('retezovka', array['retezovka', 'retezovka-10', 'retezovka-30', 'retezovka-100', 'retezovka-365']),
        ('retezovka-cela', array['retezovka-cela', 'retezovka-cela-5', 'retezovka-cela-15', 'retezovka-cela-30', 'retezovka-cela-60']),
        ('zlatokop', array['zlatokop-10', 'zlatokop-50', 'zlatokop-100']),
        ('dobyvatel', array['dobyvatel', 'dobyvatel-3', 'dobyvatel-10', 'dobyvatel-25', 'dobyvatel-50']),
        ('sazky', array['sazky-1', 'sazkar', 'sazky-15', 'sazky-30', 'sazky-60']),
        ('sazky-v-rade', array['sazky-v-rade-3', 'sazky-v-rade-5', 'sazky-v-rade-7', 'sazky-v-rade-10', 'sazky-v-rade-15']),
        ('sberatel', array['sberatel-25', 'sberatel-50', 'sberatel-75', 'sberatel-100']),
        ('album-avatars', array['album-avatars']),
        ('album-accessories', array['album-accessories']),
        ('album-themes', array['album-themes']),
        ('album-badges', array['album-badges']),
        ('album-diplomas', array['album-diplomas']),
        ('boss-kapitan', array['boss-kapitan']),
        ('boss-rytir', array['boss-rytir']),
        ('boss-alchymista', array['boss-alchymista']),
        ('boss-amper', array['boss-amper']),
        ('boss-maestro', array['boss-maestro']),
        ('boss-druid', array['boss-druid']),
        ('boss-olympan', array['boss-olympan']),
        ('boss-reziser', array['boss-reziser']),
        ('boss-herold', array['boss-herold']),
        ('boss-permonik', array['boss-permonik']),
        ('boss-stavitel', array['boss-stavitel']),
        ('boss-malir', array['boss-malir']),
        ('boss-kronikar', array['boss-kronikar']),
        ('boss-trener', array['boss-trener']),
        ('boss-vynalezce', array['boss-vynalezce']),
        ('boss-sefkuchar', array['boss-sefkuchar'])
    ) as t (grp, tiers);
$$;

-- ===== 73: Víkendový kvíz (docs/sovicka/54-vikendovy-kviz.md) — ZAČÁTEK BLOKU =====
-- O tematickém víkendu (weekend.js: každý druhý víkend od pátku 2. 1. 2026, od pátku 18:00 do neděle 24:00 pražského času; první
-- Víkendový kvíz 18. 12. 2026) deset otázek z užšího okruhu tématu víkendu, stejných pro všechny, jeden pokus a pořadí víkendu.
-- Postup jako Kvíz dne (blok 7): řádek pokusu vznikne jen jednou, každá odpověď se hned uloží, čas měří server, pořadí: víc bodů,
-- při shodě kratší čas. Po konci víkendu se nedohraný pokus počítá, jak stál. Tabulku hráč jen čte (svůj řádek), zapisují funkce níže.
-- Otázky víkendu (semínka mudrlant-vikend-<pátek>:otazka:<0–9>) jsou zamrzlé jako u denních módů (blok 33): uložit je jde jen během
-- jejich víkendu, číst je může každý. Jde spustit opakovaně.
create table if not exists public.weekend_quiz_results (
    user_id uuid not null references public.profiles (id) on delete cascade,
    friday date not null,
    answered smallint not null default 0,
    correct smallint not null default 0,
    score smallint not null default 0,
    time_ms integer not null default 0,
    -- bit i = otázka i zodpovězená správně (sdílená mřížka 🟩🟥)
    bitmap integer not null default 0,
    -- volání start/answer o tomto víkendu (limit proti zahlcení)
    calls smallint not null default 0,
    started_at timestamptz not null default now(),
    last_at timestamptz not null default now(),
    finished_at timestamptz,
    primary key (user_id, friday)
);
alter table public.weekend_quiz_results drop constraint if exists weekend_quiz_results_values;
alter table public.weekend_quiz_results add constraint weekend_quiz_results_values check (
    extract(isodow from friday) = 5
    and answered between 0 and 10 and correct between 0 and answered and score between correct and 4 * correct
    and time_ms between 0 and 3000000 and bitmap >= 0 and bitmap < (1 << answered::integer)
    and correct = length(replace((bitmap::bit(10))::text, '0', ''))
    and calls between 0 and 1000 and (finished_at is null) = (answered < 10));
create index if not exists weekend_quiz_results_rank on public.weekend_quiz_results (friday, score desc, time_ms);
alter table public.weekend_quiz_results enable row level security;
drop policy if exists "víkendový kvíz: vlastní řádky" on public.weekend_quiz_results;
create policy "víkendový kvíz: vlastní řádky" on public.weekend_quiz_results for select to authenticated using (user_id = auth.uid());
revoke all on public.weekend_quiz_results from anon, authenticated;
grant select on public.weekend_quiz_results to authenticated;

-- Pátek běžícího víkendu s Víkendovým kvízem (pražský čas), jinak null: pátek od 18:00, sobota, neděle; jen tematický víkend (sudý
-- týden od 2. 1. 2026, jako weekend.js) od 18. 12. 2026. mudrlant.test_now používají jen testy (z API ho klient nastavit nemůže).
create or replace function public.weekend_quiz_friday() returns date
language plpgsql stable set search_path = public as $$
declare
    t timestamp := coalesce(nullif(current_setting('mudrlant.test_now', true), '')::timestamptz, now()) at time zone 'Europe/Prague';
    dow integer := extract(isodow from t)::integer;
    f date;
begin
    if dow = 5 and extract(hour from t) >= 18 then f := t::date;
    elsif dow = 6 then f := t::date - 1;
    elsif dow = 7 then f := t::date - 2;
    else return null;
    end if;
    if f < date '2026-12-18' or ((f - date '2026-01-02') / 7) % 2 <> 0 then return null; end if;
    return f;
end;
$$;
-- Stav pokusu jako JSON pro aplikaci (r bez řádku = ještě nezačatý; f null = víkend s kvízem neběží)
create or replace function public.weekend_quiz_json(r public.weekend_quiz_results, f date) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('friday', f, 'started', r.user_id is not null, 'answered', coalesce(r.answered, 0), 'correct', coalesce(r.correct, 0),
        'score', coalesce(r.score, 0), 'time_ms', coalesce(r.time_ms, 0), 'bitmap', coalesce(r.bitmap, 0), 'finished', r.finished_at is not null)
$$;

-- Stav přihlášeného hráče o běžícím víkendu (nic nezakládá)
create or replace function public.weekend_quiz_state() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); f date := public.weekend_quiz_friday(); r public.weekend_quiz_results;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if f is not null then select * into r from public.weekend_quiz_results where user_id = uid and friday = f; end if;
    return public.weekend_quiz_json(r, f);
end;
$$;

-- Začátek (nebo pokračování) pokusu: řádek vznikne jen jednou, čas začátku určuje server. Nejvýš 40 volání start/answer za víkend.
create or replace function public.weekend_quiz_start() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); f date := public.weekend_quiz_friday(); r public.weekend_quiz_results;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if f is null then raise exception 'Víkendový kvíz teď neběží.' using errcode = '22023'; end if;
    insert into public.weekend_quiz_results (user_id, friday) values (uid, f) on conflict (user_id, friday) do nothing;
    select * into r from public.weekend_quiz_results where user_id = uid and friday = f for update;
    if r.calls >= 40 then raise exception 'Příliš mnoho pokusů o uložení Víkendového kvízu.' using errcode = '22023'; end if;
    update public.weekend_quiz_results set calls = calls + 1 where user_id = uid and friday = f returning * into r;
    return public.weekend_quiz_json(r, f);
end;
$$;

-- Odpověď na otázku idx (od 0); for_friday = víkend, pro který aplikace otázky losovala (po konci víkendu už neplatí).
-- Stejná odpověď poslaná znovu (ztracená odpověď serveru) nic nezmění; jinou odpověď na zodpovězenou otázku server odmítne.
create or replace function public.weekend_quiz_answer(for_friday date, idx integer, is_correct boolean, points integer, ms integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); f date := public.weekend_quiz_friday(); r public.weekend_quiz_results; gap bigint; counted integer;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if f is null or for_friday is distinct from f then raise exception 'Tenhle Víkendový kvíz už skončil.' using errcode = '22023'; end if;
    if idx is null or idx < 0 or idx > 9 or is_correct is null or points is null or ms is null then raise exception 'Neplatná odpověď.' using errcode = '22023'; end if;
    if (is_correct and (points < 1 or points > 4)) or (not is_correct and points <> 0) then raise exception 'Neplatné body.' using errcode = '22023'; end if;
    select * into r from public.weekend_quiz_results where user_id = uid and friday = f for update;
    if r.user_id is null then raise exception 'Víkendový kvíz nejdřív začni.' using errcode = '22023'; end if;
    if r.calls >= 40 then raise exception 'Příliš mnoho pokusů o uložení Víkendového kvízu.' using errcode = '22023'; end if;
    if idx < r.answered then
        if ((r.bitmap >> idx) & 1 = 1) = is_correct then
            update public.weekend_quiz_results set calls = calls + 1 where user_id = uid and friday = f returning * into r;
            return public.weekend_quiz_json(r, f);
        end if;
        raise exception 'Na tuhle otázku už odpověď máš.' using errcode = '22023';
    end if;
    if idx > r.answered then raise exception 'Nejdřív se musí uložit předchozí otázka.' using errcode = '22023'; end if;
    if ms < 500 then raise exception 'Odpověď přišla příliš rychle.' using errcode = '22023'; end if;
    -- čas na otázku: aspoň to, co uplynulo od předchozí odpovědi (bez 15 s na načtení), nejvýš 5 minut
    gap := floor(extract(epoch from (now() - r.last_at)) * 1000)::bigint;
    counted := least(greatest(ms::bigint, gap - 15000), 300000)::integer;
    update public.weekend_quiz_results set
        answered = answered + 1,
        correct = correct + (case when is_correct then 1 else 0 end),
        score = score + points,
        time_ms = time_ms + counted,
        bitmap = bitmap | (case when is_correct then 1 << idx else 0 end),
        last_at = now(),
        calls = calls + 1,
        finished_at = case when answered + 1 = 10 then now() end
    where user_id = uid and friday = f
    returning * into r;
    return public.weekend_quiz_json(r, f);
end;
$$;

-- Pokusy, které se o víkendu f počítají do pořadí: dohrané, a po konci víkendu i nedohrané (jak stály)
create or replace function public.weekend_quiz_counted(f date) returns setof public.weekend_quiz_results
language sql stable set search_path = public as $$
    select r.* from public.weekend_quiz_results r
    where r.friday = f and r.answered > 0 and (r.finished_at is not null or f is distinct from public.weekend_quiz_friday())
$$;
-- Víkend pořadí: for_friday null = běžící; jen pátek s Víkendovým kvízem, který už začal (od 18. 12. 2026)
create or replace function public.weekend_quiz_board_friday(for_friday date) returns date
language plpgsql stable set search_path = public as $$
declare f date := coalesce(for_friday, public.weekend_quiz_friday()); t timestamptz := coalesce(nullif(current_setting('mudrlant.test_now', true), '')::timestamptz, now());
begin
    if f is null then raise exception 'Víkendový kvíz teď není.' using errcode = '22023'; end if;
    if extract(isodow from f) <> 5 or f < date '2026-12-18' or ((f - date '2026-01-02') / 7) % 2 <> 0
        or (f + time '18:00') at time zone 'Europe/Prague' > t then
        raise exception 'Pořadí tohohle víkendu není.' using errcode = '22023';
    end if;
    return f;
end;
$$;

-- Pořadí víkendu: top N (výchozí 50, nejvýš 100) a moje místo. Jen veřejné údaje profilu.
create or replace function public.weekend_quiz_board(for_friday date default null, top_n integer default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); f date; n integer := least(greatest(coalesce(top_n, 50), 1), 100); result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    f := public.weekend_quiz_board_friday(for_friday);
    with ranked as (
        select c.user_id, c.score, c.correct, c.time_ms, c.bitmap, c.answered,
            (rank() over (order by c.score desc, c.time_ms))::integer as place,
            (row_number() over (order by c.score desc, c.time_ms, c.finished_at nulls last, c.user_id))::integer as pos
        from public.weekend_quiz_counted(f) c
    )
    select jsonb_build_object(
        'friday', f,
        'total', (select count(*) from ranked),
        'top', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'score', k.score, 'correct', k.correct, 'time_ms', k.time_ms, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= n), '[]'::jsonb),
        'me', (select jsonb_build_object('rank', k.place, 'score', k.score, 'correct', k.correct, 'time_ms', k.time_ms, 'bitmap', k.bitmap, 'answered', k.answered)
            from ranked k where k.user_id = uid)
    ) into result;
    return result;
end;
$$;

-- Pořadí mezi přáteli (přijatá přátelství oběma směry) a mnou; friends = počet přátel (aplikace pozná „nemáš přátele“ od „ještě nehráli“)
create or replace function public.weekend_quiz_friends(for_friday date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); f date; result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    f := public.weekend_quiz_board_friday(for_friday);
    with circle as (
        select case when fr.user_id = uid then fr.friend_id else fr.user_id end as id
        from public.friendships fr where fr.status = 'accepted' and uid in (fr.user_id, fr.friend_id)
    ), ranked as (
        select c.user_id, c.score, c.correct, c.time_ms,
            (rank() over (order by c.score desc, c.time_ms))::integer as place,
            (row_number() over (order by c.score desc, c.time_ms, c.finished_at nulls last, c.user_id))::integer as pos
        from public.weekend_quiz_counted(f) c where c.user_id = uid or c.user_id in (select id from circle)
    )
    select jsonb_build_object(
        'friday', f,
        'friends', (select count(*) from circle),
        'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', k.place, 'id', p.id, 'display_name', p.display_name, 'avatar', p.avatar, 'color', p.color,
                'frame', p.frame, 'title_pref', p.title_pref, 'owl', p.owl, 'prestige', p.prestige, 'score', k.score, 'correct', k.correct, 'time_ms', k.time_ms, 'me', k.user_id = uid) order by k.pos)
            from ranked k join public.profiles p on p.id = k.user_id where k.pos <= 200), '[]'::jsonb)
    ) into result;
    return result;
end;
$$;

-- Zamrzlé otázky (blok 33): semínka Víkendového kvízu jdou uložit jen během jejich víkendu, číst je může každý
create or replace function public.daily_snapshot_seed_ok(s text) returns boolean
language plpgsql stable set search_path = public as $$
declare
    today date := public.daily_quiz_today();
    m text[];
    d date;
begin
    if s is null then return false; end if;
    m := regexp_match(s, '^mudrlant-(?:dnes-([0-9]{4}-[0-9]{2}-[0-9]{2}):[a-z]{2,20}|retezovka-([0-9]{4}-[0-9]{2}-[0-9]{2})|tajemna-([0-9]{4}-[0-9]{2}-[0-9]{2}))$');
    if m is not null then
        begin d := coalesce(m[1], m[2], m[3])::date; exception when others then return false; end;
        return d in (today, today - 1);
    end if;
    m := regexp_match(s, '^mudrlant-boss-([0-9]{4}-[0-9]{2}-[0-9]{2})-([1-3]):otazka:([0-9])$');
    if m is not null then
        begin d := m[1]::date; exception when others then return false; end;
        return extract(isodow from d) = 1 and d in (date_trunc('week', today)::date, date_trunc('week', today)::date - 7);
    end if;
    m := regexp_match(s, '^mudrlant-vikend-([0-9]{4}-[0-9]{2}-[0-9]{2}):otazka:([0-9])$');
    if m is not null then
        begin d := m[1]::date; exception when others then return false; end;
        return coalesce(d = public.weekend_quiz_friday(), false);
    end if;
    return false;
end;
$$;
create or replace function public.daily_snapshot_public(s text) returns boolean
language sql immutable set search_path = public as $$
    select s ~ '^mudrlant-(?:kviz-dne-[0-9]{4}-[0-9]{2}-[0-9]{2}:otazka:[0-9]|dnes-[0-9]{4}-[0-9]{2}-[0-9]{2}:[a-z]{2,20}|retezovka-[0-9]{4}-[0-9]{2}-[0-9]{2}|tajemna-[0-9]{4}-[0-9]{2}-[0-9]{2}|boss-[0-9]{4}-[0-9]{2}-[0-9]{2}-[1-3]:otazka:[0-9]|vikend-[0-9]{4}-[0-9]{2}-[0-9]{2}:otazka:[0-9])$'
$$;

-- Jako v bloku 33, navíc semínka Víkendového kvízu (daily_snapshot_seed_ok)
create or replace function public.question_snapshot_claim(seed text, data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    s text := question_snapshot_claim.seed;
    payload jsonb := question_snapshot_claim.data;
    today date := public.daily_quiz_today();
    m text[];
    d date;
    allowed boolean := false;
    stored jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if s is null or char_length(s) not between 1 and 200 or s !~ '^[A-Za-z0-9._:-]+$' then raise exception 'Neplatné semínko otázky.' using errcode = '22023'; end if;
    if payload is null or jsonb_typeof(payload) <> 'object' then raise exception 'Neplatná otázka.' using errcode = '22023'; end if;
    if octet_length(payload::text) > 150000 then raise exception 'Otázka je příliš velká.' using errcode = '22023'; end if;
    select q.data into stored from public.question_snapshots q where q.seed = s;
    if stored is not null then return stored; end if;
    -- Kvíz dne: jen dnešek a včerejšek (pokus začatý před půlnocí se dohrává po ní)
    m := regexp_match(s, '^mudrlant-kviz-dne-([0-9]{4}-[0-9]{2}-[0-9]{2}):otazka:([0-9])$');
    if m is not null then
        begin d := m[1]::date; exception when others then d := null; end;
        if d is null or d not in (today, today - 1) then raise exception 'Otázky Kvízu dne jde uložit jen za dnešek.' using errcode = '22023'; end if;
        allowed := true;
    end if;
    -- Denní módy (schéma 33): Dnešní otázky, Řetězovka, Tajemná otázka (dnešek a včerejšek), Boss týdne (tento a minulý týden)
    -- a Víkendový kvíz (blok 73: jen během svého víkendu)
    if not allowed and s ~ '^mudrlant-(dnes|retezovka|tajemna|boss|vikend)-' then
        if not public.daily_snapshot_seed_ok(s) then raise exception 'Otázky denních módů jde uložit jen za dnešek.' using errcode = '22023'; end if;
        allowed := true;
    end if;
    -- Zápas turnaje: jen hráč zápasu v tom kole
    if not allowed then
        m := regexp_match(s, '^(.+)-r([0-9]{1,2}):([0-9]{1,2})$');
        if m is not null and m[3]::integer < 20 then
            allowed := exists (select 1 from public.tournaments t join public.tournament_matches mm on mm.tournament_id = t.id
                where t.seed = m[1] and mm.round = m[2]::integer and uid in (mm.p1, mm.p2));
        end if;
    end if;
    -- Výzva: nejstarší výzva s tímhle semínkem, kterou hráč smí hrát (jako pravidlo zápisu výsledku), a pořadí v rozsahu jejích otázek
    if not allowed then
        m := regexp_match(s, '^(.+):([0-9]{1,2})$');
        if m is not null then
            select (c.invited_id is null or uid in (c.invited_id, c.creator_id)) and m[2]::integer < c.count into allowed
            from public.challenges c where c.seed = m[1] order by c.created_at, c.id limit 1;
            allowed := coalesce(allowed, false);
        end if;
    end if;
    if not allowed then raise exception 'Tuhle otázku uložit nejde.' using errcode = '42501'; end if;
    if (select count(*) from public.question_snapshots q where q.created_by = uid and q.created_at > now() - interval '1 hour') >= 400 then
        raise exception 'Příliš mnoho nových otázek, zkus to za chvíli.' using errcode = '22023';
    end if;
    insert into public.question_snapshots (seed, data, created_by) values (s, payload, uid) on conflict on constraint question_snapshots_pkey do nothing;
    select q.data into stored from public.question_snapshots q where q.seed = s;
    return stored;
end;
$$;

-- Pomocné funkce jen interně; hráč volá jen stav, start, odpověď, pořadí a přátele (anon nic); uložené otázky čte i anon (blok 33)
revoke all on function public.weekend_quiz_friday(), public.weekend_quiz_json(public.weekend_quiz_results, date), public.weekend_quiz_counted(date),
    public.weekend_quiz_board_friday(date), public.daily_snapshot_seed_ok(text), public.daily_snapshot_public(text) from public, anon, authenticated;
revoke all on function public.weekend_quiz_state(), public.weekend_quiz_start(), public.weekend_quiz_answer(date, integer, boolean, integer, integer),
    public.weekend_quiz_board(date, integer), public.weekend_quiz_friends(date), public.question_snapshot_claim(text, jsonb) from public, anon;
grant execute on function public.weekend_quiz_state(), public.weekend_quiz_start(), public.weekend_quiz_answer(date, integer, boolean, integer, integer),
    public.weekend_quiz_board(date, integer), public.weekend_quiz_friends(date), public.question_snapshot_claim(text, jsonb) to authenticated;
-- ===== 73: Víkendový kvíz — KONEC BLOKU =====

-- ===== Verze schématu =====
-- 73: Víkendový kvíz o tematickém víkendu (weekend_quiz_results; weekend_quiz_state/start/answer/board/friends; odznaky vikend-kviz
--     a vikend-perfekt; zamrzlé otázky mudrlant-vikend-<pátek>:otazka:<i> v daily_snapshot_seed_ok, daily_snapshot_public
--     a question_snapshot_claim; export_my_data má i 'vikendovy_kviz').
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 73 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
