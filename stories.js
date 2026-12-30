'use strict';
const $=id=>document.getElementById(id);
const dialog=$('storyDialog'), detail=$('storyDetail'), grid=$('storyResults');
let stories=[], opener=null;
const node=(tag,cls='',value='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value)el.textContent=value;return el;};
function link(label,url,external=false,cls=''){
  const a=node('a',cls,label);a.href=url;
  if(external){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
}
function openStory(story,button=null){
  if(!story)return;
  opener=button;
  const title=node('h2','',story.title);title.id='storyTitle';
  const kind=node('span','story-kind',story.kind);
  const deck=node('p','story-deck',story.summary);
  const narrative=node('section','story-section story-narrative');
  narrative.append(node('h3','','故事正文'));
  for(const [body,evidence] of story.narrative||[]){
    const paragraph=node('p','',body);
    for(const ref of Array.isArray(evidence)?evidence:[evidence]){
      const source=story.sources[ref-1];const address=source&&sourceAddress(source[1]);
      if(address)paragraph.append(link('['+ref+']',address,true,'story-inline-source'));
    }
    narrative.append(paragraph);
  }
  const map=node('section','story-section');map.append(node('h3','','關係脈絡'));
  const visual=node('div','story-map');
  for(const [from,relation,to] of story.relations){const row=node('div','story-map-row');row.append(node('span','story-map-node',from),node('span','story-map-link',relation),node('span','story-map-node',to));visual.append(row);}
  map.append(visual);
  const events=node('section','story-section');events.append(node('h3','','故事時間軸'));
  const timeline=node('ol','story-timeline');
  for(const [date,body,evidence] of story.facts){
    const row=node('li'), text=node('p','',body);row.append(node('time','',date),text);
    for(const ref of Array.isArray(evidence)?evidence:[evidence]){const source=story.sources[ref-1];const address=source&&sourceAddress(source[1]);if(address)text.append(link('['+ref+']',address,true,'story-inline-source'));}
    timeline.append(row);
  }
  events.append(timeline);
  const takeaway=node('section','story-takeaway');takeaway.append(node('h3','','容易搞混的一點'),node('p','',story.takeaway));
  const groups=node('section','story-section');groups.append(node('h3','','相關集團'));
  const groupLinks=node('div','story-group-links');
  for(const [id,label] of story.groups)if(/^LHI-GRP-\d{5}$/.test(id))groupLinks.append(link(label,'brands.html?group='+encodeURIComponent(id)));
  groups.append(groupLinks);
  const sourceSection=node('section','story-section');sourceSection.append(node('h3','','資料來源'));
  const sources=node('ol','story-sources');
  for(const [label,url] of story.sources){const address=sourceAddress(url);if(address){const li=node('li');li.append(link(label,address,true));sources.append(li);}}
  sourceSection.append(sources);
  detail.replaceChildren(kind,title,deck,...(story.narrative?.length?[narrative]:[]),map,events,takeaway,groups,sourceSection);
  if(!dialog.open)dialog.showModal();
  detail.scrollTop=0;$('storyClose').focus({preventScroll:true});
}
function render(){
  const query=$('storyQuery').value.trim().toLowerCase(), group=$('storyGroup').value, kind=$('storyKind').value;
  const filtered=stories.filter(s=>(!group||s.groups.some(g=>g[0]===group))&&(!kind||s.kind===kind)&&(!query||[s.title,s.summary,s.kind,s.takeaway,...s.groups.map(g=>g[1]),...s.relations.flat(),...s.facts.map(f=>f[1]),...(s.narrative||[]).map(p=>p[0])].join(' ').toLowerCase().includes(query)));
  $('storyCount').textContent='顯示 '+filtered.length+' 則小故事';
  const cards=filtered.map(s=>{
    const card=node('article','story-card'), button=node('button');button.type='button';button.dataset.storyId=s.id;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','storyDialog');
    const top=node('span','story-card-top');top.append(node('span','story-kind',s.kind),node('span','story-source-count',s.sources.length+' 筆來源'));
    const chips=node('span','story-card-bottom');
    for(const [,label] of s.groups)chips.append(node('span','story-chip',label));
    button.append(top,node('span','story-card-name',s.title),node('span','story-card-summary',s.summary),chips,node('span','story-card-action','閱讀小故事'));
    button.addEventListener('click',()=>openStory(s,button));card.append(button);return card;
  });
  grid.replaceChildren(...(cards.length?cards:[node('p','','目前沒有符合條件的小故事。')]));
}
async function load(){
  try{
    const response=await fetch('data/group-stories.json',{cache:'no-cache'});
    if(!response.ok)throw Error(response.status);
    const data=await response.json();stories=data.stories;
    $('storyUpdated').textContent='Last updated · '+data.updated.replaceAll('-','.');
    const groups=new Map(stories.flatMap(s=>s.groups));const group=$('storyGroup');
    group.replaceChildren(new Option('所有集團',''),...[...groups].sort((a,b)=>a[1].localeCompare(b[1],'zh-Hant')).map(([id,label])=>new Option(label,id)));
    $('storyKind').replaceChildren(new Option('所有類型',''),...[...new Set(stories.map(s=>s.kind))].map(value=>new Option(value,value)));
    const params=new URLSearchParams(location.search),groupParam=params.get('group'),storyParam=params.get('story');
    if(groups.has(groupParam))group.value=groupParam;
    render();
    if(storyParam){const story=stories.find(s=>s.id===storyParam);if(story)openStory(story,[...grid.querySelectorAll('button')].find(b=>b.dataset.storyId===story.id));}
  }catch(e){$('storyCount').textContent='資料載入失敗，請重新載入頁面。';}
}
$('storyQuery').addEventListener('input',render);$('storyKind').addEventListener('change',render);$('storyGroup').addEventListener('change',render);
$('storyClose').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
load();
