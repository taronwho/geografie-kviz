from barvy import *
import importlib,os
cut=np.load('warp/_cut.npy'); CA=np.clip(cut[...,3]/255,0,1); CR=np.where(CA[...,None]>.02,cut[...,:3]/np.maximum(CA,.02)[...,None],0)
def nomono():
    b=BASES['_nomono'].astype(np.float32); d=np.abs(b-BASES['_base']).max(2)>3
    r=CR.copy(); d=nd.binary_dilation(d,iterations=2); r[d]=b[d]; return r
NMR=nomono()
IC='/home/user/geografie-kviz/.claude/worktrees/oblekani/icons/'
def hide(f):
    a=np.asarray(Image.open(IC+f).convert('RGBA'))[...,3]; X0=.34/1.56*W; Y0=.26*320/(1.56*258)*W; w=round(W/1.56); h=round(w*320/258)
    z=np.full((H,W),255,np.uint8); z[round(Y0):round(Y0)+h,round(X0):round(X0)+w]=cv2.resize(a,(w,h),interpolation=cv2.INTER_LINEAR); return z/255.
def over(dst,rgb,a): return dst*(1-a[...,None])+rgb*a[...,None]
def compose(layers,rims,bg,mono=True,mask=None):
    c=np.ones((H,W,3),np.float32)*np.array(bg,np.float32)
    for r in rims: c=over(c,RIM,r)
    c=over(c,CR if mono else NMR,CA*(1 if mask is None else mask))
    for rgb,a in layers: c=over(c,rgb,a)
    return c
