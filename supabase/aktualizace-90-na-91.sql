-- Aktualizace databáze ze schématu 90 na 91 (speciální domovy tvorů v Hnízdě, docs/sovicka/72-specialni-domovy.md).
-- Obsahuje nový blok 91: funkce nest_domov_of a nest_domov_ids, nest_market_item (vejce a mladý tvor v domově jdou na Burzu jako
-- z hnízda) a nest_market_house (koupě mladého speciálního tvora potřebuje volný jeho domov). Data ani tabulky se nemění.
-- Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 91.

-- ===== 91: Speciální domovy tvorů v Hnízdě (docs/sovicka/72-specialni-domovy.md) — ZAČÁTEK BLOKU =====
-- Přání hráče (21. 12. 2026): speciální tvorové (plazi, savci, bájní tvorové, robot, beruška a všichni super vzácní a legendární
-- tvorové, i ptáci) bydlí místo hnízda na stromě ve vlastním domově (nest-domovy.js DOMOVY): c.w tvora je id domova ('jezirko',
-- 'sluj' …). V domově je vždy jen jeden tvor; běžní a vzácní tvorové, kteří se do domova hodí (hosté), v něm smějí bydlet taky.
-- Server se mění jen tam, kde zná místa v Hnízdě:
-- • nest_domov_of(druh) = id domova speciálního tvora (jinak null) a nest_domov_ids() = všechna id domovů. Seznam je stejný jako
--   v nest-domovy.js (hlídá tests/sql-nest-domovy.test.js).
-- • nest_market_item (Burza): vejce a mladý tvor v domově se nabízí stejně jako v hnízdě (host i speciální tvor).
-- • nest_market_house (koupě mladého tvora na Burze): speciální tvor potřebuje volný svůj domov (jedno místo, obsazený = kdokoli v něm,
--   i host), vedoucí dražby a koupení mladí se počítají po domovech; ostatní tvorové dál potřebují volné hnízdo na stromě (host v domově
--   hnízdo nezabírá) a hýl Vánoční krmítko. Mladý tvor bez volného místa v aplikaci počká u babičky sovy jako dřív.
-- Oblíbená péče v domově jsou granty s peříčky (klíč p|<tvor>|<den>|domov), zůstatek nest_market_wallet je sečte bez změny.
-- Tabulky ani data se nemění. Jde spustit opakovaně.
create or replace function public.nest_domov_of(p_sp text) returns text
language sql immutable set search_path = public as $$
    select d.domov from (values
        ('raptor', 'pravek'), ('pterodaktyl', 'pravek'), ('axolotl', 'jezirko'), ('chameleon', 'prales'), ('jesterka', 'zidka'),
        ('slepice', 'dvorek'), ('beruska', 'louka'), ('robot', 'dilna'), ('kokatrice', 'hrad'), ('fenix', 'ohen'), ('salamandra', 'sopka'),
        ('dracek', 'sluj'), ('wyverna', 'stit'), ('hipogryf', 'horska'), ('amfisbaena', 'oaza'), ('pstros', 'savana'), ('ptakopysk', 'potok'),
        ('zelvicka', 'laguna'), ('tucnak', 'kra'), ('albatros', 'utes'), ('noh', 'nebesa'), ('naga', 'lotos'), ('krtnik', 'nora')
    ) as d (sp, domov) where d.sp = p_sp
$$;
revoke all on function public.nest_domov_of(text) from public, anon, authenticated;
create or replace function public.nest_domov_ids() returns text[]
language sql immutable set search_path = public as $$
    select array['pravek', 'jezirko', 'prales', 'zidka', 'dvorek', 'louka', 'dilna', 'hrad', 'ohen', 'sopka', 'sluj', 'stit', 'horska', 'oaza',
        'savana', 'potok', 'laguna', 'kra', 'utes', 'nebesa', 'lotos', 'nora']::text[]
$$;
revoke all on function public.nest_domov_ids() from public, anon, authenticated;

-- Má hráč volné místo pro mladého tvora druhu p_sp (přepisuje blok 57)? Speciální tvor svůj domov (nest_domov_of), hýl Vánoční krmítko,
-- ostatní hnízdo (Hnízdo vždy, Lípa a Skála po všech třech etapách, bd). Obsazená místa z uloženého Hnízda plus koupení mladí, které
-- aplikace ještě nepřevzala (burzak|), a dražby mladých, ve kterých hráč vede, vždy jen ti, kdo patří na stejné místo.
create or replace function public.nest_market_house(p_uid uuid, p_sp text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare h jsonb; bd jsonb; g jsonb; home text; slots integer; used integer; pending integer;
begin
    home := case when coalesce(p_sp, '') = 'hyl' then 'krmitko' else coalesce(public.nest_domov_of(p_sp), 'nest') end;
    select b.data -> 'hnizdo' into h from public.bonus_progress b where b.user_id = p_uid;
    h := public.nest_market_obj(h);
    bd := public.nest_market_obj(h -> 'bd');
    g := public.nest_market_obj(h -> 'g');
    if home <> 'nest' then
        slots := 1;
        used := (select count(*) from jsonb_each(public.nest_market_obj(h -> 'c')) c where c.value ->> 'w' = home);
    else
        slots := 1 + case when bd ? 'lipa|1' and bd ? 'lipa|2' and bd ? 'lipa|3' then 1 else 0 end
            + case when bd ? 'skala|1' and bd ? 'skala|2' and bd ? 'skala|3' then 1 else 0 end;
        used := (select count(*) from jsonb_each(public.nest_market_obj(h -> 'c')) c where c.value ->> 'w' in ('nest', 'lipa', 'skala'));
    end if;
    pending := (select count(*) from public.nest_market m where m.kind = 'mlady'
        and (case when coalesce(m.payload -> 'c' ->> 'sp', '') = 'hyl' then 'krmitko' else coalesce(public.nest_domov_of(m.payload -> 'c' ->> 'sp'), 'nest') end) = home
        and ((m.status = 'sold' and m.buyer_id = p_uid and not (g ? ('burzak|' || m.id::text)))
            or (m.status = 'open' and m.mode = 'auction' and m.bidder_id = p_uid)));
    return used + pending < slots;
end;
$$;
revoke all on function public.nest_market_house(uuid, text) from public, anon, authenticated;

-- Tvor pro burzu z Hnízda v účtu (přepisuje blok 68): vejce a mladý tvor ve speciálním domově (nest_domov_ids) jako v hnízdě, jinak beze změny
create or replace function public.nest_market_item(p_uid uuid, p_creature text, p_kind text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare acc jsonb; saved timestamptz; w text; hatched boolean; k text; busy text; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if p_creature is null or p_creature !~ '^[a-z0-9-]{1,40}$' or p_creature = 'sbirka' then return jsonb_build_object('error', 'Neplatný tvor.'); end if;
    select b.data -> 'hnizdo' -> 'c' -> p_creature, b.updated_at into acc, saved from public.bonus_progress b where b.user_id = p_uid;
    if acc is null or jsonb_typeof(acc) <> 'object' then return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.'); end if;
    w := coalesce(acc ->> 'w', '');
    hatched := coalesce(acc ->> 'hatched', '') <> '';
    k := case when not hatched and (w in ('sklad', 'nest', 'lipa', 'skala', 'krmitko', 'wait') or w = any(public.nest_domov_ids())) then 'egg'
        when hatched and w = 'forest' then 'tvor'
        when hatched and (w in ('nest', 'lipa', 'skala', 'krmitko', 'wait') or w = any(public.nest_domov_ids())) then case when p_kind = 'tvor' then 'tvor' else 'mlady' end end;
    if k is null then return jsonb_build_object('error', 'Tenhle tvor už v Hnízdě není.'); end if;
    if coalesce(acc ->> 'dr', '') ~ '^\d{4}-\d{2}-\d{2}$' and (acc ->> 'dr')::date > d - 30 then
        return jsonb_build_object('error', 'Tvora od jiného hráče jde prodat až po 30 dnech.');
    end if;
    busy := public.nest_market_busy(p_uid, p_creature, acc);
    if busy is not null then return jsonb_build_object('error', busy); end if;
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.status in ('sent', 'declined'))
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        return jsonb_build_object('error', 'Tenhle tvor už je nabídnutý nebo na cestě.');
    end if;
    -- Odešel dřív, než se Hnízdo znovu uložilo do účtu
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status in ('offered', 'accepted') and t.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.to_id = p_uid and t.back_creature = p_creature and t.status = 'accepted' and t.done_at > saved)
        or exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.created_at > saved) then
        return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.');
    end if;
    if exists (select 1 from public.nest_gifts n where n.to_id = p_uid and n.creature_id = p_creature and n.status = 'claimed' and n.done_at > now() - interval '30 days')
        or exists (select 1 from public.nest_trades t where t.status = 'accepted' and t.done_at > now() - interval '30 days'
            and ((t.to_id = p_uid and t.creature_id = p_creature) or (t.from_id = p_uid and t.back_creature = p_creature)))
        or exists (select 1 from public.nest_market m where m.buyer_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.status = 'sold'
            and m.done_at > now() - interval '30 days') then
        return jsonb_build_object('error', 'Tvora od jiného hráče jde prodat až po 30 dnech.');
    end if;
    acc := case when w in ('sklad', 'forest') then acc - array['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet', 'done', 'sick', 'cured']
        else acc - array['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet'] end;
    return jsonb_build_object('creature', p_creature, 'kind', k,
        'payload', jsonb_build_object('v', 1, 'c', public.nest_carry_creature(acc)));
end;
$$;
revoke all on function public.nest_market_item(uuid, text, text) from public, anon, authenticated;
-- ===== 91: Speciální domovy tvorů — KONEC BLOKU =====

-- 91: speciální domovy tvorů: nest_domov_of, nest_domov_ids, nest_market_item a nest_market_house znají domovy, viz blok 91.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 91 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
