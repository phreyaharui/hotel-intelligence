'use strict';
const assert=require('node:assert/strict'),links=require('../crosslinks.js'),data=require('../data/brands.json'),plans=require('../data/memberships.json');
const index=links.createIndex(data);
const park=index.exact('Park Hyatt');
assert.equal(park.id,'LHI-BRD-00058');
assert.equal(links.brandURL(park),'brands.html?group=LHI-GRP-00011&brand=LHI-BRD-00058');
assert.equal(links.openingURL(park),'index.html?brandId=LHI-BRD-00058');
assert(index.plansFor(park,plans).some(p=>p.id==='hyatt'));
assert.equal(index.exact('The Ritz-Carlton').id,'LHI-BRD-00066');
assert.equal(index.exact('Emblems').id,'LHI-BRD-00027');
assert.equal(index.exact('品牌待公布'),null);
assert.equal(index.exact('Hilton（品牌待確認）'),null);
assert.equal(index.plansFor(park,[{id:'wrong',groups:[park.groupId],brands:['Andaz']}]).length,0);
assert.equal(index.plansFor(park,[{id:'wrong',groups:['LHI-GRP-00017'],brands:['Park Hyatt']}]).length,0);
assert.equal(index.plansFor(park,[{id:'old',groups:[park.groupId],brands:['Park Hyatt'],end:'2000-01-01'}]).length,0);
const ambiguous=links.createIndex({groups:[{id:'LHI-GRP-00001',name:'A',brands:[{id:'LHI-BRD-00001',name:'Example'}]},{id:'LHI-GRP-00002',name:'B',brands:[{id:'LHI-BRD-00002',name:'Example'}]}]});
assert.equal(ambiguous.exact('Example'),null);
const regions=['taiwan','japan','korea','asia','europe','mea','americas','oceania'];
const hotels=regions.flatMap(r=>require('../data/'+r+'.json')).filter(h=>!h.outOfScope);
let matched=0,withPlan=0;
for(const h of hotels){
 const e=index.exact(h.row[3]);if(!e)continue;matched++;
 assert(index.matches(h.row[3],e.id));
 if(index.plansFor(e,plans).length)withPlan++;
}
console.log('Exact brand coverage:',matched+'/'+hotels.length,'with an explicitly listed plan:',withPlan);
console.log('Cross-page link mapping and ambiguity tests passed');
