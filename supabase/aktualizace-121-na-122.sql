-- Aktualizace databáze ze schématu 121 na 122 (nové předměty do Hnízda: jídlo, hračky, péče, výzdoba a Bylinka zapomnění; docs/sovicka/138-nove-predmety.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 121: seznam předmětů, které jdou darovat, prodat a vyměnit (nest_admin_item_ids), odemčení postavičky
-- Komár v kravatě (unlock_catalog_more) a verze schématu (122).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 122.

create or replace function public.nest_admin_item_ids() returns text[]
language sql immutable set search_path = public as $$
    select array[
        'brouci', 'zizalky', 'mysi-susenka', 'boruvky', 'koprivy', 'krevetky', 'orisky', 'kukurice', 'mrkev', 'rasy', 'maliny',
        'kastany', 'mak', 'koupel', 'hrebinek', 'klubicko', 'pericko-na-proutku', 'zvonecek', 'lampicka', 'polstarek',
        'bylinkovy-caj', 'levandulova-koupel', 'hudebni-skrinka', 'decka', 'caj-s-medem', 'mineralka', 'vonave-bylinky',
        'lekarnicka', 'zlaty-pamlsek', 'vitaminy', 'teply-kamen', 'pomocnik-babicka-sova', 'rybicka', 'seminka', 'olejnicka',
        'papricka', 'datle', 'maso', 'pampeliska', 'siska', 'zrcatko', 'bubliny', 'micek-z-peri', 'piskova-koupel',
        'snehova-koupel', 'lestidlo', 'sala', 'venecek', 'kaminky', 'lucernicka', 'vlajecka', 'pernikove-srdce', 'sisky',
        'hvezdicky', 'zvonek-zlaty', 'dyne', 'listi', 'kraslice', 'musle', 'hribek', 'lampion', 'vetvicky', 'mech', 'vlna',
        'losos', 'sardinky', 'krabi-klepeto', 'susene-maso', 'larvy', 'kobylky', 'houby', 'repa', 'hrozny', 'jahody',
        'orechovy-kolac', 'plastev-medu', 'houpacka', 'tunel', 'papirovy-drak', 'schovany-poklad', 'duhovy-hranol',
        'pohadkova-knizka', 'bubinek', 'loutka', 'dreveny-stit', 'stan-z-vetvi', 'doktorsky-kufrik', 'plysovy-medvidek', 'pena-do-koupele', 'kartac', 'kapradinova-perinka', 'ukolebavka-v-musli',
        'zvonkohra', 'ptaci-budka', 'vetrnik', 'levandule', 'mohylka', 'snehulak', 'kvetinovy-venec', 'bylinka-zapomneni'
    ]::text[]
$$;

-- Postavička Komár v kravatě: odznak Pět víkendů místo zrušených odznaků za psaní odpovědí (docs/sovicka/152-bez-psani-odpovedi.md)
create or replace function public.unlock_catalog_more() returns table (cat text, item text, rule text)
language sql immutable set search_path = public as $$
    select * from (values
        ('avatars', 'vacice', 'level:10'), ('avatars', 'spisov', 'level:17'), ('avatars', 'pstros', 'badge:tema-sport-25'), ('avatars', 'koala', 'badge:bleskovka-12'),
        ('avatars', 'toust', 'badge:dnes-50'), ('avatars', 'krokod', 'badge:chyby-50'), ('avatars', 'brokol', 'badge:tydenni-cile-5'), ('avatars', 'netopy', 'badge:detektiv-7'),
        ('avatars', 'plamak', 'badge:kviz-perfekt-5'), ('avatars', 'vajko', 'badge:sazkar'), ('avatars', 'pizza', 'badge:vyhry-5'), ('avatars', 'jezek', 'badge:sberatel-50'),
        ('avatars', 'zirafa', 'level:31'), ('avatars', 'vydra', 'badge:preziti-35'), ('avatars', 'hroch', 'badge:tezke-50'), ('avatars', 'lama', 'badge:tema-hudba-100'),
        ('avatars', 'pavouk', 'badge:retezovka-10'), ('avatars', 'krava', 'badge:dobyvatel-3'), ('avatars', 'velbl', 'badge:boss-kapitan'), ('avatars', 'kapyba', 'gift'),
        ('avatars', 'zmrzl', 'gift'), ('avatars', 'kosatk', 'referral:pritel-3'), ('avatars', 'avokad', 'prestige:1'),
        -- č. 341–357
        ('avatars', 'ponozk', 'badge:vsestrannost-3'), ('avatars', 'mrak', 'badge:odhad-5'), ('avatars', 'priser', 'level:14'), ('avatars', 'zombie', 'badge:poznane-100'),
        ('avatars', 'kohout', 'badge:kviz-serie-14'), ('avatars', 'kostli', 'badge:tema-biologie-100'), ('avatars', 'havran', 'badge:tema-literatura-100'),
        ('avatars', 'holub', 'badge:sazky-v-rade-3'), ('avatars', 'medoj', 'badge:vyzvy-25'), ('avatars', 'buldok', 'badge:turnaj-semifinale'),
        ('avatars', 'nosoro', 'badge:vyhry-v-rade-5'), ('avatars', 'duch', 'badge:retezovka-30'), ('avatars', 'mumie', 'badge:tema-historie-600'),
        ('avatars', 'kocka', 'badge:boss-alchymista'), ('avatars', 'vlkodl', 'badge:boss-druid'), ('avatars', 'krysa', 'badge:zlatokop-50'), ('avatars', 'dynak', 'gift'),
        -- č. 379–408 (absurdní postavičky)
        ('avatars', 'kafe', 'level:6'), ('avatars', 'holubz', 'badge:mapa-5'), ('avatars', 'kachna', 'badge:serad-5'), ('avatars', 'slepic', 'badge:zalozene-1'),
        ('avatars', 'nuget', 'badge:rada-5'), ('avatars', 'kaktik', 'referral:novacek,pritel-1'), ('avatars', 'husa', 'badge:turnaj-postupy-1'),
        ('avatars', 'tousto', 'level:22'), ('avatars', 'racek', 'badge:kviz-dne-10'), ('avatars', 'sandal', 'badge:tema-zemepis-100'),
        ('avatars', 'aligat', 'badge:tema-geologie-100'), ('avatars', 'zralok', 'badge:tema-film-100'), ('avatars', 'snob', 'badge:tema-umeni-100'),
        ('avatars', 'rohlik', 'level:33'), ('avatars', 'komar', 'badge:vikend-kviz-5'), ('avatars', 'trpas', 'badge:bez-napovedy-100'),
        ('avatars', 'tchyne', 'badge:retezovka-cela-5'), ('avatars', 'kuryr', 'level:45'), ('avatars', 'kocov', 'badge:serie-60'), ('avatars', 'gauc', 'badge:dny-100'),
        ('avatars', 'podnaj', 'badge:dobyvatel-25'), ('avatars', 'upir', 'badge:boss-reziser'), ('avatars', 'plivak', 'badge:boss-rytir'),
        ('avatars', 'bricho', 'badge:boss-olympan'), ('avatars', 'papous', 'badge:boss-maestro'), ('avatars', 'syr', 'badge:vsechna-temata-1'),
        ('avatars', 'prd', 'gift'), ('avatars', 'jednor', 'gift'), ('avatars', 'kure', 'referral:pritel-10'), ('avatars', 'smrtka', 'prestige:2'), ('avatars', 'brokik', 'badge:tema-chemie-100'), ('avatars', 'zampio', 'badge:boss-amper'), ('avatars', 'chrest', 'badge:tema-mytologie-100'), ('avatars', 'celerb', 'badge:hvezdy-2'), ('avatars', 'candid', 'badge:uroven-20'), ('avatars', 'hrozny', 'badge:tema-fyzika-100'), ('avatars', 'sob', 'badge:odpovedi-500'), ('avatars', 'cocka', 'badge:tema-vlajky-100'), ('avatars', 'pazitk', 'badge:dokonale-7'), ('avatars', 'brusin', 'badge:zbehly-mytologie-5'), ('avatars', 'pivonk', 'badge:zbehly-biologie-5'), ('avatars', 'kaprad', 'badge:zbehly-zemepis-5'), ('avatars', 'husita', 'badge:zbehly-historie-5'), ('avatars', 'hermel', 'badge:perfektni-vyzvy-5'), ('avatars', 'krab', 'badge:tema-jidlo-100'),
        -- Robotí postavičky z Dobývání (look.js ROBOT_AVATARS): 'gift' = dar v účtu za porážky robotů (rewards.js noteRobots)
        ('avatars', 'rliska', 'gift'), ('avatars', 'rmedv', 'gift'), ('avatars', 'rkocka', 'gift'), ('avatars', 'rzelva', 'gift'),
        ('avatars', 'rchobo', 'gift'), ('avatars', 'rdrak', 'gift'), ('avatars', 'rkudla', 'gift'), ('avatars', 'rslon', 'gift'),
        ('avatars', 'rbouri', 'gift'), ('avatars', 'rstras', 'gift'), ('avatars', 'rpanen', 'gift'), ('avatars', 'rhodin', 'gift'),
        ('avatars', 'rzubar', 'gift'), ('avatars', 'rhlub', 'gift'), ('avatars', 'rcert', 'gift'), ('avatars', 'rmor', 'gift'),
        ('avatars', 'rlout', 'gift'), ('avatars', 'rpauk', 'gift'), ('avatars', 'rklaun', 'gift'), ('avatars', 'rbrouk', 'gift'),
        ('avatars', 'rhrub', 'gift'), ('avatars', 'rlekar', 'gift'), ('avatars', 'rpest', 'gift'), ('avatars', 'rmask', 'gift'),
        ('avatars', 'rrez', 'gift'), ('avatars', 'rblaz', 'gift'), ('avatars', 'rtucn', 'gift'), ('avatars', 'rmudra', 'gift'),
        ('avatars', 'rmudrl', 'gift'), ('avatars', 'rsuper', 'gift')
    ) as t (cat, item, rule);
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 122 $$;
