import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(name, 'utf8');
const plans = JSON.parse(read('data/memberships.json'));
const groupIds = new Set(JSON.parse(read('data/brands.json')).groups.map(g=>g.id));
const validDay=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&new Date(x).toISOString().slice(0,10)===x;
const ids = new Set();
const designs = new Set();
const uniqueGroups = new Set();
const text = x => typeof x==='string' && x.trim().length>0;
let tiers=0, references=0;
assert.ok(plans.length>1,'Need two plans for comparison');
for (const p of plans) {
  assert(/^[a-z][a-z0-9-]*$/.test(p.id) && !ids.has(p.id),'Bad or duplicated ID '+p.id);
  ids.add(p.id);
  const art=p.artwork;
  assert(art && text(art.title) && text(art.story) && !designs.has(art.title),p.id+' card story');
  designs.add(art.title);
  assert(Array.isArray(art.urls) && art.urls.length>0 && art.urls.length<=2,p.id+' story sources');
  for (const href of art.urls){
    const url=new URL(href);
    assert(url.protocol==='https:' && !url.username && !url.password && !url.port,p.id+' story source');
  }
  assert(['集團會員','付費會籍','聯盟會員'].includes(p.kind),'Unknown type '+p.id);
  assert([p.name,p.owner,p.summary,p.period,...p.notes,...p.brands,...p.aliases].every(text),p.id);
  assert(p.brands.length && p.notes.length && p.sources.length,p.id);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(p.checked) && new Date(p.checked).toISOString().slice(0,10)===p.checked,p.id);
  if(p.end)assert(validDay(p.end)&&p.end>=p.checked,p.id+' end date');
  for(const variant of p.next?[p,p.next]:[p]){
    assert([variant.booking,variant.renewal,variant.period,variant.summary].every(text),p.id+' booking and validity');
    if(p.rooms!==undefined||variant.rooms!==undefined)assert(text(variant.rooms),p.id+' room and guest rules');
    if(variant.changes)assert(Array.isArray(variant.changes)&&variant.changes.length&&variant.changes.every(text),p.id+' announcement');
  }
  if(p.next){
    const next=p.next;
    assert(validDay(next.from)&&next.from>p.checked&&(!p.end||next.from<=p.end),p.id+' transition');
    assert(next.notes?.length && next.notes.every(text) && next.tiers?.length,p.id+' future terms');
    assert.equal(new Set(next.tiers.map(t=>t.name)).size,next.tiers.length);
    for(const t of next.tiers){
      assert([t.name,t.requirement,t.earn].every(text),p.id+' future tier');
      for(const k of ['breakfast','lounge','upgrade','checkout'])assert.equal(typeof t[k],'string',p.id+' future '+k);
    }
  }
  assert(p.featured===0 && p.tiers[0],'Default to entry tier: '+p.id);
  assert.equal(new Set(p.tiers.map(t=>t.name)).size,p.tiers.length,'Duplicate tier '+p.id);
  assert.equal(new Set(p.groups).size,p.groups.length);
  if(p.alliance) assert(JSON.parse(read('data/brands.json')).alliances.some(a=>a.name===p.alliance),p.alliance);
  for (const g of p.groups) {
    assert(groupIds.has(g),'Unknown group '+g);
    uniqueGroups.add(g);
  }
  for(const t of p.tiers){
    assert([t.name,t.requirement,t.earn].every(text),p.id+' '+t.name);
    for (const k of ['breakfast','lounge','upgrade','checkout']) assert.equal(typeof t[k],'string',p.id+' '+k);
    tiers++;
  }
  for (const s of p.sources) {
    const url=new URL(s.url);
    assert(text(s.label) && url.protocol==='https:' && !url.username && !url.password && !url.port,p.id+' source');
    references++;
  }
}
// The separate editorial file must not change benefit audit hashes.
const stories=JSON.parse(read('data/loyalty-stories.json'));
const storyIds=new Set();
let namingCount=0;
for(const story of stories){
  assert(ids.has(story.id)&&!storyIds.has(story.id),'Unknown or repeated editorial plan: '+story.id);
  storyIds.add(story.id);
  assert(text(story.caption)&&text(story.history)&&validDay(story.checked),story.id+' heritage');
  if(story.naming!==undefined){assert(text(story.naming),story.id+' naming');namingCount++;}
  assert(story.sources?.length>0&&story.sources.length<=4,story.id+' story sources');
  for (const source of story.sources) {
    const url=new URL(source.url);
    assert(text(source.label)&&url.protocol==='https:'&&!url.username&&!url.password&&!url.port,story.id+' heritage source');
  }
}
const archived=JSON.parse(read('audit/2026-12-24/membership-archive.json'));
const reviewLedger=JSON.parse(read('.github/review/memberships.json'));
for(const id of ['hilai-hs','hotelday','relais']){
  assert(!ids.has(id)&&!storyIds.has(id)&&!Object.hasOwn(reviewLedger,id),id+' archived');
  const record=archived.records.find(r=>r.plan.id===id);
  assert(record&&text(record.reason)&&record.plan.tiers.length&&record.story?.id===id&&record.lastReview?.hash,id+' complete archive');
}
const check=plans.find(p=>p.id==='check-hotels');
assert.equal(check.tiers.length,5);
assert.deepEqual(check.tiers.map(t=>t.requirement),['免費加入','3 晚','5 晚','10 晚','20 晚']);
assert.deepEqual(check.tiers.map(t=>t.name),['普卡','銀卡','金卡','白金卡','鑽石卡']);
assert(check.tiers.every(t=>!t.breakfast&&!t.lounge&&!t.upgrade));
assert(check.renewal.includes('2027/2/28')&&check.renewal.includes('2028/2/29'));
assert(storyIds.has('check-hotels'));

const maxx=plans.find(p=>p.id==='maxx-royalty');
assert.deepEqual(maxx.tiers.map(t=>t.requirement),['累計 EUR 600','累計 EUR 15,000','累計 EUR 75,000','累計 EUR 150,000']);
assert(maxx.tiers.every(t=>!t.breakfast&&!t.lounge&&!t.upgrade&&!t.checkout));
const walkerhill=plans.find(p=>p.id==='walkerhill-rewards');
assert.equal(walkerhill.tiers.length,1);
assert(walkerhill.notes.some(n=>n.includes('Classic、Plus、Premier')&&n.includes('門檻')));
const peninsula=plans.find(p=>p.id==='peninsula-companion');
assert.equal(peninsula.tiers.length,1);
assert.deepEqual(peninsula.brands,['The Peninsula Hong Kong','The Peninsula Shanghai','The Peninsula Beijing']);
assert.equal(peninsula.groups.length,0);
assert(storyIds.has('peninsula-companion'));
const ayana=plans.find(p=>p.id==='ayana-rewards');
assert.equal(ayana.tiers.length,3);
assert(ayana.notes.some(n=>n.includes('峇里島與科莫多館不適用')));
assert(ayana.rooms.includes('最多五房'));
const santhiya=plans.find(p=>p.id==='santhiya-loyalty');
assert.equal(santhiya.tiers.length,4);
assert(santhiya.tiers.every(t=>!t.breakfast&&!t.lounge&&!t.upgrade));
const melia=plans.find(p=>p.id==='melia-rewards');
assert.deepEqual(melia.groups,['LHI-GRP-00098']);
assert.equal(melia.brands.length,9);
for(const [id,n] of [['constance-echo',4],['h-rewards',4],['crystalbrook-crowd',1]])assert.equal(plans.find(p=>p.id===id).tiers.length,n);
assert(plans.find(p=>p.id==='omo').notes.some(n=>n.includes('WBF')&&n.includes('2026/2/1')));
for(const id of ['swire-membership','brochner-a-list','mulia-privilege'])assert.equal(plans.find(p=>p.id===id).tiers.length,1);
assert(plans.find(p=>p.id==='brochner-a-list').notes.some(n=>n.includes('超過15晚')&&n.includes('正式條款')));
assert(plans.find(p=>p.id==='mulia-privilege').tiers[0].name==='Silver');
console.log({verifiedStories:storyIds.size,verifiedNaming:namingCount});
for (const name of ['index.html','brands.html','memberships.html']) {
  const nav=read(name).match(/<nav[^>]*aria-label="主要導覽"[^>]*>(.*?)<\/nav>/s)?.[1]||'';
  assert.equal((nav.match(/aria-current="page"/g)||[]).length,1,name);
  assert.equal((nav.match(/href="memberships.html"/g)||[]).length,1,name);
  assert(nav.includes('brands.html') && (nav.includes('index.html')||nav.includes('./?v=')),name);
}
console.log({plans:plans.length,designs:designs.size,tiers,linkedGroups:uniqueGroups.size,references});

const onko=plans.find(p=>p.id==='onko-chishin');
assert.deepEqual(onko.tiers.map(t=>t.name),['Traveler','Explorer','Storyteller','Ambassador']);
assert(onko.tiers[1].requirement.includes('50 萬')&&onko.tiers[2].requirement.includes('300 萬')&&onko.tiers[3].requirement.includes('2,000 萬'));
assert(onko.tiers.every(t=>!t.breakfast&&!t.lounge));
assert(onko.renewal.includes('正好門檻待確認')&&onko.booking.includes('第三方'));
const hyattJan1=plans.find(p=>p.id==='hyatt');
assert(hyattJan1.notes.some(n=>n.includes('2027 年首個里程碑')&&n.includes('20,000')));
assert(hyattJan1.notes.some(n=>n.includes('顧問本人')&&n.includes('最多 60 晚')&&n.includes('不取代客戶本人的會員累積')));

// Family-benefit audit is independent from general membership verification dates.
const family=JSON.parse(read('data/family-benefits.json'));
assert(Array.isArray(family));
const familyIds=new Set();
for(const row of family){
  assert(ids.has(row.id)&&!familyIds.has(row.id),'Unknown or duplicate family audit '+row.id);
  familyIds.add(row.id);
  assert(validDay(row.checked)&&[row.breakfast,row.lounge,row.age].every(text),row.id+' family fields');
  assert(row.sources?.length, row.id+' family sources');
  for(const key of ['breakfastRows','loungeRows']){
    assert(Array.isArray(row[key])&&row[key].length,row.id+' '+key);
    for(const cells of row[key])assert(Array.isArray(cells)&&cells.length===5&&cells.every(text),row.id+' '+key+' cells');
  }
  for(const source of row.sources){
    const url=new URL(source.url);
    assert(text(source.label)&&url.protocol==='https:'&&!url.username&&!url.password&&!url.port,row.id+' family source');
  }
}
console.log('Family benefit audit: '+familyIds.size+'/'+plans.length+' plans with evidence');

// Property-specific observations are preserved in prior audit history, not the public membership tables.
const familyById=new Map(family.map(r=>[r.id,r]));
const notPublished=/台北喜來登|東京麗思|新加坡濱海灣康萊德|華盛頓國會山莊|下龍灣|首爾新羅|杜拜 Dusit Thani|關島 Dusit Beach|大阪格蘭比亞|東京 ZEN|新潟 Italia-Ken|Grand Walkerhill|Living Room|礁溪寒沐 MU TOP|阿布達比館|深圳朗廷|Jardines del Teide|Brooklyn Bridge|板橋凱撒|台北晶華雲天/;
for(const row of family){assert(!notPublished.test(JSON.stringify(row)),row.id+' property-only example must remain in audit history');}
assert(familyById.get('bonvoy').breakfastRows.every(row=>row[4].includes('另房')));
assert.equal(familyById.get('honors').loungeRows.length,4);
