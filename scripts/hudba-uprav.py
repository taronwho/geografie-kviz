# Úprava skladeb z ElevenLabs Music do hry (docs/sovicka/173-hudba.md): mono 32 kHz, vyrovnaná hlasitost tichých a hlasitých míst,
# stejná celková hlasitost všech skladeb (−20 LUFS), oříznuté ticho a mp3 64 kb/s (do 1 MB na dvě minuty).
# Použití: python3 scripts/hudba-uprav.py <zdroj.mp3> <hudba/jméno.mp3> [ztišení od s] [konec v s]
# Skladba, která na konci sama nedozní, dostane plynulé ztišení od zadaného místa (začátek taktu) do konce. Bez něj skript useknutý konec
# pozná (posledních 0,1 s je hlasitější než −45 dB) a skončí chybou.
import os
import re
import subprocess
import sys

import numpy as np

RATE = 32000
LUFS = -20.0
PEAK = 0.8
EVEN = 0.6   # jaký díl rozdílu hlasitosti se srovná
WINDOW = 6   # s, přes jak dlouhý úsek se hlasitost měří (melodie a údery zůstanou, srovnají se jen celé části)
TAIL = 14    # s, konec skladby se nezesiluje, ať může doznít


def db(x):
    return 20 * np.log10(np.maximum(1e-6, x))


def nacti(zdroj):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', zdroj, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def lufs(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                         input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


def srovnej(x):
    step = RATE // 10
    n = len(x) // step
    power = np.array([(x[i * step:(i + 1) * step] ** 2).mean() for i in range(n)])
    span = np.arange(-WINDOW * 10, WINDOW * 10 + 1)
    kernel = np.exp(-0.5 * (span / (WINDOW * 10 / 3)) ** 2)
    smooth = np.convolve(power, kernel, 'same') / np.convolve(np.ones(n), kernel, 'same')
    level = db(np.sqrt(smooth))
    gain = np.clip((np.median(level) - level) * EVEN, -6, 8)
    hold = max(0, n - TAIL * 10)
    gain[hold:] = gain[hold]
    return x * 10 ** (np.interp(np.arange(len(x)), (np.arange(n) + 0.5) * step, gain) / 20)


def uprav(zdroj, cil, od=None, do=None):
    x = nacti(zdroj)
    if do:
        x = x[:int(do * RATE)]
    if od:
        fade = np.linspace(1, 0, len(x) - int(od * RATE))
        x[int(od * RATE):] *= fade ** 1.6
    elif db(np.sqrt((x[-RATE // 10:] ** 2).mean())) > -45:
        sys.exit(f'{zdroj}: konec je useknutý, zadej, odkud se má ztišit')
    loud = np.flatnonzero(np.abs(x) > 10 ** (-50 / 20))
    x = srovnej(x[max(0, loud[0] - RATE // 20):min(len(x), loud[-1] + RATE // 5)])
    x *= 10 ** ((LUFS - lufs(x)) / 20)
    knee = PEAK * 0.7  # špičky se zaoblí, ať nic nepraská
    over = np.abs(x) > knee
    x[over] = np.sign(x[over]) * (knee + PEAK * 0.3 * np.tanh((np.abs(x[over]) - knee) / (PEAK * 0.3)))
    x[:RATE // 50] *= np.linspace(0, 1, RATE // 50)
    x[-RATE // 5:] *= np.linspace(1, 0, RATE // 5)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', cil],
                   input=x.astype(np.float32).tobytes(), check=True)
    print(f'{cil}: {len(x) / RATE:.1f} s, {lufs(x):.1f} LUFS, špička {db(np.abs(x).max()):.1f} dB, {os.path.getsize(cil)} B')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit('Použití: python3 scripts/hudba-uprav.py <zdroj.mp3> <cíl.mp3> [ztišení od s] [konec v s]')
    uprav(sys.argv[1], sys.argv[2], *map(float, sys.argv[3:5]))
