const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let groups=[],alliances=[],guideIndex=null,targetBrand='',visibleGroups=[],directoryView='group';
let groupStoryCounts=new Map();
const disclosureState=new Map();
let disclosureMode='browse';
function disclosure(key,defaultOpen=false){key=disclosureMode+'|'+key;return ' data-disclosure="'+esc(key)+'"'+((disclosureState.has(key)?disclosureState.get(key):defaultOpen)?' open':'')}
function rememberDisclosures(){const root=$('guideDialogContent');if(!root?.querySelectorAll)return;for(const el of root.querySelectorAll('details[data-disclosure]'))disclosureState.set(el.dataset.disclosure,el.open)}
document.addEventListener('error',event=>{
 if(event.target?.matches?.('img.flat-country-flag'))event.target.hidden=true;
},true);
function flag(code){if(!/^[A-Z]{2}$/.test(code||''))return '';return '<img class="flat-country-flag" alt="" aria-hidden="true" loading="lazy" src="https://flagcdn.com/w40/'+code.toLowerCase()+'.png">'}
const categories=[["ultra","頂級奢華品牌","ULTRA LUXURY"],["luxury","奢華品牌","LUXURY"],["upper-upscale","高階高端品牌","UPPER UPSCALE"],["upscale","高端品牌","UPSCALE"],["upper-midscale","中高階品牌","UPPER MIDSCALE"],["midscale","中階品牌","MIDSCALE"],["economy","經濟型品牌","ECONOMY"],["other","定位待確認／跨級距","UNCLASSIFIED / MULTI-SCALE"]];
const productTypes=[["full","完整服務型飯店","完整服務"],["select","精選／精簡服務型飯店","精選服務|精簡服務|精簡住宿"],["lifestyle","生活風格飯店","生活風格|社交、工作及休閒"],["boutique","精品飯店","精品"],["collection","精選飯店系列","精選系列|精選飯店|飯店精選|旅宿系列|精選住宿|精選旅宿|飯店系列"],["resort","度假村及度假旅宿","度假村|度假飯店|度假酒店|度假住宿|度假旅宿"],["apartment","酒店式公寓","酒店式公寓|服務式公寓"],["aparthotel","公寓式飯店及住宿","公寓式"],["extended","長住型飯店","長住"],["wellness","健康養生旅宿","養生|健康|身心|健身|運動|水療"],["inclusive","全包式度假村","全包式"],["club","會員制度假住宿","分時度假|會員制度假|度假會籍|會員住宿"],["special","特色旅宿","木屋|民宿|野生動物|山岳|溫泉旅館|戶外|自然旅宿|自然沉浸|獨棟別墅|特色旅宿|青年旅舍|露營|營地|葡萄園"],["design","設計及藝術飯店","設計導向|設計及|藝術文化|藝術導向|藝術與|藝術、|建築設計|時尚設計|餐飲及設計|文化及設計"],["heritage","歷史文化旅宿","歷史地標|歷史文化|歷史建築|歷史目的地"],["urban","都市及商務觀光飯店","都市飯店|都市酒店|商務.{0,6}觀光|都市商務|都市觀光|商務飯店|商務酒店"],["suite","套房型住宿","全套房|套房飯店|套房酒店"],["lodging","住宿主體型飯店","住宿主體型"],["self-catering","自助式公寓","自助式公寓"]];
function brandMarket(b){
  const map={"Luxury":"luxury","Upper Upscale":"upper-upscale","Upscale":"upscale","Upper Midscale":"upper-midscale","Midscale":"midscale","Economy":"economy"};
  const p=String(b.marketPosition||"").trim(), scope=String(b.chainScaleScope||"");
  if(!b.positioningSource)return {key:"other",basis:"待專項查證"};
  if(b.category==="other")return {key:"other",basis:"現行定位／營運狀態待確認"};
  if(b.recordKind==="operatingPlatform"||b.id==="LHI-BRD-00334")return {key:"other",basis:"營運平台，非單一住宿品牌"};
  const official=String(b.officialMarketSegment||"").trim();
  if(official==="Ultra Luxury")return {key:"ultra",basis:"官方市場定位"};
  if(map[official])return {key:map[official],basis:"官方市場定位"};
  if(official)return {key:"other",basis:"官方跨級距"};
  if(b.editorialMarketTier==="Ultra Luxury")return {key:"ultra",basis:"本站編輯分類，"+(b.editorialMarketEvidence||"品牌級證據")+"；非STR獨立級距"};
  if(map[b.editorialMarketTier])return {key:map[b.editorialMarketTier],basis:"本站編輯分類"};
  if(/^ultra[- ]luxury(?:（品牌官方定位）)?$/i.test(p))return {key:"ultra",basis:"品牌定位／編輯分類，非STR獨立級距"};
  if(/Mitsui Garden Hotel 整體品牌/.test(scope)||b.name==="Mitsui Garden Hotels PREMIER")return {key:b.name==="Mitsui Garden Hotels"?"upper-midscale":"upscale",basis:"系列編輯定位，非獨立STR"};
  if(b.name==="Hotel Okura")return {key:"upper-upscale",basis:"整體品牌STR參考，非獨立系列級距"};
  if(b.chainScale){return map[b.chainScale]?{key:map[b.chainScale],basis:"STR品牌房價級距"}:{key:"other",basis:"已記錄STR跨級距，非未查證"}}
  if(/(?:–|至).*(?:Upscale|Luxury|Midscale|Economy)/i.test(p))return {key:"other",basis:"已記錄官方跨級距，非未查證"};
  if(map[p])return {key:map[p],basis:"現有定位紀錄，非獨立STR"};
  if(/^(Luxury（品牌官方定位）|Luxury（東京旗艦官方定位）|Luxury \/ personalised hospitality|Luxury \/ five-star positioning|Luxury hotels|Classic Luxury|Contemporary urban luxury|Experiential luxury|Boutique and luxury)$/.test(p))return {key:"luxury",basis:"現有官方定位／編輯分類，非獨立STR"};
  if(/^(Upscale lifestyle|Upmarket lifestyle|Premium business hotel|Premium homestays)$/.test(p))return {key:"upscale",basis:"現有定位／編輯分類，非獨立STR"};
  if(p==="Midscale / Select")return {key:"midscale",basis:"現有官方定位，非獨立STR"};
  return {key:"other",basis:p?"現有定位不足以判定單一級距":"獨立市場級距待確認"};
}
function brandTypes(b){
  if(!b.positioningSource||b.category==="other"||b.recordKind==="operatingPlatform"||b.id==="LHI-BRD-00334")return [];
  const s=String(b.accommodationType||"");
  return productTypes.filter(t=>new RegExp(t[2]).test(s)).map(t=>t[0]);
}
function typeLabels(b){return brandTypes(b).map(k=>productTypes.find(t=>t[0]===k)[1]);}
function marketLabel(b){if(b.officialMarketSegment==="Upscale–Upper Upscale")return "高端至高階高端";return categories.find(t=>t[0]===brandMarket(b).key)[1];}
const officialPositionLabels={"Private retreats / quiet luxury":"私密度假旅宿／低調奢華","Performance-led wellness":"運動表現導向的健康養生","Distinctive hotels, resorts and safari lodges":"特色飯店、度假村及野生動物探索旅宿","Historic hotels and slow travel":"歷史飯店及慢旅行","Bespoke luxury":"客製化奢華體驗","Extended stay / apartments":"長住型住宿／公寓","Upscale / all-suite":"高端／全套房","Upper upscale lifestyle":"高階高端生活風格","Upper midscale":"中高階","Upscale":"高端","Vacation ownership / upscale suites":"度假產權會籍／高端套房","Lower midscale / long-stay":"偏低價位的中階／長住型","Premium economy":"高級經濟型","Midscale":"中階","Upper midscale lifestyle":"中高階生活風格","Upscale / select-service":"高端／精選服務型","Select-service":"精選服務型","Upper midscale / short stay":"中高階／短期住宿","Upper midscale / extended stay":"中高階／長住型","Upscale collection":"高端精選系列","Upper Midscale":"中高階","Upper Upscale":"高階高端","Luxury":"奢華","Upscale–Upper Upscale":"高端至高階高端","Ultra Luxury":"頂級奢華","Lifestyle":"生活風格","Midscale / Upscale":"中階至高端","Upper Upscale–entry-level Luxury":"高階高端至入門奢華","Historic icons":"歷史地標飯店","Urban landmarks":"都市地標飯店","Timeless quality":"歷久彌新的品質","Oasis for the senses":"感官休憩體驗","Gateway to a new world":"探索新世界的旅宿","Upmarket lifestyle":"高端生活風格","Advanced simplicity":"進階簡約住宿","Alternative to traditional luxury":"有別於傳統奢華的住宿體驗","Personalised hospitality":"個人化款待","Contemporary urban hotels":"當代都市飯店","Rural experiential hotels":"鄉村體驗型飯店","Personalised Maisons":"個人化宅邸式旅宿","Bare Luxury":"自然簡約奢華","Premium homestays":"高級民宿","Experiential leisure":"體驗式度假","Intimate design-led hotels":"小型設計導向飯店","Individualised hotels reflecting local culture":"展現當地文化的個性化飯店","Relaxed contemporary hospitality":"自在的當代款待","Contemporary spacious rooms and suites":"當代寬敞客房及套房","Flagship luxury hotels and resorts":"旗艦奢華飯店及度假村","Hotel residences":"酒店式公寓","Design and lifestyle":"設計及生活風格","Compact functional hotels":"精簡機能型飯店","Minimalist wellbeing":"簡約健康養生","Relatively affordable / home comfort":"相對實惠／居家舒適","Nature immersion":"自然沉浸體驗","Wellbeing":"健康養生","Heritage collection":"歷史文化精選系列","Mixed collection":"多元旅宿精選系列"};
function officialPositionLabel(value){return value?(officialPositionLabels[value]||value):'';}
function brandLocation(b){
  const first=b.debutCode&&$('countryScope')?.value==='debut';
  if(first)return flag(b.debutCode)+esc((b.debutMultiple?'首批 · ':'首店 · ')+b.debutCountry);
  return flag(b.countryCode)+esc(b.countryCode?b.country:'歸屬地待確認');
}
function brandDetails(b,groupId){
  const m=brandMarket(b),tags=typeLabels(b);
  const owner=groups.find(g=>g.id===groupId);
  const ownerLabel=owner?(owner.zh&&owner.zh!==owner.name?owner.zh+' · '+owner.name:owner.name):'待確認';
  const platform=b.recordKind==='operatingPlatform';
  const official=b.officialDevelopmentSegment?officialPositionLabel(b.officialDevelopmentSegment):
    b.officialMarketSegment?officialPositionLabel(b.officialMarketSegment)+'（官方市場分類）':
    platform?'不適用（營運平台）':'未確認官方定位';
  const str=b.chainScale?b.chainScale+(b.chainScaleAsOf?'（'+b.chainScaleAsOf+'）':''):
    platform?'不適用（營運平台）':'未獨立確認';
  const market=platform?'不適用（營運平台）':marketLabel(b)+(b.officialMarketSegment?'（官方定位）':(m.key==='ultra'||b.editorialMarketTier)?'（本站編輯分類）':m.key==='other'&&m.basis.includes('跨級距')?'（跨級距）':m.basis==='STR品牌房價級距'?'（STR參考）':m.key!=='other'&&!b.chainScale?'（品牌定位）':'');
  const line=(label,value,cls='',icon='')=>value?'<div class="brand-fact'+(cls?' '+cls:'')+'"><strong>'+esc(label)+'</strong><span>'+icon+esc(value)+'</span></div>':'';
  const primary='<div class="brand-key-grid">'+
    line('集團／收錄關係',ownerLabel,'brand-key-owner')+
    line('品牌國別',b.countryCode?b.country:'待確認','brand-key-origin',flag(b.countryCode))+
    line('官方品牌定位',official,'brand-key-position')+
    line('STR 房價級距',str,'brand-key-str')+'</div>';
  const secondary='<div class="brand-secondary-facts">'+
    line(b.debutMultiple?'首批據點':'首店所在地',b.debutCountry)+
    line('集團品牌分類',portfolioLabel(portfolioSegment(b,groupId),groupId)||'待確認')+
    line('品牌星等',b.officialStarPositioning||'未確認統一星等')+
    line('市場級距參考',market)+
    line('STR 適用範圍',b.chainScaleScope==='品牌整體'?'':b.chainScaleScope)+
    (tags.length?'<div class="brand-type-tags">'+tags.map(t=>'<span class="brand-type-tag">'+esc(t)+'</span>').join('')+'</div>':'')+'</div>';
  const sources=sourceLink(b.officialSegmentSource||b.source||b.positioningSource,'品牌資料來源')+
    (b.officialDevelopmentSegmentSource&&b.officialDevelopmentSegmentSource!==(b.officialSegmentSource||b.source||b.positioningSource)?' '+sourceLink(b.officialDevelopmentSegmentSource,'官方定位來源'):'')+' '+
    sourceLink(b.heritageSource,'品牌沿革與背景')+(b.countrySource&&b.countrySource!==b.heritageSource?' '+sourceLink(b.countrySource,'國別依據'):'')+(b.chainScaleSource?sourceLink(b.chainScaleSource,'STR 級距來源'):'');
  return '<article class="brand-intro" data-brand-intro-id="'+esc(b.id)+'"><div class="brand-intro-title"><h2 class="brand-name">'+esc(b.name)+'</h2></div>'+
    '<div class="brand-facts"><h3 class="brand-section-title">品牌概覽</h3>'+primary+secondary+'</div>'+
    '<div class="brand-story"><h3 class="brand-section-title">品牌故事</h3><p>'+esc(b.description)+'</p>'+(b.countryNote?'<p class="brand-country-note">國別依據：'+esc(b.countryNote)+'</p>':'')+'</div>'+
    '<div class="brand-related-section"><h3 class="brand-section-title">相關資訊</h3>'+brandRelated(b.id)+'</div>'+
    '<div class="brand-source-section"><h3 class="brand-section-title">資料來源</h3><div class="brand-evidence">'+sources+'</div></div></article>';
}

const portfolioLabels={"Cultural luxury":"文化奢華","Boutique hot spring resorts":"精品溫泉度假","Urban resort":"城市度假","Luxury villas":"奢華別墅","Hostel":"青年旅館","City hotels":"城市旅宿","Heritage resorts":"歷史建築度假旅宿","Serviced apartments":"酒店式公寓","City boutique hotels":"都會精品酒店","Hot spring resorts":"溫泉度假酒店","Design boutique hotels":"精品設計酒店","Smart social hotels":"智慧社交旅店","Luxury":"奢華品牌","Premium":"高級品牌","Select":"精選服務型品牌","Midscale":"中階品牌","Economy":"經濟型品牌","Longer Stays":"長住型品牌","Luxury & Lifestyle":"奢華與生活風格","Lifestyle":"生活風格品牌","Inclusive Collection":"全包式度假系列","Classics":"經典品牌","Essentials":"精選服務型品牌群","Suites":"套房及長住品牌群","Exclusive Partners":"獨家合作品牌","Okura Hotels & Resorts":"大倉飯店及度假村","Nikko Hotels International":"日航國際飯店","Hotel JAL City":"日航都市飯店","Classic Upper Upscale":"經典高階高端","Classic luxury":"經典奢華","Urban lifestyle":"都市生活風格","Business":"商務飯店","Resort":"度假飯店","Homestay":"民宿及別墅","Wellness":"健康養生","Experiential leisure":"體驗式度假","Boutique luxury":"精品奢華","Heritage retreats (distribution partner)":"歷史文化旅宿（分銷合作）","Full service":"完整服務型","Select service":"精選服務型","Named collection":"特色飯店精選系列","Upscale":"高端品牌","Contemporary resort":"當代度假飯店","Hotel residences":"酒店式公寓","Design-led lifestyle":"設計生活風格","Compact functional hotels":"精簡機能型飯店","Minimalist wellbeing":"簡約健康養生旅宿","Comfort and familiarity":"居家舒適型飯店","Banyan Tree brand extension":"悅榕庄延伸系列","Angsana brand extension":"悅椿延伸系列","Collection brand — hotels, lodges and reserves":"飯店、山林旅宿及保護區精選系列","Collections":"精選系列","Outdoor hospitality":"戶外旅宿","Outdoor Collection / sub-brand":"戶外旅宿子品牌","Luxurious getaways":"奢華旅宿","Locally inspired":"在地生活風格","Premium experiences":"高級住宿體驗","Curated collections":"精選住宿系列","Spacious suites":"寬敞套房","Elevated essentials":"優質基本住宿","Vacation membership":"度假會籍","Ultra Luxury":"頂級奢華","Luxury collection":"奢華精選系列","Transformative luxury":"奢華身心體驗","Luxury boutique hotels":"奢華精品飯店","Upper Upscale":"高階高端","Luxury resorts":"奢華度假村","Luxury resort":"奢華度假村","Luxury lifestyle":"奢華生活風格","Midscale / Upper Midscale":"中階至中高階","Upscale / Upper Upscale":"高端至高階高端","Lifestyle Midscale":"中階生活風格","Eco-conscious lifestyle":"永續生活風格","Premium lifestyle":"高級生活風格","Lifestyle hotel":"生活風格飯店","Boutique hotels":"精品飯店","Masterpiece hotels":"傑作飯店系列","Five-star":"五星級品牌定位","Premium business":"高級商務飯店","Luxury all-inclusive":"奢華全包式度假村","Family all-inclusive":"家庭全包式度假村","Adults-only all-inclusive":"成人限定全包式度假村","Nature-inspired lifestyle":"自然導向生活風格","Collection of distinctive properties":"特色旅宿精選系列","Playful lifestyle":"趣味生活風格","Luxury hotels":"奢華飯店","Luxury (Tokyo flagship)":"奢華（東京旗艦）","Upscale lifestyle / select-service":"高端生活風格／精選服務型","Understated luxury":"低調奢華","Curated hotel collection":"特色飯店精選系列","Cultural hospitality":"文化特色旅宿","Upscale lifestyle":"高端生活風格","Luxury ecotourism and conservation":"奢華生態旅遊及保育","Luxury lodges and camps":"奢華山林旅宿及營地","Luxury safari camps":"奢華自然探索營地","Grand boutique luxury":"精品奢華","Community-focused lifestyle":"社群導向生活風格","Private all-inclusive resorts":"私人全包式度假村","Heritage retreats":"歷史文化特色旅宿","Vineyard hotel collection":"葡萄園飯店精選系列","Upper-middle-class lodging-focused hotel / standard series":"中高階住宿主體型飯店／一般系列","PREMIER Series / premium class":"PREMIER 高級系列","High-class lodging-focused hotel":"高級住宿主體型飯店","Next-generation lifestyle hotel":"新世代生活風格飯店","Premium arts and lifestyle":"高級藝術生活風格","Hotels and self-catering apartments":"飯店及自助式公寓","Camping and glamping":"露營及豪華露營","Flagship brand":"旗艦品牌","Full-service hotel":"完整服務型飯店","Refined casual hotel":"精緻休閒型飯店","Smart functional hotel":"智慧機能型飯店","Modern functional hotel":"現代機能型飯店","Distinctive Brand / Boutique lifestyle":"特色精品生活風格","Members-only resort hotel program":"會員制度假飯店","TOKYU BRAND HOTELS":"東急品牌飯店","DISTINCTIVE SELECTION":"特色品牌系列","Hotel Condominium":"酒店式公寓","MEMBERSHIP-TYPE RESORT":"會員制度假村","Own-brand hotels and resorts":"自有飯店及度假村"};
function portfolioLabel(key,groupId){if(groupId==="LHI-GRP-00012"&&key==="Essentials")return "基本住宿品牌群";return portfolioLabels[key]||key;}
function portfolioSegment(b,groupId){
 const p=String(b.originalSegment||"").trim();return p==="依官方品牌及產品介紹"?"":p;
}
function brandButton(b){return '<button type="button" class="brand-entry brand-select" data-brand-id="'+esc(b.id)+'" aria-haspopup="dialog" aria-controls="guideDialog"><span class="brand-name">'+esc(b.name)+'</span><span class="brand-country">'+brandLocation(b)+'</span></button>'}
function brandSections(brands,expanded=true,groupId=''){
 const buckets=new Map();for(const b of brands){if(b.recordKind==="operatingPlatform")continue;const k=portfolioSegment(b,groupId);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(b);}
 const order=["頂級奢華","Luxury","奢華","Luxury & Lifestyle","Lifestyle","Inclusive Collection","Classics","Essentials","Premium","Select","Midscale","Economy","Longer Stays","Suites","Exclusive Partners"];const rank=k=>!k?999:order.includes(k)?order.indexOf(k):100;
 return [...buckets].sort((a,b)=>rank(a[0])-rank(b[0])).map(([key,items])=>'<details class="brand-category"'+disclosure(groupId+':portfolio:'+key,expanded)+'><summary class="brand-category-title"><span>'+esc(portfolioLabel(key,groupId)||'集團分類待確認')+'</span><span class="category-en">'+esc(key||'UNCLASSIFIED')+'</span><span class="category-count">'+items.length+'</span></summary>'+'<div class="brand-choice-grid">'+items.map(brandButton).join('')+'</div>'+'</details>').join('')+operatingSection(brands,expanded,groupId);
}
function operatingSection(brands,expanded,groupId){const items=brands.filter(b=>b.recordKind==='operatingPlatform');if(!items.length)return '';return '<details class="brand-category"'+disclosure(groupId+':operating-platform',expanded)+'><summary class="brand-category-title"><span>營運平台（非單一住宿品牌）</span><span class="category-en">OPERATING PLATFORMS</span><span class="category-count">'+items.length+'</span></summary>'+'<div class="brand-choice-grid">'+items.map(brandButton).join('')+'</div>'+'</details>'}

const historyLabels={acquisition:'收購',joint_venture:'合資',rebranding:'更名',founding:'創立',brand_launch:'品牌／飯店啟動',integration:'整合',partnership:'策略合作',divestiture:'業務出售',restructuring:'企業重組',investment:'投資',investment_agreement:'投資協議',ipo:'上市',expansion:'拓展',leadership:'經營傳承'};
const relationLabels={subsidiary:'子公司',joint_venture:'合資企業',partnership:'合作關係'};
// Link only to verified plans. A group may have several, including paid add-ons.
let memberPlans = [];
function brandPlanLinks(id){
  const entry=guideIndex?.byId.get(id);
  if(!entry)return '';
  return guideIndex.plansFor(entry,memberPlans).map(p=>'<a href="'+esc(HotelLinks.planURL(p))+'">會員制度 · '+esc(p.name)+'</a>').join('');
}
function brandRelated(id){
  const entry=guideIndex?.byId.get(id);if(!entry)return '';
  return '<div class="related-links brand-related"><a href="'+esc(HotelLinks.openingURL(entry))+'">查詢此品牌開幕飯店</a><span class="related-plan" data-brand-plan="'+esc(id)+'">'+brandPlanLinks(id)+'</span></div>';
}
function membershipLinks(groupId) {
  return memberPlans.filter(p=>p.groups.includes(groupId)||p.alliance===groupId).map(p =>
    '<a class="guide-plan" href="memberships.html#'+encodeURIComponent(p.id)+'">會員制度 · '+esc(p.name)+'</a>'
  ).join('');
}
function sourceLink(source,label='資料來源'){return sourceAddress(source)?'<a class="corporate-source" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':''}
function historySection(g){const items=[...(g.history||[])].sort((a,b)=>a.year-b.year||String(a.date||'').localeCompare(String(b.date||'')));if(!items.length)return '';return '<details class="corporate-panel"'+disclosure(g.id+':history')+'><summary><span>企業沿革 <small>CORPORATE HISTORY</small></span><span class="corporate-count">'+items.length+' 筆</span></summary><ol class="corporate-timeline">'+items.map(h=>'<li><time>'+esc(h.date||h.year)+'</time><div><span class="corporate-type">'+esc(historyLabels[h.type]||h.type||'沿革')+'</span><p>'+esc(h.description)+'</p>'+sourceLink(h.source)+'</div></li>').join('')+'</ol></details>'}
function subgroupSection(g){if(!(g.subgroups||[]).length)return '';const index=new Map(groups.flatMap(owner=>owner.brands.map(b=>[b.id,{b,owner}])));return '<details class="corporate-panel"'+disclosure(g.id+':subgroups')+'><summary><span>子集團與企業關係 <small>GROUP RELATIONSHIPS</small></span><span class="corporate-count">'+g.subgroups.length+' 組</span></summary><div class="corporate-subgroups">'+g.subgroups.map(s=>'<div class="corporate-subgroup"><h4>'+flag(s.countryCode)+esc(s.name)+'</h4><span class="corporate-type">'+esc(relationLabels[s.relationship]||s.relationship||'企業關係')+'</span><p>'+esc(s.description)+'</p><ul class="corporate-brand-refs">'+(s.brandIds||[]).map(id=>{const ref=index.get(id);if(!ref)return '';return '<li>'+flag(ref.b.countryCode)+esc(ref.b.name)+(ref.owner.id!==g.id?' <span class="corporate-cross-ref">另見 '+esc(ref.owner.name)+'</span>':'')+'</li>'}).join('')+'</ul>'+sourceLink(s.source)+'</div>').join('')+'</div></details>'}

function renderAlliances(q,selected){const root=$('allianceResults');if(!root)return;const list=selected?[]:alliances.filter(a=>!q||[a.name,...(a.aliases||[]),a.description].join(' ').toLowerCase().includes(q));root.hidden=!list.length;root.innerHTML=list.length?'<h2>飯店聯盟 <small class="alliance-count">HOTEL ALLIANCES · '+list.length+'</small></h2><div class="group-directory">'+list.map(a=>'<article class="group-card"><h3>'+esc(a.name)+'</h3><div data-plan-key="'+esc(a.name)+'">'+membershipLinks(a.name)+'</div><p>'+esc(a.description)+'</p><a href="'+esc(sourceAddress(a.source)||'#')+'" target="_blank" rel="noopener noreferrer">官方網站</a></article>').join('')+'</div>':''}
const taiwanQueries=new Set(['台灣','臺灣','taiwan','tw']);
function matchesBrandSearch(g,b,q){
  if(!q)return true;
  if(taiwanQueries.has(q))return b.countryCode==='TW';
  return [g.name,g.zh,...(g.aliases||[]),g.country,g.description,...(g.history||[]).map(h=>h.description),
    ...(g.subgroups||[]).map(s=>s.name+' '+s.description),b.country,b.debutCountry,b.name,...(b.aliases||[]),
    b.tier,b.description,b.marketPosition,b.accommodationType,b.chainScale,marketLabel(b),...typeLabels(b)]
    .join(' ').toLowerCase().includes(q);
}
// Brand mode searches direct labels and identities, not a whole group's historical prose.
function compactQuery(value){return String(value||'').normalize('NFKD').replace(/[\p{M}\p{P}\p{Z}\s]/gu,'').toLowerCase().replaceAll('臺','台')}
function namesOf(b){return [b.name,...(b.aliases||[])]}
function matchesDirectBrand(g,b,q){
  if(!q)return true;
  if(taiwanQueries.has(q))return b.countryCode==='TW';
  const term=compactQuery(q);
  if(!term)return false;
  return [...namesOf(b),g.name,g.zh,...(g.aliases||[]),b.country,b.debutCountry,g.country,
    b.marketPosition,b.officialMarketSegment,b.officialDevelopmentSegment,b.accommodationType,b.chainScale,marketLabel(b),...typeLabels(b)]
    .some(value=>compactQuery(value).includes(term));
}
function directMatchRank(b,q){
  const term=compactQuery(q);
  if(!term)return 0;
  const names=namesOf(b).map(compactQuery);
  if(names.includes(term))return 0;
  if(names.some(name=>name.startsWith(term)))return 1;
  if(names.some(name=>name.includes(term)))return 2;
  return 3;
}
function byGroupOrigin(){return $('countryScope')?.value==='group'}
function byDebut(){return $('countryScope')?.value==='debut'}
function originKey(record){return (byDebut()?record.debutCode:record.countryCode)||'unknown'}
function populateCountries(){
  const filter=$('countryFilter');
  if(!filter)return;
  const previous=filter.value;
  const records=byGroupOrigin()?groups:groups.flatMap(g=>g.brands).filter(b=>!byDebut()||b.debutCode);
  const names=new Map();
  const labels={CN:'中國大陸',AE:'阿聯酋'};
  for(const item of records){
    const code=originKey(item);
    names.set(code,code==='unknown'?'歸屬地待確認':labels[code]||(byDebut()?item.debutCountry:item.country)||code);
  }
  const rank=code=>code==='TW'?0:code==='unknown'?2:1;
  const entries=[...names].sort(([a,x],[b,y])=>rank(a)-rank(b)||x.localeCompare(y,'zh-TW'));
  filter.replaceChildren(new Option('所有國家／地區',''),...entries.map(([code,name])=>new Option(name,code)));
  filter.value=names.has(previous)?previous:'';
}
// Preview examples are chosen only from the current filtered records.
const previewExamples={
  'LHI-GRP-00001':['Raffles','Fairmont','Sofitel'],
  'LHI-GRP-00010':['Waldorf Astoria','Conrad','LXR Hotels & Resorts'],
  'LHI-GRP-00011':['Park Hyatt','Andaz','Alila'],
  'LHI-GRP-00012':['InterContinental','Regent','Six Senses'],
  'LHI-GRP-00017':['Ritz-Carlton','St. Regis','JW Marriott'],
  'LHI-GRP-00019':['Anantara','Avani','NH Collection'],
  'LHI-GRP-00027':['Radisson Collection','Radisson Blu','Radisson RED'],
  'LHI-GRP-00039':['Shangri-La','Kerry Hotels','JEN'],
  'LHI-GRP-00042':['Taj','Vivanta','SeleQtions'],
  'LHI-GRP-00053':['Baglioni','Le Blanc Spa Resorts','Palace Resorts'],
  'LHI-GRP-00073':['Banyan Tree','Angsana','Garrya'],
  'LHI-GRP-00075':['The Prince','Grand Prince Hotel','Prince Hotel']
};
function brandPreview(g){
  const brands=g.brands.filter(b=>b.recordKind!=='operatingPlatform');
  const preferred=(previewExamples[g.id]||[]).map(name=>brands.find(b=>b.name===name)).filter(Boolean);
  const examples=[...new Map([...preferred,...brands].map(b=>[b.name,b])).values()].slice(0,3);
  if(!examples.length)return '';
  const rest=Math.max(0,brands.length-examples.length);
  return '<span class="group-preview"><span class="group-preview-label">收錄品牌</span><span class="group-preview-names">'+examples.map(b=>'<span class="group-preview-name">'+esc(b.name)+'</span>').join('')+(rest?'<span class="group-preview-more">＋'+rest+'</span>':'')+'</span></span>';
}
$('navSearch')?.addEventListener('click',()=>{
  const search=$('brandSearch');
  search.focus({preventScroll:true});
  document.querySelector('.guide-filters').scrollIntoView({block:'start'});
});
const guideDialog=$('guideDialog'),guideContent=$('guideDialogContent'),guideBack=$('guideDialogBack'),guideClose=$('guideDialogClose');
let activeGroup=null,returnToCard=null,groupScroll=0,lastBrand='',showAllBrands=false,guideTab='brands',backdropDown=false;
function groupButton(g){
  return '<article class="group-card group-expand" data-group-id="'+esc(g.id)+'" data-brand-ids="'+esc(g.brands.map(b=>b.id).join(' '))+'"><button type="button" class="group-summary group-select" aria-haspopup="dialog" aria-controls="guideDialog"><span class="group-card-cover"><span class="group-country">'+flag(g.countryCode)+esc(g.country)+'</span><span class="group-name">'+esc(g.name)+'</span>'+(g.zh&&g.zh!==g.name?'<span class="group-zh">'+esc(g.zh)+'</span>':'')+'</span><span class="group-card-body">'+brandPreview(g)+'<span class="group-action"><span class="group-card-stat"><strong>'+g.brands.length+'</strong> 筆紀錄</span><span class="group-card-stat"><strong>'+(g.history||[]).length+'</strong> 筆沿革</span><span class="group-card-cta">查看集團</span></span></span></button></article>';
}
function directBrandCard(g,b){
  const platform=b.recordKind==='operatingPlatform';
  return '<article class="direct-brand-card" data-group-id="'+esc(g.id)+'" data-brand-ids="'+esc(b.id)+'"><button type="button" class="direct-brand-select" data-brand-id="'+esc(b.id)+'" aria-haspopup="dialog" aria-controls="guideDialog">'+
    '<span class="direct-brand-origin">'+brandLocation(b)+'</span><span class="direct-brand-name">'+esc(b.name)+'</span>'+
    '<span class="direct-brand-owner">'+esc(g.zh?g.zh+' · '+g.name:g.name)+'</span><span class="direct-brand-market">'+esc(platform?'營運平台（非住宿品牌）':marketLabel(b))+'</span></button></article>';
}
function setDirectoryView(view){
  if(!['group','brand'].includes(view))return;
  directoryView=view;
  $('groupView').setAttribute('aria-pressed',String(view==='group'));
  $('brandView').setAttribute('aria-pressed',String(view==='brand'));
  $('brandSearch').placeholder=view==='brand'?'搜尋品牌、集團、國家或定位':'搜尋集團、品牌、國家或企業沿革';
  $('brandSearch').setAttribute('aria-label',$('brandSearch').placeholder);
  render();
}
$('groupView').addEventListener('click',()=>setDirectoryView('group'));
$('brandView').addEventListener('click',()=>setDirectoryView('brand'));
function groupLocations(g){
  const h=g.headquarters||{};
  const confirmed=h.status==='confirmed'&&h.countryCode&&h.country;
  const location=confirmed?[h.country,h.city].filter(Boolean).join('・'):h.status==='none'?'無傳統總部':'待確認';
  return '<dl class="group-location-facts" aria-label="集團起源及現行總部">'+
    '<div class="group-location group-origin-fact"><dt>集團起源</dt><dd>'+flag(g.countryCode)+esc(g.country||'待確認')+'</dd></div>'+
    '<div class="group-location group-hq-fact"><dt>現行總部</dt><dd>'+flag(confirmed?h.countryCode:'')+esc(location)+'</dd>'+
    (h.note?'<dd class="group-location-note">'+esc(h.note)+'</dd>':'')+'</div></dl>';
}
function groupContent(g){
  const full=groups.find(x=>x.id===g.id)||g;
  const brands=showAllBrands?full.brands:g.brands;
  const more=brands.length<full.brands.length?'<button type="button" class="group-show-all">查看全部 '+full.brands.length+' 筆旗下紀錄</button>':'';
  const storyCount=groupStoryCounts.get(g.id)||0;
  const storyLink=storyCount?'<a class="group-stories-shortcut" href="stories.html?group='+esc(g.id)+'">飯店拾光 · '+storyCount+' 則小故事</a>':'';
  const tabs=[['brands','旗下品牌',brands.length],['about','集團介紹',''],['history','企業沿革',(full.history||[]).length]];
  const buttons=tabs.map(([key,label,count])=>'<button type="button" data-guide-tab="'+key+'" aria-pressed="'+(guideTab===key)+'" aria-controls="guidePanel-'+key+'">'+label+(count!==''?' <small>'+count+'</small>':'')+'</button>').join('');
  const panel=(key,content)=>'<section id="guidePanel-'+key+'" data-guide-panel="'+key+'"'+(guideTab===key?'':' hidden')+'>'+content+'</section>';
  return '<div class="guide-group-intro"><div class="guide-group-cover"><div class="group-country">'+flag(g.countryCode)+esc(g.country)+'</div><h2>'+esc(g.name)+'</h2>'+(g.zh&&g.zh!==g.name?'<p class="group-zh">'+esc(g.zh)+'</p>':'')+'<div class="guide-group-stats"><span><strong>'+full.brands.length+'</strong> 筆紀錄</span><span><strong>'+(full.history||[]).length+'</strong> 筆沿革</span></div></div><div class="guide-group-plans" data-plan-key="'+esc(g.id)+'">'+membershipLinks(g.id)+'</div>'+storyLink+'</div>'+
    '<div class="guide-group-tabs" role="group" aria-label="集團介紹分頁">'+buttons+'</div>'+
    panel('brands','<div class="guide-section-heading"><h3>旗下品牌分類</h3><span>'+brands.length+' 筆紀錄</span></div>'+more+'<div class="brand-list">'+brandSections(brands,true,g.id)+'</div>')+
    panel('about',groupLocations(full)+'<section class="group-story"><div class="group-section-kicker" aria-hidden="true">THE GROUP</div><h3>集團故事</h3><p class="guide-group-description">'+esc(g.description)+'</p>'+(g.countryNote?'<p class="guide-group-description brand-country-note">歷史起源依據：'+esc(g.countryNote)+'</p>':'')+'</section><section class="group-source"><h3>官方資料</h3><div class="brand-evidence">'+sourceLink(g.source,g.countryCode==='TW'?'集團官方資料':'集團官方品牌目錄')+' '+sourceLink(g.heritageSource,'集團沿革來源')+(g.countrySource?' '+sourceLink(g.countrySource,'集團起源依據'):'')+(full.headquarters?.source?' '+sourceLink(full.headquarters.source,'現行總部依據'):'')+'</div></section>'+subgroupSection(full))+
    panel('history',historySection(full)||'<p class="guide-group-description">目前沒有已查證的集團沿革紀錄。</p>');
}
function setGroupTab(tab){
  if(!['brands','about','history'].includes(tab))return;
  guideTab=tab;
  for(const button of guideContent.querySelectorAll('[data-guide-tab]'))button.setAttribute('aria-pressed',String(button.dataset.guideTab===tab));
  for(const panel of guideContent.querySelectorAll('[data-guide-panel]'))panel.hidden=panel.dataset.guidePanel!==tab;
  if(tab==='history'){const history=guideContent.querySelector('#guidePanel-history .corporate-panel');if(history)history.open=true;}
}
function setGuideHeader(title,brand=false){
  $('guideDialogTitle').textContent=title;
  guideDialog.setAttribute('aria-label',title);
  guideBack.hidden=!brand;
}
function showGroup(focusBrand=false){
  if(!activeGroup)return;
  setGuideHeader('集團介紹 · '+activeGroup.name);
  guideContent.innerHTML=groupContent(activeGroup);
  setGroupTab(guideTab);
  if(!guideDialog.open)guideDialog.showModal();
  guideContent.scrollTop=focusBrand?groupScroll:0;
  const focus=focusBrand&&lastBrand?[...guideContent.querySelectorAll('[data-brand-id]')].find(el=>el.dataset.brandId===lastBrand):null;
  (focus||guideClose).focus({preventScroll:true});
}
function showBrand(b){
  if(!activeGroup||!b)return;
  rememberDisclosures();
  groupScroll=guideContent.scrollTop;lastBrand=b.id;
  setGuideHeader('品牌介紹 · '+b.name,true);
  guideContent.innerHTML=brandDetails(b,activeGroup.id);
  if(!guideDialog.open)guideDialog.showModal();
  guideContent.scrollTop=0;
  guideBack.focus({preventScroll:true});
}
function openGroup(g,trigger,brandId=''){
  returnToCard=trigger||null;activeGroup=g;showAllBrands=false;guideTab='brands';groupScroll=0;lastBrand='';
  // Direct hotel/loyalty links may enter the brand view automatically.
  if(brandId){const b=g.brands.find(b=>b.id===brandId);if(b){showBrand(b);return;}}
  showGroup();
}
function finishGuide(){
  rememberDisclosures();guideContent.replaceChildren();
  const trigger=returnToCard;activeGroup=null;returnToCard=null;lastBrand='';showAllBrands=false;
  (trigger?.isConnected?trigger:$('brandSearch')).focus({preventScroll:true});
}
function closeGuide(){
  if(guideDialog.open)guideDialog.close();
  if(guideContent.childElementCount)finishGuide();
}
guideClose.addEventListener('click',closeGuide);
guideBack.addEventListener('click',()=>showGroup(true));
guideDialog.addEventListener('cancel',event=>{event.preventDefault();closeGuide()});
guideDialog.addEventListener('close',()=>{if(!guideDialog.open&&guideContent.childElementCount)finishGuide()});
guideDialog.addEventListener('pointerdown',event=>{backdropDown=event.target===guideDialog});
guideDialog.addEventListener('click',event=>{
  if(backdropDown&&event.target===guideDialog){closeGuide();backdropDown=false;return;}
  backdropDown=false;
  const tab=event.target.closest('[data-guide-tab]');if(tab){setGroupTab(tab.dataset.guideTab);return;}
  if(event.target.closest('.group-show-all')){rememberDisclosures();showAllBrands=true;showGroup();return;}
  const button=event.target.closest('.brand-select');
  if(!button||!activeGroup)return;
  const full=groups.find(g=>g.id===activeGroup.id)||activeGroup;
  const b=full.brands.find(b=>b.id===button.dataset.brandId);if(b)showBrand(b);
});
$('brandResults').addEventListener('click',event=>{
  const button=event.target.closest('.group-select,.direct-brand-select');if(!button)return;
  const id=button.closest('[data-group-id]')?.dataset.groupId;
  const g=visibleGroups.find(g=>g.id===id);
  if(g)openGroup(g,button,button.dataset.brandId||'');
});
function render(){
  rememberDisclosures();
  const q=$('brandSearch').value.trim().toLowerCase(),selected=$('groupFilter').value;
  const market=$('marketFilter')?.value||'',type=$('typeFilter')?.value||'';
  const country=$('countryFilter')?.value||'',byGroup=byGroupOrigin();
  const originMode=country?'|'+(byGroup?'group':byDebut()?'debut':'brand')+'-country:'+country:'';
  const nextMode=(q?'search:'+q:selected?'group:'+selected:'browse')+'|view:'+directoryView+'|market:'+market+'|type:'+type+originMode;
  if(nextMode!==disclosureMode){
    for(const key of disclosureState.keys())if(key.startsWith('search:'))disclosureState.delete(key);
  }
  disclosureMode=nextMode;
  const result=groups.filter(g=>!selected||g.id===selected)
    .map(g=>({...g,brands:g.brands.filter(b=>
      (!targetBrand||b.id===targetBrand)&&(!byDebut()||b.debutCode)&&(!country||originKey(byGroup?g:b)===country)&&
      (!market||(b.recordKind!=="operatingPlatform"&&brandMarket(b).key===market))&&
      (!type||brandTypes(b).includes(type))&&(directoryView==='brand'?matchesDirectBrand(g,b,q):matchesBrandSearch(g,b,q))
    )})).filter(g=>g.brands.length);
  $('brandCount').textContent='顯示 '+result.length+' 個集團 · '+new Set(result.flatMap(g=>g.brands.map(b=>b.id||b.name))).size+(byDebut()?' 筆已查得首店或首批據點':' 筆品牌／系列及平台紀錄');
  renderAlliances(q,directoryView==='brand'||byDebut()||selected||market||type||country||taiwanQueries.has(q));
  visibleGroups=result;
  const root=$('brandResults');
  root.classList.toggle('brand-directory',directoryView==='brand');
  if(directoryView==='brand'){
    const entries=result.flatMap(g=>g.brands.map(b=>({g,b}))).sort((a,b)=>directMatchRank(a.b,q)-directMatchRank(b.b,q)||a.b.name.localeCompare(b.b.name,'en')||a.g.name.localeCompare(b.g.name,'en'));
    root.innerHTML=entries.map(({g,b})=>directBrandCard(g,b)).join('')||'<p>目前無符合條件的品牌。</p>';
  }else root.innerHTML=result.map(groupButton).join('')||'<p>目前無符合條件的品牌。</p>';
}
function updateGuideDate(groups,heritageUpdated){
  let latest=/^\d{4}-\d{2}-\d{2}$/.test(heritageUpdated)?heritageUpdated:'';
  for(const group of groups) for(const brand of group.brands){
    for(const day of [brand.categoryCheckedAt,brand.officialSegmentCheckedAt,brand.positioningReviewCheckedAt]){
      if(/^\d{4}-\d{2}-\d{2}$/.test(day) && day>latest) latest=day;
    }
  }
  const label=$('lastUpdated');
  if(label && latest) label.textContent='Last updated · '+latest.replaceAll('-','.');
}
async function load(){try{
 const storyRequest=fetch('data/group-stories.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
 const planRequest=fetch('data/memberships.json',{cache:'no-cache'})
    .then(r=>r.ok?r.json():[]).catch(()=>[]);
 const r=await fetch('data/brands.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);const data=await r.json();groups=data.groups;alliances=data.alliances||[];guideIndex=HotelLinks.createIndex(data);updateGuideDate(groups,[data.heritageUpdated,data.countryUpdated].filter(Boolean).sort().at(-1));populateCountries();
 const storyData=await storyRequest;
 groupStoryCounts=new Map();
 for(const story of storyData?.stories||[])for(const [id] of story.groups||[])groupStoryCounts.set(id,(groupStoryCounts.get(id)||0)+1);
 const filter=$('groupFilter');
 filter.replaceChildren(new Option('所有集團',''),...groups.map(g=>new Option(g.zh||g.name,g.id)));
 const params=new URLSearchParams(location.search);
 const group=params.get('group'),direct=guideIndex.byId.get(params.get('brand'));
 if(direct&&(!group||group===direct.groupId)){targetBrand=direct.id;filter.value=direct.groupId;$('brandSearch').value=direct.name;}
 else if(groups.some(g=>g.id===group))filter.value=group;
 render();
 if(targetBrand||group){const chosen=visibleGroups.find(g=>g.id===filter.value);if(chosen){const card=[...$('brandResults').querySelectorAll('[data-group-id]')].find(el=>el.dataset.groupId===chosen.id);openGroup(chosen,card?.querySelector('.group-select'),targetBrand);}}
 // Do not block the brand directory or reset its expanded state if this file is unavailable.
 const plans=await planRequest;
 if(Array.isArray(plans)){
   const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
   memberPlans=plans.filter(p=>p && (!p.end||day<=p.end) && Array.isArray(p.groups) && /^[a-z0-9-]+$/.test(p.id));
   for(const slot of document.querySelectorAll('[data-plan-key]')){
     slot.innerHTML=membershipLinks(slot.dataset.planKey);
   }
   for(const slot of document.querySelectorAll('[data-brand-plan]'))slot.innerHTML=brandPlanLinks(slot.dataset.brandPlan);
 }
}catch(e){$('brandCount').textContent='資料載入失敗，請重新載入。';const b=document.createElement('button');b.textContent='重新載入';b.onclick=load;$('brandResults').replaceChildren(b)}}
function renderFromControl(){targetBrand='';render()}
$('countryScope')?.addEventListener('change',()=>{populateCountries();renderFromControl()});
$('countryFilter')?.addEventListener('change',renderFromControl);
$('brandSearch').addEventListener('input',renderFromControl);$('groupFilter').addEventListener('change',renderFromControl);for(const [id,items] of [['marketFilter',categories],['typeFilter',productTypes]]){const el=$(id);if(el){for(const [key,label] of items)el.add(new Option(label,key));el.addEventListener('change',renderFromControl)}}load();