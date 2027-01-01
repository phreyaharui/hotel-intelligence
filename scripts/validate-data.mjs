import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const keys=['taiwan','japan','korea','china','asia','europe','mea','americas','oceania'];
const stats=keys.map(key=>{const rows=JSON.parse(read('data/'+key+'.json'));assert(Array.isArray(rows));return {key,rows,active:rows.filter(x=>!x.outOfScope)}});
assert(stats.find(s=>s.key==='china').rows.every(h=>h.row[1]==='中國大陸'),'China partition contains a different market');
assert(stats.filter(s=>s.key!=='china').every(s=>s.rows.every(h=>h.row[1]!=='中國大陸')),'China hotel must use dedicated region');
const rows=stats.flatMap(x=>x.rows),active=stats.flatMap(x=>x.active);
assert(!active.some(o=>/club\s*med/i.test(o.row[0]+' '+o.row[3])), 'Club Med is excluded from the openings tracker');
const validUrl=x=>typeof x==='string'&&/^https:\/\/[^\s]+$/i.test(x);
for(const h of active.filter(o=>o.row[4]==='2027')) assert(h.booking?.checked&&['open','closed','pending'].includes(h.booking.status)&&(h.booking.status!=='open'||h.booking.url),'Missing 2027 booking coverage: '+h.row[0]);
for(const {key,active:hotels} of stats.filter(x=>['china','asia','europe','mea','americas','oceania'].includes(x.key))) for(const h of hotels.filter(o=>o.row[4]==='2027')) assert(validUrl(h.booking?.url), 'Missing 2027 booking source: '+key+' '+h.row[0]);
const unique=(xs,label)=>assert.equal(new Set(xs).size,xs.length,label);
for(const h of rows){assert(Array.isArray(h.row)&&h.row.length===8,'Invalid hotel row');assert(h.row[0]&&h.row[1]&&h.row[3]&&validUrl(h.row[6]),'Missing hotel fields: '+h.row[0]);assert(/^\d{4}-\d{2}-\d{2}$/.test(h.checked),'Invalid checked date: '+h.row[0]);assert(typeof h.official==='boolean');}
// Keep seller names out of visible booking copy and exports. Retain real source URLs.
const sellerName=/\b(?:booking\s*\.\s*com|agoda|expedia|trip\.com|fine\s*travel)\b/i;
for(const h of active){
  const b=h.booking;
  if(!b)continue;
  const copy=[h.bookingStatus,h.progress,b.channel,b.note,b.terms,b.action,...(h.links||[]).map(([label])=>label)];
  assert(!copy.some(s=>s&&sellerName.test(s)),'Use 第三方 in public reservation text: '+h.row[0]);
  assert(!['官方預訂','飯店及訂房平台'].includes(b.channel),'Use the standard booking channel: '+h.row[0]);
  if(b.status==='open'&&b.url){
    const host=new URL(b.url).hostname;
    if(/(?:^|\.)(?:booking\.com|agoda\.com|expedia\.com|trip\.com|finetravel\.co\.nz)$/i.test(host)){
      assert(['第三方','飯店直訂／第三方'].includes(b.channel),'Incorrect third-party channel: '+h.row[0]);
    }
  }
}
// Old names are searchable even where the opening type has not been established.
for(const h of rows){
  const [name]=h.row, type=h.row[7], review=h.ownerReview;
  if(h.scopeReview!==undefined){
    const scope=h.scopeReview;
    assert(['luxury','five-star','both'].includes(scope?.basis),'Missing luxury or five-star evidence: '+name);
    assert(validUrl(scope.source),'Missing positioning source: '+name);
    assert(/^\d{4}-\d{2}-\d{2}$/.test(scope.checked),'Invalid scope review date: '+name);
  }
  if(h.originalDevelopment){
    assert(h.originalDevelopment.trim()&&!h.formerName&&!review,'Original development should be separate from a former hotel: '+name);
    assert(Array.isArray(h.developmentSources)&&h.developmentSources.length&&h.developmentSources.every(validUrl),'Development evidence: '+name);
  }
  if(review){
    assert(['same','changed','unverified'].includes(review.continuity),'Unknown owner review: '+name);
    assert(/^\d{4}-\d{2}-\d{2}$/.test(review.checked),'Owner review date: '+name);
    assert(Array.isArray(review.sources)&&review.sources.length&&review.sources.every(validUrl),'Owner evidence: '+name);
    if(review.continuity!=='same')assert(!/品牌轉換|換牌/.test([type,h.row[5],h.progress].join(' ')),'Unverified conversion wording: '+name);
  }
  if(type==='品牌轉換'||type==='改裝重開'){
    assert(h.formerName?.trim(),'Missing former name: '+name);
    assert.equal(review?.continuity,type==='品牌轉換'?'same':'changed','Owner continuity: '+name);
  }
  if(h.searchAliases)assert(h.searchAliases.every(s=>typeof s==='string'&&s.trim()),'Invalid search alias: '+name);
}
unique(rows.map(h=>h.row[1]+'|'+h.row[0].trim().toLowerCase()),'Duplicate hotel');
const data=JSON.parse(read('data/brands.json')),brands=data.groups.flatMap(g=>g.brands),ids=new Set(brands.map(b=>b.id));
unique(data.groups.map(g=>g.id),'Duplicate group ID');unique(brands.map(b=>b.id),'Duplicate brand ID');
for(const g of data.groups){assert(g.history?.length,'Missing history: '+g.name);for(const h of g.history)assert(h.year&&h.description&&validUrl(h.source),'Invalid history: '+g.name);for(const s of g.subgroups||[])for(const id of s.brandIds||[])assert(ids.has(id),'Missing brand reference: '+id);}
const app=read('app.js'),declared=JSON.parse(app.match(/groups=(\[[^\n]*?\]), cache=new Map/)[1]);
for(const s of stats){const g=declared.find(x=>x.key===s.key);assert(g,'Missing region '+s.key);assert.equal(g.count,s.active.length,'Count mismatch '+s.key);assert.equal(g.official,s.active.filter(h=>h.official).length,'Official count mismatch '+s.key);}
const markets=new Set(active.map(h=>h.row[1])).size;assert.equal(Number(app.match(/\['有資料市場',(\d+)\]/)[1]),markets,'Market count mismatch');
const typeFunctions=app.slice(app.indexOf('function openingType('),app.indexOf('function card('));
const {openingType,matchesHotel,locationText,timingText}=new Function(typeFunctions+'return {openingType,matchesHotel,locationText,timingText};')();
const sample=rows.find(h=>h.formerName==='Tayih Landis Hotel Tainan');
const retained=rows.find(h=>h.formerName==='Farglory Hotel Hualien');
assert.equal(openingType(sample),'改裝重開');
assert.equal(locationText(sample),'台灣 · 臺南市');
assert.equal(locationText({row:['','台灣','台北信義區'],adminDivision1:'臺北市'}),'台灣 · 臺北市 · 台北信義區');
assert.equal(timingText({row:['','','','','2027','5 月 · 344 間']}),'2027 年 5 月 · 344 間');
assert.equal(timingText({row:['','','','','2030','125 間']}),'2030 年 · 125 間');
assert.equal(timingText({row:['','','','','2028','約 40棟別墅']}),'2028 年 · 約 40 棟別墅');
assert.equal(timingText({row:['','','','','TBA','開幕年待定']}),'TBA 開幕年待定');
for(const h of active.filter(h=>h.originalDevelopment)){
  assert(matchesHotel(h,h.originalDevelopment.toLowerCase()),'Project search: '+h.row[0]);
  assert.equal(openingType(h),'');
  assert(!matchesHotel(h,'brand conversion')&&!matchesHotel(h,'改裝重開'));
}
for(const [name,type] of [['Kimpton Hua Hin Resort and Beach Club','品牌轉換'],['Kimpton Chiang Rai Golden Triangle','品牌轉換'],['Hotel Plaza Athénée Nobu New York','品牌轉換'],['Maison Triomphe, Vignette Collection','品牌轉換'],['Sheraton Christchurch','改裝重開'],['Pendry Barbados','']]){
  assert.equal(openingType(rows.find(h=>h.row[0]===name)),type,name);
}
assert.equal(openingType(retained),'品牌轉換');
assert(matchesHotel(sample,'tayih landis')&&matchesHotel(sample,'台南世家'));
assert(!matchesHotel(sample,'品牌轉換')&&!matchesHotel(sample,'brand conversion'));
assert.equal(openingType({...retained,ownerReview:undefined}),'');
assert.equal(openingType({...retained,ownerReview:sample.ownerReview}),'');
assert.equal(openingType({...sample,row:[...sample.row.slice(0,7),'']}),'');
for(const h of active.filter(h=>h.formerName)){
  assert(matchesHotel(h,h.formerName.toLowerCase()),'Former name search: '+h.row[0]);
  assert.equal(matchesHotel(h,'品牌轉換'),h.row[7]==='品牌轉換',h.row[0]);
  assert.equal(matchesHotel(h,'改裝重開'),h.row[7]==='改裝重開',h.row[0]);
}
// Check actual search behaviour for reviewed additions, including local spellings.
const scoped=active.filter(h=>h.scopeReview);
for(const h of scoped){
  assert(matchesHotel(h,h.row[0].toLowerCase()),'Hotel search: '+h.row[0]);
  for(const alias of h.searchAliases||[])assert(matchesHotel(h,alias.toLowerCase()),'Local name search: '+alias);
}
// A marketing alliance must not replace a property's brand or its operator.
const allianceNames=new Set(data.alliances.map(a=>a.name));
for(const h of active){
  const [name,,,brand]=h.row;
  assert(!h.allianceCollection||h.alliance,'Missing parent alliance: '+name);
  if(!h.alliance)continue;
  assert(allianceNames.has(h.alliance)&&!allianceNames.has(brand),'Alliance and brand must be distinct: '+name);
  assert(h.profile?.trim()&&matchesHotel(h,h.alliance.toLowerCase()),'Missing member introduction or search term: '+name);
  if(h.allianceCollection)assert(matchesHotel(h,h.allianceCollection.toLowerCase()),'Collection search: '+name);
}
for(const [name,member] of [['The Osório Hotel','Preferred Hotels & Resorts'],['Villa Emo','Relais & Châteaux'],['Hôtel Raphael Champs-Élysées','The Leading Hotels of the World']]){
  const hotel=active.find(h=>h.row[0]===name);
  assert.equal(hotel.alliance,member);
  assert(!brands.some(b=>b.name===name),'Single hotel in brand guide: '+name);
}
for(const b of brands.filter(b=>/^LHI-BRD-004(?:0\d|1[0-4])$/.test(b.id))){
  assert(b.country&&/^[A-Z]{2}$/.test(b.countryCode),'Missing brand origin: '+b.name);
  assert((b.description.match(/\p{Script=Han}/gu)||[]).length>=50,'Short brand description: '+b.name);
  assert(validUrl(b.source)&&validUrl(b.positioningSource),'Missing brand source: '+b.name);
}
console.log('Hotel positioning and search checked for '+scoped.length+' reviewed entries');
console.log('Owner review and former name search passed');
const index=read('index.html'),guide=read('brands.html');assert(!index.includes('const fallback='),'Stale embedded guide');assert(index.includes('brands.html'),'Missing guide navigation');assert(guide.includes('brands.js'),'Missing guide script');
console.log(JSON.stringify({active:active.length,archived:rows.length-active.length,official:active.filter(h=>h.official).length,markets,groups:data.groups.length,brands:brands.length,history:data.groups.flatMap(g=>g.history).length,alliances:data.alliances.length,missingAdmin:active.filter(h=>!h.adminDivision1).length},null,2));

// Brand taxonomy regression: execute production classifier without network or browser.
const stubDocument={addEventListener(){},getElementById:()=>({add(){},addEventListener(){}})};
const guideScript=read('brands.js').trimEnd().replace(/load\(\);$/,'');
const classifier=new Function('document','Option',guideScript+String.fromCharCode(10)+'return {brandMarket,brandTypes,matchesBrandSearch};')(stubDocument,function(){});
const byName=name=>{const b=brands.find(b=>b.name===name);assert(b,'Missing fixture '+name);return b;};
for(const [name,tag,want] of [["Cassia","apartment",true],["Cassia","aparthotel",false],["STORYLINE","apartment",false],["STORYLINE","aparthotel",true],["Adagio","aparthotel",true],["Adagio","apartment",false],["The Sebel","apartment",true],["The Sebel","aparthotel",true],["Arena Hotels & Apartments","self-catering",true],["Arena Hotels & Apartments","apartment",false],["Murwab Hotel Group","resort",false],["Policy","lifestyle",false],["Hyatt Vacation Club","club",true],["Shilla Monogram","full",true],["Shilla Stay","select",true]]) assert.equal(classifier.brandTypes(byName(name)).includes(tag),want,'Brand product tag '+name+' / '+tag);
for(const b of brands){if(b.editorialMarketTier==='Ultra Luxury'){assert(b.editorialMarketEvidence,'Missing editorial evidence '+b.name);assert.equal(classifier.brandMarket(b).key,'ultra');}if(b.recordKind==='operatingPlatform')assert.equal(classifier.brandTypes(b).length,0);}
console.log('Brand taxonomy regression passed');

const taiwanGroups=data.groups.filter(g=>g.countryCode==='TW');
for(const name of ['晶華國際酒店集團','鄉林集團','承億集團','雲朗觀光集團','老爺酒店集團','寒舍集團','華泰大飯店集團','漢來飯店事業群']){
  assert(taiwanGroups.some(g=>g.zh===name),'Missing Taiwan group '+name);
}
for(const g of data.groups)for(const b of g.brands){
  for(const term of ['台灣','臺灣','taiwan','tw']){
    assert.equal(classifier.matchesBrandSearch(g,b,term),b.countryCode==='TW','Origin search '+term+' / '+b.name);
  }
  if(b.countryCode!=='TW')continue;
  assert.equal(b.country,'台灣');
  assert((b.description.match(/\p{Script=Han}/gu)||[]).length>=50,b.name+' must have a full introduction');
  assert(validUrl(b.source)&&validUrl(b.positioningSource),'Missing positioning evidence: '+b.name);
  assert(!b.editorialMarketTier||b.editorialMarketEvidence,'Missing editorial evidence: '+b.name);
  assert(!b.chainScale||validUrl(b.chainScaleSource),'Missing STR reference: '+b.name);
}
for(const [name,key] of [['晶英酒店 Silks Place','luxury'],['涵碧樓 The Lalu','luxury'],['曇 Villa','luxury'],['捷絲旅 Just Sleep','midscale'],['小承輕旅','economy']]){
  const b=byName(name);
  assert.equal(b.countryCode,'TW');
  assert.equal(classifier.brandMarket(b).key,key,name);
}
assert.equal(byName('捷絲旅 Just Sleep').chainScale,'Upscale');
for(const name of ['Regent','Le Méridien','Sheraton','Curio Collection by Hilton','Design Hotels','Hotel Nikko']){
  assert.notEqual(byName(name).countryCode,'TW',name+' is an international partner');
}
console.log('Taiwan brand coverage, country search and market positioning passed');

const locations=new Map();
for(const item of [...data.groups,...brands]){
  for(const [code,name] of [[item.countryCode,item.country],[item.debutCode,item.debutCountry]]){
    if (!code) continue;
    assert(/^[A-Z]{2}$/.test(code)&&name&&!name.includes('待確認'), 'Country fields: '+item.name);
    assert.equal(locations.get(code)||name,name,'Different country names for '+code);
    locations.set(code,name);
  }
  if(item.heritageSource)assert(validUrl(item.heritageSource),'Heritage URL: '+item.name);
}
for(const b of brands){
  assert((b.description.match(/\p{Script=Han}/gu)||[]).length>=50,'Short introduction: '+b.name);
  assert.equal(Boolean(b.debutCode),Boolean(b.debutCountry),'Opening location: '+b.name);
  if(b.debutMultiple)assert(b.debutCode);
}
for(const [name,origin,debut] of [['Ruby','DE','AT'],['InterContinental','US','BR'],['Regent','HK','US'],['The Langham','GB','GB']]){
  const b=byName(name);
  assert.equal(b.countryCode,origin,name+' origin');
  assert.equal(b.debutCode,debut,name+' debut');
}
// Brand-country audit: inherited countries must equal the actual group, never debut.
for(const g of data.groups)for(const b of g.brands){
  assert(['group','independent','pending'].includes(b.countryBasis),'Missing country classification '+b.name);
  if(b.countryBasis==='group')assert.equal(b.countryCode,g.countryCode,'Group-based country '+b.name);
  if(b.countryBasis==='independent')assert(b.countryCode&&b.countryNote&&validUrl(b.countrySource),'Independent country evidence '+b.name);
  if(b.countryBasis==='pending')assert(!b.countryCode&&!g.countryCode,'Pending group country '+b.name);
  if(b.countrySource)assert(validUrl(b.countrySource),'Brand country source '+b.name);
}
for(const [name,code,debut] of [['Aman','HK','TH'],['Janu','HK','JP'],['Conrad','US','AU'],['Canopy Hotels','US','IS'],['Moxy Hotels','US','IT'],['Banyan Tree','SG','TH'],['HUALUXE','GB','CN'],['Patina','US','MV'],['The Prince Akatoki','JP','GB'],['Shangri-La','SG','SG']]){
  const b=byName(name);assert.equal(b.countryCode,code,name+' affiliation');assert.equal(b.debutCode,debut,name+' debut retained');
}
const countryAudit=JSON.parse(read('audit/2026-12-30/brand-country-audit.json'));
assert.equal(countryAudit.brands,brands.length);assert.equal(countryAudit.groups,data.groups.length);
assert.deepEqual(countryAudit.rows.map(r=>r.brandId).sort(),brands.map(b=>b.id).sort());
console.log('Brand country inheritance and historical exception audit passed');
// Validate actual group headquarters separately from the historic affiliation.
for(const g of data.groups){
  assert(g.countryNote&&validUrl(g.countrySource),'Historical origin evidence '+g.name);
  const h=g.headquarters;assert(h,'Missing headquarters review '+g.name);
  assert(['confirmed','unverified','none'].includes(h.status),'Headquarters status '+g.name);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(h.checked),'Headquarters check date '+g.name);
  if(h.status==='confirmed'){
    assert(h.country&&/^[A-Z]{2}$/.test(h.countryCode)&&validUrl(h.source),'Headquarters evidence '+g.name);
    assert.equal(locations.get(h.countryCode)||h.country,h.country,'Consistent headquarters country label '+g.name);
  }else assert(!h.countryCode&&!h.country&&!h.city,'Unverified headquarters must not appear confirmed '+g.name);
  if(h.status==='none')assert(h.note&&validUrl(h.source),'No traditional headquarters source '+g.name);
  if(h.source)assert(validUrl(h.source),'Headquarters source '+g.name);
}
const originHqAudit=JSON.parse(read('audit/2026-12-31/group-origin-headquarters.json'));
assert.equal(originHqAudit.groups,data.groups.length);
assert.equal(originHqAudit.brands,brands.length);
assert.deepEqual(originHqAudit.groupRows.map(r=>r.groupId).sort(),data.groups.map(g=>g.id).sort());
assert.deepEqual(originHqAudit.brandRows.map(r=>r.brandId).sort(),brands.map(b=>b.id).sort());
for(const g of data.groups){
  const r=originHqAudit.groupRows.find(r=>r.groupId===g.id);
  assert.equal(r.countryCode,g.countryCode);
  assert.equal(r.originSource,g.countrySource);
  assert.deepEqual(r.headquarters,g.headquarters);
  for(const b of g.brands){
    const br=originHqAudit.brandRows.find(r=>r.brandId===b.id);
    assert.equal(br.countryCode,b.countryCode);assert.equal(br.countryBasis,b.countryBasis);
    assert.equal(br.debutCode??null,b.debutCode??null);assert.equal(br.debutCountry??null,b.debutCountry??null);
  }
}
assert.equal(data.groups.find(g=>g.id==='LHI-GRP-00026').headquarters.status,'none');
assert.equal(data.groups.find(g=>g.name==='Wilderness').countryCode,'BW');
assert.equal(data.groups.find(g=>g.name==='Wilderness').headquarters.countryCode,'ZA');
const amanGroup=data.groups.find(g=>g.name==='Aman Group');
assert.equal(amanGroup.countryCode,'HK');assert.equal(amanGroup.headquarters?.countryCode,'CH');
for(const [name,origin,hq] of [['Chedi Hospitality','SG','AE'],['Soneva','MV','AE'],['Capella Hotel Group','US','SG'],['Radisson Hotel Group','DK','BE'],['Shangri-La Group','SG','HK']]){const g=data.groups.find(x=>x.name===name);assert.equal(g.countryCode,origin,name+' historical origin');assert.equal(g.headquarters.countryCode,hq,name+' present HQ');}
assert.equal(byName('Park Inn by Radisson').countryCode,'US');

const meliaGroup=data.groups.find(g=>g.id==='LHI-GRP-00098');
assert.equal(meliaGroup.brands.length,9);
assert.deepEqual(meliaGroup.brands.map(b=>b.officialDevelopmentSegment),['Luxury','Luxury','Luxury','Luxury','Premium','Premium','Premium','Essential','Essential']);
assert(meliaGroup.brands.every(b=>b.chainScale===null));
assert(meliaGroup.brands.find(b=>b.name==='Affiliated by Meliá').description.includes('不代表'));
assert.equal(data.groups.find(g=>g.id==='LHI-GRP-00099').brands.length,2);
assert.equal(data.groups.find(g=>g.id==='LHI-GRP-00100').brands.length,1);
for(const [id,count] of [['LHI-GRP-00101',2],['LHI-GRP-00102',8],['LHI-GRP-00103',1],['LHI-GRP-00104',1],['LHI-GRP-00105',1]])assert.equal(data.groups.find(g=>g.id===id).brands.length,count);
const coverage=JSON.parse(read('audit/2026-12-24/membership-group-coverage.json'));
assert.deepEqual(coverage.rows.map(r=>r.groupId).sort(),data.groups.map(g=>g.id).sort());
assert(coverage.rows.every(r=>r.detail&&r.evidence.length&&Object.hasOwn(coverage.counts,r.status)));
console.log('Brand history, introduction length and country consistency passed');

// Jan 1 source-backed openings: preserve the existing hotel's identity and separate evidence.
const beijing=active.find(h=>h.row[0]==='The Ritz-Carlton Beijing, North');
assert(beijing.row[5].includes('1 月 1 日正式開幕')&&beijing.booking.checked==='2026-12-31');
assert(beijing.links.some(([,u])=>u==='https://www.prnasia.com/story/562270-1.shtml'));
const newTaipeiSheraton=active.find(h=>h.row[0]==='Sheraton New Taipei Xinzhuang');
assert(newTaipeiSheraton.scopeReview.basis==='five-star'&&newTaipeiSheraton.risk.includes('非 Luxury'));
assert.equal(newTaipeiSheraton.booking.status,'pending');
for(const [name,basis] of [['Karuizawa Retreat muro by Onko Chishin','luxury'],['Mövenpick Singapore','five-star'],['Mövenpick Resort Phuket Kamala Beach','five-star']]){
 const h=active.find(o=>o.row[0]===name);assert.equal(h.scopeReview.basis,basis);assert.equal(h.booking.status,'pending');
}
assert(!active.some(h=>h.row[0]==='Mövenpick Living Singapore'));
