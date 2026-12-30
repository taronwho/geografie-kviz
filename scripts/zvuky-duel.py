# Zvuky Karetního duelu u stolu (oddíl 165): skládá je z nahrávek v branding/zvuky/duel/ a branding/zvuky/zkouska/.
# Každý zvuk má dvě možnosti: A = doporučená (je ve hře), B = druhá na výběr. Zdroje a licence jsou v zvuky/zdroje-duel.json.
# Použití:
#   python3 scripts/zvuky-duel.py                         všechna A do složky zvuky/
#   python3 scripts/zvuky-duel.py "1 B, 5 A, 9 B"         výběr uživatele do zvuky/ (čísla podle pořadí níž, zbytek se nemění)
#   python3 scripts/zvuky-duel.py "3 AB"               obě možnosti jako podoby jednoho zvuku, hra je náhodně střídá
#   python3 scripts/zvuky-duel.py --ven <složka>          obě možnosti pro poslechovou stránku (<jméno>-a-1.mp3, <jméno>-b-1.mp3)
#   python3 scripts/zvuky-duel.py --seznam                pořadí, jména a počty podob jako JSON
# Po uložení do zvuky/ zapíše do zvuky/zdroje-duel.json, co je ve hře (vybrano) a z kterých nahrávek se který zvuk skládá (A, B).
import json
import os
import re
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, resample, sosfilt

SR = 44100
KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZDROJE = os.path.join(KOREN, 'branding', 'zvuky', 'duel')
ZKOUSKA = os.path.join(KOREN, 'branding', 'zvuky', 'zkouska')
_nactene = {}
_pouzite = set()


# --- Nástroje ---
def nahravka(jmeno, od=0.0, do=None):
    _pouzite.add(jmeno)
    if jmeno not in _nactene:
        slozky = [ZDROJE, ZKOUSKA]
        cesta = next((os.path.join(d, jmeno + p) for d in slozky for p in ('.ogg', '.flac', '.mp3') if os.path.exists(os.path.join(d, jmeno + p))), None)
        if not cesta:
            sys.exit(f'Chybí nahrávka {jmeno}')
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', cesta, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        _nactene[jmeno] = np.frombuffer(b, dtype=np.float32).astype(np.float64)
    x = _nactene[jmeno]
    return kraje(x[int(od * SR):None if do is None else int(do * SR)], 0.002, 0.02)


def kraje(x, nabeh=0.002, konec=0.02):
    x = x.copy()
    n, k = min(len(x) // 2, int(nabeh * SR)), min(len(x) // 2, int(konec * SR))
    if n:
        x[:n] *= np.linspace(0, 1, n)
    if k:
        x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2 if k > 0.03 * SR else np.linspace(1, 0, k) ** 1.5
    return x


def dolni(x, f, rad=2):
    return sosfilt(butter(rad, f, 'low', fs=SR, output='sos'), x)


def horni(x, f, rad=2):
    return sosfilt(butter(rad, f, 'high', fs=SR, output='sos'), x)


def rychlost(x, r):  # r > 1 = výš a kratší
    return resample(x, max(8, int(len(x) / r)))


def pultony(x, n):
    return rychlost(x, 2 ** (n / 12))


def obalka(x, ms=6):
    w = max(1, int(ms / 1000 * SR))
    return np.sqrt(np.maximum(np.convolve(x * x, np.ones(w) / w, 'same'), 0)) + 1e-9


# Hlasitost podle ucha a telefonu: hluboké dunění malý reproduktor nezahraje, výšky jsou slyšet víc. Vrací hladinu nejhlasitějších 50 ms
def hladina(x):
    y = horni(x, 220)
    y = y + 0.6 * horni(y, 1800, 1)
    w = int(0.05 * SR)
    if len(y) < w:
        y = np.pad(y, (0, w - len(y)))
    return float(obalka(y, 50).max())


def srovnej(x, db=0.0):
    return x * (0.1 * 10 ** (db / 20) / hladina(x))


def stlac(x, pomer=0.45, dno=-42):  # zvedne tiché šustění papíru proti ostrému lupnutí
    e = obalka(x, 9)
    cil = np.maximum(e / e.max(), 10 ** (dno / 20))
    return x * cil ** (-pomer)


def smichej(*casti):  # části: (zvuk, od kdy v s, o kolik dB)
    delka = max(int(od * SR) + len(x) for x, od, db in casti)
    out = np.zeros(delka)
    for x, od, db in casti:
        i = int(od * SR)
        out[i:i + len(x)] += srovnej(x, db)
    return out


# Dřevěná deska stolu: krátká odezva bez dozvuku místnosti, ať karty nezní ve vzduchoprázdnu
def _deska():
    t = np.arange(int(0.09 * SR)) / SR
    r = np.random.default_rng(7)
    ir = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t) for f, d, a in ((172, 0.018, 1.0), (318, 0.013, 0.8), (540, 0.009, 0.5), (910, 0.006, 0.3)))
    return ir * 0.05 + dolni(r.normal(size=len(t)), 2600) * np.exp(-t / 0.011) * 0.035


DESKA = _deska()


def stul(x, kolik=1.0):
    return np.pad(x, (0, len(DESKA) - 1)) + fftconvolve(x, DESKA) * kolik


def telefon(x, kolik=0.5):  # přidá hlubokému zvuku vyšší harmonické, ať je slyšet i z malého reproduktoru
    e = x / (np.abs(x).max() + 1e-9)
    return e + kolik * dolni(horni(np.tanh(6 * e), 260), 1800)


def sum_nabeh(x, delka, vrchol=0.8):  # šustnutí, které zrychluje: karta vyráží po stole
    x = x[:int(delka * SR)]
    t = np.linspace(0, 1, len(x))
    tvar = np.where(t < vrchol, (t / vrchol) ** 1.6, ((1 - t) / (1 - vrchol)) ** 0.8)
    return x / obalka(x, 25) * tvar * 0.1


def plynule(x, delka, vrchol=0.4):  # jeden plynulý pohyb papíru: tvar kopce, bez vedlejších lupnutí
    x = x[:int(delka * SR)]
    t = np.linspace(0, 1, len(x))
    tvar = np.where(t < vrchol, np.sin(np.pi / 2 * np.minimum(1, t / vrchol)) ** 1.5, np.cos(np.pi / 2 * (t - vrchol) / (1 - vrchol)) ** 2)
    return x / obalka(x, 12) * tvar * 0.1


def dozni(x, cas, od=0.0):  # po prvním úderu rychleji ztichne, aby další cinknutí nezněla jako opakování
    t = np.maximum(0, np.arange(len(x)) / SR - od)
    return x * np.exp(-t / cas)


# Kalimba: tóny ze dvou vygenerovaných not (H3 a D4) přeladěných na potřebnou výšku
def kalimba(nota, delka=1.2, sila=1.0):
    zaklad, zdroj = (59, 'ele-prohra-b') if nota <= 60 else (62, 'ele-muj-tah-b')
    x = pultony(nahravka(zdroj), nota - zaklad)[:int(delka * SR)]
    return kraje(x, 0.001, min(0.35, delka * 0.5)) * sila / (np.abs(x).max() + 1e-9)


def fletna(nota, delka=0.6):
    x = pultony(nahravka('ele-prohra-a', 0.25, 1.75), nota - 62)[:int(delka * SR)]
    return kraje(x, 0.05, 0.22) / (np.abs(x).max() + 1e-9)


def melodie(noty, nastroj=kalimba):  # (nota, od kdy, délka, síla)
    delka = max(int((od + d) * SR) for _, od, d, _ in noty) + SR // 4
    out = np.zeros(delka)
    for nota, od, d, sila in noty:
        x = nastroj(nota, d) * sila
        i = int(od * SR)
        out[i:i + len(x)] += x[:delka - i]
    return out


def tuk(vyska=0, lp=None):  # klepnutí kloubem o stůl
    x = pultony(nahravka('rana-drevo-1'), vyska)
    return dolni(x, lp) if lp else x


def tik_karty(od, soubor='card-fan-2', delka=0.045):  # jedno přeběhnutí nehtu přes hranu karty
    return kraje(nahravka(soubor, od, od + delka), 0.003, 0.02)


N = nahravka

# --- Zvuky: jméno, název, hladina v dB, dozvuk v s, A = [podoby], B = [podoby] ---
# Hladina: karty jsou nejblíž (-16 až -19), efekty a místa tišší (-20 až -24), přejetí po ruce nejtišší. Znělky (tah, výhra, prohra,
# odpověď) jsou tak hlasité jako tóny ve zbytku aplikace
ZVUKY = [
    ('duel-michani', 'Míchání balíčku', -18, 0.4,
     lambda: [stul(stlac(N('card-shuffle', 0.42, 1.4), 0.3), 0.5)],
     lambda: [stul(smichej((stlac(N('card-fan-1', 0.1, 0.62), 0.3), 0, 0), (stlac(N('card-fan-2', 0.45, 1.2), 0.3), 0.5, 0), (N('card-place-1', 0.13, 0.4), 1.27, 0)), 0.6)]),
    ('duel-lizni', 'Líznutí karty', -18, 0.18,
     lambda: [kraje(stlac(N('card-slide-7', 0.2, 0.52)), 0.08), stlac(N('card-slide-8', 0.13, 0.46)), stlac(N('card-slide-6', 0.05, 0.4))],
     lambda: [stlac(N('card-shove-1', 0.11, 0.5), 0.3), stlac(N('card-shove-2', 0.19, 0.5), 0.35), stlac(N('card-shove-3', 0.11, 0.48), 0.3)]),
    ('duel-zvedni', 'Zvednutí karty z ruky', -21, 0.12,
     lambda: [dolni(plynule(N('card-slide-5', 0.05, 0.4), 0.17, 0.35), 5200), dolni(plynule(N('card-slide-6', 0.05, 0.4), 0.16, 0.35), 5200), dolni(plynule(N('card-slide-3', 0.05, 0.4), 0.18, 0.35), 5200)],
     lambda: [smichej((dolni(plynule(N('svih', 0.0, 0.3), 0.15, 0.5), 5000), 0, 0), (plynule(N('otoceni-listu', 0.4, 0.7), 0.13, 0.5), 0.01, -5)), smichej((dolni(plynule(N('svih', 0.02, 0.3), 0.14, 0.5), 5600), 0, 0), (plynule(N('otoceni-listu', 0.44, 0.74), 0.12, 0.5), 0.01, -5)), smichej((dolni(plynule(N('svih', 0.0, 0.3), 0.16, 0.45), 4500), 0, 0), (plynule(N('otoceni-listu', 0.42, 0.72), 0.14, 0.45), 0.01, -5))]),
    ('duel-zpet', 'Karta se vrátí do ruky', -21, 0.15,
     lambda: [dolni(stlac(N('card-slide-6', 0.03, 0.34)), 4800), dolni(stlac(N('card-slide-5', 0.03, 0.34)), 4800)],
     lambda: [dolni(stlac(N('card-shove-1', 0.3, 0.56), 0.3), 5200), dolni(stlac(N('card-shove-2', 0.33, 0.5), 0.3), 5200)]),
    ('duel-prejeti', 'Přejetí prstem po kartách v ruce', -26, 0.035,
     lambda: [tik_karty(0.645), tik_karty(0.81), tik_karty(0.925)],
     lambda: [tik_karty(0.15, 'card-fan-1'), tik_karty(0.2, 'card-fan-1'), tik_karty(0.262, 'card-fan-1')]),
    ('duel-dopad', 'Položení karty na stůl', -17, 0.06,
     lambda: [stul(smichej((stlac(N('card-place-1', 0.13, 0.42), 0.3), 0, 0), (tuk(-2, 900), 0.028, -9)), 1.2),
              stul(smichej((stlac(N('card-place-4', 0.295, 0.58), 0.3), 0, 0), (tuk(0, 900), 0.026, -9)), 1.2),
              stul(smichej((stlac(N('card-place-3', 0.43, 0.76), 0.3), 0, 0), (tuk(-1, 900), 0.026, -8)), 1.2)],
     lambda: [stul(stlac(N('card-slide-4', 0.08, 0.36), 0.3), 1.5), stul(stlac(N('card-slide-5', 0.1, 0.4), 0.3), 1.5), stul(stlac(N('card-place-2', 0.17, 0.44), 0.3), 1.5)]),
    ('duel-lest', 'Položení Lsti rubem nahoru', -20, 0.08,
     lambda: [stul(dolni(smichej((sum_nabeh(N('card-shove-2', 0.24, 0.5), 0.19), 0, -11), (rychlost(N('card-place-2', 0.17, 0.42), 0.88), 0.17, 0)), 4200), 1.2)],
     lambda: [stul(dolni(stlac(N('card-place-4', 0.23, 0.56), 0.3), 3000), 1.4)]),
    ('duel-otoc', 'Otočení karty', -18, 0.16,
     lambda: [smichej((N('svih', 0.0, 0.16), 0, -11), (N('hnizdo-karta-otoc-a'), 0.06, 0)), smichej((N('svih', 0.02, 0.18), 0, -11), (rychlost(N('hnizdo-karta-otoc-a'), 0.93), 0.06, 0))],
     lambda: [stlac(N('otoceni-listu', 0.36, 0.78), 0.3), stlac(rychlost(N('otoceni-listu', 0.36, 0.78), 1.09), 0.3)]),
    ('duel-vymena', 'Výměna karet: zamíchání zpátky do balíčku', -18, 0.4,
     lambda: [stul(smichej((stlac(N('card-shove-1', 0.11, 0.48), 0.3), 0, -2), (stlac(N('card-shuffle', 0.48, 1.12), 0.3), 0.26, 0)), 0.6)],
     lambda: [stul(smichej((stlac(N('card-fan-1', 0.14, 0.62), 0.3), 0, 0), (N('card-place-4', 0.23, 0.55), 0.5, 0)), 0.6)]),
    ('duel-utok', 'Útok: karta vyrazí po stole', -19, 0.03,
     lambda: [stul(sum_nabeh(N('card-shove-1', 0.15, 0.5), 0.27), 0.8), stul(sum_nabeh(N('card-shove-3', 0.15, 0.42), 0.26), 0.8), stul(sum_nabeh(N('card-shove-2', 0.23, 0.5), 0.27), 0.8)],
     lambda: [smichej((N('3-utok-b', 0, 0.42), 0, 0), (sum_nabeh(N('card-shove-1', 0.15, 0.5), 0.27), 0.02, -5)), smichej((rychlost(N('3-utok-b', 0, 0.45), 1.08), 0, 0), (sum_nabeh(N('card-shove-3', 0.15, 0.42), 0.26), 0.02, -5)), smichej((rychlost(N('3-utok-b', 0, 0.42), 0.94), 0, 0), (sum_nabeh(N('card-shove-2', 0.23, 0.5), 0.27), 0.02, -5))]),
    ('duel-zasah', 'Zásah: karta narazí do karty', -16, 0.08,
     lambda: [stul(smichej((stlac(N('card-slide-1', 0.142, 0.42), 0.25), 0, 0), (N('rana-mekka', 0, 0.4), 0.004, -12), (tuk(-3, 1400), 0.004, -7)), 1.4),
              stul(smichej((stlac(N('card-slide-2', 0.06, 0.34), 0.25), 0, 0), (N('rana-mekka', 0, 0.4), 0.004, -12), (tuk(-4, 1400), 0.004, -7)), 1.4),
              stul(smichej((stlac(N('card-slide-3', 0.07, 0.36), 0.25), 0, 0), (N('rana-mekka', 0, 0.4), 0.004, -12), (tuk(-2, 1400), 0.004, -7)), 1.4)],
     lambda: [smichej((stlac(N('card-slide-4', 0.09, 0.4), 0.25), 0, 0), (telefon(N('4-zasah-a', 0, 0.45)), 0, -3)), smichej((stlac(N('card-slide-5', 0.11, 0.42), 0.25), 0, 0), (telefon(rychlost(N('4-zasah-a', 0, 0.45), 1.07)), 0, -3)),
              smichej((stlac(N('card-place-2', 0.18, 0.44), 0.25), 0, 0), (telefon(rychlost(N('4-zasah-a', 0, 0.45), 0.94)), 0, -3))]),
    ('duel-zasah-velky', 'Velký zásah', -15, 0.15,
     lambda: [stul(smichej((dozni(rychlost(stlac(N('card-slide-2', 0.06, 0.4), 0.3), 0.86), 0.05, 0.03), 0, 0), (dozni(telefon(N('rana-mekka')), 0.06), 0.004, -3), (tuk(-7), 0.004, -2)), 1.6)],
     lambda: [stul(smichej((rychlost(N('card-place-1', 0.13, 0.5), 0.84), 0, 0), (telefon(rychlost(N('rana-mekka'), 0.85)), 0.02, 0), (tuk(-10), 0.02, -4)), 1.2)]),
    ('duel-porazeny', 'Poražený tvor: karta se odsune na hromádku', -18, 0.2,
     lambda: [smichej((stul(smichej((sum_nabeh(N('card-shove-1', 0.11, 0.56), 0.42), 0, -7), (dolni(N('card-place-4', 0.29, 0.56), 4200), 0.4, -2)), 0.8), 0, 0), (N('5-porazeny-d', 0.1, 1.1), 0.36, -8)),
              smichej((stul(smichej((sum_nabeh(rychlost(N('card-shove-1', 0.11, 0.56), 0.93), 0.42), 0, -7), (dolni(N('card-place-2', 0.17, 0.42), 4200), 0.4, -2)), 0.8), 0, 0), (rychlost(N('5-porazeny-d', 0.1, 1.1), 0.95), 0.36, -8))],
     lambda: [stul(smichej((stlac(N('card-shove-1', 0.11, 0.56), 0.3), 0, 0), (N('card-place-4', 0.29, 0.56), 0.42, -2)), 0.8), stul(smichej((stlac(N('card-shove-4', 0.19, 0.6), 0.3), 0, 0), (N('card-place-2', 0.17, 0.42), 0.42, -2)), 0.8)]),
    ('duel-vyber', 'Výběr a řazení karet před hrou', -21, 0.12,
     lambda: [dolni(stlac(N('card-slide-4', 0.05, 0.26), 0.35), 6500), dolni(stlac(N('card-slide-6', 0.1, 0.32), 0.35), 6500)],
     lambda: [dolni(stlac(N('card-place-2', 0.1, 0.32), 0.35), 6500), dolni(stlac(N('card-place-3', 0.36, 0.6), 0.35), 6500)]),
    ('duel-lucerna', 'Rozsvícení lucerny', -21, 0.3,
     lambda: [N('ele-lucerna-a', 0.18, 1.15)],
     lambda: [N('ele-lucerna-b', 0, 0.88)]),
    ('duel-lucerna-pryc', 'Zaplacení lucernou', -22, 0.15,
     lambda: [horni(N('ele-lucerna-pryc-a', 0.18, 0.72), 90)],
     lambda: [telefon(N('ele-lucerna-pryc-b', 0.12, 0.7), 0.35)]),
    ('duel-muj-tah', 'Začínáš ty', -18.5, 0.08,
     lambda: [smichej((tuk(3, 1600), 0, -6), (N('8-muj-tah-b', 0, 0.8), 0.09, 0))],
     lambda: [melodie([(67, 0, 0.5, 0.8), (72, 0.17, 0.85, 1)])]),
    ('duel-souper-tah', 'Na tahu je soupeř', -20, 0.1,
     lambda: [smichej((tuk(-2, 1300), 0, -5), (melodie([(60, 0, 0.45, 0.8), (55, 0.19, 0.8, 1)]), 0.08, 0))],
     lambda: [N('ele-souper-tah-a', 0, 1.1)]),
    ('duel-hrdina', 'Zásah hrdiny', -16, 0.15,
     lambda: [stul(smichej((tuk(-6), 0, 0), (dozni(telefon(N('rana-mekka')), 0.06), 0, 0), (stlac(N('card-slide-2', 0.06, 0.3), 0.25), 0, -9)), 1.6)],
     lambda: [stul(smichej((rychlost(N('tukani-2', 1.69, 2.05), 0.8), 0, 0), (telefon(rychlost(N('rana-mekka'), 0.8)), 0, -2)), 1.2)]),
    ('duel-stit', 'Štít praskne', -19, 0.2,
     lambda: [smichej((tuk(4), 0, -5), (rychlost(N('sklo-puk'), 1.25), 0.005, 0), (pultony(N('sklo-cink'), 5), 0.07, -4), (pultony(N('sklo-cink'), 9), 0.15, -8))],
     lambda: [smichej((dozni(N('ele-kra-a', 0.485, 0.75), 0.03, 0.02), 0, 0), (pultony(N('sklo-cink'), 3), 0.008, -3), (dolni(N('sklo-puk'), 5000), 0.0, -8))]),
    ('duel-odraz', 'Zásah o štít', -18, 0.08,
     lambda: [stul(smichej((pultony(N('rana-drevo-2'), 5), 0, 0), (stlac(N('card-slide-4', 0.09, 0.3), 0.25), 0, -5), (pultony(N('sklo-cink'), -3), 0, -14)), 0.8)],
     lambda: [smichej((pultony(N('tukani-1', 0.27, 0.6), 4), 0, 0), (N('sklo-cink'), 0, -7))]),
    ('duel-leceni', 'Léčení', -21, 0.4,
     lambda: [N('ele-leceni-a', 0.18, 1.6)],
     lambda: [dolni(N('ele-leceni-b', 0, 1.5), 9000)]),
    ('duel-posila', 'Posílení', -20, 0.25,
     lambda: [smichej((melodie([(60, 0, 0.3, 0.7), (64, 0.08, 0.3, 0.75), (67, 0.16, 0.35, 0.85), (72, 0.24, 0.75, 1)]), 0, 0), (dolni(N('ele-posila-a', 0, 0.9), 7000), 0, -12))],
     lambda: [N('ele-posila-a', 0, 0.95)]),
    ('duel-jed', 'Jed', -20, 0.25,
     lambda: [dozni(kraje(N('ele-jed-a', 0.25, 0.8), 0.03), 0.07, 0.08)],
     lambda: [dolni(N('ele-jed-b', 0, 1.0), 8000)]),
    ('duel-spanek', 'Tvor usne', -21, 0.4,
     lambda: [dolni(melodie([(67, 0, 0.6, 0.9), (64, 0.3, 0.7, 0.8), (60, 0.62, 0.95, 0.75)]), 3200)],
     lambda: [dozni(N('ele-spanek-a', 0, 0.9), 0.14, 0.12)]),
    ('duel-pomucka', 'Pomůcka', -21, 0.2,
     lambda: [stlac(N('ele-pomucka-a', 0.22, 0.7), 0.2)],
     lambda: [stlac(N('ele-pomucka-b', 0.2, 0.92), 0.2)]),
    ('duel-vichrice', 'Vichřice', -20, 0.5,
     lambda: [N('ele-vichrice-b', 0.12, 1.85)],
     lambda: [N('ele-vichrice-a', 0.2, 1.9)]),
    ('duel-louka', 'Prostředí Louka', -24, 0.6,
     lambda: [smichej((horni(dolni(N('ele-louka-b', 0.08, 1.95), 8500), 1800), 0, 0), (dolni(N('ele-louka-a', 0.1, 1.95), 3000), 0, -5))],
     lambda: [horni(N('ele-louka-a', 0.1, 1.95), 180)]),
    ('duel-jezirko', 'Prostředí Jezírko', -23, 0.5,
     lambda: [N('ele-jezirko-a', 0.35, 1.75)],
     lambda: [N('ele-jezirko-b', 0.05, 1.7)]),
    ('duel-prales', 'Prostředí Prales', -24, 0.6,
     lambda: [horni(N('ele-prales-a', 0.1, 1.95), 220)],
     lambda: [horni(N('ele-prales-b', 0.1, 1.95), 220)]),
    ('duel-zidka', 'Prostředí Zídka', -23, 0.4,
     lambda: [stlac(N('ele-zidka-a', 0, 1.6), 0.25)],
     lambda: [stlac(N('ele-zidka-b', 0.2, 1.75), 0.25)]),
    ('duel-dub', 'Prostředí Starý dub', -23, 0.5,
     lambda: [horni(N('ele-dub-a', 0.05, 1.8), 120)],
     lambda: [N('ele-dub-b', 0.35, 1.8)]),
    ('duel-skala', 'Prostředí Skála', -23, 0.5,
     lambda: [stlac(N('ele-skala-a', 0.18, 1.85), 0.2)],
     lambda: [stlac(N('ele-skala-b', 0.33, 1.6), 0.35)]),
    ('duel-kra', 'Prostředí Ledová kra', -23, 0.5,
     lambda: [stlac(N('ele-kra-a', 0.2, 1.75), 0.2)],
     lambda: [stlac(N('ele-kra-b', 0.4, 1.8), 0.2)]),
    ('duel-sopka', 'Prostředí Sopka', -22, 0.5,
     lambda: [telefon(N('ele-sopka-b', 0.05, 1.8), 0.4)],
     lambda: [telefon(N('ele-sopka-a', 0.15, 1.85), 0.4)]),
    ('duel-prasklina', 'Vejce praská', -19, 0.12,
     lambda: [dozni(N('hnizdo-vejce-prasklina-a', 0, 0.32), 0.04, 0.06), dozni(N('hnizdo-vejce-prasklina-b', 0, 0.36), 0.05, 0.08), dozni(rychlost(N('hnizdo-vejce-prasklina-a', 0, 0.32), 1.1), 0.04, 0.06)],
     lambda: [N('hnizdo-vejce-lihnuti-b', 0, 0.2), rychlost(N('hnizdo-vejce-lihnuti-b', 0, 0.2), 0.9), rychlost(N('hnizdo-vejce-lihnuti-a', 0, 0.3), 1.05)]),
    ('duel-lihnuti', 'Z vejce se vylíhne tvor', -18, 0.3,
     lambda: [smichej((N('hnizdo-vejce-lihnuti-a', 0, 0.95), 0, 0), (melodie([(67, 0, 0.4, 0.8), (72, 0.12, 0.7, 1)]), 0.16, -6)), smichej((N('hnizdo-vejce-lihnuti-b', 0, 0.95), 0, 0), (melodie([(67, 0, 0.4, 0.8), (72, 0.12, 0.7, 1)]), 0.16, -6))],
     lambda: [N('hnizdo-vejce-lihnuti-a', 0, 1.0), N('hnizdo-vejce-lihnuti-b', 0, 1.0)]),
    ('duel-lihnuti-vzacne', 'Vylíhnutí super vzácného a legendárního tvora', -17, 0.5,
     lambda: [N('hnizdo-vejce-lihnuti-vzacne-a', 0, 2.3)],
     lambda: [N('hnizdo-vejce-lihnuti-vzacne-b', 0, 2.1)]),
    ('duel-rozbite', 'Vejce se rozbije', -18, 0.15,
     lambda: [stul(smichej((rychlost(N('hnizdo-vejce-lihnuti-b', 0, 0.62), 0.88), 0, 0), (tuk(-4, 1200), 0, -6)), 0.8)],
     lambda: [stul(smichej((N('hnizdo-vejce-prasklina-b', 0, 0.5), 0, 0), (N('ele-zidka-a', 0.72, 1.0), 0.02, -6)), 0.8)]),
    ('duel-legenda', 'Příchod legendárního tvora', -16, 0.4,
     lambda: [smichej((telefon(N('ele-legenda-b', 0, 1.3), 0.25), 0, -5), (N('6-legenda-b', 0.02, 1.8), 0.06, 0))],
     lambda: [smichej((telefon(N('ele-legenda-b', 0, 1.6), 0.35), 0, 0), (N('ele-leceni-a', 0.2, 1.6), 0.3, -3))]),
    ('duel-lest-odhal', 'Lest se spustí', -19, 0.35,
     lambda: [smichej((N('svih', 0.0, 0.16), 0, -9), (N('hnizdo-karta-otoc-a'), 0.06, 0), (dolni(N('ele-lest-odhal-a', 0, 1.0), 8000), 0.12, -5), (melodie([(57, 0, 0.8, 1)]), 0.12, -6))],
     lambda: [N('ele-lest-odhal-b', 0, 1.0)]),
    ('duel-vyhra', 'Výhra', -15, 0.3,
     lambda: [smichej((N('7-vyhra-b', 0, 1.9), 0, 0), (stul(stlac(N('card-fan-2', 0.6, 1.16), 0.3), 0.5), 0.02, -11))],
     lambda: [melodie([(60, 0, 0.4, 0.75), (64, 0.13, 0.4, 0.8), (67, 0.26, 0.4, 0.85), (72, 0.39, 0.8, 0.95), (67, 0.62, 0.5, 0.7), (72, 0.78, 1.25, 1), (76, 0.79, 1.25, 0.7)])]),
    ('duel-prohra', 'Prohra', -17, 0.45,
     lambda: [melodie([(64, 0, 0.7, 0.85), (62, 0.34, 0.7, 0.8), (60, 0.68, 0.7, 0.8), (57, 1.06, 1.2, 0.95), (52, 1.08, 1.2, 0.5)])],
     lambda: [melodie([(67, 0, 0.55, 0.8), (64, 0.42, 0.55, 0.8), (62, 0.84, 0.55, 0.75), (57, 1.26, 1.0, 0.9)], fletna)]),
    ('duel-remiza', 'Remíza', -17, 0.3,
     lambda: [N('ele-remiza-a', 0, 1.5)],
     lambda: [melodie([(60, 0, 0.6, 0.85), (67, 0.28, 0.6, 0.85), (60, 0.56, 1.0, 0.85), (67, 0.57, 1.0, 0.5)])]),
    ('duel-nalezeno', 'Soupeř si přisedl ke stolu', -17, 0.4,
     lambda: [smichej((stlac(telefon(N('ele-nalezeno-a', 0.6, 1.5), 0.3), 0.2), 0, 0), (dolni(N('ele-nalezeno-b', 0.05, 1.2), 7000), 0.62, -4))],
     lambda: [dozni(N('ele-nalezeno-b', 0.14, 1.4), 0.14)]),
    ('duel-odveta', 'Soupeř chce odvetu: zaťuká na stůl', -18, 0.12,
     lambda: [stul(smichej((tuk(2), 0, -2), (tuk(1), 0.15, 0), (tuk(2), 0.3, -1)), 1.2)],
     lambda: [stul(smichej((N('tukani-1', 0.28, 0.6), 0, 0), (N('tukani-1', 1.09, 1.4), 0.17, 0)), 0.8)]),
    ('duel-odmena', 'Odměna po hře', -17, 0.5,
     lambda: [N('hnizdo-karta-vzacna-a', 0, 2.2)],
     lambda: [N('hnizdo-karta-vzacna-b', 0, 2.2)]),
    ('duel-rada', 'Rada: lístek přisunutý po stole', -21, 0.18,
     lambda: [stul(stlac(N('card-shove-4', 0.24, 0.66), 0.3), 0.8)],
     lambda: [plynule(N('otoceni-listu', 0.36, 0.78), 0.3, 0.4)]),
    ('duel-nejde', 'Tohle teď zahrát nejde', -20, 0.08,
     lambda: [stul(tuk(-3, 900), 1.0)],
     lambda: [N('ele-kviz-spatne-b', 0.34, 0.75)]),
    ('kviz-spravne', 'Správná odpověď', -17, 0.2,
     lambda: [N('ele-kviz-spravne-a', 0, 0.95)],
     lambda: [N('ele-kviz-spravne-b', 0, 1.05)]),
    ('kviz-spatne', 'Špatná odpověď', -17, 0.2,
     lambda: [N('ele-kviz-spatne-a', 0, 0.9)],
     lambda: [melodie([(64, 0, 0.35, 0.8), (59, 0.17, 0.7, 0.95)])]),
    ('kviz-odpocet', 'Posledních pět vteřin', -18, 0.03,
     lambda: [dolni(tuk(12), 3500)[:int(0.12 * SR)]],
     lambda: [N('tik')]),
    ('kviz-konec', 'Poslední vteřina', -17, 0.15,
     lambda: [smichej((dolni(tuk(7), 3000), 0, 0), (melodie([(55, 0, 0.6, 1)]), 0.02, -3))],
     lambda: [smichej((N('tik'), 0, 0), (N('tik'), 0.11, 0), (tuk(2), 0.11, -2))]),
]


# --- Uložení: ořez ticha na začátku, hladina, měkké špičky, dozvuk, mp3 ---
def uloz(x, cil, db, konec):
    top = np.abs(x).max()
    i = max(0, int(np.argmax(np.abs(x) > top * 0.012)) - int(0.002 * SR))
    j = len(x) - int(np.argmax(np.abs(x[::-1]) > top * 0.0025))
    y = horni(x[i:min(len(x), j + int(0.02 * SR))], 45)
    y = kraje(y, 0.0015, min(konec, len(y) / SR * 0.7))
    y = y * (10 ** (db / 20) / hladina(y))
    strop, koleno = 0.8, 0.56
    a = np.abs(y)
    y = np.where(a < koleno, y, np.sign(y) * (koleno + (strop - koleno) * np.tanh((a - koleno) / (strop - koleno))))
    y = np.concatenate([y, np.zeros(int(0.01 * SR))])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '80k', cil], input=y.astype(np.float32).tobytes(), check=True)
    return len(y) / SR


def zapis_zdroje(volba):
    cesta = os.path.join(KOREN, 'zvuky', 'zdroje-duel.json')
    with open(cesta, encoding='utf8') as f:
        data = json.load(f)
    stare = data.get('zvuky', {})
    data['zvuky'] = {}
    for i, (jmeno, nazev, _, _, a, b) in enumerate(ZVUKY):
        zapis = {'nazev': nazev, 'vybrano': volba.get(i + 1, stare.get(jmeno, {}).get('vybrano', 'a').lower()).upper()}
        for v, recept in (('A', a), ('B', b)):
            _pouzite.clear()
            recept()
            zapis[v] = sorted(_pouzite)
        data['zvuky'][jmeno] = zapis
    text = json.dumps(data, ensure_ascii=False, indent=1)
    text = re.sub(r'\[\n\s+([^\[\]{}]*?)\n\s+\]', lambda m: '[' + re.sub(r'\n\s+', ' ', m[1]) + ']', text)
    with open(cesta, 'w', encoding='utf8') as f:
        f.write(text + '\n')


def main():
    args = sys.argv[1:]
    if args[:1] == ['--seznam']:
        print(json.dumps([{'n': i + 1, 'jmeno': z[0], 'nazev': z[1], 'a': len(z[4]()), 'b': len(z[5]())} for i, z in enumerate(ZVUKY)], ensure_ascii=False))
        return
    if args[:1] == ['--ven']:
        os.makedirs(args[1], exist_ok=True)
        jen = set(args[2:])
        for jmeno, _, db, konec, *moznosti in ZVUKY:
            if jen and jmeno not in jen:
                continue
            for v, recept in zip('ab', moznosti):
                for k, x in enumerate(recept()):
                    uloz(x, os.path.join(args[1], f'{jmeno}-{v}-{k + 1}.mp3'), db, konec)
        return
    volba = {int(n): v.lower() for n, v in re.findall(r'(\d+)\s*(AB|ab|[ABab])\b', ' '.join(args))} if args else {i + 1: 'a' for i in range(len(ZVUKY))}
    for i, (jmeno, nazev, db, konec, a, b) in enumerate(ZVUKY):
        if i + 1 not in volba:
            continue
        podoby = a() + b() if volba[i + 1] == 'ab' else (a if volba[i + 1] == 'a' else b)()
        for k, x in enumerate(podoby):
            cil = os.path.join(KOREN, 'zvuky', f'{jmeno}{f"-{k + 1}" if len(podoby) > 1 else ""}.mp3')
            s = uloz(x, cil, db, konec)
            print(f'{i + 1:2d} {volba[i + 1].upper()} {os.path.basename(cil)}: {s:.2f} s, {os.path.getsize(cil)} B')
    zapis_zdroje(volba)


if __name__ == '__main__':
    main()
