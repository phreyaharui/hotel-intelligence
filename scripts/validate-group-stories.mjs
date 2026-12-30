import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const data=JSON.parse(readFileSync('data/group-stories.json','utf8'));
const groups=new Set(JSON.parse(readFileSync('data/brands.json','utf8')).groups.map(g=>g.id));
const ids=new Set();
const str=v=>typeof v==='string'&&v.trim().length>0;
assert.match(data.updated,/^\d{4}-\d{2}-\d{2}$/);
assert(Array.isArray(data.stories)&&data.stories.length>0);
for(const s of data.stories){
 assert.match(s.id,/^[a-z0-9-]+$/);assert(!ids.has(s.id));ids.add(s.id);
 for(const key of ['kind','title','summary','takeaway'])assert(str(s[key]),s.id+' '+key);
 assert(s.groups.length>=1&&new Set(s.groups.map(g=>g[0])).size===s.groups.length);for(const [id,label] of s.groups){assert(groups.has(id));assert(str(label));}
 assert(s.relations.length>=2);for(const relation of s.relations)assert(relation.length===3&&relation.every(str));
 assert(s.facts.length>=2&&s.sources.length>=2);
 for(const [label,source] of s.sources){assert(str(label));const u=new URL(source);assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.port);}
 assert(Array.isArray(s.narrative)&&s.narrative.length>=2,s.id+' narrative');
 for(const [body,ref] of s.narrative){assert(str(body));for(const n of (Array.isArray(ref)?ref:[ref]))assert(Number.isInteger(n)&&n>=1&&n<=s.sources.length,s.id+' narrative citation');}
 for(const [date,body,ref] of s.facts){assert(str(date)&&str(body));for(const n of (Array.isArray(ref)?ref:[ref]))assert(Number.isInteger(n)&&n>=1&&n<=s.sources.length,s.id+' citation');}
}
console.log('Validated '+ids.size+' group stories with '+data.stories.reduce((n,s)=>n+s.sources.length,0)+' source references.');
