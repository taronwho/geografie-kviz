from PIL import Image
import numpy as np
A='/home/user/geografie-kviz/.claude/worktrees/tempo/icons/hnizdo/'
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def save(im,m,n,w):
    im=im.convert('RGB').resize((w,round(w*im.height/im.width)),Image.LANCZOS);h=im.height
    Y,X=np.mgrid[0:h,0:w];im.putalpha(Image.fromarray((m(X/w,Y/h)*255).astype('uint8')));im.save('demo/'+n,quality=90)
save(Image.open('lk1.png'),lambda u,v:sm(0,.07,np.minimum(u,1-u))*sm(0,.05,np.minimum(v,1-v)),'lipa-kraj.webp',2160)
g=np.asarray(Image.open('ls1.png').convert('RGB').resize((1080,1920),Image.LANCZOS)).astype(float)
Y,X=np.mgrid[0:1920,0:1080];u=X/1080;v=Y/1920
# háj vedle kmene směrem ven tmavne do barvy louky, ať strom zdálky nesvítí
lum=g.mean(2)/255;side=sm(.33,.12,np.minimum(u,1-u))*sm(.24,.34,v)*sm(.63,.56,v)
k=1-side*np.clip(lum-.22,0,1)*1.15
im=Image.open('ls1.png').convert('RGB');K=np.asarray(Image.fromarray((k*255).clip(0,255).astype('uint8')).resize(im.size,Image.BICUBIC))[...,None]/255.
im=Image.fromarray((np.asarray(im)*K).astype('uint8'))
save(im,lambda u,v:sm(.02,.12,v)*sm(1,.9,v)*np.maximum(sm(.05,.27,np.minimum(u,1-u)),0),'lipa-okoli.webp',2160)
save(Image.open(A+'lipa-den.webp'),lambda u,v:sm(0,.05,np.minimum(u,1-u))*sm(0,.03,np.minimum(v,1-v)),'lipa-okraj.webp',1080)
import shutil;shutil.copy(A+'lipa-den.webp','demo/lipa-den.webp')
t=Image.open(A+'hnizdo-sykora-3.webp').convert('RGBA');m=Image.open(A+'hnizdo-sykora-3-scena.webp').convert('RGBA').split()[3].resize(t.size)
a=np.minimum(np.asarray(t)[...,3],np.asarray(m));t.putalpha(Image.fromarray(a));t.save('demo/lipa-mlade.webp',quality=92);print(t.size,t.getbbox())

shutil.copy('/home/user/geografie-kviz/.claude/worktrees/tempo/branding/krajina/krajina.webp','demo/krajina-cela.webp')
