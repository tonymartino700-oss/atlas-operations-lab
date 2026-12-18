function setupArena(){
 still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('voiceBtn').hidden=!('speechSynthesis' in window);
 $('zoomZone').innerHTML='<option value="-1">All zones</option>'+zones.map((z,i)=>'<option value="'+i+'">'+z+'</option>').join('');
 $('seat').innerHTML=Array.from({length:36},(_,i)=>'<option value="'+i+'">Seat '+(i+1)+'</option>').join('');
 const el=$('world');let start;
 el.onpointerdown=e=>{start=[e.clientX,e.clientY,yaw,tilt];el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{if(start){yaw=start[2]+(e.clientX-start[0])*.009;tilt=Math.min(1.3,Math.max(.3,start[3]+(e.clientY-start[1])*.006));drawTwin()}};
 el.onpointercancel=()=>start=null;
 el.onpointerup=e=>{
 if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6){
 const rect=el.getBoundingClientRect(),x=(e.clientX-rect.left)*el.width/rect.width,y=(e.clientY-rect.top)*el.height/rect.height;
 let best=Infinity;for(const [a,b,i,r] of picks){const d=Math.hypot(x-a,y-b);if(d<best&&d<r){selected=i;best=d}}
 drawTwin()}start=null};
 el.onkeydown=e=>{if(['ArrowLeft','ArrowRight','+','-','='].includes(e.key)){e.preventDefault();if(e.key.startsWith('Arrow'))turnCam(e.key==='ArrowLeft'?-1:1);else zoomCam(e.key==='-'?-1:1)}}
}

function suite(){
 $('sections').innerHTML=pages.map((p,i)=>'<button id=nav'+p+' onclick="openWorkspace(\''+p+'\')">'+['Overview','Live lab','Challenge','Command','Copilot','Workforce','Engineering','Intelligence','Executive','System health','Impact','Review'][i]+'</button>').join('');
 $('filterZone').innerHTML+=$('area').innerHTML;$('cellZone').innerHTML=$('area').innerHTML;
 paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let drag;
 $('scene').onpointerdown=e=>{drag=[e.clientX,+$('angle').value];$('scene').setPointerCapture(e.pointerId)};
 $('scene').onpointermove=e=>{if(drag){$('angle').value=((drag[1]+e.clientX-drag[0]+1980)%360)-180;paintOnce()}};
 $('scene').onpointerup=$('scene').onpointercancel=()=>drag=null;
 $('ask').onsubmit=e=>{e.preventDefault();const q=$('query').value.trim();$('query').value='';if(q&&!activeChat)talk(q)};
 $('onlinePanel').hidden=typeof location==='undefined'||location.protocol!=='https:';setupArena();$('hire').max=8;go('welcome')
}

const journalKey12='atlas.review.12';
function savedReview12(){
 try{
  const item=JSON.parse(localStorage.getItem(journalKey12));
  if(!item||!Number.isSafeInteger(item.time)||!Number.isFinite(new Date(item.time).valueOf()))return null;
  const {m,a,r,fast,price,odds,late}=item;
  if(![m,a,r,price,odds].every(Number.isSafeInteger)||price<0||price>100||odds<0||odds>100||typeof fast!=='boolean'||typeof late!=='boolean'||!assess(cases[0],{m,a,r,fast}).valid)return null;
  return {plan:{m,a,r,fast},price,odds,late,time:item.time}
 }catch{return null}
}
function updateSaved12(){
 const x=savedReview12();
 $('saved12').hidden=!x;
 if(x)$('savedName12').textContent='Saved on this device · '+new Date(x.time).toLocaleString()+' · '+riskLabel12(x.plan);
}
function storeReview12(){
 try{
  localStorage.setItem(journalKey12,JSON.stringify({...rvPlan,price:rvPrice,odds:odds12,late:rvDelay,time:Date.now()}));
  $('saveMessage12').textContent='Saved on this device. Reopen from Overview.';
 }catch{$('saveMessage12').textContent='Storage is unavailable. Download the brief instead.'}
}
function resume12(){
 const x=savedReview12();
 if(!x){updateSaved12();return}
 rvPlan=x.plan;odds12=x.odds;rvPrice=x.price;rvDelay=x.late;go('review');rvStep(4)
}
function forget12(){
 try{localStorage.removeItem(journalKey12);updateSaved12()}catch{$('savedName12').textContent='Could not remove the saved review.'}
}
function feedback12(){
 const answers=['Identified target','Submitted a plan','Explained alternative','Predicted delay impact','Distinguished simulation from data'].map((label,i)=>[label,$('task12'+i).checked?'yes':'not confirmed']);
 saveText('ATLAS-review-checklist.csv',csv(['Self-assessment','Response'],answers))
}

let odds12=35, riskCache12;
function riskPlans12(c){
 const list=[];
 for(let m=0;m<=6;m++)for(let a=0;a<=c.abs;a++)for(let r=0;r<=6;r++)for(const fast of [false,true]){
  const p=assess(c,{m,a,r,fast});
  if(!p.valid)continue;
  list.push({...p,late:assess({...c,eta:c.eta+1},p).quantity})
 }
 return list
}
function riskPick12(list,c,price,odds){
 let best=null,cost=Infinity;
 for(const p of list){
  const n=100*p.fee+price*((100-odds)*Math.max(0,c.goal-p.quantity)+odds*Math.max(0,c.goal-p.late));
  if(n<cost||n===cost&&(p.fee<best.fee||p.fee===best.fee&&(p.late>best.late||p.late===best.late&&p.quantity>best.quantity))){
   cost=n;best=p
  }
 }
 return {...best,cents:cost}
}
function riskData12(){
 const c=cases[0],plans=riskCache12??=riskPlans12(c);
 const same=p=>['m','a','r','fast'].every(k=>p[k]===rvPlan[k]);
 const mine=plans.find(same);
 const select=o=>riskPick12(plans,c,rvPrice,o);
 const cost=o=>riskPick12([mine],c,rvPrice,o);
 const best=select(odds12),me=cost(odds12);
 return {best,me,select,cost}
}
function riskLabel12(p){
 return p.m+' transfers, '+p.a+' relief staff, '+p.r+(p.fast?' priority':' standard')+' repairs'
}
const dollars12=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
function renderRisk12(){
 const {best,me,select,cost}=riskData12();
 const data=Array.from({length:21},(_,i)=>[i*5,cost(i*5).cents,select(i*5).cents]);
 const low=Math.min(...data.map(r=>r[2])),high=Math.max(...data.map(r=>r[1]));
 const y=v=>high===low?68:118-100*(v-low)/(high-low);
 const series=k=>data.map(r=>(14+3.7*r[0])+','+y(r[k])).join(' ');
 const x=14+3.7*odds12;
 $('odds12Out').textContent=odds12+'%';
 $('riskGraph12').innerHTML='<svg viewBox="0 0 400 138" role="img" aria-label="Expected loss at delay probabilities from zero to one hundred percent"><path d="M14 18H384 M14 68H384 M14 118H384" stroke="#395267"/><polyline points="'+series(1)+'" fill="none" stroke="#ffb682" stroke-width="4"/><polyline points="'+series(2)+'" fill="none" stroke="#67e5c4" stroke-width="3" stroke-dasharray="6 3"/><path d="M'+x+' 7V130" stroke="white"/><circle cx="'+x+'" cy="'+y(me.cents)+'" r="5" fill="#ffb682"/><circle cx="'+x+'" cy="'+y(best.cents)+'" r="4" fill="#67e5c4"/></svg>';
 $('riskRead12').innerHTML='<div class=riskPair><span>Your plan<b>'+dollars12(me.cents)+'</b></span><span>Lowest loss<b>'+dollars12(best.cents)+'</b></span></div><p>'+ (me.cents===best.cents?'Your response ties for lowest expected loss.':'Reduce expected loss by '+dollars12(me.cents-best.cents)+' with '+riskLabel12(best)+'.')+'</p><p>Recommended output · '+fmt(best.quantity)+' on time / '+fmt(best.late)+' late.</p>';
 $('riskScale12').textContent='Chart range '+dollars12(low)+' to '+dollars12(high)+'. '+(data.every(r=>r[1]===r[2])?'Both curves overlap.':'');
}
function startRisk12(){
 $('risk12').hidden=false;
 $('risk12').innerHTML='<b>Before you know the repair time</b><p>Set the chance of a one-hour delay. ATLAS must choose one response before the outcome is known.</p>'+rvRange('odds12','Chance of delay',100,odds12,'odds12=+this.value;renderRisk12()')+'<div id=riskGraph12></div><div class=riskPair><span>0% late</span><span>50%</span><span>100% late</span></div><p id=riskScale12></p><div id=riskRead12 aria-live=polite></div><details><summary>How this works</summary>Expected loss equals fees plus the probability-weighted cost of missed units. The chart samples every five percentage points. The marker uses your exact input. Ties favor lower fees, then better late output. Probabilities are assumptions. The delay checkbox changes the single outcome only.</details><button onclick="exportRisk12()">Download risk curve ↓</button>';
 renderRisk12()
}
function exportRisk12(){
 const {cost,select}=riskData12();
 saveText('ATLAS-risk.csv',csv(['delay_percent','penalty_usd','your_expected_loss_cents','minimum_expected_loss_cents','moves','relief','repairs','priority','on_time_units','late_units'],Array.from({length:101},(_,i)=>{
 const p=select(i);return [i,rvPrice,cost(i).cents,p.cents,p.m,p.a,p.r,Number(p.fast),p.quantity,p.late]
 })))
}

let rvStage=0,rvTimer,rvFrame=0,rvQ=16,rvDelay=false,rvPrice=40;
let rvPlan={m:0,a:0,r:0,fast:false};
const rvNames=['Brief','Incident','Decide','Compare','Cost','Engineering'];
const rvBase={m:0,a:0,r:0,fast:false};
const rvMoney=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});

