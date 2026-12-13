import {destination,reviewFlags,reviewInterval} from "./lifecycle.mjs";
import {trackingBucket,forecastEligible,supplyEligible} from "./scope.mjs";
export const REGIONS=["taiwan","japan","korea","asia","europe","mea","americas","oceania"];
const states=["ACTIVE","REVIEW","DORMANT","ON_HOLD","CANCELLED","OPENED"],sources=["OFFICIAL","MEDIA_REPORTED","DEVELOPER_REPORTED",null];
const isDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const safeUrl=s=>{try{const u=new URL(s);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
export function buildIndex(entries){
 const ids=new Set(),warnings=[],index=[];
 for(const {path,rows} of entries){
 if(!Array.isArray(rows))throw Error("Expected array: "+path);
 for(const r of rows){
 if(typeof r.id!=="string"||!/^LHI-[A-Z]+-\d{5,}$/.test(r.id)||ids.has(r.id))throw Error("Invalid/duplicate ID: "+r.id);ids.add(r.id);
 if(!REGIONS.includes(r.region)||!r.name||!r.country||!states.includes(r.lifecycle)||!sources.includes(r.sourceStatus)||!["PENDING","VERIFIED"].includes(r.verificationStatus))throw Error("Invalid record: "+r.id);
 if(r.openingYear!==null&&(!Number.isInteger(r.openingYear)||r.openingYear<1900||r.openingYear>2200))throw Error("Invalid year: "+r.id);
 if(destination(r)!==path)throw Error("Wrong partition: "+r.id);
 if(!Array.isArray(r.sources)||!Array.isArray(r.history)||!r.dates)throw Error("Missing provenance: "+r.id);
 if(r.sources.some(s=>!safeUrl(s.url)))warnings.push({id:r.id,code:"UNSAFE_OR_INVALID_SOURCE"});
 if(r.verificationStatus==="VERIFIED"&&!r.sources.some(s=>s.verified&&isDate(s.checked)&&s.classification===r.sourceStatus&&safeUrl(s.url)))warnings.push({id:r.id,code:"VERIFIED_EVIDENCE_GAP"});
 if(r.verificationStatus==="VERIFIED"&&!r.sources.some(s=>s.verified&&s.inspection==="PAGE_TEXT"&&safeUrl(s.url)))warnings.push({id:r.id,code:"FULL_SOURCE_REVIEW_NEEDED"});
 if(!isDate(r.dates.lastSourceReview))warnings.push({id:r.id,code:"MISSING_REVIEW_DATE"});
 const {id,name,country,city,brand,group,region,propertyType,sourceStatus,verificationStatus,lifecycle,openingYear,openingKind,trackingScope}=r;
 index.push({id,name,country,city,brand,group,region,propertyType,sourceStatus,verificationStatus,lifecycle,openingYear,openingKind,trackingScope,...(r.formerNameVerified&&r.formerName?{formerName:r.formerName}:{}),...(r.adminArea1?{adminArea1:r.adminArea1,adminArea1Zh:r.adminArea1Zh,adminArea1Type:r.adminArea1Type,adminArea1Aliases:r.adminArea1Aliases||[]}:{}),path});
 }}
 const buckets={};for(const r of index){const k=trackingBucket(r);buckets[k]=(buckets[k]||0)+1}
 return {index,warnings,summary:{total:index.length,buckets,forecastMarkedVerified:index.filter(r=>forecastEligible(r)).length,newBuildMarkedVerified:index.filter(r=>supplyEligible(r)).length}};
}
export function reviewQueue(entries,today,{limit=20}={}){
 if(!isDate(today)||!Number.isInteger(limit)||limit<1)throw Error("Invalid queue options");
 const pending=[];
 for(const {rows} of entries)for(const r of rows){
 const flags=reviewFlags(r,today);
 if(r.lifecycle!=="OPENED"&&r.verificationStatus==="VERIFIED"&&!r.sources.some(s=>s.verified&&s.inspection==="PAGE_TEXT"))flags.push("FULL_SOURCE_REVIEW_NEEDED");
 if(!flags.length)continue;
 const urgent=flags.some(f=>["OPENING_YEAR_PASSED","OPENING_WINDOW_PASSED","MATERIAL_CHANGE_ALERT"].includes(f));
 const priority=urgent?0:flags.includes("RETIREMENT_REVIEW")?1:flags.includes("REVIEW_DUE")||flags.includes("ARCHIVE_REVIEW")?2:3;
 pending.push({id:r.id,name:r.name,region:r.region,flags,priority,intervalDays:reviewInterval(r,today).days,lastReview:r.dates?.lastSourceReview||"",sources:r.sources.map(s=>s.url).filter(safeUrl)});
 }
 pending.sort((a,b)=>a.priority-b.priority||a.lastReview.localeCompare(b.lastReview)||a.id.localeCompare(b.id));
 const ordered=[];for(let p=0;p<=3;p++){const queues=REGIONS.map(g=>pending.filter(r=>r.priority===p&&r.region===g));while(queues.some(q=>q.length))for(const q of queues)if(q.length)ordered.push(q.shift());}
 return {date:today,totalDue:pending.length,limit,selected:ordered.slice(0,limit),remaining:Math.max(0,pending.length-limit)};
}
