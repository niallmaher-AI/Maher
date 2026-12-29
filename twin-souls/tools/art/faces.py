"""Collects the movements of the face, and writes them into one small file for everybody.

  python faces.py <ara3d-data assets folder> <output file, normally public/assets/people/faces.bin>

A movement, such as "left eye closed" or "mouth open", is a list of points and how far each one moves. They come from MakeHuman's
expression units, which are free of copyright (CC0). Every person in the game is made from the same body, so every face has the
same points at the same places in its picture. That is how src/player/Face.ts finds them again: by their picture coordinates.
Brows and lashes are separate pieces that hang on the skin, so their movements are worked out from the skin beneath.

The file is a line of JSON, which says where everything is, and then the numbers.
"""
import json, os, struct, sys
import numpy as np
import people

EXPRESSIONS = 'web/targets/expression-units.pack'
BOTH = ('left', 'right')
"""Our name for each movement, and the units that it is added up from."""
UNITS = {
    'blinkL': {'eye-left-closure': 1}, 'blinkR': {'eye-right-closure': 1},
    'wide': {f'eye-{s}-opened-up': 1 for s in BOTH}, 'squint': {f'eye-{s}-slit': 1 for s in BOTH},
    'browDown': {f'eyebrows-{s}-down': 1 for s in BOTH}, 'browInner': {f'eyebrows-{s}-inner-up': 1 for s in BOTH}, 'browUp': {f'eyebrows-{s}-up': 1 for s in BOTH},
    'open': {'mouth-open': 1}, 'smile': {'mouth-corner-puller': 1}, 'frown': {'mouth-depression': 1}, 'press': {'mouth-compression': 1},
    'pucker': {'mouth-pursing': 0.7, 'mouth-protusion': 0.5}, 'stretch': {'mouth-retraction': 1}, 'part': {'mouth-part-later': 1},
    'sneer': {**{f'nose-{s}-elevation': 1 for s in BOTH}, 'mouth-upward-retraction': 0.35},
}
PIECES = {'brow:eyebrow009': 'eyebrows_eyebrow009', 'brow:eyebrow010': 'eyebrows_eyebrow010', 'brow:eyebrow012': 'eyebrows_eyebrow012', 'lash:eyelashes01': 'eyelashes_eyelashes01'}


def movements(base):
    """How far every point of the body moves, for each of our movements."""
    meta, t = people.pack(EXPRESSIONS); out = {}
    index, move = t['idx'].astype(np.int64), [t[k + 'lo'].astype(np.uint16) | (t[k + 'hi'].astype(np.uint16) << 8) for k in 'xyz']
    def read(name):
        start, n, scale = meta['targets'][f'expression/units/caucasian/{name}'][:3]; d = np.zeros((len(base.points), 3)); i = np.cumsum(index[start:start + n])
        for k in range(3): d[i, k] = np.cumsum(move[k][start:start + n].astype(np.uint32)).astype(np.uint16).astype(np.int16) * scale
        return d
    for ours, parts in UNITS.items(): out[ours] = sum(read(n) * w for n, w in parts.items())
    # An opening jaw pulls at the throat, which in the game is cut off at the collar. So the movement fades out below the chin.
    drop = np.where(np.abs(base.points[:, 0]) < 0.1, -out['open'][:, 1], 0) * (base.points[:, 2] > 1); chin = base.points[drop > drop.max() * 0.9, 1].min(); fade = np.clip((base.points[:, 1] - chin + 0.45) / 0.35, 0, 1)[:, None]
    return {k: v * fade for k, v in out.items()}


def inside_mouth(base, moves):
    """The skin behind the lips, which must be dark: every point near the mouth that has other skin in front of it."""
    p = base.points; lips = p[(np.abs(moves['pucker']).max(1) > 0.06)]; low, high = lips.min(0), lips.max(0); quads = base.quads[(base.region[base.quads] != 255).all(1)]; q = p[quads]; near = quads[((q[:, :, 0] > low[0] - 0.2) & (q[:, :, 0] < high[0] + 0.2) & (q[:, :, 1] > low[1] - 0.6) & (q[:, :, 1] < high[1] + 0.6) & (q[:, :, 2] > 0.6)).all(1)]
    out = np.zeros(len(p), bool); t = np.concatenate([near[:, [0, 1, 2]], near[:, [0, 2, 3]]]); a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]; area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); ok = np.abs(area) > 1e-9; t, a, b, c, area = t[ok], a[ok], b[ok], c[ok], area[ok]
    for i in np.unique(near):
        x, y, z = p[i]; u = ((x - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (y - a[:, 1])) / area; v = ((b[:, 0] - a[:, 0]) * (y - a[:, 1]) - (x - a[:, 0]) * (b[:, 1] - a[:, 1])) / area; hit = (u >= 0) & (v >= 0) & (u + v <= 1) & (t != i).all(1); front = (a[:, 2] + u * (b[:, 2] - a[:, 2]) + v * (c[:, 2] - a[:, 2]))[hit]; out[i] = len(front) and front.max() > z + 0.12 and low[1] - 0.15 < y < high[1] + 0.35
    return out


def main(source, target):
    people.ROOT = source; base = people.Base(); moves = movements(base); blob, head = bytearray(), {'units': list(UNITS), 'pieces': {}}
    def put(a):
        while len(blob) % 4: blob.append(0)
        at = len(blob); blob.extend(a.tobytes()); return at
    def store(name, uv, moved):
        """`moved` has one row for each picture point. Points that never move are left out."""
        reach = np.max([np.abs(m).max(1) for m in moved.values()], 0); keep = np.flatnonzero(reach > 0.0015); piece = {'count': len(keep), 'uv': put(uv[keep].astype('<f4')), 'moves': {}}
        for unit, m in moved.items():
            m = m[keep]; i = np.flatnonzero(np.abs(m).max(1) > 0.0012)
            if len(i): piece['moves'][unit] = {'count': len(i), 'index': put(i.astype('<u2')), 'by': put(np.round(m[i] * 10000).astype('<i2'))}
        head['pieces'][name] = piece; return keep
    whole = (base.region[base.quads] != 255).all(1); pair = np.unique(np.stack([base.quads[whole].ravel(), base.quad_uv[whole].ravel()], 1), axis=0)
    keep = store('skin', base.uv[pair[:, 1]], {k: m[pair[:, 0]] for k, m in moves.items()}); points = base.points[pair[keep, 0]]; inside = np.flatnonzero(inside_mouth(base, moves)[pair[keep, 0]]); head['inside'] = {'count': len(inside), 'index': put(inside.astype('<u2'))}
    # The outer corners of the eyes. How far apart they are on somebody's face says how large that face is.
    corners = []
    for unit in ('blinkL', 'blinkR'):
        i = np.flatnonzero(np.abs(moves[unit][pair[keep, 0]]).max(1) > 0.01); corners.append(int(i[np.argmax(np.abs(points[i, 0]))]))
    head['corners'] = corners; head['apart'] = float(np.linalg.norm(points[corners[0]] - points[corners[1]]))
    for name, file in PIECES.items():
        _, a = people.pack(f'proxies/{file}.pack'); refs = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3); q, u = a['faceVerts'].reshape(-1, 4).astype(int), a['faceUVs'].reshape(-1, 4).astype(int)
        pair = np.unique(np.stack([q.ravel(), u.ravel()], 1), axis=0); store(name, a['uvs'].reshape(-1, 2)[pair[:, 1]], {k: np.einsum('ij,ijk->ik', w, m[refs])[pair[:, 0]] for k, m in moves.items()})
    text = json.dumps(head, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    with open(target, 'wb') as f: f.write(struct.pack('<I', len(text)) + text + blob)
    print({n: (p['count'], {k: m['count'] for k, m in p['moves'].items()}) for n, p in head['pieces'].items()}); print(len(inside), 'points inside the mouth'); print(f'{os.path.getsize(target) / 1000:.0f} KB, corners {head["apart"]:.3f} apart')


if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
