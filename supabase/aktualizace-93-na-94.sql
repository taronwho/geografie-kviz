-- Aktualizace schématu 93 na 94 (22. 12. 2026): nový speciální domov Starý kmen (kmen) pro tesaříka a roháče.
-- nest_domov_of posílá tesaříka a roháče do starého kmene, nest_domov_ids zná domov kmen. Tabulky ani data se nemění.
-- Spustit celé v SQL Editoru Supabase. Jde spustit opakovaně.
create or replace function public.nest_domov_of(p_sp text) returns text
language sql immutable set search_path = public as $$
    select d.domov from (values
        ('raptor', 'pravek'), ('pterodaktyl', 'pravek'), ('axolotl', 'jezirko'), ('chameleon', 'prales'), ('jesterka', 'zidka'),
        ('slepice', 'dvorek'), ('beruska', 'louka'), ('robot', 'dilna'), ('kokatrice', 'hrad'), ('fenix', 'ohen'), ('salamandra', 'sopka'),
        ('dracek', 'sluj'), ('wyverna', 'stit'), ('hipogryf', 'horska'), ('amfisbaena', 'oaza'), ('pstros', 'savana'), ('ptakopysk', 'potok'),
        ('zelvicka', 'laguna'), ('tucnak', 'kra'), ('albatros', 'utes'), ('noh', 'nebesa'), ('naga', 'lotos'), ('krtnik', 'nora'),
        ('vazka', 'jezirko'), ('svetluska', 'louka'), ('tarantule', 'prales'), ('rohac', 'kmen'),
        ('snek', 'louka'), ('rumenice', 'louka'), ('tesarik', 'kmen'), ('golias', 'prales')
    ) as d (sp, domov) where d.sp = p_sp
$$;
revoke all on function public.nest_domov_of(text) from public, anon, authenticated;
create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen']::text[]
$$;
revoke all on function public.nest_domov_ids() from public, anon, authenticated;
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 94 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
