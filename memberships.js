'use strict';
(() => {
  const $ = id => document.getElementById(id);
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
  let plans = [], category = '', lastTrigger, selected = [];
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
    imperial:['Imperial Club','INTERNATIONAL','343953','151526','peacock',2],
    palace:['The Palace','C L U B','346554','102f2c','swan',2],
    omo:['OMO','POINTS','4b667c','14293f','map',1],
    oberoi:['Oberoi','O N E','803d32','2f181a','bell',2],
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
    'one-harmony':['One Harmony','OKURA  •  NIKKO','474966','111426','lanterns',2],
    mgh:['MGH','REWARDS CLUB','245d60','0a292d','leaf',1],
    seibu:['SEIBU PRINCE','GLOBAL REWARDS','3d4b82','10244f','moon-bamboo',1],
    tokyu:['COMFORT','MEMBERS','743340','241022','crossing',1],
    lotte:['LOTTE HOTEL','REWARDS','514757','24202d','tower',1],
    silks:['晶華會','晶華國際酒店集團','8b3735','30171c','azie',2],
    fans:['Fans of M.O.','MANDARIN ORIENTAL','403e3b','121212','fan',2],
    brilliant:['Brilliant','BY LANGHAM','963958','42182e','porcelain',2],
    radisson:['RADISSON','REWARDS','29485b','0c202d','egg-chair',1],
    jumeirah:['JUMEIRAH','ONE','196276','092335','sail',2],
    ambassador:['InterContinental','AMBASSADOR','765838','291d17','airliner',2],
    discovery:['GHA','DISCOVERY','503864','24152e','globe',1],
    leaders:['Leaders Club','LEADING HOTELS','742d37','2e0e17','winter-garden',2],
    slh:['SLH','CLUB','205748','092e26','room-key',2],
    'i-prefer':['I Prefer','HOTEL REWARDS','4a4077','211a39','quill',2],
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
    const path=(d,w=1,a=.86,fill='none')=>svgNode('path',{d,'stroke-width':w,opacity:a,fill},g);
    const ellipse=(cx,cy,rx,ry=rx,a=.72,fill='none')=>svgNode('ellipse',{cx,cy,rx,ry,opacity:a,fill},g);
    const times=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
    const at=(x,y,r,d)=>[x+r*Math.cos(Math.PI*d/180),y+r*Math.sin(Math.PI*d/180)].map(v=>v.toFixed(2)).join(' ');
    const ray=(x,y,r,s,d,w=1,a=.83)=>path('M'+at(x,y,r,d)+'L'+at(x,y,s,d),w,a);
    const arch=(x,y,r,b=312)=>'M'+(x-r)+' '+b+'V'+y+'a'+r+' '+r+' 0 0 1 '+(2*r)+' 0V'+b;
    switch(kind){
      case 'peacock':{
        g=svgNode('g',{transform:'translate(-10 0)'},g);
        // Three ranks of ocelli gather around the neck of the bird.
        for(const [count,radius,spread,step] of [[17,151,136,1],[13,117,131,.88],[9,83,117,.78]]){
          times(count,i=>{
            const angle=-spread/2+i*spread/(count-1),r=radius-(angle/70)**2*46;
            const layer=g;
            g=svgNode('g',{transform:'translate(352 199) rotate('+angle+') translate(0 '+(-r)+') scale('+step+')'},g);
            path('M0 31C-10 19 -20 -5 0 -18C20 -5 10 19 0 31Z',1.4,.96,dark);
            path('M0 20C-19 -9 1 -18 7 -5Q12 2 0 20ZM0 31V58',1.1,.9);
            ellipse(0,.5,4,6,1,foil);
            g=layer;
          });
        }
        path('M352 254Q323 223 337 188C343 174 350 153 340 142L329 141L338 135C342 121 366 125 360 149C356 181 382 193 365 230Z',2,1,dark);
        path('M340 142C367 147 323 203 355 221Q365 226 365 202M349 127L342 112M350 127L352 109M352 128L361 114M352 253V270M358 244L365 270',1.5);
        for(const [x,y] of [[342,112],[352,109],[361,114],[346,135]])ellipse(x,y,2,2,1,foil);
        path('M308 270H397M326 274H388',1.4);
        break;
      }
      case 'swan':{
        g=svgNode('g',{transform:'translate(-9 0)'},g);
        for(const [r,y] of [[109,222],[91,221],[73,222],[52,223]])ellipse(352,y,r,r*.132,.84);
        path('M283 95L296 80C300 59 331 50 344 73C363 108 297 157 334 174C364 156 391 171 452 129Q446 152 432 170C438 168 444 167 449 165C427 212 391 224 327 219C286 216 275 181 303 147C343 98 337 70 309 89Z',2.3,1,dark);
        path('M295 81Q302 82 309 89M302 79L305 90M294 180C295 155 348 109 339 83M297 190Q301 215 355 214M316 171C326 183 362 174 377 172',1.35);
        ellipse(310,75,2,2,1,foil);
        times(9,i=>path('M'+(328+i*6)+' '+(182+i*3)+'Q'+(396+i*2)+' '+(177+i*5)+' '+(443-i*4)+' '+(143+i*5),1.3,.9));
        path('M259 251Q291 254 317 250M332 245H419M278 260H358M371 255H406M239 217H270M426 208H464',1.25,.74);
        break;
      }
      case 'map':{
        g=svgNode('g',{transform:'translate(-13 0)'},g);
        const layer=g;g=svgNode('g',{transform:'rotate(-8 360 159)'},g);
        path('M243 107L315 84L385 111L452 89V212L385 233L315 208L243 231ZM315 84V208M385 111V233',2);
        path('M250 112L310 93L377 119L445 99V207L386 225L315 200L250 222Z',1.1);
        path('M250 137L314 114L386 143L444 121M250 145L314 122L386 151L444 129M250 210L314 185L386 212L444 191M250 201L314 177L386 204L444 183M265 108L279 196M271 106L285 194M289 101L302 186M315 152L277 166M395 117L415 201M403 114L423 198M408 168L445 154M412 174L445 161M324 124V181M345 134V187M352 136V191M371 146V198',1.15,.83);
        path('M263 180Q290 162 322 170T383 174T442 140',3.1,.89);
        g=layer;
        path('M356 155C342 135 313 104 313 78A43 43 0 1 1 399 78C399 105 368 140 356 155Z',2.4,1,dark);
        ellipse(356,78,28);ellipse(356,78,22);
        path('M344 90L351 73L369 65L361 83Z',1.5,1);
        path('M351 73L361 83L369 65Z',1,.92,foil);ellipse(356,157,12,3);
        break;
      }
      case 'bell':{
        const x=350;
        path('M256 195H444Q454 201 448 206H252Q246 201 256 195ZM257 207L245 222Q240 230 251 231H449Q460 230 455 222L443 207M247 223H454M254 235H446',2);
        times(35,i=>path('M'+(261+5.2*i)+' 210l-3 9',1,.77));
        path('M342 101V82H358V101M333 72H367Q374 77 367 82H333Q326 77 333 72ZM263 184C263 67 437 67 437 184ZM258 185H442V191H258ZM275 191V195M425 191V195',2.1,.97);
        path('M273 178Q279 105 350 105M284 162Q296 116 337 113M275 177H427',1.5);
        times(10,i=>path('M'+(363+i*4)+' '+(113+i*1.9)+'Q'+(391+i*4)+' '+(129+i*1.7)+' '+(393+i*3.7)+' 172',1.15,.94));
        for(let i=-4;i<=4;i++)ray(x,96,42,i%2===0?65:54,-90+i*16,1.5);
        path('M224 244H470M276 251H424',1,.85);
        break;
      }
      case 'bridge':{
        path('M216 234L487 183M215 241L487 190M213 246L487 196',2);
        times(24,i=>path('M'+(220+i*11)+' '+(234-2.08*i)+'l6 6 5 -8',1));
        path('M299 249L302 75L309 75V63H324V71H354V63H369V74H377L381 235L367 237V135Q365 119 354 110Q343 120 344 136V241L336 242V136Q335 119 324 111Q313 120 313 136V246Z',2,.99,dark);
        path('M299 77H377M301 85H377M301 94H377M303 100H376M307 204V132Q307 114 324 104Q340 116 340 132Q340 115 354 104Q371 113 372 132V204M287 258L292 248L388 231L393 239Z',1.4);
        times(13,i=>path('M300 '+(143+7*i)+'h12M337 '+(143+7*i)+'h7M368 '+(143+7*i)+'h10',.86,.78));
        path('M197 190Q267 177 316 63Q390 171 509 144M207 203Q294 181 363 63Q415 132 509 120',2);
        times(12,i=>{
          const a=(i+1)/13,x=365+143*a;
          path('M'+x+' '+(64+136*a-80*a*a+2)+'V'+(206-27*a),1.12);
          const k=312-96*a;
          path('M'+k+' '+(77+210*a-78*a*a)+'V'+(216+18*a),1.05);
        });
        path('M250 265H394M347 271H433M404 249H464M263 277H316',1.35);
        break;
      }
      case 'guidebook':{
        g=svgNode('g',{transform:'translate(-7 0)'},g);
        path('M240 79Q302 68 350 100Q397 68 460 79V221Q405 216 350 243Q303 218 240 221ZM246 72Q309 66 350 97Q395 65 454 72V215Q401 212 350 238Q303 212 246 215Z',1.7,.9,dark);
        path('M252 61Q305 61 350 95Q398 61 448 61V209Q388 210 350 236Q309 207 252 209ZM350 95V236M356 100V224M344 100V224',1.9,1,dark);
        times(11,i=>path('M365 '+(104+i*10)+'q32 -19 '+(i===10?44:72)+' -22',1.2,.84));
        for(const y of [162,171,180,189])path('M263 '+y+'q37 0 70 19',1.25);
        path('M264 148V83Q302 84 332 105V166Q303 148 264 148ZM277 141V122L298 108L319 131V152M286 142V125M311 148V132M296 143V133Q301 125 303 135V146',1.4);
        path('M390 220V77Q397 74 406 71V246L398 237L390 249Z',1.8,1,dark);
        path('M394 82V231M402 78V224',1,.8);
        break;
      }
      case 'route':{
        g=svgNode('g',{transform:'translate(6 15) scale(.95 .92)'},g);
        // Eight waypoints on the route from Paris to Nice.
        const curve='M295 65C312 47 373 66 377 89S286 122 275 148S416 137 422 169S275 184 290 234Q295 258 390 252';
        path('M235 111L274 75L290 95L303 79L331 103M353 114L404 53L464 116M387 74L401 71L409 81L415 65M242 108H329M385 111H462',1.5,.82);
        path('M304 42A29 29 0 0 1 361 45',1.3);
        for(let i=0;i<13;i++)ray(332,45,33,38+i%2*5,-174+14*i,1,.73);
        path(curve,12,.94).setAttribute('stroke',dark);
        for(const shift of [-4,4])path(curve,1.65).setAttribute('transform','translate(0 '+shift+')');
        path(curve,.95,.94).setAttribute('stroke-dasharray','5 5');
        for(const [x,y] of [[295,65],[377,89],[327,119],[275,148],[351,154],[422,169],[290,234],[390,252]]){
          ellipse(x,y,8,8,1,dark);ellipse(x,y,3.85,3.85,1,foil);
        }
        for(const [x,y,r] of [[252,194,11],[268,204,7],[427,237,9],[448,233,13],[448,134,7]]){
          path('M'+x+' '+y+'v-'+3*r+'m0 -5q'+(-r*1.5)+' '+r*3+' 0 '+r*3+'q'+r*1.5+' -1 0 -'+r*3+'Z',1.4);
        }
        path('M344 265q8 -5 16 0t16 0t16 0t16 0t16 0t16 0M368 274q8 -5 16 0t16 0t16 0',1.3);
        break;
      }
      case 'vine':{
        path('M363 119C370 80 343 45 322 39C347 37 368 63 369 80C389 42 435 35 443 59C455 101 400 101 406 73C410 57 429 63 425 74Q420 81 417 73M363 106Q323 89 295 125M366 103Q397 83 420 121',2.05);
        path('M354 84Q352 52 323 55L321 62L291 43L295 57L255 62L270 72L244 100L282 94L274 109L316 88L313 104L342 86Z',1.8);
        path('M254 94Q293 65 353 82M285 75L267 66M303 74L296 54M329 77L324 62M292 75L287 95M336 78L320 94',1.25);
        for(const [x,y] of [[355,245],[339,216],[371,218],[322,188],[356,190],[389,187],[305,163],[337,160],[372,159],[407,154],[292,132],[324,127],[357,128],[390,126],[421,126]]){
          ellipse(x,y,18,18,.99,dark);
          path('M'+(x-12)+' '+y+'q1 -11 11 -12M'+(x+13)+' '+y+'q-1 13 -15 14',1.3,.88);
          ellipse(x-6,y-7,1.8,1.8,.89,foil);
        }
        path('M426 166C467 196 416 243 408 216C401 196 433 193 422 212M304 201C267 207 247 164 269 158Q284 154 281 170Q277 178 270 169',1.6);
        break;
      }
      case 'fountain':{
        g=svgNode('g',{transform:'translate(26 9) scale(.90 .94)'},g);
        const x=351;
        times(7,i=>{
          const d=(i-3)*3.9;
          path('M'+(x+d*.4)+' 224Q'+(x+d*1.6)+' 94 '+(x+d*.6)+' '+(31+Math.abs(d)*3),i===3?2.2:1.15);
          ellipse(x+d*.55,25+Math.abs(d)*3,1.1,2.2,.89,foil);
        });
        for(const sign of [-1,1]){
          const layer=g;
          g=svgNode('g',{transform:'translate(351 224) scale('+sign+' 1)'},g);
          times(9,i=>{
            path('M'+(6+i*4)+' 0Q'+(11+i*8)+' '+(-152+i*5)+' '+(41+i*10)+' '+(-159+i*9),1.3);
            path('M'+(15+i*8)+' 0Q'+(84+i*5)+' '+(-140+i*10)+' '+(119+i)+' 0',1,.74);
            ellipse(43+i*10,-164+i*9,1.3,1.9,.92,foil);
            ellipse(48+i*10,-167+i*9,1,1.4,.8,foil);
          });
          times(12,i=>path('M'+(12+i*8)+' 0q'+(10+i*.5)+' '+(-92+i*4)+' '+(21+i*.7)+' 0',.9));
          g=layer;
        }
        path('M223 224H474M246 229H455',1.7);
        times(10,i=>{const a=(10-i)*8;path('M'+(x-a+4*(i%3))+' '+(234+i*4)+'h'+a*1.85,1.38,1-i*.07)});
        break;
      }
      case 'tableware':{
        g=svgNode('g',{transform:'translate(-7 0)'},g);
        for(const r of [85,81,68,64,60])ellipse(352,151,r,r,.91);
        times(56,i=>ray(352,151,71,i%2===0?78:75,i*360/56,1.12));
        path('M244 63V103Q244 113 250 118L247 230Q252 239 257 230L254 118Q261 112 261 103V63M250 63V106M255 63V106M248 112H257M444 150Q440 82 457 60V229Q453 237 448 229L451 154Z',1.8);
        path('M352 110L386 143L359 184L348 191L320 146Z',1.8);
        path('M320 146L348 171L386 143M325 141L348 163L381 138M333 132L361 162M351 111L372 153M336 156L348 191M348 171L372 156L359 184',1.35);
        path('M314 38Q351 26 390 38M327 43Q352 35 378 43M307 265Q352 279 397 265M327 260Q351 268 378 260',1.6,.88);
        break;
      }
      case 'postcard':{
        g=svgNode('g',{transform:'translate(-15 0)'},g);
        g=svgNode('g',{transform:'rotate(-12 352 144)'},g);
        path('M243 74H461V221H243ZM249 80H455V215H249ZM352 97V198',1.85);
        path('M372 160H440M372 176H440M372 192H419',1.2);
        times(5,i=>path('M260 '+(132+i*13)+'q8 -11 10 0q4 -8 8 0l5 -3q7 -11 7 -2t10 0q7 -6 13 1l9 -3q6 8 '+(i===4?2:17)+' 2',1.15,.87));
        path('M261 105H333M269 111H324M400 89H442V139H400Z',1.4);
        path('M395 84H447V144H395Z',2,.9).setAttribute('stroke-dasharray','2 3');
        path('M405 130L417 111L426 122L432 116L438 129ZM404 134H438',1.2);
        ellipse(430,103,5);
        ellipse(377,111,22,22,1,dark);ellipse(377,111,18);ellipse(377,111,11);
        times(12,i=>ray(377,111,14,16,i*30,.95));
        path('M377 103V111L383 115',1.55);
        times(3,i=>path('M390 '+(111+6*i)+'q12 -8 26 0t29 0',1.15));
        break;
      }
      case 'ribbon':{
        path('M257 137V239L375 261L449 219V119L375 157ZM375 157V261M266 231L375 251L441 213',1.9);
        path('M250 106L332 78L456 94V123L375 161L250 139ZM250 106L375 128L456 94M375 128V161',2,1,dark);
        path('M301 245V115L385 85M324 251V119L408 88M420 234V109L297 91M399 246V118L277 97M308 246V148M316 248V151M405 242V147M413 238V143',1.5);
        path('M353 103C327 102 269 82 282 53C294 26 337 59 353 94C377 52 410 24 422 51C439 88 381 99 353 103Z',2.2,1,dark);
        path('M347 98C310 61 285 55 291 71M359 98C382 73 425 49 413 72M332 99Q286 83 281 134L296 124L302 136Q316 102 347 103M360 101Q401 98 429 156L424 138L440 140Q411 89 373 98',1.85,.98,dark);
        path('M342 92Q351 85 363 91L361 108Q350 115 339 106Z',1.7,1,dark);
        for(const [x,y,r] of [[273,180,12],[346,217,15],[276,209,6],[286,168,5],[433,180,8],[390,184,6],[449,62,10],[269,69,6]]){
          path('M'+x+' '+(y-r)+'q0 '+r+' '+r+' '+r+'q-'+r+' 0 -'+r+' '+r+'q0 -'+r+' -'+r+' -'+r+'q'+r+' 0 '+r+' -'+r+'Z',1.1);
        }
        break;
      }
      case 'root-beer':{
        // Nine facets in the glass recall the nine seats at Marriott's first stand.
        path('M258 250H273M365 250H418M258 257H421M268 263H406M301 268H382',1.3,.78);
        path('M378 116C409 96 450 103 450 148C450 188 417 214 374 219L375 200C411 192 433 172 433 148C433 122 413 116 379 137Z',2.1);
        path('M382 121C416 99 445 116 445 148Q445 198 377 213M383 129C415 108 439 121 439 148Q439 193 377 205',1.25);
        path('M245 88Q316 75 387 88L380 237C380 260 252 260 252 237Z',2.3,1,dark);
        for(const y of [214,220,229,237])path('M252 '+y+'q64 26 128 0',1.65);
        times(9,i=>{
          const f=(i-4)/4,x=316+64*Math.sin(f*1.36),w=7-4*f*f,dy=11*(1-f*f);
          path('M'+(x-w)+' '+(113+dy)+'q'+w+' -9 '+2*w+' 0l'+(-f*3)+' 93q'+(-w)+' 7 '+(-w*2)+' 0Z',1.25,.88);
          path('M'+(x-w+2)+' '+(121+dy)+'l'+(-f*3)+' 81',1.1,.73);
        });
        path('M244 94Q316 114 389 94M245 99Q316 119 388 99',1.6);
        path('M239 88C229 72 244 58 259 60C255 42 276 30 292 40C303 19 339 23 343 46C360 35 381 47 377 62C403 60 405 91 386 93C365 95 354 105 338 95C324 90 315 96 309 115C304 129 291 124 292 111C292 94 283 90 271 95Q249 101 239 88Z',2.2,1,dark);
        path('M243 78Q246 64 262 66Q268 56 281 59M267 53Q274 38 293 47M298 48Q310 27 330 39M320 61Q340 65 344 54Q360 42 370 60M358 77Q367 67 386 70M280 79Q296 69 305 86',1.4);
        for(const [x,y,r] of [[251,38,6],[264,26,3],[373,29,5],[397,49,4],[314,69,4],[272,73,2],[351,81,3],[257,83,2]])ellipse(x,y,r,r,.91);
        break;
      }
      case 'clock':{
        // Lobby clock, inspired by the Waldorf Astoria in New York.
        const x=350;
        path('M350 19V34M345 24H355M338 42Q350 17 362 42M329 47L336 39H364L371 47M306 63Q350 23 394 63',1.8);
        path('M294 130L306 155H394L406 130M304 150H396M314 156V165H386V156M319 166Q318 189 300 200H400Q382 189 381 166Z',2);
        times(9,i=>{
          const dx=(i-4)*7;
          path('M'+(x+dx)+' 166Q'+(x+dx)+' 185 '+(x+dx*1.46)+' 199',1.1);
        });
        for(const side of [-1,1]){
          const base=g;
          g=svgNode('g',{transform:'translate(350 0) scale('+side+' 1)'},base);
          path('M29 51L68 70V126L43 148M46 54L72 66V132L47 146M60 56V45M55 49H65M67 132L75 139H42M72 88Q86 100 72 112',1.5);
          path('M67 73Q42 49 32 70M66 123Q49 147 34 128M45 168C62 161 57 192 69 181Q69 192 49 194L36 167Z',1.5);
          path('M49 207Q57 221 74 228V240L88 247V261L99 266V272H0M48 214Q49 228 64 231V239M44 223L42 231V239',1.9);
          for(const y of [249,255,261,266])path('M0 '+y+'H'+(y===266?98:86),1);
          g=base;
        }
        for(const r of [58,54,49,44,37])ellipse(x,100,r,r,1,dark);
        times(60,i=>ray(x,100,i%5?45:39,48,i*6,i%5?.9:2.4,.97));
        path('M320 83L350 100L374 73M335 114L351 100L324 87M366 81L369 83',2.5,1);
        ellipse(x,100,4,4,1,foil);
        for(const y of [206,211,240,244])path('M'+(y<220?294:276)+' '+y+'H'+(y<220?406:424),1.8);
        times(7,i=>{ellipse(314+i*12,226,4,9,.96);ellipse(314+i*12,226,1.3,4,.83,foil)});
        break;
      }
      case 'atrium':{
        // Looking up between the balconies and glass lifts in Atlanta.
        path('M218 319L318 18H386L486 319M191 319L311 18H393L513 319M316 25H388M312 36H392M308 49H396M304 64H400',1.4);
        times(7,i=>path('M'+(322+i*10)+' 18L'+(309+i*14.4)+' 64',1.05));
        for(const side of [-1,1]){
          const base=g;
          g=svgNode('g',{transform:'translate(352 0) scale('+side+' 1)'},base);
          times(22,i=>{
            const t=i/21,y=34+235*t**1.6,x=34+(y-18)*.332,h=1.4+6*t;
            const dy=(t-.35)*93;
            path('M'+x+' '+y+'l104 '+dy+'v'+h+'l-104 '+(-dy)+'Z',1.1,.95);
            if(i>5)path('M'+(x+3)+' '+(y+h+2)+'l100 '+(dy*.97),.95,.6);
          });
          times(4,i=>path('M'+(41+i*18)+' 0L'+(143+i*30)+' 308',1.2,.71));
          path('M4 66L11 311M13 66L41 311M20 66L61 311M26 66L78 311',1.25,.83);
          const y=side>0?134:205,x=side>0?17:26;
          g=svgNode('g',{transform:'translate('+x+' '+y+') scale('+(side>0?.76:1)+')'},g);
          path('M-17 -23Q0 -42 17 -23L20 24Q0 45 -20 24Z',1.8,1,dark);
          path('M-17 -22Q0 -5 17 -22M-17 -16Q0 0 17 -16M-19 15Q0 36 19 15M-19 20Q0 41 19 20M-12 -13L-13 20M-4 -8V24M5 -8V24M12 -13L13 20',1.4);
          g=base;
        }
        break;
      }
      case 'great-sign':{
        // Bulbs, star and a travelling arrow, without the Holiday Inn wordmark.
        path('M286 281L303 74H326L332 281M298 281L311 77M322 77L324 281M278 281H342M286 273H332',2.1);
        path('M254 108L434 90L427 177L254 168ZM260 113L428 97L421 170L260 163Z',1.7,.99,dark);
        path('M282 177H445V229H282ZM288 183H439V223H288Z',1.8,1,dark);
        // A hand-lettered invitation on the reader board.
        path('M302 196C297 184 290 196 296 199Q303 202 310 192Q300 232 320 196Q316 229 334 191C338 184 325 195 337 202Q341 205 346 201C345 196 332 207 337 212Q342 216 351 204C371 178 352 188 350 207Q347 220 362 203C373 192 372 207 367 204C357 209 363 221 378 203C368 216 382 219 384 205C384 197 375 205 385 206Q391 207 396 201L391 214Q403 195 403 203L399 214Q413 194 410 205C405 221 424 203 421 201C416 197 408 217 423 212L431 207',1.8,1);
        path('M320 219Q373 213 418 217',1,.76);
        path('M302 78C424 46 492 83 448 136C432 156 376 154 326 150L330 164L254 142L328 115L325 130C455 146 481 56 302 78Z',2.3,1,dark);
        path('M303 78C440 49 477 88 440 127Q421 145 321 140L322 155L270 141L320 123L319 130',1.25,.89);
        times(15,i=>ellipse(284+i*10,141-(i/14)**6*12,1.9,1.9,.99,foil));
        for(const [x,y] of [[431,124],[439,118],[446,109],[449,99],[448,89],[443,80],[434,74],[425,70]])ellipse(x,y,1.7,1.7,1,foil);
        const star=(x,y,r)=>path(Array.from({length:16},(_,i)=>(i?'L':'M')+at(x,y,i%2?r*.24:i%4?r*.67:r,i*22.5)).join('')+'Z',1.8,1,dark);
        star(312,61,43);star(312,61,25);
        ellipse(312,61,4,4,1,foil);
        break;
      }
      case 'pool':{
        // A striped parasol, polished handrails and their reflections.
        path('M367 48V35M367 109V178M373 108V178M220 177H483M216 183H482M394 171L385 164H355L346 171ZM226 194H480',1.6);
        path('M243 104Q367 -8 481 104Q459 124 437 105Q405 125 368 105Q333 126 300 105Q272 125 243 104Z',2.2,1,dark);
        for(let i=-5;i<=5;i++){
          const x=367+i*22.5;
          path('M367 48Q'+(367+i*15)+' 58 '+x+' 101',i%3===0?1.85:1.1);
        }
        path('M243 104Q307 94 368 102Q420 94 481 104M300 105Q321 51 367 48Q416 53 437 105',1.6);
        for(const x of [275,340]){
          path('M'+(x-19)+' 181v-26c0 -31 39 -31 39 6v68h-7v-68c0 -26 -25 -26 -25 -6v26Z',1.7,1,dark);
          ellipse(x-15.5,181,8,2,.84);
        }
        for(const y of [201,216])path('M295 '+y+'h58v4h-58z',1.35);
        times(8,i=>{
          const y=235+i*6;
          path('M'+(216+7*(i%3))+' '+y+'q15 -5 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0',i%3?1:1.55,.95-i*.08);
        });
        path('M235 214h23m16 15h40m22 0h39m19 -23h70m-94 12h41m13 0h34',1.3);
        break;
      }
      case 'lanterns':{
        // Five strings of faceted lights in the lobby of The Okura Tokyo.
        const base=g;
        for(const [x,bottom,s] of [[249,129,.58],[454,161,.59],[289,219,.75],[410,236,.78],[349,276,1]]){
          g=svgNode('g',{transform:'translate('+x+' '+bottom+') scale('+s+')'},base);
          path('M-2 -450V-214M2 -450V-214M-6 -213H6V-206H-6Z',1.45);
          times(5,i=>{
            const chain=g;
            g=svgNode('g',{transform:'translate(0 '+(-187+41*i)+')'},g);
            path('M-9 -20H9L22 -7V8L9 20H-9L-22 8V-7ZM-22 -7L-11 -4L0 -13L11 -4L22 -7M-11 -4L-7 10H7L11 -4M-7 10L-22 8M7 10L22 8M0 -13L-9 -20M0 -13L9 -20M-7 10L-9 20M7 10L9 20',1.6,1);
            path('M0 -9L7 -3L4 6H-4L-7 -3Z',1,.54,foil);
            path('M-17 -9L-10 -16M-14 -8L-8 -14M17 1L15 6M20 -3L18 6',1.1,.86);
            g=chain;
          });
          path('M-7 -3H7V1H-7ZM0 1V7',1.65);
        }
        break;
      }
      case 'moon-bamboo':{
        // A waning moon above bamboo illuminations in Takanawa.
        path('M352 26C274 44 287 142 367 140C339 160 295 149 275 119C244 72 285 16 352 26Z',2.1,1);
        path('M333 28C273 44 272 130 348 144M322 29C264 48 268 126 336 147M308 31C260 56 266 119 318 145',1.1,.89);
        path('M371 172Q392 81 459 37M401 95Q423 65 445 73M403 97Q399 73 413 45M382 134Q410 98 446 103',1.5,.97);
        for(const [x,y,angle,len] of [[407,70,-24,46],[419,79,70,40],[428,73,89,35],[433,56,-2,33],[403,113,112,45],[414,107,76,41],[390,148,110,58],[388,133,42,48]]){
          const q=path('M0 0Q-15 -12 0 -'+len+'Q6 -19 0 0ZM0 0Q-5 -16 0 -'+len,1.24,.95);
          q.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
        }
        const base=g;
        for(const [x,y,r,h,tilt] of [[263,191,23,61,-32],[338,149,36,126,-38],[416,202,27,55,-36]]){
          g=svgNode('g',{transform:'translate('+x+' '+y+')'},base);
          const s=Math.tan(tilt*Math.PI/180),a=-r*s;
          path('M-'+r+' '+a+'v'+(h-a)+'q'+r+' 13 '+(2*r)+' 0V-'+a+'Q0 12 -'+r+' '+a+'Z',1.8,1,dark);
          const top=svgNode('g',{transform:'skewY('+tilt+')'},g);
          for(const z of [0,4])svgNode('ellipse',{cx:0,cy:0,rx:r-z,ry:z?8:12,fill:dark,'stroke-width':1.6},top);
          for(const dy of [-6,-2])path('M-'+r+' '+(h+dy)+'q'+r+' 13 '+(2*r)+' 0',1.6);
          for(const dx of [3,6])path('M'+(r-dx)+' '+(12-a+dx)+'V'+(h-6)+'M'+(dx-r)+' '+(a+6)+'V'+(h-6),1.1,.68);
          for(let i=0;i<6;i++){
            const X=(i-2.5)*r*.27;
            for(let j=0;j<12;j++){
              const Y=23+j*9+X*s+(i%2)*4;
              if(Y<h-6)ellipse(X,Y,(i+j)%3?1.25:2.55,(i+j)%3?1.25:2.55,.98,foil);
            }
          }
        }
        break;
      }
      case 'crossing':{
        // Five sets of zebra stripes, seen from the hotel above Shibuya.
        const base=g;
        g=svgNode('g',{transform:'translate(350 152) rotate(-16)'},base);
        for(const r of [111,116,121])ellipse(0,0,r,r,.86);
        const dial=g;
        for(const angle of [0,90,180,270]){
          g=svgNode('g',{transform:'rotate('+angle+')'},dial);
          times(11,i=>{
            const x=-52+10*i;
            path('M'+x+' -89h4v29h-4Z',.8,.89,foil);
          });
          path('M-53 -96H54M-50 -53H47',1.45);
          for(const dx of [-14,14])path('M'+dx+' -102v-6m-2 3h4',1.3);
        }
        g=svgNode('g',{transform:'rotate(-45)'},dial);
        times(15,i=>path('M'+(-73+10*i)+' -17h5v34h-5Z',.8,.98,foil));
        for(const y of [-22,22])path('M-68 '+y+'H68',1.5);
        g=base;break;
      }
      case 'azie':{
        // A free musical flourish for the live sets in the atrium at azie.
        times(5,i=>{
          const y=103+i*12;
          path('M183 '+(y+57)+'C252 '+(y-28)+' 335 '+(y+114)+' 495 '+(y-50),1.25,.91);
        });
        g=svgNode('g',{transform:'translate(288 157) rotate(-9)'},g);
        path('M-15 32C-51 -7 23 -36 34 12C46 61 -43 77 -52 23C-62 -33 43 -62 18 -120C-1 -113 -11 -84 -5 -53L13 80Q14 115 -16 110C-33 107 -34 85 -20 82C-7 79 -2 96 -16 104C0 109 10 97 7 79L-12 -53Q-21 -113 17 -133C59 -72 -59 -12 -44 25C-27 68 38 52 28 15C21 -14 -21 -1 -15 32Z',1.6,.96,dark);
        path('M-4 -60Q-8 -90 15 -115M-47 4Q-41 -11 -17 -36M-29 48Q-3 62 20 43M-21 7Q-12 -5 4 0',1.7);
        path('M65 5V-62L131 -86V-19M65 -52L131 -76M65 -48L131 -72M70 1V-49M136 -22V-88L131 -86',2.1);
        for(const [x,y] of [[56,6],[122,-18]]){
          ellipse(x,y,14,9,1,dark).setAttribute('transform','rotate(-17 '+x+' '+y+')');
          ellipse(x,y,9,5,1,foil).setAttribute('transform','rotate(-17 '+x+' '+y+')');
        }
        break;
      }
      case 'egg-chair':{
        // The enveloping seat and star-shaped foot of the chair in room 606.
        ellipse(353,260,105,13,.61);ellipse(353,260,82,9,.63);
        path('M343 196L342 239L286 255V259L347 250L375 267H384L363 248L417 253V249L359 237V196Z',1.9,1,dark);
        path('M349 208V239L358 244L403 250M353 210V236M290 256L347 243L377 264',1.55);
        path('M279 135C288 103 253 44 328 30C410 11 446 67 431 126C441 116 454 127 447 148C429 203 389 223 335 211C278 200 238 147 250 123C259 108 267 128 279 135Z',2.35,1,dark);
        path('M279 135C303 158 345 163 377 138C390 128 402 103 410 119C418 139 381 159 386 183C393 213 437 171 444 142M251 123C267 156 290 152 313 166C344 180 353 210 383 207M264 161C294 188 334 204 370 206',1.6);
        path('M282 136C290 103 264 49 328 35C397 20 424 68 404 115M292 145Q328 130 379 138M286 152Q301 144 365 153',1.5);
        times(9,i=>path('M'+(280+i*5)+' '+(174+i*2)+'Q'+(305+i*6)+' '+(189+i)+' '+(349+i*3)+' '+(201+i*.5),.93,.8));
        times(7,i=>path('M'+(402+i*3)+' '+(54+i*5)+'Q'+(423+i*3)+' 101 '+(399+i*4)+' '+(113+i*5),1,.83));
        path('M323 42Q299 49 294 75M323 47Q307 53 299 71M435 127Q438 144 414 163M436 144L428 157',1.2);
        break;
      }
      case 'harbour-dome':{
        // Mumbai's waterfront landmark seen in elevation.
        const x=353;
        path('M353 20V44M341 48Q353 25 365 48ZM340 51H366V67H340ZM336 68H370V73H336ZM345 52V66M350 52V66M356 52V66M361 52V66',1.75);
        ellipse(x,32,2.3,2.3,1,foil);
        path('M277 163C273 105 323 92 336 73H370C383 92 433 105 429 163ZM273 163H433V171H273ZM277 176H429V236H277ZM266 236H440V244H266Z',2.05);
        for(let i=-6;i<=6;i++){
          const t=Math.sin(i*Math.PI/14);
          path('M'+(x+t*17)+' 73C'+(x+t*31)+' 92 '+(x+t*77)+' 106 '+(x+t*75)+' 163',i%2?1.7:1);
        }
        for(const y of [154,158,166,228,232,241,249,259,263,276])path('M'+(y>245?213:278)+' '+y+'H'+(y>245?490:428),1.1);
        times(7,i=>{
          const cx=x+(i-3)*21;
          path(arch(cx,193,9,227)+arch(cx,194,6,227)+'M'+cx+' 189V227',1.3);
          ellipse(cx,210,5.5,6,.9);
        });
        for(const dx of [-107,107]){
          const cx=x+dx;
          path('M'+cx+' 151v19q-24 15 -14 25h28q10 -10 -14 -25M'+(cx-19)+' 197h38v4h-38ZM'+(cx-14)+' 202v46h28v-46',1.55);
          path(arch(cx,214,9,246)+arch(cx,214,5,246),1.25);
        }
        times(12,i=>path(arch(229+i*22,271,8,276),1.15));
        break;
      }
      case 'airliner':{
        // A twin-engine airliner on a climbing turn, an allusion to Pan Am.
        path('M282 258C175 169 240 53 357 52C430 51 470 117 448 183C426 246 384 255 332 258',1.55,.93).setAttribute('stroke-dasharray','4 6');
        g=svgNode('g',{transform:'translate(345 148) rotate(38)'},g);
        const mid=g;
        for(const dir of [-1,1]){
          g=svgNode('g',{transform:'scale('+dir+' 1)'},mid);
          path('M8 -37L119 -8Q130 -5 124 7L10 19ZM7 85L41 101Q46 107 41 112L5 110Z',2,1,dark);
          path('M13 -32L118 -5M13 10L123 2M18 15L119 6M74 7V12M15 98L40 107M57 -15L59 12M80 -13L82 5M104 -7L105 4',1.22);
          path('M38 -44Q48 -54 58 -44L56 -9Q55 0 48 7Q41 0 40 -9Z',1.8,1,dark);
          path('M39 -39H57M40 -35H56M42 -32L45 -5M53 -32L51 -5M24 -52Q38 -58 48 -52Q58 -46 72 -52Q58 -55 48 -52Q38 -49 24 -52Z',1.5);
          ellipse(48,-51,3,4,1,foil);
          path('M0 -116C11 -115 16 -98 16 -67Q16 43 6 109Q6 117 0 121',2.3,1,dark);
          path('M2 -94L11 -88L12 -81L2 -86ZM9 -74L10 7Q10 47 3 95M2 78L2 110',1.4,.98);
          times(11,i=>ellipse(12-i*.19,-69+9*i,1.1,2.25,.99,foil));
        }
        break;
      }
      case 'winter-garden':{
        // From below, the glass roof of the Hôtel Hermitage reads as a rosette.
        const cx=357,cy=148;
        const ring=r=>ellipse(cx,cy,r,r,.94);
        for(const r of [7,14,18,22,56,61,89,92,109,114,119])ring(r);
        times(16,i=>{
          const a=i*22.5;
          ray(cx,cy,14,114,a,1.8);ray(cx,cy,22,109,a+2,.9);
          ray(cx,cy,92,109,a+11.25,1.1);
          const pt=(r,d=0)=>at(cx,cy,r,a+d);
          path('M'+pt(24,1)+'Q'+pt(48,9)+' '+pt(56,11.25)+'Q'+pt(41,15)+' '+pt(24,21)+'M'+pt(61,1)+'Q'+pt(80,2)+' '+pt(89,11.25)+'Q'+pt(80,21)+' '+pt(61,21),1.2,.9);
          path('M'+pt(93,1)+'Q'+pt(101,12)+' '+pt(109,11.25)+'Q'+pt(101,10)+' '+pt(93,21),1.25);
          const [x,y]=pt(75,11.25).split(' ');
          ellipse(x,y,4,4,.91,foil);
        });
        ellipse(cx,cy,3,3,.99,foil);break;
      }
      case 'pavilion':{
        // Stylised tiled roof and sweeping eaves, not an official marque.
        for(let i=0;i<7;i++){
          path('M216 '+(157+i*4)+'Q295 '+(144+i*2)+' 366 '+(64+i*3)+'Q441 '+(144+i*2)+' 522 '+(157+i*4),i===0?2.1:.85,.93);
        }
        path('M238 193H495M249 184H483M260 303V193M478 303V193M304 303V193M437 303V193M357 303V193M385 303V193',1.3);
        times(10,i=>path('M'+(255+i*25)+' 177Q'+(281+i*17)+' 142 366 64',.85,.78));
        path('M226 303H509M240 309H495M277 223H462M277 229H462',1.1);break;
      }
      case 'banyan':{
        // Botanical silhouette, drawn as the spreading canopy and aerial roots.
        path('M374 305Q382 250 377 195T378 106M387 305Q387 244 385 196T394 104',2.2,.97);
        const limbs=[[378,198,260,120],[380,179,493,111],[382,149,304,70],[386,143,446,64],[379,120,374,38],[383,207,485,179],[381,221,253,179]];
        for(const [x,y,ex,ey] of limbs){
          path('M'+x+' '+y+'Q'+((x+ex)/2)+' '+(ey+18)+' '+ex+' '+ey,2,.91);
          for(let k=0;k<5;k++){
            const t=.34+k*.15,a=x+(ex-x)*t,b=y+(ey-y)*t;
            path('M'+a+' '+b+'q'+(ex>x?30:-30)+' -28 '+(ex>x?58:-58)+' -12',.8,.82);
            ellipse(a+(ex>x?40:-40),b-17,13,4,.72);
          }
        }
        for(const [x,y] of [[260,120],[493,111],[304,70],[446,64],[253,179],[485,179]])times(6,i=>path('M'+(x+i*4-12)+' '+(y+4)+'q'+(i%2?7:-7)+' 52 '+(i%2?0:-4)+' '+(270-y),.75,.56));
        path('M303 305Q379 291 461 305',1.3,.86);break;
      }
      case 'mist':{
        ellipse(320,75,26,26,.9,foil);
        times(6,i=>ellipse(320,75,31+5*i,31+5*i,.48-i*.048));
        const sets=['M140 168Q216 78 269 123T391 106T542 107','M136 190Q223 215 327 145T517 134','M178 273Q269 141 343 191T556 152','M160 311Q265 220 351 227T530 181'];
        sets.forEach((d,j)=>{
          path(d+'V370H84Z',1.5,1,dark);
          times(13,i=>{const q=path(d,i===0?1.8:.95,.91-i*.045);q.setAttribute('transform','translate('+((j%2?-1:1)*i*1.8)+' '+(i*5.9)+')')});
        });break;
      }
      case 'room-key':{
        // A freestanding brass room key, finished with a pierced bow and a silk cord.
        const card=g,defs=g.ownerSVGElement.querySelector('defs');
        const goldId=defs.firstElementChild.id+'-brass';
        const grad=svgNode('linearGradient',{id:goldId,gradientUnits:'userSpaceOnUse',x1:-55,y1:170,x2:59,y2:4},defs);
        for(const [at,color] of [[0,'#c6995c'],[.16,'#fff0b9'],[.36,foil],[.59,'#c49354'],[.78,'#fff1ce'],[1,foil]]){
          svgNode('stop',{offset:at,'stop-color':color},grad);
        }
        const brass='url(#'+goldId+')';
        g=svgNode('g',{transform:'translate(376 91) rotate(41)',stroke:brass},card);
        // Wards, barrel, collars and shoulder.
        path('M-5 62H5L4 233Q0 237 -4 233Z',1.7,1,dark);
        path('M-3 74V230M1 74V230',1.5,.93);
        path('M5 184H34V196H24V203H34V223H20V215H14V223H5Z',2,1,dark);
        path('M8 188H30V192H19V207H30V219H24V211H10V220M8 191V207H15V195H10M28 211V216',1.35,.9);
        for(const [y,r,h] of [[48,9,5],[55,12,4],[61,10,4],[67,7,4],[78,6.5,2],[172,6.5,2],[177,7,3],[226,6,2]]){
          svgNode('rect',{x:-r,y,width:r*2,height:h,rx:1.5,fill:brass,'stroke-width':.6},g);
        }
        path('M-19 35Q-8 40 -6 48H6Q8 40 19 35Z',1,1,brass);
        // Four pierced lobes with an eight-petal rosette in the centre.
        const bow='M0 -56C16 -56 24 -45 24 -29Q24 -24 30 -24C45 -24 56 -15 56 0C56 16 45 24 30 24Q24 24 24 30C24 43 12 50 0 50C-12 50 -24 43 -24 30Q-24 24 -30 24C-45 24 -56 16 -56 0C-56 -15 -45 -24 -30 -24Q-24 -24 -24 -29C-24 -45 -16 -56 0 -56Z';
        path(bow,2.6,1,dark);
        path(bow,1.4,.98).setAttribute('transform','scale(.907)');
        const head=g;
        times(4,i=>{
          g=svgNode('g',{transform:'rotate('+(i*90)+')'},head);
          path('M0 -20C-29 -41 -6 -51 0 -37C6 -51 29 -41 0 -20Z',1.45,.98);
          path('M0 -22L-3 -31 0 -36 3 -31Z',.6,.93,brass);
          path('M14 -14Q19 -16 20 -21Q13 -21 14 -14Z M14 -14Q16 -19 21 -20Q21 -13 14 -14Z',1,.94,brass);
        });
        g=head;
        ellipse(0,0,19,19,1,dark);ellipse(0,0,16.5,16.5,.95);
        times(8,i=>path('M0 -3C-10 -12 0 -21 0 -3Z',1,.96,brass).setAttribute('transform','rotate('+(i*45)+')'));
        ellipse(0,0,2.8,2.8,1,brass);
        // Loop and cord curving off the upper right edge.
        ellipse(0,-56,5,10,1);
        g=svgNode('g',{stroke:brass},card);
        for(let i=-1;i<=1;i++){
          const cord=path('M418 42 C447 17 469 40 448 76 S413 120 423 147',i===0?1.5:.9,.91);
          cord.setAttribute('transform','translate('+(i*2)+' '+(i*.95)+')');
        }
        g=svgNode('g',{transform:'translate(426 154) rotate(-21)',stroke:brass},card);
        ellipse(0,-6,7,8,1,dark);
        for(let i=1;i<=2;i++)ellipse(0,-6,i*2.3,7,.75);
        path('M-5 1L-10 13Q0 17 10 13L5 1Z',1.1,.96,brass);
        times(17,i=>{
          const f=(i-8)/8;
          path('M'+(f*8)+' 15 C'+(f*11)+' 27 '+(-19+12*f)+' 46 '+(-14+18*f)+' '+(72+Math.cos(f*2.3)*4),i%4===0?1.6:.85,.89);
        });
        g=card;break;
      }
      case 'leaf':{
        // Asymmetrical, notched ginkgo leaves from the avenue at Jingu Gaien.
        const base=g;
        for(const [x,y,s,angle] of [[351,217,.98,-24],[388,234,.54,37]]){
          g=svgNode('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+s+')'},base);
          const tip=i=>at(0,0,146-5*Math.cos(i*.49)-2*Math.cos(i*1.74)-33*Math.exp(-((i-28)**2)/5),-142+i*1.82);
          let outline='M0 0Q-15 -56 '+tip(0);
          times(56,i=>{
            outline+='L'+tip(i+1);
            const d=(i-28)/28;
            path('M0 0Q'+(d*14)+' -54 '+tip(i+1),i%4===0?1.55:.82,.93);
          });
          path(outline+'Q16 -56 0 0Z',1.8,1);
          path('M0 0Q5 42 -34 92M-3 -8Q1 41 -39 92',1.55);
        }
        break;
      }
      case 'fan':{
        const x=363,y=217;
        times(24,i=>{
          const a=-154+i*5.35,r=143+(i%2)*5;
          const from=at(x,y,23,a),end=at(x,y,r,a);
          path('M'+from+'L'+end,i%2===0?1.8:.8,.95);
          path('M'+from+'L'+end+'A143 143 0 0 1 '+at(x,y,r,a+5.35)+'L'+at(x,y,23,a+5.35)+'Z',.6,i%2?.06:.22,foil);
        });
        ellipse(x,y,6,6,.88,foil);
        for(const r of [24,29,36,114,122,136])path('M'+at(x,y,r,-154)+'A'+r+' '+r+' 0 0 1 '+at(x,y,r,-26),1.4);
        break;
      }
      case 'tower':case 'sail':{
        times(33,i=>{
          const f=i/32;
          const d=kind==='sail'?'M460 265Q'+(94+345*f)+' '+(143+26*f)+' 398 22':'M'+(249+226*f)+' 313Q'+(351+46*f)+' 162 '+(343+48*f)+' 32';
          path(d,i%8===0?2:.83,.87);
        });
        if(kind==='sail')path('M393 10L462 277M221 269H497M379 67H447M455 246L385 275',2);
        else path('M343 32L365 69 391 32M210 283L333 256 538 296',1.8);
        break;
      }
      case 'globe':{
        const globe=g;
        const section=svgNode('g',{transform:'rotate(28 396 149)'},g);g=section;
        ellipse(396,149,136);ellipse(396,149,141);
        times(10,i=>ellipse(396,149,14+i*13.4,136,.8));
        times(17,i=>{let y=(i-8)*15,dx=Math.sqrt(136**2-y**2);path('M'+(396-dx)+' '+(149+y)+'q'+dx+' '+(.43*y)+' '+2*dx+' 0',.9)});
        g=globe;
        const route='M288 187Q280 70 383 73M288 187Q361 38 447 109M288 187Q355 130 374 205';
        path(route,5,.82).setAttribute('stroke',dark);
        path(route,1.95,1);
        for(const [x,y] of [[288,187],[383,73],[447,109],[374,205]]){
          ellipse(x,y,6,6,1,dark);ellipse(x,y,2.5,2.5,1,foil);
        }
        break;
      }
      case 'porcelain':{
        // A fine china cup with a pierced handle, fluted bowl and a scalloped band.
        g=svgNode('g',{transform:'translate(-5 5) scale(1 .98)'},g);
        const cx=338;
        ellipse(cx,228,125,16,.94);
        ellipse(cx,227,113,12,.81);
        ellipse(cx,226,74,8,.85);
        path('M213 227C231 264 446 264 463 227M224 234C257 257 425 257 453 234',1.65,.98);
        path('M300 208Q306 218 295 223C298 235 378 235 381 223Q370 218 376 208Z',1.9,1,dark);
        path('M299 221Q338 233 377 221M302 217Q338 227 374 217',1.4,.95);
        path('M416 142C438 111 474 132 459 160C450 177 424 171 404 197Q397 202 390 196M419 146C439 125 459 133 453 151C447 168 411 164 405 185',2.15,.97);
        path('M423 145C454 119 456 152 441 154C434 156 433 149 438 147M396 196Q413 176 435 171',1.3,.98);
        path('M249 126C253 193 287 216 338 216C389 216 423 193 427 126Q338 110 249 126Z',2,.99,dark);
        ellipse(cx,127,89,9,1,dark);ellipse(cx,128,83,5.6,.96);
        path('M253 137Q338 156 423 137M255 141Q338 160 421 141M261 162Q338 181 415 162M262 166Q338 185 414 166',1.4,.94);
        times(13,i=>{
          const x=260+13*i,y=160-9*((x-cx)/82)**2;
          path('M'+(x-6)+' '+y+'q6 -1 6 -7q0 6 6 7q-6 1 -6 7q0 -6 -6 -7Z',1,.96);
          ellipse(x,y,1.6,1.6,1,foil);
        });
        times(25,i=>{
          const t=(i-12)/12,dx=t*74;
          path('M'+(cx+dx)+' '+(178-8*t*t)+'Q'+(cx+dx*.85)+' 199 '+(cx+dx*.38)+' 211',i%3===0?1.45:.8,.84);
        });
        // Rising tea steam, in three independently curved ribbons.
        for(const [x,y,h,w] of [[305,114,62,15],[333,111,91,22],[363,114,66,16]]){
          times(5,i=>path('M'+x+' '+y+'C'+(x+w+i*5)+' '+(y-h*.4)+' '+(x-w-i*3)+' '+(y-h*.69)+' '+(x+7+i*2)+' '+(y-h+i*1.9),i===0?1.4:.85,.92-i*.14));
        }
        break;
      }
      case 'quill':{
        // Paired barbs diverge from a tapered rachis. The pen line trails into a flourish.
        path('M199 246C242 213 211 294 275 257S254 219 231 249S247 293 316 254Q361 227 374 250T449 242',1.6,.87);
        path('M289 250C329 183 408 134 443 28C421 119 337 192 294 250L287 257Z',1.5,.98);
        const A=[290,248],B=[329,185],C=[413,130],D=[443,28];
        const point=t=>{
          const u=1-t;
          return [0,1].map(k=>u*u*u*A[k]+3*u*u*t*B[k]+3*u*t*t*C[k]+t*t*t*D[k]);
        };
        const strand=(t,sign,gap)=>{
          const [x,y]=point(t);
          const f=(t-.115)/.885,curve=Math.pow(Math.sin(Math.PI*f),.76)*(1.14-.35*f);
          const width=(sign===1?46:51)*curve*gap;
          const dx=sign*width*.8,dy=sign*width*.6;
          const rise=curve*(55+f*38)*(1-f*.65);
          const ex=x+dx+rise*.36,ey=y+dy-rise*.85;
          path('M'+x+' '+y+'Q'+(x+dx*.92+rise*.1)+' '+(y+dy*.94-rise*.12)+' '+ex+' '+ey,1.2,.92);
          return [ex,ey];
        };
        for(const side of [-1,1]){
          const gaps=side===1?[8,23,24,40]:[12,13,32,49];
          let d='';
          times(60,i=>{
            const t=.12+i*(.88/59);
            const r=gaps.includes(i) ? .51 : gaps.includes(i-1) ? .76 : 1;
            const [x,y]=strand(t,side,r);
            d+=(i===0||r!==1||gaps.includes(i-2)?'M':'L')+x+' '+y;
          });
          path(d,1.15,.82);
        }
        break;
      }
    }
  }
  function mix(a,b,f) {
    return [0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
  }
  function pass(p,index=p.featured) {
    const icon=box('span','pass pass-'+p.id);
    icon.setAttribute('aria-hidden','true');
    const level=p.tiers[index].name;
    const [mark,sub,main,shadow,kind,type]=editions[p.id]||[p.name,'', '29584b','0e2827','',2];
    const rank=(index+1)/p.tiers.length;
    const tint=index===0?'':/gold|topaz/i.test(level)?'bf8743':/silver|platinum|titanium|sterling/i.test(level)?'919fae':/sapphire/i.test(level)?'143389':/ruby|紅寶石/i.test(level)?'a33244':/bronze/i.test(level)?'c57149':/black|onyx/i.test(level)?'181720':'';
    const foil='f3d18b';
    const pigment=mix(main,tint||'adc5c2',tint ? .50 : .20*(1-rank));
    const base=mix(shadow,tint||'779e96',tint ? .14 : .15*(1-rank));
    const id='edition-'+(++uid)+'-';
    const svg=svgNode('svg',{viewBox:'0 0 480 300','aria-hidden':'true',focusable:'false'},icon);
    const defs=svgNode('defs',{},svg);
    function paint(key,colors,x2='100%',y2='65%'){
      const grad=svgNode('linearGradient',{id:id+key,x2,y2},defs);
      for(const [pos,color,opacity=1] of colors)svgNode('stop',{offset:pos,'stop-color':'#'+color,'stop-opacity':opacity},grad);
      return 'url(#'+id+key+')';
    }
    const metalPaint=paint('edges',[[0,'bd8e47'],[.22,foil],[.39,'fff1c1'],[.52,'dfb465'],[.68,'ffebb1'],[.83,'cf9f54'],[1,'fff0bd']]);
    const bg=paint('ground',[[0,pigment],[.56,base],[1,mix(pigment,base,.47)]]);
    const glint=paint('silk',[[0,'ffffff',.02],[.21,'ffffff',.008],[.37,'ffffff',.10],[.48,'ffffff',.01],[.8,'ffffff',.0],[1,foil,.12]],'100%','22%');
    const bleed=['mist','globe','sail','banyan','tower','pavilion','atrium','pool'].includes(kind);
    const v=paint('veil',[[0,base],[.22,base,.96],[.39,base,bleed ? .92 : .29],[.53,base,bleed ? .22 : 0],[.71,base,0]],'100%','0%');
    const panel=fill=>svgNode('rect',{width:480,height:300,fill},svg);
    panel(bg);
    const art=svgNode('g',{fill:'none',stroke:metalPaint,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
    // Use card coordinates for foil so that fine, horizontal lines also reflect it.
    const grad=defs.firstElementChild;
    grad.setAttribute('gradientUnits','userSpaceOnUse');
    grad.setAttribute('spreadMethod','reflect');
    grad.setAttribute('x1','169');grad.setAttribute('x2','485');grad.setAttribute('y2','208');
    art.setAttribute('data-art',kind);
    engrave(art,kind,'#'+foil,'#'+base);
    panel(v);panel(glint);
    svgNode('rect',{x:10,y:10,width:460,height:280,rx:11,fill:'none',stroke:'#'+foil,'stroke-opacity':.44,'stroke-width':.83},svg);
    function textLine(txt,y,size,spacing,serif,weight,color){
      const el=svgNode('text',{x:33,y,fill:color,'font-family':serif?'Georgia, Times New Roman, Noto Serif TC, serif':'Arial, Helvetica Neue, sans-serif','font-size':size,'letter-spacing':spacing,'font-weight':weight},svg);
      el.textContent=txt;return el;
    }
    const short=mark.length<6;
    const size=type===2?(mark.length>12?26:short?39:34):mark.length>10?20:mark.length>6?23:31;
    textLine(mark,65,size,type===2?-.45:short?3.5:2.3,type===2,type===2?500:600,'#fffaf1');
    textLine(sub,91,sub.length>16?12.5:sub.length>10?14:16,sub.length>16?1.9:sub.length>10?2.5:3.5,false,500,'#'+foil);
    const n=p.tiers.length;
    for(let j=0;j<n;j++) {
      svgNode('path',{d:'M'+(34+j*15)+' 207l4 -4 4 4 -4 4Z',stroke:'#'+foil,fill:j<=index?'#'+foil:'none','stroke-width':1.05,opacity:j<=index?1:.53},svg);
    }
    const tierText=textLine(level,256,level.length>14?26:level.length>10?30:34,.18,true,400,'#fffdf6');
    if(level.length>14){
      tierText.setAttribute('textLength',193);
      tierText.setAttribute('lengthAdjust','spacingAndGlyphs');
    }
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
  function buildDetail(p,initialTier) {
    const body = box('div','detail');
    const intro = box('div','intro');
    intro.append(box('span',null,p.kind+'　·　'+p.period));
    const compare = action('用此會籍比較','small-compare',() => openCompare(compare,p,Number(tierPicker.value)));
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
      item.preferred=i;
      paintCard(item,p,i);
      [...rows.rows].forEach((r,k)=>r.classList.toggle('chosen',i===k));
      facts.replaceChildren();
      for (const [key,label] of Object.entries(columns)) {
        facts.append(box('dt',null,label),box('dd',null,p.tiers[i][key]||'—'));
      }
    }
    const tierPicker=selector(p.name+' 會籍等級',p.tiers.map((t,i)=>[i,t.name]),initialTier,v=>{
      const item=cards.get(p.id);
      item.manual=Number(v);
      highlight(item.manual);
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
    function choose(i) {
      tierPicker.value=i;
      choice.lastChild.textContent=p.tiers[i].name;
      highlight(i);
    }
    const bar=box('div','choose');
    const choice=wrapPicker(tierPicker);
    bar.append(box('span',null,'選擇會籍'),choice,compare);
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
      const link=box('a','group-link','查看集團與品牌 →');
      link.href='brands.html?group='+encodeURIComponent(p.groups[0]);
      foot.append(link);
    }
    const help=box('div','footnote','「—」表示未列為該級固定禮遇。升等、酒廊及延遲退房請一併核對下方限制。');
    if(p.artwork)body.append(artStory(p));
    body.append(intro,bar,matrix,single,help);
    if(p.changes?.length)body.append(changes(p));
    body.append(conditions(p),terms(p),foot);
    choose(initialTier);
    return {body,choose};
  }
  function paintCard(card,p,i){
    if(card.head.dataset.tier===String(i))return;
    card.head.firstElementChild.replaceWith(pass(p,i));
    card.head.dataset.tier=i;
    card.head.setAttribute('aria-label',p.name+' · '+p.owner+' · '+p.tiers[i].name+' · 會籍權益');
  }
  function makeCard(p) {
    const root=box('details','program');
    root.id=p.id;
    const head=box('summary','plan-head');
    const label=box('span','plan-label');
    label.append(box('span','name',p.name),box('span','owner',p.owner));
    const brief=box('span','brief',p.summary);
    const kind=box('span','plan-meta');
    kind.append(box('span','type',p.kind),box('span','tier-count',p.tiers.length>1?p.tiers.length+' 個等級':'單一會籍'));
    const matched=box('span','matched');
    const arrow=box('span','arrow');
    arrow.setAttribute('aria-hidden','true');
    head.append(box("span"),label,brief,kind,arrow);
    label.append(matched);
    root.append(head);
    const record={root,matched,head,detail:null,preferred:p.featured,manual:p.featured,
      ensure() {
        if (!this.detail) {
          this.detail=buildDetail(p,this.preferred);
          this.root.append(this.detail.body);
        }
      }};
    head.addEventListener('click',()=>record.ensure());
    paintCard(record,p,p.featured);
    root.addEventListener('toggle',()=>{
      if(root.open)record.ensure();
      if(root.open&&$('list').classList.contains('gallery')){
        requestAnimationFrame(()=>{if(root.open&&!root.hidden&&!$('catalogue').hidden)root.scrollIntoView({block:'start'})});
      }
    });
    cards.set(p.id,record);
    return root;
  }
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
        card.detail?.choose(display);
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
    if(!$('comparison').hidden) closeCompare();
    reset();
    card.ensure();
    card.root.open=true;
    requestAnimationFrame(()=>card.root.scrollIntoView({block:'start'}));
  }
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
    lastTrigger=trigger;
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
  function closeCompare() {
    $('comparison').hidden=true;
    $('catalogue').hidden=false;
    lastTrigger?.focus({preventScroll:true});
    (lastTrigger?.closest('.program')||$('catalogue')).scrollIntoView({block:'start'});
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
      const r=await fetch('data/memberships.json',{cache:'no-cache'});
      if(!r.ok)throw Error('membership data');
      plans=currentPlans(await r.json());
      if(!Array.isArray(plans)||!plans.length)throw Error('membership format');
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
      $('back').addEventListener('click',closeCompare);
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
