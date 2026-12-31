import sys
from PIL import Image,ImageFilter
import numpy as np
W,H=1836,3245
i=Image.open(sys.argv[1]).convert('RGB').resize((W,H),Image.LANCZOS); a=np.asarray(i).astype(np.float32)
yy,xx=np.mgrid[0:H,0:W]; X=xx/W; Y=yy/H
cx,cy=.503,.52; rx,ry=.115,.155
# otvor do ztracena: superelipsa mezi vzdálenými kmeny
r=(np.abs((X-cx)/rx)**2.6+np.abs((Y-cy)/ry)**2.6)**(1/2.6)
t=np.clip((1.28-r)/.5,0,1); m=t*t*(3-2*t)
Image.fromarray(np.dstack([a,(1-m)*255]).astype(np.uint8)).save('demo/nitro.webp',quality=88)
# mlha v otvoru: rozmazaný střed téhož obrazu
b=i.resize((W//4,H//4)).filter(ImageFilter.GaussianBlur(9)); 
box=[round(v/4) for v in ((cx-.19)*W,(cy-.24)*H,(cx+.19)*W,(cy+.24)*H)]
b.crop(box).resize((560,round(560*(box[3]-box[1])/(box[2]-box[0]))),Image.BICUBIC).save('demo/mlha.webp',quality=90)
s=Image.open('demo/sovi-les-siroky-den.webp').convert('RGB'); s.paste(Image.open('demo/sovi-les-den.webp').convert('RGB'),(540,124))
# nahoře a dole navazuje zrcadlově listí a tráva, aby obraz při dojezdu nikde nekončil hranou
q=np.asarray(s)[124:2036]; q=np.concatenate([q[1:401][::-1],q,q[-401:-1][::-1]]); hh,n=q.shape[:2]
f=lambda n,m:(lambda g:g*g*(3-2*g))(np.clip(np.minimum(np.arange(n),np.arange(n)[::-1])/m,0,1))
Image.fromarray(np.dstack([q,(f(n,367)[None,:]*f(hh,330)[:,None]*255).astype(np.uint8)])).save('demo/siroky-m.webp',quality=90)
