# Hádej, co jsem a Hádej, kde jsem: návštěvnost článků české Wikipedie za měsíc z dumpu Wikimedia pageview_complete
# (https://dumps.wikimedia.org/other/pageview_complete/monthly/, jen lidé, user). Hromadná náhrada REST API pageviews, které
# při tisících dotazů odpovídá 429. Soubor má přes 4 GB, řádky jsou seřazené podle wiki, proto se binárním hledáním přes
# rozsahy HTTP najde úsek cs.wikipedia (asi 25 MB) a rozbalí se jen ten, od začátku bloku bzip2 (blok začíná na libovolném bitu).
# Výstup: TSV titulek (s podtržítky) tabulátor počet (součet přes desktop, mobilní web a aplikaci).
# Spuštění pro každý měsíc období (scripts/lib/hadej-urovne.mjs MONTHS), asi 25 s na měsíc:
#   python3 scripts/hadej-zobrazeni-dump.py 2026-11 DIR/cs-2026-11.tsv
# a potom node scripts/hadej-urovne.mjs --stahnout --z-dumpu=DIR (součet do scripts/hadej-cs-zobrazeni.json).
import sys, bz2, subprocess, collections
import numpy as np

CODE = b'cs.wikipedia'
MAGIC = 0x314159265359
PATTERNS = []
for s in range(8):
    v = MAGIC << (56 - 48 - s)  # 7 bajtů, magie od bitu s
    b = v.to_bytes(7, 'big')
    full = b[1:6] if s else b[0:6]
    PATTERNS.append((s, full, 1 if s else 0))

def fetch(url, start, end):
    return subprocess.run(['curl', '-sf', '-r', f'{start}-{end}', url], check=True, capture_output=True).stdout

def bits_at(data, bit, n):
    byte = bit >> 3
    chunk = int.from_bytes(data[byte:byte + 8], 'big')
    total = len(data[byte:byte + 8]) * 8
    return (chunk >> (total - (bit & 7) - n)) & ((1 << n) - 1)

def find_block(data, start=0):
    best = None
    for s, full, lead in PATTERNS:
        pos = start
        while True:
            i = data.find(full, pos)
            if i < 0:
                break
            bit = (i - lead) * 8 + s
            if bit >= 0 and bits_at(data, bit, 48) == MAGIC:
                if best is None or bit < best:
                    best = bit
                break
            pos = i + 1
    return best

def shift_bytes(arr, s, nxt):
    # arr: uint8, výstup bajty posunuté o s bitů doleva, nxt = první bajt dalšího kusu
    if s == 0:
        return arr.tobytes()
    ext = np.append(arr, np.uint8(nxt))
    return ((ext[:-1].astype(np.uint16) << s | ext[1:].astype(np.uint16) >> (8 - s)) & 0xFF).astype(np.uint8).tobytes()

def first_code(url, offset):
    data = fetch(url, offset, offset + 700000)
    bit = find_block(data)
    if bit is None:
        return None
    s = bit & 7
    arr = np.frombuffer(data[bit >> 3:], dtype=np.uint8)
    stream = b'BZh9' + shift_bytes(arr[:-1], s, arr[-1])
    d = bz2.BZ2Decompressor()
    try:
        out = d.decompress(stream, max_length=200000)
    except Exception:
        out = b''
    lines = out.split(b'\n')
    return lines[1].split(b' ')[0] if len(lines) > 2 else None

def search(url, size, pred, lo=0, hi=None, step=3_000_000):
    # nejmenší offset (s přesností step), kde pred(kód) platí; pred je monotónní
    hi = size if hi is None else hi
    while hi - lo > step:
        mid = (lo + hi) // 2
        code = first_code(url, mid)
        if code is None or pred(code):
            hi = mid
        else:
            lo = mid
    return lo, hi

def main():
    month, out = sys.argv[1], sys.argv[2]  # např. 2026-11
    y, m = month.split('-')
    url = f'https://dumps.wikimedia.org/other/pageview_complete/monthly/{y}/{y}-{m}/pageviews-{y}{m}-user.bz2'
    head = subprocess.run(['curl', '-sfI', url], check=True, capture_output=True, text=True).stdout
    size = int([l for l in head.splitlines() if l.lower().startswith('content-length')][0].split(':')[1])
    lo, _ = search(url, size, lambda c: c >= CODE)
    _, hi = search(url, size, lambda c: c > CODE, lo=lo)
    sys.stderr.write(f'{month}: úsek {lo}..{hi} ({(hi - lo) / 1e6:.1f} MB)\n')
    proc = subprocess.Popen(['curl', '-sf', '-r', f'{lo}-{hi + 1_000_000}', url], stdout=subprocess.PIPE)
    first = proc.stdout.read(4_000_000)
    bit = find_block(first)
    s = bit & 7
    buf = np.frombuffer(first[bit >> 3:], dtype=np.uint8)
    d = bz2.BZ2Decompressor()
    views = collections.Counter()
    rest = b''
    state = {'seen': False, 'done': False}

    def feed(raw):
        nonlocal rest
        try:
            text = d.decompress(raw)
        except (EOFError, OSError):
            state['done'] = True
            return
        lines = (rest + text).split(b'\n')
        rest = lines.pop()
        for line in lines:
            sp = line.split(b' ')
            if len(sp) < 5:
                continue
            if sp[0] == CODE:
                state['seen'] = True
                try:
                    views[sp[1]] += int(sp[4])
                except ValueError:
                    pass
            elif state['seen'] and sp[0] > CODE:
                state['done'] = True
                return

    pending = buf
    feed(b'BZh9')
    while not state['done']:
        chunk = proc.stdout.read(4_000_000)
        if not chunk:
            if len(pending):
                feed(shift_bytes(pending[:-1], s, pending[-1]) + (bytes([(int(pending[-1]) << s) & 0xFF]) if s else bytes([pending[-1]])))
            break
        arr = np.frombuffer(chunk, dtype=np.uint8)
        feed(shift_bytes(pending, s, arr[0]))
        pending = arr
    proc.kill()
    if not state['seen']:
        sys.exit(f'{month}: cs.wikipedia nenalezena')
    with open(out, 'wb') as f:
        for title, n in views.items():
            f.write(title + b'\t' + str(n).encode() + b'\n')
    sys.stderr.write(f'{month}: {len(views)} článků, konec {"ano" if state["done"] else "ne"}\n')

main()
