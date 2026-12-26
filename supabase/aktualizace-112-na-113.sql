-- Aktualizace databáze ze schématu 112 na 113 (přání nových tvorů do Hnízda).
-- Obsahuje jen změny oproti schématu 112: tabulky nest_wishes a nest_wish_states, jejich funkce, export_my_data a verzi (113).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 113.

-- ===== 113: Přání nových tvorů do Hnízda (docs/sovicka/119-prani-tvoru.md) — ZAČÁTEK BLOKU =====
-- Hráč napíše Mudrlantovi až tři tvory, které by v Hnízdě uvítal, vlastními slovy. Správce (dev_admins) vidí přání sečtená podle tvora
-- i s přezdívkami a u tvora nastaví stav: open (čeká), plan (chystá se), done (je ve hře), no (do Hnízda nejde). Hráč svá přání čte
-- a mění jen přes funkce. Že se tvor líhne z vejce, kontroluje aplikace podle dat Biologie (nest-prani.js), poslední slovo má správce.
create table if not exists public.nest_wishes (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles (id) on delete cascade,
    key text not null check (char_length(key) between 2 and 60),
    text text not null check (char_length(text) between 2 and 40),
    created_at timestamptz not null default now(),
    unique (user_id, key)
);
create index if not exists nest_wishes_key on public.nest_wishes (key);
create table if not exists public.nest_wish_states (
    key text primary key check (char_length(key) between 2 and 60),
    status text not null check (status in ('plan', 'done', 'no')),
    admin_id uuid references public.profiles (id) on delete set null,
    updated_at timestamptz not null default now()
);
alter table public.nest_wishes enable row level security;
alter table public.nest_wish_states enable row level security;
revoke all on public.nest_wishes, public.nest_wish_states from public, anon, authenticated;

-- Stejný tvor napsaný s háčky, bez nich, velkými písmeny či s pomlčkou má stejný klíč
create or replace function public.nest_wish_key(p text) returns text
language sql immutable set search_path = public as $$
    select btrim(regexp_replace(translate(normalize(coalesce(p, ''), nfc),
        'áàâäãåąăčćçďđéèêëęěíìîïĺľłňńñóòôöõőøŕřšśșťțúùûüűůýÿžźżÁÀÂÄÃÅĄĂČĆÇĎĐÉÈÊËĘĚÍÌÎÏĹĽŁŇŃÑÓÒÔÖÕŐØŔŘŠŚȘŤȚÚÙÛÜŰŮÝŸŽŹŻABCDEFGHIJKLMNOPQRSTUVWXYZ',
        'aaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzzaaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzzabcdefghijklmnopqrstuvwxyz'),
        '[^a-z0-9]+', ' ', 'g'))
$$;

create or replace function public.nest_wishes_mine() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object('max', 3, 'items', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'text', w.text,
            'status', coalesce(s.status, 'open')) order by w.id)
        from public.nest_wishes w left join public.nest_wish_states s on s.key = w.key where w.user_id = uid), '[]'::jsonb));
end;
$$;

-- Nové přání: do tří se počítají jen přání, která čekají nebo se chystají, takže po splnění je místo na další
create or replace function public.nest_wish_add(p_text text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t text := btrim(regexp_replace(coalesce(p_text, ''), '[[:space:]]+', ' ', 'g')); k text; st text;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform 1 from public.profiles where id = uid for update;
    if not found then raise exception 'Profil neexistuje.' using errcode = '42501'; end if;
    k := public.nest_wish_key(t);
    if char_length(t) not between 2 and 40 or char_length(k) < 2 then raise exception 'Napiš jméno tvora, nejvýš 40 znaků.' using errcode = '22023'; end if;
    if t ~ '[[:cntrl:]<>{}@/\\:;|=]' or t ~ '[][]' then raise exception 'Napiš jen jméno tvora.' using errcode = '22023'; end if;
    if public.slova_spatne(t) then raise exception 'Tohle napsat nejde.' using errcode = '22023'; end if;
    if exists (select 1 from public.nest_wishes w where w.user_id = uid and w.key = k) then raise exception 'Tohle přání už tu máš.' using errcode = '22023'; end if;
    select s.status into st from public.nest_wish_states s where s.key = k;
    if st = 'done' then raise exception 'Tenhle tvor už ve hře je.' using errcode = '22023'; end if;
    if st = 'no' then raise exception 'Tenhle tvor do Hnízda bohužel nejde.' using errcode = '22023'; end if;
    if (select count(*) from public.nest_wishes w left join public.nest_wish_states s on s.key = w.key
        where w.user_id = uid and coalesce(s.status, 'open') in ('open', 'plan')) >= 3 then
        raise exception 'Přání můžeš mít nejvýš tři. Některé nejdřív smaž.' using errcode = '22023';
    end if;
    -- Vyřízených přání si hráč nechá nejvýš sedm posledních, starší zmizí
    delete from public.nest_wishes where id in (select w.id from public.nest_wishes w join public.nest_wish_states s on s.key = w.key
        where w.user_id = uid and s.status in ('done', 'no') order by w.id desc offset 7);
    insert into public.nest_wishes (user_id, key, text) values (uid, k, t);
    return public.nest_wishes_mine();
end;
$$;

create or replace function public.nest_wish_remove(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    delete from public.nest_wishes where id = p_id and user_id = auth.uid();
    return public.nest_wishes_mine();
end;
$$;

-- Přehled pro správce: tvor (nejčastější zápis), kolik hráčů si o něj řeklo, stav a kdo (nejvýš 20 jmen). Čekající napřed, pak podle počtu
create or replace function public.dev_nest_wishes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
    perform public.nest_admin_check();
    return coalesce((select jsonb_agg(x.j order by x.o, x.n desc, x.last desc) from (
        select count(*) n, max(w.created_at) last, case coalesce(max(s.status), 'open') when 'open' then 0 when 'plan' then 1 when 'done' then 2 else 3 end o,
            jsonb_build_object('key', w.key, 'text', mode() within group (order by w.text), 'n', count(*), 'status', coalesce(max(s.status), 'open'),
                'who', to_jsonb((array_agg(jsonb_build_object('id', p.id, 'name', p.display_name) order by w.created_at, w.id))[1:20])) j
        from public.nest_wishes w join public.profiles p on p.id = w.user_id left join public.nest_wish_states s on s.key = w.key
        group by w.key order by o, n desc, last desc limit 300) x), '[]'::jsonb);
end;
$$;

create or replace function public.dev_nest_wish_set(p_key text, p_status text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.nest_admin_check();
begin
    if p_status is null or p_status not in ('open', 'plan', 'done', 'no') then raise exception 'Neznámý stav přání.' using errcode = '22023'; end if;
    if not exists (select 1 from public.nest_wishes where key = p_key) then raise exception 'Tohle přání už neexistuje.' using errcode = '22023'; end if;
    if p_status = 'open' then delete from public.nest_wish_states where key = p_key;
    else insert into public.nest_wish_states (key, status, admin_id) values (p_key, p_status, uid)
        on conflict (key) do update set status = excluded.status, admin_id = excluded.admin_id, updated_at = now();
    end if;
    return public.dev_nest_wishes();
end;
$$;
revoke all on function public.nest_wish_key(text) from public, anon, authenticated;
revoke all on function public.nest_wishes_mine(), public.nest_wish_add(text), public.nest_wish_remove(bigint), public.dev_nest_wishes(), public.dev_nest_wish_set(text, text) from public, anon;
grant execute on function public.nest_wishes_mine(), public.nest_wish_add(text), public.nest_wish_remove(bigint), public.dev_nest_wishes(), public.dev_nest_wish_set(text, text) to authenticated;
-- ===== 113: Přání nových tvorů do Hnízda — KONEC BLOKU =====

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
        'hnizdo_prani', coalesce((select jsonb_agg(jsonb_build_object('tvor', w.text, 'pridano', w.created_at) order by w.id) from public.nest_wishes w where w.user_id = uid), '[]'::jsonb),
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
language sql immutable as $$ select 113 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
