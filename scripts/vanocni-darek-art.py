# Vánoční dárek od Mudrlanta (docs/obrazky/110-vanocni-darek.md): z branding/darky/*.jpg (zelené pozadí) udělá výřezy icons/darky/*.webp.
# Krabice a víko mají stejný výřez B, takže položené přes sebe dají zavřený dárek.
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
S=os.path.join(ROOT,'branding','darky','')
O=os.path.join(ROOT,'icons','darky','')
os.makedirs(O,exist_ok=True)
def key(path, border=False):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32); r,g,b=a[...,0],a[...,1],a[...,2]
    ex=g-np.maximum(r,b)                      # přebytek zelené, čistá zelená asi 230
    al=np.clip(1-(ex-60)/110,0,1)
    if border:                                # bílý lem nálepky: obrys krabice podle krajních tmavých bodů každého řádku, horní roh dopočtený
        from PIL import ImageDraw
        H,W=r.shape; dark=(r<150)&(g<62)&(b<75)
        L=np.full(H,W); R=np.full(H,-1)
        for y in range(330,H):
            xs=np.where(dark[y])[0]
            if len(xs)>6: L[y],R[y]=xs[0],xs[-1]
        ys=np.where(R>=0)[0]; ys=ys[ys<=938]
        Ls=nd.median_filter(L[ys],5); Rs=nd.median_filter(R[ys],5)
        pts=[(512,150)]+[(int(x)+1,int(y)) for x,y in zip(Rs,ys)]+[(int(x),int(y)) for x,y in zip(Ls[::-1],ys[::-1])]
        m=Image.new('L',(W*2,H*2),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in pts],fill=255)
        al=np.asarray(m.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    # odbarvení okraje od zelené
    lim=np.maximum(r,b)+12; edge=(al<0.999)|(nd.binary_dilation(al<0.5,iterations=5))
    g2=np.where(edge&(g>lim),lim,g)
    rgb=np.stack([r,g2,b],-1)
    return np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8)
def save(arr,name,size,box=None,q=86):
    im=Image.fromarray(arr,'RGBA')
    if box: im=im.crop(box)
    p=np.asarray(im).astype(np.float32); al=p[...,3:]/255; pre=np.dstack([p[...,:3]*al,p[...,3]])
    chans=[Image.fromarray(pre[...,i]).resize(size,Image.LANCZOS) for i in range(4)]
    q4=np.stack([np.asarray(c) for c in chans],-1); a4=np.clip(q4[...,3:],0,255); rgb=np.where(a4>0.5,q4[...,:3]/np.maximum(a4/255,1e-3),0)
    out=Image.fromarray(np.dstack([rgb,a4]).clip(0,255).astype(np.uint8),'RGBA'); out.save(O+name,'WEBP',quality=q,alpha_quality=92,method=6); print(name,out.size,os.path.getsize(O+name)); return out
sova=key(S+'mudrlant-vanocni-leti.jpg'); al=sova[...,3]>20; lab,n=nd.label(al); sz=nd.sum(al,lab,range(1,n+1)); keep=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>4000]); sova[...,3]=np.where(keep|(~al),sova[...,3],0)*(nd.binary_dilation(keep,iterations=2))
ys,xs=np.where(sova[...,3]>10); print('sova',xs.min(),xs.max(),ys.min(),ys.max()); bx=(max(xs.min()-6,0),max(ys.min()-6,0),min(xs.max()+7,sova.shape[1]),min(ys.max()+7,sova.shape[0])); w,h=bx[2]-bx[0],bx[3]-bx[1]
o1=save(sova,'mudrlant-vanocni-leti.webp',(480,round(480*h/w)),bx)
B=(60,56,964,960)
k=key(S+'vanocni-krabice.jpg',True); v=key(S+'vanocni-viko.jpg')
for n_,q_ in (('krabice',k),('viko',v)):
    ys,xs=np.where(q_[...,3]>10); print(n_,xs.min(),xs.max(),ys.min(),ys.max())
o2=save(k,'vanocni-krabice.webp',(480,480),B); o3=save(v,'vanocni-viko.webp',(480,480),B)
bg=Image.open(S+'vanocni-noc.jpg').convert('RGB'); print('noc',bg.size); bg.save(O+'vanocni-noc.webp','WEBP',quality=82,method=6); print(os.path.getsize(O+'vanocni-noc.webp'))
