// Shared scope rules for the opening forecast and review queues.
export function trackingBucket(r){
 if(r.lifecycle==="OPENED")return "historical";
 if(["DORMANT","ON_HOLD","CANCELLED"].includes(r.lifecycle))return "archive";
 if(r.trackingScope==="LONG_TERM"||Number.isInteger(r.openingYear)&&r.openingYear>2030)return "longterm";
 if(r.trackingScope||Number.isInteger(r.openingYear)&&r.openingYear<2027)return "review";
 if(!["ACTIVE","REVIEW"].includes(r.lifecycle))return "review";
 return "upcoming";
}
export function forecastEligible(r,{includeDeveloper=false,includeTBA=false}={}){
 return trackingBucket(r)==="upcoming"&&r.verificationStatus==="VERIFIED"&&
 (Number.isInteger(r.openingYear)&&r.openingYear>=2027&&r.openingYear<=2030||includeTBA&&r.openingYear===null)&&
 (["OFFICIAL","MEDIA_REPORTED"].includes(r.sourceStatus)||includeDeveloper&&r.sourceStatus==="DEVELOPER_REPORTED");
}
export function supplyEligible(r,opts){return forecastEligible(r,opts)&&r.openingKind==="NEW_BUILD";}
