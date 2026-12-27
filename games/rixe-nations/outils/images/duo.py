from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); p=D+'out/duo.png'; b=[(x,y) for x,y,n,l in blancs(p,25) if l>251]; print(b)
M=morceaux(detoure(p,b),6000); assert len(M)==2; L=[]
for k,(_,q) in zip(('rep-batisseur','rep-general'),M): q=taille(rogner(q),h=min(300,rogner(q).shape[0])); L.append(q); print(k,q.shape); ecrire(q,R+f'/img/bibliotheque/retouches/{k}.webp',quality=90,method=6)
planche(L,D+'x-duo.png')
