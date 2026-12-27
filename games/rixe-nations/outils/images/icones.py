"""Icônes de ressources : pain, pierre et eau de « ressources », bois et métal de la reprise « bois-metal »."""
from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def tri(f,n):
    M=morceaux(detoure(D+'out/'+f+'.png')); assert len(M)==n,(f,len(M)); return [q for _,q in M]
a=tri('ressources',5); b=tri('bois-metal',2); L=[]
m=b[1]; g=m[...,:3].astype(float); g*=np.array([.80,.95,1.12]); m[...,:3]=np.clip(g,0,255)  # acier bleuté, pour ne pas le confondre avec la pierre
w=b[0]; w[...,:3]=np.clip(w[...,:3]*1.28,0,255)  # bois éclairci : lisible en petit sur fond sombre
for k,q in (('vivres',a[0]),('bois',b[0]),('pierre',a[2]),('metal',m),('eau',a[4])):
    q=rogner(q); c=max(q.shape[:2]); z=np.zeros((c,c,4),np.uint8); y=(c-q.shape[0])//2; x=(c-q.shape[1])//2; z[y:y+q.shape[0],x:x+q.shape[1]]=q
    z=taille(z,h=128); L.append(z); os.makedirs(R+'/img/icones',exist_ok=True); ecrire(z,R+f'/img/icones/{k}.webp',quality=92,method=6)
planche(L,D+'x-ico.png',h=128); P=[Image.fromarray(q).resize((20,20),3) for q in L]; o=Image.new('RGB',(140,28),(38,32,24))
for i,q in enumerate(P): o.paste(q,(6+i*27,4),q)
o.resize((840,168),0).save(D+'x-ico20.png')
