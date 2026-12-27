#!/usr/bin/env python3
"""Branche les figurines retouchées dans unites.json (image et hauteur à l'écran ; rien d'autre : l'équilibre ne bouge pas)."""
import json, os, re
ici = os.path.dirname(os.path.abspath(__file__)); p = os.path.join(ici, '../../unites.json'); s = open(p).read(); N = json.load(open(os.path.join(ici, 'recettes.json'))); n = 0
for k, r in N.items():
    m = re.search(r'\n    "' + re.escape(k) + r'": \{.*?\n    \}', s, re.S); b = m.group(0)
    c = re.sub(r'"img": "[^"]*"', '"img": "img/bibliotheque/retouches/' + k + '.webp"', b, count=1); c = re.sub(r'"h": [\d.]+', '"h": ' + str(r['h']), c, count=1)
    if c != b: s = s.replace(b, c); n += 1
json.loads(s); open(p, 'w').write(s); print(n, 'unités mises à jour')
