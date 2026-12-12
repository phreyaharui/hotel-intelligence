// Pure lifecycle rules; no automatic destructive changes.
export const STATES = ["ACTIVE","REVIEW","DORMANT","ON_HOLD","CANCELLED","OPENED"];
const archived = s => ["DORMANT","ON_HOLD","CANCELLED"].includes(s);
const validDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
function addMonths(s,n){const d=new Date(s+"T00:00:00Z"),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,end));return d.toISOString().slice(0,10);}
export function reviewFlags(r,today){
 if(!validDate(today))throw Error("Invalid date");
 if(r.lifecycle==="OPENED")return [];
 const flags=[],d=r.dates||{},status=r.sourceStatus;
 if(archived(r.lifecycle)){const last=d.lastVerified&&d.lastVerified>d.archived?d.lastVerified:d.archived;if(!validDate(last)||addMonths(last,12)<=today)flags.push("ARCHIVE_REVIEW");return flags;}
 if(r.verificationStatus!=="VERIFIED"||!validDate(d.lastVerified))flags.push("UNVERIFIED");
 else if(addMonths(d.lastVerified,status==="OFFICIAL"?6:3)<=today)flags.push("REVIEW_DUE");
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
export function countable(r,{includeDeveloper=false}={}){return ["ACTIVE","REVIEW"].includes(r.lifecycle)&&r.verificationStatus==="VERIFIED"&&(["OFFICIAL","MEDIA_REPORTED"].includes(r.sourceStatus)||(includeDeveloper&&r.sourceStatus==="DEVELOPER_REPORTED"));}
export function partition(records){const out={},ids=new Set();for(const r of records){if(!r.id||ids.has(r.id))throw Error("Duplicate or missing ID");ids.add(r.id);const p=destination(r);(out[p]??=[]).push(r);}return out;}
