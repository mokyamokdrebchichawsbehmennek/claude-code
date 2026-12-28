"""Tas de ressources des points à capturer : format 100 × 80 des anciens SVG, ombre comprise."""
from coupe import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); M=morceaux(detoure(D+'out/depots.png')); assert len(M)==5; L=[]; os.makedirs(R+'/img/depots',exist_ok=True)
for k,(_,q) in zip(('vivres','bois','pierre','metal','eau'),M):
    q=rogner(q); f=min(176/q.shape[1],140/q.shape[0]); q=np.array(Image.fromarray(q).resize((round(q.shape[1]*f),round(q.shape[0]*f)),3))
    o=np.zeros((160,200,4),np.uint8); m=np.zeros((160,200),np.float32); cv2.ellipse(m,(100,138),(q.shape[1]//2,17),0,0,360,.28,-1); o[...,3]=cv2.GaussianBlur(m,(0,0),2)*255
    z=Image.fromarray(o); c=Image.new('RGBA',z.size); c.paste(Image.fromarray(q),((200-q.shape[1])//2,152-q.shape[0])); z=np.array(Image.alpha_composite(z,c)); L.append(z); ecrire(z,R+f'/img/depots/{k}.webp',quality=90,method=6)
planche(L,D+'x-depots.png',h=160)
