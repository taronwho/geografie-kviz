// SQL testy zakládají hráče vložením do auth.users se jménem ve full_name a pak je podle něj poznávají. Server od schématu 141 jméno z Googlu
// nepoužije (nový účet je „Hráč 1234“), takže test si přezdívku nastaví sám, jako by ji hráč hned vybral. Vkládá se do bootstrapu testu
// za tabulku auth.users.
module.exports = `
create function auth.test_jmeno() returns trigger language plpgsql security definer set search_path = public as $j$
begin
    if new.raw_user_meta_data ->> 'full_name' is not null then
        update public.profiles set display_name = public.unique_display_name(new.raw_user_meta_data ->> 'full_name') where id = new.id;
    end if;
    return new;
end $j$;
create trigger zz_test_jmeno after insert on auth.users for each row execute function auth.test_jmeno();`;
