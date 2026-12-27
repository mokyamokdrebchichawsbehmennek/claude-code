"""Finitions communes : trous, socle en volume teinté par peuple, taille finale."""
from coupe import *
def socle_volume(q, herbe, bord, ep=9):
    """Teinte le dessus du socle (ellipse grise du bas) et lui donne une tranche."""
    H,W=q.shape[:2]; c=q[...,:3].astype(int); y0=int(H*.80)
    lig=[np.where(q[y,:,3]>120)[0] for y in range(y0,H)]; larg=[(x.max()-x.min()) if len(x) else 0 for x in lig]
    k=int(np.argmax(larg)); cy=y0+k; x=lig[k]; cx=(x.min()+x.max())/2; rx=(x.max()-x.min())/2; ry=H-1-cy
    e=ellipse(H,W,cx,cy,rx+1,ry+1)<=1; s=c.max(2)-c.min(2); l=c.mean(2)
    dessus=e&(s<46)&(l>70)&(np.arange(H)[:,None]>cy-ry)
    r=np.zeros((H+ep+2,W,4),np.uint8); big=np.zeros((H+ep+2,W),np.uint8)
    cv2.ellipse(r,(int(cx),int(cy+ep)),(int(rx),int(ry)),0,0,360,(27,20,16,255),-1,cv2.LINE_AA); cv2.rectangle(r,(int(cx-rx),int(cy)),(int(cx+rx),int(cy+ep)),(27,20,16,255),-1)
    cv2.ellipse(r,(int(cx),int(cy+ep-2)),(int(rx-3),int(ry-2)),0,0,360,tuple(bord)+(255,),-1,cv2.LINE_AA); cv2.rectangle(r,(int(cx-rx+3),int(cy)),(int(cx+rx-3),int(cy+ep-2)),tuple(bord)+(255,),-1)
    q=q.copy(); g=l[...,None]/150; q[...,:3]=np.where(dessus[...,None],np.clip(np.array(herbe)*g*.8+c*.2,0,255),q[...,:3]); return coller(r,q,0,0)
def pret(q,h=190): return taille(rogner(q),h=min(h,q.shape[0]))
if __name__=='__main__':
    P=D+'out/humains.png'; M=morceaux(detoure(P,[(136,290),(531,295),(718,305),(340,303),(910,304),(949,303)])); N=['citoyen','citoyenne','commercant','enfant','ancien']; R={}
    for n,((ox,oy),q) in zip(N,M):
        if n=='citoyen':  # râteau en double : on retire les dents du bas
            yy,xx=np.mgrid[:q.shape[0],:q.shape[1]]; q[...,3][(xx+ox>193)&(yy+oy>268)&((xx+ox-193)*.9+(yy+oy-268)>14)]=0; q[...,3][(yy+oy>322)&(xx+ox>194)]=np.where(q[...,3][(yy+oy>322)&(xx+ox>194)]>0,0,0); q=q[:,:]
        if n=='enfant':   # lame repeinte en bois
            yy,xx=np.mgrid[:q.shape[0],:q.shape[1]]; m=(xx+ox>738)&(yy+oy<187); q=np.where(m[...,None],colorer(q,(186,128,66),.85),q)
        R[n]=pret(socle_volume(rogner(q),(128,156,84),(118,106,92)))
    planche(list(R.values()),D+'v-humains.png'); [ecrire(v,D+f'out/{n}-humain.webp',quality=90,method=6) for n,v in R.items()]; print({n:v.shape for n,v in R.items()})
