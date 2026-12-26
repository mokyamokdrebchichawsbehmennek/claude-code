import re,subprocess,sys,os,wave,numpy as np,pickle
from concurrent.futures import ProcessPoolExecutor
SR=44100
# nom: (dépôt, dossier, motif, type) ; type: s=tenu, p=pincé/frappé (hauteur), d=percussion
I={
'rec_s':('VCSL','Baroque Alto Recorder/SusVib','','s'),'rec_t':('VCSL','Baroque Alto Recorder/Staccato','','s'),
'sop_s':('VCSL','Baroque Soprano Recorder/Sustain','','s'),'sop_t':('VCSL','Baroque Soprano Recorder/Staccato','','s'),
'oca':('VCSL','Ocarina, Typical/Sustains/SusVib','','s'),'hca':('VCSL','Harmonica-Hohner-Super64/Sustains/Normal','','s'),
'harp':('VCSL','Folk Harp','_v3_|_v2_','p'),'strum':('VCSL','Strumstick/Finger','vl2_rr1','p'),'dan':('VCSL','Dan Tranh/Normal','_f_1|_mf_1','p'),
'kal':('VCSL','Kalimba, Tanzania','','p'),'mar':('VCSL','Marimba','_med_','p'),'bal':('VCSL','Balafon/Traditional Mallet','vl2','p'),'glo':('VCSL','Idiophones/Glockenspiel','medium','p'),
'chi':('VCSL','Hand Chimes','','p'),'tub':('VCSL','Tubular Bells 1','_f+_','p'),'org':('VCSL','Pipe Organ/Loud/','','s'),
'fl_s':('VSCO-2-CE','Flute/susvib','_1\\.','s'),'fl_t':('VSCO-2-CE','Flute/stac','v2_rr1','s'),'cl_s':('VSCO-2-CE','Clarinet/susLong','v2_rr1','s'),'cl_t':('VSCO-2-CE','Clarinet/stac','v2_rr1','s'),
'bn_s':('VSCO-2-CE','Bassoon/vib','v2|v1','s'),'bn_t':('VSCO-2-CE','Bassoon/stac','v2_rr1','s'),'ob_s':('VSCO-2-CE','Oboe/Vib','v1','s'),'ob_t':('VSCO-2-CE','Oboe/Stacc','rr1','s'),
'vpz':('VSCO-2-CE','Violin Section/Pizz','v2_rr1','p'),'vsp':('VSCO-2-CE','Violin Section/Spic','v2_rr1','p'),'vsu':('VSCO-2-CE','Violin Section/susVib','v1|v2','s'),
'apz':('VSCO-2-CE','Viola Section/pizz','v2_rr1','p'),'asp':('VSCO-2-CE','Viola Section/spic','v2_rr1','p'),'asu':('VSCO-2-CE','Viola Section/susvib','v1|v2','s'),
'cpz':('VSCO-2-CE','Cello Section/pizzT','v2_RR1','p'),'csp':('VSCO-2-CE','Cello Section/spic','v2_RR1','p'),'csu':('VSCO-2-CE','Cello Section/susvib','v1','s'),'ctr':('VSCO-2-CE','Cello Section/trem','','s'),
'bpz':('VSCO-2-CE','Solo Contrabass/Pizz','v1_rr1','p'),'fid_s':('VSCO-2-CE','Solo Violin/Arco Vib','_f\\.','s'),'fid_t':('VSCO-2-CE','Solo Violin/spic','v2_rr1','p'),
'hn_s':('VSCO-2-CE','F Horn/sus','v2|v1','s'),'hn_t':('VSCO-2-CE','F Horn/stac','v2_rr1','s'),'tb_s':('VSCO-2-CE','Tenor Trombone/sus','v2','s'),'tu_t':('VSCO-2-CE','Tuba/stac','v2_rr1','s'),'tp_t':('VSCO-2-CE','Trumpet/stac','v2_rr1','s'),'tp_s':('VSCO-2-CE','Trumpet/sus/','','s'),
}
PD={'bong':('VCSL','Bongos','v2_rr1'),'dar':('VCSL','Darbuka','vl2_rr1'),'fr':('VCSL','Frame Drum','Hit_v[23]_rr1|HitMuted_v3_rr1'),'caj':('VCSL','Cajon','_f_rr1'),'tam':('VCSL','Tambourine 1','Hit|Shake'),'shk':('VCSL','Shaker, Small','ShakerHighFaster'),
'wb':('VCSL','Woodblock','_f_|_mp|vl2'),'clap':('VCSL','Claps','Clap_rr'),'anv':('VCSL','Anvil','v2_rr1'),'brk':('VCSL','Brake Drum','Hammer_v2|YarnM_v2'),'rat':('VCSL','Ratchet','Crank|Fast'),'gui':('VCSL','Idiophones/Guiro/','Hit|Med|Fast'),
'slit':('VCSL','Slit Drum','v2'),'tmp':('VCSL','Timpani 1/Hit','v3_rr'),'tmr':('VCSL','Timpani 1/Roll',''),'tom':('VCSL','Tom 1/Mallet','Hit.*v3_rr1'),'tom2':('VCSL','Tom 2/Mallet','Hit.*v3_rr1'),'bd':('VCSL','Bass Drum 1','v3_rr1|v5_rr1'),
'cym':('VCSL','Suspended Cymbal 1','cresc|hit'),'tri':('VCSL','Triangles','triangle1_hit_mp|triangle1_hit_mf'),'sn':('VCSL','Rope Tension/Low','sn_Main_vl[23]_rr1'),'slg':('VCSL','Sleigh Bells','Hit|shake'),'fc':('VCSL','Finger Cymbals','')}
names={r:[l.rstrip('\n') for l in open(r+'.txt')] for r in('VCSL','VSCO-2-CE')}
def files(r,d,m): 
    k=d if d.endswith('/') else d+'/'
    return [n for n in names[r] if k in n and n.lower().endswith('.wav') and '/' not in n.split(k,1)[1] and (not m or re.search(m,n.split('/')[-1]))]
def read(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).copy()
NN={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def midi(n):
    m=re.findall(r'(?<![A-Za-z])([A-Ga-g])(#|b)?(-?\d)(?!\d)',re.sub(r'\.wav$','',n.split('/')[-1]).replace('_',' '))
    if not m: return None
    a,s,o=m[-1] if len(m)==1 else m[0]; return NN[a.lower()]+(1 if s=='#' else -1 if s=='b' else 0)+12*(int(o)+1)
def f0(x):
    e=np.abs(x); on=np.argmax(e>0.2*e.max()); w=x[on+int(.04*SR):on+int(.36*SR)]
    if len(w)<3000: w=x[on:on+int(.3*SR)]
    w=w-w.mean(); n=len(w); F=np.fft.rfft(w*np.hanning(n),4*n); ac=np.fft.irfft(np.abs(F)**2)[:n]/np.maximum(1,(n-np.arange(n)))*n; ac/=ac[0]+1e-12
    lo,hi=int(SR/2600),min(n//2,int(SR/38)); s=ac[lo:hi]
    pk=[i for i in range(1,len(s)-1) if s[i]>s[i-1] and s[i]>=s[i+1] and s[i]>0.5]
    if not pk: return None,0
    mx=max(s[i] for i in pk); i=next(i for i in pk if s[i]>0.9*mx); a,b,c=s[i-1],s[i],s[i+1]; q=i+lo+0.5*(a-c)/(a-2*b+c)
    return SR/q,float(b)
def trim(x,t):
    pk=np.abs(x).max()+1e-9; e=np.abs(x); on=int(np.argmax(e>(0.03 if t=='s' else 0.08)*pk)); on=max(0,on-int(.004*SR)); x=x[on:].copy()
    k=min(len(x),int(.003*SR)); x[:k]*=np.linspace(0,1,k); return x
def job(a):
    k,t,r,n=a; x=read(r+'/'+n)
    if len(x)<400: return None
    x=trim(x,t); x=x[:int((9 if t=='s' else 5)*SR)]
    g=f0(x) if t!='d' else (None,0); return k,t,n,midi(n),g,x
if __name__=='__main__':
    want={'VCSL':[], 'VSCO-2-CE':[]}; J=[]
    for k,(r,d,m,t) in I.items():
        fs=files(r,d,m); want[r]+=fs; J+=[(k,t,r,n) for n in fs]
        if not fs: print('VIDE',k)
    for k,(r,d,m) in PD.items():
        fs=files(r,d,m); want[r]+=fs; J+=[(k,'d',r,n) for n in fs]
        if not fs: print('VIDE',k)
    print({r:len(w) for r,w in want.items()})
    ps=[]
    for r,w in want.items():
        miss=[n for n in w if not os.path.exists(r+'/'+n)]
        if miss: ps.append(subprocess.Popen(['git','-C',r,'checkout','HEAD','--pathspec-from-file=-'],stdin=subprocess.PIPE,text=True)); ps[-1].stdin.write('\n'.join(':(literal)'+n for n in miss)); ps[-1].stdin.close()
    for p in ps: p.wait()
    B={}
    with ProcessPoolExecutor(4) as e:
        for r in e.map(job,J,chunksize=4):
            if r: B.setdefault(r[0],[]).append(r[1:])
    out={}
    for k,L in B.items():
        if L[0][0]=='d': out[k]=[(n.split('/')[-1],x/ (np.abs(x).max()+1e-9)) for _,n,_,_,x in L]; continue
        df=[69+12*np.log2(g[0]/440)-m for _,n,m,g,x in L if g[0] and m is not None]
        o=12*round(np.median(df)/12) if df else 12
        S=[];bad=0
        for _,n,m,g,x in L:
            if m is None: bad+=1; continue
            exp=m+o; det=69+12*np.log2(g[0]/440) if g[0] else None
            c=0.
            if det is not None:
                q=(det-exp); q-=12*round(q/12)
                if abs(q)<0.7: c=q
                else: bad+=1; continue
            S.append((exp+c,x))
        S.sort(key=lambda a:a[0]); out[k]=S
        print(f'{k:6} oct{o:+d} n{len(S)} rejets{bad} {S[0][0]:.0f}-{S[-1][0]:.0f} écart moyen {np.mean([abs(p-round(p))*100 for p,_ in S]):.0f}c durée {np.median([len(x) for _,x in S])/SR:.1f}s',flush=True)
    pickle.dump(out,open('bank.pkl','wb'),protocol=4)
