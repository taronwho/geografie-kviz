-- Aktualizace databáze ze schématu 69 na 70 (barva dospělého u vejce a mladého tvora od Mudrlanta, vzhled dárku od Mudrlanta
-- a Burza › Nabídky podle druhu nabídky a vzácnosti karty).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 69 (vyjmuto ze schema.sql): kontrolu obsahu od správce (nest_admin_item), kartu tvora pro Burzu a výměnu karet
-- s barvou jen u dospělého (nest_market_card, nest_card_item) a oba bloky 70: Mudrlant (i obal dárku: nest_admin_grants.wrap,
-- nest_admin_wraps, nest_admin_grant_json, dev_nest_grant s p_wrap) a Burza (nest_market_find s druhem t a vzácností karty ks).
-- Spouští se jen na databázi se schématem 69; jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 70.

-- Tvor, vejce nebo karta od správce: { kind, cls, sp, payload } nebo { error } (česká věta pro správce). Ověří vše, co určuje, co
-- hráč dostane: tvar a barvu vejce, hotový druh (u super vejce jeho druh), dny (got, hatched, grown, boost: nejpozději dnes), růst
-- (dospělý aspoň práh dospělosti, bez gn se doplní; mladý pod prahem; vejce bez růstu), barvu tvora (col jen barva druhu; u vejce
-- a mladého tvora barva, kterou dostane v dospělosti, blok 70, vejce jen se známým druhem), jméno, styly karet (card, kr, ke) a pózu. Neznámé vlastnosti odmítne; vlastnosti, které podrobně čistí aplikace
-- (cleanCreature), hlídá jen typem. Odebere údaje o darech, burze, péči a místě (dr, od, gk, kd, tz, mk, st, pet, at, pe, peAt, end…,
-- ps, w; vejce a dospělý i done, sick, cured; karta tvora i kr.b, kr.g) a doplní místo: vejce sklad, dospělý les, mladý hnízdo.
create or replace function public.nest_admin_item(p_kind text, p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
    cat jsonb := public.nest_admin_catalog();
    d date := (now() at time zone 'Europe/Prague')::date;
    c jsonb; k jsonb; eg jsonb; shp jsonb; spc jsonb; kr jsonb; ke jsonb; out jsonb;
    sp text; shape text; bad text; f text; cls text; got date; hat date; g integer; gn integer; adult integer;
begin
    if p_kind is null or p_kind not in ('egg', 'tvor', 'mlady', 'karta') then
        return jsonb_build_object('error', 'Druh je egg (vejce), tvor (dospělý), mlady (mladý tvor) nebo karta.');
    end if;
    if p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 16384 or p_payload -> 'v' is distinct from '1'::jsonb then
        return jsonb_build_object('error', 'Obsah musí být objekt { "v": 1, … } do 16 kB.');
    end if;
    if p_kind = 'karta' then
        k := p_payload -> 'k';
        if jsonb_typeof(k) is distinct from 'object' or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'k')) then
            return jsonb_build_object('error', 'Karta má tvar { "v": 1, "k": { "sp": druh, "s": styl, "c": barva, "o": póza } }.');
        end if;
        select string_agg(x, ', ' order by x) into bad from jsonb_object_keys(k) x where x not in ('sp', 's', 'c', 'o');
        if bad is not null then return jsonb_build_object('error', format('Karta nezná vlastnost: %s.', bad)); end if;
        sp := case when jsonb_typeof(k -> 'sp') = 'string' then k ->> 'sp' end;
        spc := cat -> 'species' -> sp;
        if spc is null then return jsonb_build_object('error', format('Neznámý nebo ještě nehotový druh karty: %s.', coalesce(k ->> 'sp', '(chybí)'))); end if;
        if not public.nest_admin_style(cat, k -> 's', false) then
            return jsonb_build_object('error', format('Neznámý styl karty: %s.', coalesce(k ->> 's', '(chybí)')));
        end if;
        if k ? 'c' and not coalesce(jsonb_typeof(k -> 'c') = 'string' and (spc -> 'colors') ? (k ->> 'c'), false) then
            return jsonb_build_object('error', format('Barva %s u druhu %s není.', k ->> 'c', sp));
        end if;
        if k ? 'o' and not public.nest_admin_pose(k -> 'o') then
            return jsonb_build_object('error', 'Póza karty (o): e jen "z" nebo "m", a jen "k", "s" nebo "v", f, z a t jen 1.');
        end if;
        return jsonb_build_object('kind', 'karta', 'cls', 'karta', 'sp', sp, 'payload', jsonb_build_object('v', 1, 'k', jsonb_build_object('sp', sp, 's', k ->> 's')
            || case when coalesce(k ->> 'c', 'puvodni') <> 'puvodni' then jsonb_build_object('c', k ->> 'c') else '{}'::jsonb end
            || case when coalesce(k -> 'o', '{}'::jsonb) <> '{}'::jsonb then jsonb_build_object('o', k -> 'o') else '{}'::jsonb end));
    end if;
    c := p_payload -> 'c';
    if jsonb_typeof(c) is distinct from 'object' or exists (select 1 from jsonb_object_keys(p_payload) x where x not in ('v', 'c')) then
        return jsonb_build_object('error', 'Tvor či vejce má tvar { "v": 1, "c": { "eg": { "s", "c" }, "sp", "got", … } }.');
    end if;
    select string_agg(x, ', ' order by x) into bad from jsonb_object_keys(c) x where x <> all (array['eg', 'sp', 'got', 'hatched', 'st', 'grown',
        'gn', 'boost', 'done', 'sick', 'cured', 'name', 'nameAt', 'pet', 'w', 'at', 'adult', 'end', 'endDay', 'endCare', 'pe', 'peAt', 'tr', 'col',
        'ps', 'fv', 'ln', 'sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'lt', 'zn', 'no', 'card', 'kr', 'ke', 'mw', 'mwd', 'bal', 'dr', 'od', 'gk', 'kd', 'tz', 'mk']);
    if bad is not null then return jsonb_build_object('error', format('Tvor nezná vlastnost: %s.', bad)); end if;
    select string_agg(e.key, ', ' order by e.key) into bad from jsonb_each(c) e where
        (e.key in ('eg', 'done', 'sick', 'cured', 'tr', 'fv', 'ln', 'sk', 'sb', 'pk', 'kp', 'lt', 'kr', 'ke') and jsonb_typeof(e.value) <> 'object')
        or (e.key in ('grown', 'boost', 'ob') and jsonb_typeof(e.value) <> 'array')
        or (e.key in ('sp', 'got', 'hatched', 'name', 'adult', 'col', 'card', 'zn', 'no', 'skd', 'mwd') and jsonb_typeof(e.value) <> 'string')
        or (e.key in ('gn', 'nameAt', 'mw', 'bal') and jsonb_typeof(e.value) <> 'number');
    if bad is not null then return jsonb_build_object('error', format('Špatný typ vlastnosti: %s.', bad)); end if;
    -- Vejce: tvar a barva; druh u super vejce daný tvarem
    eg := coalesce(c -> 'eg', '{}'::jsonb);
    shape := case when jsonb_typeof(eg -> 's') = 'string' then eg ->> 's' end;
    shp := cat -> 'shapes' -> shape;
    if shp is null or exists (select 1 from jsonb_object_keys(eg) x where x not in ('s', 'c')) then
        return jsonb_build_object('error', format('Neznámý tvar vejce (eg.s): %s.', coalesce(eg ->> 's', '(chybí)')));
    end if;
    if eg ? 'c' and not coalesce(jsonb_typeof(eg -> 'c') = 'string' and (cat -> 'egg_colors') ? (eg ->> 'c'), false) then
        return jsonb_build_object('error', format('Neznámá barva vejce (eg.c): %s.', eg ->> 'c'));
    end if;
    eg := jsonb_build_object('s', shape, 'c', coalesce(eg ->> 'c', 'kremova'));
    sp := coalesce(c ->> 'sp', '');
    if sp = '' and shp ? 'sp' then sp := shp ->> 'sp'; end if;
    if sp <> '' and not ((cat -> 'species') ? sp) then
        return jsonb_build_object('error', format('Neznámý nebo ještě nehotový druh: %s.', sp));
    end if;
    if shp ? 'sp' and sp <> shp ->> 'sp' then
        return jsonb_build_object('error', format('Z vejce %s se líhne jen %s.', shape, shp ->> 'sp'));
    end if;
    if p_kind <> 'egg' and sp = '' then return jsonb_build_object('error', 'Vylíhnutý tvor potřebuje druh (sp).'); end if;
    spc := cat -> 'species' -> sp;
    -- Dny: získání (bez got dnes), vylíhnutí (bez hatched v den získání), růst
    if c ? 'got' then
        got := public.nest_admin_day(c -> 'got');
        if got is null or got > d then return jsonb_build_object('error', 'got: den získání ve tvaru RRRR-MM-DD, nejpozději dnes.'); end if;
    else
        got := d;
    end if;
    if p_kind = 'egg' then
        if coalesce(c ->> 'hatched', '') <> '' then return jsonb_build_object('error', 'Vejce není vylíhnuté: hatched musí být prázdné.'); end if;
    elsif coalesce(c ->> 'hatched', '') = '' then
        hat := got;
    else
        hat := public.nest_admin_day(c -> 'hatched');
        if hat is null or hat < got or hat > d then
            return jsonb_build_object('error', 'hatched: den vylíhnutí ve tvaru RRRR-MM-DD, ne dřív než got a nejpozději dnes.');
        end if;
    end if;
    foreach f in array array['grown', 'boost'] loop
        if c ? f and (jsonb_array_length(c -> f) > 120
            or exists (select 1 from jsonb_array_elements(c -> f) e where public.nest_admin_day(e.value) is null or public.nest_admin_day(e.value) > d)
            or (select count(distinct e.value) from jsonb_array_elements(c -> f) e) <> jsonb_array_length(c -> f)) then
            return jsonb_build_object('error', format('%s: nejvýš 120 různých dní ve tvaru RRRR-MM-DD, nejpozději dnes.', f));
        end if;
    end loop;
    if c ? 'gn' and ((c ->> 'gn')::numeric <> floor((c ->> 'gn')::numeric) or (c ->> 'gn')::numeric < 0 or (c ->> 'gn')::numeric > 1000) then
        return jsonb_build_object('error', 'gn: celé číslo 0 až 1000.');
    end if;
    g := coalesce(jsonb_array_length(c -> 'grown'), 0) + coalesce(jsonb_array_length(c -> 'boost'), 0);
    gn := coalesce((c ->> 'gn')::numeric::integer, 0);
    adult := (spc ->> 'adult')::integer;
    if p_kind = 'egg' and g + gn > 0 then return jsonb_build_object('error', 'Vejce ještě neroste: grown, boost a gn musí být prázdné.'); end if;
    if p_kind = 'tvor' then
        if not (c ? 'gn') then gn := greatest(0, adult - g); end if;
        if g + gn < adult then
            return jsonb_build_object('error', format('Dospělý tvor (%s) potřebuje růst aspoň %s (gn + dny v grown a boost), má %s.', sp, adult, g + gn));
        end if;
    end if;
    if p_kind = 'mlady' and g + gn >= adult then
        return jsonb_build_object('error', format('Mladý tvor (%s) má růst nejvýš %s (gn + dny v grown a boost), má %s. Jinak je dospělý.', sp, adult - 1, g + gn));
    end if;
    -- Barva, den dospělosti, jméno, styl karty
    -- Blok 70: vejce a mladý tvor smí mít barvu, kterou dostane v dospělosti (předem zvolenou správcem), vejce jen se známým druhem
    if c ? 'col' and sp = '' then return jsonb_build_object('error', 'Barvu dospělého (col) jde vejci dát jen se známým druhem (sp).'); end if;
    if c ? 'col' and not coalesce((spc -> 'colors') ? (c ->> 'col'), false) then
        return jsonb_build_object('error', format('Barva %s u druhu %s není.', c ->> 'col', sp));
    end if;
    if c ? 'adult' and (p_kind <> 'tvor' or public.nest_admin_day(c -> 'adult') is null or public.nest_admin_day(c -> 'adult') < hat
        or public.nest_admin_day(c -> 'adult') > d) then
        return jsonb_build_object('error', 'adult: den dospělosti jen u dospělého, mezi hatched a dneškem.');
    end if;
    if c ? 'name' and (char_length(c ->> 'name') > 16 or (c ->> 'name') ~ '[<>&"`\\{}[:cntrl:]]') then
        return jsonb_build_object('error', 'Jméno (name): nejvýš 16 znaků, bez < > & " ` \ { }.');
    end if;
    if c ? 'card' and not public.nest_admin_style(cat, c -> 'card', false) then
        return jsonb_build_object('error', format('Neznámý styl karty (card): %s.', c ->> 'card'));
    end if;
    -- Karta tvora (kr) a karty navíc (ke): jen styly z katalogu; burza a výměna (kr.b, kr.g) se nepřenáší
    kr := c -> 'kr';
    if kr is not null then
        kr := kr - array['b', 'g'];
        if exists (select 1 from jsonb_object_keys(kr) x where x not in ('o', 's', 'r', 'l', 'q', 'v', 'wa', 'x'))
            or (kr ? 's' and case when jsonb_typeof(kr -> 's') <> 'object' then true
                else exists (select 1 from jsonb_each(kr -> 's') e where not public.nest_admin_style(cat, to_jsonb(e.key), false) or public.nest_admin_day(e.value) is null) end)
            or exists (select 1 from unnest(array['r', 'l', 'x']) a where kr ? a and case when jsonb_typeof(kr -> a) <> 'array' then true
                else exists (select 1 from jsonb_array_elements(kr -> a) e where jsonb_typeof(e.value) <> 'object' or not public.nest_admin_style(cat, e.value -> 's', false)) end)
            or (kr ? 'o' and not public.nest_admin_pose(kr -> 'o')) then
            return jsonb_build_object('error', 'Karta tvora (kr): s = { styl: den }, r, l, x = [{ "s": styl, … }], o = póza; styly jen z nest-cards.js.');
        end if;
        c := jsonb_set(c, '{kr}', kr);
    end if;
    ke := c -> 'ke';
    if ke is not null and exists (select 1 from jsonb_each(ke) e where case when e.key not in ('e', 'f1', 'f2', 'f3', 'f4') or jsonb_typeof(e.value) <> 'object'
            or not public.nest_admin_style(cat, e.value -> 's', e.key = 'e') then true
        when not (e.value ? 'l') then false
        when jsonb_typeof(e.value -> 'l') <> 'array' then true
        else exists (select 1 from jsonb_array_elements(e.value -> 'l') p where not public.nest_admin_style(cat, p.value -> 's', e.key = 'e')) end) then
        return jsonb_build_object('error', 'Karty navíc (ke): e, f1 až f4 = { "s": styl, … }; karta vejce (e) smí mít i styl vejce.');
    end if;
    c := c - array['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet', 'at', 'pe', 'peAt', 'end', 'endDay', 'endCare', 'ps', 'w'];
    if p_kind <> 'mlady' then c := c - array['done', 'sick', 'cured']; end if;
    c := c || jsonb_build_object('eg', eg, 'sp', sp, 'got', to_char(got, 'YYYY-MM-DD'), 'hatched', coalesce(to_char(hat, 'YYYY-MM-DD'), ''),
        'grown', coalesce(c -> 'grown', '[]'::jsonb), 'boost', coalesce(c -> 'boost', '[]'::jsonb), 'gn', gn,
        'name', coalesce(c ->> 'name', ''), 'nameAt', coalesce(c -> 'nameAt', '0'::jsonb),
        'w', case p_kind when 'egg' then 'sklad' when 'tvor' then 'forest' else 'nest' end);
    out := jsonb_build_object('v', 1, 'c', c);
    if octet_length(out::text) > 16384 then return jsonb_build_object('error', 'Obsah musí být objekt { "v": 1, … } do 16 kB.'); end if;
    -- Vzácnost jako nest.js marketClass (giftSpecial, jinak vzácnost tvaru vejce)
    cls := case
        when coalesce((shp ->> 'legend')::boolean, false) or coalesce((spc ->> 'legend')::boolean, false) then 'legend'
        when (shp ->> 'tier' = 'super' and coalesce((shp ->> 'season')::boolean, false)) or coalesce((spc ->> 'season')::boolean, false) then 'season'
        when shp ->> 'tier' = 'super' or coalesce(spc ->> 'tier' = 'super', false) then 'super'
        else shp ->> 'tier' end;
    return jsonb_build_object('kind', p_kind, 'cls', cls, 'sp', sp, 'payload', out);
end;
$$;

-- Karta pro burzu z Hnízda v účtu: { creature, card, kind 'karta', payload { v, k: { sp, s, c, o } } } nebo { error }.
-- Karta tvora: tvor žije, není na burze, styl má (a není na burze ani prodaný, dokud ho tvor nezíská znovu), a zbude mu aspoň jedna
-- karta. Karta ze Sbírky karet: je ve sbírce a ještě nebyla prodaná ani není na burze.
create or replace function public.nest_market_card(p_uid uuid, p_card jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare h jsonb; e jsonb; acc jsonb; cid text; st text; avail integer; mine boolean; k jsonb;
begin
    if p_card is null or jsonb_typeof(p_card) <> 'object' then return jsonb_build_object('error', 'Tahle karta tu není.'); end if;
    select b.data -> 'hnizdo' into h from public.bonus_progress b where b.user_id = p_uid;
    h := public.nest_market_obj(h);
    if p_card ? 'sb' then
        cid := p_card ->> 'sb';
        if cid is null or cid !~ '^((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)$' then
            return jsonb_build_object('error', 'Tahle karta tu není.');
        end if;
        e := public.nest_market_obj(h -> 'sb' -> cid);
        if coalesce(e ->> 'sp', '') !~ '^[a-z0-9-]{1,40}$' or coalesce(e ->> 's', '') !~ '^[a-z0-9-]{1,40}$' then
            return jsonb_build_object('error', 'Tahle karta už ve sbírce není. Zkus to za chvíli.');
        end if;
        if exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.kind = 'karta' and m.card ->> 'sb' = cid
            and (m.status = 'sold' or public.nest_market_live(m))) then
            return jsonb_build_object('error', 'Tahle karta už je na burze nebo prodaná.');
        end if;
        -- Karta ve výměně s kamarádem (blok 59, nest_card_busy) na burzu nejde; vnořené if, ať funkce běží i bez bloku 59
        if to_regprocedure('public.nest_card_busy(uuid,text)') is not null then
            if public.nest_card_busy(p_uid, 'sb:' || cid) is not null then return jsonb_build_object('error', public.nest_card_busy(p_uid, 'sb:' || cid)); end if;
        end if;
        k := jsonb_build_object('sp', e ->> 'sp', 's', e ->> 's')
            || case when jsonb_typeof(e -> 'c') = 'string' and e ->> 'c' <> 'puvodni' then jsonb_build_object('c', e -> 'c') else '{}'::jsonb end
            || case when jsonb_typeof(e -> 'o') = 'object' then jsonb_build_object('o', e -> 'o') else '{}'::jsonb end;
        return jsonb_build_object('creature', 'sbirka', 'card', jsonb_build_object('sb', cid), 'kind', 'karta', 'payload', jsonb_build_object('v', 1, 'k', k));
    end if;
    cid := p_card ->> 'c';
    st := p_card ->> 's';
    if cid is null or cid !~ '^[a-z0-9-]{1,40}$' or cid = 'sbirka' or st is null or st !~ '^[a-z0-9-]{1,40}$' then
        return jsonb_build_object('error', 'Tahle karta tu není.');
    end if;
    acc := h -> 'c' -> cid;
    if acc is null or jsonb_typeof(acc) <> 'object' or coalesce(acc ->> 'w', 'memory') = 'memory' or coalesce(acc ->> 'hatched', '') = ''
        or coalesce(acc ->> 'sp', '') !~ '^[a-z0-9-]{1,40}$' then
        return jsonb_build_object('error', 'Tenhle tvor tu už není.');
    end if;
    if exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = cid and m.kind <> 'karta' and public.nest_market_live(m)) then
        return jsonb_build_object('error', 'Tenhle tvor je na burze.');
    end if;
    -- Styly, které tvor opravdu má: v kr.s a ne na burze; prodaný styl jen pokud ho tvor získal znovu po dni prodeje
    select count(*), coalesce(bool_or(x.key = st), false) into avail, mine
    from jsonb_each(public.nest_market_obj(acc -> 'kr' -> 's')) x
    where not exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.kind = 'karta' and m.creature_id = cid and m.card ->> 's' = x.key
        and (public.nest_market_live(m) or (m.status = 'sold'
            and (jsonb_typeof(x.value) <> 'string' or x.value #>> '{}' <= to_char(m.done_at at time zone 'Europe/Prague', 'YYYY-MM-DD')))));
    if not mine then return jsonb_build_object('error', 'Tahle karta už u tvora není.'); end if;
    if avail < 2 then return jsonb_build_object('error', 'Tvor si musí nechat aspoň jednu kartu. Poslední kartu prodat nejde.'); end if;
    if to_regprocedure('public.nest_card_busy(uuid,text)') is not null then
        if public.nest_card_busy(p_uid, 'kr:' || cid || ':' || st) is not null then return jsonb_build_object('error', public.nest_card_busy(p_uid, 'kr:' || cid || ':' || st)); end if;
    end if;
    k := jsonb_build_object('sp', acc ->> 'sp', 's', st)
        -- Barva jen dospělého (blok 70, nest_grown_col): předem zvolená barva mladšího tvora se na kartě ukáže až v dospělosti
        || case when coalesce(public.nest_grown_col(acc), 'puvodni') <> 'puvodni' then jsonb_build_object('c', public.nest_grown_col(acc)) else '{}'::jsonb end
        || case when jsonb_typeof(acc -> 'kr' -> 'o') = 'object' then jsonb_build_object('o', acc -> 'kr' -> 'o') else '{}'::jsonb end;
    return jsonb_build_object('creature', cid, 'card', jsonb_build_object('c', cid, 's', st), 'kind', 'karta', 'payload', jsonb_build_object('v', 1, 'k', k));
end;
$$;

-- Blok 59 rozšířený o výměnu čehokoliv: karta v otevřené nabídce (nebo vyměněná) nejde do výměny karet ani do další nabídky
create or replace function public.nest_card_item(p_uid uuid, p_ref text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare hn jsonb; saved timestamptz; e jsonb; cr jsonb; k text; cid text; st text; out jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if not public.nest_card_ref_ok(p_ref) then return jsonb_build_object('error', 'Neplatná karta.'); end if;
    -- Blok 69: karta v otevřené výměně čehokoliv (nebo vyměněná) nejde do další výměny
    if public.nest_swap_card_busy(p_uid, p_ref) is not null then return jsonb_build_object('error', public.nest_swap_card_busy(p_uid, p_ref)); end if;
    select b.data -> 'hnizdo', b.updated_at into hn, saved from public.bonus_progress b where b.user_id = p_uid;
    if hn is null or jsonb_typeof(hn) <> 'object' then return jsonb_build_object('error', 'Karta ještě není uložená v účtu. Zkus to za chvíli.'); end if;
    if p_ref like 'sb:%' then
        k := substr(p_ref, 4);
        e := case when jsonb_typeof(hn -> 'sb') = 'object' then hn -> 'sb' -> k end;
        if e is null or jsonb_typeof(e) <> 'object' or coalesce(e ->> 'sp', '') !~ '^[a-z0-9-]{1,30}$' or coalesce(e ->> 's', '') !~ '^[a-z0-9-]{2,24}$' then
            return jsonb_build_object('error', 'Karta ještě není uložená v účtu. Zkus to za chvíli.');
        end if;
        -- V úschově nebo vyměněná podle Hnízda v účtu (kx bez návratu b), nebo už jednou vyměněná na serveru
        if jsonb_typeof(hn -> 'kx') = 'object' and exists (select 1 from jsonb_each(hn -> 'kx') x where jsonb_typeof(x.value) = 'object' and x.value ->> 'r' = k and x.value -> 'b' is null)
            or exists (select 1 from public.nest_card_trades t where t.status = 'accepted' and ((t.from_id = p_uid and t.card = p_ref) or (t.to_id = p_uid and t.back_card = p_ref))) then
            return jsonb_build_object('error', 'Tahle karta už je vyměněná nebo v nabídce.');
        end if;
        -- Na burze nebo prodaná (blok 58: otevřená či prodaná nabídka na serveru, nebo úschova sbb v Hnízdě v účtu bez návratu z)
        if exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.kind = 'karta' and m.card ->> 'sb' = k
                and (m.status = 'sold' or public.nest_market_live(m)))
            or (jsonb_typeof(hn -> 'sbb' -> k) = 'object' and hn -> 'sbb' -> k -> 'z' is null) then
            return jsonb_build_object('error', 'Tahle karta je na burze. Vyměnit ji jde až po stažení z burzy.');
        end if;
        if e ->> 'z' = '1' and coalesce(e ->> 'd', '') ~ '^\d{4}-\d{2}-\d{2}$' and (e ->> 'd')::date > d - 30 then
            return jsonb_build_object('error', 'Kartu z výměny jde vyměnit až po 30 dnech.');
        end if;
        out := jsonb_build_object('v', 1, 'sp', e -> 'sp', 's', e -> 's');
        if coalesce(e ->> 'c', '') ~ '^[a-z0-9-]{1,30}$' then out := out || jsonb_build_object('c', e -> 'c'); end if;
        if jsonb_typeof(e -> 'o') = 'object' then out := out || jsonb_build_object('o', e -> 'o'); end if;
    else
        cid := split_part(p_ref, ':', 2);
        st := split_part(p_ref, ':', 3);
        cr := case when jsonb_typeof(hn -> 'c') = 'object' then hn -> 'c' -> cid end;
        if cr is null or jsonb_typeof(cr) <> 'object' or coalesce(cr ->> 'hatched', '') = '' or coalesce(cr ->> 'sp', '') !~ '^[a-z0-9-]{1,30}$'
            or cr ->> 'w' = 'memory' or jsonb_typeof(cr -> 'kr' -> 's') <> 'object' or not (cr -> 'kr' -> 's') ? st then
            return jsonb_build_object('error', 'Karta ještě není uložená v účtu. Zkus to za chvíli.');
        end if;
        -- Tvor na burze, nebo tahle karta na burze či prodaná dřív, než se Hnízdo znovu uložilo (blok 58)
        if exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = cid
                and ((m.kind <> 'karta' and public.nest_market_live(m))
                    or (m.kind = 'karta' and m.card ->> 's' = st and (public.nest_market_live(m) or (m.status = 'sold'
                        and coalesce(cr -> 'kr' -> 's' ->> st, '') <= to_char(m.done_at at time zone 'Europe/Prague', 'YYYY-MM-DD')))))) then
            return jsonb_build_object('error', 'Tahle karta je na burze. Vyměnit ji jde až po stažení z burzy.');
        end if;
        if (select count(*) from jsonb_object_keys(cr -> 'kr' -> 's')) < 2 then
            return jsonb_build_object('error', 'Poslední kartu tvora vyměnit nejde. Tvor si musí nechat aspoň jednu.');
        end if;
        out := jsonb_build_object('v', 1, 'sp', cr -> 'sp', 's', to_jsonb(st));
        -- Barva jen dospělého (blok 70, nest_grown_col): předem zvolená barva mladšího tvora se na kartě ukáže až v dospělosti
        if coalesce(public.nest_grown_col(cr), 'puvodni') <> 'puvodni' and public.nest_grown_col(cr) ~ '^[a-z0-9-]{1,30}$' then out := out || jsonb_build_object('c', public.nest_grown_col(cr)); end if;
        if jsonb_typeof(cr -> 'kr' -> 'o') = 'object' then out := out || jsonb_build_object('o', cr -> 'kr' -> 'o'); end if;
    end if;
    if exists (select 1 from public.nest_card_trades t where t.from_id = p_uid and t.card = p_ref and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        return jsonb_build_object('error', 'Tahle karta už je v nabídce.');
    end if;
    -- Odešla dřív, než se Hnízdo znovu uložilo do účtu (kopie v účtu je starší než nabídka či výměna)
    if exists (select 1 from public.nest_card_trades t where t.from_id = p_uid and t.card = p_ref and t.status in ('offered', 'accepted') and t.created_at > saved)
        or exists (select 1 from public.nest_card_trades t where t.to_id = p_uid and t.back_card = p_ref and t.status = 'accepted' and t.done_at > saved) then
        return jsonb_build_object('error', 'Karta ještě není uložená v účtu. Zkus to za chvíli.');
    end if;
    if octet_length(out::text) > 2048 then return jsonb_build_object('error', 'Neplatná karta.'); end if;
    return jsonb_build_object('payload', out);
end;
$$;

-- ===== 70: Barva dospělého u vejce a mladého tvora a vzhled dárku od Mudrlanta (docs/sovicka/34b-mudrlant.md, docs/sovicka/34c-rozbaleni-darku.md) — ZAČÁTEK BLOKU =====
-- Správce může vejci (se známým druhem) a mladému tvorovi v dárku i v nabídce na Burze vybrat barvu, kterou tvor dostane v dospělosti
-- (nest_admin_item výš: col i u egg a mlady, jen barva druhu). Barva leží v col už od vejce, ukáže se ale až v dospělosti: karta tvora
-- z Hnízda v účtu (nest_market_card, nest_card_item) nese barvu jen u dospělého tvora (nest_grown_col).

-- Barva dospělého tvora z Hnízda v účtu, jinak null: vylíhnutý tvor s růstem (gn + dny v grown a boost) aspoň na práh dospělosti druhu
-- (nest_admin_catalog, neznámý druh 70) jako nest.js isAdult
create or replace function public.nest_grown_col(acc jsonb) returns text
language sql stable set search_path = public as $$
    select case when jsonb_typeof(acc) = 'object' and jsonb_typeof(acc -> 'col') = 'string' and coalesce(acc ->> 'hatched', '') <> ''
        and coalesce(case when jsonb_typeof(acc -> 'gn') = 'number' then (acc ->> 'gn')::numeric end, 0)
            + case when jsonb_typeof(acc -> 'grown') = 'array' then jsonb_array_length(acc -> 'grown') else 0 end
            + case when jsonb_typeof(acc -> 'boost') = 'array' then jsonb_array_length(acc -> 'boost') else 0 end
            >= coalesce((public.nest_admin_catalog() -> 'species' -> (acc ->> 'sp') ->> 'adult')::integer, 70)
        then acc ->> 'col' end
$$;
revoke all on function public.nest_grown_col(jsonb) from public, anon, authenticated;

-- Vzhled dárku (oddíl 34c, docs/sovicka/34c-rozbaleni-darku.md): obal, ve kterém dárek od Mudrlanta přijde (správce ho vybere v okně
-- Od Mudrlanta › Dárek, výchozí podle dne). Obal leží u dárku (nest_admin_grants.wrap) a schránka ho vrací (nest_admin_grant_json),
-- příjemce dárek rozbalí v tom obalu. Stejný seznam má aplikace (nest-obaly.js WRAPS), neznámý obal server odmítne. Dárek od přítele
-- obal nemá (rozbalí se v Obyčejném), nabídka na Burze taky ne.
create or replace function public.nest_admin_wraps() returns text[]
language sql immutable set search_path = public as $$
    select array['mudrlant', 'vanoce', 'novy-rok', 'velikonoce', 'valentyn', 'narozeniny', 'leto', 'slavnostni']::text[]
$$;
revoke all on function public.nest_admin_wraps() from public, anon, authenticated;

alter table public.nest_admin_grants add column if not exists wrap text not null default 'mudrlant';
alter table public.nest_admin_grants drop constraint if exists nest_admin_grants_wrap;
alter table public.nest_admin_grants add constraint nest_admin_grants_wrap check (wrap ~ '^[a-z-]{1,24}$');

-- Dárek od Mudrlanta ve schránce (přepisuje blok 60): navíc wrap
create or replace function public.nest_admin_grant_json(a public.nest_admin_grants) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', a.id, 'key', a.creature_id, 'creature', a.creature_id, 'kind', a.kind, 'status', a.status,
        'created_at', a.created_at, 'done_at', a.done_at, 'payload', a.payload,
        'from', 'Mudrlant', 'from_id', null, 'from_avatar', '🦉', 'from_color', null,
        'to', (select p.display_name from public.profiles p where p.id = a.to_id), 'to_id', a.to_id,
        'system', true, 'note', a.note, 'young', a.kind = 'mlady', 'wrap', a.wrap)
$$;
revoke all on function public.nest_admin_grant_json(public.nest_admin_grants) from public, anon, authenticated;

-- Dárek od Mudrlanta v obalu: obsah, limity a zápis jako dev_nest_grant se čtyřmi parametry (blok 64; starší aplikace volá ten
-- a dárek přijde v Obyčejném obalu), pak obal
create or replace function public.dev_nest_grant(p_to uuid, p_kind text, p_payload jsonb, p_note text, p_wrap text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := coalesce(nullif(p_wrap, ''), 'mudrlant'); g jsonb; a public.nest_admin_grants;
begin
    perform public.nest_admin_check();
    if not (w = any(public.nest_admin_wraps())) then raise exception 'Neznámý vzhled dárku (%).', left(w, 24) using errcode = '22023'; end if;
    g := public.dev_nest_grant(p_to, p_kind, p_payload, p_note);
    update public.nest_admin_grants set wrap = w where id = (g ->> 'id')::uuid returning * into a;
    return public.nest_admin_grant_json(a);
end;
$$;
revoke all on function public.dev_nest_grant(uuid, text, jsonb, text, text) from public, anon;
grant execute on function public.dev_nest_grant(uuid, text, jsonb, text, text) to authenticated;
-- ===== 70: Barva dospělého u vejce a mladého tvora a vzhled dárku od Mudrlanta — KONEC BLOKU =====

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
-- 70: barva dospělého u vejce a mladého tvora od Mudrlanta (nest_admin_item: col i u egg a mlady, vejce jen se známým druhem);
--     karta tvora nese barvu jen u dospělého (nest_grown_col v nest_market_card a nest_card_item); vzhled dárku od Mudrlanta
--     (nest_admin_grants.wrap, nest_admin_wraps, dev_nest_grant s p_wrap; schránka vrací wrap v nest_admin_grant_json).
--     Burza › Nabídky podle druhu a vzácnosti karty (nest_market_find: p_find.t = druhy nabídky A ZÁROVEŇ s hledáním, p_find.ks = styly
--     karet vybrané vzácnosti; výsledek má "t": true).
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 70 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
