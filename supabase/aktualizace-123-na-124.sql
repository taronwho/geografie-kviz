-- Aktualizace databáze ze schématu 123 na 124 (super vzácní triceratops, stegosaurus, brachiosaurus, archaeopteryx a krevetka
-- sladkovodní, vzácný kapr koi, nový domov Podvodní zahrada; docs/sovicka/150-ryba-kreveta-dinosauri.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 123: katalog Hnízda (nest_admin_catalog), domovy (nest_domov_of, nest_domov_ids), upozornění „brzy odejde“ místo
-- „brzy odletí“ (nest_push_items, platí i pro tvory bez křídel) a verze schématu (124).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 124.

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
                ('alkoun', 'vzacne', 70, 'malba', '[]', false, false), ('drozd', 'vzacne', 70, 'malba', '[]', false, false),
                ('cetie', 'vzacne', 70, 'malba', '[]', false, false), ('emu', 'vzacne', 70, 'malba', '[]', false, false),
                ('tinama', 'vzacne', 70, 'malba', '[]', false, false), ('sokol', 'vzacne', 70, 'malba', '[]', false, false),
                ('kulik', 'vzacne', 70, 'malba', '[]', false, false), ('vlhovec', 'vzacne', 70, 'malba', '[]', false, false),
                ('chameleon', 'vzacne', 70, 'malba', '[]', false, false), ('jesterka', 'vzacne', 70, 'malba', '[]', false, false),
                ('uzovka', 'vzacne', 70, 'malba', '[]', false, false), ('varan', 'vzacne', 70, 'malba', '[]', false, false),
                ('kareta', 'vzacne', 70, 'malba', '[]', false, false),
                ('konik', 'vzacne', 70, 'malba', '[]', false, false), ('mlok', 'vzacne', 70, 'malba', '[]', false, false),
                ('strasna', 'vzacne', 70, 'malba', '[]', false, false), ('dvoubarva', 'vzacne', 70, 'malba', '[]', false, false),
                ('barvirska', 'vzacne', 70, 'malba', '[]', false, false), ('trojbarva', 'vzacne', 70, 'malba', '[]', false, false),
                ('rohatka', 'vzacne', 70, 'malba', '[]', false, false), ('koi', 'vzacne', 70, 'malba', '[]', false, false),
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
                ('lochneska', 'super', 70, 'super', '["severska", "tartanova", "keltska"]', false, true),
                ('jednorozec', 'super', 70, 'super', '["opalova", "hvezdnata", "kvetova"]', false, true),
                ('yatagarasu', 'super', 70, 'super', '["kintsugi"]', false, true),
                ('jezura', 'super', 70, 'super', '["pastelkova"]'::jsonb, false, false),
                ('triceratops', 'super', 70, 'super', '["mozaikova"]', false, false), ('stegosaurus', 'super', 70, 'super', '["podzimni"]', false, false),
                ('brachiosaurus', 'super', 70, 'super', '["pralesni"]', false, false), ('archaeopteryx', 'super', 70, 'super', '["drahokamova"]', false, false),
                ('krevetka', 'super', 70, 'super', '["motyli"]', false, false))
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
            "hlubinne": {"tier": "super", "sp": "lochneska", "legend": true}, "opalove": {"tier": "super", "sp": "jednorozec", "legend": true},
            "slunecni": {"tier": "super", "sp": "yatagarasu", "legend": true},
            "vazci": {"tier": "super", "sp": "vazka"}, "svetelkujici": {"tier": "super", "sp": "svetluska"},
            "kokon": {"tier": "super", "sp": "tarantule"}, "dubove": {"tier": "super", "sp": "rohac"},
            "sneci": {"tier": "super", "sp": "snek"}, "rumenicove": {"tier": "super", "sp": "rumenice"},
            "bukove": {"tier": "super", "sp": "tesarik"}, "goliasovo": {"tier": "super", "sp": "golias"},
            "bodlinkove": {"tier": "super", "sp": "jezura"},
            "achatove": {"tier": "super", "sp": "triceratops"}, "malachitove": {"tier": "super", "sp": "stegosaurus"},
            "ametystove": {"tier": "super", "sp": "brachiosaurus"}, "lazuritove": {"tier": "super", "sp": "archaeopteryx"},
            "turmalinove": {"tier": "super", "sp": "krevetka"}}'::jsonb,
        'egg_colors', '["kremova", "modra", "zelena", "ruzova", "fialova", "hneda", "zlata", "seda"]'::jsonb,
        'styles', '["list", "cokolada", "souhvezdi", "kronika", "folie", "znamka", "sesit", "noviny", "kolaz", "pas", "mapa", "linoryt",
            "vysivka", "akvarel", "akvarium", "mraz", "vitraz", "mozaika", "hologram", "razba", "les", "louka", "nebe", "drevo", "papir",
            "polarni", "jantar", "geoda", "klenot", "koruna", "mlhovina", "zrcadla", "bourka", "vodopad", "strom", "hory", "more", "snih",
            "pole", "noc", "modrotisk", "ubrus", "origami", "tabule", "lidovy", "kaleidoskop", "neon", "porcelan", "pavi", "lucerny", "opal",
            "smaragd", "ohnostroj", "zlatylist", "hranol", "lava", "hlubina", "ledovec", "koraly", "fatamorgana", "cernadira", "zatmeni",
            "supernova", "prstence", "kometa", "chrom", "zlato", "stribro", "platina", "obsidian", "perlet", "ruzovezlato", "karbon",
            "mramor", "titan", "intarzie", "terakota", "sgrafito", "med", "svetr", "krajka", "filigran", "lak", "tapiserie", "hedvabi",
            "malachit", "poklad", "ostrovy", "atlantida", "hodinar", "houby", "knihovna", "tresne", "alchymie", "chram", "cukrarna", "portal",
            "karneval",
            "gejzir", "kanon", "zrcadleni", "levandule", "javor", "fjord", "priliv", "svetlusky", "kristaly", "palac", "orchideje",
            "lastura", "oaza", "zlatyles", "snezitko", "bubliny", "balony", "duhovymost", "ohnivekvety", "vlna", "avalon",
            "pirati", "hrad", "pyramida", "vikingove", "zapad", "olymp", "tisicnoci", "kamennykruh", "ponorka", "expres", "pravek",
            "carodej", "stanice", "vzducholod", "stinohra", "sklarna", "observator", "benatky", "korunystromu", "labyrint", "vily",
            "dul", "zenzahrada", "divadlo", "tus", "herbar", "lekniny", "kintsugi", "secese", "freska", "astrolab", "terarium",
            "hracistrojek", "keramika", "kuze", "prouti", "macrame", "kovani", "kachle", "pernik", "batika", "plst", "oblazky",
            "vosk", "quilling", "pisek", "rezba", "smalt", "pohlednice", "jizdenka", "kalendar", "recept", "noty", "krizovka",
            "obalka", "karton", "nastenka", "milimetr", "negativ", "fotoalbum", "samolepky", "krida", "vodovky", "knofliky",
            "prosivani", "dzinovina", "puzzle", "kostky", "jezero", "reka", "plaz", "poust", "ostrov", "zahrada", "sad", "vinice",
            "mokrad", "skaly", "jeskyne", "dest", "duha", "mlha", "svitani", "soumrak", "jaro", "leto", "podzim", "zima",
            "diamant", "lapis", "damasek", "cernaperla", "nefrit", "klenotnice", "mesicnipalac", "zivly"]'::jsonb,
        'egg_styles', '["mechove", "slamene", "snezne", "poustni", "rakosove", "krmitko", "orli", "prales", "hvezdne", "zlate", "lucni",
            "strecha", "podzimni", "kvetinac", "mapove", "majak", "hodinove", "sopecne", "krystalove", "rajske", "koralove", "polarnizare",
            "galakticke", "mesicni", "fenixi", "duhove", "klenotnicke", "sametove"]'::jsonb,
        'real', '["sycek", "pustik", "palena", "kalous", "pustovka", "vyrecek", "kulisek", "kralici", "virginsky", "brylaty",
            "americky", "sykora", "kos", "vrabec", "cap", "vlastovka", "kachna", "cervenka", "stehlik", "sojka", "straka",
            "strakapoud", "holub", "brhlik", "postolka", "havran", "rousny", "belavy", "krahujova", "snezna", "bradaty", "vyr",
            "blakiston", "trpaslici", "lednacek", "tukan", "plamenak", "papuchalk", "kivi", "pav", "kolibrik", "husa", "labut",
            "pelikan", "kakadu", "ara", "krkavec", "alkoun", "drozd", "cetie", "emu", "tinama", "sokol", "kulik", "vlhovec",
            "chameleon", "jesterka", "uzovka", "varan", "kareta", "konik", "mlok", "strasna", "dvoubarva", "barvirska", "trojbarva", "rohatka", "koi",
            "beruska", "vazka", "svetluska", "tarantule",
            "rohac", "snek", "rumenice", "tesarik", "golias", "chobotnice"]'::jsonb)
$$;

create or replace function public.nest_domov_of(p_sp text) returns text
language sql immutable set search_path = public as $$
    select d.domov from (values
        ('raptor', 'pravek'), ('pterodaktyl', 'pravek'), ('axolotl', 'jezirko'), ('chameleon', 'prales'), ('jesterka', 'zidka'),
        ('slepice', 'dvorek'), ('beruska', 'louka'), ('robot', 'dilna'), ('kokatrice', 'hrad'), ('fenix', 'ohen'), ('salamandra', 'sopka'),
        ('dracek', 'sluj'), ('wyverna', 'stit'), ('hipogryf', 'horska'), ('amfisbaena', 'oaza'), ('pstros', 'savana'), ('ptakopysk', 'potok'),
        ('zelvicka', 'laguna'), ('kareta', 'laguna'), ('chobotnice', 'laguna'), ('konik', 'laguna'), ('tucnak', 'kra'), ('albatros', 'utes'), ('noh', 'nebesa'), ('naga', 'lotos'), ('krtnik', 'nora'),
        ('vazka', 'jezirko'), ('mlok', 'jezirko'), ('svetluska', 'louka'), ('tarantule', 'prales'), ('rohac', 'kmen'),
        ('snek', 'louka'), ('rumenice', 'louka'), ('tesarik', 'kmen'), ('golias', 'prales'),
        ('strasna', 'prales'), ('dvoubarva', 'prales'), ('barvirska', 'prales'), ('trojbarva', 'prales'), ('rohatka', 'prales'),
        ('uzovka', 'zidka'), ('varan', 'haj'), ('jezura', 'haj'),
        ('garuda', 'usvit'), ('aruna', 'usvit'), ('cikavac', 'vcelin'),
        ('lochneska', 'jezero'), ('jednorozec', 'paseka'), ('yatagarasu', 'svatyne'),
        ('triceratops', 'pravek'), ('stegosaurus', 'pravek'), ('brachiosaurus', 'pravek'), ('archaeopteryx', 'pravek'),
        ('koi', 'tun'), ('krevetka', 'tun')
    ) as d (sp, domov) where d.sp = p_sp
$$;

create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka', 'svatyne', 'tun']::text[]
$$;

create or replace function public.nest_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    select distinct on (b.user_id) b.user_id, 'nest'::text,
        case when a.g = 'e' then case when a.k = 'away' then 'Vejce v Hnízdě brzy vychladne' else 'Vejce v Hnízdě má rýmu' end
            when a.n is null then case when a.k = 'away' then 'Mládě v Hnízdě brzy odejde' else 'Mládě v Hnízdě je nemocné' end
            when a.k = 'away' then a.n || ' brzy odejde'
            else a.n || ' je ' || case when a.g = 'm' then 'nemocný' else 'nemocná' end end,
        case when a.g = 'e' then case when a.k = 'away' then 'Zahřej ho dnes dečkou, jinak vychladne.' else 'Pomůže čaj s medem a teplá dečka.' end
            when a.k = 'away' then 'Postarej se o ' || case when a.g = 'f' and a.n is not null then 'ni' else 'něj' end || ' dnes, ať v Hnízdě zůstane.'
            else 'V Hnízdě uvidíš, který lék pomůže.' end,
        './?hnizdo=1'::text,
        'nest:' || a.k || ':' || b.user_id || ':' || a.d,
        a.d
    from public.bonus_progress b
    join public.profiles me on me.id = b.user_id and me.push_hnizdo
    cross join lateral (
        select e ->> 'd' as d, e ->> 'k' as k, e ->> 'g' as g, public.nest_push_name(e ->> 'n') as n
        from jsonb_array_elements(case when jsonb_typeof(b.data -> 'hnizdo' -> 'up') = 'array' then b.data -> 'hnizdo' -> 'up' else '[]'::jsonb end) e
        where jsonb_typeof(e) = 'object'
    ) a
    where (b.data -> 'hnizdo' -> 'up') @> jsonb_build_array(jsonb_build_object('d', to_char(public.tournament_today(), 'YYYY-MM-DD')))
        and a.d = to_char(public.tournament_today(), 'YYYY-MM-DD') and a.k in ('sick', 'away') and a.g in ('f', 'm', 'e')
        and not public.dev_is_bot(b.user_id)
    order by b.user_id, a.k = 'away' desc
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 124 $$;
