-- Aktualizace databáze ze schématu 106 na 107 (24. 12. 2026): nic se cestou mezi hráči neztratí (docs/sovicka/104-kontrola-vymen.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny oproti
-- schématu 106:
-- - nest_market_busy: tvor, který už odešel k jinému hráči (převzatý dar, přijatá výměna, prodej), nejde nabídnout podruhé ani po ztracené
--   odpovědi serveru (nest_left_after), tvor pod stejným id, který je jiný (první vejce má každý hráč), se neblokuje (nest_same_creature),
-- - nest_trade_item, nest_gift_send, nest_market_item: zákaz dát dál 30 dní platí jen pro toho tvora, který přišel, ne pro vlastního se
--   stejným id,
-- - schránky nest_gift_inbox, nest_trade_inbox, nest_card_inbox a nest_swap_inbox: co hráč ještě nepřevzal, vrací bez limitu 60 dnů,
-- - tabulka nest_closed a nest_close_account před smazáním profilu: nabídky pro hráče, který si smazal účet, se druhé straně vrátí a hotové
--   výměny dojdou, export_my_data má 'hnizdo_uzavrene', verze schématu 107.
-- - Karetní duel (docs/sovicka/98-duel-proti-lidem.md, 98.28): hry nad limit s týmž soupeřem se do počtu her a výher nepřidají (duel_rate,
--   duel_peaks, duel_weekly_leaderboard), pauza jen za hry s cizím soupeřem (duel_pause), zámek při potvrzení (duel_confirm) a úroveň soupeře podle
--   uloženého balíčku (duel_queue_join).
-- Uložená data se nemění a nic se nemaže. Jde spustit opakovaně. Po spuštění: select schema_version(); musí vrátit 107.

-- ===== 107: Nic se cestou mezi hráči neztratí (docs/sovicka/104-kontrola-vymen.md) — ZAČÁTEK BLOKU =====
-- Navazuje na bloky 55 až 106 (spouštět po nich, jde spustit opakovaně, uložená data nemění). Kontrola výměn mezi hráči z 24. 12. 2026:
-- • Tvor, který už odešel k jinému hráči (převzatý dar, přijatá výměna, výměna čehokoliv, prodej), nejde nabídnout podruhé, ani když se
--   odpověď serveru ztratila a Hnízdo v účtu ho pořád má. Rozhoduje čas: tk u tvora v účtu (ms, created_at řádku, kterým naposledy odešel,
--   vrátil se nebo přišel, nest-presuny.js), u starší aplikace den příchodu a návratu (dr, tz) jako dřív u prodeje.
-- • První vejce má u každého hráče stejné id (e-prvni). Zákazy podle id proto platí jen pro téhož tvora (den vzniku, vejce, druh).
-- • Schránky darů a výměn vrací, co hráč ještě nepřevzal (v Hnízdě v účtu chybí pevný klíč odměny), bez limitu 60 dnů. Starší aplikace
--   staré odměny sčítala (hranice base.u, base.before): řádek starší než tahle hranice se podle klíče poznat nedá, takže se neposílá, ať nic nepřijde dvakrát.
-- • Smazání účtu maže dary a výměny i druhé straně (on delete cascade). Před ním se druhé straně uloží, co z nich ještě nevyřídila
--   (nest_closed): moje otevřená nabídka jako zrušená, nepřijatý dar jako vrácený, hotová výměna beze změny. Z údajů smazaného hráče
--   zůstanou jen věci, které k druhé straně jdou. Nepřevzatý dar od smazaného hráče zmizí s účtem.

-- Seznam z JSON, jinak prázdný
create or replace function public.nest_market_list_of(v jsonb) returns jsonb
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end
$$;

-- Je tvor z Hnízda v účtu (acc) tentýž, kterého nese řádek (p = payload -> 'c')? Stejně jako sameOne v nest-vymeny.js: den vzniku, vejce,
-- a co se z něj vylíhlo. Tvor se mezitím mohl vylíhnout, proto se porovnává jen to, co řádek zná
create or replace function public.nest_same_creature(p jsonb, acc jsonb) returns boolean
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(acc) is distinct from 'object' then true
        else coalesce(p ->> 'got', '') = coalesce(acc ->> 'got', '')
            and coalesce(p ->> 'hatched', '') in ('', coalesce(acc ->> 'hatched', ''))
            and (coalesce(p ->> 'sp', '') = '' or coalesce(acc ->> 'sp', '') in ('', p ->> 'sp'))
            and (coalesce(p ->> 'no', '') = '' or coalesce(acc ->> 'no', '') in ('', p ->> 'no'))
            and case when p -> 're' ->> 's' is not null and acc -> 're' ->> 's' is not null then p -> 're' ->> 's' = acc -> 're' ->> 's'
                else p -> 'eg' ->> 's' is not distinct from acc -> 'eg' ->> 's' and p -> 'eg' ->> 'c' is not distinct from acc -> 'eg' ->> 'c' end end
$$;

-- Odešel tvor řádkem až potom, co ho účet naposledy dostal nebo dostal zpátky? p_start = čas, kdy odešel (created_at nabídky, u přijetí
-- done_at), p_done = kdy byla výměna hotová (jen pro tvora bez tk)
create or replace function public.nest_left_after(acc jsonb, p_start timestamptz, p_done timestamptz) returns boolean
language sql stable set search_path = public as $$
    select case when coalesce(acc ->> 'tk', '') ~ '^\d{10,13}$' then floor(extract(epoch from p_start) * 1000) > (acc ->> 'tk')::numeric
        else greatest(case when coalesce(acc ->> 'dr', '') ~ '^\d{4}-\d{2}-\d{2}$' then acc ->> 'dr' else '' end,
            case when coalesce(acc ->> 'tz', '') ~ '^\d{4}-\d{2}-\d{2}$' then acc ->> 'tz' else '' end)
            < to_char(coalesce(p_done, p_start) at time zone 'Europe/Prague', 'YYYY-MM-DD') end
$$;

-- Hnízdo hráče uložené v účtu
create or replace function public.nest_account_nest(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
    select public.nest_market_obj((select b.data -> 'hnizdo' from public.bonus_progress b where b.user_id = p_uid))
$$;

-- Chybí v Hnízdě (h) klíč odměny p_key za událost z času p_at? Starší než hranice sečtených odměn se poznat nedá, takže ne. Hranice
-- jednorázových odměn je base.u ('' = žádné sečtené nejsou), starší aplikace ji neukládá a sčítala je spolu s denními (base.before)
create or replace function public.nest_key_missing(h jsonb, p_key text, p_at timestamptz) returns boolean
language sql stable set search_path = public as $$
    select not (public.nest_market_obj(h -> 'g') ? p_key)
        and to_char(p_at at time zone 'Europe/Prague', 'YYYY-MM-DD') >= coalesce(h -> 'base' ->> 'u', h -> 'base' ->> 'before', '')
$$;

-- Je tvor v Hnízdě (h) pořád, i když podle řádku odešel?
create or replace function public.nest_still_here(h jsonb, p_creature text, p_payload jsonb, p_start timestamptz, p_done timestamptz) returns boolean
language sql stable set search_path = public as $$
    select coalesce((select jsonb_typeof(x.acc) = 'object' and coalesce(x.acc ->> 'w', 'memory') <> 'memory' and public.nest_same_creature(p_payload -> 'c', x.acc)
        and public.nest_left_after(x.acc, p_start, p_done) from (select public.nest_market_obj(h -> 'c') -> p_creature as acc) x), false)
$$;

-- Co Hnízdo hráče u (h = uložené v účtu) ještě nevyřídilo: dar (přijatý nepřišel, vrácený se nevrátil, darovaný tvor tu pořád je)
create or replace function public.nest_gift_missing(h jsonb, u uuid, n public.nest_gifts) returns boolean
language sql stable set search_path = public as $$
    select case when n.to_id = u then n.status = 'claimed' and public.nest_key_missing(h, 'vym|' || n.id, coalesce(n.done_at, n.created_at))
        when n.status = 'returned' then public.nest_key_missing(h, 'vymz|' || n.id, coalesce(n.done_at, n.created_at))
        else public.nest_still_here(h, n.creature_id, n.payload, n.created_at, n.done_at) end
$$;

-- Výměna tvorů: hotová, ze které tvor nepřišel, nebo zrušená, odmítnutá či propadlá, ze které se nevrátil
create or replace function public.nest_trade_missing(h jsonb, u uuid, n public.nest_trades) returns boolean
language sql stable set search_path = public as $$
    select case when n.status = 'accepted' then public.nest_key_missing(h, 'vymt|' || n.id, coalesce(n.done_at, n.created_at))
        when n.from_id = u and (n.status in ('declined', 'cancelled') or n.created_at <= now() - interval '7 days')
            then public.nest_key_missing(h, 'vymtz|' || n.id, coalesce(n.done_at, n.created_at + interval '7 days'))
        else false end
$$;

-- Výměna karet: totéž
create or replace function public.nest_card_missing(h jsonb, u uuid, n public.nest_card_trades) returns boolean
language sql stable set search_path = public as $$
    select case when n.status = 'accepted' then public.nest_key_missing(h, 'vymk|' || n.id, coalesce(n.done_at, n.created_at))
        when n.from_id = u and (n.status in ('declined', 'cancelled') or n.created_at <= now() - interval '7 days')
            then public.nest_key_missing(h, 'vymkz|' || n.id, coalesce(n.done_at, n.created_at + interval '7 days'))
        else false end
$$;

-- Výměna čehokoliv: moje strana má v Hnízdě záznam vb.<id> (po návratu s dnem z), každá přijatá věc vlastní klíč
create or replace function public.nest_swap_missing(h jsonb, u uuid, n public.nest_swaps) returns boolean
language sql stable set search_path = public as $$
    select case when n.status = 'accepted' then not (public.nest_market_obj(h -> 'vb') ? n.id::text)
            or exists (select 1 from (select case when n.from_id = u then n.back else n.give end as b) x where
                exists (select 1 from generate_series(0, jsonb_array_length(public.nest_market_list_of(x.b -> 'c')) - 1) i where public.nest_key_missing(h, 'vymt|' || n.id || '-' || i, n.done_at))
                or exists (select 1 from generate_series(0, jsonb_array_length(public.nest_market_list_of(x.b -> 'k')) - 1) i where public.nest_key_missing(h, 'vymk|' || n.id || '-k' || i, n.done_at))
                or ((public.nest_market_num(x.b -> 'f') > 0 or public.nest_market_obj(x.b -> 'i') <> '{}'::jsonb) and public.nest_key_missing(h, 'vymb|' || n.id, n.done_at)))
        when n.from_id = u and (n.status in ('declined', 'cancelled') or n.created_at <= now() - interval '7 days')
            then not (public.nest_market_obj(public.nest_market_obj(h -> 'vb') -> n.id::text) ? 'z')
        else false end
$$;

-- Dary a výměny s hráčem, který si smazal účet: item = řádek tabulky podle kind (gift nest_gifts, trade nest_trades, card nest_card_trades,
-- swap nest_swaps) bez id smazaného hráče. Píše jen nest_close_account, čtou jen schránky. Smazání mého účtu je smaže taky
create table if not exists public.nest_closed (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles (id) on delete cascade,
    kind text not null,
    item jsonb not null,
    created_at timestamptz not null default now()
);
alter table public.nest_closed drop constraint if exists nest_closed_shape;
alter table public.nest_closed add constraint nest_closed_shape check (kind in ('gift', 'trade', 'card', 'swap') and jsonb_typeof(item) = 'object');
create index if not exists nest_closed_user_idx on public.nest_closed (user_id, kind);
alter table public.nest_closed enable row level security;
revoke all on public.nest_closed from anon, authenticated;

-- Všechny moje dary a výměny i s těmi, které uzavřelo smazání účtu druhé strany
create or replace function public.nest_my_gifts(p_uid uuid) returns setof public.nest_gifts
language sql stable security definer set search_path = public as $$
    select n.* from public.nest_gifts n where p_uid in (n.from_id, n.to_id)
    union all select r.* from public.nest_closed z cross join lateral jsonb_populate_record(null::public.nest_gifts, z.item) r where z.user_id = p_uid and z.kind = 'gift'
$$;
create or replace function public.nest_my_trades(p_uid uuid) returns setof public.nest_trades
language sql stable security definer set search_path = public as $$
    select n.* from public.nest_trades n where p_uid in (n.from_id, n.to_id)
    union all select r.* from public.nest_closed z cross join lateral jsonb_populate_record(null::public.nest_trades, z.item) r where z.user_id = p_uid and z.kind = 'trade'
$$;
create or replace function public.nest_my_cards(p_uid uuid) returns setof public.nest_card_trades
language sql stable security definer set search_path = public as $$
    select n.* from public.nest_card_trades n where p_uid in (n.from_id, n.to_id)
    union all select r.* from public.nest_closed z cross join lateral jsonb_populate_record(null::public.nest_card_trades, z.item) r where z.user_id = p_uid and z.kind = 'card'
$$;
create or replace function public.nest_my_swaps(p_uid uuid) returns setof public.nest_swaps
language sql stable security definer set search_path = public as $$
    select n.* from public.nest_swaps n where p_uid in (n.from_id, n.to_id)
    union all select r.* from public.nest_closed z cross join lateral jsonb_populate_record(null::public.nest_swaps, z.item) r where z.user_id = p_uid and z.kind = 'swap'
$$;

-- Před smazáním profilu: druhé straně uložit, co z darů a výměn ještě nevyřídila. Řádky se zamknou, ať mezitím nikdo nepřijme výměnu,
-- která hned zmizí. Chyba smazání účtu nezastaví (jen upozornění v logu)
create or replace function public.nest_close_account() returns trigger
language plpgsql security definer set search_path = public as $$
declare o uuid; h jsonb; shut jsonb := jsonb_build_object('status', 'cancelled', 'done_at', now()); empty_side jsonb := '{"f": 0, "i": {}, "c": [], "k": []}'::jsonb;
begin
    perform 1 from public.nest_gifts n where old.id in (n.from_id, n.to_id) for update;
    perform 1 from public.nest_trades n where old.id in (n.from_id, n.to_id) for update;
    perform 1 from public.nest_card_trades n where old.id in (n.from_id, n.to_id) for update;
    perform 1 from public.nest_swaps n where old.id in (n.from_id, n.to_id) for update;
    for o in select p.id from public.profiles p where p.id <> old.id and p.id in (
        select unnest(array[n.from_id, n.to_id]) from public.nest_gifts n where old.id in (n.from_id, n.to_id)
        union select unnest(array[n.from_id, n.to_id]) from public.nest_trades n where old.id in (n.from_id, n.to_id)
        union select unnest(array[n.from_id, n.to_id]) from public.nest_card_trades n where old.id in (n.from_id, n.to_id)
        union select unnest(array[n.from_id, n.to_id]) from public.nest_swaps n where old.id in (n.from_id, n.to_id)) loop
        begin
            h := public.nest_account_nest(o);
            insert into public.nest_closed (user_id, kind, item)
            select o, 'gift', to_jsonb(n) || case when n.from_id = o then '{"to_id": null}'::jsonb else '{"from_id": null}'::jsonb end
                    || case when n.status in ('sent', 'declined') then jsonb_build_object('status', 'returned', 'done_at', now()) else '{}'::jsonb end
                from public.nest_gifts n where (n.from_id = o and n.to_id = old.id and (n.status in ('sent', 'declined') or public.nest_gift_missing(h, o, n)))
                    or (n.from_id = old.id and n.to_id = o and public.nest_gift_missing(h, o, n))
            union all select o, 'trade', to_jsonb(n) || case when n.from_id = o then '{"to_id": null}'::jsonb else '{"from_id": null}'::jsonb end
                    || case when n.status = 'offered' then shut else '{}'::jsonb end
                from public.nest_trades n where (n.from_id = o and n.to_id = old.id and (n.status = 'offered' or public.nest_trade_missing(h, o, n)))
                    or (n.from_id = old.id and n.to_id = o and public.nest_trade_missing(h, o, n))
            union all select o, 'card', to_jsonb(n) || case when n.from_id = o then '{"to_id": null}'::jsonb else '{"from_id": null}'::jsonb end
                    || case when n.status = 'offered' then shut else '{}'::jsonb end
                from public.nest_card_trades n where (n.from_id = o and n.to_id = old.id and (n.status = 'offered' or public.nest_card_missing(h, o, n)))
                    or (n.from_id = old.id and n.to_id = o and public.nest_card_missing(h, o, n))
            union all select o, 'swap', to_jsonb(n) || case when n.from_id = o then '{"to_id": null}'::jsonb else '{"from_id": null}'::jsonb end
                    || jsonb_build_object('want', empty_side) || case when n.status = 'offered' then shut else '{}'::jsonb end
                from public.nest_swaps n where (n.from_id = o and n.to_id = old.id and (n.status = 'offered' or public.nest_swap_missing(h, o, n)))
                    or (n.from_id = old.id and n.to_id = o and public.nest_swap_missing(h, o, n));
        exception when others then
            raise warning 'Uzavření výměn před smazáním účtu: %', sqlerrm;
        end;
    end loop;
    return old;
end;
$$;
drop trigger if exists profiles_nest_close on public.profiles;
create trigger profiles_nest_close before delete on public.profiles for each row execute function public.nest_close_account();

-- Schránka dárků (nahrazuje blok 106): got, out a back navíc nevyřízené bez limitu 60 dnů a dary s hráčem, který si smazal účet
create or replace function public.nest_gift_inbox(p_app integer) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); h jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    h := public.nest_account_nest(uid);
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.created_at as at, n.id from public.nest_gifts n
                where n.to_id = uid and n.status = 'sent' and n.created_at > now() - interval '30 days' and not public.is_blocked(uid, n.from_id)
            union all select case when public.nest_gift_waits(a, p_app) then public.nest_gift_wait_json(a) else public.nest_admin_grant_json(a) || public.nest_admin_grant_room(a) end,
                coalesce(a.deliver_at, a.created_at), a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'sent' and public.nest_admin_grant_here(a)) x), '[]'::jsonb),
        'got', coalesce((select jsonb_agg(x.j order by x.at, x.id) from (
            select public.nest_gift_json(n) as j, n.done_at as at, n.id from public.nest_my_gifts(uid) n
                where n.to_id = uid and n.status = 'claimed' and (n.done_at > now() - interval '60 days' or public.nest_gift_missing(h, uid, n))
            union all select public.nest_admin_grant_json(a), a.done_at, a.id from public.nest_admin_grants a
                where a.to_id = uid and a.status = 'claimed' and (a.done_at > now() - interval '60 days' or public.nest_key_missing(h, 'vym|' || a.id, a.done_at))
            order by at desc limit 200) x), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_gift_json(s::public.nest_gifts) order by s.created_at) from (
            select * from public.nest_my_gifts(uid) n where n.from_id = uid and (n.created_at > now() - interval '60 days' or public.nest_gift_missing(h, uid, n))
            order by n.created_at desc limit 200) s), '[]'::jsonb),
        'back', coalesce((select jsonb_agg(public.nest_gift_json(s::public.nest_gifts) order by s.created_at) from (
            select * from public.nest_my_gifts(uid) n where n.from_id = uid and (n.status = 'declined' or (n.status = 'sent' and n.created_at <= now() - interval '30 days')
                or (n.status = 'returned' and (n.done_at > now() - interval '60 days' or public.nest_gift_missing(h, uid, n))))
            order by n.created_at desc limit 200) s), '[]'::jsonb),
        'today', (select count(*) from public.nest_gifts n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'limit', 3);
end;
$$;

-- Schránka výměn tvorů (nahrazuje blok 56): out a acc navíc nevyřízené bez limitu 60 dnů a výměny s hráčem, který si smazal účet
create or replace function public.nest_trade_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); h jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    h := public.nest_account_nest(uid);
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(public.nest_trade_json(n) order by n.created_at) from public.nest_trades n
            where n.to_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days' and not public.is_blocked(uid, n.from_id)), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_trade_json(s::public.nest_trades) order by s.created_at) from (
            select * from public.nest_my_trades(uid) n where n.from_id = uid and (n.created_at > now() - interval '60 days' or public.nest_trade_missing(h, uid, n))
            order by n.created_at desc limit 200) s), '[]'::jsonb),
        'acc', coalesce((select jsonb_agg(public.nest_trade_json(s::public.nest_trades) order by s.done_at) from (
            select * from public.nest_my_trades(uid) n where n.to_id = uid and n.status = 'accepted' and (n.done_at > now() - interval '60 days' or public.nest_trade_missing(h, uid, n))
            order by n.done_at desc limit 200) s), '[]'::jsonb),
        'today', (select count(*) from public.nest_trades n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'open', (select count(*) from public.nest_trades n where n.from_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days'),
        'limit', 3);
end;
$$;

-- Schránka výměn karet (nahrazuje blok 59): totéž
create or replace function public.nest_card_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); h jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    h := public.nest_account_nest(uid);
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(public.nest_card_json(n) order by n.created_at) from public.nest_card_trades n
            where n.to_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days' and not public.is_blocked(uid, n.from_id)), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_card_json(s::public.nest_card_trades) order by s.created_at) from (
            select * from public.nest_my_cards(uid) n where n.from_id = uid and (n.created_at > now() - interval '60 days' or public.nest_card_missing(h, uid, n))
            order by n.created_at desc limit 200) s), '[]'::jsonb),
        'acc', coalesce((select jsonb_agg(public.nest_card_json(s::public.nest_card_trades) order by s.done_at) from (
            select * from public.nest_my_cards(uid) n where n.to_id = uid and n.status = 'accepted' and (n.done_at > now() - interval '60 days' or public.nest_card_missing(h, uid, n))
            order by n.done_at desc limit 200) s), '[]'::jsonb),
        'today', (select count(*) from public.nest_card_trades n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'open', (select count(*) from public.nest_card_trades n where n.from_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days'),
        'limit', 3);
end;
$$;

-- Schránka výměny čehokoliv (nahrazuje blok 69): totéž
create or replace function public.nest_swap_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); h jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    h := public.nest_account_nest(uid);
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(public.nest_swap_json(n) order by n.created_at) from public.nest_swaps n
            where n.to_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days' and not public.is_blocked(uid, n.from_id)), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_swap_json(s::public.nest_swaps) order by s.created_at) from (
            select * from public.nest_my_swaps(uid) n where n.from_id = uid and (n.created_at > now() - interval '60 days' or public.nest_swap_missing(h, uid, n))
            order by n.created_at desc limit 200) s), '[]'::jsonb),
        'acc', coalesce((select jsonb_agg(public.nest_swap_json(s::public.nest_swaps) order by s.done_at) from (
            select * from public.nest_my_swaps(uid) n where n.to_id = uid and n.status = 'accepted' and (n.done_at > now() - interval '60 days' or public.nest_swap_missing(h, uid, n))
            order by n.done_at desc limit 200) s), '[]'::jsonb),
        'today', (select count(*) from public.nest_swaps n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'open', (select count(*) from public.nest_swaps n where n.from_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days'),
        'limit', 3);
end;
$$;

-- Proč s tvorem teď nejde nic dělat (nahrazuje blok 69): prodaný jen týž tvor, navíc převzatý dar a přijatá výměna, které Hnízdo v účtu
-- ještě nezná
create or replace function public.nest_market_busy(p_uid uuid, p_creature text, acc jsonb) returns text
language sql stable security definer set search_path = public as $$
    select case
        when exists (select 1 from public.nest_swaps s where s.from_id = p_uid and s.status = 'offered' and s.created_at > now() - interval '7 days'
            and s.give -> 'c' @> jsonb_build_array(jsonb_build_object('id', p_creature))) then 'Tenhle tvor je ve výměně s kamarádem.'
        when exists (select 1 from public.nest_swaps s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.give -> 'k') = 'array' then s.give -> 'k' else '[]'::jsonb end) y
            where s.from_id = p_uid and s.status = 'offered' and s.created_at > now() - interval '7 days' and y ->> 'ref' like 'kr:' || p_creature || ':%')
            then 'Karta tohoto tvora je ve výměně s kamarádem.'
        when exists (select 1 from public.nest_swaps s where s.status = 'accepted'
            and ((s.from_id = p_uid and s.give -> 'c' @> jsonb_build_array(jsonb_build_object('id', p_creature))
                    and s.created_at > coalesce((select b.updated_at from public.bonus_progress b where b.user_id = p_uid), '-infinity'::timestamptz))
                or (s.to_id = p_uid and s.back -> 'c' @> jsonb_build_array(jsonb_build_object('id', p_creature))
                    and s.done_at > coalesce((select b.updated_at from public.bonus_progress b where b.user_id = p_uid), '-infinity'::timestamptz))))
            then 'Tvor ještě není uložený v účtu. Zkus to za chvíli.'
        when exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta'
            and public.nest_market_live(m)) then 'Tenhle tvor je na burze.'
        when exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.kind = 'karta'
            and m.card ? 'c' and public.nest_market_live(m)) then 'Karta tohoto tvora je na burze. Nejdřív ji stáhni z burzy.'
        when exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.status = 'sold'
            and public.nest_same_creature(m.payload -> 'c', acc) and public.nest_left_after(acc, m.created_at, m.done_at))
            then 'Tenhle tvor už je prodaný.'
        when exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.status = 'claimed'
                and public.nest_same_creature(n.payload -> 'c', acc) and public.nest_left_after(acc, n.created_at, n.done_at))
            or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status = 'accepted'
                and public.nest_same_creature(t.payload -> 'c', acc) and public.nest_left_after(acc, t.created_at, t.done_at))
            or exists (select 1 from public.nest_trades t where t.to_id = p_uid and t.back_creature = p_creature and t.status = 'accepted'
                and public.nest_same_creature(t.back_payload -> 'c', acc) and public.nest_left_after(acc, t.done_at, t.done_at))
            or exists (select 1 from public.nest_swaps s cross join lateral jsonb_array_elements(public.nest_market_list_of(s.give -> 'c')) y
                where s.from_id = p_uid and s.status = 'accepted' and y ->> 'id' = p_creature
                    and public.nest_same_creature(y -> 'payload' -> 'c', acc) and public.nest_left_after(acc, s.created_at, s.done_at))
            or exists (select 1 from public.nest_swaps s cross join lateral jsonb_array_elements(public.nest_market_list_of(s.back -> 'c')) y
                where s.to_id = p_uid and s.status = 'accepted' and y ->> 'id' = p_creature
                    and public.nest_same_creature(y -> 'payload' -> 'c', acc) and public.nest_left_after(acc, s.done_at, s.done_at))
            then 'Tenhle tvor už odešel k jinému hráči.'
        when exists (select 1 from public.nest_market m where m.buyer_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.status = 'sold'
            and m.done_at > now() - interval '30 days' and public.nest_same_creature(m.payload -> 'c', acc)) then 'Tvora od jiného hráče jde dát dál až po 30 dnech.'
    end
$$;

-- Tvor pro výměnu (nahrazuje blok 57): 30 dní nejde dát dál jen ten, který přišel od jiného hráče, ne vlastní se stejným id
create or replace function public.nest_trade_item(p_uid uuid, p_creature text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare acc jsonb; k text; saved timestamptz; busy text; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if p_creature is null or p_creature !~ '^[a-z0-9-]{1,40}$' then return jsonb_build_object('error', 'Neplatný tvor.'); end if;
    select b.data -> 'hnizdo' -> 'c' -> p_creature, b.updated_at into acc, saved from public.bonus_progress b where b.user_id = p_uid;
    if acc is null or jsonb_typeof(acc) <> 'object' then return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.'); end if;
    k := case when coalesce(acc ->> 'hatched', '') = '' and acc ->> 'w' = 'sklad' then 'egg'
        when coalesce(acc ->> 'hatched', '') <> '' and acc ->> 'w' = 'forest' then 'tvor' end;
    if k is null then return jsonb_build_object('error', 'Vyměnit jde vejce ze skladu nebo dospělý tvor ze Sovího lesa.'); end if;
    if acc ->> 'dr' is not null and (acc ->> 'dr') ~ '^\d{4}-\d{2}-\d{2}$' and (acc ->> 'dr')::date > d - 30 then
        return jsonb_build_object('error', 'Tvora od kamaráda jde vyměnit až po 30 dnech.');
    end if;
    busy := public.nest_market_busy(p_uid, p_creature, acc);
    if busy is not null then return jsonb_build_object('error', busy); end if;
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.status in ('sent', 'declined'))
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        return jsonb_build_object('error', 'Tenhle tvor už je nabídnutý nebo na cestě.');
    end if;
    -- Odešel dřív, než se Hnízdo znovu uložilo do účtu (kopie v účtu je starší než dar, výměna či nabídka na burze)
    if exists (select 1 from public.nest_gifts n where n.from_id = p_uid and n.creature_id = p_creature and n.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.from_id = p_uid and t.creature_id = p_creature and t.status in ('offered', 'accepted') and t.created_at > saved)
        or exists (select 1 from public.nest_trades t where t.to_id = p_uid and t.back_creature = p_creature and t.status = 'accepted' and t.done_at > saved)
        or exists (select 1 from public.nest_market m where m.seller_id = p_uid and m.creature_id = p_creature and m.created_at > saved) then
        return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.');
    end if;
    if exists (select 1 from public.nest_gifts n where n.to_id = p_uid and n.creature_id = p_creature and n.status = 'claimed' and n.done_at > now() - interval '30 days'
            and public.nest_same_creature(n.payload -> 'c', acc))
        or exists (select 1 from public.nest_trades t where t.status = 'accepted' and t.done_at > now() - interval '30 days'
            and ((t.to_id = p_uid and t.creature_id = p_creature and public.nest_same_creature(t.payload -> 'c', acc))
                or (t.from_id = p_uid and t.back_creature = p_creature and public.nest_same_creature(t.back_payload -> 'c', acc)))) then
        return jsonb_build_object('error', 'Tvora od kamaráda jde vyměnit až po 30 dnech.');
    end if;
    return jsonb_build_object('kind', k, 'payload', jsonb_build_object('v', 1,
        'c', public.nest_carry_creature(acc - array['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet', 'done', 'sick', 'cured'])));
end;
$$;

-- Darovat (nahrazuje blok 57): totéž
create or replace function public.nest_gift_send(p_to uuid, p_key text, p_creature text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.nest_gifts; acc jsonb; k text; busy text; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_to is null or p_key is null or p_key !~ '^[a-z0-9-]{1,60}$' or p_creature is null or p_creature !~ '^[a-z0-9-]{1,40}$' then
        raise exception 'Neplatný dárek.' using errcode = '22023';
    end if;
    select * into g from public.nest_gifts n where n.from_id = uid and n.gift_key = p_key;
    if found then return public.nest_gift_json(g) || jsonb_build_object('dup', true); end if;
    if p_to = uid or public.is_blocked(uid, p_to) or not exists (select 1 from public.friendships f where f.status = 'accepted'
        and ((f.user_id = uid and f.friend_id = p_to) or (f.user_id = p_to and f.friend_id = uid))) then
        raise exception 'Darovat jde jen přátelům.' using errcode = 'P0001';
    end if;
    -- Souběh dvou zařízení téhož hráče: limit se počítá postupně
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
    perform pg_advisory_xact_lock(hashtext('nest_gift:' || uid::text));
    if (select count(*) from public.nest_gifts n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d) >= 3 then
        raise exception 'Dnes jsou rozdané všechny 3 dárky. Další zítra.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.nest_gifts n where n.from_id = uid and n.creature_id = p_creature and n.status in ('sent', 'declined')) then
        raise exception 'Tenhle tvor už je na cestě.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.nest_trades t where t.from_id = uid and t.creature_id = p_creature and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        raise exception 'Tenhle tvor čeká na výměnu.' using errcode = 'P0001';
    end if;
    select b.data -> 'hnizdo' -> 'c' -> p_creature into acc from public.bonus_progress b where b.user_id = uid;
    if exists (select 1 from public.nest_gifts n where n.to_id = uid and n.creature_id = p_creature and n.status = 'claimed' and n.done_at > now() - interval '30 days'
            and public.nest_same_creature(n.payload -> 'c', acc)) then
        raise exception 'Dárek od kamaráda jde darovat dál až po 30 dnech.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_gifts n where n.to_id = p_to and n.status = 'sent' and n.created_at > now() - interval '30 days') >= 20 then
        raise exception 'Schránka s dárky je u příjemce plná. Zkus to později.' using errcode = 'P0001';
    end if;
    if acc is null or jsonb_typeof(acc) <> 'object' then
        raise exception 'Tvor ještě není uložený v účtu. Zkus to za chvíli.' using errcode = 'P0001';
    end if;
    k := case when coalesce(acc ->> 'hatched', '') = '' and acc ->> 'w' = 'sklad' then 'egg'
        when coalesce(acc ->> 'hatched', '') <> '' and acc ->> 'w' = 'forest' then 'tvor' end;
    if k is null then raise exception 'Darovat jde vejce ze skladu nebo dospělý tvor ze Sovího lesa.' using errcode = 'P0001'; end if;
    if acc ->> 'dr' is not null and (acc ->> 'dr') ~ '^\d{4}-\d{2}-\d{2}$' and (acc ->> 'dr')::date > d - 30 then
        raise exception 'Dárek od kamaráda jde darovat dál až po 30 dnech.' using errcode = 'P0001';
    end if;
    busy := public.nest_market_busy(uid, p_creature, acc);
    if busy is not null then raise exception '%', busy using errcode = 'P0001'; end if;
    acc := acc - array['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet', 'done', 'sick', 'cured'];
    insert into public.nest_gifts (from_id, to_id, gift_key, creature_id, kind, payload)
    values (uid, p_to, p_key, p_creature, k, jsonb_build_object('v', 1, 'c', acc))
    returning * into g;
    return public.nest_gift_json(g) || jsonb_build_object('dup', false);
end;
$$;

-- Tvor pro burzu (nahrazuje blok 91): totéž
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
    if exists (select 1 from public.nest_gifts n where n.to_id = p_uid and n.creature_id = p_creature and n.status = 'claimed' and n.done_at > now() - interval '30 days'
            and public.nest_same_creature(n.payload -> 'c', acc))
        or exists (select 1 from public.nest_trades t where t.status = 'accepted' and t.done_at > now() - interval '30 days'
            and ((t.to_id = p_uid and t.creature_id = p_creature and public.nest_same_creature(t.payload -> 'c', acc))
                or (t.from_id = p_uid and t.back_creature = p_creature and public.nest_same_creature(t.back_payload -> 'c', acc))))
        or exists (select 1 from public.nest_market m where m.buyer_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.status = 'sold'
            and m.done_at > now() - interval '30 days' and public.nest_same_creature(m.payload -> 'c', acc)) then
        return jsonb_build_object('error', 'Tvora od jiného hráče jde prodat až po 30 dnech.');
    end if;
    acc := case when w in ('sklad', 'forest') then acc - array['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet', 'done', 'sick', 'cured']
        else acc - array['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet'] end;
    return jsonb_build_object('creature', p_creature, 'kind', k,
        'payload', jsonb_build_object('v', 1, 'c', public.nest_carry_creature(acc)));
end;
$$;

revoke all on function public.nest_market_list_of(jsonb), public.nest_same_creature(jsonb, jsonb), public.nest_left_after(jsonb, timestamptz, timestamptz),
    public.nest_account_nest(uuid), public.nest_key_missing(jsonb, text, timestamptz), public.nest_still_here(jsonb, text, jsonb, timestamptz, timestamptz),
    public.nest_gift_missing(jsonb, uuid, public.nest_gifts), public.nest_trade_missing(jsonb, uuid, public.nest_trades),
    public.nest_card_missing(jsonb, uuid, public.nest_card_trades), public.nest_swap_missing(jsonb, uuid, public.nest_swaps),
    public.nest_my_gifts(uuid), public.nest_my_trades(uuid), public.nest_my_cards(uuid), public.nest_my_swaps(uuid), public.nest_close_account(),
    public.nest_market_busy(uuid, text, jsonb), public.nest_trade_item(uuid, text), public.nest_market_item(uuid, text, text) from public, anon, authenticated;
revoke all on function public.nest_gift_inbox(integer), public.nest_trade_inbox(), public.nest_card_inbox(), public.nest_swap_inbox(),
    public.nest_gift_send(uuid, text, text) from public, anon;
grant execute on function public.nest_gift_inbox(integer), public.nest_trade_inbox(), public.nest_card_inbox(), public.nest_swap_inbox(),
    public.nest_gift_send(uuid, text, text) to authenticated;
-- ===== 107: Nic se cestou mezi hráči neztratí — KONEC BLOKU =====

-- Karetní duel: změněné funkce ze schema.sql (98.28)
create or replace function public.duel_rate(p_game uuid) returns void
language plpgsql set search_path = public as $$
declare
    g public.duel_games;
    a uuid; b uuid; ra integer; rb integer; score numeric; da integer; is_capped boolean;
    at timestamptz := public.duel_now();
    out_a text; out_b text;
begin
    select * into g from public.duel_games x where x.id = p_game;
    if not g.rated or g.win is null then return; end if;
    select p.user_id into a from public.duel_players p where p.game_id = p_game and p.side = 0;
    select p.user_id into b from public.duel_players p where p.game_id = p_game and p.side = 1;
    if a is null or b is null then return; end if;
    insert into public.duel_rating (user_id, updated_at) values (a, at), (b, at) on conflict (user_id) do nothing;
    perform 1 from public.duel_rating r where r.user_id in (a, b) order by r.user_id for update;
    if exists (select 1 from public.duel_rating_history h where h.game_id = p_game) then return; end if;
    select r.rating into ra from public.duel_rating r where r.user_id = a;
    select r.rating into rb from public.duel_rating r where r.user_id = b;
    score := case g.win when 0 then 1 when 1 then 0 else 0.5 end;
    is_capped := (select count(*) from public.duel_rating_history h where h.user_id = a and h.opponent_id = b and not h.capped and h.created_at > at - interval '7 days') >= 3;
    da := case when is_capped then 0 else round(24 * (score - 1 / (1 + power(10::numeric, (rb - ra)::numeric / 400))))::integer end;
    da := least(greatest(da, 100 - ra), rb - 100);
    out_a := case when score = 1 then 'win' when score = 0 then 'loss' else 'draw' end;
    out_b := case when score = 1 then 'loss' when score = 0 then 'win' else 'draw' end;
    update public.duel_rating r set rating = r.rating + case when r.user_id = a then da else -da end, games = r.games + 1,
        wins = r.wins + (case when r.user_id = a then out_a else out_b end = 'win')::integer,
        losses = r.losses + (case when r.user_id = a then out_a else out_b end = 'loss')::integer,
        draws = r.draws + (out_a = 'draw')::integer, updated_at = at
    where r.user_id in (a, b) and not is_capped;
    insert into public.duel_rating_history (game_id, user_id, opponent_id, outcome, delta, rating_after, capped, created_at)
    values (p_game, a, b, out_a, da, ra + da, is_capped, at), (p_game, b, a, out_b, -da, rb - da, is_capped, at);
end;
$$;

create or replace function public.duel_pause(p_uid uuid) returns bigint
language sql stable set search_path = public as $$
    select case when count(*) >= 3 then greatest(0, 600000 - (public.duel_ms(public.duel_now()) - public.duel_ms(max(g.ended_at)))) else 0 end
    from public.duel_players p join public.duel_games g on g.id = p.game_id
    where p.user_id = p_uid and g.kind = 'nahodny' and g.status = 'konec' and not g.rated and g.why in ('concede', 'idle') and g.win = 1 - p.side
        and (g.ended_at at time zone 'Europe/Prague')::date = (public.duel_now() at time zone 'Europe/Prague')::date
$$;

create or replace function public.duel_queue_join(p_motor text, p_waiting boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    at timestamptz;
    o public.duel_offers; me public.duel_queue; foe public.duel_queue; fo public.duel_offers;
    gid uuid; points integer; ms bigint;
begin
    perform public.duel_check(uid, true);
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    at := public.duel_now();
    perform public.duel_tidy(uid);
    select p.game_id into gid from public.duel_players p where p.user_id = uid and p.active;
    if found then return jsonb_build_object('stav', 'hra', 'hra', gid); end if;
    o := public.duel_ready(uid, p_motor);
    ms := public.duel_pause(uid);
    if ms > 0 then perform public.duel_error('pauza', 'Dnes už víckrát tvoje hra skončila hned na začátku. Další soupeř se najde za ' || ceil(ms / 60000.0) || ' min.'); end if;
    points := coalesce((select r.rating from public.duel_rating r where r.user_id = uid), 1000);
    insert into public.duel_queue as q (user_id, motor, level, rating, waiting, since, seen_at)
    values (uid, p_motor, o.level + greatest(-1, least(1, (points - 1000) / 200.0)), points, coalesce(p_waiting, false), at, at)
    on conflict (user_id) do update set motor = excluded.motor, level = excluded.level, rating = excluded.rating, waiting = excluded.waiting, seen_at = at,
        since = case when q.seen_at < at - interval '30 seconds' then at else q.since end
    returning * into me;
    -- Úroveň soupeře podle balíčku, který má právě uložený (ve frontě je ta z chvíle, kdy se ptal naposledy)
    select q.* into foe from public.duel_queue q join public.duel_offers d on d.user_id = q.user_id and d.side is not null and d.motor = q.motor
    where q.user_id <> uid and q.motor = me.motor and q.seen_at > at - interval '30 seconds'
        and abs(d.level + greatest(-1, least(1, (q.rating - 1000) / 200.0)) - me.level) <= least(public.duel_window(q.since), public.duel_window(me.since))
        and not public.is_blocked(uid, q.user_id)
        and not exists (select 1 from public.duel_players p where p.user_id = q.user_id and p.active)
    order by abs(q.rating - me.rating), q.since, q.user_id limit 1;
    if not found then return jsonb_build_object('stav', 'hledam', 'od', public.duel_ms(at) - public.duel_ms(me.since), 'pristi', (public.duel_set('ptej') -> 'ceka')); end if;
    select * into fo from public.duel_offers d where d.user_id = foe.user_id;
    gid := public.duel_make('nahodny', me.motor, uid, foe.user_id, o.side, fo.side, not me.waiting, not foe.waiting);
    return jsonb_build_object('stav', 'hra', 'hra', gid);
end;
$$;

create or replace function public.duel_confirm(p_game uuid, p_yes boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.duel_games;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtext('duel:par'));
    perform public.duel_tidy(uid);
    -- Zámek: potvrzení přesně na konci 20 s se jinak potkalo s úklidem druhého telefonu a začala by hra, která už neexistuje
    select x.* into g from public.duel_games x join public.duel_players p on p.game_id = x.id and p.user_id = uid where x.id = p_game for update of x;
    if not found then return jsonb_build_object('stav', 'neni'); end if;
    if g.status <> 'ceka' then return jsonb_build_object('stav', g.status); end if;
    if not coalesce(p_yes, false) then
        delete from public.duel_queue where user_id = uid;
        delete from public.duel_games where id = p_game;
        return jsonb_build_object('stav', 'neni');
    end if;
    update public.duel_players set ok = true, seen_at = public.duel_now() where game_id = p_game and user_id = uid;
    if not exists (select 1 from public.duel_players p where p.game_id = p_game and not p.ok) then
        perform public.duel_begin(p_game);
        return jsonb_build_object('stav', 'nova');
    end if;
    return jsonb_build_object('stav', 'ceka');
end;
$$;

create or replace function public.duel_peaks(p_uid uuid) returns table (month text, peak integer, games integer)
language sql stable set search_path = public as $$
    select to_char(h.created_at at time zone 'Europe/Prague', 'YYYY-MM'), max(h.rating_after)::integer, count(*)::integer
    from public.duel_rating_history h where h.user_id = p_uid and not h.capped group by 1
$$;

create or replace function public.duel_weekly_leaderboard() returns table (
    id uuid, display_name text, avatar text, color text, frame text, title_pref text, xp integer,
    rating integer, league text, week_delta integer, week_wins integer, week_games integer, owl text, prestige integer
)
language sql stable security definer set search_path = public as $$
    with week as (
        select h.user_id, sum(h.delta)::integer as delta, (count(*) filter (where h.outcome = 'win'))::integer as wins, count(*)::integer as games
        from public.duel_rating_history h
        where h.created_at >= (date_trunc('week', public.duel_now() at time zone 'Europe/Prague') at time zone 'Europe/Prague') and not h.capped
        group by h.user_id
    )
    select p.id, p.display_name, p.avatar, p.color, p.frame, p.title_pref, p.xp, r.rating, public.rating_league(r.rating), w.delta, w.wins, w.games, p.owl, p.prestige::integer
    from week w join public.profiles p on p.id = w.user_id join public.duel_rating r on r.user_id = w.user_id
    where auth.uid() is not null
    order by w.delta desc, w.wins desc, r.rating desc, p.display_name
    limit 20;
$$;

-- Moje data: navíc hnizdo_uzavrene (dary a výměny s hráčem, který si smazal účet)
create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); result jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select jsonb_build_object(
        'vytvoreno', now(),
        'ucet', (select jsonb_build_object('id', u.id, 'email', u.email, 'vytvoren', u.created_at, 'posledni_prihlaseni', u.last_sign_in_at) from auth.users u where u.id = uid),
        'profil', (select to_jsonb(p) from public.profiles p where p.id = uid),
        'vyzvy_zalozene', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.challenges c where c.creator_id = uid), '[]'::jsonb),
        'vyzvy_vysledky', coalesce((select jsonb_agg(to_jsonb(r) order by r.finished_at) from public.challenge_results r where r.user_id = uid), '[]'::jsonb),
        'rating_historie', coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at) from public.rating_history h where h.user_id = uid), '[]'::jsonb),
        'turnaje_prihlasky', coalesce((select jsonb_agg(to_jsonb(e) order by e.joined_at) from public.tournament_entries e where e.user_id = uid), '[]'::jsonb),
        'turnaje_zapasy', coalesce((select jsonb_agg(to_jsonb(m)) from public.tournament_matches m where uid in (m.p1, m.p2)), '[]'::jsonb),
        'turnaje_vysledky', coalesce((select jsonb_agg(to_jsonb(t) order by t.started_at) from public.tournament_results t where t.user_id = uid), '[]'::jsonb),
        'turnaje_zpravy', coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at) from public.tournament_notices n where n.user_id = uid), '[]'::jsonb),
        -- Hlasování o tématu speciálního turnaje (schéma 31, tabulka na konci souboru)
        'turnaje_hlasovani', coalesce((select jsonb_agg(jsonb_build_object('hlasovani', v.poll_id, 'tema', v.theme, 'cas', v.voted_at, 'zmen', v.changes) order by v.voted_at)
            from public.tournament_votes v where v.user_id = uid), '[]'::jsonb),
        -- Sociální vrstva a hlášení (tabulky jsou níž v tomto souboru; tělo funkce se kontroluje až při volání)
        'posledni_aktivita', (select s.last_seen from public.player_seen s where s.user_id = uid),
        'pratele', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at) from public.friendships f where uid in (f.user_id, f.friend_id)), '[]'::jsonb),
        'zablokovani_hraci', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from public.player_blocks b where b.blocker = uid), '[]'::jsonb),
        'reakce', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.match_reactions r where uid in (r.from_id, r.to_id)), '[]'::jsonb),
        'nahlaseni_hracu', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.player_reports r where r.reporter = uid), '[]'::jsonb),
        'hlaseni_otazek', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from public.question_reports r where r.user_id = uid), '[]'::jsonb),
        'upozorneni_odbery', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'vytvoren', s.created_at)) from public.push_subscriptions s where s.user_id = uid), '[]'::jsonb),
        -- Průběh výzev a zápasů turnaje (odpovědi po otázkách) a vyplacené XP za vyhrané zápasy (schéma 3, tabulky na konci souboru)
        'vyzvy_prubeh', coalesce((select jsonb_agg(to_jsonb(p) order by p.answered_at, p.challenge_id, p.idx) from public.challenge_progress p where p.user_id = uid), '[]'::jsonb),
        'turnaje_odpovedi', coalesce((select jsonb_agg(to_jsonb(a) order by a.answered_at, a.idx) from public.tournament_answers a where a.user_id = uid), '[]'::jsonb),
        'turnaje_xp', coalesce((select jsonb_agg(to_jsonb(x) order by x.claimed_at) from public.tournament_xp_claims x where x.user_id = uid), '[]'::jsonb),
        -- Kvíz dne (schéma 7, tabulka na konci souboru)
        'kviz_dne', coalesce((select jsonb_agg(to_jsonb(k) order by k.day) from public.daily_quiz_results k where k.user_id = uid), '[]'::jsonb),
        -- Skupiny (schéma 8): moje členství (u skupiny jen její údaje, ne ostatní členové), výzvy, které jsem poslal skupině, a XP po týdnech
        'skupiny', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'nazev', g.name, 'ikona', g.icon, 'kod', g.code, 'zakladatel', g.owner_id = uid,
            'zalozena', g.created_at, 'clenem_od', m.joined_at) order by m.joined_at) from public.group_members m join public.groups g on g.id = m.group_id where m.user_id = uid), '[]'::jsonb),
        'skupiny_vyzvy', coalesce((select jsonb_agg(jsonb_build_object('vyzva', gc.challenge_id, 'skupina', gc.group_id, 'vytvoreno', gc.created_at) order by gc.created_at)
            from public.group_challenges gc join public.challenges c on c.id = gc.challenge_id where c.creator_id = uid), '[]'::jsonb),
        'xp_tydny', coalesce((select jsonb_agg(to_jsonb(x) order by x.week) from public.xp_weekly x where x.user_id = uid), '[]'::jsonb),
        -- Zamrzlé otázky (schéma 17), které hráč sestavil jako první (jen semínko a čas; otázka sama osobní údaj není)
        'zamrzle_otazky', coalesce((select jsonb_agg(jsonb_build_object('seminko', s.seed, 'vytvoreno', s.created_at) order by s.created_at)
            from public.question_snapshots s where s.created_by = uid), '[]'::jsonb),
        -- Tajemná otázka dne (schéma 19): moje tipy po dnech (bez odpovědí, ty server nezná)
        'tajemna_otazka', coalesce((select jsonb_agg(to_jsonb(m) order by m.day) from public.mystery_results m where m.user_id = uid), '[]'::jsonb),
        -- Boss týdne (schéma 21): moje výsledky po týdnech (nejlepší poškození, výhra, pokusy, vyzvednutý společný bonus)
        'boss_tydne', coalesce((select jsonb_agg(to_jsonb(b) order by b.week) from public.boss_results b where b.user_id = uid), '[]'::jsonb),
        -- Řetězovka dne (schéma 21): moje výsledky po dnech
        'retezovka', coalesce((select jsonb_agg(to_jsonb(r) order by r.day) from public.chain_results r where r.user_id = uid), '[]'::jsonb),
        -- Pomůcky do Dobývání (schéma 30): zásoba a odkud přišly
        'pomucky', jsonb_build_object(
            'zasoba', coalesce((select jsonb_agg(to_jsonb(i) order by i.kind) from public.player_items i where i.user_id = uid), '[]'::jsonb),
            'ziskane', coalesce((select jsonb_agg(to_jsonb(x) order by x.at) from public.player_item_grants x where x.user_id = uid), '[]'::jsonb),
            -- Použitá Záchrana navíc v Řetězovce (schéma 37)
            'pouzite', coalesce((select jsonb_agg(to_jsonb(u) order by u.at) from public.player_item_uses u where u.user_id = uid), '[]'::jsonb)),
        -- Výplně území a vzácné znaky do Dobývání (schéma 38): co hráč odemkl a kdy to aplikace ohlásila
        'dobyvani_vzhled', coalesce((select jsonb_agg(to_jsonb(l) order by l.unlocked_at, l.kind, l.item) from public.conquest_looks l where l.user_id = uid), '[]'::jsonb),
        -- Pozvi kamarády (schéma 32): můj kód přítele, kdo mě pozval, koho jsem pozval a vyzvednuté odměny (prestiž a vítězný efekt jsou v profilu)
        'pozvanky', jsonb_build_object(
            'kod', (select c.code from public.referral_codes c where c.user_id = uid),
            'pozval_me', (select jsonb_build_object('hrac', r.inviter, 'kdy', r.created_at) from public.referrals r where r.invitee = uid),
            'pozvani', coalesce((select jsonb_agg(jsonb_build_object('hrac', r.invitee, 'kdy', r.created_at) order by r.created_at) from public.referrals r where r.inviter = uid), '[]'::jsonb),
            'odmeny', coalesce((select jsonb_agg(to_jsonb(x) order by x.claimed_at) from public.referral_rewards x where x.user_id = uid), '[]'::jsonb)),
        -- Postup bonusových funkcí (schéma 52, tabulka na konci souboru): pas, poznané položky, obory, Skládačka, Seřaď to, Jednohubka, Statistiky
        'bonusovy_postup', (select jsonb_build_object('data', b.data, 'verze', b.rev, 'zmeneno', b.updated_at) from public.bonus_progress b where b.user_id = uid),
        -- Řazení dne a Skládačka dne (schéma 53, tabulka na konci souboru): moje výsledky po dnech (pokusy / tahy, varianta)
        'minihry_dne', coalesce((select jsonb_agg(jsonb_build_object('hra', m.game, 'den', m.day, 'vysledek', m.value, 'varianta', m.variant, 'odeslano', m.created_at)
            order by m.day, m.game) from public.minigame_results m where m.user_id = uid), '[]'::jsonb),
        -- Hnízdo mezi hráči (schéma 55–59, tabulky na konci souboru): dárky, výměny tvorů, burza, příhozy v dražbách a výměny karet,
        -- odeslané i přijaté (tabulky se tu jen čtou, plpgsql je hledá až při spuštění)
        'hnizdo_darky', coalesce((select jsonb_agg(to_jsonb(g) order by g.created_at) from public.nest_gifts g where g.from_id = uid or g.to_id = uid), '[]'::jsonb),
        'hnizdo_vymeny', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.nest_trades t where t.from_id = uid or t.to_id = uid), '[]'::jsonb),
        'hnizdo_burza', coalesce((select jsonb_agg(to_jsonb(k) order by k.created_at) from public.nest_market k where k.seller_id = uid or k.buyer_id = uid), '[]'::jsonb),
        'hnizdo_burza_prihozy', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from public.nest_market_bids b where b.bidder_id = uid), '[]'::jsonb),
        'hnizdo_vymeny_karet', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.nest_card_trades c where c.from_id = uid or c.to_id = uid), '[]'::jsonb),
        -- Dárky od Mudrlanta (schéma 60): přijaté i nepřijaté, bez správce, který je poslal. Naplánovaný (schéma 104) až od času doručení
        'hnizdo_od_mudrlanta', coalesce((select jsonb_agg(to_jsonb(a) - 'admin_id' - 'deliver_at' || jsonb_build_object('created_at', coalesce(a.deliver_at, a.created_at))
            order by coalesce(a.deliver_at, a.created_at)) from public.nest_admin_grants a where a.to_id = uid and public.nest_admin_grant_here(a)), '[]'::jsonb),
        -- Výměna čehokoliv s přáteli (schéma 69): nabídky odeslané i přijaté
        'hnizdo_vymeny_cehokoliv', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from public.nest_swaps s where s.from_id = uid or s.to_id = uid), '[]'::jsonb),
        -- Víkendový kvíz (schéma 73, tabulka na konci souboru): moje výsledky po víkendech (pátek)
        'vikendovy_kviz', coalesce((select jsonb_agg(to_jsonb(w) order by w.friday) from public.weekend_quiz_results w where w.user_id = uid), '[]'::jsonb)
    )
    -- Dary a výměny s hráčem, který si smazal účet (schéma 107): to, co se mi z nich ještě vrací nebo ke mně jde
    || jsonb_build_object('hnizdo_uzavrene', coalesce((select jsonb_agg(to_jsonb(z) - 'user_id' order by z.created_at) from public.nest_closed z where z.user_id = uid), '[]'::jsonb))
    -- Čistý den (schéma 92, tabulka na konci souboru): moje čisté dny s odměnou a sérií (zvlášť, ať první objekt nepřesáhne 100 argumentů)
    || jsonb_build_object('ciste_dny', coalesce((select jsonb_agg(to_jsonb(d) - 'user_id' order by d.day) from public.clean_days d where d.user_id = uid), '[]'::jsonb))
    -- Karetní duel proti lidem (schéma 102, tabulky na konci souboru): připravený balíček, hry a výsledky, moje odpovědi, pozvánky, liga
    || jsonb_build_object('karetni_duel', jsonb_build_object(
        'balicek', (select jsonb_build_object('balicek', o.side, 'ulozeno', o.saved_at) from public.duel_offers o where o.user_id = uid),
        'hry', coalesce((select jsonb_agg(jsonb_build_object('hra', g.id, 'druh', g.kind, 'zacatek', g.created_at, 'konec', g.ended_at, 'stav', g.status, 'xp', p.xp, 'vyzvednuto', p.claimed_at,
            'vysledek', case when g.win is null then null when g.win = -1 then 'remiza' when g.win = p.side then 'vyhra' else 'prohra' end) order by g.created_at)
            from public.duel_players p join public.duel_games g on g.id = p.game_id where p.user_id = uid), '[]'::jsonb),
        'odpovedi', coalesce((select jsonb_agg(to_jsonb(a) - 'user_id' order by a.id) from public.duel_answers a where a.user_id = uid), '[]'::jsonb),
        'pozvanky', coalesce((select jsonb_agg(to_jsonb(i) - 'motor' order by i.created_at) from public.duel_invites i where uid in (i.from_id, i.to_id)), '[]'::jsonb),
        'liga', (select to_jsonb(r) - 'user_id' from public.duel_rating r where r.user_id = uid),
        'liga_historie', coalesce((select jsonb_agg(to_jsonb(h) - 'user_id' order by h.created_at) from public.duel_rating_history h where h.user_id = uid), '[]'::jsonb)))
    into result;
    return result;
end;
$$;

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 107 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
