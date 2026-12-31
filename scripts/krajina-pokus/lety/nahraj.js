const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const [,,h,od,po,N,slozka,D]=process.argv;
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('html')?'text/html':f.endsWith('json')?'application/json':'image/webp'});r.end(b)})}).listen(0);
const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>console.log('CHYBA',e.message));
await p.goto(`http://localhost:${s.address().port}/let.html?h=${h}&d=${D||2}`);await p.evaluate(()=>window.hotovo);
fs.mkdirSync(slozka,{recursive:true});
for(let i=+od;i<+po;i++){const u=await p.evaluate(t=>{snimek(t);return cv.toDataURL('image/jpeg',.93)},i/(N-1));fs.writeFileSync(`${slozka}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
await b.close();s.close()})();
