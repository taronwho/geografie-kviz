import sys
from build import *
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
# zdr.py out n:x0,y0,x1,y1 ...
R_=[]
for a in sys.argv[2:]:
    n,b=a.split(':'); x0,y0,x1,y1=map(int,b.split(',')); z=min(800/(x1-x0),760/(y1-y0))
    im=Image.fromarray(L(n)[y0:y1,x0:x1]).resize((int((x1-x0)*z),int((y1-y0)*z)),Image.LANCZOS); T_=Image.new('RGB',(800,800),(90,90,90)); T_.paste(im,(0,40)); d=ImageDraw.Draw(T_); d.text((4,4),n,font=f,fill=(255,255,0)); st=50 if z>1 else 100
    for x in range((x0//st+1)*st,x1,st): X=(x-x0)*z; d.line([(X,40),(X,48)],fill=(0,255,255)); d.text((X-14,50),str(x),font=f,fill=(0,255,255))
    for y in range((y0//st+1)*st,y1,st): Y=40+(y-y0)*z; d.line([(0,Y),(8,Y)],fill=(0,255,255)); d.text((10,Y-8),str(y),font=f,fill=(0,255,255))
    R_.append(T_)
S=Image.new('RGB',(2400,800*((len(R_)+2)//3)))
for i,r in enumerate(R_): S.paste(r,(i%3*800,i//3*800))
S.save(sys.argv[1])
