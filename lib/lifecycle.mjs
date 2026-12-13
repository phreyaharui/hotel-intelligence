import {forecastEligible} from "./scope.mjs";
// Pure lifecycle rules; no automatic destructive changes.
export const STATES = ["ACTIVE","REVIEW","DORMANT","ON_HOLD","CANCELLED","OPENED"];
const archived = s => ["DORMANT","ON_HOLD","CANCELLED"].includes(s);
const validDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
function addMonths(s,n){const d=new Date(s+"T00:00:00Z"),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,end));return d.toISOString().slice(0,10);}

const dayDiff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000;
export function reviewInterval(r,today){
 if(!validDate(today))throw Error("Invalid date");
 const year=r.openingYear;
 const start=validDate(r.expectedOpeningStart)?r.expectedOpeningStart:Number.isInteger(year)?String(year)+"-01-01":null;
 const end=validDate(r.expectedOpeningEnd)?r.expectedOpeningEnd:Number.isInteger(year)?String(year)+"-12-31":null;
 const days=start?Math.max(0,dayDiff(start,today)):Infinity;
 const base=r.sourceStatus==="OFFICIAL"?180:90;
 const near=days<90?14:days<180?30:days<365?90:180;
 const stage={PLANNING:180,DESIGN:180,PERMITTING:180,GROUNDWORK:180,STRUCTURE:180,FIT_OUT:90,PRE_OPENING:30,IMMINENT:14}[r.developmentStage]??180;
 return {days:Math.min(base,near,stage),start,end,overdue:!!end&&end<today};
}

export function reviewFlags(r,today){
 if(!validDate(today))throw Error("Invalid date");
 if(r.lifecycle==="OPENED")return [];
 const flags=[],d=r.dates||{},status=r.sourceStatus;
 if(archived(r.lifecycle)){const last=d.lastVerified&&d.lastVerified>d.archived?d.lastVerified:d.archived;if(!validDate(last)||addMonths(last,12)<=today)flags.push("ARCHIVE_REVIEW");return flags;}
 if(r.verificationStatus!=="VERIFIED"||!validDate(d.lastVerified))flags.push("UNVERIFIED");
 else {
 const interval=reviewInterval(r,today);
 const anchor=validDate(d.lastEvidenceAsOf)&&d.lastEvidenceAsOf<d.lastVerified?d.lastEvidenceAsOf:d.lastVerified;
 if(dayDiff(today,anchor)>=interval.days)flags.push("REVIEW_DUE");
 }
 if(r.materialChangeAlert===true)flags.push("MATERIAL_CHANGE_ALERT");
 if(Number.isInteger(r.openingYear)&&r.openingYear<Number(today.slice(0,4)))flags.push("OPENING_YEAR_PASSED");
 if(validDate(r.expectedOpeningEnd)&&r.expectedOpeningEnd<today)flags.push("OPENING_WINDOW_PASSED");
 const months={OFFICIAL:36,MEDIA_REPORTED:24,DEVELOPER_REPORTED:12}[status];
 if(months&&validDate(d.lastMaterialProgress)&&addMonths(d.lastMaterialProgress,months)<=today)flags.push("RETIREMENT_REVIEW");
 return flags;
}
export function transition(r,next,{date,reason,evidence=[],reviewed=false,actualOpeningDate=null}={}){
 if(!STATES.includes(r.lifecycle)||!STATES.includes(next)||next===r.lifecycle||!validDate(date)||typeof reason!=="string"||!reason.trim())throw Error("Invalid transition");
 if(r.lifecycle==="OPENED")throw Error("Opened record requires correction workflow");
 if(next==="DORMANT"&&!reviewed)throw Error("Documented review required");
 if(["ACTIVE","ON_HOLD","CANCELLED","OPENED"].includes(next)||(archived(r.lifecycle)&&!archived(next))) {
 if(!reviewed||!evidence.some(e=>e&&e.verified===true&&["OFFICIAL","MEDIA_REPORTED","DEVELOPER_REPORTED"].includes(e.classification)&&typeof e.url==="string"&&/^https?:\/\/[^\s/]+/i.test(e.url)))throw Error("Reviewed verified evidence required");
 }
 if(next==="ACTIVE"&&r.verificationStatus!=="VERIFIED")throw Error("Verify record first");
 if(next==="OPENED"&&(!validDate(actualOpeningDate)||actualOpeningDate>date))throw Error("Actual opening date required");
 const dates={...r.dates,archived:archived(next)?date:null};
 return {...r,lifecycle:next,dates,...(next==="OPENED"?{actualOpeningDate}:{}),history:[...(r.history||[]),{event:"LIFECYCLE_CHANGED",date,from:r.lifecycle,to:next,reason,evidence,reviewed}]};
}
export function destination(r){if(r.lifecycle==="OPENED"){if(!validDate(r.actualOpeningDate))throw Error("Missing actual opening date");return "data/historical/"+r.actualOpeningDate.slice(0,4)+".json";}if(!/^(taiwan|japan|korea|asia|europe|mea|americas|oceania)$/.test(r.region))throw Error("Invalid region");return "data/"+(archived(r.lifecycle)?"archive":"upcoming")+"/"+r.region+".json";}
export function countable(r,{includeDeveloper=false,includeTBA=true}={}){return forecastEligible(r,{includeDeveloper,includeTBA});}
export function partition(records){const out={},ids=new Set();for(const r of records){if(!r.id||ids.has(r.id))throw Error("Duplicate or missing ID");ids.add(r.id);const p=destination(r);(out[p]??=[]).push(r);}return out;}
