-- Aktualizace databáze ze schématu 133 na 134 (Lobby Dobývání nabízí hlavně krátké hry; docs/sovicka/181-dobyvani-kratke-hry.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 133: předvolby her v Lobby (conquest_presets), úklid prázdných her zrušených předvoleb a verze schématu (134).
-- Hry, ve kterých někdo je, zůstanou. Po spuštění: select schema_version(); musí vrátit 134.

create or replace function public.conquest_presets() returns table (preset text, map text, max_players integer, hours integer, minutes integer, period text, actions integer)
language sql immutable as $$
    select * from (values ('cesko-20m', 'cesko', 4, null::integer, 20, 'min5', 5), ('blesk-20m', 'evropa', 4, null, 20, 'min5', 5),
            ('afrika-60m', 'afrika', 6, null, 60, 'min10', 5), ('evropa-3d', 'evropa', 6, 72, null, 'day', 5))
        v (preset, map, max_players, hours, minutes, period, actions)
$$;
delete from public.conquest_games g where g.status = 'lobby' and g.preset in ('cesko-12h', 'afrika-7d')
    and not exists (select 1 from public.conquest_players c where c.game_id = g.id);
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 134 $$;
