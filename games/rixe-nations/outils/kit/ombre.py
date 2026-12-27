"""Remplace l'ombre grise peinte sous certaines figurines par une vraie ombre transparente : ombre.py image.png…"""
import sys
import numpy as np
from PIL import Image
from collections import deque
for f in sys.argv[1:]:
    seuil = 120 if 'syndicat' in f else 150
    a = np.array(Image.open(f).convert('RGBA')); h, w = a.shape[:2]
    c = a[..., :3].astype(int); mx, mn = c.max(2), c.min(2)
    clair = (mx - mn < (34 if seuil < 150 else 26)) & (mn > seuil) & (a[..., 3] > 0); clair[: int(h * .72)] = False
    # On ne garde que la tache reliée au bas de l'image, pour ne pas toucher aux reflets du personnage.
    vu = np.zeros_like(clair); q = deque((y, x) for y in range(int(h * .93), h) for x in range(w) if clair[y, x])
    for p in q: vu[p] = True
    while q:
        y, x = q.popleft()
        for y2, x2 in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= y2 < h and 0 <= x2 < w and clair[y2, x2] and not vu[y2, x2]: vu[y2, x2] = True; q.append((y2, x2))
    a[vu] = (20, 12, 34, 80); Image.fromarray(a).save(f)
