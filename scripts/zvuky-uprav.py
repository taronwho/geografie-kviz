# Úprava zvuků z ElevenLabs do hry (oddíl 96): ořízne ticho, převede na mono, srovná hlasitost a uloží mp3 80 kb/s.
# Použití: python3 scripts/zvuky-uprav.py <zdroj.mp3> <zvuky/jméno.mp3> [hlasitost] [dozvuk]
# hlasitost = cílová hladina nejhlasitějších 50 ms v dB (výchozí -16, zásah a výhra -14, tiché dozvuky -19)
# dozvuk = na kolika posledních sekundách se zvuk plynule ztiší (výchozí 0,03, u šumů aspoň 0,4, jinak konec zní useknutě)
import array
import math
import os
import subprocess
import sys

RATE = 44100


def uprav(zdroj, cil, hladina=-16.0, konec=0.03):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', zdroj, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = array.array('f', raw)
    top = max(abs(v) for v in x)
    start = max(0, next(i for i, v in enumerate(x) if abs(v) > top * 0.03) - 220)
    end = len(x) - next(i for i, v in enumerate(reversed(x)) if abs(v) > top * 0.006) + 1500
    y = x[start:end]
    w = RATE // 20
    loud = max(math.sqrt(sum(v * v for v in y[i:i + w]) / w) for i in range(0, max(1, len(y) - w), w // 4))
    gain = 10 ** (hladina / 20) / loud
    lim = 0.84
    knee = lim * 0.7

    def mekce(s):  # špičky se zaoblí, ať zvuk nepraská
        return s if abs(s) < knee else math.copysign(knee + lim * 0.3 * math.tanh((abs(s) - knee) / (lim * 0.3)), s)
    z = array.array('f', [mekce(v * gain) for v in y])
    nabeh, dozvuk = min(130, len(z)), min(int(konec * RATE), len(z) // 2)
    for i in range(nabeh):
        z[i] *= i / nabeh
    for i in range(dozvuk):
        z[-1 - i] *= (i / dozvuk) ** (2 if konec > 0.1 else 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '80k', cil], input=z.tobytes(), check=True)
    print(f'{cil}: {len(z) / RATE:.2f} s, zesíleno o {20 * math.log10(gain):.1f} dB, {os.path.getsize(cil)} B')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit('Použití: python3 scripts/zvuky-uprav.py <zdroj.mp3> <cíl.mp3> [hlasitost v dB] [dozvuk v s]')
    uprav(sys.argv[1], sys.argv[2], *map(float, sys.argv[3:5]))
