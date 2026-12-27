-- Aktualizace databáze ze schématu 120 na 121 (nové předměty do Hnízda: jídlo, hračky, péče, výzdoba a Bylinka zapomnění; docs/sovicka/138-nove-predmety.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 120: seznam předmětů, které jdou darovat, prodat a vyměnit (nest_admin_item_ids), a verze schématu (121).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 121.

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

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 121 $$;
