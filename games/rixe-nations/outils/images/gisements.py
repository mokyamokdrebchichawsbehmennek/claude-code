"""Gisements de pierre, de métal et d'eau : détourage, teinte, branchement dans unites.json."""
from coupe import *
import json, re
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); M=morceaux(detoure(D+'out/gisements.png'),6000); assert len(M)==3; L=[]; os.makedirs(R+'/img/gisements',exist_ok=True)
s=open(R+'/unites.json').read()
for k,sat,lum,h,(_,q) in zip(('pierre','metal','eau'),(.5,.72,1),(.8,.95,1),(36,38,42),M):
    q=rogner(q); t=cv2.cvtColor(q[...,:3],cv2.COLOR_RGB2HSV).astype(float); t[...,1]*=sat; t[...,2]*=lum; q[...,:3]=cv2.cvtColor(np.clip(t,0,255).astype(np.uint8),cv2.COLOR_HSV2RGB); L.append(q)
    ecrire(q,R+f'/img/gisements/{k}.webp',quality=88,method=6); G=s.index('"GISEMENTS"'); a,b=s[:G],s[G:]
    b,n=re.subn(r'("%s": \{[^{}]*?"sprites": \[)[^\]]+(\][^{}]*?"hauteur": )\d+'%k,r'\g<1>"img/gisements/%s.webp"\g<2>%d'%(k,h),b,count=1); assert n==1,k; s=a+b
json.loads(s); open(R+'/unites.json','w').write(s); planche(L,D+'x-gis.png',h=160)
