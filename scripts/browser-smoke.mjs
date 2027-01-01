import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
const base=process.argv.includes('--local')?'http://127.0.0.1:8765/':'https://phreyaharui.github.io/hotel-intelligence/';
const regions=['taiwan','japan','korea','china','asia','europe','mea','americas','oceania'];
const histories=JSON.parse(readFileSync('data/hotel-history.json','utf8'));
const data=regions.flatMap(k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'))).filter(h=>!h.outOfScope);
const brandData=JSON.parse(readFileSync('data/brands.json','utf8'));
mkdirSync('browser-results',{recursive:true});
const report=[];
for(const [name,engine,opts] of [['desktop',chromium,{viewport:{width:1440,height:900}}],['mobile',process.env.HOTEL_SMOKE_MOBILE_CHROMIUM==='1'?chromium:webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]]){
 const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const ctx=await browser.newContext({...opts,acceptDownloads:true});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const check=async(label,fn)=>{try{await fn();report.push({name,label,pass:true});console.log(name,label,'PASS')}catch(e){report.push({name,label,pass:false,error:e.message});console.log(name,label,'FAIL',e.message);await page.screenshot({path:'browser-results/'+name+'-failure-'+report.length+'.png'}).catch(()=>{})}};
 const expectCount=async n=>{await page.waitForFunction(n=>document.querySelector('#count')?.textContent.includes('符合 '+n+' 間'),n)};
 const dialog=page.locator('#hotelDialog'), detail=dialog.locator('.hotel-detail');
 const openHotel=async(card=page.locator('#results [data-hotel-card]').first())=>{
   const trigger=card.locator('.row-toggle');
   if(await trigger.isVisible())await trigger.click();else await card.locator('.detail-trigger').click();
   await dialog.waitFor({state:'visible'});
   assert(await dialog.evaluate(el=>el.open));
 };
 const closeHotel=async()=>{if(await dialog.isVisible())await dialog.locator('#hotelDialogClose').click();await dialog.waitFor({state:'hidden'});};
 const overflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'Horizontal page overflow');
 try{
 const region=page.locator('#region'), year=page.locator('#year');
 const expectIdle=async()=>{
   await page.locator('#startPrompt').waitFor({state:'visible'});
   assert(await page.locator('#latestUpdateHeading').isVisible());
   assert.match(await page.locator('.latest-update time').getAttribute('datetime'),/^\d{4}-\d{2}-\d{2}$/);
   const updateHref=await page.locator('.latest-update-link').getAttribute('href');
   assert(updateHref&&new URL(updateHref,base).href.startsWith(base),'Update links must stay on the site');
   assert.equal(await page.locator('#results').innerHTML(),'');
   assert.equal(await page.locator('#pager button').count(),0);
   assert.equal(await page.locator('#bookStates [aria-pressed=true]').count(),0);
   assert.equal(await page.locator('#bookStates [data-state=all] b').textContent(),String(data.length));
   assert(!await page.locator('#sort').isVisible());
   assert(!await page.locator('#export').isVisible()&&await page.locator('#export').isDisabled());
 };
 const showFilters=async()=>{
   if(!await page.locator('#advanced').isVisible())await page.locator('#moreFilters').click();
 };
 await check('homepage and navigation',async()=>{
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await expectIdle();
   assert((await page.locator('#stats').textContent()).includes(String(data.length)));
   assert.equal(await page.locator('main #results').count(),1);
   assert.equal(await page.locator('#bookingView, #bookResults, a[data-region=booking]').count(),0);
   assert.equal(await region.inputValue(),'overview');
   assert.equal(await year.inputValue(),'');
   assert.equal(await page.locator('#advanced').isVisible(),false);
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-home.png',scale:'css'});
   await year.selectOption('2027');await expectCount(data.filter(h=>h.row[4]==='2027').length);
   await page.locator('#resetFilters').click();await expectIdle();
   await showFilters();await page.locator('#official').check();
   await expectCount(data.filter(h=>h.official).length);
 });
 await check('China region independent from other Asia',async()=>{
   const mainland=data.filter(h=>h.row[1]==='中國大陸');
   const other=JSON.parse(readFileSync('data/asia.json','utf8')).filter(h=>!h.outOfScope);
   await page.locator('#resetFilters').click();await expectIdle();
   await region.selectOption('china');await expectCount(mainland.length);
   assert.equal(await region.locator('option:checked').textContent(),'中國');
   await showFilters();
   assert.deepEqual(await page.locator('#country option').evaluateAll(opts=>opts.map(o=>o.value)),['','中國大陸']);
   await page.locator('#country').selectOption('中國大陸');
   await expectCount(mainland.length);
   assert.equal(new URL(page.url()).searchParams.get('region'),'china');
   await region.selectOption('asia');await expectCount(other.length);
   assert(!(await page.locator('#country option').evaluateAll(opts=>opts.map(o=>o.value))).includes('中國大陸'));
   assert((await page.locator('#country option').evaluateAll(opts=>opts.map(o=>o.value))).includes('香港'));
   await page.goto(base+'?region=asia&country='+encodeURIComponent('中國大陸'),{waitUntil:'domcontentloaded'});
   await expectCount(mainland.length);assert.equal(await region.inputValue(),'china');
   await page.goto(base+'?region=booking&area=asia&country='+encodeURIComponent('中國大陸'),{waitUntil:'domcontentloaded'});
   await expectCount(mainland.filter(h=>h.row[4]==='2027').length);
   assert.equal(await region.inputValue(),'china');
   await overflow();await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('idle view, explicit selections and clear',async()=>{
   await page.locator('#resetFilters').click();
   await expectIdle();
   const search=page.locator('#q');
   await search.fill('HOSHINOYA Asuka');await expectCount(1);
   assert(!await page.locator('#startPrompt').isVisible());
   await search.fill('');await expectIdle();
   await search.fill('no-such-property-49872');await expectCount(0);
   assert(await page.locator('#clear').isVisible());
   await page.locator('#clear').click();await expectIdle();
   await page.locator('#bookStates [data-state=open]').click();
   await expectCount(data.filter(h=>h.booking?.status==='open').length);
   await page.locator('#resetFilters').click();await expectIdle();
   await page.locator('#bookStates [data-state=all]').click();
   await expectCount(data.length);
   assert(!await page.locator('#startPrompt').isVisible());
   assert.equal(new URL(page.url()).searchParams.get('status'),'all');
   await page.goBack();await expectIdle();
   await page.goForward();await expectCount(data.length);
   await year.selectOption('2027');await expectCount(data.filter(h=>h.row[4]==='2027').length);
   await year.selectOption('');await expectIdle();
 });
 await check('clickable hotel cards, modal focus and local Chinese fonts',async()=>{
   await page.locator('#resetFilters').click();await expectIdle();
   await page.locator('#q').fill('Six Senses Bali');await expectCount(1);
   const card=page.locator('#results [data-hotel-card]').first();
   await card.locator('.name').click();await dialog.waitFor({state:'visible'});
   assert(await dialog.locator('.book-facts').isVisible());
   assert(await dialog.locator('.sources a').first().isVisible());
   assert.equal(await dialog.locator('h3').innerText(),'Six Senses Bali');
   assert(await dialog.locator('#hotelDialogClose').evaluate(el=>el===document.activeElement));
   const fonts=await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.family==='Hotel TC'||f.family==='"Hotel TC"').map(f=>f.status)});
   assert(fonts.includes('loaded'),'Bundled Chinese font did not load');
   assert(!await page.locator('body').evaluate(el=>getComputedStyle(el).fontFamily.includes('PMingLiU')));
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-hotel-modal.png',scale:'css'});
   if(name==='desktop'){await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});}else await closeHotel();
   assert(await card.locator('.detail-trigger').evaluate(el=>el===document.activeElement));
   await card.locator('.star').click();assert(!await dialog.isVisible());await card.locator('.star').click();
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('source-backed hotel milestones in modal and desktop split',async()=>{
   await page.locator('#resetFilters').click();await expectIdle();
   const q=page.locator('#q');
   for(const [query,key] of [['Farglory Hotel Hualien','Farglory Hotel Hualien, Vignette Collection'],['Elounda Hills','1 Hotel & Homes Elounda Hills'],['QT Parramatta','QT Parramatta'],['Ngorongoro Explorer','Ngorongoro Explorer by Elewana'],['The Ritz-Carlton, Lima','The Ritz-Carlton, Lima']]){
     await q.fill(query);await expectCount(1);
     await openHotel();
     const timeline=dialog.locator('.hotel-history');
     assert(await timeline.isVisible());
     assert(!(await timeline.evaluate(el=>el.open)));
     await timeline.locator('summary').click();
     assert(await timeline.evaluate(el=>el.open));
     assert.equal(await timeline.locator('li').count(),histories[key].events.length);
     const links=await timeline.locator('.hotel-event-source').evaluateAll(els=>els.map(el=>el.href));
     assert.deepEqual(links,histories[key].events.map(e=>new URL(e.source).href));
     assert((await timeline.innerText()).includes(key.startsWith('Farglory')?'2002':key==='QT Parramatta'||key.startsWith('Ngorongoro Explorer')?'2027':key==='The Ritz-Carlton, Lima'?'2000':'2030'));
     assert(await timeline.locator('.hotel-history-hint').isVisible());
     await overflow();
     await timeline.locator('summary').scrollIntoViewIfNeeded();
     await page.screenshot({path:'browser-results/'+name+(key.startsWith('Farglory')?'-farglory':key==='QT Parramatta'?'-qt-parramatta':key.startsWith('Ngorongoro Explorer')?'-ngorongoro-explorer':key==='The Ritz-Carlton, Lima'?'-ritz-lima':'-elounda')+'-history.png',scale:'css'});
     await closeHotel();
   }
   if(name==='desktop'){
     await page.locator('#resultLine [data-layout=split]').click();
     const panel=page.locator('#splitDetail');const h=panel.locator('.hotel-history');
     assert(await h.isVisible());await h.locator('summary').click();
     assert.equal(await h.locator('li').count(),histories['The Ritz-Carlton, Lima'].events.length);
     await overflow();await page.locator('#resultLine [data-layout=cards]').click();
   }
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('opening schedule evidence distinguishes targets, conflicts and missing dates',async()=>{
   const q=page.locator('#q');
   await page.locator('#resetFilters').click();await expectIdle();
   const cases=[
     ['Signia Hilton Tainan','Signia Hilton Tainan',['2026 年 7 月','2027 年上半年','2027 年 5 月','未註公告日期'],3],
     ['Mandarin Oriental Setouchi at Naoshima','Mandarin Oriental Setouchi at Naoshima',['2027 年夏季','延期','新的日期未定','2028 年春季左右'],3],
     ['The Rawai Phuket','The Rawai Phuket, LXR Hotels & Resorts',['2029 年','2027 年','仍待釐清'],4],
     ['QT Parramatta','QT Parramatta',['2026 年開業','2027 年初開幕','未註公告日期'],2],
     ['Diyida Kempinski','Diyida Kempinski Hotel',['目前歷史資料未收錄明確的早期開幕時程'],0]
   ];
   for(const [query,key,terms,minEntries] of cases){
     await q.fill(query);await expectCount(1);await openHotel();
     const schedule=dialog.locator('.opening-schedule');
     assert(await schedule.isVisible()&&await schedule.evaluate(el=>el.open));
     assert(await schedule.locator('.schedule-current strong').isVisible());
     const contents=await schedule.innerText();
     for(const term of terms)assert(contents.includes(term),key+' schedule missing '+term);
     const rows=schedule.locator('.schedule-list li');
     assert((await rows.count())>=minEntries);
     if(!minEntries)assert.equal(await rows.count(),0);
     const links=await rows.locator('a.schedule-source').evaluateAll(els=>els.map(el=>el.href));
     assert.equal(links.length,await rows.count());
     assert(links.every(href=>histories[key].events.some(e=>new URL(e.source).href===href)));
     assert(await dialog.locator('#hotelDialogContent').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Schedule overflow');
     assert(!(await dialog.locator('.hotel-history').evaluate(el=>el.open)));
     if(query==='Signia Hilton Tainan'){
       const times=await schedule.locator('time').allTextContents();
       assert.deepEqual(times,['2025.11.12','2026.11.30']);
       await schedule.locator('summary').scrollIntoViewIfNeeded();
       await page.screenshot({path:'browser-results/'+name+'-opening-schedule.png',scale:'css'});
       await schedule.locator('summary').click();assert(!await schedule.evaluate(el=>el.open));
       await schedule.locator('summary').click();assert(await schedule.evaluate(el=>el.open));
     }
     await closeHotel();
   }
   if(name==='desktop'){
     await q.fill('Signia Hilton Tainan');await expectCount(1);
     await page.locator('#resultLine [data-layout=split]').click();
     const schedule=page.locator('#splitDetail .opening-schedule');
     assert(await schedule.isVisible()&&await schedule.evaluate(el=>el.open));
     assert((await schedule.innerText()).includes('2026 年 7 月'));
     await page.locator('#resultLine [data-layout=cards]').click();
   }
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('compact rows, quick controls and individual filters',async()=>{
   const mode=(group,layout)=>page.locator('#'+group+' [data-layout='+layout+']');
   const first=page.locator('.hotel-card').first();
   const toolbar=page.locator('#quickBar');
   await page.locator('#bookStates [data-state=open]').click();
   const open=data.filter(h=>h.booking?.status==='open');
   await expectCount(open.length);
   assert.equal(await page.locator('[data-remove=status] span').textContent(),
     await page.locator('#bookStates [data-state=open] span').textContent());
   await mode('resultLine','list').click();
   const toggle=first.locator('.row-toggle'),watch=first.locator('.star');
   assert(!await first.locator('.book-link').isVisible());
   await toggle.click();
   await dialog.waitFor({state:'visible'});
   assert.equal(await toggle.getAttribute('aria-haspopup'),'dialog');
   assert(await dialog.locator('.book-link').isVisible());
   await dialog.locator('.star').click();
   assert.equal(await watch.getAttribute('aria-pressed'),'true');
   await dialog.locator('.star').click();
   await closeHotel();assert(await toggle.evaluate(el=>el===document.activeElement));await overflow();
   await page.evaluate(()=>window.scrollTo(0,1400));
   await toolbar.waitFor({state:'visible'});
   const sticky=await page.locator('.primary-nav').boundingBox(), quick=await toolbar.boundingBox();
   assert(sticky.y>=-1&&sticky.y<=2&&quick.y>=sticky.y+sticky.height-1,'Navigation and result toolbar must not overlap');
   await mode('quickBar','cards').click();
   assert.equal(await mode('resultLine','cards').getAttribute('aria-pressed'),'true');
   await page.locator('#quickSearch').click();
   await toolbar.waitFor({state:'hidden'});
   assert(await page.locator('#q').evaluate(el=>el===document.activeElement));
   await page.evaluate(()=>window.scrollTo(0,1400));
   await page.locator('#quickFilter').click();
   assert(await page.locator('#advanced').isVisible());
   await year.selectOption('2027');await region.selectOption('europe');
   await page.locator('#country').selectOption('法國');
   await page.locator('#moreFilters').click();
   await page.locator('#applied [data-remove=country]').click();
   assert.equal(await region.inputValue(),'europe');
   assert.equal(await year.inputValue(),'2027');
   assert.equal(await page.locator('#bookStates [data-state=open]').getAttribute('aria-pressed'),'true');
   await overflow();
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('desktop split view and mobile fallback',async()=>{
   await page.locator('#resetFilters').click();await expectIdle();
   await page.locator('#bookStates [data-state=all]').click();await expectCount(data.length);
   const mode=page.locator('#resultLine [data-layout=split]');
   if(name==='mobile'){
     assert(!await mode.isVisible());
     await page.evaluate(()=>localStorage.setItem('hotel-desktop-layout-v1','split'));
     await page.reload({waitUntil:'domcontentloaded'});await expectCount(data.length);
     assert(!await mode.isVisible()&&await page.locator('#splitDetail').count()===0);
     assert.equal(await page.locator('.hotel-card').count(),24);
     await page.evaluate(()=>localStorage.removeItem('hotel-desktop-layout-v1'));
   }else{
     await mode.click();await page.locator('#splitDetail').waitFor();
     const rows=page.locator('#splitRows .split-row'),panel=page.locator('#splitDetail');
     assert.equal(await rows.count(),24);
     assert.equal(await panel.locator('.hotel-card').count(),1);
     assert(await panel.locator('.split-expanded .sources a').first().isVisible());
     const left=await rows.first().boundingBox(),right=await panel.boundingBox();
     assert(left.x+left.width<right.x,'Details must be to the right of the list');
     const title=await panel.locator('h3').innerText();
     await rows.nth(1).click();
     assert.notEqual(await panel.locator('h3').innerText(),title);
     assert.equal(await rows.nth(1).getAttribute('aria-pressed'),'true');
     const star=panel.locator('.star');
     await star.click();assert.equal(await star.getAttribute('aria-pressed'),'true');
     assert(await rows.nth(1).locator('.split-fav').isVisible());
     await star.click();assert(!await rows.nth(1).locator('.split-fav').isVisible());
     await page.locator('#q').fill('Six Senses Bali');await expectCount(1);
     assert.equal(await rows.count(),1);
     assert.equal(await panel.locator('h3').innerText(),'Six Senses Bali');
     assert(await panel.locator('.book-link').isVisible());
     assert(await panel.locator('.book-facts').isVisible());
     await panel.locator('.related-guides').waitFor({state:'visible'});
     await overflow();
     await page.screenshot({path:'browser-results/desktop-split.png',scale:'css'});
     await page.reload({waitUntil:'domcontentloaded'});await expectCount(1);
     assert.equal(await mode.getAttribute('aria-pressed'),'true');
     await page.setViewportSize({width:390,height:844});
     await page.locator('#splitDetail').waitFor({state:'detached'});
     assert(!await mode.isVisible()&&await page.locator('.hotel-card').count()===1);
     await overflow();
     await page.setViewportSize({width:1440,height:900});
     await page.locator('#splitDetail').waitFor();
     await page.locator('#q').fill('no-such-property-49872');await expectCount(0);
     assert(!await panel.count()&&await page.locator('#clear').isVisible());
     await page.locator('#clear').click();await expectIdle();
     await page.locator('#bookStates [data-state=all]').click();await expectCount(data.length);
     await page.locator('#pager button').last().click();
     assert((await page.locator('#count').innerText()).includes('第 2 /'));
     assert.equal(await rows.count(),24);
     await page.locator('#resultLine [data-layout=cards]').click();
     assert(!await panel.count()&&await page.locator('.hotel-card').count()===24);
   }
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('Japan and filters',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   const japan=data.filter(h=>h.row[1]==='日本');
   await region.selectOption('japan');await expectCount(japan.length);
   await page.locator('#country').selectOption('日本');
   await page.locator('#adminDivision1').selectOption('東京都');
   await expectCount(japan.filter(h=>h.adminDivision1==='東京都').length);
   await page.locator('#adminDivision1').selectOption('');
   await expectCount(japan.length);
   await year.selectOption('2027');await expectCount(japan.filter(h=>h.row[4]==='2027').length);
   await page.locator('#resetFilters').click();await expectIdle();
 });
 await check('global search and pagination',async()=>{
 await page.locator('#bookStates [data-state=all]').click();await expectCount(data.length);
 const searchWidth=await page.locator('#q').evaluate(el=>el.getBoundingClientRect().width);
 assert(searchWidth>=240,'Hotel search is too narrow after loading all filter options: '+searchWidth);
 await overflow();
 await page.getByRole('button',{name:'下一頁'}).click();assert((await page.locator('#count').innerText()).includes('第 2 /'));await page.locator('#q').fill('HOSHINOYA Asuka');await expectCount(1);await openHotel();assert(await detail.locator('a').first().getAttribute('href'));await overflow();await closeHotel();});
 await check('favorites and CSV download',async()=>{await page.locator('.star').click();assert.equal(await page.locator('.star').getAttribute('aria-pressed'),'true');await page.reload({waitUntil:'domcontentloaded'});await expectCount(1);await page.locator('#resetFilters').click();await page.locator('#favorites').check();await expectCount(1);assert((await page.locator('#results').innerText()).includes('HOSHINOYA Asuka'));const promise=page.waitForEvent('download');await page.locator('#export').click();const download=await promise;assert.equal(download.suggestedFilename(),'hotel-openings.csv');const file=await download.path();assert(readFileSync(file,'utf8').includes('HOSHINOYA Asuka'));await page.locator('.star').click();await expectCount(0);});
 await check('owner continuity, former names and CSV',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   await page.locator('#official').check();
   await expectCount(data.filter(h=>h.official).length);
   await page.locator('#official').uncheck();
   const type=page.locator('#openingType'), q=page.locator('#q');
   const converted=data.filter(h=>h.row[7]==='品牌轉換');
   await q.fill('台南世家');
   await expectCount(1);
   assert.equal(await page.locator('.opening-type').innerText(),'改裝重開');
   await q.fill('');
   await type.selectOption('品牌轉換');
   await expectCount(converted.length);
   assert.equal(await page.locator('.conversion').count(),Math.min(24,converted.length));
   await q.fill('Tayih Landis');
   await expectCount(0);
   await type.selectOption('改裝重開');
   await expectCount(1);
   assert.equal(await page.locator('.conversion').count(),0);
   assert.equal(await page.locator('.opening-type').innerText(),'改裝重開');
   await openHotel();
   assert((await dialog.locator('.hotel-detail').innerText()).includes('Tayih Landis Hotel Tainan'));await closeHotel();
   await overflow();
   const downloadPromise=page.waitForEvent('download');
   await page.locator('#export').click();
   const file=await (await downloadPromise).path();
   const csv=readFileSync(file,'utf8');
   assert(csv.includes('Opening Type')&&csv.includes('Tayih Landis Hotel Tainan')&&csv.includes('改裝重開')&&!csv.includes('品牌轉換'));
   await page.screenshot({path:'browser-results/'+name+'-hotel.png',fullPage:true});
   await page.locator('#resetFilters').click();
   await expectIdle();
   assert.equal(await type.inputValue(),'');
   await q.fill('Farglory Hotel Hualien');
   await expectCount(1);
   assert(await page.locator('.conversion').isVisible());
   await q.fill('');
   await type.selectOption('翻修重開');
   await expectCount(data.filter(h=>['翻修重開','翻新重開'].includes(h.row[7])).length);
   await overflow();
   await type.selectOption('');
   const pending=data.find(h=>h.formerName&&h.ownerReview?.continuity==='unverified');
   if(pending){
     await q.fill(pending.row[0]);
     await expectCount(1);
     assert.equal(await page.locator('.opening-type').count(),0);
     await openHotel();
     assert((await dialog.locator('.hotel-detail').innerText()).includes(pending.formerName));await closeHotel();
   }
 });
 await check('investor changes, site history and project CSV',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   for(const [query,label] of [['Mode Paris Aparthotel','品牌轉換'],['Imperial Hua Hin Beach Resort','品牌轉換'],['Rydges Christchurch','改裝重開']]){
     await q.fill(query);
     await expectCount(1);
     assert.equal(await page.locator('.opening-type').innerText(),label);
   }
   await q.fill('Port Ferdinand');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Pendry Barbados');
   assert.equal(await page.locator('.opening-type').count(),0);
   await openHotel();
   const detail=await dialog.locator('.hotel-detail').innerText();
   assert(detail.includes('原開發案')&&detail.includes('Port Ferdinand')&&!detail.includes('Formerly'));await closeHotel();
   const download=page.waitForEvent('download');
   await page.locator('#export').click();
   const csv=readFileSync(await (await download).path(),'utf8');
   const [header,fields]=csv.trim().split(/\r?\n/).map(line=>line.slice(1,-1).split('","'));
   assert.equal(header.length,fields.length);
   assert.equal(fields[header.indexOf('Former Name')],'');
   assert.equal(fields[header.indexOf('Original Development')],'Port Ferdinand Luxury Marina & Residences');
   assert.equal(fields[header.indexOf('Opening Type')],'');
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-site-history.png',fullPage:true,scale:'css'});
 });
 await check('luxury openings, local names and accommodation counts',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   await page.locator('#country').selectOption('菲律賓');
   await expectCount(data.filter(h=>h.row[1]==='菲律賓').length);
   await q.fill('巴拉望科隆');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'The Lind Coron');
   assert((await page.locator('.hotel-opening').innerText()).includes('試營運'));
   await page.locator('#resetFilters').click();
   await q.fill('Anantara Retreat Karuizawa');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Anantara Karuizawa Retreat');
   await q.fill('Hangzhou Huagang HNA Resort');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Fairmont Hangzhou Westlake');
   assert.equal(await page.locator('.opening-type').count(),0);
   await q.fill('Siniya Island');
   await expectCount(1);
   const timing=await page.locator('.hotel-opening').innerText();
   assert.equal(timing,'2030 年 · 125 間');
   assert((await page.locator('.hotel-card .book-note').innerText()).includes('125 戶'));
   await openHotel();
   assert(await dialog.locator('.hotel-detail .sources a').first().isVisible());
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-luxury-opening.png',fullPage:true,scale:'css'});await closeHotel();
 });
 await check('public opening dates and same-destination lodges',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   await q.fill('Arroyo Pescado');
   await expectCount(1);
   assert((await page.locator('.hotel-opening').innerText()).includes('3 月 1 日'));
   await q.fill('Lamai Wedge');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card .tag').innerText(),'REPORTED');
   assert((await page.locator('.hotel-opening').innerText()).includes('2028 年中'));
   await page.locator('#official').check();
   await expectCount(0);
   await page.locator('#official').uncheck();
   await expectCount(1);
   await q.fill('Ngorongoro');
   const cards=page.locator('.hotel-card h3');
   await expectCount(data.filter(h=>h.row[0].includes('Ngorongoro')).length);
   assert((await cards.allInnerTexts()).includes('Ngorongoro Explorer by Elewana'));
   await page.locator('#openingType').selectOption('翻修重開');
   await expectCount(1);
   assert.equal(await cards.innerText(),'andBeyond Ngorongoro Crater Lodge');
   await overflow();
 });
 await check('phased openings, reservations and Luangwa camp locations',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   const timing=page.locator('.hotel-opening');
   await page.locator('#country').selectOption('玻利維亞');
   await q.fill('Salar de Uyuni');
   await expectCount(1);
   assert((await timing.innerText()).includes('2027 年 12 月 · 首期 2 間套房'));
   await openHotel();
   assert((await dialog.locator('.hotel-detail').innerText()).includes('2028 年 2 月'));await closeHotel();
   await overflow();
   await page.locator('#resetFilters').click();
   await q.fill('Rugari Lodge');
   await expectCount(1);
   assert((await timing.innerText()).includes('2028 年初'));
   assert.equal(await page.locator('.book-status').innerText(),'2028 尚未開放訂房');
   assert((await page.locator('.book-note').innerText()).includes('2027 年初開放訂房'));
   await openHotel();
   assert((await dialog.locator('.hotel-detail').innerText()).includes('2028 年初迎賓'));await closeHotel();
   await q.fill('Fish Eagle Lagoon');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Achikunda Luxury Camp');
   assert((await timing.innerText()).includes('2028 年 · 10 棟高架客房'));
   assert.equal(await page.locator('.hotel-card .risk').innerText(),'DELAYED');
   await q.fill('北盧安瓜');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Old Njati Luxury Camp');
   assert((await timing.innerText()).includes('2 頂家庭帳篷'));
   await overflow();
 });
 await check('separate Lima addresses and hotel-only inventories',async()=>{
   await page.locator('#resetFilters').click();
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   const type=page.locator('#openingType');
   const titles=page.locator('.hotel-card h3');
   const timing=page.locator('.hotel-opening');
   await page.locator('#country').selectOption('秘魯');
   await type.selectOption('品牌轉換');
   await q.fill('JW Marriott Hotel Lima');
   await expectCount(2);
   assert.deepEqual((await titles.allInnerTexts()).sort(),['JW Marriott Hotel Lima','The Ritz-Carlton, Lima']);
   await q.fill('The Westin Lima Hotel & Convention Center');
   await expectCount(1);
   assert.equal(await titles.innerText(),'JW Marriott Hotel Lima');
   assert((await page.locator('.hotel-card').innerText()).includes('San Isidro'));
   await q.fill('Larcomar');
   await expectCount(1);
   assert.equal(await titles.innerText(),'The Ritz-Carlton, Lima');
   assert((await page.locator('.hotel-card').innerText()).includes('Miraflores'));
   await overflow();
   await page.locator('#resetFilters').click();
   await q.fill('Hotel Laje de Pedra');
   await expectCount(1);
   assert.equal(await page.locator('.opening-type').innerText(),'改裝重開');
   assert((await timing.innerText()).includes('156 間'));
   await type.selectOption('品牌轉換');
   await expectCount(0);
   await page.locator('#resetFilters').click();
   await q.fill('Conrad Meia Praia');
   await expectCount(1);
   assert((await timing.innerText()).includes('116 間'));
   await q.fill('Thjorsardalur');
   await expectCount(1);
   assert.match(await timing.innerText(),/2028 (?:年)?春季 · 40 間/);
   await overflow();
 });
 await check('European independent hotels, alliances and former names',async()=>{
   await page.locator('#resetFilters').click();
   await region.selectOption('europe');
   const q=page.locator('#q');
   const hotels=JSON.parse(readFileSync('data/europe.json','utf8')).filter(h=>!h.outOfScope);
   await expectCount(hotels.length);
   const members=hotels.filter(h=>h.alliance==='Relais & Châteaux');
   await q.fill('Relais & Châteaux');
   await expectCount(members.length);
   const villa=page.locator('.hotel-card').filter({hasText:'Villa Emo'});
   await openHotel(villa);
   assert((await dialog.locator('.hotel-detail').innerText()).includes('Almae Collection'));
   assert((await dialog.locator('.hotel-detail').innerText()).includes('Relais & Châteaux'));await closeHotel();
   await overflow();
   await q.fill('L.V.X. Collection');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'The Osório Hotel');
   await openHotel();
   const detail=await dialog.locator('.hotel-detail').innerText();
   assert(detail.includes('Preferred Hotels & Resorts')&&detail.includes('阿爾法瑪'));
   assert(!detail.includes('Review'));await closeHotel();
   await overflow();
   await q.fill('Les Hautes Roches');
   await expectCount(1);
   assert.equal(await page.locator('.opening-type').innerText(),'改裝重開');
   await q.fill('Theophano Imperial');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'Ikos Kassandra');
   await q.fill('Ikos Marbella');
   await expectCount(1);
   assert((await page.locator('.hotel-opening').innerText()).includes('TBA'));
   assert.equal(await page.locator('.opening-type').count(),0);
   await overflow();
 });
 await check('new openings, mixed inventory and saved names',async()=>{
   await page.locator('#resetFilters').click();
   await region.selectOption('overview');
   await showFilters();
   await expectIdle();
   const q=page.locator('#q');
   await q.fill('Essaouira');
   await expectCount(2);
   assert((await page.locator('.hotel-opening').allTextContents()).some(s=>s.includes('33 間套房')));
   await overflow();
   await q.fill('SO/ Jeddah');
   await expectCount(1);
   assert((await page.locator('.hotel-opening').innerText()).includes('136 間客房與套房'));
   await openHotel();
   assert((await dialog.locator('.hotel-card').innerText()).includes('11 戶三房公寓'));await closeHotel();
   await q.fill('Elatos Mountain Escape');
   await expectCount(1);
   assert((await page.locator('.hotel-card h3').innerText()).includes('Elatos Mountain Resort'));
   assert.equal(await page.locator('.opening-type').innerText(),'改裝重開');
   await q.fill('布達拉宮');
   await expectCount(1);
   assert.equal(await page.locator('.hotel-card h3').innerText(),'The Mora Lhasa');
   await overflow();
 });
 const brandDialog=page.locator('#guideDialog');
 const openGroup=async group=>{await group.locator('.group-select').click();await brandDialog.waitFor({state:'visible'});assert(await brandDialog.evaluate(el=>el.open));};
 const closeGroup=async()=>{await brandDialog.locator('#guideDialogClose').click();await brandDialog.waitFor({state:'hidden'});};
 await check('brand guide navigation and nested modal views',async()=>{
   await page.locator('#guideLink').click();await page.waitForURL(/brands\.html/);
   await page.locator('.group-expand').first().waitFor();assert.equal(await page.locator('.group-expand').count(),brandData.groups.length);
   await page.screenshot({path:'browser-results/'+name+'-brands.png',scale:'css'});
   const str=page.locator('#strGuide');assert(!(await str.evaluate(e=>e.open)));
   await str.locator('summary').click();assert(await str.evaluate(e=>e.open));
   assert.equal(await str.locator('dt').count(),6);assert((await str.innerText()).includes('Smith Travel Research'));
   assert.equal(await str.getByRole('link',{name:'STR 官方 Chain Scales 分類表'}).getAttribute('href'),'https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales');
   await overflow();await str.locator('summary').scrollIntoViewIfNeeded();
   await page.screenshot({path:'browser-results/'+name+'-str-guide.png',scale:'css'});
   await str.locator('summary').click();assert(!(await str.evaluate(e=>e.open)));
   const group=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:/^Accor$/})});
   await openGroup(group);
   assert(await brandDialog.locator('[data-guide-tab=history]').isVisible());
   const cat=brandDialog.locator('.brand-category').first();
   assert(await cat.evaluate(e=>e.open));
   await overflow();
   await cat.locator(':scope > summary').scrollIntoViewIfNeeded();
   await page.screenshot({path:'browser-results/'+name+'-brands-expanded.png',scale:'css'});
   const row=cat.locator('.brand-select').first(),brandId=await row.getAttribute('data-brand-id');
   await row.click();
   const card=brandDialog.locator('[data-brand-intro-id="'+brandId+'"]');
   assert(await card.isVisible());
   const labels=await card.locator('.brand-fact strong').allTextContents();
   const requiredLabels=['集團／收錄關係','品牌國別','官方品牌定位','集團品牌分類','品牌星等','市場級距參考','STR 房價級距'];
   assert(requiredLabels.every(label=>labels.includes(label)),'Public card must separate portfolio, stars, market and STR');
   assert(labels.every(label=>[...requiredLabels,'STR 適用範圍','首店所在地','首批據點'].includes(label)),'Internal research fields must not appear on public cards');
   await page.screenshot({path:'browser-results/'+name+'-brand-card.png',scale:'css'});
   await brandDialog.locator('#guideDialogBack').click();
   assert(await row.evaluate(el=>el===document.activeElement));
   await brandDialog.locator('[data-guide-tab=history]').click();
   assert(await brandDialog.locator('#guidePanel-history .corporate-panel').evaluate(e=>e.open));
   await brandDialog.locator('[data-guide-tab=brands]').click();
   await cat.locator(':scope > summary').click();assert(!(await cat.evaluate(e=>e.open)));
   await cat.locator(':scope > summary').click();assert(await cat.evaluate(e=>e.open));
   if(name==='desktop'){await page.keyboard.press('Escape');await brandDialog.waitFor({state:'hidden'});}else await closeGroup();
   assert(await group.locator('.group-select').evaluate(el=>el===document.activeElement));
   await page.locator('#brandSearch').fill('Raffles');await openGroup(group);
   assert(await brandDialog.locator('.brand-select').filter({hasText:'Raffles'}).isVisible());
   await closeGroup();await page.locator('#brandSearch').fill('');await page.locator('#marketFilter').selectOption('luxury');await openGroup(group);
   assert(await brandDialog.locator('.group-show-all').isVisible());
   await brandDialog.locator('.group-show-all').click();
   const expected=brandData.groups.find(g=>g.name==='Accor');
   assert.equal(await brandDialog.locator('.brand-select').count(),expected.brands.length);
   await closeGroup();await page.locator('#marketFilter').selectOption('');await page.locator('#brandSearch').fill('');await overflow();
   await page.getByRole('link',{name:'開幕與訂房',exact:true}).click();await expectIdle();
 });
 await check('Club Med guide only, excluded from opening tracker',async()=>{
   await page.goto(base,{waitUntil:'domcontentloaded'});
   // Former Club Med properties now operated under an unrelated brand remain searchable.
   await page.locator('#q').fill('Club Med Gramado');await expectCount(0);
   await page.goto(base+'brands.html',{waitUntil:'domcontentloaded'});
   await page.locator('#brandSearch').fill('Exclusive Collection');
   const group=page.locator('.group-expand[data-group-id=LHI-GRP-00106]');
   await group.waitFor();assert.equal(await group.count(),1);
   await openGroup(group);
   await brandDialog.locator('[data-guide-tab=history]').click();
   assert((await brandDialog.locator('#guidePanel-history').textContent()).includes('2007'));
   await brandDialog.locator('[data-guide-tab=brands]').click();
   await brandDialog.locator('[data-brand-id=LHI-BRD-00451]').click();
   const detail=brandDialog.locator('[data-brand-intro-id=LHI-BRD-00451]');
   await detail.waitFor();const text=await detail.textContent();
   for(const v of ['法國','西班牙','Exclusive Collection','謐境探索','非統一星等','未獨立確認'])assert(text.includes(v),'Club Med guide missing '+v);
   await overflow();await closeGroup();
   await page.goto(base,{waitUntil:'domcontentloaded'});await expectIdle();assert.deepEqual(errors,[]);
 });
 await check('editorial group cards, overview and chronology',async()=>{
   await page.goto(base+'brands.html',{waitUntil:'domcontentloaded'});
   await page.locator('.group-expand').first().waitFor();
   const cards=await page.locator('.group-expand').evaluateAll(nodes=>nodes.map(card=>({
     id:card.dataset.groupId, counts:[...card.querySelectorAll('.group-card-stat strong')].map(el=>Number(el.textContent)),
     fits:[...card.querySelectorAll('.group-card-cover,.group-name,.group-card-body,.group-action')].every(el=>el.scrollWidth<=el.clientWidth+2)
   })));
   assert.equal(cards.length,brandData.groups.length);
   for(const card of cards){
     const group=brandData.groups.find(g=>g.id===card.id);
     assert.deepEqual(card.counts,[group.brands.length,(group.history||[]).length]);
     assert(card.fits,'Group card text wraps: '+card.id);
   }
   const accor=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:/^Accor$/})});
   await openGroup(accor);
   const odd=await brandDialog.locator('.brand-choice-grid').evaluateAll(grids=>grids.filter(g=>g.children.length%2===1).map(g=>{
     const last=g.lastElementChild,rect=last.getBoundingClientRect(),grid=g.getBoundingClientRect(),pseudo=getComputedStyle(g,'::after');
     return {content:pseudo.content,background:pseudo.backgroundColor,ratio:rect.width/grid.width};
   }));
   assert(odd.length>0,'Accor includes odd portfolios');
   for(const slot of odd){
     if(name==='desktop'){
       assert.equal(slot.content,'""');assert.equal(slot.background,'rgb(255, 255, 255)');assert(slot.ratio>.45&&slot.ratio<.55,'Odd brand stays in the left column');
     }else{
       assert(['none','normal'].includes(slot.content),'No mobile placeholder');assert(slot.ratio>.95,'Mobile remains single-column without a placeholder');
     }
   }
   await brandDialog.locator('[data-guide-tab=about]').click();
   const group=brandData.groups.find(g=>g.name==='Accor');
   const facts=brandDialog.locator('.group-location-facts');
   assert.equal(await facts.locator('.group-origin-fact dd').textContent(),group.country);
   assert.equal(await facts.locator('.group-hq-fact dd').first().textContent(),[group.headquarters.country,group.headquarters.city].filter(Boolean).join('・'));
   assert(await facts.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Location facts must fit without overflow');

   assert.equal(await brandDialog.locator('.group-story .guide-group-description:not(.brand-country-note)').textContent(),group.description);
   const layout=await brandDialog.locator('.group-story').evaluate(story=>{
     const heading=story.querySelector('h3').getBoundingClientRect(),body=story.querySelector('.guide-group-description').getBoundingClientRect(),kicker=story.querySelector('.group-section-kicker').getBoundingClientRect();
     return {display:getComputedStyle(story).display,bodyWidth:body.width,cardWidth:story.clientWidth,headingLeft:heading.left,bodyLeft:body.left,headingTop:heading.top,kickerBottom:kicker.bottom,bodyTop:body.top,headingBottom:heading.bottom};
   });
   assert.equal(layout.display,'block','Group story must not inherit global section grid');
   assert(layout.bodyWidth>=layout.cardWidth-52,'Story uses the full readable card width');
   assert(Math.abs(layout.headingLeft-layout.bodyLeft)<=2&&layout.headingTop>=layout.kickerBottom-1&&layout.bodyTop>=layout.headingBottom-1,'Story kicker, heading and narrative stack in one column');
   assert.equal(await brandDialog.locator('.group-source').evaluate(el=>getComputedStyle(el).display),'block','Official sources stack below heading');
   assert(await brandDialog.locator('.group-source a[href^="https://"]').first().isVisible());
   assert.deepEqual(await brandDialog.locator('.guide-group-stats strong').allTextContents(),[String(group.brands.length),String(group.history.length)]);
   await page.screenshot({path:'browser-results/'+name+'-group-about.png',scale:'css'});
   await brandDialog.locator('[data-guide-tab=history]').click();
   assert.equal(await brandDialog.locator('.corporate-timeline li').count(),group.history.length);
   await page.screenshot({path:'browser-results/'+name+'-group-timeline.png',scale:'css'});
   assert(await brandDialog.locator('.guide-dialog-content').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Group dialog must not scroll horizontally');
   await closeGroup();
   for(const [id,origin,hq] of [['LHI-GRP-00002','香港','瑞士'],['LHI-GRP-00005','美國','新加坡'],['LHI-GRP-00039','新加坡','香港'],['LHI-GRP-00026','日本','無傳統總部']]){
     const locationCard=page.locator('.group-expand[data-group-id="'+id+'"]');
     await openGroup(locationCard);await brandDialog.locator('[data-guide-tab=about]').click();
     assert.equal(await brandDialog.locator('.group-origin-fact dd').textContent(),origin);
     assert((await brandDialog.locator('.group-hq-fact dd').first().textContent()).includes(hq));
     assert(await brandDialog.locator('.group-location-facts').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
     assert(await brandDialog.getByRole('link',{name:/現行總部依據/}).isVisible());
     await closeGroup();
   }
   await overflow();
 });
 await check('collapsed brand summaries and sticky search',async()=>{
   await page.goto(base+'brands.html',{waitUntil:'domcontentloaded'});
   await page.locator('.group-expand').first().waitFor();
   const accor=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:/^Accor$/})});
   assert.deepEqual(await accor.locator('.group-preview-name').allTextContents(),['Raffles','Fairmont','Sofitel']);
   const snapshots=await page.locator('.group-expand').evaluateAll(cards=>cards.map(card=>({
     name:card.querySelector('.group-name').textContent,
     names:[...card.querySelectorAll('.group-preview-name')].map(el=>el.textContent)
   })));
   for(const item of snapshots){
     const g=brandData.groups.find(x=>x.name===item.name);
     assert(g&&item.names.length<=3&&item.names.every(n=>g.brands.some(b=>b.name===n&&b.recordKind!=='operatingPlatform')));
   }
   await page.evaluate(()=>window.scrollTo(0,1400));
   await page.waitForFunction(()=>Math.abs(document.querySelector('.primary-nav').getBoundingClientRect().top)<2);
   await page.locator('#navSearch').click();
   assert(await page.locator('#brandSearch').evaluate(e=>e===document.activeElement));
   await page.locator('#brandSearch').fill('Raffles');
   assert((await accor.locator('.group-preview-name').allTextContents()).includes('Raffles'));
   await overflow();
   await page.locator('#brandSearch').fill('');
 });
 await check('legacy guide URL and runtime errors',async()=>{await page.goto(base+'?view=brands',{waitUntil:'domcontentloaded'});await page.waitForURL(/brands\.html/);await page.locator('.group-expand').first().waitFor();assert.deepEqual(errors,[]);});
 await check('brand guide update date',async()=>{
   const label=page.locator('header #lastUpdated.last-updated');
   const dates=brandData.groups.flatMap(g=>g.brands.flatMap(b=>[b.categoryCheckedAt,b.officialSegmentCheckedAt,b.positioningReviewCheckedAt])).filter(Boolean).sort();
   for(const date of [brandData.heritageUpdated,brandData.countryUpdated])if(date)dates.push(date);dates.sort()
   assert(await label.isVisible());
   assert.equal(await label.innerText(),'Last updated · '+dates.at(-1).replaceAll('-','.'));
   await overflow();
 });
 await check('legacy group alias, founder lookup and new collections',async()=>{
   const q=page.locator('#brandSearch');
   await q.fill('GHM');
   const chedi=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:'Chedi Hospitality'})});
   assert.equal(await chedi.count(),1);
   await openGroup(chedi);
   assert.deepEqual((await brandDialog.locator('.brand-select .brand-name').allTextContents()).sort(),['Chedi','Chedi Origins','Serai']);
   await brandDialog.locator('[data-guide-tab=history]').click();
   assert((await brandDialog.locator('.corporate-timeline').innerText()).includes('2025-03-20'));
   await closeGroup();
   await overflow();
   await q.fill('潘孝銳');
   assert((await page.locator('.group-name').allTextContents()).includes('Silks Hotel Group'));
   await q.fill('蔡辰洋');
   assert((await page.locator('.group-name').allTextContents()).includes('My Humble House Group'));
   await q.fill('');
 });
 await check('overseas founder, former names and sourced timelines',async()=>{
   const q=page.locator('#brandSearch');
   for(const [term,groupName,marker] of [
     ['星野國次','星野集團','1991'],
     ['Lux Hospitality','The Lux Collective','2018-12-31'],
     ['Raymonde Fenestraz','Airelles','1990'],
     ['KSL Capital Partners','Soneva','2025-05-23'],
     ['Starwood Hotels & Resorts Worldwide','Starwood Hotels','2016-09-23']
   ]){
     await q.fill(term);
     const group=page.locator('.group-expand').filter({has:page.getByText(groupName,{exact:true})}).first();
     assert(await group.isVisible(),groupName);
     await openGroup(group);await brandDialog.locator('[data-guide-tab=history]').click();
     const timeline=brandDialog.locator('.corporate-timeline');
     const dates=await timeline.locator('time').allTextContents();
     assert(dates.includes(marker),term+' '+marker);
     assert.deepEqual(dates,[...dates].sort());
     assert.equal(await timeline.locator('a.corporate-source[href^="https://"]').count(),dates.length);
     await overflow();await closeGroup();
   }
   await q.fill('');
 });
 await check('brand and group country filters',async()=>{
   const scope=page.locator('#countryScope'),country=page.locator('#countryFilter');
   const groups=brandData.groups,brands=groups.flatMap(g=>g.brands);
   const verifyOptions=async rows=>{
     const codes=await country.locator('option').evaluateAll(opts=>opts.map(o=>o.value));
     assert.deepEqual(codes.slice(0,2),['','TW']);
     assert.deepEqual(codes.slice(1).sort(),[...new Set(rows.map(x=>x.countryCode||'unknown'))].sort());
   };
   const verifyBrands=async rows=>assert.deepEqual((await page.locator('#brandResults [data-brand-ids]').evaluateAll(els=>els.flatMap(e=>e.dataset.brandIds.split(' ').filter(Boolean)))).sort(),rows.map(b=>b.id).sort());
   assert.equal(await scope.inputValue(),'brand');
   await verifyOptions(brands);
   await country.selectOption('TW');
   await verifyBrands(brands.filter(b=>b.countryCode==='TW'));
   assert(await page.locator('#allianceResults').isHidden());
   await page.locator('#marketFilter').selectOption('luxury');
   await page.locator('#typeFilter').selectOption('resort');
   await page.locator('#brandSearch').fill('The Lalu');
   await verifyBrands(brands.filter(b=>b.name.includes('The Lalu')));
   assert(await page.locator('.group-preview-name').first().isVisible());
   await overflow();
   await page.locator('#brandSearch').fill('');
   await page.locator('#typeFilter').selectOption('');
   await page.locator('#marketFilter').selectOption('');
   if(brands.some(b=>!b.countryCode)){await country.selectOption('unknown');await verifyBrands(brands.filter(b=>!b.countryCode));}else assert.equal(await country.locator('option[value=unknown]').count(),0);
   await country.selectOption('US');
   await verifyBrands(brands.filter(b=>b.countryCode==='US'));
   const conrad=brands.find(b=>b.name==='Conrad');assert.equal(conrad.countryCode,'US');assert.equal(conrad.debutCode,'AU');
   await country.selectOption('SG');
   await verifyBrands(brands.filter(b=>b.countryCode==='SG'));
   await scope.selectOption('group');
   await verifyOptions(groups);
   assert.equal(await country.inputValue(),'SG');
   await verifyBrands(groups.filter(g=>g.countryCode==='SG').flatMap(g=>g.brands));
   await country.selectOption('FR');
   const accor=groups.find(g=>g.name==='Accor');
   await page.locator('#groupFilter').selectOption(accor.id);
   await verifyBrands(accor.brands);
   await scope.selectOption('brand');
   await verifyBrands(accor.brands.filter(b=>b.countryCode==='FR'));
   await page.locator('#groupFilter').selectOption('');
   await country.selectOption('');
   await verifyBrands(brands);
   assert(await page.locator('#allianceResults').isVisible());
   await scope.selectOption('debut');
   await verifyBrands(brands.filter(b=>b.debutCode));
   await country.selectOption('AT');
   await verifyBrands(brands.filter(b=>b.debutCode==='AT'));
   const rubyId=brands.find(b=>b.name==='Ruby').id;
   const rubyGroup=page.locator('[data-brand-ids~="'+rubyId+'"]');await openGroup(rubyGroup);
   const rubyButton=brandDialog.locator('[data-brand-id="'+rubyId+'"]');
   assert((await rubyButton.locator('.brand-country').innerText()).includes('奧地利'));await rubyButton.click();
   const ruby=brandDialog.locator('[data-brand-intro-id="'+rubyId+'"]');
   const places=await ruby.locator('.brand-fact').evaluateAll(facts=>Object.fromEntries(facts.map(el=>[el.querySelector('strong').textContent,el.querySelector('span').textContent])));
   assert.equal(places['品牌國別'],'德國');
   assert.equal(places['首店所在地'],'奧地利');
   assert((await ruby.locator('.brand-facts').innerText()).includes('德國'));
   assert(await ruby.getByRole('link',{name:/品牌沿革與背景/}).isVisible());
   await overflow();await closeGroup();
   await scope.selectOption('brand');
   await country.selectOption('DE');
   await verifyBrands(brands.filter(b=>b.countryCode==='DE'));
   await openGroup(page.locator('[data-brand-ids~="'+rubyId+'"]'));assert((await brandDialog.locator('[data-brand-id="'+rubyId+'"] .brand-country').innerText()).includes('德國'));await closeGroup();
   await country.selectOption('');
   await verifyBrands(brands);
   await overflow();
   assert.deepEqual(errors,[]);
 });
 await check('group and direct brand directory views',async()=>{
   const search=page.locator('#brandSearch'),groupMode=page.locator('#groupView'),brandMode=page.locator('#brandView');
   const groups=brandData.groups,brands=groups.flatMap(g=>g.brands);
   const keyset=async()=> (await page.locator('#brandResults [data-brand-ids]').evaluateAll(els=>els.flatMap(e=>e.dataset.brandIds.split(' ').filter(Boolean)))).sort();
   assert.equal(await groupMode.getAttribute('aria-pressed'),'true');
   await brandMode.click();
   assert.equal(await brandMode.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#brandResults .direct-brand-card').count(),brands.length);
   assert.deepEqual(await keyset(),brands.map(b=>b.id).sort());
   assert(await page.locator('#allianceResults').isHidden());
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-brand-directory.png',scale:'css'});
   await search.fill('Ritz Carlton');
   const cards=page.locator('#brandResults .direct-brand-select');
   await cards.first().waitFor();
   assert.deepEqual(await cards.locator('.direct-brand-name').allTextContents(),['Ritz-Carlton','Ritz-Carlton Reserve']);
   const first=cards.first();
   assert((await first.locator('.direct-brand-owner').innerText()).includes('Marriott International'));
   const ritz=brands.find(b=>b.name==='Ritz-Carlton');
   const id=await first.getAttribute('data-brand-id');
   assert.equal(id,ritz.id);
   await first.click();
   await brandDialog.locator('[data-brand-intro-id="'+id+'"]').waitFor();
   assert(await brandDialog.locator('#guideDialogBack').isVisible());
   await brandDialog.locator('#guideDialogBack').click();
   assert(await brandDialog.locator('[data-guide-tab=brands]').isVisible());
   await closeGroup();
   assert(await first.evaluate(e=>e===document.activeElement));
   assert.equal(await search.inputValue(),'Ritz Carlton');
   await first.click();await brandDialog.waitFor({state:'visible'});
   await page.screenshot({path:'browser-results/'+name+'-brand-direct-modal.png',scale:'css'});
   await closeGroup();
   assert(await first.evaluate(e=>e===document.activeElement));
   await search.fill('');await page.locator('#countryFilter').selectOption('TW');
   assert.deepEqual(await keyset(),brands.filter(b=>b.countryCode==='TW').map(b=>b.id).sort());
   await page.locator('#marketFilter').selectOption('luxury');
   await page.locator('#typeFilter').selectOption('resort');
   const filtered=await keyset();assert(filtered.length>0);
   await groupMode.click();assert.deepEqual(await keyset(),filtered);
   await brandMode.click();assert.deepEqual(await keyset(),filtered);
   assert.equal(await page.locator('#marketFilter').inputValue(),'luxury');
   assert.equal(await page.locator('#typeFilter').inputValue(),'resort');
   await search.fill('The Lalu');assert.equal(await cards.count(),1);
   await search.fill('no-such-brand-43982');assert.equal(await cards.count(),0);
   await search.fill('');await page.locator('#marketFilter').selectOption('');await page.locator('#typeFilter').selectOption('');
   await page.locator('#countryFilter').selectOption('');await page.locator('#countryScope').selectOption('debut');
   assert.deepEqual(await keyset(),brands.filter(b=>b.debutCode).map(b=>b.id).sort());
   await page.locator('#countryFilter').selectOption('AT');assert.deepEqual(await keyset(),brands.filter(b=>b.debutCode==='AT').map(b=>b.id).sort());
   await page.locator('#countryFilter').selectOption('');await page.locator('#countryScope').selectOption('group');
   await page.locator('#countryFilter').selectOption('FR');
   assert.deepEqual(await keyset(),groups.filter(g=>g.countryCode==='FR').flatMap(g=>g.brands).map(b=>b.id).sort());
   await page.locator('#groupFilter').selectOption('LHI-GRP-00001');
   assert.deepEqual(await keyset(),groups.find(g=>g.id==='LHI-GRP-00001').brands.map(b=>b.id).sort());
   await page.locator('#groupFilter').selectOption('');await page.locator('#countryFilter').selectOption('');await page.locator('#countryScope').selectOption('brand');
   await groupMode.click();assert.equal(await page.locator('.group-expand').count(),groups.length);
   assert(await page.locator('#allianceResults').isVisible());
   await overflow();assert.deepEqual(errors,[]);
 });
 await check('brand key facts, supporting details, and sources',async()=>{
   const search=page.locator('#brandSearch');
   await page.locator('#brandView').click();
   const groups=brandData.groups;
   for(const name of ['Ritz-Carlton','Aman','Ruby','Adagio','Murwab Hotel Group']){
     const g=groups.find(g=>g.brands.some(b=>b.name===name));
     const b=g.brands.find(b=>b.name===name);
     await search.fill(name);
     const entry=page.locator('.direct-brand-select[data-brand-id="'+b.id+'"]');
     await entry.click();
     const intro=brandDialog.locator('[data-brand-intro-id="'+b.id+'"]');
     await intro.waitFor();
     const labels=await intro.locator('.brand-key-grid .brand-fact strong').allTextContents();
     assert.deepEqual(labels,['集團／收錄關係','品牌國別','官方品牌定位','STR 房價級距']);
     const facts=await intro.locator('.brand-fact').evaluateAll(facts=>Object.fromEntries(facts.map(el=>[el.querySelector('strong').textContent,el.querySelector('span').textContent])));
     assert(facts['集團／收錄關係'].includes(g.name));
     assert.equal(facts['品牌國別'],b.countryCode?b.country:'待確認');
     assert.equal(facts['品牌星等'],b.officialStarPositioning||'未確認統一星等');
     assert.equal(facts['STR 房價級距'],b.chainScale?b.chainScale+(b.chainScaleAsOf?'（'+b.chainScaleAsOf+'）':''):b.recordKind==='operatingPlatform'?'不適用（營運平台）':'未獨立確認');
     if(b.chainScaleScope&&b.chainScaleScope!=='品牌整體')assert.equal(facts['STR 適用範圍'],b.chainScaleScope);
     if(!b.officialDevelopmentSegment&&!b.officialMarketSegment)assert.equal(facts['官方品牌定位'],b.recordKind==='operatingPlatform'?'不適用（營運平台）':'未確認官方定位');
     if(name==='Aman'){
       assert(facts['官方品牌定位'].includes('私密度假旅宿'));
       assert(facts['市場級距參考'].includes('本站編輯分類'));
     }
     if(name==='Ruby')assert.equal(facts['首店所在地'],'奧地利');
     assert.equal(await intro.locator('.brand-story p:not(.brand-country-note)').textContent(),b.description);
     if(b.countryNote)assert.equal(await intro.locator('.brand-country-note').textContent(),'國別依據：'+b.countryNote);
     else assert.equal(await intro.locator('.brand-country-note').count(),0);
     assert.deepEqual(await intro.locator('.brand-section-title').allTextContents(),['品牌概覽','品牌故事','相關資訊','資料來源']);
     assert(await intro.locator('.brand-source-section .brand-evidence a').count()>0);
     assert(await brandDialog.locator('#guideDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
     await overflow();
     if(name==='Aman'||name==='Ritz-Carlton')await page.screenshot({path:'browser-results/'+(opts.isMobile?'mobile':'desktop')+'-facts-'+b.id+'.png',scale:'css'});
     await closeGroup();
     assert(await entry.evaluate(e=>e===document.activeElement));
   }
   await search.fill('');await page.locator('#groupView').click();
   assert.equal(await page.locator('#brandResults .group-expand').count(),groups.length);
   assert.deepEqual(errors,[]);
 });
 await check('loyalty navigation, tier details, search and comparison',async()=>{
   const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
   const plans=JSON.parse(readFileSync('data/memberships.json','utf8'))
     .filter(p=>!p.end||today<=p.end).map(p=>p.next&&today>=p.next.from?{...p,...p.next}:p);
   await page.locator('nav a[href="memberships.html"]').click();
   await page.locator('#list .program').first().waitFor();
   assert.equal(await page.locator('#list .program').count(),plans.length);
   const heritage=new Map(JSON.parse(readFileSync('data/loyalty-stories.json','utf8')).map(s=>[s.id,s]));
   for(const id of ['hilai-hs','hotelday','relais']){
     assert(!plans.some(p=>p.id===id),id+' not in current comparable plans');
     assert(!heritage.has(id),id+' archived story not surfaced');
     assert.equal(await page.locator('#list #'+id).count(),0,id+' archived card absent');
   }
   const loyalty=page.locator('#loyaltyDialog');
   const openPlan=async(card)=>{await card.locator('.plan-head').click();await loyalty.waitFor({state:'visible'});assert(await loyalty.evaluate(e=>e.open));};
   const closePlan=async()=>{await loyalty.locator('#loyaltyDialogClose').click();await loyalty.waitFor({state:'hidden'});};
   assert(!await loyalty.isVisible());
   assert.equal(await page.locator('#list.gallery .pass svg').count(),plans.length);
   for(const [id,pattern] of [['bonvoy',/12 歲.*2 名/s],['hyatt',/2 成人＋2 兒童/],['lotte',/13 歲/],['centara-the1',/未滿 6 歲/],['one-harmony',/同床/],['emaar',/未滿 6 歲/],['melia-rewards',/第二房/],['shilla',/指定.*參與飯店/],['fans',/Silk/],['jr-hotel',/指定參與飯店/],['wyndham-rewards',/每次.*入住.*(?:2 份|兩份)/],['ascott-star',/中國.*日本/s],['walkerhill-rewards',/未公布免費酒廊權益/] ,['new-otani',/未滿 12 歲/],['mulia-privilege',/指定會員直訂價/],['honors',/Premium Club/]]){
     await openPlan(page.locator('#list #'+id));
     const family=loyalty.locator('.family-terms');
     const breakfast=family.locator('.family-breakfast'),lounge=family.locator('.family-lounge'),evidence=family.locator('.family-evidence');
     assert(!await breakfast.evaluate(e=>e.open)&&!await lounge.evaluate(e=>e.open)&&!await evidence.evaluate(e=>e.open),id+' collapsed by default');
     await breakfast.locator('summary').click();assert(await breakfast.evaluate(e=>e.open));
     assert.deepEqual(await breakfast.locator('thead th').allTextContents(),['適用會籍','兒童年齡','早餐名額','費用','使用條件']);
     assert((await breakfast.locator('tbody tr').count())>0);
     assert(await breakfast.locator('tbody td.family-fee').first().isVisible());
     assert(!await lounge.evaluate(e=>e.open),id+' independent collapse');
     await lounge.locator('summary').click();
     assert.deepEqual(await lounge.locator('thead th').allTextContents(),['適用會籍','兒童年齡','免費攜伴','費用','使用條件']);
     assert((await lounge.locator('tbody tr').count())>0);
     assert.equal(await lounge.locator('.family-lounge-note').innerText(),'詳細使用規定請以各館別公告為準');
     assert(await lounge.locator('.family-lounge-note').isVisible());
     await evidence.locator('summary').click();
     assert.match(await family.innerText(),pattern,id+' family rights');
     assert(!/台北喜來登|東京麗思|新加坡濱海灣康萊德|華盛頓國會山莊|下龍灣|首爾新羅|杜拜 Dusit Thani|關島 Dusit Beach|大阪格蘭比亞|東京 ZEN|新潟 Italia-Ken|Grand Walkerhill|Living Room|礁溪寒沐 MU TOP/.test(await family.innerText()),id+' property examples excluded from family terms');
     if(id==='bonvoy')assert((await breakfast.locator('tbody tr').allTextContents()).every(s=>s.includes('另房')), 'Bonvoy separate room rule applies to both tier rows');
     if(id==='honors')assert.equal(await lounge.locator('tbody tr').count(),4,'Hilton Gold Diamond Reserve standard and Premium Club separate');
     assert(await family.locator('.sources a').count()>0);
     await breakfast.locator('summary').click();assert(!await breakfast.evaluate(e=>e.open));
     assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2),id+' family overflow');
     assert(await family.evaluate(e=>e.getBoundingClientRect().width>=e.parentElement.clientWidth*.8),id+' family must span the detail');
     if(!opts.isMobile)assert(await breakfast.evaluate(e=>e.getBoundingClientRect().width>=e.closest('.family-terms').clientWidth*.9),id+' desktop table must not squeeze into a grid column');
     await closePlan();
   }
   const familyIds=new Set(JSON.parse(readFileSync('data/family-benefits.json','utf8')).map(p=>p.id));
   assert(plans.every(p=>familyIds.has(p.id)),'all current memberships have a family-benefits evidence record');
   const pendingFamily=plans.find(p=>!familyIds.has(p.id));
   if(pendingFamily){
     await openPlan(page.locator('#list #'+pendingFamily.id));
     assert.match(await loyalty.locator('.family-terms').innerText(),/尚未完成專項核對/);
     await closePlan();
   }

   const fontInspector=engine===chromium?await ctx.newCDPSession(page):null;
   if(fontInspector){await fontInspector.send('DOM.enable');await fontInspector.send('CSS.enable')}
   let fontProbe=0;
   const checkChineseFace=async node=>{
     const font=await node.evaluate(async e=>{
       const family=getComputedStyle(e).fontFamily;
       const han=[...e.textContent].filter(c=>/[\p{Script=Han}\u3000-\u30ff\uff00-\uffef]/u.test(c)).join('');
       const query=getComputedStyle(e).fontWeight+' 20px "Hotel TC"';
       const faces=han?await document.fonts.load(query,han):[];
       await document.fonts.ready;
       return {family,han,ready:!han||(faces.length>0&&faces.every(f=>f.status==='loaded')&&document.fonts.check(query,han))};
     });
     assert.match(font.family,/^"?Hotel TC"?[, ]/,'Chinese must use bundled sans first');
     assert(font.ready,'Chinese font must finish loading');
     if(fontInspector&&font.han&&await node.isVisible()){
       const marker='loyalty-font-'+(++fontProbe);
       await node.evaluate((e,id)=>e.setAttribute('data-font-probe',id),marker);
       try{
         const {root}=await fontInspector.send('DOM.getDocument');
         const {nodeId}=await fontInspector.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-font-probe="'+marker+'"]'});
         const {fonts}=await fontInspector.send('CSS.getPlatformFontsForNode',{nodeId});
         const custom=fonts.filter(f=>f.isCustomFont&&/Hotel TC|Noto Sans CJK/i.test(f.familyName));
         assert(custom.reduce((n,f)=>n+f.glyphCount,0)>=[...font.han].length,'Chinese and fullwidth glyphs must be rendered by bundled font: '+font.han+' '+JSON.stringify(fonts));
         assert(fonts.every(f=>!/MingLiU/i.test(f.familyName)),'Serif Chinese fallback must not render');
       }finally{await node.evaluate(e=>e.removeAttribute('data-font-probe'))}
     }
   };
   // Inspect the actual native glyph extents in SVG units and screen pixels,
   // not only CSS classes. All gallery and selected-tier faces must remain
   // readable without horizontal scaling or clipped card lettering.
   const checkCardType=async(svg,label)=>{
     const result=await svg.evaluate(async el=>{
       await document.fonts.ready;
       const rect=el.getBoundingClientRect(),scale=rect.width/el.viewBox.baseVal.width;
       const labels=[...el.querySelectorAll('[data-card-label]')].filter(n=>n.textContent.trim()).map(n=>{
         const b=n.getBBox(),cs=getComputedStyle(n),lines=n.querySelectorAll('tspan');
         return {role:n.dataset.cardLabel,text:n.textContent,size:parseFloat(cs.fontSize),px:parseFloat(cs.fontSize)*scale,
           left:b.x,right:b.x+b.width,top:b.y,bottom:b.y+b.height,
           spans:[...lines].map(line=>{const b=line.getBBox();return {left:b.x,right:b.x+b.width,top:b.y,bottom:b.y+b.height,text:line.textContent}}),
           distorted:n.hasAttribute('textLength')||n.hasAttribute('lengthAdjust')||[...lines].some(x=>x.hasAttribute('textLength')||x.hasAttribute('lengthAdjust'))};
       });
       return {width:rect.width,labels};
     });
     assert(result.width>=245,label+' readable card width');
     for(const a of result.labels){
       assert(!a.distorted,label+' '+a.text+' must use natural glyph widths');
       assert(a.left>=30&&a.right<=249&&a.top>=15&&a.bottom<=263,label+' '+a.text+' overflow '+JSON.stringify(a));
       if(a.role==='tier')assert(a.size>=30&&a.px>=15,label+' tier too small: '+JSON.stringify(a));
       if(a.role==='brand')assert(a.size>=28&&a.px>=14,label+' brand too small: '+JSON.stringify(a));
       assert(a.spans.every(b=>b.right<=249&&b.left>=30),label+' multiline width overflow');
       if(a.text==='InterContinental'||a.text==='Diamond Select（2026）'){
         for(let i=1;i<a.spans.length;i++){
           const left=a.spans[i-1].text,right=a.spans[i].text;
           assert(!/[A-Za-z]$/.test(left)||!/^[a-z]/.test(right),label+' keep intact Latin words: '+JSON.stringify(a.spans));
         }
       }
     }
     const brand=result.labels.find(a=>a.role==='brand'),sub=result.labels.find(a=>a.role==='subtitle'),caption=result.labels.find(a=>a.role==='caption'),tier=result.labels.find(a=>a.role==='tier');
     assert(brand&&tier,label+' full card labels required');
     if(sub)assert(brand.bottom<=sub.top+4,label+' brand and subtitle overlap '+JSON.stringify({brand,sub}));
     if(caption)assert(caption.bottom<=tier.top+4,label+' caption and tier overlap '+JSON.stringify({caption,tier}));
   };
   await checkChineseFace(page.locator('#silks .name'));
   if(plans.some(p=>p.id==='tainan'))await checkChineseFace(page.locator('#tainan .name'));
   if(plans.some(p=>p.id==='amazzing-club'))await checkChineseFace(page.locator('#amazzing-club .name'));
   assert.match(await page.locator('#bonvoy .name').evaluate(e=>getComputedStyle(e).fontFamily),/^Georgia/,'Latin brand title preserves original typography');
   const shown=await page.locator('#list .program').evaluateAll(nodes=>nodes.map(el=>[
     el.id,el.querySelector('.plan-head').dataset.tier,Array.from(el.querySelectorAll('.pass text')).at(-1).textContent
   ]));
   assert.deepEqual(shown,plans.map(p=>[p.id,'0',p.tiers[0].name]));
   for(const p of plans)await checkCardType(page.locator('#'+p.id+' .pass svg'),p.id+' gallery');
   assert.equal(await page.locator('#check-hotels .pass [data-art]').getAttribute('data-art'),'ood-four-frames');
   await checkChineseFace(page.locator('#check-hotels .name'));
   for(const [id,motif] of [['maxx-royalty','belek-golf-course'],['walkerhill-rewards','kimchi-pottery'],['peninsula-companion','peninsula-green-car']]){
      assert.equal(await page.locator('#'+id+' .pass [data-art]').getAttribute('data-art'),motif);
   }
   await checkChineseFace(page.locator('#peninsula-companion .name'));
   for(const [id,motif] of [['ayana-rewards','jimbaran-cliff'],['santhiya-loyalty','lanna-teak-gable'],['constance-echo','echo-coral-branches'],['h-rewards','europaeischer-facade'],['crystalbrook-crowd','story-bridge'],['swire-membership','urban-lattice'],['brochner-a-list','copenhagen-gables'],['mulia-privilege','geger-sculpture']]){
     assert.equal(await page.locator('#'+id+' .pass [data-art]').getAttribute('data-art'),motif);
   }
   const designs=await page.locator('#list .pass [data-art]').evaluateAll(nodes=>nodes.map(n=>n.childElementCount?n.dataset.art:''));
   assert(designs.every(Boolean) && new Set(designs).size===plans.length,'Every program needs a distinct illustration');
   const addedArt={fullon:'tamsui-lovers-tower','caesar-tw':'kenting-shore','rocco-forte-friends':'sicily-olive','lux-private':'two-cocos-isl','jr-hotel':'rail-journey-ticket','new-otani':'edo-koi-pond',fujita:'chinzanso-pagoda','como-club':'shambhala-ginger','sani-rewards':'sani-marina','aethos-members':'villa-helena-garden','humble-life':'onsen-gallery','dusit-gold':'dusit-spire','ascott-star':'raffles-brass-window','melia-rewards':'mallorca-window','onyx-rewards':'pattaya-bay','select-guest':'one-stay-one-meal','club-itc':'gardenia-lotus-pavilion','amazzing-club':'cozzi-blu-porthole','wyndham-rewards':'tbilisi-guest-ledger','choice-privileges':'quality-courts-road','worldhotels-rewards':'global-window-arcade','sonesta-travel-pass':'french-quarter-ironwork','centara-the1':'hua-hin-colonnade','my-millennium':'singapore-shophouse','kaya-club':'side-mountain-lake'};
   for(const [id,art] of Object.entries(addedArt)){
     if(plans.some(p=>p.id===id))assert.equal(await page.locator('#'+id+' .pass [data-art]').getAttribute('data-art'),art,id+' source-linked original artwork');
   }
   for(const [id,art] of Object.entries({seibu:'kihinkan',brilliant:'victorian-lift',ambassador:'belem-stamp','i-prefer':'twelve-windows',ihg:'great-sign'})){
     assert.equal(await page.locator('#'+id+' .pass [data-art]').getAttribute('data-art'),art);
   }
   assert.equal(await page.locator('#slh .pass [id$="-brass"]').count(),1);
   assert.equal(await page.locator('#leaders .pass [id$="-brass"]').count(),0);
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-membership-gallery.png',fullPage:true,scale:'css'});
   await page.locator('#rowMode').click();
   assert.equal(await page.locator('#rowMode').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await page.locator('#list .current-tier').allTextContents(),plans.map(p=>p.tiers[0].name));
   assert(await page.locator('#list .current-tier').first().isVisible());
   assert.equal(await page.locator('#list .pass [data-card-label]:visible').count(),0);
   if(opts.isMobile){
     const aligned=await page.locator('#list .plan-head').evaluateAll(rows=>rows.every(row=>{
       const left=row.getBoundingClientRect().left+parseFloat(getComputedStyle(row).paddingLeft);
       return ['.name','.owner','.brief'].every(selector=>Math.abs(row.querySelector(selector).getBoundingClientRect().left-left)<1);
     }));
     assert(aligned,'Mobile program names, owners and summaries must share a left edge');
   }
   await page.locator('#galleryMode').click();
   assert.equal(await page.locator('#galleryMode').getAttribute('aria-pressed'),'true');
   await page.evaluate(()=>window.scrollTo(0,1400));
   await page.waitForFunction(()=>Math.abs(document.querySelector('.primary-nav').getBoundingClientRect().top)<2);
   await page.locator('#navSearch').click();
   assert(await page.locator('#query').evaluate(e=>e===document.activeElement));
   const q=page.locator('#query');
   for(const name of ['齊來卡','承億文旅會員','Relais & Châteaux Guest Recognition']){
     await q.fill(name);
     assert.equal(await page.locator('#list .program:visible').count(),0,name+' excluded from current search');
   }
   await q.fill('');
   await page.locator('#compare').click();
   assert.deepEqual(await page.locator('#picks .pick-tier select').evaluateAll(els=>els.map(el=>el.value)),['0','0']);
   await page.locator('#back').click();
   await q.fill('Sapphire');
   await openPlan(page.locator('#brilliant'));
   assert.equal(await loyalty.locator('.pass text').last().textContent(),'Sapphire');
   const dimensions=await loyalty.boundingBox();
   assert(dimensions.width<= (opts.isMobile?opts.viewport.width-18:1081));
   assert(dimensions.height<opts.viewport.height);
   assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollHeight>e.clientHeight));
   assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   await page.keyboard.press('Escape');
   await loyalty.waitFor({state:'hidden'});
   assert(await page.locator('#brilliant .plan-head').evaluate(e=>e===document.activeElement));
   await q.fill('');
   await openPlan(page.locator('#brilliant'));
   assert.equal(await loyalty.locator('.tier-choice[aria-pressed=true]').getAttribute('data-index'),'0');
   assert.equal(await loyalty.locator('.matrix .chosen th').textContent(),'Onyx');
   await closePlan();
   await page.locator('#rowMode').click();
   await openPlan(page.locator('#brilliant'));
   await closePlan();
   await page.locator('#galleryMode').click();
   for(const id of plans.map(p=>p.id)){
     const plan=plans.find(p=>p.id===id);
     if(!plan) continue;
     await q.fill(plan.name);
     const card=page.locator('#'+id);
     assert(await card.isVisible());
     await openPlan(card);
     assert.equal(await loyalty.locator('.art-story p').textContent(),plan.artwork.story);
     const history=heritage.get(id),storyBlock=loyalty.locator('.program-history');
     assert.equal(await storyBlock.count(),history?1:0,id+' validated story visibility');
     if(history){
       assert.equal(await storyBlock.evaluate(e=>e.open),false,id+' history collapsed initially');
       await storyBlock.locator('summary').click();
       assert.equal(await storyBlock.evaluate(e=>e.open),true);
       assert.equal(await storyBlock.locator('.history-caption').textContent(),history.caption);
       assert.equal(await storyBlock.locator('.history-narrative').textContent(),history.history);
       assert.equal(await storyBlock.locator('.history-naming').count(),history.naming?1:0);
       if(history.naming){
         assert.equal(await storyBlock.locator('.history-naming p').textContent(),history.naming);
         await checkChineseFace(storyBlock.locator('.history-naming p'));
       }
       assert.deepEqual(await storyBlock.locator('.history-sources a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),history.sources.map(x=>x.url));
       await checkChineseFace(storyBlock.locator('.history-narrative'));
       await checkChineseFace(storyBlock.locator('.history-label strong'));
       assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
       if(id==='fans')await page.screenshot({path:'browser-results/'+name+'-membership-history.png',scale:'css'});
       await storyBlock.locator('summary').click();
       assert.equal(await storyBlock.evaluate(e=>e.open),false);
     }

     assert.deepEqual(await loyalty.locator('.detail > .conditions dd').allTextContents(),[plan.booking,plan.rooms,plan.renewal].filter(Boolean));
     assert.deepEqual(await loyalty.locator('.plan-changes p').allTextContents(),plan.changes||[]);
     assert.deepEqual(await loyalty.locator('.art-story a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),plan.artwork.urls);
     assert.equal(await loyalty.locator('.tier-choice[aria-pressed=true]').getAttribute('data-index'),'0');
     assert.equal(await loyalty.locator('.tier-choice').count(),plan.tiers.length);
     assert.equal(await loyalty.locator('.matrix .chosen th').textContent(),plan.tiers[0].name);
     if(/\p{Script=Han}/u.test(plan.name))await checkChineseFace(loyalty.locator('#loyaltyDialogTitle'));
     const palettes=[];
     for(const [i,tier] of plan.tiers.entries()){
       await loyalty.locator('.tier-choice[data-index="'+i+'"]').click();
       assert.equal(await loyalty.locator('.tier-choice[aria-pressed=true]').getAttribute('data-index'),String(i));
       assert.equal(await loyalty.locator('.matrix .chosen th').textContent(),tier.name);
       assert.deepEqual(await loyalty.locator('.facts dd').allTextContents(),['requirement','earn','breakfast','lounge','upgrade','checkout'].map(key=>tier[key]||'—'));
       assert.equal(await loyalty.locator('.pass text').last().textContent(),tier.name);
       if(/\p{Script=Han}/u.test(tier.name)){
         await checkChineseFace(loyalty.locator('.pass text').last());
         await checkChineseFace(loyalty.locator('.tier-choice[aria-pressed=true]'));
         await checkChineseFace(loyalty.locator('.matrix .chosen th'));
       }
       const svg=loyalty.locator('.pass svg');
       await checkCardType(svg,id+' '+tier.name);
       assert.notEqual(await svg.getAttribute('data-tier-color'),'fallback',id+' needs a named tier color');
       if(Object.hasOwn(addedArt,id)){
         const bounds=await svg.evaluate(async el=>{
           await document.fonts.ready;
           const a=el.querySelector('[data-art]').getBBox(),t=Array.from(el.querySelectorAll('text')).at(-1).getBBox();
           return {art:[a.x,a.y,a.width,a.height],tierRight:t.x+t.width};
         });
         const [x,y,w,h]=bounds.art;
         assert(x>=0&&y>=0&&x+w<=480&&y+h<=300,id+' card art overflow');
         assert(bounds.tierRight<=249,id+' tier text must fit the brand label area');
       }
       const palette=await svg.getAttribute('data-palette');
       assert.equal(await loyalty.locator('.tier-choice[data-index="'+i+'"] svg rect').getAttribute('fill'),'#'+palette.split('-')[0]);
       palettes.push(palette);
     }
     assert.equal(new Set(palettes).size,plan.tiers.length,id+' tier colors are unique');
     await overflow();
     assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2),id+' modal overflow');
     await closePlan();
   }
   await q.fill('嘉佩樂');
   assert(await page.locator('#discovery').isVisible());
   await q.fill('Waldorf Astoria');
   assert.equal(await page.locator('#list .program:visible').count(),1);
   await openPlan(page.locator('#honors'));
   await loyalty.locator('.tier-choice').filter({hasText:'Diamond Reserve'}).click();
   assert.equal(await loyalty.locator('.pass text').last().textContent(),'Diamond Reserve');
   assert((await loyalty.innerText()).includes('18,000'));
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-membership-modal.png',scale:'css'});
   await loyalty.locator('.small-compare').click();
   await loyalty.waitFor({state:'hidden'});
   const left=page.locator('#picks .pick').first().locator('select').last();
   assert.equal(await left.evaluate(el=>el.selectedOptions[0].textContent),'Diamond Reserve');
   await page.locator('#picks .pick').last().locator('select').first().selectOption('hyatt');
   assert.equal(await page.locator('#picks .pick').last().locator('select').last().inputValue(),'0');
   await page.locator('#picks .pick').last().locator('select').last().selectOption({label:'Globalist'});
   assert((await page.locator('#cross').innerText()).includes('100,000'));
   for(const key of ['booking','rooms','renewal']){
     const expected=['honors','hyatt'].map(id=>plans.find(p=>p.id===id)[key]);
     const values=await page.locator('.pair div').allTextContents();
     assert(expected.every(t=>values.includes(t)),'Compare '+key);
   }
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-membership-comparison.png',fullPage:true,scale:'css'});
   await page.evaluate(()=>window.scrollTo(0,1100));
   await page.locator('#picks.condensed').waitFor({state:'visible'});
   assert.equal(await page.locator('#picks select:visible').count(),4);
   assert(!await page.locator('#picks .picked').first().isVisible());
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.locator('#picks .picked').first().waitFor({state:'visible'});
   await page.locator('#back').click();
   await loyalty.waitFor({state:'visible'});
   assert.equal(await loyalty.locator('.pass text').last().textContent(),'Diamond Reserve');
   assert(await loyalty.locator('.small-compare').evaluate(e=>e===document.activeElement));
   await closePlan();
   assert.equal(await q.inputValue(),'Waldorf Astoria');
   await q.fill('no-results-check');
   await page.locator('#reset').click();
   assert.equal(await page.locator('#list .program:visible').count(),plans.length);
   // Extra narrow iPhone-size and common 1366px laptop viewport, without
   // repeating the entire site suite. Exercise long Latin, Chinese and mixed
   // labels plus the comparison's native selectors and modal boundaries.
   const original=page.viewportSize(),probeWidth=opts.isMobile?320:1366;
   await page.setViewportSize({width:probeWidth,height:opts.isMobile?740:900});
   const probes=plans.flatMap(p=>p.tiers.map((tier,i)=>({p,tier,i})))
      .sort((a,b)=>b.tier.name.length-a.tier.name.length).filter((x,i,all)=>all.findIndex(v=>v.p.id===x.p.id)===i).slice(0,10);
   for(const {p,tier,i} of probes){
     await q.fill(p.name);
     await checkCardType(page.locator('#'+p.id+' .pass svg'),probeWidth+' '+p.id+' gallery');
     await openPlan(page.locator('#'+p.id));
     await loyalty.locator('.tier-choice[data-index="'+i+'"]').click();
     assert.equal(await loyalty.locator('.pass text').last().textContent(),tier.name);
     await checkCardType(loyalty.locator('.pass svg'),probeWidth+' '+p.id+' '+tier.name);
     const fits=await loyalty.locator('.tier-choice').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+2&&parseFloat(getComputedStyle(el).fontSize)>=15));
     assert(fits,p.id+' tier-picker typography and width at '+probeWidth);
     assert(await loyalty.locator('#loyaltyDialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
     if(p.id==='worldhotels-rewards'||p.id==='honors')await page.screenshot({path:'browser-results/'+name+'-membership-type-'+probeWidth+'-'+p.id+'.png',scale:'css'});
     await closePlan();
   }
   await q.fill('');
   await page.locator('#compare').click();
   assert(await page.locator('#picks .selected-text').first().isVisible());
   assert.equal(await page.locator('#picks .pass [data-card-label]:visible').count(),0);
   assert(await page.locator('#picks .selected-text').evaluateAll(nodes=>nodes.every(e=>e.scrollWidth<=e.clientWidth+2&&parseFloat(getComputedStyle(e).fontSize)>=15)));
   await overflow();await page.locator('#back').click();
   await page.setViewportSize(original);
   await page.locator('nav a[href^="brands.html"]').click();
   await page.selectOption('#groupFilter','LHI-GRP-00097');
   await openGroup(page.locator('#brandResults .group-expand').first());
   const checkLink=brandDialog.locator('.guide-plan').filter({hasText:'雀客'});
   await checkLink.waitFor();
   await checkLink.click();
   await loyalty.locator('.choose').waitFor();
   assert.match(await loyalty.locator('#loyaltyDialogTitle').innerText(),/雀客/);
   assert(await loyalty.locator('.group-link').isVisible());
   await loyalty.locator('.group-link').click();
   await page.waitForFunction(()=>document.getElementById('groupFilter')?.value==='LHI-GRP-00097');
   await brandDialog.waitFor({state:'visible'});
   assert.match(await brandDialog.getAttribute('aria-label'),/CHECK Hospitality Management/);
   await closeGroup();
   await page.selectOption('#groupFilter','LHI-GRP-00012');
   await openGroup(page.locator('#brandResults .group-expand').first());
   const links=brandDialog.locator('.guide-plan');
   await links.first().waitFor();
   assert.equal(await links.count(),2);
   await links.filter({hasText:'Ambassador'}).click();
   await loyalty.locator('.choose').waitFor();
   assert.match(await loyalty.locator('#loyaltyDialogTitle').innerText(),/Ambassador/);
   await overflow();
   await loyalty.locator('.group-link').click();
   await page.waitForFunction(()=>document.getElementById('groupFilter')?.value==='LHI-GRP-00012');
   assert.equal(await page.locator('#brandResults .group-expand').count(),1);
   assert.deepEqual(errors,[]);
 });
 await check('exact hotel–brand–loyalty navigation',async()=>{
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await expectIdle();
   await page.locator('#q').fill('Park Hyatt Taipei');
   await expectCount(1);
   const hotel=page.locator('.hotel-card').filter({has:page.locator('h3',{hasText:'Park Hyatt Taipei'})});
   await openHotel(hotel);
   const guide=dialog.getByRole('link',{name:'品牌指南 · Park Hyatt'});
   const member=dialog.getByRole('link',{name:'會員制度 · World of Hyatt'});
   await guide.waitFor();await member.waitFor();
   assert.equal(await guide.getAttribute('href'),'brands.html?group=LHI-GRP-00011&brand=LHI-BRD-00058');
   assert.equal(await member.getAttribute('href'),'memberships.html#hyatt');
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-hotel-related.png',fullPage:false,scale:'css'});
   await guide.click();
   const brand=brandDialog.locator('[data-brand-intro-id="LHI-BRD-00058"]');
   await brand.waitFor();assert(await brandDialog.evaluate(e=>e.open));
   await brand.getByRole('link',{name:'會員制度 · World of Hyatt'}).click();
   const plan=page.locator('#loyaltyDialog');
   await plan.waitFor({state:'visible'});
   assert.match(await plan.locator('#loyaltyDialogTitle').innerText(),/World of Hyatt/);
   await plan.locator('.scope-list summary').click();
   const backBrand=plan.locator('.linked-brand',{hasText:'Park Hyatt'});
   await backBrand.waitFor();
   await overflow();
   await backBrand.click();
   await brandDialog.locator('[data-brand-intro-id="LHI-BRD-00058"]').getByRole('link',{name:'查詢此品牌開幕飯店'}).click();
   await expectCount(data.filter(h=>h.row[3]==='Park Hyatt').length);
   assert.equal(new URL(page.url()).searchParams.get('brandId'),'LHI-BRD-00058');
   assert((await page.locator('#applied [data-remove=brand]').innerText()).includes('Park Hyatt'));
   await page.reload({waitUntil:'domcontentloaded'});
   await expectCount(data.filter(h=>h.row[3]==='Park Hyatt').length);
   await page.locator('#applied [data-remove=brand]').click();
   await expectIdle();
   assert(!new URL(page.url()).searchParams.has('brandId'));
   await overflow();assert.deepEqual(errors,[]);
 });
 await check('combined hotel details, reservation dates and filtered CSV',async()=>{
   await page.goto(base+'?region=booking',{waitUntil:'domcontentloaded'});
   const cohort=data.filter(o=>o.booking&&o.row[4]==='2027');
   assert.equal(cohort.length,data.filter(o=>o.row[4]==='2027').length);
   await expectCount(cohort.length);
   assert.equal(await year.inputValue(),'2027');
   const openTag=page.locator('#bookStates [data-state=open] span');
   assert.equal(await openTag.textContent(),'2027 已開放訂房');
   const closedTag=page.locator('#bookStates [data-state=closed] span');
   assert.equal(await closedTag.textContent(),'2027 尚未開放訂房');
   const opened=cohort.filter(o=>o.booking.status==='open');
   const cards=page.locator('#results .hotel-card');
   const selectState=key=>page.locator('#bookStates [data-state='+key+']').click();
   assert.equal(await page.locator('#bookStates [data-state=open] b').textContent(),String(opened.length));
   await selectState('open');await expectCount(opened.length);
   const allVisible=async(expected,checkRates=false)=>{
     const actual=[];
     for(let i=0;i<Math.max(1,Math.ceil(expected.length/24));i++){
       if(i)await page.getByRole('button',{name:'下一頁'}).click();
       const rows=await cards.evaluateAll(nodes=>nodes.map(card=>({
         name:card.dataset.hotelCard,href:card.querySelector('.book-link')?.getAttribute('href'),
         badge:card.querySelector('.book-status').textContent,
         body:card.innerText,dates:card.querySelector('dl')?.innerText||''
       })));
       for(const [rowIndex,r] of rows.entries()){
         actual.push(r.name);
         const o=expected.find(h=>h.row[0]===r.name);
         assert(o,'Wrong hotel '+r.name);
         if(checkRates){
           assert.equal(r.badge,'2027 已開放訂房'+(o.booking.channel?' · '+o.booking.channel:''));
           assert.equal(r.href,o.booking.url);
           assert(r.body.includes(o.booking.localName)&&r.body.includes(o.booking.note));
           for(const day of [o.booking.salesStart,o.booking.salesEnd,o.booking.firstStay,o.booking.sampleStay,o.booking.stayThrough].filter(Boolean)){
             assert(r.dates.includes(day.replaceAll('-','.')),r.name+' '+day);
           }
           await openHotel(cards.nth(rowIndex));
           const details=await dialog.locator('.hotel-detail').textContent();
           if(o.booking.terms)assert(details.includes(o.booking.terms));
           assert(details.includes(o.progress));
           await closeHotel();
         }
       }
       await overflow();
     }
     assert.deepEqual(actual.sort(),expected.map(o=>o.row[0]).sort());
   };
   await allVisible(opened,true);
   const download=page.waitForEvent('download');
   await page.locator('#export').click();
   const csv=readFileSync(await (await download).path(),'utf8');
   assert(csv.includes('Booking Start')&&csv.includes('First Stay')&&csv.includes('Progress'));
   for(const o of opened)assert(csv.includes(o.row[0])&&csv.includes(o.booking.url));
   for(const o of cohort.filter(h=>h.booking.status!=='open'))assert(!csv.includes('"'+o.row[0]+'"'));
   const closed=cohort.filter(o=>o.booking.status==='closed');
   await selectState('closed');await expectCount(closed.length);
   await allVisible(closed);
   const tags=await page.locator('.book-status.closed').allTextContents();
   assert.equal(tags.length,await cards.count());
   assert(tags.every(t=>t==='2027 尚未開放訂房'));
   await year.selectOption('2028');
   assert.equal(await openTag.textContent(),'2028 已開放訂房');
   assert.equal(await closedTag.textContent(),'2028 尚未開放訂房');
   if(!data.some(o=>o.row[4]==='2028'&&o.booking?.status)){
     assert(await page.locator('#noCoverage').isVisible());
     assert(!await page.locator('#bookStates').isVisible());
   }
   await page.locator('#resetFilters').click();
   const areaSearch={europe:'Brach Roma',mea:'Mokolwane Plains',americas:'The Knox',oceania:'Bullo River Station'};
   for(const area of ['china','asia','europe','mea','americas','oceania']){
     const expected=JSON.parse(readFileSync('data/'+area+'.json','utf8')).filter(o=>!o.outOfScope&&o.row[4]==='2027');
     assert(expected.length>0&&expected.every(o=>o.booking?.checked&&o.booking?.url));
     await page.goto(base+'?region=booking&area='+area,{waitUntil:'domcontentloaded'});
     await expectCount(expected.length);
     assert.equal(await region.inputValue(),area);
     if(areaSearch[area]){
       await page.reload({waitUntil:'domcontentloaded'});
       await expectCount(expected.length);
       assert.equal(await region.inputValue(),area);
       await page.locator('#q').fill(areaSearch[area]);
       await expectCount(1);
       await page.locator('#q').fill('');
     }
     for(const state of ['open','closed','pending']){
       const group=expected.filter(o=>o.booking.status===state);
       await selectState(state);
       await expectCount(group.length);
       await allVisible(group);
     }
     await page.locator('#resetFilters').click();
     assert.equal(new URL(page.url()).searchParams.has('area'),false);
     await expectIdle();
   }
   await page.goto(base+'?region=booking&area='+encodeURIComponent('韓國'),{waitUntil:'domcontentloaded'});
   await expectCount(cohort.filter(h=>h.row[1]==='韓國').length);
   assert.equal(await page.locator('#country').inputValue(),'韓國');
   await year.selectOption('TBA');
   const hotels=data.filter(o=>o.row[1]==='韓國'&&o.row[4]==='TBA');
   await expectCount(hotels.length);
   await selectState('pending');
   await allVisible(hotels.filter(h=>h.booking?.status==='pending'));
   await page.locator('#resetFilters').click();
   await expectIdle();
   const tracking='開幕追蹤中';
   assert.equal(await page.locator('#bookStates [data-state=none] span').textContent(),tracking);
   await selectState('none');
   await expectCount(data.filter(h=>!h.booking).length);
   assert.equal(new URL(page.url()).searchParams.get('status'),'none');
   assert.equal(await page.locator('#applied [data-remove=status] span').textContent(),tracking);
   assert(await page.locator('#noCoverage').isVisible());
   assert((await page.locator('#noCoverage').innerText()).includes('開幕前'));
   const tracked=await page.locator('.book-status.none').allTextContents();
   assert(tracked.length>0&&tracked.length===await cards.count()&&tracked.every(t=>t===tracking));
   assert.equal(await page.locator('.book-status.closed, .book-status.pending').count(),0);
   await overflow();
   await page.locator('#applied [data-remove=status]').click();
   await expectIdle();
   assert(!await page.locator('#noCoverage').isVisible());
   await overflow();
   assert.deepEqual(errors,[]);
 });
 }finally{await browser.close()}
}
import {writeFileSync} from 'node:fs';
writeFileSync('browser-results/report.json',JSON.stringify(report,null,2));
if(report.some(x=>!x.pass))process.exitCode=1;
