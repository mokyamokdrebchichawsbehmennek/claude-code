import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figurines'))
from outils_image import *
D=os.environ.get('TRAVAIL', '.').rstrip('/') + '/'
def detoure(p, trous=()):
    """Retire le fond blanc relié au bord, puis les trous cités (points en pixels)."""
    a=lire(p); c=a[...,:3].astype(int); clair=(c.min(2)>226)&((c.max(2)-c.min(2))<16)
    n,l=cv2.connectedComponents(clair.astype(np.uint8),connectivity=4)
    bord=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0}
    for x,y in trous: bord.add(l[y,x])
    bord.discard(0); f=np.isin(l,list(bord))
    lum=c.mean(2); al=np.where(f,0,255).astype(float)
    pres=cv2.dilate(f.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0
    m=pres&~f; al[m]=np.clip((250-lum[m])/110*255,0,255)
    b=a.copy(); col=c.astype(float); k=np.clip(al/255,.05,1)[...,None]; col=np.where(m[...,None],np.clip((col-255*(1-k))/k,0,255),col)
    b[...,:3]=col; b[...,3]=al; return b
def morceaux(a, mini=1500):
    """Une image par figurine, de gauche à droite."""
    g=cv2.dilate((a[...,3]>60).astype(np.uint8),np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(g,connectivity=8); R=[]
    for i in sorted(range(1,n),key=lambda i:st[i][0]):
        x,y,w,h,t=st[i]
        if t<mini: continue
        q=a[y:y+h,x:x+w].copy(); q[...,3][l[y:y+h,x:x+w]!=i]=0; R.append(((x,y),q))
    return R
def planche(L,p,fond=(96,124,70),h=300):
    W=[Image.fromarray(q).resize((int(q.shape[1]*h/q.shape[0]),h),3) for q in L]; o=Image.new('RGB',(sum(w.width+20 for w in W),h+20),fond); x=10
    for w in W: o.paste(w,(x,10),w); x+=w.width+20
    o.save(p)
if __name__=='__main__':
    M=morceaux(detoure(D+'out/'+sys.argv[1]+'.png')); print([(o,q.shape) for o,q in M]); planche([q for _,q in M]+([morceaux(detoure(D+'out/paysan.png'))[0][1]] if sys.argv[1]=='humains' else []),D+'v-'+sys.argv[1]+'.png')
def blancs(p, mini=12):
    """Zones blanches enfermées : position et taille, pour choisir lesquelles sont des trous."""
    a=lire(p); c=a[...,:3].astype(int); clair=(c.min(2)>226)&((c.max(2)-c.min(2))<16); n,l,st,ce=cv2.connectedComponentsWithStats(clair.astype(np.uint8),connectivity=4)
    bord=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]])); R=[]
    for i in range(1,n):
        if i in bord or st[i][4]<mini: continue
        y,x=np.argwhere(l==i)[st[i][4]//2]; R.append((int(x),int(y),int(st[i][4]),round(float(c[l==i].mean()),1)))
    return R
