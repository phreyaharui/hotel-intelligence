import {readFile,readdir,writeFile} from "node:fs/promises";
import {buildIndex,reviewQueue,REGIONS} from "../lib/maintenance.mjs";
const args=process.argv.slice(2);
const today=args.find(a=>a.startsWith("--date="))?.slice(7)||new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Taipei"}).format(new Date());
const limit=Number(args.find(a=>a.startsWith("--limit="))?.slice(8)||20);
const entries=[];
for(const region of REGIONS){const path="data/upcoming/"+region+".json";entries.push({path,rows:JSON.parse(await readFile(path,"utf8"))});}
for(const folder of ["archive","historical"]){for(const name of (await readdir("data/"+folder)).sort()){if(!name.endsWith(".json"))continue;const path="data/"+folder+"/"+name;entries.push({path,rows:JSON.parse(await readFile(path,"utf8"))});}}
const result=buildIndex(entries),queue=reviewQueue(entries,today,{limit});
const serialized=JSON.stringify(result.index,null,2)+"\n";
if(args.includes("--write-index"))await writeFile("data/index.json",serialized);
else {const existing=JSON.parse(await readFile("data/index.json","utf8"));const canonical=x=>JSON.stringify(x,Object.keys(x).sort());const byId=new Map(existing.map(r=>[r.id,r]));if(existing.length!==result.index.length||byId.size!==existing.length||result.index.some(r=>canonical(JSON.parse(JSON.stringify(r)))!==canonical(byId.get(r.id)||{})))throw Error("Index mismatch; run with --write-index and review diff");}
console.log(JSON.stringify({summary:result.summary,warnings:result.warnings,queue},null,2));
