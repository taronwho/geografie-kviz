-- Aktualizace databáze ze schématu 119 na 120 (póza karty v dospělosti u vejce a mladého tvora od Mudrlanta, docs/sovicka/143-poza-karty-v-dospelosti.md)
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 119: kontrola obsahu dárku (nest_admin_item zná vlastnost dp) a verze schématu (120).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 120.

create or replace function public.nest_admin_item(p_kind text, p_payload jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
    cat jsonb := public.nest_admin_catalog();
    d date := (now() at time zone 'Europe/Prague')::date;
    c jsonb; k jsonb; eg jsonb; shp jsonb; spc jsonb; kr jsonb; ke jsonb; re jsonb; out jsonb;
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
        'ps', 'fv', 'ln', 'sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'lt', 'zn', 'no', 'card', 'kr', 'ke', 'mw', 'mwd', 'bal', 'dr', 'od', 'gk', 'kd', 'tz', 'mk', 'dk', 'dp', 're']);
    if bad is not null then return jsonb_build_object('error', format('Tvor nezná vlastnost: %s.', bad)); end if;
    select string_agg(e.key, ', ' order by e.key) into bad from jsonb_each(c) e where
        (e.key in ('eg', 'done', 'sick', 'cured', 'tr', 'fv', 'ln', 'sk', 'sb', 'pk', 'kp', 'lt', 'kr', 'ke', 'dp', 're') and jsonb_typeof(e.value) <> 'object')
        or (e.key in ('grown', 'boost', 'ob') and jsonb_typeof(e.value) <> 'array')
        or (e.key in ('sp', 'got', 'hatched', 'name', 'adult', 'col', 'card', 'zn', 'no', 'skd', 'mwd', 'dk') and jsonb_typeof(e.value) <> 'string')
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
    -- alt = druhý tvor z téhož vejce (Vejce věků, schéma 115): jen vylíhnutý, vejce si ho volí až před líhnutím
    if shp ? 'sp' and sp <> shp ->> 'sp' and (p_kind = 'egg' or sp <> coalesce(shp ->> 'alt', '')) then
        return jsonb_build_object('error', format('Z vejce %s se líhne jen %s.', shape, shp ->> 'sp'));
    end if;
    if p_kind <> 'egg' and sp = '' then return jsonb_build_object('error', 'Vylíhnutý tvor potřebuje druh (sp).'); end if;
    -- Schéma 104: skutečné vejce druhu (re) jen u běžného a vzácného vejce bez vlastního druhu ve tvaru
    re := c -> 're';
    if re is not null then
        if shp ? 'sp' or shp ->> 'tier' = 'super' then return jsonb_build_object('error', format('Vejce %s nemá skutečnou podobu (re).', shape)); end if;
        if exists (select 1 from jsonb_each(re) e where case e.key when 's' then not coalesce((cat -> 'real') @> e.value, false) or jsonb_typeof(e.value) <> 'string'
                when 't' then jsonb_typeof(e.value) <> 'string' when 'k' then jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}') !~ '^[0-9]{1,3}$'
                when 'u' then e.value <> '1'::jsonb when 'f' then e.value <> '1'::jsonb
                when 'n' then not (e.value in ('0'::jsonb, '1'::jsonb)) when 'p' then not (e.value in ('0'::jsonb, '1'::jsonb))
                when 'v' then not (e.value in ('0'::jsonb, '1'::jsonb)) else true end)
            or not (re ?& array['s', 't']) or re -> 't' is distinct from cat -> 'species' -> (re ->> 's') -> 'tier' then
            return jsonb_build_object('error', 'Skutečné vejce (re): s = druh se skutečným vejcem, t = jeho vzácnost, n, p, v = 0 nebo 1, k = 0 až 999, u, f jen 1.');
        end if;
        if p_kind = 'egg' and sp <> '' and sp <> re ->> 's' then return jsonb_build_object('error', format('Skutečné vejce druhu %s nemůže mít druh %s.', re ->> 's', sp)); end if;
        re := jsonb_build_object('n', 0, 'k', 0, 'p', 0, 'v', 0) || re;
        c := jsonb_set(c, '{re}', re);
    end if;
    spc := cat -> 'species' -> case when p_kind = 'egg' and sp = '' and re -> 'f' = '1'::jsonb then re ->> 's' else sp end;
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
    if c ? 'col' and spc is null then return jsonb_build_object('error', 'Barvu dospělého (col) jde vejci dát jen se známým druhem (sp).'); end if;
    if c ? 'col' and not coalesce((spc -> 'colors') ? (c ->> 'col'), false) then
        return jsonb_build_object('error', format('Barva %s u druhu %s není.', c ->> 'col', coalesce(nullif(sp, ''), re ->> 's')));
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
    -- Blok 72: vejce a mladý tvor smí mít kartu, kterou dostane v dospělosti (dk: styl karty tvora, ne styl vejce); dospělý ne (kartu má)
    if c ? 'dk' and p_kind = 'tvor' then return jsonb_build_object('error', 'Kartu v dospělosti (dk) jde dát jen vejci a mladému tvorovi.'); end if;
    if c ? 'dk' and not public.nest_admin_style(cat, c -> 'dk', false) then
        return jsonb_build_object('error', format('Neznámý styl karty v dospělosti (dk): %s.', c ->> 'dk'));
    end if;
    -- Schéma 120: a pózu té karty (dp: jako póza karty o, prázdný objekt = obyčejná póza); dospělý ji má u karty (kr.o)
    if c ? 'dp' and p_kind = 'tvor' then return jsonb_build_object('error', 'Pózu karty v dospělosti (dp) jde dát jen vejci a mladému tvorovi.'); end if;
    if c ? 'dp' and not public.nest_admin_pose(c -> 'dp') then
        return jsonb_build_object('error', 'Póza karty v dospělosti (dp): e jen "z" nebo "m", a jen "k", "s" nebo "v", f, z a t jen 1.');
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
        else coalesce(re ->> 't', shp ->> 'tier') end;
    return jsonb_build_object('kind', p_kind, 'cls', cls, 'sp', sp, 'payload', out);
end;
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 120 $$;
