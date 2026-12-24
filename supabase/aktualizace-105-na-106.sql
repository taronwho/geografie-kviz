-- Aktualizace databáze ze schématu 105 na 106 (24. 12. 2026): dárek od Mudrlanta s vlastní scénou rozbalení až pro aplikaci, která ji umí,
-- a úprava odeslaného dárku (docs/sovicka/34b-mudrlant.md, docs/sovicka/101-vanocni-darek.md). Celý supabase/schema.sql je přes 1 MB a SQL
-- Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny oproti schématu 105:
-- - nest_gift_inbox(p_app): schránka pro aplikaci, která řekne, jaké scény umí, nest_gift_inbox() bez čísla volá starší aplikace a místo
--   vánočního dárku dostane zástupce (nest_gift_waits, nest_gift_wait_id, nest_gift_wait_json, nest_gift_wrap_app), nejvýš tři dny,
-- - nest_gift_claim a nest_gift_decline: zástupce přijmout ani odmítnout nejde, věta řekne, co udělat (nest_gift_wait_check),
-- - nest_admin_grants: sloupce edits, edited_at a edited_by, dev_nest_grant_edit: správce upraví nepřijatý dárek (obsah, poznámka, obal, čas),
-- - nest_admin_when: kontrola dne a času doručení ve vlastní funkci (dev_nest_grant s p_when se chová stejně), verze schématu 106.
-- Uložená data se nemění a nic se nemaže. Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 106.

-- Den a čas doručení (blok 104)
create or replace function public.nest_admin_when(p_when text) returns timestamptz
language plpgsql stable set search_path = public as $$
declare w text := btrim(coalesce(p_when, '')); l timestamp; t timestamptz;
begin
    if w = '' then return null; end if;
    begin
        if w ~ '^\d{4}-\d{2}-\d{2}[T ]([01]\d|2[0-3]):[0-5]\d$' then l := w::timestamp; end if;
    exception when others then
        l := null;
    end;
    if l is null then raise exception 'Vyber platný den a čas, kdy má dárek přijít.' using errcode = '22023'; end if;
    t := l at time zone 'Europe/Prague';
    if (t at time zone 'Europe/Prague') <> l then
        raise exception 'V tu hodinu se přechází na letní čas a hodiny ji přeskočí. Vyber jiný čas.' using errcode = '22023';
    end if;
    if t <= now() then raise exception 'Vybraný den a čas už byl. Vyber pozdější, nebo dárek pošli hned.' using errcode = '22023'; end if;
    if l::date > ((now() at time zone 'Europe/Prague')::date + interval '1 year')::date then
        raise exception 'Dárek jde naplánovat nejvýš rok dopředu.' using errcode = '22023';
    end if;
    return t;
end;
$$;
revoke all on function public.nest_admin_when(text) from public, anon, authenticated;
create or replace function public.dev_nest_grant(p_to uuid, p_kind text, p_payload jsonb, p_note text, p_wrap text, p_when text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t timestamptz; d date := (now() at time zone 'Europe/Prague')::date; g jsonb; a public.nest_admin_grants;
begin
    perform public.nest_admin_check();
    t := public.nest_admin_when(p_when);
    g := public.dev_nest_grant(p_to, p_kind, p_payload, p_note, p_wrap);
    if t is not null then
        update public.nest_admin_grants x set deliver_at = t, payload = public.nest_admin_days_on(x.payload, (t at time zone 'Europe/Prague')::date - d) where x.id = (g ->> 'id')::uuid;
    end if;
    select * into a from public.nest_admin_grants x where x.id = (g ->> 'id')::uuid;
    return public.nest_admin_grant_json(a) || public.nest_admin_grant_plan(a);
end;
$$;

-- Přijmout a odmítnout dárek (bloky 105 a 104): navíc zástupce dárku
create or replace function public.nest_gift_claim(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; a public.nest_admin_grants; u jsonb; over jsonb := '{}'::jsonb; b jsonb; rid uuid; z public.nest_admin_grants;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.nest_gifts n where n.id = p_id for update;
    if not found then
        select * into a from public.nest_admin_grants x where x.id = p_id for update;
        if not found then perform public.nest_gift_wait_check(uid, p_id); end if;
        if a.id is null or a.to_id <> uid or not public.nest_admin_grant_here(a) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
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

create or replace function public.nest_gift_decline(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; a public.nest_admin_grants;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into g from public.nest_gifts n where n.id = p_id for update;
    if not found then
        select * into a from public.nest_admin_grants x where x.id = p_id for update;
        if not found then perform public.nest_gift_wait_check(uid, p_id); end if;
        if a.id is null or a.to_id <> uid or not public.nest_admin_grant_here(a) then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
        if a.status = 'declined' then return public.nest_admin_grant_json(a); end if;
        if a.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
        update public.nest_admin_grants set status = 'declined', done_at = now() where id = a.id returning * into a;
        return public.nest_admin_grant_json(a);
    end if;
    if g.to_id <> uid then raise exception 'Dárek neexistuje.' using errcode = 'P0001'; end if;
    if g.status = 'declined' then return public.nest_gift_json(g); end if;
    if g.status <> 'sent' then raise exception 'Dárek už je vyřízený.' using errcode = 'P0001'; end if;
    update public.nest_gifts set status = 'declined', done_at = now() where id = g.id returning * into g;
    return public.nest_gift_json(g);
end;
$$;

-- ===== 106: Dárek se scénou až pro novou aplikaci a úprava odeslaného dárku (docs/sovicka/34b-mudrlant.md, 101-vanocni-darek.md) — ZAČÁTEK BLOKU =====
-- Přání správce (24. 12. 2026):
-- 1. „Nebylo by možné aby balíček prošel s novou animací až potom co se hráčovi načte nová verze aplikace“: dárek v obalu, který má vlastní
--    scénu rozbalení (Vánoční), dostane jen aplikace, která tu scénu umí. Aplikace posílá číslo svých scén (nest_gift_inbox s p_app, 1 =
--    vánoční scéna). Starší aplikace volá schránku bez čísla a místo dárku uvidí zástupce: stejný obal, žádný obsah a poznámku, že se
--    aplikace načte znovu. Zástupce má jiné id než dárek, takže ho starší aplikace neoznačí za viděný a nová dárek ohlásí jako čerstvý.
--    Přijmout ani odmítnout zástupce nejde (věta, co udělat), dárek zatím čeká netknutý. Po třech dnech od doručení se dárek ukáže i starší
--    aplikaci, ať na něj hráč, kterému se nová verze nenačte, nečeká věčně.
-- 2. „Prosím ať jdou odeslané balíčky kromě zrušení také upravit, včetně popisku od mudrlanta“: dev_nest_grant_edit změní nepřijatý dárek
--    na místě (stejné id): obsah, poznámku, obal a u naplánovaného i den a čas. Komu dárek jde, se nemění.
-- Uložené dárky blok nemění, jde spustit opakovaně.
alter table public.nest_admin_grants add column if not exists edits integer not null default 0;
alter table public.nest_admin_grants add column if not exists edited_at timestamptz;
alter table public.nest_admin_grants add column if not exists edited_by uuid references public.profiles (id) on delete set null;

-- Od kterého čísla scén umí aplikace rozbalit dárek v tomhle obalu (GIFT_APP v social.js); 0 = každá
create or replace function public.nest_gift_wrap_app(w text) returns integer
language sql immutable as $$ select case w when 'vanoce' then 1 else 0 end $$;

-- Čeká dárek na novější aplikaci, než která se ptá? Jen první tři dny od doručení
create or replace function public.nest_gift_waits(a public.nest_admin_grants, p_app integer) returns boolean
language sql stable set search_path = public as $$
    select a.status = 'sent' and coalesce(p_app, 0) < public.nest_gift_wrap_app(a.wrap) and coalesce(a.deliver_at, a.created_at) > now() - interval '3 days'
$$;

-- Zástupce dárku pro starší aplikaci: vlastní id odvozené z dárku, obal dárku, místo obsahu jedno peříčko (přijmout nejde) a poznámka, co dělat
create or replace function public.nest_gift_wait_id(p_id uuid) returns uuid
language sql immutable as $$ select md5('mudrlant:ceka:' || p_id::text)::uuid $$;
create or replace function public.nest_gift_wait_json(a public.nest_admin_grants) returns jsonb
language sql stable set search_path = public as $$
    select (public.nest_admin_grant_json(a) - 'rest') || jsonb_build_object('id', x.id, 'key', x.k, 'creature', x.k, 'kind', 'balicek', 'young', false,
        'payload', '{"v": 1, "b": {"f": 1}}'::jsonb,
        'note', 'Překvapení ještě balím. Zavři okno a chvilku počkej, aplikace se sama načte znovu a dárek tu bude.')
    from (select public.nest_gift_wait_id(a.id) as id, 'mudrlant-' || left(replace(public.nest_gift_wait_id(a.id)::text, '-', ''), 12) as k) x
$$;

-- Přijmout či odmítnout zástupce nejde (volá nest_gift_claim a nest_gift_decline, když dárek s tím id není)
create or replace function public.nest_gift_wait_check(uid uuid, p_id uuid) returns void
language plpgsql stable set search_path = public as $$
begin
    if exists (select 1 from public.nest_admin_grants x where x.to_id = uid and x.status = 'sent' and public.nest_gift_wait_id(x.id) = p_id) then
        raise exception 'Dárek se otevře až v nové verzi aplikace. Zavři okno a chvilku počkej, aplikace se sama načte znovu. Když ne, zavři ji a znovu otevři.' using errcode = 'P0001';
    end if;
end;
$$;

-- Schránka dárků (nahrazuje blok 105): p_app = číslo scén, které aplikace umí. Bez čísla volá starší aplikace
create or replace function public.nest_gift_inbox(p_app integer) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.created_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'sent' and n.created_at > now() - interval '30 days' and not public.is_blocked(uid, n.from_id)
            union all select case when public.nest_gift_waits(a, p_app) then public.nest_gift_wait_json(a) else public.nest_admin_grant_json(a) || public.nest_admin_grant_room(a) end,
                coalesce(a.deliver_at, a.created_at), a.id from public.nest_admin_grants a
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
create or replace function public.nest_gift_inbox() returns jsonb
language sql stable security definer set search_path = public as $$ select public.nest_gift_inbox(0) $$;

-- Údaje dárku jen pro správce (přepisuje blok 104): navíc kolikrát a kdy byl upravený (edits je i verze, kterou správce upravuje)
create or replace function public.nest_admin_grant_plan(a public.nest_admin_grants) returns jsonb
language sql stable set search_path = public as $$
    select jsonb_build_object('planned', a.status = 'sent' and coalesce(a.deliver_at > now(), false),
        'when', to_char(a.deliver_at at time zone 'Europe/Prague', 'YYYY-MM-DD"T"HH24:MI'), 'edits', a.edits, 'edited_at', a.edited_at)
$$;

-- Upravit nepřijatý dárek od Mudrlanta (jen dev_admins). p_edits = verze, kterou správce upravuje (jiná = někdo dárek mezitím změnil). Obsah,
-- poznámka a obal se vždy zapíšou celé a ověří jako u nového dárku. p_when: null = čas zůstane, '' = naplánovaný dárek přijde hned, jinak
-- nový den a čas; už doručenému čas změnit nejde. Dny v obsahu naplánovaného dárku se srovnají na den doručení. Denní limit úprava nečerpá.
-- Vrací dárek jako přehled správce
create or replace function public.dev_nest_grant_edit(p_id uuid, p_edits integer, p_kind text, p_payload jsonb, p_note text, p_wrap text, p_when text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); a public.nest_admin_grants; n text := btrim(coalesce(p_note, '')); w text := coalesce(nullif(p_wrap, ''), 'mudrlant');
    d date := (now() at time zone 'Europe/Prague')::date; was text; t timestamptz; p jsonb := p_payload; item jsonb;
begin
    if char_length(n) > 200 or n ~ '[[:cntrl:]]' then raise exception 'Poznámka má nejvýš 200 znaků na jednom řádku.' using errcode = '22023'; end if;
    if not (w = any(public.nest_admin_wraps())) then raise exception 'Neznámý vzhled dárku (%).', left(w, 24) using errcode = '22023'; end if;
    select * into a from public.nest_admin_grants x where x.id = p_id for update;
    if not found then raise exception 'Dárek od Mudrlanta neexistuje.' using errcode = 'P0001'; end if;
    if a.status <> 'sent' then
        raise exception 'Dárek už je %, upravit nejde.', case a.status when 'claimed' then 'přijatý' when 'declined' then 'odmítnutý' else 'zrušený' end using errcode = 'P0001';
    end if;
    if p_edits is distinct from a.edits then raise exception 'Dárek se mezitím změnil. Načti přehled znovu.' using errcode = 'P0001'; end if;
    was := to_char(a.deliver_at at time zone 'Europe/Prague', 'YYYY-MM-DD"T"HH24:MI');
    t := a.deliver_at;
    if p_when is not null and replace(btrim(p_when), ' ', 'T') is distinct from coalesce(was, '') then
        if a.deliver_at > now() then t := coalesce(public.nest_admin_when(p_when), now());
        elsif btrim(p_when) <> '' then raise exception 'Dárek už přišel, čas doručení změnit nejde.' using errcode = 'P0001'; end if;
    end if;
    -- Obsah naplánovaného dárku nese den doručení: před kontrolou se vrátí na dnešek, po ní se posune na (nový) den doručení
    if a.deliver_at > now() and left(was, 10)::date > d then p := replace(p::text, '"' || left(was, 10) || '"', '"' || to_char(d, 'YYYY-MM-DD') || '"')::jsonb; end if;
    item := case when p_kind = 'balicek' then public.nest_admin_box(p) else public.nest_admin_item(p_kind, p) end;
    if item ? 'error' then raise exception '%', item ->> 'error' using errcode = '22023'; end if;
    update public.nest_admin_grants x set kind = item ->> 'kind', payload = public.nest_admin_days_on(item -> 'payload', case when t > now() then (t at time zone 'Europe/Prague')::date - d else 0 end),
        note = n, wrap = w, deliver_at = t, edits = a.edits + 1, edited_at = now(), edited_by = uid
    where x.id = a.id returning * into a;
    return public.nest_admin_grant_json(a) || public.nest_admin_grant_plan(a);
end;
$$;

revoke all on function public.nest_gift_wrap_app(text), public.nest_gift_waits(public.nest_admin_grants, integer), public.nest_gift_wait_id(uuid),
    public.nest_gift_wait_json(public.nest_admin_grants), public.nest_gift_wait_check(uuid, uuid), public.nest_admin_grant_plan(public.nest_admin_grants) from public, anon, authenticated;
revoke all on function public.nest_gift_inbox(integer), public.nest_gift_inbox(), public.dev_nest_grant_edit(uuid, integer, text, jsonb, text, text, text) from public, anon;
grant execute on function public.nest_gift_inbox(integer), public.nest_gift_inbox(), public.dev_nest_grant_edit(uuid, integer, text, jsonb, text, text, text) to authenticated;
-- ===== 106: Dárek se scénou až pro novou aplikaci a úprava odeslaného dárku — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 106 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
