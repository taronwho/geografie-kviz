from build import *
TARGET={'cervena':(206,40,44),'oranzova':(238,122,26),'zluta':(247,200,44),'zelena':(48,150,70),'modra':(44,104,212),'fialova':(138,70,194),'ruzova':(240,112,170),'cerna':(62,62,70)}
def ramp(x,a,b): return np.clip((x-a)/(b-a),0,1)
def rule(rgb,sp):
    hsv=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2HSV); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    if sp[0]=='hue':
        _,lo,hi,S,V=sp; w=(hi-lo)%360; off=np.abs((h-(lo+w/2)+180)%360-180)-w/2
        return (off<0)&(s>S)&(v>V)
def isl(m,n):
    q,c=nd.label(m); s=nd.sum(m,q,np.arange(1,c+1)); return m&~np.r_[False,s<n][q]
def split(n,rgb,m,core):
    """jistě barevné / jistě nebarevné body"""
    it=ITEMS[n]; g=cv2.bilateralFilter(rgb.astype(np.uint8),7,30,3)
    w=np.zeros(m.shape,bool)
    for sp in it['barva']: w|=rule(g,sp)
    outline=np.sqrt(((g.astype(np.float32)-np.array([61,11,30]))**2).sum(2))<34
    w=w&~outline&m
    for p in it.get('nebarvit',[]): w&=~poly(p)
    if it.get('barvit_jen'): w&=np.max([poly(p) for p in it['barvit_jen']],0)>0
    w=isl(w,it.get('ostrov',120)); w=~isl(~w,it.get('ostrov',120))&m
    return w
def recolor(rgb,w,m):
    C=shrink(w,2.2); N=shrink(~w,2.2)
    ic=nd.distance_transform_edt(~C,return_distances=False,return_indices=True); inn=nd.distance_transform_edt(~N,return_distances=False,return_indices=True)
    c=rgb[ic[0],ic[1]]; nn=rgb[inn[0],inn[1]]; U=~C&~N
    d=c-nn; t=np.clip(((rgb-nn)*d).sum(2)/np.maximum((d*d).sum(2),60),0,1)
    lb_=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2Lab); l=lb_[...,0]; mid=np.median(l[C]); out={}
    for k,tg in TARGET.items():
        T_=cv2.cvtColor(np.array(tg,np.float32).reshape(1,1,3)/255,cv2.COLOR_RGB2Lab)[0,0]
        new=np.where(l>mid,T_[0]+(l-mid)*.8*(100-T_[0])/max(100-mid,25),T_[0]+(l-mid)*.85); new=np.clip(new,6,99)
        gain=np.where(new<T_[0],np.power(np.clip(new/T_[0],0,1),.75),1-.75*np.clip((new-T_[0])/(100-T_[0]),0,1))
        full=np.clip(cv2.cvtColor(np.dstack([new,T_[1]*gain,T_[2]*gain]).astype(np.float32),cv2.COLOR_Lab2RGB),0,1)*255
        r=rgb.copy(); r[C]=full[C]; r[U]=(rgb+t[...,None]*(full[ic[0],ic[1]]-c))[U]
        out[k]=r.clip(0,255)
    return out
