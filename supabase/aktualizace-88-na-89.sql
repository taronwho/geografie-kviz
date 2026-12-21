-- Aktualizace databáze ze schématu 88 na 89 (4 noví legendární tvorové: ohnivá salamandra, kokatrice, wyverna, amfisbaena).
-- Obsahuje kompletní katalog Hnízda (nest_admin_catalog s 57 druhy včetně všech 8 legendárních).
-- Po spuštění: select schema_version(); musí vrátit 89.

create or replace function public.nest_admin_catalog() returns jsonb
language sql immutable set search_path = public as $$
    select jsonb_build_object(
        'species', (select jsonb_object_agg(s.id, jsonb_build_object('tier', s.tier, 'adult', s.adult, 'season', s.season, 'legend', s.legend,
                'colors', case s.pal when 'sova' then '["puvodni"]'::jsonb || s.extra || '["mesicni"]'::jsonb
                    when 'malba' then b.c14 || '["mesicni"]'::jsonb else b.c14 || s.extra end))
            from (select '["puvodni", "pulnocni", "mechova", "koralova", "levandulova", "slunecna", "mandarinkova", "tyrkysova", "ruzova",
                "cokoladova", "popelava", "rubinova", "ledova", "zlata"]'::jsonb as c14) b,
            (values ('sycek', 'bezne', 70, 'sova', '[]'::jsonb, false, false), ('pustik', 'bezne', 70, 'sova', '["seda", "rezava"]', false, false),
                ('palena', 'bezne', 70, 'sova', '["tmavoprsa"]', false, false), ('kalous', 'bezne', 70, 'sova', '[]', false, false),
                ('pustovka', 'bezne', 70, 'sova', '[]', false, false), ('vyrecek', 'bezne', 70, 'sova', '["seda", "rezava"]', false, false),
                ('kulisek', 'bezne', 70, 'sova', '[]', false, false), ('sykora', 'bezne', 70, 'malba', '[]', false, false),
                ('kos', 'bezne', 70, 'malba', '[]', false, false), ('vrabec', 'bezne', 70, 'malba', '[]', false, false),
                ('cap', 'bezne', 70, 'malba', '[]', false, false), ('vlastovka', 'bezne', 70, 'malba', '[]', false, false),
                ('kachna', 'bezne', 70, 'malba', '[]', false, false), ('rousny', 'vzacne', 70, 'sova', '[]', false, false),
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
                ('dracek', 'super', 70, 'super', '["kostliva"]', false, false), ('fenix', 'super', 70, 'super', '["duhova"]', false, false),
                ('axolotl', 'super', 70, 'super', '["hvezdna"]', false, false), ('tucnak', 'super', 70, 'super', '[]', false, false),
                ('robot', 'super', 70, 'super', '[]', false, false), ('raptor', 'super', 70, 'super', '[]', false, false),
                ('pterodaktyl', 'super', 70, 'super', '[]', false, false), ('albatros', 'super', 70, 'super', '[]', false, false),
                ('slepice', 'super', 70, 'super', '[]', false, false), ('pstros', 'super', 70, 'super', '[]', false, false),
                ('ptakopysk', 'super', 70, 'super', '[]', false, false), ('hyl', 'super', 22, 'super', '[]', true, false),
                ('zelvicka', 'super', 70, 'super', '[]', true, false), ('noh', 'super', 70, 'super', '["bourkova"]', false, true),
                ('hipogryf', 'super', 70, 'super', '["jezdec"]', false, true), ('krtnik', 'super', 70, 'super', '["voskova"]', false, true),
                ('beruska', 'super', 70, 'super', '["zlatotecka", "vitrazova"]', false, false),
                ('naga', 'super', 70, 'super', '["chramova"]', false, true),
                ('salamandra', 'super', 70, 'super', '["solarna"]', false, true),
                ('kokatrice', 'super', 70, 'super', '["kralovska"]', false, true),
                ('wyverna', 'super', 70, 'super', '["astralni"]', false, true),
                ('amfisbaena', 'super', 70, 'super', '["porcelanova"]', false, true))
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
            "dvojhlave": {"tier": "super", "sp": "amfisbaena", "legend": true}}'::jsonb,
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
            "galakticke", "mesicni", "fenixi", "duhove", "klenotnicke", "sametove"]'::jsonb)
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 89 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
