// Exact cross-page references; never infer a property affiliation from a parent group alone.
(function(root){
  'use strict';
  const key=value=>String(value??'').normalize('NFKC').trim().toLocaleLowerCase('en-US').replace(/\s+/g,' ');
  // Existing tracker/plan display variants for these verified directory brands.
  const aliases={
    'LHI-BRD-00027':['Emblems'],
    'LHI-BRD-00264':['Rocco Forte'],
    'LHI-BRD-00066':['The Ritz-Carlton'],
    'LHI-BRD-00099':['Curio Collection']
  };
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
  function activePlans(data,day=today()){
    return (Array.isArray(data)?data:[]).filter(p=>p&&(!p.end||day<=p.end)&&/^[a-z0-9-]+$/.test(p.id))
      .map(p=>p.next&&day>=p.next.from?{...p,...p.next}:p);
  }
  function createIndex(data){
    const byId=new Map(),byName=new Map();
    for(const g of data?.groups||[])for(const b of g.brands||[]){
      if(b.recordKind==='operatingPlatform'||!/^LHI-BRD-\d+$/.test(b.id)||!/^LHI-GRP-\d+$/.test(g.id))continue;
      const names=[b.name,...(b.aliases||[]),...(aliases[b.id]||[])].filter(Boolean);
      const entry={id:b.id,groupId:g.id,name:b.name,group:g.name,names};
      byId.set(b.id,entry);
      for(const n of names){
        const k=key(n);
        if(!byName.has(k))byName.set(k,new Map());
        byName.get(k).set(b.id,entry);
      }
    }
    const exact=name=>{const found=byName.get(key(name));return found?.size===1?[...found.values()][0]:null};
    const matches=(brand,id)=>exact(brand)?.id===id;
    const plansFor=(entry,plans)=>activePlans(plans).filter(p=>p.groups?.includes(entry.groupId)&&p.brands?.some(n=>matches(n,entry.id)));
    return {exact,matches,byId,plansFor};
  }
  let cached;
  function load(){
    if(!cached){
      const data=path=>fetch(path,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(path);return r.json()});
      cached=Promise.all([data('data/brands.json'),data('data/memberships.json').catch(()=>[])]).then(([brands,plans])=>({index:createIndex(brands),plans:activePlans(plans)}));
      cached.catch(()=>{cached=null});
    }
    return cached;
  }
  const api={key,createIndex,activePlans,load,
    brandURL:e=>'brands.html?group='+encodeURIComponent(e.groupId)+'&brand='+encodeURIComponent(e.id),
    openingURL:e=>'index.html?brandId='+encodeURIComponent(e.id),
    planURL:p=>'memberships.html#'+encodeURIComponent(p.id)
  };
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HotelLinks=api;
})(globalThis);
