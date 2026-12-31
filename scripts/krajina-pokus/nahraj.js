const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,rez,q='',dir='sn']=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:+(process.env.DSF||1)});
await p.goto('file://'+__dirname+'/demo/index.html'+q);await p.waitForLoadState('load');await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
const T=rez.includes(',')?rez.split(',').map(Number):Array.from({length:+rez+1},(_,i)=>i/+rez);
for(let i=0;i<T.length;i++){await p.evaluate(t=>{snimek(t);return new Promise(r=>requestAnimationFrame(()=>r()))},T[i]);await p.screenshot({path:`${dir}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})()
