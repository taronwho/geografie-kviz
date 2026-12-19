-- Aktualizace databáze ze schématu 75 na 76 (tematický víkend každý víkend).
-- Celý supabase/schema.sql je přes 1 MB a SQL Editor v Supabase ho odmítne („Query is too large“). Tenhle soubor obsahuje jen změny
-- oproti schématu 75 (vyjmuto ze schema.sql): blok 76 (Víkendový kvíz každý víkend od 25. 12. 2026) a verzi schématu.
-- Spouští se jen na databázi se schématem 75 (nejdřív aktualizace-74-na-75.sql); jde spustit i opakovaně.
-- Po spuštění: select schema_version(); musí vrátit 76.

-- ===== 76: Tematický víkend každý víkend (docs/sovicka/54-vikendovy-kviz.md) — ZAČÁTEK BLOKU =====
-- Přání hráče 19. 12. 2026: tematický víkend každý víkend, ne jen každý druhý. Od pátku 25. 12. 2026 má téma každý víkend
-- (weekend.js EVERY_FROM): sudé víkendy od 2. 1. 2026 dál jako dosud (ohlášená témata se nemění), liché nově mají své téma. Víkendový
-- kvíz tak běží každý víkend od pátku 18:00 do neděle 24:00 pražského času. Pravidlo dne je teď na jednom místě (weekend_quiz_day_ok);
-- weekend_quiz_friday a weekend_quiz_board_friday z bloku 73 se jen přepíšou. Jde spustit opakovaně.
create or replace function public.weekend_quiz_day_ok(f date) returns boolean
language sql immutable set search_path = public as $$
    select f is not null and extract(isodow from f) = 5 and f >= date '2026-12-18'
        and (f >= date '2026-12-25' or ((f - date '2026-01-02') / 7) % 2 = 0)
$$;
create or replace function public.weekend_quiz_friday() returns date
language plpgsql stable set search_path = public as $$
declare
    t timestamp := coalesce(nullif(current_setting('mudrlant.test_now', true), '')::timestamptz, now()) at time zone 'Europe/Prague';
    dow integer := extract(isodow from t)::integer;
    f date;
begin
    if dow = 5 and extract(hour from t) >= 18 then f := t::date;
    elsif dow = 6 then f := t::date - 1;
    elsif dow = 7 then f := t::date - 2;
    else return null;
    end if;
    if not public.weekend_quiz_day_ok(f) then return null; end if;
    return f;
end;
$$;
create or replace function public.weekend_quiz_board_friday(for_friday date) returns date
language plpgsql stable set search_path = public as $$
declare f date := coalesce(for_friday, public.weekend_quiz_friday()); t timestamptz := coalesce(nullif(current_setting('mudrlant.test_now', true), '')::timestamptz, now());
begin
    if f is null then raise exception 'Víkendový kvíz teď není.' using errcode = '22023'; end if;
    if not public.weekend_quiz_day_ok(f) or (f + time '18:00') at time zone 'Europe/Prague' > t then
        raise exception 'Pořadí tohohle víkendu není.' using errcode = '22023';
    end if;
    return f;
end;
$$;
revoke all on function public.weekend_quiz_day_ok(date), public.weekend_quiz_friday(), public.weekend_quiz_board_friday(date) from public, anon, authenticated;
-- ===== 76: Tematický víkend každý víkend — KONEC BLOKU =====

-- 76: tematický víkend každý víkend od 25. 12. 2026 (weekend_quiz_day_ok; weekend_quiz_friday a weekend_quiz_board_friday ho používají).
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 76 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
