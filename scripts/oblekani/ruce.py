# Ruka v barvě peří starších podob: icons/doplnky/<id>-ruka-vek4.webp (šedá) a -ruka-vek5.webp (bílá). Předměty, které mají ruku nakreslenou
# ve vrstvě, ji mají hnědou. Tahle malá vrstva leží nad předmětem a obsahuje jen peří ruky, obrys i předmět zůstávají beze změny.
#   python3 ruce.py vse   nebo   python3 ruce.py mec hrnek   (ze stejné pracovní složky jako export.py)
from slozit import *
from multiprocessing import Pool
import hashlib,json
OUT=IC+'doplnky/'
# Bod uvnitř každé plošky peří ruky (plátno 1608 x 1772)
PERI={'hulka':[(536,1050),(464,1083),(419,1155),(586,1220),(480,1262)],'mec':[(450,1100),(550,1104),(419,1155),(585,1221),(462,1255)],
 'pochoden':[(444,1099),(419,1156),(590,1216),(493,1175),(459,1253)],'hrnek':[(551,1332)],'globus':[(361,1175),(401,1254),(569,1362)],
 'blesk':[(468,1082),(419,1155),(552,1333)],'kladivko':[(1147,1345)],'banka':[(504,980),(458,1089),(503,1273),(502,1332)],
 'magnet':[(388,1189),(569,1257),(377,1252),(382,1314)],'paleta':[(568,1322)],'plany':[(461,1330)],'popcorn':[(436,1348)],
 'pohar':[(477,1353),(633,1300)],'klic':[(445,1099),(419,1157),(574,1160),(482,1263)],'panev':[(470,1082),(420,1157),(551,1334)],
 'destnik':[(516,1052),(468,1183),(568,1382)],'konvalinky':[(529,1346)],'zmrzlina':[(656,1287),(464,1313)],
 'tuzka':[(510,996),(419,1155),(588,1162),(466,1257)],'lampion':[(455,1272),(458,1150),(445,1212)]}
OBRYS=np.array([61,11,30],np.float32)
# Jas hnědého peří: obrys, stín, plocha, odlesk; proti nim barvy ruky z icons/logo-vek4.webp a logo-vek5.webp
# (plocha se bere z každého předmětu zvlášť, zdroje mají hnědou různě tmavou)
JAS=lambda p:[28,p-24,p,200]
VEKY={4:[OBRYS,(120,118,125),(139,137,144),(200,195,204)],5:[OBRYS,(205,208,222),(233,237,242),(251,250,253)]}
def ruka(n):
    cv2.setNumThreads(1); rgb,a,*_=layer4(n); g=cv2.GaussianBlur(rgb,(0,0),1)
    ok=(np.sqrt(((g-OBRYS)**2).sum(2))>45)&(a>.9)&~dark(g.clip(0,255).astype(np.uint8)); lb,_=nd.label(nd.binary_opening(ok,iterations=1))
    ids=[lb[y,x] for x,y in PERI[n]]; assert all(ids),n
    w=np.isin(lb,ids); bila=grow(nd.binary_opening(rgb.min(2)>185,iterations=3),4)  # dým a jiné bílé věci, které se peří dotýkají
    w&=~bila; al=a*cv2.GaussianBlur((grow(w,4)&~bila).astype(np.float32),(0,0),1.2)
    jas=(rgb*np.array([.299,.587,.114],np.float32)).sum(2); plocha=float(np.median(jas[w]))
    for v,barvy in VEKY.items():
        c=np.dstack([np.interp(jas,JAS(plocha),[b[i] for b in barvy]) for i in range(3)]).astype(np.float32)
        z,q=down(c,al); rgba(z,np.where(q<.004,0,q)).save(f'{OUT}{n}-ruka-vek{v}.webp','WEBP',quality=84,alpha_quality=90,method=6)
    return n
# Měření z hotových souborů: barva plochy ruky proti ruce na logu podíl peří, které po složení zůstalo hnědé, a zásah do bílých věcí (dým)
def mereni(n):
    A=lambda f: np.asarray(Image.open(f).convert('RGBA')).astype(np.float32); z=A(OUT+n+'.webp'); r={}
    for v in VEKY:
        f=f'{n}-ruka-vek{v}.webp'; o=A(OUT+f); q=o[...,3]>250; j=o[q][:,:3]; plocha=np.median(j[j.sum(1)>330],0)
        l=A(f'{IC}logo-vek{v}.webp')[300:370,50:90]; l=l[l[...,3]>250][:,:3]; ruka_=np.median(l[l.sum(1)>330],0)
        c=z[...,:3]*(1-o[...,3:]/255)+o[...,:3]*o[...,3:]/255; w=o[...,3]>128
        r[f]={'rozdil':round(float(np.abs(plocha-ruka_).max()),1),'hneda':round(float(((c[...,0]-c[...,2]>45)&w).sum()/w.sum()),4),'mimo':round(float(((z[...,:3].min(2)>200)&w).sum()/w.sum()),4),'otisk':hashlib.sha1(open(OUT+f,'rb').read()).hexdigest()[:10]}
    return r
if __name__=='__main__':
    ns=sys.argv[1:]; ns=list(PERI) if ns==['vse'] else ns
    with Pool(3) as p:
        for n in p.imap_unordered(ruka,ns): print(n,flush=True)
    f=os.path.join(HERE,'ruce.json'); old=json.load(open(f)) if os.path.exists(f) else {}
    for n in ns: old.update(mereni(n))
    json.dump(dict(sorted(old.items())),open(f,'w'),indent=1)
