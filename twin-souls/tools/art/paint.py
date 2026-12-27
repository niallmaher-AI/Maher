"""Paints over the scanned pictures of surfaces, so that stone, wood and cloth look like brushwork instead of photographs.

    python3 tools/art/paint.py

Reads public/assets/materials and writes public/assets/painted. It needs Pillow and NumPy.

The method is the Kuwahara filter: every dot takes the average colour of whichever neighbouring patch is the most even. Small
grain disappears and edges stay sharp, which is what a painter does with a wide brush. Dark cracks are then made lighter and
colours a little richer. The pictures repeat, so the filter reads round their edges, and no seam appears.
"""
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parents[2] / 'public/assets'
SIZE = 1024
# How wide the brush is for each surface, in dots. Small patterns such as rings of mail need a small brush.
BRUSH = {'mail': 1, 'metal': 3, 'cloth': 3, 'leather': 4, 'thatch': 3, 'needles': 3, 'grass': 4, 'moss': 4, 'bark': 5}


def box(a, r):
    """The average of a square of r + 1 dots whose first corner is each dot, reading round the edges."""
    n = r + 1
    for axis in (0, 1):
        p = np.concatenate([a, np.take(a, range(n), axis)], axis).cumsum(axis, dtype=np.float64)
        lead = np.take(p, range(n - 1, n - 1 + a.shape[axis]), axis)
        back = np.concatenate([np.zeros_like(np.take(p, [0], axis)), np.take(p, range(a.shape[axis] - 1), axis)], axis)
        a = ((lead - back) / n).astype(np.float32)
    return a


def brush(a, r):
    mean = box(a, r); grey = a.mean(2, keepdims=True); spread = box(grey * grey, r) - box(grey, r) ** 2
    best = None
    for dy in (0, r):
        for dx in (0, r):
            m, s = np.roll(mean, (dy, dx), (0, 1)), np.roll(spread, (dy, dx), (0, 1))
            if best is None: best, low = m, s
            else: pick = s < low; best = np.where(pick, m, best); low = np.where(pick, s, low)
    return best


def main():
    out = HERE / 'painted'; out.mkdir(exist_ok=True)
    for file in sorted((HERE / 'materials').glob('*.webp')):
        name, kind = (file.stem[:-2], file.stem[-1]) if file.stem[-2:] in ('_n', '_o') else (file.stem, '')
        a = np.asarray(Image.open(file).convert('RGB').resize((SIZE, SIZE)), np.float32) / 255; r = BRUSH.get(name, 7)
        if kind == 'o': continue  # Shade, roughness and metal are used as they are.
        for k in (r, max(1, r * 2 // 3), max(1, r // 2)): a = brush(a, k)
        if not kind:
            grey = a.mean(2, keepdims=True); middle = float(np.median(grey))
            a = middle * 0.34 + a * 0.80 + (a - grey) * 0.75  # Cracks lighter, colours richer.
            bump = file.with_name(f'{name}_n.webp')
            if bump.exists():  # A painter puts light on every upper edge and shade under it, so that shapes read without fine detail.
                n = np.asarray(Image.open(bump).convert('RGB').resize((SIZE, SIZE)), np.float32)[:, :, 1:2] / 255 - 0.5; a = a * (1 + brush(np.repeat(n, 3, 2), 4) * 0.9)
        Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).save(out / file.name, quality=88 if kind else 84)
        print(file.name, (out / file.name).stat().st_size // 1000, 'KB')


main()
