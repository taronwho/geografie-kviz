-- Aktualizace databáze ze schématu 73 na 74 (stavba hnízd za polovinu).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 73 (vyjmuto ze schema.sql): blok 74 (zůstatek nest_market_wallet s polovičními cenami stavby) a verzi schématu.
-- Spouští se jen na databázi se schématem 73 (nejdřív aktualizace-72-na-73.sql); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 74.

-- ===== 74: Stavba hnízd za polovinu (docs/sovicka/25-dalsi-hnizda.md) — ZAČÁTEK BLOKU =====
-- Aplikace od 16. 12. 2026 počítá stavbu hnízda v lípě a ve skále za polovinu materiálu (nest-stavba.js STAGES): etapa k (hraniční klíč
-- 'místo|k') stojí polovinu dřívější ceny, první krok etapy (poloviční klíč 'místo|ka') polovinu dřívější ceny kroku. Cena se počítá
-- z klíčů v bonus_progress.data->'hnizdo'->'bd', takže i dřív postavené kroky stojí nově polovinu (hráč má zbytek materiálu zpět).
-- Zůstatek nest_market_wallet odečítá stejné ceny jako aplikace; zbytek funkce je stejný jako v bloku 71. Jde spustit opakovaně.

-- Zůstatek hráče (blok 71) s polovičními cenami stavby
create or replace function public.nest_market_wallet(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare h jsonb; bz jsonb; f numeric;
begin
    select b.data -> 'hnizdo' into h from public.bonus_progress b where b.user_id = p_uid;
    h := public.nest_market_obj(h);
    bz := public.nest_market_obj(h -> 'bz');
    f := public.nest_market_num(h -> 'base' -> 'f')
        + coalesce((select sum(public.nest_market_num(g.value -> 'f')) from jsonb_each(public.nest_market_obj(h -> 'g')) g), 0)
        - coalesce((select sum(public.nest_market_num(d.value -> 'f')) from jsonb_each(public.nest_market_obj(h -> 'dev')) d), 0)
        - coalesce((select sum(public.nest_market_num(p.value -> 'f')) from jsonb_each(bz) p), 0)
        - coalesce((select sum(m.price_f) from public.nest_market m where m.buyer_id = p_uid and m.status = 'sold' and not (bz ? m.id::text)), 0)
        - coalesce((select sum(m.bid_f) from public.nest_market m where m.bidder_id = p_uid and m.status = 'open' and m.mode = 'auction'), 0)
        - coalesce((select sum(public.nest_market_num(s.give -> 'f')) from public.nest_swaps s where s.from_id = p_uid
            and (s.status = 'accepted' or (s.status = 'offered' and s.created_at > now() - interval '7 days'))), 0)
        - coalesce((select sum(public.nest_market_num(s.back -> 'f')) from public.nest_swaps s where s.to_id = p_uid and s.status = 'accepted'), 0);
    return jsonb_build_object('f', f, 'i', coalesce((select jsonb_object_agg(t.k, t.n) from (
        select x.k, sum(x.n) as n from (
            select e.key as k, public.nest_market_num(e.value) as n from jsonb_each(public.nest_market_obj(h -> 'base' -> 'i')) e
            union all select e.key, public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'g')) g cross join lateral jsonb_each(public.nest_market_obj(g.value -> 'i')) e
            union all select e.key, public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'dev')) d cross join lateral jsonb_each(public.nest_market_obj(d.value -> 'b')) e
            union all select e.key, -public.nest_market_num(e.value) from jsonb_each(public.nest_market_obj(h -> 'dev')) d cross join lateral jsonb_each(public.nest_market_obj(d.value -> 'u')) e
            union all select e.key, -public.nest_market_num(e.value) from jsonb_each(bz) p cross join lateral jsonb_each(public.nest_market_obj(p.value -> 'i')) e
            union all select s.item, -s.n from jsonb_each(public.nest_market_obj(h -> 'bd')) b
                join (values ('lipa|1', 'vetvicky', 40), ('lipa|1', 'mech', 10), ('lipa|2', 'vetvicky', 20), ('lipa|2', 'mech', 30),
                    ('lipa|3', 'vetvicky', 10), ('lipa|3', 'mech', 15), ('lipa|3', 'vlna', 20), ('skala|1', 'vetvicky', 45), ('skala|1', 'mech', 12),
                    ('skala|2', 'vetvicky', 25), ('skala|2', 'mech', 37), ('skala|3', 'vetvicky', 10), ('skala|3', 'mech', 15), ('skala|3', 'vlna', 25),
                    -- První krok etapy (poloviční klíč), jen když hraniční klíč etapy chybí
                    ('lipa|1a', 'vetvicky', 25), ('lipa|2a', 'vetvicky', 15), ('lipa|2a', 'mech', 12), ('lipa|3a', 'vetvicky', 5), ('lipa|3a', 'mech', 7),
                    ('lipa|3a', 'vlna', 7), ('skala|1a', 'vetvicky', 28), ('skala|2a', 'vetvicky', 18), ('skala|2a', 'mech', 15), ('skala|3a', 'vetvicky', 5),
                    ('skala|3a', 'mech', 7), ('skala|3a', 'vlna', 10))
                    as s (stage, item, n) on s.stage = b.key
                where not (b.key like '%a' and public.nest_market_obj(h -> 'bd') ? left(b.key, -1))
            union all select e.key, -(e.value #>> '{}')::numeric from public.nest_market m cross join lateral jsonb_each(public.nest_market_obj(m.price -> 'i')) e
                where (m.buyer_id = p_uid and m.status = 'sold' and not (bz ? m.id::text)) or (m.bidder_id = p_uid and m.status = 'open' and m.mode = 'auction')
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.give -> 'i')) e
                where s.from_id = p_uid and (s.status = 'accepted' or (s.status = 'offered' and s.created_at > now() - interval '7 days'))
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.back -> 'i')) e
                where s.to_id = p_uid and s.status = 'accepted'
        ) x group by x.k) t), '{}'::jsonb));
end;
$$;

revoke all on function public.nest_market_wallet(uuid) from public, anon, authenticated;
-- ===== 74: Stavba hnízd za polovinu — KONEC BLOKU =====

-- Verze schématu
-- 74: stavba hnízd za polovinu materiálu: zůstatek nest_market_wallet odečte za postavené kroky lípy a skály poloviční ceny.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 74 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
