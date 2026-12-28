"""Reporte sur les figurines agrandies (kit, site) ce que outils/images/nettoie.py a retiré des petites. Usage : IMG=<originaux> propre.py <dossier up> <site/img>"""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','images'))
from coupe import *
import json, glob
up,site=sys.argv[1:3]; I=os.environ['IMG']; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
O=json.load(open(os.environ['AVANT']))['UNITES']
def report(p,k,**kw):
    a=lire(p); o=lire(I+'/'+O[k]['img'][4:]); n=lire(f'{R}/img/bibliotheque/retouches/{k}.webp'); r=(a.shape[1]/a.shape[0])/(o.shape[1]/o.shape[0]); assert abs(r-1)<.02,(p,k,r)
    d=np.clip(o[...,3].astype(int)-n[...,3],0,255).astype(np.uint8); t=(d>110).astype(np.uint8)*255; t=cv2.GaussianBlur(cv2.resize(t,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC),(0,0),1.2)
    a[...,3]=np.where(t>127,0,a[...,3]); 
    if p.endswith('webp'): ecrire(a,p,quality=90,method=6)
    else: ecrire(a,p)
    print(os.path.basename(p),k,int((t>127).sum()))
for n,k in (('archer','aby-archer'),('titan','mec-titan'),('mecanique','mec-titan'),('syndicat','syn-crocodile'),('saurien','rep-saurien'),('fantassin','roy-fantassin'),('commandant','roy-commandant')):
    for p in (f'{up}/{n}.png',f'{site}/{n}.webp'):
        if os.path.exists(p): report(p,k)
