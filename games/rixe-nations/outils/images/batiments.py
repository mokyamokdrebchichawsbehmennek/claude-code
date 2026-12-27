"""Bâtiments : détourage des planches et branchement dans unites.json (image et hauteur seulement)."""
from coupe import *
import json, re
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
T={'bat-militaires':['mil-ferme','mil-pompe','mil-carriere','mil-scierie'],'bat-reptiliens':['rep-scierie','rep-carriere','rep-mine','rep-habitat']}
s=open(R+'/unites.json').read(); d=json.loads(s); L=[]
for f,noms in T.items():
    p=D+'out/'+f+'.png'; a=lire(p)
    if f=='bat-reptiliens':  # petite bête en trop devant la tente
        m=np.zeros(a.shape[:2],np.float32); cv2.ellipse(m,(165,260),(27,32),0,0,360,1,-1); m=cv2.GaussianBlur(m,(0,0),3)[...,None]
        sol=np.median(a[285:300,150:200,:3].reshape(-1,3),0); grain=cv2.GaussianBlur(np.random.default_rng(1).normal(0,16,a.shape[:2]).astype(np.float32),(0,0),1.6)[...,None]*1.6
        a[...,:3]=np.clip(a[...,:3]*(1-m)+(sol+grain)*m,0,255); p=D+'tmp.png'; ecrire(a,p)
    grands=[(x,y) for x,y,n,l in blancs(p,25) if l>251]; M=morceaux(detoure(p,grands),6000); assert len(M)==4,(f,len(M)); print(f,grands)
    M.sort(key=lambda m:(m[0][1]+m[1].shape[0]//2>352,m[0][0]))
    for k,(_,q) in zip(noms,M):
        q=taille(rogner(q),h=min(300,rogner(q).shape[0])); L.append(q); ecrire(q,R+f'/img/bibliotheque/retouches/{k}.webp',quality=88,method=6)
        b=d['BATIMENTS'][k]; v=os.path.join(os.environ['IMG'],b['img'][4:]); print(k,b['img'],'h',b['h'],'r',b['r'],'largeur neuve à h égal',round(b['h']*q.shape[1]/q.shape[0]))
        s,n=re.subn(r'("%s":\s*\{[^{}]*?"img":\s*")[^"]+'%k,r'\g<1>img/bibliotheque/retouches/%s.webp'%k,s,count=1); assert n==1,k
json.loads(s); open(R+'/unites.json','w').write(s); planche(L[:4],D+'x1.png',h=290); planche(L[4:],D+'x2.png',h=290)
