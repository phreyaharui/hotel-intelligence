import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const base=process.argv.includes('--local')?'http://127.0.0.1:8765/':'https://phreyaharui.github.io/hotel-intelligence/';
const stories=JSON.parse(readFileSync('data/group-stories.json','utf8')).stories;
const out=[];
mkdirSync('browser-results',{recursive:true});
for(const [name,engine,opts] of [
 ['desktop',chromium,{viewport:{width:1440,height:900}}],
 ['mobile',process.env.HOTEL_SMOKE_MOBILE_CHROMIUM==='1'?chromium:webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}],
 ['narrow',process.env.HOTEL_SMOKE_MOBILE_CHROMIUM==='1'?chromium:webkit,{viewport:{width:320,height:720},isMobile:true,hasTouch:true,deviceScaleFactor:2}]
]){
 const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const page=await browser.newPage(opts);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const waitCount=n=>page.waitForFunction(n=>document.querySelector('#storyCount')?.textContent==='顯示 '+n+' 則小故事',n);
 const overflow=async()=>{assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Page overflow');if(await page.locator('#storyDialog').isVisible())assert(await page.locator('#storyDetail').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Dialog overflow');};
 try{
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#startPrompt').waitFor({state:'visible'});
  const updateLink=page.locator('.latest-update-link');
  const updateHref=await updateLink.getAttribute('href');
  // The editorial release may point to a region, updated brand guide or memberships.
  const updateUrl=new URL(updateHref,base);
  assert.equal(updateUrl.origin,new URL(base).origin);
  if(updateUrl.pathname===new URL('brands.html',base).pathname){
   await updateLink.click();
   await page.locator('.group-expand').first().waitFor({state:'visible'});
   assert.equal(new URL(page.url()).pathname,updateUrl.pathname);
  }else if(updateUrl.pathname===new URL('memberships.html',base).pathname){
   await updateLink.click();
   await page.locator('#list .pass').first().waitFor({state:'visible'});
   assert.equal(new URL(page.url()).pathname,updateUrl.pathname);
  }else{
   const region=updateUrl.searchParams.get('region');
   assert.equal(updateUrl.pathname,new URL('index.html',base).pathname);
   assert(/^[a-z]+$/.test(region||'')&&(await page.locator('#region option').evaluateAll(opts=>opts.map(o=>o.value))).includes(region));
   const expected=JSON.parse(readFileSync('data/'+region+'.json','utf8')).filter(h=>!h.outOfScope).length;
   assert(expected>0);
   await updateLink.click();
   await page.locator('#results .hotel-card').first().waitFor({state:'visible'});
   assert.equal(await page.locator('#region').inputValue(),region);
   await page.waitForFunction(n=>document.querySelector('#count')?.textContent.includes('符合 '+n+' 間'),expected);
  }
  await page.goto(base+'brands.html',{waitUntil:'domcontentloaded'});
  await page.locator('.group-stories-entry').click();await waitCount(stories.length);
  assert.equal(await page.title(),'飯店拾光｜品牌沿革與小故事');await overflow();
  await page.goto(base+'brands.html',{waitUntil:'domcontentloaded'});
  await page.locator('.group-stories-entry').click();await waitCount(stories.length);await overflow();
  await page.screenshot({path:'browser-results/stories-'+name+'-list.png',scale:'css'});
  await page.locator('#storyQuery').fill('Denizen');await waitCount(1);
  await page.locator('#storyQuery').fill('');await waitCount(stories.length);
  await page.locator('#storyKind').selectOption('單館換牌');await waitCount(stories.filter(s=>s.kind==='單館換牌').length);
  await page.locator('#storyKind').selectOption('');await waitCount(stories.length);
  for(const kind of ['創辦故事','品牌符號','經典服務']){
   await page.locator('#storyKind').selectOption(kind);await waitCount(stories.filter(s=>s.kind===kind).length);
  }
  await page.locator('#storyKind').selectOption('');await waitCount(stories.length);
  await page.locator('#storyGroup').selectOption('LHI-GRP-00017');await waitCount(stories.filter(s=>s.groups.some(g=>g[0]==='LHI-GRP-00017')).length);
  await page.locator('#storyGroup').selectOption('');await waitCount(stories.length);
  for(const s of stories){
   const button=page.locator('[data-story-id="'+s.id+'"]');await button.click();
   const dialog=page.locator('#storyDialog');await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.locator('#storyTitle').innerText(),s.title);
   assert.equal(await dialog.locator('.story-narrative p').count(),s.narrative.length);
   assert.equal(await dialog.locator('.story-timeline li').count(),s.facts.length);
   assert.equal(await dialog.locator('.story-sources li').count(),s.sources.length);
   const sources=await dialog.locator('.story-sources a').evaluateAll(els=>els.map(a=>[a.href,a.target,a.rel]));
   assert.deepEqual(sources,s.sources.map(([,url])=>[new URL(url).href,'_blank','noopener noreferrer']));
   await overflow();
   if(s.id==='denizen-starwood'||s.id==='regent-silks-ihg'||s.id==='marriott-root-beer'||s.id==='waldorf-astor-family'){await page.screenshot({path:'browser-results/stories-'+name+'-'+s.id+'.png',scale:'css'});}
   await dialog.locator('#storyClose').click();await dialog.waitFor({state:'hidden'});
   assert(await button.evaluate(el=>el===document.activeElement));
  }
  await page.goto(base+'stories.html?story=two-starwoods',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#storyDialog')?.open);
  assert.equal(await page.locator('#storyTitle').textContent(),stories.find(s=>s.id==='two-starwoods').title);
  await page.locator('.story-group-links a[href*="LHI-GRP-00017"]').click();
  await page.waitForFunction(()=>document.querySelector('#guideDialog')?.open);
  const storyEntry=page.locator('#guideDialog .group-stories-shortcut');assert(await storyEntry.isVisible());
  await storyEntry.click();await waitCount(stories.filter(s=>s.groups.some(g=>g[0]==='LHI-GRP-00017')).length);
  assert.equal(await page.locator('#storyGroup').inputValue(),'LHI-GRP-00017');await overflow();
  const loaded=await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(f=>f.family.includes('Hotel TC')&&f.status==='loaded')});
  assert(loaded,'Chinese font not loaded');assert.deepEqual(errors,[]);
  out.push({name,pass:true,stories:stories.length});console.log(name,'story smoke PASS');
 }catch(e){console.error(name,'story smoke FAIL',e);out.push({name,pass:false,error:e.message});await page.screenshot({path:'browser-results/stories-'+name+'-fail.png'}).catch(()=>{});}
 finally{await browser.close();}
}
writeFileSync('browser-results/stories-report.json',JSON.stringify(out,null,2));
if(out.some(r=>!r.pass))process.exitCode=1;
