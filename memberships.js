'use strict';
(() => {
  const $ = id => document.getElementById(id);
  // East Asian titles and card engravings must use the same bundled sans font
  // as the rest of the Chinese UI, rather than a platform serif fallback.
  const hasEastAsian = value => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef]/u.test(value);
  const cardSans = '"Hotel TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", "PingFang TC", system-ui, sans-serif';
  const columns = {requirement:'會籍門檻',earn:'點數與回饋',breakfast:'早餐',lounge:'行政酒廊',upgrade:'客房升等',checkout:'延遲退房'};
  const normalize = value => value.normalize('NFKD').replace(/[\p{M}\p{P}\p{Z}\s]/gu,'').toLowerCase().replaceAll('臺','台');
  const box = (tag, cls, txt) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt != null) el.textContent = txt;
    return el;
  };
  function action(label,cls,fn) {
    const b = box('button',cls,label);
    b.type = 'button';
    b.addEventListener('click',fn);
    return b;
  }
  let plans = [], category = '', lastTrigger, selected = [], activeCard=null, compareReturn=null;
  let programStories = new Map(), familyBenefits = new Map();
  const modal=$('loyaltyDialog'), modalContent=$('loyaltyDialogContent'), modalClose=$('loyaltyDialogClose');
  const cards = new Map();
  const byId = id => plans.find(p => p.id === id);

  function reference(p) {
    const links = box('div','sources');
    links.append(box('span','source-date','官方資料 · '+p.checked.replaceAll('-','.')));
    for (const s of p.sources) {
      const url = sourceAddress(s.url);
      if (!url) continue;
      const link = box('a',null,s.label+' ↗');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.append(link);
    }
    return links;
  }
  const practical={booking:'訂房與代訂',rooms:'多房與同行',renewal:'保級與效期'};
  function conditions(p) {
    const section=box('dl','conditions');
    for(const [key,label] of Object.entries(practical)){
      if(p[key])section.append(box('dt',null,label),box('dd',key,p[key]));
    }
    return section;
  }
  function familyTable(title,rows,labels,kind) {
    const details=box('details','family-fold family-'+kind);
    const summary=box('summary','family-summary');
    summary.append(box('strong',null,title),box('span','family-summary-hint','查看規定'),box('span','family-toggle'));
    summary.lastChild.setAttribute('aria-hidden','true');
    const table=box('table','family-table');
    table.setAttribute('aria-label',title);
    const head=box('thead'),keys=box('tr');
    labels.forEach(label=>{const th=box('th',null,label);th.scope='col';keys.append(th);});
    head.append(keys);table.append(head);
    const body=box('tbody');
    for(const row of rows){
      const tr=box('tr');
      row.forEach((value,index)=>{
        const cell=box(index===0?'th':'td',index===3?'family-fee':null,value);
        if(index===0)cell.scope='row';
        cell.dataset.label=labels[index];
        tr.append(cell);
      });
      body.append(tr);
    }
    table.append(body);
    const wrapper=box('div','family-table-wrap');wrapper.append(table);
    details.append(summary,wrapper);
    if(kind==='lounge')details.append(box('p','family-lounge-note','詳細使用規定請以各館別公告為準'));
    return details;
  }
  function familyTerms(p) {
    const data=familyBenefits.get(p.id);
    const section=box('section','family-terms');
    section.append(box('h3',null,'親子與同行禮遇'));
    if(!data){
      section.append(box('p','family-pending','兒童及攜伴條件以個別飯店及會員條款為準；本計畫尚未完成專項核對。'));
      return section;
    }
    section.append(
      familyTable('兒童早餐與收費',data.breakfastRows||[['公開會籍','未公布','待確認','依館別','詳見完整規則']],['適用會籍','兒童年齡','早餐名額','費用','使用條件'],'breakfast'),
      familyTable('行政酒廊與攜伴',data.loungeRows||[['公開會籍','未公布','待確認','依館別','詳見完整規則']],['適用會籍','兒童年齡','免費攜伴','費用','使用條件'],'lounge')
    );
    const evidence=box('details','family-evidence');
    evidence.append(box('summary',null,'詳細說明與官方來源'));
    const facts=box('dl','conditions');
    for(const [key,label] of Object.entries({breakfast:'兒童早餐',lounge:'酒廊攜伴',age:'年齡與館別限制'})){
      const dd=box('dd','family-detail-text');
      for(const sentence of data[key].match(/[^。]+。?|。/g)||[data[key]]){if(sentence.trim())dd.append(box('p',null,sentence.trim()));}
      facts.append(box('dt',null,label),dd);
    }
    evidence.append(facts,reference({checked:data.checked,sources:data.sources}));
    section.append(evidence,box('p','family-pending','「未公布」表示官方沒有公開統一規定，不代表免費或禁止。早餐與酒廊權益分開計算。'));
    return section;
  }
  function changes(p) {
    const note=box('aside','plan-changes');
    note.append(box('strong',null,'已公告的制度異動'));
    for(const item of p.changes) note.append(box('p',null,item));
    return note;
  }
  function terms(p) {
    const section = box('div','terms');
    const list = box('ul');
    for (const note of p.notes) list.append(box('li',null,note));
    section.append(box('strong',null,'訂房前留意'), list, reference(p));
    return section;
  }
  // Original linework for the guide. There are no account or authentication fields.
  const editions={
    'onko-chishin':['ONKO CHISHIN','DESTINATION CLUB','625e55','2c2d29','aonagi-concrete-pool',2],
    'maxx-royalty':['MAXX ROYAL','ROYALTY','536f4d','203627','belek-golf-course',2],
    'walkerhill-rewards':['WALKERHILL','R E W A R D S','774d39','30271b','kimchi-pottery',2],
    'peninsula-companion':['半島·臻伴','PERFECT COMPANION','375b50','162c24','peninsula-green-car',2],
    'ayana-rewards':['AYANA','R E W A R D S','6d7c84','233d4a','jimbaran-cliff',2],
    'santhiya-loyalty':['SANTHIYA','LOYALTY PROGRAM','77593b','392a20','lanna-teak-gable',2],
    'constance-echo':['CONSTANCE','ECHO PRIVILEGE','6d8b86','164641','echo-coral-branches',2],
    'h-rewards':['H REWARDS','H WORLD','425166','172536','europaeischer-facade',2],
    'crystalbrook-crowd':['CRYSTALBROOK','CROWD','95694e','453a35','story-bridge',2],
    'swire-membership':['UPPER HOUSE','EAST','767867','2a332a','urban-lattice',2],
    'brochner-a-list':['BRØCHNER','THE A-LIST','65474b','312127','copenhagen-gables',2],
    'mulia-privilege':['MULIA','PRIVILEGE','7f8890','343d42','geger-sculpture',2],
    'check-hotels':['CHECK','HOTELS  •  會員','637f76','203e35','ood-four-frames',2],
    'kaya-club':['Kaya Club','R E W A R D S','4b7355','243e32','side-mountain-lake',2],
    'sonesta-travel-pass':['Sonesta','TRAVEL PASS','a16a42','512e22','french-quarter-ironwork',2],
    'centara-the1':['CentaraThe1','R E W A R D S','477d72','183d35','hua-hin-colonnade',2],
    'my-millennium':['Millennium','M Y  M I L L E N N I U M','3b537d','172748','singapore-shophouse',2],
    'wyndham-rewards':['WYNDHAM','R E W A R D S','365d8f','172f54','tbilisi-guest-ledger',1],
    'choice-privileges':['CHOICE','PRIVILEGES','99563b','472a28','quality-courts-road',1],
    'worldhotels-rewards':['WorldHotels','BWH  •  REWARDS','3e7585','15384a','global-window-arcade',2],
    'amazzing-club':['AMAZZING','CLUB  •  滿意客','284d83','112747','cozzi-blu-porthole',1],
    'melia-rewards':['Meliá','R E W A R D S','a6a5a6','575966','mallorca-window',2],
    'onyx-rewards':['ONYX','R E W A R D S','719299','294950','pattaya-bay',1],
    'select-guest':['OMNI','SELECT GUEST','536f47','203525','one-stay-one-meal',2],
    'club-itc':['Club ITC','RESPONSIBLE LUXURY','874937','432421','gardenia-lotus-pavilion',2],
    'humble-life':['寒舍生活','HUMBLE HOUSE','7b4e72','32213b','onsen-gallery',2],
    'dusit-gold':['DUSIT','G O L D','909796','3b5155','dusit-spire',2],
    'ascott-star':['The Ascott','STAR REWARDS','635b78','27233c','raffles-brass-window',2],
    'jr-hotel':['JR HOTEL','M E M B E R S','3c7850','123a26','rail-journey-ticket',1],
    'new-otani':['New Otani','CLUB INTERNATIONAL','944d43','402022','edo-koi-pond',2],
    fujita:['THE FUJITA','M E M B E R S','346795','153652','chinzanso-pagoda',1],
    'como-club':['COMO','C L U B','697378','29373d','shambhala-ginger',2],
    'sani-rewards':['SANI','R E W A R D S','5892a8','274d71','sani-marina',2],
    'aethos-members':['Aethos','M E M B E R S H I P','a16b4b','462b25','villa-helena-garden',2],
    fullon:['福容家','FULLON HOTELS','91443c','3d161e','tamsui-lovers-tower',2],
    'caesar-tw':['CAESAR','凱撒飯店  •  VIP','748b99','304750','kenting-shore',1],
    'hilai-hs':['HS 超集點','齊來卡','654e83','211a3e','sky-forest',2],
    'rocco-forte-friends':['Rocco Forte','F R I E N D S','607049','263a29','sicily-olive',2],
    'lux-private':['LUX*','PRIVATE CLUB','207a84','103b46','two-cocos-isl',2],
    imperial:['Imperial Club','INTERNATIONAL','343953','151526','wright-relief',2],
    palace:['The Palace','C L U B','346554','102f2c','swan',2],
    omo:['OMO','POINTS','4b667c','14293f','map',1],
    oberoi:['Oberoi','O N E','803d32','2f181a','cecil-desk',2],
    mission:['1 HOTELS','MISSION MEMBERSHIP','4e6041','12261e','bridge',1],
    smith:['Mr & Mrs Smith','HOTEL CLUB','783450','2e1320','guidebook',2],
    relais:['Relais &','CHÂTEAUX','374e70','101932','route',2],
    'monte-carlo':['My Monte-Carlo','MONACO','6c2c3e','280e22','vine',2],
    emaar:['U By Emaar','DUBAI','473c52','161420','fountain',2],
    explorer:['ALL Accor+','EXPLORER','384971','0b1332','tableware',2],
    hotelday:['Hotelday+','承億文旅','2e5858','0d292a','postcard',2],
    tainan:['The Place','TAINAN  •  OCARD','87502e','361818','ribbon',2],
    bonvoy:['MARRIOTT','BONVOY','342e31','140f16','root-beer',1],
    honors:['Hilton','HONORS','144d86','051938','clock',2],
    hyatt:['WORLD OF','HYATT','225454','092532','atrium',1],
    ihg:['IHG','ONE REWARDS','974124','391716','great-sign',2],
    accor:['ALL','ACCOR','343762','10142d','pool',1],
    'shangri-la':['Shangri-La','C I R C L E','1c5f55','072725','mist',2],
    'one-harmony':['One Harmony','OKURA  •  NIKKO','474966','111426','plum-seating',2],
    mgh:['MGH','REWARDS CLUB','245d60','0a292d','leaf',1],
    seibu:['SEIBU PRINCE','GLOBAL REWARDS','3d4b82','10244f','kihinkan',1],
    tokyu:['COMFORT','MEMBERS','743340','241022','crossing',1],
    lotte:['LOTTE HOTEL','REWARDS','514757','24202d','tower',1],
    silks:['晶華會','晶華國際酒店集團','8b3735','30171c','azie',2],
    fans:['Fans of M.O.','MANDARIN ORIENTAL','403e3b','121212','fan',2],
    brilliant:['Brilliant','BY LANGHAM','963958','42182e','victorian-lift',2],
    radisson:['RADISSON','REWARDS','29485b','0c202d','spiral-stair',1],
    jumeirah:['JUMEIRAH','ONE','196276','092335','sail',2],
    ambassador:['InterContinental','AMBASSADOR','765838','291d17','belem-stamp',2],
    discovery:['GHA','DISCOVERY','503864','24152e','globe',1],
    leaders:['Leaders Club','LEADING HOTELS','742d37','2e0e17','winter-garden',2],
    slh:['SLH','CLUB','205748','092e26','room-key',2],
    'i-prefer':['I Prefer','HOTEL REWARDS','4a4077','211a39','twelve-windows',2],
    shilla:['THE SHILLA','REWARDS','74503b','281a18','pavilion',2],
    taj:['TAJ','INNERCIRCLE – NEUPASS','43306a','19152e','harbour-dome',1],
    'with-banyan':['withBanyan','BANYAN GROUP','48604b','182d28','banyan',2]
  };
  const ns='http://www.w3.org/2000/svg';
  const svgNode=(name,attrs={},parent)=>{
    const node=document.createElementNS(ns,name);
    for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v);
    if(parent)parent.append(node);
    return node;
  };
  let uid=0;
  function engrave(g,kind,foil,dark){
    const path=(d,w=1.8,a=.96,fill='none')=>svgNode('path',{d,'stroke-width':w,opacity:a,fill},g);
    const ellipse=(cx,cy,rx,ry=rx,a=.92,fill='none')=>svgNode('ellipse',{cx,cy,rx,ry,opacity:a,fill},g);
    const times=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
    const at=(x,y,r,d)=>[x+r*Math.cos(Math.PI*d/180),y+r*Math.sin(Math.PI*d/180)].map(v=>v.toFixed(2)).join(' ');
    const ray=(x,y,r,s,d,w=1.2,a=.87)=>path('M'+at(x,y,r,d)+'L'+at(x,y,s,d),w,a);
    // All works use the same foil but each composition is an independent drawing.
    if(kind==='root-beer'){
        // Soda-fountain tall glass: nine etched facets recall the original nine seats.
        // No mug handle: sparkling soda, a restrained foam head and a striped straw.
        path('M359 96L386 28L392 30L365 98Z',1.65,.95,dark);
        for(let i=0;i<5;i++)path('M'+(363+i*4.7)+' '+(86-i*12)+'l8 3',1.05,.92);
        path('M285 70L301 158L317 226L331 239H371L385 226L401 158L417 70Z',2.1,1,dark);
        // The visible oval glass opening is not a lid. A stepped foot recalls a soda-fountain glass.
        ellipse(351,70,66,9.5,.97,dark);ellipse(351,70,59,6,.75);
        path('M331 239H371L384 246H318Z M318 246H384V252H318Z M307 255H395M318 261H384',1.45,.9,dark);
        // Low head of froth and bubbles leave the rim clearly recognizable.
        path('M289 85Q300 79 310 85Q322 80 334 85Q348 80 362 85Q377 80 391 85Q401 79 413 85L412 92H290Z',1.2,.94);
        path('M293 101H409M316 220H386M320 231H382',1.25,.84);
        times(9,i=>{
          const t=(i+.5)/9,x=301+t*100,b=322+t*58;
          path('M'+(x-4.4)+' 137L'+x+' 129L'+(x+4.4)+' 137L'+(b+3.5)+' 213L'+b+' 218L'+(b-3.5)+' 213Z',1.15,.91);
          path('M'+x+' 140L'+b+' 211',.7,.72);
        });
        for(const [x,y,r] of [[309,114,2.3],[329,105,1.8],[349,118,2.6],[375,109,2.1],[394,117,1.2],[359,101,1.5],[301,99,1.3],[404,103,1.5]])ellipse(x,y,r,r,.93);
        path('M321 248H381',1.05,.8);
      return;
    }
    g=svgNode('g',{transform:'translate(242 32)'},g);
    const P=(...ds)=>ds.forEach(d=>path(d));
    const fine=(...ds)=>ds.forEach(d=>path(d,1,.74));
    const rect=(x,y,w,h,r=0)=>svgNode('rect',{x,y,width:w,height:h,rx:r,'stroke-width':1.6,fill:'none'},g);
    const circle=(x,y,r)=>ellipse(x,y,r);
    const group=(transform,fn)=>{const parent=g;g=svgNode('g',{transform},g);fn();g=parent};
    const bands=(y,x0,x1,n=4)=>times(n,i=>path('M'+(x0+i*5)+' '+(y+i*5)+'H'+(x1-i*4),1.1,.72));
    const leaf=(x,y,angle,s=1)=>group('translate('+x+' '+y+') rotate('+angle+') scale('+s+')',()=>{
      path('M0 0Q-23 -18 0 -46Q23 -18 0 0Z',1.5,.96,dark);path('M0 -3V-39M0 -10l-9 -10M0 -17l10 -13M0 -26l-5 -7',.85,.86);
    });
    const star=(x,y,r)=>path('M'+x+' '+(y-r)+'L'+(x+r*.19)+' '+(y-r*.19)+'L'+(x+r)+' '+y+'L'+(x+r*.19)+' '+(y+r*.19)+'L'+x+' '+(y+r)+'L'+(x-r*.19)+' '+(y+r*.19)+'L'+(x-r)+' '+y+'L'+(x-r*.19)+' '+(y-r*.19)+'Z',1.1,.95,foil);
    switch(kind){
      case 'belek-golf-course': {
        P('M10 210Q63 167 98 184Q143 211 208 174','M10 181Q48 146 94 160Q162 190 208 148','M10 147Q50 122 93 131Q155 158 208 124','M10 118Q58 92 102 105Q158 130 208 97');
        ellipse(128,163,59,24,.97,dark);ellipse(128,163,48,17);ellipse(128,163,6,3,.96);
        P('M128 163V69L170 87L128 95');fine('M128 72H134');
        for(const [x,y] of [[28,79],[60,60],[190,75]]){P('M'+x+' '+(y-44)+'l-22 36h13l-19 23h56l-18-23h12Z','M'+x+' '+(y+15)+'v18')}
        break;
      }
      case 'kimchi-pottery': {
        P('M46 52H164Q179 60 164 71H46Q31 60 46 52Z','M55 71Q17 112 31 174Q40 205 65 211H145Q176 203 185 167Q196 111 155 71','M55 87Q108 98 155 87','M44 196Q107 207 172 193');
        ellipse(105,52,61,9,.95,dark);fine('M35 120Q105 145 182 119','M31 135Q104 157 186 133','M34 156Q106 175 184 152','M41 177Q104 193 176 174');
        for(const [x,y,a] of [[42,50,-53],[84,43,-22],[131,46,30],[173,52,56]])leaf(x,y,a,.7);
        fine('M44 218H167','M65 213H145');break;
      }
      case 'peninsula-green-car': {
        P('M18 153L34 111L67 89L135 89L168 111L202 124L211 155V187H18Z','M22 152H207','M57 112L77 95H126L149 112Z','M101 95V111','M68 116V157H149V116','M35 115H53V154','M151 119H184L196 147H151Z');
        path('M17 174Q29 153 48 153Q68 153 80 174M148 174Q159 153 178 153Q197 153 209 174',2.3,1,dark);
        for(const x of [48,178]){circle(x,183,24);circle(x,183,17);circle(x,183,6);times(8,i=>ray(x,183,7,15,i*45,1.15))}
        P('M81 185H144','M18 188H25M202 188H212','M92 129H106','M157 134H189','M20 217H212');
        rect(15,125,9,20,2);rect(199,126,10,20,2);break;
      }
      case 'jimbaran-cliff': {
        circle(151,62,29);fine('M119 94H209','M115 104H209','M113 114H209');
        P('M8 29L52 48L61 83L84 95L97 130L118 148L134 178H9Z','M15 72L41 86L55 112L75 125L91 151','M14 108L29 120L49 153L68 171','M92 144H144V154H105');
        fine('M8 190Q28 180 48 190T88 190T128 190T168 190T208 190','M16 204Q36 194 56 204T96 204T136 204T176 204T216 204');
        P('M99 130H133L143 143H110','M115 126V109M126 125V114');break;
      }
      case 'lanna-teak-gable': {
        P('M15 100L109 18L202 100H180L109 40L37 100Z','M44 107L109 50L173 107','M27 101V202M191 101V202','M38 198H180','M52 113V194H166V113','M67 125V189M151 125V189');
        for(const x of [83,109,135]){P('M'+x+' 130q-13 15 0 29q13 -14 0 -29','M'+x+' 160q-12 13 0 25q12 -12 0 -25');}
        P('M109 55V90','M89 87L109 69L129 87','M74 100H144','M19 207H199');fine('M45 108H171','M45 194H171');break;
      }
      case 'echo-coral-branches': {
        P('M109 205V118L79 96L59 59M79 96L43 104L23 75M109 144L142 118L158 78M142 118L178 128L196 105','M109 118L110 69L90 35M110 69L134 44L140 20','M79 96L77 67M158 78L182 51M158 78L146 49','M109 165L69 146L38 152M142 118L137 91');
        fine('M9 185Q29 176 49 185T89 185T129 185T169 185T209 185','M9 200Q29 191 49 200T89 200T129 200T169 200T209 200');circle(179,31,13);break;
      }
      case 'europaeischer-facade': {
        P('M15 200H205M22 192H198V87H22Z','M16 87L110 24L204 87M39 87L110 42L181 87','M92 191V125Q110 99 128 125V191','M36 87V191M184 87V191');
        for(const x of [51,151]){rect(x,105,19,29,1);rect(x,150,19,29,1);}
        fine('M22 97H198','M22 142H88M132 142H198','M22 183H88M132 183H198');circle(110,71,10);break;
      }
      case 'story-bridge': {
        P('M12 150H209M22 164H199M30 150L50 74L78 150L110 65L142 150L170 74L194 150','M50 74L110 65L170 74','M50 74V164M110 65V164M170 74V164','M40 164V201M180 164V201');
        fine('M8 200Q35 190 62 200T116 200T170 200T224 200','M8 210Q35 200 62 210T116 210T170 210T224 210','M33 120H188');break;
      }
      case 'urban-lattice': {
        P('M28 198V25H190V198M18 198H200M39 39H179V180H39Z','M79 39V180M119 39V180M159 39V180','M39 83H179M39 128H179','M63 198V180H151V198');fine('M48 52L73 77M90 52L115 77M130 52L155 77','M48 97L73 122M90 97L115 122M130 97L155 122');break;
      }
      case 'copenhagen-gables': {
        P('M15 205H205M20 198V87H32V72H44V56H69V72H81V87H93V198','M99 198V108L143 56L188 108V198','M111 198V119H177V198');
        for(const x of [34,64,122,152]){rect(x,126,16,22,1);rect(x,159,16,22,1);}fine('M20 96H93M111 115H177');break;
      }
      case 'geger-sculpture': {
        circle(110,42,22);P('M31 174V100L51 78L70 100V174M148 174V100L168 78L188 100V174','M51 78V61M168 78V61','M40 120Q51 107 62 120V154H40Z','M157 120Q168 107 179 120V154H157Z','M70 174H148');fine('M8 188Q35 178 62 188T116 188T170 188T224 188','M8 204Q35 194 62 204T116 204T170 204T224 204');break;
      }
      case 'ood-four-frames': {
        for(const [x,y] of [[12,24],[116,24],[12,128],[116,128]]){rect(x,y,89,88,4);rect(x+5,y+5,79,78,2);}
        ellipse(56,65,27,23);ellipse(56,65,19,16);P('M27 43V81M83 43V81M82 43l6 11v27');
        P('M160 100V44M160 67Q138 42 130 55Q132 78 160 83M160 75Q178 48 195 54Q191 82 160 90');
        P('M24 205V164H42V205M42 205V145H69V205M69 205V171H91V205');fine('M49 152V196M61 152V196M26 178H89M26 190H89');
        P('M139 203L164 142L193 203M150 178H178M164 142V133');circle(183,153,9);fine('M135 210H197');break;
      }
      case 'clock': { // Waldorf clock: an octagonal architectural monument.
        P('M58 205H163L176 213H45Z','M63 195H159V205H63Z','M76 186H146V195H76Z','M83 92H139L148 104V181H74V104Z','M89 106H133V174H89Z');
        path('M111 15L145 30L160 64L145 98L111 113L77 98L62 64L77 30Z',2.6,1,dark);
        circle(111,64,39);circle(111,64,33);times(12,i=>ray(111,64,28,32,i*30,2));
        P('M111 64V45M111 64L127 74','M111 15V7M95 7H127','M80 137L89 122M133 122L142 137');
        circle(111,64,3);times(5,i=>fine('M94 '+(117+i*11)+'H128'));P('M18 217H201');break;
      }
      case 'atrium': { // Looking upward between the Regency's hotel balcony wings.
        P('M8 214V18H208V214','M12 214L78 43H138L204 214','M78 43L104 8L138 43','M138 43L204 18','M78 43L12 18');
        for(let i=0;i<10;i++){const y=35+i*17, x=16+i*5.3;
          path('M12 '+y+'L'+(76-i*4.7)+' '+(y+11)+'H'+(140+i*4.7)+'L204 '+y,1.9);
          fine('M12 '+(y+4)+'L'+(76-i*4.7)+' '+(y+15)+'H'+(140+i*4.7)+'L204 '+(y+4));
          for(let j=0;j<3;j++){const a=18+j*9;fine('M'+a+' '+(y+a*.13)+'v10','M'+(216-a)+' '+(y+a*.13)+'v10');}
        }
        path('M97 38H119V221H97Z',2.1,1,dark);fine('M104 38V221M112 38V221');rect(99,112,18,38,3);fine('M108 112V150');
        P('M77 43H139','M94 18L105 43L123 18');break;
      }
      case 'great-sign': { // Oblique roadside marquee, arrow and starlight.
        P('M56 207V97M70 207V99M48 207H79V214H48Z','M29 64L174 40L193 68L174 96L29 113Z','M35 71L169 48L182 68L169 88L35 104Z');
        path('M45 128L150 108L149 93L191 115L149 142V128L45 148Z',2,1,dark);
        P('M53 137L157 117L155 109L179 117L156 130L157 122L53 141');
        star(174,21,17);times(7,i=>circle(48+i*17,83-i*2.8,2.3));fine('M20 221H197','M84 174L204 160','M100 184L208 172');break;
      }
      case 'pool': { // High-angle patio scene; umbrella casts a geometric reflection.
        ellipse(120,176,84,38);ellipse(120,176,74,30);ellipse(120,176,63,23);
        P('M45 47Q99 1 159 47L147 61L129 54L111 66L92 54L74 64L56 56Z','M102 29L74 64M102 29L111 66M102 29L147 61','M102 63V154');
        path('M64 129L91 116L112 129L85 142L75 160L52 168L39 153Z',2,.96,dark);
        fine('M64 134L84 143M46 156L69 147','M118 185q21 -8 45 0M84 197q26 -9 56 1','M131 154q22 -3 40 2');break;
      }
      case 'mist': { // Layered, stylized Himalayan valley, like a woodcut.
        P('M4 165L42 105L66 121L112 38L144 78L164 65L213 146','M66 121L112 38L119 83L135 94L144 78','M42 105L48 131L63 126','M164 65L174 101L187 104');
        circle(160,42,22);times(7,i=>fine('M'+(5+i*6)+' '+(171+i*5)+'Q53 '+(146+i*8)+' 105 '+(177+i*5)+'T215 '+(185+i*5)));
        path('M7 208Q54 187 87 212T210 214',2.2);fine('M105 48l-15 36 15 -10 12 15');break;
      }
      case 'plum-seating': { // Okura lobby lacquer tables and chairs arranged like plum blossoms.
        group('translate(108 116)',()=>{
          circle(0,0,35);circle(0,0,29);circle(0,0,5);times(5,i=>group('rotate('+i*72+')',()=>{
            path('M-24 -46Q-35 -66 -25 -87Q0 -101 25 -87Q35 -66 24 -46Q0 -32 -24 -46Z',2.2,1,dark);
            path('M-22 -51Q-30 -65 -21 -81Q0 -92 21 -81Q30 -65 22 -51Z',1.2);fine('M-18 -81Q0 -90 18 -81','M-18 -47Q0 -40 18 -47');
          }));
          for(let i=0;i<5;i++)ray(0,0,40,54,i*72-54,1.7,.9);
        });break;
      }
      case 'leaf': { // Three oversized fan-shaped ginkgo leaves on a branch.
        P('M35 215Q89 169 118 114Q145 69 193 48','M90 166Q62 137 45 97','M128 99Q113 69 102 53');
        for(const [x,y,a,s] of [[46,99,-39,.81],[102,56,0,1],[158,75,44,.9],[94,155,-75,.64]]){
          group('translate('+x+' '+y+') rotate('+a+') scale('+s+')',()=>{
            path('M0 0Q-16 -21 -46 -24Q-55 -34 -48 -43Q-51 -56 -33 -59Q-26 -68 -9 -60L0 -49L9 -60Q26 -68 33 -59Q51 -56 48 -43Q55 -34 46 -24Q16 -21 0 0Z',2,1,dark);
            times(13,i=>{let z=(i-6)/6;fine('M0 0Q'+(z*18)+' -22 '+(z*46)+' '+(-60+Math.abs(z)*28))});
          });
        }break;
      }
      case 'kihinkan': { // Former Prince Takeda residence: Western-style three-bay facade.
        P('M12 204H205V215H12Z','M19 130H198V204H19Z','M14 130L22 118H194L203 130Z','M25 118V84L57 59L89 84V118','M127 118V84L159 59L192 84V118','M74 118V75L108 40L142 75V118','M68 76L108 31L148 76','M26 84H88M128 84H192');
        path('M99 39V25Q108 10 117 25V39',2.3);star(108,12,5);
        for(const [x,y,w,h] of [[36,86,16,31],[63,86,16,31],[137,86,16,31],[164,86,16,31],[99,78,19,30],[29,139,20,43],[58,139,20,43],[138,139,20,43],[167,139,20,43]]){rect(x,y,w,h,2);fine('M'+(x+w/2)+' '+y+'v'+h,'M'+x+' '+(y+h*.45)+'h'+w)}
        P('M92 204V166a16 16 0 0 1 32 0V204Z','M86 156Q108 137 130 156','M83 187H88V204M128 187H133V204');fine('M20 191H87M129 191H198','M21 134H195','M12 219H205');break;
      }
      case 'crossing': { // Shibuya scramble viewed from an upper-floor window.
        group('translate(109 116) rotate(-16)',()=>{
          for(const rot of [0,90,180,270])group('rotate('+rot+')',()=>{
            P('M-24 -43V-95M24 -43V-95','M-9 -80V-95M9 -80V-95');
            for(let i=0;i<7;i++)path('M'+(-22+i*7)+' -38v-25',3.8,.96);
            fine('M-24 -70H24','M-24 -74H24');
          });
          for(const rot of [45,-45])group('rotate('+rot+')',()=>{
            for(let i=0;i<6;i++)path('M'+(-30+i*12)+' -5h8M'+(-30+i*12)+' 5h8',2.2,.95);
          });
          for(const [x,y] of [[-14,-17],[16,13],[5,-22],[-19,7],[21,-12],[-8,18]]){ellipse(x,y,1.4,2.3,.95,foil);fine('M'+x+' '+(y+3)+'l4 5')}
        });
        for(const [x,y] of [[14,21],[165,21],[14,183],[165,183]]){rect(x,y,36,26,2);fine('M'+(x+5)+' '+(y+6)+'h26','M'+(x+5)+' '+(y+12)+'h26');}break;
      }
      case 'tower': { // Vertical twin-spire form with a lattice of illuminated floors.
        path('M55 215Q86 135 102 22L108 7L113 24Q128 141 159 215Z',2.4,1,dark);
        P('M108 7L109 214','M102 22Q97 105 75 215','M113 24Q119 105 140 215','M48 215H166V224H48Z');
        for(let i=0;i<19;i++){let y=38+i*9,wide=8+Math.pow((y-22)/193,1.45)*42;fine('M'+(109-wide)+' '+y+'Q109 '+(y+5)+' '+(109+wide)+' '+y)}
        fine('M17 222V194H38V222M172 222V176H193V222M199 222V206H212V222');break;
      }
      case 'pavilion': { // Frontal Korean roof and its repeating timber brackets.
        P('M10 111Q48 99 59 66Q106 83 155 66Q165 99 206 111Q160 130 108 119Q56 130 10 111Z','M15 107Q53 94 61 58Q108 77 153 58Q161 94 201 107','M32 132H184','M40 141H176','M28 200H188V209H28Z');
        times(9,i=>{let x=49+i*15;fine('M'+x+' 125v8l5 8h-10Z')});
        for(const x of [45,94,139,171]){rect(x,142,5,57);fine('M'+(x-5)+' 142H'+(x+10))}
        for(const x of [58,105,150]){rect(x,155,22,39);fine('M'+(x+11)+' 155V194','M'+x+' 169H'+(x+22));}
        times(9,i=>fine('M'+(63+i*10)+' '+(72+Math.sin(i/8*Math.PI)*7)+'L'+(37+i*18)+' 112'));break;
      }
      case 'azie': { // A grand piano below rising atrium balcony and musical staff.
        path('M29 104Q56 79 96 91Q159 111 182 83Q209 116 172 145L111 162H48L29 146Z',2.3,1,dark);
        P('M48 162V206M111 162V206M164 149V194','M39 145H112V160H39Z','M29 102L162 60L182 83');times(13,i=>fine('M'+(43+i*5)+' 146V159'));
        for(let i=0;i<5;i++)fine('M11 '+(26+i*10)+'Q75 '+(3+i*10)+' 126 '+(32+i*10)+'T205 '+(16+i*10));
        for(const [x,y] of [[66,34],[120,49],[166,27]]){ellipse(x,y,6,4,.95,foil);P('M'+(x+6)+' '+y+'v-25l16 7')}
        break;
      }
      case 'fan': { // An asymmetrically opened folding fan, with botanical inlay.
        group('translate(86 193) rotate(-22)',()=>{
          path('M0 0L-113 -78A137 137 0 0 1 113 -78Z',2.4,1,dark);
          for(let i=0;i<15;i++){let a=-145+i*110/14;ray(0,0,9,136,a,1.5,.94)}
          for(const r of [116,124,130])path('M'+at(0,0,r,-145)+'A'+r+' '+r+' 0 0 1 '+at(0,0,r,-35),r===124?2:1);
          path('M-83 -83Q-32 -129 0 -91Q36 -121 83 -83',1.7); for(let i=0;i<8;i++){let a=-140+i*14;group('rotate('+a+') translate(100 0)',()=>{path('M-7 0Q0 -14 7 0Q0 14 -7 0Z',1.1,.94);circle(0,0,1.8)})}
          for(const [x,y,a] of [[-43,-105,-50],[0,-112,0],[43,-105,50]])leaf(x,y,a,.35);
          circle(0,0,5);P('M0 4Q6 24 18 30');
        });break;
      }
      case 'victorian-lift': { // A Victorian lift cage, an interpretation of Langham's early innovations.
        P('M36 213H181V221H36Z','M42 212V63Q42 31 108 19Q174 31 174 63V212Z','M51 211V65Q51 43 108 30Q165 43 165 65V211Z','M69 211V76H149V211Z','M108 76V211','M69 190H149','M69 99H149');
        for(const x of [79,91,103,113,125,137]){fine('M'+x+' 100V189');path('M'+x+' 100q-10 10 0 22q10 10 0 22q-10 10 0 22q10 10 0 22',1.1);}
        path('M108 52l-10 13h20Z',1.7,.98,foil);fine('M77 68H139','M58 85V198','M158 85V198');
        for(const x of [48,168])for(const y of [75,105,135,165,195])circle(x,y,2);
        rect(87,197,15,8,1);rect(115,197,15,8,1);break;
      }
      case 'spiral-stair': { // Jacobsen's sculptural lobby stair, as a rising helix.
        P('M104 12V218M113 12V218','M91 218H126');
        const t=Array.from({length:29},(_,i)=>{
          const a=i/28*2.5*Math.PI,y=210-i*6.7;return [a,y];
        });
        for(const [a,y] of t){const x=108+75*Math.cos(a),z=y+16*Math.sin(a);const ix=108+9*Math.cos(a),iz=y+3*Math.sin(a);path('M'+ix+' '+iz+'L'+x+' '+z,2.1,.98);fine('M'+x+' '+z+'v-36')}
        for(const height of [0,36])path(t.map(([a,y],i)=>(i?'L':'M')+(108+75*Math.cos(a)).toFixed(2)+' '+(y+16*Math.sin(a)-height).toFixed(2)).join(''),2.5,.98);
        ellipse(108,224,83,5,.65);break;
      }
      case 'sail': { // Sweeping dhow-like sail, spar and the water beneath it.
        P('M88 19L88 193','M91 25C161 48 195 98 192 178C152 159 120 180 91 187Z','M88 38C52 69 24 116 22 168Q53 156 88 184Z');
        for(let i=1;i<=6;i++){let t=i/7;path('M91 '+(25+t*162)+'Q'+(123+44*t)+' '+(24+t*189)+' '+(102+85*Math.sin(t*Math.PI/2))+' '+(53+t*125),1,.75);}
        P('M23 194Q113 204 205 184L179 209H53Z','M51 209H179');fine('M13 219q20 -5 40 0t40 0t40 0t40 0t40 0');break;
      }
      case 'harbour-dome': { // Two-storey palace facade and dramatic domed central tower.
        P('M61 105H155V205H61Z','M73 105C60 77 80 59 108 25C136 59 156 77 143 105Z','M108 25V9','M101 9H115','M55 104H161V113H55Z','M48 203H168V211H48Z');
        for(const dx of [-28,-17,-7,7,17,28])fine('M108 29Q'+(108+dx*1.8)+' 76 '+(108+dx)+' 102');
        for(const x of [22,81,119,175]){P('M'+x+' 143V127a10 10 0 0 1 20 0v16Z','M'+x+' 185V165a10 10 0 0 1 20 0v20Z');fine('M'+(x+10)+' 121V143','M'+(x+10)+' 160V185')}
        P('M12 202V113H61M155 113H205V202M12 153H205M12 195H205');bands(220,20,197,2);break;
      }
      case 'banyan': { // Wide asymmetrical banyan canopy and hanging aerial roots.
        path('M95 209Q89 180 105 148L90 115Q55 89 30 94C7 82 9 51 36 45C43 16 82 16 100 35C123 7 165 20 174 43C204 38 216 70 200 91Q179 113 149 107L123 151Q113 184 128 209Z',2.2,1,dark);
        P('M111 194Q94 163 113 141L78 87M111 140L148 84M103 136L104 65M124 125L175 86','M76 213H147');
        for(const [x,y,l] of [[29,93,63],[47,94,92],[65,103,44],[145,108,81],[166,103,59],[187,95,93]]){fine('M'+x+' '+y+'q-5 '+l*.4+' 2 '+l,'M'+(x+3)+' '+y+'q1 '+l*.6+' -2 '+(l-11))}
        for(const [x,y,a] of [[33,48,-65],[61,32,-23],[93,43,14],[130,31,17],[163,46,45],[180,66,75]])leaf(x,y,a,.35);
        bands(219,32,183,2);break;
      }
      case 'belem-stamp': { // Belém hotel arrival marking; original illustration, not an archival stamp.
        group('translate(108 114) rotate(-10)',()=>{
          path('M-83 -94H83L94 -83V83L83 94H-83L-94 83V-83Z',2.6,1,dark);
          rect(-82,-82,164,164,8);rect(-76,-76,152,152,5);
          const label=(txt,y,size,space=1)=>{const el=svgNode('text',{x:0,y,fill:foil,stroke:'none','text-anchor':'middle','font-family':'Georgia, serif','font-size':size,'letter-spacing':space},g);el.textContent=txt};
          label('BELÉM',-48,23,2);label('BRASIL',-30,11,3);
          path('M-59 9Q-10 -21 42 11T62 30',2.2).setAttribute('stroke-dasharray','4 5');
          star(41,8,13);circle(41,8,19);circle(-59,9,3);
          fine('M-56 42H56','M-56 46H56');label('1949',69,25,3);
        });break;
      }
      case 'globe': { // A network globe viewed as an atlas, its routes leap from node to node.
        group('translate(107 116) rotate(-20)',()=>{
          circle(0,0,90);ellipse(0,0,61,90);ellipse(0,0,28,90);fine('M-90 0H90');ellipse(0,-36,82,15,.72);ellipse(0,36,82,15,.72);
          const points=[[-55,-42],[28,-70],[66,-8],[-30,60],[38,53],[-68,25]];
          for(const [a,b] of [[0,1],[1,2],[2,4],[0,3],[3,4],[0,5],[5,2]]){let [x,y]=points[a],[u,v]=points[b];path('M'+x+' '+y+'Q'+((x+u)/2+25)+' '+((y+v)/2-33)+' '+u+' '+v,2.1)}
          points.forEach(([x,y])=>ellipse(x,y,4,4,.98,foil));
        });break;
      }
      case 'winter-garden': { // Decò winter-garden ceiling viewed as a half-dome in perspective.
        path('M12 145Q12 38 108 19Q204 38 204 145L184 203H32Z',2.4,1,dark);
        const cx=108,cy=112;
        for(let i=0;i<13;i++){let d=180+i*15;let x=cx+96*Math.cos(d*Math.PI/180),y=cy+94*Math.sin(d*Math.PI/180);P('M108 112L'+x+' '+y);fine('M'+x+' '+y+'L'+(cx+(x-cx)*.78)+' 203')}
        for(const r of [30,55,78,93])path('M'+(108-r)+' 112A'+r+' '+r+' 0 0 1 '+(108+r)+' 112',1.4);
        circle(108,112,13);circle(108,112,7);fine('M12 145H204','M25 177H191','M32 203H184');break;
      }
      case 'room-key': { // Three Roman palazzo keys: distinct bows, crossed instead of single key.
        const defs=g.ownerSVGElement.querySelector('defs'), goldId=defs.firstElementChild.id+'-brass';
        const grad=svgNode('linearGradient',{id:goldId,x1:'0%',y1:'0%',x2:'100%',y2:'100%'},defs);
        for(const [offset,c] of [[0,'#a87836'],[.34,'#fff0c0'],[.68,'#c08f47'],[1,foil]])svgNode('stop',{offset,'stop-color':c},grad);
        const brass='url(#'+goldId+')';
        g.setAttribute('stroke',brass);
        for(const [x,y,a,shape] of [[58,70,-27,0],[108,47,0,1],[159,70,27,2]])group('translate('+x+' '+y+') rotate('+a+')',()=>{
          if(shape===0){path('M0 -31C-20 -40 -35 -16 -18 -7C-33 10 -11 25 0 11C11 25 33 10 18 -7C35 -16 20 -40 0 -31Z',2.3,1,dark);circle(0,-10,9)}
          else if(shape===1){circle(0,-13,25);circle(0,-13,17);for(let i=0;i<8;i++)ray(0,-13,8,16,i*45);}
          else {path('M0 -39L27 -13L0 13L-27 -13Z',2.2,1,dark);path('M0 -28L16 -13L0 2L-16 -13Z');circle(0,-13,5)}
          path('M-5 13H5V112H23V125H15V137H5V144H-5Z',2.1,1,dark);P('M0 20V137','M-9 16H9','M-9 24H9');fine('M6 116H18V121H11V133');
        });break;
      }
      case 'twelve-windows': { // Twelve founders, twelve individually shaped hotel windows in a mosaic.
        P('M13 20H204V211H13Z','M19 26H198V205H19Z');
        const positions=[[28,36],[89,36],[149,36],[28,80],[89,80],[149,80],[28,124],[89,124],[149,124],[28,168],[89,168],[149,168]];
        positions.forEach(([x,y],i)=>{
          group('translate('+x+' '+y+')',()=>{
            const w=39,h=29;
            if(i%4===0)path('M0 29V13A19.5 13 0 0 1 39 13V29Z',1.9,.99,dark);
            else if(i%4===1)rect(0,0,w,h,1);
            else if(i%4===2)path('M0 29V12L19.5 0L39 12V29Z',1.9,.99,dark);
            else path('M0 29V14Q4 0 19.5 3Q35 0 39 14V29Z',1.9,.99,dark);
            if(i%3===0)fine('M19.5 7V29','M0 17H39');else if(i%3===1)fine('M13 2V29M26 2V29');else fine('M19.5 8V29','M0 22H39');
            path('M-3 32H42',1.6);
          })
        });break;
      }
      case 'wright-relief': { // Interpretive geometric terracotta relief inspired by the Wright Imperial.
        group('translate(108 115) rotate(45)',()=>{
          rect(-72,-72,144,144,0);rect(-67,-67,134,134,0);rect(-24,-24,48,48,0);
          for(let i=0;i<4;i++)group('rotate('+i*90+')',()=>{
            path('M-61 -61H-10V-49H-23V-36H-38V-22H-51V-10H-61Z',2.25,1,dark);
            path('M-52 -54H-22V-51H-34V-42H-46V-30H-52Z',1.25,.98,foil);
            for(let j=0;j<4;j++)fine('M'+(-58+j*4)+' -60v'+(35-j*7));
          });
          rect(-16,-16,32,32);rect(-8,-8,16,16);star(0,0,6);
        });break;
      }
      case 'swan': { // Swan in a diagonal moat scene, open wing and stone embankment.
        P('M9 63L80 34L80 48L9 78Z','M9 81L79 52');times(8,i=>fine('M'+(13+i*8)+' '+(62-i*3.2)+'v10'));
        path('M136 63Q151 41 171 54Q181 65 170 81C161 98 140 108 146 128Q169 120 198 112Q188 145 166 162Q143 182 107 172Q75 161 91 133C101 114 139 97 153 77Q162 64 149 68L136 73Z',2.45,1,dark);
        circle(163,61,2);P('M102 137Q122 137 138 130Q131 145 115 156','M112 151Q151 152 181 133','M121 160Q156 160 177 146');for(let i=0;i<5;i++)fine('M'+(15+i*9)+' '+(181+i*8)+'Q106 '+(166+i*10)+' '+(211-i*7)+' '+(179+i*8));break;
      }
      case 'map': { // Neighborhood map as an unfolded grid, with walking path and a compass rose.
        group('translate(108 111) rotate(-13)',()=>{
          P('M-85 -85L-28 -72L27 -85L85 -72V86L28 73L-28 86L-85 73Z','M-28 -72V86M27 -85V73');
          for(let i=0;i<5;i++)fine('M-81 '+(-62+i*28)+'L-28 '+(-49+i*28)+'L27 '+(-62+i*28)+'L80 '+(-49+i*28));
          for(const x of [-65,-48,-8,10,46,65])fine('M'+x+' -68V65');
          path('M-75 47L-51 18L-12 32L16 -6L46 3L65 -30',3,1);for(const [x,y] of [[-75,47],[-12,32],[46,3],[65,-30]])ellipse(x,y,4,4,1,foil);
        });
        circle(167,35,22);star(167,35,15);break;
      }
      case 'cecil-desk': { // A historic front-desk interpretation, recalling Oberoi's first employment.
        P('M16 118L101 82L201 113L119 149Z','M16 118V203L119 224L201 191V113','M119 149V224','M16 130L119 162L201 125','M26 145L107 169V210L26 189Z','M131 168L189 143V183L131 208Z');
        fine('M32 150L101 172V203L32 184Z','M137 171L183 152V179L137 200Z');
        path('M43 105L89 86L139 103L95 123Z',1.9,1,dark);P('M43 105V111L95 129L139 109V103','M65 96L116 113');
        times(4,i=>fine('M'+(54+i*7)+' '+(106-i*3)+'l20 7'));
        path('M151 54H155V101H151Z',1.8);ellipse(153,103,12,3);path('M134 52L144 30H162L172 52Z',2.1,1,dark);fine('M144 51L149 32M162 51L157 32');break;
      }
      case 'bridge': { // Brooklyn bridge in a symmetrical, receding view.
        P('M39 214L81 122H135L177 214','M21 214H195','M65 175L94 122M151 175L122 122','M52 144V35H68V26H85V35H131V26H148V35H165V144');
        P('M63 140V88Q63 64 91 51Q108 64 108 88V140','M108 140V88Q108 64 125 51Q153 64 153 88V140','M56 42H160','M56 51H160');
        for(let i=0;i<9;i++){let x=5+25*i,y=52+34*Math.abs((x-108)/108);fine('M'+x+' '+y+'L'+(x<108?39+(x/108)*42:135+((x-108)/108)*42)+' 211')}
        P('M4 97Q56 71 84 28M131 28Q162 71 212 97');times(7,i=>fine('M'+(46+i*7)+' '+(199-i*9)+'H'+(170-i*7)));break;
      }
      case 'guidebook': { // Closed boutique guide with ribbons and framed miniature hotel vignette.
        group('translate(108 112) rotate(-12)',()=>{
          path('M-61 -89H63V87H-61Q-74 87 -74 72V-74Q-74 -89 -61 -89Z',2.3,1,dark);
          P('M-58 -84V82','M-66 74Q-61 67 -49 67H63','M-63 79H59','M-63 83H59');rect(-48,-64,97,95,4);rect(-42,-58,85,83,3);
          P('M-30 9V-18L0 -40L31 -18V9Z','M-38 -18L0 -47L39 -18','M-20 -14V1H-11V-14Z','M11 -14V1H20V-14Z','M-5 9V-9H5V9Z','M-31 41H32','M-21 47H22');
          path('M19 87V111L28 103L36 111V87Z',1.8,1,dark);
        });break;
      }
      case 'route': { // Eight stops along a winding route toward southern France.
        P('M4 92L41 50L59 72L97 35L131 80L149 58L211 103','M61 70L97 35L103 63L113 65');
        const points=[[27,206],[108,201],[108,173],[132,152],[166,130],[115,106],[96,79],[151,31]];
        const d='M27 206Q70 225 108 201Q131 188 108 173Q108 156 132 152Q177 149 166 130Q161 113 115 106Q91 101 96 79Q113 53 151 31';
        path(d,9,.97).setAttribute('stroke',dark);path(d,2.3,1);
        for(const [x,y] of points){ellipse(x,y,5.8,5.8,1,dark);ellipse(x,y,2.2,2.2,1,foil)}
        for(const [x,y,s] of [[20,158,.7],[175,191,1],[191,198,.65]])group('translate('+x+' '+y+') scale('+s+')',()=>{P('M0 14V-36Q-12 -22 -6 -7L0 0Q6 -7 6 -20L0 -36');});
        break;
      }
      case 'vine': { // Wine-cellar label: a grape cluster and two vine leaves around a medallion.
        path('M38 31Q105 -5 177 31L186 166Q168 203 108 221Q48 203 30 166Z',2.1);
        fine('M44 38Q105 8 171 38L179 162Q160 194 108 214Q55 194 37 162Z');
        P('M108 63Q96 35 133 34Q157 40 145 56Q137 62 134 53','M106 67Q87 46 71 55');
        leaf(90,71,-40,.75);leaf(122,74,65,.72);
        for(const [x,y] of [[78,97],[108,97],[138,97],[62,121],[92,121],[123,121],[151,121],[78,146],[108,146],[138,146],[93,169],[123,169],[108,190]]){ellipse(x,y,14,14,1,dark);path('M'+(x-8)+' '+(y-4)+'q2 -6 7 -7',1.2);}
        break;
      }
      case 'fountain': { // Fountain choreography: five jets and planar reflections.
        P('M9 183Q107 170 207 183L189 198Q107 211 27 198Z');ellipse(108,183,99,13);
        for(let i=0;i<5;i++){let x=52+i*28,top=20+Math.abs(i-2)*27;path('M'+x+' 180Q'+(x-22)+' '+(top+21)+' '+x+' '+top+'Q'+(x+22)+' '+(top+21)+' '+x+' 180',2.0);
          for(const s of [-1,1])fine('M'+x+' 177Q'+(x+s*31)+' '+(top+65)+' '+(x+s*38)+' 171');star(x,top-7,3);
        }
        for(let i=0;i<4;i++)fine('M'+(33+i*13)+' '+(211+i*4)+'H'+(187-i*13));break;
      }
      case 'tableware': { // Art-deco dinner setting, oblique folded napkin and cutlery.
        group('translate(108 114) rotate(-17)',()=>{
          circle(0,0,75);circle(0,0,68);circle(0,0,53);for(let i=0;i<36;i++)ray(0,0,59,65,i*10,1);
          path('M-22 -45L39 -12L18 47L-42 14Z',2,1,dark);P('M-22 -45L-9 10L39 -12','M-9 10L18 47','M-42 14L-9 10');fine('M-33 13L-9 18L9 40');
          P('M-93 -49V-12Q-93 -4 -88 0V59Q-83 63 -80 59V0Q-75 -4 -75 -12V-49','M-87 -49V-12M-81 -49V-12','M83 -51Q72 -27 78 6H85V59Q89 63 93 59V-51Z');
        });break;
      }
      case 'postcard': { // Stacked postcard, inset Taiwan travel scene and postal marks.
        group('translate(104 116) rotate(11)',()=>{
          rect(-94,-63,184,135,4);group('rotate(-19)',()=>{path('M-94 -63H94V63H-94Z',2.1,1,dark);P('M-5 -51V50','M-81 -49H-18V23H-81Z','M-81 15L-62 -8L-49 4L-35 -17L-18 4');circle(-66,-31,8);
            rect(57,-50,25,29,1);fine('M60 -45H79V-25H60Z');circle(54,-22,21);circle(54,-22,17);
            times(4,i=>fine('M55 '+(-19+i*5)+'q18 -5 36 0'));times(4,i=>fine('M8 '+(5+i*11)+'H77'));});
        });break;
      }
      case 'side-mountain-lake': { // Kaya Side: mountain, pine forest and lake sea reflections.
        path('M12 125L67 43L92 84L130 18L207 126Z',2.3,1,dark);
        P('M51 67L67 43L82 68L67 62L61 73Z','M107 57L130 18L159 60L130 49L121 65Z');
        path('M16 125H207L195 138H27Z',1.7);
        // The quiet lake has mirrored triangular ridges rather than mist bands.
        fine('M41 153L66 177L91 153','M103 149L130 196L166 149','M29 164H55M153 166H191','M58 185H93M137 188H179','M73 207H150');
        for(const [x,y,h] of [[29,144,48],[56,147,36],[178,143,49],[196,147,32]]){
          path('M'+x+' '+(y-h)+'L'+(x-12)+' '+(y-19)+'H'+(x-7)+'L'+(x-16)+' '+(y-3)+'H'+(x+16)+'L'+(x+7)+' '+(y-19)+'H'+(x+12)+'Z',1.5,1,dark);
          fine('M'+x+' '+(y-3)+'v8');
        }
        fine('M14 221Q63 214 110 221T207 221');star(191,33,5);break;
      }
      case 'french-quarter-ironwork': { // Royal Sonesta New Orleans: wrought-iron balcony and gas street lantern.
        path('M8 38H205V48H8Z M8 94H205V105H8Z',2.1,1,dark);
        for(let i=0;i<6;i++){
          const x=24+i*30;P('M'+x+' 48V94','M'+(x+15)+' 48V94');
          path('M'+x+' 57Q'+(x+20)+' 62 '+(x+7)+' 74Q'+(x-2)+' 88 '+(x+15)+' 85M'+(x+15)+' 57Q'+(x-6)+' 62 '+(x+8)+' 74Q'+(x+16)+' 88 '+x+' 85',1.4);
        }
        // Decorative brackets below balcony, not a window grid.
        for(const x of [18,74,130,186])path('M'+x+' 105Q'+x+' 134 '+(x+15)+' 134Q'+(x+24)+' 134 '+(x+24)+' 122',1.6);
        path('M151 224V164',2,.96);
        path('M151 164L134 131H167L151 164Z M134 131L129 106H173L167 131Z M129 106L151 91L173 106Z',2.1,1,dark);
        P('M151 106V131','M140 108V130','M162 108V130','M141 164H161','M130 224H172');
        star(151,118,5);fine('M18 220H104');break;
      }
      case 'hua-hin-colonnade': { // Centara Hua Hin: the original railway hotel's receding verandah and garden topiary.
        path('M10 44L120 69L207 44V62L120 85L10 62Z',2.1,1,dark);
        for(const [x,top,bottom,w] of [[18,62,204,20],[57,71,182,16],[89,78,160,12],[125,86,145,8],[169,70,183,15],[196,62,204,14]]){
          rect(x,top,w,bottom-top,1);fine('M'+(x+4)+' '+(top+8)+'V'+(bottom-8),'M'+(x-3)+' '+(bottom-4)+'H'+(x+w+3));
        }
        P('M10 204L120 145L210 204','M10 218L120 154L210 218');
        for(let i=0;i<4;i++)fine('M'+(40-i*9)+' '+(185+i*9)+'H'+(189+i*5));
        // Clipped garden topiary silhouettes beside the perspective path.
        circle(39,176,17);ellipse(39,155,10,13,1,dark);P('M39 193V208','M28 208H50L46 220H32Z');
        circle(181,174,15);ellipse(181,157,9,10,1,dark);P('M181 189V207','M171 207H191L187 219H175Z');break;
      }
      case 'singapore-shophouse': { // MyMillennium: historic Singapore shophouses against a modern skyline.
        fine('M107 76V34H126V76M132 73V14H154V73M160 78V40H183V90M188 99V54H207V112');
        for(let i=0;i<4;i++)fine('M137 '+(22+i*11)+'h12','M165 '+(46+i*11)+'h12');
        // Two adjacent shophouses with traditional five-foot-way arches and symmetric shutters.
        path('M13 203V78L22 63H104L114 78V203Z M110 203V94L120 79H198L208 94V203Z',2.1,1,dark);
        P('M13 78H114','M110 94H208','M13 133H114','M110 145H208');
        for(const [x,y] of [[39,100],[80,100],[134,114],[178,114]]){
          rect(x-11,y-13,22,27,2);fine('M'+x+' '+(y-13)+'v27','M'+(x-11)+' '+(y-2)+'h22','M'+(x-8)+' '+(y+6)+'h16');
        }
        for(const [x,y] of [[43,169],[82,169],[137,178],[178,178]]){
          path('M'+(x-15)+' 203V'+y+'Q'+x+' '+(y-24)+' '+(x+15)+' '+y+'V203',1.9);
        }
        P('M8 203H212','M16 215H205');fine('M26 224H190');break;
      }
      case 'tbilisi-guest-ledger': { // Wyndham Registry Collection: an open guest ledger, rooftops etched on the pages.
        path('M12 54Q63 39 108 67Q153 39 204 54V195Q157 186 108 218Q59 186 12 195Z',2.3,1,dark);
        P('M108 67V218','M18 61Q64 49 101 72V207Q57 183 18 190Z','M115 72Q153 49 198 61V190Q159 183 115 207Z');
        // Georgian city rooftops on the left page, ruled entries and a ribbon on the right.
        path('M28 142V114L45 94L61 114V142M62 142V106L78 83L94 106V142',1.8);
        fine('M34 121H54M34 130H54M68 113H88M68 124H88','M27 154Q63 148 93 157','M28 165Q62 160 92 169');
        for(let i=0;i<6;i++)fine('M125 '+(87+i*15)+'Q156 '+(74+i*15)+' 188 '+(85+i*15));
        path('M161 60V119L168 112L176 119V57Z',1.5,1,dark);break;
      }
      case 'quality-courts-road': { // Choice's Quality Courts origins: seven lanes meeting at a roadside inn sign.
        path('M19 224L93 126H121L201 224M47 224L100 126M76 224L105 126M105 224L110 126M134 224L115 126M163 224L120 126',1.7);
        // An original route shield on twin posts with a modest motel roof behind it.
        path('M66 48L79 35H136L149 48V91Q107 117 66 91Z',2.3,1,dark);
        path('M74 51L83 43H132L141 51V87Q107 108 74 87Z',1.2);
        P('M94 103V126M121 103V126','M19 108L43 91L61 108V127H19Z','M154 108L176 91L199 108V127H154Z');
        star(107,68,14);for(let i=0;i<7;i++)ray(107,68,26,33,210+i*30,1.3);
        fine('M13 134H54M162 134H205');break;
      }
      case 'global-window-arcade': { // WorldHotels: individual hotel windows share a global horizon.
        // Three differently shaped windows in one arcade; globe behind, not a generic isolated atlas.
        ellipse(110,89,73,73,.8);ellipse(110,89,35,73,.72);ellipse(110,89,73,25,.72);fine('M37 89H183','M110 16V162','M61 41Q110 61 160 41','M61 137Q110 117 160 137');
        path('M12 218V128Q43 94 74 128V218Z',2.1,1,dark);
        path('M78 218V108Q109 70 140 108V218Z',2.1,1,dark);
        path('M144 218V126L175 104L206 126V218Z',2.1,1,dark);
        for(const [x,y] of [[43,128],[109,109],[175,128]]){
          P('M'+x+' '+(y+8)+'V207','M'+(x-23)+' '+(y+36)+'H'+(x+23));
          rect(x-22,y+8,44,78,2);
        }
        P('M9 218H210','M19 227H200');break;
      }
      case 'cozzi-blu-porthole': { // COZZI Blu: circular submarine porthole looking out onto a school of sea fish.
        circle(109,113,101);circle(109,113,92);circle(109,113,82);
        for(let i=0;i<12;i++){const a=i*Math.PI/6;circle(109+Math.cos(a)*87,113+Math.sin(a)*87,3)}
        const seaFish=(x,y,a,s)=>group('translate('+x+' '+y+') rotate('+a+') scale('+s+')',()=>{
          path('M-26 0Q-9 -20 14 0Q-9 20 -26 0L-42 -15L-39 0L-42 15Z',1.8,1,dark);
          path('M-12 -12L-4 -22L6 -11M-11 12L-2 21L7 10',1.35);
          fine('M-19 -9Q-10 0 -19 9','M-8 -10Q0 0 -8 10');circle(7,-2,1.7);
        });
        seaFish(108,83,0,1.1);seaFish(150,125,-12,.73);seaFish(85,140,18,.72);
        for(const [x,y,r] of [[62,67,5],[54,56,3],[157,74,4],[165,61,2.7],[136,43,4],[69,112,2.5]])circle(x,y,r);
        // Sea grasses and tidal marks within the glass, distinct from New Otani's garden koi.
        P('M56 172Q47 152 54 142M56 172Q63 152 62 145M63 177Q78 151 74 139M150 178Q135 158 140 145M150 178Q165 158 162 146');
        fine('M42 187Q76 180 110 187T176 187');break;
      }
      case 'mallorca-window': { // Meliá's Palma origin: a sunlit seascape seen through a Mallorca arched window.
        path('M22 212V102A88 88 0 0 1 198 102V212Z',2.5,1,dark);
        path('M33 203V102A77 77 0 0 1 187 102V203Z',1.6);
        // Sunset and little whitewashed roofline, not a duplicate of the garden door.
        circle(135,82,29);fine('M109 82H161','M119 71H151','M116 94H154');
        path('M33 131Q72 110 106 132Q148 152 187 129',2.1);
        path('M33 148Q72 140 110 148T187 148',1.6);fine('M33 165Q72 157 110 165T187 165','M48 181Q80 174 112 181T176 181');
        path('M48 133V112L62 98L76 112V132M75 132V118L88 107L101 118V133',1.7,1,dark);
        P('M17 212H203','M27 220H193');break;
      }
      case 'pattaya-bay': { // ONYX: a curved aerial Pattaya shoreline and a single windblown coastal palm.
        path('M18 24Q86 55 57 111Q38 145 71 179Q107 216 208 203',2.6);
        path('M24 35Q76 65 48 114Q31 151 63 187Q102 226 208 214',1.5);
        fine('M38 24Q95 63 70 111Q51 146 84 172Q124 204 202 192','M56 28Q110 70 83 118Q68 148 101 174Q143 199 192 181');
        // View from above the coast, unlike the framed beach scene or isolated two-palm island.
        path('M126 170Q147 129 150 85Q151 56 136 35',3.4);
        group('translate(136 35) rotate(-14)',()=>{
          path('M0 0Q-29 -21 -55 0Q-27 -8 -4 6M0 0Q-16 -31 -36 -38Q-28 -15 -4 4M0 0Q4 -42 24 -39Q13 -18 2 4M0 0Q27 -24 56 -14Q31 -7 3 4M0 0Q36 0 51 21Q22 5 2 7',1.85);
          circle(-3,6,3);circle(4,7,3);
        });
        fine('M110 121q16 -6 31 0M104 136q13 -5 25 0M160 169q17 -5 36 0');star(191,31,5);break;
      }
      case 'one-stay-one-meal': { // Omni: the charity's one stay / one meal, wheat on an engraved place setting.
        ellipse(108,122,78,91,.98,dark);ellipse(108,122,68,80,.95);
        // Wheat branches in the center represent community food rather than a luxury dessert.
        P('M86 173Q100 127 88 70','M116 175Q114 129 136 68');
        const grain=(x,y,a)=>group('translate('+x+' '+y+') rotate('+a+')',()=>{path('M0 0Q-8 -10 0 -20Q8 -10 0 0Z',1.5,.95,foil)});
        for(let i=0;i<5;i++){grain(92+i*.5,88+i*15,-40);grain(91+i*.5,92+i*15,40);grain(132-i*4,86+i*14,-40);grain(131-i*4,92+i*14,40)}
        grain(88,72,0);grain(136,70,0);
        path('M12 61V104Q12 116 20 119V182Q23 188 27 182V119Q34 116 34 104V61M20 61V100M27 61V100',2);
        path('M187 63Q200 63 200 85Q200 104 191 111V182Q187 188 183 182V111Q174 104 174 85Q174 63 187 63Z',2);
        fine('M75 222H141');break;
      }
      case 'gardenia-lotus-pavilion': { // ITC Gardenia: a modern green-roof pavilion with a central lotus.
        path('M9 114L58 59L107 86L159 59L209 114L107 147Z',2.5,1,dark);
        path('M9 114L28 126L107 156L190 126L209 114',2.2);
        P('M28 126V195L107 223L190 195V126','M107 156V223','M21 196L107 233L198 196');
        for(const [x,y] of [[44,134],[66,143],[88,151],[127,151],[149,143],[171,134]]){path('M'+x+' '+y+'v61',1.8);fine('M'+(x+4)+' '+(y+4)+'v55')}
        // Sloped roof is patterned with a grass hatch and a lotus-shaped central detail.
        for(let i=0;i<7;i++){const x=32+i*8,y=98-i*5;fine('M'+x+' '+y+'l22 15','M'+(210-x)+' '+y+'l-22 15')}
        path('M108 130Q92 117 94 104Q104 113 108 125Q110 107 122 104Q125 117 108 130M108 130Q84 133 76 121Q97 119 108 130M108 130Q130 133 141 121Q120 119 108 130',1.9,.95,foil);
        break;
      }
      case 'onsen-gallery': { // MU Jiaoxi: a framed work of art, with a thermal-spring ripple.
        rect(19,14,178,165,4);rect(26,21,164,151,3);rect(35,30,146,133,1);
        for(const [x,y] of [[19,14],[197,14],[19,179],[197,179]])group('translate('+x+' '+y+')',()=>{circle(0,0,4);circle(0,0,2)});
        path('M42 136Q65 121 89 136T135 136T173 136',2.2);
        path('M48 148Q79 137 104 148T166 148',1.5);fine('M58 157Q107 149 158 157');
        // Three independent rising plumes, like hand-cut metal art.
        path('M78 121Q44 93 81 74Q110 53 83 39 M116 126Q145 96 111 77Q87 57 114 42 M145 124Q171 102 146 85Q131 66 151 52',2.4);
        ellipse(108,194,84,14,.96);ellipse(108,195,61,8,.72);
        fine('M28 214Q66 208 98 214T184 214','M52 226Q108 219 163 226');break;
      }
      case 'dusit-spire': { // Dusit Thani Bangkok: the iconic tall gold spire and vertical tower profile.
        path('M108 7L109 41M105 21H111M103 35H113M98 45H118L111 63H105Z',2.1,1,dark);
        path('M98 45L95 72L83 82H133L121 72L118 45',2.2,1,dark);
        path('M75 82H141V110H153V218H63V110H75Z',2.35,1,dark);
        path('M14 168H63V218H14Z M153 145H203V218H153Z',1.8,1,dark);
        for(let j=0;j<8;j++){
          const y=113+j*13;fine('M69 '+y+'H147');for(const x of [78,93,108,123,138])fine('M'+x+' '+y+'v9');
        }
        for(let j=0;j<4;j++){fine('M22 '+(175+j*10)+'H55','M161 '+(152+j*12)+'H197')}
        P('M16 224H202','M30 229H187');star(171,41,6);break;
      }
      case 'raffles-brass-window': { // Ascott Raffles Place: preserved brass window geometry, distinctly linear.
        path('M27 16H189V217H27Z',2.7,1,dark);rect(35,24,146,185,2);rect(43,32,130,169,2);
        P('M108 32V201','M43 88H173','M43 145H173','M76 32V201','M141 32V201');
        // Original stepped brass corners and etched diagonal transoms recall 1950s residential glazing.
        for(const x of [59,92,124,157]){
          path('M'+(x-10)+' 62L'+x+' 49L'+(x+10)+' 62L'+x+' 75Z',1.6);
          fine('M'+x+' 95V137','M'+x+' 152V188');
        }
        P('M43 40L56 40L56 49','M173 40H160V49','M43 193H56V184','M173 193H160V184');
        circle(101,118,2.8);circle(115,118,2.8);fine('M19 226H197');break;
      }
      case 'rail-journey-ticket': { // JR hotel members: rail ticket, perforations and railway junction.
        group('translate(110 112) rotate(-12)',()=>{
          // Not a real ticket, only an original voucher silhouette with repeated notches.
          path('M-92 -75H92V-19Q70 -18 70 0Q70 18 92 19V75H-92V19Q-70 18 -70 0Q-70 -18 -92 -19Z',2.5,1,dark);
          for(let x=-80;x<=80;x+=10){circle(x,-67,1.9);circle(x,67,1.9)}
          P('M-49 -44H49','M-49 44H49');fine('M-53 -53H53','M-53 53H53');
          path('M-31 42V0Q-31 -17 -43 -38M-13 42V0Q-13 -11 -27 -38M-31 10Q-27 -8 13 -38M-13 20Q-5 8 34 -38',2.2);
          for(let y=-26;y<=38;y+=10)fine('M-35 '+y+'h26');
          circle(42,17,17);circle(42,17,11);fine('M42 11V23M36 17H48');
          path('M-57 -15L-43 -10M-57 15L-43 10',1.1);
        });break;
      }
      case 'edo-koi-pond': { // New Otani garden: koi in ripples beside a carved stone lantern.
        const fish=(x,y,a,s=1)=>group('translate('+x+' '+y+') rotate('+a+') scale('+s+')',()=>{
          path('M0 -40C22 -28 22 4 4 33L19 51L0 42L-19 51L-4 33C-22 4 -22 -28 0 -40Z',1.85,1,dark);
          path('M-14 -9L-28 6L-13 16M14 -9L28 6L13 16',1.35);fine('M0 -29Q-7 -12 0 2T0 27','M-13 -17Q0 -5 13 -17','M-11 12Q0 24 11 12');
          circle(-6,-22,1.9);circle(6,-22,1.9);
        });
        fish(69,124,-31,1.03);fish(147,160,139,.88);
        ellipse(58,91,35,11,.7);ellipse(153,201,41,11,.72);fine('M11 174Q31 167 49 174M112 220Q157 211 202 220');
        // Lantern roof, stone chamber and stepped foot.
        P('M151 48L176 29L201 48H151Z','M158 49V73H194V49','M165 55H187V67H165Z','M169 73V94H183V73','M161 94H191L198 102H154Z');
        fine('M176 32V43M159 46H193');break;
      }
      case 'chinzanso-pagoda': { // Fujita: three-story Entsukaku with camellia sprigs.
        path('M104 13V29M97 29H111M104 27V41',1.9);
        for(const [y,w,h] of [[48,48,37],[101,67,44],[165,86,48]]){
          const l=104-w,r=104+w;
          path('M'+l+' '+y+'Q'+(104-w*.48)+' '+(y+2)+' 104 '+(y-26)+'Q'+(104+w*.48)+' '+(y+2)+' '+r+' '+y+'L'+(r-10)+' '+(y+9)+'H'+(l+10)+'Z',2,1,dark);
          P('M'+(l+17)+' '+(y+10)+'V'+(y+h)+'H'+(r-17)+'V'+(y+10),'M'+(l+23)+' '+(y+h-5)+'H'+(r-23));
          for(let j=-2;j<=2;j++)fine('M'+(104+j*(w-20)/3)+' '+(y+12)+'v'+(h-17));
        }
        P('M26 217H182L194 227H14Z');
        const blossom=(x,y,r)=>{for(let j=0;j<5;j++){const a=j*72*Math.PI/180;ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.57,r*.57,.88,dark)}circle(x,y,r*.3)};
        blossom(29,86,13);blossom(181,130,10);leaf(32,113,70,.5);leaf(179,155,-45,.5);break;
      }
      case 'shambhala-ginger': { // COMO: a ginger rhizome and tea leaves, tranquil water rings.
        path('M31 147Q14 130 27 113Q39 101 60 111L72 87Q65 70 83 62Q97 56 111 74L123 66Q119 47 137 42Q160 37 168 53L161 74Q185 64 194 82Q205 103 185 114L165 117L170 141Q189 145 185 164Q182 181 161 178L142 164L132 178Q116 194 100 183L84 167L67 169Q45 181 31 164Z',2.3,1,dark);
        fine('M60 113Q74 124 73 147M83 72Q96 84 84 102M111 74Q128 84 127 105M162 76Q148 92 151 109M166 118Q148 122 142 140M100 181Q112 156 96 145M63 169Q60 153 48 145');
        P('M90 66Q74 38 55 22M134 43Q148 20 178 13');leaf(68,38,-50,.76);leaf(149,25,55,.75);leaf(112,68,-24,.56);
        ellipse(111,192,79,17,.82);ellipse(112,204,95,20,.7);fine('M16 220Q63 212 108 220T205 220');break;
      }
      case 'sani-marina': { // Five resorts around the contour of Sani Marina: harbor plan and boats.
        path('M14 70Q106 5 207 66L207 170Q107 233 14 170Z',2,1,dark);
        path('M27 79Q107 24 194 76L194 159Q109 213 27 159Z',1.8);
        // Five pier markers along a horseshoe harbor, with miniature berthed yachts.
        for(const [x,y,a] of [[49,79,-35],[79,62,-16],[112,56,0],[144,63,16],[174,82,35]]){
          group('translate('+x+' '+y+') rotate('+a+')',()=>{
            rect(-4,-10,8,37,1);path('M-15 13L-8 5L-2 13L-3 23H-14Z M3 7L10 0L17 7V20H3Z',1.2);
          });
        }
        path('M41 148Q106 168 185 147',1.4,.96); // waterline, separate from coastline
        path('M78 137L116 137L107 149H88Z M97 135V99L119 132H97Z M94 132V108L76 132Z',1.8,1,dark);
        fine('M40 164Q66 158 91 164T142 164T190 164','M56 178Q112 171 169 178','M28 215Q107 229 193 215');break;
      }
      case 'villa-helena-garden': { // Aethos Lisbon: a garden door, arches and climbing vines.
        path('M31 215V56Q108 -13 187 56V215Z',2.5,1,dark);
        path('M42 214V60Q109 3 176 60V214Z',1.45);
        P('M108 19V214','M43 95H176','M43 130H176','M43 177H176','M61 95V214','M155 95V214','M30 215H188','M18 224H200');
        for(const [x,y] of [[57,67],[159,67]])path('M'+(x-10)+' '+(y+15)+'V'+y+'Q'+x+' '+(y-13)+' '+(x+10)+' '+y+'V'+(y+15)+'Z',1.4);
        path('M35 208Q9 182 24 139T18 81T43 37M185 208Q209 191 195 150T209 99T184 38',1.9);
        for(const [x,y,a] of [[24,176,-65],[27,141,56],[21,103,-42],[31,66,52],[196,180,62],[194,145,-51],[205,103,38],[191,64,-55]])leaf(x,y,a,.4);
        circle(99,151,2.5);circle(117,151,2.5);break;
      }
      case 'tamsui-lovers-tower': { // Fullon Tamsui Lover's Tower: the observation ring rises over the harbor.
        path('M104 12L104 31M97 34H111M92 39H116L110 175H98Z',2.1,1,dark);
        path('M104 39V172M98 66H110M98 95H110M98 124H110M98 153H110',1.05,.85);
        // Floating donut observation cabin and panoramic glazing, not a generic skyscraper.
        ellipse(104,63,66,16,1,dark);path('M38 63V88Q39 103 104 106Q170 103 170 88V63',2.1,1,dark);
        ellipse(104,88,66,16);ellipse(104,63,58,11);
        for(let j=0;j<11;j++){const x=43+j*12.2,y=72+Math.sin(j/10*Math.PI)*8;fine('M'+x+' '+y+'V'+(y+15))}
        P('M86 175H122L136 187H72Z','M91 187V196H117V187','M61 196H147');
        fine('M16 194Q39 188 62 194M149 194Q177 189 201 194','M14 205Q38 199 63 205T111 205T159 205T207 205','M27 217Q55 211 82 217T137 217T192 217');
        path('M14 176L29 157L48 176M151 178L166 164L181 178',1.2,.7);star(181,31,6);break;
      }
      case 'kenting-shore': { // Caesar Kenting: wind-bent frond silhouettes above a Pacific surf line.
        // The coast is a diagonal drawn in three tide lines, with rock contours.
        path('M8 174Q48 127 88 151Q117 164 142 205T211 218',2.3);
        path('M9 192Q53 147 90 169Q122 183 138 215L158 229',1.5,.95);
        fine('M10 209Q51 164 81 185T119 223','M10 223Q41 197 64 205','M153 188Q169 181 192 193L213 188');
        // Engraved curved palm leaf detail; the composition is a coastal view, not a second island card.
        path('M12 18Q60 17 98 61Q118 78 124 116',2.8);
        const fronds=['M37 27Q15 47 11 81Q38 58 48 35','M52 35Q28 66 28 99Q58 73 63 46','M69 48Q55 84 69 108Q88 76 83 60','M89 66Q105 87 112 115Q123 86 105 76','M25 24Q14 5 2 7M43 28Q62 0 91 0Q72 22 53 35','M63 40Q99 13 131 27Q101 50 77 51','M80 55Q125 46 153 71Q119 72 96 66'];
        fronds.forEach(d=>path(d,1.6,.94));fine('M25 26Q65 43 100 76','M152 125q20 -8 44 0M179 139q17 -5 28 0');
        break;
      }
      case 'sky-forest': { // Grand Hilai Taipei: layered city silhouette and elevated garden.
        P('M14 143V66H53V143','M61 143V39H89V143','M96 143V54H127V143','M134 143V19H174V143','M180 143V81H208V143');
        for(const [x,y,w,h] of [[17,73,31,65],[65,45,20,93],[100,60,23,78],[138,26,32,112],[183,88,22,50]]){
          for(let j=0;j<Math.floor(h/13);j++)fine('M'+x+' '+(y+j*13)+'h'+w);
          fine('M'+(x+w/2)+' '+y+'v'+h);
        }
        // Garden canopy interrupts the mechanical skyline; a terrace and pool converge in perspective.
        path('M10 143H208L196 157H20Z M20 157L7 210H214L196 157',2.2,1,dark);
        for(const [x,y,r] of [[35,150,21],[76,143,26],[123,152,18],[163,145,23],[194,156,15]]){
          path('M'+(x-r)+' '+y+'Q'+(x-r)+' '+(y-r)+' '+x+' '+(y-r)+'Q'+(x+r)+' '+(y-r)+' '+(x+r)+' '+y,1.8,.95,dark);
          fine('M'+x+' '+(y-r+7)+'v'+(r+12),'M'+x+' '+(y-3)+'l-10 -9M'+x+' '+(y-5)+'l10 -8');
        }
        path('M53 178H165L180 203H30Z',1.6);fine('M45 189H173','M39 196H176','M17 217H206');break;
      }
      case 'sicily-olive': { // Verdura: a slender diagonal olive branch, fruit and a quiet sea horizon.
        path('M35 204Q60 170 92 134Q123 97 170 37',2.7);
        const oliveLeaf=(x,y,rotation)=>group('translate('+x+' '+y+') rotate('+rotation+')',()=>{
          path('M0 0Q-9 -24 0 -61Q15 -28 0 0Z',1.6,1,dark);fine('M0 -4Q3 -24 0 -53');
        });
        for(const [x,y,a] of [[58,175,-58],[77,155,43],[93,136,-48],[113,112,48],[132,88,-51],[148,68,43],[167,44,19]])oliveLeaf(x,y,a);
        for(const [x,y] of [[72,163],[99,126],[126,95],[154,64]]){
          path('M'+x+' '+y+'q-11 9 -9 17',1.4);ellipse(x-9,y+21,6.5,10,.96,dark);fine('M'+(x-11)+' '+(y+17)+'q-2 4 0 7');
        }
        fine('M9 220Q56 214 100 220T207 220','M26 230H197');break;
      }
      case 'two-cocos-isl': { // LUX*: Île des Deux Cocos, drawn as a twin-palm lagoon island.
        // Tide rings contour the private island; twin horizontal palm crowns flank its center.
        path('M19 181Q41 157 75 157Q111 149 155 158Q184 163 204 181Q187 210 111 212Q39 207 19 181Z',2.1,1,dark);
        ellipse(112,187,104,36,.92);ellipse(112,187,93,25,.75);fine('M22 224Q70 216 111 224T202 224');
        path('M80 166Q73 133 61 83Q57 62 65 48M144 165Q146 128 158 100Q167 72 160 59',3.6);
        for(let y=72;y<163;y+=14)fine('M'+(61+(y-72)*.18)+' '+y+'l10 -2','M'+(160-(y-72)*.15)+' '+y+'l10 2');
        const palms=(x,y)=>group('translate('+x+' '+y+')',()=>{
          path('M0 0Q-34 -27 -62 -5Q-34 -8 -5 4M0 0Q-23 -43 -41 -40Q-27 -21 -3 2M0 0Q-1 -41 13 -46Q15 -18 3 3M0 0Q26 -33 54 -19Q24 -16 4 2M0 0Q39 -9 59 13Q32 1 5 6M0 0Q20 17 28 38Q14 23 1 5',1.8);
          circle(-3,7,3.5);circle(5,8,3.5);
        });palms(65,51);palms(160,59);
        fine('M48 180Q76 171 104 179M122 181Q153 172 177 180');star(111,16,5);break;
      }
      case 'aonagi-concrete-pool': { // Aonagi: concrete planes and an infinity-pool perspective.
        path('M25 26H196V154H25ZM25 89H196M95 26V154M146 26V89',2.1,1,dark);
        path('M25 154L5 221H219L196 154M95 154L63 221M146 154L163 221',2.1);
        fine('M22 183H204','M15 202H211','M25 166H196','M49 58H74M168 58H183','M49 120H74M168 120H183');break;
      }
      case 'ribbon': { // An oblique gift box and structured silk bow.
        path('M27 93L108 57L188 91L108 133Z',2.2,1,dark);
        path('M27 93V180L108 222L188 180V91',2.2,1,dark);P('M108 133V222','M26 113L108 155L189 113','M71 113V201M145 114V201','M68 75L149 107M67 114L147 76');
        path('M108 91C72 75 45 31 73 27C92 23 112 58 108 91C135 47 171 36 179 52C189 74 144 93 108 91Z',2.1,1,dark);
        P('M108 91Q73 80 73 44M108 91Q155 80 169 59','M108 91L81 127L78 112L63 119L94 91','M108 91L152 122L152 109L166 110L128 91');break;
      }
    }
  }
  function mix(a,b,f) {
    return [0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
  }
  // Editorial colors, not replicas of physical cards. Entry cards use the original program palette.
  const tierColors={
    steel:['778d98','354956'],
    champagne:['ad8245','60421e'],
    platinum:['b2b3c2','565d6b'],
    titanium:['4a6d92','183958'],
    titaniumTeal:['497e84','1c4750'],
    diamond:['2b71b9','123770'],
    obsidian:['323643','101721'],
    blackgold:['736044','1f1a18'],
    royal:['8f59b2','4a255f'],
    bronze:['a25e39','572e1c'],
    polaris:['805196','3c194f'],
    jade:['3d876c','164b39'],
    sapphire:['315ab0','192d78'],
    ruby:['cb4b3e','791e20'],
    rose:['c97f9a','6b2d52'],
    claret:['9c3557','4d1230'],
    copper:['ba5940','682e24'],
    teal:['318b94','15535b'],
    pearl:['b0b7b9','535e62'],
    sandstone:['9f8063','523d2d'],
    cerulean:['4080a9','1d4d69'],
    jadeite:['71a28a','315c49'],
  };
  const tierEditions={
    "onko-chishin":{"Explorer":"bronze","Storyteller":"steel","Ambassador":"champagne"},
    "check-hotels":{"銀卡":"steel","金卡":"champagne","白金卡":"platinum","鑽石卡":"diamond"},
    "maxx-royalty":{"Silver":"steel","Gold":"champagne","Platinum":"platinum","Black":"obsidian"},
    "ayana-rewards":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "santhiya-loyalty":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "constance-echo":{"Silver Sea":"steel","Golden Earth":"champagne","Platinum Breeze":"platinum","Diamond Sky":"obsidian"},
    "h-rewards":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "kaya-club":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "sonesta-travel-pass":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "centara-the1":{"Silver":"steel","Gold":"champagne","Platinum Elite":"platinum"},
    "my-millennium":{"Silver":"steel","Prestige":"royal"},
    "wyndham-rewards":{"Gold":"champagne","Platinum":"platinum","Diamond":"diamond"},
    "choice-privileges":{"Gold":"champagne","Platinum":"platinum","Diamond":"diamond","Titanium":"titanium"},
    "worldhotels-rewards":{"Gold（2026）":"champagne","Platinum（2026）":"platinum","Diamond（2026）":"diamond","Diamond Select（2026）":"royal","Gold":"champagne","Platinum":"platinum","Diamond":"diamond","Diamond Select":"royal","Bronze":"bronze","Silver":"steel"},
    "amazzing-club":{"Honor 榮耀會員":"teal","Gold 高登會員":"champagne","Master 至尊會員":"royal","Stars 星辰會員":"blackgold"},
    "melia-rewards":{"Silver":"steel","Gold":"champagne","Platinum":"platinum","Platinum for Life":"blackgold"},
    "onyx-rewards":{"Sapphire":"sapphire","Gold":"champagne","Platinum":"platinum"},
    "select-guest":{"Insider":"sapphire","Champion":"bronze","ICON":"obsidian"},
    "club-itc":{"Silver":"steel","Gold":"champagne","Platinum":"platinum","Platinum Select":"royal"},
    "humble-life":{"銀曜級":"steel","金曜級":"champagne","鈦曜級":"titanium","鑽石級":"obsidian"},
    "dusit-gold":{"Gold":"champagne","Platinum":"platinum"},
    "ascott-star":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "jr-hotel":{"Gold（金卡）":"champagne"},
    "fujita":{"Gold":"champagne","Platinum":"platinum","Diamond":"diamond"},
    "como-club":{"C2":"jade","C3":"cerulean","C4":"bronze","C5":"royal","C6":"obsidian"},
    "sani-rewards":{"Silver":"steel","Gold":"champagne","Black":"obsidian"},
    "aethos-members":{"Member":"jade"},
    "fullon":{"銀福級":"steel","金福級":"champagne"},
    "caesar-tw":{"金級":"champagne"},
    "bonvoy":{"Silver Elite":"steel","Gold Elite":"champagne","Platinum Elite":"platinum","Titanium Elite":"titanium","Ambassador Elite":"claret"},
    "honors":{"Silver":"steel","Gold":"champagne","Diamond":"royal","Diamond Reserve":"obsidian"},
    "hyatt":{"Discoverist":"cerulean","Explorist":"bronze","Globalist":"royal"},
    "ihg":{"Silver Elite":"steel","Gold Elite":"champagne","Platinum Elite":"platinum","Diamond Elite":"diamond"},
    "accor":{"Silver":"steel","Gold":"champagne","Platinum":"pearl","Diamond":"diamond","Limitless":"blackgold"},
    "shangri-la":{"Jade":"jadeite","Diamond":"diamond","Polaris":"polaris"},
    "one-harmony":{"Loyal":"champagne","Exclusive":"teal","Exclusive Plus":"obsidian"},
    "mgh":{"Gold":"champagne","Platinum":"platinum","Diamond":"diamond"},
    "seibu":{"Gold":"champagne","Platinum":"platinum","Diamond":"royal"},
    "tokyu":{"Gold":"champagne","Platinum":"platinum","Diamond":"diamond","Black":"obsidian"},
    "lotte":{"Silver":"steel","Gold":"champagne","Platinum":"platinum","Diamond":"diamond"},
    "shilla":{"Silver":"steel","Gold":"champagne","Diamond":"diamond"},
    "brilliant":{"Topaz":"champagne","Diamond":"pearl","Sapphire":"sapphire","Ruby":"ruby","紅寶石菁英":"rose","紅寶石尊尚":"obsidian"},
    "radisson":{"Premium":"bronze","VIP":"royal"},
    "jumeirah":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "taj":{"Copper":"copper","Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "with-banyan":{"Explorer":"sandstone","Voyager":"teal","Luminary":"obsidian"},
    "ambassador":{"Royal Ambassador":"royal"},
    "discovery":{"Gold":"champagne","Platinum":"platinum","Titanium":"titanium"},
    "leaders":{"Sterling":"steel"},
    "slh":{"Club 02":"champagne","Club 03":"obsidian"},
    "i-prefer":{"Gold":"champagne","Titanium":"titaniumTeal"},
    "oberoi":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "smith":{"SilverSmith":"steel","GoldSmith":"champagne"},
    "monte-carlo":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "emaar":{"Silver":"steel","Gold":"champagne","Platinum":"platinum"},
    "hotelday":{"VIP 會員":"champagne"},
    "tainan":{"老爺友人":"jade","老爺家人":"champagne"},
  };
  function cardColors(p,index=p.featured) {
    const level=p.tiers[index].name;
    const [, ,main,shadow]=editions[p.id]||[p.name,'','29584b','0e2827','',2];
    const rank=(index+1)/p.tiers.length;
    // Explicit names maintain intended colors when tier lists change.
    const assignment=index===0?'':tierEditions[p.id]?.[level];
    // A newly added tier remains visually distinguishable until a named color is assigned.
    const fallback=['bronze','teal','diamond','platinum','obsidian','rose','royal'][Math.max(0,index-1)%7];
    const tone=index===0?null:tierColors[assignment||fallback];
    const pigment=tone?mix(tone[0],main,.10):mix(main,'b5c4b9',.13*(1-rank));
    const base=tone?mix(tone[1],shadow,.08):mix(shadow,'52695f',.11*(1-rank));
    return {pigment,base,assignment};
  }
  // Use the fonts' native glyph metrics. Wrap whole words and East Asian
  // text at sensible boundaries before reducing point size; never apply SVG
  // textLength/lengthAdjust, horizontal transforms, or condensed glyphs.
  const measureCard=document.createElement('canvas').getContext('2d');
  function fitCardType(txt,options) {
    const family=hasEastAsian(txt)?cardSans:options.serif?'Georgia, Times New Roman, serif':'Arial, Helvetica Neue, sans-serif';
    const chars=[...txt],cuts=[];
    for(let i=1;i<chars.length;i++){
      const before=chars[i-1],after=chars[i];
      if(/\s/u.test(before)&&!/\s/u.test(after)||
        /[a-z]/.test(before)&&/[A-Z]/.test(after)||
        /^[（(／\/–—]$/u.test(after)&&!/^[（(]$/u.test(before)||
        (hasEastAsian(before)||hasEastAsian(after))&&!/^[，。、；：）】！？]$/u.test(after)&&!/^[（【]$/u.test(before))cuts.push(i);
    }
    const measure=(part,size)=>{
      const line=part.trim();
      if(measureCard){
        measureCard.font=options.weight+' '+size+'px '+family;
        // Leave a small margin for real outline overhang and SVG tracking.
        return measureCard.measureText(line).width+[...line].length*options.spacing+4;
      }
      return [...line].reduce((n,c)=>n+(hasEastAsian(c)||/[\u3000-\u303f\uff00-\uffef]/u.test(c)?size:/[MW]/.test(c)?size*.96:/[ilI .]/.test(c)?size*.38:size*.70)+options.spacing,4);
    };
    const split=(i)=>[chars.slice(0,i).join(''),chars.slice(i).join('')];
    const two=(size,positions)=>{
      const fit=positions.map(split).filter(lines=>lines.every(line=>line.trim()&&measure(line,size)<=options.max));
      fit.sort((a,b)=>Math.abs(measure(a[0],size)-measure(a[1],size))-Math.abs(measure(b[0],size)-measure(b[1],size)));
      return fit[0];
    };
    for(let size=options.size;size>=options.min;size--){
      if(measure(txt,size)<=options.max)return {...options,size,lines:[txt],family};
      const lines=two(size,cuts);
      if(lines)return {...options,size,lines,family};
    }
    // A very long tier can use three intact words at the readability floor,
    // with its redundant caption omitted. Prefer that to breaking an English
    // word in two just to fit the usual two-line card space.
    const three=(positions)=>{
      const fits=[];
      for(const a of positions)for(const b of positions){
        if(b<=a)continue;
        const lines=[chars.slice(0,a).join(''),chars.slice(a,b).join(''),chars.slice(b).join('')];
        if(lines.every(line=>line.trim()&&measure(line,options.min)<=options.max))fits.push(lines);
      }
      fits.sort((a,b)=>{
        const spread=lines=>Math.max(...lines.map(x=>measure(x,options.min)))-Math.min(...lines.map(x=>measure(x,options.min)));
        return spread(a)-spread(b);
      });
      return fits[0];
    };
    if(options.role==='tier'){
      const wholeWords=three(cuts);
      if(wholeWords)return {...options,size:options.min,lines:wholeWords,family};
    }
    // Single tokens with no useful break, e.g. a future programme name,
    // still keep native glyph proportions rather than condensed lettering.
    const every=chars.slice(1).map((_,i)=>i+1);
    const lines=two(options.min,every);
    if(lines)return {...options,size:options.min,lines,family};
    if(options.role==='tier'){
      const wrapped=three(every);
      if(wrapped)return {...options,size:options.min,lines:wrapped,family};
    }
    // Long future brand names are carried in full immediately below the artwork;
    // use the shortest natural-width size needed for this exceptional label.
    for(let size=options.min-1;size>10;size--){
      if(measure(txt,size)<=options.max)return {...options,size,lines:[txt],family};
      const lines=two(size,cuts);
      if(lines)return {...options,size,lines,family};
    }
    return {...options,size:12,lines:[txt],family};
  }
  function pass(p,index=p.featured) {
    const icon=box('span','pass pass-'+p.id);
    icon.setAttribute('aria-hidden','true');
    const level=p.tiers[index].name;
    const [mark,sub,,,kind,type]=editions[p.id]||[p.name,'','29584b','0e2827','',2];
    const {pigment,base,assignment}=cardColors(p,index);
    const foil='e8c98c';
    const id='edition-'+(++uid)+'-';
    const svg=svgNode('svg',{viewBox:'0 0 480 300','aria-hidden':'true',focusable:'false','data-palette':pigment+'-'+base,'data-tier-color':index===0?'brand':assignment||'fallback'},icon);
    const defs=svgNode('defs',{},svg);
    function linear(key,stops,coords={}){
      const node=svgNode('linearGradient',{id:id+key,...coords},defs);
      for(const [offset,color,opacity=1] of stops)svgNode('stop',{offset,'stop-color':'#'+color,'stop-opacity':opacity},node);
      return 'url(#'+id+key+')';
    }
    // First gradient remains the engraving foil; the SLH key adds its own brass variant.
    const metal=linear('edges',kind==='root-beer'?[[0,'9e733a'],[.18,'d5b176'],[.37,'fff0be'],[.49,'c49a50'],[.65,'f6d99d'],[.80,'ad8145'],[1,'ecca91']]:[[0,'c9a161'],[.18,'e6c488'],[.37,'fff0be'],[.49,'d1a960'],[.65,'f6d99d'],[.80,'c09150'],[1,'ecca91']],
      {gradientUnits:'userSpaceOnUse',x1:180,y1:20,x2:470,y2:290,spreadMethod:'reflect'});
    const bg=linear('ground',[[0,base],[.52,mix(base,pigment,.43)],[1,pigment]],{x1:'0%',y1:'100%',x2:'100%',y2:'0%'});
    const quiet=linear('quiet',kind==='root-beer'?[[0,base,.97],[.40,base,.96],[.55,base,.78],[.72,base,0],[1,base,0]]:[[0,base,.97],[.40,base,.90],[.49,base,.29],[.58,base,0],[1,base,0]],{x1:'0%',x2:'100%',y1:'0%',y2:'0%'});
    const sweep=linear('sweep',[[0,'ffffff',0],[.32,'ffffff',.025],[.58,'ffffff',.105],[.72,'ffffff',.015],[1,foil,0]],{x1:'0%',x2:'100%',y1:'100%',y2:'0%'});
    const halo=svgNode('radialGradient',{id:id+'halo',cx:'78%',cy:'43%',r:'61%'},defs);
    for(const [offset,opacity] of [[0,.16],[.52,.045],[1,0]])svgNode('stop',{offset,'stop-color':'#'+foil,'stop-opacity':opacity},halo);
    const grain=svgNode('pattern',{id:id+'grain',width:7,height:7,patternUnits:'userSpaceOnUse'},defs);
    svgNode('path',{d:'M-2 2L2 -2M0 7L7 0M5 9L9 5',fill:'none',stroke:'#f0eadc','stroke-width':.38,opacity:.12},grain);
    svgNode('path',{d:'M0 0L7 7',fill:'none',stroke:'#0a0d0a','stroke-width':.65,opacity:.12},grain);
    const panel=(fill,opacity=1)=>svgNode('rect',{width:480,height:300,fill,opacity},svg);
    panel(bg);panel('url(#'+id+'halo)');panel('url(#'+id+'grain)');
    const art=svgNode('g',{fill:'none',stroke:metal,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
    art.setAttribute('data-art',kind);
    engrave(art,kind,'#'+foil,'#'+base);
    panel(quiet);panel(sweep);
    // A fine, recessed perimeter and four engraved corner joints evoke a bookplate, not a payment card.
    svgNode('rect',{x:11,y:11,width:458,height:278,rx:10,fill:'none',stroke:'#140e08','stroke-opacity':.55,'stroke-width':1.8},svg);
    svgNode('rect',{x:13.2,y:13.2,width:453.6,height:273.6,rx:9,fill:'none',stroke:'#'+foil,'stroke-opacity':.43,'stroke-width':.85},svg);
    svgNode('path',{d:'M19 42V26Q19 19 26 19H42 M438 19H454Q461 19 461 26V42 M19 258V274Q19 281 26 281H42 M438 281H454Q461 281 461 274V258',
      fill:'none',stroke:metal,'stroke-width':1.2,'stroke-linecap':'round',opacity:.95},svg);
    function cardText(txt,style,baseline) {
      const {size,lines,family,spacing,weight,color,role}=style;
      const el=svgNode('text',{x:34,y:baseline,fill:color,'font-family':family,'font-size':size,'letter-spacing':spacing,
        'font-weight':weight,'data-card-label':role,'data-line-count':lines.length},svg);
      if(lines.length===1)el.textContent=txt;
      else {
        // Preserve the complete original string for textContent and assistive checks.
        lines.forEach((line,i)=>{
          const span=svgNode('tspan',{x:34,y:baseline-(lines.length-1-i)*Math.round(size*1.13)},el);
          span.textContent=line;
        });
      }
      return el;
    }
    const markFace=type===2?36:32;
    let title=fitCardType(mark,{max:204,size:markFace,min:28,weight:600,serif:type===2,spacing:type===2?.05:.8,color:'#fffaf1',role:'brand'});
    // Letter-spaced brand subtitles are set using actual tracking, not inserted
    // spaces that force narrow or distorted letters when the card is reduced.
    const cleanSub=sub.split(/ {2,}/).map(word=>/^(?:[A-Z] ){2,}[A-Z]$/.test(word)?word.replaceAll(' ',''):word).join(' ');
    const subTitle=fitCardType(cleanSub,{max:204,size:16,min:13,weight:500,serif:false,spacing:.85,color:'#'+foil,role:'subtitle'});
    // Stack title/subtitle naturally. The divider follows the two-line header
    // rather than forcing the lettering into an immovable single-line slot.
    if(title.lines.length>1&&subTitle.lines.length>1&&title.size>32)title=fitCardType(mark,{...title,size:32,min:28});
    const titleBase=Math.round(26+title.size*.9)+(title.lines.length-1)*Math.round(title.size*1.13);
    const subBase=titleBase+subTitle.size+13+(subTitle.lines.length-1)*Math.round(subTitle.size*1.13);
    const divider=Math.max(125,subBase+10);
    cardText(mark,title,titleBase);
    cardText(cleanSub,subTitle,subBase);
    svgNode('line',{x1:34,y1:divider,x2:182,y2:divider,stroke:metal,'stroke-width':.8,opacity:.8},svg);
    svgNode('path',{d:'M34 '+divider+'l3 -3 3 3 -3 3Z',fill:'#'+foil,stroke:'none',opacity:.82},svg);
    const tier=fitCardType(level,{max:207,size:38,min:30,weight:400,serif:true,spacing:.05,color:'#fffdf5',role:'tier'});
    const tierBase=246, tierTop=tierBase-(tier.lines.length-1)*Math.round(tier.size*1.13)-tier.size;
    if(tier.lines.length<3)cardText('MEMBERSHIP',fitCardType('MEMBERSHIP',{max:207,size:13,min:13,weight:500,serif:false,spacing:1.15,color:'#'+foil,role:'caption'}),Math.min(196,tierTop-7));
    const n=p.tiers.length;
    for(let j=0;j<n;j++){
      svgNode('rect',{x:34+j*13,y:264,width:8,height:2.3,rx:1.1,fill:j<=index?'#'+foil:'none',stroke:'#'+foil,'stroke-opacity':j<=index?.9:.4,'stroke-width':.55},svg);
    }
    cardText(level,tier,tierBase);
    return icon;
  }
  function selector(label, options, value, change) {
    const el = box('select');
    el.setAttribute('aria-label',label);
    el.replaceChildren(...options.map(([v,text]) => new Option(text,v)));
    el.value = value;
    el.addEventListener('change',()=>change(el.value));
    return el;
  }
  // Let long selected names wrap while retaining the platform's native picker.
  function wrapPicker(el) {
    const wrap=box('div','select-wrap');
    const output=box('span','selected-text');
    output.setAttribute('aria-hidden','true');
    const sync=()=>{output.textContent=el.selectedOptions[0]?.textContent||''};
    el.addEventListener('change',sync);
    wrap.append(el,output);
    sync();
    return wrap;
  }
  function artStory(p) {
    const aside=box('aside','art-story');
    aside.setAttribute('aria-label',p.name+' 卡面故事');
    const heading=box('div','art-heading');
    heading.append(box('strong',null,'卡面故事 · '+p.artwork.title));
    const credits=box('span','art-credits');
    p.artwork.urls.forEach((href,i)=>{
      const url=sourceAddress(href);
      if(!url)return;
      const link=box('a',null,(i?'延伸閱讀':'故事來源')+' ↗');
      link.href=url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      credits.append(link);
    });
    heading.append(credits);
    aside.append(heading,box('p',null,p.artwork.story));
    return aside;
  }
  function programHistory(p) {
    const story=programStories.get(p.id);
    if(!story)return null;
    const detail=box('details','program-history');
    const summary=box('summary','history-summary');
    const label=box('span','history-label');
    label.append(box('strong',null,'會籍沿革與命名由來'),box('span','history-caption',story.caption));
    summary.append(label,box('span','history-toggle'));
    summary.lastElementChild.setAttribute('aria-hidden','true');
    const content=box('div','history-content');
    content.append(box('p','history-narrative',story.history));
    if(story.naming) {
      const naming=box('div','history-naming');
      naming.append(box('strong',null,'命名寓意'),box('p',null,story.naming));
      content.append(naming);
    }
    const sources=box('div','history-sources');
    sources.append(box('span',null,'資料來源'));
    for(const entry of story.sources) {
      const url=sourceAddress(entry.url);
      if(!url)continue;
      const link=box('a',null,entry.label);
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      sources.append(link);
    }
    content.append(sources);
    detail.append(summary,content);
    return detail;
  }
  function buildDetail(p,initialTier) {
    const body = box('div','detail');
    const intro = box('div','intro');
    intro.append(box('span','loyalty-period',p.kind+'　·　'+p.period),box('p','brief',p.summary));
    const hero=box('div','loyalty-hero');
    const art=box('div','loyalty-art');
    hero.append(art,intro);
    let current=initialTier;
    const compare = action('用此會籍比較','small-compare',() => openCompare(compare,p,current));
    const tierSwitches=box('div','tier-switches');
    tierSwitches.setAttribute('role','group');
    tierSwitches.setAttribute('aria-label',p.name+' 會籍等級');
    const tierButtons=[];
    const matrix = box('table','matrix');
    matrix.setAttribute('aria-label',p.name+' 各級會員權益');
    const row = matrix.createTHead().insertRow();
    for (const h of ['會籍等級',...Object.values(columns)]) {
      const th=box('th',null,h); th.scope='col'; row.append(th);
    }
    const rows=matrix.createTBody();
    const single = box('div','single');
    const facts = box('dl','facts');
    function highlight(i) {
      const item=cards.get(p.id);
      current=i;
      item.preferred=i;
      paintCard(item,p,i);
      art.replaceChildren(pass(p,i));
      tierButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
      [...rows.rows].forEach((r,k)=>r.classList.toggle('chosen',i===k));
      facts.replaceChildren();
      for (const [key,label] of Object.entries(columns)) {
        facts.append(box('dt',null,label),box('dd',null,p.tiers[i][key]||'—'));
      }
    }
    p.tiers.forEach((tier,i)=>{
      const button=action(tier.name,'tier-choice',()=>{
        cards.get(p.id).manual=i;
        choose(i);
      });
      button.replaceChildren(box('span','tier-choice-label',tier.name));
      button.dataset.index=i;
      button.setAttribute('aria-pressed','false');
      const swatch=svgNode('svg',{viewBox:'0 0 16 16',width:16,height:16,'aria-hidden':'true',focusable:'false'},null);
      const {pigment,base}=cardColors(p,i);
      svgNode('rect',{x:1,y:1,width:14,height:14,rx:4,fill:'#'+pigment,stroke:'#'+base,'stroke-width':1},swatch);
      button.prepend(swatch);
      tierButtons.push(button);
      tierSwitches.append(button);
    });
    single.append(facts);
    for (const tier of p.tiers) {
      const r=rows.insertRow();
      const th=box('th',null,tier.name);
      th.scope='row'; r.append(th);
      for (const key of Object.keys(columns)) {
        const cell=r.insertCell();
        cell.textContent=tier[key]||'—';
        if (!tier[key]) cell.className='dash';
      }
    }
    function choose(i) {highlight(i);}
    const bar=box('div','choose tier-control');
    const controlHead=box('div','tier-control-head');
    controlHead.append(box('span','tier-control-label','選擇會籍'),compare);
    bar.append(controlHead,tierSwitches);
    const foot=box('div','brand-scope');
    const brand=box('details','scope-list');
    const brandNames=box('p','linked-brand-names',p.brands.join('、'));
    brand.append(box('summary',null,'代表品牌與館別'),brandNames);
    brand.addEventListener('toggle',async()=>{
      if(!brand.open||brand.dataset.linked)return;
      brand.dataset.linked='true';
      try{
        const {index}=await HotelLinks.load();
        if(!brand.isConnected)return;
        const parts=[];
        p.brands.forEach((name,i)=>{
          if(i)parts.push(document.createTextNode('、'));
          const entry=index.exact(name);
          if(entry&&p.groups?.includes(entry.groupId)){
            const link=box('a','linked-brand',name);link.href=HotelLinks.brandURL(entry);parts.push(link);
          }else parts.push(document.createTextNode(name));
        });
        brandNames.replaceChildren(...parts);
      }catch{delete brand.dataset.linked}
    });
    foot.append(brand);
    if (p.groups.length===1) {
      const link=box('a','group-link','查看集團與品牌');
      link.href='brands.html?group='+encodeURIComponent(p.groups[0]);
      foot.append(link);
    }
    const help=box('div','footnote','「—」表示未列為該級固定禮遇。升等、酒廊及延遲退房請一併核對下方限制。');
    body.append(hero,bar);
    if(p.artwork)body.append(artStory(p));
    const history=programHistory(p);
    if(history)body.append(history);
    body.append(matrix,single,help);
    if(p.changes?.length)body.append(changes(p));
    body.append(familyTerms(p),conditions(p),terms(p),foot);
    choose(initialTier);
    return {body,choose,compare};
  }
  function paintCard(card,p,i){
    if(card.head.dataset.tier===String(i))return;
    card.head.firstElementChild.replaceWith(pass(p,i));
    card.head.dataset.tier=i;
    card.head.querySelector('.current-tier').textContent=p.tiers[i].name;
    card.head.setAttribute('aria-label',p.name+' · '+p.owner+' · '+p.tiers[i].name+' · 會籍權益');
  }
  function makeCard(p) {
    const root=box('article','program');
    root.id=p.id;
    const head=box('button','plan-head');
    head.type='button';
    head.setAttribute('aria-haspopup','dialog');
    head.setAttribute('aria-controls','loyaltyDialog');
    const label=box('span','plan-label');
    label.append(box('span',hasEastAsian(p.name)?'name':'name loyalty-latin',p.name),box('span','owner',p.owner),box('span','current-tier'));
    const brief=box('span','brief',p.summary);
    const kind=box('span','plan-meta');
    kind.append(box('span','type',p.kind),box('span','tier-count',p.tiers.length>1?p.tiers.length+' 個等級':'單一會籍'));
    const matched=box('span','matched');
    head.append(box("span"),label,brief,kind);
    label.append(matched);
    root.append(head);
    const record={root,matched,head,plan:p,preferred:p.featured,manual:p.featured};
    head.addEventListener('click',()=>openPlan(record));
    paintCard(record,p,p.featured);
    cards.set(p.id,record);
    return root;
  }
  function openPlan(card, restoreScroll=0, restoreCompare=false) {
    if(modal.open)closePlan(false);
    activeCard=card;
    $('loyaltyDialogTitle').textContent=card.plan.name;
    $('loyaltyDialogTitle').classList.toggle('loyalty-latin',!hasEastAsian(card.plan.name));
    $('loyaltyDialogOwner').textContent=card.plan.owner;
    const detail=buildDetail(card.plan,card.preferred);
    modalContent.replaceChildren(detail.body);
    modal.showModal();
    modalContent.scrollTop=restoreScroll;
    (restoreCompare?detail.compare:modalClose).focus({preventScroll:true});
  }
  function closePlan(restoreFocus=true) {
    const card=activeCard;
    activeCard=null;
    if(modal.open)modal.close();
    modalContent.replaceChildren();
    if(restoreFocus)card?.head.focus({preventScroll:true});
  }
  modalClose.addEventListener('click',()=>closePlan());
  modal.addEventListener('cancel',e=>{e.preventDefault();closePlan()});
  modal.addEventListener('close',()=>{if(!modal.open&&activeCard)closePlan()});
  let backdropDown=false;
  modal.addEventListener('pointerdown',e=>{backdropDown=e.target===modal});
  modal.addEventListener('click',e=>{if(backdropDown&&e.target===modal)closePlan();backdropDown=false});
  function filter() {
    const q=normalize($('query').value);
    let count=0;
    for(const p of plans) {
      const card=cards.get(p.id);
      const matches=value=>normalize(value).includes(q);
      const brand=q && p.brands.find(matches);
      const index=q?p.tiers.findIndex(t=>matches(t.name)):-1;
      const hit=!q||brand||index!==-1||[p.name,p.owner,...p.aliases].some(matches);
      const visible=(!category||p.kind===category)&&hit;
      card.root.hidden=!visible;
      if(!visible) continue;
      count++;
      card.matched.textContent=brand&&!matches(p.name)?'符合品牌 · '+brand:'';
      // A tier search is temporary. Clearing it restores the traveller's own selection.
      const display=index===-1 ? card.manual : index;
      if(display!==card.preferred) {
        card.preferred=display;
        paintCard(card,p,display);

      }
    }
    for(const btn of $('kinds').children) btn.setAttribute('aria-pressed',String(btn.value===category));
    $('count').textContent=count+' 個計畫';
    $('empty').hidden=count>0;
  }
  function reset() {
    category='';
    $('query').value='';
    filter();
  }
  function scrollToPlan() {
    const card=cards.get(location.hash.slice(1));
    if(!card) return;
    if(!$('comparison').hidden) closeCompare(false);
    if(modal.open)closePlan(false);
    reset();
    card.root.scrollIntoView({block:'start'});
    openPlan(card);
  }
  $('navSearch')?.addEventListener('click',()=>{
    if(!$('comparison').hidden)closeCompare(false);
    $('query').focus({preventScroll:true});
    document.querySelector('.toolbar').scrollIntoView({block:'start'});
  });
  function renderPairs() {
    const chosen=selected.map(s=>s.plan.tiers[s.index]);
    const content=box('div','pairs');
    const fields=[['period','計算期間'],...Object.entries(columns),...Object.entries(practical).filter(([key])=>selected.some(s=>s.plan[key]))];
    if(selected.some(s=>s.plan.changes?.length))fields.push(['changes','已公告的制度異動']);
    for (const [key,label] of fields) {
      const row=box('div','pair');
      row.append(box('strong',null,label));
      selected.forEach(({plan},i)=>{
        const val=key==='changes' ? plan.changes?.join('\n\n') : (chosen[i][key]??plan[key]);
        row.append(box('div',val?'':'dash',val||(key==='rooms'?'未列多房規則':'—')));
      });
      content.append(row);
    }
    const refs=box('div','pair-notes');
    selected.forEach(({plan},i)=>{
      if (i && plan===selected[0].plan) return;
      const info=box('details');
      info.append(box('summary',null,plan.name+' · 條件與來源'),terms(plan));
      refs.append(info);
    });
    $('cross').replaceChildren(content,box('div','footnote','「—」表示未列為該級固定禮遇。百分比可能代表額外點數或消費回饋，請對照各計畫的計算方式。'),refs);
  }
  function picker(i) {
    const s=selected[i];
    const label=i?'右側':'左側';
    const col=box('div','pick');
    const title=box('div','picked');
    const tier=box('div','pick-tier');
    function refresh() {
      title.replaceChildren(pass(s.plan,s.index),box('span',null,s.plan.owner));
      tier.replaceChildren(wrapPicker(selector(label+'會籍等級',s.plan.tiers.map((t,k)=>[k,t.name]),s.index,k=>{
        s.index=Number(k);
        title.firstElementChild.replaceWith(pass(s.plan,s.index));
        renderPairs();
      })));
    }
    col.append(title,wrapPicker(selector(label+'會員計畫',plans.map(p=>[p.id,p.name]),s.plan.id,id=>{
      s.plan=byId(id);
      s.index=s.plan.featured;
      refresh();renderPairs();
    })),tier);
    refresh();
    return col;
  }
  // Keep the two selectors accessible as the comparison table scrolls.
  new IntersectionObserver(([entry])=>{
    $('picks').classList.toggle('condensed',entry.boundingClientRect.bottom<0);
  }).observe($('title'));
  function openCompare(trigger,plan,index) {
    const card=activeCard;
    compareReturn=card?{card,scroll:modalContent.scrollTop,pageY:window.scrollY}:null;
    lastTrigger=card?card.head:trigger;
    if(card)closePlan(false);
    $('back').textContent=card?'返回會員介紹':'返回會員列表';
    const primary=plan||byId('bonvoy')||plans[0];
    if (plan||!selected.length) {
      const alt=selected.find(s=>s.plan!==primary)?.plan||plans.find(p=>p!==primary)||primary;
      selected=[{plan:primary,index:index??primary.featured},{plan:alt,index:alt.featured}];
    }
    $('catalogue').hidden=true;
    $('comparison').hidden=false;
    $('picks').replaceChildren(picker(0),picker(1));
    renderPairs();
    $('title').focus({preventScroll:true});
    $('comparison').scrollIntoView({block:'start'});
  }
  function closeCompare(reopen=true) {
    const previous=compareReturn;
    compareReturn=null;
    $('comparison').hidden=true;
    $('catalogue').hidden=false;
    if(previous&&reopen){
      window.scrollTo(0,previous.pageY);
      openPlan(previous.card,previous.scroll,true);
    }else{
      lastTrigger?.focus({preventScroll:true});
      (lastTrigger?.closest('.program')||$('catalogue')).scrollIntoView({block:'start'});
    }
  }
  function currentPlans(data,now=new Date()){
    // One Taiwan calendar date for eligibility, programme switches and guide links.
    const day=now.toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
    return data.filter(p=>!p.end||day<=p.end)
      .map(p=>p.next&&day>=p.next.from?{...p,...p.next}:p);
  }
  async function load() {
    $('status').textContent='載入會員資料中…';
    try {
      const [r,stories,family]=await Promise.all([
        fetch('data/memberships.json',{cache:'no-cache'}),
        fetch('data/loyalty-stories.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]),
        fetch('data/family-benefits.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])
      ]);
      programStories=new Map(Array.isArray(stories)?stories.map(s=>[s.id,s]):[]);
      familyBenefits=new Map(Array.isArray(family)?family.map(s=>[s.id,s]):[]);
      if(!r.ok)throw Error('membership data');
      plans=currentPlans(await r.json());
      if(!Array.isArray(plans)||!plans.length)throw Error('membership format');
      // Measure mixed-script labels only after the bundled Chinese card font
      // has loaded, so fallback metrics cannot give a too-narrow first layout.
      const cardGlyphs=plans.flatMap(p=>[p.name,...(editions[p.id]||[]).slice(0,2),...p.tiers.map(t=>t.name)]).join(' ');
      if(document.fonts)await Promise.all([400,600].map(w=>document.fonts.load(w+' 36px "Hotel TC"',cardGlyphs).catch(()=>[])));
      const date=plans.map(p=>p.checked).sort().at(-1);
      $('lastUpdated').textContent='Last updated · '+date.replaceAll('-','.');
      $('list').replaceChildren(...plans.map(makeCard));
      $('kinds').replaceChildren(...['',...new Set(plans.map(p=>p.kind))].map(k=>{
        const btn=action(k||'全部','kind',()=>{category=k;filter()});
        btn.value=k;
        return btn;
      }));
      function setView(gallery){
        $('list').classList.toggle('gallery',gallery);
        $('galleryMode').setAttribute('aria-pressed',String(gallery));
        $('rowMode').setAttribute('aria-pressed',String(!gallery));
      }
      $('galleryMode').addEventListener('click',()=>setView(true));
      $('rowMode').addEventListener('click',()=>setView(false));
      $('query').addEventListener('input',filter);
      $('reset').addEventListener('click',()=>{reset();$('query').focus()});
      $('compare').addEventListener('click',()=>openCompare($('compare')));
      $('back').addEventListener('click',()=>closeCompare());
      window.addEventListener('hashchange',scrollToPlan);
      filter();
      $('catalogue').hidden=false;
      $('status').hidden=true;
      scrollToPlan();
    } catch {
      $('status').replaceChildren('暫時無法取得會員資料。',action('重新載入','retry',load));
    }
  }
  load();
})();
