-- Aktualizace databáze ze schématu 113 na 114 (přání i tvorů, kteří už ve hře jsou).
-- Obsahuje celý změněný blok 113 (stav u každého přání zvlášť, tabulka nest_wish_states se převede a zruší) a verzi (114).
-- Přání hráčů i nastavené stavy zůstanou. Po spuštění: select schema_version(); musí vrátit 114.

-- ===== 113: Přání tvorů do Hnízda, od schématu 114 i těch, kteří už ve hře jsou (docs/sovicka/119-prani-tvoru.md) — ZAČÁTEK BLOKU =====
-- Hráč napíše Mudrlantovi až tři tvory, které by v Hnízdě uvítal, vlastními slovy. Správce (dev_admins) vidí přání sečtená podle tvora
-- i s přezdívkami a nastaví stav všem, nebo jednomu hráči: open (čeká), plan (chystá se), done (splněno), no (nejde). Hráč svá přání čte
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
-- Stav má každé přání zvlášť (schéma 114), ve schématu 113 byl společný pro tvora
alter table public.nest_wishes add column if not exists status text not null default 'open' check (status in ('open', 'plan', 'done', 'no'));
do $$
begin
    if to_regclass('public.nest_wish_states') is not null then
        update public.nest_wishes w set status = s.status from public.nest_wish_states s where s.key = w.key;
        drop table public.nest_wish_states;
    end if;
end $$;
alter table public.nest_wishes enable row level security;
revoke all on public.nest_wishes from public, anon, authenticated;

-- Stejný tvor napsaný s háčky, bez nich, velkými písmeny či s pomlčkou má stejný klíč
create or replace function public.nest_wish_key(p text) returns text
language sql immutable set search_path = public as $$
    select btrim(regexp_replace(translate(normalize(coalesce(p, ''), nfc),
        'áàâäãåąăčćçďđéèêëęěíìîïĺľłňńñóòôöõőøŕřšśșťțúùûüűůýÿžźżÁÀÂÄÃÅĄĂČĆÇĎĐÉÈÊËĘĚÍÌÎÏĹĽŁŇŃÑÓÒÔÖÕŐØŔŘŠŚȘŤȚÚÙÛÜŰŮÝŸŽŹŻABCDEFGHIJKLMNOPQRSTUVWXYZ',
        'aaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzzaaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzzabcdefghijklmnopqrstuvwxyz'),
        '[^a-z0-9]+', ' ', 'g'))
$$;

-- Uzávěrka přání (přání uživatele): do 30. 12. 2026 23:59 pražského času, vrací první okamžik po ní
create or replace function public.nest_wish_until() returns timestamptz
language sql immutable set search_path = public as $$ select timestamptz '2026-12-30 23:00:00+00' $$;

create or replace function public.nest_wishes_mine() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    return jsonb_build_object('max', 3, 'open', now() < public.nest_wish_until(), 'items', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'text', w.text,
            'status', w.status) order by w.id)
        from public.nest_wishes w where w.user_id = uid), '[]'::jsonb));
end;
$$;

-- Nové přání jen do uzávěrky a celkem tři na hráče (i se splněnými), místo dostane zpět jen za přání, které nejde
create or replace function public.nest_wish_add(p_text text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t text := btrim(regexp_replace(coalesce(p_text, ''), '[[:space:]]+', ' ', 'g')); k text;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    perform 1 from public.profiles where id = uid for update;
    if not found then raise exception 'Profil neexistuje.' using errcode = '42501'; end if;
    if now() >= public.nest_wish_until() then raise exception 'Přání se psala do 30. prosince 23:59.' using errcode = '22023'; end if;
    k := public.nest_wish_key(t);
    if char_length(t) not between 2 and 40 or char_length(k) < 2 then raise exception 'Napiš jméno tvora, nejvýš 40 znaků.' using errcode = '22023'; end if;
    if t ~ '[[:cntrl:]<>{}@/\\:;|=]' or t ~ '[][]' then raise exception 'Napiš jen jméno tvora.' using errcode = '22023'; end if;
    if public.slova_spatne(t) then raise exception 'Tohle napsat nejde.' using errcode = '22023'; end if;
    if exists (select 1 from public.nest_wishes w where w.user_id = uid and w.key = k and w.status <> 'no') then raise exception 'Tohle přání už tu máš.' using errcode = '22023'; end if;
    if (select count(*) from public.nest_wishes w where w.user_id = uid and w.status <> 'no') >= 3 then
        raise exception 'Přání můžeš mít nejvýš tři. Některé nejdřív smaž.' using errcode = '22023';
    end if;
    -- Přání, která nejdou, si hráč nechá nejvýš sedm posledních, starší zmizí
    delete from public.nest_wishes where user_id = uid and key = k;
    delete from public.nest_wishes where id in (select w.id from public.nest_wishes w where w.user_id = uid and w.status = 'no' order by w.id desc offset 7);
    -- Chystaný tvor se chystá i pro dalšího hráče
    insert into public.nest_wishes (user_id, key, text, status)
        values (uid, k, t, case when exists (select 1 from public.nest_wishes w where w.key = k and w.status = 'plan') then 'plan' else 'open' end);
    return public.nest_wishes_mine();
end;
$$;

create or replace function public.nest_wish_remove(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    delete from public.nest_wishes where id = p_id and user_id = auth.uid() and status <> 'done';
    return public.nest_wishes_mine();
end;
$$;

-- Přehled pro správce: tvor a stav (nejčastější zápis), kolik hráčů si o něj řeklo a kdo (nejvýš 20 jmen). Čekající napřed, pak podle počtu
create or replace function public.dev_nest_wishes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
    perform public.nest_admin_check();
    return coalesce((select jsonb_agg(x.j order by x.o, x.n desc, x.last desc) from (
        select count(*) n, max(w.created_at) last, array_position(array['open', 'plan', 'done', 'no'], w.status) o,
            jsonb_build_object('key', w.key, 'text', mode() within group (order by w.text), 'n', count(*), 'status', w.status,
                'who', to_jsonb((array_agg(jsonb_build_object('id', p.id, 'name', p.display_name) order by w.created_at, w.id))[1:20])) j
        from public.nest_wishes w join public.profiles p on p.id = w.user_id
        group by w.key, w.status order by 3, 1 desc, 2 desc limit 300) x), '[]'::jsonb);
end;
$$;

-- p_from = jen přání v tomto stavu (řádek přehledu), p_user = jen jeden hráč
drop function if exists public.dev_nest_wish_set(text, text);
create or replace function public.dev_nest_wish_set(p_key text, p_status text, p_from text default null, p_user uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    perform public.nest_admin_check();
    if p_status is null or p_status not in ('open', 'plan', 'done', 'no') then raise exception 'Neznámý stav přání.' using errcode = '22023'; end if;
    update public.nest_wishes set status = p_status where key = p_key and (p_from is null or status = p_from) and (p_user is null or user_id = p_user);
    if not found then raise exception 'Tohle přání už neexistuje.' using errcode = '22023'; end if;
    return public.dev_nest_wishes();
end;
$$;
revoke all on function public.nest_wish_key(text), public.nest_wish_until() from public, anon, authenticated;
revoke all on function public.nest_wishes_mine(), public.nest_wish_add(text), public.nest_wish_remove(bigint), public.dev_nest_wishes(), public.dev_nest_wish_set(text, text, text, uuid) from public, anon;
grant execute on function public.nest_wishes_mine(), public.nest_wish_add(text), public.nest_wish_remove(bigint), public.dev_nest_wishes(), public.dev_nest_wish_set(text, text, text, uuid) to authenticated;
-- ===== 113: Přání tvorů do Hnízda — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 114 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
