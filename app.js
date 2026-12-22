const $=id=>document.getElementById(id), groups=[{"key":"taiwan","label":"台灣","count":17,"official":16},{"key":"japan","label":"日本","count":41,"official":41},{"key":"korea","label":"韓國","count":9,"official":8},{"key":"asia","label":"其他亞洲","count":124,"official":124},{"key":"europe","label":"歐洲","count":123,"official":123},{"key":"mea","label":"中東與非洲","count":106,"official":105},{"key":"americas","label":"美洲","count":107,"official":105},{"key":"oceania","label":"大洋洲","count":29,"official":29}], cache=new Map();let records=[],shown=[],year='全部',page=1,seq=0,fav=[],loading=false;const expandedHotels=new Set();try{fav=JSON.parse(localStorage.getItem('hotel-fav-v3')||'[]');if(!Array.isArray(fav))fav=[];fav=fav.filter(x=>typeof x==='string')}catch{}const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const url=x=>esc(sourceAddress(x)||'#');const selected=()=>new URLSearchParams(location.search).get('region')||'overview';let region=selected()==='booking'||groups.some(g=>g.key===selected())?selected():'overview';

// Only reviewed properties have a structured booking entry. Missing data
// outside the reviewed markets does not establish a reservation status.
const bookingMarkets=groups.map(g=>g.key);
const bookingAreas=new Map([['asia','其他亞洲'],['europe','歐洲全區'],['mea','中東與非洲'],['americas','美洲全區'],['oceania','大洋洲全區']]);
const areaHotels=new Map();
function syncBookArea(){
  if(region!=='booking')return;
  const target=new URL(location.href),area=$('bookCountry').value;
  if(area)target.searchParams.set('area',area);
  else target.searchParams.delete('area');
  if(target.href!==location.href)history.replaceState(history.state,'',target);
}
const bookingStates={all:'全部',open:'已開放',closed:'尚未開放',pending:'待確認'};
let bookState='all';
const bookDate=value=>value?value.replaceAll('-','.'):'待確認';
const bookTitle=o=>o.booking.localName||o.row[0];
function bookOpening(o){
  const [y,t]=o.row.slice(4,6);
  if(y==='TBA')return '年份待定';
  const day=t.match(/^(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if(day)return y+'.'+day[1].padStart(2,'0')+'.'+day[2].padStart(2,'0');
  const phase=t.split(' · ')[0].replace(/試營運|換牌/g,'');
  if(/^(?:初春|\d+\s*至\s*\d+\s*月)$/.test(phase))return y+' 年 '+phase;
  if(/^[上下]半年/.test(phase))return y+' 年'+phase;
  if(/^年(初|中|底)/.test(phase))return y+phase;
  if(/^(第\s*\d\s*季|\d+\s*月|[春夏秋冬][季初末])/.test(phase))return y+' 年 '+phase;
  return y+' 年';
}
function bookLink(b){
  if(!sourceAddress(b.url)||!b.action)return '';
  return '<a class="book-link" target="_blank" rel="noopener noreferrer" href="'+url(b.url)+'">'+esc(b.action)+' <span aria-hidden="true">↗</span></a>';
}
function bookFacts(o,includeOpening=true){
  const b=o.booking,offer=b.channel==='開幕專案';
  const facts=[];
  if(includeOpening)facts.push([b.openingLabel,bookOpening(o)]);
  if(offer&&b.salesEnd&&b.firstStay&&b.stayThrough){
    const head=includeOpening?'<div class="book-timing">'+esc(b.openingLabel)+'<strong>'+esc(bookOpening(o))+'</strong></div>':'';
    const periods=[['專案開賣',b.salesStart],['訂房截止',b.salesEnd],['專案入住起日',b.firstStay],['專案入住迄日',b.stayThrough]];
    return head+'<dl class="book-facts book-periods">'+periods.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(bookDate(v))+'</dd></div>').join('')+'</dl>';
  }
  const deadline=offer&&b.salesEnd&&!b.salesStart;
  const sales=deadline?b.salesEnd:b.salesStart;
  const stayLabel=b.stayLabel||(b.sampleStay?'已查到房價':offer?'專案入住起日':'最早入住');
  if(offer&&!sales&&b.firstStay&&b.stayThrough){
    facts.push(['專案入住起日',bookDate(b.firstStay)],['專案入住迄日',bookDate(b.stayThrough)]);
  }else{
    facts.push([deadline?'訂房截止':offer?'專案開賣':'開賣日期',bookDate(sales)],
      [stayLabel,b.stayNote||bookDate(b.firstStay||b.sampleStay)]);
  }
  return '<dl class="book-facts">'+facts.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
}
function bookSummary(o){
  const b=o.booking;
  if(!b)return '';
  return '<div class="book-inline"><span class="book-status '+esc(b.status)+'">'+esc(o.bookingStatus)+'</span>'+
    (b.firstStay?'<span>'+esc(bookDate(b.firstStay))+' '+esc(b.stayLabel||'起可入住')+'</span>':b.sampleStay?'<span>'+esc(bookDate(b.sampleStay))+' 已查到房價</span>':'')+'</div>';
}
function bookingLimit(b){
  return b.noRoomsBefore?'<div class="book-limit">IHG 顯示 '+esc(bookDate(b.noRoomsBefore))+' 前無房</div>':'';
}
function bookingDetails(o){
  const b=o.booking;
  if(!b)return o.bookingStatus?'<p><b>訂房狀態</b><br>'+esc(o.bookingStatus)+'</p>':'';
  const terms=b.terms?'<p class="book-terms"><b>'+(b.status==='open'?'預訂條件':'訂房洽詢')+'</b><br>'+esc(b.terms)+'</p>':'';
  if(region==='booking')return (b.status==='open'?'':bookFacts(o,false))+terms;
  return bookFacts(o,false)+bookingLimit(b)+'<p>'+esc(b.note)+'</p>'+terms+bookLink(b);
}
function bookingCard(o){
  const b=o.booking,r=o.row,available=b.status==='open';
  const label=bookTitle(o),secondary=o.romanizedName||(r[0]===label?'':r[0]);
  const title=secondary?'<div class="book-en" lang="en">'+esc(secondary)+'</div>':'';
  const selected=fav.includes(r[0]);
  const tags=[...new Set([r[1],r[2],openingType(o),o.risk].filter(Boolean))];
  const fast=available?bookFacts(o):'<div class="book-timing">'+esc(b.openingLabel)+'<strong>'+esc(bookOpening(o))+'</strong></div>';
  return '<article class="book-card '+esc(b.status)+'"><div class="book-bar"><div><span class="book-status '+esc(b.status)+'">'+
      esc(available&&b.channel?'已開放 · '+b.channel:bookingStates[b.status])+'</span><span class="book-place">'+esc(tags.join(' · '))+'</span></div>'+
      '<button type="button" class="star" aria-pressed="'+selected+'" aria-label="關注 '+esc(label)+'" data-name="'+esc(r[0])+'">'+(selected?'★':'☆')+'</button></div>'+
      '<div class="book-name"><h3>'+esc(label)+'</h3>'+title+'</div>'+fast+bookingLimit(b)+
      '<p class="book-note">'+esc(b.note)+'</p><div class="book-more">'+bookLink(b)+hotelDetails(o)+'</div></article>';
}
function setBookView(on){
  document.body.classList.toggle('booking-mode',on);
  $('bookingHero').hidden=!on;
  $('bookingView').hidden=!on;
  $('openingView').hidden=on;
  $('openingHero').hidden=on;
  document.querySelector('.primary-nav').hidden=on;
  document.title=on?'訂房開放情報 · Hotel Intelligence':'Global Hotel Opening Intelligence';
}
function resetBooking(){
  $('bookSearch').value='';$('bookYear').value='2027';
  $('bookCountry').value='';$('bookFavorites').checked=false;
  bookState='all';
}
function startBooking(){
  for(const [key,name] of Object.entries(bookingStates)){
    const btn=document.createElement('button');
    btn.type='button';btn.dataset.state=key;
    btn.innerHTML='<span>'+esc(name)+'</span><b>0</b>';
    btn.onclick=()=>{bookState=key;renderBookings()};
    $('bookStates').append(btn);
  }
  for(const id of ['bookYear','bookCountry','bookSearch','bookFavorites']){
    $(id).addEventListener(id==='bookSearch'?'input':'change',renderBookings);
  }
  $('bookCountry').addEventListener('change',syncBookArea);
  $('bookReset').onclick=()=>{resetBooking();syncBookArea();renderBookings()};
  $('bookExport').onclick=()=>$('export').click();
}
function renderBookings(){
  if(loading||region!=='booking')return;
  const normal=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’'‘]/g,'').replaceAll('臺','台').replaceAll('莊','庄').replace(/[\s()\-－・,，]/g,'');
  const q=normal($('bookSearch').value);
  const country=$('bookCountry').value,year=$('bookYear').value;
  const area=areaHotels.get(country);
  const base=records.filter(o=>o.booking&&(!country||(area?area.has(o):o.row[1]===country))&&(!year||o.row[4]===year)&&
    (!$('bookFavorites').checked||fav.includes(o.row[0]))&&
    normal([...o.row.slice(0,6),o.adminDivision1,o.formerName,o.booking.localName,o.booking.channel,openingType(o),...(o.previousNames||[]),...(o.searchAliases||[])].join(' ')).includes(q));
  for(const btn of $('bookStates').children){
    const key=btn.dataset.state;
    btn.setAttribute('aria-pressed',String(key===bookState));
    btn.querySelector('b').textContent=key==='all'?base.length:base.filter(o=>o.booking.status===key).length;
  }
  const rank={open:0,closed:1,pending:2};
  shown=base.filter(o=>bookState==='all'||o.booking.status===bookState).sort((a,b)=>
      rank[a.booking.status]-rank[b.booking.status]||
      (a.booking.firstStay||a.booking.sampleStay||a.booking.noRoomsBefore||'9999').localeCompare(b.booking.firstStay||b.booking.sampleStay||b.booking.noRoomsBefore||'9999')||
      sortCountry(a.row[1],b.row[1])||a.row[4].localeCompare(b.row[4]));
  const count=shown.length;
  $('bookCount').textContent='共 '+count+' 間'+(count&&bookState==='all'&&shown[0].booking.status==='open'?'　·　可預訂飯店優先':'');
  $('bookExport').disabled=$('export').disabled=!count;
  const root=$('bookResults');
  root.innerHTML=['open','closed','pending'].map(state=>{
    const group=shown.filter(o=>o.booking.status===state);
    if(!group.length)return '';
    return (state==='open'?'':'<h2>'+esc(bookingStates[state])+'<small>'+group.length+' 間</small></h2>')+
      '<section aria-label="'+esc(bookingStates[state])+'" class="book-grid '+(state==='open'?'available':'')+'">'+group.map(bookingCard).join('')+'</section>';
  }).join('')||'<div class="book-empty">目前沒有符合條件的飯店。<button type="button" id="bookClear">清除所有篩選</button></div>';
  if($('bookClear'))$('bookClear').onclick=()=>{$('bookReset').click();$('bookSearch').focus()};
  bindHotelCards(root,$('bookFavorites'),renderBookings);
}
async function refreshBookings(ticket){
  $('bookCount').textContent='載入中…';
  $('bookResults').replaceChildren();$('bookExport').disabled=$('export').disabled=true;
  try{
    const markets=await Promise.all(bookingMarkets.map(load));
    if(ticket!==seq)return;
    for(const key of bookingAreas.keys())areaHotels.set(key,new Set(markets[bookingMarkets.indexOf(key)]));
    const rows=markets.flat();
    records=rows.filter(o=>!o.outOfScope&&o.booking);
    restoreRenamedFavorites(rows);
    const selectedArea=new URLSearchParams(location.search).get('area')||'';
    options('bookCountry',[...new Set(records.map(o=>o.row[1]))].sort(sortCountry),'全部地區');
    let position=1;
    for(const [key,label] of bookingAreas)$('bookCountry').add(new Option(label,key),position++);
    if([...$('bookCountry').options].some(option=>option.value===selectedArea))$('bookCountry').value=selectedArea;
    const latest=records.map(o=>o.booking.checked).sort().pop();
    $('bookingAsOf').textContent='更新 '+bookDate(latest);
    loading=false;renderBookings();
  }catch(e){
    if(ticket!==seq)return;
    loading=false;records=[];shown=[];
    $('bookCount').textContent='資料載入失敗。';
    const b=document.createElement('button');b.textContent='重新載入';b.onclick=refresh;$('bookResults').replaceChildren(b);
  }
}


startBooking();
const nav=[{key:'overview',label:'全球總覽'},{key:'booking',label:'訂房開放情報'},...groups],version=document.querySelector('script[src^="app.js"]')?.getAttribute('src')?.split('v=')[1]||'29';function regionHref(key){return '?region='+encodeURIComponent(key)+'&v='+encodeURIComponent(version)}function renderNav(){$('nav').innerHTML=nav.map(g=>'<a data-region="'+esc(g.key)+'" class="'+(g.key===region?'active':'')+'"'+(g.key===region?' aria-current="page"':'')+' href="'+esc(regionHref(g.key))+'">'+esc(g.label)+'</a>').join('')}renderNav();$('stats').innerHTML=[['已收錄',groups.reduce((a,g)=>a+g.count,0)],['官方來源',groups.reduce((a,g)=>a+g.official,0)],['媒體資訊',groups.reduce((a,g)=>a+g.count-g.official,0)],['有資料市場',85]].map(([k,v])=>'<div class="stat">'+k+'<b>'+v+'</b></div>').join('');async function load(key){if(!cache.has(key)){const p=fetch('data/'+key+'.json?v='+encodeURIComponent(version),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(key+' '+r.status);return r.json()});cache.set(key,p);p.catch(()=>cache.delete(key))}return cache.get(key)}function options(id,values,label){const old=$(id).value;$(id).replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));if(values.includes(old))$(id).value=old}function adminOptions(){const el=$('adminDivision1');if(!el)return;const c=$('country').value;options('adminDivision1',[...new Set(records.filter(o=>!c||o.row[1]===c).map(o=>o.adminDivision1).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-Hant')),'所有行政區')}function sortCountry(a,b){const rank=x=>['台灣','日本','韓國'].includes(x)?['台灣','日本','韓國'].indexOf(x):3;return rank(a)-rank(b)||a.localeCompare(b,'zh-Hant')}function overviewOnly(){return region==='overview'&&!$('global').checked&&!$('favorites').checked}function years(){ const summary=overviewOnly();$('years').replaceChildren(...['全部','2027','2028','2029','2030','TBA'].map(y=>{const b=document.createElement('button');b.textContent=summary?y:y+' ('+records.filter(o=>y==='全部'||o.row[4]===y).length+')';b.className=y===year?'active':'';b.setAttribute('aria-pressed',String(y===year));b.onclick=()=>{year=y;page=1;if(overviewOnly()){$('global').checked=true;refresh();return}years();render()};return b}))}async function refresh(){const ticket=++seq;loading=true;setBookView(region==='booking');if(region==='booking')return refreshBookings(ticket);const global=$('global').checked||$('favorites').checked;const keys=global?groups.map(g=>g.key):region==='overview'?[]:[region];$('count').textContent='載入中…';$('results').replaceChildren();$('pager').replaceChildren();$('export').disabled=true;try{const data=(await Promise.all(keys.map(load))).flat();if(ticket!==seq)return;loading=false;records=data.filter(o=>!o.outOfScope);restoreRenamedFavorites(records);options('country',[...new Set(records.map(o=>o.row[1]))].sort(sortCountry),'所有國家／市場');options('brand',[...new Set(records.map(o=>o.row[3]))].sort(),'所有品牌');adminOptions();years();page=1;render()}catch(e){if(ticket===seq){loading=false;records=[];shown=[];$('count').textContent='資料載入失敗，請重試。';const retry=document.createElement('button');retry.textContent='重新載入';retry.onclick=refresh;$('results').replaceChildren(retry)}}}function restoreRenamedFavorites(rows){
  if(!fav.length)return;
  const renamed=new Map();
  for(const h of rows)for(const name of h.previousNames||[])renamed.set(name,h.row[0]);
  if(renamed.size)fav=[...new Set(fav.map(name=>renamed.get(name)||name))];
}
// A former name is historical information. It never establishes ownership.
function openingType(o){
  const type=o.row[7], review=o.ownerReview;
  if(type==='翻修重開'||type==='翻新重開')return '翻修重開';
  if(!review?.checked||!review.sources?.length)return '';
  if(type==='品牌轉換'&&review.continuity==='same')return type;
  if(type==='改裝重開'&&review.continuity==='changed')return type;
  return '';
}
function matchesHotel(o,q){
  const type=openingType(o);
  const aliases={'品牌轉換':'brand conversion','改裝重開':'redevelopment','翻修重開':'renovation'};
  const terms=[...o.row.slice(0,6),...(o.previousNames||[]),...(o.searchAliases||[]),
    o.adminDivision1,o.formerName,o.originalDevelopment,o.alliance,o.allianceCollection,type,aliases[type]];
  return terms.join(' ').toLowerCase().includes(q);
}
function locationText(o){
  const [,country,city]=o.row, admin=o.adminDivision1;
  const normalize=s=>s?.replaceAll('臺','台').replace(/[縣市]$/,'');
  const redundant=country==='台灣'&&admin&&normalize(admin)===normalize(city);
  return [...new Set([country,admin,redundant?'':city].filter(Boolean))].join(' · ');
}
function timingText(o){
  const [year,timing]=o.row.slice(4,6);
  if(/^\d{4}$/.test(year)&&/^(?:約\s*|共\s*)?[\d,]+\s*(?:間|棟|頂|座|套|房|戶)/.test(timing)){
    return year+' 年 · '+timing.replace(/(\d)(?=間|棟|頂|座|套|房|戶)/g,'$1 ');
  }
  const hasDate=/^\d{4}$/.test(year)&&/^(?:\d{1,2}(?: 至 \d{1,2})?\s*月|第\s*[1-4]\s*季)/.test(timing);
  return year+(hasDate?' 年 ':' ')+timing;
}
function hotelDetails(o){
const r=o.row;
const membership=o.alliance?'<p><b>飯店聯盟</b><br>'+esc(o.alliance)+(o.allianceCollection?' · '+esc(o.allianceCollection):'')+'</p>':'';
const supplementary=(o.links||[]).map(([n,u])=>'<a href="'+url(u)+'" target="_blank" rel="noopener noreferrer">'+esc(n)+'</a>').join(' · ');

return '<details class="hotel-detail" data-hotel="'+esc(r[0])+'"'+(expandedHotels.has(r[0])?' open':'')+'><summary><span class="detail-closed">查看詳情</span><span class="detail-open">收合詳情</span></summary><div class="hotel-detail-body">'+(o.formerName?'<p><b>Formerly</b><br>'+esc(o.formerName)+'</p>':'')+(o.originalDevelopment?'<p><b>原開發案</b><br>'+esc(o.originalDevelopment)+'</p>':'')+bookingDetails(o)+'<p><b>最新實質進度</b><br>'+esc(o.progress||'尚待查證')+'</p>'+membership+(o.profile?'<p><b>品牌背景</b><br>'+esc(o.profile)+'</p>':'')+'<p><b>資料來源</b><br><a href="'+url(r[6])+'" target="_blank" rel="noopener noreferrer">'+(o.official?'官方來源':'旅遊資訊來源')+'</a>'+(supplementary?' · '+supplementary:'')+'</p>'+'<div class="muted">資料整理日期：'+esc(o.checked)+(o.booking&&o.booking.checked!==o.checked?'<br>訂房查詢日期：'+esc(o.booking.checked):'')+'</div></div></details>';
}
function card(o){
const r=o.row, type=openingType(o);
const typeTag=type?'<span class="opening-type '+(type==='品牌轉換'?'conversion':'reopening')+'">'+esc(type)+'</span>':'';
return '<article class="hotel-card"><div class="hotel-top"><div class="hotel-tags"><span class="tag '+(o.official?'':'reported')+'">'+(o.official?'OFFICIAL':'REPORTED')+'</span>'+(o.risk?'<span class="risk">'+esc(o.risk)+'</span>':'')+typeTag+'</div><button class="star" aria-label="關注 '+esc(r[0])+'" aria-pressed="'+fav.includes(r[0])+'" data-name="'+esc(r[0])+'">'+(fav.includes(r[0])?'★':'☆')+'</button></div><h3>'+esc(r[0])+'</h3><div class="muted">'+esc(locationText(o))+' · '+esc(r[3])+'</div><p class="hotel-opening"><b>'+esc(timingText(o))+'</b></p>' + bookSummary(o) + hotelDetails(o) + '</article>'}
function bindHotelCards(root,favControl,rerender){
root.querySelectorAll('.hotel-detail').forEach(d=>d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(d.open)expandedHotels.add(d.dataset.hotel);else expandedHotels.delete(d.dataset.hotel)}));root.querySelectorAll('.star').forEach(b=>b.onclick=()=>{const n=b.dataset.name;fav=fav.includes(n)?fav.filter(x=>x!==n):[...fav,n];try{localStorage.setItem('hotel-fav-v3',JSON.stringify(fav))}catch{}if(favControl.checked){rerender()}else{b.textContent=fav.includes(n)?'★':'☆';b.setAttribute('aria-pressed',String(fav.includes(n)))}});
}
function render(){if(loading)return;if(region==='overview'&&!$('global').checked&&!$('favorites').checked){shown=[];$('count').textContent='選擇地區瀏覽，或勾選全站搜尋。';$('results').innerHTML='<section>'+groups.map(g=>'<article><h3><a data-region="'+esc(g.key)+'" href="'+esc(regionHref(g.key))+'">'+g.label+'</a></h3><p>'+g.count+' 間飯店</p></article>').join('')+'</section>';$('pager').replaceChildren();$('export').disabled=true;return}const q=$('q').value.trim().toLowerCase();shown=records.filter(o=>{const r=o.row;return(year==='全部'||r[4]===year)&&(!$('country').value||r[1]===$('country').value)&&(!$('adminDivision1')?.value||o.adminDivision1===$('adminDivision1').value)&&(!$('brand').value||r[3]===$('brand').value)&&(!$('official').checked||o.official)&&(!$('favorites').checked||fav.includes(r[0]))&&(!$('openingType')?.value||openingType(o)===$('openingType').value)&&matchesHotel(o,q)}).sort((a,b)=>sortCountry(a.row[1],b.row[1])||a.row[4].localeCompare(b.row[4]));const max=Math.max(1,Math.ceil(shown.length/24));page=Math.min(page,max);const slice=shown.slice((page-1)*24,page*24);$('count').textContent='符合 '+shown.length+' 間 · 第 '+page+' / '+max+' 頁';$('results').innerHTML=[...new Set(slice.map(o=>o.row[1]))].map(c=>'<h2>'+esc(c)+'</h2><section>'+slice.filter(o=>o.row[1]===c).map(card).join('')+'</section>').join('')||'<p>目前無符合條件的資料。</p>';bindHotelCards($('results'),$('favorites'),render);$('pager').replaceChildren();for(const [label,delta] of [['上一頁',-1],['下一頁',1]]){const b=document.createElement('button');b.textContent=label;b.disabled=delta<0?page===1:page===max;b.onclick=()=>{page+=delta;render();$('count').scrollIntoView({block:'start'})};$('pager').append(b)}$('export').disabled=!shown.length}['q','country','brand','official','adminDivision1','openingType'].filter(id=>$(id)).forEach(id=>$(id).addEventListener(id==='q'?'input':'change',()=>{if(overviewOnly()&&((id==='q'&&$('q').value.trim())||(id==='official'&&$('official').checked)||(id==='openingType'&&$('openingType').value))){$('global').checked=true;refresh();return}if(id==='country'){$('adminDivision1').value='';adminOptions();}page=1;render()}));['global','favorites'].forEach(id=>$(id).addEventListener('change',refresh));function changeRegion(key,push=true){if(!nav.some(g=>g.key===key))key='overview';if(key===region)return;region=key;resetBooking();if(push)history.pushState({region:key},'',regionHref(key));for(const id of ['q','country','adminDivision1','brand','openingType'])if($(id))$(id).value='';for(const id of ['global','official','favorites'])$(id).checked=false;year='全部';page=1;renderNav();refresh();window.scrollTo(0,0)}document.addEventListener('click',e=>{const a=e.target.closest('a[data-region]');if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();changeRegion(a.dataset.region)});window.addEventListener('popstate',()=>changeRegion(selected(),false));$('resetFilters').onclick=()=>{for(const id of ['q','country','adminDivision1','brand','openingType'])if($(id))$(id).value='';$('official').checked=false;$('favorites').checked=false;year='全部';page=1;refresh()};$('export').onclick=()=>{const csv=[['Hotel','Country','Administrative Division 1','City','Brand','Year','Timing','Source','Evidence','Former Name','Booking Status','Checked','Original Development','Opening Type','Booking Channel','Booking Start','First Stay','Stay Note','Booking Deadline','Booking URL','Booking Notes','Booking Checked','Local Name','Opening Label','First Stay Label','Sample Check-in','Stay Through','Minimum Nights','No Rooms Before','Booking Conditions'],...shown.map(o=>[...o.row.slice(0,2),o.adminDivision1||'',...o.row.slice(2,7),o.official?'OFFICIAL':'REPORTED',o.formerName||'',o.bookingStatus||'',o.checked,o.originalDevelopment||'',openingType(o),o.booking?.channel,o.booking?.salesStart,o.booking?.firstStay,o.booking?.stayNote,o.booking?.salesEnd,sourceAddress(o.booking?.url),o.booking?.note,o.booking?.checked,o.booking?.localName,o.booking?.openingLabel,o.booking?.stayLabel,o.booking?.sampleStay,o.booking?.stayThrough,o.booking?.minNights,o.booking?.noRoomsBefore,o.booking?.terms])].map(r=>r.map(csvField).join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=region==='booking'?'hotel-reservations.csv':'hotel-openings.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};refresh();
function csvField(value){
 const text=String(value??'');
 const safe=/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text)?"'"+text:text;
 return '"'+safe.replaceAll('"','""')+'"';
}
