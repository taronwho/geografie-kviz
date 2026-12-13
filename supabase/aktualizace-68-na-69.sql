-- Aktualizace databáze ze schématu 68 na 69 (výměna čehokoliv mezi přáteli: peříčka, předměty, tvorové, vejce a karty za cokoliv).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 68 (vyjmuto ze schema.sql): export dat s výměnami čehokoliv a blok 69. Spouští se jen na databázi se schématem 68;
-- jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 69.

-- Export: všechna data hráče na serveru jako jeden JSON (aplikace ho nabídne ke stažení)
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
        -- Dárky od Mudrlanta (schéma 60): přijaté i nepřijaté, bez správce, který je poslal
        'hnizdo_od_mudrlanta', coalesce((select jsonb_agg(to_jsonb(a) - 'admin_id' order by a.created_at) from public.nest_admin_grants a where a.to_id = uid), '[]'::jsonb),
        -- Výměna čehokoliv s přáteli (schéma 69): nabídky odeslané i přijaté
        'hnizdo_vymeny_cehokoliv', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from public.nest_swaps s where s.from_id = uid or s.to_id = uid), '[]'::jsonb)
    ) into result;
    return result;
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- ===== 69: Výměna čehokoliv mezi přáteli (docs/sovicka/44-vymena-cehokoliv.md) — ZAČÁTEK BLOKU =====
-- Přání hráče (11. 12. 2026): „Prosím ať jde v burze nabídnout výměnu libovolných předmětů ze zásoby za libovolné předměty v sekci
-- kamarádi, plus karty i tvory, prostě cokoliv. A udělej to maximálně přehledně.“ Navazuje na bloky 55 až 68 (spouštět celý soubor;
-- jde spustit opakovaně a nic nemaže).
-- • Hráč A nabídne příteli B balíček: peříčka, předměty ze zásoby (nejvýš 8 druhů, po 1 až 9999 kusech), nejvýš 6 tvorů či vajec
--   (vejce ze skladu, dospělý ze Sovího lesa, stejná pravidla jako výměna tvorů: nest_trade_item) a nejvýš 6 karet (Sbírka karet i karty
--   tvorů: nest_card_item). Za to chce balíček ze stejných druhů (tvory a karty vybírá ze seznamů nest_trade_items a nest_card_items),
--   nebo nic (pak je to dárek). Dávat musí aspoň jednu věc.
-- • Obsah tvorů a karet bere server z Hnízda v účtu (bonus_progress.data->'hnizdo'), ne od aplikace. Peříčka a předměty ověří zůstatek
--   nest_market_wallet, který teď odečte i to, co drží výměny: nabídnuté (offered, platné 7 dní) a dané (accepted) u A, dané (accepted)
--   u B. Burza, příhozy ani další výměna tak tytéž peříčka nepoužijí dvakrát.
-- • Úschova: tvor, karta či peníze v otevřené nabídce nejdou darovat, vyměnit, prodat ani nabídnout podruhé (nest_market_busy pro tvory,
--   nest_swap_card_busy v nest_card_busy a nest_card_item pro karty; zámek nest_trade:<hráč> sdílí s dary, výměnami a burzou).
--   Tvor nese s sebou všechny karty, proto jeho karta nejde dát zvlášť, a tvor si nechá aspoň jednu kartu.
-- • Přijetí je jedna funkce v jedné transakci (nest_swap_accept): zamčený řádek, zámek příjemce, B musí dát přesně to, co A chce
--   (tvory a karty z Hnízda v účtu, peříčka a předměty ze zůstatku), u A se ještě jednou ověří, že zůstatek po úschově není pod nulou.
--   Cokoli chybí, výměna neproběhne a zůstane nabídnutá. Obě strany se zapíšou naráz (status accepted, back).
-- • Odmítnutí (B) a zrušení (A) jen změní stav, úschova se tím uvolní (zůstatek ji přestane odečítat, aplikace vrátí tvory a karty pod
--   pevnými klíči). Nabídka platí 7 dní, pak je 'expired' (počítá nest_swap_json) a úschova se uvolní taky.
-- • Limity: 3 nabídky denně (pražský den), najednou nejvýš 5 otevřených, u příjemce nejvýš 20 otevřených. Klíč nabídky z aplikace
--   (unique from_id, offer_key) brání dvojímu zápisu ze ztracené odpovědi či druhého zařízení.
create table if not exists public.nest_swaps (
    id uuid primary key default gen_random_uuid(),
    from_id uuid not null references public.profiles (id) on delete cascade,
    to_id uuid not null references public.profiles (id) on delete cascade,
    offer_key text not null,
    give jsonb not null,
    want jsonb not null,
    status text not null default 'offered',
    back jsonb,
    created_at timestamptz not null default now(),
    done_at timestamptz,
    unique (from_id, offer_key),
    check (from_id <> to_id)
);
alter table public.nest_swaps drop constraint if exists nest_swaps_shape;
alter table public.nest_swaps add constraint nest_swaps_shape check (
    status in ('offered', 'accepted', 'declined', 'cancelled') and offer_key ~ '^[a-z0-9-]{1,60}$'
    and jsonb_typeof(give) = 'object' and octet_length(give::text) <= 131072
    and jsonb_typeof(want) = 'object' and octet_length(want::text) <= 131072
    and (status <> 'accepted' or (jsonb_typeof(back) = 'object' and octet_length(back::text) <= 131072 and done_at is not null)));
create index if not exists nest_swaps_to_idx on public.nest_swaps (to_id, status, created_at);
create index if not exists nest_swaps_from_idx on public.nest_swaps (from_id, status, created_at);
alter table public.nest_swaps enable row level security;
drop policy if exists "výměna čehokoliv: oba hráči" on public.nest_swaps;
create policy "výměna čehokoliv: oba hráči" on public.nest_swaps for select to authenticated using (auth.uid() in (from_id, to_id));
revoke all on public.nest_swaps from anon, authenticated;
grant select on public.nest_swaps to authenticated;

-- Balíček z aplikace (cizí vstup): { f, i, c, k } v mezích, jinak chyba. p_keys = strana, která dává (c: [{ id, key }], k: [{ ref, key }]),
-- jinak přání (c: [id], k: [ref]). Vrací { f, i, c, k } ve stejném tvaru.
create or replace function public.nest_swap_norm(p jsonb, p_keys boolean) returns jsonb
language plpgsql stable set search_path = public as $$
declare f numeric := 0; n numeric; i jsonb := '{}'::jsonb; c jsonb := '[]'::jsonb; k jsonb := '[]'::jsonb; e record; x jsonb;
    ids text[] := '{}'; refs text[] := '{}'; keys text[] := '{}'; v text; key text;
begin
    if p is null or jsonb_typeof(p) <> 'object' or exists (select 1 from jsonb_object_keys(p) o where o not in ('f', 'i', 'c', 'k')) then
        raise exception 'Neplatná výměna.' using errcode = '22023';
    end if;
    if p ? 'f' then
        f := case when jsonb_typeof(p -> 'f') = 'number' then (p ->> 'f')::numeric end;
        if f is null or f <> trunc(f) or f < 0 or f > 1000000 then raise exception 'Neplatná výměna.' using errcode = '22023'; end if;
    end if;
    if p ? 'i' then
        if jsonb_typeof(p -> 'i') <> 'object' then raise exception 'Neplatná výměna.' using errcode = '22023'; end if;
        for e in select * from jsonb_each(p -> 'i') loop
            n := case when jsonb_typeof(e.value) = 'number' then (e.value #>> '{}')::numeric end;
            if not (e.key = any (public.nest_admin_item_ids())) or n is null or n <> trunc(n) or n < 1 or n > 9999 then
                raise exception 'Neplatná výměna.' using errcode = '22023';
            end if;
            i := i || jsonb_build_object(e.key, n::integer);
        end loop;
        if (select count(*) from jsonb_object_keys(i)) > 8 then raise exception 'Ve výměně je nejvýš 8 druhů předmětů.' using errcode = '22023'; end if;
    end if;
    if p ? 'c' then
        if jsonb_typeof(p -> 'c') <> 'array' then raise exception 'Neplatná výměna.' using errcode = '22023'; end if;
        if jsonb_array_length(p -> 'c') > 6 then raise exception 'Ve výměně je nejvýš 6 tvorů a vajec.' using errcode = '22023'; end if;
        for x in select value from jsonb_array_elements(p -> 'c') loop
            v := case when p_keys and jsonb_typeof(x) = 'object' then x ->> 'id' when not p_keys and jsonb_typeof(x) = 'string' then x #>> '{}' end;
            key := case when p_keys and jsonb_typeof(x) = 'object' then x ->> 'key' end;
            if v is null or v !~ '^[a-z0-9-]{1,40}$' or v = 'sbirka' or v = any (ids) or (p_keys and (key is null or key !~ '^[a-z0-9-]{1,60}$' or key = any (keys))) then
                raise exception 'Neplatná výměna.' using errcode = '22023';
            end if;
            ids := ids || v;
            if p_keys then keys := keys || key; end if;
            c := c || jsonb_build_array(case when p_keys then jsonb_build_object('id', v, 'key', key) else to_jsonb(v) end);
        end loop;
    end if;
    if p ? 'k' then
        if jsonb_typeof(p -> 'k') <> 'array' then raise exception 'Neplatná výměna.' using errcode = '22023'; end if;
        if jsonb_array_length(p -> 'k') > 6 then raise exception 'Ve výměně je nejvýš 6 karet.' using errcode = '22023'; end if;
        for x in select value from jsonb_array_elements(p -> 'k') loop
            v := case when p_keys and jsonb_typeof(x) = 'object' then x ->> 'ref' when not p_keys and jsonb_typeof(x) = 'string' then x #>> '{}' end;
            key := case when p_keys and jsonb_typeof(x) = 'object' then x ->> 'key' end;
            if not public.nest_card_ref_ok(v) or v = any (refs) or (p_keys and (key is null or key !~ '^[a-z0-9-]{1,60}$' or key = any (keys))) then
                raise exception 'Neplatná výměna.' using errcode = '22023';
            end if;
            refs := refs || v;
            if p_keys then keys := keys || key; end if;
            k := k || jsonb_build_array(case when p_keys then jsonb_build_object('ref', v, 'key', key) else to_jsonb(v) end);
        end loop;
    end if;
    return jsonb_build_object('f', f::integer, 'i', i, 'c', c, 'k', k);
end;
$$;

-- Je balíček prázdný (žádná peříčka, předměty, tvorové ani karty)?
create or replace function public.nest_swap_empty(b jsonb) returns boolean
language sql immutable set search_path = public as $$
    select coalesce((b ->> 'f')::numeric, 0) = 0 and coalesce(b -> 'i', '{}'::jsonb) = '{}'::jsonb
        and coalesce(jsonb_array_length(b -> 'c'), 0) = 0 and coalesce(jsonb_array_length(b -> 'k'), 0) = 0
$$;

-- Karta hráče ve výměně čehokoliv: otevřená nabídka, karta ze sbírky už vyměněná, nebo výměna, kterou Hnízdo v účtu ještě nezná.
-- Text důvodu, nebo null (nest_card_busy pro burzu a nest_card_item pro výměny karet i čehokoliv).
create or replace function public.nest_swap_card_busy(p_uid uuid, p_ref text) returns text
language sql stable security definer set search_path = public as $$
    select case
        when exists (select 1 from public.nest_swaps s where s.from_id = p_uid and s.status = 'offered' and s.created_at > now() - interval '7 days'
            and s.give -> 'k' @> jsonb_build_array(jsonb_build_object('ref', p_ref))) then 'Tahle karta je ve výměně s kamarádem.'
        when p_ref like 'sb:%' and exists (select 1 from public.nest_swaps s where s.status = 'accepted'
            and ((s.from_id = p_uid and s.give -> 'k' @> jsonb_build_array(jsonb_build_object('ref', p_ref)))
                or (s.to_id = p_uid and s.back -> 'k' @> jsonb_build_array(jsonb_build_object('ref', p_ref))))) then 'Tahle karta odešla do výměny s kamarádem.'
        when exists (select 1 from public.nest_swaps s where s.status = 'accepted'
            and ((s.from_id = p_uid and s.give -> 'k' @> jsonb_build_array(jsonb_build_object('ref', p_ref))
                    and s.created_at > coalesce((select b.updated_at from public.bonus_progress b where b.user_id = p_uid), '-infinity'::timestamptz))
                or (s.to_id = p_uid and s.back -> 'k' @> jsonb_build_array(jsonb_build_object('ref', p_ref))
                    and s.done_at > coalesce((select b.updated_at from public.bonus_progress b where b.user_id = p_uid), '-infinity'::timestamptz))))
            then 'Karta ještě není uložená v účtu. Zkus to za chvíli.'
    end
$$;

-- Blok 58 rozšířený o výměnu čehokoliv: tvor v otevřené nabídce (i s kartou tvora v nabídce) nebo dávaný ve výměně, kterou Hnízdo
-- v účtu ještě nezná, nejde darovat, vyměnit, prodat ani nabídnout podruhé (nest_trade_item, nest_gift_send, nest_market_item)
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
            and coalesce(greatest(case when coalesce(acc ->> 'dr', '') ~ '^\d{4}-\d{2}-\d{2}$' then (acc ->> 'dr')::date end,
                case when coalesce(acc ->> 'tz', '') ~ '^\d{4}-\d{2}-\d{2}$' then (acc ->> 'tz')::date end), date '0001-01-01')
                < (m.done_at at time zone 'Europe/Prague')::date)
            then 'Tenhle tvor už je prodaný.'
        when exists (select 1 from public.nest_market m where m.buyer_id = p_uid and m.creature_id = p_creature and m.kind <> 'karta' and m.status = 'sold'
            and m.done_at > now() - interval '30 days') then 'Tvora od jiného hráče jde dát dál až po 30 dnech.'
    end
$$;

-- Zůstatek hráče (blok 58) navíc bez peříček a věcí ve výměně čehokoliv: nabídnuté (platné) a dané u nabízejícího, dané u příjemce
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
                    ('skala|2', 'vetvicky', 50), ('skala|2', 'mech', 75), ('skala|3', 'vetvicky', 20), ('skala|3', 'mech', 30), ('skala|3', 'vlna', 50))
                    as s (stage, item, n) on s.stage = b.key
            union all select e.key, -(e.value #>> '{}')::numeric from public.nest_market m cross join lateral jsonb_each(public.nest_market_obj(m.price -> 'i')) e
                where (m.buyer_id = p_uid and m.status = 'sold' and not (bz ? m.id::text)) or (m.bidder_id = p_uid and m.status = 'open' and m.mode = 'auction')
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.give -> 'i')) e
                where s.from_id = p_uid and (s.status = 'accepted' or (s.status = 'offered' and s.created_at > now() - interval '7 days'))
            union all select e.key, -public.nest_market_num(e.value) from public.nest_swaps s cross join lateral jsonb_each(public.nest_market_obj(s.back -> 'i')) e
                where s.to_id = p_uid and s.status = 'accepted'
        ) x group by x.k) t), '{}'::jsonb));
end;
$$;

-- Blok 59 rozšířený o výměnu čehokoliv: karta v otevřené nabídce nejde na burzu
create or replace function public.nest_card_busy(p_uid uuid, p_ref text) returns text
language plpgsql stable security definer set search_path = public as $$
declare hn jsonb; saved timestamptz; k text; cid text; st text;
begin
    if not public.nest_card_ref_ok(p_ref) then return null; end if;
    -- Blok 69: karta ve výměně čehokoliv
    if public.nest_swap_card_busy(p_uid, p_ref) is not null then return public.nest_swap_card_busy(p_uid, p_ref); end if;
    if exists (select 1 from public.nest_card_trades t where t.from_id = p_uid and t.card = p_ref and t.status = 'offered' and t.created_at > now() - interval '7 days') then
        return 'Tahle karta je ve výměně s kamarádem. Na burzu ji teď dát nejde.';
    end if;
    select b.data -> 'hnizdo', b.updated_at into hn, saved from public.bonus_progress b where b.user_id = p_uid;
    if p_ref like 'sb:%' then
        k := substr(p_ref, 4);
        if exists (select 1 from public.nest_card_trades t where t.status = 'accepted' and ((t.from_id = p_uid and t.card = p_ref) or (t.to_id = p_uid and t.back_card = p_ref)))
            or (jsonb_typeof(hn -> 'kx') = 'object' and exists (select 1 from jsonb_each(hn -> 'kx') x
                where jsonb_typeof(x.value) = 'object' and x.value ->> 'r' = k and x.value -> 'b' is null)) then
            return 'Tahle karta odešla do výměny s kamarádem.';
        end if;
        return null;
    end if;
    cid := split_part(p_ref, ':', 2);
    st := split_part(p_ref, ':', 3);
    if exists (select 1 from public.nest_card_trades t where t.status = 'accepted'
            and ((t.from_id = p_uid and t.card = p_ref and t.created_at > coalesce(saved, '-infinity'::timestamptz))
                or (t.to_id = p_uid and t.back_card = p_ref and t.done_at > coalesce(saved, '-infinity'::timestamptz))))
        or (jsonb_typeof(hn -> 'c' -> cid -> 'kr' -> 'g') = 'array' and exists (select 1 from jsonb_array_elements(hn -> 'c' -> cid -> 'kr' -> 'g') g
            where jsonb_typeof(g) = 'object' and g ->> 's' = st and g -> 'b' is null
                and not (jsonb_typeof(hn -> 'c' -> cid -> 'kr' -> 's') = 'object' and coalesce(hn -> 'c' -> cid -> 'kr' -> 's' ->> st, '') > coalesce(g ->> 'd', '')))) then
        return 'Tahle karta odešla do výměny s kamarádem.';
    end if;
    return null;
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
        if coalesce(cr ->> 'col', 'puvodni') <> 'puvodni' and cr ->> 'col' ~ '^[a-z0-9-]{1,30}$' then out := out || jsonb_build_object('c', cr -> 'col'); end if;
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

-- Vezme balíček hráče p_uid z Hnízda v účtu: b = { f, i, c, k } z nest_swap_norm (c a k s klíči i bez nich). Vrací { f, i, c: [{ id, key,
-- kind, payload }], k: [{ ref, key, payload }] } nebo { error, what: 'c' | 'k' }. Karta tvora, který jde ve výměně celý, zvlášť nejde
-- a tvor si nechá aspoň jednu kartu (i když jich do výměny dá víc naráz). Jen pro funkce níže.
create or replace function public.nest_swap_take(p_uid uuid, b jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare x jsonb; item jsonb; c jsonb := '[]'::jsonb; k jsonb := '[]'::jsonb; v text; cid text; hn jsonb; ids text[];
begin
    ids := array(select case when jsonb_typeof(y) = 'object' then y ->> 'id' else y #>> '{}' end from jsonb_array_elements(b -> 'c') y);
    for x in select value from jsonb_array_elements(b -> 'c') loop
        v := case when jsonb_typeof(x) = 'object' then x ->> 'id' else x #>> '{}' end;
        item := public.nest_trade_item(p_uid, v);
        if item ? 'error' then return jsonb_build_object('error', item ->> 'error', 'what', 'c'); end if;
        c := c || jsonb_build_array(jsonb_build_object('id', v, 'kind', item ->> 'kind', 'payload', item -> 'payload')
            || case when jsonb_typeof(x) = 'object' then jsonb_build_object('key', x ->> 'key') else '{}'::jsonb end);
    end loop;
    select bp.data -> 'hnizdo' into hn from public.bonus_progress bp where bp.user_id = p_uid;
    for x in select value from jsonb_array_elements(b -> 'k') loop
        v := case when jsonb_typeof(x) = 'object' then x ->> 'ref' else x #>> '{}' end;
        if v like 'kr:%' then
            cid := split_part(v, ':', 2);
            if cid = any (ids) then
                return jsonb_build_object('error', 'Tvor jde do výměny i se všemi kartami. Jeho kartu zvlášť přidat nejde.', 'what', 'k');
            end if;
            if (select count(*) from jsonb_array_elements(b -> 'k') y where coalesce(y ->> 'ref', y #>> '{}') like 'kr:' || cid || ':%')
                >= (select count(*) from jsonb_object_keys(case when jsonb_typeof(hn -> 'c' -> cid -> 'kr' -> 's') = 'object' then hn -> 'c' -> cid -> 'kr' -> 's' else '{}'::jsonb end)) then
                return jsonb_build_object('error', 'Tvor si musí nechat aspoň jednu kartu. Všechny jeho karty dát nejde.', 'what', 'k');
            end if;
        end if;
        item := public.nest_card_item(p_uid, v);
        if item ? 'error' then return jsonb_build_object('error', item ->> 'error', 'what', 'k'); end if;
        k := k || jsonb_build_array(jsonb_build_object('ref', v, 'payload', item -> 'payload')
            || case when jsonb_typeof(x) = 'object' then jsonb_build_object('key', x ->> 'key') else '{}'::jsonb end);
    end loop;
    return jsonb_build_object('f', coalesce(b -> 'f', '0'::jsonb), 'i', coalesce(b -> 'i', '{}'::jsonb), 'c', c, 'k', k);
end;
$$;

-- Stačí zůstatek hráče na peříčka a předměty balíčku? (zůstatek už je bez toho, co drží jiné výměny, burza a příhozy)
create or replace function public.nest_swap_afford(p_uid uuid, b jsonb) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare w jsonb := public.nest_market_wallet(p_uid);
begin
    return (w ->> 'f')::numeric >= coalesce((b ->> 'f')::numeric, 0)
        and not exists (select 1 from jsonb_each(coalesce(b -> 'i', '{}'::jsonb)) e
            where coalesce((w -> 'i' ->> e.key)::numeric, 0) < (e.value #>> '{}')::numeric);
end;
$$;

-- Výměna jako JSON pro aplikaci ('expired' = nabídnutá déle než 7 dní; úschova se vrací nabízejícímu)
create or replace function public.nest_swap_json(s public.nest_swaps) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', s.id, 'key', s.offer_key, 'give', s.give, 'want', s.want, 'back', s.back,
        'status', case when s.status = 'offered' and s.created_at <= now() - interval '7 days' then 'expired' else s.status end,
        'created_at', s.created_at, 'done_at', s.done_at,
        'from', (select p.display_name from public.profiles p where p.id = s.from_id), 'from_id', s.from_id,
        'from_avatar', (select p.avatar from public.profiles p where p.id = s.from_id), 'from_color', (select p.color from public.profiles p where p.id = s.from_id),
        'to', (select p.display_name from public.profiles p where p.id = s.to_id), 'to_id', s.to_id)
$$;

-- Nabídnout výměnu: p_key = klíč z aplikace (stejný na všech zařízeních; podruhé vrátí původní nabídku s 'dup'), p_give = co dávám
-- ({ f, i, c: [{ id, key }], k: [{ ref, key }] }), p_want = co chci ({ f, i, c: [id], k: [ref] }, prázdné = dárek). Uloží se give i want
-- s náhledem z Hnízda v účtu (c: [{ id, key?, kind, payload }], k: [{ ref, key?, payload }]).
create or replace function public.nest_swap_offer(p_to uuid, p_key text, p_give jsonb, p_want jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.nest_swaps; g jsonb; w jsonb; taken jsonb; wt jsonb; d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if p_to is null or p_key is null or p_key !~ '^[a-z0-9-]{1,60}$' then raise exception 'Neplatná výměna.' using errcode = '22023'; end if;
    g := public.nest_swap_norm(p_give, true);
    w := public.nest_swap_norm(coalesce(p_want, '{}'::jsonb), false);
    select * into s from public.nest_swaps n where n.from_id = uid and n.offer_key = p_key;
    if found then return public.nest_swap_json(s) || jsonb_build_object('dup', true); end if;
    if not public.nest_trade_friends(uid, p_to) then raise exception 'Vyměňovat jde jen s přáteli.' using errcode = 'P0001'; end if;
    if public.nest_swap_empty(g) then raise exception 'Přidej aspoň jednu věc, kterou dáš.' using errcode = 'P0001'; end if;
    -- Stejný zámek jako dary, výměny a burza: jedna věc nemůže odejít dvěma cestami naráz
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
    select * into s from public.nest_swaps n where n.from_id = uid and n.offer_key = p_key;
    if found then return public.nest_swap_json(s) || jsonb_build_object('dup', true); end if;
    if (select count(*) from public.nest_swaps n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d) >= 3 then
        raise exception 'Dnes už jsou nabídnuté všechny 3 výměny. Další zítra.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_swaps n where n.from_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days') >= 5 then
        raise exception 'Najednou jde mít nejvýš 5 nabídek. Počkej na odpověď, nebo některou zruš.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.nest_swaps n where n.to_id = p_to and n.status = 'offered' and n.created_at > now() - interval '7 days') >= 20 then
        raise exception 'Kamarád má moc nabídek. Zkus to později.' using errcode = 'P0001';
    end if;
    taken := public.nest_swap_take(uid, g);
    if taken ? 'error' then raise exception '%', taken ->> 'error' using errcode = 'P0001'; end if;
    if not public.nest_swap_afford(uid, g) then raise exception 'V zásobě nemáš všechno, co dáváš.' using errcode = 'P0001'; end if;
    if not public.nest_swap_empty(w) then
        wt := public.nest_swap_take(p_to, w);
        if wt ? 'error' then
            raise exception '%', case when wt ->> 'what' = 'k' then 'Tahle karta kamaráda se teď vyměnit nedá.' else 'Tenhle tvor kamaráda se teď vyměnit nedá.' end using errcode = 'P0001';
        end if;
        -- Přání si nese náhled tvorů a karet kamaráda (obrázky v nabídce); přijetí je stejně vezme znovu z jeho Hnízda v účtu
        w := wt;
    end if;
    insert into public.nest_swaps (from_id, to_id, offer_key, give, want) values (uid, p_to, p_key, taken, w) returning * into s;
    return public.nest_swap_json(s) || jsonb_build_object('dup', false);
end;
$$;

-- Přijmout výměnu (jen příjemce, jen nabídnutou a neprošlou): p_back = co dávám ({ c: [{ id, key }], k: [{ ref, key }] }, přesně tvorové
-- a karty z přání; peříčka a předměty se berou z přání). Atomicky: zamčený řádek, zámek hráče, ověření obou stran, zápis naráz.
-- Podruhé vrátí týž výsledek (ztracená odpověď, druhé zařízení).
create or replace function public.nest_swap_accept(p_id uuid, p_back jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.nest_swaps; b jsonb; taken jsonb; pw jsonb;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    b := public.nest_swap_norm(coalesce(p_back, '{}'::jsonb) - 'f' - 'i', true);
    select * into s from public.nest_swaps n where n.id = p_id for update;
    if not found or s.to_id <> uid or public.is_blocked(uid, s.from_id) then raise exception 'Výměna neexistuje.' using errcode = 'P0001'; end if;
    if s.status = 'accepted' then return public.nest_swap_json(s); end if;
    if s.status <> 'offered' or s.created_at <= now() - interval '7 days' then raise exception 'Nabídka už neplatí.' using errcode = 'P0001'; end if;
    if not public.nest_trade_friends(uid, s.from_id) then raise exception 'Vyměňovat jde jen s přáteli.' using errcode = 'P0001'; end if;
    if array(select y ->> 'id' from jsonb_array_elements(b -> 'c') y order by 1) is distinct from array(select y ->> 'id' from jsonb_array_elements(s.want -> 'c') y order by 1)
        or array(select y ->> 'ref' from jsonb_array_elements(b -> 'k') y order by 1) is distinct from array(select y ->> 'ref' from jsonb_array_elements(s.want -> 'k') y order by 1) then
        raise exception 'Dát je potřeba přesně to, co kamarád chce.' using errcode = 'P0001';
    end if;
    perform pg_advisory_xact_lock(hashtext('nest_trade:' || uid::text));
    b := b || jsonb_build_object('f', s.want -> 'f', 'i', s.want -> 'i');
    taken := public.nest_swap_take(uid, b);
    if taken ? 'error' then raise exception '%', taken ->> 'error' using errcode = 'P0001'; end if;
    if not public.nest_swap_afford(uid, b) then raise exception 'V zásobě nemáš všechno, co kamarád chce.' using errcode = 'P0001'; end if;
    -- Nabízející: zůstatek po úschově této nabídky nesmí být pod nulou (peříčka a předměty mezitím jinde neutratil)
    pw := public.nest_market_wallet(s.from_id);
    if (pw ->> 'f')::numeric < 0 or exists (select 1 from jsonb_each(public.nest_market_obj(s.give -> 'i')) e where coalesce((pw -> 'i' ->> e.key)::numeric, 0) < 0) then
        raise exception 'Kamarád už nemá všechno, co nabízí. Výměna teď nejde.' using errcode = 'P0001';
    end if;
    update public.nest_swaps set status = 'accepted', back = taken, done_at = now() where id = s.id returning * into s;
    return public.nest_swap_json(s);
end;
$$;

-- Odmítnout (příjemce) nebo zrušit (nabízející) nabídnutou výměnu; úschova se uvolní a aplikace ji vrátí
create or replace function public.nest_swap_close(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.nest_swaps;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    select * into s from public.nest_swaps n where n.id = p_id for update;
    if not found or uid not in (s.from_id, s.to_id) then raise exception 'Výměna neexistuje.' using errcode = 'P0001'; end if;
    if s.status in ('declined', 'cancelled') then return public.nest_swap_json(s); end if;
    if s.status <> 'offered' then raise exception 'Výměna už je hotová.' using errcode = 'P0001'; end if;
    update public.nest_swaps set status = case when uid = s.from_id then 'cancelled' else 'declined' end, done_at = now()
        where id = s.id returning * into s;
    return public.nest_swap_json(s);
end;
$$;

-- Přehled a srovnání: in = nabídky pro mě (platné, ne od blokovaného), out = moje nabídky (60 dní, všechny stavy), acc = výměny, které
-- jsem přijal (60 dní); today = dnes nabídnuté, open = mé otevřené nabídky, limit = nabídek denně
create or replace function public.nest_swap_inbox() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := (now() at time zone 'Europe/Prague')::date;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object(
        'in', coalesce((select jsonb_agg(public.nest_swap_json(n) order by n.created_at) from public.nest_swaps n
            where n.to_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days' and not public.is_blocked(uid, n.from_id)), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(public.nest_swap_json(n) order by n.created_at) from public.nest_swaps n
            where n.from_id = uid and n.created_at > now() - interval '60 days'), '[]'::jsonb),
        'acc', coalesce((select jsonb_agg(public.nest_swap_json(n) order by n.done_at) from public.nest_swaps n
            where n.to_id = uid and n.status = 'accepted' and n.done_at > now() - interval '60 days'), '[]'::jsonb),
        'today', (select count(*) from public.nest_swaps n where n.from_id = uid and (n.created_at at time zone 'Europe/Prague')::date = d),
        'open', (select count(*) from public.nest_swaps n where n.from_id = uid and n.status = 'offered' and n.created_at > now() - interval '7 days'),
        'limit', 3);
end;
$$;

revoke all on function public.nest_swap_norm(jsonb, boolean), public.nest_swap_empty(jsonb), public.nest_swap_card_busy(uuid, text),
    public.nest_swap_take(uuid, jsonb), public.nest_swap_afford(uuid, jsonb), public.nest_swap_json(public.nest_swaps),
    public.nest_market_busy(uuid, text, jsonb), public.nest_market_wallet(uuid), public.nest_card_busy(uuid, text), public.nest_card_item(uuid, text)
    from public, anon, authenticated;
revoke all on function public.nest_swap_offer(uuid, text, jsonb, jsonb), public.nest_swap_accept(uuid, jsonb), public.nest_swap_close(uuid),
    public.nest_swap_inbox() from public, anon;
grant execute on function public.nest_swap_offer(uuid, text, jsonb, jsonb), public.nest_swap_accept(uuid, jsonb), public.nest_swap_close(uuid),
    public.nest_swap_inbox() to authenticated;
-- ===== 69: Výměna čehokoliv mezi přáteli — KONEC BLOKU =====

-- ===== Verze schématu =====
-- 69: výměna čehokoliv mezi přáteli (nest_swaps; nest_swap_offer, nest_swap_accept, nest_swap_close, nest_swap_inbox): peříčka, předměty,
--     tvorové, vejce a karty za cokoliv z toho; zůstatek nest_market_wallet odečte i úschovu výměn, nest_market_busy, nest_card_busy
--     a nest_card_item hlídají tvory a karty v nabídce; export_my_data má i 'hnizdo_vymeny_cehokoliv'.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 69 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
