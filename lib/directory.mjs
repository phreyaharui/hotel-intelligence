// Directory is opt-in: only individually verified, eligible entries are public.
export const publicEntries=(catalog,key)=>Array.isArray(catalog?.[key])?catalog[key].filter(r=>r.directoryEligible===true&&r.verificationStatus==="VERIFIED"):[];
export function publicPropertyIds(catalog,entity,key){
 if(key!=="groups"&&key!=="brands")return [];
 if(!publicEntries(catalog,key).some(r=>r.id===entity.id))return [];
 return [...new Set((catalog.propertyLinks||[]).filter(r=>r.status==="VERIFIED"&&r[key==="groups"?"groupId":"brandId"]===entity.id).map(r=>r.propertyId))];
}
export function publicRelations(catalog,groupId){
 const groups=new Set(publicEntries(catalog,"groups").map(r=>r.id)),brands=new Set(publicEntries(catalog,"brands").map(r=>r.id));
 return (catalog.relationships||[]).filter(r=>r.verificationStatus==="VERIFIED"&&r.fromId===groupId&&groups.has(r.fromId)&&brands.has(r.toId));
}
