"""Deuxième série de bâtiments : détourage et branchement dans unites.json. Usage : batiments2.py [planche…].
Les trous sont notés à la main : les rayures blanches du comptoir et les toits clairs n'en sont pas."""
from coupe import *
import json, re
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
T={'bat-a':(['mil-mine','mil-comptoir','mil-refuge','roy-refuge'],[(153,75),(202,93),(107,99),(88,153),(85,179),(594,161),(460,164)],704),
   'bat-b':(['rep-pompe','rep-refuge','syn-refuge','pas-refuge'],[(69,515),(293,526)],704),
   'bat-c':(['roy-portail',None],[],384),
   'bat-d':(['mil-qg','mil-caserne','rep-autel','rep-fosse'],[(380,169)],704),
   'bat-e':(['mil-atelier','rep-nid','aby-refuge','mil-tour'],[(588,94),(391,193),(461,445),(449,448),(585,447),(595,457),(498,517),(574,514),(533,530),(554,527),(501,541),(545,545)],704),
   'carriere':([None,'rep-carriere'],[(562,110),(590,120),(479,136),(476,159)],384)}
s=open(R+'/unites.json').read()
for f in sys.argv[1:] or T:
    noms,trous,haut=T[f]; M=morceaux(detoure(D+'out/'+f+'.png',trous),6000); assert len(M)==len(noms),(f,len(M)); L=[]
    M.sort(key=lambda m:(haut>400 and m[0][1]+m[1].shape[0]//2>haut//2,m[0][0]))
    for k,(_,q) in zip(noms,M):
        if not k: continue
        q=taille(rogner(q),h=min(300,rogner(q).shape[0])); L.append(q); ecrire(q,R+f'/img/bibliotheque/retouches/{k}.webp',quality=88,method=6)
        s,n=re.subn(r'("%s":\s*\{[^{}]*?"img":\s*")[^"]+'%k,r'\g<1>img/bibliotheque/retouches/%s.webp'%k,s,count=1); assert n==1,k; print(k,q.shape)
    planche(L,D+'x-'+f+'.png',fond=(200,0,200),h=290)
json.loads(s); open(R+'/unites.json','w').write(s)
