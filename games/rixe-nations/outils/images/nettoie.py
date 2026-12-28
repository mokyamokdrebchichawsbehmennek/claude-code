"""Restes de damier gris et blanc entre les jambes ou autour des armes : zones choisies à l'œil, figurine par figurine.
La taille des images ne change pas (le bout des armes reste en place). Usage : IMG=dossier/img nettoie.py"""
from coupe import *
import json
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); I=os.environ['IMG'].rstrip('/')
Z={'mil-soldat':[86],'mil-mitrailleur':[77,70],'mil-tireur':[53],'mil-radio':[35,82,85,95],'mil-forces':[53,15],'mil-genie':[16,14],'mil-demineur':[64],
 'mil-drone':[74,10,11,12,18,52],'mil-officier':[81,94],'rep-lancier':[151,67],'rep-saurien':[69,58,57],'rep-archer':[63,38],'rep-cameleon':[86,32,41],
 'rep-soigneur':[166,143,124,59],'rep-kobold':[28],'rep-pretresse':[19,28,29,41,64,59],'roy-piquier':[62,27,40],'roy-arbaletrier':[40,45,47],'roy-archer':[93],
 'roy-mage':[41,38],'aby-archer':[41],'mec-soldat':[56],'mec-gardien':[64],'mil-plongeur':[18,9],
 'mil-ravitailleur':[49,23],'roy-fantassin':[81,6],'roy-etendard':[38,59,72,20,41],'roy-mecanicien':[60,36,22],'roy-assassin':[25],'roy-commandant':[96,104],
 'mec-ingenieur':[90,82,94,96,102],'mec-cavalier':[77,83,85,86],'mec-matrice':[87,88,89,95,82],'syn-saumure':[12],'syn-crocodile':[48],'mil-amphibie':[28,10],
 'mil-general':[24,30,26],'mec-titan':[82],'civ-milice-humain':[38,8,14],'civ-police-marin':[54]}
# versions teintées d'une figurine déjà nettoyée : même découpe
COPIE={'civ-police-humain':'mil-soldat','civ-police-reptile':'rep-lancier','civ-milice-reptile':'rep-saurien','civ-police-robot':'mec-soldat','aby-nageur':'mil-plongeur'}
# contours tracés sur un agrandissement : (cadre en fractions de l'image, polygones en pixels d'un cadre agrandi à 316 de large)
P={'mec-soldat':((.2,.35,.8,.75),[[(165,85),(190,85),(228,165),(225,208),(110,212),(125,150)]]),
 'mec-ingenieur':((.2,.45,.95,.85),[[(75,50),(110,25),(118,30),(112,95),(70,98)],[(140,5),(205,35),(215,60),(190,85),(200,108),(150,108),(152,60)]]),
 'aby-nageur':((.2,.4,.8,.85),[[(125,70),(140,75),(172,110),(172,180),(85,190),(95,140)]]),'civ-police-marin':((.2,.4,.8,.85),[[(120,60),(150,60),(215,150),(200,210),(110,210)]])}
def contour(a,k):
    b,L=P[k]; h,w=a.shape[:2]; x0,y0,x1,y1=int(b[0]*w),int(b[1]*h),int(b[2]*w),int(b[3]*h); f=min(316/(x1-x0),316/(y1-y0)); m=np.zeros((h,w),np.uint8)
    for q in L: cv2.fillPoly(m,[np.array([(x0+x/f,y0+y/f) for x,y in q],np.int32)],1)
    c=a[...,:3].astype(int); lum=c.mean(2); t=(m>0)&((c.max(2)-c.min(2))<20)&(lum>80); a=a.copy(); a[...,3][t]=0
    n,l,st,_=cv2.connectedComponentsWithStats(((a[...,3]>0)&(m>0)).astype(np.uint8),connectivity=8)  # poussières isolées dans le contour
    for i in range(1,n):
        z=l==i
        if st[i][4]<25 and not (cv2.dilate(z.astype(np.uint8),np.ones((3,3),np.uint8))>0)[(a[...,3]>0)&(m==0)].any(): a[...,3][z]=0
    return a
def zones(a):
    c=a[...,:3].astype(int); m=((c.max(2)-c.min(2))<18)&(c.mean(2)>128)&(a[...,3]>100)
    return cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=4)[1]
def efface(a,ids):
    c=a[...,:3].astype(int); lum=c.mean(2); gris=((c.max(2)-c.min(2))<24)&(lum>104); f=np.isin(zones(a),ids)
    for _ in range(3): f=(cv2.dilate(f.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(gris|f)  # la seconde teinte du damier et le bord
    b=(cv2.dilate(f.astype(np.uint8),np.ones((3,3),np.uint8))>0)&~f; a=a.copy(); a[...,3][f]=0
    a[...,3][b]=np.minimum(a[...,3][b],np.clip((175-lum[b])/90*255,70,255)).astype(np.uint8); a[...,:3][b]=np.minimum(a[...,:3][b],96); return a
if __name__=='__main__':
    s=open(R+'/unites.json').read(); h=open(R+'/index.html').read(); d=json.loads(s)['UNITES']; F={}; vieux=[]
    for k,ids in Z.items(): F[k]=efface(lire(I+'/'+d[k]['img'][4:]),ids)
    for k in P:
        if k!='aby-nageur': F[k]=contour(F[k],k)
    q=F['rep-pretresse']; y,x=np.mgrid[:q.shape[0],:q.shape[1]]  # sa boule : on ne garde que le disque
    f=min(376/q.shape[1],480/q.shape[0]); cx,cy=(660-380)/f,(634-516)/f; r=np.hypot(x-cx,y-cy); halo=(y<(674-516)/f)&(x>(618-380)/f)
    q[...,3]=np.where(halo,np.minimum(q[...,3],np.clip((27/f+.8-r)*160,0,255)),q[...,3]).astype(np.uint8)
    for k,b in COPIE.items():
        a=F.get(k); a=lire(I+'/'+d[k]['img'][4:]) if a is None else a; o=lire(I+'/'+d[b]['img'][4:])[...,3].astype(float)
        t=cv2.resize(np.clip(o-F[b][...,3],0,255).astype(np.uint8),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR)  # ce qui a été retiré du modèle
        a[...,3]=np.clip(a[...,3].astype(float)-t*1.15,0,255); F[k]=a
    F['aby-nageur']=contour(F['aby-nageur'],'aby-nageur')
    for k,a in F.items():
        v=d[k]['img']; n=f'img/bibliotheque/retouches/{k}.webp'; ecrire(a,R+'/'+n,quality=92,method=6); vieux.append(v)
        s=s.replace(v,n); h=h.replace(v,n)
    json.loads(s); open(R+'/unites.json','w').write(s); open(R+'/index.html','w').write(h); print(len(F),'figurines nettoyées'); print(' '.join(v for v in vieux if v not in s and v not in h))
