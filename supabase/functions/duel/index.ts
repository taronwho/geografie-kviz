// Edge Function duel: Karetní duel proti lidem (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.20). Jen spojení s okolím, všechno ostatní je
// v sluzba.mjs. Nasazuje se podle docs/SUPABASE.md s vypnutým verify_jwt, protože hráče ověřuje sama. Při změně karet ani pravidel se
// znovu nenasazuje, engine si bere z naší stránky.
import { create } from './sluzba.mjs';

const APP = 'https://taronwho.github.io/geografie-kviz/app/';
const MAX_BODY = 32 * 1024;
const TIMEOUT = 5000;
const URL_BASE = Deno.env.get('SUPABASE_URL') ?? '';
// Tajný klíč jen z prostředí funkce. Nový typ klíčů je v SUPABASE_SECRET_KEYS, starší service_role zůstává jako záloha
const secretKey = (): string => {
    try { const key = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; if (typeof key === 'string' && key) return key; } catch { /* starší projekt */ }
    return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
};
const SECRET = secretKey();
const serverHeaders: Record<string, string> = { apikey: SECRET, 'Content-Type': 'application/json', ...(SECRET.startsWith('eyJ') ? { Authorization: `Bearer ${SECRET}` } : {}) };

const rpc = async (name: string, args: Record<string, unknown>) => {
    const res = await fetch(`${URL_BASE}/rest/v1/rpc/${name}`, { method: 'POST', headers: serverHeaders, body: JSON.stringify(args), signal: AbortSignal.timeout(TIMEOUT) });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw Object.assign(new Error(data?.message ?? `Databáze odpověděla ${res.status}`), { code: data?.code, details: data?.details });
    return data;
};

// Kdo volá: přihlášení ověří služba Auth, funkce si odpověď pamatuje nejvýš 10 minut
const known = new Map<string, { id: string; until: number }>();
const whoami = async (token: string): Promise<string | null> => {
    const hit = known.get(token);
    if (hit && hit.until > Date.now()) return hit.id;
    known.delete(token);
    const res = await fetch(`${URL_BASE}/auth/v1/user`, { headers: { apikey: SECRET, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT) });
    if (res.status === 401 || res.status === 403) { await res.body?.cancel(); return null; }
    if (!res.ok) throw new Error(`Auth odpověděl ${res.status}`);
    const user = await res.json();
    if (typeof user?.id !== 'string') return null;
    if (known.size >= 500) known.clear();
    known.set(token, { id: user.id, until: Date.now() + 10 * 60000 });
    return user.id;
};

// Jen z naší stránky, bez přesměrování jinam. Otisk obsahu ověřuje sluzba.mjs
const download = async (file: string): Promise<string> => {
    const res = await fetch(`${APP}${file}`, { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) { await res.body?.cancel(); throw new Error(`${file}: ${res.status}`); }
    return res.text();
};
const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (text: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
const service = create({
    rpc, whoami, download, sha256, token: () => hex(crypto.getRandomValues(new Uint8Array(16))), random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
    log: (text: string) => console.error(text)
});

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    let body: unknown = null;
    if (req.method === 'POST') {
        const text = Number(req.headers.get('content-length') ?? 0) > MAX_BODY ? '' : await req.text();
        try { body = text.length <= MAX_BODY ? JSON.parse(text) : null; } catch { body = null; }
    }
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    const { status, body: out } = await service.handle(token, body);
    return reply(status, out);
});
