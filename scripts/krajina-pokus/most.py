# konec pěšiny: v obrazu lesa stojí na mýtině přímo Soví les, masku určuje obrys jeho dvou stromů
from PIL import Image,ImageFilter,ImageDraw
import numpy as np
W,H=1836,3264; CX,CY,LK=.5,.56,.44
o=np.asarray(Image.open('o1.png').convert('RGB').resize((W,H),Image.LANCZOS)).astype(np.float32)
R,G,B=o[...,0],o[...,1],o[...,2]
g=Image.fromarray(((np.minimum(R,B)-G>15)*255).astype(np.uint8)).resize((W//2,H//2)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(5)).resize((W,H),Image.BICUBIC)
g=np.asarray(g).astype(np.float32)[...,None]/255
# pod Sovím lesem je v díře jen mlha původní malby
w4,h4=Image.open('i4.png').size; ref=Image.open('i4.png').convert('RGB').crop((round(.318*w4),round(.38*h4),round(.678*w4),round(.74*h4)))
fog=np.asarray(ref.resize((W//8,H//8),Image.BOX).filter(ImageFilter.GaussianBlur(7)).resize((W,H),Image.BICUBIC)).astype(np.float32)
base=o*(1-g)+fog*g
yy,xx=np.mgrid[0:H,0:W]; x=xx/W; y=yy/H
e=np.minimum(np.minimum(x,1-x)/.1,np.minimum(y,1-y)/.07).clip(0,1); e=e*e*(3-2*e)
Image.fromarray(np.dstack([base,e*255]).clip(0,255).astype(np.uint8)).save('demo/oblouk.webp',quality=90)
# maska v obrazu 2160 x 2712 (bod výřezu lesa = 1 px)
les=Image.open('demo/siroky-m.webp').convert('RGB'); w,h=les.size
def P(px,py): return (((px/584-CX)*W/(LK*W/1080)+w/2),((py/1038-CY)*H/(LK*W/1080)+h/2)) # souřadnice odečtené z náhledu 584 x 1038
pts=[(292,322),(232,340),(196,372),(180,420),(172,470),(172,560),(166,640),(166,700),(186,748),(232,768),(292,776),(352,768),(404,748),(424,700),(424,640),(420,560),(420,470),(414,420),(392,380),(350,345)]
m=Image.new('L',(w//4,h//4)); ImageDraw.Draw(m).polygon([(a/4,b/4) for a,b in (P(*p) for p in pts)],fill=255)
m=np.asarray(m.filter(ImageFilter.GaussianBlur(17)).resize((w,h),Image.BICUBIC)).astype(np.float32)/255
Image.fromarray(np.dstack([np.asarray(les),m*255]).astype(np.uint8)).save('demo/siroky-m2.webp',quality=90)
Image.fromarray(np.dstack([np.full((h//4,w//4,3),(70,132,136),np.uint8),np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize((w//4,h//4)))])).save('demo/zavoj.webp',quality=85)
n=Image.open('i4.png').convert('RGB').resize((1836,3245),Image.LANCZOS); n.save('demo/nitro.webp',quality=88)
# náhled
T=Image.fromarray(base.clip(0,255).astype(np.uint8)).convert('RGBA'); k=LK*W/1080; s=Image.open('demo/siroky-m2.webp').resize((round(w*k),round(h*k)),Image.LANCZOS)
L=Image.new('RGBA',(W,H)); L.paste(s,(round(CX*W-s.width/2),round(CY*H-s.height/2))); T.alpha_composite(L); T.convert('RGB').resize((876,1557)).save('ip.png')
