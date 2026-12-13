// Directory is opt-in: only individually verified, eligible entries are public.
export const publicEntries=(catalog,key)=>Array.isArray(catalog?.[key])?catalog[key].filter(r=>r.directoryEligible===true&&r.verificationStatus==="VERIFIED"):[];
export function publicPropertyIds(catalog,entity,key){
 if(!publicEntries(catalog,key).some(r=>r.id===entity.id))return [];
 return [...new Set((catalog.propertyLinks||[]).filter(r=>r.status==="VERIFIED"&&r[key==="groups"?"groupId":"brandId"]===entity.id).map(r=>r.propertyId))];
}
export function publicRelations(catalog,groupId){
 const groups=new Set(publicEntries(catalog,"groups").map(r=>r.id)),brands=new Set(publicEntries(catalog,"brands").map(r=>r.id));
 return (catalog.relationships||[]).filter(r=>r.verificationStatus==="VERIFIED"&&r.fromId===groupId&&groups.has(r.fromId)&&brands.has(r.toId));
}
export function displayReviews(r){
 const labels={STAY_REVIEW:"住宿評論",PROFESSIONAL_REVIEW:"專業評論",PREVIEW:"開幕預覽",GUIDE:"旅遊指南"};
 return (Array.isArray(r.reviews)?r.reviews:[]).filter(x=>x&&Object.hasOwn(labels,x.reviewType)&&typeof x.title==="string"&&typeof x.publisher==="string"&&(!(x.reviewType==="STAY_REVIEW"||x.reviewType==="PROFESSIONAL_REVIEW")||r.lifecycle==="OPENED")).map(x=>({...x,label:labels[x.reviewType]}));
}
