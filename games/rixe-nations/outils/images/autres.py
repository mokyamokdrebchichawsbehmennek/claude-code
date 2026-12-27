from finir import *
T={'reptile':('reptiles',[(938,250),(503,287),(148,288),(304,289),(892,292),(694,295),(167,212)]),
 'marin':('marins',[(848,241),(111,267),(509,280),(900,285),(709,290),(322,290),(54,198),(952,198),(146,181),(295,163)]),
 'robot':('robots',[(946,253),(840,260),(123,274),(887,276),(326,286),(499,284)])}
N=['citoyen','citoyenne','commercant','enfant','ancien']; L=[]
for p,(f,t) in T.items():
    M=morceaux(detoure(D+'out/'+f+'.png',t)); assert len(M)==5,(p,len(M))
    for n,(_,q) in zip(N,M):
        q=pret(q); L.append(q); ecrire(q,D+f'out/{n}-{p}.webp',quality=90,method=6)
    planche(L[-5:],D+f'w-{p}.png')
M=morceaux(detoure(D+'out/animaux.png',[(122,285),(613,295)])); print(len(M)); A=[]
for n,(_,q) in zip(['cerf','mouton','poule'],M):
    q=pret(q[:,::-1].copy(),160); A.append(q); ecrire(q,D+f'out/{n}.webp',quality=90,method=6)
planche(A,D+'w-animaux.png')
W=[Image.open(D+f'w-{k}.png') for k in('reptile','marin','robot','animaux')]; o=Image.new('RGB',(max(w.width for w in W),sum(w.height for w in W)),(96,124,70)); y=0
for w in W: o.paste(w,(0,y)); y+=w.height
o.save(D+'w.png')
_,q=max(morceaux(detoure(D+'out/sanglier.png')),key=lambda m:m[1].size); ecrire(pret(q,160),D+'out/sanglier.webp',quality=90,method=6)
