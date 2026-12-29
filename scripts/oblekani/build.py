import sys,json
from cells import *
sys.path.insert(0,'.')
from items import ITEMS,LINING
R=20.8; RIM=np.array([254,225,177],np.float32); T=26
H,W=1772,1608
def poly(pts,shape=(H,W)):
    m=Image.new('L',(shape[1],shape[0])); ImageDraw.Draw(m).polygon([tuple(p) for p in pts],fill=1); return np.asarray(m)>0
def disk(r):
    k=int(np.ceil(r)); y,x=np.mgrid[-k:k+1,-k:k+1]; return (x*x+y*y<=r*r).astype(np.uint8)
def grow(m,r): return nd.distance_transform_edt(~m)<=r
def shrink(m,r): return nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]>r
def smooth(m,s=2.0): return cv2.GaussianBlur(m.astype(np.float32),(0,0),s)>.5
def isl_(m,n=400):
    q,c=nd.label(m); s=nd.sum(m,q,np.arange(1,c+1)); return nd.binary_closing(m&~np.r_[False,s<n][q],iterations=2)
META=json.load(open(os.path.join(HERE,'meta.json')))
HID={k:np.load(f'mask/_{k}.npz')['a']<.5 for k in('cepice','ruka','oba')}
CUTA=np.load('warp/_cut.npy')[...,3]>200
def skryto(n):
    q=META.get(n,{}); k='cepice' if q.get('hat') else 'ruka' if q.get('hand') else None
    return HID[k]&CUTA if k else None
def latka(a):
    """vínová látka taláru a čepice (tři tóny), ne tmavý obrys a ne červené předměty"""
    q=cv2.cvtColor(cv2.GaussianBlur(a,(0,0),.8).astype(np.float32)/255,cv2.COLOR_RGB2HSV); return (q[...,0]>322)&(q[...,0]<353)&(q[...,1]>.52)&(q[...,2]>.29)&(q[...,2]<.82)
def silhouette(n):
    it=ITEMS.get(n,{})
    o,b,dk,bg,lb,area,fr,d=cells(n)
    k=len(area); idx=np.arange(1,k+1)
    # lem zdroje: světlá oblast těsně u pozadí
    l=lab(o); cream=(l[...,0]>84)&(l[...,2]>12)&(l[...,2]<40)
    near=nd.binary_dilation(bg,iterations=6)
    touch=nd.sum(near&(lb>0),lb,idx); creamy=nd.mean(cream,lb,idx)
    ext=okoli(o,bg); rim=((touch>150)&(creamy>.6))|(nd.mean(ext,lb,idx)>.6)
    obj=(fr>it.get('min',.5))&(area>it.get('area',60))&~rim
    for x,y in it.get('ano',[]): 
        if lb[y,x]: obj[lb[y,x]-1]=True
        else: print(n,'mimo buňku',x,y)
    for x,y in it.get('ne',[]):
        if lb[y,x]: obj[lb[y,x]-1]=False
    for p in it.get('ne_plocha',[]):
        for i in np.unique(lb[poly(p)]):
            if i and poly(p)[lb==i].mean()>.5: obj[i-1]=False
    for q in it.get('jiskry',[]): obj&=~(np.nan_to_num(nd.mean(poly(q),lb,idx))>.5)
    core=np.r_[False,obj][lb]
    for p in it.get('cely',[]): core|=poly(p)&~ext if it.get('orez',True) else poly(p)
    for p in it.get('oblast',[]): core|=nd.binary_opening(poly(p)&~ext,iterations=3)
    hid=skryto(n) if it.get('auto',True) else None
    auto=nd.binary_opening(grow(hid,3)&~ext&~bg,iterations=2) if hid is not None else None
    if auto is not None: core|=auto
    # tmavý obrys patřící předmětu: po tmavé ploše nejvýš T bodů od buňky; kde je tmavá i samotná sova, jen na šířku čáry
    tm=nd.binary_opening(l[...,0]<it.get('tmava',16),iterations=1)
    bl=lab(b)[...,0]; same=(np.abs(cv2.GaussianBlur(o,(0,0),1.2).astype(int)-cv2.GaussianBlur(b,(0,0),1.2)).max(2)<it.get('shodne',26))
    allow=nd.binary_dilation(tm,iterations=2)&~bg&~np.r_[False,rim][lb]
    owl=(lb>0)&~core; allow&=~owl
    m=core.copy(); t=it.get('T',T)
    dist=nd.distance_transform_edt(~core)
    allow&=(dist<=it.get('Tin',17))|~same
    g=core.copy()
    X=np.ones((3,3),bool)
    for i in range(int(t)+4): g=(nd.binary_dilation(g,X) if i%2 else nd.binary_dilation(g))&(allow|core)
    m=core|(g&(dist<=t))
    for p in it.get('bile',[]):
        hs=cv2.cvtColor(o.astype(np.float32)/255,cv2.COLOR_RGB2HSV); m|=isl_(poly(p)&(hs[...,1]<.12)&(hs[...,2]>.86))
    for p in it.get('tmave',[]): m|=poly(p)&(dk|allow|(lb==0))&~bg
    for p in it.get('pridat',[]): m|=poly(p)
    m=nd.binary_closing(np.pad(m,20),disk(3))[20:-20,20:-20]
    # vyplnit díry kromě vyjmenovaných
    holes=nd.binary_fill_holes(m)&~m; hl,hk=nd.label(holes)
    keep=set(hl[y,x] for x,y in it.get('dira',[]))-{0}
    ns=nd.mean(same,hl,np.arange(1,hk+1)) if hk else []; na=nd.sum(holes,hl,np.arange(1,hk+1)) if hk else []
    keep|={i+1 for i in range(hk) if ns[i]>.75 and na[i]>250 and not it.get('plne')}
    m=m|(holes&~np.isin(hl,list(keep)))
    r=it.get('otevrit',9)
    if r: m=grow(shrink(m,r),r)&m
    for p in it.get('ubrat',[]): m&=~poly(p)
    if it.get('jen'): m&=np.max([poly(p) for p in it['jen']],0)>0
    if it.get('jen') or it.get('bez_okoli'): m&=~ext
    # látka sovy ze zdroje by zůstala vínová i na jiném obleku: kde je sova vidět, z vrstvy zmizí, pod skrytou rukou ztmavne na barvu obrysu
    LATKA.pop(n,None)
    if it.get('oblek',True):
        t=nd.binary_opening(latka(o)&grow(latka(b),14)&m,iterations=3); q,c=nd.label(t); t=t&~np.r_[False,nd.sum(t,q,np.arange(1,c+1))<450][q]; t=grow(t,3)&m if t.any() else t
        vid=~grow(hid,4) if hid is not None else np.ones_like(t); m&=~(t&vid); LATKA[n]=t&~vid if META.get(n,{}).get('hand') else None
    m=smooth(m,it.get('hladit',2.0))
    q,c=nd.label(m); 
    if c: 
        s=nd.sum(m,q,np.arange(1,c+1)); m=np.isin(q,1+np.nonzero(s>it.get('kus',300))[0])
    PRIDANE[n]=(auto,same) if auto is not None else None
    return o,m,core,dk,lb,obj
PRIDANE={}; GLOW={}; LATKA={}
def layer4(n):
    """vrstva 4x: rgb s barvou protaženou zevnitř, alfa, lem"""
    o,m,core,dk,lb,obj=silhouette(n)
    inner=shrink(m,3.5)
    ix=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True)
    rgb=np.where((m&inner)[...,None],o,o[ix[0],ix[1]]).astype(np.float32)
    a=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8); it=ITEMS.get(n,{})
    if META.get(n,{}).get('hat') and PRIDANE.get(n):
        au,sm=PRIDANE[n]; hs=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2HSV); q=grow(au,4)&(hs[...,0]>318)&(hs[...,0]<358)&(hs[...,1]>.5)&(hs[...,2]>.26)
        if n not in('helma','vrtulka') : q=nd.binary_dilation(nd.binary_opening(q,iterations=2),iterations=3)&m; w=cv2.GaussianBlur(q.astype(np.float32),(0,0),1)[...,None]; rgb=rgb*(1-w)+np.array([61,11,30],np.float32)*w
    if LATKA.get(n) is not None:
        w=cv2.GaussianBlur((LATKA[n]&m).astype(np.float32),(0,0),1)[...,None]; rgb=rgb*(1-w)+np.array([61,11,30],np.float32)*w
    if it.get('telo'):
        w=cv2.GaussianBlur((~shrink(m,it['telo']-1)).astype(np.float32),(0,0),1)[...,None]; rgb=rgb*(1-w)+np.array([28,20,26],np.float32)*w
    for p,c in it.get('podsit',[]):
        q=smooth(poly(p),1)&m&~nd.binary_dilation(np.r_[False,obj][lb],iterations=6); w=cv2.GaussianBlur(q.astype(np.float32),(0,0),1)[...,None]; rgb=rgb*(1-w)+np.array(c,np.float32)*w
    for p in it.get('jiskry',[]):
        q=poly(p)&~m; bgc=np.median(np.concatenate([o[:12].reshape(-1,3),o[-12:].reshape(-1,3)]),0)
        dd=np.abs(o.astype(np.float32)-bgc).max(2); t=np.clip((dd-25)/110,0,1)*q; hi=nd.maximum_filter(np.where(q,dd,0),9)
        t=np.clip((dd-20)/np.maximum(hi*.8-20,25),0,1)*q*(hi>70); b=dd>=hi*.9
        ix=nd.distance_transform_edt(~(b&q&(hi>70)),return_distances=False,return_indices=True)
        q=None; u=t>a; rgb=np.where(u[...,None],o[ix[0],ix[1]].astype(np.float32),rgb); a=np.maximum(a,t)
    if it.get('zare'):
        c,k,sg=it['zare']; zd=ZARE_Z.get(n); z=m&(poly(zd) if zd else True); d=nd.distance_transform_edt(~z); dm=nd.distance_transform_edt(~m)
        g=k*np.exp(-np.maximum(d-R,0)/sg*np.maximum(d-R,0)/sg)*np.clip((dm-R+1.5)/3,0,1)*(1-np.clip(np.load('warp/_cut.npy')[...,3]/255,0,1))
        if n in('hulka','pochoden'):  # u čepice záře plynule mizí, ať pod jiným kloboukem nezůstane ostrý výřez
            g=g*np.clip(nd.distance_transform_edt(np.load('warp/_cut.npy')[...,3]<128)/50,0,1)
        g[g<.02]=0
        GLOW[n]=(g>.002)&(a<.02); n_=a+g*(1-a); rgb=np.where((n_>.001)[...,None],(rgb*a[...,None]+np.array(c,np.float32)*(g*(1-a))[...,None])/np.maximum(n_,.001)[...,None],rgb); a=n_
    return rgb,a,m,core,dk,lb,obj
ZARE_Z={'hulka':[(280,480),(530,480),(530,700),(280,720)],'pochoden':[(0,0),(700,0),(700,740),(0,740)],'lampion':[(200,600),(640,600),(640,1060),(200,1060)]}
def rim(m):
    d=nd.distance_transform_edt(~m); r=np.clip(R-d+.5,0,1).astype(np.float32); return cv2.GaussianBlur(r,(0,0),.8)
def down(rgb,a,size=(W//2,H//2)):
    p=cv2.resize(rgb*a[...,None],size,interpolation=cv2.INTER_AREA); q=cv2.resize(a,size,interpolation=cv2.INTER_AREA)
    c=cv2.resize(rgb,size,interpolation=cv2.INTER_AREA)
    return np.where(q[...,None]>.02,p/np.maximum(q,.02)[...,None],c),q
def rgba(rgb,a): return Image.fromarray(np.dstack([rgb,a*255]).round().clip(0,255).astype(np.uint8),'RGBA')
