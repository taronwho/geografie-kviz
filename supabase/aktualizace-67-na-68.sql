-- Aktualizace databáze ze schématu 67 na 68 (balíček od Mudrlanta na Burze, balíček překvapení, úprava nabídek, jméno jde s tvorem).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 67 (vyjmuto ze schema.sql). Spouští se jen na databázi se schématem 67; jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 68.

alter table public.nest_market drop constraint if exists nest_market_shape;
alter table public.nest_market add constraint nest_market_shape check (
    kind in ('egg', 'tvor', 'mlady', 'karta', 'pack', 'balicek') and cls in ('bezne', 'vzacne', 'super', 'season', 'legend', 'karta', 'balicek')
    and (kind in ('karta', 'pack')) = (cls = 'karta') and (kind = 'balicek') = (cls = 'balicek')
    and status in ('open', 'sold', 'cancelled', 'expired') and mode in ('fixed', 'auction')
    and offer_key ~ '^[a-z0-9-]{1,60}$' and creature_id ~ '^[a-z0-9-]{1,40}$'
    and jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 16384
    and jsonb_typeof(price) = 'object' and octet_length(price::text) <= 512 and price_f between 0 and 1000000
    and bid_f between 0 and 1000000 and bids >= 0 and (bidder_id is null or bidder_id <> seller_id)
    and (mode = 'fixed' or (ends_at is not null and ends_first is not null))
    and (kind = 'karta') = (card is not null) and (card is null or (jsonb_typeof(card) = 'object' and octet_length(card::text) <= 256))
    and (status <> 'sold' or done_at is not null));

-- ===== 68: Balíček od Mudrlanta na Burze (i balíček překvapení) a úprava vystavených nabídek Mudrlanta (docs/sovicka/34b-mudrlant.md) — ZAČÁTEK BLOKU =====
-- Přání správce (8. 12. 2026): „Prosím dej možnost přidat balíček od Mudrlanta i na burzu, a půjde tam zatrhnout, že to je balíček
-- překvapení a nebude vidět, co v něm je.“ a „A ať jde upravovat už vystavené věci, ne jen stáhnout.“ Navazuje na bloky 58, 60, 63,
-- 64, 65, 66 a 67 (spouštět celý soubor; jde spustit opakovaně a nic nemaže).
-- • Nabídka Mudrlanta může být balíček věcí: kind i cls 'balicek' (filtr vzácnosti ho neukazuje, je jen ve Vše a v hledání), obsah
--   jako dárek Balíček ({ "v": 1|2, "b": { f, i, e, k, p } }, ověří nest_admin_box) a příznak překvapení "s": 1. Vystavit ho smí jen
--   správce (dev_market_system_offer, nest_admin_check); nest_market_box hlídá, že balíček je jen nabídka Mudrlanta bez card. Tvar
--   tabulky (kind a cls 'balicek' v nest_market_shape) je v bloku 58. Hráč balíček vystavit ani dál prodat nemůže (nest_market_offer
--   bere jen egg, tvor, mlady, karta; obsah balíčku se v Hnízdě rozbalí na věci, vejce, karty a balíčky karet).
-- • Obsah balíčku překvapení neodejde ze serveru k nikomu kromě správce (dev_nest_mudrlant, výsledek vystavení, úpravy a stažení) dřív,
--   než ho někdo koupí nebo vyhraje v dražbě: nest_market_shown ho všem ostatním (seznam, hledání, moje příhozy, historie i prohraná
--   dražba) ukáže jen jako { "v": 1, "s": 1 }; celý obsah dostane jen kupující (výsledek koupě, nest_market_mine bought, historie bought
--   a won). Hledání (nest_market_find) najde překvapení jen podle druhu (k 'balicek') nebo slova překvapení (bs), nikdy podle obsahu;
--   balíček bez překvapení i podle obsahu (vejce, karty, balíčky karet, předměty). Jen co si můžu dovolit platí jako u ostatních nabídek.
-- • Koupě a příhoz zůstávají atomické (nest_market_buy, nest_market_bid, dražbu vyhodnotí nest_market_settle), peníze z prodeje nikdo
--   nedostane (nabídka Mudrlanta nemá prodávajícího). Obsah do Hnízda přidá aplikace pod klíčem odměny burzak|<id nabídky> (Nest.marketBuy)
--   a platbu pod bz, jako u ostatních nabídek.
-- • Úprava vystavené nabídky Mudrlanta (dev_market_system_edit, jen správce): na místě, stejné id; obsah ověří stejně jako vystavení,
--   prodanou, staženou ani skončenou upravit nejde, zámek nest_mudrlant a řádek nabídky proti souběhu. Dražba s příhozem: jen poznámka.
--   Pevnou cenu a dražbu jde přepnout jen bez příhozu. Kdo a kdy upravil, je v nest_market_mudrlant (edited_by, edited_at, edits).
--   Každá změna obsahu či ceny zvýší verzi nabídky (rev); koupě a příhoz s p_rev selžou, když se verze mezitím změnila („Nabídka se
--   mezitím změnila.“), starší aplikace bez p_rev upravenou nabídku nekoupí vůbec (nekoupí tak za jinou cenu, než viděla).
-- • Jméno tvora jde s ním (přání správce 8. 12. 2026: „Chci, aby se jméno právě přenášelo i od jiného majitele.“): dárek kamarádovi,
--   výměna i Burza nesou jméno (name, nameAt) a rodné jméno (rn); nabídka Mudrlanta jméno, které jí dá správce (prázdné = bez jména).
--   Server jméno ověří (nest_carry_name: nejvýš 16 znaků, bez <>&"`\{} a řídicích znaků, jinak prázdné), rozpracované přejmenování
--   (nz) z přenášeného tvora odstraní, vejce jméno nemá (nest_carry_creature). Hlídají to triggery na nest_gifts, nest_trades
--   a nest_market (nové a změněné řádky; už uložené dárky a nabídky se nemění) a nest_market_item jméno už nemaže. Hledání na Burze
--   (nest_market_find) najde tvora i podle jména (n = slova hledání bez diakritiky, nest_fold).
alter table public.nest_market add column if not exists rev integer not null default 0;
alter table public.nest_market drop constraint if exists nest_market_rev;
alter table public.nest_market add constraint nest_market_rev check (rev between 0 and 1000000 and (system or rev = 0));
alter table public.nest_market drop constraint if exists nest_market_box;
alter table public.nest_market add constraint nest_market_box check (
    kind <> 'balicek' or (system and card is null and payload -> 'v' in ('1'::jsonb, '2'::jsonb) and jsonb_typeof(payload -> 'b') = 'object'
        and (not (payload ? 's') or payload -> 's' = '1'::jsonb)));
alter table public.nest_market_mudrlant add column if not exists edited_by uuid references public.profiles (id) on delete set null;
alter table public.nest_market_mudrlant add column if not exists edited_at timestamptz;
alter table public.nest_market_mudrlant add column if not exists edits integer not null default 0;

-- Obsah nabídky pro diváka: balíček překvapení (payload s = 1) jen { "v": 1, "s": 1 }, celý ho vidí až kupující (koupě, vyhraná dražba)
create or replace function public.nest_market_shown(m public.nest_market, p_viewer uuid) returns jsonb
language sql stable set search_path = public as $$
    select case when m.kind = 'balicek' and m.payload -> 's' = '1'::jsonb and not coalesce(m.status = 'sold' and m.buyer_id = p_viewer, false)
        then '{"v": 1, "s": 1}'::jsonb else m.payload end
$$;
revoke all on function public.nest_market_shown(public.nest_market, uuid) from public, anon, authenticated;

-- Nabídka jako JSON (přepisuje blok 60): obsah přes nest_market_shown (překvapení skryté), rev = verze nabídky (úpravy Mudrlanta)
create or replace function public.nest_market_json(m public.nest_market, p_viewer uuid) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', m.id, 'creature', case when m.kind = 'karta' then '' else m.creature_id end, 'kind', m.kind, 'cls', m.cls,
        'payload', public.nest_market_shown(m, p_viewer), 'price', m.price, 'mode', m.mode, 'ends_at', m.ends_at, 'bid', m.bid_f, 'bids', m.bids,
        'leading', coalesce(m.bidder_id = p_viewer, false), 'mine', coalesce(m.seller_id = p_viewer, false),
        'status', case when m.status = 'open' and m.mode = 'fixed' and not public.nest_market_live(m) then 'expired' else m.status end,
        'created_at', m.created_at, 'done_at', m.done_at, 'rev', m.rev,
        'seller', case when m.system then 'Mudrlant' else (select p.display_name from public.profiles p where p.id = m.seller_id) end)
        || case when m.system then jsonb_build_object('system', true) else '{}'::jsonb end
        || case when p_viewer = m.seller_id then jsonb_build_object('key', m.offer_key, 'card', m.card,
            'buyer', (select p.display_name from public.profiles p where p.id = m.buyer_id)) else '{}'::jsonb end
$$;
revoke all on function public.nest_market_json(public.nest_market, uuid) from public, anon, authenticated;

-- Obsah nabídky Mudrlanta od správce (vystavení i úprava): { kind, cls, payload } nebo { error } s českou větou. Balíček karet
-- (nest_admin_pack), balíček věcí (nest_admin_box, "s": 1 = balíček překvapení), jinak tvor, vejce či karta (nest_admin_item; jméno,
-- které tvorovi dá správce, zůstane ověřené přes nest_carry_creature, prázdné = bez jména; rn a nz formulář správce nezná, rodné
-- jméno dostane dospělý se jménem až u kupujícího)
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
revoke all on function public.nest_admin_offer_item(text, jsonb) from public, anon, authenticated;

-- Vystavit nabídku Mudrlanta (přepisuje blok 67): navíc balíček věcí (p_kind 'balicek', obsah jako dárek Balíček, "s": 1 = překvapení),
-- jinak beze změny. Vrací nabídku jako nest_market_json, note a celý obsah (payload, i u překvapení: vidí ho jen správce).
create or replace function public.dev_market_system_offer(p_kind text, p_payload jsonb, p_price jsonb, p_mode text default 'fixed',
    p_hours integer default null, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); md text := coalesce(p_mode, 'fixed'); hrs integer; price jsonb; item jsonb;
    m public.nest_market; mid uuid := gen_random_uuid(); n text := btrim(coalesce(p_note, '')); d date := (now() at time zone 'Europe/Prague')::date;
begin
    if md not in ('fixed', 'auction') then raise exception 'Nabídka je fixed (pevná cena) nebo auction (dražba).' using errcode = '22023'; end if;
    hrs := case when md = 'auction' then coalesce(p_hours, 72) end;
    if hrs < 1 or hrs > 336 then raise exception 'Platnost dražby je 1 až 336 hodin (14 dní).' using errcode = '22023'; end if;
    if char_length(n) > 200 or n ~ '[[:cntrl:]]' then raise exception 'Poznámka má nejvýš 200 znaků na jednom řádku.' using errcode = '22023'; end if;
    price := public.nest_market_price(p_price);
    if price is null then raise exception 'Neplatná cena.' using errcode = '22023'; end if;
    if md = 'auction' and coalesce((price ->> 'f')::integer, 0) < 10 then raise exception 'Dražba začíná aspoň na 10 peříčkách.' using errcode = 'P0001'; end if;
    item := public.nest_admin_offer_item(p_kind, p_payload);
    if item ? 'error' then raise exception '%', item ->> 'error' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtext('nest_mudrlant'));
    perform public.nest_market_settle();
    if (select count(*) from public.nest_market_mudrlant x where x.admin_id = uid and (x.created_at at time zone 'Europe/Prague')::date = d) >= 50 then
        raise exception 'Dnes už je od Mudrlanta vystaveno 50 nabídek. Další zítra.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_market x where x.system and public.nest_market_live(x)) >= 200 then
        raise exception 'Na burze je už 200 nabídek od Mudrlanta. Počkej na prodej, nebo některou stáhni.' using errcode = 'P0001';
    end if;
    insert into public.nest_market (id, seller_id, system, offer_key, creature_id, kind, cls, payload, price, price_f, mode, ends_at, ends_first, card)
    values (mid, null, true, 'mudrlant-' || replace(mid::text, '-', ''), 'mudrlant-' || left(replace(mid::text, '-', ''), 12), item ->> 'kind',
        item ->> 'cls', item -> 'payload', price, coalesce((price ->> 'f')::integer, 0), md, now() + make_interval(hours => hrs), now() + make_interval(hours => hrs),
        case when item ->> 'kind' = 'karta' then '{"m": 1}'::jsonb end)
    returning * into m;
    insert into public.nest_market_mudrlant (market_id, admin_id, note) values (m.id, uid, n);
    return public.nest_market_json(m, uid) || jsonb_build_object('note', n, 'payload', m.payload);
end;
$$;
revoke all on function public.dev_market_system_offer(text, jsonb, jsonb, text, integer, text) from public, anon;
grant execute on function public.dev_market_system_offer(text, jsonb, jsonb, text, integer, text) to authenticated;

-- Upravit vystavenou nabídku Mudrlanta (jen dev_admins): na místě (stejné id), jen živou (ne prodanou, staženou ani skončenou).
-- p_rev = verze, kterou správce upravuje (jiná = někdo ji mezitím změnil). Obsah: p_kind, p_payload a p_price jako při vystavení (všechny
-- tři naráz), p_mode (null = beze změny; přepnout pevnou cenu a dražbu jde jen bez příhozu), p_hours (dražba: nová délka od teď 1 až 336
-- hodin; null = konec zůstane, u přepnutí na dražbu 72 hodin), p_note (null = beze změny). Dražba s příhozem: jen poznámka. Změna
-- obsahu, ceny či druhu zvýší rev, poznámka ne (hráč ji nevidí). Vrací nabídku jako dev_market_system_offer.
create or replace function public.dev_market_system_edit(p_id uuid, p_rev integer, p_kind text default null, p_payload jsonb default null,
    p_price jsonb default null, p_mode text default null, p_hours integer default null, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); m public.nest_market; md text; hrs integer; pr jsonb; item jsonb; n text; nn text; ends timestamptz;
    body boolean := p_kind is not null or p_payload is not null or p_price is not null or p_mode is not null or p_hours is not null;
begin
    if p_id is null then raise exception 'Neplatná nabídka.' using errcode = '22023'; end if;
    if p_note is not null then
        n := btrim(p_note);
        if char_length(n) > 200 or n ~ '[[:cntrl:]]' then raise exception 'Poznámka má nejvýš 200 znaků na jednom řádku.' using errcode = '22023'; end if;
    end if;
    if not body and n is null then raise exception 'Není co změnit.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtext('nest_mudrlant'));
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found or not m.system then raise exception 'Nabídka od Mudrlanta neexistuje.' using errcode = 'P0001'; end if;
    if m.status <> 'open' or not public.nest_market_live(m) or (m.mode = 'auction' and m.ends_at <= clock_timestamp()) then
        raise exception 'Prodanou, staženou ani skončenou nabídku upravit nejde.' using errcode = 'P0001';
    end if;
    if p_rev is distinct from m.rev then raise exception 'Nabídka se mezitím změnila. Načti přehled znovu.' using errcode = 'P0001'; end if;
    if body then
        if m.mode = 'auction' and m.bids > 0 then raise exception 'Dražba už má příhoz: změnit jde jen poznámka.' using errcode = 'P0001'; end if;
        if p_kind is null or p_payload is null or p_price is null then raise exception 'Úprava obsahu potřebuje druh, obsah i cenu.' using errcode = '22023'; end if;
        md := coalesce(p_mode, m.mode);
        if md not in ('fixed', 'auction') then raise exception 'Nabídka je fixed (pevná cena) nebo auction (dražba).' using errcode = '22023'; end if;
        if p_hours is not null and md <> 'auction' then raise exception 'Délka jde nastavit jen u dražby.' using errcode = '22023'; end if;
        if p_hours is not null and (p_hours < 1 or p_hours > 336) then raise exception 'Platnost dražby je 1 až 336 hodin (14 dní).' using errcode = '22023'; end if;
        pr := public.nest_market_price(p_price);
        if pr is null then raise exception 'Neplatná cena.' using errcode = '22023'; end if;
        if md = 'auction' and coalesce((pr ->> 'f')::integer, 0) < 10 then raise exception 'Dražba začíná aspoň na 10 peříčkách.' using errcode = 'P0001'; end if;
        item := public.nest_admin_offer_item(p_kind, p_payload);
        if item ? 'error' then raise exception '%', item ->> 'error' using errcode = '22023'; end if;
        hrs := case when md = 'auction' then coalesce(p_hours, case when m.mode = 'auction' then null else 72 end) end;
        ends := case when md <> 'auction' then null when hrs is null then m.ends_at else now() + make_interval(hours => hrs) end;
        update public.nest_market set kind = item ->> 'kind', cls = item ->> 'cls', payload = item -> 'payload', price = pr,
            price_f = coalesce((pr ->> 'f')::integer, 0), mode = md, ends_at = ends,
            ends_first = case when md <> 'auction' then null when hrs is null then m.ends_first else ends end,
            card = case when item ->> 'kind' = 'karta' then '{"m": 1}'::jsonb end, rev = m.rev + 1
        where id = m.id returning * into m;
    end if;
    insert into public.nest_market_mudrlant as x (market_id, admin_id, note, edited_by, edited_at, edits)
    values (m.id, null, coalesce(n, ''), uid, now(), 1)
    on conflict (market_id) do update set note = coalesce(n, x.note), edited_by = uid, edited_at = now(), edits = x.edits + 1
    returning x.note into nn;
    return public.nest_market_json(m, uid) || jsonb_build_object('note', nn, 'payload', m.payload);
end;
$$;
revoke all on function public.dev_market_system_edit(uuid, integer, text, jsonb, jsonb, text, integer, text) from public, anon;
grant execute on function public.dev_market_system_edit(uuid, integer, text, jsonb, jsonb, text, integer, text) to authenticated;

-- Stáhnout nabídku Mudrlanta (přepisuje blok 60): navíc vrací celý obsah (jen správce)
create or replace function public.dev_market_system_cancel(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); m public.nest_market;
begin
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found or not m.system then raise exception 'Nabídka od Mudrlanta neexistuje.' using errcode = 'P0001'; end if;
    if m.status = 'open' then
        update public.nest_market set status = 'cancelled', done_at = now() where id = m.id returning * into m;
        update public.nest_market_mudrlant set cancelled_by = uid where market_id = m.id;
    end if;
    return public.nest_market_json(m, uid) || jsonb_build_object('payload', m.payload);
end;
$$;
revoke all on function public.dev_market_system_cancel(uuid) from public, anon;
grant execute on function public.dev_market_system_cancel(uuid) to authenticated;

-- Přehled pro správce (přepisuje blok 60): u nabídek navíc celý obsah (i balíčku překvapení), kdo a kdy naposledy upravil (editor,
-- edited_at) a počet úprav (edits)
create or replace function public.dev_nest_mudrlant() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    perform public.nest_market_settle();
    return jsonb_build_object(
        'grants', coalesce((select jsonb_agg(public.nest_admin_grant_json(a) || jsonb_build_object('admin', (select p.display_name from public.profiles p where p.id = a.admin_id))
            order by a.created_at desc, a.id) from (select * from public.nest_admin_grants x order by x.created_at desc, x.id limit 100) a), '[]'::jsonb),
        'offers', coalesce((select jsonb_agg(public.nest_market_json(m, null) || jsonb_build_object('note', coalesce(x.note, ''), 'payload', m.payload,
                'admin', (select p.display_name from public.profiles p where p.id = x.admin_id),
                'buyer', (select p.display_name from public.profiles p where p.id = m.buyer_id),
                'bidder', (select p.display_name from public.profiles p where p.id = m.bidder_id),
                'editor', (select p.display_name from public.profiles p where p.id = x.edited_by),
                'edited_at', x.edited_at, 'edits', coalesce(x.edits, 0)) order by m.created_at desc, m.id)
            from (select * from public.nest_market y where y.system order by y.created_at desc, y.id limit 100) m
            left join public.nest_market_mudrlant x on x.market_id = m.id), '[]'::jsonb),
        'today_grants', (select count(*) from public.nest_admin_grants x where x.admin_id = uid and (x.created_at at time zone 'Europe/Prague')::date = d),
        'today_offers', (select count(*) from public.nest_market_mudrlant x where x.admin_id = uid and (x.created_at at time zone 'Europe/Prague')::date = d),
        'open_offers', (select count(*) from public.nest_market x where x.system and public.nest_market_live(x)),
        'limits', jsonb_build_object('grants_day', 50, 'pending', 50, 'offers_day', 50, 'offers_open', 200));
end;
$$;
revoke all on function public.dev_nest_mudrlant() from public, anon;
grant execute on function public.dev_nest_mudrlant() to authenticated;

-- Koupit (přepisuje blok 58, nová podoba s p_rev): p_rev = verze nabídky, kterou hráč viděl (rev z nest_market_json); jiná = „Nabídka
-- se mezitím změnila.“ Jinak beze změny (zámek kupujícího, pak řádek nabídky; limit 5 koupí za den; zůstatek nest_market_wallet).
create or replace function public.nest_market_buy(p_id uuid, p_rev integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.nest_market; w jsonb; k text; n integer; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_id is null then raise exception 'Neplatná nabídka.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.status = 'sold' and m.buyer_id = uid then return public.nest_market_json(m, uid); end if;
    if m.seller_id = uid then raise exception 'Vlastní nabídku koupit nejde.' using errcode = 'P0001'; end if;
    if public.is_blocked(uid, m.seller_id) then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.mode = 'auction' then
        raise exception '%', case when m.rev <> coalesce(p_rev, 0) then 'Nabídka se mezitím změnila.' else 'Tohle je dražba. Koupit jde jen příhozem.' end using errcode = 'P0001';
    end if;
    if m.status = 'sold' then raise exception 'Tohle už koupil někdo jiný.' using errcode = 'P0001'; end if;
    if not public.nest_market_live(m) then raise exception 'Nabídka už neplatí.' using errcode = 'P0001'; end if;
    if m.rev <> coalesce(p_rev, 0) then
        raise exception '%', case when p_rev is null then 'Nabídka se mezitím změnila. Obnov aplikaci a zkus to znovu.' else 'Nabídka se mezitím změnila.' end using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_market x where x.buyer_id = uid and x.status = 'sold' and x.mode = 'fixed' and (x.done_at at time zone 'Europe/Prague')::date = d) >= 5 then
        raise exception 'Dnes už je koupených všech 5 nabídek. Další zítra.' using errcode = 'P0001';
    end if;
    if m.kind = 'mlady' and not public.nest_market_house(uid, m.payload -> 'c' ->> 'sp') then
        raise exception '%', case when m.payload -> 'c' ->> 'sp' = 'hyl' then 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.'
            else 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.' end using errcode = 'P0001';
    end if;
    w := public.nest_market_wallet(uid);
    if (w ->> 'f')::numeric < m.price_f then raise exception 'Na tohle nemáš dost peříček.' using errcode = 'P0001'; end if;
    for k, n in select e.key, (e.value #>> '{}')::integer from jsonb_each(public.nest_market_obj(m.price -> 'i')) e loop
        if coalesce((w -> 'i' ->> k)::numeric, 0) < n then raise exception 'Na tohle nemáš dost věcí v zásobě.' using errcode = 'P0001'; end if;
    end loop;
    update public.nest_market set status = 'sold', buyer_id = uid, done_at = now() where id = m.id returning * into m;
    return public.nest_market_json(m, uid);
end;
$$;
-- Starší aplikace (bez p_rev): upravenou nabídku (rev > 0) nekoupí, jinak stejně
create or replace function public.nest_market_buy(p_id uuid) returns jsonb
language sql security definer set search_path = public as $$
    select public.nest_market_buy(p_id, null::integer)
$$;

-- Přihodit (přepisuje blok 58, nová podoba s p_rev): jako koupě, verze nabídky musí sedět; jinak beze změny
create or replace function public.nest_market_bid(p_id uuid, p_amount integer, p_rev integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.nest_market; w jsonb; k text; n integer; mn integer; t timestamptz;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_id is null or p_amount is null or p_amount <= 0 or p_amount > 1000000 then raise exception 'Neplatný příhoz.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtext('nest_market_buy:' || uid::text));
    perform public.nest_market_settle();
    select * into m from public.nest_market x where x.id = p_id for update;
    if not found then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.seller_id = uid then raise exception 'Do vlastní dražby přihodit nejde.' using errcode = 'P0001'; end if;
    if public.is_blocked(uid, m.seller_id) then raise exception 'Nabídka neexistuje.' using errcode = 'P0001'; end if;
    if m.mode <> 'auction' then
        raise exception '%', case when m.status = 'open' and m.rev <> coalesce(p_rev, 0) then 'Nabídka se mezitím změnila.' else 'Tohle není dražba.' end using errcode = 'P0001';
    end if;
    t := clock_timestamp();
    if m.status <> 'open' or m.ends_at <= t then raise exception 'Dražba už skončila.' using errcode = 'P0001'; end if;
    if m.rev <> coalesce(p_rev, 0) then
        raise exception '%', case when p_rev is null then 'Nabídka se mezitím změnila. Obnov aplikaci a zkus to znovu.' else 'Nabídka se mezitím změnila.' end using errcode = 'P0001';
    end if;
    if m.bidder_id = uid then raise exception 'Teď vedeš. Přihodit půjde, až tě někdo přehodí.' using errcode = 'P0001'; end if;
    if m.bid_f >= 1000000 then raise exception 'Výš už přihodit nejde.' using errcode = 'P0001'; end if;
    mn := least(1000000, case when m.bid_f > 0 then m.bid_f + greatest(10, ceil(m.bid_f * 5 / 100.0)::integer) else greatest(m.price_f, 10) end);
    if p_amount < mn then raise exception 'Příhoz musí být aspoň % peříček.', mn using errcode = 'P0001'; end if;
    if m.kind = 'mlady' and not public.nest_market_house(uid, m.payload -> 'c' ->> 'sp') then
        raise exception '%', case when m.payload -> 'c' ->> 'sp' = 'hyl' then 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.'
            else 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.' end using errcode = 'P0001';
    end if;
    w := public.nest_market_wallet(uid);
    if (w ->> 'f')::numeric < p_amount then raise exception 'Na takový příhoz nemáš.' using errcode = 'P0001'; end if;
    for k, n in select e.key, (e.value #>> '{}')::integer from jsonb_each(public.nest_market_obj(m.price -> 'i')) e loop
        if coalesce((w -> 'i' ->> k)::numeric, 0) < n then raise exception 'Na takový příhoz nemáš dost věcí v zásobě.' using errcode = 'P0001'; end if;
    end loop;
    insert into public.nest_market_bids (market_id, bidder_id, amount) values (m.id, uid, p_amount);
    update public.nest_market set bid_f = p_amount, bidder_id = uid, bids = bids + 1,
        ends_at = case when ends_at - t < interval '5 minutes' then greatest(ends_at, least(t + interval '5 minutes', ends_first + interval '24 hours')) else ends_at end
    where id = m.id returning * into m;
    return public.nest_market_json(m, uid);
end;
$$;
-- Starší aplikace (bez p_rev): do upravené dražby (rev > 0) nepřihodí, jinak stejně
create or replace function public.nest_market_bid(p_id uuid, p_amount integer) returns jsonb
language sql security definer set search_path = public as $$
    select public.nest_market_bid(p_id, p_amount, null::integer)
$$;
revoke all on function public.nest_market_buy(uuid, integer), public.nest_market_buy(uuid), public.nest_market_bid(uuid, integer, integer),
    public.nest_market_bid(uuid, integer) from public, anon;
grant execute on function public.nest_market_buy(uuid, integer), public.nest_market_buy(uuid), public.nest_market_bid(uuid, integer, integer),
    public.nest_market_bid(uuid, integer) to authenticated;

-- Historie burzy (přepisuje blok 65): obsah přes nest_market_shown (prohraná dražba balíčku překvapení obsah neukáže), jinak beze změny
create or replace function public.nest_market_history(p_page integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); size integer := 20; page integer := greatest(0, least(coalesce(p_page, 0), 10000));
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform public.nest_market_settle();
    return (with ev as (
        select m.id, 'sold'::text as role, m.done_at as at, null::integer as my_bid, m.buyer_id as who from public.nest_market m
            where m.seller_id = uid and m.status = 'sold'
        union all select m.id, 'back', coalesce(m.done_at, m.created_at + interval '14 days'), null, null from public.nest_market m
            where m.seller_id = uid and (m.status in ('cancelled', 'expired') or (m.status = 'open' and m.mode = 'fixed' and m.created_at <= now() - interval '14 days'))
        union all select m.id, case when m.mode = 'auction' then 'won' else 'bought' end, m.done_at, case when m.mode = 'auction' then m.bid_f end, m.seller_id
            from public.nest_market m where m.buyer_id = uid and m.status = 'sold'
        union all select m.id, 'lost', m.done_at, x.amount, null from public.nest_market m
            join (select b.market_id, max(b.amount) as amount from public.nest_market_bids b where b.bidder_id = uid group by b.market_id) x on x.market_id = m.id
            where m.status = 'sold' and m.buyer_id is distinct from uid
    )
    select jsonb_build_object(
        'rows', coalesce((select jsonb_agg(r.j order by r.at desc, r.id) from (
            select e.at, e.id, jsonb_build_object('id', m.id, 'role', e.role, 'at', e.at, 'kind', m.kind, 'mode', m.mode, 'payload', public.nest_market_shown(m, uid),
                'price', m.price, 'my_bid', e.my_bid, 'who', case when m.system and e.role in ('bought', 'won') then 'Mudrlant'
                    else (select p.display_name from public.profiles p where p.id = e.who) end) as j
            from ev e join public.nest_market m on m.id = e.id
            order by e.at desc, e.id offset page * size limit size) r), '[]'::jsonb),
        'total', (select count(*) from ev),
        'size', size));
end;
$$;
revoke all on function public.nest_market_history(integer) from public, anon;
grant execute on function public.nest_market_history(integer) to authenticated;

-- Nabídky na burze s hledáním (přepisuje blok 67): navíc balíček věcí od Mudrlanta. k 'balicek' (nejvýš 6 druhů) najde každý balíček
-- věcí, bs = true jen balíčky překvapení; balíček bez překvapení i podle obsahu (vejce eg, karty sp, balíčky karet pt, předměty i),
-- balíček překvapení podle obsahu nikdy. n = slova hledání bez diakritiky (nest_fold): tvor i podle jména (každé slovo ve jméně).
-- { rows, total (po filtru), size }
create or replace function public.nest_market_find(p_cls text, p_page integer, p_find jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); size integer := 20; page integer := greatest(0, least(coalesce(p_page, 0), 1000));
    q boolean; bs boolean; sp text[]; eg text[]; it text[]; kd text[]; pt text[]; nm text[]; af boolean; af_f numeric; af_i jsonb;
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
    perform public.nest_market_settle();
    return (with hits as (
        select m.* from public.nest_market m where public.nest_market_live(m) and m.seller_id is distinct from uid
            and (p_cls is null or m.cls = p_cls) and not public.is_blocked(uid, m.seller_id)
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
        'size', size));
end;
$$;
revoke all on function public.nest_market_find(text, integer, jsonb) from public, anon;
grant execute on function public.nest_market_find(text, integer, jsonb) to authenticated;
-- Text bez diakritiky malými písmeny, jen písmena a číslice oddělené mezerou (jako aplikace nest-burza-filtr-ui.js fold)
create or replace function public.nest_fold(p text) returns text
language sql immutable set search_path = public as $$
    select btrim(regexp_replace(translate(lower(coalesce(p, '')), 'áàâäãåčçćďéěèêëęíìîïĺľňñńóòôöõőřŕšśťúůùûüűýÿžźżą',
        'aaaaaacccdeeeeeeiiiillnnnoooooorrsstuuuuuuyyzzza'), '[^a-z0-9]+', ' ', 'g'))
$$;
revoke all on function public.nest_fold(text) from public, anon, authenticated;

-- Jméno tvora při přenosu k jinému hráči: řetězec nejvýš 16 znaků bez <>&"`\{} a řídicích znaků (po oříznutí mezer), jinak prázdné
create or replace function public.nest_carry_name(p jsonb) returns text
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(p) = 'string' and char_length(btrim(p #>> '{}')) between 1 and 16
        and btrim(p #>> '{}') !~ '[<>&"`\\{}[:cntrl:]]' then btrim(p #>> '{}') else '' end
$$;
revoke all on function public.nest_carry_name(jsonb) from public, anon, authenticated;

-- Tvor při přenosu (dárek, výměna, burza, nabídka Mudrlanta): jméno (name, nameAt) a rodné jméno (rn) ověřené, rozpracované
-- přejmenování (nz) pryč. Vejce (bez hatched) jméno ani rodné jméno nemá. Prázdné jméno = nameAt 0 (pojmenuje nový majitel).
create or replace function public.nest_carry_creature(c jsonb) returns jsonb
language sql immutable set search_path = public as $$
    select case when jsonb_typeof(c) is distinct from 'object' then c else
        (c - array['nz', 'rn', 'name', 'nameAt']) || jsonb_build_object('name', x.n, 'nameAt',
            case when x.n <> '' and jsonb_typeof(c -> 'nameAt') = 'number' and (c ->> 'nameAt')::numeric between 0 and 10000000000000
                then c -> 'nameAt' else '0'::jsonb end)
        || case when x.r <> '' then jsonb_build_object('rn', x.r) else '{}'::jsonb end end
    from (select case when coalesce(c ->> 'hatched', '') <> '' then public.nest_carry_name(c -> 'name') else '' end as n,
        case when coalesce(c ->> 'hatched', '') <> '' then public.nest_carry_name(c -> 'rn') else '' end as r) x
$$;
revoke all on function public.nest_carry_creature(jsonb) from public, anon, authenticated;

-- Trigger: každý nový či změněný dárek, výměna a nabídka na burze s tvorem ({ "v": 1, "c": { … } }) nese jméno ověřené
create or replace function public.nest_carry_names() returns trigger
language plpgsql set search_path = public as $$
begin
    if jsonb_typeof(new.payload -> 'c') = 'object' then new.payload := jsonb_set(new.payload, '{c}', public.nest_carry_creature(new.payload -> 'c')); end if;
    -- back_payload má jen výměna (pole jiné tabulky PL/pgSQL nezná ani ve zkrácené podmínce)
    if tg_table_name = 'nest_trades' then
        if jsonb_typeof(new.back_payload -> 'c') = 'object' then
            new.back_payload := jsonb_set(new.back_payload, '{c}', public.nest_carry_creature(new.back_payload -> 'c'));
        end if;
    end if;
    return new;
end;
$$;
revoke all on function public.nest_carry_names() from public, anon, authenticated;
drop trigger if exists nest_gifts_carry_names on public.nest_gifts;
create trigger nest_gifts_carry_names before insert or update of payload on public.nest_gifts for each row execute function public.nest_carry_names();
drop trigger if exists nest_trades_carry_names on public.nest_trades;
create trigger nest_trades_carry_names before insert or update of payload, back_payload on public.nest_trades for each row execute function public.nest_carry_names();
drop trigger if exists nest_market_carry_names on public.nest_market;
create trigger nest_market_carry_names before insert or update of payload on public.nest_market for each row execute function public.nest_carry_names();

-- Tvor pro burzu z Hnízda v účtu (přepisuje blok 58): jméno a rodné jméno už nemaže, jen ověří (nest_carry_creature), jinak beze změny
create or replace function public.nest_market_item(p_uid uuid, p_creature text, p_kind text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare acc jsonb; saved timestamptz; w text; hatched boolean; k text; busy text; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if p_creature is null or p_creature !~ '^[a-z0-9-]{1,40}$' or p_creature = 'sbirka' then return jsonb_build_object('error', 'Neplatný tvor.'); end if;
    select b.data -> 'hnizdo' -> 'c' -> p_creature, b.updated_at into acc, saved from public.bonus_progress b where b.user_id = p_uid;
    if acc is null or jsonb_typeof(acc) <> 'object' then return jsonb_build_object('error', 'Tvor ještě není uložený v účtu. Zkus to za chvíli.'); end if;
    w := coalesce(acc ->> 'w', '');
    hatched := coalesce(acc ->> 'hatched', '') <> '';
    k := case when not hatched and w in ('sklad', 'nest', 'lipa', 'skala', 'krmitko', 'wait') then 'egg'
        when hatched and w = 'forest' then 'tvor'
        when hatched and w in ('nest', 'lipa', 'skala', 'krmitko', 'wait') then case when p_kind = 'tvor' then 'tvor' else 'mlady' end end;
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
-- ===== 68: Balíček od Mudrlanta na Burze a úprava vystavených nabídek Mudrlanta — KONEC BLOKU =====

-- ===== Verze schématu (pokračování seznamu výš, funkce patří na konec souboru) =====
-- 55: dárky mezi přáteli v Hnízdě (nest_gifts; export_my_data má i 'hnizdo_darky').
-- 56: výměna dvou tvorů mezi přáteli (nest_trades; export_my_data má i 'hnizdo_vymeny').
-- 57: Burza v Hnízdě, prodej tvorů ostatním hráčům (nest_market; export_my_data má i 'hnizdo_burza').
-- 58: Burza v2: každý tvor, karty, dražby a historie (nest_market_bids; export_my_data má i 'hnizdo_burza_prihozy').
-- 59: výměna karet mezi přáteli (nest_card_trades; export_my_data má i 'hnizdo_vymeny_karet'); karta nemůže být zároveň na burze
--     a ve výměně. Aplikace zapne výměny a Burzu sama, jakmile databáze hlásí verzi aspoň 59 (app.js tradeLive).
-- 60: dárek a nabídky od Mudrlanta pro dev_admins (nest_admin_grants, nest_market.system, nest_market_mudrlant; dev_nest_grant,
--     dev_market_system_offer; export_my_data má i 'hnizdo_od_mudrlanta').
-- 61: série Kvízu dne přes dny zachráněné ochranou série (daily_quiz_streaks bere zachráněné dny z profiles.rewards podle pravidel ochrany;
--     daily_quiz_saved_days, daily_quiz_bridged); série ze serveru i milník pro Ankh vzkříšení po použité ochraně nespadnou.
-- 62: upozornění z Hnízda jen při problému (profiles.push_hnizdo, nest_push_items z bonus_progress.data->'hnizdo'->'up', druh 'nest'
--     v push_pending a push_mark); aplikace ukáže dlaždici Hnízdo v upozorněních, jakmile databáze hlásí verzi aspoň 62.
-- 63: pevná cena od Mudrlanta bez časového omezení (dev_market_system_offer, nest_market_live) a upozornění na dárek v Hnízdě
--     (nest_gift_push_items, druh 'gift' v push_pending a push_mark, odkaz ./?hnizdo=dary).
-- 64: balíček od Mudrlanta (druh dárku 'balicek': peříčka a předměty z Hnízda; nest_admin_box, nest_admin_item_ids, dev_nest_grant)
--     a cena na Burze z jakýchkoli předmětů Hnízda, nejvýš 6 druhů (nest_market_price podle nest_admin_item_ids).
-- 65: Burza po 20 záznamech na stránku (nest_market_list a nest_market_history vrací size 20, dřív 2 a 4); seznam se v okně posouvá.
-- 66: hledání a Jen co si můžu dovolit v Burze (nest_market_find: nabídky s filtrem p_find, stránkování po filtru; nest_market_ids).
-- 67: balíček karet od Mudrlanta na Burze (kind 'pack', nest_admin_pack, nest_market_pack, dev_market_system_offer) a vejce, karty
--     a balíčky karet v dárku Balíček (nest_admin_box verze 2); hledání i podle balíčku karet (nest_market_find: k 'pack', pt).
-- 68: balíček věcí od Mudrlanta na Burze, i jako balíček překvapení se skrytým obsahem (kind 'balicek', nest_market_box,
--     nest_market_shown, nest_admin_offer_item; nest_market_find: k 'balicek', bs) a úprava vystavených nabídek Mudrlanta
--     (dev_market_system_edit, nest_market.rev; nest_market_buy a nest_market_bid s p_rev; nest_market_mudrlant edited_by, edited_at, edits).
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 68 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
