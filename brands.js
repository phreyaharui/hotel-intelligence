const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let groups=[],alliances=[];
const disclosureState=new Map();
let disclosureMode='browse';
function disclosure(key,defaultOpen=false){key=disclosureMode+'|'+key;return ' data-disclosure="'+esc(key)+'"'+((disclosureState.has(key)?disclosureState.get(key):defaultOpen)?' open':'')}
function rememberDisclosures(){const root=$('brandResults');if(!root?.querySelectorAll)return;for(const el of root.querySelectorAll('details[data-disclosure]'))disclosureState.set(el.dataset.disclosure,el.open)}
function flag(code){if(!/^[A-Z]{2}$/.test(code||''))return '';return '<img class="flat-country-flag" alt="" aria-hidden="true" loading="lazy" src="https://flagcdn.com/w40/'+code.toLowerCase()+'.png" onerror="this.hidden=true">'}
const categories=[["ultra","頂級奢華品牌","ULTRA LUXURY"],["luxury","奢華品牌","LUXURY"],["upper-upscale","高級品牌","UPPER UPSCALE"],["upscale","中高級品牌","UPSCALE"],["upper-midscale","中階精選品牌","UPPER MIDSCALE"],["midscale","中階品牌","MIDSCALE"],["economy","經濟型品牌","ECONOMY"],["multi","跨級距品牌","MULTI-SCALE"],["portfolio","僅有集團分級","PORTFOLIO"],["stars","僅有星等定位","STAR POSITIONING"],["club","會員制及分時度假","VACATION CLUB"],["other","市場級距待確認","UNCLASSIFIED"]];
const productTypes=[["full","完整服務型飯店","完整服務"],["select","精選／精簡服務型飯店","精選服務|精簡服務|精簡住宿"],["lifestyle","生活風格飯店","生活風格|社交、工作及休閒"],["boutique","精品飯店","精品"],["collection","精選飯店系列","精選系列|精選飯店|飯店精選|旅宿系列|精選住宿|精選旅宿|飯店系列"],["resort","度假村及度假旅宿","度假村|度假飯店|度假酒店|度假住宿|度假旅宿"],["apartment","酒店式公寓","酒店式公寓|服務式公寓"],["aparthotel","公寓式飯店及住宿","公寓式"],["extended","長住型飯店","長住"],["wellness","健康養生旅宿","養生|健康|身心|健身|運動|水療"],["inclusive","全包式度假村","全包式"],["club","會員制度假住宿","分時度假|會員制度假|度假會籍|會員住宿"],["special","特色旅宿","木屋|民宿|野生動物|山岳|溫泉旅館|戶外|自然旅宿|自然沉浸|獨棟別墅|特色旅宿|青年旅舍|露營|營地|葡萄園"],["design","設計及藝術飯店","設計導向|設計及|藝術文化|藝術導向|藝術與|藝術、|建築設計|時尚設計|餐飲及設計|文化及設計"],["heritage","歷史文化旅宿","歷史地標|歷史文化|歷史建築|歷史目的地"],["urban","都市及商務觀光飯店","都市飯店|都市酒店|商務.{0,6}觀光|都市商務|都市觀光|商務飯店|商務酒店"],["suite","套房型住宿","全套房|套房飯店|套房酒店"],["lodging","住宿主體型飯店","住宿主體型"],["self-catering","自助式公寓","自助式公寓"]];
// Official portfolio, development segment and STR are independent fields.
// Entries: [brand name, documented market segment, source].
const verifiedSegments={
  "LHI-BRD-00178": [
    "Angsana",
    "Upper Upscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00346": [
    "Angsana Heritage Collection",
    "Upper Upscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00341": [
    "Folio",
    "Midscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00340": [
    "Dhawa",
    "Upper Midscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00343": [
    "Homm",
    "Midscale–Upscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00342": [
    "Garrya",
    "Upscale",
    "https://www.groupbanyan.com/sites/btg/files/2026-04/Banyan_Group_AR_2025_Full_AR.pdf#page=10"
  ],
  "LHI-BRD-00232": [
    "NH",
    "Midscale–Upscale",
    "https://media.minorhotels.com/en/tags/brands/"
  ],
  "LHI-BRD-00230": [
    "Avani",
    "Upscale",
    "https://media.minorhotels.com/en-GLO/240821-avani-hotels-and-resorts-debuts-in-bangkok-s-new-cbd-with-the-launch-of-avani-ratchada-bangkok-hotel/"
  ],
  "LHI-BRD-00241": [
    "Park Inn by Radisson",
    "Midscale–Upper Midscale",
    "https://www.radissonhotels.com/en-us/corporate/development-opportunities/our-brands/park-inn"
  ],
  "LHI-BRD-00238": [
    "Radisson RED",
    "Upscale–Upper Upscale",
    "https://www.radissonhotels.com/en-us/corporate/development-opportunities/our-brands/radisson-red"
  ],
  "LHI-BRD-00240": [
    "Park Plaza",
    "Upscale–Upper Upscale",
    "https://www.radissonhotels.com/en-us/corporate/development-opportunities/our-brands/park-plaza"
  ],
  "LHI-BRD-00222": [
    "Hyatt Place",
    "Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00223": [
    "Hyatt House",
    "Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00213": [
    "Alua Hotels & Resorts",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00205": [
    "Me and All Hotels",
    "Upper Midscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00094": [
    "Tempo by Hilton",
    "Upscale",
    "https://stories.hilton.com/apac/releases/tempo-by-hilton-to-debut-in-asia-pacific-first-signings-in-china"
  ],
  "LHI-BRD-00098": [
    "DoubleTree by Hilton",
    "Upscale",
    "https://stories.hilton.com/uploads/2026/10/HLT.Q3-2026-FactSheet-OCT2026-L02.pdf#page=1"
  ],
  "LHI-BRD-00104": [
    "Homewood Suites by Hilton",
    "Upscale",
    "https://stories.hilton.com/brands/homewood-suites"
  ],
  "LHI-BRD-00252": [
    "KAI",
    "Luxury",
    "https://hoshinoresorts.com/en/brands/kai/"
  ],
  "LHI-BRD-00129": [
    "Series by Marriott",
    "Midscale–Upscale",
    "https://www.hotel-development.marriott.com/brands/midscale"
  ],
  "LHI-BRD-00007": [
    "Andaz",
    "Upper Upscale–Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00215": [
    "Grand Hyatt",
    "Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00217": [
    "Hyatt Centric",
    "Upper Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00035": [
    "Hyatt Regency",
    "Upper Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00090": [
    "Waldorf Astoria",
    "Luxury",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00022": [
    "Conrad",
    "Luxury",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00047": [
    "LXR Hotels & Resorts",
    "Luxury",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00053": [
    "NoMad",
    "Luxury",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00105": [
    "Home2 Suites by Hilton",
    "Upper Midscale",
    "https://stories.hilton.com/brand-spotlight/home2-suites-by-hilton-offers-extended-stays-for-business-travelers-families-pets"
  ],
  "LHI-BRD-00099": [
    "Curio Collection by Hilton",
    "Upper Upscale",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00100": [
    "Tapestry Collection by Hilton",
    "Upscale",
    "https://stories.hilton.com/uploads/2026/04/HLT.Q1-2026-FactSheet-APR2026-L04.pdf#page=1"
  ],
  "LHI-BRD-00243": [
    "Prize by Radisson",
    "Midscale",
    "https://www.radissonhotels.com/en-us/corporate/development-opportunities/our-brands/prize-by-radisson"
  ],
  "LHI-BRD-00235": [
    "Radisson Collection",
    "Luxury",
    "https://www.radissonhotels.com/en-us/corporate/development-opportunities/our-brands/radisson-collection"
  ],
  "LHI-BRD-00228": [
    "NH Collection",
    "Upper Upscale",
    "https://media.minorhotels.com/en-ASA/277860-coming-soon-nh-collection-to-make-its-highly-anticipated-australian-debut-in-mid-2027/"
  ],
  "LHI-BRD-00202": [
    "Breathless Resorts & Spas",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00210": [
    "Dreams Resorts & Spas",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00211": [
    "Hyatt Vivid Hotels & Resorts",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00208": [
    "Hyatt Zilara",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00209": [
    "Secrets Resorts & Spas",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00214": [
    "Sunscape Resorts & Spas",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00206": [
    "Zoëtry Wellness & Spa Resorts",
    "All-inclusive Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00207": [
    "Hyatt Ziva",
    "All-inclusive Luxury",
    "https://newsroom.hyatt.com/inclusivecollection"
  ],
  "LHI-BRD-00203": [
    "JdV by Hyatt",
    "Upper Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00199": [
    "The Standard",
    "Upper Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00200": [
    "Dream Hotels",
    "Upper Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00204": [
    "Bunkhouse Hotels",
    "Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00201": [
    "The StandardX",
    "Upscale",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00216": [
    "Destination by Hyatt",
    "Upper Upscale–Luxury",
    "https://newsroom.hyatt.com/Destination-by-Hyatt-brand-information"
  ],
  "LHI-BRD-00198": [
    "Thompson Hotels",
    "Upper Upscale–Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00197": [
    "The Unbound Collection by Hyatt",
    "Upper Upscale–Luxury",
    "https://www.hyatt.com/development/ourbrands"
  ],
  "LHI-BRD-00001": [
    "1 Hotels",
    "Luxury",
    "https://www.starwoodhotels.com/press-release/now-open-1-hotel-tokyo-nature-infused-urban-sanctuary"
  ],
  "LHI-BRD-00167": [
    "Our Habitas",
    "Luxury",
    "https://ennismore.com/stories/ennismore-welcomes-our-habitas-to-its-global-collective-of-lifestyle-brands/"
  ],
  "LHI-BRD-00170": [
    "SO/",
    "Luxury",
    "https://ennismore.com/wp-content/uploads/sites/9/2024/01/SO_-Maldives-Opening-Press-Release-FINAL.pdf#page=3"
  ],
  "LHI-BRD-00092": [
    "Canopy Hotels",
    "Upper Upscale",
    "https://ir.hilton.com/sec-filings/all-sec-filings/content/0001585689-25-000008/hlt-20241231.htm"
  ],
  "LHI-BRD-00097": [
    "Hilton Hotels & Resorts",
    "Upper Upscale",
    "https://ir.hilton.com/sec-filings/all-sec-filings/content/0001585689-25-000008/hlt-20241231.htm"
  ],
  "LHI-BRD-00095": [
    "Motto by Hilton",
    "Upper Midscale",
    "https://ir.hilton.com/sec-filings/all-sec-filings/content/0001585689-25-000008/hlt-20241231.htm"
  ],
  "LHI-BRD-00134": [
    "Apartments by Marriott Bonvoy",
    "Premium–Luxury",
    "https://www.hotel-development.marriott.com/brands/apartments"
  ],
  "LHI-BRD-00168": [
    "Rixos",
    "All-inclusive Luxury",
    "https://www.rixos.com/sites/default/files/2024-05/Rixos%20UAE%20ESG%20Report%202023%20D001%20marketing_compressed.pdf#page=26"
  ]
};
// Brand descriptions alone do not establish a numeric star rating or STR segment.
// [name, concise positioning, first-party source, evidence type]
const profiles={
  "LHI-BRD-00169": [
    "SLS",
    "奢華飯店與度假村",
    "https://slshotels.com/the-world-of-sls/",
    "luxury"
  ],
  "LHI-BRD-00165": [
    "Mondrian",
    "藝術與設計取向的奢華飯店",
    "https://mondrianhotels.com/our-hotels/",
    "luxury"
  ],
  "LHI-BRD-00328": [
    "Grand Nikko",
    "Nikko Hotels International 系列最高階品牌",
    "https://www.ohm.okura-nikko.com/jp/sales_manual/japan/pageindices/index32.html",
    "rank"
  ],
  "LHI-BRD-00354": [
    "The Prince",
    "王子飯店系列旗艦品牌",
    "https://www.seibuprince.com/ja/brands/the-prince",
    "rank"
  ],
  "LHI-BRD-00285": [
    "Hotel JAL City",
    "集中提供實用服務的精簡型飯店",
    "https://www.nagoya-nishiki.jalcity.co.jp/",
    "type"
  ],
  "LHI-BRD-00357": [
    "Prince Smart Inn",
    "以便利性與實用機能為主的智慧飯店",
    "https://www.seibuprince.com/ja/brands",
    "type"
  ],
  "LHI-BRD-00254": [
    "OMO",
    "都市觀光飯店，名稱中的數字代表服務範圍",
    "https://hoshinoresorts.com/ja/brands/omo/sp/omo_topics1/",
    "type"
  ],
  "LHI-BRD-00253": [
    "RISONARE",
    "結合地方特色的度假飯店",
    "https://hoshinoresorts.com/en/presscenter/01/2026/198236/",
    "type"
  ],
  "LHI-BRD-00255": [
    "BEB",
    "以朋友結伴旅行為主的休閒旅宿",
    "https://hoshinoresorts.com/jp/aboutus/history/",
    "type"
  ],
  "LHI-BRD-00256": [
    "LUCY",
    "山岳旅宿",
    "https://hoshinoresorts.com/jp/information/bsofjbra08tm/",
    "type"
  ],
  "LHI-BRD-00292": [
    "LOTTE City Hotel",
    "以商務旅客為主的飯店品牌",
    "https://app.lottehotel.com/global/ko/about-lottehotel/history",
    "type"
  ],
  "LHI-BRD-00212": [
    "Bahia Principe Hotels & Resorts",
    "Escape 限成人入住，Explore 主打家庭與團體",
    "https://newsroom.hyatt.com/2026-march-25-bahiaprincipejoinsworldofhyatt",
    "type"
  ],
  "LHI-BRD-00371": [
    "STORYLINE",
    "公寓式產權飯店（Hotel Condominium）",
    "https://www.tokyuhotels.co.jp/tokyuhotels/company/pdf/pressrelease/20251119.pdf#page=3",
    "type"
  ],
  "LHI-BRD-00370": [
    "STREAM HOTEL",
    "以在地社區文化為主題的生活風格飯店",
    "https://www-new.tokyuhotels.co.jp/company/pressrelease/122156/index.html",
    "type"
  ],
  "LHI-BRD-00372": [
    "Tokyu Vacations",
    "會員制度假住宿",
    "https://www.tokyuhotels.co.jp/tokyuhotels/company/pdf/pressrelease/20251119.pdf#page=3",
    "club"
  ],
  "LHI-BRD-00364": [
    "Prince Vacation Club",
    "會員制度假飯店",
    "https://www.seibuprince.com/ja/brands",
    "club"
  ],
  "LHI-BRD-00111": [
    "Hilton Grand Vacations",
    "分時度假系列",
    "https://ir.hilton.com/~/media/Files/H/Hilton-Worldwide-IR-V3/presentations/investor-presentation-august-2026.pdf#page=4",
    "club"
  ]
};
function profileFor(b){
  const row=profiles[b.id];
  return row && row[0]===b.name ? row : null;
}
const ranges={"Premium–Luxury":"Premium 至 Luxury","Upper Upscale–Luxury":"高級至奢華","Upper Upscale–entry-level Luxury":"高級至入門奢華","Midscale–Upscale":"中階至中高級","Midscale–Upper Midscale":"中階至中階精選","Upscale–Upper Upscale":"中高級至高級"};
function officialMarket(b){
  const entry=verifiedSegments[b.id];
  if(entry && entry[0]===b.name)return entry[1];
  if(b.officialMarketSegment)return b.officialMarketSegment;
  if(b.editorialMarketTier==="Ultra Luxury")return "";
  if(b.officialDevelopmentSegmentSource){
    const dev=b.officialDevelopmentSegment||"";
    if(dev==="Upper Upscale–entry-level Luxury")return dev;
    const match=dev.match(/^(Upper upscale|Upper midscale|Midscale|Upscale)(?:$| \/ | lifestyle$| collection$)/i);
    if(match)return match[1].replace(/\b\w/g,c=>c.toUpperCase());
    if(dev==="Premium economy")return "Economy";
    if(dev==="Lower midscale / long-stay")return "Midscale";
  }
  if(b.officialSegmentSource && /^(Luxury|Upper Upscale|Upscale|Upper Midscale|Midscale|Economy)$/.test(b.originalSegment))return b.originalSegment;
  return "";
}
function brandMarket(b){
  const m=marketEvidence(b);
  if(m.key!=="other" || b.recordKind==="operatingPlatform" || b.category==="other")return m;
  const profile=profileFor(b);
  if(profile?.[3]==="rank")return {key:"portfolio",basis:profile[1]};
  if(profile?.[3]==="club")return {key:"club",basis:profile[1]};
  if(profile?.[3]==="luxury")return {key:"luxury",basis:"依品牌官網介紹編輯分類"};
  if(b.officialStarPositioning)return {key:"stars",basis:"官方星等定位，未換算市場級距"};
  if(b.officialSegmentSource && ["Premium","Premium lifestyle","Select"].includes(b.originalSegment))
    return {key:"portfolio",basis:b.originalSegment};
  return m;
}
function marketEvidence(b){
  const map={"Luxury":"luxury","Upper Upscale":"upper-upscale","Upscale":"upscale","Upper Midscale":"upper-midscale","Midscale":"midscale","Economy":"economy"};
  const p=String(b.marketPosition||"").trim();
  if(!b.positioningSource)return {key:"other",basis:"待專項查證"};
  if(b.category==="other")return {key:"other",basis:"現行定位／營運狀態待確認"};
  if(b.recordKind==="operatingPlatform"||b.id==="LHI-BRD-00334")return {key:"other",basis:"營運平台，非單一住宿品牌"};
  const official=officialMarket(b);
  if(ranges[official])return {key:"multi",basis:"官方跨級距"};
  if(official==="All-inclusive Luxury")return {key:"luxury",basis:"官方全包式奢華定位"};
  if(official==="Ultra Luxury")return {key:"ultra",basis:"官方市場定位"};
  if(map[official])return {key:map[official],basis:"官方市場定位"};
  if(official)return {key:"other",basis:"官方跨級距"};
  if(b.editorialMarketTier==="Ultra Luxury")return {key:"ultra",basis:"本站編輯分類，"+(b.editorialMarketEvidence||"品牌級證據")+"；非STR獨立級距"};
  if(/^ultra[- ]luxury(?:（品牌官方定位）)?$/i.test(p))return {key:"ultra",basis:"品牌定位／編輯分類，非STR獨立級距"};
  if(b.name==="Mitsui Garden Hotels"||b.name==="Mitsui Garden Hotels PREMIER")return {key:b.name==="Mitsui Garden Hotels"?"upper-midscale":"upscale",basis:"系列編輯定位，非獨立STR"};

  if(b.positioningSource===b.chainScaleSource || /costar\.com\/products\/str-/.test(b.positioningSource))return {key:"other",basis:"尚無明確的官方市場級距"};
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
function marketLabel(b){
  const m=brandMarket(b),segment=officialMarket(b);
  if(m.key==="multi")return ranges[segment];
  if(m.key==="club")return "會員制及分時度假，未換算級距";
  if(m.key==="portfolio" && profileFor(b)?.[3]==="rank")return "已確認系列內分級，未換算級距";
  if(m.key==="portfolio")return "集團分類為 "+m.basis+"，未換算級距";
  if(m.key==="stars")return "有官方星等定位，未換算級距";
  if(m.key==="other" && b.category==="other")return "品牌營運狀態待確認";
  if(m.key==="other" && b.officialSegmentSource)return "已知品牌類型，市場級距待確認";
  if(m.key==="luxury"&&segment==="All-inclusive Luxury")return "全包式奢華";
  return categories.find(t=>t[0]===m.key)[1];
}
const officialPositionLabels={"Private retreats / quiet luxury":"私密度假旅宿／低調奢華","Performance-led wellness":"運動表現導向的健康養生","Distinctive hotels, resorts and safari lodges":"特色飯店、度假村及野生動物探索旅宿","Historic hotels and slow travel":"歷史飯店及慢旅行","Bespoke luxury":"客製化奢華體驗","Extended stay / apartments":"長住型住宿／公寓","Upscale / all-suite":"中高級／全套房","Upper upscale lifestyle":"高級生活風格","Upper midscale":"中階精選","Upscale":"中高級","Vacation ownership / upscale suites":"度假產權會籍／中高級套房","Lower midscale / long-stay":"偏低價位的中階／長住型","Premium economy":"高級經濟型","Midscale":"中階","Upper midscale lifestyle":"中階精選生活風格","Upscale / select-service":"中高級／精選服務型","Select-service":"精選服務型","Upper midscale / short stay":"中階精選／短期住宿","Upper midscale / extended stay":"中階精選／長住型","Upscale collection":"中高級精選系列","Upper Midscale":"中階精選","Upper Upscale":"高級","Luxury":"奢華","Upscale–Upper Upscale":"中高級至高級","Ultra Luxury":"頂級奢華","Lifestyle":"生活風格","Midscale / Upscale":"中階至中高級","Upper Upscale–entry-level Luxury":"高級至入門奢華","Historic icons":"歷史地標飯店","Urban landmarks":"都市地標飯店","Timeless quality":"歷久彌新的品質","Oasis for the senses":"感官休憩體驗","Gateway to a new world":"探索新世界的旅宿","Upmarket lifestyle":"中高級生活風格","Advanced simplicity":"進階簡約住宿","Alternative to traditional luxury":"有別於傳統奢華的住宿體驗","Personalised hospitality":"個人化款待","Contemporary urban hotels":"當代都市飯店","Rural experiential hotels":"鄉村體驗型飯店","Personalised Maisons":"個人化宅邸式旅宿","Bare Luxury":"自然簡約奢華","Premium homestays":"高級民宿","Experiential leisure":"體驗式度假","Intimate design-led hotels":"小型設計導向飯店","Individualised hotels reflecting local culture":"展現當地文化的個性化飯店","Relaxed contemporary hospitality":"自在的當代款待","Contemporary spacious rooms and suites":"當代寬敞客房及套房","Flagship luxury hotels and resorts":"旗艦奢華飯店及度假村","Hotel residences":"酒店式公寓","Design and lifestyle":"設計及生活風格","Compact functional hotels":"精簡機能型飯店","Minimalist wellbeing":"簡約健康養生","Relatively affordable / home comfort":"相對實惠／居家舒適","Nature immersion":"自然沉浸體驗","Wellbeing":"健康養生","Heritage collection":"歷史文化精選系列","Mixed collection":"多元旅宿精選系列"};
function officialPositionLabel(value){return value?(officialPositionLabels[value]||value):'';}
function brandDetails(b,groupId){const m=brandMarket(b),tags=typeLabels(b),profile=profileFor(b);const line=(label,value)=>value?'<div class="brand-fact"><strong>'+esc(label)+'</strong><span>'+esc(value)+'</span></div>':'';return '<details class="brand-entry"'+disclosure(groupId+':brand:'+b.id)+'><summary><span class="brand-name">'+esc(b.name)+'</span><span class="brand-country">'+flag(b.countryCode)+esc(b.country||'創立國家待確認')+'</span></summary><div class="brand-facts">'+line('集團品牌分類',portfolioLabel(portfolioSegment(b,groupId),groupId)||'待確認')+line('官方品牌定位',officialPositionLabel(b.officialDevelopmentSegment))+line('品牌特色',profile?.[1])+line('品牌星等',b.officialStarPositioning||'未確認統一星等')+line('品牌市場定位',b.recordKind==='operatingPlatform'?'不適用（營運平台）':marketLabel(b)+(['other','portfolio','stars','club'].includes(m.key)?'':officialMarket(b)?(verifiedSegments[b.id]?.[2]?.endsWith('hlt-20241231.htm')?'（Hilton 2024 年報）':'（官方定位）'):'（本站編輯分類）'))+line('STR 房價級距',b.chainScale?b.chainScale+(b.chainScaleAsOf?'（'+b.chainScaleAsOf+'）':''):'未獨立確認')+line('STR 適用範圍',b.chainScaleScope==='品牌整體'?'':b.chainScaleScope)+(tags.length?'<div class="brand-type-tags">'+tags.map(t=>'<span class="brand-type-tag">'+esc(t)+'</span>').join('')+'</div>':'')+'</div><p>'+esc(b.description)+'</p><div class="brand-evidence">'+(profile&&profile[2]!==b.officialSegmentSource?' '+sourceLink(profile[2],'品牌定位來源')+' ':'')+(verifiedSegments[b.id]&&verifiedSegments[b.id][2]!==b.officialSegmentSource?' '+sourceLink(verifiedSegments[b.id][2],'市場定位來源')+' ':'')+sourceLink(b.officialSegmentSource||b.source||b.positioningSource,'品牌資料來源')+(b.officialDevelopmentSegmentSource&&b.officialDevelopmentSegmentSource!==(b.officialSegmentSource||b.source||b.positioningSource)?' '+sourceLink(b.officialDevelopmentSegmentSource,'官方定位來源'):'')+' '+(b.chainScaleSource?sourceLink(b.chainScaleSource,'STR 級距來源'):'')+'</div></details>'}
const portfolioLabels={"Luxury":"奢華品牌","Premium":"高級系列（Premium）","Select":"精選服務型品牌","Midscale":"中階品牌","Economy":"經濟型品牌","Longer Stays":"長住型品牌","Luxury & Lifestyle":"奢華與生活風格","Lifestyle":"生活風格品牌","Inclusive Collection":"全包式度假系列","Classics":"經典品牌","Essentials":"精選服務型品牌群","Suites":"套房及長住品牌群","Exclusive Partners":"獨家合作品牌","Okura Hotels & Resorts":"大倉飯店及度假村","Nikko Hotels International":"日航國際飯店","Hotel JAL City":"日航都市飯店","Classic Upper Upscale":"經典高級","Classic luxury":"經典奢華","Urban lifestyle":"都市生活風格","Business":"商務飯店","Resort":"度假飯店","Homestay":"民宿及別墅","Wellness":"健康養生","Experiential leisure":"體驗式度假","Boutique luxury":"精品奢華","Heritage retreats (distribution partner)":"歷史文化旅宿（分銷合作）","Full service":"完整服務型","Select service":"精選服務型","Named collection":"特色飯店精選系列","Upscale":"中高級品牌","Contemporary resort":"當代度假飯店","Hotel residences":"酒店式公寓","Design-led lifestyle":"設計生活風格","Compact functional hotels":"精簡機能型飯店","Minimalist wellbeing":"簡約健康養生旅宿","Comfort and familiarity":"居家舒適型飯店","Banyan Tree brand extension":"悅榕庄延伸系列","Angsana brand extension":"悅椿延伸系列","Collection brand — hotels, lodges and reserves":"飯店、山林旅宿及保護區精選系列","Collections":"精選系列","Outdoor hospitality":"戶外旅宿","Outdoor Collection / sub-brand":"戶外旅宿子品牌","Luxurious getaways":"奢華旅宿","Locally inspired":"在地生活風格","Premium experiences":"高級住宿體驗","Curated collections":"精選住宿系列","Spacious suites":"寬敞套房","Elevated essentials":"優質基本住宿","Vacation membership":"度假會籍","Ultra Luxury":"頂級奢華","Luxury collection":"奢華精選系列","Transformative luxury":"奢華身心體驗","Luxury boutique hotels":"奢華精品飯店","Upper Upscale":"高級","Luxury resorts":"奢華度假村","Luxury resort":"奢華度假村","Luxury lifestyle":"奢華生活風格","Midscale / Upper Midscale":"中階至中階精選","Upscale / Upper Upscale":"中高級至高級","Lifestyle Midscale":"中階生活風格","Eco-conscious lifestyle":"永續生活風格","Premium lifestyle":"高級生活風格","Lifestyle hotel":"生活風格飯店","Boutique hotels":"精品飯店","Masterpiece hotels":"傑作飯店系列","Five-star":"五星級品牌定位","Premium business":"高級商務飯店","Luxury all-inclusive":"奢華全包式度假村","Family all-inclusive":"家庭全包式度假村","Adults-only all-inclusive":"成人限定全包式度假村","Nature-inspired lifestyle":"自然導向生活風格","Collection of distinctive properties":"特色旅宿精選系列","Playful lifestyle":"趣味生活風格","Luxury hotels":"奢華飯店","Luxury (Tokyo flagship)":"奢華（東京旗艦）","Upscale lifestyle / select-service":"中高級生活風格／精選服務型","Understated luxury":"低調奢華","Curated hotel collection":"特色飯店精選系列","Cultural hospitality":"文化特色旅宿","Upscale lifestyle":"中高級生活風格","Luxury ecotourism and conservation":"奢華生態旅遊及保育","Luxury lodges and camps":"奢華山林旅宿及營地","Luxury safari camps":"奢華自然探索營地","Grand boutique luxury":"精品奢華","Community-focused lifestyle":"社群導向生活風格","Private all-inclusive resorts":"私人全包式度假村","Heritage retreats":"歷史文化特色旅宿","Vineyard hotel collection":"葡萄園飯店精選系列","Upper-middle-class lodging-focused hotel / standard series":"中階精選住宿主體型飯店／一般系列","PREMIER Series / premium class":"PREMIER 高級系列","High-class lodging-focused hotel":"高級住宿主體型飯店","Next-generation lifestyle hotel":"新世代生活風格飯店","Premium arts and lifestyle":"高級藝術生活風格","Hotels and self-catering apartments":"飯店及自助式公寓","Camping and glamping":"露營及豪華露營","Flagship brand":"旗艦品牌","Full-service hotel":"完整服務型飯店","Refined casual hotel":"精緻休閒型飯店","Smart functional hotel":"智慧機能型飯店","Modern functional hotel":"現代機能型飯店","Distinctive Brand / Boutique lifestyle":"特色精品生活風格","Members-only resort hotel program":"會員制度假飯店","TOKYU BRAND HOTELS":"東急品牌飯店","DISTINCTIVE SELECTION":"特色品牌系列","Hotel Condominium":"酒店式公寓","MEMBERSHIP-TYPE RESORT":"會員制度假村","Own-brand hotels and resorts":"自有飯店及度假村"};
function portfolioLabel(key,groupId){if(groupId==="LHI-GRP-00012"&&key==="Essentials")return "基本住宿品牌群";return portfolioLabels[key]||key;}
function portfolioSegment(b,groupId){
 const p=String(b.originalSegment||"").trim();return p==="依官方品牌及產品介紹"?"":p;
}
function brandSections(brands,expanded=false,groupId=''){
 const buckets=new Map();for(const b of brands){if(b.recordKind==="operatingPlatform")continue;const k=portfolioSegment(b,groupId);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(b);}
 const order=["頂級奢華","Luxury","奢華","Luxury & Lifestyle","Lifestyle","Inclusive Collection","Classics","Essentials","Premium","Select","Midscale","Economy","Longer Stays","Suites","Exclusive Partners"];const rank=k=>!k?999:order.includes(k)?order.indexOf(k):100;
 return [...buckets].sort((a,b)=>rank(a[0])-rank(b[0])).map(([key,items])=>'<details class="brand-category"'+disclosure(groupId+':portfolio:'+key,expanded)+'><summary class="brand-category-title"><span>'+esc(portfolioLabel(key,groupId)||'集團分類待確認')+'</span><span class="category-en">'+esc(key||'UNCLASSIFIED')+'</span><span class="category-count">'+items.length+'</span></summary>'+items.map(b=>brandDetails(b,groupId)).join('')+'</details>').join('')+operatingSection(brands,expanded,groupId);
}
function operatingSection(brands,expanded,groupId){const items=brands.filter(b=>b.recordKind==='operatingPlatform');if(!items.length)return '';return '<details class="brand-category"'+disclosure(groupId+':operating-platform',expanded)+'><summary class="brand-category-title"><span>營運平台（非單一住宿品牌）</span><span class="category-en">OPERATING PLATFORMS</span><span class="category-count">'+items.length+'</span></summary>'+items.map(b=>brandDetails(b,groupId)).join('')+'</details>'}

const historyLabels={acquisition:'收購',joint_venture:'合資',rebranding:'更名',founding:'創立',brand_launch:'品牌／飯店啟動',integration:'整合',partnership:'策略合作',divestiture:'業務出售',restructuring:'企業重組',investment:'投資',investment_agreement:'投資協議',ipo:'上市',expansion:'拓展',leadership:'經營傳承'};
const relationLabels={subsidiary:'子公司',joint_venture:'合資企業',partnership:'合作關係'};
function sourceLink(source,label='資料來源'){return /^https?:\/\//i.test(source||'')?'<a class="corporate-source" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':''}
function historySection(g){const items=[...(g.history||[])].sort((a,b)=>a.year-b.year||String(a.date||'').localeCompare(String(b.date||'')));if(!items.length)return '';return '<details class="corporate-panel"'+disclosure(g.id+':history')+'><summary><span>企業沿革 <small>CORPORATE HISTORY</small></span><span class="corporate-count">'+items.length+' 筆</span></summary><ol class="corporate-timeline">'+items.map(h=>'<li><time>'+esc(h.date||h.year)+'</time><div><span class="corporate-type">'+esc(historyLabels[h.type]||h.type||'沿革')+'</span><p>'+esc(h.description)+'</p>'+sourceLink(h.source)+'</div></li>').join('')+'</ol></details>'}
function subgroupSection(g){if(!(g.subgroups||[]).length)return '';const index=new Map(groups.flatMap(owner=>owner.brands.map(b=>[b.id,{b,owner}])));return '<details class="corporate-panel"'+disclosure(g.id+':subgroups')+'><summary><span>子集團與企業關係 <small>GROUP RELATIONSHIPS</small></span><span class="corporate-count">'+g.subgroups.length+' 組</span></summary><div class="corporate-subgroups">'+g.subgroups.map(s=>'<div class="corporate-subgroup"><h4>'+flag(s.countryCode)+esc(s.name)+'</h4><span class="corporate-type">'+esc(relationLabels[s.relationship]||s.relationship||'企業關係')+'</span><p>'+esc(s.description)+'</p><ul class="corporate-brand-refs">'+(s.brandIds||[]).map(id=>{const ref=index.get(id);if(!ref)return '';return '<li>'+flag(ref.b.countryCode)+esc(ref.b.name)+(ref.owner.id!==g.id?' <span class="corporate-cross-ref">另見 '+esc(ref.owner.name)+'</span>':'')+'</li>'}).join('')+'</ul>'+sourceLink(s.source)+'</div>').join('')+'</div></details>'}

function renderAlliances(q,selected){const root=$('allianceResults');if(!root)return;const list=selected?[]:alliances.filter(a=>!q||[a.name,...(a.aliases||[]),a.description].join(' ').toLowerCase().includes(q));root.hidden=!list.length;root.innerHTML=list.length?'<h2>飯店聯盟 <small style="letter-spacing:0;color:#667970">HOTEL ALLIANCES · '+list.length+'</small></h2><div class="group-directory">'+list.map(a=>'<article class="group-card"><h3>'+esc(a.name)+'</h3><p>'+esc(a.description)+'</p><a href="'+esc(a.source)+'" target="_blank" rel="noopener">官方網站</a></article>').join('')+'</div>':''}
function render(){rememberDisclosures();const q=$('brandSearch').value.trim().toLowerCase(),selected=$('groupFilter').value,market=$('marketFilter')?.value||'',type=$('typeFilter')?.value||'';const nextMode=(q?'search:'+q:selected?'group:'+selected:'browse')+'|market:'+market+'|type:'+type;if(nextMode!==disclosureMode){for(const key of disclosureState.keys())if(key.startsWith('search:'))disclosureState.delete(key)}disclosureMode=nextMode;const result=groups.filter(g=>!selected||g.id===selected).map(g=>({...g,brands:g.brands.filter(b=>(!market||(b.recordKind!=="operatingPlatform"&&brandMarket(b).key===market))&&(!type||brandTypes(b).includes(type))&&(!q||[g.name,g.zh,g.country,g.description,...(g.history||[]).map(h=>h.description),...(g.subgroups||[]).map(s=>s.name+' '+s.description),b.country,b.name,...(b.aliases||[]),b.originalSegment,profileFor(b)?.[1],officialMarket(b),officialPositionLabel(b.officialDevelopmentSegment),b.description,b.accommodationType,b.chainScale,marketLabel(b),...typeLabels(b)].join(' ').toLowerCase().includes(q)))})).filter(g=>g.brands.length);$('brandCount').textContent='顯示 '+result.length+' 個集團 · '+new Set(result.flatMap(g=>g.brands.map(b=>b.id||b.name))).size+' 筆品牌／系列及平台紀錄';renderAlliances(q,selected||market||type);$('brandResults').innerHTML=result.map(g=>'<details class="group-card group-expand"'+disclosure(g.id,Boolean(q||selected||market||type))+'><summary class="group-summary"><span class="group-country">'+flag(g.countryCode)+esc(g.country)+'</span><span class="group-name">'+esc(g.name)+'</span>'+(g.zh?'<span class="group-zh">'+esc(g.zh)+'</span>':'')+'<span class="group-action"><span>'+g.brands.length+' 筆紀錄 · '+(g.history||[]).length+' 筆沿革</span><span class="group-open-label"></span></span></summary><div class="group-content"><p>'+esc(g.description)+'</p>'+sourceLink(g.source,'集團官方品牌目錄')+historySection(g)+subgroupSection(g)+'<div class="brand-list">'+brandSections(g.brands,Boolean(q||market||type),g.id)+'</div></div></details>').join('')||'<p>目前無符合條件的品牌。</p>'}
async function load(){try{const r=await fetch('data/brands.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);const data=await r.json();groups=data.groups;alliances=data.alliances||[];$('groupFilter').replaceChildren(new Option('所有集團',''),...groups.map(g=>new Option(g.zh||g.name,g.id)));render()}catch(e){$('brandCount').textContent='資料載入失敗，請重新載入。';const b=document.createElement('button');b.textContent='重新載入';b.onclick=load;$('brandResults').replaceChildren(b)}}
$('brandSearch').addEventListener('input',render);$('groupFilter').addEventListener('change',render);for(const [id,items] of [['marketFilter',categories],['typeFilter',productTypes]]){const el=$(id);if(el){for(const [key,label] of items)el.add(new Option(label,key));el.addEventListener('change',render)}}load();