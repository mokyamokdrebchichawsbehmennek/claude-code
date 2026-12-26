# Contrôle : sur chaque temps fort, la mélodie est-elle dans l'accord ? Et des frottements d'un demi-ton entre voix tenues ?
import pieces,compo,numpy as np
SUS=('_s','oca','hca','org','vsu','asu','csu')
for f in pieces.ALL:
    P=f(); bad=0;n=0; clash=[]; H=[e for e in P.ev if e[2]>=1.8 and (e[0].endswith('_s') or e[0] in SUS)]
    out=[(e[0],e[1],e[3]) for e in P.ev if e[3]%12 not in P.scale]
    H.sort(key=lambda e:e[1])
    for i,a in enumerate(H):
        for b in H[i+1:]:
            if b[1]>=a[1]+a[2]-1: break
            d=abs(a[3]-b[3])
            if min(a[1]+a[2],b[1]+b[2])-max(a[1],b[1])>1.4 and d in(1,13): clash.append((int(max(a[1],b[1])//P.bar)+1,a[0],a[3],b[0],b[3]))
    rng=[(k,min(e[3] for e in P.ev if e[0]==k),max(e[3] for e in P.ev if e[0]==k)) for k in sorted({e[0] for e in P.ev})]
    far=[(k,a,b,round(compo.B[k][0][0]),round(compo.B[k][-1][0])) for k,a,b in rng if a<compo.B[k][0][0]-4 or b>compo.B[k][-1][0]+4]
    print(P.name,'hors gamme',len(out),sorted({x[2]%12 for x in out}),'| frottements',len(clash),clash[:6],'| hors tessiture',far)
