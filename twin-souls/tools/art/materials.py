"""
Builds the game's surface textures from scanned CC0 materials (see ASSETS.md for sources).

    python3 tools/art/materials.py <folder with the scans> <output folder>

Some surfaces, such as planks and bark, are scans used almost directly. Others did not exist as scans, so they are composed:
a layout (stones and mortar, straw, burned wood) is worked out as a height map, and each piece is filled with a different part
of a scan. For every surface it writes three pictures:
    <name>.webp    colour
    <name>_n.webp  normal map: which way the surface faces at each point
    <name>_o.webp  red = shade in the cracks, green = roughness, blue = metal
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

SRC, OUT, N = Path(sys.argv[1]), Path(sys.argv[2]), 1024
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N

def scan(folder, part, size=N):
    f = next(p for p in sorted((SRC / folder).iterdir()) if part.lower() in p.name.lower())
    mode = 'RGB' if part.lower() in ('diff', 'color', 'nor') else 'L'
    return np.asarray(Image.open(f).convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255

def blur(a, s): return gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2), mode='wrap')
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grey(c): return c @ np.array([.3, .59, .11], np.float32)
def noise(cells, octaves=4, seed=0):
    """Tileable cloudy noise, 0..1."""
    r, out, amp, total = np.random.default_rng(seed), np.zeros((N, N), np.float32), 1., 0.
    for o in range(octaves):
        c = cells * 2 ** o
        if c > N // 2: break
        g = r.random((c, c), np.float32)
        out += amp * map_coordinates(g, [yy * c, xx * c], order=3, mode='grid-wrap'); total += amp; amp *= .5
    out /= total; return np.clip((out - out.mean()) / (out.std() * 5) + .5, 0, 1)
def recolour(c, mean, contrast=1., saturation=1.):
    g = grey(c)[..., None]; c = g + (c - g) * saturation
    m = c.mean((0, 1)); return np.clip(np.array(mean, np.float32) * (1 + (c / m - 1) * contrast), 0, 1)
def tint(c, t, k): return c * (1 - k[..., None]) + np.array(t, np.float32) * k[..., None]

def normal_from(h, strength):
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * strength; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * strength
    n = np.dstack([dx, -dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def combine(a, b):
    n = np.dstack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * b[..., 2]]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def occlusion(h, strength=1.):
    return np.clip(1 - strength * sum(np.clip(blur(h, s) - h, 0, 1) for s in (3, 9, 24)), 0, 1)
def scanned_normal(folder): return scan(folder, 'nor') * 2 - 1

def save(name, colour, normal, ao, rough, metal=None):
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    full = lambda a: np.broadcast_to(np.asarray(a, np.float32), (N, N))
    im(colour).save(OUT / f'{name}.webp', quality=84, method=5)
    im(normal * .5 + .5).save(OUT / f'{name}_n.webp', quality=88, method=5)
    im(np.dstack([full(ao), full(rough), full(0 if metal is None else metal)])).save(OUT / f'{name}_o.webp', quality=78, method=5)
    print(name, 'mean colour', np.round(colour.mean((0, 1)), 2))

# --- Scans, trimmed to the dark, cold palette of the village ---------------------------------------------------------------
def direct(name, folder, colour_part, mean, contrast, saturation, rough_add=0., ao_part=None, dark=0.):
    c = recolour(scan(folder, colour_part), mean, contrast, saturation); ao = scan(folder, ao_part) if ao_part else 1.
    if dark: c = c * (1 - dark * smooth(.45, .75, noise(3, 5, 3)))[..., None]
    save(name, c, scanned_normal(folder), ao, np.clip(scan(folder, 'rough') + rough_add, 0, 1))
def scans():
    direct('bark', 'bark_brown_02_2k_jpg', 'diff', (.27, .235, .20), 1.1, .45, 0, 'ao')
    direct('rock', 'rock_05_2k_jpg', 'diff', (.33, .30, .275), 1.25, .45, .05, 'ao')
    direct('moss', 'mossy_rock_2k_jpg', 'diff', (.30, .30, .265), 1.0, .42, .05, 'ao')
    direct('grass', 'aerial_grass_rock_2k_jpg', 'diff', (.27, .25, .155), 1.15, .5, 0, 'ao')
    direct('needles', 'forrest_ground_03_2k_jpg', 'diff', (.30, .245, .19), 1.35, .7, 0, 'AO')
    direct('planks', 'WoodFloor041_2K-JPG', 'Color', (.33, .275, .22), 1.1, .7, .12, 'Ambient')
    direct('siding', 'brown_planks_04_2k_jpg', 'diff', (.34, .305, .27), 1.3, .7, .05, 'ao', .35)
def wood():
    c = np.rot90(scan('Wood027_2K-JPG', 'Color')); n = np.rot90(scanned_normal('Wood027_2K-JPG')); n = np.dstack([-n[..., 1], n[..., 0], n[..., 2]])
    # Weathered beams split along the grain.
    line = np.abs(map_coordinates(noise(8, 4, 5), [yy * N * .12 % N, (xx * N * 2.0) % N], order=1, mode='wrap') - .5)
    h = 1 - smooth(.05, 0, line) * .9 + (grey(c) - grey(c).mean()) * .8
    colour = recolour(c, (.31, .235, .17), 1.4, .6) * (.4 + .6 * np.clip(h, 0, 1))[..., None]
    save('wood', colour, combine(normal_from(blur(h, 1), 4), n), occlusion(h), .84)

# --- Stonework -----------------------------------------------------------------------------------------------------------
def stones(rows, cols, jitter, seed):
    """Which stone each point belongs to, and how far it is from that stone's edge (in rows)."""
    r = np.random.default_rng(seed); wob = (noise(10, 4, seed) - .5) * jitter, (noise(10, 4, seed + 1) - .5) * jitter
    heights = r.uniform(.75, 1.3, rows); edges = np.concatenate([[0], np.cumsum(heights) / heights.sum()])
    y, x = (yy + wob[0] / rows) % 1, (xx + wob[1] / rows) % 1
    row = np.clip(np.searchsorted(edges, y, 'right') - 1, 0, rows - 1); stone = np.zeros((N, N), int); dist = np.minimum(y - edges[row], edges[row + 1] - y); next_id = 0
    for k in range(rows):
        w = r.uniform(.55, 1.5, cols); e = np.concatenate([[0], np.cumsum(w) / w.sum()]); shift = r.random(); m = row == k; q = (x[m] + shift) % 1
        i = np.clip(np.searchsorted(e, q, 'right') - 1, 0, cols - 1); stone[m] = next_id + i; next_id += cols
        dist[m] = np.minimum(dist[m], np.minimum(q - e[i], e[i + 1] - q))
    return stone, dist * rows, next_id
def fill(stone, count, sources, seed):
    """Gives every stone its own piece of a scan, turned and shifted, so that no two look alike."""
    r = np.random.default_rng(seed); py, px = np.mgrid[0:N, 0:N]; colour, detail = np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32)
    pick, turn, oy, ox, tone = r.integers(0, len(sources), count), r.integers(0, 4, count), r.integers(0, N, count), r.integers(0, N, count), r.uniform(.62, 1.22, count)
    warm = r.uniform(-.05, .05, count)
    for s, (c, h) in enumerate(sources):
        for t in range(4):
            m = (pick[stone] == s) & (turn[stone] == t); a, b = (py[m], px[m]) if t % 2 == 0 else (px[m], N - 1 - py[m]); a, b = (a + oy[stone[m]]) % N, (b + ox[stone[m]]) % N
            k = tone[stone[m]][:, None]; w = warm[stone[m]]; colour[m] = c[a, b] * k * np.stack([1 + w, np.ones_like(w), 1 - w], 1); detail[m] = h[a, b]
    return colour, detail
def stone_sources(mean):
    rock, sand, moss = scan('rock_05_2k_jpg', 'diff'), scan('sandstone_cracks_2k_jpg', 'diff'), scan('mossy_rock_2k_jpg', 'diff')
    high = lambda c: np.clip((grey(c) - blur(grey(c), 12)) * 1.6 + .5, 0, 1)
    return [(recolour(rock, mean, 1.25, .35), scan('rock_05_2k_jpg', 'disp')), (recolour(sand, np.array(mean) * 1.12, 1.9, .3), high(sand)), (recolour(moss, np.array(mean) * .92, .9, .35), high(moss)), (recolour(rock, np.array(mean) * .85, 1.1, .25), scan('rock_05_2k_jpg', 'disp'))]
def stonework(name, rows, cols, mean, mortar, gap, dome, jitter, seed, rough, strength=26, moss=0., crack=0.):
    stone, d, count = stones(rows, cols, jitter, seed); colour, detail = fill(stone, count, stone_sources(mean), seed + 5)
    chip = (noise(28, 4, seed + 9) - .5) * gap * 1.6; face = smooth(gap * .35, gap * 1.5, d + chip); body = np.sqrt(np.clip(d / .5, 0, 1))
    level = np.random.default_rng(seed + 2).uniform(0, .16, count)[stone]
    h = face * (.45 + dome * body + level) + (detail - .5) * (.10 + .12 * face) + noise(90, 3, seed + 3) * .05
    if crack:
        line = smooth(.018, 0, np.abs(noise(5, 5, 71) - .5)) * smooth(.5, .6, noise(3, 3, 72)); h -= line * crack; colour *= (1 - line * .75)[..., None]
    sand = recolour(scan('sandstone_cracks_2k_jpg', 'diff'), mortar, 1.5, .4); ao = occlusion(h, 1.5)
    colour = sand * (1 - face[..., None]) + colour * face[..., None]
    if moss: k = moss * smooth(.52, .68, noise(4, 5, seed + 20)) * (1 - .55 * face); colour = tint(colour, (.17, .185, .09), k)
    colour *= (.55 + .45 * ao)[..., None]; grime = noise(3, 5, seed + 30); colour *= (.8 + .4 * grime)[..., None]
    save(name, colour, normal_from(blur(h, .7), strength), ao, np.clip(rough + (1 - face) * .1 - (detail - .5) * .1, 0, 1))
def walls():
    stonework('masonry', 7, 4, (.37, .345, .31), (.25, .22, .19), .085, .34, .42, 11, .87, 24, .5)
    stonework('flagstone', 4, 3, (.33, .315, .29), (.115, .10, .085), .035, .10, .2, 23, .72, 22, .35)
    stonework('ancient', 3, 2, (.205, .215, .255), (.05, .05, .065), .016, .05, .03, 37, .5, 20, 0, .35)
def plaster():
    c = scan('sandstone_cracks_2k_jpg', 'diff'); wall = recolour(c, (.50, .455, .38), 1.7, .5); stain = noise(3, 6, 5); wall *= (.74 + .42 * stain)[..., None]
    lost = smooth(.70, .74, noise(3, 6, 8) + (noise(40, 2, 9) - .5) * .06)
    # Under the lime lies daub: earth and chopped straw pressed on to a woven lattice.
    daub = recolour(scan('forrest_ground_03_2k_jpg', 'diff'), (.36, .295, .225), 1.2, .8); lath = .5 + .5 * np.sin(yy * np.pi * 2 * 22 + (noise(6, 3, 12) - .5) * 5); daub *= (.78 + .3 * lath)[..., None]
    h = (1 - lost) * .5 + lost * lath * .12 + noise(5, 4, 14) * .22
    ao = occlusion(h, 1.6); colour = wall * (1 - lost[..., None]) + daub * lost[..., None]
    save('plaster', colour * (.7 + .3 * ao)[..., None], combine(normal_from(blur(h, .8), 16), scanned_normal('sandstone_cracks_2k_jpg')), ao, .93)

# --- Straw, char, mail and cloth ------------------------------------------------------------------------------------------
def thatch():
    S, layers = N, 5; tone, height = Image.new('L', (S, S), 40), Image.new('L', (S, S), 0); dt, dh = ImageDraw.Draw(tone), ImageDraw.Draw(height)
    # Straw is laid from the eaves upwards, so that each course covers the top of the one below.
    for layer in range(layers * 5):
        top = 1 - layer / (layers * 5)
        for _ in range(1500):
            x, y, l, lean = rng.random() * S, (top + rng.normal(0, .02)) * S, rng.uniform(.10, .23) * S, rng.normal(0, .07); g, w = int(np.clip(rng.normal(150, 45), 30, 250)), int(rng.choice([1, 2, 2, 3])); q = int(np.clip(110 + layer % 5 * 26 + rng.normal(0, 22), 0, 255))
            for ox in (-S, 0, S):
                for oy in (-S, 0, S):
                    a, b = (x + ox, y + oy), (x + ox + lean * l, y + oy + l)
                    if max(a[0], b[0]) < 0 or min(a[0], b[0]) > S or b[1] < 0 or a[1] > S: continue
                    dt.line([a, b], fill=g, width=w); dh.line([a, b], fill=q, width=w)
    t, h = np.asarray(tone, np.float32) / 255, np.asarray(height, np.float32) / 255; course = (yy * layers) % 1; rot = smooth(.42, .7, noise(3, 6, 21)); ao = occlusion(blur(h, .8), 1.8)
    colour = (np.array([.47, .39, .25]) * (1 - rot[..., None]) + np.array([.20, .18, .145]) * rot[..., None]) * (.35 + t * 1.0)[..., None] * (.55 + .45 * smooth(0, .3, course))[..., None] * (.45 + .55 * ao)[..., None]
    save('thatch', colour.astype(np.float32), normal_from(blur(h + smooth(0, .12, course) * .25, .7), 5), ao, .95)
def charred():
    # Burned timber shrinks into blocks along the grain, with ash left in the cracks.
    pts = np.array([((i + rng.random() * .5) / 40, (j + rng.random() * .8 + (i % 2) * .5) / 14) for i in range(40) for j in range(14)]) % 1
    all_pts = np.concatenate([pts + (a, b) for a in (-1, 0, 1) for b in (-1, 0, 1)]) * (40, 14); w1, w2 = (noise(9, 4, 3) - .5) * .7, (noise(9, 4, 4) - .5) * .7
    d, _ = cKDTree(all_pts).query(np.stack([(xx * 40 + w1).ravel(), (yy * 14 + w2).ravel()], 1).astype(np.float32), k=2, workers=-1); edge = (d[:, 1] - d[:, 0]).reshape(N, N).astype(np.float32)
    face = smooth(.02, .3, edge); fibre = grey(np.rot90(scan('Wood027_2K-JPG', 'Color'))); fibre = (fibre - fibre.mean()) * 2; h = face * .4 + fibre * .4 + noise(40, 3, 6) * .1
    ash = smooth(.55, .75, noise(6, 5, 17)) * .55 + (1 - face) * .16; c = .040 + face * .022 + fibre * .06
    save('charred', np.clip(np.dstack([c * 1.05 + ash * .19, c + ash * .18, c * .95 + ash * .17]), .01, 1), normal_from(blur(h, .8), 5), occlusion(h, 1), np.clip(.66 + ash * .5, 0, 1))
def mail():
    # Riveted rings, each row linked through the one above. Two overlapping sets of rings, alternately in front.
    k = 26; h = np.zeros((N, N), np.float32)
    for row in (0, 1):
        for front in (0, 1):
            u, v = xx * k + .5 * row + .25 * front, yy * k * 1.25 + .5 * row; col = np.floor(u); fu, fv = u - col - .5, v - np.floor(v) - .5; r = np.hypot(fu, fv * .85); ring = np.sqrt(np.clip(1 - ((r - .43) / .115) ** 2, 0, 1))
            h = np.maximum(h, ring * (.75 + .25 * np.clip((fv if row else -fv) * 2 + .5, 0, 1)))
    ao = occlusion(h, 1.2); wear = noise(4, 5, 33); c = (.10 + h * .62) * (.72 + .5 * wear); rust = smooth(.6, .8, noise(5, 5, 34))[..., None] * .5
    save('mail', np.dstack([c, c, c * 1.02]) * (1 - rust) + np.dstack([c * .8, c * .52, c * .34]) * rust, normal_from(blur(h, .6), 6), ao, np.clip(.42 + (1 - h) * .4 + rust[..., 0] * .4, 0, 1), smooth(.1, .5, h) * .9)
def metal():
    base = scan('Metal009_2K-JPG', 'Color'); dent = noise(12, 3, 41); scratch = Image.new('L', (N, N), 0); d = ImageDraw.Draw(scratch)
    for _ in range(420): x, y, a, l = rng.random() * N, rng.random() * N, rng.normal(.6, .7), rng.uniform(15, 130); d.line([x, y, x + np.cos(a) * l, y + np.sin(a) * l], fill=int(rng.uniform(40, 200)), width=1)
    s = blur(np.asarray(scratch, np.float32) / 255, .5); tarnish = smooth(.5, .78, noise(4, 6, 42)); g = (.70 + (grey(base) - grey(base).mean())) * (.9 + s * .35) * (1 - tarnish * .42)
    save('metal', np.dstack([g, g * (1 - tarnish * .05), g * (1 - tarnish * .13)]), normal_from(dent * 1.4 - s * .10, 7), 1 - tarnish * .15, np.clip(.36 + tarnish * .32 + s * .12, 0, 1), 1 - tarnish * .35)
def leather():
    pts = rng.random((9000, 2)); wrap = np.concatenate([pts + (a, b) for a in (-1, 0, 1) for b in (-1, 0, 1)]); wrap = wrap[((wrap > -.05) & (wrap < 1.05)).all(1)]
    d, _ = cKDTree(wrap).query(np.stack([(xx + (noise(20, 3, 50) - .5) * .02).ravel(), yy.ravel()], 1), k=2, workers=-1); grain = smooth(0, .006, (d[:, 1] - d[:, 0]).reshape(N, N)).astype(np.float32)
    crease = smooth(.035, 0, np.abs(noise(22, 4, 51) - .5)) * smooth(.45, .7, noise(5, 4, 54)); wear = noise(3, 6, 52); h = grain * .35 - crease * .2 + noise(8, 3, 53) * .3; c = (.70 + (wear - .5) * .75) * (.82 + .18 * grain) * (1 - crease * .12)
    save('leather', np.dstack([c, c, c]), normal_from(blur(h, .8), 6), occlusion(h, .6), np.clip(.50 + (1 - wear) * .28 + crease * .1, 0, 1))
def cloth():
    k = 88; u, v = xx * k + (noise(20, 3, 60) - .5) * .8, yy * k + (noise(20, 3, 61) - .5) * .8; over = (np.floor(u) + np.floor(v)) % 2
    warp, weft = np.abs(np.sin(u * np.pi)), np.abs(np.sin(v * np.pi)); h = np.where(over > 0, warp * (.6 + .4 * weft), weft * (.6 + .4 * warp)); slub = noise(64, 2, 62); w = noise(3, 6, 63); c = (.74 + (w - .5) * .08 + (slub - .5) * .22) * (.72 + .28 * h)
    save('cloth', np.dstack([c, c, c]), normal_from(blur(h * .5 + noise(7, 4, 64) * .5, .6), 3.2), .75 + .25 * h, .94)
def ash():
    c = recolour(scan('sandstone_cracks_2k_jpg', 'diff'), (.385, .37, .355), 1.3, .15); bits = smooth(.68, .78, noise(60, 3, 70)); c *= (1 - bits * .75)[..., None] * (.8 + .4 * noise(4, 5, 71))[..., None]
    h = noise(9, 6, 72) + bits * .12; save('ash', c, combine(normal_from(blur(h, .7), 9), scanned_normal('sandstone_cracks_2k_jpg')), occlusion(h), .96)
def mud():
    c = recolour(scan('rock_05_2k_jpg', 'diff'), (.265, .21, .165), 1.1, .7); g = noise(6, 6, 80); pebble = smooth(.7, .78, noise(46, 2, 81)); h = g * .8 + pebble * .18; c *= (.62 + .76 * g)[..., None]; c = tint(c, (.36, .33, .30), pebble * .6)
    save('mud', c, combine(normal_from(blur(h, .8), 11), scanned_normal('rock_05_2k_jpg')), occlusion(h), np.clip(.62 + g * .5, 0, 1))

ALL = [scans, wood, walls, plaster, thatch, charred, mail, metal, leather, cloth, ash, mud]
if __name__ == '__main__':
    want = sys.argv[3:]
    for f in ALL:
        if not want or f.__name__ in want: f()
