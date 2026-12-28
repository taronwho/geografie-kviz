-- Aktualizace databáze ze schématu 124 na 125 (převod hry ze staré adresy na mudrlant.eu, docs/sovicka/158-prevod-na-novou-adresu.md).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 124: nový blok 125 (tabulka prenosy, funkce prenos_* a jejich oprávnění, hodinový úklid přes pg_cron) a verzi schématu (125).
-- Stávající data se nemění. Po spuštění: select schema_version(); musí vrátit 125.

-- ===== 125: Převod hry na novou adresu (docs/sovicka/158-prevod-na-novou-adresu.md) — ZAČÁTEK BLOKU =====
-- Postup hráče je v úložišti prohlížeče pod starou adresou a nová se k němu nedostane. Telefon ho proto zabalí, zašifruje klíčem z kódu
-- převodu a na 48 hodin sem odloží. Server zná jen otisk kódu (id), kód ani klíč nikdy, takže balík nepřečte. Potřebuje ho i hráč bez účtu,
-- funkce proto smí volat i nepřihlášený (anon). K tabulce se nikdo nedostane přímo.
-- data = zašifrovaný balík (po vypršení se smaže), taken_at = nová adresa hru převzala (řádek bez dat zůstane 90 dní, ať se to stará
-- adresa dozví i později), uploads = kolikrát se balík pod stejným kódem uložil.
create table if not exists public.prenosy (
    id text primary key check (id ~ '^[0-9a-f]{64}$'),
    data bytea,
    size integer not null default 0 check (size between 0 and 3145728),
    uploads integer not null default 1,
    created_at timestamptz not null default now(),
    saved_at timestamptz not null default now(),
    expires_at timestamptz not null default now() + interval '48 hours',
    taken_at timestamptz
);
-- Šifrovaná data se už zmenšit nedají
alter table public.prenosy alter column data set storage external;
create index if not exists prenosy_expires on public.prenosy (expires_at);
alter table public.prenosy enable row level security;
revoke all on public.prenosy from public, anon, authenticated;

create or replace function public.prenos_ms(p_at timestamptz) returns bigint
language sql immutable set search_path = public as $$ select (extract(epoch from p_at) * 1000)::bigint $$;

-- Úklid: prošlý balík se smaže hned, z převzatého zůstane na 90 dní jen řádek bez dat
create or replace function public.prenos_uklid() returns void
language plpgsql security definer set search_path = public as $$
begin
    delete from public.prenosy where expires_at < now() and (taken_at is null or taken_at < now() - interval '90 days');
    update public.prenosy set data = null, size = 0 where expires_at < now() and data is not null;
end;
$$;

-- Uloží balík (base64). Stejný kód ho přepíše novějším a platnost začne znovu. Vrací { ok, do } nebo { ok: false, duvod }:
-- tvar = nejde o balík převodu, velke = přes 3 MB, prevzato = hra už je na nové adrese (nic se nepřepíše), casto = moc uložení pod jedním
-- kódem, plno = vyčerpané místo nebo počet nových balíků za den. Stropy: všechny balíky dohromady 60 MB, 2000 nových za 24 hodin, ať nejde
-- veřejným klíčem zaplnit databázi
create or replace function public.prenos_ulozit(p_id text, p_data text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    was public.prenosy;
    raw bytea;
    until timestamptz := now() + interval '48 hours';
begin
    if p_id is null or p_id !~ '^[0-9a-f]{64}$' or p_data is null then return jsonb_build_object('ok', false, 'duvod', 'tvar'); end if;
    if length(p_data) > 4194304 then return jsonb_build_object('ok', false, 'duvod', 'velke'); end if;
    begin
        raw := decode(p_data, 'base64');
    exception when others then return jsonb_build_object('ok', false, 'duvod', 'tvar');
    end;
    if octet_length(raw) > 3145728 then return jsonb_build_object('ok', false, 'duvod', 'velke'); end if;
    -- Začátek balíku (prenos.js): písmena MP a verze 1, za nimi příznak, 12 bajtů a aspoň podpis šifry
    if octet_length(raw) < 33 or get_byte(raw, 0) <> 77 or get_byte(raw, 1) <> 80 or get_byte(raw, 2) <> 1 then return jsonb_build_object('ok', false, 'duvod', 'tvar'); end if;
    perform public.prenos_uklid();
    -- Stropy se počítají po jednom, ať je souběžná uložení neobejdou
    perform pg_advisory_xact_lock(hashtext('prenos_ulozit'));
    select * into was from public.prenosy where id = p_id;
    if was.taken_at is not null then return jsonb_build_object('ok', false, 'duvod', 'prevzato', 'prevzato', public.prenos_ms(was.taken_at)); end if;
    if was.id is not null and was.uploads >= 200 then return jsonb_build_object('ok', false, 'duvod', 'casto'); end if;
    if (select coalesce(sum(size), 0) from public.prenosy where id <> p_id) + octet_length(raw) > 62914560
        or (was.id is null and (select count(*) from public.prenosy where created_at > now() - interval '24 hours') >= 2000) then
        return jsonb_build_object('ok', false, 'duvod', 'plno');
    end if;
    insert into public.prenosy as p (id, data, size, expires_at) values (p_id, raw, octet_length(raw), until)
    on conflict (id) do update set data = excluded.data, size = excluded.size, expires_at = excluded.expires_at, saved_at = now(), uploads = p.uploads + 1;
    return jsonb_build_object('ok', true, 'do', public.prenos_ms(until));
end;
$$;

-- Balík pro novou adresu, do vypršení kolikrát je potřeba (na iPhonu nejdřív Safari, pak ikona na ploše). null = neznámý nebo prošlý kód
create or replace function public.prenos_vyzvednout(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('data', translate(encode(p.data, 'base64'), E'\n', ''), 'ulozeno', public.prenos_ms(p.saved_at), 'do', public.prenos_ms(p.expires_at))
    from public.prenosy p where p.id = p_id and p.data is not null and p.expires_at > now()
$$;

-- Nová adresa hru převzala. true = ví se o tom, false = takový převod není
create or replace function public.prenos_potvrdit(p_id text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    update public.prenosy set taken_at = coalesce(taken_at, now()) where id = p_id;
    return found;
end;
$$;

-- Stav pro starou adresu: { platne: dá se ještě vyzvednout, do, prevzato: kdy, nebo null }. null = neznámý převod. Aplikace podle odpovědi
-- pozná i to, že databáze převod umí (starší odpoví 404)
create or replace function public.prenos_stav(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('platne', p.data is not null and p.expires_at > now(), 'do', public.prenos_ms(p.expires_at), 'prevzato', public.prenos_ms(p.taken_at))
    from public.prenosy p where p.id = p_id
$$;

revoke all on function public.prenos_ms(timestamptz), public.prenos_uklid() from public, anon, authenticated;
revoke all on function public.prenos_ulozit(text, text), public.prenos_vyzvednout(text), public.prenos_potvrdit(text), public.prenos_stav(text) from public, anon, authenticated;
grant execute on function public.prenos_ulozit(text, text), public.prenos_vyzvednout(text), public.prenos_potvrdit(text), public.prenos_stav(text) to anon, authenticated;
-- Úklid každou hodinu přes pg_cron, ať balík zmizí po 48 hodinách, i když nikdo další nic nepřevádí
do $$ begin
    if to_regnamespace('cron') is not null then execute $q$select cron.schedule('prenos-uklid', '17 * * * *', 'select public.prenos_uklid()')$q$; end if;
exception when others then raise notice 'Úklid převodů se do pg_cron nezapsal: %', sqlerrm;
end $$;
-- ===== 125: Převod hry na novou adresu — KONEC BLOKU =====

create or replace function public.schema_version() returns integer
language sql immutable as $$ select 125 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
