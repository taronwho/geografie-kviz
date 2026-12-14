-- Aktualizace databáze ze schématu 69 na 70 (Burza › Nabídky podle druhu nabídky a vzácnosti karty).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 69 (vyjmuto ze schema.sql): blok 70 a verzi schématu. Spouští se jen na databázi se schématem 69; jde spustit
-- i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 70.

-- ===== 70: Burza: druh nabídky a vzácnost karty v hledání (docs/sovicka/34-burza.md) — ZAČÁTEK BLOKU =====
-- Přání hráče (14. 12. 2026): „Ještě proveď revizi záložek na burze. Nejde tam třeba zadat jenom balíčky a tak. Ať je to přehledné
-- a logické a hlavně intuitivní.“ Burza › Nabídky má nad hledáním řadu druhů Vše, Vejce, Tvorové, Karty, Balíčky a u vajec, tvorů
-- a karet výběr vzácnosti. Navazuje na bloky 66 až 68 (spouštět celý soubor; jde spustit opakovaně a nic nemaže).
-- • nest_market_find (přepisuje blok 68) bere v p_find navíc:
--   t: druhy nabídky (egg, tvor, mlady, karta, pack, balicek; nejvýš 6). Platí A ZÁROVEŇ s hledáním (q), vzácností (p_cls) i Jen co si
--      můžu dovolit (af): Vejce = ['egg'], Tvorové = ['tvor', 'mlady'], Karty = ['karta'], Balíčky = ['pack', 'balicek']. Dřív šel druh
--      jen přes k, a to jako NEBO s hledaným textem, takže „vejce + hledaný text“ nešlo.
--   ks: styly karet (nejvýš 200) = vzácnost karty. Vzácnost karty (Základní až Luxusní) zná jen aplikace (nest-cards.js), proto pošle
--      styly vybrané vzácnosti; projdou jen karty (kind 'karta') s jedním z nich.
--   Klíč t či ks, který je pole, filtr zapne (prázdné pole nenajde nic); bez nich se nic nemění. p_cls (vzácnost vajec a tvorů) zůstává.
-- • Výsledek má navíc "t": true: aplikace tak pozná, že server druh a vzácnost karty umí. Databáze se schématem 66 až 69 klíče t a ks
--   neuzná a "t" nevrátí; aplikace pak filtruje jen stránku, kterou dostala (jako bez nest_market_find).
-- • Filtr jen zužuje seznam, koupi a příhoz dál hlídá server sám. Balíček překvapení se dál podle obsahu nenajde.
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
    eg := public.nest_market_ids(p_find -> 'eg', 400);
    it := public.nest_market_ids(p_find -> 'i', 300);
    kd := public.nest_market_ids(p_find -> 'k', 6);
    pt := public.nest_market_ids(p_find -> 'pt', 5);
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
-- ===== 70: Burza: druh nabídky a vzácnost karty v hledání — KONEC BLOKU =====

-- ===== Verze schématu =====
-- 70: Burza › Nabídky podle druhu a vzácnosti karty (nest_market_find: p_find.t = druhy nabídky A ZÁROVEŇ s hledáním, p_find.ks = styly
--     karet vybrané vzácnosti; výsledek má "t": true).
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 70 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
