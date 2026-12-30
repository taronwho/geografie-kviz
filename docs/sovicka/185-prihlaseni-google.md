## 185. Přihlášení přes Google rovnou na adresu hry (30. 12. 2026)

Nové hráčce přišel od Googlu e-mail, že sdílí data se službou `huddetwgroskdhozlkcf.supabase.co`. Google v něm píše adresu, na kterou se po přihlášení vrací, a to byla adresa databáze. Přihlášení proto umí jít z Googlu rovnou na `https://mudrlant.eu/app/`.

### Jak to funguje

1. `login()` v `auth.js` zkontroluje, jestli je adresa hry v `config.js` `google.adresy`. Když není, jde se postaru přes Supabase.
2. Hra pošle hráče do Googlu (`response_type=id_token`). Do `sessionStorage` `mudrlant.prihlaseni` si uloží `state` a `nonce` na jedno použití, nejvýš na 30 minut. Google dostane jen otisk `nonce`.
3. Google vrátí hráče do hry s potvrzením (`id_token`) za znakem `#`. Hra ho z adresy hned smaže.
4. Když sedí `state`, hra vymění potvrzení v Supabase (`/auth/v1/token?grant_type=id_token`) za stejnou relaci jako dřív. Účet, postup i přátelé zůstávají, protože Supabase pozná hráče podle účtu Google.

Cizí, stará nebo opakovaná odpověď se nepoužije a hráč uvidí „Přihlášení se nepodařilo dokončit. Zkus to prosím znovu.“

### Drobné zobrazení po návratu

Kdo má v Chromu pro Google zapnutou verzi webu pro počítač, tomu prohlížeč po návratu nechal i hru zmenšenou (hlášení uživatele 30. 12. 2026). `auth.js` (`freshView`) to pozná podle šířky okna proti šířce displeje a po uloženém přihlášení načte hru jednou znovu. Chování Chromu nejde v kontejneru vyzkoušet, ověřuje se na telefonu.

### Zapnutí

Zapnuto 30. 12. 2026 pro `https://mudrlant.eu/app/` (Google adresu přijímá, ověřeno). Postup pro další adresu:

Dokud adresa není v Google Cloud mezi **Authorized redirect URIs**, Google by hlásil `redirect_uri_mismatch`. Pořadí je proto pevné:

1. Google Cloud → projekt Mudrlant → **Google Auth Platform** → **Clients** → `Mudrlant web` → **Authorized redirect URIs** → přidat `https://mudrlant.eu/app/` (i s lomítkem na konci) a uložit. Dosavadní adresa Supabase tam zůstane, používá ji stará adresa hry.
2. Přidat `https://mudrlant.eu/app/` do `google.adresy` v `config.js` a nasadit.
3. Zkusit přihlášení na `https://mudrlant.eu/app/`. Návrat k původnímu způsobu = prázdné `google.adresy`.

Test: `tests/auth-google.test.js`.
