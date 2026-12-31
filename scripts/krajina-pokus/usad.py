from PIL import Image,ImageDraw,ImageFilter
import numpy as np
def dno(i):
    a=np.array(i)[...,3]>128; r=np.where(a.sum(1)>6)[0]; b=r[-1]; c=np.where(a[max(0,b-14):b+1].any(0))[0]; return b,c[0],c[-1]
for n,kde in dict(kachna='voda',labut='voda',cap='zem',holub='molo',zvonek='vetev',mlok='zem').items():
    t=Image.open(f'demo/hnizdo-{n}-5.webp').convert('RGBA'); b,l,r=dno(t)
    P=Image.new('RGBA',(640,640)); ox,oy=64,600-b
    if kde=='voda':
        a=np.array(t); rows=np.where((a[...,3]>128).any(1))[0]; h=rows[-1]-rows[0]; cut=int(rows[-1]-h*.2)
        oy=600-cut-20; sir=np.where(a[cut-6,:,3]>128)[0]; l,r=sir[0],sir[-1]; y=cut+oy
        od=t.crop((0,cut-150,512,cut)).transpose(Image.FLIP_TOP_BOTTOM); oa=np.array(od).astype(float); oa[...,3]*=.42*np.linspace(1,0,150)[:,None]**1.3; oa[...,:3]=oa[...,:3]*.5+np.array([25,70,95])*.5
        P.alpha_composite(Image.fromarray(oa.astype('uint8')).filter(ImageFilter.GaussianBlur(2)).crop((0,0,512,min(150,640-y))),(ox,y))
        m=np.array(t); yy,xx=np.mgrid[0:512,0:512]; hr=cut-10*(1-((xx-(l+r)/2)/((r-l)/2+1))**2).clip(-1,1)*-1-6
        m[...,3]=(m[...,3]*(hr-yy+1).clip(0,1)).astype('uint8'); P.alpha_composite(Image.fromarray(m),(ox,oy))
        V=Image.new('RGBA',(640,640)); d=ImageDraw.Draw(V)
        for k,(e,al) in enumerate([(14,190),(40,110),(66,60)]): d.arc((l+ox-e,y-16-k*5,r+ox+e,y+14+k*9),-8 if k==0 else 0,188 if k==0 else 180,fill=(205,235,240,al),width=4)
        P.alpha_composite(V.filter(ImageFilter.GaussianBlur(1.4)))
    else:
        s=Image.new('RGBA',(640,640)); m=(r-l)/2+(34 if kde!='vetev' else 6); c=(l+r)/2+ox
        ImageDraw.Draw(s).ellipse((c-m+14,582,c+m+14,614),fill=(12,20,6,215)); P.alpha_composite(s.filter(ImageFilter.GaussianBlur(9))); P.alpha_composite(t,(ox,oy))
    P.save(f'demo/r-{n}.webp',quality=92)
