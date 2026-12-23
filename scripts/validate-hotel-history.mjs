import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=key=>JSON.parse(readFileSync('data/'+key+'.json','utf8'));
const regions=['taiwan','japan','korea','asia','europe','mea','americas','oceania'];
const groups=Object.fromEntries(regions.map(k=>[k,read(k).filter(o=>!o.outOfScope)]));
const allowed=new Set(Object.values(groups).flat().map(o=>o.row[0]));
const history=read('hotel-history');
const source=vm.runInNewContext(readFileSync('source-links.js','utf8')+'; sourceAddress',{URL});
const validDate=/^\d{4}(?:-\d{2}(?:-\d{2})?|-Q[1-4])?$/;
for(const [name,record] of Object.entries(history)){
 assert(allowed.has(name),'Unknown or archived property '+name);
 assert(/^\d{4}-\d{2}-\d{2}$/.test(record.checked),name+' checked date');
 assert(Array.isArray(record.events)&&record.events.length,name+' events');
 for(const e of record.events){
  assert(e.date===null?e.observed===record.checked:validDate.test(e.date),name+' event date');
  assert(typeof e.type==='string'&&e.type.trim()&&typeof e.summary==='string'&&e.summary.trim(),name+' empty event');
  assert(source(e.source),name+' unsafe or missing source');
 }
}
for(const k of ['taiwan','japan','korea','asia','europe','oceania','mea']){
 for(const o of groups[k])assert(Object.hasOwn(history,o.row[0]),'Missing timeline '+o.row[0]);
}
const e=history['Farglory Hotel Hualien, Vignette Collection'].events;
assert(e.some(x=>x.date==='2002')&&e.some(x=>x.date==='2005-11')&&e.some(x=>x.date===null&&x.summary.includes('2027')));
console.log('Hotel histories:',Object.keys(history).length,'events:',Object.values(history).reduce((n,r)=>n+r.events.length,0));
