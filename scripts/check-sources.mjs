import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url),'utf8'));
const hotels=['taiwan','japan','korea','asia','europe','mea','americas','oceania'].flatMap(read);
const data=read('brands');
const urls=[...new Set([...hotels.map(h=>h.row[6]),...data.groups.flatMap(g=>[g.source,...g.brands.map(b=>b.source),...(g.history||[]).map(h=>h.source)])].filter(x=>/^https?:\/\//i.test(x||'')))];
const results=[];let cursor=0;const busy=new Set();
async function worker(){while(true){let i=cursor++;if(i>=urls.length)return;const url=urls[i];let host;try{host=new URL(url).hostname}catch{results[i]={url,status:'invalid'};continue}
while(busy.has(host))await new Promise(r=>setTimeout(r,250));busy.add(host);
try{const res=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'HotelIntelligence-LinkAudit/1.0','Range':'bytes=0-1023'}});await res.body?.cancel();results[i]={url,finalUrl:res.url,http:res.status,status:res.ok?'reachable':[404,410].includes(res.status)?'review_missing':'review_access'};}catch(e){results[i]={url,status:'review_access',error:String(e.message)}}finally{busy.delete(host)}}}
await Promise.all(Array.from({length:6},worker));
writeFileSync('source-audit.json',JSON.stringify({checkedAt:new Date().toISOString(),total:urls.length,results},null,2));
console.log(JSON.stringify(results.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})));
