"""Flèche de corail : retire le disque de damier gris resté autour de la perle. Usage : tour_abysses.py <source> <sortie>.
On garde le corail (rose) et la perle, puis on redessine le trait d'encre autour, en quatre fois plus grand pour un bord lisse."""
import sys
from coupe import *
a=lire(sys.argv[1]); H,W=a.shape[:2]; Y=80; N=4
g=cv2.resize(a[:Y+6],(W*N,(Y+6)*N),interpolation=cv2.INTER_CUBIC); c=g[...,:3].astype(int)
rose=((c[...,0]-c[...,1])>9)&(c.mean(2)>75)&(g[...,3]>128)
rose=cv2.morphologyEx(rose.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); rose=cv2.morphologyEx(rose,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,l,st,_=cv2.connectedComponentsWithStats(rose,connectivity=8)
for i in range(1,n):
    if st[i][4]<90: rose[l==i]=0
rose0=rose.copy()
for p,q in (((92,40),(101,52)),((134,28),(126,42))): cv2.line(rose,tuple(N*v for v in p),tuple(N*v for v in q),1,int(5*N))  # pointes raccordées derrière la perle
perle=np.zeros_like(rose); cv2.circle(perle,(int(117*N),int(48*N)),int(20.6*N),1,-1)
neuf=(rose>0)&(rose0==0)&(perle==0); g[...,:3][neuf]=np.median(g[...,:3][rose0>0],0); c=g[...,:3].astype(int)
corps=rose.copy(); cv2.circle(corps,(int(117*N),int(48*N)),int(20.6*N),1,-1)
e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)); tout=cv2.dilate(corps,e); doux=lambda m:cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)
kc=doux(corps)[...,None]; encre=np.array([44,34,42],float); lum=c.mean(2)[...,None]
col=c*kc+np.minimum(c,encre)*(1-kc); al=doux(tout)*255
r=lambda m:cv2.resize(m.astype(np.float32),(W,Y+6),interpolation=cv2.INTER_AREA)
a[:Y,:,:3]=np.clip(r(col),0,255)[:Y]; a[:Y,:,3]=np.clip(r(al),0,255)[:Y]
s=a[Y:Y+14]; k=s[...,:3].astype(int); s[...,3][(k.max(2)-k.min(2)<26)&(k.mean(2)>50)&((np.arange(W)<93)|(np.arange(W)>143))]=0  # restes gris sous le corail
m=cv2.connectedComponentsWithStats((a[...,3]>60).astype(np.uint8),connectivity=8); a[...,3][(m[1]!=1+np.argmax(m[2][1:,4]))]=0
ecrire(a,sys.argv[2],quality=92,method=6)
