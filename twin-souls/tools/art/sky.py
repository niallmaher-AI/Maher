"""
Prepares the sunset sky from two CC0 files by Poly Haven, "The Sky Is On Fire" (see ASSETS.md).

    python3 tools/art/sky.py <folder with the scans> <output folder> <work folder>

Writes dusk.webp, the picture seen in the sky, and light.bin, the same sky with its true brightness. bake-sky.html turns
light.bin into dusk.env, which lights the whole world. Both are turned so that the sun sits where the game's sunlight is.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS = None
SRC, OUT, WORK = map(Path, sys.argv[1:4]); OUT.mkdir(parents=True, exist_ok=True)
SUN_AZIMUTH = 328  # Degrees clockwise from north. Keep in step with SUN in src/world/Atmosphere.ts.

def read_hdr(path):
    data = path.read_bytes(); at = data.index(b'\n\n') + 2; end = data.index(b'\n', at); _, h, _, w = data[at:end].split(); h, w, p = int(h), int(w), end + 1
    out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = data[p]; p += 1
                if n > 128: out[y, x:x + n - 128, c] = data[p]; p += 1; x += n - 128
                else: out[y, x:x + n, c] = np.frombuffer(data, np.uint8, n, p); p += n; x += n
    return out[..., :3].astype(np.float32) * np.exp2(out[..., 3:].astype(np.float32) - 136)

hdr = read_hdr(SRC / 'hdris/the_sky_is_on_fire_2k.hdr'); H, W = hdr.shape[:2]
glow = gaussian_filter(hdr.sum(2)[:H // 2], 12, mode=('nearest', 'wrap')); sun = np.unravel_index(glow.argmax(), glow.shape); print('sun at', sun, 'brightest', hdr.max())
turn = SUN_AZIMUTH / 360 - sun[1] / W
light = np.roll(hdr, round(turn * W), 1)[::2, ::2].copy()
h2, w2 = light.shape[:2]
# The lower half is a seafront. Replace it with dark earth, softly lit by the sky.
row = np.arange(h2) / h2; earth = np.clip((row - .5) / .03, 0, 1)[:, None, None]; sky_mean = light[:h2 // 2].mean((0, 1))
light = light * (1 - earth) + sky_mean * np.array([.24, .19, .145]) * earth; light = np.minimum(light, 30)
np.dstack([light, np.ones((h2, w2))]).astype('<f4').tofile(WORK / 'light.bin'); print('light', light.shape, 'mean', light.mean((0, 1)))

sky = Image.open(SRC / 'backstops/the_sky_is_on_fire.jpg').convert('RGB'); w, h = sky.size
sky = np.asarray(sky.crop((0, 0, w, h // 2)).resize((4096, 1024), Image.LANCZOS)); sky = np.roll(sky, round(turn * 4096), 1)
# Paint out a street lamp that rises into the clouds. Everything lower is hidden by hills and haze in the game.
a, b, keep = int(.462 * 4096), int(.492 * 4096), sky.astype(np.float32); t = np.linspace(0, 1, b - a)[None, :, None]; left, right = (gaussian_filter(keep[:, x - 40:x].mean(1), (4, 0)) for x in (a, b + 40))
sky = keep.copy(); sky[:, a:b] = left[:, None] * (1 - t) + right[:, None] * t; sky[:, a:b] += (keep[:, a - (b - a):a] - gaussian_filter(keep[:, a - (b - a):a], (6, 6, 0))) * .7
sky = np.clip(sky, 0, 255).astype(np.uint8)
Image.fromarray(sky).save(OUT / 'dusk.webp', quality=90, method=5)
