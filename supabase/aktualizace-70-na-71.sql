-- Aktualizace databáze ze schématu 70 na 71 (stavba hnízda po šesti krocích: zůstatek materiálu s polovičními klíči stavby).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 70 (vyjmuto ze schema.sql): blok 71 a verzi schématu. Spouští se jen na databázi se schématem 70 (nejdřív
-- aktualizace-69-na-70.sql); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 71.

-- ===== 71: Stavba hnízda po šesti krocích (docs/sovicka/25-dalsi-hnizda.md) — ZAČÁTEK BLOKU =====
-- Aplikace staví hnízdo v lípě a ve skále po šesti krocích: každá dřívější etapa k (1–3) má dva kroky. První krok zapíše do
-- bonus_progress.data->'hnizdo'->'bd' poloviční klíč 'místo|ka' (lipa|1a až skala|3a), druhý dřívější hraniční klíč 'místo|k' s cenou
-- celé etapy jako dřív. Zůstatek (nest_market_wallet) odečte poloviční klíč jen tehdy, když jeho hraniční klíč chybí, takže hráč nikdy
-- nezaplatí dvakrát a součet je stejný jako dřív. Postavené hnízdo dál znamená všechny tři hraniční klíče (nest_market_house se nemění).
-- Zbytek funkce je stejný jako v bloku 69. Jde spustit opakovaně.

-- Zůstatek hráče (blok 69) s polovičními klíči stavby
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
                join (values ('lipa|1', 'vetvicky', 80), ('lipa|1', 'mech', 20), ('lipa|2', 'vetvicky', 40), ('lipa|2', 'mech', 60),
                    ('lipa|3', 'vetvicky', 20), ('lipa|3', 'mech', 30), ('lipa|3', 'vlna', 40), ('skala|1', 'vetvicky', 90), ('skala|1', 'mech', 25),
                    ('skala|2', 'vetvicky', 50), ('skala|2', 'mech', 75), ('skala|3', 'vetvicky', 20), ('skala|3', 'mech', 30), ('skala|3', 'vlna', 50),
                    -- Blok 71: první krok etapy (poloviční klíč), jen když hraniční klíč etapy chybí
                    ('lipa|1a', 'vetvicky', 50), ('lipa|2a', 'vetvicky', 30), ('lipa|2a', 'mech', 25), ('lipa|3a', 'vetvicky', 10), ('lipa|3a', 'mech', 15),
                    ('lipa|3a', 'vlna', 15), ('skala|1a', 'vetvicky', 55), ('skala|2a', 'vetvicky', 35), ('skala|2a', 'mech', 30), ('skala|3a', 'vetvicky', 10),
                    ('skala|3a', 'mech', 15), ('skala|3a', 'vlna', 20))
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
-- ===== 71: Stavba hnízda po šesti krocích — KONEC BLOKU =====

-- ===== Verze schématu =====
-- 71: stavba hnízda po šesti krocích: zůstatek nest_market_wallet odečte i poloviční klíče stavby (lipa|1a až skala|3a), jen když
--     chybí hraniční klíč jejich etapy.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 71 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
