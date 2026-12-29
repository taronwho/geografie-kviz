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
def silhouette(n):
    it=ITEMS.get(n,{})
    o,b,dk,bg,lb,area,fr,d=cells(n)
    k=len(area); idx=np.arange(1,k+1)
    # lem zdroje: světlá oblast těsně u pozadí
    l=lab(o); cream=(l[...,0]>84)&(l[...,2]>12)&(l[...,2]<40)
    near=nd.binary_dilation(bg,iterations=6)
    touch=nd.sum(near&(lb>0),lb,idx); creamy=nd.mean(cream,lb,idx)
    rim=(touch>150)&(creamy>.6)
    obj=(fr>it.get('min',.5))&(area>it.get('area',60))&~rim
    for x,y in it.get('ano',[]): 
        if lb[y,x]: obj[lb[y,x]-1]=True
        else: print(n,'mimo buňku',x,y)
    for x,y in it.get('ne',[]):
        if lb[y,x]: obj[lb[y,x]-1]=False
    for p in it.get('ne_plocha',[]):
        for i in np.unique(lb[poly(p)]):
            if i and poly(p)[lb==i].mean()>.5: obj[i-1]=False
    core=np.r_[False,obj][lb]
    for p in it.get('cely',[]): core|=poly(p)
    # tmavý obrys patřící předmětu: po tmavé ploše nejvýš T bodů od buňky
    allow=(dk|nd.binary_dilation(dk,iterations=2))&~bg&~np.r_[False,rim][lb]
    owl=(lb>0)&~core; allow&=~owl
    m=core.copy(); t=it.get('T',T)
    dist=nd.distance_transform_edt(~core)
    g=core.copy()
    X=np.ones((3,3),bool)
    for i in range(int(t)+4): g=(nd.binary_dilation(g,X) if i%2 else nd.binary_dilation(g))&(allow|core)
    m=core|(g&(dist<=t))
    for p in it.get('tmave',[]): m|=poly(p)&(dk|allow|(lb==0))&~bg
    for p in it.get('pridat',[]): m|=poly(p)
    m=nd.binary_closing(np.pad(m,20),disk(3))[20:-20,20:-20]
    # vyplnit díry kromě vyjmenovaných
    holes=nd.binary_fill_holes(m)&~m; hl,hk=nd.label(holes)
    keep=set(hl[y,x] for x,y in it.get('dira',[]))-{0}
    m=m|(holes&~np.isin(hl,list(keep)))
    r=it.get('otevrit',9)
    if r: m=grow(shrink(m,r),r)&m
    for p in it.get('ubrat',[]): m&=~poly(p)
    m=smooth(m,it.get('hladit',2.0))
    q,c=nd.label(m); 
    if c: 
        s=nd.sum(m,q,np.arange(1,c+1)); m=np.isin(q,1+np.nonzero(s>it.get('kus',300))[0])
    return o,m,core,dk,lb,obj
def layer4(n):
    """vrstva 4x: rgb s barvou protaženou zevnitř, alfa, lem"""
    o,m,core,dk,lb,obj=silhouette(n)
    inner=shrink(m,3.5)
    ix=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True)
    rgb=np.where((m&inner)[...,None],o,o[ix[0],ix[1]]).astype(np.float32)
    a=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)
    return rgb,a,m,core,dk,lb,obj
def rim(m):
    d=nd.distance_transform_edt(~m); r=np.clip(R-d+.5,0,1).astype(np.float32); return cv2.GaussianBlur(r,(0,0),.8)
def down(rgb,a,size=(W//2,H//2)):
    p=cv2.resize(rgb*a[...,None],size,interpolation=cv2.INTER_AREA); q=cv2.resize(a,size,interpolation=cv2.INTER_AREA)
    c=cv2.resize(rgb,size,interpolation=cv2.INTER_AREA)
    return np.where(q[...,None]>.02,p/np.maximum(q,.02)[...,None],c),q
def rgba(rgb,a): return Image.fromarray(np.dstack([rgb,a*255]).round().clip(0,255).astype(np.uint8),'RGBA')
