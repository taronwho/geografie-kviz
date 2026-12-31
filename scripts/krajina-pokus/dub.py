from PIL import Image,ImageFilter
import numpy as np
from scipy import ndimage as nd
s=(1836,3264)
m=np.asarray(Image.open('kd.png').convert('RGB').resize(s,Image.LANCZOS)).astype(np.float32)
c=np.asarray(Image.open('k1.png').convert('RGB').resize(s,Image.LANCZOS)).astype(np.float32)
p=np.minimum(m[...,0],m[...,2])-m[...,1]           # purpurovost
a=1-np.clip((p-25)/(195-25),0,1)
lab,n=nd.label(a>.5); vel=nd.sum(a>.5,lab,range(1,n+1)); hl=lab==(1+int(np.argmax(vel))); 
a*=nd.binary_dilation(hl,iterations=4)
print('pozadi',np.median(m[100:200,1500:1700],(0,1)), 'krytí',a.mean())
# barva z ostré krajiny, u okrajů bez okolí: protáhnout barvu ze zcela krytých míst
jist=nd.binary_erosion(a>.97,iterations=1); i=nd.distance_transform_edt(~jist,return_distances=False,return_indices=True)
b=c[i[0],i[1]]; w=np.clip((a-.6)/.38,0,1)[...,None]; o=c*w+b*(1-w)
Image.fromarray(np.dstack([np.clip(o,0,255),a*255]).astype(np.uint8)).save('demo/dub.webp',quality=90)
d=Image.open('demo/dub.webp'); r=Image.open('k2.png').convert('RGBA').resize(s); r.alpha_composite(d); f=Image.new('RGBA',s,(200,220,240,255)); f.alpha_composite(d)
z=Image.new('RGB',(1500,1060)); z.paste(r.convert('RGB').resize((596,1060)),(0,0)); z.paste(f.convert('RGB').crop((0,1900,900,3264)).resize((700,1060)),(610,0)); z.save('dp.png')
