import cv2,numpy as np,json,sys
from PIL import Image
exec(open('spoj.py').read().split('out={}')[0])
R['krmitko'][2]=('krm3','krm5',.4417,.3856,.2486);R['krmitko'][3]=('krm5',d('krmitko'),.39,.39,.22)
J={}
for h,ls in R.items():
    J[h]=[['k2.webp',0,0,1]]
    prev=im('k2')
    for n,(p,c,x,y,w) in enumerate(ls):
        last=n==len(ls)-1
        CW,CH=(1620,2880) if c in('krm3','krmB') else (1080,1920)
        a=cv2.resize(im(c),(CW,CH),interpolation=cv2.INTER_AREA).astype(np.float32)
        ph,pw=prev.shape[:2]
        reg=cv2.resize(prev[int(y*ph):int((y+w)*ph),int(x*pw):int((x+w)*pw)],(CW,CH)).astype(np.float32)
        yy,xx=np.mgrid[0:CH,0:CW];e=np.minimum(np.minimum(xx,CW-1-xx)/CW,np.minimum(yy,CH-1-yy)/CH)
        rng=np.random.default_rng(1);nz=cv2.resize(rng.random((24,14)).astype(np.float32),(CW,CH),interpolation=cv2.INTER_CUBIC)-.5
        sm=lambda a0,b0,v:(lambda t:t*t*(3-2*t))(np.clip((v-a0)/(b0-a0),0,1))
        al=sm(.004,.14 if last else .13,e+nz*.05*sm(0,.05,e))
        # barvy u okraje podle vnější vrstvy, uprostřed beze změny
        s=(0,0);k=60
        df=cv2.GaussianBlur(cv2.resize(reg-a,(270,480)),s,k/4);df=cv2.resize(df,(CW,CH))
        if last: Image.fromarray(a[...,::-1].round().astype(np.uint8)).save(h+'-cely.webp',quality=86)
        if h=='louka' and n==1:
            q=np.clip(a+df,0,255);Image.fromarray(np.dstack([q[...,::-1],al*255]).round().astype(np.uint8),'RGBA').save('louka-2dal.webp',quality=84,alpha_quality=80)
        a=np.clip(a+df*(1-sm(.0,.3,e))[...,None],0,255)
        nm=f'{h}-{n+1}.webp'
        rgba=np.dstack([a[...,::-1],al*255]).round().astype(np.uint8)
        Image.fromarray(rgba,'RGBA').save(nm,quality=84,method=4,alpha_quality=80)
        if last and h=='louka':
            al2=al*sm(.40,.56,yy/CH+nz*.06);Image.fromarray(np.dstack([a[...,::-1],al2*255]).round().astype(np.uint8),'RGBA').save('louka-bez.webp',quality=84,alpha_quality=80)
        J[h].append([nm,x,y,w])
        # poslední: ostrý plný obraz pro samotné hnízdo
        prev=im(c)
Image.open(K+'k2.png').convert('RGB').resize((1800,3200),Image.LANCZOS).save('k2.webp',quality=86)
json.dump(J,open('vrstvy.json','w'))
