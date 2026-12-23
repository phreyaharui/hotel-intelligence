'use strict';
(() => {
  const $ = id => document.getElementById(id);
  // East Asian titles and card engravings must use the same bundled sans font
  // as the rest of the Chinese UI, rather than a platform serif fallback.
  const hasEastAsian = value => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(value);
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
    function textLine(txt,y,size,spacing,serif,weight,color,max){
      const el=svgNode('text',{x:34,y,fill:color,'font-family':hasEastAsian(txt)?cardSans:serif?'Georgia, Times New Roman, serif':'Arial, Helvetica Neue, sans-serif','font-size':size,'letter-spacing':spacing,'font-weight':weight},svg);
      el.textContent=txt;
      // Prevent long English and Chinese labels from entering the engraved motif.
      const approx=[...txt].reduce((n,c)=>n+(/[\u3000-\u9fff]/u.test(c)?size:(/[MW]/.test(c)?size*.83:/[ilI .]/.test(c)?size*.3:size*.56))+spacing,0);
      if(max&&approx>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}
      return el;
    }
    const markSize=mark.length>16?24:mark.length>11?28:type===2?36:30;
    const isChinese=/[\u3000-\u9fff]/u.test(mark);
    textLine(mark,71,markSize,type===2?.05:1.2,type===2||isChinese,600,'#fffaf1',204);
    textLine(sub,96,sub.length>18?11:13,sub.length>18?.8:2.15,false,500,'#'+foil,199);
    svgNode('line',{x1:34,y1:125,x2:182,y2:125,stroke:metal,'stroke-width':.8,opacity:.8},svg);
    svgNode('path',{d:'M34 125l3 -3 3 3 -3 3Z',fill:'#'+foil,stroke:'none',opacity:.82},svg);
    textLine('MEMBERSHIP',205,10,2.5,false,500,'#'+foil);
    const n=p.tiers.length;
    for(let j=0;j<n;j++){
      svgNode('rect',{x:34+j*13,y:264,width:8,height:2.3,rx:1.1,fill:j<=index?'#'+foil:'none',stroke:'#'+foil,'stroke-opacity':j<=index?.9:.4,'stroke-width':.55},svg);
    }
    const levelSize=level.length>18?24:level.length>12?29:38;
    textLine(level,246,levelSize,.05,true,400,'#fffdf5',202);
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
    body.append(matrix,single,help);
    if(p.changes?.length)body.append(changes(p));
    body.append(conditions(p),terms(p),foot);
    choose(initialTier);
    return {body,choose,compare};
  }
  function paintCard(card,p,i){
    if(card.head.dataset.tier===String(i))return;
    card.head.firstElementChild.replaceWith(pass(p,i));
    card.head.dataset.tier=i;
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
    label.append(box('span',hasEastAsian(p.name)?'name':'name loyalty-latin',p.name),box('span','owner',p.owner));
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
