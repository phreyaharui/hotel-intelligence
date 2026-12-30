'use strict';
const assert=require('node:assert/strict'),links=require('../crosslinks.js'),data=require('../data/brands.json'),plans=require('../data/memberships.json');
const index=links.createIndex(data);
const park=index.exact('Park Hyatt');
assert.equal(park.id,'LHI-BRD-00058');
assert.equal(links.brandURL(park),'brands.html?group=LHI-GRP-00011&brand=LHI-BRD-00058');
assert.equal(links.openingURL(park),'index.html?brandId=LHI-BRD-00058');
assert(index.plansFor(park,plans).some(p=>p.id==='hyatt'));
const nuo=index.byId.get('LHI-BRD-00245');
assert.equal(nuo.name,'NUO');
assert(index.plansFor(nuo,plans).some(p=>p.id==='discovery'));
for(const b of index.byId.values())if(b.groupId===nuo.groupId&&b.id!==nuo.id)
 assert(!index.plansFor(b,plans).some(p=>p.id==='discovery'),'NUO affiliation must not be inherited by sibling brands');
const sani=index.byId.get('LHI-BRD-00403'),ikos=index.exact('Ikos Resorts');
assert(index.plansFor(sani,plans).some(p=>p.id==='sani-rewards'));
assert(!index.plansFor(ikos,plans).some(p=>p.id==='sani-rewards'));
for(const [name,plan] of [['礁溪寒沐酒店 MU JIAO XI HOTEL','humble-life'],['寒居酒店 Humble Boutique Hotel','humble-life'],['Rocco Forte Hotels','rocco-forte-friends'],['COMO Metropolitan','como-club']])
 assert(index.plansFor(index.exact(name),plans).some(p=>p.id===plan),name+' '+plan);

// Removed comparables do not delete a hotel brand or marketing alliance.
assert(index.exact('漢來大飯店 Grand Hilai'),'Grand Hilai brand remains');
assert(!index.plansFor(index.exact('漢來大飯店 Grand Hilai'),plans).some(p=>p.id==='hilai-hs'));
assert(data.alliances.some(a=>a.name==='Relais & Châteaux'),'Relais & Châteaux alliance remains');
assert(!plans.some(p=>['hilai-hs','hotelday','relais'].includes(p.id)));
// CHECK group contains only the nine officially self-owned labels. The
// membership's roster also includes licensed hotels, not owned brands.
const checkGroup=data.groups.find(g=>g.id==='LHI-GRP-00097');
assert.equal(checkGroup.brands.length,9);
for(const b of checkGroup.brands)assert(index.plansFor(index.byId.get(b.id),plans).some(p=>p.id==='check-hotels'),b.name+' membership crosslink');
assert(!checkGroup.brands.some(b=>/永豐棧|礁溪麒麟|泊途|拓程/.test(b.name)));
assert(plans.find(p=>p.id==='check-hotels').brands.includes('礁溪麒麟'));
assert.equal(index.exact('The Ritz-Carlton').id,'LHI-BRD-00066');
assert.equal(index.exact('Emblems').id,'LHI-BRD-00027');
assert.equal(index.exact('品牌待公布'),null);
assert.equal(index.exact('Hilton（品牌待確認）'),null);
assert.equal(index.plansFor(park,[{id:'wrong',groups:[park.groupId],brands:['Andaz']}]).length,0);
assert.equal(index.plansFor(park,[{id:'wrong',groups:['LHI-GRP-00017'],brands:['Park Hyatt']}]).length,0);
assert.equal(index.plansFor(park,[{id:'old',groups:[park.groupId],brands:['Park Hyatt'],end:'2000-01-01'}]).length,0);
const ambiguous=links.createIndex({groups:[{id:'LHI-GRP-00001',name:'A',brands:[{id:'LHI-BRD-00001',name:'Example'}]},{id:'LHI-GRP-00002',name:'B',brands:[{id:'LHI-BRD-00002',name:'Example'}]}]});
assert.equal(ambiguous.exact('Example'),null);
const regions=['taiwan','japan','korea','china','asia','europe','mea','americas','oceania'];
const hotels=regions.flatMap(r=>require('../data/'+r+'.json')).filter(h=>!h.outOfScope);
let matched=0,withPlan=0;
for(const h of hotels){
 const e=index.exact(h.row[3]);if(!e)continue;matched++;
 assert(index.matches(h.row[3],e.id));
 if(index.plansFor(e,plans).length)withPlan++;
}
console.log('Exact brand coverage:',matched+'/'+hotels.length,'with an explicitly listed plan:',withPlan);
console.log('Cross-page link mapping and ambiguity tests passed');
