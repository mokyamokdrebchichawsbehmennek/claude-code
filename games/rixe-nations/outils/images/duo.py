from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); p=D+'out/duo.png'; b=[(x,y) for x,y,n,l in blancs(p,25) if l>251]+[(162,346)]  # le dernier : jour entre les jambes du kobold
print(b)
M=morceaux(detoure(p,b),6000); assert len(M)==2; L=[]
for k,(_,q) in zip(('rep-batisseur','rep-general'),M):
    q=taille(rogner(q),h=min(300,rogner(q).shape[0]))
    if k=='rep-batisseur':  # orange trop vif à côté du reste de l'armée : tiré vers la terre cuite
        h=cv2.cvtColor(q[...,:3],cv2.COLOR_RGB2HSV).astype(float); h[...,1]*=.68; h[...,2]*=.86; q[...,:3]=cv2.cvtColor(np.clip(h,0,255).astype(np.uint8),cv2.COLOR_HSV2RGB)
    L.append(q); print(k,q.shape); ecrire(q,R+f'/img/bibliotheque/retouches/{k}.webp',quality=90,method=6)
planche(L,D+'x-duo.png')
