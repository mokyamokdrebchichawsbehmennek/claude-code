"""Briques de retouche des figurines : agrandir le trait, effacer damiers et sols gris, reprendre un socle peint."""
import os, subprocess, tempfile
import cv2
import numpy as np
from PIL import Image

def lire(p): return np.array(Image.open(p).convert('RGBA'))
def ecrire(a, p, **k): Image.fromarray(a).save(p, **k)

def agrandir(a, n=4):
    """Couleurs par xBR (fait pour le dessin au trait), contour par Lanczos resserré."""
    d = tempfile.mkdtemp(); e, s = d + '/e.png', d + '/s.png'
    fond = a.copy(); m = a[..., 3:4] / 255; fond[..., :3] = a[..., :3] * m + np.array([26, 20, 18]) * (1 - m); fond[..., 3] = 255
    ecrire(fond, e); subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', e, '-vf', f'format=bgra,xbr={n},format=rgba', '-frames:v', '1', s], check=True)
    r = lire(s); h, w = r.shape[:2]
    al = cv2.resize(a[..., 3], (w, h), interpolation=cv2.INTER_CUBIC).astype(float)
    r[..., 3] = np.clip((al - 70) * 1.7, 0, 255); os.unlink(e); os.unlink(s); os.rmdir(d); return r

def relie(m, graine):
    """Parties du masque m qui touchent la graine."""
    n, l = cv2.connectedComponents(m.astype(np.uint8), connectivity=8)
    return np.isin(l, np.unique(l[graine & m])[1:] if (l[graine & m] == 0).any() else np.unique(l[graine & m])) & m

def damier(a, sat=30, bas=.80, petits=False):
    """Repère les carreaux du faux fond transparent : zones neutres cernées par l'encre, faites de deux gris bien plats."""
    c = a[..., :3].astype(int); s = c.max(2) - c.min(2); l = c.mean(2); H, W = l.shape
    m = (a[..., 3] > 30) & (s < sat) & (l > 98); m[int(H * bas):] = False
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4); bon = np.zeros_like(m)
    for i in range(1, n):
        x, y, w, h, t = st[i]
        if t < 24: continue
        q = lab == i; v = l[q]; med = (v.min() + v.max()) / 2; A, B = v[v < med], v[v >= med]
        for _ in range(6):
            if len(A) and len(B): med = (A.mean() + B.mean()) / 2; A, B = v[v < med], v[v >= med]
        deux = len(A) > .1 * t and len(B) > .1 * t and B.mean() - A.mean() > 30 and np.median(np.abs(A - np.median(A))) < 9 and np.median(np.abs(B - np.median(B))) < 9 and B.mean() > 160
        # aplat d'un seul gris clair : un morceau de carreau vu entre deux jambes
        un = petits and t < 260 and np.median(np.abs(v - np.median(v))) < 5 and 168 < np.median(v) < 215 and s[q].mean() < 9
        if deux or un: bon |= q
    return bon

def effacer(a, m, bord=1):
    """Efface m et le liseré clair qui le borde, sans manger l'encre."""
    b = a.copy(); l = a[..., :3].astype(int).mean(2); g = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=bord) > 0
    b[..., 3][m | (g & (l > 78) & ((a[..., :3].max(2).astype(int) - a[..., :3].min(2)) < 40))] = 0; return b

def lueur(a, boite, coul, force=1.0):
    """Sort une lueur (feu, magie) des carreaux : la couleur devient l'opacité, le gris disparaît. boite : x0, y0, x1, y1 en fractions."""
    H, W = a.shape[:2]; x0, y0, x1, y1 = (int(v * d) for v, d in zip(boite, (W, H, W, H))); b = a.copy(); z = a[y0:y1, x0:x1]; c = z[..., :3].astype(float)
    s = c.max(2) - c.min(2); l = c.mean(2); k = np.array(coul, float); vers = np.clip(((c - l[..., None]) @ (k - k.mean())) / np.linalg.norm(k - k.mean()), 0, 255)
    encre = np.clip((112 - l) / 40, 0, 1) * (z[..., 3] / 255.0); al = np.clip((vers - 9) / 46 * force, 0, 1); op = np.maximum(al, encre)
    col = np.where((vers > 9)[..., None], np.clip(c + (k - l[..., None]) * .25, 0, 255), c); z2 = z.copy(); z2[..., :3] = col; z2[..., 3] = np.minimum(z[..., 3], op * 255); b[y0:y1, x0:x1] = z2; return b

def sol_clair(a, bas=.62, mini=140, sat=30):
    """Tache claire peinte sous le personnage, reliée au bas de l'image."""
    c = a[..., :3].astype(int); s = c.max(2) - c.min(2); l = c.min(2); H = a.shape[0]
    m = (a[..., 3] > 30) & (s < sat) & (l > mini); m[: int(H * bas)] = False
    g = np.zeros_like(m); g[int(H * .9):] = True
    return relie(m, g) if (m & g).any() else m & False

def teinte(a, dh=0, ds=1.0, dv=1.0, ou=None):
    """Décale la teinte (degrés) là où ou(h, s, v) est vrai."""
    hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(float); m = np.ones(a.shape[:2], bool) if ou is None else ou(hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255)
    r = hsv.copy(); r[..., 0] = (r[..., 0] + dh / 2) % 180; r[..., 1] = np.clip(r[..., 1] * ds, 0, 255); r[..., 2] = np.clip(r[..., 2] * dv, 0, 255)
    b = a.copy(); b[..., :3] = np.where(m[..., None], cv2.cvtColor(r.astype(np.uint8), cv2.COLOR_HSV2RGB), a[..., :3]); return b

def rogner(a, seuil=20):
    y, x = np.where(a[..., 3] > seuil); return a[y.min():y.max() + 1, x.min():x.max() + 1]

def coller(fond, a, x, y):
    """Pose a sur fond (alpha) à la position x, y."""
    H, W = fond.shape[:2]; h, w = a.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return fond
    s = a[y0 - y:y1 - y, x0 - x:x1 - x].astype(float); d = fond[y0:y1, x0:x1].astype(float); sa, da = s[..., 3:] / 255, d[..., 3:] / 255; o = sa + da * (1 - sa)
    d[..., :3] = np.where(o > 0, (s[..., :3] * sa + d[..., :3] * da * (1 - sa)) / np.maximum(o, 1e-6), 0); d[..., 3:] = o * 255; fond[y0:y1, x0:x1] = np.clip(d, 0, 255); return fond

def taille(a, l=None, h=None):
    H, W = a.shape[:2]; l = l or round(W * h / H); h = h or round(H * l / W)
    p = a.astype(np.float32); p[..., :3] *= p[..., 3:] / 255  # prémultiplié : pas de liseré
    r = cv2.resize(p, (l, h), interpolation=cv2.INTER_AREA if l < W else cv2.INTER_CUBIC); q = np.clip(r[..., 3:], 1, 255); r[..., :3] = r[..., :3] * 255 / q; return np.clip(r, 0, 255).astype(np.uint8)

def socle(p, haut, trou, centre=.5):
    """Reprend le socle d'une figurine : garde l'image sous la ligne « haut » et rebouche la place des pieds (trou : l, h en fractions)."""
    a = lire(p); H, W = a.shape[:2]; b = a[int(H * haut):].copy(); h, w = b.shape[:2]
    m = np.zeros((h, w), np.uint8); cv2.ellipse(m, (int(w * centre), int(h * trou[2])), (int(w * trou[0]), int(h * trou[1])), 0, 0, 360, 255, -1); m[: int(h * trou[2])][:, int(w * (centre - trou[0])):int(w * (centre + trou[0]))] = 255
    rgb = cv2.inpaint(b[..., :3], m, 5, cv2.INPAINT_TELEA); b[..., :3] = rgb; return b

def colorer(a, coul, force=.6, ou=None):
    """Teinte au pinceau : garde les ombres, pose la couleur (rouille, kaki…)."""
    c = a[..., :3].astype(float); l = c.mean(2, keepdims=True) / 255; hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(float); m = np.ones(a.shape[:2], bool) if ou is None else ou(hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255)
    k = np.array(coul, float); p = np.where(l < .5, 2 * l * k, 255 - 2 * (1 - l) * (255 - k)); b = a.copy(); b[..., :3] = np.where(m[..., None], c * (1 - force) + p * force, c).clip(0, 255); return b

def ellipse(H, W, cx, cy, rx, ry):
    y, x = np.mgrid[:H, :W]; return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2

# Socles peints, repris de figurines du jeu : (image, haut gardé, centre, rayons, bas, pieds à reboucher), en pixels de l'image x3.
SOCLES = {
    'eau': ('aquatiques/cavalier-hippocampe', 285, (187, 190), (181, 84), 285, [[(20, 0), (350, 0), (350, 70), (285, 125), (205, 140), (178, 205), (100, 212), (50, 175), (30, 90)]]),
    'circuit': ('robots/drone-de-reconnaissance', 187, (183, 96), (181, 74), 187, [[(0, 0), (366, 0), (366, 44), (240, 48), (180, 40), (60, 44), (0, 60)]]),
    'terre': ('militaires/soldat-d-infanterie', 281, (185, 190), (182, 82), 281, [[(60, 0), (300, 0), (296, 172), (205, 170), (190, 110), (142, 216), (84, 214)]]),
    'herbe': ('humains/assassin-furtif', 231, (185, 126), (182, 82), 226, [[(20, 0), (330, 0), (312, 98), (212, 96), (200, 60), (150, 80), (112, 146), (58, 146)]]),
}
def faire_socle(dossier, nom, _c={}):
    if nom in _c: return tuple(x.copy() if hasattr(x, 'copy') else x for x in _c[nom])
    base = 'terre' if nom == 'ferraille' else nom; f, haut, (cx, cy), (rx, ry), bas, trous = SOCLES[base]
    a = agrandir(lire(f'{dossier}/bibliotheque/{f}.webp'), 3); a = a[a.shape[0] - (a.shape[0] - haut):] if haut else a; a = a[:bas].copy(); H, W = a.shape[:2]
    m = (a[..., 3] < 200).astype(np.uint8) * 255; cv2.fillPoly(m, [np.array(t, np.int32) for t in trous], 255)
    dedans = ellipse(H, W, cx, cy, rx, ry); rgb = cv2.inpaint(a[..., :3], m, 9, cv2.INPAINT_TELEA)
    # grain, pour que la partie rebouchée ne paraisse pas floue
    R = np.random.default_rng(3); g = cv2.GaussianBlur(R.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.6) * 16; rgb = np.where((m > 0)[..., None], np.clip(rgb + g[..., None], 0, 255), rgb).astype(np.uint8)
    # bord arrière : un trait d'encre comme sur le devant ; devant : le relief d'origine
    y = np.mgrid[:H, :W][0]; ep = bas - cy - ry - 1; garde = (dedans <= 1) | ((ellipse(H, W, cx, cy + ep, rx + 2, ry) <= 1) & (a[..., 3] > 120)) | ((y > cy) & (y < cy + ep + 4) & (a[..., 3] > 120)); encre = (dedans <= 1) & (dedans > .955) & (y < cy); rgb[encre] = (34, 28, 24)
    r = np.dstack([rgb, np.where(garde, 255, 0).astype(np.uint8)]); r[..., 3] = cv2.GaussianBlur(r[..., 3], (0, 0), .8)
    if nom == 'ferraille': r = colorer(r, (122, 82, 52), .55)
    _c[nom] = (r, cx, cy, rx, ry); return r.copy(), cx, cy, rx, ry
