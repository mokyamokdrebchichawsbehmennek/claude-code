#!/usr/bin/env python3
"""Le chevalier doré et couronné du Pack Fondateur : dore.py <chevalier.png|webp> <sortie.png> [sortie.webp]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../figurines'))
from outils_image import *
from PIL import ImageDraw
a = lire(sys.argv[1]); H, W = a.shape[:2]; k = int(H * .74); b = a.copy(); b[k:] = colorer(a[k:], (236, 180, 58), .72); b[:k] = colorer(a[:k], (236, 184, 70), .5, lambda h, s, v: (s < .32) & (v > .2))
i = Image.fromarray(np.pad(b, ((40, 10), (20, 20), (0, 0)))); im = Image.new('RGBA', (i.width * 2, i.height * 2)); d = ImageDraw.Draw(im); q = W * .2; cx, cy = (20 + W * .505) * 2, (40 + H * .108) * 2
p = [(cx + x * q, cy + y * q) for x, y in [(-1, .5), (-1.15, -.5), (-.52, .02), (0, -.85), (.52, .02), (1.15, -.5), (1, .5)]]; d.polygon(p, fill=(255, 207, 74, 255)); d.line(p + [p[0]], fill=(40, 26, 10, 255), width=12, joint='curve')
for x in (-.55, 0, .55): d.ellipse((cx + x * q - 11, cy + .1 * q - 9, cx + x * q + 11, cy + .1 * q + 13), fill=(224, 96, 63, 255), outline=(40, 26, 10, 255), width=4)
i.alpha_composite(im.resize(i.size, 3)); r = rogner(np.array(i)); ecrire(r, sys.argv[2])
if len(sys.argv) > 3: ecrire(taille(r, h=560), sys.argv[3], quality=90)
