-- Aktualizace databáze ze schématu 71 na 72 (karta v dospělosti u vejce a mladého tvora od Mudrlanta).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 71 (vyjmuto ze schema.sql): kontrolu obsahu od správce (nest_admin_item s vlastností dk), blok 72 a verzi schématu.
-- Spouští se jen na databázi se schématem 71 (nejdřív aktualizace-69-na-70.sql a aktualizace-70-na-71.sql); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 72.

-- Tvor, vejce nebo karta od správce: { kind, cls, sp, payload } nebo { error } (česká věta pro správce). Ověří vše, co určuje, co
-- hráč dostane: tvar a barvu vejce, hotový druh (u super vejce jeho druh), dny (got, hatched, grown, boost: nejpozději dnes), růst
-- (dospělý aspoň práh dospělosti, bez gn se doplní; mladý pod prahem; vejce bez růstu), barvu tvora (col jen barva druhu; u vejce
-- a mladého tvora barva, kterou dostane v dospělosti, blok 70, vejce jen se známým druhem), jméno, styly karet (card, kr, ke; u vejce
-- a mladého tvora i dk = karta, kterou dostane v dospělosti, blok 72) a pózu. Neznámé vlastnosti odmítne; vlastnosti, které podrobně čistí aplikace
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
        'ps', 'fv', 'ln', 'sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'lt', 'zn', 'no', 'card', 'kr', 'ke', 'mw', 'mwd', 'bal', 'dr', 'od', 'gk', 'kd', 'tz', 'mk', 'dk']);
    if bad is not null then return jsonb_build_object('error', format('Tvor nezná vlastnost: %s.', bad)); end if;
    select string_agg(e.key, ', ' order by e.key) into bad from jsonb_each(c) e where
        (e.key in ('eg', 'done', 'sick', 'cured', 'tr', 'fv', 'ln', 'sk', 'sb', 'pk', 'kp', 'lt', 'kr', 'ke') and jsonb_typeof(e.value) <> 'object')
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
    -- Blok 72: vejce a mladý tvor smí mít kartu, kterou dostane v dospělosti (dk: styl karty tvora, ne styl vejce); dospělý ne (kartu má)
    if c ? 'dk' and p_kind = 'tvor' then return jsonb_build_object('error', 'Kartu v dospělosti (dk) jde dát jen vejci a mladému tvorovi.'); end if;
    if c ? 'dk' and not public.nest_admin_style(cat, c -> 'dk', false) then
        return jsonb_build_object('error', format('Neznámý styl karty v dospělosti (dk): %s.', c ->> 'dk'));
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

-- ===== 72: Karta v dospělosti od Mudrlanta (docs/sovicka/53-karta-v-dospelosti.md) — ZAČÁTEK BLOKU =====
-- Správce může vejci a mladému tvorovi v dárku i v nabídce na Burze vybrat kartu, kterou tvor dostane, až dospěje (vlastnost dk = styl
-- karty tvora z katalogu, nest_admin_item výš). Aplikace ji při dospění dá místo losu (nest-karty.js rollCard) a hráč ji předem nevidí,
-- stejně jako barvu dospělého (blok 70). Jiná data ani funkce se nemění. Jde spustit opakovaně.
-- ===== 72: Karta v dospělosti od Mudrlanta — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 72 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
