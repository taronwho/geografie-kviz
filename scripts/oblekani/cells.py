import sys,os,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE))
L=lambda n:np.asarray(Image.open(f'warp/{n}.png').convert('RGB'))
def lab(a): return cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_RGB2Lab)
BASES={k:L(k) for k in('_base','_nomono','_season') if os.path.exists(f'warp/{k}.png')}
def base_for(n,o):
    r={k:(np.abs(o.astype(int)-b).max(2)>40).mean() for k,b in BASES.items()}
    return min(r,key=r.get)
def dark(o):
    l=lab(o); return l[...,0]<17
def bgmask(o):
    bg=np.median(np.concatenate([o[:12].reshape(-1,3),o[-12:].reshape(-1,3)]),0)
    d=np.abs(o.astype(int)-bg).max(2)<22
    lb,_=nd.label(d); e=np.setdiff1d(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]),0)
    return np.isin(lb,e)
def okoli(o,bg):
    """pozadí a světlý lem zdroje souvisle od kraje"""
    l=lab(cv2.GaussianBlur(o,(0,0),1)); r=lab(np.array([254,225,177],np.uint8).reshape(1,1,3))[0,0]
    c=np.sqrt(((l-r)**2).sum(2))<15; e=nd.binary_dilation(bg,iterations=2)|c
    c2=e&~(bg|c); q,_=nd.label(bg|nd.binary_opening(e,iterations=1)); k=np.setdiff1d(np.unique(q[bg]),0); x=np.isin(q,k)
    return nd.binary_dilation(x,iterations=2)
def cells(n):
    o=L(n); b=BASES[base_for(n,o)]
    dk=dark(o); bg=bgmask(o)
    body=~dk&~bg&~okoli(o,bg); body=nd.binary_opening(body,iterations=1)
    lb,k=nd.label(body)
    d=np.abs(cv2.GaussianBlur(o,(0,0),1.5).astype(int)-cv2.GaussianBlur(b,(0,0),1.5)).max(2)
    idx=np.arange(1,k+1); area=nd.sum(body,lb,idx); fr=nd.mean(d>30,lb,idx)
    return o,b,dk,bg,lb,area,fr,d
if __name__=='__main__':
    for n in sys.argv[1:]:
        o,b,dk,bg,lb,area,fr,d=cells(n)
        vis=(o*.45+140).clip(0,255).astype(np.uint8)
        rng=np.random.RandomState(1)
        sel=np.r_[0,fr]; big=np.r_[0,area]>60
        ob=(sel>.5)&big; vis[ob[lb]]=(o[ob[lb]]*.4+np.array([0,200,90])*.6)
        mid=(sel>.12)&(sel<=.5)&big; vis[mid[lb]]=(o[mid[lb]]*.4+np.array([255,60,200])*.6)
        im=Image.fromarray(vis); dr=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
        for i,sl in enumerate(nd.find_objects(lb),1):
            if area[i-1]>400 and (sel[i]>.05):
                cy,cx=nd.center_of_mass(lb[sl]==i); dr.text((sl[1].start+cx-10,sl[0].start+cy-8),f'{i}',fill=(0,0,0),font=f)
        im.save(f'cells-{n}.png'); print(n,base_for(n,o))
