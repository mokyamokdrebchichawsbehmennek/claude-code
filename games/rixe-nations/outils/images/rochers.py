"""Rochers des cartes : trois formes grises, teintées par le jeu (rocOf dans index.html)."""
from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); M=morceaux(detoure(D+'out/rochers.png'),6000); assert len(M)==3; L=[]
for i,(_,q) in enumerate(M): q=rogner(q); L.append(q); ecrire(q,R+f'/img/terrain/decor/roc-{i+1}.webp',quality=88,method=6); print(q.shape)
planche(L,D+'x-rochers.png',fond=(200,0,200),h=200)
