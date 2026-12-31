from PIL import Image,ImageDraw,ImageFilter,ImageEnhance,ImageOps
import numpy as np
I='/home/user/geografie-kviz/.claude/worktrees/tempo/icons/hnizdo/'
def t(sp):
    a=Image.open(I+f'hnizdo-{sp}-5.webp').convert('RGBA')
    m=Image.open(I+f'hnizdo-{sp}-5-scena.webp').convert('RGBA').split()[3].resize(a.size)
    al=np.minimum(np.array(a)[...,3],np.array(m));a.putalpha(Image.fromarray(al));return a.crop(a.getbbox())
W=1080;H=1920
def sc(n,pts,sx=.5):
    b=Image.open(n+'.png').convert('RGB').resize((W,H),Image.LANCZOS).convert('RGBA')
    for sp,x,y,s,kind,flip in sorted(pts,key=lambda p:p[2]):
        c=t(sp);h=int(s*W);c=c.resize((int(c.width*h/c.height),h),Image.LANCZOS)
        if flip:c=ImageOps.mirror(c)
        X=int(x*W-c.width/2);Y=int(y*H-h)
        if kind=='voda':
            k=int(h*.80);o=ImageOps.flip(c.crop((0,int(h*.35),c.width,k)));o.putalpha(o.split()[3].point(lambda v:int(v*.28)))
            yy=np.linspace(1,0,o.height)[:,None];o.putalpha(Image.fromarray((np.array(o.split()[3])*yy).astype(np.uint8)));o=o.filter(ImageFilter.GaussianBlur(3))
            b.alpha_composite(o,(X,Y+k));cc=c.crop((0,0,c.width,k));b.alpha_composite(cc,(X,Y))
            r=Image.new('RGBA',b.size);d=ImageDraw.Draw(r);d.ellipse((X+c.width*.02,Y+k-h*.05,X+c.width*.98,Y+k+h*.06),outline=(235,248,255,120),width=3);r=r.filter(ImageFilter.GaussianBlur(1.6))
            mm=np.array(r);mm[:Y+k,:,3]=0;b.alpha_composite(Image.fromarray(mm));continue
        s1=Image.new('RGBA',b.size);ImageDraw.Draw(s1).ellipse((X+c.width*.1,Y+h-h*.07,X+c.width*.95,Y+h+h*.05),fill=(20,25,15,120));b.alpha_composite(s1.filter(ImageFilter.GaussianBlur(h*.03)))
        b.alpha_composite(c,(X,Y))
    v=int(W*.82);l=int(sx*W-v/2);return b.crop((l,0,l+v,H)).convert('RGB').resize((780,1691))
if __name__=='__main__':
    a=sc('hory2',[('tucnak',.735,.505,.105,'',0),('dracek',.43,.505,.15,'',0),('wyverna',.24,.445,.15,'',0),('jednorozec',.30,.625,.19,'',0),('hipogryf',.62,.695,.2,'',1),('fenix',.392,.352,.085,'',0)],.5)
    c=sc('ryb2',[('labut',.55,.475,.13,'voda',0),('kachna',.40,.42,.085,'voda',0),('dudek',.285,.277,.07,'',0),('cap',.86,.415,.17,'',1),('mlok',.435,.563,.06,'',0),('slepice',.62,.675,.13,'',0),('pav',.36,.80,.2,'',0)],.585)
    o=Image.new('RGB',(1570,1691));o.paste(a,(0,0));o.paste(c,(790,0));o.save('usazeni.png')
