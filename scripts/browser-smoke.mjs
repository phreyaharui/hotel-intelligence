import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
const base=process.argv.includes('--local')?'http://127.0.0.1:8765/':'https://phreyaharui.github.io/hotel-intelligence/';
const regions=['taiwan','japan','korea','asia','europe','mea','americas','oceania'];
const histories=JSON.parse(readFileSync('data/hotel-history.json','utf8'));
const data=regions.flatMap(k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'))).filter(h=>!h.outOfScope);
const brandData=JSON.parse(readFileSync('data/brands.json','utf8'));
mkdirSync('browser-results',{recursive:true});
const report=[];
for(const [name,engine,opts] of [['desktop',chromium,{viewport:{width:1440,height:900}}],['mobile',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]]){
 const browser=await engine.launch();const ctx=await browser.newContext({...opts,acceptDownloads:true});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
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
   for(const [query,key] of [['Farglory Hotel Hualien','Farglory Hotel Hualien, Vignette Collection'],['Elounda Hills','1 Hotel & Homes Elounda Hills']]){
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
     assert((await timeline.innerText()).includes(key.startsWith('Farglory')?'2002':'2030'));
     assert(await timeline.locator('.hotel-history-hint').isVisible());
     await overflow();
     await timeline.locator('summary').scrollIntoViewIfNeeded();
     await page.screenshot({path:'browser-results/'+name+(key.startsWith('Farglory')?'-farglory':'-elounda')+'-history.png',scale:'css'});
     await closeHotel();
   }
   if(name==='desktop'){
     await page.locator('#resultLine [data-layout=split]').click();
     const panel=page.locator('#splitDetail');const h=panel.locator('.hotel-history');
     assert(await h.isVisible());await h.locator('summary').click();
     assert.equal(await h.locator('li').count(),histories['1 Hotel & Homes Elounda Hills'].events.length);
     await overflow();await page.locator('#resultLine [data-layout=cards]').click();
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
   assert.equal(await page.locator('.book-status').innerText(),'2028 尚未開放');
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
 await check('brand guide navigation and disclosures',async()=>{await page.locator('#guideLink').click();await page.waitForURL(/brands\.html/);await page.locator('.group-expand').first().waitFor();assert.equal(await page.locator('.group-expand').count(),brandData.groups.length);await page.screenshot({path:'browser-results/'+name+'-brands.png',fullPage:false,scale:'css'});const str=page.locator('#strGuide');assert(!(await str.evaluate(e=>e.open)));await str.locator('summary').click();assert(await str.evaluate(e=>e.open));assert.equal(await str.locator('dt').count(),6);assert((await str.innerText()).includes('Smith Travel Research'));assert.equal(await str.getByRole('link',{name:'STR 官方 Chain Scales 分類表'}).getAttribute('href'),'https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales');await overflow();await str.locator('summary').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/'+name+'-str-guide.png',fullPage:false,scale:'css'});await str.locator('summary').click();assert(!(await str.evaluate(e=>e.open)));const group=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:/^Accor$/})});await group.locator(':scope > summary').click();if(name==='desktop'){const width=await group.evaluate(e=>({card:e.getBoundingClientRect().width,directory:e.parentElement.getBoundingClientRect().width}));assert(width.card>=width.directory-2,'Expanded group must span directory width');}await overflow();const cat=group.locator('.brand-category').first();await cat.locator(':scope > summary').click();await cat.locator('.brand-entry summary').first().click();assert(await cat.locator('.brand-entry').first().evaluate(e=>e.open));const card=cat.locator('.brand-entry').first();const labels=await card.locator('.brand-fact strong').allTextContents();const requiredLabels=['品牌發源地','集團品牌分類','品牌星等','市場級距參考','STR 房價級距'];assert(requiredLabels.every(label=>labels.includes(label)),'Public card must separate portfolio, stars, market and STR');assert(labels.every(label=>[...requiredLabels,'STR 適用範圍','首店所在地','首批據點','官方品牌定位'].includes(label)),'Internal research fields must not appear on public cards');await card.locator('summary').scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/'+name+'-brand-card.png',fullPage:false,scale:'css'});await group.locator('.corporate-panel summary').first().click();assert(await group.locator('.corporate-panel').first().evaluate(e=>e.open));await page.locator('#brandSearch').fill('Raffles');assert(await page.locator('.brand-category[open]').count()>0);await page.locator('#brandSearch').fill('');assert(await group.evaluate(e=>e.open));assert(await cat.evaluate(e=>e.open));await overflow();await cat.locator('.brand-entry summary').first().scrollIntoViewIfNeeded();await page.screenshot({path:'browser-results/'+name+'-brands-expanded.png',fullPage:false,scale:'css'});await cat.locator(':scope > summary').click();assert(!(await cat.evaluate(e=>e.open)));await cat.locator(':scope > summary').click();assert(await cat.evaluate(e=>e.open));await group.locator(':scope > summary').click();assert(!(await group.evaluate(e=>e.open)));await page.getByRole('link',{name:'開幕與訂房',exact:true}).click();await expectIdle();});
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
   if(brandData.heritageUpdated){dates.push(brandData.heritageUpdated);dates.sort()}
   assert(await label.isVisible());
   assert.equal(await label.innerText(),'Last updated · '+dates.at(-1).replaceAll('-','.'));
   await overflow();
 });
 await check('legacy group alias, founder lookup and new collections',async()=>{
   const q=page.locator('#brandSearch');
   await q.fill('GHM');
   const chedi=page.locator('.group-expand').filter({has:page.locator('.group-name',{hasText:'Chedi Hospitality'})});
   assert.equal(await chedi.count(),1);
   assert.deepEqual((await chedi.locator('.brand-name').allTextContents()).sort(),['Chedi','Chedi Origins','Serai']);
   await chedi.locator('.corporate-panel summary').first().click();
   assert((await chedi.locator('.corporate-timeline').innerText()).includes('2025-03-20'));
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
     await group.locator('.corporate-panel summary').first().click();
     const timeline=group.locator('.corporate-timeline');
     const dates=await timeline.locator('time').allTextContents();
     assert(dates.includes(marker),term+' '+marker);
     assert.deepEqual(dates,[...dates].sort());
     assert.equal(await timeline.locator('a.corporate-source[href^="https://"]').count(),dates.length);
     await overflow();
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
   const verifyBrands=async rows=>assert.deepEqual((await page.locator('.brand-name').allTextContents()).sort(),rows.map(b=>b.name).sort());
   assert.equal(await scope.inputValue(),'brand');
   await verifyOptions(brands);
   await country.selectOption('TW');
   await verifyBrands(brands.filter(b=>b.countryCode==='TW'));
   assert(await page.locator('#allianceResults').isHidden());
   await page.locator('#marketFilter').selectOption('luxury');
   await page.locator('#typeFilter').selectOption('resort');
   await page.locator('#brandSearch').fill('The Lalu');
   await verifyBrands(brands.filter(b=>b.name.includes('The Lalu')));
   assert(await page.locator('.brand-name').first().isVisible());
   await overflow();
   await page.locator('#brandSearch').fill('');
   await page.locator('#typeFilter').selectOption('');
   await page.locator('#marketFilter').selectOption('');
   await country.selectOption('unknown');
   await verifyBrands(brands.filter(b=>!b.countryCode));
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
   const ruby=page.locator('.brand-entry').filter({has:page.getByText('Ruby',{exact:true})});
   await ruby.locator('summary').click();
   assert((await ruby.locator('.brand-country').innerText()).includes('奧地利'));
   const places=await ruby.locator('.brand-fact').evaluateAll(facts=>Object.fromEntries(facts.map(el=>[el.querySelector('strong').textContent,el.querySelector('span').textContent])));
   assert.equal(places['品牌發源地'],'德國');
   assert.equal(places['首店所在地'],'奧地利');
   assert((await ruby.locator('.brand-facts').innerText()).includes('德國'));
   assert(await ruby.getByRole('link',{name:/品牌沿革與背景/}).isVisible());
   await overflow();
   await scope.selectOption('brand');
   await country.selectOption('DE');
   await verifyBrands(brands.filter(b=>b.countryCode==='DE'));
   assert((await ruby.locator('.brand-country').innerText()).includes('德國'));
   await country.selectOption('');
   await verifyBrands(brands);
   await overflow();
   assert.deepEqual(errors,[]);
 });
 await check('loyalty navigation, tier details, search and comparison',async()=>{
   const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
   const plans=JSON.parse(readFileSync('data/memberships.json','utf8'))
     .filter(p=>!p.end||today<=p.end).map(p=>p.next&&today>=p.next.from?{...p,...p.next}:p);
   await page.locator('nav a[href="memberships.html"]').click();
   await page.locator('#list .program').first().waitFor();
   assert.equal(await page.locator('#list .program').count(),plans.length);
   assert.equal(await page.locator('#list .program[open]').count(),0);
   assert.equal(await page.locator('#list.gallery .pass svg').count(),plans.length);
   const shown=await page.locator('#list .program').evaluateAll(nodes=>nodes.map(el=>[
     el.id,el.querySelector('.plan-head').dataset.tier,Array.from(el.querySelectorAll('.pass text')).at(-1).textContent
   ]));
   assert.deepEqual(shown,plans.map(p=>[p.id,'0',p.tiers[0].name]));
   const designs=await page.locator('#list .pass [data-art]').evaluateAll(nodes=>nodes.map(n=>n.childElementCount?n.dataset.art:''));
   assert(designs.every(Boolean) && new Set(designs).size===plans.length,'Every program needs a distinct illustration');
   for(const [id,art] of Object.entries({seibu:'kihinkan',brilliant:'victorian-lift',ambassador:'belem-stamp','i-prefer':'twelve-windows',ihg:'great-sign'})){
     assert.equal(await page.locator('#'+id+' .pass [data-art]').getAttribute('data-art'),art);
   }
   assert.equal(await page.locator('#slh .pass [id$="-brass"]').count(),1);
   assert.equal(await page.locator('#leaders .pass [id$="-brass"]').count(),0);
   await overflow();
   await page.screenshot({path:'browser-results/'+name+'-membership-gallery.png',fullPage:true,scale:'css'});
   await page.locator('#rowMode').click();
   assert.equal(await page.locator('#rowMode').getAttribute('aria-pressed'),'true');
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
   await page.locator('#compare').click();
   assert.deepEqual(await page.locator('#picks .pick-tier select').evaluateAll(els=>els.map(el=>el.value)),['0','0']);
   await page.locator('#back').click();
   await q.fill('Sapphire');
   await page.locator('#brilliant > summary').click();
   assert.equal(await page.locator('#brilliant .pass text').last().textContent(),'Sapphire');
   await q.fill('');
   assert.equal(await page.locator('#brilliant .tier-choice[aria-pressed=true]').getAttribute('data-index'),'0');
   assert.equal(await page.locator('#brilliant .matrix .chosen th').textContent(),'Onyx');
   await page.locator('#brilliant > summary').click();
   for(const id of plans.map(p=>p.id)){
     const plan=plans.find(p=>p.id===id);
     if(!plan) continue;
     await q.fill(plan.name);
     const card=page.locator('#'+id);
     assert(await card.isVisible());
     await card.locator('summary').first().click();
     assert.equal(await card.locator('.art-story p').textContent(),plan.artwork.story);
     assert.deepEqual(await card.locator('.conditions dd').allTextContents(),[plan.booking,plan.rooms,plan.renewal].filter(Boolean));
     assert.deepEqual(await card.locator('.plan-changes p').allTextContents(),plan.changes||[]);
     assert.deepEqual(await card.locator('.art-story a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),plan.artwork.urls);
     assert.equal(await card.locator('.tier-choice[aria-pressed=true]').getAttribute('data-index'),'0');
     assert.equal(await card.locator('.tier-choice').count(),plan.tiers.length);
     assert.equal(await card.locator('.matrix .chosen th').textContent(),plan.tiers[0].name);
     const palettes=[];
     for(const [i,tier] of plan.tiers.entries()){
       await card.locator('.tier-choice[data-index="'+i+'"]').click();
       assert.equal(await card.locator('.tier-choice[aria-pressed=true]').getAttribute('data-index'),String(i));
       assert.equal(await card.locator('.matrix .chosen th').textContent(),tier.name);
       assert.deepEqual(await card.locator('.facts dd').allTextContents(),['requirement','earn','breakfast','lounge','upgrade','checkout'].map(key=>tier[key]||'—'));
       assert.equal(await card.locator('.pass text').last().textContent(),tier.name);
       const svg=card.locator('.pass svg');
       assert.notEqual(await svg.getAttribute('data-tier-color'),'fallback',id+' needs a named tier color');
       const palette=await svg.getAttribute('data-palette');
       assert.equal(await card.locator('.tier-choice[data-index="'+i+'"] svg rect').getAttribute('fill'),'#'+palette.split('-')[0]);
       palettes.push(palette);
     }
     assert.equal(new Set(palettes).size,plan.tiers.length,id+' tier colors are unique');
     await overflow();
     await card.locator('summary').first().click();
   }
   await q.fill('嘉佩樂');
   assert(await page.locator('#discovery').isVisible());
   await q.fill('Waldorf Astoria');
   assert.equal(await page.locator('#list .program:visible').count(),1);
   await page.locator('#honors > summary').click();
   await page.locator('#honors .tier-choice').filter({hasText:'Diamond Reserve'}).click();
   assert.equal(await page.locator('#honors .pass text').last().textContent(),'Diamond Reserve');
   assert((await page.locator('#honors').innerText()).includes('18,000'));
   await overflow();
   await page.locator('#honors .small-compare').click();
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
   assert.equal(await q.inputValue(),'Waldorf Astoria');
   await q.fill('no-results-check');
   await page.locator('#reset').click();
   assert.equal(await page.locator('#list .program:visible').count(),plans.length);
   await page.locator('nav a[href^="brands.html"]').click();
   await page.selectOption('#groupFilter','LHI-GRP-00012');
   const links=page.locator('#brandResults .guide-plan');
   await links.first().waitFor();
   assert.equal(await links.count(),2);
   await links.filter({hasText:'Ambassador'}).click();
   await page.locator('#ambassador[open] .choose').waitFor();
   await overflow();
   await page.locator('#ambassador .group-link').click();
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
   const brand=page.locator('[data-brand-id="LHI-BRD-00058"]');
   await brand.waitFor();
   assert.equal(await page.locator('.brand-entry').count(),1);
   assert(await brand.evaluate(e=>e.open));
   await brand.getByRole('link',{name:'會員制度 · World of Hyatt'}).click();
   const plan=page.locator('#hyatt');
   await plan.waitFor();
   await plan.locator('.scope-list summary').click();
   const backBrand=plan.locator('.linked-brand',{hasText:'Park Hyatt'});
   await backBrand.waitFor();
   await overflow();
   await backBrand.click();
   await page.locator('[data-brand-id="LHI-BRD-00058"]').getByRole('link',{name:'查詢此品牌開幕飯店'}).click();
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
   assert.equal(await openTag.textContent(),'2027 已開放');
   const closedTag=page.locator('#bookStates [data-state=closed] span');
   assert.equal(await closedTag.textContent(),'2027 尚未開放');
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
           assert.equal(r.badge,'2027 已開放'+(o.booking.channel?' · '+o.booking.channel:''));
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
   assert(tags.every(t=>t==='2027 尚未開放'));
   await year.selectOption('2028');
   assert.equal(await openTag.textContent(),'2028 已開放');
   assert.equal(await closedTag.textContent(),'2028 尚未開放');
   if(!data.some(o=>o.row[4]==='2028'&&o.booking?.status)){
     assert(await page.locator('#noCoverage').isVisible());
     assert(!await page.locator('#bookStates').isVisible());
   }
   await page.locator('#resetFilters').click();
   const areaSearch={europe:'Brach Roma',mea:'Mokolwane Plains',americas:'The Knox',oceania:'Bullo River Station'};
   for(const area of ['asia','europe','mea','americas','oceania']){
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
