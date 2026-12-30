const $=id=>document.getElementById(id), groups=[{"key":"taiwan","label":"台灣","count":19,"official":18},{"key":"japan","label":"日本","count":48,"official":48},{"key":"korea","label":"韓國","count":11,"official":9},{"key":"china","label":"中國","count":37,"official":37},{"key":"asia","label":"其他亞洲","count":109,"official":109},{"key":"europe","label":"歐洲","count":135,"official":135},{"key":"mea","label":"中東與非洲","count":132,"official":130},{"key":"americas","label":"美洲","count":144,"official":141},{"key":"oceania","label":"大洋洲","count":40,"official":40}], cache=new Map();
let records=[],shown=[],fav=[],page=1,bookState='',ready=false;
let visibleRows=[],splitHotel='';
let linkedBrand=null,linkIndex=null,hotelTimeline=Object.create(null);
const version=document.querySelector('script[src^="app.js"]')?.getAttribute('src')?.split('v=')[1]||'1';
const pageSize=24;
const states={all:'全部',open:'已開放訂房',closed:'尚未開放訂房',pending:'待確認',none:'開幕追蹤中'};
const stateOf=o=>o.booking?.status||'none';
const showYear=state=>state==='open'||state==='closed';
const stateLabel=(state,year)=>(showYear(state)&&/^\d{4}$/.test(year)?year+' ':'')+states[state];
const bookDate=s=>s?.replaceAll('-','.')||'';
const advanced=['country','adminDivision1','brand','openingType','official'];
const watchKey='hotel-fav-v3';
try{
  const stored=JSON.parse(localStorage.getItem(watchKey)||'[]');
  if(Array.isArray(stored))fav=stored.filter(s=>typeof s==='string');
}catch{}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const url=x=>esc(sourceAddress(x)||'#');
async function load(key){if(!cache.has(key)){const p=fetch('data/'+key+'.json?v='+encodeURIComponent(version),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(key+' '+r.status);return r.json()});cache.set(key,p);p.catch(()=>cache.delete(key))}return cache.get(key)}
function options(id,values,label){const old=$(id).value;$(id).replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));if(values.includes(old))$(id).value=old}
function sortCountry(a,b){const rank=x=>['台灣','日本','韓國'].includes(x)?['台灣','日本','韓國'].indexOf(x):3;return rank(a)-rank(b)||a.localeCompare(b,'zh-Hant')}
function restoreRenamedFavorites(rows){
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
function normalize(value){
  return value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replaceAll('臺','台').replaceAll('莊','庄').replace(/[’'‘\s()\-－・,，]/g,'');
}
function matchesHotel(o,q){
  const type=openingType(o);
  const aliases={'品牌轉換':'brand conversion','改裝重開':'redevelopment','翻修重開':'renovation'};
  const terms=[...o.row.slice(0,6),...(o.previousNames||[]),...(o.searchAliases||[]),
    o.booking?.localName,o.booking?.channel,o.romanizedName,o.adminDivision1,o.formerName,o.originalDevelopment,o.alliance,o.allianceCollection,type,aliases[type]];
  return normalize(terms.join(' ')).includes(normalize(q));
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

function sourceLink(href,label,cls=''){
  if(!sourceAddress(href))return '';
  return '<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+url(href)+'">'+esc(label)+'<span aria-hidden="true"> ↗</span></a>';
}
function stayFacts(b){
  if(!b)return '';
  const offer=b.channel==='開幕專案'||b.offerType==='開幕專案';
  const fact=(key,value)=>value?'<div><dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd></div>':'';
  const facts=[
    fact(offer?'專案開賣':'開賣日期',bookDate(b.salesStart)),
    fact('訂房截止',bookDate(b.salesEnd)),
    fact(b.stayLabel||(b.stayNote?'可入住日期':offer?'專案入住起日':'最早入住'),b.stayNote||bookDate(b.firstStay)),
    fact('已查到房價',b.sampleStay!==b.firstStay?bookDate(b.sampleStay):''),
    fact(offer?'專案入住迄日':'入住迄日',bookDate(b.stayThrough))
  ].filter(Boolean);
  if(b.minNights)facts.push(fact('最低入住晚數',b.minNights+' 晚'));
  const limit=b.noRoomsBefore?'<p class="book-limit">IHG 顯示 '+esc(bookDate(b.noRoomsBefore))+' 前無房</p>':'';
  return (facts.length?'<dl class="book-facts">'+facts.join('')+'</dl>':'')+limit;
}
// The opening-focused view selects source-backed milestones, not a computed delay.
// The broader history below retains every event, including construction and former properties.
function openingScheduleEvidence(e){
  const t=e.type||'', summary=e.summary||'';
  if(/^(?:原館|前身|原飯店|原建物|原建築|原住宅|建築|住宅|部分設施)/.test(t))return false;
  if(/^(?:房價查核|房價文件|第三方查價|曾查得第三方房價|會員制度|原址|土地|融資)/.test(t))return false;
  if(/延期公告|開幕延後|時程差異|時程待確認|產業時程|原開幕|早期開幕|^時程更新$|^時程資訊$|^開發目標更新$|^營運時程更新$|^預計品牌轉換$|^品牌轉換(?:公告|計畫|報導|協議)$|^業主時程說明$/.test(t))return true;
  if(!/工程|施工|建築|住宅|政府|規劃許可/.test(t)&&/(?:原訂|原目標|原先預計|原定|原預計|預計|目標|改列)\s*(?:為|是)?\s*20\d{2}/.test(summary))return true;
  if(/(?:開幕|重開|換牌|開業)/.test(t)&&/(?:目標|計畫|規劃|時程|預估|預告|公告|更新|日期|狀態|清單|資訊|實際|正式|飯店開幕|開幕日)/.test(t))return true;
  // Some editorial summaries put the year before the target or use a current
  // directory's abbreviated wording. Preserve the whole source summary, including
  // qualifications (e.g. phased operation or building completion is not a hotel opening).
  if(/20\d{2}(?:\s*年|[-–/]|\s*Q|\s*[上下][半季])/.test(summary)){
    if(/^(?:目前資訊|現行(?:開幕|重開|翻修|品牌|開發|營運|飯店)|營運目標|分階段重開|品牌開發名錄|政府時程預估|開發商時程|翻修進度及時程|官方開放訂房)/.test(t))return true;
    if(!/工程|施工|政府|住宅|建築/.test(t)&&
      /(?:開幕|開業|迎賓|試營運|重開|營運|換牌|轉為|目標|預定|暫定)/.test(summary))return true;
  }
  // General announcements may contain a specific opening forecast; require an explicit
  // opening statement or an original target, rather than room counts or building completion.
  return /(?:開幕|開業|迎賓|試營運|重開|換牌)/.test(summary)&&
    /(?:原訂|原目標|原先|原預估|預計|目標|預估|預告|宣布|待確認|待釐清|尚無|未公布|延期|延後|開幕日)/.test(summary);
}
function historyDate(e){
  if(!e.date)return '<span class="schedule-observed">查核於 '+esc(bookDate(e.observed)||'未註日期')+'</span>';
  const raw=String(e.date);
  const formatted=raw.replace(/-(Q[1-4])$/,(_,q)=>' 年第 '+q.slice(1)+' 季').replaceAll('-','.');
  return /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(raw)?
    '<time datetime="'+esc(raw)+'">'+esc(formatted)+'</time>':'<span>'+esc(formatted)+'</span>';
}
function openingSchedule(o){
  const record=Object.hasOwn(hotelTimeline,o.row[0])?hotelTimeline[o.row[0]]:null;
  const all=Array.isArray(record?.events)?record.events:[];
  const events=all.filter(openingScheduleEvidence).filter(e=>sourceAddress(e.source));
  const dated=events.filter(e=>e.date);
  const undated=events.filter(e=>!e.date);
  // Order by recorded event year/month when available. Never invent missing precision.
  const order=e=>String(e.date).replace(/-Q([1-4])$/,(_,q)=>'-'+String((Number(q)-1)*3+1).padStart(2,'0'));
  dated.sort((a,b)=>order(a).localeCompare(order(b)));
  const item=e=>'<li><div class="schedule-event-meta">'+historyDate(e)+'<span class="schedule-type">'+esc(e.type)+'</span></div>'+
    '<p>'+esc(e.summary)+'</p>'+sourceLink(e.source,'資料來源','schedule-source')+'</li>';
  const list=(label,entries)=>entries.length?'<div class="schedule-list-label">'+label+'</div><ol class="schedule-list">'+entries.map(item).join('')+'</ol>':'';
  const type=openingType(o),b=o.booking;
  const targetLabel=b?.openingLabel==='品牌轉換'?'預計換牌':b?.openingLabel||(type==='品牌轉換'?'預計換牌':type?'預計重開':'預計開幕');
  return '<details class="opening-schedule" open><summary><span>開幕時間軸</span><span class="schedule-count">'+events.length+' 筆時程紀錄</span></summary>'+
    '<div class="schedule-body"><div class="schedule-current"><div><span>目前追蹤 · '+esc(targetLabel)+'</span><strong>'+esc(timingText(o))+'</strong></div>'+
    sourceLink(o.row[6],o.official?'官方來源':'資訊來源','schedule-source')+'</div>'+
    '<p class="schedule-hint">日期為公告或事件日期，不一定是開幕日。未公布的日期不推測，來源有差異則並列；僅在來源明載時標示延期。</p>'+
    (events.length?list('有日期的時程紀錄',dated)+list('未註公告日期的紀錄',undated):
      '<p class="schedule-empty">'+(record?'目前歷史資料未收錄明確的早期開幕時程；不代表曾經延期或從未延期。':'沿革資料暫未載入，請稍後再試。')+'</p>')+
    '</div></details>';
}
// Curated hotel milestones are distinct from this website's own update dates.
function actualHotelHistory(o){
  const record=Object.hasOwn(hotelTimeline,o.row[0])?hotelTimeline[o.row[0]]:null;
  if(!record||!Array.isArray(record.events)||!record.events.length)return '';
  const entries=record.events.map(e=>{
    const date=e.date?String(e.date).replace(/-(Q[1-4])$/,(_,q)=>' 年第 '+q.slice(1)+' 季').replaceAll('-','.'):
      '目前資訊'+(e.observed?' · '+bookDate(e.observed):'');
    const dateMarkup=e.date&&/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(e.date)?
      '<time datetime="'+esc(e.date)+'">'+esc(date)+'</time>':'<span>'+esc(date)+'</span>';
    return '<li><div class="hotel-event-meta">'+dateMarkup+'<span class="hotel-event-type">'+esc(e.type)+'</span></div>'+
      '<p>'+esc(e.summary)+'</p>'+sourceLink(e.source,'資料來源','hotel-event-source')+'</li>';
  }).join('');
  return '<details class="hotel-history"><summary>飯店實際沿革 <span>'+record.events.length+' 筆</span></summary>'+
    '<div class="hotel-history-content"><p class="hotel-history-hint">公告及事件日期依來源記錄；預計開幕日期不代表已開幕。未註公告日期的資訊另標為目前資訊。</p>'+
    '<ol>'+entries+'</ol></div></details>';
}
function hotelDetails(o,full=false){
  const r=o.row,b=o.booking;
  const info=(key,value)=>value?'<div class="fact"><b>'+key+'</b><p>'+esc(value)+'</p></div>':'';
  const links=[[o.official?'官方來源':'旅遊資訊來源',r[6]],...(o.links||[])];
  const sources=links.map(([label,href])=>sourceLink(href,label)).filter(Boolean).join(' ');
  const terms=b?.terms;
  const dates='開幕資料更新 '+esc(bookDate(o.checked))+(b?' · 訂房查詢 '+esc(bookDate(b.checked)):'');
  const heading='<div class="hotel-detail split-expanded"><h4>追蹤詳情</h4>';
  return heading+'<div class="hotel-detail-body">'+info('最新進度',b?o.progress:'')+
    (!b?info('訂房資訊',o.bookingStatus):'')+
    info(b?.status==='open'?'預訂條件':'訂房洽詢',terms)+info('Formerly',o.formerName)+info('原開發案',o.originalDevelopment)+
    info('飯店聯盟',[o.alliance,o.allianceCollection].filter(Boolean).join(' · '))+info('品牌背景',o.profile)+
    openingSchedule(o)+actualHotelHistory(o)+
    '<div class="fact related-guides" data-hotel-brand="'+esc(r[3])+'" hidden></div>'+
    '<div class="fact"><b>資料來源</b><div class="sources">'+sources+'</div></div>'+
    '<div class="dates">'+dates+'</div></div>'+'</div>';
}
function card(o,full=false){
  const r=o.row,b=o.booking,selected=fav.includes(r[0]),type=openingType(o),status=stateOf(o);
  const local=b?.localName,hasLocal=local&&local!==r[0];
  const title=hasLocal?'<div class="local">'+esc(local)+'</div>':'';
  const romanized=o.romanizedName&&o.romanizedName!==r[0]?'<div class="romanized">'+esc(o.romanizedName)+'</div>':'';
  const badge=stateLabel(status,r[4])+(status==='open'&&b.channel?' · '+b.channel:'');
  const action=b?.action&&b?.url?sourceLink(b.url,b.action,'book-link'):sourceLink(r[6],o.official?'官方公告':'查看來源','book-link');
  const tags='<span class="tag'+(o.official?'':' reported')+'">'+(o.official?'OFFICIAL':'REPORTED')+'</span>'+
    (o.risk?'<span class="risk">'+esc(o.risk)+'</span>':'')+
    (type?'<span class="opening-type '+(type==='品牌轉換'?'conversion':'reopening')+'">'+esc(type)+'</span>':'');
  const timing=timingText(o);
  const label=b?.openingLabel==='品牌轉換'?'預計換牌':b?.openingLabel||(type==='品牌轉換'?'預計換牌':type?'預計重開':'預計開幕');
  const intro=b?.note||o.progress;
  const brand=[r[0],local,o.romanizedName].includes(r[3])?'':'<span>'+esc(r[3])+'</span>';
  return '<article class="hotel-card '+status+'"'+(full?'':' data-hotel-card="'+esc(r[0])+'"')+'> '+
    (full?'':'<button class="row-toggle" type="button" aria-haspopup="dialog" aria-controls="hotelDialog" aria-label="查看飯店介紹 · '+esc(local||r[0])+'"></button>')+
    '<div class="hotel-top"><div class="hotel-tags"><span class="book-status '+status+'">'+esc(badge)+'</span>'+tags+'</div>'+
    '<button type="button" class="star" aria-label="關注 '+esc(r[0])+'" aria-pressed="'+selected+'" data-name="'+esc(r[0])+'">'+(selected?'★':'☆')+'</button></div>'+
    '<div class="name">'+title+'<h3>'+esc(r[0])+'</h3>'+romanized+'</div>'+
    '<div class="where"><span>'+esc(locationText(o))+'</span>'+brand+'</div>'+
    '<div class="plan"><div class="opening-line"><span>'+esc(label)+'</span><strong class="hotel-opening">'+esc(timing)+'</strong></div>'+stayFacts(b)+'</div>'+
    (intro?'<p class="book-note">'+esc(intro)+'</p>':'')+
    '<div class="card-actions">'+(full?action+hotelDetails(o,true):'<button type="button" class="detail-trigger" aria-haspopup="dialog" aria-controls="hotelDialog">查看介紹</button>'+action)+'</div></article>';
}
async function loadRelatedGuides(d){
  const slot=d.querySelector('[data-hotel-brand]');
  if(!slot||slot.dataset.loaded)return;
  slot.dataset.loaded='true';
  try{
    const {index,plans}=await HotelLinks.load();
    const entry=index.exact(slot.dataset.hotelBrand);
    if(!entry||!slot.isConnected)return;
    const buttons=['<a href="'+esc(HotelLinks.brandURL(entry))+'">品牌指南 · '+esc(entry.name)+'</a>',
      ...index.plansFor(entry,plans).map(p=>'<a href="'+esc(HotelLinks.planURL(p))+'">會員制度 · '+esc(p.name)+'</a>')];
    slot.innerHTML='<b>相關指南</b><div class="related-links">'+buttons.join('')+'</div><p class="related-hint">會員禮遇以飯店實際加入計畫及適用條款為準。</p>';
    slot.hidden=false;
  }catch{delete slot.dataset.loaded}
}
const hotelDialog=$('hotelDialog'),dialogContent=$('hotelDialogContent');
let dialogReturnFocus=null,backdropDown=false;
function openHotelDialog(hotel,trigger){
  if(!hotel)return;
  dialogReturnFocus=trigger;
  hotelDialog.setAttribute('aria-label','飯店介紹 · '+(hotel.booking?.localName||hotel.row[0]));
  dialogContent.innerHTML=card(hotel,true);
  if(!hotelDialog.open)hotelDialog.showModal();
  dialogContent.scrollTop=0;
  $('hotelDialogClose').focus({preventScroll:true});
  loadRelatedGuides(dialogContent);
}
function finishHotelDialog(){
  dialogContent.replaceChildren();
  const trigger=dialogReturnFocus;
  dialogReturnFocus=null;
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
  else $('q').focus({preventScroll:true});
}
function closeHotelDialog(){
  if(hotelDialog.open)hotelDialog.close();
  finishHotelDialog();
}
$('hotelDialogClose').addEventListener('click',closeHotelDialog);
hotelDialog.addEventListener('cancel',event=>{event.preventDefault();closeHotelDialog();});
hotelDialog.addEventListener('pointerdown',event=>{backdropDown=event.target===hotelDialog});
hotelDialog.addEventListener('click',event=>{
  if(backdropDown&&event.target===hotelDialog)closeHotelDialog();
  backdropDown=false;
  const btn=event.target.closest('.star');
  if(btn)toggleFavorite(btn.dataset.name);
});
hotelDialog.addEventListener('close',()=>{if(!hotelDialog.open&&dialogContent.childElementCount)finishHotelDialog();});
function splitRow(o,i){
  const r=o.row,b=o.booking,status=stateOf(o),local=b?.localName;
  return '<button type="button" class="split-row" data-split-index="'+i+'" aria-controls="splitDetail" aria-pressed="'+(r[0]===splitHotel)+'">'+
    '<span class="split-row-top"><span class="book-status '+status+'">'+esc(stateLabel(status,r[4]))+'</span>'+
    '<span class="split-fav" '+(fav.includes(r[0])?'':'hidden')+' aria-label="已關注">★</span></span>'+
    '<span class="split-name">'+esc(local||r[0])+'</span>'+
    (local&&local!==r[0]?'<span class="split-english">'+esc(r[0])+'</span>':'')+
    '<span class="split-location">'+esc(locationText(o))+'</span>'+
    '<span class="split-date">'+esc(timingText(o))+'</span></button>';
}
function selectSplit(index){
  const hotel=visibleRows[index],panel=$('splitDetail');
  if(!hotel||!panel)return;
  splitHotel=hotel.row[0];
  for(const button of $('splitRows').children)button.setAttribute('aria-pressed',String(Number(button.dataset.splitIndex)===index));
  panel.innerHTML=card(hotel,true);
  panel.setAttribute('aria-label','飯店詳情 · '+(hotel.booking?.localName||hotel.row[0]));
  panel.scrollTop=0;
  loadRelatedGuides(panel);
}
function renderResults(visible){
  const results=$('results');
  if(results.classList.contains('split')&&visible.length){
    if(!visible.some(o=>o.row[0]===splitHotel))splitHotel=visible[0].row[0];
    const index=visible.findIndex(o=>o.row[0]===splitHotel);
    results.innerHTML='<div class="split-list"><div class="split-list-title"><strong>飯店清單</strong><span>本頁 '+visible.length+' 間</span></div><div id="splitRows" role="group" aria-label="選擇飯店">'+visible.map(splitRow).join('')+'</div></div>'+
      '<div id="splitDetail" role="region" aria-label="飯店詳情" tabindex="0"></div>';
    selectSplit(index);
    // Keep a retained selection in view without scrolling the outer page.
    const rows=$('splitRows'),selected=rows.children[index];
    rows.scrollTop=Math.max(0,selected.getBoundingClientRect().top-rows.getBoundingClientRect().top-rows.clientHeight/3);
    return;
  }
  const emptyWatch=$('favorites').checked&&!fav.length;
  const empty=emptyWatch?'還沒有關注的飯店。點選飯店旁的 ☆ 即可加入。':'沒有符合條件的飯店。';
  results.innerHTML=visible.map(o=>card(o)).join('')||
    '<div class="empty">'+empty+'<button id="clear" type="button">'+(emptyWatch?'取消僅關注':'清除所有篩選')+'</button></div>';
  if($('clear'))$('clear').onclick=()=>{
    if(emptyWatch)$('favorites').click();else reset();
    $('q').focus();
  };
}
function toggleFavorite(name){
  const selected=fav.includes(name);
  fav=selected?fav.filter(n=>n!==name):[...fav,name];
  try{localStorage.setItem(watchKey,JSON.stringify(fav))}catch{}
  for(const btn of document.querySelectorAll('.star')){
    if(btn.dataset.name!==name)continue;
    btn.textContent=selected?'☆':'★';
    btn.setAttribute('aria-pressed',String(!selected));
  }
  const listRow=$('splitRows')?.querySelector('[aria-pressed=true] .split-fav');
  if(listRow&&splitHotel===name)listRow.hidden=selected;
  if($('favorites').checked)render();
}
$('results').addEventListener('click',event=>{
  const select=event.target.closest('[data-split-index]');
  if(select){selectSplit(Number(select.dataset.splitIndex));return;}
  const btn=event.target.closest('.star');
  if(btn){toggleFavorite(btn.dataset.name);return;}
  const row=event.target.closest('[data-hotel-card]');
  if(!row||event.target.closest('a'))return;
  const trigger=event.target.closest('.detail-trigger,.row-toggle');
  if(event.target.closest('button')&&!trigger)return;
  if(!trigger&&window.getSelection()?.toString())return;
  const hotel=visibleRows.find(o=>o.row[0]===row.dataset.hotelCard);
  openHotelDialog(hotel,trigger||row.querySelector($('results').classList.contains('compact')?'.row-toggle':'.detail-trigger'));
});
const summary=[['已收錄',groups.reduce((sum,g)=>sum+g.count,0)],['官方來源',groups.reduce((sum,g)=>sum+g.official,0)],['媒體資訊',groups.reduce((sum,g)=>sum+g.count-g.official,0)],['有資料市場',90]];
$('stats').textContent=summary.map(([key,value])=>key+' '+value).join('　·　');
for(const g of groups)$('region').add(new Option(g.label,g.key));
for(const [key,label] of Object.entries(states)){
  const btn=document.createElement('button');
  btn.type='button';btn.dataset.state=key;
  btn.innerHTML='<span>'+label+'</span><b>–</b>';
  btn.disabled=true;
  btn.onclick=()=>{
    if(btn.getAttribute('aria-pressed')==='true')return;
    bookState=key;page=1;render();saveView(true);
  };
  $('bookStates').append(btn);
}

function choices(){
  const rows=records.filter(o=>$('region').value==='overview'||o.market===$('region').value);
  const distinct=values=>[...new Set(values.filter(Boolean))];
  options('country',distinct(rows.map(o=>o.row[1])).sort(sortCountry),'所有國家／市場');
  const local=rows.filter(o=>!$('country').value||o.row[1]===$('country').value);
  options('adminDivision1',distinct(local.map(o=>o.adminDivision1)).sort(sortCountry),'所有行政區');
  const previousBrand=$('brand').value;
  options('brand',distinct(local.map(o=>o.row[3])).sort(),'所有品牌');
  if(linkedBrand){const value='@'+linkedBrand.id;$('brand').add(new Option(linkedBrand.name+'（品牌指南）',value));if(previousBrand===value)$('brand').value=value;}
}
function sortHotels(a,b){
  const place=()=>sortCountry(a.row[1],b.row[1]);
  const year=()=>a.row[4].localeCompare(b.row[4]);
  const rank={open:0,closed:1,pending:2,none:3};
  const priority=()=>rank[stateOf(a)]-rank[stateOf(b)];
  const order=$('sort').value;
  if(order==='place')return place()||year()||priority();
  if(order==='year')return year()||place()||priority();
  const stay=o=>o.booking?.firstStay||o.booking?.sampleStay||'9999';
  return priority()||place()||year()||stay(a).localeCompare(stay(b));
}
// One set of cards powers both views, including watch buttons and open details.
const layoutKey='hotel-layout-v1',desktopLayoutKey='hotel-desktop-layout-v1';
const wide=matchMedia('(min-width:1100px)');
let baseLayout='cards',desktopLayout='';
try{
  baseLayout=localStorage.getItem(layoutKey)==='list'?'list':'cards';
  const saved=localStorage.getItem(desktopLayoutKey);
  if(['cards','list','split'].includes(saved))desktopLayout=saved;
}catch{}
function setLayout(value,preserve=false){
  const layout=(!wide.matches&&value==='split')?baseLayout:value;
  const list=layout==='list',split=layout==='split';
  const results=$('results'),wasSplit=results.classList.contains('split');
  const top=$('quickBar').hidden?0:$('quickBar').offsetHeight;
  const anchor=preserve&&top&&!split&&!wasSplit&&Array.from(results.children).find(el=>el.getBoundingClientRect().bottom>top+12);
  results.classList.toggle('compact',list);
  results.classList.toggle('split',split);
  for(const button of document.querySelectorAll('[data-layout]')){
    button.setAttribute('aria-pressed',String(button.dataset.layout===layout));
  }
  if(ready&&!$('resultLine').hidden&&wasSplit!==split){
    renderResults(visibleRows);
    if(preserve&&(top||split))$('resultLine').scrollIntoView({block:'start'});
  }
  if(anchor)anchor.scrollIntoView({block:'start'});
  if(preserve)try{
    if(wide.matches){desktopLayout=layout;localStorage.setItem(desktopLayoutKey,layout)}
    else{baseLayout=layout;localStorage.setItem(layoutKey,layout)}
  }catch{}
  if(ready)scheduleQuickBar();
}
for(const button of document.querySelectorAll('[data-layout]')){
  button.onclick=()=>{
    if(button.getAttribute('aria-pressed')!=='true')setLayout(button.dataset.layout,true);
  };
}
function responsiveLayout(){setLayout(wide.matches?(desktopLayout||baseLayout):baseLayout)}
wide.addEventListener('change',responsiveLayout);
responsiveLayout();

function refreshQuickBar(){
  const navBottom=Math.max(0,document.querySelector('.primary-nav').getBoundingClientRect().bottom);
  $('quickBar').hidden=$('resultLine').hidden||!shown.length||
    $('resultLine').getBoundingClientRect().bottom>navBottom||$('pager').getBoundingClientRect().bottom<navBottom;
}
let pendingScroll=false;
function scheduleQuickBar(){
  if(pendingScroll)return;
  pendingScroll=true;
  requestAnimationFrame(()=>{pendingScroll=false;refreshQuickBar()});
}
window.addEventListener('scroll',scheduleQuickBar,{passive:true});
window.addEventListener('resize',scheduleQuickBar);
$('quickSearch').onclick=()=>{
  $('q').focus({preventScroll:true});
  document.querySelector('.tools').scrollIntoView({block:'start'});
};
$('quickFilter').onclick=()=>{
  setAdvanced(true);
  $('moreFilters').focus({preventScroll:true});
  document.querySelector('.tools').scrollIntoView({block:'start'});
};
$('backTop').onclick=()=>{
  $('openingLink').focus({preventScroll:true});
  window.scrollTo(0,0);
};

function showFilters(q,region,year,active){
  const applied=$('applied');
  const entries=[];
  if(q)entries.push(['q','「'+q+'」']);
  if(region!=='overview')entries.push(['region',$('region').selectedOptions[0].textContent]);
  if(year)entries.push(['year',$('year').selectedOptions[0].textContent]);
  for(const id of active)entries.push([id,id==='official'?'僅官方確認':id==='brand'?$(id).selectedOptions[0]?.textContent:$(id).value]);
  if($('favorites').checked)entries.push(['favorites','僅關注']);
  if(bookState&&bookState!=='all'){
    const statusLabel=$('bookStates').querySelector('[data-state="'+bookState+'"] span').textContent;
    entries.push(['status',year?states[bookState]:statusLabel]);
  }
  applied.hidden=!entries.length;
  applied.replaceChildren(...entries.map(([id,label],index)=>{
    const chip=document.createElement('button');
    chip.type='button';
    chip.dataset.remove=id;
    chip.setAttribute('aria-label','移除條件 '+label);
    const caption=document.createElement('span');
    caption.textContent=label;
    chip.append(caption);
    chip.onclick=()=>{
      if(id==='status'||bookState==='all')bookState='';
      if(id==='favorites'||id==='official')$(id).checked=false;
      else if(id!=='status')$(id).value=id==='region'?'overview':'';
      // Removing a parent widens the choices. Retain valid, more specific filters.
      if(id==='region'||id==='country')choices();
      page=1;render();saveView(true);
      const next=applied.children[index]||applied.lastElementChild||$('moreFilters');
      next.focus({preventScroll:true});
    };
    return chip;
  }));
}
function render(){
  if(!ready)return;
  const q=$('q').value.trim(),region=$('region').value,year=$('year').value;
  const active=advanced.filter(id=>id==='official'?$(id).checked:$(id).value);
  $('filterCount').textContent=active.length||'';
  // An explicit choice of All is different from a fresh visit with no filters.
  const filtered=q||region!=='overview'||year||active.length||$('favorites').checked;
  const noCoverage=year&&records.some(o=>o.row[4]===year)&&
    !records.some(o=>o.row[4]===year&&stateOf(o)!=='none');
  if(noCoverage)bookState='';
  const selected=bookState||(filtered?'all':'');
  scheduleQuickBar();
  const base=records.filter(o=>{
    const r=o.row;
    return (region==='overview'||o.market===region)&&(!year||r[4]===year)&&
      (!$('country').value||r[1]===$('country').value)&&(!$('adminDivision1').value||o.adminDivision1===$('adminDivision1').value)&&
      (!$('brand').value||($('brand').value.startsWith('@')?linkIndex?.matches(r[3],$('brand').value.slice(1)):r[3]===$('brand').value))&&(!$('official').checked||o.official)&&
      (!$('favorites').checked||fav.includes(r[0]))&&(!$('openingType').value||openingType(o)===$('openingType').value)&&
      (!q||matchesHotel(o,q));
  });
  for(const btn of $('bookStates').children){
    const key=btn.dataset.state;
    const matching=key==='all'?base:base.filter(o=>stateOf(o)===key);
    const count=matching.length;
    if(showYear(key)){
      const firstYear=matching[0]?.row[4];
      const commonYear=matching.every(o=>o.row[4]===firstYear)?firstYear:'';
      btn.querySelector('span').textContent=stateLabel(key,year||commonYear);
    }
    btn.querySelector('b').textContent=count;
    btn.setAttribute('aria-pressed',String(key===selected));
    btn.disabled=false;
    btn.hidden=key==='none'&&!count&&bookState!==key;
  }
  showFilters(q,region,year,active);
  $('bookStates').hidden=!!noCoverage;
  $('noCoverage').hidden=!noCoverage&&selected!=='none';
  $('startPrompt').hidden=!!selected;
  $('resultLine').hidden=!selected;
  $('pager').replaceChildren();
  if(!selected){
    shown=[];visibleRows=[];splitHotel='';
    $('count').textContent='';
    $('export').disabled=true;
    $('results').replaceChildren();
    return;
  }
  shown=base.filter(o=>selected==='all'||stateOf(o)===selected).sort(sortHotels);
  const max=Math.max(1,Math.ceil(shown.length/pageSize));
  page=Math.max(1,Math.min(page,max));
  visibleRows=shown.slice((page-1)*pageSize,page*pageSize);
  $('count').textContent='符合 '+shown.length+' 間'+(max>1?' · 第 '+page+' / '+max+' 頁':'');
  $('quickCount').textContent=$('count').textContent;
  $('export').disabled=!shown.length;
  renderResults(visibleRows);
  if(max>1){
    for(const [label,delta] of [['上一頁',-1],['下一頁',1]]){
      const button=document.createElement('button');
      button.type='button';button.textContent=label;button.disabled=delta<0?page===1:page===max;
      button.onclick=()=>{page+=delta;render();$('count').scrollIntoView({block:'start'})};
      $('pager').append(button);
    }
  }
}
function setAdvanced(open){
  $('advanced').hidden=!open;
  $('moreFilters').setAttribute('aria-expanded',String(open));
}
$('moreFilters').onclick=()=>setAdvanced($('advanced').hidden);

// Read former reservation links as filtered views of the one hotel list.
function readView(){
  const params=new URLSearchParams(location.search);
  const legacy=params.get('region')==='booking',area=legacy?params.get('area'):params.get('region');
  linkedBrand=linkIndex?.byId.get(params.get('brandId'))||linkedBrand;
  const requestedCountry=params.get('country')||(legacy&&area==='中國大陸'?'中國大陸':'');
  const resolvedArea=(area==='asia'&&requestedCountry==='中國大陸')||area==='中國大陸'?'china':area;
  const market=groups.find(g=>g.key===resolvedArea);
  $('region').value=market?.key||'overview';
  $('year').value=params.get('year')??(legacy?'2027':'');
  if($('year').selectedIndex<0)$('year').value='';
  const state=params.get('status');
  bookState=Object.hasOwn(states,state)?state:'';
  const saved=history.state?.tracker||{};
  $('q').value=saved.q||'';
  $('favorites').checked=!!saved.favorites;
  $('official').checked=!!saved.official;
  $('sort').value=saved.sort||'booking';
  $('country').value='';choices();
  $('country').value=requestedCountry||(legacy&&!market&&area)||'';
  if($('country').selectedIndex<0)$('country').value='';
  choices();
  for(const id of ['adminDivision1','brand','openingType']){
    $(id).value=id==='brand'?(params.get('brandId')&&linkedBrand?.id===params.get('brandId')?'@'+linkedBrand.id:params.get('brand')||saved[id]||''):saved[id]||'';
    if($(id).selectedIndex<0)$(id).value='';
  }
  setAdvanced(advanced.some(id=>id==='official'?$(id).checked:$(id).value));
  page=1;render();
}
function saveView(push=false){
  if(!ready)return;
  const target=new URL(location.href);
  const params=target.searchParams;
  params.delete('area');
  for(const [key,value] of [['region',$('region').value==='overview'?'':$('region').value],['year',$('year').value],
      ['status',bookState],['country',$('country').value]]){
    if(value)params.set(key,value);else params.delete(key);
  }
  const val=$('brand').value;
  params.delete('brandId');params.delete('brand');
  if(val.startsWith('@'))params.set('brandId',val.slice(1));else if(val)params.set('brand',val);
  const tracker={favorites:$('favorites').checked,official:$('official').checked};
  for(const id of ['q','adminDivision1','brand','openingType','sort'])tracker[id]=$(id).value;
  try{
    if(push&&target.href!==location.href)history.pushState({tracker},'',target);
    else history.replaceState({tracker},'',target);
  }catch{} // Sandboxed previews may not allow URL changes.
}
window.addEventListener('popstate',()=>{if(ready)readView()});
function reset(){
  $('region').value='overview';
  for(const id of ['q','year','country','adminDivision1','brand','openingType'])$(id).value='';
  for(const id of ['official','favorites'])$(id).checked=false;
  $('sort').value='booking';bookState='';page=1;
  choices();render();saveView(true);
}
$('resetFilters').onclick=()=>reset();
for(const id of ['q','year','region','sort','favorites',...advanced]){
  $(id).addEventListener(id==='q'?'input':'change',()=>{
    if(id!=='sort'&&bookState==='all')bookState='';
    if(id==='region')$('country').value='';
    if(id==='region'||id==='country'){
      $('adminDivision1').value='';$('brand').value='';choices();
    }
    page=1;render();saveView(['region','year','country'].includes(id));
  });
}
async function refresh(){
  const controls=document.querySelectorAll('.tools input,.tools select,.tools button,#resetFilters,#sort');
  controls.forEach(el=>el.disabled=true);
  $('results').setAttribute('aria-busy','true');
  $('count').textContent='載入中…';
  $('results').replaceChildren();
  try{
    const [lists,timeline]=await Promise.all([Promise.all(groups.map(g=>load(g.key))),load('hotel-history').catch(()=>null)]);
    hotelTimeline=timeline&&typeof timeline==='object'&&!Array.isArray(timeline)?timeline:Object.create(null);
    records=lists.flatMap((rows,i)=>rows.filter(o=>!o.outOfScope).map(o=>({...o,market:groups[i].key})));
    restoreRenamedFavorites(records);
    if(new URLSearchParams(location.search).has('brandId')){try{linkIndex=(await HotelLinks.load()).index}catch{}}
    const updated=records.flatMap(o=>[o.checked,o.booking?.checked]).filter(Boolean).sort().pop();
    if(updated)$('lastUpdated').textContent='Last updated · '+bookDate(updated);
    ready=true;
    readView();
    controls.forEach(el=>el.disabled=false);
  }catch(error){
    ready=false;
    console.error('Unable to load hotel data',error);
    $('startPrompt').hidden=true;
    $('resultLine').hidden=false;
    $('count').textContent='資料載入失敗，請重試。';
    const retry=document.createElement('button');retry.textContent='重新載入';retry.onclick=refresh;
    $('results').replaceChildren(retry);
  }finally{$('results').setAttribute('aria-busy','false')}
}
$('export').onclick=()=>{const csv=[['Hotel','Country','Administrative Division 1','City','Brand','Year','Timing','Source','Evidence','Former Name','Booking Status','Checked','Original Development','Opening Type','Booking Channel','Booking Start','First Stay','Stay Note','Booking Deadline','Booking URL','Booking Notes','Booking Checked','Local Name','Opening Label','First Stay Label','Sample Check-in','Stay Through','Minimum Nights','No Rooms Before','Booking Conditions','Progress','Risk','Reservation Classification'],...shown.map(o=>[...o.row.slice(0,2),o.adminDivision1||'',...o.row.slice(2,7),o.official?'OFFICIAL':'REPORTED',o.formerName||'',o.bookingStatus||'',o.checked,o.originalDevelopment||'',openingType(o),o.booking?.channel,o.booking?.salesStart,o.booking?.firstStay,o.booking?.stayNote,o.booking?.salesEnd,sourceAddress(o.booking?.url),o.booking?.note,o.booking?.checked,o.booking?.localName,o.booking?.openingLabel,o.booking?.stayLabel,o.booking?.sampleStay,o.booking?.stayThrough,o.booking?.minNights,o.booking?.noRoomsBefore,o.booking?.terms,o.progress,o.risk,states[stateOf(o)]])].map(r=>r.map(csvField).join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='hotel-openings.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};refresh();
function csvField(value){
 const text=String(value??'');
 const safe=/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text)?"'"+text:text;
 return '"'+safe.replaceAll('"','""')+'"';
}
