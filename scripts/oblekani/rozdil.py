import sys
from slozit import *
from multiprocessing import Pool
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
HM={k:np.load(f'mask/_{k}.npz')['a'] for k in('cepice','ruka','oba')}
def sova(n):
    q=META.get(n,{}); return q.get('mono',True),HM['cepice'] if q.get('hat') else HM['ruka'] if q.get('hand') else None
def one(n):
    cv2.setNumThreads(1)
    rgb,a,m,core,dk,lb,obj=layer4(n); o=L(n).astype(np.float32); bgc=np.median(o[:12].reshape(-1,3),0); mo,ma=sova(n)
    mo=base_for(n,L(n))=='_base'; ext=okoli(L(n),bgmask(L(n))); own=np.maximum(m,CA*(1 if ma is None else ma)>.5)>0; vn=nd.binary_dilation(ext&(~own|(nd.distance_transform_edt(~ext)<3)),iterations=2)
    c=compose([(rgb,a)],[rim(m)],bgc,mo,ma)
    d=np.abs(cv2.GaussianBlur(c,(0,0),2)-cv2.GaussianBlur(o,(0,0),2)).max(2)>38
    d&=~vn
    d=nd.binary_opening(d,iterations=4); q,k=nd.label(nd.binary_dilation(d,iterations=8)); s=nd.sum(d,q,np.arange(1,k+1)) if k else []
    big=[i+1 for i in range(k) if s[i]>150]
    cc=c.clip(0,255).astype(np.uint8).copy(); e=nd.binary_dilation(m,iterations=3)&~m; cc2=cc.copy()
    im=Image.fromarray(np.hstack([L(n),cc])); dr=ImageDraw.Draw(im); so=nd.find_objects(q)
    for i in big:
        sl=so[i-1]; x0,x1,y0,y1=sl[1].start,sl[1].stop,sl[0].start,sl[0].stop
        for X in(0,W): dr.rectangle([X+x0,y0,X+x1,y1],outline=(0,255,255) ,width=4)
    im=im.crop((0,120,2*W,1700)).resize((1200,590),Image.LANCZOS); T_=Image.new('RGB',(1200,620),(40,40,40)); T_.paste(im,(0,30)); ImageDraw.Draw(T_).text((4,3),f'{n} rozdílů {len(big)}: '+' '.join(f'{(so[i-1][1].start+so[i-1][1].stop)//2},{(so[i-1][0].start+so[i-1][0].stop)//2}' for i in big[:9]),font=f2,fill=(255,255,0))
    return T_
if __name__=='__main__':
    ns=sys.argv[2:]
    with Pool(3) as p: R_=p.map(one,ns,chunksize=1)
    S=Image.new('RGB',(2400,620*((len(R_)+1)//2)))
    for i,r in enumerate(R_): S.paste(r,(i%2*1200,i//2*620))
    S.save(sys.argv[1])
