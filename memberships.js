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
  function pass(p) {
    const icon = box('span','pass pass-'+p.id);
    icon.setAttribute('aria-hidden','true');
    icon.append(box('span','sun'),box('span','lines'),box('span','border'));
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
  function buildDetail(p) {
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
      [...rows.rows].forEach((r,k)=>r.classList.toggle('chosen',i===k));
      facts.replaceChildren();
      for (const [key,label] of Object.entries(columns)) {
        facts.append(box('dt',null,label),box('dd',null,p.tiers[i][key]||'—'));
      }
    }
    const tierPicker=selector(p.name+' 會籍等級',p.tiers.map((t,i)=>[i,t.name]),p.featured,v=>highlight(Number(v)));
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
    choose(p.featured);
    return {body,choose};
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
    head.append(pass(p),label,brief,kind,arrow);
    label.append(matched);
    root.append(head);
    const record={root,matched,head,detail:null,preferred:p.featured,
      ensure() {
        if (!this.detail) {
          this.detail=buildDetail(p);
          this.root.append(this.detail.body);
          this.detail.choose(this.preferred);
        }
      }};
    head.addEventListener('click',()=>record.ensure());
    root.addEventListener('toggle',()=>{if(root.open)record.ensure()});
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
      if(index!==-1) {
        card.preferred=index;
        card.detail?.choose(index);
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
      title.replaceChildren(pass(s.plan),box('span',null,s.plan.owner));
      tier.replaceChildren(wrapPicker(selector(label+'會籍等級',s.plan.tiers.map((t,k)=>[k,t.name]),s.index,k=>{
        s.index=Number(k);renderPairs();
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
