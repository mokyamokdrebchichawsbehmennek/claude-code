"""Drone de reconnaissance, forgeron automate, seigneur de la ferraille : même cadre que les anciennes images, donc même jeu."""
from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/img/bibliotheque/retouches/'; a=detoure(D+'out/figurines2.png',[(801,84),(452,206),(518,305)]); M=morceaux(a,1500); assert len(M)==4; L=[]
v,s=[q for _,q in M[:2]]; dr=np.zeros((262,300,4),np.uint8); dr[262-s.shape[0]:,(300-s.shape[1])//2:(300-s.shape[1])//2+s.shape[1]]=s; dr[:v.shape[0],3:3+v.shape[1]]=v  # drone rapproché du socle
for k,(w,h),q in (('mec-eclaireur',(232,250),dr),('mec-forgeron',(208,250),M[2][1]),('pas-seigneur',(255,250),M[3][1])):
    q=rogner(q); f=min(w/q.shape[1],h/q.shape[0]); i=Image.fromarray(q).resize((round(q.shape[1]*f),round(q.shape[0]*f)),3); o=Image.new('RGBA',(w,h)); o.paste(i,((w-i.width)//2,h-i.height)); o=np.array(o); L.append(o); ecrire(o,R+k+'.webp',quality=92,method=6)
planche(L,D+'x-fig2.png',fond=(235,60,200),h=300)
