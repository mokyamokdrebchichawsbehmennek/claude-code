from compo import *
OOM=[(0,'r',1.5),(2,'5',1.2),(4,'r',1.5),(6,'5',1.2)]; OOM2=[(0,'r',1.6),(4,'5',1.6)]
def S(*n): return set(n)
def conteur():  # accueil, 6/8, ré : le thème de l'Escale (la ré mi fa#)
    P=Piece('conteur',228,6,S(2,4,6,7,9,11,1)); 
    A='a4:1 d5:1 e5:1 f#5:2 d5:1|g5:2 f#5:1 e5:1 d5:2|a4:1 d5:1 e5:1 f#5:1 a5:2|e5:5 r:1|b4:1 d5:1 e5:1 f#5:2 d5:1|g5:2 a5:1 b5:2 g5:1|'
    A1=A+'e5:2 g5:1 e5:1 d5:1 c5:1|c#5:1 e5:1 a4:1 a4:3'; A2=A+'e5:2 f#5:1 g5:1 e5:1 c#5:1|d5:4 r:2'
    cA='D|G|D|A|Bm|G|C|A'; cA2='D|G|D|A|Bm|G|A|D'
    Bm='b5:3 a5:1 g5:1 d5:1|f#5:3 a5:3|g5:2 f#5:1 e5:1 b4:2|d5:5 r:1|b4:1 d5:1 g5:1 b5:2 a5:1|a5:2 f#5:1 d5:3|e5:1 f#5:1 g5:1 b5:1 g5:1 e5:1|c#5:2 e5:1 a5:3'; cB='G|D|Em|Bm|G|D|Em|A'
    b=6; t=0; arp=[0,1,2,3,2,1]; bs=[(0,'r',2.6),(3,'5',2.2)]
    P.arp(0,'D|G|D|A',"harp",arp,57,.6,1,3); t=4*b
    P.arp(t,cA,'harp',arp,57,.55,1,3); P.tune(t,A1,'rec_s','rec_t',0,.85,.35); P.bass(t+24,'Bm|G|C|A','bpz',bs,33,.6); t+=8*b
    P.arp(t,cA2,'harp',arp,57,.5,1,3); P.tune(t,A2,'rec_s','rec_t',0,.85,.35); P.tune(t,A2,'glo',None,0,.35); P.bass(t,cA2,'bpz',bs,33,.75); P.pad(t,cA2,'asu',52,.5); P.chords(t,cA2,'uke',[2,5],60,.5,.7,.05); P.drum(t,8,{'fr':('x..o..',3,.5),'shk':('-.x-.x',0,.6)}); t+=8*b
    P.tune(t,Bm,'hca',None,0,.8,.2,harm=.55); P.bass(t,cB,'bpz',bs,33,.85); P.chords(t,cB,'uke',[1,2,4,5],60,.5,.6,.04); P.arp(t,cB,'mar',[0,None,2,1,None,2],60,.45,1,1); P.drum(t,8,{'fr':('x..o.o',3,.6),'shk':('-.x-.x',0,.6),'tam':('...x..',0,.5)}); P.tune(t,'r:6|r:3 d5:1 e5:1 f#5:1|r:6|r:1 f#5:1 e5:1 d5:1 c#5:1 b4:1|r:6|r:3 f#5:1 g5:1 a5:1|r:6|r:3 e5:1 f#5:1 g5:1','cl_s','cl_t',0,.6); t+=8*b
    P.tune(t,A2,'fl_s','fl_t',0,.85,.4); P.tune(t,A2,'rec_s','rec_t',0,.5,0); P.tune(t,A2,'glo',None,0,.35); P.bass(t,cA2,'bpz',bs,33,.85); P.pad(t,cA2,'vsu',55,.6); P.pad(t,cA2,'csu',45,.45,2); P.chords(t,cA2,'uke',[1,2,4,5],60,.5,.6,.04); P.arp(t,cA2,'harp',arp,57,.45,1,3); P.drum(t,8,{'fr':('x..o.o',3,.65),'shk':('-.x-.x',0,.7),'tam':('...x..',0,.6)}); t+=8*b
    P.arp(t,'G|A|D|D','harp',arp,57,.5,1,3); P.tune(t,'b4:1 d5:1 g5:1 b5:3|a5:3 e5:3|d5:6|r:6','rec_s','rec_t',0,.7); P.bass(t,'G|A|D','bpz',bs,33,.6); return P
def sentier():  # prairie, sol majeur, 4/4 sautillant
    P=Piece('sentier',236,8,S(7,9,11,0,2,4,6),.12); b=8;t=0
    A='d5:1 g5:1 a5:1 b5:2 a5:1 g5:2|e5:1 g5:1 e5:1 c5:1 e5:2 r:2|d5:1 g5:1 a5:1 b5:1 d6:2 b5:2|a5:3 f#5:1 a5:2 r:2|b5:1 a5:1 g5:1 d5:1 g5:2 d5:2|e5:1 g5:1 c6:2 b5:1 a5:1 g5:2|a5:1 c6:1 b5:1 a5:1 f#5:1 a5:1 d5:2|g5:3 d5:1 g5:2 r:2'
    cA='G|C|G|D|G|C|Am D|G'
    Bt='e5:2 g5:1 b5:1 a5:1 g5:1 e5:2|f#5:2 d5:1 b4:1 d5:4|e5:1 g5:1 c6:2 b5:1 g5:1 e5:2|d5:2 b4:1 d5:1 g5:4|e5:1 f#5:1 g5:1 b5:1 e6:2 b5:2|c#6:2 a5:1 e5:1 c#6:1 b5:1 a5:2|d6:2 a5:1 f#5:1 d5:2 f#5:2|a5:1 a5:1 r:1 a5:1 a5:2 r:2'; cB='Em|Bm|C|G|Em|A|D|D'
    C='g2:1 r:1 g2:1 b2:1 d3:2 r:2|b2:1 a2:1 g2:1 d2:1 g2:2 r:2|c3:1 r:1 c3:1 e3:1 g3:2 r:2|d3:1 c3:1 b2:1 a2:1 d2:2 r:2'; cC='G|G|C|D'
    d1={'fr':('x...o...',3,.5),'shk':('-x-x-x-x',0,.6)}; d2={'fr':('x..xo...',3,.55),'shk':('-x-x-x-x',0,.7),'tam':('..x...x.',0,.5),'wb':('...x..x.',0,.4)}
    P.chords(0,'G|D','vpz',[0,2,3,4,6],59,.6); P.bass(0,'G|D','cpz',OOM2,40,.7); P.drum(0,2,d1); t=2*b
    P.tune(t,A,'fl_s','fl_t',0,.85,.35); P.bass(t,cA,'cpz',OOM2,40,.8); P.chords(t,cA,'vpz',[2,3,6],59,.6); P.drum(t,8,d1); t+=8*b
    P.tune(t,A,'fl_s','fl_t',0,.8,.35); P.tune(t,A,'cl_s','cl_t',-1,.6); P.arp(t,cA,'mar',[0,2,1,2,3,2,1,2],60,.5,1,1); P.bass(t,cA,'bpz',OOM,31,.8); P.chords(t,cA,'uke',[1,3,5,7],60,.5,.5,.04); P.drum(t,8,d2); t+=8*b
    P.tune(t,Bt,'cl_s','cl_t',0,.8,.2); P.tune(t,Bt,'ob_s','ob_t',0,.4); P.bass(t,cB,'cpz',OOM,40,.75); P.arp(t,cB,'harp',[0,1,2,3,4,3,2,1],55,.5,1,2); P.pad(t,cB,'asu',54,.5); P.drum(t,8,d1); t+=8*b
    P.tune(t,C,'bn_s','bn_t',0,.95); P.chords(t,cC,'vpz',[6,7],64,.7); P.tune(t,'r:6 d6:1 b5:1|r:6 g5:1 d5:1|r:6 e6:1 c6:1|r:6 a5:1 f#5:1','mar',None,0,.7); P.drum(t,4,{'wb':('x..x..x.',0,.6),'shk':('-x-x-x-x',0,.5),'gui':('....x...',1,.6)}); t+=4*b
    P.tune(t,A,'fl_s','fl_t',0,.85,.35); P.tune(t,A,'sop_s','sop_t',0,.4); P.tune(t,A,'glo',None,0,.3); P.tune(t,'b4:4 g4:4|c5:4 e4:4|b4:4 d5:4|f#4:4 a4:4|b4:4 g4:4|c5:4 e5:4|c5:4 a4:4|b4:6 r:2','vsu',None,0,.7); P.arp(t,cA,'mar',[0,2,1,2,3,2,1,2],60,.5,1,1); P.bass(t,cA,'bpz',OOM,31,.85); P.chords(t,cA,'uke',[1,3,5,7],60,.5,.5,.04); P.drum(t,8,d2); return P
def chaudron():  # auberge : valse musette, la mineur
    P=Piece('chaudron',312,6,S(9,11,0,2,4,5,8,7)); b=6;t=0
    A='a4:2 c5:2 e5:2|a5:4 g#5:1 a5:1|b5:2 g#5:2 e5:2|d5:5 r:1|g#4:2 b4:2 d5:2|f5:4 e5:1 d5:1|c5:2 e5:2 a4:2|a4:5 r:1|a4:2 c5:2 e5:2|a5:2 g5:2 e5:2|f5:2 a5:2 d6:2|d6:4 c6:1 b5:1|c6:2 a5:2 e5:2|b5:2 g#5:2 e5:2|a5:3 e5:1 c5:2|a4:4 r:2'
    cA='Am|Am|E7|E7|E7|E7|Am|Am|Am|A7|Dm|Dm|Am|E7|Am|Am'
    Bt='g5:2 e5:1 f5:1 g5:2|c6:4 g5:2|b5:2 g5:1 a5:1 b5:2|d6:4 r:2|d6:2 b5:2 g5:2|f5:2 g5:2 a5:1 b5:1|c6:2 g5:2 e5:2|g5:4 r:2|e5:2 g5:2 c6:2|bb5:2 g5:2 e5:2|a5:2 c6:2 f5:2|a5:4 g5:1 a5:1|g5:2 e5:2 c5:2|d5:2 f5:2 b4:2|c5:4 r:2|e5:2 g#5:2 b5:2'; cB='C|C|G|G|G7|G7|C|C|C|C7|F|F|C|G7|C|E7'
    bs=[(0,'r',1.8)]; dr={'caj':('x.....',0,.5),'tam':('..x.x.',0,.45)}; dr2={'caj':('x...o.',0,.6),'tam':('..x.x.',0,.6),'clap':('..x.x.',0,.35)}
    P.bass(0,'Am|E7|Am|E7','bpz',bs,33,.7); P.chords(0,'Am|E7|Am|E7','uke',[2,4],60,.55,1,.05); t=4*b
    P.tune(t,A,'hca',None,0,.85,.2); P.bass(t,cA,'bpz',bs,33,.8); P.chords(t,cA,'uke',[2,4],60,.55,1,.05); P.drum(t,16,dr); t+=16*b
    P.tune(t,Bt,'cl_s','cl_t',0,.85,.25); P.bass(t,cB,'bpz',bs,33,.85); P.chords(t,cB,'strum',[2,4],62,.5,1,.05); P.arp(t,cB,'mar',[0,1,2,3,2,1],60,.42,1,1); P.drum(t,16,dr); P.tune(t,'r:6|r:4 e5:1 g5:1|r:6|r:2 b5:1 a5:1 g5:1 f5:1|r:6|r:6|r:6|r:2 c5:1 d5:1 e5:1 f5:1|r:6|r:6|r:6|r:2 c6:1 a5:1 f5:1 c5:1|r:6|r:6|r:2 e5:1 g5:1 c6:2|r:6','fid_s','fid_t',0,.6); t+=16*b
    P.tune(t,A,'hca',None,0,.85,.2,harm=.5); P.tune(t,A,'fid_s','fid_t',0,.55,.3); P.bass(t,cA,'bpz',bs,33,.9); P.chords(t,cA,'uke',[2,4],60,.6,1,.05); P.pad(t,cA,'csu',45,.35,2); P.drum(t,16,dr2); t+=16*b
    P.tune(t,'a5:2 e5:2 c5:2|b4:2 g#4:2 b4:2|a4:6','hca',None,0,.7); P.bass(t,'Am|E7|Am','bpz',bs,33,.8); P.chords(t,'Am|E7|Am','uke',[2,4],60,.5,1,.05); return P
def lucioles():  # marais, ré dorien, lent
    P=Piece('lucioles',164,8,S(2,4,5,7,9,11,0)); b=8
    A='a4:3 c5:1 d5:4|b4:3 a4:1 g4:2 b4:2|a4:1 d5:1 e5:1 f5:3 e5:1 d5:1|e5:6 r:2|a4:3 c5:1 d5:3 e5:1|f5:2 e5:1 d5:1 b4:4|c5:2 a4:2 g4:2 e5:2|d5:6 r:2'; cA='Dm|G|Dm|Am|Dm|G|F C|Dm'
    Bt='e5:3 c5:1 a4:4|g5:2 e5:2 b4:4|a4:1 c5:1 f5:2 e5:1 c5:1 a4:2|g4:3 c5:1 e5:4|e5:1 a5:3 g5:1 e5:1 c5:2|d5:2 b4:2 g4:4|e5:2 g5:2 b5:2 a5:1 g5:1|a5:6 r:2'; cB='Am|Em|F|C|Am|G|Em|Am'
    k=[0,2,3,2,1,2,4,2]; bs=[(0,'r',3),(5,'5',2)]; fr={'slit':('x..o..o.',0,.5),'gui':('......x.',1,.5),'shk':('..x...x.',0,.4)}; t=0
    P.arp(0,'Dm|Dm','kal',k,62,.7,1,3); P.drum(0,2,fr); t=2*b
    P.arp(t,cA,'kal',k,62,.6,1,3); P.tune(t,A,'oca',None,0,.85,.3); P.bass(t,cA,'bpz',bs,33,.7); P.drum(t,8,fr); P.pad(t+4*b,'Dm|G|F C|Dm','asu',50,.45); t+=8*b
    P.arp(t,cB,'harp',[0,1,2,3,4,3,2,1],55,.55,1,3); P.tune(t,Bt,'cl_s',None,-0,.8,.2); P.bass(t,cB,'cpz',bs,38,.7); P.pad(t,cB,'csu',48,.45); P.arp(t,cB,'kal',[None,None,None,2,None,None,3,None],74,.45,1,2); P.drum(t,8,{'slit':('x..o....',0,.5),'shk':('..x...x.',0,.4)}); t+=8*b
    P.arp(t,cA,'kal',k,62,.6,1,3); P.tune(t,A,'oca',None,0,.85,.3); P.tune(t,'f4:8|d4:4 g4:4|f4:8|c5:4 a4:4|f4:8|g4:4 d5:4|a4:4 c5:4|a4:6 r:2','bn_s',None,0,.55); P.bass(t,cA,'bpz',bs,33,.75); P.pad(t,cA,'vsu',57,.4); P.drum(t,8,fr); t+=8*b
    P.arp(t,'Dm|Dm','kal',k,62,.5,1,3); return P
def flocons():  # neige, mi mineur, 3/4
    P=Piece('flocons',212,6,S(4,6,7,9,11,0,2,3)); b=6
    A1='b4:2 e5:2 f#5:2|g5:4 e5:2|d5:2 g5:2 b5:2|a5:4 f#5:2|g5:2 f#5:2 e5:2|c5:2 e5:2 a5:2|f#5:3 g5:1 f#5:1 e5:1|d#5:4 r:2'; c1='Em|C|G|D|Em|Am|B|B'
    A2='b4:2 e5:2 f#5:2|g5:4 e5:2|d5:2 g5:2 b5:2|a5:4 f#5:2|g5:2 b5:2 e6:2|c6:2 g5:2 e5:2|f#5:2 b5:2 d#5:2|e5:4 r:2'; c2='Em|C|G|D|Em|C|B|Em'
    Bt='b5:3 a5:1 g5:2|a5:2 f#5:2 d5:2|e5:2 g5:2 c6:2|b5:4 r:2|c6:3 b5:1 a5:2|b5:2 g5:2 e5:2|g5:2 e5:2 c5:2|b4:2 d#5:2 f#5:2'; cB='G|D|C|G|Am|Em|C|B'
    ar=[0,2,3,4,3,2]; bs=[(0,'r',4)]; dr={'slg':('x.....',0,.5),'fc':('....x.',0,.35)}; t=0
    P.arp(0,'Em|C|Em|C','harp',ar,52,.6,1,3); P.tune(0,'r:6|r:2 g6:2 e6:2|r:6|r:2 e6:2 c6:2','glo',None,0,.5); t=4*b
    P.arp(t,c1,'harp',ar,52,.55,1,3); P.tune(t,A1,'fl_s',None,0,.8,.25); P.drum(t,8,dr); t+=8*b
    P.arp(t,c2,'harp',ar,52,.55,1,3); P.tune(t,A2,'fl_s',None,0,.8,.25); P.tune(t,A2,'glo',None,0,.4); P.bass(t,c2,'cpz',bs,38,.7); P.pad(t,c2,'asu',52,.45); P.drum(t,8,dr); t+=8*b
    P.tune(t,Bt,'fid_s',None,0,.75,.2); P.arp(t,cB,'harp',ar,52,.5,1,3); P.pad(t,cB,'csu',45,.45,2); P.pad(t,cB,'vsu',57,.4); P.bass(t,cB,'cpz',bs,38,.7); P.arp(t,cB,'chi',[None,None,4,None,None,3],60,.35,1,3); P.drum(t,8,{**dr,'fr':('x.....',3,.4)}); t+=8*b
    P.tune(t,A1,'cl_s',None,0,.75,.2); P.chords(t,c1,'vpz',[2,4],59,.55); P.bass(t,c1,'cpz',[(0,'r',2)],38,.7); P.arp(t,c1,'glo',[None,None,4,None,3,None],60,.3,1,2); P.drum(t,8,dr); t+=8*b
    P.tune(t,A2,'fl_s',None,0,.8,.25); P.tune(t,A2,'fid_s',None,0,.55); P.tune(t,A2,'glo',None,0,.35); P.arp(t,c2,'harp',ar,52,.5,1,3); P.pad(t,c2,'vsu',57,.5); P.pad(t,c2,'csu',45,.45,2); P.bass(t,c2,'bpz',bs,28,.7); P.drum(t,8,{**dr,'fr':('x...o.',3,.45)}); return P
MA='b4:2 c5:1 b4:1 a4:1 g#4:1 b4:2|e5:3 d5:1 c5:1 b4:1 a4:1 g#4:1|a4:1 c5:1 f5:2 e5:1 d5:1 c5:2|b4:6 r:2|e5:2 a5:2 g#5:1 a5:1 e5:2|f5:1 e5:1 c5:2 a4:2 c5:2|d5:1 f5:1 e5:1 d5:1 a4:2 d5:2|c5:1 b4:1 a4:1 b4:1 g#4:2 e4:2'; MC='E|E|F|E|Am|F|Dm|E'
MB='a5:3 g5:1 e5:2 c5:2|d5:3 e5:1 g5:4|f5:1 g5:1 f5:1 e5:1 c5:2 a4:2|g#4:2 b4:2 e5:4|a4:1 c5:1 e5:1 a5:1 c6:2 a5:2|f5:2 a5:1 f5:1 d5:4|c5:1 d5:1 c5:1 a4:1 f5:2 e5:1 d5:1|e5:6 r:2'; MD='Am|G|F|E|Am|Dm|F|E'
MAQ={'dar':('x.o.x...',0,.8),'fr':('x...x...',3,.6),'tam':('..x...x.',0,.45),'shk':('-x-x-x-x',0,.5)}; MAQ2={'dar':('.x.x..x.',4,.6)}
def mirages():
    P=Piece('mirages',214,8,S(4,5,8,9,11,0,2)); b=8;t=0; bs=[(0,'r',1.5),(3,'r',1),(4,'5',1.5),(6,'r',1)]
    P.drum(0,2,MAQ); P.drum(0,2,MAQ2); P.bass(0,'E|E','strum',bs,52,.6); t=2*b
    P.tune(t,MA,'dan',None,0,.9,.3); P.bass(t,MC,'cpz',bs,40,.75); P.bass(t,MC,'strum',[(0,'r',2),(2,'o',1),(3,'5',1),(4,'r',2),(6,'o',1)],52,.5); P.drum(t,8,MAQ); P.drum(t,8,MAQ2); t+=8*b
    P.tune(t,MA,'ob_s','ob_t',0,.85,.35); P.tune(t,MA,'dan',None,0,.4); P.bass(t,MC,'bpz',bs,28,.8); P.bass(t,MC,'strum',[(0,'r',2),(2,'o',1),(3,'5',1),(4,'r',2),(6,'o',1)],52,.5); P.drum(t,8,MAQ); P.drum(t,8,MAQ2); P.pad(t,MC,'csu',45,.35,2); t+=8*b
    P.tune(t,MB,'rec_s','rec_t',0,.85,.35); P.arp(t,MD,'harp',[0,1,2,3,2,1,2,3],57,.45,1,2); P.bass(t,MD,'cpz',bs,38,.75); P.pad(t,MD,'asu',52,.45); P.drum(t,8,{'fr':('x...o...',3,.5),'dar':('..x...x.',0,.5),'fc':('x.......',0,.5)}); t+=8*b
    P.tune(t,MA,'ob_s','ob_t',0,.85,.35); P.tune(t,MA,'fid_s','fid_t',0,.6,.2); P.bass(t,MC,'bpz',bs,28,.85); P.bass(t,MC,'strum',[(0,'r',2),(2,'o',1),(3,'5',1),(4,'r',2),(6,'o',1)],52,.5); P.pad(t,MC,'vsu',56,.4); P.drum(t,8,MAQ); P.drum(t,8,MAQ2); P.drum(t,8,{'clap':('....x...',0,.5)}); t+=8*b
    P.drum(t,1,MAQ); P.tune(t,'e5:2 b4:2 e4:4','dan',None,0,.7); return P
def rouages():  # casse : do mineur, mécanique et farceur
    P=Piece('rouages',228,8,S(0,2,3,5,7,8,10,11),.2); b=8;t=0
    A='c5:1 r:1 eb5:1 c5:1 g4:2 r:2|c5:1 d5:1 eb5:1 g5:1 c5:2 r:2|c5:1 r:1 eb5:1 ab5:1 eb5:2 c5:2|b4:1 d5:1 g5:2 f5:1 d5:1 b4:2|c5:1 r:1 eb5:1 g5:1 c6:2 g5:2|ab5:1 g5:1 f5:2 c5:2 f5:2|d5:1 f5:1 d5:1 b4:1 g4:2 b4:2|c5:4 r:4'; cA='Cm|Cm|Ab|G|Cm|Fm|G|Cm'
    Bt='g5:2 bb5:1 g5:1 eb5:4|f5:2 d5:1 f5:1 bb4:4|ab4:1 c5:1 f5:2 ab5:2 f5:2|g5:4 eb5:2 c5:2|ab5:2 eb5:1 c5:1 ab4:2 c5:2|bb4:2 eb5:2 g5:4|f#5:2 a5:1 f#5:1 d5:4|g5:2 d5:2 b4:4'; cB='Eb|Bb|Fm|Cm|Ab|Eb|D|G'
    me={'brk':('x...x...',0,.5),'anv':('..x...x.',0,.4),'wb':('.x.x.x.x',0,.35),'bd':('x...x...',0,.45)}; me2={**me,'rat':('......x.',0,.45)}; k=[0,2,1,2,3,2,1,2]
    P.arp(0,'Cm|Cm','mar',k,60,.6,1,1); P.drum(0,2,me); t=2*b
    P.arp(t,cA,'mar',k,60,.5,1,1); P.tune(t,A,'cl_s','cl_t',0,.85); P.bass(t,cA,'cpz',OOM2,36,.8); P.drum(t,8,me); t+=8*b
    P.arp(t,cA,'mar',k,60,.5,1,1); P.tune(t,A,'cl_s','cl_t',0,.8); P.tune(t,A,'bn_s','bn_t',-2,.75); P.bass(t,cA,'bpz',OOM,31,.8); P.chords(t,cA,'vpz',[1,3,5,7],62,.45); P.drum(t,8,me2); t+=8*b
    P.tune(t,Bt,'fid_s','fid_t',0,.75,.2); P.tune(t,Bt,'cl_s','cl_t',-1,.5); P.bass(t,cB,'cpz',OOM,36,.75); P.pad(t,cB,'asu',52,.5); P.arp(t,cB,'bal',[0,None,2,1,None,2,3,None],60,.5,1,1); P.drum(t,8,{'brk':('x.......',0,.45),'wb':('..x...x.',0,.45),'shk':('-x-x-x-x',0,.5)}); t+=8*b
    P.tune(t,'c3:1 r:1 c3:1 eb3:1 g3:2 r:2|f3:1 eb3:1 d3:1 c3:1 g2:2 r:2|ab2:1 r:1 c3:1 eb3:1 ab3:2 r:2|g2:1 b2:1 d3:1 f3:1 g3:2 r:2','bn_s','bn_t',0,.95); P.drum(t,4,me2); P.tune(t,'r:6 g5:1 c6:1|r:6 d6:1 b5:1|r:6 c6:1 ab5:1|r:6 b5:1 g5:1','bal',None,0,.8); t+=4*b
    P.arp(t,cA,'mar',k,60,.5,1,1); P.tune(t,A,'cl_s','cl_t',0,.8); P.tune(t,A,'fid_s','fid_t',0,.5); P.tune(t,A,'bn_s','bn_t',-2,.7); P.bass(t,cA,'bpz',OOM,31,.85); P.chords(t,cA,'vpz',[1,3,5,7],62,.45); P.pad(t,cA,'csu',45,.4,2); P.drum(t,8,me2); return P
def spic(P,t,pr,lo,seq,v=.6,ins='asp'): P.arp(t,pr,ins,seq,lo,v,1,.7)
WAR={'tom':('x..x..x.',0,.75),'tom2':('....x...',0,.7),'bd':('x.......',1,.7),'tam':('..x...x.',0,.6),'sn':('....x..o',0,.5)}
def rixe():
    P=Piece('rixe',300,8,S(2,4,5,7,9,10,0,1)); b=8;t=0
    A='a4:1 d5:1 e5:1 f5:2 d5:1 a4:2|d5:1 e5:1 f5:1 a5:3 f5:2|bb5:2 f5:1 d5:1 f5:2 bb4:2|c5:1 e5:1 g5:3 e5:1 c5:2|a4:1 d5:1 e5:1 f5:2 a5:1 d6:2|bb5:2 g5:1 d5:1 g5:2 bb5:2|'; A1=A+'a5:1 g5:1 f5:1 e5:1 c#5:2 e5:2|a5:4 r:4'; A2=A+'a5:1 g5:1 e5:1 c#5:1 e5:2 a4:2|d5:4 r:4'; c1='Dm|Dm|Bb|C|Dm|Gm|A|A'; c2='Dm|Dm|Bb|C|Dm|Gm|A|Dm'
    Bt='c6:3 a5:1 f5:4|g5:2 e5:1 g5:1 c5:4|d5:1 g5:1 bb5:2 a5:1 g5:1 d5:2|f5:4 a5:4|bb5:3 a5:1 f5:2 d5:2|c5:1 f5:1 a5:2 c6:4|bb5:1 a5:1 g5:1 f5:1 g5:2 d5:2|e5:2 c#5:2 a4:4'; cB='F|C|Gm|Dm|Bb|F|Gm|A'
    q=[0,0,1,0,2,0,1,0]; lb=[(0,'r',1),(3,'r',1),(6,'5',1)]
    spic(P,0,'Dm|Dm',50,q,.7); P.drum(0,2,WAR); P.bass(0,'Dm|Dm','csp',lb,38,.8); t=2*b
    P.tune(t,A1,'hn_s','hn_t',-1,.95); P.tune(t,A1,'rec_s','rec_t',0,.6); spic(P,t,c1,50,q,.65); P.bass(t,c1,'csp',lb,38,.8); P.bass(t,c1,'bpz',lb,28,.75); P.drum(t,8,WAR); t+=8*b
    P.tune(t,A2,'fid_s','fid_t',0,.85,.2); P.tune(t,A2,'fl_s','fl_t',0,.7); P.tune(t,A2,'hn_s','hn_t',-1,.7); spic(P,t,c2,50,q,.65); P.bass(t,c2,'csp',lb,38,.85); P.bass(t,c2,'tu_t',[(0,'r',1),(4,'5',1)],34,.6); P.drum(t,8,WAR); P.chords(t,c2,'strum',[2,3,6,7],62,.4,.6,.03); t+=8*b
    P.tune(t,Bt,'fl_s','fl_t',0,.8,.3); P.tune(t,Bt,'cl_s','cl_t',-1,.7); spic(P,t,cB,52,[0,1,2,1,3,1,2,1],.6,'vsp'); P.bass(t,cB,'cpz',OOM,36,.85); P.pad(t,cB,'asu',52,.5); P.drum(t,8,{'tom':('x...o...',0,.6),'tam':('..x...x.',0,.6),'shk':('-x-x-x-x',0,.6)}); t+=8*b
    P.drum(t,4,{**WAR,'clap':('..x...x.',0,.7)}); spic(P,t,'Dm|C|Bb|A',50,q,.7); P.tune(t,'r:4 d3:1 f3:1 a3:2|r:4 c3:1 e3:1 g3:2|r:4 bb2:1 d3:1 f3:2|r:4 a2:1 c#3:1 e3:2','bn_s','bn_t',0,.95); P.bass(t,'Dm|C|Bb|A','csp',lb,38,.8); t+=4*b
    P.tune(t,A2,'tp_s','tp_t',0,.75); P.tune(t,A2,'fid_s','fid_t',0,.75); P.tune(t,A2,'hn_s','hn_t',-1,.8); P.tune(t,A2,'fl_s','fl_t',1,.35); spic(P,t,c2,50,q,.65); P.bass(t,c2,'csp',lb,38,.85); P.bass(t,c2,'tu_t',[(0,'r',1),(4,'5',1)],34,.7); P.drum(t,8,WAR); P.pad(t,c2,'vsu',57,.45); P.hit('cym',t,.7,2); return P
def bousculade():
    P=Piece('bousculade',400,6,S(9,11,0,2,4,6,7,8,5)); b=6;t=0
    A='a4:1 c5:1 e5:1 a5:1 e5:1 c5:1|b4:1 d5:1 g5:1 g5:2 d5:1|a4:1 c5:1 e5:1 a5:2 b5:1|b5:1 g5:1 e5:1 e5:3|c6:1 b5:1 a5:1 e5:1 c5:1 e5:1|b5:1 a5:1 g5:1 d5:1 b4:1 d5:1|e5:1 g5:1 b5:1 g5:1 f#5:1 e5:1|a5:3 a4:3'; cA='Am|G|Am|Em|Am|G|Em|Am'
    Bt='g5:2 e5:1 c5:1 e5:1 g5:1|d5:2 g5:1 b5:2 g5:1|a5:1 b5:1 c6:1 a5:2 e5:1|g5:1 e5:1 b4:1 e5:3|f5:1 a5:1 c6:1 c6:1 a5:1 f5:1|e5:1 g5:1 c6:1 g5:3|d5:1 g5:1 b5:1 d6:1 b5:1 g5:1|g#5:1 b5:1 g#5:1 e5:3'; cB='C|G|Am|Em|F|C|G|E'
    bs=[(0,'r',1.4),(3,'5',1.2)]; dr={'fr':('x.ox.o',3,.75),'tam':('..x..x',0,.55),'bd':('x.....',0,.6)}; dr2={**dr,'clap':('...x..',0,.6),'bong':('x.xxxx',0,.45)}
    P.drum(0,4,dr2); P.bass(0,'Am|Am|Am|Em','cpz',bs,40,.8); t=4*b
    P.tune(t,A,'fid_s','fid_t',0,.9,.0); P.bass(t,cA,'cpz',bs,40,.85); P.chords(t,cA,'strum',[2,5],62,.5,.7,.04); P.drum(t,8,dr); t+=8*b
    P.tune(t,A,'fid_s','fid_t',0,.85); P.tune(t,A,'fl_s','fl_t',0,.65); P.bass(t,cA,'bpz',bs,31,.9); P.chords(t,cA,'strum',[1,2,4,5],62,.5,.6,.04); P.drum(t,8,dr2); P.pad(t,cA,'csu',45,.4,2); t+=8*b
    for r in (0,1):
        P.tune(t,Bt,'fl_s' if r==0 else 'fid_s','fl_t' if r==0 else 'fid_t',0,.85); P.tune(t,Bt,'cl_s','cl_t',-1,.6); P.bass(t,cB,'cpz',bs,38,.85); P.arp(t,cB,'mar',[0,1,2,3,2,1],60,.45,1,1); P.drum(t,8,dr2 if r else dr); 
        if r: P.pad(t,cB,'vsu',57,.45); P.tune(t,'g4:6|g4:6|a4:6|g4:6|a4:6|g4:6|b4:6|b4:3 g#4:3','hn_s',None,0,.6)
        t+=8*b
    P.tune(t,'a2:1 r:1 a2:1 c3:3|g2:1 r:1 g2:1 b2:3|a2:1 r:1 a2:1 c3:3|e3:1 d3:1 b2:1 e2:3','bn_s','bn_t',0,1); P.drum(t,4,dr2); t+=4*b
    for r in (0,1):
        P.tune(t,A,'fid_s','fid_t',0,.85); P.tune(t,A,'sop_s','sop_t',0,.6); P.tune(t,A,'hca',None,0,.5); P.bass(t,cA,'bpz',bs,31,.9); P.bass(t,cA,'tu_t',[(0,'r',1)],34,.6); P.chords(t,cA,'strum',[1,2,4,5],62,.5,.6,.04); spic(P,t,cA,57,[0,1,2,1,2,1],.5); P.drum(t,8,dr2); t+=8*b
    return P
def sable():
    P=Piece('sable',292,8,S(4,5,8,9,11,0,2)); b=8;t=0; lb=[(0,'r',1),(3,'r',1),(6,'5',1)]; q=[0,0,1,0,2,0,1,0]
    D={'dar':('x.xxx.x.',0,.85),'tom':('x...x...',0,.6),'fr':('x..x..x.',3,.7),'tam':('..x...x.',0,.6),'bd':('x.......',1,.6)}
    P.drum(0,2,D); P.drum(0,2,MAQ2); spic(P,0,'E|E',52,q,.65); t=2*b
    P.tune(t,MA,'ob_s','ob_t',0,.9,.2); P.tune(t,MA,'dan',None,0,.6); spic(P,t,MC,52,q,.6); P.bass(t,MC,'csp',lb,40,.85); P.drum(t,8,D); P.drum(t,8,MAQ2); t+=8*b
    P.tune(t,MB,'fid_s','fid_t',0,.85,.2); P.tune(t,MB,'rec_s','rec_t',0,.6); spic(P,t,MD,52,q,.6); P.bass(t,MD,'csp',lb,38,.85); P.bass(t,MD,'tu_t',[(0,'r',1),(4,'5',1)],34,.6); P.drum(t,8,D); P.pad(t,MD,'asu',52,.45); t+=8*b
    P.tune(t,MA,'hn_s','hn_t',-1,.9); P.tune(t,MA,'ob_s','ob_t',0,.75,.2); P.tune(t,MA,'fid_s','fid_t',0,.6); spic(P,t,MC,52,q,.6); P.bass(t,MC,'csp',lb,40,.9); P.bass(t,MC,'bpz',lb,28,.8); P.drum(t,8,D); P.drum(t,8,{'clap':('..x...x.',0,.7)}); P.hit('cym',t,.6,2); return P
def grondement():  # présage
    P=Piece('grondement',138,8,S(0,1,3,5,7,8,10,11)); b=8
    L='c3:4 db3:4|c3:6 r:2|eb3:2 db3:2 bb2:4|c3:6 r:2|g3:1 c4:1 db4:1 eb4:3 c4:2|db4:4 ab3:4|g3:2 f3:2 eb3:2 db3:2|c3:6 r:2'; c='Cm|Cm|Db|Cm|Cm|Db|Ab|Cm'
    for i,(t0,d,cc) in enumerate(prog(c,8)): 
        r,_=chord(cc); P.note('ctr',t0,d,near(r,36),.7); P.note('ctr',t0,d,near(r,36)+7,.45)
    P.tune(0,L,'bn_s',None,0,.9); P.tune(4*b,'g4:4 eb4:4|f4:4 ab4:4|g4:4 bb4:4|c5:2 b4:2 c5:2 r:2','cl_s',None,0,.55)
    for t0 in (0,16,32,48): P.note('tub',t0,8,60,.7)
    P.drum(0,8,{'bd':('x......o',1,.6),'slit':('..x..x..',0,.35)}); P.hit('tmr',28,.5,0,l=4); P.hit('tmr',60,.5,1,l=3); P.arp(4*b,'Cm|Db|Ab|Cm','kal',[None,None,3,None,None,4,None,None],60,.5,1,4); return P
def devoreur():
    P=Piece('devoreur',196,8,S(0,1,3,5,7,8,10,11)); b=8;t=0
    A='g3:1 c4:1 db4:1 eb4:3 c4:2|eb4:2 db4:2 c4:4|f4:3 eb4:1 db4:4|c4:6 r:2|ab3:1 c4:1 eb4:2 ab4:4|f4:2 ab4:2 c4:4|db4:2 f4:2 ab4:2 f4:2|g4:4 b3:4'; cA='Cm|Cm|Db|Cm|Ab|Fm|Db|G'
    Bt='c5:3 ab4:1 f4:4|eb5:4 c5:4|db5:3 c5:1 ab4:2 f4:2|eb4:2 ab4:2 c5:4|f5:3 eb5:1 c5:4|g5:4 eb5:2 c5:2|f5:2 db5:2 ab4:4|g4:2 b4:2 d5:4'; cB='Fm|Cm|Db|Ab|Fm|Cm|Db|G'
    lb=[(0,'r',1),(1,'r',1),(3,'r',1),(4,'r',1),(6,'5',1)]; q=[0,0,2,0,1,0,2,1]; D={'bd':('x..x....',1,.8),'tom':('x..x..x.',0,.8),'tom2':('....x.xx',0,.7),'anv':('....x...',0,.5)}
    P.drum(0,2,D); P.bass(0,'Cm|Cm','csp',lb,36,.9); P.note('tub',0,8,60,.8); P.note('tub',8,8,60,.7); t=2*b
    P.tune(t,A,'tb_s',None,0,.95); P.tune(t,A,'hn_s',None,0,.6); P.bass(t,cA,'csp',lb,36,.85); P.bass(t,cA,'tu_t',[(0,'r',1.5),(4,'r',1.5)],34,.75); P.drum(t,8,D); P.pad(t,cA,'org',48,.6); t+=8*b
    P.tune(t,Bt,'vsu',None,0,1.0); P.tune(t,Bt,'fid_s',None,0,.6); P.arp(t,cB,'harp',[0,1,2,3,4,3,2,1],48,.5,1,2); spic(P,t,cB,53,q,.6); P.bass(t,cB,'csp',lb,36,.85); P.pad(t,cB,'org',48,.45); P.drum(t,8,{'bd':('x...x...',1,.7),'tom':('x..x..x.',0,.6)}); 
    for i in (0,2,4,6): P.note('tub',t+i*b,8,60 if i!=2 else 61,.5)
    t+=8*b
    P.tune(t,A,'tb_s',None,0,.95); P.tune(t,A,'hn_s',None,0,.75); P.tune(t,A,'tp_s',None,1,.5); P.tune(t,A,'vsu',None,1,.7); P.bass(t,cA,'csp',lb,36,.9); P.bass(t,cA,'tu_t',[(0,'r',1.5),(4,'r',1.5)],34,.85); spic(P,t,cA,53,q,.6); P.drum(t,8,D); P.pad(t,cA,'org',48,.6); P.hit('cym',t,.8,2); P.note('tub',t,8,60,.7); return P
def victoire():
    P=Piece('victoire',330,6,S(2,4,6,7,9,11,1)); b=6; c='D|G|D|A|Bm|G|A|D|G|A|D|D'
    A='a4:1 d5:1 e5:1 f#5:2 d5:1|g5:2 f#5:1 e5:1 d5:2|a4:1 d5:1 e5:1 f#5:1 a5:2|e5:5 r:1|b4:1 d5:1 e5:1 f#5:2 d5:1|g5:2 a5:1 b5:2 g5:1|e5:2 f#5:1 g5:1 e5:1 c#5:1|d5:4 a5:1 a5:1|b5:2 g5:1 b5:1 d6:2|c#6:2 a5:1 c#6:1 e6:2|d6:6|r:6'
    P.tune(0,A,'tp_s','tp_t',0,.8); P.tune(0,A,'fl_s','fl_t',0,.7,.2); P.tune(0,A,'fid_s','fid_t',0,.6); P.tune(0,A,'glo',None,0,.4); P.bass(0,c[:-2],'bpz',[(0,'r',2),(3,'5',2)],33,.85); P.bass(0,'D|G|D|A|Bm|G|A|D|G|A|D','tu_t',[(0,'r',1),(3,'5',1)],38,.55); P.chords(0,'D|G|D|A|Bm|G|A|D|G|A','uke',[1,2,4,5],60,.55,.6,.04); P.pad(0,'D|G|D|A|Bm|G|A|D|G|A|D','vsu',57,.5); P.drum(0,10,{'fr':('x..x.o',3,.7),'tam':('..x..x',0,.7),'clap':('...x..',0,.7),'bd':('x.....',1,.6)}); P.hit('cym',60,.7,3); P.hit('bd',60,.9,1); P.note('tub',60,8,62,.6); return P
def defaite():
    P=Piece('defaite',176,6,S(2,4,5,7,9,10,0,1)); c='Dm|Gm|Dm|A|Bb|Gm|A|Dm'
    P.tune(0,'a4:1 d5:1 e5:1 f5:2 d5:1|d5:2 bb4:1 g4:3|a4:1 d5:1 e5:1 f5:3|e5:5 r:1|d5:1 f5:1 d5:1 bb4:3|g4:1 bb4:1 d5:1 bb4:3|a4:3 c#5:3|d5:6','cl_s',None,0,.8,.2); P.arp(0,c,'harp',[0,1,2,3,2,1],50,.55,1,3); P.pad(12,'Dm|A|Bb|Gm|A|Dm','csu',45,.45); P.tune(24,'f4:6|d4:6|e4:6|f4:6','fl_s',None,1,.5); P.note('kal',48,4,74,.5); return P
ALL=[conteur,sentier,chaudron,lucioles,flocons,mirages,rouages,rixe,bousculade,sable,grondement,devoreur,victoire,defaite]
def check(P,cs=None):
    pass
def go(f):
    import wave
    P=f(); y,lev=render(P); tot=sum(lev.values()); p='out/'+P.name+'.wav'
    with wave.open(p,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y.T,-1,1)*32000).astype('<i2').tobytes())
    top=sorted(lev.items(),key=lambda a:-a[1]); X=np.abs(np.fft.rfft(y.mean(0)))**2; fr=np.fft.rfftfreq(y.shape[1],1/SR); bd=[X[(fr>=a)&(fr<b)].sum() for a,b in((30,150),(150,500),(500,2000),(2000,6000),(6000,16000))]; bd=[round(10*np.log10(q/sum(bd)+1e-9)) for q in bd]
    return f"{P.name:11} {y.shape[1]/SR:5.0f}s crête{np.abs(y).max():.2f} bandes{bd} | "+' '.join(f'{k}:{10*np.log10(v/tot):.0f}' for k,v in top[:14])
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); L=[f for f in ALL if len(sys.argv)<2 or f.__name__ in sys.argv[1:]]
    with ProcessPoolExecutor(4) as e:
        for r in e.map(go,L): print(r,flush=True)
