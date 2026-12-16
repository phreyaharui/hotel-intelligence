const fs=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm');
const els={};
const document={getElementById(id){return els[id]??={value:'',addEventListener(){},add(){},replaceChildren(){}}}};
const src=fs.readFileSync('brands.js','utf8');
const ctx=vm.createContext({document,Option:class{},fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('data/brands.json','utf8'))})});
vm.runInContext(src,ctx);
setImmediate(()=>{
 const {groups,categories,brandMarket,brandDetails,render,verifiedSegments}=vm.runInContext('({groups,categories,brandMarket,brandDetails,render,verifiedSegments})',ctx);
 const all=groups.flatMap(g=>g.brands);
 assert(all.length>0);
 let total=0;
 for(const [key] of categories){
  els.marketFilter.value=key;render();
  const listed=all.filter(b=>b.recordKind!=='operatingPlatform'&&brandMarket(b).key===key);
  const html=els.brandResults.innerHTML;
  assert.equal((html.match(/class="brand-entry"/g)||[]).length,listed.length,key);
  for(const b of listed)assert(html.includes(':brand:'+b.id+'"'),b.name);
  total+=listed.length;console.log(key,listed.length);
 }
 assert.equal(total,all.filter(b=>b.recordKind!=='operatingPlatform').length);
 for(const b of all){
  for(const chainScale of [null,'Luxury','Economy'])assert.equal(brandMarket({...b,chainScale}).key,brandMarket(b).key,b.name);
  const html=brandDetails(b,'test');
  if(b.chainScale)assert(html.includes(b.chainScale),b.name);
  if(!b.officialStarPositioning)assert(html.includes('未確認統一星等'),b.name);
 }
 for(const [id,[name,segment,url]] of Object.entries(verifiedSegments)){
  assert.equal(all.find(b=>b.id===id)?.name,name);
  assert(url.startsWith('https://'));
 }
 els.marketFilter.value='';
 for(const [name,key] of Object.entries({'Cheval Blanc':'ultra',Aman:'ultra',Novotel:'midscale',ibis:'economy',Folio:'midscale',Andaz:'multi',Courtyard:'other','Hyatt Place':'upscale','Park Plaza':'multi','Mitsui Garden Hotels':'upper-midscale','Mitsui Garden Hotels PREMIER':'upscale'})){
  const b=all.find(x=>x.name===name);assert.equal(brandMarket(b).key,key,name);
  els.brandSearch.value=name;render();assert(els.brandResults.innerHTML.includes(':brand:'+b.id+'"'),name);
 }
 console.log('Passed:',all.length,'records,',total,'filterable');
});