-- Aktualizace databáze ze schématu 110 na 111 (Tajemná otázka: zpětné uznání neprávem odmítnutého dnešního tipu).
-- Obsahuje jen změny oproti schématu 110: funkci mystery_guess a verzi schématu (111). Stávající data se nemění.
-- Po spuštění: select schema_version(); musí vrátit 111.

-- Tip idx (od 0) na dnešní tajemnou otázku; for_day = den, pro který aplikace otázku vybrala (po půlnoci už neplatí);
-- clues = kolik nápověd hráč při tipu viděl. Stejný tip poslaný znovu (ztracená odpověď serveru) nic nezmění; jiný server odmítne.
create or replace function public.mystery_guess(for_day date, idx integer, is_correct boolean, clues integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.mystery_now(); d date := public.mystery_today(); r public.mystery_results; seen integer; gained integer;
begin
    if uid is null then raise exception 'Přihlas se.' using errcode = '42501'; end if;
    if for_day is distinct from d then raise exception 'Tahle tajemná otázka už skončila. Dnes je nová.' using errcode = '22023'; end if;
    if idx is null or idx < 0 or idx > 2 or is_correct is null or clues is null or clues < 1 or clues > 8 then raise exception 'Neplatný tip.' using errcode = '22023'; end if;
    -- Nápovědy: aspoň tolik, kolik jich bylo vidět před 10 minutami (pozdě odeslaný tip si nepřisvojí dřívější čas)
    seen := greatest(clues, public.mystery_clues_at(t - interval '10 minutes'));
    select * into r from public.mystery_results where user_id = uid and day = d for update;
    if r.calls >= 40 then raise exception 'Příliš mnoho pokusů o uložení tipu. Zkus to zítra.' using errcode = '22023'; end if;
    if idx < coalesce(r.guesses, 0) then
        -- Opakované odeslání: poslední tip se shoduje (správně / špatně), dřívější tipy jsou vždy špatné
        if (idx = r.guesses - 1 and r.solved = is_correct) or (idx < r.guesses - 1 and not is_correct) then
            update public.mystery_results set calls = calls + 1 where user_id = uid and day = d returning * into r;
            return public.mystery_json(r, d);
        end if;
        -- Schéma 111: tip, který starší verze aplikace neprávem odmítla (Hubbleův teleskop), nová uzná zpětně. Platí s nápovědami,
        -- které hráč při tipu viděl, nejvýš s počtem u posledního uloženého tipu; pozdější tipy odpadnou.
        if is_correct and not r.solved then
            seen := least(clues, r.clues);
            update public.mystery_results m set guesses = idx + 1, solved = true, clues = seen, points = greatest(1, 11 - seen - idx),
                solved_at = r.last_at, calls = m.calls + 1
            where m.user_id = uid and m.day = d returning * into r;
            return public.mystery_json(r, d);
        end if;
        raise exception 'Tenhle tip už máš uložený.' using errcode = '22023';
    end if;
    if r.solved then raise exception 'Tajemnou otázku už máš vyřešenou.' using errcode = '22023'; end if;
    if coalesce(r.guesses, 0) >= 3 then raise exception 'Tipy na dnešek došly.' using errcode = '22023'; end if;
    if idx > coalesce(r.guesses, 0) then raise exception 'Nejdřív se musí uložit předchozí tip.' using errcode = '22023'; end if;
    gained := case when is_correct then greatest(1, 11 - seen - idx) else 0 end;
    if r.user_id is null then
        -- První tip dne založí řádek (souběžný první tip z druhého zařízení skončí chybou porušení klíče a aplikace stav načte znovu)
        insert into public.mystery_results (user_id, day, guesses, solved, clues, points, solved_at, last_at, calls)
        values (uid, d, 1, is_correct, seen, gained, case when is_correct then t end, t, 1)
        returning * into r;
    else
        update public.mystery_results set
            guesses = idx + 1,
            solved = is_correct,
            clues = seen,
            points = gained,
            solved_at = case when is_correct then t end,
            last_at = t,
            calls = calls + 1
        where user_id = uid and day = d
        returning * into r;
    end if;
    return public.mystery_json(r, d);
end;
$$;

-- 111: Tajemná otázka uzná zpětně dnešní tip, který starší verze aplikace neprávem odmítla (mystery_guess), viz
--     docs/sovicka/117-bezne-nazvy.md.
create or replace function public.schema_version() returns integer
language sql immutable as $$ select 111 $$;
revoke all on function public.schema_version() from public, anon;
grant execute on function public.schema_version() to authenticated;
