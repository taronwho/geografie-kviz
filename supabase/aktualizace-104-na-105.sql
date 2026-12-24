-- Aktualizace databáze ze schématu 104 na 105 (24. 12. 2026): ochrana série a pomůcky (Dobývání, Řetězovka, Boss týdne) v dárku od
-- Mudrlanta (docs/sovicka/34b-mudrlant.md). Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too
-- large“). Tenhle soubor obsahuje jen změny oproti schématu 104:
-- - nest_admin_box: v balíčku i pomůcky a ochrana série (klíč u, verze 4), nest_admin_offer_item: na Burzu tyhle věci nejdou,
-- - player_item_grants: povolený i klíč gift:<id dárku>:<druh>:<pořadí>,
-- - nest_admin_grants: sloupec rest_of (zbytek dárku, který se nevešel),
-- - nest_gift_claim připíše pomůcky a ochranu série v okamžiku přijetí, co se nevejde, zůstane ve schránce,
-- - nest_gift_inbox, nest_admin_grant_json a nest_gift_push_items znají zbytek dárku a co se teď nevejde,
-- - profiles: spouštěč profiles_keep_rewards_dar hlídá, aby se ochrana z dárku neztratila při zápisu ze zařízení, které o ní neví,
-- - nové pomocné funkce nest_serie_have, nest_serie_dar, nest_pomucka_cap, nest_pomucky_over, nest_pomucky_in, nest_admin_grant_room a
--   keep_rewards_dar, verze schématu 105.
-- Uložená data se nemění a nic se nemaže. Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 105.

-- Klíče zdrojů pomůcek
alter table public.player_item_grants drop constraint if exists player_item_grants_values;
-- Klíče Záchrany navíc (blok 37): gold:<RRRR-Wtt> (Zlatá truhla), bossbonus:<týden> (společný cíl Bosse), season:<RRRR-MM>:12,
-- chain-days:<počet> a chain-clean:<počet> (milníky Řetězovky dne). Klíče Ankh vzkříšení (blok 39): starter (jednou na začátek),
-- revive:<hra> (započítaná hra Dobývání s body), daily-streak:<dny> (milníky série Kvízu dne), season:<RRRR-MM>:8, chest:<týden>, gold:<týden>.
-- Dárek od Mudrlanta (blok 105): gift:<id dárku>:<druh>:<pořadí>
alter table public.player_item_grants add constraint player_item_grants_values check (kind in ('extra_move', 'fifty', 'chain_rescue', 'revive', 'double_hit', 'freeze', 'heart', 'free_hint', 'attempt')
    and key ~ '^(boss:\d{4}-\d{2}-\d{2}|bossatt:\d{4}-\d{2}-\d{2}:[0-3]|bosswin:\d{4}-\d{2}-\d{2}|boss:\d{4}-\d{2}-\d{2}|bossbonus:\d{4}-\d{2}-\d{2}|daily:\d{4}-W\d{2}|chain:\d{4}-W\d{2}|chest:\d{4}-W\d{2}|gold:\d{4}-W\d{2}|season:\d{4}-\d{2}:(5|8|12|15)|conquest:[0-9a-f-]{36}|chain-days:\d{1,3}|chain-clean:\d{1,3}|starter|revive:[0-9a-f-]{36}|daily-streak:\d{1,3}|gift:[0-9a-f-]{36}:[a-z_]{1,16}:[1-3])$');

-- Obsah dárků a nabídek od Mudrlanta
create or replace function public.nest_admin_box(p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare b jsonb; i jsonb; f integer := 0; e record; n integer := 0; v integer; el jsonb; item jsonb;
    eggs jsonb := '[]'::jsonb; cards jsonb := '[]'::jsonb; packs jsonb := '[]'::jsonb; beings jsonb := '[]'::jsonb; grown jsonb;
    tools jsonb := '{}'::jsonb; cap integer;
begin
    v := case when p_payload is not null and jsonb_typeof(p_payload) = 'object' and p_payload -> 'v' in ('1'::jsonb, '2'::jsonb, '3'::jsonb, '4'::jsonb)
        then (p_payload ->> 'v')::integer end;
    if v is null or octet_length(p_payload::text) > 8192
        or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'b')) or jsonb_typeof(p_payload -> 'b') is distinct from 'object' then
        return jsonb_build_object('error', 'Balíček má tvar { "v": 1, "b": { "f": peříčka, "i": { "vitaminy": 2 } } }, s vejci, kartami či balíčky karet { "v": 2, "b": { "e": [vejce], "k": [karty], "p": [typy] } }, s tvory { "v": 3, "b": { "t": [tvorové] } }, s pomůckami { "v": 4, "b": { "u": { "fifty": 1 } } }.');
    end if;
    b := p_payload -> 'b';
    if exists (select 1 from jsonb_object_keys(b) x where x not in ('f', 'i', 'e', 'k', 'p', 't', 'u')) then
        return jsonb_build_object('error', 'V balíčku jsou jen peříčka (f), předměty (i), vejce (e), karty (k), balíčky karet (p), tvorové (t) a pomůcky (u).');
    end if;
    if v = 1 and (b ? 'e' or b ? 'k' or b ? 'p') then
        return jsonb_build_object('error', 'Vejce, karty a balíčky karet jsou jen v balíčku verze 2 ("v": 2).');
    end if;
    if v < 3 and b ? 't' then return jsonb_build_object('error', 'Tvorové jsou jen v balíčku verze 3 ("v": 3).'); end if;
    if v < 4 and b ? 'u' then return jsonb_build_object('error', 'Pomůcky a ochrana série jsou jen v balíčku verze 4 ("v": 4).'); end if;
    if b ? 'f' then
        if jsonb_typeof(b -> 'f') <> 'number' or (b ->> 'f') !~ '^[0-9]{1,5}$' or (b ->> 'f')::integer > 10000 then
            return jsonb_build_object('error', 'Peříček v balíčku je 0 až 10000.');
        end if;
        f := (b ->> 'f')::integer;
    end if;
    i := coalesce(b -> 'i', '{}'::jsonb);
    if jsonb_typeof(i) <> 'object' then return jsonb_build_object('error', 'Předměty jsou objekt { id: počet }.'); end if;
    for e in select key, value from jsonb_each(i) loop
        n := n + 1;
        if not (e.key = any (public.nest_admin_item_ids())) then
            return jsonb_build_object('error', format('Předmět %s v Hnízdě není.', left(e.key, 40)));
        end if;
        if jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}') !~ '^[0-9]{1,2}$' or (e.value #>> '{}')::integer < 1 then
            return jsonb_build_object('error', format('Počet předmětu %s je 1 až 99.', e.key));
        end if;
    end loop;
    if n > 12 then return jsonb_build_object('error', 'V balíčku je nejvýš 12 druhů předmětů.'); end if;
    -- Vejce: každé jako dárek vejce (nest_admin_item 'egg': tvar, barva, druh, den získání; nevylíhnuté)
    if b ? 'e' then
        if jsonb_typeof(b -> 'e') <> 'array' or jsonb_array_length(b -> 'e') > 5 then
            return jsonb_build_object('error', 'Vejce v balíčku jsou pole, nejvýš 5.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'e') a loop
            item := public.nest_admin_item('egg', jsonb_build_object('v', 1, 'c', el));
            if item ? 'error' then return jsonb_build_object('error', 'Vejce v balíčku: ' || (item ->> 'error')); end if;
            eggs := eggs || jsonb_build_array(item -> 'payload' -> 'c');
        end loop;
    end if;
    -- Karty: každá jako dárek karta (nest_admin_item 'karta': druh, styl, barva, póza)
    if b ? 'k' then
        if jsonb_typeof(b -> 'k') <> 'array' or jsonb_array_length(b -> 'k') > 5 then
            return jsonb_build_object('error', 'Karty v balíčku jsou pole, nejvýš 5.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'k') a loop
            item := public.nest_admin_item('karta', jsonb_build_object('v', 1, 'k', el));
            if item ? 'error' then return jsonb_build_object('error', 'Karta v balíčku: ' || (item ->> 'error')); end if;
            cards := cards || jsonb_build_array(item -> 'payload' -> 'k');
        end loop;
    end if;
    -- Balíčky karet: typy (nest_admin_pack_types)
    if b ? 'p' then
        if jsonb_typeof(b -> 'p') <> 'array' or jsonb_array_length(b -> 'p') > 3 then
            return jsonb_build_object('error', 'Balíčky karet v balíčku jsou pole typů, nejvýš 3.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 'p') a loop
            if jsonb_typeof(el) <> 'string' or not ((el #>> '{}') = any (public.nest_admin_pack_types())) then
                return jsonb_build_object('error', 'Typ balíčku karet je ' || array_to_string(public.nest_admin_pack_types(), ', ') || '.');
            end if;
            packs := packs || jsonb_build_array(el);
        end loop;
    end if;
    -- Tvorové (schéma 104): dospělý či mladý, každý jako samostatný dárek (nest_admin_item 'tvor' či 'mlady' podle růstu)
    if b ? 't' then
        if jsonb_typeof(b -> 't') <> 'array' or jsonb_array_length(b -> 't') > 3 then
            return jsonb_build_object('error', 'Tvorové v balíčku jsou pole, nejvýš 3.');
        end if;
        for el in select a.value from jsonb_array_elements(b -> 't') a loop
            grown := public.nest_admin_item('tvor', jsonb_build_object('v', 1, 'c', el));
            item := case when grown ->> 'error' like 'Dospělý tvor (%' then public.nest_admin_item('mlady', jsonb_build_object('v', 1, 'c', el)) else grown end;
            if item ? 'error' then return jsonb_build_object('error', 'Tvor v balíčku: ' || (item ->> 'error')); end if;
            beings := beings || jsonb_build_array(item -> 'payload' -> 'c');
        end loop;
    end if;
    -- Pomůcky a ochrana série (schéma 105): { druh: počet }, každého druhu nejvýš tolik, kolik jich hráč může mít naráz
    if b ? 'u' then
        if jsonb_typeof(b -> 'u') <> 'object' then return jsonb_build_object('error', 'Pomůcky v balíčku jsou objekt { druh: počet }.'); end if;
        for e in select key, value from jsonb_each(b -> 'u') loop
            cap := public.nest_pomucka_cap(e.key);
            if cap is null then return jsonb_build_object('error', format('Pomůcka %s ve hře není.', left(e.key, 40))); end if;
            if jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}') !~ '^[1-9]$' or (e.value #>> '{}')::integer > cap then
                return jsonb_build_object('error', format('Počet u pomůcky %s je 1 až %s, víc jich hráč mít nemůže.', e.key, cap));
            end if;
            tools := tools || jsonb_build_object(e.key, (e.value #>> '{}')::integer);
        end loop;
    end if;
    if n = 0 and f = 0 and tools = '{}'::jsonb and eggs = '[]'::jsonb and cards = '[]'::jsonb and packs = '[]'::jsonb and beings = '[]'::jsonb then
        return jsonb_build_object('error', 'Balíček je prázdný: přidej peříčka, předměty, vejce, tvora, karty, balíček karet nebo pomůcku.');
    end if;
    return jsonb_build_object('kind', 'balicek', 'payload', jsonb_build_object(
        'v', case when tools <> '{}'::jsonb then 4 when beings <> '[]'::jsonb then 3 when eggs <> '[]'::jsonb or cards <> '[]'::jsonb or packs <> '[]'::jsonb then 2 else 1 end,
        'b', case when f > 0 then jsonb_build_object('f', f) else '{}'::jsonb end
            || case when n > 0 then jsonb_build_object('i', i) else '{}'::jsonb end
            || case when eggs <> '[]'::jsonb then jsonb_build_object('e', eggs) else '{}'::jsonb end
            || case when cards <> '[]'::jsonb then jsonb_build_object('k', cards) else '{}'::jsonb end
            || case when packs <> '[]'::jsonb then jsonb_build_object('p', packs) else '{}'::jsonb end
            || case when beings <> '[]'::jsonb then jsonb_build_object('t', beings) else '{}'::jsonb end
            || case when tools <> '{}'::jsonb then jsonb_build_object('u', tools) else '{}'::jsonb end));
end;
$$;

create or replace function public.nest_admin_offer_item(p_kind text, p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare item jsonb; s boolean := false; pay jsonb;
begin
    if p_kind = 'pack' then return public.nest_admin_pack(p_payload); end if;
    if p_kind = 'balicek' then
        if p_payload is null or jsonb_typeof(p_payload) <> 'object' then return public.nest_admin_box(null); end if;
        if p_payload ? 's' then
            if not (p_payload -> 's' in ('0'::jsonb, '1'::jsonb, 'true'::jsonb, 'false'::jsonb)) then
                return jsonb_build_object('error', 'Balíček překvapení má "s": 1 (bez překvapení "s" chybí).');
            end if;
            s := p_payload -> 's' in ('1'::jsonb, 'true'::jsonb);
        end if;
        item := public.nest_admin_box(p_payload - 's');
        if item ? 'error' then return item; end if;
        -- Pomůcky mají strop, koupené by se nemusely vejít: jdou jen darovat (blok 105)
        if item #> '{payload,b,u}' is not null then return jsonb_build_object('error', 'Pomůcky a ochrana série jdou jen darovat, na Burzu ne.'); end if;
        return jsonb_build_object('kind', 'balicek', 'cls', 'balicek',
            'payload', (item -> 'payload') || case when s then '{"s": 1}'::jsonb else '{}'::jsonb end);
    end if;
    -- Rodné jméno (rn) a rozpracované přejmenování (nz) nest_admin_item nezná: rn se vrátí ověřené, nz se zahodí
    item := public.nest_admin_item(p_kind, case when p_kind <> 'karta' and jsonb_typeof(p_payload -> 'c') = 'object'
        then jsonb_set(p_payload, '{c}', (p_payload -> 'c') - array['rn', 'nz']) else p_payload end);
    if item ? 'error' then return item; end if;
    pay := item -> 'payload';
    if p_kind <> 'karta' then
        pay := jsonb_set(pay, '{c}', public.nest_carry_creature((pay -> 'c')
            || case when p_payload #> '{c,rn}' is not null then jsonb_build_object('rn', p_payload #> '{c,rn}') else '{}'::jsonb end));
    end if;
    return item || jsonb_build_object('payload', pay);
end;
$$;

-- ===== 105: Ochrana série a pomůcky v dárku od Mudrlanta (docs/sovicka/34b-mudrlant.md) — ZAČÁTEK BLOKU =====
-- Přání správce (23. 12. 2026): „ať může Mudrlant darovat v podstatě cokoliv“. V balíčku od Mudrlanta můžou být i pomůcky do Dobývání
-- (extra_move, fifty, revive), Řetězovky (chain_rescue) a na Bosse týdne (double_hit, freeze, heart, free_hint, attempt) a ochrana série
-- (serie). Obsah má klíč u a verzi 4 ({ "v": 4, "b": { "u": { "serie": 1, "fifty": 2 } } }, nest_admin_box v bloku 67), samotná pomůcka
-- je balíček jen s ní. Starší aplikace verzi 4 nezná, dárek nezobrazí a ten počká ve schránce. Na Burzu tyhle věci nejdou.
-- • Pomůcky připisuje server v okamžiku přijetí (nest_gift_claim), všechno v jedné transakci se stavem dárku: podruhé, z druhého zařízení
--   ani po ztracené odpovědi se nepřipíšou znovu. Pomůcky jdou do player_items přes player_item_grant s klíčem gift:<id>:<druh>:<pořadí>.
-- • Stropy zůstávají (player_item_cap, ochrany série nejvýš 2). Jinde ve hře pomůcka nad strop propadne, dárek propadnout nesmí: co se
--   nevejde, zůstane ve schránce jako zbytek dárku (nový řádek nest_admin_grants s rest_of) a přijme se, až bude místo. Když se nevejde nic
--   a nic jiného v dárku není, dárek se nepřijme a čeká celý. Schránka u dárku s pomůckami hlásí full (co se teď nevejde) a stuck (teď
--   nejde přijmout nic). Na zbytek nechodí upozornění na telefon.
-- • Ochranu série drží aplikace v profiles.rewards a mezi zařízeními platí počet z novější změny (rewards.js merge). Server ji proto přičte
--   přímo v účtu a vedle počtu vede dar = kolik ochran už do účtu přišlo z dárků (jen roste). Podle něj aplikace i server poznají zápis ze
--   zařízení, které o dárku ještě nevědělo, a ochranu mu dopočítají (keep_rewards_dar), takže se neztratí ani nezapočítá dvakrát.
-- Navazuje na bloky 9, 30, 60, 67 a 104, jde spustit opakovaně a uložená data nemění.
alter table public.nest_admin_grants add column if not exists rest_of uuid;

-- Ochrany série v odměnách účtu (rewards.js: freezes nejvýš MAX_FREEZES = 2) a kolik ochran už přišlo z dárků (dar)
create or replace function public.nest_serie_have(rewards jsonb) returns integer
language sql immutable as $$
    select case when jsonb_typeof(rewards -> 'freezes') = 'number' then least(2, greatest(0, floor((rewards ->> 'freezes')::numeric)))::integer else 0 end
$$;
create or replace function public.nest_serie_dar(rewards jsonb) returns integer
language sql immutable as $$
    select case when jsonb_typeof(rewards -> 'dar') = 'number' then least(10000, greatest(0, floor((rewards ->> 'dar')::numeric)))::integer else 0 end
$$;

-- Nejvýš kusů, které hráč může mít naráz: pomůcka podle player_item_cap, ochrana série 2, neznámý druh null
create or replace function public.nest_pomucka_cap(item text) returns integer
language sql immutable set search_path = public as $$
    select case when item = 'serie' then 2 else public.player_item_cap(item) end
$$;

-- Co z pomůcek u ({ druh: počet }) by se hráči teď nevešlo: { druh: počet navíc }, prázdné = vejde se všechno
create or replace function public.nest_pomucky_over(uid uuid, u jsonb) returns jsonb
language sql stable set search_path = public as $$
    select coalesce(jsonb_object_agg(x.k, x.over) filter (where x.over > 0), '{}'::jsonb) from (
        select e.key as k, (e.value #>> '{}')::integer - greatest(0, public.nest_pomucka_cap(e.key)
            - case when e.key = 'serie' then public.nest_serie_have((select p.rewards from public.profiles p where p.id = uid))
                else coalesce((select i.count from public.player_items i where i.user_id = uid and i.kind = e.key), 0) end) as over
        from jsonb_each(case when jsonb_typeof(u) = 'object' then u else '{}'::jsonb end) e) x
$$;

-- Připsat pomůcky z dárku gid hráči (volá jen nest_gift_claim): kolik se vejde. Vrací, co se nevešlo ({ druh: počet })
create or replace function public.nest_pomucky_in(uid uuid, gid uuid, u jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare e record; rest jsonb := '{}'::jsonb; r jsonb; have integer; take integer; got integer; at_ms numeric; t timestamptz := public.player_items_now();
begin
    -- Řádek hráče zamčený: souběžná přijetí téhož hráče a zápis odměn z aplikace jdou po sobě
    select p.rewards into r from public.profiles p where p.id = uid for update;
    for e in select x.key, (x.value #>> '{}')::integer as n from jsonb_each(u) x order by x.key loop
        if e.key = 'serie' then
            have := public.nest_serie_have(r);
            got := least(e.n, 2 - have);
            if got > 0 then
                -- Čas změny v ms jako v aplikaci, vždy novější než poslední (hodiny telefonu můžou jít napřed)
                at_ms := floor(extract(epoch from t) * 1000);
                if jsonb_typeof(r -> 'freezesAt') = 'number' then at_ms := greatest(at_ms, (r ->> 'freezesAt')::numeric + 1); end if;
                r := coalesce(r, '{"v": 1}'::jsonb) || jsonb_build_object('freezes', have + got, 'freezesAt', at_ms, 'dar', public.nest_serie_dar(r) + got);
                update public.profiles set rewards = r where id = uid;
            end if;
        else
            insert into public.player_items (user_id, kind, count, updated_at) values (uid, e.key, 0, t) on conflict (user_id, kind) do nothing;
            select i.count into have from public.player_items i where i.user_id = uid and i.kind = e.key for update;
            take := least(e.n, public.nest_pomucka_cap(e.key) - have);
            got := 0;
            while got < take and coalesce((public.player_item_grant(uid, e.key, 'gift:' || gid || ':' || e.key || ':' || (got + 1), false) ->> 'granted')::boolean, false) loop
                got := got + 1;
            end loop;
        end if;
        got := greatest(0, got);
        if got < e.n then rest := rest || jsonb_build_object(e.key, e.n - got); end if;
    end loop;
    return rest;
end;
$$;

-- Zápis odměn z aplikace, která o ochraně z dárku ještě neví. Nová aplikace posílá dar vždycky: menší než v účtu = její počet je bez darovaných
-- ochran, server je přičte. Starší aplikace dar neposílá, ale počet má už z účtu sloučený, takže se jen zachová dar
-- (security definer: pomocné funkce hráč sám volat nesmí, zápis odměn je ale jeho)
create or replace function public.keep_rewards_dar() returns trigger
language plpgsql security definer set search_path = public as $$
declare was integer := public.nest_serie_dar(old.rewards); now_dar integer;
begin
    if was = 0 or new.rewards is null or jsonb_typeof(new.rewards) <> 'object' then return new; end if;
    now_dar := public.nest_serie_dar(new.rewards);
    if jsonb_typeof(new.rewards -> 'dar') is distinct from 'number' then
        new.rewards := new.rewards || jsonb_build_object('dar', was);
        -- Starší změna počtu než v účtu = zápis se s dárkem minul, platí počet z účtu
        if jsonb_typeof(old.rewards -> 'freezesAt') = 'number' and (jsonb_typeof(new.rewards -> 'freezesAt') is distinct from 'number'
            or (new.rewards ->> 'freezesAt')::numeric < (old.rewards ->> 'freezesAt')::numeric) then
            new.rewards := new.rewards || jsonb_build_object('freezes', public.nest_serie_have(old.rewards), 'freezesAt', old.rewards -> 'freezesAt');
        end if;
    elsif now_dar < was then
        new.rewards := new.rewards || jsonb_build_object('dar', was, 'freezes', least(2, public.nest_serie_have(new.rewards) + was - now_dar));
    end if;
    return new;
end;
$$;
drop trigger if exists profiles_keep_rewards_dar on public.profiles;
create trigger profiles_keep_rewards_dar before update of rewards on public.profiles for each row execute function public.keep_rewards_dar();

-- Dárek od Mudrlanta ve schránce (přepisuje blok 104): rest = zbytek dárku, který se dřív nevešel
create or replace function public.nest_admin_grant_json(a public.nest_admin_grants) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', a.id, 'key', a.creature_id, 'creature', a.creature_id, 'kind', a.kind, 'status', a.status,
        'created_at', coalesce(a.deliver_at, a.created_at), 'done_at', a.done_at, 'payload', a.payload,
        'from', 'Mudrlant', 'from_id', null, 'from_avatar', '🦉', 'from_color', null,
        'to', (select p.display_name from public.profiles p where p.id = a.to_id), 'to_id', a.to_id,
        'system', true, 'note', a.note, 'young', a.kind = 'mlady', 'wrap', a.wrap)
        || case when a.rest_of is not null then '{"rest": true}'::jsonb else '{}'::jsonb end
$$;

-- Vejde se dárek s pomůckami příjemci? full = co se teď nevejde, stuck = v dárku teď není nic, co by přijmout šlo; bez pomůcek nic
create or replace function public.nest_admin_grant_room(a public.nest_admin_grants) returns jsonb
language sql stable set search_path = public as $$
    select case when jsonb_typeof(a.payload #> '{b,u}') is distinct from 'object' then '{}'::jsonb
        else jsonb_build_object('full', x.f, 'stuck', x.f = a.payload #> '{b,u}' and (a.payload -> 'b') - 'u' = '{}'::jsonb) end
    from (select public.nest_pomucky_over(a.to_id, a.payload #> '{b,u}') as f) x
$$;

-- Schránka dárků (přepisuje blok 104): u dárku s pomůckami navíc full a stuck
create or replace function public.nest_gift_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.created_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'sent' and n.created_at > now() - interval '30 days' and not public.is_blocked(uid, n.from_id)
            union all select public.nest_admin_grant_json(a) || public.nest_admin_grant_room(a), coalesce(a.deliver_at, a.created_at), a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'sent' and public.nest_admin_grant_here(a)) x), '[]'::jsonb),
        'got', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.done_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'claimed' and n.done_at > now() - interval '60 days'
            union all select public.nest_admin_grant_json(a), a.done_at, a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'claimed' and a.done_at > now() - interval '60 days') x), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_gift_json(n) order by n.created_at) from public.nest_gifts n
            where n.from_id = uid and n.created_at > now() - interval '60 days'), '[]'::jsonb),
        'back', coalesce((select jsonb_agg(public.nest_gift_json(n) order by n.created_at) from public.nest_gifts n
            where n.from_id = uid and (n.status = 'declined' or (n.status = 'sent' and n.created_at <= now() - interval '30 days')
                or (n.status = 'returned' and n.done_at > now() - interval '60 days'))), '[]'::jsonb),
        'today', (select count(*) from public.nest_gifts n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'limit', 3);
end;
$$;

-- Přijmout dárek (přepisuje blok 104): pomůcky a ochranu série z dárku připíše server. Dárek pak v payload má jen to, co opravdu přišlo,
-- a zbytek leží ve schránce jako nový dárek se stejným obalem, poznámkou a časem (left ve výsledku). Nevejde-li se nic a nic jiného v dárku
-- není, skončí přijetí větou a dárek čeká dál
create or replace function public.nest_gift_claim(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; a public.nest_admin_grants; u jsonb; over jsonb := '{}'::jsonb; b jsonb; rid uuid; z public.nest_admin_grants;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.nest_gifts n where n.id = p_id for update;
    if not found then
        select * into a from public.nest_admin_grants x where x.id = p_id for update;
        if not found or a.to_id <> uid or not public.nest_admin_grant_here(a) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        if a.status = 'claimed' then return public.nest_admin_grant_json(a); end if;
        if a.status = 'cancelled' then raise exception 'Mudrlant si dárek vzal zpět.' using errcode = 'P0001'; end if;
        if a.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
        u := a.payload #> '{b,u}';
        if a.kind = 'balicek' and jsonb_typeof(u) = 'object' then
            over := public.nest_pomucky_in(uid, a.id, u);
            if over <> '{}'::jsonb then
                -- Přišlo jen to, co se vešlo: počty bez zbytku, druh s nulou vypadne
                select coalesce(jsonb_object_agg(x.key, (x.value #>> '{}')::integer - coalesce((over ->> x.key)::integer, 0))
                    filter (where (x.value #>> '{}')::integer > coalesce((over ->> x.key)::integer, 0)), '{}'::jsonb) into u from jsonb_each(u) x;
                b := ((a.payload -> 'b') - 'u') || case when u <> '{}'::jsonb then jsonb_build_object('u', u) else '{}'::jsonb end;
                if b = '{}'::jsonb then
                    raise exception '% Dárek počká ve schránce.', case when over - 'serie' = '{}'::jsonb then 'Ochrany série máš plné.' when over ? 'serie' then 'Pomůcky i ochrany série máš plné.' else 'Pomůcky máš plné.' end
                        using errcode = 'P0001';
                end if;
                -- Bez správce: zbytek se nepočítá do denního limitu dárků, kdo ho poslal, je u původního dárku (rest_of)
                rid := gen_random_uuid();
                insert into public.nest_admin_grants (id, admin_id, to_id, creature_id, kind, payload, note, created_at, wrap, deliver_at, rest_of)
                values (rid, null, a.to_id, 'mudrlant-' || left(replace(rid::text, '-', ''), 12), 'balicek', jsonb_build_object('v', 4, 'b', jsonb_build_object('u', over)),
                    a.note, a.created_at, a.wrap, a.deliver_at, a.id)
                returning * into z;
                a.payload := jsonb_set(a.payload, '{b}', b);
            end if;
        end if;
        update public.nest_admin_grants set status = 'claimed', done_at = now(), payload = a.payload where id = a.id returning * into a;
        return public.nest_admin_grant_json(a) || case when z.id is not null then jsonb_build_object('left', public.nest_admin_grant_json(z) || public.nest_admin_grant_room(z)) else '{}'::jsonb end;
    end if;
    if uid not in (g.from_id, g.to_id) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
    if g.to_id = uid then
        if g.status = 'claimed' then return public.nest_gift_json(g); end if;
        if g.status <> 'sent' or g.created_at <= now() - interval '30 days' then raise exception 'Dárek se už vrátil dárci.' using errcode = 'P0001'; end if;
        if public.is_blocked(uid, g.from_id) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        update public.nest_gifts set status = 'claimed', done_at = now() where id = g.id returning * into g;
        return public.nest_gift_json(g);
    end if;
    if g.status = 'returned' then return public.nest_gift_json(g); end if;
    if not (g.status = 'declined' or (g.status = 'sent' and g.created_at <= now() - interval '30 days')) then
        raise exception 'Dárek je ještě na cestě.' using errcode = 'P0001';
    end if;
    update public.nest_gifts set status = 'returned', done_at = now() where id = g.id returning * into g;
    return public.nest_gift_json(g);
end;
$$;

-- Upozornění na dárek (přepisuje blok 104): zbytek dárku, který se nevešel, telefon neohlašuje, hráč o něm ví z přijetí
create or replace function public.nest_gift_push_items() returns table (user_id uuid, kind text, title text, body text, url text, dedupe_key text, sort_at text)
language sql stable set search_path = public as $$
    with g as (
        select a.to_id as uid, a.id, coalesce(a.deliver_at, a.created_at) as created_at, 'Mudrlant'::text as who
        from public.nest_admin_grants a
        where a.status = 'sent' and a.rest_of is null and public.nest_admin_grant_here(a) and coalesce(a.deliver_at, a.created_at) > now() - interval '3 days'
        union all
        select n.to_id, n.id, n.created_at,
            coalesce((select case when char_length(p.display_name) between 1 and 24 and p.display_name !~ '[[:cntrl:]<>&"\\{}]' then p.display_name end
                from public.profiles p where p.id = n.from_id), 'kamarád')
        from public.nest_gifts n
        where n.status = 'sent' and n.created_at > now() - interval '3 days'
    ), per as (
        select g.uid, count(*)::integer as n,
            (array_agg(g.id order by g.created_at desc, g.id desc))[1] as last_id,
            (array_agg(g.who order by g.created_at desc, g.id desc))[1] as last_who,
            max(g.created_at) as last_at
        from g group by g.uid
    )
    select p.uid, 'gift'::text,
        case when p.n = 1 then 'Máš dárek v Hnízdě'
            else 'Máš ' || p.n || case when p.n between 2 and 4 then ' dárky' else ' dárků' end || ' v Hnízdě' end,
        case when p.n = 1 then 'Od: ' || p.last_who || '. Přijmeš ho v Burze mezi dárky.'
            else 'Čekají v Burze mezi dárky. Nejnovější od: ' || p.last_who || '.' end,
        './?hnizdo=dary'::text,
        'gift:new:' || p.uid || ':' || p.last_id,
        to_char(p.last_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS')
    from per p
    join public.profiles me on me.id = p.uid and me.push_hnizdo
    where not public.dev_is_bot(p.uid)
$$;

revoke all on function public.nest_serie_have(jsonb), public.nest_serie_dar(jsonb), public.nest_pomucka_cap(text), public.nest_pomucky_over(uuid, jsonb),
    public.nest_pomucky_in(uuid, uuid, jsonb), public.keep_rewards_dar(), public.nest_admin_grant_json(public.nest_admin_grants),
    public.nest_admin_grant_room(public.nest_admin_grants), public.nest_gift_push_items() from public, anon, authenticated;
revoke all on function public.nest_gift_inbox(), public.nest_gift_claim(uuid) from public, anon;
grant execute on function public.nest_gift_inbox(), public.nest_gift_claim(uuid) to authenticated;
-- ===== 105: Ochrana série a pomůcky v dárku od Mudrlanta — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 105 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
