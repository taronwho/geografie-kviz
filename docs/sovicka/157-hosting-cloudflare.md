## 157. Druhá adresa hry: https://mudrlant.eu na Cloudflare (28. 12. 2026)

### 157.1 Co to je

Hra poběží souběžně na dvou adresách se stejnou verzí: dosavadní https://taronwho.github.io/geografie-kviz/app/ (GitHub Pages) a nová
https://mudrlant.eu/app/ (Cloudflare Workers, tarif zdarma). Obě vznikají v jednom běhu `pages.yml` z téže složky `_site`, `CACHE_NAME` je
stejný. Bez secrets `CLOUDFLARE_API_TOKEN` a `CLOUDFLARE_ACCOUNT_ID` se kroky pro Cloudflare přeskočí a nasazuje se jen GitHub Pages.

Postup uložený v zařízení (bez účtu) patří k adrese, prohlížeč ho mezi adresami nesdílí. Proto hra nesmí být na žádné třetí adrese:
`www.mudrlant.eu` jen přesměruje a adresy `workers.dev` i náhledové jsou vypnuté.

### 157.2 Rozdělení na díly (`scripts/cloudflare-web.js`)

Cloudflare dovolí zdarma 20 000 souborů na jeden Worker (soubor do 25 MB, stahování souborů bez limitu, 100 Workerů na účet). Web má přes
41 tisíc souborů, z toho 29,5 tisíce jsou barvy tvorů. Proto je rozdělený na víc Workerů jen se soubory, bez jediného řádku kódu. Každý má
na téže doméně svou trasu (route), takže pro prohlížeč je to jeden web a adresy v aplikaci se nemění.

| Worker | Co má | Souborů 28. 12. 2026 |
| --- | --- | --- |
| `mudrlant-js` | `/app/js/*`, `/app/styl-*` (balíky z oddílu 140) | 89 |
| `mudrlant-hnizdo` | `/app/icons/hnizdo/*` kromě barev | 5 653 |
| `mudrlant-barvy-1` až `-8` | `/app/icons/hnizdo/barvy/hnizdo-<písmeno>*` | 2 963 až 4 377 |
| `mudrlant-hlavni` | všechno ostatní, vlastní doména `mudrlant.eu` | 6 173 |
| `mudrlant-www` | přesměrování z `www.mudrlant.eu` | 1 |
| `mudrlant-fakt` | `/app/data/fakt.json` (nasazuje `fakt.yml`) | 1 |

- Trasa má podle dokumentace Cloudflare přednost před vlastní doménou a z více tras vyhrává ta nejpřesnější.
- Základní vrstvy tvorů mají vlastní díl, protože jich přibývá s každým druhem. Hlavní díl by jinak začínal na 11 826 souborech.
- Skripty mají vlastní díl, aby byly na místě dřív než stránka, která je chce. Pořadí je díly, hlavní, www (`poradi.txt`). Když se některý
  díl nenasadí, hlavní zůstane na předchozí verzi.
- Soubory se nekopírují, jsou to pevné odkazy do `_site`. Nově se zapisuje jen `index.html` a `precache.json`.
- V `app/index.html` a v kořenovém `index.html` se `og:url`, `og:image` a `twitter:image` přepíšou na mudrlant.eu a přidá se `canonical`.
  Otisk stránky v `precache.json` se přepočítá, jinak by ji service worker při instalaci stahoval dvakrát.

Hlídače, které nasazení na Cloudflare zastaví: díl nad 18 000 souborů, soubor nad 25 MB, obrázek v `barvy/`, jehož název nepatří do žádného
dílu, a stránka bez svých balíků. Od 12 000 souborů v dílu přijde varování. Test hlídá počty barev už v repozitáři.

### 157.3 Adresy, hlavičky a mezipaměť

- `html_handling: none`: každý soubor má přesně svou adresu a vrací 200 (`/app/index.html`, `/app/soukromi.html`, `/app/sw.js`). Výchozí
  nastavení by `/app/soukromi.html` přesměrovalo na `/app/soukromi` a přesměrovaná odpověď by rozbila předběžnou mezipaměť service workeru.
  `/app/` doplňuje pravidlo v `_redirects`. Neznámá adresa vrací 404.
- `/` a `/index.html` přesměrují na `/app/`, `www.mudrlant.eu` na `mudrlant.eu`, vždy i s parametry (`?vyzva=KÓD`).
- Hlavičky na všem: CSP (bere se z metaznačky v nasazované stránce a přidá `frame-ancestors 'none'`, takže se nerozejdou), `nosniff`,
  `Referrer-Policy`, `Permissions-Policy` (fotoaparát, mikrofon, poloha, platby a USB vypnuté, hra je nepoužívá) a HSTS na půl roku bez
  poddomén a bez zápisu do prohlížečů (preload), aby šlo z domény kdykoli odejít.

Mezipaměť prohlížeče:

| Soubory | Cache-Control | Proč |
| --- | --- | --- |
| balíky `js/<číslo>-<otisk>.js` a `styl-<otisk>.css` právě nasazené verze | rok, `immutable` | název se mění s obsahem |
| `index.html`, `soukromi.html`, `licence.html` | `no-cache, no-transform` | vždy čerstvé, Cloudflare do nich nic nevloží |
| `sw.js`, `version.json`, `precache.json`, `obrazky.bin`, `fakt.json` | `no-cache` | vždy čerstvé |
| ostatní | výchozí `max-age=0, must-revalidate` | viz níž |

- `no-cache` znamená „zeptej se serveru, než to použiješ“. Nezměněný soubor vrátí jen krátké 304. `no-store` by dával stejnou čerstvost, ale
  stahoval by se vždy celý obsah a prohlížeč by stránku nedržel pro návrat zpět.
- Rok dostávají jen přesné názvy, ne `/app/js/*`. Pravidlo v `_headers` platí i pro odpověď 404 (ověřeno): během nasazení může server, který
  novou verzi ještě nemá, vrátit na nový balík 404 a prohlížeč by si ji pamatoval rok. Hra by se v takovém telefonu nespustila.
- Obrázky a data mají ověření místo dnešních 10 minut na GitHub Pages. Service worker stahuje soubory aplikace s `no-cache`, takže mu delší
  doba nic nepřináší, a obrázky si drží sám. Obrázek stahovaný poprvé (`imageFirst`) ale bere běžnou mezipaměť prohlížeče: do 10 minut po
  nasazení mohl dostat starou podobu a uložit ji jako novou až do dalšího nasazení. S ověřením se to stát nemůže.
- Vyzkoušeno místně: při aktualizaci na novou verzi se nezměněné soubory vzaly z předchozí mezipaměti a překreslený obrázek se ukázal hned.

Díly se nenasadí v jediném okamžiku, mezi prvním a hlavním jsou jednotky minut. Nové obrázky a skripty už tam jsou, stránka je ještě stará,
to nevadí. Kdyby se zrovna mazal obrázek z předběžného seznamu, nedoběhne v tu chvíli instalace staré verze a prohlížeč ji zkusí později.

### 157.4 Když přibudou druhy

Nic. Nový druh padne do dílu podle prvního písmene sám. Tabulka `DILY` je pevná a písmena se mezi díly nepřesouvají: trasa smí patřit jen
jednomu Workeru a přesun by nasazení zastavil.

Když běh varuje, že díl má přes 12 000 souborů (nebo spadne test), přidá se **na začátek** `DILY` nový díl s delším začátkem, stávající řádky
zůstanou. Příklad pro přeplněné „s“:

```js
{ jmeno: 'barvy-9', cesty: [BARVY + 'sk', BARVY + 'sl', BARVY + 'so'] },
```

Delší trasa má přednost, takže nic nekoliduje, a díky místu na začátku se nový díl nasadí dřív, než soubory zmizí ze starého. Stejně jde
oddělit část hlavního dílu, třeba `app/icons/avatars/`.

### 157.5 Denní zajímavost

`fakt.yml` zapisuje `app/data/fakt.json` jen do gh-pages. Druhá úloha téhož běhu ho odtud vezme a nasadí jako malý Worker `mudrlant-fakt` na
trasu `/app/data/fakt.json*`. Běží čtyřikrát denně, takže dožene i nepovedený pokus. Než se poprvé nasadí, slouží kopie v hlavním dílu.
Jiné workflow gh-pages nemění.

### 157.6 Po nasazení a návrat

- Poslední krok `pages.yml` porovná živý web s nasazenými soubory a zkusí přesměrování, 404, hlavičky, www a http. Nesrovnalosti jsou jako
  varování v běhu i s tím, co v Cloudflare přepnout. Ručně: `node scripts/cloudflare-web.js --kontrola https://mudrlant.eu <výstup>`.
- Chyba Cloudflare běh obarví červeně, ale GitHub Pages už je v tu chvíli nasazené.
- `cancel-in-progress` zůstává. Přerušené nasazení nechá hlavní díl na staré verzi a dokončí ho další běh. Cloudflare nahrává jen soubory,
  které ještě nemá, takže po prvním nasazení (asi 590 MB) jde o vteřiny až minuty.
- Starší verze: `git revert` a nové nasazení, jako dřív.
- Vypnutí nasazování: smazat oba secrets v GitHubu. Web na Cloudflare zůstane na poslední verzi.
- Úplný odchod: ve WEDOS nastavit zpět výchozí DNS servery WEDOS. Dosavadní adresa běží celou dobu nezávisle.
- `wrangler` má pevnou verzi v obou workflow, mění se v nich současně. Chyba `10063` znamená, že v účtu ještě nikdo neotevřel Workers & Pages.

### 157.7 Token (co nejužší oprávnění)

Cloudflare, Account API token se dvěma pravidly, nic víc:

1. **Entire Account** → **Workers Scripts** → **Edit** (nahrání Workerů a vlastní domény)
2. **Specified Domains** → `mudrlant.eu` → **Workers Routes** → **Edit** (trasy dílů)

Podle dokumentace API stačí i na vyhledání domény. Hotová šablona „Edit Cloudflare Workers“ má navíc úložiště KV, R2 a další, ty nepotřebujeme.
Token nemá přístup k DNS, k ostatním nastavením domény ani k platbám. Hodnota patří jen do GitHub secrets, nikdy do repozitáře ani do chatu.

### 157.8 Kroky, které musí udělat majitel

Všechno jde v prohlížeči telefonu. Cloudflare je anglicky, názvy jsou z jeho dokumentace z prosince 2026.

**A. Účet a doména**

1. Otevřít https://dash.cloudflare.com/sign-up, vyplnit **Email** a **Password**, klepnout na **Create Account** a potvrdit odkaz v e-mailu.
2. V nabídce **Domains** klepnout na **Onboard a domain**, napsat `mudrlant.eu`, **Continue**, vybrat tarif **Free**. Seznam záznamů nechat, jak
   je, a pokračovat **Continue**. E-mail na doméně není (žádné záznamy MX), není co ztratit.
   Skutečnost 28. 12. 2026: WEDOS má na doméně hvězdičkový záznam (odpoví parkovací stránkou na každý název), takže automatické hledání
   založilo 200 zbytečných záznamů A (admin, blog, chat a podobně), tedy celý limit tarifu zdarma. Před prvním nasazením se musí všechny
   smazat: **DNS** → **Records** → označit → **Delete records** → napsat DELETE → **Delete** (nejvýš 200 naráz). Jinak by se nevešly záznamy,
   které si vlastní domény Workerů zakládají samy, a stovky názvů by vedly na parkovací stránku.
3. Opsat dva nameservery, které Cloudflare ukáže (končí na `ns.cloudflare.com`). Ve WEDOS zatím nic neměnit.

**B. WEDOS**

4. V zákaznické administraci **Domény** → `mudrlant.eu` → nastavení **DNSSEC**: zvolit nepoužívat DNSSEC a potvrdit. Vypnout i volbu, která ho
   v budoucnu zapíná automaticky. Názvy jsou přeložené z anglické nápovědy WEDOS, české znění se může lišit.
5. Počkat, až záznam DS zmizí (https://dns.google/resolve?name=mudrlant.eu&type=DS už nemá část `Answer`), a pak ještě den. Kdyby se
   nameservery změnily dřív, doména by přestala fungovat.
6. **Domény** → `mudrlant.eu` → změna **DNS serverů**: zvolit vlastní DNS servery, smazat předvyplněné servery WEDOS a zapsat oba z Cloudflare,
   každý na samostatný řádek. Změna se šíří 6 až 48 hodin, pak Cloudflare pošle e-mail a u domény ukáže **Active**.

**C. Nastavení v Cloudflare (až je doména Active)**

7. **SSL/TLS** → **Edge Certificates** → zapnout **Always Use HTTPS**. Bez toho by hra na `http://` měla druhé, oddělené úložiště postupu.
8. **Caching** → **Configuration** → **Browser Cache TTL** → **Respect Existing Headers**. Výchozí hodnota jsou 4 hodiny.
9. **Web Analytics** → **Manage site** → **Disable**, pokud tam doména je. Hra slibuje, že návštěvy neměří. **Bot Fight Mode** nezapínat, vkládá
   do stránek vlastní skript.

**D. Klíče**

10. Otevřít **Workers & Pages** (při prvním otevření si účet připraví, bez toho nasazení neprojde) a v části **Account Details** zkopírovat
    **Account ID**.
11. **Manage account** → **Settings** → **Account API tokens** → **Create token** → **Start from scratch**, dvě pravidla podle 157.7 (druhé přes
    **Add policy**), **Token expiration** → **No expiration**, **Review token**, **Create token**. Token se ukáže jen jednou, hned ho zkopírovat.
12. https://github.com/taronwho/geografie-kviz/settings/secrets/actions → **New repository secret**: název `CLOUDFLARE_ACCOUNT_ID` a hodnota
    z kroku 10, **Add secret**. Totéž pro `CLOUDFLARE_API_TOKEN` a token z kroku 11.

**E. Přihlášení**

13. Supabase → **Authentication** → **URL Configuration** → **Redirect URLs** → **Add URL** → `https://mudrlant.eu/app/` → uložit. Bez toho by
    přihlášení na nové adrese hráče vrátilo na starou. **Site URL** se nemění.

Potom Claude spustí ručně workflow GitHub Pages a Denní zajímavost a zkontroluje varování v běhu.

Testy: `tests/cloudflare-web.test.js`. Místně jde celé rozdělení vyzkoušet přes `wrangler dev -c <výstup>/<díl>/wrangler.json`.
