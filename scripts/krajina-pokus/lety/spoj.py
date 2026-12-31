import cv2,numpy as np,json
H='/home/user/geografie-kviz/.claude/worktrees/tempo/icons/hnizdo/'
K='/tmp/claude-0/s/925896853019/scratchpad/krajina/'
C={}
def im(n):
    if n not in C: C[n]=cv2.imread(n if n[0]=='/' else K+n+'.png')
    return C[n]
def d(i):return H+i+'-den.webp'
R={'pravek':[('k2','pra2',.38,.18,.28),('pra2','pra3',.32,.37,.36),('pra3',d('domov-pravek'),.39,.39,.22)],
'sluj':[('k2','slu2',.41,.03,.28),('slu2','slu3',.30,.40,.40),('slu3',d('domov-sluj'),.39,.39,.22)],
'stit':[('k2','sti2',.43,0,.28),('sti2','sti3',.26,.03,.48),('sti3',d('domov-stit'),.39,.39,.22)],
'louka':[('k2','lou2',.17,.52,.28),('lou2','lou3',.38,.43,.24),('lou3',d('domov-louka'),.39,.39,.22)],
'nebesa':[('k2','neb2',.66,0,.28),('neb2','neb3',.3,0,.4),('neb3','nebA',.3895,.39,.221)],
'krmitko':[('k2','krmB',.26,0,.28),('krmB','krm3',.38,.38,.24),('krm3','krm1b',.45,.42,.14),('krm1b',d('krmitko'),.28,.28,.44)]}
out={}
for h,ls in R.items():
    out[h]=[]
    for p,c,x,y,w in ls:
        P=im(p);ph,pw=P.shape[:2]
        CW=360; s=CW/(w*pw); m=.06*w
        x0,y0=max(0,x-m),max(0,y-m);x1,y1=min(1,x+w+m),min(1,y+w+m)
        reg=P[int(y0*ph):int(y1*ph),int(x0*pw):int(x1*pw)]
        W2=round((x1-x0)*pw*s);H2=round((y1-y0)*ph*s);reg=cv2.cvtColor(cv2.resize(reg,(W2,H2),interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR),cv2.COLOR_BGR2GRAY)
        best=(-1,)
        for k in np.arange(.94,1.061,.005):
            t=cv2.cvtColor(cv2.resize(im(c),(round(CW*k),round(CW*k*16/9)),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)
            q=.12;a=t.shape;t=t[int(q*a[0]):int((1-q)*a[0]),int(q*a[1]):int((1-q)*a[1])]
            if t.shape[0]>reg.shape[0] or t.shape[1]>reg.shape[1]:continue
            r=cv2.matchTemplate(reg,t,cv2.TM_CCOEFF_NORMED);_,v,_,l=cv2.minMaxLoc(r)
            if v>best[0]:best=(v,x0+(l[0]-int(q*a[1]))/s/pw,y0+(l[1]-int(q*a[0]))/s/ph,w*k)
        v,bx,by,bw=best
        ok=v>.8 and abs(bx-x)<.03*w and abs(by-y)<.03*w and abs(bw-w)<.04*w
        print(h,c.split('/')[-1],round(v,3),'dx %.3f dy %.3f k %.3f'%((bx-x)/w,(by-y)/w,bw/w),'' if ok else '<<')
        out[h].append([c,bx,by,bw] if ok else [c,x,y,w])
json.dump(out,open(K+'let/spoj.json','w'))
