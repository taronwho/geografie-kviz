# Měřitelná kontrola hotových vrstev: python3 kontrola.py [id …] (bez id všechny doplňky). Výsledek zapíše do kontrola.json,
# meze hlídá tests/oblekani-vrstvy.test.js (i to, že kontrola patří k dnešním souborům).
#   zdroj  – podíl plochy předmětu (bez kraje 3 body), kde se vrstva liší od zdrojového obrázku
#   diry   – počet průhledných děr uvnitř předmětu, které ve zdroji neukazují sovu nebo pozadí a nejsou ve výčtu
#   mimo   – nejvyšší podíl bodů, které barevná varianta změnila mimo barvenou plochu (peří, obrys, kov, sklo)
#   barva  – nejmenší podíl barvené plochy, který se opravdu změnil
#   alfa   – největší rozdíl průhlednosti barevné varianty proti původní vrstvě
#   lem    – podíl neprůhledných bodů předmětu, pod kterými lem chybí
from slozit import *
from multiprocessing import Pool
import hashlib
OUT=IC+'doplnky/'
A=lambda f:np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
otisk=lambda f:hashlib.sha1(open(f,'rb').read()).hexdigest()[:10]
def one(n):
    cv2.setNumThreads(1); rgb,a,m,core,dk,lb,obj=layer4(n); it=ITEMS[n]; z=A(OUT+n+'.webp'); big=np.zeros((H//2,W//2),bool)
    src=cv2.resize(L(n).astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA); al=z[...,3]; ins=shrink(al>250,3)
    # místa vědomě překreslená (zbytky čepice, podsit, tmavý kraj kníru) se neporovnávají
    vy=np.abs(rgb-L(n)).max(2)>30; vy=cv2.resize((vy&shrink(m,6)).astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)>0
    if it.get('telo'): vy|=~shrink(al>250,8)
    d=np.abs(z[...,:3]-src).max(2)>48; r={'zdroj':round(float((d&ins&~vy).sum()/max(ins.sum(),1)),4)}
    q=nd.binary_fill_holes(al>128)&~(al>128); hl,k=nd.label(q); b=cv2.resize(BASES[base_for(n,L(n))].astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)
    bg=cv2.resize(nd.binary_dilation(okoli(L(n),bgmask(L(n))),iterations=3).astype(np.uint8),(W//2,H//2))>0; same=(np.abs(src-b).max(2)<40)|bg|(cv2.resize(latka(L(n)).astype(np.uint8),(W//2,H//2))>0)
    znam={hl[y//2,x//2] for x,y in it.get('dira',[])}; ubr=[cv2.resize(poly(p).astype(np.uint8),(W//2,H//2))>0 for p in it.get('ubrat',[])]
    r['diry']=sum(1 for i in range(1,k+1) if i not in znam and (hl==i).sum()>12 and same[hl==i].mean()<.6 and not any(u[hl==i].mean()>.5 for u in ubr))
    fs=[n+'.webp',n+'-lem.webp']
    if it.get('barva') and not META[n]['no']:
        P=split(n,rgb,m,core); w=np.max([p[0] for p in P],0)>0; g=grow(w,7)
        if n in GLOW: g|=grow(GLOW[n],4)
        g=cv2.resize(g.astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)>.02; c=cv2.resize(w.astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)>.98
        mi=ba=0; ba=1.; da=0
        for k_ in TARGET:
            f=f'{n}-{k_}.webp'; v=A(OUT+f); e=np.abs(v-z)[...,:3].max(2); vid=al>200; fs.append(f)
            mi=max(mi,float((e[vid&~g]>40).mean()) if (vid&~g).any() else 0); da=max(da,int(np.abs(v[...,3]-al).max()))
        for k_ in('modra','zelena','cerna'): ba=min(ba,1-float((np.abs(A(OUT+f'{n}-{k_}.webp')-A(OUT+f'{n}-ruzova.webp'))[...,:3].max(2)[c]<20).mean()))
        r.update(mimo=round(mi,4),barva=round(ba,3),alfa=da)
    le=A(OUT+n+'-lem.webp')[...,3]; r['lem']=round(float((le[al>250]<240).mean()),4) if not it.get('jiskry') else round(float((le[cv2.resize(m.astype(np.uint8),(W//2,H//2))>0]<200).mean()),4)
    r['otisk']=hashlib.sha1(''.join(otisk(OUT+f) for f in sorted(fs)).encode()).hexdigest()[:12]; r['kB']=round(os.path.getsize(OUT+n+'.webp')/1024,1)
    return n,r
if __name__=='__main__':
    cv2.setNumThreads(1); f=os.path.join(HERE,'kontrola.json'); ns=sys.argv[1:] or list(META)
    old=json.load(open(f)) if os.path.exists(f) and sys.argv[1:] else {}
    with Pool(3) as p:
        for n,r in p.imap_unordered(one,ns): old[n]=r; print(n,r,flush=True)
    json.dump(dict(sorted(old.items())),open(f,'w'),indent=1,ensure_ascii=False)
