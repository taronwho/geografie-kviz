from build import *
TARGET={'cervena':(206,40,44),'oranzova':(238,122,26),'zluta':(247,200,44),'zelena':(48,150,70),'modra':(44,104,212),'fialova':(138,70,194),'ruzova':(240,112,170),'cerna':(62,62,70)}
def ramp(x,a,b): return np.clip((x-a)/(b-a),0,1)
def rule(rgb,sp):
    hsv=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2HSV); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    if sp[0]=='hue':
        _,lo,hi,S,V=sp; w=(hi-lo)%360; off=np.abs((h-(lo+w/2)+180)%360-180)-w/2
        return (off<0)&(s>S)&(v>V)
    r,bb=rgb[...,0]/255.,rgb[...,2]/255.
    if sp[0]=='dark':
        cold=(h>195)&(h<255)&(s<.72); return (v<.52)&((s<.42)|(v<.2)|cold)&~((h>320)&(s>.45)&(v>.12))&(v>(sp[1] if len(sp)>1 else .052))
    if sp[0]=='steel': return (s<np.where((h>190)&(h<240),.62,.42)-.03)&(v>.24)&(r-bb<.09)
    if sp[0]=='light': return (s<.22)&(v>.53)&(r-bb<sp[1]+.05)
    if sp[0]=='cream': return (r-bb>(sp[2] if len(sp)>2 else .07))&(v>.58)&(s<(sp[1] if len(sp)>1 else .58))
KOEF={'dark':(1.,.5),'light':(.8,1.25),'cream':(.8,1.25)}
def isl(m,n):
    q,c=nd.label(m); s=nd.sum(m,q,np.arange(1,c+1)); return m&~np.r_[False,s<n][q]
def split(n,rgb,m,core):
    """barvené plochy: seznam (body, koeficient světel, koeficient stínů)"""
    it=ITEMS[n]; g=cv2.bilateralFilter(rgb.clip(0,255).astype(np.uint8),7,30,3); out=[]; used=np.zeros(m.shape,bool)
    outline=np.sqrt(((g.astype(np.float32)-np.array([61,11,30]))**2).sum(2))<34
    outline&=(g.max(2)-g.min(2))>.42*g.max(2)
    zak=np.zeros(m.shape,bool)
    if PRIDANE.get(n) and it.get('zak',True):
        au,sm=PRIDANE[n]; zak|=nd.binary_opening(grow(au,3)&sm,iterations=2)
        if META[n]['hat']: zak[:690]=False
    for sp in it.get('barva',[]):
        w=rule(g,sp)&~outline&m&~used&~zak
        for p in it.get('nebarvit',[]): w&=~poly(p)
        if it.get('barvit_jen'): w&=np.max([poly(p) for p in it['barvit_jen']],0)>0
        k=it.get('ostrov',120); w=isl(w,k); w=~isl(~w,k)&m&~used
        if w.sum()>400: out.append((w,)+KOEF.get(sp[0],(.8,.85))); used|=w
    if it.get('telo'): out=[(smooth(shrink(m,it['telo']),3),)+KOEF['dark']]
    return out
def recolor(rgb,parts,m,n=None):
    out={k:rgb.copy() for k in TARGET}
    lb_=cv2.cvtColor((rgb/255).astype(np.float32),cv2.COLOR_RGB2Lab); l=lb_[...,0]
    for w,up,dn in parts:
        C=shrink(w,2.2); N=shrink(~w,2.2)
        if C.sum()<50: continue
        ic=nd.distance_transform_edt(~C,return_distances=False,return_indices=True); inn=nd.distance_transform_edt(~N,return_distances=False,return_indices=True)
        c=rgb[ic[0],ic[1]]; nn=rgb[inn[0],inn[1]]; U=~C&~N
        d=c-nn; t=np.clip(((rgb-nn)*d).sum(2)/np.maximum((d*d).sum(2),60),0,1); mid=np.median(l[C])
        for k,tg in TARGET.items():
            T_=cv2.cvtColor(np.array(tg,np.float32).reshape(1,1,3)/255,cv2.COLOR_RGB2Lab)[0,0]
            new=np.where(l>mid,T_[0]+(l-mid)*up*(100-T_[0])/max(100-mid,25),T_[0]+(l-mid)*dn); new=np.clip(new,6,99)
            gain=np.where(new<T_[0],np.power(np.clip(new/T_[0],0,1),.75),1-.75*np.clip((new-T_[0])/(100-T_[0]),0,1))
            full=np.clip(cv2.cvtColor(np.dstack([new,T_[1]*gain,T_[2]*gain]).astype(np.float32),cv2.COLOR_Lab2RGB),0,1)*255
            r=out[k]; r[C]=full[C]; r[U]=(r+t[...,None]*(full[ic[0],ic[1]]-c))[U]; out[k]=r.clip(0,255)
    if n in GLOW:
        for k,tg in TARGET.items(): out[k][GLOW[n]]=np.array(tg if k!='cerna' else (150,150,165),np.float32)*.8+51
    return out
