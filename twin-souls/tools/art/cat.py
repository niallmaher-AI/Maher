"""Builds the black and white cat: its body, coat, eyes, whiskers, and a skeleton to move it. Made from nothing but the numbers below.

  python cat.py <output folder>            (needs numpy, scipy, pillow, xatlas and fast_simplification)
  node tools/art/squeeze.mjs animals       (then packs the model small)

How it works: the cat is described as about sixty rounded shapes that melt into each other, as if pressed together from
clay. Each belongs to a bone. A grid of points finds the surface of the clay, and a point on that surface follows the bones
whose shapes are nearest to it. The coat is one picture: its colours say black or white, and its fourth channel holds how
long each hair is, which src/world/Cat.ts uses to draw the fur in layers.

Sizes are in metres, for a real cat. +y is up, +z is forwards, and the cat's left is +x.
"""
import json, os, struct, sys
import numpy as np
import fast_simplification, xatlas
from PIL import Image, ImageFilter
from scipy import ndimage, sparse
from scipy.sparse.linalg import splu

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# --- Bones: name, parent, position. Those that end in L are copied to the other side ---------------------------------------
BONES = [('hips', None, (0, .235, -.125)), ('loin', 'hips', (0, .242, -.075)), ('back', 'loin', (0, .242, -.01)), ('chest', 'back', (0, .236, .055)),
         ('neck', 'chest', (0, .252, .118)), ('nape', 'neck', (0, .278, .148)), ('head', 'nape', (0, .303, .176)), ('jaw', 'head', (0, .297, .207)),
         ('earL', 'head', (.026, .342, .190)), ('lidL', 'head', (.0190, .3180, .2150)),
         ('scapL', 'chest', (.030, .262, .075)), ('armL', 'scapL', (.036, .192, .122)), ('elbowL', 'armL', (.037, .125, .070)), ('wristL', 'elbowL', (.034, .036, .084)), ('pawL', 'wristL', (.034, .012, .094)),
         ('thighL', 'hips', (.031, .222, -.130)), ('kneeL', 'thighL', (.041, .148, -.082)), ('hockL', 'kneeL', (.036, .074, -.164)), ('footL', 'hockL', (.034, .012, -.146))]
TAIL = 9; tail_at = [(0, .248 - .012 * (i / TAIL), -.172 - i * .0335) for i in range(TAIL + 1)]
BONES += [(f'tail{i + 1}', f'tail{i}' if i else 'hips', tail_at[i]) for i in range(TAIL)]
bones = []
for n, p, at in BONES:
    bones.append((n, p, at))
    if n.endswith('L') and not n.startswith('tail'): bones.append((n[:-1] + 'R', p[:-1] + 'R' if p.endswith('L') else p, (-at[0], at[1], at[2])))
index = {n: i for i, (n, _, _) in enumerate(bones)}; at = {n: np.array(a) for n, _, a in bones}

# --- Clay ------------------------------------------------------------------------------------------------------------------
def ellipsoid(c, r, tilt=0):
    """`tilt` turns it nose down, in radians."""
    c, r = np.array(c), np.array(r); cs, sn = np.cos(tilt), np.sin(tilt)
    def f(p):
        q = p - c; q = np.stack([q[..., 0], q[..., 1] * cs + q[..., 2] * sn, -q[..., 1] * sn + q[..., 2] * cs], -1)
        a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / (r * r), axis=-1); return a * (a - 1) / np.maximum(b, 1e-6)
    return f
def cone(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; n = d @ d
    def f(p):
        t = np.clip((p - a) @ d / n, 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return f
SHAPES = []  # (function, bone, softness)
def add(f, bone, soft=.012): SHAPES.append((f, bone, soft))
def both(make, bone, soft=.012):
    for s, e in ((1, 'L'), (-1, 'R')): add(make(s), bone + e if bone + e in index else bone, soft)

add(ellipsoid((0, .208, .068), (.052, .066, .082)), 'chest', .02); add(ellipsoid((0, .202, .010), (.055, .066, .078)), 'back', .02)
add(ellipsoid((0, .204, -.052), (.053, .061, .070)), 'loin', .02); add(ellipsoid((0, .215, -.118), (.049, .056, .064)), 'hips', .02)
add(ellipsoid((0, .206, .124), (.036, .044, .034), -.3), 'chest', .018)
add(cone((0, .232, .108), (0, .262, .142), .045, .039), 'neck', .016); add(cone((0, .262, .142), (0, .296, .178), .039, .034), 'nape', .014)
# The head.
add(ellipsoid((0, .3195, .197), (.0375, .0325, .0395)), 'head', .008)
both(lambda s: ellipsoid((s * .0215, .3035, .2030), (.0230, .0205, .0235)), 'head', .009)          # cheeks
both(lambda s: ellipsoid((s * .0195, .3175, .2135), (.0170, .0165, .0172)), 'head', .007)          # around the eyes
add(ellipsoid((0, .3035, .2290), (.0175, .0135, .0185)), 'head', .007)                             # muzzle
both(lambda s: ellipsoid((s * .0080, .3000, .2405), (.0100, .0083, .0092)), 'head', .0025)         # whisker pads
add(ellipsoid((0, .2925, .2355), (.0082, .0060, .0098)), 'jaw', .0030)                             # chin
add(cone((0, .3290, .2255), (0, .3105, .2470), .0115, .0062), 'head', .006)                        # bridge of the nose
add(ellipsoid((0, .3088, .2510), (.0052, .0036, .0034)), 'head', .0014)                            # nose
both(lambda s: cone((s * .010, .3320, .2235), (s * .028, .3290, .2110), .0070, .0060), 'head', .005)  # brows
def ear(s):
    base = np.array([s * .0250, .3380, .1930]); up = unit(np.array([s * .34, 1, -.06])); face = unit(np.array([s * .42, 0, 1.])); face = unit(face - up * (face @ up)); side = np.cross(up, face)
    def solid(p, back=0., thin=1.):
        q = p - base; v = q @ up; t = np.clip(v / .047, 0, 1); w = (.0195 * (1 - t) ** .72 + .0008) * thin; d = (.0125 * (1 - t) ** .8 + .0011) * thin; u = q @ side; f = q @ face - back + .16 * v
        a = np.hypot(u / w, f / d); return np.maximum((a - 1) * d / np.maximum(1, a * d / w * .5 + .5), np.maximum(v - .0465, -.008 - v))
    return lambda p: np.maximum(solid(p), -solid(p, .0095, .93))
both(ear, 'ear', .0035)
# Front legs.
both(lambda s: ellipsoid((s * .036, .212, .092), (.018, .046, .034), .45), 'scap', .012)
both(lambda s: cone((s * .037, .190, .114), (s * .037, .130, .073), .0250, .0170), 'arm', .010)
both(lambda s: cone((s * .037, .128, .071), (s * .034, .040, .083), .0168, .0108), 'elbow', .006)
both(lambda s: cone((s * .034, .036, .084), (s * .034, .016, .094), .0112, .0112), 'wrist', .005)
# Hind legs.
both(lambda s: ellipsoid((s * .031, .188, -.116), (.0230, .0520, .0440), -.35), 'thigh', .013)
both(lambda s: cone((s * .036, .185, -.108), (s * .040, .150, -.088), .0300, .0190), 'thigh', .010)
both(lambda s: cone((s * .041, .148, -.084), (s * .036, .078, -.160), .0195, .0098), 'knee', .007)
both(lambda s: cone((s * .036, .076, -.163), (s * .034, .016, -.148), .0100, .0100), 'hock', .005)
for bone, z in (('paw', .100), ('foot', -.139)):
    both(lambda s: ellipsoid((s * .034, .0125, z), (.0140, .0122, .0170)), bone, .005)
    for k, (dx, dz) in enumerate(((-.0098, .0085), (-.0034, .0132), (.0034, .0132), (.0098, .0085))):
        both(lambda s: ellipsoid((s * .034 + dx, .0088, z + dz), (.0047, .0074, .0068)), bone, .0016)
for i in range(TAIL): add(cone(tail_at[i], tail_at[i + 1], .0105 - i * .00055, .0105 - (i + 1) * .00055), f'tail{i + 1}', .006)

EYE = [np.array([s * .0190, .3180, .2150]) for s in (1, -1)]; EYE_R = .0118
# The opening between the lids is smaller than the eye, a little wider than it is high, and lifted at its outer corner.
def opening(p, e):
    s = np.sign(e[0]); q = p - e; x, y = q[..., 0] * .97 + s * -.12 * q[..., 1], q[..., 1] * .97 - s * .12 * q[..., 0]; a = np.hypot(x / .0112, y / .0098); return np.maximum((a - 1) * .0085, -q[..., 2])
def clay(p, each=False):
    """Distance to the surface. With `each`, the distance to every shape as well."""
    ds = [f(p) for f, _, _ in SHAPES]; d = ds[0]
    for x, (_, _, k) in zip(ds[1:], SHAPES[1:]): h = np.clip(.5 + .5 * (d - x) / k, 0, 1); d = d * (1 - h) + x * h - k * h * (1 - h)
    for e in EYE: x = -np.minimum(np.linalg.norm(p - e, axis=-1) - EYE_R - .0004, opening(p, e)); h = np.clip(.5 + .5 * (x - d) / .0025, 0, 1); d = d * (1 - h) + x * h + .0025 * h * (1 - h)
    return (d, np.stack(ds, -1)) if each else d
def slope(p, e=4e-4): return unit(np.stack([clay(p + e * a) - clay(p - e * a) for a in np.eye(3)], -1))

# --- The surface -----------------------------------------------------------------------------------------------------------
def skin(lo, hi, cell):
    """Surface nets: one point in each grid cell that the surface passes through, joined to its neighbours."""
    n = np.ceil((np.array(hi) - lo) / cell).astype(int) + 1; axes = [lo[i] + np.arange(n[i]) * cell for i in range(3)]
    d = np.concatenate([clay(np.stack(np.meshgrid(axes[0][i:i + 16], axes[1], axes[2], indexing='ij'), -1)) for i in range(0, n[0], 16)])
    inside = d < 0; total = np.zeros(n - 1); mid = np.zeros((*(n - 1), 3)); c = np.moveaxis(np.indices(n - 1), 0, -1).astype(float)
    corner = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; cut = lambda a, o: a[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    for a in corner:
        for x in range(3):
            if a[x]: continue
            b = tuple(v + (i == x) for i, v in enumerate(a)); da, db = cut(d, a), cut(d, b); hit = (da < 0) != (db < 0); t = np.where(hit, da / np.where(hit, da - db, 1), 0)
            for i in range(3): mid[..., i] += hit * (a[i] + (t if i == x else 0))
            total += hit
    used = total > 0; ids = -np.ones(n - 1, int); ids[used] = np.arange(used.sum()); points = (c[used] + mid[used] / total[used][:, None]) * cell + lo; faces = []
    for x in range(3):
        y, z = (x + 1) % 3, (x + 2) % 3; s0 = [slice(1, -1)] * 3; s1 = list(s0); s0[x] = slice(0, -1); s1[x] = slice(1, None); a, b = inside[tuple(s0)], inside[tuple(s1)]
        for change, flip in ((a & ~b, False), (~a & b, True)):
            q = np.argwhere(change); q[:, y] += 1; q[:, z] += 1; ring = []
            for dy, dz in ((0, 0), (1, 0), (1, 1), (0, 1)): r = q.copy(); r[:, y] -= dy; r[:, z] -= dz; ring.append(ids[tuple(r.T)])
            f = np.stack(ring, -1); f = f[:, ::-1] if flip else f; faces += [f[:, [0, 1, 2]], f[:, [0, 2, 3]]]
    return points, np.concatenate(faces)
def settle(p, times=4):
    for _ in range(times): p = p - slope(p) * np.clip(clay(p), -.002, .002)[:, None] * .9
    return p
print('Finding the surface'); points, faces = skin(np.array([-.075, -.004, -.49]), (.075, .405, .27), .0018)
def largest(p, f):
    n, lab = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(p), len(p))), False)
    keep = lab == np.bincount(lab).argmax(); new = np.cumsum(keep) - 1; return p[keep], new[f[keep[f[:, 0]]]]
points, faces = largest(points, faces); print(len(points), 'points')
# The head keeps more points than the body: it is stretched while the others are thinned out.
def swell(p): w = step(.150, .185, p[:, 2]) * step(.27, .29, p[:, 1]); return p * (1 + 1.0 * w)[:, None]
order = np.arange(len(points)); big = swell(points).astype('f4'); small, faces2 = fast_simplification.simplify(big, faces.astype('u4'), target_count=17000)[:2]
from scipy.spatial import cKDTree
points = points[cKDTree(big).query(small)[1]]; faces = faces2.astype(int); points = settle(points); ok = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2]); faces = faces[ok]
normals = slope(points)
fn = np.cross(points[faces[:, 1]] - points[faces[:, 0]], points[faces[:, 2]] - points[faces[:, 0]]); bad = (fn * normals[faces[:, 0]]).sum(1).mean() < 0
if bad: faces = faces[:, ::-1]
print(len(points), 'points and', len(faces), 'triangles kept')

# --- Which bones each point follows ----------------------------------------------------------------------------------------
_, near = clay(points, True); w = np.zeros((len(points), len(bones)))
for k, (_, b, _) in enumerate(SHAPES): w[:, index[b]] = np.maximum(w[:, index[b]], np.exp(-np.maximum(near[:, k] - near.min(1), 0) / .0045))
w /= w.sum(1, keepdims=True)
edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(len(edges) * 2), (np.r_[edges[:, 0], edges[:, 1]], np.r_[edges[:, 1], edges[:, 0]])), (len(points),) * 2).tocsr(); A.data[:] = 1
L = sparse.diags(np.asarray(A.sum(1)).ravel()) - A; soft = np.where((points[:, 2] > .17) & (points[:, 1] > .27), .6, 9.0) * np.where(points[:, 1] < .10, .35, 1)
w = splu((sparse.identity(len(points)) + sparse.diags(soft) @ L).tocsc()).solve(w); w = np.maximum(w, 0)
best = np.argsort(-w, 1)[:, :4]; weight = np.take_along_axis(w, best, 1); weight /= weight.sum(1, keepdims=True)

# --- The coat ----------------------------------------------------------------------------------------------------------------
rng = np.random.default_rng(7); cube = rng.random((24, 24, 24))
def noise(p, size): return ndimage.map_coordinates(cube, (p / size % 24).T, order=1, mode='grid-wrap') * 2 - 1
def white(p):
    """1 where the coat is white, 0 where it is black, as a soft distance in millimetres turned into a step."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; out = np.full(len(p), -9.)
    put = lambda v: np.maximum(out, v * 1000)
    head = (z > .168) & (y > .275)
    muzzle = -ellipsoid((0, .2960, .2440), (.0235, .0170, .0300))(np.stack([x, y, z], -1)); blaze = np.where(head & (z > .19), .0052 * step(.366, .322, y) + .0012 * (p[:, 0] > 0) - np.abs(p[:, 0] - .0008), -1)
    out = np.where(head, put(np.maximum(muzzle, blaze)), out)
    bib = np.where((z > .085) & (y > .150) & (y < .297), np.minimum(.030 * step(.302, .240, y) - x, (z - .112 - .35 * np.maximum(y - .215, 0))), -1); out = put(bib)
    out = put(np.where((z < .128) & (z > -.10) & (y > .132), .178 - y - 3 * np.maximum(0, x - .016) - .10 * np.abs(z), -1))
    out = np.where(y < .12, np.maximum(out, (np.where(z > 0, .050, .068) - y) * 1000), out); out = put(-.428 - z)
    return step(-.9, .9, out + noise(p, .0045) * 1.5 + noise(p, .0015) * 1.3)
def length(p):
    """How long the hair is, in metres."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; head = step(.155, .200, z) * step(.262, .290, y)
    out = .0095 + .0030 * step(.19, .15, y) * (y > .13); out = np.where(z < -.172, .0085, out)
    out = out + .0030 * np.exp(-((z - .13) / .03) ** 2 - ((y - .215) / .03) ** 2)
    face = .0036 + .0060 * step(.030, .043, x) * step(.325, .305, y) * step(.228, .205, z); out = out * (1 - head) + face * head
    out *= 1 - .82 * step(.225, .247, z) * (y > .27)
    out *= .22 + .78 * step(.035, .135, y); ears = step(.346, .356, y); out = out * (1 - ears) + .0013 * ears
    nose = ellipsoid((0, .3088, .2510), (.0066, .0050, .0048))(p); out *= step(-.0004, .0012, nose)
    for e in EYE: out *= np.maximum(step(.0002, .0060, opening(p, e)), 0) * .93 + .07
    return out
def lie(p, n):
    """The way the hair lies: back along the body, down the legs, and away from the nose on the face."""
    y, z = p[:, 1], p[:, 2]; d = np.tile([0, -.30, -1.], (len(p), 1)); legs = step(.17, .12, y)[:, None]; d = d * (1 - legs) + np.array([0, -1, -.15]) * legs
    face = (step(.18, .21, z) * step(.275, .295, y))[:, None]; d = d * (1 - face) + unit(p - np.array([0, .304, .262])) * face; ears = step(.345, .352, y)[:, None]; d = d * (1 - ears) + np.array([0, 1, 0]) * ears
    d += .16 * np.stack([noise(p + 1.1, .012), noise(p + 2.3, .012), noise(p + 3.7, .012)], -1); d -= (d * n).sum(1, keepdims=True) * n; return unit(d)

print('Unwrapping'); atlas = xatlas.Atlas(); atlas.add_mesh(points.astype('f4'), faces.astype('u4'), normals.astype('f4')); co = xatlas.ChartOptions(); co.max_cost = 3.0; po = xatlas.PackOptions(); po.resolution = 1000; po.padding = 5; po.bilinear = True
atlas.generate(co, po); vmap, tri, uv = atlas[0]; tri = tri.astype(int); S = 2048
P, N, W, B = points[vmap], normals[vmap], weight[vmap], best[vmap]; print(len(P), 'points after unwrapping, used', round(float(atlas.utilization), 2))

print('Painting'); own = -np.ones((S, S), int); bary = np.zeros((S, S, 3), 'f4'); px = uv * S - .5
for t, (a, b, c) in enumerate(tri):
    q = px[[a, b, c]]; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, S); gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
    e = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
    if abs(e) < 1e-9: continue
    u = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / e; v = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / e; hit = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
    own[gy[hit], gx[hit]] = t; bary[gy[hit], gx[hit]] = np.stack([1 - u - v, u, v], -1)[hit]
used = own >= 0; T = tri[own[used]]; bc = bary[used]; p = (P[T] * bc[..., None]).sum(1); n = unit((N[T] * bc[..., None]).sum(1)); flow = lie(p, n)
# Hairs: random specks, smeared along the way the hair lies. Specks live on the body itself, so they carry across the cuts in the picture.
def strands(size, steps=7):
    total = np.zeros(len(p)); 
    for k in range(steps): q = np.round((p + flow * (k - steps / 2) * size * .8) / size).astype(np.int64); h = (q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791); h = (h ^ (h >> 13)) * 1274126177; total += ((h ^ (h >> 16)) & 0xffff) / 65535
    return np.argsort(np.argsort(total)) / len(total)
hair = .62 * strands(.00075) + .38 * strands(.0019); hair = np.argsort(np.argsort(hair)) / len(hair); clump = noise(p, .010)
v = white(p)[:, None]; black = np.array([.024, .0215, .0205]) * (1 + .55 * (hair[:, None] - .5) + .18 * clump[:, None]) + np.array([.020, .010, .004]) * step(.3, 1, noise(p, .05))[:, None]; pale = np.array([.70, .67, .625]) * (.80 + .24 * hair[:, None] + .05 * clump[:, None])
colour = black * (1 - v) + pale * v
# Bare skin: the nose, the rims of the eyes, the inside of the ears and the pads under the paws.
def tint(mask, c): global colour; colour = colour * (1 - mask[:, None]) + np.array(c) * mask[:, None]
nose = ellipsoid((0, .3088, .2510), (.0058, .0042, .0044))(p); tint(step(.0004, -.0003, nose) * (p[:, 2] > .247), (.42, .17, .15))
for s in (1, -1): tint(step(.0016, .0009, np.linalg.norm(p - np.array([s * .0030, .3078, .2538]), axis=1)), (.05, .015, .015))
tint(step(.0011, .0004, np.abs(p[:, 0])) * (p[:, 2] > .236) * (p[:, 1] < .3065) * (p[:, 1] > .2965), (.20, .10, .09))
seam = np.abs(p[:, 1] - (.2958 + 9 * p[:, 0] ** 2 * (np.abs(p[:, 0]) < .02) * 1.2)); tint(step(.0010, .0003, seam) * (p[:, 2] > .232) * (np.abs(p[:, 0]) < .012) * .8, (.16, .07, .06))
for e in EYE: tint(step(.0014, .0004, opening(p, e)) * (np.abs(p[:, 0]) > .004) * (np.linalg.norm(p - e, axis=1) < .022), (.012, .009, .009))
for s, f in ((1, 'L'), (-1, 'R')):
    face = unit(np.array([s * .42, 0, 1.])); inner = step(.25, .75, n @ face) * step(.340, .358, p[:, 1]) * (p[:, 0] * s > 0) * step(.383, .374, p[:, 1]); tint(inner * (.45 + .4 * hair), (.20, .115, .10))
tint(step(-.75, -.92, n[:, 1]) * (p[:, 1] < .004), (.24, .11, .10))
rgb = np.where(colour <= .0031308, colour * 12.92, 1.055 * np.maximum(colour, 1e-6) ** (1 / 2.4) - .055); coat = np.zeros((S, S, 4), 'f4'); coat[used] = np.c_[rgb, .02 + .98 * hair]
gap = ndimage.distance_transform_edt(~used, return_distances=False, return_indices=True); coat = coat[tuple(gap)]
Image.fromarray((np.clip(coat, 0, 1) * 255).round().astype('u1')).save(f'{OUT}/cat.webp', quality=80, method=6, exact=True, alpha_quality=65)

# --- Eyes, eyelids and whiskers ----------------------------------------------------------------------------------------------
def ball(r, rows, cols, top=np.pi):
    """A ball, or the top of one, around +z. The picture is centred on the front."""
    t, a = np.meshgrid(np.linspace(0, top, rows), np.linspace(0, 2 * np.pi, cols), indexing='ij'); q = np.stack([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)], -1).reshape(-1, 3)
    rad = t.ravel() / np.pi * 1.2; u = np.stack([.5 + rad * np.cos(a.ravel()), .5 - rad * np.sin(a.ravel())], -1); i = np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1); i = i.ravel(); return q * r, q, u, np.concatenate([np.stack([i, i + cols, i + 1], -1), np.stack([i + 1, i + cols, i + cols + 1], -1)])
pieces = []
def one(name, bone, p, n, u, f, colour=(.5, .5, .5, 1.)): pieces.append((name, p, n, u, np.tile(np.array(colour), (len(p), 1)), np.tile([index[bone], 0, 0, 0], (len(p), 1)), np.tile([1., 0, 0, 0], (len(p), 1)), f))
def join(items): out = []; base = 0; [(out.append((p, n, u, f + base)), base := base + len(p)) for p, n, u, f in items]; return [np.concatenate(x) for x in zip(*out)]
# Each looks slightly outwards.
def aim(v, s): a = s * .20; return v @ np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]])
q, n0, u, f = ball(EYE_R, 22, 33, 1.9); one('catEyes', 'head', *join([(aim(q, s) + e, aim(n0, s), u, f) for s, e in zip((1, -1), EYE)]))
# A lid is the upper half of a slightly larger ball. It is folded back inside the head and turns forwards to close.
for s, e, side in zip((1, -1), EYE, 'LR'):
    q, n0, u, f = ball(EYE_R + .0003, 16, 33, np.pi / 2); one('catLid', f'lid{side}', np.stack([q[:, 0], q[:, 2], -q[:, 1]], -1) + e, np.stack([n0[:, 0], n0[:, 2], -n0[:, 1]], -1), u, f)
rng = np.random.default_rng(3); hairs = []
def whisker(root, way, long, r):
    way = unit(np.array(way, float)); T = 7; k = np.linspace(0, 1, T); line = root + way * (k * long)[:, None] + np.array([0, -1, -.35]) * (k ** 2 * long * .20)[:, None]; a = unit(np.cross(way, [0, 1, 0])); b = np.cross(way, a); q, m = [], []
    for i in range(T):
        for j in range(3): d = a * np.cos(j * 2.0944) + b * np.sin(j * 2.0944); q.append(line[i] + d * (r * (1 - .85 * k[i]))); m.append(d)
    f = [(i * 3 + j, i * 3 + (j + 1) % 3, i * 3 + 3 + j) for i in range(T - 1) for j in range(3)] + [(i * 3 + (j + 1) % 3, i * 3 + 3 + (j + 1) % 3, i * 3 + 3 + j) for i in range(T - 1) for j in range(3)]
    hairs.append((np.array(q), np.array(m), np.c_[np.repeat(k, 3), np.zeros(len(q))], np.array(f)))
for s in (1, -1):
    for row in range(3):
        for c in range(4): whisker(np.array([s * (.0100 + c * .0018), .3035 - row * .0028, .2460 - c * .0030]), (s, .16 - row * .16 + rng.normal(0, .04), .34 - c * .20 + rng.normal(0, .04)), .050 + .012 * rng.random() - abs(c - 1.5) * .004, .00042)
    for c in range(3): whisker(np.array([s * (.0125 + c * .003), .3345, .2275 - c * .002]), (s * (.45 + c * .15), 1, .35), .026, .00032)
one('catWhisker', 'head', *join(hairs))
c = np.c_[lie(P, N) * .5 + .5, np.clip(length(P) / .016, 0, 1)]; pieces.insert(0, ('catCoat', P, N, uv, c, B, W, tri))

# A cat's eye: green gold, darker at the edge, with an upright slit.
E = 256; gy, gx = np.mgrid[0:E, 0:E] / (E - 1) - .5; r = np.hypot(gx, gy); a = np.arctan2(gy, gx); ray = ndimage.gaussian_filter1d(np.random.default_rng(5).random(720), 1.2, mode='wrap')[((a + np.pi) / (2 * np.pi) * 719).astype(int)]
iris = np.array([.50, .43, .06]) * (1 - step(.10, .30, r))[..., None] + np.array([.24, .30, .06]) * step(.10, .30, r)[..., None]; iris *= (.62 + .75 * ray)[..., None] * (1 - .75 * step(.27, .335, r))[..., None]
slit = np.abs(gx) / (.078 * np.sqrt(np.maximum(1 - (gy / .235) ** 2, 1e-4))); iris *= np.where(np.abs(gy) < .235, step(.85, 1.12, slit), 1)[..., None]; iris = np.where((r > .335)[..., None], np.array([.015, .012, .012]), iris)
Image.fromarray((np.clip(iris, 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(f'{OUT}/catEyes.webp', quality=90)

# --- Saving, in the .glb format that src/player/People.ts reads ------------------------------------------------------------------
blob = b''; views, accessors, meshes, materials = [], [], [], []
def store(a, kind, type_, **extra):
    global blob
    while len(blob) % 4: blob += b'\0'
    raw = a.tobytes(); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)}); blob += raw; accessors.append({'bufferView': len(views) - 1, 'componentType': kind, 'count': len(a), 'type': type_, **extra}); return len(accessors) - 1
for name, p, n, u, c, j, w, f in pieces:
    b = np.floor(w * 255 + .5).astype(int); b[:, 0] += 255 - b.sum(1); at_ = {'POSITION': store(p.astype('<f4'), 5126, 'VEC3', min=p.min(0).tolist(), max=p.max(0).tolist()), 'NORMAL': store((np.c_[unit(n), np.zeros(len(n))] * 32767).astype('<i2'), 5122, 'VEC3', normalized=True), 'TEXCOORD_0': store(u.astype('<f4'), 5126, 'VEC2'),
        'COLOR_0': store((np.clip(c, 0, 1) * 255).round().astype('u1'), 5121, 'VEC4', normalized=True), 'JOINTS_0': store(j.astype('u1'), 5121, 'VEC4'), 'WEIGHTS_0': store(b.astype('u1'), 5121, 'VEC4', normalized=True)}
    meshes.append({'name': name, 'primitives': [{'attributes': at_, 'indices': store(f.astype('<u4').ravel(), 5125, 'SCALAR'), 'material': len(materials)}]}); materials.append({'name': name})
nodes = [{'name': n, 'translation': (at[n] - (at[p] if p else 0)).tolist()} for n, p, _ in bones]
for i, (n, p, _) in enumerate(bones):
    if p: nodes[index[p]].setdefault('children', []).append(i)
inverse = np.tile(np.eye(4), (len(bones), 1, 1)); inverse[:, 3, :3] = [-at[n] for n, _, _ in bones]
skin_ = {'joints': list(range(len(bones))), 'inverseBindMatrices': store(inverse.astype('<f4').reshape(-1, 16), 5126, 'MAT4')}
nodes += [{'mesh': i, 'skin': 0} for i in range(len(meshes))]
doc = {'asset': {'version': '2.0', 'generator': 'The Twin Souls, tools/art/cat.py'}, 'scene': 0, 'scenes': [{'nodes': [0] + list(range(len(bones), len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': materials, 'skins': [skin_], 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}], 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization']}
text = json.dumps(doc).encode(); text += b' ' * (-len(text) % 4); blob += b'\0' * (-len(blob) % 4)
open(f'{OUT}/cat.glb', 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4e4f534a) + text + struct.pack('<II', len(blob), 0x4e4942) + blob); print('Saved', len(blob) // 1000, 'kB')
