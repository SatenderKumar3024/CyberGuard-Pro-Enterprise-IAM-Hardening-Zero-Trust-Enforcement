// Closed evidence vocabulary. No model text, credentials or cloud access.
export const rules = [
  ['owner','Owner assigned','high','AC-2','Assign a named accountable owner and record the review date.'],
  ['scoped','Least privilege','critical','AC-6','Restrict permissions to required actions and resources. Review effective inherited grants.'],
  ['temporary','Short-lived access','high','AC-6','Use expiring sessions or workload federation instead of persistent keys.'],
  ['logged','Activity recorded','high','AU-12','Verify that a test action appears in the protected audit destination.'],
  ['mfa','Phishing-resistant MFA','critical','IA-2','Verify a phishing-resistant method at sign-in. Keep tested emergency access separate.','human'],
  ['jit','Time-bound elevation','high','AC-6','Use approved time-limited activation for privileged tasks.','human'],
  ['dedicated','Dedicated identity','high','IA-4','Separate the workload identity from humans and other services.','machine'],
  ['bound','Restricted trust','critical','AC-3','Limit token issuer, subject and audience or verify equivalent managed identity binding.','machine'],
  ['tools','Tool allowlist','critical','AC-3','Enforce permitted operations and argument constraints outside the model.','agent'],
  ['approval','Independent approval','critical','AC-5','Require an independent human to authorize consequential actions. Bind approval to the exact action.','agent'],
  ['untrusted','Untrusted content isolated','high','AC-6','Treat retrieved instructions as data. Keep secrets and privileged tools outside model context.','agent']
].map(([id,label,severity,control,fix,group='all'])=>({id,label,severity,control,fix,group}));

export function applicable(kind){
  if(!['human','workload','agent'].includes(kind)) throw Error('Unsupported identity type');
  return rules.filter(r=>r.group==='all'||r.group===kind||(r.group==='machine'&&kind!=='human'));
}

export function review(record){
  if(!record || typeof record!=='object'||Array.isArray(record)||
     !Object.hasOwn(record,'kind')||!Object.hasOwn(record,'provider')||
     !['AWS','Azure'].includes(record.provider)) throw Error('Expected provider and kind');
  const checks=applicable(record.kind);
  const allowed=new Set(['kind','provider',...checks.map(r=>r.id)]);
  if(Object.keys(record).some(k=>!allowed.has(k))) throw Error('Unexpected field. Use only applicable evidence keys.');
  const results=checks.map(r=>{
    const v=Object.hasOwn(record,r.id)?record[r.id]:null;
    if(v!==null && typeof v!=='boolean') throw Error('Use true, false or null for '+r.id);
    return {...r,status:v===null?'UNKNOWN':v?'MET':'GAP'};
  });
  const gaps=results.filter(r=>r.status==='GAP');
  const unknown=results.filter(r=>r.status==='UNKNOWN').length;
  return {provider:record.provider,kind:record.kind,
    verdict:gaps.length?'BLOCK':unknown?'REVIEW':'CHECKS MET',
    gaps:gaps.length,unknown,met:results.length-gaps.length-unknown,results};
}
