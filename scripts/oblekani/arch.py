import sys
from slozit import *
from rozdil import HM,sova
from multiprocessing import Pool
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
# arch.py out sloupce id...: orig na bílé, 2 kontrastní barvy (bílá, tmavá); výřez
KON={'neck':('modra','zelena'),'head':('zluta','modra'),'face':('zluta','cerna'),'hand':('ruzova','modra')}
def one(n,zoom=True):
    cv2.setNumThreads(1); rgb,a,m,core,dk,lb,obj=layer4(n); mo,ma=sova(n); r=rim(m); q=META[n]
    ys,xs=np.nonzero(a>.05); p=50; y0,y1,x0,x1=max(0,ys.min()-p),min(H,ys.max()+p),max(0,xs.min()-p),min(W,xs.max()+p)
    v=[('původní',rgb,(255,255,255))]
    if ITEMS[n].get('barva'):
        P=split(n,rgb,m,core); C=recolor(rgb,P,m,n); k=KON[q['slot']]; v+=[(k[0],C[k[0]],(255,255,255)),(k[1],C[k[1]],(24,27,38))]
    else: v+=[('tmavé',rgb,(24,27,38))]
    T_=Image.new('RGB',(1170,420),(90,90,90))
    for i,(t,c,bg) in enumerate(v):
        z=compose([(c,a)],[r],bg,mo,ma)[y0:y1,x0:x1]; s=min(388/(x1-x0),388/(y1-y0)); s=min(s,.75); im=Image.fromarray(z.clip(0,255).astype(np.uint8)).resize((int((x1-x0)*s),int((y1-y0)*s)),Image.LANCZOS)
        T_.paste(im,(i*390,30)); ImageDraw.Draw(T_).text((i*390+4,3),f'{n if not i else ""} {t}',font=f2,fill=(255,255,0))
    return T_
if __name__=='__main__':
    ns=sys.argv[2:]
    with Pool(3) as p: R_=p.map(one,ns,chunksize=1)
    S=Image.new('RGB',(2340,420*((len(R_)+1)//2)))
    for i,r in enumerate(R_): S.paste(r,(i%2*1170,i//2*420))
    S.save(sys.argv[1])
