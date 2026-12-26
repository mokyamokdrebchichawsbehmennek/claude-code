# Compositions originales pour Rixe Nations. Unité : la croche. Chaque mesure est vérifiée ; chaque accord est nommé.
import numpy as np,pickle,re,subprocess,sys,os
from concurrent.futures import ProcessPoolExecutor
SR=44100; B=pickle.load(open('bank.pkl','rb')); NN={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def pit(s):
    m=re.fullmatch(r'([a-g])(#|b)?(-?\d)',s); return NN[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)+12*(int(m[3])+1)
def chord(c):
    m=re.fullmatch(r'([A-G])(#|b)?(m7|maj7|m|7|dim|sus)?',c); r=NN[m[1].lower()]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)
    return r%12,{None:[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'m7':[0,3,7,10],'maj7':[0,4,7,11],'dim':[0,3,6],'sus':[0,5,7]}[m[3]]
def mel(txt,bar):
    out=[];t=0
    for i,b in enumerate(txt.split('|')):
        s=0
        for w in b.split():
            n,d=w.split(':'); d=float(d); 
            if n!='r': out.append((t+s,d,pit(n)))
            s+=d
        assert abs(s-bar)<1e-6,('mesure',i+1,s,b); t+=bar
    return out
def prog(txt,bar):  # "G | C | Am D" -> [(début, durée, accord)]
    o=[];t=0
    for b in txt.split('|'):
        cs=b.split(); 
        for i,c in enumerate(cs): o.append((t+i*bar/len(cs),bar/len(cs),c))
        t+=bar
    return o
def near(pc,lo): return lo+((pc-lo)%12)
def voicing(c,lo):
    r,iv=chord(c); return sorted(near((r+i)%12,lo) for i in iv[:4])
rng=np.random.default_rng(7)
class Piece:
    def __init__(s,name,eighth,bar,scale,swing=0): s.name,s.e,s.bar,s.scale,s.sw=name,60/eighth,bar,scale,swing; s.ev=[]; s.pc=[]; s.end=0
    def note(s,ins,t,d,p,v=.8,**k): s.ev.append((ins,t,d,p,v,k)); s.end=max(s.end,t+d)
    def hit(s,ins,t,v=.8,pick=0,**k): s.pc.append((ins,t,v,pick,k)); s.end=max(s.end,t+1)
    # mélodie : staccato pour les notes brèves, son tenu pour les longues, appoggiatures de flûte
    def tune(s,at,txt,sus,stac=None,oct=0,v=.8,grace=.0,leg=.98,harm=None):
        L=mel(txt,s.bar)
        for t,d,p in L:
            acc=1.0 if t%s.bar==0 else .92 if (t%s.bar)==s.bar/2 else .82
            q=p+12*oct
            if grace and d>=2 and rng.random()<grace:
                up=next(k for k in (1,2,3) if (q+k)%12 in s.scale); s.note(stac or sus,at+t-.0,.16,q+up,v*acc*.7); t2,d2=t+.17,d-.17
            else: t2,d2=t,d
            s.note(stac if stac and d<=1 else sus,at+t2,d2*(leg if d>1 else .85),q,v*acc)
            if harm: # tierce ou sixte diatonique dessous
                k=q-3
                while k%12 not in s.scale: k-=1
                s.note(stac if stac and d<=1 else sus,at+t2,d2*(leg if d>1 else .85),k,v*acc*harm)
        return len(txt.split('|'))*s.bar
    def bass(s,at,pr,ins,pat,lo=36,v=.8):  # pat : [(position, 'r'|'5'|'3'|'o', durée)]
        for t,d,c in prog(pr,s.bar):
            r,iv=chord(c); R=near(r,lo)
            for x,w,l in pat:
                if x<d: s.note(ins,at+t+x,l,{'r':R,'5':R+7 if R+7<lo+14 else R-5,'3':R+iv[1],'o':R+12}[w],v*(1 if x==0 else .82))
    def chords(s,at,pr,ins,pos,lo=60,v=.5,l=.8,roll=0):
        for t,d,c in prog(pr,s.bar):
            for x in pos:
                if x<d:
                    for i,p in enumerate(voicing(c,lo)): s.note(ins,at+t+x+i*roll,l,p,v*(.95 if x%2 else 1))
    def arp(s,at,pr,ins,seq,lo=60,v=.5,step=1,l=2):
        for t,d,c in prog(pr,s.bar):
            V=voicing(c,lo)[:3]; V=V+[x+12 for x in V]
            for i in range(int(d/step)):
                k=seq[i%len(seq)]
                if k is not None: s.note(ins,at+t+i*step,l,V[k],v*(1 if i==0 else .85))
    def pad(s,at,pr,ins,lo=55,v=.4,n=3):
        for t,d,c in prog(pr,s.bar):
            for p in voicing(c,lo)[:n]: s.note(ins,at+t,d*1.02,p,v)
    def drum(s,at,bars,grid):  # grid : {instrument:(motif, échantillon, volume)} ; un caractère par croche (ou double-croche si longueur double)
        for ins,(g,pk,v) in grid.items():
            st=s.bar/len(g.replace(' ',''))
            for b in range(bars):
                for i,ch in enumerate(g.replace(' ','')):
                    if ch!='.': s.hit(ins,at+b*s.bar+i*st,v*{'x':1,'o':.65,'-':.4}[ch],pk)
# ---- rendu ----
G={} # gain par instrument : même niveau perçu à volume 1
def kw(x):
    n=min(len(x),int(.5*SR)); X=np.abs(np.fft.rfft(x[:n]))**2; f=np.fft.rfftfreq(n,1/SR); w=(f**2/(f**2+90**2))*(1+1.2*(f**2/(f**2+1700**2))); return np.sqrt((X*w).sum()/n/n*2)+1e-9
cache={}
def samp(ins,p):
    L=B[ins]; i=min(range(len(L)),key=lambda j:abs(L[j][0]-p)+(0.3 if L[j][0]>p else 0)); q,x=L[i]; k=(ins,p)
    if k in cache: return cache[k]
    r=2**((p-q)/12); n=int(len(x)/r)
    # suréchantillonnage ×2 puis lecture à la bonne vitesse
    N=len(x); X=np.fft.rfft(x); up=np.fft.irfft(np.concatenate([X,np.zeros(N+1-len(X))]),2*N)*2; pos=np.arange(n)*r*2; pos=pos[pos<2*N-2]; y=np.interp(pos,np.arange(2*N),up).astype(np.float32)
    y=y/kw(y)*.05; pk=np.abs(y).max(); y=y*min(1,.9/pk); cache[k]=y; return y
MIX={} # instrument : (gain dB, panoramique -1..1, réverbération)
def M(k,g,p,r): MIX[k]=(g,p,r)
for a in [('rec_s',1.5,.12,.3),('rec_t',0,.12,.3),('sop_s',-3,.2,.35),('sop_t',-3,.2,.35),('oca',0,.05,.45),('hca',-1.5,-.15,.25),('harp',-3,-.35,.35),('strum',-4,.35,.22),('dan',-3,.3,.3),('uke',-5,.38,.18),
 ('kal',-1,-.3,.3),('mar',-2,.3,.25),('bal',-5,-.35,.25),('glo',-9,.35,.45),('chi',-9,-.2,.5),('tub',-7,-.3,.5),('org',-9,0,.45),('fl_s',1.5,.1,.35),('fl_t',0,.1,.3),('cl_s',.5,-.2,.3),('cl_t',-1,-.2,.25),
 ('bn_s',-2,.25,.25),('bn_t',-1,.25,.22),('ob_s',-2,-.1,.3),('ob_t',-2,-.1,.3),('vpz',-3,-.3,.3),('vsp',-4,-.35,.3),('vsu',-7,-.35,.4),('apz',-4,.15,.3),('asp',-5,.15,.3),('asu',-9,.2,.4),('cpz',-4.5,.3,.25),('csp',-4,.3,.28),('csu',-7,.3,.4),('ctr',-6,.25,.4),
 ('bpz',-6.5,.05,.12),('fid_s',-3,-.12,.3),('fid_t',-3,-.12,.3),('hn_s',-4,-.25,.45),('hn_t',-4,-.25,.4),('tb_s',-3,.25,.4),('tu_t',-3,.1,.25),('tp_t',-6,.2,.4),('tp_s',-6,.2,.4),
 ('bong',-9,-.25,.2),('dar',-9.5,.05,.2),('fr',-3,0,.25),('caj',-6,0,.15),('tam',-14,.4,.25),('shk',-12,-.4,.12),('wb',-14,.35,.25),('clap',-10,-.15,.3),('anv',-19,.4,.35),('brk',-15,-.4,.3),('rat',-19,-.45,.25),('gui',-11,.45,.25),('slit',-9,-.3,.25),
 ('tmp',-3,0,.35),('tmr',-6,0,.4),('tom',-6,-.2,.3),('tom2',-6,.2,.3),('bd',-4,0,.3),('cym',-15,.2,.4),('tri',-19,.45,.4),('sn',-11,-.05,.25),('slg',-19,.4,.3),('fc',-17,.3,.4)]: M(*a)
import glob
from ins import read,trim,f0
def uke():
    d='SimonePiervergili-Ukulele/samples'; L=[]
    for f in sorted(glob.glob(d+'/**/*.*',recursive=True)):
        if f.lower().endswith(('.wav','.flac','.ogg')):
            x=trim(read(f),'p'); g=f0(x)
            if g[0]: L.append((69+12*np.log2(g[0]/440),x[:3*SR]))
    L.sort(key=lambda a:a[0]); return L
if 'uke' not in B: B['uke']=uke()
def ir():
    n=int(1.7*SR); t=np.arange(n)/SR; o=[]
    for c in (0,1):
        r=np.random.default_rng(5+c).standard_normal(n)*np.exp(-t*4.4); X=np.fft.rfft(r); f=np.fft.rfftfreq(n,1/SR); r=np.fft.irfft(X/(1+(f/3800)**2)*(f**2/(f**2+220**2)),n)
        r=np.concatenate([np.zeros(int(.02*SR)),r])
        for d,g in ((.011,.5),(.017,.36),(.029,.28)): r[int((d+c*.0023)*SR)]+=g*8
        o.append(r/np.sqrt((r**2).sum()))
    return o
IR=ir()
def render(P,tail=1.8):
    n=int((P.end*P.e+tail+.5)*SR); dry=np.zeros((2,n+SR*12),np.float32); wet=np.zeros((2,n+SR*12),np.float32); lev={}
    def tm(t): 
        f=t%2
        return (t+(P.sw*(f if f<=1 else 2-f) if P.sw else 0))*P.e
    r=np.random.default_rng(11)
    for ins,t,d,p,v,k in P.ev:
        y=samp(ins,p); L=int(d*P.e*SR); sus=ins.endswith('_s') or ins in('oca','hca','org','vsu','asu','csu','ctr')
        rel=int((.09 if sus else .35)*SR); L=max(L,int(.05*SR)); y=y[:L+rel].copy()
        if len(y)>L: y[L:]*=np.linspace(1,0,len(y)-L)**2
        else: y[-min(400,len(y)):]*=np.linspace(1,0,min(400,len(y)))
        if sus and ins in('vsu','asu','csu','ctr','hn_s','org'): a=min(len(y),int(.05*SR)); y[:a]*=np.linspace(0,1,a)
        g,pan,rv=MIX[ins]; vv=v**1.35*(1+r.normal(0,.05)); A=10**(g/20)*vv; s0=max(0,int((tm(t)+.06+r.normal(0,.005))*SR))
        for q,(m,dt) in enumerate(((1,0),(1,.012)) if ins=='hca' else ((1,0),)):
            if ins=='hca': # deux anches légèrement désaccordées : le « musette » de l'accordéon
                y2=np.interp(np.arange(len(y))*(1.0045 if q else .9955),np.arange(len(y)),y)*.7
            else: y2=y
            for c in(0,1):
                pg=np.cos((pan+(.25*(q*2-1) if ins=='hca' else 0)+1)*np.pi/4) if c==0 else np.sin((pan+(.25*(q*2-1) if ins=='hca' else 0)+1)*np.pi/4)
                dry[c,s0:s0+len(y2)]+=y2*A*pg; wet[c,s0:s0+len(y2)]+=y2*A*(.5+.4*pg)*rv
        lev[ins]=lev.get(ins,0)+float((y**2).sum())*A*A
    for ins,t,v,pk,k in P.pc:
        L=B[ins]; x=L[(pk if isinstance(pk,int) else 0)%len(L)][1]; g,pan,rv=MIX[ins]; A=10**(g/20)*v**1.3*(1+r.normal(0,.06))*.55; s0=max(0,int((tm(t)+.06+r.normal(0,.004))*SR)); x=x[:int(k.get('l',3)*SR)]
        for c in(0,1):
            pg=np.cos((pan+1)*np.pi/4) if c==0 else np.sin((pan+1)*np.pi/4); dry[c,s0:s0+len(x)]+=x*A*pg; wet[c,s0:s0+len(x)]+=x*A*.7*rv
        lev[ins]=lev.get(ins,0)+float((x**2).sum())*A*A
    N=1<<int(np.ceil(np.log2(n+len(IR[0])))); out=[]
    for c in(0,1): out.append(dry[c,:n]+np.fft.irfft(np.fft.rfft(wet[c,:n],N)*np.fft.rfft(IR[c],N),N)[:n]*1.0)
    y=np.array(out); 
    X=np.fft.rfft(y,axis=1); f=np.fft.rfftfreq(n,1/SR); X*=f**2/(f**2+38**2)*(1+.75*f**2/(f**2+2600**2)); y=np.fft.irfft(X,n,axis=1)
    y/=np.sqrt((y**2).mean())/.11; y=np.tanh(y*1.05)/1.05; y[:,-int(1.2*SR):]*=np.linspace(1,0,int(1.2*SR))
    return y,lev
