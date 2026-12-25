-- Aktualizace databáze ze schématu 114 na 115 (legendární tvorové Garuda, Aruna a cikavac, docs/sovicka/120-garuda-aruna-cikavac.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 114: katalog Hnízda (nest_admin_catalog), kontrola dárku (nest_admin_item), domovy (nest_domov_of, nest_domov_ids)
-- a verze schématu (115). Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 115.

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
                ('postolka', 'bezne', 70, 'malba', '[]', false, false),
                ('havran', 'bezne', 70, 'malba', '[]', false, false), ('rousny', 'vzacne', 70, 'sova', '[]', false, false),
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
                ('krkavec', 'vzacne', 70, 'malba', '[]', false, false),
                ('chameleon', 'vzacne', 70, 'malba', '[]', false, false), ('jesterka', 'vzacne', 70, 'malba', '[]', false, false),
                ('uzovka', 'vzacne', 70, 'malba', '[]', false, false), ('varan', 'vzacne', 70, 'malba', '[]', false, false),
                ('kareta', 'vzacne', 70, 'malba', '[]', false, false),
                ('beruska', 'vzacne', 70, 'malba', '["zlatotecka", "vitrazova"]', false, false),
                ('vazka', 'vzacne', 70, 'malba', '[]', false, false), ('svetluska', 'vzacne', 70, 'malba', '[]', false, false),
                ('tarantule', 'vzacne', 70, 'malba', '[]', false, false), ('rohac', 'vzacne', 70, 'malba', '[]', false, false),
                ('snek', 'vzacne', 70, 'malba', '[]', false, false), ('rumenice', 'vzacne', 70, 'malba', '[]', false, false),
                ('tesarik', 'vzacne', 70, 'malba', '[]', false, false), ('golias', 'vzacne', 70, 'malba', '[]', false, false),
                ('chobotnice', 'vzacne', 70, 'malba', '[]', false, false),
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
                ('garuda', 'super', 70, 'super', '["zlatotepana"]', false, true), ('aruna', 'super', 70, 'super', '["perletova"]', false, true),
                ('cikavac', 'super', 70, 'super', '["medova"]', false, true),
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
            "veku": {"tier": "super", "sp": "garuda", "alt": "aruna", "legend": true}, "uhlove": {"tier": "super", "sp": "cikavac", "legend": true},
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
            "strakapoud", "holub", "brhlik", "postolka", "havran", "rousny", "belavy", "krahujova", "snezna", "bradaty", "vyr",
            "blakiston", "trpaslici", "lednacek", "tukan", "plamenak", "papuchalk", "kivi", "pav", "kolibrik", "husa", "labut",
            "pelikan", "kakadu", "ara", "krkavec", "chameleon", "jesterka", "uzovka", "varan", "kareta", "beruska", "vazka", "svetluska", "tarantule",
            "rohac", "snek", "rumenice", "tesarik", "golias", "chobotnice"]'::jsonb)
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
    -- alt = druhý tvor z téhož vejce (Vejce věků, schéma 115): jen vylíhnutý, vejce si ho volí až před líhnutím
    if shp ? 'sp' and sp <> shp ->> 'sp' and (p_kind = 'egg' or sp <> coalesce(shp ->> 'alt', '')) then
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

create or replace function public.nest_domov_of(p_sp text) returns text
language sql immutable set search_path = public as $$
    select d.domov from (values
        ('raptor', 'pravek'), ('pterodaktyl', 'pravek'), ('axolotl', 'jezirko'), ('chameleon', 'prales'), ('jesterka', 'zidka'),
        ('slepice', 'dvorek'), ('beruska', 'louka'), ('robot', 'dilna'), ('kokatrice', 'hrad'), ('fenix', 'ohen'), ('salamandra', 'sopka'),
        ('dracek', 'sluj'), ('wyverna', 'stit'), ('hipogryf', 'horska'), ('amfisbaena', 'oaza'), ('pstros', 'savana'), ('ptakopysk', 'potok'),
        ('zelvicka', 'laguna'), ('kareta', 'laguna'), ('chobotnice', 'laguna'), ('tucnak', 'kra'), ('albatros', 'utes'), ('noh', 'nebesa'), ('naga', 'lotos'), ('krtnik', 'nora'),
        ('vazka', 'jezirko'), ('svetluska', 'louka'), ('tarantule', 'prales'), ('rohac', 'kmen'),
        ('snek', 'louka'), ('rumenice', 'louka'), ('tesarik', 'kmen'), ('golias', 'prales'),
        ('uzovka', 'zidka'), ('varan', 'haj'), ('jezura', 'haj'),
        ('garuda', 'usvit'), ('aruna', 'usvit'), ('cikavac', 'vcelin')
    ) as d (sp, domov) where d.sp = p_sp
$$;

create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen', 'haj', 'usvit', 'vcelin']::text[]
$$;

revoke all on function public.nest_domov_of(text), public.nest_domov_ids() from public, anon, authenticated;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 115 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
