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
  function terms(p) {
    const section = box('div','terms');
    const list = box('ul');
    for (const note of p.notes) list.append(box('li',null,note));
    section.append(box('strong',null,'訂房前留意'), list, reference(p));
    return section;
  }
  // Original linework for the guide. There are no account or authentication fields.
  const editions={
    bonvoy:['MARRIOTT','BONVOY','342e31','140f16','d7ad83','spire',1],
    honors:['Hilton','HONORS','144d86','051938','9edbf8','facet',2],
    hyatt:['WORLD OF','HYATT','225454','092532','ecd39b','ridge',1],
    ihg:['IHG','ONE REWARDS','974124','391716','ffc890','arcade',2],
    accor:['ALL','ACCOR','343762','10142d','dbc5ff','paris',1],
    'shangri-la':['Shangri-La','C I R C L E','1c5f55','072725','e9c984','mist',2],
    'one-harmony':['One Harmony','OKURA  •  NIKKO','474966','111426','d8c9ed','wave',2],
    mgh:['MGH','REWARDS CLUB','245d60','0a292d','b6e3d4','leaf',1],
    seibu:['SEIBU PRINCE','GLOBAL REWARDS','3d4b82','10244f','c0d7fc','origami',1],
    tokyu:['COMFORT','MEMBERS','743340','241022','f2b6aa','woven',1],
    lotte:['LOTTE HOTEL','REWARDS','514757','24202d','ebd8bd','tower',1],
    silks:['晶華會','晶華國際酒店集團','8b3735','30171c','f4d4a3','ribbon',2],
    fans:['Fans of M.O.','MANDARIN ORIENTAL','403e3b','121212','ecc591','fan',2],
    brilliant:['Brilliant','BY LANGHAM','963958','42182e','ffd0d0','porcelain',2],
    radisson:['RADISSON','REWARDS','29485b','0c202d','bfdae1','loop',1],
    jumeirah:['JUMEIRAH','ONE','196276','092335','ffe0a6','sail',2],
    ambassador:['InterContinental','AMBASSADOR','765838','291d17','fddca6','lift',2],
    discovery:['GHA','DISCOVERY','503864','24152e','edd0fa','globe',1],
    leaders:['Leaders Club','LEADING HOTELS','742d37','2e0e17','f5d5a1','portico',2],
    slh:['SLH','CLUB','205748','092e26','f3d194','room-key',2],
    'i-prefer':['I Prefer','HOTEL REWARDS','4a4077','211a39','e1d6ff','quill',2],
    shilla:['THE SHILLA','REWARDS','74503b','281a18','f4d9a3','pavilion',2],
    taj:['TAJ','INNERCIRCLE – NEUPASS','43306a','19152e','e5b675','lotus',1],
    'with-banyan':['withBanyan','BANYAN GROUP','48604b','182d28','d6e0b0','banyan',2]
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
      case 'pavilion':{
        // Stylised tiled roof and sweeping eaves, not an official marque.
        for(let i=0;i<7;i++){
          path('M216 '+(157+i*4)+'Q295 '+(144+i*2)+' 366 '+(64+i*3)+'Q441 '+(144+i*2)+' 522 '+(157+i*4),i===0?2.1:.85,.93);
        }
        path('M238 193H495M249 184H483M260 303V193M478 303V193M304 303V193M437 303V193M357 303V193M385 303V193',1.3);
        times(10,i=>path('M'+(255+i*25)+' 177Q'+(281+i*17)+' 142 366 64',.85,.78));
        path('M226 303H509M240 309H495M277 223H462M277 229H462',1.1);break;
      }
      case 'lotus':{
        ellipse(382,145,113,113,.52);ellipse(382,145,106,106,.6);
        times(12,i=>{
          const petal=path('M382 155C350 102 359 64 382 47C405 64 414 102 382 155Z',1.25,.92);
          petal.setAttribute('transform','rotate('+(i*30)+' 382 155)');
        });
        times(12,i=>{
          const petal=path('M382 155Q361 137 382 111Q403 137 382 155Z',.95,.81);
          petal.setAttribute('transform','rotate('+(i*30+15)+' 382 155)');
        });
        ellipse(382,155,29,29,.8);ellipse(382,155,20,20,.92);break;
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
      case 'spire':{
        times(27,i=>ray(379,168,23,300,-172+i*6.6,.7,.39));
        ellipse(379,142,84,84,.4);ellipse(379,142,81,81,.53);
        for(const [x,y,r] of [[276,186,23],[489,166,31],[317,133,28],[444,128,28],[379,52,43]]){
          path('M'+(x-r)+' 317V'+(y+36)+'h8v-17h9V'+(y+7)+'L'+x+' '+y+'l'+(r-17)+' 7v12h9v17h8V317Z',1.7,1,dark);
          times(2*Math.floor((r-5)/5)+1,i=>{
            const dx=5*(i-Math.floor((r-5)/5));
            path('M'+(x+dx)+' '+(y+(Math.abs(dx)>r-17?41:Math.abs(dx)>r-24?23:12+Math.abs(dx)/4))+'V301',i%4===0?2:.8,.83);
          });
          path('M'+(x-r)+' '+(y+48)+'h'+2*r+'m0 4h-'+2*r,1,.86);
        }
        path('M379 53V13M372 55V35M386 55V35',1.4);break;
      }
      case 'facet':{
        times(13,i=>{
          const x=379,y=146,r=43+i*9.6;
          path('M'+x+' '+(y-r*1.28)+'L'+(x+r)+' '+y+'L'+x+' '+(y+r*1.28)+'L'+(x-r)+' '+y+'Z',i%4===0?1.45:.8,.92-i*.046);
        });
        path('M379 44L458 146 379 248 300 146Z M379 44L345 146 379 248 413 146Z M300 146H458M339 95H419L379 146 339 95M339 197H419L379 146 339 197M379 44V248',1.2,.98);
        path('M379 44L419 95 379 146ZM300 146H345L379 248Z M458 146L419 197 413 146Z',0,.24,foil);
        path('M345 146L339 95 379 44 419 95 413 146 419 197 379 248 339 197Z',1,.91);
        path('M421 75l3-16 3 16 16 3-16 3-3 16-3-16-16-3Z',0,1,foil);break;
      }
      case 'ridge':case 'mist':{
        const mist=kind==='mist';
        ellipse(mist?320:407,75,26,26,.9,foil);
        times(6,i=>ellipse(mist?320:407,75,31+5*i,31+5*i,.48-i*.048));
        const sets=mist?['M140 168Q216 78 269 123T391 106T542 107','M136 190Q223 215 327 145T517 134','M178 273Q269 141 343 191T556 152','M160 311Q265 220 351 227T530 181']:
        ['M105 236L228 138 278 157 350 69 410 133 436 113 530 162','M135 206L245 158 294 177 371 127 391 150 469 95 534 162','M192 239L268 192 307 206 385 154 418 181 506 113','M150 304L311 234 355 241 492 161'];
        sets.forEach((d,j)=>{
          path(d+'V370H84Z',1.5,1,dark);
          times(13,i=>{const q=path(d,i===0?1.8:.95,.91-i*.045);q.setAttribute('transform','translate('+((j%2?-1:1)*i*1.8)+' '+(i*5.9)+')')});
        });break;
      }
      case 'arcade':{
        times(12,i=>path(arch(388,146,140-i*6),i%4===0?2:.83,.79));
        times(9,i=>path(arch(388,164,66-5*i),i%4===0?1.9:.9,.8));
        times(17,i=>ray(388,146,79,139,180+i*11.25,.8,.74));
        path('M217 146H316M464 146H510M224 150H313M467 150H496M342 296L388 175 439 296',1.5,.78);break;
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
      case 'paris':case 'portico':{
        const french=kind==='paris',x=french?381:368;
        ellipse(x,134,111,111,.43);ellipse(x,134,106,106,.73);
        const roof=french?'M246 176H261L277 118H336V105H344Q347 71 381 55Q415 71 418 105H426V118H488L504 176Z':
          'M231 127L368 50 505 127Z M256 120L368 60 481 120Z';
        path(roof,1.8,1,dark);
        if(french){
          path('M381 25V113M342 107H420M346 102H416M262 163H500M278 113H334M428 113H483',1.2,.93);
          times(7,i=>{const dx=(i-3)*8;path('M381 56Q'+(381+dx)+' 72 '+(381+dx)+' 103',1,.83)});
          times(5,i=>path(arch(291+i*45,143,10,163),1.3,.95,dark));
        }
        const y=french?176:127;
        if(!french)ellipse(x,94,15);
        times(4,i=>path('M'+(x-136)+' '+(y+i*4)+'h272',i%3===0?1.8:1));
        times(5,i=>{const a=x+(i-2)*52;path(arch(a,y+44,21),1.6);path(arch(a,y+44,16));path('M'+(a-26)+' '+(y+12)+'V310M'+(a-23)+' '+(y+44)+'h46M'+a+' '+(y+28)+'V310');});
        break;
      }
      case 'wave':case 'woven':{
        for(let j=0;j<7;j++)for(let i=0;i<5;i++){
          const x=205+82*i+(j%2)*41,y=j*48+17;
          if(kind==='wave')times(6,k=>{let r=40-k*6;path('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 0 1 '+(2*r)+' 0',1.2,.85)});
          else times(6,k=>path('M'+at(x,y,47,k*60)+'L'+at(x,y,27,k*60+30)+'L'+x+' '+y+'L'+at(x,y,47,k*60),.85,.7));
        }break;
      }
      case 'leaf':case 'fan':{
        const fan=kind==='fan',x=fan?373:403,y=fan?231:263;
        const r=fan?143:204;
        times(fan?24:64,i=>{
          const a=fan?-154+i*5.35:-149+i*1.92;
          const dist=fan?r+(i%2)*5:r-13*Math.cos(i*.3)-25*Math.exp(-((i-30)**2)/9);
          const from=at(x,y,fan?23:26,a),end=at(x,y,dist,a);
          const d='M'+from+(fan?'L':'Q'+at(x,y,70,a*.58-42)+' ')+end;
          path(d,i%2===0?1.8:.8,.83);
          if(fan)path('M'+from+'L'+end+'A143 143 0 0 1 '+at(x,y,dist,a+5.35)+'L'+at(x,y,23,a+5.35)+'Z',.6,i%2?.08:.3,foil);
        });
        if(fan){ellipse(x,y,6,6,.88,foil);for(let dist of [24,29,36,114,122,136])path('M'+at(x,y,dist,-154)+'A'+dist+' '+dist+' 0 0 1 '+at(x,y,dist,-26),1.4)}
        else path('M403 240Q392 282 368 312',2);break;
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
      case 'ribbon':case 'loop':{
        times(34,i=>{const ring=kind==='loop';
          if(ring)ellipse(386,143,62+i*1.65,140-i*1.9,.78).setAttribute('transform','rotate('+(i*3.75-43)+' 386 143)');
          else path('M148 '+(55+i*6)+' C310 -18 277 '+(360-i*6)+' 532 '+(82+i*4),1.05,.83);
        });break;
      }
      case 'globe':{
        const section=svgNode('g',{transform:'rotate(28 396 149)'},g);g=section;
        ellipse(396,149,136);ellipse(396,149,141);
        times(10,i=>ellipse(396,149,14+i*13.4,136,.8));
        times(17,i=>{let y=(i-8)*15,dx=Math.sqrt(136**2-y**2);path('M'+(396-dx)+' '+(149+y)+'q'+dx+' '+(.43*y)+' '+2*dx+' 0',.9)});
        break;
      }
      case 'origami':{
        // Mizuhiki-like strands trace the individual folds of the paper crane.
        g=svgNode('g',{transform:'translate(5 8) scale(.95)'},g);
        const fold=(a,b,c,n,strength)=>{
          const join=([x,y])=>x+' '+y;
          const point=([x,y],[u,v],t)=>join([x+(u-x)*t,y+(v-y)*t]);
          path('M'+join(a)+'L'+join(b)+' '+join(c)+'Z',1.65,.98,dark);
          path('M'+join(a)+'L'+join(b)+' '+join(c)+'Z',0,strength,foil);
          times(n-1,i=>{
            const t=(i+1)/n;
            path('M'+point(a,b,t)+'L'+point(a,c,t),i%4===0?1.25:.84,.76);
          });
        };
        const apex=[309,36],breast=[327,191],tail=[476,155],joint=[394,180];
        const head=[240,89],neck=[266,87],wing=[462,63],tip=[268,267];
        fold(apex,[320,174],[394,179],18,.08);
        fold(apex,[345,136],[394,179],5,.12);
        fold(tail,[357,160],[358,205],11,.11);
        fold(wing,[331,159],[390,181],20,.06);
        fold(wing,[375,151],[390,181],6,.12);
        fold([207,143],head,[255,107],6,.12);
        fold(neck,head,[255,107],4,.07);
        fold(head,breast,[337,157],14,.16);
        fold(neck,head,[337,157],5,.06);
        fold([344,137],breast,joint,8,.09);
        fold(breast,[355,210],joint,7,.14);
        fold(tip,[347,159],joint,17,.08);
        fold(tip,[347,159],[332,169],5,.13);
        path('M207 143L240 89 266 87 319 139M309 36L321 155M462 63L391 180',2,.96);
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
      case 'lift':{
        // Recessed bronze lift doors with a mechanical floor indicator.
        g=svgNode('g',{transform:'translate(64 0) scale(.84 1)'},g);
        const x=363;
        for(const side of [-1,1]){
          const d=n=>x+n*side;
          for(let i=0;i<4;i++){
            const col=d(79+i*5);
            path('M'+col+' 307V'+(103-i*5)+'H'+x, i===0?2:1.05,.95);
          }
          path('M'+d(114)+' 305V79H'+d(84)+'V65H'+d(61)+'V53H'+d(42)+'M'+d(106)+' 305V86H'+d(98),1.55,.93);
          for(const pos of [96,100,104,110])path('M'+d(pos)+' 124V304',1,.86);
          for(const pos of [113,117,122,258,262,267])path('M'+d(80)+' '+pos+'H'+d(113),1.1,.9);
          for(let j=0;j<5;j++){
            const m=d(9+j*4.5),n=d(72-j*4.5);
            path('M'+m+' 308V'+(247+j*3)+'L'+n+' '+(194+j*10.6)+'V'+(111+j*10)+'L'+m+' '+(164+j*2.4),j===0?1.8:1,.9);
          }
          path('M'+d(10)+' 112V153L'+d(59)+' 112Z',1.1,.86);
          path('M'+d(40)+' 176L'+d(49)+' 197 '+d(40)+' 218 '+d(31)+' 197Z',1.5,.96);
          path('M'+d(40)+' 185L'+d(44)+' 197 '+d(40)+' 209 '+d(36)+' 197Z',.8,.73,foil);
        }
        path('M361 104V302M365 104V302M311 80A52 52 0 0 1 415 80Z M317 80A46 46 0 0 1 409 80M334 80A29 29 0 0 1 392 80',1.8,.97);
        times(11,i=>ray(x,80,30,45,180+i*18,1.2,.89));
        path('M360 78L385 48 366 80Z',.8,.94,foil);ellipse(x,78,4.5,4.5,.99,foil);
        break;
      }
      case 'quill':{
        // Paired barbs diverge from a tapered rachis. The pen line trails into a flourish.
        path('M157 250C242 199 211 294 275 257S254 219 231 249S247 293 316 254Q361 227 374 250T449 242',1.6,.87);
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
    const [mark,sub,main,shadow,metal,kind,type]=editions[p.id]||[p.name,'', '29584b','0e2827','ffd997','portico',2];
    const rank=(index+1)/p.tiers.length;
    const tint=/gold|topaz/i.test(level)?'bf8743':/silver|platinum|titanium|sterling/i.test(level)?'919fae':/sapphire/i.test(level)?'143389':/ruby|紅寶石/i.test(level)?'a33244':/bronze/i.test(level)?'c57149':/black|onyx/i.test(level)?'181720':'';
    const foil=/gold|bronze|topaz/i.test(level)?'ffdb91':/silver|titanium/i.test(level)?'d8e6f7':metal;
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
    const metalPaint=paint('edges',[[0,foil,.18],[.33,foil],[.54,'fff5db'],[.78,foil,.65],[1,foil]],'72%','96%');
    const bg=paint('ground',[[0,pigment],[.56,base],[1,mix(pigment,base,.47)]]);
    const glint=paint('silk',[[0,'ffffff',.02],[.21,'ffffff',.008],[.37,'ffffff',.10],[.48,'ffffff',.01],[.8,'ffffff',.0],[1,foil,.12]],'100%','22%');
    const v=['room-key','porcelain','origami','lift','quill'].includes(kind)?paint('veil',[[0,base],[.16,base,.55],[.37,base,.08],[.55,base,0]],'100%','0%'):paint('veil',[[0,base],[.23,base,.93],[.45,base,.5],[.77,base,0]],'100%','-17%');
    const panel=fill=>svgNode('rect',{width:480,height:300,fill},svg);
    panel(bg);
    const art=svgNode('g',{fill:'none',stroke:metalPaint,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
    // Use card coordinates for foil so that fine, horizontal lines also reflect it.
    const grad=defs.firstElementChild;
    grad.setAttribute('gradientUnits','userSpaceOnUse');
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
    textLine(level,256,level.length>14?27:level.length>10?30:34,.18,true,400,'#fffdf6');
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
    brand.append(box('summary',null,'代表品牌與館別'),box('p',null,p.brands.join('、')));
    foot.append(brand);
    if (p.groups.length===1) {
      const link=box('a','group-link','查看集團與品牌 →');
      link.href='brands.html?group='+encodeURIComponent(p.groups[0]);
      foot.append(link);
    }
    const help=box('div','footnote','「—」表示未列為該級固定禮遇。升等、酒廊及延遲退房請一併核對下方限制。');
    body.append(intro,bar,matrix,single,help,terms(p),foot);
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
    for (const [key,label] of [['period','計算期間'],...Object.entries(columns)]) {
      const row=box('div','pair');
      row.append(box('strong',null,label));
      selected.forEach(({plan},i)=>{
        const val=key==='period'?plan.period:chosen[i][key];
        row.append(box('div',val?'':'dash',val||'—'));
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
  async function load() {
    $('status').textContent='載入會員資料中…';
    try {
      const r=await fetch('data/memberships.json',{cache:'no-cache'});
      if(!r.ok)throw Error('membership data');
      plans=await r.json();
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
