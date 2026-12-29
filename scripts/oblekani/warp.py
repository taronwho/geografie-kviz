import sys,os,glob,importlib.util,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image
# Zdroje branding/doplnky/<id> zarovnané na plátno 1608 × 1772 (sova + okraje): python3 warp.py [id …], výsledek do ./warp
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.makedirs('warp',exist_ok=True); os.makedirs('mask',exist_ok=True)
sp=importlib.util.spec_from_file_location('acc',R+'/scripts/owl-accessories.py');acc=importlib.util.module_from_spec(sp);sp.loader.exec_module(acc)
W,H=1608,1772
cv2.setNumThreads(1)
base=acc.load_base(); fr=acc.logo_frame(base); x0,y0,w,h=fr; w=258*h/320
s=1.56*w/W
M=np.array([[s,0,x0-.34*w+s/2-.5],[0,s,y0-.26*h+s/2-.5]],np.float64) # canvas->base
bg=acc.owl_bbox(base)[4]
def comp(m):  # canvas->img
    return np.hstack([m[:,:2]@M[:,:2],(m[:,:2]@M[:,2]+m[:,2])[:,None]]).astype(np.float64)
def warp(img,m,bv=None):
    k=np.sqrt(abs(np.linalg.det(m[:,:2])))
    return cv2.warpAffine(img,m,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
def one(f):
    n=os.path.splitext(os.path.basename(f))[0]
    b=nomono if n in acc.NO_MONOCLE or n in NM2 else base
    if f.endswith('.png'):
        img,al=acc.load_png(f,bg); ref,to_ref,_=acc.season_reference(nomono,bg)
        t=acc.refine_to(ref,img,cv2.invertAffineTransform(acc.sift_map(img,ref))); m=acc.compose(t,to_ref)
        np.save(f'warp/{n}-alpha.npy',warp(al.astype(np.float32),comp(m)))
    else:
        img=np.asarray(Image.open(f).convert('RGB')); m=acc.align_map(b,img,hat=n in acc.HAND or n in acc.WIDE)
        # doladění jen podle shodných míst
        bb=b
        for _ in range(2): m=acc.refine_to(bb,img,m)
    o=warp(img,comp(m)); Image.fromarray(o).save(f'warp/{n}.png')
    r=np.asarray(Image.open('warp/_nomono.png' if b is nomono else 'warp/_base.png')).astype(int)
    d=np.abs(o.astype(int)-r).max(2); print(n,img.shape[0],'podil rozdilu',round((d>40).mean()*100,2),np.round(m,3).tolist(),flush=True)
NM2=set()
nomono,_=acc.monocle_free(base,fr)
if __name__=='__main__':
    Image.fromarray(warp(base,M)).save('warp/_base.png');Image.fromarray(warp(nomono,M)).save('warp/_nomono.png')
    cut=np.asarray(Image.open(acc.CUT).convert('RGBA'))
    big=np.zeros(base.shape[:2]+(4,),np.uint8); big[y0:y0+h,x0:x0+fr[2]]=cut
    a=big[...,3:].astype(np.float32)/255; pm=np.dstack([big[...,:3]*a,a*255]); 
    np.save('warp/_cut.npy',warp(pm.astype(np.float32),M))
    acc.season_reference(nomono,bg); Image.fromarray(warp(acc.SEASON_REF[2],M)).save('warp/_season.png')
    fs=sorted(glob.glob(acc.SRC+'/*'))
    if sys.argv[1:]: fs=[f for f in fs if os.path.splitext(os.path.basename(f))[0] in sys.argv[1:]]
    with Pool(3) as p: list(p.imap_unordered(one,fs))
