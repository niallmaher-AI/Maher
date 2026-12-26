"""Builds the people of the game: a realistic body, clothes that fit it, hair, and a skeleton to move them.

  python people.py <ara3d-data assets folder> <output folder> [look names]

The bodies come from the MakeHuman base mesh and its "targets" (stored movements of every point, such as "older" or "heavier"),
which are free of copyright (CC0). Clothes are made here: a garment is the part of the body it covers, smoothed, pushed
outwards and creased. That way every garment fits every body. The result is one .glb file for each look. Its materials are
only names; src/player/People.ts joins them to the game's own surfaces.

Sizes are in metres. +y is up, +z is forwards, and the person's left is +x.
"""
import gzip, json, os, struct, sys
import numpy as np
from PIL import Image

ROOT = ''
KINDS = {'Float32Array': '<f4', 'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Int16Array': '<i2', 'Uint8Array': 'u1'}


# --- Reading the source files --------------------------------------------------------------------------------------------

def pack(path):
    b = open(os.path.join(ROOT, path), 'rb').read()
    if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
    n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8 + n]); body = b[8 + n:]
    return head['meta'], {a['name']: np.frombuffer(body, KINDS[a['type']], a['length'], a['offset']).copy() for a in head['arrays']}


class Base:
    def __init__(self):
        self.meta, a = pack('base.pack')
        self.points = a['positions'].reshape(-1, 3).astype(float); self.quads = a['faceVerts'].reshape(-1, 4).astype(int)
        self.quad_uv = a['faceUVs'].reshape(-1, 4).astype(int); self.uv = a['uvs'].reshape(-1, 2); self.region = a['regions']
        self.weights = self.simplify(a)
        m, t = pack('targets.pack'); self.targets = m['targets']; self.t_index = t['idx'].astype(np.int64); self.t_move = []
        # The file stores each number as the difference from the one before, which compresses better.
        for s in self.targets.values(): self.t_index[s[0]:s[0] + s[1]] = np.cumsum(self.t_index[s[0]:s[0] + s[1]])
        for k in 'xyz':
            v = t[k + 'lo'].astype(np.uint16) | (t[k + 'hi'].astype(np.uint16) << 8); r = np.zeros(len(v), np.int16)
            for s in self.targets.values(): r[s[0]:s[0] + s[1]] = np.cumsum(v[s[0]:s[0] + s[1]].astype(np.uint32)).astype(np.uint16).astype(np.int16)
            self.t_move.append(r)

    def simplify(self, a):
        """Turns MakeHuman's 163 bones into our 25 by adding up the influence of each group."""
        bones = {b['name']: b for b in self.meta['bones']}; names = [b['name'] for b in self.meta['bones']]
        def ours(n):
            side = n[-1] if n[-2:] in ('.L', '.R') else ''; s = n.split('.')[0]
            if s.startswith('finger1'): return 'thumb' + side
            if s.startswith('finger'): return ('gripA' if s.endswith('-1') else 'gripB') + side
            for key, to in (('metacarpal', 'hand'), ('wrist', 'hand'), ('lowerarm', 'elbow'), ('upperarm', 'arm'), ('shoulder01', 'clav'), ('clavicle', 'clav'),
                            ('upperleg', 'leg'), ('lowerleg', 'knee'), ('foot', 'foot'), ('toe', 'toe')):
                if s.startswith(key): return to + side
            for key, to in (('pelvis', 'hips'), ('root', 'hips'), ('spine05', 'hips'), ('spine04', 'spine'), ('spine03', 'spine'), ('spine02', 'chest'), ('spine01', 'chest'), ('breast', 'chest'), ('neck', 'neck')):
                if s.startswith(key): return to
            return 'head'
        column = np.array([JOINTS.index(ours(n)) for n in names]); w = np.zeros((len(self.points), len(JOINTS)))
        owner = np.repeat(np.arange(len(self.points)), np.diff(a['wOff'])); np.add.at(w, (owner, column[a['wBone']]), a['wVal'])
        return w / np.maximum(w.sum(1, keepdims=True), 1e-9)

    def apply(self, points, name, amount):
        if abs(amount) < 1e-4: return
        s, n, scale = self.targets[name][:3]; i = self.t_index[s:s + n]
        for k in range(3): points[i, k] += self.t_move[k][s:s + n] * scale * amount

    def joint(self, points, bone, end='head'): return points[self.meta['joints'][f'{bone}____{end}']].mean(0)


JOINTS = ['hips', 'spine', 'chest', 'neck', 'head'] + [j + s for s in 'LR' for j in ('clav', 'arm', 'elbow', 'hand', 'gripA', 'gripB', 'thumb', 'leg', 'knee', 'foot', 'toe')]
PARENT = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'LR': PARENT.update({f'clav{s}': 'chest', f'arm{s}': f'clav{s}', f'elbow{s}': f'arm{s}', f'hand{s}': f'elbow{s}', f'gripA{s}': f'hand{s}', f'gripB{s}': f'gripA{s}', f'thumb{s}': f'hand{s}', f'leg{s}': 'hips', f'knee{s}': f'leg{s}', f'foot{s}': f'knee{s}', f'toe{s}': f'foot{s}'})
J = {n: i for i, n in enumerate(JOINTS)}


# --- Small helpers -------------------------------------------------------------------------------------------------------

def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def noise(p, seed=0):
    """Smooth random values from 0 to 1 that vary through space."""
    i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); q = i + d
        h = np.sin(q[:, 0] * 127.1 + q[:, 1] * 311.7 + q[:, 2] * 74.7 + seed * 19.3) * 43758.5453; h -= np.floor(h)
        out = out + h * np.prod(np.where(d, f, 1 - f), 1)
    return out

def turn_to(a, b):
    """The smallest rotation that carries direction a onto direction b."""
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


class Part:
    """A piece of the model: points, faces (triangles or quads, given as corner indices), picture coordinates, tint and bone weights."""
    def __init__(self, material, points, faces, uv, weights, tint, normals=None):
        self.material, self.points, self.faces, self.uv, self.weights = material, np.asarray(points, float), np.asarray(faces, int), np.asarray(uv, float), np.asarray(weights, float)
        self.tint = np.broadcast_to(np.asarray(tint, float), (len(self.points), len(np.atleast_1d(tint if np.ndim(tint) == 1 else tint[0])))).copy()
        if self.tint.shape[1] == 3: self.tint = np.c_[self.tint, np.ones(len(self.points))]
        self.normals = normals if normals is not None else self.shade()
    def shade(self):
        f, p = self.faces, self.points; n = np.cross(p[f[:, 2]] - p[f[:, 0]], p[f[:, -1]] - p[f[:, 1]]) if f.shape[1] == 4 else np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
        out = np.zeros_like(p); [np.add.at(out, f[:, k], n) for k in range(f.shape[1])]
        # Points in the same place share one normal, so that seams in the picture do not show as creases.
        key = np.unique(np.round(p * 20000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); total = np.zeros((key.max() + 1, 3)); np.add.at(total, key, out)
        return unit(total[key])


# --- One person ----------------------------------------------------------------------------------------------------------

class Person:
    def __init__(self, base, shape):
        self.base, self.parts, self.hidden = base, [], np.zeros(len(base.points), bool)
        p = base.points.copy(); g = shape.get('sex', 'male'); old = shape.get('age', 0.3); muscle = shape.get('muscle', 0.6); weight = shape.get('weight', 0.5); child = shape.get('child', 0)
        def mix(v): return {'min': max(0, 1 - 2 * v), 'average': 1 - abs(2 * v - 1), 'max': max(0, 2 * v - 1)}
        for age, a in (('young', (1 - old) * (1 - child)), ('old', old * (1 - child)), ('child', child)):
            base.apply(p, f'macrodetails/caucasian-{g}-{age}', a)
            for mk, m in mix(muscle).items():
                for wk, w in mix(weight).items():
                    k = f'{g}-{age}-{mk}muscle-{wk}weight'; base.apply(p, f'macrodetails/universal-{k}', a * m * w) if f'macrodetails/universal-{k}' in base.targets else None
                    base.apply(p, f'macrodetails/proportions/{k}-idealproportions', a * m * w * shape.get('ideal', 0.6))
        for name, amount in shape.get('face', {}).items():
            for n in ([name] if '/' in name and name in base.targets else [name.replace('*', s) for s in 'lr']): base.apply(p, n, amount)
        # Every body is made 1.8 m tall. The game applies the character's own size, so that animations fit everyone.
        body = p[base.region != 255]; low, high = body[:, 1].min(), body[:, 1].max(); self.scale = 1.8 / (high - low)
        self.p = (p - [0, low, 0]) * self.scale; self.w = base.weights
        self.at = {}
        for ours, theirs in (('hips', 'spine05'), ('spine', 'spine04'), ('chest', 'spine02'), ('neck', 'neck01'), ('head', 'head')): self.at[ours] = self.joint(theirs)
        for s in 'LR':
            for ours, theirs in (('clav', 'clavicle'), ('arm', 'upperarm01'), ('elbow', 'lowerarm01'), ('hand', 'wrist'), ('gripA', 'finger3-1'), ('gripB', 'finger3-2'), ('thumb', 'finger1-1'), ('leg', 'upperleg01'), ('knee', 'lowerleg01'), ('foot', 'foot'), ('toe', 'toe3-1')):
                self.at[ours + s] = self.joint(f'{theirs}.{s}')
        self.at['hips'] = np.array([0, (self.at['legL'][1] + self.at['legR'][1]) / 2 + 0.02, self.at['legL'][2]])
        down = np.array([0, -1.0, 0]); self.turn = {j: np.eye(3) for j in JOINTS}
        for s in 'LR':
            for a, b in (('arm', 'elbow'), ('elbow', 'hand'), ('hand', 'gripA'), ('leg', 'knee'), ('knee', 'foot')): self.turn[a + s] = turn_to(down, self.at[b + s] - self.at[a + s])
            self.turn['gripA' + s] = self.turn['gripB' + s] = self.turn['thumb' + s] = self.turn['hand' + s]
        q = base.quads; self.n = self.normals(self.p, q)
        self.near = self.neighbours(q)
        self.soft = self.relax(self.p, self.near, 7); self.soft = np.where(np.isin(base.region, (0, 1, 2, 3))[:, None] & (np.linalg.norm(self.soft - self.p, axis=1) < 0.06)[:, None], self.soft, self.p)  # The body without small details, for cloth to rest on.
        self.torso = self.w[:, [J['hips'], J['spine'], J['chest']]].sum(1) + self.w[:, [J['clavL'], J['clavR']]].sum(1) * 0.7

    def joint(self, bone): return self.base.joint(self.p, bone)
    @staticmethod
    def normals(p, q):
        n = np.cross(p[q[:, 2]] - p[q[:, 0]], p[q[:, 3]] - p[q[:, 1]]); out = np.zeros_like(p); [np.add.at(out, q[:, k], n) for k in range(4)]; return unit(out)
    @staticmethod
    def neighbours(q):
        e = np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]); e = np.unique(np.sort(e, 1), axis=0); return np.concatenate([e, e[:, ::-1]])
    @staticmethod
    def relax(v, e, times, hold=None):
        count = np.maximum(np.bincount(e[:, 0], minlength=len(v)), 1)[:, None]
        for _ in range(times):
            s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); m = np.where(count > 1, s / count, v) if v.ndim > 1 else s / count[:, 0]
            v = m if hold is None else np.where(hold[:, None] if v.ndim > 1 else hold, v, m)
        return v

    # How far along a limb each point is: 0 at joint a, 1 at joint b.
    def along(self, a, b, p=None): p = self.p if p is None else p; d = self.at[b] - self.at[a]; return (p - self.at[a]) @ d / (d @ d)
    def limb(self, *joints): return self.w[:, [J[j + s] for j in joints for s in 'LR']].sum(1)

    def skin(self, material, tint=(1, 1, 1)):
        """The visible part of the body itself."""
        q, u = self.base.quads, self.base.quad_uv; keep = ~self.hidden[q].all(1) & (self.base.region[q] != 255).all(1); self.split(material, self.p, q[keep], u[keep], self.base.uv, self.w, tint, 1, self.n)

    def split(self, material, p, q, u, uv, w, tint, tile, normals=None):
        """Doubles the points on picture seams, then stores the part."""
        pair = np.stack([q.ravel(), u.ravel()], 1); both, back = np.unique(pair, axis=0, return_inverse=True); i = both[:, 0]; t = np.asarray(tint, float); t = t[i] if t.ndim == 2 else t
        self.parts.append(Part(material, p[i], back.reshape(-1, 4), uv[both[:, 1]] * tile, w[i], t, None if normals is None else normals[i]))

    def garment(self, material, field, gap, tint, relax=3, tile=6, fold=None, hem=0.006, fine=True, hide=True, dirt=0.35, rough=0.0, fill=0, drape=False, lining=False):
        """Clothing. `field` is a number for each body point; the garment covers the points where it is above 0."""
        b = self.base; body = (b.region != 255); on = (field > 0) & body; q = b.quads[on[b.quads].all(1)]; u = b.quad_uv[on[b.quads].all(1)]
        used = np.unique(q); size = gap if np.ndim(gap) else np.full(len(self.p), float(gap)); e = self.near[on[self.near].all(1)]
        # The open edges are smoothed only a little, or the garment would shrink like wet wool.
        rim = np.zeros(len(on), bool); rim[self.edge(q).ravel()] = True; v = self.relax(self.relax(self.p + self.n * size[:, None], e, min(relax, 2)), e, max(0, relax - 2), rim); n = self.normals(v, q)
        # Cloth spans hollows instead of following them: move only the points that lie below their neighbours.
        soft = (~rim * smoothstep(0.5, 0.05, self.limb('arm', 'clav')) if self.limb('arm', 'clav')[used].min() < 0.5 else ~rim)[:, None]
        for _ in range(fill): v = v + n * np.clip(np.einsum('ij,ij->i', self.relax(v, e, 1) - v, n), 0, None)[:, None] * soft
        if drape: v = self.hang(v, n, used, e, rim); n = self.normals(v, q)
        loop = self.neighbours(self.edge(q)[:, [0, 1, 1, 0]]); v = np.where(rim[:, None], self.relax(v, loop, 5), v)
        # After smoothing, push out any point that has sunk towards the skin.
        short = np.clip(size * 0.75 - np.einsum('ij,ij->i', v - self.soft, self.n), 0, None); v = v + self.n * short[:, None]
        w = self.w; uv, uq = b.uv, u; tint = np.asarray(tint, float); t = np.tile(tint, (len(v), 1)) if tint.ndim == 1 else tint
        if fine: v, w, t, q, uv, uq = self.refine(v, w, t, q, uv, uq)
        n = self.normals(v, q)
        if fold is not None: v = v + n * fold(v, w)[:, None]
        if rough: v = v + n * ((noise(v * 90, 3) - 0.5) * rough)[:, None]
        # Darker in the creases, muddier near the ground.
        e2 = self.neighbours(q); dip = np.einsum('ij,ij->i', self.relax(v, e2, 2) - v, self.normals(v, q)); used2 = np.unique(q); shade = np.ones(len(v)); shade[used2] = np.clip(1 - dip[used2] * 130, 0.45, 1.25)
        shade *= (1 - dirt * smoothstep(0.62, 0.05, v[:, 1]) * (0.5 + noise(v * 14, 5))) * (0.88 + noise(v * 9, 8) * 0.24); t = t * shade[:, None]
        rim = self.edge(q)
        self.split(material, v, q, uq, uv, w, t, tile)
        if hem and len(rim): self.fold_in(material, v, self.normals(v, q), rim, w, t * 0.55, hem)
        if lining: self.split(material, v - self.normals(v, q) * 0.005, q[:, ::-1], uq[:, ::-1], uv, w, t * 0.35, tile)
        if hide:
            inner = on.copy(); far = self.near[:, 1][~on[self.near[:, 1]]]; edge = np.zeros(len(on), bool); edge[self.near[~on[self.near[:, 1]]][:, 0]] = True
            self.hidden |= inner & ~edge
        return v, q

    def hang(self, v, n, used, e, rim):
        """Lets the front of a garment fall straight from the chest to the waist, as cloth does, instead of clinging."""
        i = used[(n[used, 2] > 0.15) & (self.limb('arm')[used] < 0.4)]; x, y, z = v[i].T; columns = np.linspace(-0.17, 0.17, 12); high = np.zeros((len(columns), len(i)))
        for k, c in enumerate(columns):
            near = np.abs(x - c) < 0.024; pts = sorted(zip(y[near], z[near])); hull = []
            for a in pts:
                while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (a[1] - hull[-2][1]) >= (hull[-1][1] - hull[-2][1]) * (a[0] - hull[-2][0]): hull.pop()
                hull.append(a)
            high[k] = np.interp(y, *np.array(hull).T) if len(hull) > 1 else z
        at = np.clip((x + 0.17) / 0.34 * 11, 0, 10.999); k = at.astype(int); t = at - k; j = np.arange(len(i)); lift = high[k, j] * (1 - t) + high[k + 1, j] * t; v = v.copy()
        v[i, 2] = np.maximum(z, z + (lift - z) * smoothstep(0.17, 0.12, np.abs(x))); return self.relax(v, e, 5, rim)

    @staticmethod
    def refine(v, w, t, q, uv, uq):
        """Divides every face into four and rounds the result, so that creases have enough points to form."""
        def middle(x, faces, soft):
            e = np.stack([faces, np.roll(faces, -1, 1)], 2).reshape(-1, 2); k, back = np.unique(np.sort(e, 1), axis=0, return_inverse=True); m = x[k].mean(1); c = x[faces].mean(1); n = len(x)
            return np.concatenate([x, m, c]), back.reshape(-1, 4) + n, np.arange(len(faces)) + n + len(k)
        v2, mid, cen = middle(v, q, True); w2 = middle(w, q, False)[0]; t2 = middle(t, q, False)[0]; uv2, umid, ucen = middle(uv, uq, False)
        def four(f, m, c): return np.stack([np.stack([f[:, i], m[:, i], c, m[:, i - 1]], 1) for i in range(4)], 1).reshape(-1, 4)
        q2 = four(q, mid, cen); e = Person.neighbours(q2); rim = np.zeros(len(v2), bool); r = Person.edge(q2); rim[r.ravel()] = True
        v2 = v2 * 0.5 + Person.relax(v2, e, 1, rim) * 0.5
        return v2, w2, t2, q2, uv2, four(uq, umid, ucen)

    @staticmethod
    def edge(q):
        e = np.stack([q, np.roll(q, -1, 1)], 2).reshape(-1, 2); k, first, count = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); return e[first[count == 1]]
    def fold_in(self, material, v, n, rim, w, t, depth):
        """Gives the open edge of a garment a thickness by turning it inwards."""
        i = np.unique(rim); at = np.full(len(v), -1); at[i] = np.arange(len(i)); k = len(i); q = np.stack([at[rim[:, 1]], at[rim[:, 0]], at[rim[:, 0]] + k, at[rim[:, 1]] + k], 1)
        self.parts.append(Part(material, np.concatenate([v[i], v[i] - n[i] * depth]), q, np.zeros((2 * k, 2)) + np.tile(v[i][:, :2] * 3, (2, 1)), np.tile(w[i], (2, 1)), np.tile(t[i], (2, 1))))

    # --- Rings around the body: belts, straps, skirts, cuffs --------------------------------------------------------------

    def slice(self, centre, across, who, count=48, cloth=None):
        """Cuts the body with a plane and returns the outline: `count` points around `centre`, with the outward direction of each."""
        across = unit(np.asarray(across, float)); p, q = cloth if cloth else (self.p, self.base.quads[(self.base.region[self.base.quads] != 255).all(1) & who[self.base.quads].all(1)])
        front = unit(np.array([0, 0, 1.0]) - across * across[2]); side = np.cross(across, front); d = (p - centre) @ across
        e = np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]); hit = d[e[:, 0]] * d[e[:, 1]] < 0; e = e[hit]; t = d[e[:, 0]] / (d[e[:, 0]] - d[e[:, 1]]); x = p[e[:, 0]] + (p[e[:, 1]] - p[e[:, 0]]) * t[:, None] - centre
        a = np.arctan2(x @ side, x @ front); r = np.linalg.norm(x, axis=1); ring = np.arange(count) / count * 2 * np.pi; out = np.zeros(count)
        for i, c in enumerate(ring): near = np.abs((a - c + np.pi) % (2 * np.pi) - np.pi) < 4.2 / count; out[i] = r[near].max() if near.any() else np.nan
        bad = np.isnan(out)
        if bad.all(): bad[:] = False; out[:] = 0  # Nothing here: the plane is below the legs.
        out[bad] = np.interp(ring[bad], ring[~bad], out[~bad], period=2 * np.pi)
        out = np.maximum(out, (np.roll(out, 1) + np.roll(out, -1)) / 2); out = (np.roll(out, 1) + out * 2 + np.roll(out, -1)) / 4
        d = front * np.cos(ring)[:, None] + side * np.sin(ring)[:, None]; return centre + d * out[:, None], d, ring, out

    def nearest(self, points, who=None):
        from scipy.spatial import cKDTree
        i = np.flatnonzero((self.base.region != 255) & (np.ones(len(self.p), bool) if who is None else who)); d, k = cKDTree(self.p[i]).query(points, 4); w = 1 / np.maximum(d, 1e-4); w /= w.sum(1, keepdims=True); return np.einsum('ij,ijk->ik', w, self.w[i][k])

    def band(self, material, centre, across, who, width, gap, tint, thick=0.005, cloth=None, count=48, tile=3.0, part=(0, 1), weights=None):
        """A strap or belt: a flat ring that follows the body, with a visible thickness."""
        ring, d, _, r = self.slice(np.asarray(centre, float), across, who, count, cloth); across = unit(np.asarray(across, float)); rows = [(-0.5, 0), (-0.5, 1), (-0.36, 1.25), (0.36, 1.25), (0.5, 1), (0.5, 0)]
        i0, i1 = int(part[0] * count), int(part[1] * count); idx = np.arange(i0, i1 + 1) % count; k = len(idx); pts = np.concatenate([ring[idx] + d[idx] * (gap + thick * h) + across * width * a for a, h in rows]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring[idx], axis=0), axis=1))]
        uv = np.concatenate([np.c_[L * tile, np.full(k, a * width * tile)] for a, _ in rows]); f = [[m * k + i, (m + 1) * k + i, (m + 1) * k + i + 1, m * k + i + 1] for m in range(len(rows) - 1) for i in range(k - 1)]
        w = self.nearest(np.tile(ring[idx], (len(rows), 1)), who) if weights is None else np.tile(weights, (len(pts), 1)); shade = 0.75 + noise(pts * 40, 4)[:, None] * 0.5
        self.parts.append(Part(material, pts, np.array(f)[:, ::-1], uv, w, np.asarray(tint)[None] * shade)); return ring, d

    def skirt(self, material, top, length, tint, flare=0.12, gap=0.012, folds=(7, 0.014), slit=0.0, back_slit=0.0, tile=1.4, seed=0, rows=12, count=72, cover=(0, 1), ragged=0.0, dirt=0.5, cloth=None, tint_low=None):
        """Cloth that hangs from the waist. It follows the hips, then falls outwards in folds, and the legs move it."""
        who = self.w[:, [J[j] for j in ('hips', 'spine', 'legL', 'legR', 'kneeL', 'kneeR', 'chest')]].sum(1) > 0.6; c = np.array([0, top, self.at['hips'][2] + 0.005]); pts, uv, w, tt = [], [], [], []
        i0, i1 = int(cover[0] * count), int(cover[1] * count); idx = np.arange(i0, i1 + 1); last = np.zeros(count)
        for m in range(rows + 1):
            t = m / rows; y = top - t * length; _, d, a, r = self.slice(np.array([0, y, c[2]]), (0, 1, 0), who, count)
            if m == 0 and cloth: r = np.maximum(r, self.slice(np.array([0, y, c[2]]), (0, 1, 0), who, count, cloth)[3] - gap)
            for _ in range(5): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)  # Bridge the gap between the legs.
            r = np.maximum(r, last); last = r.copy(); wave = np.cos(a * folds[0] + seed + np.sin(a * 2 + seed) * 1.6) * 0.6 + np.cos(a * folds[0] * 1.9 + seed * 2.3) * 0.4
            r = r + gap * min(1, 0.25 + t * 3) + flare * length * t ** 1.3 + wave * folds[1] * smoothstep(0.05, 0.9, t) ; low = y - (noise(np.c_[a * 6, a * 0, a * 0 + seed], 2) - 0.3) * ragged * t ** 3
            # A slit lets the cloth open as the legs move.
            open_ = slit * t * np.exp(-(np.minimum(a, 2 * np.pi - a) / 0.16) ** 2) + back_slit * t * np.exp(-((a - np.pi) / 0.16) ** 2)
            q = np.c_[d[:, 0] * r, low, c[2] + d[:, 2] * r * (1 - open_)]; x = q[:, 0]; left = smoothstep(-0.10, 0.10, x); move = np.clip(t * 1.25, 0, 0.9) * (length > 0.12); ww = np.zeros((count, len(JOINTS)))
            below = smoothstep(self.at['kneeL'][1] + 0.05, self.at['kneeL'][1] - 0.25, y) * 0.55
            ww[:, J['hips']] = 1 - move; ww[:, J['legL']] = move * left * (1 - below); ww[:, J['legR']] = move * (1 - left) * (1 - below); ww[:, J['kneeL']] = move * left * below; ww[:, J['kneeR']] = move * (1 - left) * below
            base = np.asarray(tint, float) * (1 - t) + np.asarray(tint_low if tint_low is not None else tint, float) * t; shade = (0.86 + wave * 0.22 * smoothstep(0.05, 0.6, t)) * (0.8 + noise(q * 12, 6) * 0.4) * (1 - dirt * smoothstep(0.45, 1, t) * noise(q * 16 + 7, 9))
            i = idx % count; pts.append(q[i]); w.append(ww[i]); tt.append(base[None] * shade[i, None]); uv.append(np.c_[idx / count * 2 * np.pi * (0.17 + flare * length * 0.6) * tile, np.full(len(i), -t * length * tile)])
        k = len(idx); f = np.array([[m * k + i, m * k + i + 1, (m + 1) * k + i + 1, (m + 1) * k + i] for m in range(rows) for i in range(k - 1)]); pts, uv, w, tt = map(np.concatenate, (pts, uv, w, tt))
        part = Part(material, pts, f[:, ::-1], uv, w, tt); inside = Part(material, pts - part.normals * 0.004, f, uv, w, tt * 0.4); self.parts += [part, inside]

    # --- Solid pieces ----------------------------------------------------------------------------------------------------

    def ball(self, material, at, size, tint, weights, tile=2.0, turn=None, sides=14):
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, sides + 1), np.linspace(0, np.pi, sides // 2 + 1)); s = np.stack([np.sin(b) * np.sin(a), np.cos(b), np.sin(b) * np.cos(a)], -1).reshape(-1, 3); p = s * np.asarray(size) / 2
        if turn is not None: p = p @ turn.T
        self.grid(material, p + at, sides + 1, np.c_[a.ravel(), b.ravel()] * 0.1 * tile, tint, weights)
    def grid(self, material, pts, across, uv, tint, weights, flip=False):
        r = len(pts) // across; f = np.array([[m * across + i, (m + 1) * across + i, (m + 1) * across + i + 1, m * across + i + 1] for m in range(r - 1) for i in range(across - 1)]); w = np.asarray(weights); w = np.tile(w, (len(pts), 1)) if w.ndim == 1 else w
        self.parts.append(Part(material, pts, f[:, ::-1] if flip else f, uv, w, tint))
    def rigid(self, **bones): w = np.zeros(len(JOINTS)); [w.__setitem__(J[k], v) for k, v in bones.items()]; return w

    def pauldron(self, side, material, tint, plates=4, size=1.0):
        """Overlapping plates over one shoulder. Those further down follow the arm more."""
        s = 1 if side == 'L' else -1; at, axis = self.at['arm' + side], unit(self.at['elbow' + side] - self.at['arm' + side]); up = unit(np.array([s * 0.55, 1.0, 0]) - axis * (np.array([s * 0.55, 1.0, 0]) @ axis)); fwd = np.cross(up, axis) * s; n = 19
        for k in range(plates):
            # The first plate is a cap that closes over the top of the shoulder.
            begin = -0.055 + k * 0.034; r = (0.088 - k * 0.0045) * size; rows = [(0.0, -0.05 if k == 0 else 0), (0.3, -0.014 if k == 0 else 0.002), (0.75, 0.005), (1.0, 0.0085), (1.0, 0.003), (0.8, -0.003)]; pts, uv = [], []; span = 1.75 - k * 0.12
            for t, lift in rows:
                for i in range(n):
                    a = (i / (n - 1) * 2 - 1) * span; rr = r + lift; pts.append(at + axis * (begin + t * 0.052 * size - (0.012 * abs(a) ** 2 if k == 0 else 0)) + (up * np.cos(a) + fwd * np.sin(a) * 1.05) * rr); uv.append([a * rr * 4, (t + k) * 0.05 * 4])
            pts = np.array(pts); follow = 0.45 + 0.5 * k / max(1, plates - 1); edge = np.repeat([0.9, 1, 1, 1.35, 0.5, 0.4], n)[:, None]; self.grid(material, pts, n, np.array(uv), np.asarray(tint)[None] * edge * (0.8 + noise(pts * 30, k)[:, None] * 0.4), self.rigid(**{'arm' + side: follow, 'clav' + side: 1 - follow}), flip=s < 0)
            for a in (-span * 0.86, span * 0.86, 0): self.ball('metal', at + axis * (begin + 0.03 * size) + (up * np.cos(a) + fwd * np.sin(a) * 1.05) * (r + 0.006), (0.009,) * 3, (0.75,) * 3, self.rigid(**{'arm' + side: follow, 'clav' + side: 1 - follow}), sides=8)

    def lathe(self, material, centre, rows, tint, weights, sides=32, stretch=(1, 1), tile=3.0):
        a = np.linspace(0, 2 * np.pi, sides + 1); pts = np.concatenate([np.c_[np.sin(a) * r * stretch[0], np.full(sides + 1, y), np.cos(a) * r * stretch[1]] for r, y in rows]) + centre; uv = np.concatenate([np.c_[a * 0.1 * tile, np.full(sides + 1, y * tile)] for r, y in rows]); self.grid(material, pts, sides + 1, uv, np.asarray(tint)[None] * (0.8 + noise(pts * 35, 2)[:, None] * 0.4), weights, flip=rows[0][1] < rows[-1][1])

    # --- Hair, eyes and shoes that came with the body ----------------------------------------------------------------------

    def fitted(self, name, material, tint=(1, 1, 1), weights=None, tile=1, move=None, keep=None, swell=0.0):
        m, a = pack(f'proxies/{name}.pack'); refs = a['refs'].reshape(-1, 3).astype(int); s = [abs(self.p[int(i), k] - self.p[int(j), k]) / d for k, (i, j, d) in enumerate(m['scale'])] if 'scale' in m else [self.scale] * 3
        v = np.einsum('ij,ijk->ik', a['weights'].reshape(-1, 3), self.p[refs]) + a['offsets'].reshape(-1, 3) * s; q = a['faceVerts'].reshape(-1, 4).astype(int); u = a['faceUVs'].reshape(-1, 4).astype(int)
        w = np.einsum('ij,ijk->ik', a['weights'].reshape(-1, 3), self.w[refs]) if weights is None else np.tile(weights, (len(v), 1))
        if move: v, w = move(v, w)
        if keep is not None: k = keep(v)[q].all(1); q, u = q[k], u[k]
        if swell: v = v + self.normals(v, q) * swell
        self.split(material, v, q, u, a['uvs'].reshape(-1, 2), np.clip(w, 0, 1) / np.maximum(w.sum(1, keepdims=True), 1e-6), tint, tile); return a.get('deleteVerts')

    def beard(self, field, length, tint, layers=6, droop=0.5):
        """Fur made of thin shells: each layer sits further out and shows fewer hairs, so the ends look fine."""
        b = self.base; on = field > 0.02; q = b.quads[on[b.quads].all(1)]; u = b.quad_uv[on[b.quads].all(1)]; f = np.clip(field, 0, 1)
        for k in range(layers):
            t = (k + 0.4) / layers; d = unit(self.n + np.array([0, -droop * t * 1.4, 0.0])); v = self.p + d * (length * t * (0.25 + 0.75 * f))[:, None] + self.n * 0.0008
            tt = np.c_[np.tile(np.asarray(tint) * (0.35 + 0.75 * t), (len(v), 1)), np.clip(f * 1.5, 0, 1) * (1 - 0.7 * t)]; self.split('beard', v, q, u, b.uv, self.w, tt, 1, self.n)

    # --- Saving -----------------------------------------------------------------------------------------------------------

    def save(self, path):
        """Writes a .glb file. Run `node tools/art/squeeze.mjs` afterwards to make the files smaller for download. Parts with the same material become one mesh, which is quicker to draw."""
        blob, views, access = bytearray(), [], []
        def put(a, kind, target=None, normalised=False, bounds=False, stride=0):
            while len(blob) % 4: blob.append(0)
            views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); blob.extend(a.tobytes())
            code = {'float32': 5126, 'uint32': 5125, 'uint16': 5123, 'uint8': 5121, 'int16': 5122}[a.dtype.name]; n = len(a) if stride else a.size // {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[kind]
            access.append({'bufferView': len(views) - 1, 'componentType': code, 'count': n, 'type': kind, **({'normalized': True} if normalised else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if bounds else {})}); return len(access) - 1
        groups = {}
        for p in self.parts: groups.setdefault(p.material, []).append(p)
        materials, prims, total = [], [], 0
        for name, parts in groups.items():
            index, o = [], 0
            for p in parts:
                f = p.faces; index.append((np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f) + o); o += len(p.points)
            pts = np.concatenate([p.points for p in parts]); n = np.concatenate([p.normals for p in parts]); uv = np.concatenate([p.uv for p in parts]); c = np.concatenate([p.tint for p in parts]); w = np.concatenate([p.weights for p in parts]); index = np.concatenate(index); total += len(index)
            top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= np.maximum(tw.sum(1, keepdims=True), 1e-9); tw = np.round(tw * 255); tw[:, 0] += 255 - tw.sum(1)
            uv = np.c_[uv[:, 0], 1 - uv[:, 1]]; materials.append({'name': name, 'doubleSided': name.startswith(('hair', 'brow', 'lash'))})  # Tints may go up to 2, so they are stored halved.
            at = {'POSITION': put(pts.astype('f4'), 'VEC3', 34962, bounds=True), 'NORMAL': put(np.c_[np.round(n * 32767), np.zeros(len(n))].astype('i2'), 'VEC3', 34962, True, stride=8), 'TEXCOORD_0': put(uv.astype('f4'), 'VEC2', 34962),
                  'COLOR_0': put(np.round(np.clip(np.c_[c[:, :3] / 2, c[:, 3]], 0, 1) * 255).astype('u1'), 'VEC4', 34962, True), 'JOINTS_0': put(top.astype('u1'), 'VEC4', 34962), 'WEIGHTS_0': put(tw.astype('u1'), 'VEC4', 34962, True)}
            prims.append({'attributes': at, 'indices': put(index.astype('u4' if len(pts) > 65535 else 'u2').ravel(), 'SCALAR', 34963), 'material': len(materials) - 1})
        nodes, inverse = [], []
        for j in JOINTS:
            up = PARENT.get(j); t = self.at[j] if up is None else self.turn[up].T @ (self.at[j] - self.at[up]); nodes.append({'name': j, 'translation': np.round(t, 5).tolist()}); m = np.eye(4); m[:3, :3] = self.turn[j].T; m[:3, 3] = -self.turn[j].T @ self.at[j]; inverse.append(m.T)
        for j in JOINTS:
            kids = [J[k] for k, v in PARENT.items() if v == j]
            if kids: nodes[J[j]]['children'] = kids
        meshes = [{'name': materials[p['material']]['name'], 'primitives': [p]} for p in prims]; first = len(nodes); nodes += [{'name': m['name'], 'mesh': i, 'skin': 0} for i, m in enumerate(meshes)]
        doc = {'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'asset': {'version': '2.0', 'generator': 'twin-souls people.py', 'copyright': 'CC0: MakeHuman base mesh'}, 'scene': 0, 'scenes': [{'nodes': [0] + list(range(first, len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': materials, 'skins': [{'joints': list(range(len(JOINTS))), 'inverseBindMatrices': put(np.array(inverse).astype('f4').reshape(-1, 16), 'MAT4'), 'skeleton': 0}]}
        while len(blob) % 4: blob.append(0)
        doc.update(accessors=access, bufferViews=views, buffers=[{'byteLength': len(blob)}]); text = json.dumps(doc, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob)
        print({n: sum(len(p.faces) * (p.faces.shape[1] - 2) for p in g) for n, g in groups.items()})
        print(f'{os.path.basename(path)}: {total:,} triangles, {os.path.getsize(path) / 1e6:.2f} MB, {len(prims)} materials')


if __name__ == '__main__':
    from wardrobe import dress, LOOKS, pictures
    ROOT = sys.argv[1]; out = sys.argv[2]; os.makedirs(out, exist_ok=True); names = sys.argv[3:]
    import people; people.ROOT = ROOT
    if not names or 'pictures' in names: pictures(ROOT, out)
    base = people.Base()
    for name in LOOKS:
        if not names or name in names: dress(base, LOOKS[name]).save(os.path.join(out, f'{name}.glb'))
