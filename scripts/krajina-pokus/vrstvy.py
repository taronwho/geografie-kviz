from PIL import Image,ImageDraw,ImageFilter
import numpy as np
I='/home/user/geografie-kviz/.claude/worktrees/tempo/icons/hnizdo/'
def lf(a,r): return np.asarray(Image.fromarray(a).resize((a.shape[1]//8,a.shape[0]//8),Image.BOX).filter(ImageFilter.GaussianBlur(r)).resize((a.shape[1],a.shape[0]),Image.BICUBIC)).astype(np.float32)
def sladit(detail,ref):   # barvy podrobného záběru podle krajiny (jen velké plochy)
    d=np.asarray(detail); r=np.asarray(ref.resize(detail.size,Image.BICUBIC))
    return np.clip(d+(lf(r,6)-lf(d,6)),0,255).astype(np.uint8)
def okraj(w,h,m):         # měkký okraj vrstvy
    x=np.minimum(np.arange(w),np.arange(w)[::-1])/(m*w); y=np.minimum(np.arange(h),np.arange(h)[::-1])/(m*w)
    s=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1)); return np.minimum(s(x)[None,:],s(y)[:,None])
if __name__=='__main__':
    k=Image.open('k2.png').convert('RGB'); k.resize((2160,3840),Image.LANCZOS).save('demo/krajina.jpg',quality=92)
    sx=3060/1168; sy=5440/2064
    ref=k.crop(tuple(round(v) for v in (648*sx,639*sy,1068*sx,1381*sy)))
    g=Image.open('g1.png').convert('RGB').resize((1620,2880),Image.LANCZOS); a=sladit(g,ref)
    f=1620/3060
    P=[(1400,2040),(1310,2090),(1260,2150),(1225,2240),(1190,2350),(1178,2480),(1160,2600),(1120,2700),(1097,2800),(1092,2950),(1096,3100),(1097,3250),(1110,3380),(1150,3500),(1220,3640),(1700,3640),(1735,3450),(1765,3330),(1780,3200),(1785,3050),(1775,2850),(1760,2650),(1745,2500),(1722,2400),(1690,2230),(1660,2110),(1600,2040),(1500,2028)]
    m=Image.new('L',(3240,5760)); ImageDraw.Draw(m).polygon([(x*f*2,y*f*2) for x,y in P],fill=255)
    m=np.asarray(m.resize((1620,2880),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255
    y=np.arange(2880)[:,None]; dole=np.clip((3560*f-y)/((3560-3230)*f),0,1); dole=dole*dole*(3-2*dole)
    dira=m*dole
    al=okraj(1620,2880,.16)
    Image.fromarray(np.dstack([a,(np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15))))])).resize((810,1440),Image.LANCZOS).save('demo/vnitrek.webp',quality=88)
    import os
    if os.path.exists('h5.png'):
        X0,Y0,X1,Y1=[round(q*f) for q in (820,1700,2080,3940)]
        g5=Image.open('h5.png').convert('RGB').resize((1530,2720),Image.LANCZOS); a5=sladit(g5,Image.fromarray(a).crop((X0,Y0,X1,Y1)))
        d5=np.asarray(Image.fromarray((dira*255).astype(np.uint8)).crop((X0,Y0,X1,Y1)).resize((1530,2720),Image.BICUBIC))/255.
        Image.fromarray(np.dstack([a5,(okraj(1530,2720,.12)*(1-d5)*255).astype(np.uint8)])).save('demo/brana2.webp',quality=88)
    if os.path.exists('r1.png'):
        w0,h0=k.size; rf=k.crop((round(.05*w0),round(.35*h0),round(.45*w0),round(.75*h0)))
        r1=Image.open('r1.png').convert('RGB').resize((1836,3264),Image.LANCZOS)
        Image.fromarray(np.dstack([sladit(r1,rf),(okraj(1836,3264,.12)*255).astype(np.uint8)])).save('demo/rybnik.webp',quality=88)
    Image.fromarray(np.dstack([a,(al*(1-dira)*255).astype(np.uint8)])).save('demo/brana.webp',quality=90)
    # krajina s otvorem na stejném místě
    K=Image.open('demo/krajina.jpg'); s=2160/1168; box=(round(648*s),round(639*3840/2064),round(1068*s),round(1381*3840/2064))
    d=Image.fromarray((dira*255).astype(np.uint8)).resize((box[2]-box[0],box[3]-box[1]),Image.LANCZOS)
    A=Image.new('L',K.size,255); A.paste(Image.eval(d,lambda v:255-v),box[:2]); K.putalpha(A); K.save('demo/krajina.webp',quality=88)
    # záře uvnitř brány = původní malba otvoru
    for n in ('sovi-les-den','sovi-les-siroky-den'): Image.open(I+n+'.webp').save('demo/'+n+'.webp',quality=92)
