from build import *
import build
# kde je v původní sově čepice: buňky nad obočím
o=BASES['_base']; dk=dark(o); bg=bgmask(o); lb,k=nd.label(nd.binary_opening(~dk&~bg))
hsv=cv2.cvtColor(o.astype(np.float32)/255,cv2.COLOR_RGB2HSV)
idx=np.arange(1,k+1); com=nd.center_of_mass(lb>0,lb,idx); area=nd.sum(lb>0,lb,idx)
vis=Image.fromarray((o*.5+120).astype(np.uint8)); d=ImageDraw.Draw(vis); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
for i in idx:
    if area[i-1]>300: d.text((com[i-1][1]-10,com[i-1][0]-10),str(i),fill=(0,0,0),font=f)
vis.save('cells-base.png')
CUT=np.load('warp/_cut.npy')[...,3]>128
rimc=(lb>0)&np.isin(lb,[i for i in idx if (nd.binary_dilation(bg,iterations=6)&(lb==i)).sum()>150])
print('lem buňky',np.unique(lb[rimc]))
Z=W/1100
P=lambda pts:poly([(x*Z,y*Z) for x,y in pts])
HATZ=P([(300,150),(950,150),(950,455),(880,530),(800,535),(760,512),(623,512),(480,512),(440,535),(370,530),(300,455)])
TUFT=P([(378,458),(425,492),(449,506),(470,512),(480,535),(440,560),(380,520)])|P([(868,458),(821,492),(797,506),(776,512),(766,535),(806,560),(866,520)])
HANDZ=P([(240,590),(400,590),(400,690),(410,752),(436,775),(442,830),(434,900),(400,965),(385,985),(330,915),(318,893),(303,886),(240,890)])
def keepmask(zone,drop,t=19):
    body=CUT&~rimc; edge=nd.binary_dilation(rimc,iterations=3)&~nd.binary_dilation(dk,iterations=0)
    kept=(lb>0)&~rimc&~np.isin(lb,drop)&~((lb>0)&zone&(area[np.maximum(lb,1)-1]<300))
    D=nd.distance_transform_edt(~kept)
    K=body&(~zone|(D<=t))
    if drop[0]==2: K|=TUFT&body
    K&=~np.isin(lb,drop)
    K=grow(shrink(K,5),5)&K; q,c=nd.label(K); s=nd.sum(K,q,np.arange(1,c+1)); K=np.isin(q,1+np.nonzero(s>3000)[0])
    lemk=CUT&~K&(nd.distance_transform_edt(~K)<=R+3)&(shrink(rimc,1.5)|(nd.binary_dilation(rimc,iterations=4)&(nd.distance_transform_edt(~K)<6))|(nd.binary_dilation(rimc,iterations=4)&(nd.distance_transform_edt(CUT)<5)))&~np.isin(lb,drop)
    m=K|lemk; m=smooth(m,1.5)|(~grow(zone,8))
    return cv2.GaussianBlur(m.astype(np.float32),(0,0),.8),K
HAT=[2,3,4,5,6,10]; HAND=[21,30,33,34]
out={}
for nme,dr,zz in(('cepice',HAT,HATZ),('ruka',HAND,HANDZ),('oba',HAT+HAND,HATZ|HANDZ)):
    a,K=keepmask(zz,dr); np.savez_compressed(f'mask/_{nme}.npz',a=a,K=K); out[nme]=a
c=np.load('warp/_cut.npy'); al=c[...,3:]/255; S=[]
for nme in out:
    x=np.ones((H,W,3))*np.array([255,0,255]); a=(al*out[nme][...,None]); x=x*(1-a)+c[...,:3]*out[nme][...,None]; Image.fromarray(x.clip(0,255).astype(np.uint8)).save(f'm-{nme}.png')
