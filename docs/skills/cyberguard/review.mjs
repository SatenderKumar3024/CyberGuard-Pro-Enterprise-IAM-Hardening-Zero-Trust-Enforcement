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
    return {...r,evidence:evidenceHint(record.provider,r.id),status:v===null?'UNKNOWN':v?'MET':'GAP'};
  });
  const gaps=results.filter(r=>r.status==='GAP');
  const unknown=results.filter(r=>r.status==='UNKNOWN').length;
  return {provider:record.provider,kind:record.kind,
    verdict:gaps.length?'BLOCK':unknown?'REVIEW':'CHECKS MET',
    gaps:gaps.length,unknown,met:results.length-gaps.length-unknown,results};
}

// Validate flat JSON before accepting it. Each member contributes exactly one
// colon outside strings. Reject nested values, duplicate keys and invalid UTF-8.
export function parseEvidence(bytes){
  if(bytes.byteLength>16384) throw Error('File exceeds 16 KiB');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const record=JSON.parse(text);
  review(record);
  const punctuation=text.replace(/"(?:[^"\\]|\\.)*"/gs,'');
  if((punctuation.match(/:/g)||[]).length!==Object.keys(record).length)
    throw Error('Duplicate evidence key');
  return record;
}

const guidance={
  AWS:{
    scoped:'Compare IAM role policies and resource policies with the task. Review relevant IAM Access Analyzer findings.',
    temporary:'Check role session expiry and confirm the task does not rely on persistent access keys.',
    logged:'Find an authorized test event in CloudTrail. Check data event coverage separately for the target resource.',
    bound:'Inspect the role trust policy for restricted principals and relevant conditions.',
    dedicated:'Match the workload to a dedicated IAM role and verify which services can assume it.',
    mfa:'Inspect the sign-in policy and evidence of a phishing-resistant method at the identity provider.',
    jit:'Check that role assignment expires and requires a new approval. A short session alone is insufficient.'
  },
  Azure:{
    scoped:'Review inherited Azure RBAC assignments at the resource and parent scopes. Check Entra directory roles separately.',
    temporary:'Check token expiry and confirm no persistent client secret is required for the task.',
    logged:'Find a test management event in the Activity Log. For data operations check resource logs, and for identity events check Entra logs.',
    bound:'Verify managed identity attachment or inspect the federated credential issuer, subject and audience.',
    dedicated:'Check whether a managed identity or service principal is shared across unrelated services.',
    mfa:'Verify the applicable Conditional Access authentication strength and actual sign-in method.',
    jit:'Review PIM eligibility, approval requirements, activation history and expiry.'
  }
};
export function evidenceHint(provider,id){
  return guidance[provider][id] || ({
    owner:'Match the identity to the accountable person in the access review record.',
    tools:'Review the external tool policy and evidence that an unapproved operation was denied in a sandbox.',
    approval:'Inspect a sanitized approval record matching the requested operation, resource and parameters.',
    untrusted:'Check that retrieved documents cannot grant tools, disclose secrets or change policy.'
  })[id];
}
