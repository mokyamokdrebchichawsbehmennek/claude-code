#!/usr/bin/env python3
"""Refait les figurines faibles : refaire.py <dossier img du jeu> [clés…]
Écrit img/bibliotheque/retouches/<clé>.webp et note les hauteurs dans recettes.json (lues par appliquer.py)."""
import json, os, sys
from outils_image import *
IMG = sys.argv[1]; SEULS = sys.argv[2:]; B = IMG + '/bibliotheque/'; GRAND = int(os.environ.get('HAUTEUR', 0)); SORTIE = os.environ.get('SORTIE', B + 'retouches') + '/'  # HAUTEUR=640 SORTIE=… : version affiche, sans toucher au jeu
os.makedirs(SORTIE, exist_ok=True)
chaud = lambda h, s, v: ((h < 48) | (h > 335)) & (s > .22); rouge = lambda h, s, v: ((h < 24) | (h > 338)) & (s > .42); froid = lambda h, s, v: (h > 140) & (h < 215) & (s > .16)
gris = lambda h, s, v: (s < .3) & (v > .08); vert = lambda h, s, v: (h > 60) & (h < 200) & (s > .12)
OLIVE = (112, 116, 62); ROUILLE = (178, 92, 44); O = 'ordre-de-la-rouille/'; S = 'syndicat-des-profondeurs/'; H = 'horde-mecanique/'; P = 'planche-technique/'
# src : image de départ · socle : socle peint (None : ombre portée) · l : largeur du socle / largeur du personnage · pose : où tombent les pieds
# (0 : centre du socle, 1 : bord avant) · eau : le bas du corps disparaît dans l'eau · h : hauteur à l'écran, en unités de carte
R = {
  # --- Dessins à plat remplacés par des images peintes de la bibliothèque
  'mil-char': dict(src=S + 'amiral-de-la-flotte', col=(OLIVE, .62, chaud), h=46), 'mil-mortier': dict(src=O + 'artilleur-sur-tracteur', trous=1, col=(OLIVE, .6, chaud), h=38),
  'mil-exo': dict(src='nouvelles-recrues/exosquelette-lourd', trous=236, sol=1, socle='terre', l=.92, pose=.3, h=62), 'mil-garde': dict(src='nouvelles-recrues/garde-frontiere', sol=1, socle='terre', l=1.0, pose=.35, h=56),
  'mil-plongeur': dict(src='aquatiques/nageur-de-combat', dam=1, h=50), 'mil-general': dict(src='humains/commandant-stratege', dam=1, tei=(95, .75, .9, rouge), h=54),
  # --- Têtes coupées ou images minuscules : remplacées
  'mil-moto': dict(src=O + 'moto-sauteuse-rouillee', col=(OLIVE, .55, chaud), trous=1, casque=[(.487, .02, .107, .115, (98, 100, 62))], h=46), 'pas-moto': dict(src=O + 'moto-sauteuse-rouillee', trous=1, casque=[(.487, .02, .107, .115, (126, 84, 54))], h=48),
  'mil-amphibie': dict(src='militaires/operateur-forces-speciales', tei=(80, 1.25, 1.0, lambda h, s, v: (h > 37) & (h < 95) & (s > .1)), haut=.72, h=50), 'mil-volant': dict(src=S + 'eclaireur-rapide', tei=(-140, 1.1, 1.0, froid), vol=.34, h=50),
  'pas-exo': dict(src='nouvelles-recrues/exosquelette-lourd', trous=236, sol=1, col=(ROUILLE, .55, None), socle='ferraille', l=.92, pose=.3, h=60), 'pas-colosse': dict(src='animaux-cybernetiques/gorille-cybernetique', trous=220, sol=120, sat=70, col=(ROUILLE, .62, gris), socle='ferraille', l=.92, pose=.3, h=62),
  'pas-gardien': dict(src='animaux-cybernetiques/gorille-cybernetique', trous=220, sol=120, sat=70, col=(ROUILLE, .62, gris), socle='ferraille', l=.92, pose=.3, h=108, grand=1), 'pas-briseur': dict(src='humains/sapeur-bouclier', col=(ROUILLE, .6, gris), haut=.78, bas=((122, 82, 52), .62), h=54),
  'rep-behemoth': dict(src='animaux-cybernetiques/crocodile-cybernetique', sol=120, sat=70, h=60, grand=1), 'rep-coureur': dict(src='reptiliens/chevaucheur-de-raptor', tei=(98, .8, .95, rouge), h=46),
  'rep-cracheur': dict(src='aquatiques/artilleur-murene', tei=(-72, 1.7, 1.2, lambda h, s, v: (h > 98) & (h < 200) & (s > .1)), haut=.72, h=50),
  'rep-batisseur': dict(src=P + 'kobold', blanc=1, socle='herbe', l=1.35, pose=.3, h=48), 'rep-general': dict(src=P + 'guerrier-saurien', blanc=1, socle='herbe', l=1.0, pose=.35, h=58), 'rep-renseignement': dict(src=P + 'maitre-des-serpents', blanc=1, socle='herbe', l=1.02, pose=.62, h=46),
  # --- Police (uniforme bleu) et milices des villes
  'civ-police-humain': dict(src='militaires/soldat-d-infanterie', col=((66, 96, 158), .62, lambda h, s, v: s < .62), haut=.76, h=44), 'civ-milice-humain': dict(src='humains/piquier', dam=1, h=44), 'civ-police-marin': dict(src='aquatiques/lancier-marin', dam=2, tei=(28, 1.25, .92, froid), haut=.74, h=44), 'civ-milice-marin': dict(src='aquatiques/eclaireur-merfolk', dam=1, h=44),
  'civ-police-reptile': dict(src='reptiliens/lancier-reptilien', col=((66, 96, 158), .55, lambda h, s, v: s < .3), haut=.72, h=44), 'civ-milice-reptile': dict(src='reptiliens/guerrier-saurien', h=44), 'civ-police-robot': dict(src='robots/soldat-synthetique', col=((58, 92, 170), .6, None), haut=.74, dam=1, h=44), 'civ-milice-robot': dict(src='robots/androide-d-infiltration', dam=2, h=44),
  # --- Restes de faux fond transparent
  'rep-archer': dict(dam=1), 'roy-arbaletrier': dict(dam=1), 'roy-guerisseur': dict(dam=1), 'roy-mage': dict(dam=1, lueurs=[((.66, 0, 1, .3), (120, 215, 255))]), 'mec-sniper': dict(dam=1), 'mec-gardien': dict(dam=1, zones=[(.14, .28, .33, .56), (.36, .5, .6, .7)]), 'mec-titan': dict(dam=1, grand=1, zones=[(.14, .28, .33, .56), (.36, .5, .6, .7)]), 'mec-androide': dict(dam=2), 'aby-merfolk': dict(dam=1), 'aby-lancier': dict(dam=2, dsat=52), 'aby-archer': dict(dam=2, dsat=52), 'aby-requin': dict(dam=1), 'mec-cavalier': dict(dam=1),
  'mec-ingenieur': dict(dam=2, lueurs=[((.55, .17, 1, .45), (255, 170, 80))]), 'aby-shaman': dict(dam=1, lueurs=[((.56, 0, 1, .4), (90, 235, 235))]), 'rep-kobold': dict(dam=1, lueurs=[((.68, .15, 1, .66), (255, 165, 60))]), 'mil-genie': dict(dam=1, lueurs=[((.74, .2, 1, .42), (255, 170, 80))]),
  'aby-tortue': dict(halo=(110, 230, 225), forme=([(62, 38), (80, 32), (100, 31), (114, 32), (126, 35), (134, 45), (135, 56), (132, 66), (123, 70), (136, 78), (146, 88), (152, 100), (152, 113), (146, 121), (137, 118), (129, 107), (120, 98), (119, 112), (127, 124), (130, 138), (133, 150), (50, 150), (34, 141), (34, 138), (43, 128), (39, 115), (33, 100), (32, 82), (35, 65), (45, 51)], (91, 166, 63, 30))), 'mec-mere': dict(halo=(110, 230, 235), forme=([(37, 54), (80, 40), (119, 53), (119, 155), (37, 155)], (87, 173, 63, 27))), 'aby-courants': dict(dam=1, lueurs=[((.62, .1, 1, .42), (130, 200, 240)), ((0, .42, .3, .7), (130, 200, 240)), ((.7, .42, 1, .7), (130, 200, 240))]),
  'mec-eclaireur': dict(drone=1), 'roy-chevalier': dict(heaume=1), 'roy-gardien': dict(heaume=1, grand=1),
  # --- Horde mécanique : sol gris peint remplacé
  'mec-forgeron': dict(sol=178, socle='circuit', l=1.05, pose=.25, h=56), 'mec-cyborg': dict(trous=1, sol=1, socle='circuit', l=.8, pose=.3, h=60), 'mec-siege': dict(sol=1, socle='circuit', l=.82, pose=.3, h=66), 'mec-araignee': dict(sol=1), 'mec-belier': dict(sol=1), 'mec-meute': dict(sol=1),
  # --- Syndicat : bustes et bêtes sortent de l'eau
  **{'syn-' + k: dict(trous=k not in ('saumure', 'meduse', 'oracle', 'raie', 'commandant', 'torpille', 'harpon'), sol=k in ('crabe', 'crocodile', 'leviathan') and 150, casque={'seigneur': [(.485, 0, .098, .17, (78, 108, 122)), (.27, 0, .075, .05, (92, 122, 138))]}.get(k), socle='eau', eau=e, l=l, pose=p, h=h) for k, e, l, p, h in [('scaphandrier', .16, 1.12, .3, 56), ('commandant', .16, 1.12, .3, 56), ('kamikaze', .16, 1.12, .3, 56), ('ingenieur', .16, 1.1, .3, 56), ('saumure', .16, 1.15, .3, 56), ('oracle', .14, 1.0, .3, 56), ('harpon', .12, .72, .3, 56), ('torpille', .12, .76, .3, 56), ('ancre', .1, .84, .3, 58), ('meduse', .12, 1.15, .35, 58), ('trepied', .1, 1.05, .35, 58), ('corail', .08, 1.0, .3, 54), ('leviathan', .1, .95, .4, 54), ('crabe', .08, .98, .4, 52), ('requin', .06, .72, .35, 54), ('mousse', .05, .78, .3, 50), ('raie', .02, .7, .2, 52), ('crocodile', .1, .9, .45, 54), ('barge', .1, .92, .4, 54), ('seigneur', .12, .84, .3, 58)]},
  'syn-gardien': dict(trous=1, casque=[(.485, 0, .098, .17, (78, 108, 122)), (.27, 0, .075, .05, (92, 122, 138))], socle='eau', eau=.12, l=.84, pose=.3, h=104, grand=1), 'syn-chasseur': dict(), 'syn-canon': dict(socle='eau', eau=.03, l=.8, pose=.35, h=52), 'syn-amiral': dict(), 'syn-speeder': dict(vol=.34, h=50),
  # --- Compagnie Passepartout : socle de ferraille
  **{'pas-' + k: dict(trous=1, sol=172, socle='ferraille', l=l, pose=p, h=h) for k, l, p, h in [('ramasseur', .85, .35, 56), ('bricoleur', .92, .4, 54), ('manivelle', .74, .35, 56), ('flammes', .66, .35, 56), ('pyromane', .95, .35, 56), ('caporal', 1.05, .35, 56), ('seigneur', 1.12, .35, 60), ('betes', .85, .35, 60), ('chien', .95, .35, 50), ('scarabee', .95, .35, 52), ('tuyaux', .78, .35, 56), ('antichar', .84, .4, 54)]},
  'pas-flute': dict(trous=1, bord=0, socle='ferraille', l=1.04, pose=.42, h=58), 'pas-taupe': dict(trous=1), 'pas-tracteur': dict(trous=1), 'pas-charrette': dict(), 'pas-toits': dict(trous=1), 'pas-corbeau': dict(vol=.3, h=52), 'pas-ornithoptere': dict(vol=.4, h=52),
}
U = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../unites.json')))['UNITES']; NOTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recettes.json'); note = json.load(open(NOTE)) if os.path.exists(NOTE) else {}
def ombre(c, cx, y, rx, ry, force=95):
    h, w = c.shape[:2]; e = ellipse(h, w, cx, y, rx, ry); o = np.zeros_like(c); o[..., :3] = (18, 14, 20); o[..., 3] = np.clip((1.05 - e) * 2.2, 0, 1) * force; return coller(o, c, 0, 0)
def refaire(cle):
    r = R[cle]; np.random.seed(1)
    origine = note.get(cle, {}).get('img') or U[cle]['img']; src = r.get('src'); f = B + src + '.webp' if src else IMG + origine[3:]
    if cle == 'rep-batisseur': f = IMG + origine[3:]
    a = lire(f)
    if r.get('dam'):
        m = damier(a, sat=r.get('dsat', 30), petits=r['dam'] == 2)
        if r.get('zones'):  # armures grises : on ne cherche le faux fond que là où il y en a
            z = np.zeros_like(m); hh, ww = m.shape
            for x0, y0, x1, y1 in r['zones']: z[int(y0 * hh):int(y1 * hh), int(x0 * ww):int(x1 * ww)] = True
            m &= z
        a = effacer(a, m)
    if r.get('heaume'):  # le haut du heaume et l'attache du plumet manquaient : repeints au pixel près
        H0, W0 = a.shape[:2]; yy, xx = np.mgrid[:H0, :W0]; m = np.zeros((H0, W0), np.uint8); cv2.fillPoly(m, [np.array([(48, 33), (50, 29), (54, 27), (61, 26), (72, 27), (72, 41), (57, 42), (49, 37)], np.int32)], 1); pale = (a[..., :3].min(2) > 176) & (xx < 58)
        t = np.clip((xx - 47) / 18, 0, 1)[..., None]; fer = (np.array([92, 96, 100]) * (1 - t) + np.array([206, 190, 140]) * t) * np.clip(1.12 - (yy - 27) / 60, .7, 1.15)[..., None]; q = (m > 0) & ((a[..., 3] < 235) | pale); a[q] = np.dstack([np.clip(fer, 0, 255), np.full((H0, W0), 255)])[q]
        cv2.fillPoly(a, [np.array([(54, 21), (60, 23), (61, 27), (55, 27), (52, 23)], np.int32)], (96, 34, 34, 255)); cv2.polylines(a, [np.array([(47, 37), (48, 31), (51, 28), (56, 27), (72, 26)], np.int32)], False, (28, 22, 18, 255), 1)
    for b, c in r.get('lueurs', []): a = lueur(a, b, c)
    if r.get('halo'):
        # lueur tout autour : on garde ce que l'encre enferme, puis on repeint un halo doux
        poly, (ex, ey, erx, ery) = r['forme']; m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); a[..., 3] = np.where((m > 0) | (ellipse(*a.shape[:2], ex, ey, erx, ery) <= 1), a[..., 3], 0)
    if r.get('blanc'): a = effacer(a, sol_clair(a, .5, 150, 60), 2)
    if r.get('sol'): a = effacer(a, sol_clair(a, .5, 128 if r['sol'] == 1 else r['sol'], r.get('sat', 34)), 2)
    if r.get('blanc') or r.get('trous'):
        c = a[..., :3].astype(int); m = (a[..., 3] > 30) & (c.min(2) > (r['trous'] if r.get('trous', 1) > 1 else 188)) & (c.max(2) - c.min(2) < 46); n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8); a = effacer(a, np.isin(lab, [i for i in range(1, n) if st[i][4] > 14]), r.get('bord', 2))
    if not r.get('halo') and 'robots/' not in f: a = effacer(a, sol_clair(a, .95, 140))  # petite languette claire sous le socle
    a = agrandir(rogner(a), 4 if a.shape[0] < 150 else 3); Ah, Aw = a.shape[:2]; part = int(Ah * r.get('haut', 1)); z = a[:part]
    if r.get('tei'): z = teinte(z, *r['tei'])
    if r.get('col'): z = colorer(z, *r['col'])
    a[:part] = z
    if r.get('bas'): a[part:] = colorer(a[part:], *r['bas'])
    if r.get('casque'):  # haut de tête coupé dans la planche d'origine : on le referme par une calotte peinte, cernée d'encre
        pad = int(Ah * .24); a = np.pad(a, ((pad, 0), (0, 0), (0, 0)))
        for x, y, rx, ry, c in r['casque']:
            e = ellipse(*a.shape[:2], Aw * x, pad + Ah * y, Aw * rx, Ah * ry); yy, xx = np.mgrid[:a.shape[0], :Aw]; haut = yy < pad + Ah * .015; dx, dy = (xx - Aw * x) / (Aw * rx), (yy - pad - Ah * y) / (Ah * ry)
            lum = np.clip(1.12 - .55 * ((dx + .35) ** 2 + (dy + .45) ** 2) ** .5, .55, 1.3); p = np.dstack([np.clip(np.array(c) * lum[..., None], 0, 255), np.full(e.shape, 255)]).astype(np.uint8); d = haut & (e <= 1); a[d] = p[d]; b = haut & (e <= 1.03) & (e > max(.72, 1 - 9 / (Ah * ry))); a[b] = (30, 24, 20, 255)
    if r.get('drone'):  # le drone, minuscule, est agrandi au-dessus de son socle
        k = int(Ah * .24); d = rogner(a[:k]); s = a[int(Ah * .4):]; c = np.zeros((int(Ah * 1.05), Aw, 4), np.uint8); coller(c, s, 0, c.shape[0] - s.shape[0]); d = taille(d, l=int(Aw * .62)); c = ombre(c, Aw * .5, c.shape[0] - s.shape[0] * .52, Aw * .24, s.shape[0] * .17, 120); a = coller(c, d, int(Aw * .19), int(Ah * .1)); Ah = a.shape[0]
    h = r.get('h', note.get(cle, {}).get('avant') or U[cle].get('h', 50)); Hf = GRAND or (420 if r.get('grand') else 250)
    if r.get('socle'):
        b, cx, cy, rx, ry = faire_socle(IMG, r['socle']); a = rogner(a); a = taille(a, h=600); Ah, Aw = a.shape[:2]; k = Aw * r['l'] / (2 * rx); b = taille(b, l=round(b.shape[1] * k)); cx, cy, rx, ry = (v * k for v in (cx, cy, rx, ry)); by, bx = b.shape[:2]
        pied = cy + ry * r['pose']; W = int(max(Aw, bx) + 8); dy = int(max(4, Ah - pied) + 4); c = np.zeros((dy + by + 2, W, 4), np.uint8); X = int(W / 2 - cx); coller(c, b, X, dy)
        ex = ombre(c, W / 2, dy + pied - ry * .1, min(rx * .9, Aw * .42), ry * .5, 70) if not r.get('eau') else c; c = np.where((c[..., 3:] > 0), coller(c.copy(), ex, 0, 0), c)
        x0, y0 = int(W / 2 - Aw / 2), int(dy + pied - Ah)
        if r.get('eau'):  # le corps s'enfonce : il s'efface dans l'eau, puis une ligne d'écume
            y = np.mgrid[:Ah, :Aw][0] / Ah; xx = np.mgrid[:Ah, :Aw][1] / Aw; vague = 1 - r['eau'] * (.75 + .25 * np.sin(xx * 19)); m = np.clip((vague - y) * 28 + .5, 0, 1); ligne = np.exp(-(((y - vague) * Ah) / 5.5) ** 2) * (a[..., 3] > 60); a = a.copy(); a[..., :3] = np.clip(a[..., :3] * (1 - ligne[..., None] * .8) + np.array([190, 240, 236]) * ligne[..., None] * .8, 0, 255); a[..., 3] = a[..., 3] * np.maximum(m, ligne)
        coller(c, a, x0, y0); a = rogner(c, 8)
    elif r.get('vol'):
        a = rogner(a); Ah, Aw = a.shape[:2]; c = np.zeros((int(Ah * (1 + r['vol'])), Aw, 4), np.uint8); c = ombre(c, Aw / 2, Ah * (1 + r['vol']) - Ah * .1, Aw * .32, Ah * .085, 110); a = coller(c, a, 0, 0)
    elif r.get('halo'):
        Ah, Aw = a.shape[:2]; p = int(Aw * .16); c = np.pad(a, ((p, 0), (p, p), (0, 0))); m = cv2.GaussianBlur((c[..., 3] > 0).astype(np.float32), (0, 0), p * .42); y = np.mgrid[:c.shape[0], :c.shape[1]][0] / c.shape[0]; o = np.zeros_like(c); o[..., :3] = r['halo']; o[..., 3] = np.clip(m * 1.5, 0, 1) * 165 * np.clip((.86 - y) * 6, 0, 1); a = rogner(coller(o, c, 0, 0), 14); h = h * 1.1
    elif src or r.get('sol') or not (r.get('dam') or r.get('lueurs') or r.get('drone')):
        a = rogner(a)
        if not (r.get('dam') or 'reptiliens/' in f or 'humains/' in f or 'militaires/' in f or 'aquatiques/' in f):
            Ah, Aw = a.shape[:2]; c = np.zeros((int(Ah * 1.05), Aw, 4), np.uint8); c = ombre(c, Aw / 2, Ah * .95, Aw * .47, Ah * .095, 105); a = coller(c, a, 0, 0)
    a = taille(a, h=Hf) if a.shape[0] > Hf else a; ecrire(a, SORTIE + cle + '.webp', quality=90, method=6)
    print(cle, a.shape[1], a.shape[0], os.path.getsize(SORTIE + cle + '.webp'))
    return cle, {'img': origine, 'avant': note.get(cle, {}).get('avant') or U[cle].get('h', 50), 'h': round(h)}
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: note.update(p.map(refaire, [k for k in R if not SEULS or k in SEULS], chunksize=2))
    if not GRAND: json.dump(note, open(NOTE, 'w'), ensure_ascii=False, indent=1)
