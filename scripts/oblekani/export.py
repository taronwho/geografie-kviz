# Hotové vrstvy pro aplikaci: icons/doplnky/<id>.webp, <id>-<barva>.webp, <id>-lem.webp a části vlajky; masky loga (--masky)
from slozit import *
from multiprocessing import Pool
import importlib.util
cv2.setNumThreads(1); OUT=IC+'doplnky/'
def ulozit(im,f,q=84): im.save(f,'WEBP',quality=q,alpha_quality=100,method=6)
def vrstva(n):
    cv2.setNumThreads(1); rgb,a,m,core,dk,lb,obj=layer4(n); c,al=down(rgb,a); al=np.where(al<.004,0,al); ulozit(rgba(c,al),OUT+n+'.webp')
    if ITEMS[n].get('barva') and not META[n]['no']:
        P=split(n,rgb,m,core)
        for k,v in recolor(rgb,P,m,n).items(): ulozit(rgba(down(v,a)[0],al),OUT+f'{n}-{k}.webp')
    r=cv2.resize(rim(m),(W//2,H//2),interpolation=cv2.INTER_AREA); r=np.where(r<.004,0,r)
    ulozit(rgba(np.ones(r.shape+(3,),np.float32)*RIM,r),OUT+n+'-lem.webp')
    if n=='vlajka': vlajka(rgb,a,m,P)
    return n
def vlajka(rgb,a,m,P):
    w=nd.binary_fill_holes(P[0][0]); q,k=nd.label(w); w=q==1+np.argmax(nd.sum(w,q,np.arange(1,k+1)))
    pl=grow(w,2.5); tyc=a*cv2.GaussianBlur((~grow(w,24)).astype(np.float32),(0,0),1)
    # tyčka: vše, co nepatří plátnu ani jeho obrysu
    hsv=cv2.cvtColor((rgb/255).astype(np.float32),cv2.COLOR_RGB2HSV); drevo=nd.binary_opening((hsv[...,0]<45)&(hsv[...,2]>.35)&(hsv[...,1]>.25)&m,iterations=2)
    tyc=np.maximum(tyc,a*cv2.GaussianBlur((grow(drevo,4)&~grow(w,8)).astype(np.float32),(0,0),1)); c,al=down(rgb,a); t=cv2.resize(tyc,(W//2,H//2),interpolation=cv2.INTER_AREA)
    ulozit(rgba(c,np.where(t<.004,0,t)),OUT+'vlajka-zaklad.webp')
    sp=importlib.util.spec_from_file_location('acc',IC+'../scripts/owl-accessories.py'); A=importlib.util.module_from_spec(sp); sp.loader.exec_module(A)
    A.FLAG_EDGE=3.; inner=cv2.resize(pl.astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)>.5
    ma,st,vl,b=A.flag_layers(rgba(c,al),inner)
    ma.save(OUT+'vlajka-maska.webp','WEBP',lossless=True,method=6); ulozit(st,OUT+'vlajka-stin.webp',90); vl.save(OUT+'vlajka-vlna.webp','WEBP',lossless=True,method=6)
    w_,h_=W/2,H/2; print('vlajka',f'left-[{b[0]/w_*100:.1f}%] top-[{b[1]/h_*100:.1f}%] w-[{b[2]/w_*100:.1f}%] h-[{b[3]/h_*100:.2f}%]')
def masky(size=(387,480)):
    w=W/1.56; s=w/size[0]; M=np.array([[s,0,.34*w+s/2-.5],[0,s,.26*w*320/258+s/2-.5]],np.float64)
    for k,f in(('cepice','logo-maska'),('ruka','logo-maska-ruka'),('oba','logo-maska-oba')):
        a=cv2.GaussianBlur(np.load(f'mask/_{k}.npz')['a'].astype(np.float32),(0,0),s*.4)
        z=cv2.warpAffine(a,M,size,flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=1)
        Image.fromarray(np.dstack([np.full(z.shape+(3,),255,np.uint8),(z*255).round().astype(np.uint8)]),'RGBA').save(IC+f+'.webp','WEBP',lossless=True,method=6)
if __name__=='__main__':
    ns=[x for x in sys.argv[1:] if x!='--masky']
    pass
    if ns==['vse']: ns=list(META)
    with Pool(3) as p:
        for n in p.imap_unordered(vrstva,ns): print(n,flush=True)
    if '--masky' in sys.argv: masky()
