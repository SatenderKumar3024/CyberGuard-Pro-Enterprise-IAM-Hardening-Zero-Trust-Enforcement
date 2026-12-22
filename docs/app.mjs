import {review, applicable, parseEvidence, evidenceHint} from './skills/cyberguard/review.mjs';
const $=id=>document.getElementById(id);
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  parent.append(el);
  return el;
}
const tour=[
  ['Identity','Choose who needs access. A person signs in with MFA. A service or agent needs its own restricted identity.'],
  ['Evidence','Each check asks for evidence. A missing answer stays unknown. No cloud account is queried.'],
  ['Decision','One confirmed gap blocks the local review. With no gaps, missing evidence still requires review.'],
  ['Action','Review the highest priority fixes below. Change a check or export your answers for an offline review.']
];
let index=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches, timer, record;
function show(){
  clearTimeout(timer);
  document.body.classList.toggle('still',!playing);
  $('stage').textContent='0'+(index+1)+' / 04 · '+tour[index][0];
  $('note').textContent=tour[index][1];
  $('play').textContent=playing?'Pause tour':index===3?'Replay tour':'Play tour';
  $('steps').replaceChildren();
  tour.forEach(([title],i)=>{
    const btn=add($('steps'),'button',title,i===index?'active':'');
    btn.setAttribute('aria-current',i===index?'step':'false');
    btn.onclick=()=>{index=i;playing=false;show();$('steps').children[i].focus()};
  });
  if(playing) timer=setTimeout(()=>{index++;if(index===3)playing=false;show()},6000);
}
$('play').onclick=()=>{if(index===3)index=0;playing=!playing;show()};
function render(){
  const r=review(record), total=r.results.length;
  $('verdict').textContent=r.verdict;
  $('verdict').className=r.gaps?'gap':r.unknown?'unknown':'met';
  $('meaning').textContent=r.gaps?'Resolve confirmed gaps before proceeding.':r.unknown?'Collect the missing evidence before proceeding.':'All selected safeguards are marked met. Independent verification is still required.';
  const pct=n=>100*n/total+'%';
  $('ring').style.background='conic-gradient(var(--mint) '+pct(r.met)+',var(--red) 0 '+pct(r.met+r.gaps)+',var(--gold) 0)';
  $('ring').replaceChildren();
  add($('ring'),'b',r.met+'/'+total);
  $('counts').replaceChildren();
  for(const [n,title,cls] of [[r.met,'met','met'],[r.gaps,'gaps','gap'],[r.unknown,'unknown','unknown']])
    add($('counts'),'span',n+' '+title,cls);
  $('fixes').replaceChildren();
  const priority=x=>(x.status==='UNKNOWN'?2:0)+(x.severity==='critical'?0:1);
  for(const x of r.results.filter(x=>x.status!=='MET').sort((a,b)=>priority(a)-priority(b))){
    add($('fixes'),'b',x.label+' · '+(x.status==='UNKNOWN'?'Verify':x.severity),x.status.toLowerCase());
    add($('fixes'),'p',(x.status==='UNKNOWN'?'Check first. ':'')+x.fix);
  }
  if(!r.gaps&&!r.unknown) add($('fixes'),'p','Confirm the evidence with a second reviewer and schedule the next access review.');
}
function reset(input){
  record=input || {provider:$('provider').value,kind:$('kind').value};
  const scenario=$('scenario').value;
  $('checks').replaceChildren();
  for(const x of applicable(record.kind)){
    const row=add($('checks'),'label','','check');
    const name=add(row,'div',x.label);
    add(name,'small',x.control+' · '+x.severity.toUpperCase());
    const select=add(row,'select','');
    for(const title of ['Met','Gap','Unknown'])add(select,'option',title);
    select.selectedIndex=input?(input[x.id]===true?0:input[x.id]===false?1:2):scenario==='ready'?0:scenario==='missing'?2:
      ['scoped','tools','approval','mfa','bound'].includes(x.id)&&!(x.id==='bound'&&record.kind==='agent')?1:
      ['logged','untrusted'].includes(x.id)?2:0;
    add(row,"div",evidenceHint(record.provider,x.id),"hint");
    function sync(){
      record[x.id]=[true,false,null][select.selectedIndex];
      select.className=['met','gap','unknown'][select.selectedIndex];
    }
    sync();
    select.onchange=()=>{$("feedback").textContent="";sync();$('scenario').value='custom';render()};
  }
  render();
}
add($('scenario'),'option','Custom').value='custom';
$('scenario').lastChild.disabled=true;
for(const id of ['provider','kind','scenario'])$(id).onchange=()=>{
  $("feedback").textContent="";
  if(id!=="scenario" && $("scenario").value==="custom"){
    $("scenario").value="missing";
    $("feedback").textContent="New review. Previous evidence cleared for this platform or identity.";
  }
  reset();
};
$('reset').onclick=()=>{$("feedback").textContent="";$("scenario").value="risk";reset()};
$('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
  a.download='cyberguard-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
reset();show();
$('upload').onchange=async event=>{
  const file=event.target.files[0];
  if(!file)return;
  try{
    if(file.size>16384)throw Error();
    const data=parseEvidence(await file.arrayBuffer());
    $('provider').value=data.provider;
    $('kind').value=data.kind;
    $('scenario').value='custom';
    reset(data);
    $('feedback').textContent='Evidence loaded locally. Review the answers below.';
  }catch{
    $('feedback').textContent='Import rejected. Previous answers unchanged. Use one valid evidence file up to 16 KiB.';
  }finally{
    event.target.value='';
  }
};
$('report').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(review(record),null,2)],{type:'application/json'}));
  a.download='cyberguard-findings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
