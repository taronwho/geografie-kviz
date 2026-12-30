"""Panel s hvězdami u božského vejce (docs/obrazky/154-hvezdna-obloha.md): malby branding/hvezdy/*.webp → icons/hvezdy/.
Obloha se jen zmenší, hvězdě se odstraní bílé pozadí a ořízne se na čtverec. Spouští se bez parametrů, potřebuje ImageMagick."""
import pathlib, subprocess
SRC, OUT = pathlib.Path('branding/hvezdy'), pathlib.Path('icons/hvezdy')
OUT.mkdir(parents=True, exist_ok=True)
for path in sorted(SRC.glob('*.webp')):
    if path.stem.startswith('obloha'):
        args = ['-resize', '1100x', '-quality', '82']
    else:
        args = ['-alpha', 'set', '-bordercolor', 'white', '-border', '2', '-fuzz', '14%', '-fill', 'none', '-draw', 'matte 0,0 floodfill',
                '-channel', 'A', '-morphology', 'Erode', 'Disk:3', '+channel', '-trim', '+repage', '-resize', '116x116', '-background', 'none', '-gravity', 'center', '-extent', '120x120', '-quality', '90']
    subprocess.run(['convert', str(path), *args, str(OUT / path.name)], check=True)
