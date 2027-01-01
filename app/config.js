// Připojení k Supabase (přihlášení a později multiplayer). Obě hodnoty jsou veřejné (publishable / anon klíč je určený pro prohlížeč,
// o přístupu k datům rozhodují pravidla řádků v databázi), takže patří do repozitáře. Prázdné = hra běží bez účtů jako dosud.
// Postup nastavení: docs/SUPABASE.md
window.MUDRLANT_CONFIG = {
    supabaseUrl: 'https://huddetwgroskdhozlkcf.supabase.co',
    supabaseAnonKey: 'sb_publishable_ydolJfZPZZcpOKU9sqIlIw_kE82qS7y',   // klíč „Publishable key“ (sb_publishable_…) nebo starý „anon“
    // Veřejný klíč VAPID pro upozornění (npx web-push generate-vapid-keys, viz docs/SUPABASE.md). Je veřejný; soukromý patří jen do GitHub secrets. Prázdný = upozornění vypnutá.
    vapidPublicKey: 'BOsOLUS_Df4mPMUHeLdPdDNVJH_ttdS2dLh7PslUdbaWnS0QgGZFGQIs2F88aWNT-ZGvDEgfwXN-d5_cYmbROpg',
    // Přihlášení přes Google rovnou na adresu hry (docs/sovicka/185-prihlaseni-google.md). Google pak hráči ukáže mudrlant.eu místo adresy databáze.
    // klient = veřejné ID klienta z Google Cloud (stejné jako v Supabase). adresy = adresy hry, které jsou v Google Cloud mezi Authorized redirect URIs.
    // Adresa, která tu chybí, se přihlašuje postaru přes Supabase.
    google: { klient: '15036628511-lrn3ck0pdenlvrdsk1s4hunpp08f5bb9.apps.googleusercontent.com', adresy: ['https://mudrlant.eu/app/'] },
    // Stěhování hry na novou adresu (docs/sovicka/158-prevod-na-novou-adresu.md). Stejný kód běží na obou adresách a podle nich pozná, co má dělat.
    // stupen: 'vypnuto' = hráč nevidí nic, 'zkouska' = jen vývojářský režim nebo adresa s ?prevod=zkouska, 'vsem' = nabídka každému.
    // Zapíná se až s databází od schématu 125 a s novou adresou povolenou v Supabase (Authentication, URL Configuration).
    prenos: { stupen: 'vsem', stara: 'https://taronwho.github.io/geografie-kviz/app/', nova: 'https://mudrlant.eu/app/' }
};
