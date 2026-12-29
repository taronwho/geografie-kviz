-- Aktualizace databáze ze schématu 125 na 126 (domovy Severská tundra a Novozélandský les, docs/sovicka/164-stavba-domova.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 125: seznam domovů (nest_domov_ids) a verzi schématu (126). Stávající data se nemění.
-- Po spuštění: select schema_version(); musí vrátit 126.

create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora', 'kmen', 'haj', 'usvit', 'vcelin', 'jezero', 'paseka', 'svatyne', 'tun', 'tundra', 'zeland']::text[]
$$;
revoke all on function public.nest_domov_ids() from public, anon, authenticated;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 126 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
