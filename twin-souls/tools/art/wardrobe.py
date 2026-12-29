"""Who wears what. people.py does the building; this file holds the choices: body, face, hair and clothes for each look."""
import os
import numpy as np
from PIL import Image, ImageFilter
from people import J, Person, noise, smoothstep, unit

LEATHER, DARK, STEEL = (0.42, 0.26, 0.16), (0.20, 0.13, 0.09), (0.95, 0.95, 1.0)


SKIN = (0.47, 0.47, 0.47)

# --- Creases -------------------------------------------------------------------------------------------------------------

def creases(P, around, strength=0.006, seed=0, scale=(16, 46, 16)):
    """Folds that gather near the given joints, as cloth does where a limb bends, and long soft drapes elsewhere."""
    def f(v, w):
        near = np.zeros(len(v))
        for j in around: near = np.maximum(near, np.exp(-(np.linalg.norm(v - P.at[j], axis=1) / 0.11) ** 2))
        wobble = v + (noise(v * 9, seed + 1)[:, None] - 0.5) * 0.10; tight = 1 - np.abs(noise(wobble * np.array(scale), seed) * 2 - 1) ** 0.7; soft = noise(wobble * np.array([17, 6, 17]), seed + 4) - 0.5
        return tight * strength * (0.25 + near * 1.5) + soft * strength * 1.8
    return f


# --- Garments ------------------------------------------------------------------------------------------------------------

def waist(P): return P.at['spine'][1] + 0.02
def legs(P, tint, gap=0.012, seed=1, fine=True):
    f = np.minimum(P.limb('leg', 'knee') + P.w[:, J['hips']] - 0.5, (waist(P) + 0.05 - P.p[:, 1]) * 20); f = np.minimum(f, 0.96 - np.maximum(P.along('kneeL', 'footL'), P.along('kneeR', 'footR')) * (P.limb('knee', 'foot') > 0.5))
    P.garment('cloth', f, gap, tint, relax=5, fold=creases(P, ['kneeL', 'kneeR', 'legL', 'legR', 'footL', 'footR'], 0.008, seed), fine=fine, fill=10, tile=12)
def sleeves(P, tint, gap=0.012, material='cloth', to=1.0, seed=2, fine=True, strength=0.007):
    a = np.maximum(P.along('elbowL', 'handL') * (P.p[:, 0] > 0), P.along('elbowR', 'handR') * (P.p[:, 0] < 0)) * (P.limb('elbow', 'hand') > 0.3); f = np.minimum(P.limb('clav', 'arm', 'elbow', 'hand') - 0.25, (to - a) * 5)
    P.garment(material, f, gap, tint, relax=5, fold=creases(P, ['elbowL', 'elbowR', 'handL', 'handR'], strength, seed), fine=fine, tile=12 if material == 'cloth' else 6, fill=4)
def body(P, material, tint, gap=0.018, low=-0.10, collar=0.35, armhole=0.03, fold=0.004, seed=3, relax=14, fine=True, tile=12, dirt=0.35):
    arm = np.maximum(P.along('armL', 'elbowL') * (P.p[:, 0] > 0), P.along('armR', 'elbowR') * (P.p[:, 0] < 0)); outer = np.maximum(np.abs(P.p[:, 0]) - abs(P.at['armL'][0]), 0); trunk = P.torso + P.limb('arm') * (arm < armhole)
    f = np.minimum(np.minimum(trunk - 0.4, (P.p[:, 1] - waist(P) - low) * 10), (collar - P.w[:, [J['neck'], J['head']]].sum(1) * (P.p[:, 1] > P.at['neck'][1] - 0.02)) * 2)
    return P.garment(material, f, gap, tint, relax=relax, fold=creases(P, ['spine', 'armL', 'armR'], fold, seed, (30, 24, 30)) if fold else None, fine=fine, tile=tile, dirt=dirt, fill=30, drape=True)
def boots(P, tint, top=0.42, cuff=True):
    k = np.maximum(P.along('kneeL', 'footL'), P.along('kneeR', 'footR')); f = np.minimum(P.limb('knee', 'foot') - 0.5, np.minimum((k - top) * 5, (1.09 - k) * 5)); P.garment('leather', f, 0.022, tint, relax=6, fold=creases(P, ['footL', 'footR'], 0.007, 5), tile=5, dirt=0.7, fine=False)
    P.fitted('shoes_shoes04', 'leather', tint, tile=0.8, swell=0.003); P.hidden |= P.limb('foot', 'toe') > 0.4
    for s in 'LR':
        c, d = P.at['knee' + s], P.at['foot' + s] - P.at['knee' + s]; who = P.w[:, [J['knee' + s], J['foot' + s], J['toe' + s]]].sum(1) > 0.5
        if cuff: P.band('leather', c + d * (top + 0.03), d, who, 0.055, 0.020, np.array(tint) * 0.75, 0.006, count=28)
        for t in (0.74, 0.93): P.band('leather', c + d * t, d, who, 0.018, 0.023, np.array(tint) * 0.5, 0.004, count=28)
def bracers(P, tint, material='leather', straps=(0.35, 0.58, 0.8)):
    for s in 'LR':
        a = P.along('elbow' + s, 'hand' + s); f = np.minimum(P.w[:, [J['elbow' + s], J['hand' + s]]].sum(1) - 0.5, np.minimum((a - 0.2) * 5, (0.93 - a) * 5)); P.garment(material, f, 0.018, tint, relax=6, fold=lambda v, w: (noise(v * 25, 6) - 0.5) * 0.003, tile=5, hem=0.008, fine=False)
        c, d = P.at['elbow' + s], P.at['hand' + s] - P.at['elbow' + s]; who = P.w[:, [J['elbow' + s], J['hand' + s]]].sum(1) > 0.5
        for t in straps: P.band('leather', c + d * t, d, who, 0.014, 0.019, np.array(DARK) * 0.6, 0.0035, count=24)
def gloves(P, tint):
    for s in 'LR': f = np.minimum(P.w[:, [J[j + s] for j in ('hand', 'gripA', 'gripB', 'thumb')]].sum(1) - 0.3, 1); a = P.along('elbow' + s, 'hand' + s); f = np.maximum(f, np.where(P.w[:, J['elbow' + s]] > 0.2, (a - 0.86) * 5, -1)); P.garment('leather', f, 0.0025, tint, relax=0, tile=5, fine=False, hem=0, dirt=0)
def belt(P, tint=DARK, drop=-0.045, width=0.045, gap=0.028, buckle=True, cloth=None, metal='metal'):
    y = waist(P) + drop; who = P.w[:, [J['hips'], J['spine'], J['chest']]].sum(1) > 0.6; ring, d = P.band('leather', (0, y, P.at['spine'][2]), (0, 1, 0.05), who, width, gap, tint, 0.006, cloth=cloth, weights=P.rigid(hips=0.6, spine=0.4)); f = ring[0] + d[0] * (gap + 0.008)
    if buckle:
        w = P.rigid(hips=0.6, spine=0.4)
        for dx, dy, sx, sy in ((-0.027, 0, 0.007, 0.062), (0.027, 0, 0.007, 0.062), (0, 0.028, 0.06, 0.007), (0, -0.028, 0.06, 0.007), (0.008, 0, 0.036, 0.005)): P.ball(metal, f + [dx, dy, 0.002], (sx * 1.25, sy * 1.25, 0.012), (1.0,) * 3, w, sides=8)
    return ring, d, gap
def pouches(P, b, spots, tint=LEATHER):
    ring, d, gap = b; w = P.rigid(hips=0.85, spine=0.15)
    for i, size in spots:
        at = ring[i] + d[i] * (gap + size[2] * 0.42) - [0, size[1] * 0.45, 0]; side = np.cross([0, 1, 0], d[i]); m = np.stack([unit(side), [0, 1, 0], unit(d[i])], 1); boxy(P, 'leather', at, size, tint, w, m); boxy(P, 'leather', at + [0, size[1] * 0.27, 0] + d[i] * 0.004, (size[0] * 1.06, size[1] * 0.55, size[2] * 1.05), np.array(tint) * 0.7, w, m); P.ball('metal', at + d[i] * size[2] * 0.56 + [0, size[1] * 0.08, 0], (0.012,) * 3, (0.8,) * 3, w, sides=8)
def boxy(P, material, at, size, tint, w, m):
    """A rounded box."""
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 25), np.linspace(0, np.pi, 13)); s = np.stack([np.sin(b) * np.sin(a), np.cos(b), np.sin(b) * np.cos(a)], -1).reshape(-1, 3); s = np.sign(s) * np.abs(s) ** 0.36; s /= np.maximum(1, np.linalg.norm(s, axis=1, keepdims=True) / 1.55)
    pts = (s * np.asarray(size) / 2) @ m.T + at; P.grid(material, pts, 25, np.c_[a.ravel() * 0.04, b.ravel() * 0.05] * 2.4, np.asarray(tint)[None] * (0.8 + noise(pts * 60, 2)[:, None] * 0.4), w)
def strap(P, cloth, side, tint=DARK, width=0.042, gap=0.006):
    """A strap from one shoulder to the opposite hip."""
    c = (P.at['chest'] + P.at['spine']) / 2 + [0, 0.05, 0.01]; P.band('leather', c, unit(np.array([side * 0.80, 0.60, 0.0])), P.torso > 0.5, width, gap, tint, 0.005, cloth=cloth, count=64)
def collar(P, material, tint, r=0.085, height=0.05, thick=0.05, back=0.03, tile=5):
    """A roll of cloth around the neck: a scarf, or a hood that is down."""
    c = P.at['neck'] + [0, 0.030, 0.012]; a = np.linspace(0, 2 * np.pi, 41); b = np.linspace(0, 2 * np.pi, 15); pts, uv = [], []
    for v in b:
        for u in a:
            behind = 0.5 - 0.5 * np.cos(u); t = thick * (0.75 + 0.75 * behind * (back > 0) + 0.12 * np.sin(u * 5 + 1)) / 2; rr = r + behind * back * 0.6 + np.cos(v) * t * 1.25; y = np.sin(v) * t * (1 + behind * 0.5) + behind * height * 0.6 - (1 - behind) * height * 0.5 + 0.006 * np.sin(u * 7 + v * 2); pts.append([np.sin(u) * rr * 1.12, y, np.cos(u) * rr]); uv.append([u * 0.16 * tile, v * 0.04 * tile])
    pts = np.array(pts) + c; P.grid(material, pts, 41, np.array(uv), np.asarray(tint)[None] * (0.6 + noise(pts * np.array([30, 60, 30]), 6)[:, None] * 0.8), P.rigid(chest=0.75, neck=0.25))
def mantle(P, material, tint, gap=0.03, drop=0.13, tile=12, reach=0.42):
    """A short cape over the shoulders, where a cloak or hood hangs from."""
    arm = np.maximum(P.along('armL', 'elbowL') * (P.p[:, 0] > 0), P.along('armR', 'elbowR') * (P.p[:, 0] < 0)); f = np.minimum(P.limb('clav', 'arm') + P.w[:, [J['chest'], J['neck']]].sum(1) - 0.5, np.minimum((P.p[:, 1] - P.at['armL'][1] + drop) * 10, (0.5 - P.w[:, J['head']]) * 2))
    f = np.minimum(f, (reach - arm) * 5); P.garment(material, f, gap, tint, relax=16, fold=creases(P, [], 0.008, 7, (20, 8, 20)), tile=tile, hide=False, hem=0.008, lining=True, drape=True)
def hood(P, tint, gap=0.044, deep=0.056):
    """A raised hood: the head's own shape, made larger and smoothed until the features are gone."""
    h = P.at['head']; v = P.p; front = v[:, 2] - h[2] - deep; f = np.minimum(P.w[:, [J['head'], J['neck'], J['chest'], J['clavL'], J['clavR']]].sum(1) - 0.5, np.minimum((v[:, 1] - P.at['neck'][1] + 0.05) * 10, np.where(v[:, 1] > P.at['neck'][1] + 0.05, -front, 1) * 8)); inner = P.base.region == 0
    P.garment('cloth', f, np.full(len(v), gap), tint, relax=14, fold=creases(P, [], 0.006, 9, (12, 14, 12)), hide=False, hem=0.012, tile=12, lining=True)
def coif(P, tint=STEEL, gap=0.011):
    h = P.at['head']; v = P.p; f = np.minimum(P.w[:, [J['head'], J['neck'], J['chest'], J['clavL'], J['clavR']]].sum(1) - 0.6, np.minimum((v[:, 1] - P.at['neck'][1] + 0.035) * 10, np.where(v[:, 1] > P.at['neck'][1] + 0.075, h[2] + 0.055 - v[:, 2], 1) * 8)); P.garment('mail', f, gap, tint, relax=14, tile=6, hide=False, dirt=0)
def helmet(P, tint, crest=False):
    h, top = P.at['head'], P.p[P.base.region == 0][:, 1].max(); hair = P.p[(P.base.region == 0) & (P.p[:, 1] > top - 0.10)]; z = (hair[:, 2].max() + hair[:, 2].min()) / 2; rx = np.abs(hair[:, 0]).max() + 0.016; rz = (hair[:, 2].max() - hair[:, 2].min()) / 2 + 0.018; c = np.array([0, top - 0.115, z]); w = P.rigid(head=1); s = (1, rz / rx)
    P.lathe('metal', c, [(rx * 1.02, 0), (rx * 1.03, 0.03), (rx * 0.99, 0.06), (rx * 0.86, 0.095), (rx * 0.62, 0.127), (rx * 0.32, 0.148), (0.012, 0.166), (0.0005, 0.169)], tint, w, stretch=s)
    P.lathe('metal', c, [(rx * 0.98, -0.006), (rx * 1.055, -0.006), (rx * 1.075, 0.0), (rx * 1.075, 0.022), (rx * 1.055, 0.028), (rx * 1.02, 0.028)], np.array(tint) * 0.75, w, stretch=s)
    for a in (0, np.pi / 2, np.pi, -np.pi / 2):
        pts = [np.array([np.sin(a) * rx * r + np.cos(a) * o * 0.012, y, np.cos(a) * rz * r - np.sin(a) * o * 0.012]) for r, y in ((1.055, 0.02), (1.035, 0.06), (0.91, 0.097), (0.66, 0.131), (0.36, 0.152), (0.02, 0.173)) for o in (-1, -0.7, 0.7, 1)]; pts = np.array(pts) * [1, 1, 1]; pts[0::4] *= 0.985; pts[3::4] *= 0.985; P.grid('metal', pts + c, 4, pts[:, :2] * 3, np.array(tint) * 0.8, w, flip=True)
    nose = np.array([[x, y, c[2] + rz * 1.07 + 0.004 + d + (0.012 if y < -0.03 else 0)] for y in (0.024, -0.02, -0.055, -0.066) for x, d in ((-0.013, -0.006), (-0.011, 0.002), (0, 0.006), (0.011, 0.002), (0.013, -0.006))]); nose[:, 1] += c[1]; P.grid('metal', nose, 5, nose[:, :2] * 3, np.array(tint) * 0.85, w, flip=True)
    for a in np.arange(14) / 14 * 2 * np.pi: P.ball('metal', c + [np.sin(a) * rx * 1.08, 0.011, np.cos(a) * rz * 1.08], (0.008,) * 3, np.array(tint) * 1.1, w, sides=6)
def tabard(P, tint, cloth, wide=0.155, length=0.42, seed=1):
    f = np.minimum(P.torso - 0.55, np.minimum(np.minimum((wide - np.abs(P.p[:, 0])) * 20, (P.p[:, 1] - waist(P) + 0.05) * 10), (0.3 - P.w[:, [J['neck'], J['head']]].sum(1)) * 2)); f = np.where((np.abs(P.n[:, 2]) > 0.25) | (P.p[:, 1] > P.at['armL'][1] + 0.01), f, np.minimum(f, 0)); P.garment('cloth', f, 0.036, tint, relax=8, fold=creases(P, ['spine'], 0.006, seed, (30, 9, 30)), hide=False, hem=0.004, drape=True, tile=12)
    for a, b in ((-0.115, 0.115), (0.385, 0.615)): P.skirt('cloth', waist(P) + 0.0, length, tint, flare=0.15, gap=0.044, folds=(5, 0.008), cover=(a, b), ragged=0.10, seed=seed, tile=5)

def face_hair(P, low=0.0, wide=0.062, tash=True):
    """How much beard grows at each point of the face: chin, jaw, upper lip and the start of the throat."""
    h = P.at['head']; v = P.p; mouth = P.joint('oris05'); lip = P.joint('oris01'); r = P.base.region == 0; ax = np.abs(v[:, 0]); jaw = mouth[1] - 0.004 + smoothstep(0.020, 0.060, ax) * 0.030 + smoothstep(0.060, 0.070, ax) * 0.05; g = smoothstep(jaw + 0.006, jaw - 0.012, v[:, 1]) * smoothstep(mouth[1] - 0.082 - low, mouth[1] - 0.052 - low, v[:, 1]) * smoothstep(h[2] - 0.012, h[2] + 0.02, v[:, 2])
    lips = np.exp(-((ax / 0.027) ** 4)) * np.exp(-(((v[:, 1] - mouth[1] - 0.001) / 0.011) ** 4)); g *= 1 - np.clip(lips * 1.5, 0, 1); nose = P.joint('levator05.L')[1]
    if tash: g = np.maximum(g, smoothstep(0.036, 0.024, ax) * smoothstep(mouth[1] + 0.006, mouth[1] + 0.010, v[:, 1]) * smoothstep(mouth[1] + 0.026, mouth[1] + 0.018, v[:, 1]) * (v[:, 2] > h[2] + 0.05) * 0.8)
    return g * r * smoothstep(0.080, 0.070, ax)

def head(P, eyes, brow=None, hair=None, hair_tint=(1, 1, 1), brow_tint=None, lashes=True, hooded=False):
    P.fitted('eyes_low-poly', f'eyes:{eyes}', (0.36, 0.35, 0.34), weights=P.rigid(head=1))
    if brow: P.fitted(f'eyebrows_{brow}', f'brow:{brow}', brow_tint or hair_tint)
    if lashes: P.fitted('eyelashes_eyelashes01', 'lash:eyelashes01', (0.4, 0.3, 0.25))
    if hair: P.fitted(f'hair_{hair}', f'hair:{hair}', hair_tint, swell=0.003, keep=(lambda v: v[:, 2] > P.at['head'][2] + 0.005) if hooded else None)  # Under a hood, only the front shows.


# --- The people ----------------------------------------------------------------------------------------------------------

def kael_head(P):
    head(P, 'grey', 'eyebrow009', 'short01', (0.17, 0.108, 0.072), brow_tint=(0.24, 0.165, 0.12)); P.beard(face_hair(P), 0.014, (0.085, 0.052, 0.034)); P.skin('skin:middleage_caucasian_male', SKIN)

def kael(P):
    coat, dark = (0.44, 0.27, 0.165), (0.27, 0.165, 0.105)
    legs(P, (0.20, 0.18, 0.17), fine=False); boots(P, (0.30, 0.19, 0.12)); sleeves(P, (0.40, 0.36, 0.30), gap=0.014, strength=0.009)
    thin = 0.021 - 0.014 * smoothstep(-0.05, 0.01, P.p[:, 1] - P.at['armL'][1]); cloth = body(P, 'leather', coat, gap=thin, low=-0.09, tile=5); y = waist(P)  # The coat lies close where the mantle covers it.
    P.skirt('leather', y - 0.02, 0.44, coat, flare=0.14, gap=0.018, folds=(5, 0.012), slit=0.16, back_slit=0.10, tile=2, cloth=cloth, ragged=0.05, tint_low=dark)
    b = belt(P, cloth=cloth, gap=0.014, drop=-0.05, width=0.05); pouches(P, b, ((9, (0.085, 0.105, 0.05)), (39, (0.07, 0.085, 0.045)), (18, (0.06, 0.12, 0.045))), dark)
    strap(P, cloth, 1); strap(P, cloth, -1); bracers(P, dark); gloves(P, (0.19, 0.125, 0.09))
    for s in 'LR': P.pauldron(s, 'leather', (0.34, 0.20, 0.12), size=1.08)
    mantle(P, 'cloth', (0.36, 0.42, 0.40), gap=0.032, drop=0.06, reach=0.14); collar(P, 'cloth', (0.36, 0.42, 0.40), thick=0.036, back=0.016)
    kael_head(P)

def kael_mail(P):
    """Kael in the mail of a fortress garrison: long sleeves of rings, a plain dark surcoat, and his own scarf."""
    mail, dark = (0.86, 0.87, 0.90), (0.27, 0.165, 0.105)
    legs(P, (0.20, 0.18, 0.17), fine=False); boots(P, (0.30, 0.19, 0.12)); sleeves(P, (0.40, 0.36, 0.30), gap=0.010, fine=False); sleeves(P, mail, gap=0.016, material='mail', to=0.82, strength=0.004); cloth = body(P, 'mail', mail, gap=0.026, low=-0.09, fold=0.002, dirt=0, tile=6)
    P.skirt('mail', waist(P) - 0.02, 0.40, mail, flare=0.14, gap=0.022, folds=(7, 0.007), cloth=cloth, tile=2.6, dirt=0); tabard(P, (0.17, 0.20, 0.24), cloth, length=0.50)
    b = belt(P, cloth=cloth, gap=0.026, width=0.05); pouches(P, b, ((9, (0.085, 0.105, 0.05)), (39, (0.07, 0.085, 0.045))), dark); strap(P, cloth, 1, gap=0.016); strap(P, cloth, -1, gap=0.016); bracers(P, dark); gloves(P, (0.19, 0.125, 0.09))
    for s in 'LR': P.pauldron(s, 'leather', (0.34, 0.20, 0.12))
    mantle(P, 'cloth', (0.36, 0.42, 0.40), gap=0.036, drop=0.05); collar(P, 'cloth', (0.36, 0.42, 0.40), thick=0.036, back=0.016); kael_head(P)

def kael_plate(P, plate=(0.86, 0.87, 0.92), mail=(0.62, 0.63, 0.67), cape=(0.36, 0.42, 0.40), swords=True, face=kael_head):
    """General Thrale's old armour: a polished breastplate over mail, broad shoulders, and steel on the arms and shins."""
    legs(P, (0.17, 0.16, 0.17), fine=False); boots(P, (0.20, 0.14, 0.10)); sleeves(P, mail, gap=0.016, material='mail', to=0.9, strength=0.004); cloth = body(P, 'plate', plate, gap=0.034, low=-0.06, fold=0, relax=22, dirt=0, tile=3)
    P.skirt('mail', waist(P) - 0.02, 0.42, mail, flare=0.14, gap=0.020, folds=(7, 0.007), cloth=cloth, tile=2.6, dirt=0)
    for a, b in ((-0.21, -0.02), (0.02, 0.21), (0.29, 0.48), (0.52, 0.71)): P.skirt('plate', waist(P) - 0.02, 0.23, np.array(plate) * 0.9, flare=0.20, gap=0.046, folds=(3, 0.0), cover=(a, b), tile=3)
    belt(P, cloth=cloth, gap=0.034, width=0.05, metal='gold')
    if swords: strap(P, cloth, 1, gap=0.012); strap(P, cloth, -1, gap=0.012)
    bracers(P, plate, material='plate'); gloves(P, (0.15, 0.10, 0.08))
    for s in 'LR':
        P.pauldron(s, 'plate', plate, plates=5, size=1.22); c, d = P.at['knee' + s], P.at['foot' + s] - P.at['knee' + s]; k = P.along('knee' + s, 'foot' + s); own = P.w[:, [J['knee' + s], J['foot' + s]]].sum(1) - 0.5
        P.garment('plate', np.minimum(own, np.minimum((k - 0.05) * 5, (0.8 - k) * 5)), 0.036, plate, relax=10, tile=3, hide=False, fine=False, dirt=0)
    mantle(P, 'cloth', cape, gap=0.044, drop=0.03); collar(P, 'cloth', cape); face(P)

def commoner(P, shirt, trousers, over, boot=(0.22, 0.15, 0.10), skirt=0.32, slit=0.1, sleeve_to=1.0, fine=True):
    """The plain clothes most villagers share: trousers, boots, shirt and a belted tunic."""
    legs(P, trousers, fine=False); boots(P, boot, top=0.55); sleeves(P, shirt, to=sleeve_to, fine=fine); cloth = body(P, 'cloth', over, gap=0.02, low=-0.09, fine=fine, fold=0.006)
    P.skirt('cloth', waist(P) - 0.02, skirt, over, flare=0.16, gap=0.018, folds=(8, 0.016), slit=slit, cloth=cloth, ragged=0.08, tile=5); return cloth

def maren(P):
    P.skirt('cloth', waist(P) - 0.02, 0.92, (0.30, 0.20, 0.16), flare=0.17, gap=0.016, folds=(11, 0.024), rows=16, tile=5); boots(P, (0.18, 0.12, 0.09)); sleeves(P, (0.52, 0.45, 0.35)); cloth = body(P, 'cloth', (0.34, 0.21, 0.16), gap=0.018, low=-0.09, fold=0.005)
    P.skirt('cloth', waist(P) - 0.03, 0.66, (0.55, 0.49, 0.39), flare=0.21, gap=0.052, folds=(4, 0.008), cover=(-0.15, 0.15), tile=5); b = belt(P, cloth=cloth, gap=0.017, width=0.035); pouches(P, b, ((10, (0.075, 0.09, 0.05)), (38, (0.06, 0.12, 0.04)), (14, (0.05, 0.07, 0.04))))
    hood(P, (0.34, 0.17, 0.13)); mantle(P, 'cloth', (0.34, 0.17, 0.13), gap=0.034, drop=0.14)
    head(P, 'green', 'eyebrow010', 'long01', (0.50, 0.47, 0.43), hooded=True); P.skin('skin:middleage_caucasian_female', SKIN)

def wren(P):
    cloth = commoner(P, (0.58, 0.52, 0.41), (0.24, 0.20, 0.17), (0.27, 0.34, 0.22), skirt=0.42); b = belt(P, cloth=cloth, gap=0.016, width=0.032); pouches(P, b, ((9, (0.065, 0.08, 0.04)),)); bracers(P, (0.26, 0.17, 0.11), straps=(0.4, 0.75)); collar(P, 'cloth', (0.45, 0.20, 0.13), r=0.082, thick=0.05, height=0.03)
    head(P, 'green', 'eyebrow010', 'braid01', (0.75, 0.36, 0.17), (0.5, 0.28, 0.16)); P.skin('skin:young_caucasian_female', SKIN)

def soldier(P, cloth_tint, metal, trousers, badge=True, helm=True):
    legs(P, trousers, fine=False); boots(P, (0.17, 0.115, 0.08)); sleeves(P, metal, gap=0.016, material='mail', to=0.62, strength=0.004); sleeves(P, trousers, gap=0.010, fine=False); cloth = body(P, 'mail', metal, gap=0.026, low=-0.09, fold=0.002, dirt=0, tile=6)
    P.skirt('mail', waist(P) - 0.02, 0.34, metal, flare=0.14, gap=0.022, folds=(7, 0.007), cloth=cloth, tile=2.6, dirt=0); tabard(P, cloth_tint, cloth); belt(P, cloth=cloth, gap=0.024, width=0.05); bracers(P, (0.24, 0.16, 0.11)); gloves(P, (0.20, 0.13, 0.09))
    for s in 'LR': P.pauldron(s, 'metal', np.array(metal) * 0.85, plates=4, size=1.06)
    if helm: coif(P, metal); helmet(P, np.array(metal) * 1.15)

def brannoc(P):
    soldier(P, (0.42, 0.05, 0.055), (0.7, 0.68, 0.66), (0.20, 0.18, 0.17), helm=False); collar(P, 'cloth', (0.24, 0.20, 0.17), r=0.096, thick=0.05, height=0.03)
    head(P, 'brown', 'eyebrow012', 'short02', (0.40, 0.25, 0.15)); P.beard(face_hair(P), 0.012, (0.16, 0.09, 0.05)); P.skin('skin:middleage_caucasian_male', SKIN)

def corin(P):
    cloth = commoner(P, (0.44, 0.38, 0.30), (0.20, 0.18, 0.16), (0.38, 0.31, 0.23), sleeve_to=0.45); P.skirt('leather', waist(P) + 0.0, 0.56, (0.27, 0.17, 0.11), flare=0.16, gap=0.036, folds=(5, 0.010), cover=(-0.17, 0.17), tile=2)
    f = np.minimum(np.minimum((0.115 - np.abs(P.p[:, 0])) * 20, (P.p[:, 1] - waist(P) + 0.05) * 10), np.minimum((P.at['armL'][1] - 0.07 - P.p[:, 1]) * 10, P.n[:, 2] * 5)); P.garment('leather', np.minimum(f, P.torso - 0.5), 0.036, (0.27, 0.17, 0.11), relax=10, tile=5, hide=False, drape=True)
    belt(P, cloth=cloth, gap=0.032, width=0.045); head(P, 'blue', 'eyebrow009', 'short01', (0.42, 0.36, 0.30)); P.beard(face_hair(P, low=0.008), 0.030, (0.20, 0.165, 0.135), layers=8, droop=1.0); P.skin('skin:old_caucasian_male', SKIN)

def tam(P):
    cloth = commoner(P, (0.50, 0.44, 0.34), (0.22, 0.19, 0.15), (0.33, 0.25, 0.16), skirt=0.28); belt(P, cloth=cloth, gap=0.016, width=0.03, buckle=False); collar(P, 'cloth', (0.20, 0.27, 0.30), r=0.084, thick=0.05, height=0.03)
    head(P, 'brown', 'eyebrow010', 'short02', (0.55, 0.36, 0.20)); P.skin('skin:young_caucasian_male', SKIN)

def hesper(P):
    cloth = commoner(P, (0.46, 0.41, 0.34), (0.19, 0.17, 0.15), (0.33, 0.31, 0.26), skirt=0.5); belt(P, cloth=cloth, gap=0.016, width=0.035); mantle(P, 'cloth', (0.44, 0.40, 0.33), gap=0.036, drop=0.17); collar(P, 'cloth', (0.44, 0.40, 0.33), thick=0.055)
    head(P, 'grey', 'eyebrow009', 'long01', (0.95, 0.93, 0.88), (0.8, 0.8, 0.78)); P.skin('skin:old_caucasian_female', SKIN)

def forsaken_villager(P):
    cloth = commoner(P, (0.27, 0.23, 0.19), (0.13, 0.115, 0.10), (0.25, 0.20, 0.155), skirt=0.5, slit=0.2, sleeve_to=0.7); belt(P, cloth=cloth, gap=0.016, width=0.03, buckle=False)
    P.skirt('cloth', waist(P) - 0.03, 0.5, (0.36, 0.31, 0.24), flare=0.17, gap=0.030, folds=(6, 0.018), cover=(-0.13, 0.14), ragged=0.6, tile=5); head(P, 'grey', 'eyebrow012', 'long01', (0.20, 0.18, 0.16)); P.skin('skin:old_caucasian_male', (0.5, 0.5, 0.5))

def forsaken_soldier(P):
    soldier(P, (0.17, 0.07, 0.065), (0.46, 0.36, 0.28), (0.13, 0.115, 0.10)); head(P, 'grey', 'eyebrow012'); P.skin('skin:old_caucasian_male', (0.45, 0.45, 0.45))

def kingsman(P):
    soldier(P, (0.55, 0.045, 0.055), (0.85, 0.85, 0.88), (0.17, 0.15, 0.15)); head(P, 'blue', 'eyebrow009', None, (0.3, 0.2, 0.13)); P.skin('skin:young_caucasian_male', SKIN)

def spearman(P):
    """An older death than the King's soldiers: a drowned colour, a long torn coat over mail, and a hood instead of a helmet."""
    legs(P, (0.10, 0.115, 0.14), fine=False); boots(P, (0.10, 0.10, 0.11)); sleeves(P, (0.42, 0.50, 0.60), gap=0.016, material='mail', to=0.8, strength=0.004); cloth = body(P, 'mail', (0.42, 0.50, 0.60), gap=0.026, low=-0.09, fold=0.002, dirt=0, tile=6)
    P.skirt('cloth', waist(P) - 0.02, 0.74, (0.15, 0.175, 0.215), flare=0.17, gap=0.024, folds=(8, 0.020), slit=0.18, cloth=cloth, ragged=0.5, tile=5); belt(P, cloth=cloth, gap=0.024, width=0.04, buckle=False); bracers(P, (0.15, 0.13, 0.12)); gloves(P, (0.12, 0.11, 0.11))
    hood(P, (0.15, 0.175, 0.215)); mantle(P, 'cloth', (0.15, 0.175, 0.215), gap=0.036, drop=0.14); head(P, 'grey', lashes=False, hooded=True); P.skin('skin:old_caucasian_male', (0.36, 0.41, 0.47))

def kerrow(P):
    """Sergeant Kerrow keeps her mail oiled. Everything is neat, mended and very old."""
    soldier(P, (0.34, 0.11, 0.11), (0.80, 0.81, 0.84), (0.21, 0.20, 0.21), helm=False); collar(P, 'cloth', (0.46, 0.47, 0.50), r=0.094, thick=0.05, height=0.03); mantle(P, 'cloth', (0.42, 0.45, 0.50), gap=0.040, drop=0.08)
    head(P, 'grey', 'eyebrow010', 'braid01', (0.62, 0.62, 0.63), (0.5, 0.5, 0.5)); P.skin('skin:middleage_caucasian_female', (0.43, 0.44, 0.46))

def idony(P):
    """Dame Idony Marsh: a knight out of her armour. A long grey coat over old mail, and sleeves rolled up for work."""
    cloth = commoner(P, (0.60, 0.57, 0.50), (0.20, 0.19, 0.20), (0.30, 0.33, 0.38), skirt=0.62, sleeve_to=0.55); b = belt(P, cloth=cloth, gap=0.018, width=0.045); pouches(P, b, ((9, (0.07, 0.09, 0.05)), (37, (0.05, 0.08, 0.04))))
    collar(P, 'cloth', (0.44, 0.20, 0.16), r=0.094, thick=0.045, height=0.03); mantle(P, 'cloth', (0.25, 0.28, 0.33), gap=0.036, drop=0.12)
    head(P, 'brown', 'eyebrow010', 'short02', (0.20, 0.13, 0.10), (0.2, 0.14, 0.1)); P.skin('skin:middleage_caucasian_female', SKIN)

PALE = (0.43, 0.44, 0.46)  # The skin of the dead who remember
def pell(P):
    """Quartermaster Pell: a clerk's sleeves, a leather apron, and everything buttoned."""
    cloth = commoner(P, (0.46, 0.45, 0.43), (0.19, 0.18, 0.18), (0.25, 0.27, 0.31), skirt=0.30); P.skirt('leather', waist(P), 0.60, (0.24, 0.16, 0.11), flare=0.15, gap=0.036, folds=(5, 0.008), cover=(-0.17, 0.17), tile=2)
    f = np.minimum(np.minimum((0.115 - np.abs(P.p[:, 0])) * 20, (P.p[:, 1] - waist(P) + 0.05) * 10), np.minimum((P.at['armL'][1] - 0.05 - P.p[:, 1]) * 10, P.n[:, 2] * 5)); P.garment('leather', np.minimum(f, P.torso - 0.5), 0.036, (0.24, 0.16, 0.11), relax=10, tile=5, hide=False, drape=True)
    b = belt(P, cloth=cloth, gap=0.034, width=0.035); pouches(P, b, ((10, (0.07, 0.09, 0.045)), (38, (0.06, 0.10, 0.04)))); bracers(P, (0.14, 0.13, 0.14), straps=(0.4, 0.8)); collar(P, 'cloth', (0.50, 0.49, 0.46), r=0.080, thick=0.032, height=0.02)
    head(P, 'grey', 'eyebrow009', 'short01', (0.66, 0.66, 0.67), (0.5, 0.5, 0.5)); P.skin('skin:old_caucasian_male', PALE)

def ansel(P):
    """Ansel the drummer: a boy in a coat that was cut for somebody larger."""
    cloth = commoner(P, (0.44, 0.42, 0.38), (0.20, 0.19, 0.20), (0.34, 0.11, 0.11), skirt=0.40); belt(P, cloth=cloth, gap=0.016, width=0.04); strap(P, cloth, 1, (0.55, 0.52, 0.45), width=0.055); mantle(P, 'cloth', (0.34, 0.11, 0.11), gap=0.030, drop=0.05); collar(P, 'cloth', (0.46, 0.47, 0.50), thick=0.05, height=0.03)
    head(P, 'blue', 'eyebrow010', 'short02', (0.60, 0.48, 0.36), (0.45, 0.38, 0.32)); P.skin('skin:young_caucasian_male', PALE)

def lowrie(P):
    """Lowrie the cook: rolled sleeves, a linen apron, and a beard that has been kept out of the pot."""
    cloth = commoner(P, (0.48, 0.45, 0.40), (0.20, 0.18, 0.17), (0.30, 0.25, 0.21), sleeve_to=0.45); P.skirt('cloth', waist(P), 0.56, (0.58, 0.55, 0.49), flare=0.17, gap=0.034, folds=(5, 0.012), cover=(-0.19, 0.19), tile=5)
    belt(P, cloth=cloth, gap=0.032, width=0.04, buckle=False); collar(P, 'cloth', (0.40, 0.14, 0.12), r=0.084, thick=0.04, height=0.03); head(P, 'brown', 'eyebrow012', 'short04', (0.58, 0.40, 0.28), (0.4, 0.3, 0.24)); P.beard(face_hair(P, low=0.008), 0.028, (0.26, 0.16, 0.10), layers=8, droop=1.0); P.skin('skin:middleage_caucasian_male', PALE)

def garrison(P):
    """A soldier of Cairnhold: the King's old colours, faded, and mail that has been looked after."""
    soldier(P, (0.30, 0.10, 0.10), (0.74, 0.75, 0.79), (0.20, 0.19, 0.20)); mantle(P, 'cloth', (0.30, 0.33, 0.38), gap=0.040, drop=0.08); head(P, 'grey', 'eyebrow009', None, (0.5, 0.45, 0.4)); P.skin('skin:young_caucasian_male', PALE)

def thrale(P):
    """General Oswin Thrale: a second suit of plate, never polished as well as the first, and white hair that is always combed."""
    def face(P): head(P, 'grey', 'eyebrow012', 'short01', (0.86, 0.86, 0.87), (0.7, 0.7, 0.7)); P.beard(face_hair(P), 0.012, (0.60, 0.60, 0.61)); P.skin('skin:old_caucasian_male', PALE)
    kael_plate(P, (0.40, 0.41, 0.45), (0.50, 0.51, 0.55), (0.30, 0.06, 0.07), False, face)

def first_rank(P):
    """The ensign of the First Rank: armour from before there were kings here, black, with a closed hood under the helmet."""
    def face(P): head(P, 'grey', lashes=False); coif(P, (0.30, 0.33, 0.40)); helmet(P, (0.34, 0.37, 0.46)); P.skin('skin:old_caucasian_male', (0.30, 0.35, 0.42))
    kael_plate(P, (0.13, 0.145, 0.19), (0.28, 0.32, 0.40), (0.09, 0.105, 0.14), False, face)

def captain(P):
    """The captain of the King's vanguard: young, well paid, and in the King's red."""
    def face(P): head(P, 'brown', 'eyebrow010', 'short02', (0.42, 0.28, 0.18)); P.skin('skin:middleage_caucasian_male', SKIN)
    kael_plate(P, (0.78, 0.76, 0.74), (0.70, 0.70, 0.73), (0.56, 0.04, 0.05), False, face)

def guardian(P):
    legs(P, (0.8,) * 3); boots(P, (0.85,) * 3); sleeves(P, (0.8,) * 3); cloth = body(P, 'cloth', (0.9,) * 3, gap=0.03, low=-0.09); P.skirt('cloth', waist(P) - 0.02, 0.46, (0.9,) * 3, flare=0.18, gap=0.028, folds=(9, 0.022), cloth=cloth); tabard(P, (0.95,) * 3, cloth, length=0.6)
    belt(P, (0.8,) * 3, cloth=cloth, gap=0.03, width=0.07); bracers(P, (0.8,) * 3); gloves(P, (0.8,) * 3); coif(P, (0.75,) * 3); helmet(P, (0.95,) * 3)
    for s in 'LR': P.pauldron(s, 'metal', (0.9,) * 3, plates=5, size=1.3)
    head(P, 'grey', lashes=False); P.skin('skin:old_caucasian_male', (0.8,) * 3)

def kael_bronze(P):
    """The harness of the old city: bronze plates gone brown at the edges, over dark mail, and a midnight-blue mantle."""
    kael_plate(P, (0.92, 0.60, 0.30), (0.40, 0.38, 0.38), (0.12, 0.17, 0.30))

def king(P):
    """The King, without his crown: a long red gown worn grey at the knees, a fur collar, and nothing on his head."""
    P.skirt('cloth', waist(P) - 0.02, 0.94, (0.30, 0.035, 0.045), flare=0.16, gap=0.018, folds=(12, 0.024), rows=16, tile=5, tint_low=(0.17, 0.10, 0.09)); boots(P, (0.14, 0.09, 0.07)); sleeves(P, (0.34, 0.04, 0.05), gap=0.018, strength=0.010)
    cloth = body(P, 'cloth', (0.32, 0.04, 0.05), gap=0.022, low=-0.09, fold=0.006); belt(P, cloth=cloth, gap=0.022, width=0.05, metal='gold'); mantle(P, 'cloth', (0.52, 0.47, 0.40), gap=0.044, drop=0.16); collar(P, 'cloth', (0.52, 0.47, 0.40), thick=0.07)
    head(P, 'blue', 'eyebrow009', 'short01', (0.62, 0.58, 0.54), (0.5, 0.46, 0.42)); P.beard(face_hair(P, low=0.006), 0.022, (0.42, 0.39, 0.36), layers=7, droop=0.8); P.skin('skin:old_caucasian_male', SKIN)

def nurse(P):
    """Nan, who brought up two children before there was a city: a cap, a gown and a great many pockets."""
    P.skirt('cloth', waist(P) - 0.02, 0.92, (0.20, 0.235, 0.26), flare=0.18, gap=0.016, folds=(11, 0.024), rows=16, tile=5); boots(P, (0.12, 0.10, 0.09)); sleeves(P, (0.50, 0.49, 0.46), to=0.8); cloth = body(P, 'cloth', (0.22, 0.255, 0.28), gap=0.018, low=-0.09)
    P.skirt('cloth', waist(P) - 0.03, 0.74, (0.66, 0.64, 0.58), flare=0.21, gap=0.050, folds=(4, 0.008), cover=(-0.19, 0.19), tile=5); b = belt(P, cloth=cloth, gap=0.017, width=0.035); pouches(P, b, ((9, (0.075, 0.10, 0.05)), (39, (0.075, 0.10, 0.05)), (14, (0.05, 0.08, 0.04))))
    hood(P, (0.62, 0.60, 0.55), gap=0.036, deep=0.046); mantle(P, 'cloth', (0.36, 0.38, 0.40), gap=0.034, drop=0.12); head(P, 'blue', 'eyebrow010', 'long01', (0.85, 0.85, 0.84), hooded=True); P.skin('skin:old_caucasian_female', PALE)

def archivist(P):
    """Constance Vellacott, the Archivist: a long gown the colour of old sealing wax, clean cuffs, a high collar, and keys."""
    P.skirt('cloth', waist(P) - 0.02, 0.95, (0.16, 0.035, 0.04), flare=0.13, gap=0.016, folds=(12, 0.02), rows=16, tile=5); boots(P, (0.08, 0.07, 0.07)); sleeves(P, (0.17, 0.04, 0.045), to=0.86, gap=0.014); gloves(P, (0.42, 0.40, 0.36))
    cloth = body(P, 'cloth', (0.17, 0.04, 0.045), gap=0.018, low=-0.09); b = belt(P, tint=(0.10, 0.08, 0.07), cloth=cloth, gap=0.017, width=0.03, metal='gold'); pouches(P, b, ((9, (0.05, 0.10, 0.03)), (37, (0.07, 0.09, 0.05))))
    collar(P, 'cloth', (0.62, 0.60, 0.55), r=0.070, thick=0.026, height=0.045); mantle(P, 'cloth', (0.13, 0.12, 0.13), gap=0.030, drop=0.10)
    head(P, 'grey', 'eyebrow010', 'short02', (0.62, 0.62, 0.63), (0.45, 0.45, 0.45)); P.skin('skin:middleage_caucasian_female', SKIN)

def royal_guard(P):
    """The King's own guard: white steel, a gold belt and a closed coif, all of it polished for the journey down."""
    def face(P): head(P, 'grey', lashes=False); coif(P, (0.80, 0.78, 0.74)); helmet(P, (0.98, 0.88, 0.66), crest=True); P.skin('skin:middleage_caucasian_male', PALE)
    kael_plate(P, (0.98, 0.95, 0.88), (0.66, 0.64, 0.62), (0.44, 0.03, 0.04), False, face)

GAUNT = {'cheek/*-cheek-volume-decr': 1.0, 'cheek/*-cheek-inner-decr': 0.8, 'head/head-age-incr': 0.7, 'head/head-fat-decr': 0.8, 'eyebrows/eyebrows-trans-down': 0.4}
LOOKS = {
    'kael': dict(shape=dict(age=0.30, muscle=0.80, weight=0.5, face={'chin/chin-width-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.5, 'eyebrows/eyebrows-trans-down': 0.5, 'chin/chin-prominent-incr': 0.3, 'head/head-square': 0.3}), wear=kael),
    'kaelMail': dict(shape=dict(age=0.30, muscle=0.80, weight=0.5, face={'chin/chin-width-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.5, 'eyebrows/eyebrows-trans-down': 0.5, 'chin/chin-prominent-incr': 0.3, 'head/head-square': 0.3}), wear=kael_mail),
    'kaelPlate': dict(shape=dict(age=0.30, muscle=0.80, weight=0.5, face={'chin/chin-width-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.5, 'eyebrows/eyebrows-trans-down': 0.5, 'chin/chin-prominent-incr': 0.3, 'head/head-square': 0.3}), wear=kael_plate),
    'maren': dict(shape=dict(sex='female', age=0.62, muscle=0.4, weight=0.55), wear=maren),
    'wren': dict(shape=dict(sex='female', age=0.05, muscle=0.5, weight=0.42, face={'nose/nose-scale-horiz-decr': 0.3}), wear=wren),
    'brannoc': dict(shape=dict(age=0.4, muscle=0.75, weight=0.62, face={'nose/nose-hump-incr': 0.6, 'head/head-rectangular': 0.5}), wear=brannoc),
    'corin': dict(shape=dict(age=0.7, muscle=0.82, weight=0.78, face={'head/head-square': 0.6, 'nose/nose-width2-incr': 0.5}), wear=corin),
    'tam': dict(shape=dict(child=0.85, muscle=0.5, weight=0.45), wear=tam),
    'hesper': dict(shape=dict(sex='female', age=1.0, muscle=0.35, weight=0.5, face={'head/head-age-incr': 0.5}), wear=hesper),
    'forsakenVillager': dict(shape=dict(age=0.8, muscle=0.22, weight=0.12, face=GAUNT), wear=forsaken_villager),
    'forsakenSoldier': dict(shape=dict(age=0.6, muscle=0.6, weight=0.25, face=GAUNT), wear=forsaken_soldier),
    'kingsman': dict(shape=dict(age=0.15, muscle=0.8, weight=0.55), wear=kingsman),
    'spearman': dict(shape=dict(age=0.7, muscle=0.5, weight=0.2, face=GAUNT), wear=spearman),
    'kerrow': dict(shape=dict(sex='female', age=0.45, muscle=0.7, weight=0.5, face={'cheek/*-cheek-volume-decr': 0.5}), wear=kerrow),
    'idony': dict(shape=dict(sex='female', age=0.4, muscle=0.7, weight=0.4, face={'cheek/*-cheek-volume-decr': 0.4, 'nose/nose-hump-incr': 0.3}), wear=idony),
    'pell': dict(shape=dict(age=0.75, muscle=0.35, weight=0.32, face={'nose/nose-hump-incr': 0.5, 'head/head-rectangular': 0.6}), wear=pell),
    'ansel': dict(shape=dict(age=0.0, muscle=0.35, weight=0.35), wear=ansel),
    'lowrie': dict(shape=dict(age=0.5, muscle=0.7, weight=0.8, face={'head/head-square': 0.5}), wear=lowrie),
    'garrison': dict(shape=dict(age=0.25, muscle=0.7, weight=0.45, face={'cheek/*-cheek-volume-decr': 0.6}), wear=garrison),
    'thrale': dict(shape=dict(age=0.8, muscle=0.7, weight=0.45, face={'nose/nose-hump-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.8, 'chin/chin-prominent-incr': 0.4}), wear=thrale),
    'firstRank': dict(shape=dict(age=0.8, muscle=0.9, weight=0.45, face=GAUNT), wear=first_rank),
    'captain': dict(shape=dict(age=0.3, muscle=0.75, weight=0.5, face={'chin/chin-width-incr': 0.3}), wear=captain),
    'kaelBronze': dict(shape=dict(age=0.30, muscle=0.80, weight=0.5, face={'chin/chin-width-incr': 0.4, 'cheek/*-cheek-volume-decr': 0.5, 'eyebrows/eyebrows-trans-down': 0.5, 'chin/chin-prominent-incr': 0.3, 'head/head-square': 0.3}), wear=kael_bronze),
    'king': dict(shape=dict(age=0.72, muscle=0.45, weight=0.40, face={'cheek/*-cheek-volume-decr': 0.8, 'nose/nose-hump-incr': 0.4, 'head/head-rectangular': 0.4}), wear=king),
    'nurse': dict(shape=dict(sex='female', age=0.95, muscle=0.35, weight=0.70, face={'head/head-age-incr': 0.3}), wear=nurse),
    'archivist': dict(shape=dict(sex='female', age=0.62, muscle=0.4, weight=0.34, face={'cheek/*-cheek-volume-decr': 0.6, 'head/head-age-incr': 0.35, 'nose/nose-hump-incr': 0.3}), wear=archivist),
    'royalGuard': dict(shape=dict(age=0.35, muscle=0.85, weight=0.5, face={'cheek/*-cheek-volume-decr': 0.6}), wear=royal_guard),
    'guardian': dict(shape=dict(age=0.3, muscle=1.0, weight=0.7, face={'head/head-square': 0.8, 'chin/chin-width-incr': 0.6}), wear=guardian),
}

MAN = {'eyes/*-eye-height2-decr': 0.2}
WOMAN = {'breast/breast-point-decr': 1.0, 'breast/breast-volume-vert-up': 0.4}

def dress(base, look):
    shape = dict(look['shape']); shape['face'] = {**(MAN if shape.get('sex') != 'female' and not shape.get('child') else {} if shape.get('child') else WOMAN), **shape.get('face', {})}; P = Person(base, shape); look['wear'](P); return P


# --- Pictures ------------------------------------------------------------------------------------------------------------

def pictures(root, out):
    """Skin, eyes and hair. The dead have their own skin: drained of blood, bruised around the eyes and marked by ash."""
    folder = os.path.join(root, 'textures'); load = lambda n: Image.open(os.path.join(folder, n))
    def linear(a): return a ** 2.2
    def fine(a, size): blur = np.asarray(Image.fromarray((a * 255).astype('u1')).filter(ImageFilter.GaussianBlur(size))) / 255.0; return a - blur
    for name in SKINS:
        im = load(f'skin_{name}.jpg').convert('RGB'); a = np.asarray(im) / 255.0; l = a.mean(2); pores = fine(l, 5)
        a = np.clip(a * np.array([0.95, 0.88, 0.83]) + pores[..., None] * 0.7, 0, 1); a = np.clip((a - 0.5) * 1.08 + 0.47, 0, 1)
        Image.fromarray((a * 255).astype('u1')).save(os.path.join(out, f'skin_{name}.webp'), quality=88)
        g = np.asarray(Image.fromarray(((pores * 2.2 + 0.5).clip(0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(0.8))) / 255.0; dy, dx = np.gradient(g); n = np.stack([-dx * 5, dy * 5, np.ones_like(g)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
        if name == SKINS[0]: Image.fromarray(((n * 0.5 + 0.5) * 255).astype('u1')).resize((1024, 1024), Image.LANCZOS).save(os.path.join(out, 'skin_n.webp'), quality=88)
    im = load('skin_old_caucasian_male_bare.jpg').convert('RGB'); a = np.asarray(im) / 255.0; l = a.mean(2, keepdims=True); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; q = np.c_[xx.ravel(), yy.ravel(), 0 * xx.ravel()].astype(float)
    blot = sum(noise(q / s, i) * k for i, (s, k) in enumerate(((190, .5), (70, .3), (22, .2)))).reshape(l.shape); vein = (1 - np.abs(noise(q / 60 + noise(q / 40, 9)[:, None] * 1.4, 7) * 2 - 1)).reshape(l.shape) ** 14
    a = (l + (a - l) * 0.28) * np.array([0.60, 0.62, 0.56]) + fine(l[..., 0], 5)[..., None] * 1.6; a *= 0.55 + blot * 0.75; a = a * (1 - vein * 0.28) + vein * 0.28 * np.array([0.16, 0.15, 0.20]); red = np.clip((np.asarray(im)[..., 0:1] / 255.0 - np.asarray(im)[..., 1:2] / 255.0 - 0.25) * 4, 0, 1); a *= 1 - red * 0.55
    Image.fromarray((a.clip(0, 1) * 255).astype('u1')).save(os.path.join(out, 'skin_dead.webp'), quality=88)
    for n in ('grey', 'brown', 'blue', 'green'): load(f'eyes_{n}.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(out, f'eyes_{n}.webp'), quality=90)
    e = np.asarray(load('eyes_grey.png').convert('RGB').resize((512, 512), Image.LANCZOS)) / 255.0; Image.fromarray(((e * 0.45 + 0.30) * np.array([0.75, 0.70, 0.62]) * 255).clip(0, 255).astype('u1')).save(os.path.join(out, 'eyes_dead.webp'), quality=90)
    for n in ('eyebrow009', 'eyebrow012', 'eyebrow010', 'eyelashes01'): load(f'{"eyelashes" if "lash" in n else "eyebrows"}_{n}.png').convert('RGBA').save(os.path.join(out, f'{n}.webp'), quality=90)
    for n in HAIR:
        a = np.asarray(load(f'hair_{n}.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255; l = a[..., :3] @ [0.3, 0.59, 0.11]; mid = np.average(l, weights=a[..., 3] + 1e-6); l = np.clip((np.maximum(l, 1e-4) / mid) ** 0.55 * 0.5, 0, 1)
        Image.fromarray((np.dstack([l, l, l, a[..., 3]]) * 255).astype('u1')).save(os.path.join(out, f'hair_{n}.webp'), quality=88)
    # Fur: each dot is one hair, and its height is stored as how solid it is. Outer layers show only the tallest.
    r = np.random.default_rng(4); S = 512; h = r.random((S, S)); h = np.asarray(Image.fromarray((h * 255).astype('u1')).filter(ImageFilter.GaussianBlur(0.75))) / 255.0; h = (np.argsort(np.argsort(h.ravel())) / h.size).reshape(S, S); solid = smoothstep(0.45, 0.85, h); Image.fromarray((np.dstack([0.55 + h * 0.45] * 3 + [solid]) * 255).astype('u1')).save(os.path.join(out, 'fur.webp'), lossless=True)

SKINS = ['middleage_caucasian_male', 'young_caucasian_male', 'old_caucasian_male', 'middleage_caucasian_female', 'young_caucasian_female', 'old_caucasian_female']
HAIR = ['short04', 'long01', 'short02', 'braid01', 'short01']
