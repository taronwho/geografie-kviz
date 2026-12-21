-- Aktualizace databáze ze schématu 91 na 92 (Čistý den, docs/sovicka/76-cisty-den.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 91 (vyjmuto ze schema.sql): katalog a skupiny odznaků (cisty-mesic), export dat s čistými dny, blok 92 (tabulka
-- clean_days, funkce clean_day_feathers, clean_day_json, claim_clean_day a clean_days_list) a verzi schématu. Stávající data se nemění.
-- Spouští se jen na databázi se schématem 91; jde spustit i opakovaně. Po spuštění: select schema_version(); musí vrátit 92.

-- Katalog odznaků (schéma 92: Čistý měsíc)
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
        'retezovka-cela', 'retezovka-cela-5', 'retezovka-cela-15', 'retezovka-cela-30', 'retezovka-cela-60',
        -- Schéma 92: Čistý den (celé čisté měsíce)
        'cisty-mesic', 'cisty-mesic-2', 'cisty-mesic-3', 'cisty-mesic-6', 'cisty-mesic-12'
    ]::text[];
$$;

-- Skupiny odznaků (schéma 92: cisty-mesic za skupinou sazky-v-rade, stejně jako BADGE_GROUPS v quiz-core.js)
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
        ('cisty-mesic', array['cisty-mesic', 'cisty-mesic-2', 'cisty-mesic-3', 'cisty-mesic-6', 'cisty-mesic-12']),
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

-- Export dat (schéma 92: ciste_dny)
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
    into result;
    return result;
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- ===== 92: Čistý den (docs/sovicka/76-cisty-den.md) — ZAČÁTEK BLOKU =====
-- Čistý den: hráč za pražský den dohraje všechny hry dne, splní potřeby tvorů v Hnízdě a odklikne upozornění (posoudí aplikace,
-- cisty-den.js). Pak jednou za den zavolá claim_clean_day(den): server den zapíše s odměnou a sérií. Jen přihlášený hráč, jen dnešní
-- pražský den, nebo včerejší do 00:10 (oslava a síť můžou přejít přes půlnoc; delší okno by dovolilo dopisovat staré dny a vyrábět
-- si sérii) a jen s dohraným Kvízem dne toho dne na serveru (jediná hra dne, kterou přihlášený hráč vždy hraje přes server).
-- Jednou za den: druhé volání vrátí týž řádek (fresh = false). Odměna podle hráče a dne (clean_day_feathers): 20 peříček (40 %),
-- 30 (35 %), 40 (25 %); aplikace je připíše do Hnízda jako odměnu cisty|RRRR-MM-DD (nest-cisty.js), takže je zůstatek
-- (nest_market_wallet) přičte, až se Hnízdo uloží do účtu, stejně jako výhru sázky o peříčka. Série = čisté dny po sobě;
-- každý 7. den v řadě (7, 14, 21 …) navíc balíček karet (pack), aplikace ho přidá do Hnízda pod klíčem liga|cisty-RRRR-MM-DD
-- (Blankytný balíček se šancemi Stříbrného za Platinu). clean_days_list(od, do) vrátí čisté dny pro kalendář (nejvýš 401 dnů)
-- a dnešní sérii. Celé čisté měsíce = skupina odznaků Čistý měsíc (cisty-mesic za 1, 2, 3, 6 a 12 měsíců; dává je aplikace,
-- badge_catalog a badge_tiers je znají). Jde spustit opakovaně.
create table if not exists public.clean_days (
    user_id uuid not null references public.profiles (id) on delete cascade,
    day date not null,
    feathers smallint not null,
    streak integer not null,
    pack boolean not null default false,
    created_at timestamptz not null default now(),
    primary key (user_id, day)
);
alter table public.clean_days drop constraint if exists clean_days_values;
alter table public.clean_days add constraint clean_days_values check (
    feathers in (20, 30, 40) and streak between 1 and 100000 and pack = (streak % 7 = 0));
-- Jen přes funkce níž (klient tabulku nečte ani nemění)
alter table public.clean_days enable row level security;
revoke all on public.clean_days from public, anon, authenticated;

-- Peříčka za čistý den: los podle hráče a dne (md5), stejný při každém volání
create or replace function public.clean_day_feathers(p_uid uuid, p_day date) returns smallint
language sql immutable set search_path = public as $$
    select (case when b < 40 then 20 when b < 75 then 30 else 40 end)::smallint
    from (select (('x' || substr(md5(p_uid::text || '|cisty|' || p_day::text), 1, 7))::bit(28)::integer % 100) as b) t
$$;
revoke all on function public.clean_day_feathers(uuid, date) from public, anon, authenticated;

-- Řádek čistého dne pro aplikaci
create or replace function public.clean_day_json(r public.clean_days, p_fresh boolean) returns jsonb
language sql immutable set search_path = public as $$
    select jsonb_build_object('day', r.day, 'feathers', r.feathers, 'streak', r.streak, 'pack', r.pack, 'fresh', p_fresh)
$$;
revoke all on function public.clean_day_json(public.clean_days, boolean) from public, anon, authenticated;

-- Zápis čistého dne (aplikace ho volá po oslavě, nebo znovu, když se zápis nepovedl). Vrací { day, feathers, streak, pack, fresh }.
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
    select c.streak into prev from public.clean_days c where c.user_id = uid and c.day = p_day - 1;
    n := least(coalesce(prev, 0) + 1, 100000);
    insert into public.clean_days (user_id, day, feathers, streak, pack)
    values (uid, p_day, public.clean_day_feathers(uid, p_day), n, n % 7 = 0)
    on conflict (user_id, day) do nothing;
    get diagnostics k = row_count;
    select * into r from public.clean_days c where c.user_id = uid and c.day = p_day;
    return public.clean_day_json(r, k > 0);
end;
$$;
revoke all on function public.claim_clean_day(date) from public, anon;
grant execute on function public.claim_clean_day(date) to authenticated;

-- Čisté dny hráče od–do (kalendář s razítky) a dnešní série (dnešní, jinak včerejší řádek):
-- { today, streak, days: [{ d, f, s, p }] }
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
        'days', coalesce((select jsonb_agg(jsonb_build_object('d', c.day, 'f', c.feathers, 's', c.streak, 'p', c.pack) order by c.day)
            from public.clean_days c where c.user_id = uid and c.day between p_from and p_to), '[]'::jsonb));
end;
$$;
revoke all on function public.clean_days_list(date, date) from public, anon;
grant execute on function public.clean_days_list(date, date) to authenticated;
-- ===== 92: Čistý den — KONEC BLOKU =====

-- 92: Čistý den: tabulka clean_days, claim_clean_day a clean_days_list, odznak cisty-mesic (badge_catalog, badge_tiers), export_my_data
--     má 'ciste_dny', viz blok 92.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 92 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
