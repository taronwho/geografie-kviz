-- Aktualizace databáze ze schématu 139 na 140 (gekon, agama, alkoun tlustozobý, kvesal, mandelík, mandarinka, Vyhřáté skály a vzory vajec;
-- docs/sovicka/193-gekon-a-agama.md a 195-vzory-na-vejce.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 139: katalog Hnízda (nest_admin_catalog), hledání v Burze (nest_market_find), domovy (nest_domov_of, nest_domov_ids)
-- a verze schématu (140). Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 140.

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
                ('husa', 'bezne', 70, 'malba', '[]', false, false), ('labut', 'bezne', 70, 'malba', '[]', false, false),
                ('pelikan', 'vzacne', 70, 'malba', '[]', false, false), ('kakadu', 'vzacne', 70, 'malba', '[]', false, false),
                ('ara', 'vzacne', 70, 'malba', '[]', false, false),
                ('krkavec', 'vzacne', 70, 'malba', '[]', false, false),
                ('alkoun', 'vzacne', 70, 'malba', '[]', false, false), ('drozd', 'bezne', 70, 'malba', '[]', false, false),
                ('cetie', 'vzacne', 70, 'malba', '[]', false, false), ('emu', 'vzacne', 70, 'malba', '[]', false, false),
                ('tinama', 'vzacne', 70, 'malba', '[]', false, false), ('sokol', 'vzacne', 70, 'malba', '[]', false, false),
                ('kulik', 'vzacne', 70, 'malba', '[]', false, false), ('vlhovec', 'vzacne', 70, 'malba', '[]', false, false),
                ('dudek', 'vzacne', 70, 'malba', '[]', false, false), ('vlha', 'vzacne', 70, 'malba', '[]', false, false),
                ('modrinka', 'bezne', 70, 'malba', '[]', false, false),
                ('penkava', 'bezne', 70, 'malba', '[]', false, false),
                ('parukarka', 'bezne', 70, 'malba', '[]', false, false),
                ('mlynarik', 'bezne', 70, 'malba', '[]', false, false),
                ('chameleon', 'vzacne', 70, 'malba', '[]', false, false), ('jesterka', 'bezne', 70, 'malba', '[]', false, false),
                ('uzovka', 'vzacne', 70, 'malba', '[]', false, false), ('varan', 'vzacne', 70, 'malba', '[]', false, false),
                ('tlustozoby', 'vzacne', 70, 'malba', '[]', false, false), ('kvesal', 'vzacne', 70, 'malba', '[]', false, false),
                ('mandelik', 'vzacne', 70, 'malba', '[]', false, false), ('mandarinka', 'vzacne', 70, 'malba', '[]', false, false),
                ('gekon', 'vzacne', 70, 'malba', '[]', false, false), ('agama', 'vzacne', 70, 'malba', '[]', false, false),
                ('kareta', 'vzacne', 70, 'malba', '[]', false, false),
                ('konik', 'vzacne', 70, 'malba', '[]', false, false), ('mlok', 'vzacne', 70, 'malba', '[]', false, false),
                ('strasna', 'vzacne', 70, 'malba', '[]', false, false), ('dvoubarva', 'vzacne', 70, 'malba', '[]', false, false),
                ('barvirska', 'vzacne', 70, 'malba', '[]', false, false), ('trojbarva', 'vzacne', 70, 'malba', '[]', false, false),
                ('rohatka', 'vzacne', 70, 'malba', '[]', false, false), ('koi', 'vzacne', 70, 'malba', '[]', false, false),
                ('beruska', 'vzacne', 70, 'malba', '["zlatotecka", "vitrazova"]', false, false),
                ('vazka', 'vzacne', 70, 'malba', '[]', false, false), ('svetluska', 'vzacne', 70, 'malba', '[]', false, false),
                ('tarantule', 'vzacne', 70, 'malba', '[]', false, false), ('rohac', 'vzacne', 70, 'malba', '[]', false, false),
                ('snek', 'bezne', 70, 'malba', '[]', false, false), ('rumenice', 'bezne', 70, 'malba', '[]', false, false),
                ('tesarik', 'vzacne', 70, 'malba', '[]', false, false), ('golias', 'vzacne', 70, 'malba', '[]', false, false),
                ('chobotnice', 'vzacne', 70, 'malba', '[]', false, false),
                ('dracek', 'super', 70, 'super', '["kostliva"]', false, true), ('fenix', 'super', 70, 'super', '["duhova"]', false, true),
                ('axolotl', 'super', 70, 'super', '["hvezdna"]', false, false), ('tucnak', 'super', 70, 'super', '["polarni"]', false, false),
                ('robot', 'super', 70, 'super', '["plechova"]', false, false), ('raptor', 'super', 70, 'super', '["bazanti"]', false, false),
                ('pterodaktyl', 'super', 70, 'super', '["sopecna"]', false, false), ('albatros', 'super', 70, 'super', '["pribojova"]', false, false),
                ('slepice', 'super', 70, 'super', '["kraslicova"]', false, false), ('pstros', 'super', 70, 'super', '["zirafi"]', false, false),
                ('ptakopysk', 'super', 70, 'super', '["svitiva"]', false, false), ('hyl', 'super', 22, 'super', '["pernikova"]', true, false),
                ('zelvicka', 'super', 22, 'super', '["paprscita"]', true, false), ('noh', 'super', 70, 'super', '["bourkova"]', false, true),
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
                ('hydra', 'super', 70, 'super', '["anticka"]', false, true),
                ('bazilisek', 'super', 70, 'super', '["iluminovana"]', false, true),
                ('ohnivak', 'super', 70, 'super', '["chochloma"]', false, true),
                ('cinskydrak', 'super', 70, 'super', '["brokatova"]', false, true),
                ('bennu', 'super', 70, 'super', '["papyrusova"]', false, true),
                ('dodo', 'super', 70, 'super', '["sedmibarevna"]', false, true),
                ('origami', 'super', 70, 'super', '["cijogami"]', false, true),
                ('motyl', 'super', 70, 'super', '["alebrije"]', false, true),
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
            "ovalne-motyli": {"tier": "vzacne"}, "ovalne-kolibrici": {"tier": "vzacne"}, "ovalne-zilkovane": {"tier": "vzacne"}, "ovalne-emailove": {"tier": "vzacne"},
            "ovalne-koralove": {"tier": "vzacne"}, "ovalne-perske": {"tier": "vzacne"}, "ovalne-artdeco": {"tier": "vzacne"}, "ovalne-alebrije": {"tier": "vzacne"},
            "ovalne-polarni": {"tier": "vzacne"}, "ovalne-fenixove": {"tier": "vzacne"}, "ovalne-draci": {"tier": "vzacne"}, "ovalne-cisarske": {"tier": "vzacne"},
            "ovalne-mapove": {"tier": "vzacne"}, "ovalne-vavrinove": {"tier": "vzacne"}, "ovalne-sovi": {"tier": "vzacne"}, "ovalne-hudebni": {"tier": "vzacne"},
            "ovalne-vesmirne": {"tier": "vzacne"}, "ovalne-supinove": {"tier": "vzacne"}, "ovalne-soukolove": {"tier": "vzacne"}, "ovalne-goticke": {"tier": "vzacne"},
            "ovalne-chemicke": {"tier": "vzacne"}, "ovalne-filmove": {"tier": "vzacne"}, "ovalne-hodovni": {"tier": "vzacne"}, "ovalne-mineralove": {"tier": "vzacne"},
            "ovalne-sportovni": {"tier": "vzacne"}, "ovalne-malirske": {"tier": "vzacne"}, "ovalne-praporkove": {"tier": "vzacne"}, "ovalne-knizni": {"tier": "vzacne"},
            "ovalne-ctyrlistkove": {"tier": "vzacne"}, "ovalne-pirkove": {"tier": "vzacne"}, "ovalne-lisci": {"tier": "vzacne"}, "ovalne-ohnostrojove": {"tier": "vzacne"},
            "supinate": {"tier": "super", "sp": "dracek", "legend": true}, "ohnive": {"tier": "super", "sp": "fenix", "legend": true}, "vodni": {"tier": "super", "sp": "axolotl"},
            "ledove": {"tier": "super", "sp": "tucnak"}, "kovove": {"tier": "super", "sp": "robot"}, "otisky": {"tier": "super", "sp": "raptor"},
            "zkamenele": {"tier": "super", "sp": "pterodaktyl"}, "nebeske": {"tier": "super", "sp": "albatros"}, "zlate": {"tier": "super", "sp": "slepice"},
            "obri": {"tier": "super", "sp": "pstros"}, "ricni": {"tier": "super", "sp": "ptakopysk"},
            "vanocni": {"tier": "super", "sp": "hyl", "season": true}, "velikonocni": {"tier": "super", "sp": "slepice", "season": true},
            "halloweenske": {"tier": "super", "sp": "dracek", "season": true, "legend": true}, "novorocni": {"tier": "super", "sp": "zelvicka", "season": true},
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
            "bismutove": {"tier": "super", "sp": "hydra", "legend": true},
            "rozetove": {"tier": "super", "sp": "bazilisek", "legend": true},
            "filigranove": {"tier": "super", "sp": "ohnivak", "legend": true},
            "celadonove": {"tier": "super", "sp": "cinskydrak", "legend": true},
            "fajansove": {"tier": "super", "sp": "bennu", "legend": true},
            "ebenove": {"tier": "super", "sp": "dodo", "legend": true},
            "lakove": {"tier": "super", "sp": "origami", "legend": true},
            "obsidianove": {"tier": "super", "sp": "motyl", "legend": true},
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
            "pelikan", "kakadu", "ara", "krkavec", "alkoun", "drozd", "cetie", "emu", "tinama", "sokol", "kulik", "vlhovec", "dudek", "vlha", "modrinka", "penkava", "parukarka", "mlynarik",
            "chameleon", "jesterka", "uzovka", "varan", "gekon", "agama", "tlustozoby", "kvesal", "mandelik", "mandarinka", "kareta", "konik", "mlok", "strasna", "dvoubarva", "barvirska", "trojbarva", "rohatka", "koi",
            "beruska", "vazka", "svetluska", "tarantule",
            "rohac", "snek", "rumenice", "tesarik", "golias", "chobotnice"]'::jsonb)
$$;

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
    eg := public.nest_market_ids(p_find -> 'eg', 700);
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
revoke all on function public.nest_market_find(text, integer, jsonb) from public, anon;
grant execute on function public.nest_market_find(text, integer, jsonb) to authenticated;

create or replace function public.nest_domov_of(p_sp text) returns text
language sql immutable set search_path = public as $$
    select d.domov from (values
        ('raptor', 'pravek'), ('pterodaktyl', 'pravek'), ('axolotl', 'jezirko'), ('chameleon', 'prales'), ('jesterka', 'zidka'),
        ('slepice', 'dvorek'), ('beruska', 'louka'), ('robot', 'dilna'), ('kokatrice', 'hrad'), ('fenix', 'ohen'), ('salamandra', 'sopka'),
        ('dracek', 'sluj'), ('wyverna', 'stit'), ('hipogryf', 'horska'), ('amfisbaena', 'oaza'), ('pstros', 'savana'), ('ptakopysk', 'potok'),
        ('zelvicka', 'ctyrlistky'), ('kareta', 'laguna'), ('chobotnice', 'laguna'), ('konik', 'laguna'), ('tucnak', 'kra'), ('albatros', 'utes'), ('noh', 'nebesa'), ('naga', 'lotos'), ('krtnik', 'nora'),
        ('vazka', 'jezirko'), ('mlok', 'jezirko'), ('svetluska', 'louka'), ('tarantule', 'prales'), ('rohac', 'kmen'),
        ('snek', 'louka'), ('rumenice', 'louka'), ('tesarik', 'kmen'), ('golias', 'prales'),
        ('strasna', 'prales'), ('dvoubarva', 'prales'), ('barvirska', 'prales'), ('trojbarva', 'prales'), ('rohatka', 'prales'),
        ('uzovka', 'zidka'), ('varan', 'haj'), ('gekon', 'skaly'), ('agama', 'skaly'), ('jezura', 'haj'),
        ('garuda', 'usvit'), ('aruna', 'usvit'), ('cikavac', 'vcelin'),
        ('lochneska', 'jezero'), ('jednorozec', 'paseka'), ('yatagarasu', 'svatyne'), ('hydra', 'bazina'), ('bazilisek', 'hrad'),
        ('ohnivak', 'sad'), ('cinskydrak', 'vodopad'), ('bennu', 'oaza'), ('dodo', 'mauricius'), ('origami', 'dilna'), ('motyl', 'obsidian'),
        ('triceratops', 'pravek'), ('stegosaurus', 'pravek'), ('brachiosaurus', 'pravek'), ('archaeopteryx', 'pravek'),
        ('koi', 'tun'), ('krevetka', 'tun')
    ) as d (sp, domov) where d.sp = p_sp
$$;
revoke all on function public.nest_domov_of(text) from public, anon, authenticated;

create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka', 'svatyne', 'tun', 'tundra', 'zeland', 'koruna', 'bazina', 'sad', 'vodopad', 'mauricius', 'ctyrlistky', 'obsidian', 'skaly']::text[]
$$;
revoke all on function public.nest_domov_ids() from public, anon, authenticated;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 140 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
