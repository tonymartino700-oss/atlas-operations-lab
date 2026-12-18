
const $=id=>document.getElementById(id), zones=['Grasp','Assembly','Sorting','Packing','Mobility'],fmt=n=>n.toLocaleString('en-US');
$('area').innerHTML=zones.map((z,i)=>'<option value="'+i+'">'+z+'</option>').join('');
let failed,target,delay,zone,chosen,approved,events;
function plan(move,repair){
 return {move,repair,total:3000+20*(150-failed+move)+5*repair*(4-delay),cost:80*repair}
}
function best(t=delay){
 let list=[];
 for(let m=0;m<=Math.min(failed,6);m++)for(let r=0;r<=Math.min(failed-m,6);r++)list.push({...plan(m,r),total:output(plan(m,r),t)});
 let ok=list.filter(p=>p.total>=target);
 return ok.length?ok.sort((a,b)=>a.cost-b.cost||b.total-a.total)[0]:list.sort((a,b)=>b.total-a.total||a.cost-b.cost)[0]
}
let observed=null,source='Manual estimate';
// Fit a depth-two regression tree to synthetic work orders.
let seed=49;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const records=Array.from({length:600},()=>{
 const parts=Number(rand()<.35),queue=Math.floor(rand()*9);
 const duration=Math.min(4,1+parts+Number(queue>=5)+Number(rand()<.23));
 return {parts,queue,duration}
});
const train=records.slice(0,450),test=records.slice(450);
const mean=rows=>rows.reduce((a,r)=>a+r.duration,0)/rows.length;
function fit(rows,depth){
 const avg=mean(rows);let score=Infinity,split;
 if(depth)for(const key of ['parts','queue'])for(let cut=1;cut<9;cut++){
 const left=rows.filter(r=>r[key]<cut),right=rows.filter(r=>r[key]>=cut);
 if(Math.min(left.length,right.length)<20)continue;
 const error=[left,right].reduce((a,g)=>{const m=mean(g);return a+g.reduce((v,r)=>v+(r.duration-m)**2,0)},0);
 if(error<score){score=error;split={key,cut,left,right}}
 }
 if(!split)return ()=>avg;
 const l=fit(split.left,depth-1),r=fit(split.right,depth-1);
 return x=>x[split.key]<split.cut?l(x):r(x)
}
const predict=fit(train,2),mae=f=>test.reduce((a,r)=>a+Math.abs(r.duration-f(r)),0)/test.length;
function estimate(){
 const x={parts:+$('parts').value,queue:+$('queue').value};
 const value=predict(x);
 $('pred').textContent=value.toFixed(2)+' h predicted · '+Math.ceil(value)+' h for planning';
 return Math.ceil(value)
}
function useModel(){
 if(!$('form').reportValidity())return;
 $('hours').value=estimate();start(true);
 source='Tree estimate rounded up · parts needed '+(+$('parts').value?'yes':'no')+' · queue '+$('queue').value;
 events.push(source+' · '+delay+' h');render();go("command")
}
function modelPanel(){
 $('model').innerHTML='<div class=tag>Applied machine learning / Synthetic benchmark</div><h2>How long will maintenance take?</h2><p>A regression tree learns from 450 simulated work orders. On 150 separate simulated cases, its mean absolute error is <b>'+mae(predict).toFixed(2)+' hours</b> versus <b>'+mae(()=>mean(train)).toFixed(2)+' hours</b> for always guessing the training average.</p><div class=row><label>Parts needed<select id=parts onchange="estimate()"><option value=0>No</option><option value=1>Yes</option></select></label><label>Jobs ahead<select id=queue onchange="estimate()">'+Array.from({length:9},(_,i)=>'<option>'+i+'</option>').join('')+'</select></label><b id=pred></b><button class=primary onclick="useModel()">Restart with prediction ↑</button></div><details><summary>Inspect training assumptions</summary><p>Each repair starts at one hour. Parts and a queue of five or more each add one hour. A seeded random delay adds one hour in roughly 23% of cases. A depth-two tree learns splits by minimizing squared error. Both sets share this generator, so performance demonstrates the method only. Real deployment needs chronological validation on independent maintenance logs. The planner rounds up to whole hours as a precaution, without a statistical guarantee.</p></details>';
 estimate()
}
function start(hit){
 approvalNonce=null;
 if(browser){checklist();clearThread()}revision++;recordId=null;
 observed=null;source='Manual estimate';
 failed=hit?+$('count').value:0;target=+$('goal').value;delay=+$('hours').value;zone=+$('area').value;
 approved=null;chosen=best();events=['12:00 · 3,000 accepted. Baseline forecast 6,000.'];
 if(hit)events.push(zones[zone]+' · '+failed+' offline. Unmitigated forecast '+fmt(plan(0,0).total)+'.');render()
}
function reset(){$('form').reset();start(false)}
function outage(){start(true)}
$('form').onsubmit=e=>{e.preventDefault();outage()};
function choose(m,r){if(browser)clearThread();approvalNonce=null;revision++;if(approved)return;chosen=plan(m,r);render()}
function approve(){if(approved||!failed)return; approved=chosen;events.push('Lead approved · '+describe(chosen)+'. Forecast '+fmt(chosen.total)+' at $'+chosen.cost+'. '+(chosen.total<target?'Escalation needed.':'Target projected.'));render()}
function describe(p){return 'Move '+p.move+' operators · Expedite '+p.repair+' repairs'}
function output(p,t){return plan(p.move,p.repair).total+5*p.repair*(delay-t)}
function finish(){
 if(!approved||observed!==null)return;
 observed=+$('actual').value;remember();snapshot();
 const v=output(approved,observed);
 events.push('16:00 · Simulated finish '+fmt(v)+' · '+observed+' h repair time · '+(v-target)+' vs target');render()
}
function review(p){
 const due=Math.min(4,delay+1),safe=best(due);
 const delta=output(p,due)-target;
 const action=delta>=0?'The selected plan holds.':safe.total>=target?'Move '+safe.move+' and expedite '+safe.repair+' for $'+safe.cost+' total to protect the target.':'Even the strongest response falls short. Escalate now.';
 $('brief').hidden=!failed;
 $('brief').innerHTML=observed!==null?'<div class=tag>16:00 / Simulated outcome</div><h2>'+fmt(output(p,observed))+' accepted · '+(output(p,observed)-target)+' vs target</h2><p>Forecast error '+Math.abs(output(p,observed)-p.total)+' demonstrations. Added cost $'+p.cost+'. '+(output(p,observed)<target?'Escalate the shortfall and review repair assumptions.':'Target met in this simulation.')+'</p>':approved?'<div class=row><div><div class=tag>Replay your decision</div><h2>What if maintenance takes longer?</h2><p>Choose the simulated repair duration and close the shift.</p></div><label>Actual duration<select id=actual>'+[1,2,3,4].map(t=>'<option value="'+t+'" '+(t===due?'selected':'')+'>'+t+' h</option>').join('')+'</select></label><button id=closeShift onclick="transact(true)">Finish shift →</button></div>':'<div class=row><div><div class=tag>Stress test · '+due+' h repair time</div><h2>'+(delta===0?"Exactly on target":delta<0?-delta+' short':delta+' above target')+'</h2><p>'+action+'</p></div>'+(delta<0&&safe.total>=target?'<button onclick="choose('+safe.move+','+safe.repair+')">Select protected plan →</button>':'')+'</div>';
 const values=[1,2,3,4].map(t=>output(p,t)),lo=Math.min(...values,target)-10,hi=Math.max(...values,target)+10,y=v=>145-105*(v-lo)/(hi-lo);
 $('bars').innerHTML='<p>Selected plan · dashed line marks '+fmt(target)+' required</p><svg viewBox="0 0 440 185" role="img" aria-label="Outputs at one through four hours: '+values.join(', ')+'"><path d="M12 '+y(target)+' H428" stroke="#8096a8" stroke-dasharray="5 4"/><polyline fill="none" stroke="#197e78" stroke-width="3" points="'+values.map((v,i)=>(45+i*116)+','+y(v)).join(' ')+'"/>'+values.map((v,i)=>'<g transform="translate('+(45+i*116)+' 0)" text-anchor="middle" font-size="14"><circle cy="'+y(v)+'" r="5" fill="'+(v<target?'#ce4929':'#00846a')+'"/><text y="'+(y(v)-12)+'">'+fmt(v)+'</text><text y="175">'+(i+1)+' h</text></g>').join('')+'</svg><p>'+source+' · '+delay+' h planned. Each extra hour costs '+5*p.repair+' accepted demonstrations under this plan.</p>'
}
function render(){
 if(browser){clearThread();$('cellZone').selectedIndex=zone;$('siteName').textContent=labNames[lab]}
 $('title').textContent=!failed?'Run a robotics shift':observed!==null?'Shift review':approved?'Test your decision':failed+' stations offline in '+zones[zone];
 $('intro').textContent=!failed?'Simulate a failure and manage the recovery without overtime.':observed!==null?'The map and forecast preserve the noon decision. Compare them with the simulated finish below.':approved?'The plan is locked. Replay the shift to measure forecast error.':'Without action, expect '+fmt(plan(0,0).total)+' accepted robot demonstrations against a target of '+fmt(target)+'. Choose a response, then test a delay.';

 const now=approved||plan(0,0),running=150-failed+now.move,gap=now.total-target,b=best(), spare=plan(Math.min(6,failed),0);
 $('trip').hidden=!!failed;
 $('kpi').innerHTML=[['Noon capacity',running+' / 180',150-running+' operators waiting'],['Projected output',fmt(now.total),'Target '+fmt(target)],['Target margin',(gap>0?'+':'')+fmt(gap),gap<0?'Below target':'On track',gap<0?'bad':'good'],['Added cost','$'+now.cost,now.repair+' repairs queued']].map(([l,v,s,c])=>'<article><p>'+l+'</p><div class="num '+(c||'')+'">'+v+'</div><small>'+s+'</small></article>').join('');
 $('status').textContent=failed?zones[zone]+' · '+failed+' down':'All zones nominal';
 $('inspect').textContent='Select a station to inspect its assignment.';
 $('floor').innerHTML=zones.map((z,i)=>{
 let n=i===zone?failed:0,m=i===zone?now.move:0;
 return '<div class=zone><div><b>'+z+'</b><p>'+(30-n+m)+' / 36</p></div><div class=cells>'+Array.from({length:36},(_,j)=>{
 let state=j<n?(j<now.repair?'fix':'fail'):j>=30+m?'idle':'run';
 let info=z+' '+String(j+1).padStart(2,'0')+' · '+({fix:'Repair queued · ETA '+delay+' h',fail:'Offline · equipment fault',idle:'Compatible standby',run:j>=30?'Running · reassigned operator':'Running · 5 accepted per hour'})[state];
 return '<button class="'+state+'" aria-label="'+info+'" title="'+info+'" onclick="$(\'inspect\').textContent=this.title"></button>'
 }).join('')+'</div></div>'}).join('');
 $('head').textContent=!failed?'Can the shift absorb an outage?':approved?'Response approved':b.total<target?'Escalation needed':'Compare recovery plans';
 let p=approved||chosen,d=p.total-target;
 $('options').innerHTML=!failed?'<div class=note>Six spare stations per zone. Only '+gap+' demonstrations of headroom.</div><p>Trigger a 12-station failure in Grasp. Decide whether to call maintenance or rely on standby capacity.</p><h2 style="margin-top:24px">Your constraints</h2><p>Four hours left · No overtime · Up to six expedited repairs at $80 each</p>':
 (approved?'': [plan(0,0),spare,b,best(Math.min(4,delay+1)),plan(spare.move,Math.min(6,failed-spare.move))].filter((a,i,l)=>i===l.findIndex(x=>x.move===a.move&&x.repair===a.repair)).map(a=>'<button onclick="choose('+a.move+','+a.repair+')" class="plan '+(a.move===p.move&&a.repair===p.repair?'selected':'')+'">'+(a.move===b.move&&a.repair===b.repair?'<div class=tag>Output target plan</div>':'')+'<div class=row><span>'+(!a.move?'Hold position':describe(a))+'</span><span>'+fmt(a.total)+' · $'+a.cost+'</span></div></button>').join(''))+
 '<div class=note><b>'+describe(p)+'</b><br>Recover '+(p.total-plan(0,0).total)+' demonstrations. '+(d<0?'Still '+(-d)+' short. '+(b.total<target?'Escalate to the shift manager.':'A feasible plan exists.'):'Margin above target · '+d+'.')+'<br>'+p.move+' × 20 + '+p.repair+' × '+(4-delay)+' h × 5 per hour</div>'+(approved?'<p>Projection only. Verify repair completion before counting recovered output.</p>':'<button class=primary id=commit onclick="transact(false)">Approve simulation →</button>');
 review(p);guide();
 $('log').innerHTML=events.map(e=>'<p style="margin-top:10px">'+e+'</p>').join('')
}
function downloadLog(){
 let a=document.createElement('a');a.download='ATLAS-shift.txt';a.href=URL.createObjectURL(new Blob([['ATLAS | Synthetic shift | Antonio Martino','Target '+target+' | Repair time '+delay+' h | $80 per repair',source,'Failures '+failed+' in '+zones[zone],...events,observed===null?'Pending outcome':summaryText(),'Sensitivity (1 to 4 hours): '+[1,2,3,4].map(t=>output(chosen,t)).join(', '),approved?'Simulation only':'No plan approved','Recommended: '+describe(best())+' | '+best().total+' projected | $'+best().cost].join('\n')]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
// Local retrieval selects a topic. Only the simulator supplies quantities.
const topics=[
 ['Why are we behind?', 'why behind cause down failure offline problem outage happened wrong loss shortfall'],
 ['What should I do?', 'recommend strategy best plan choose recover action move reassign fix do cheapest optimal'],
 ['What if repairs take longer?', 'late longer delay stress protect risk fragile slip slower hours hour'],
 ['Is extra maintenance worth it?', 'cost costs dollars money pay price spend worth budget expensive financial savings maintenance'],
 ['How does the model work?', 'model predict training prediction ai accuracy error learning tree data'],
 ['How did we finish?', 'finish finished result results outcome actual happened end replay performance']
];
function matchTopic(q){
 const tokens=new Set(q.toLowerCase().match(/[a-z]+/g)||[]);
 const scores=topics.map(([label,words],i)=>({i,n:words.split(' ').filter(w=>tokens.has(w)).length}));
 const [first,second]=scores.sort((a,b)=>b.n-a.n);
 return first.n>second.n?first.i:-1
}
function answer(i){
 const base=plan(0,0),b=best(),t=Math.min(4,delay+1),safe=best(t),p=approved||chosen;
 const fallback='I can explain this simulated shift only. Choose a topic above or ask about cost, delays or the forecast model.';
 if(i===4)return 'A regression tree estimates repair time from parts and queue size. Its mean absolute error is '+mae(predict).toFixed(2)+' h on 150 synthetic test cases. The planner uses '+source+' at '+delay+' h. You can change that estimate below.';
 if(!failed)return 'All zones are staffed. Simulate an outage to compare recovery plans.';
 switch(i){
 case 0:return failed+' stations in '+zones[zone]+' are unavailable. At five demonstrations per hour for four hours, that removes '+failed*20+' from 6,000. Without intervention, '+fmt(base.total)+' leaves a margin of '+(base.total-target)+' against '+fmt(target)+'. The root cause is unknown.';
 case 1:return describe(b)+' for $'+b.cost+'. Forecast '+fmt(b.total)+'. '+(b.total<target?'Even the maximum output misses by '+(target-b.total)+'. Escalate now.':'This is the least expensive feasible response at '+delay+' h. A one-hour delay is tested separately.');
 case 2:return 'At '+t+' h, your selection delivers '+fmt(output(p,t))+' ('+(output(p,t)-target)+' vs target). '+(safe.total<target?'No feasible recovery. Escalate.':describe(safe)+' for $'+safe.cost+' to reach at least '+fmt(target)+'.')+(delay===4?' Four hours is the end of this shift.':'');
 case 3:{
 const extra=safe.cost-b.cost,units=Math.max(0,Math.min(target,safe.total)-Math.min(target,output(b,t)));
 return extra>0&&units?'Compared with the cheapest on-time plan, $'+extra+' more prevents '+units+' missed demonstrations if repairs take '+t+' h. At that delay the break-even value is $'+(extra/units).toFixed(2)+' per avoided miss. The probability of delay and true value per miss are unknown.':'The nominal plan costs $'+b.cost+'. At '+t+' h the best response costs $'+safe.cost+'. '+(safe.total<target?'Escalate the remaining gap of '+(target-safe.total)+'.':'Extra spending is unnecessary for this stress test.');
 }
 case 5:return observed===null?'Approve a response, choose a duration, then finish the shift to compare the outcome with your forecast.':summaryText();
 default:return fallback
 }
}
function askTopic(i){if(browser){if($('online').checked)talk(topics[i][0]);else showChat('ATLAS · calculated',answer(i));return;}$('reply').textContent=answer(i)}
function summaryText(){
 const v=output(approved,observed),alt=best(observed);
 return 'Simulated finish '+fmt(v)+' ('+(v-target)+' vs target) for $'+approved.cost+'. With perfect hindsight, '+describe(alt).toLowerCase()+' for $'+alt.cost+' yields '+fmt(alt.total)+'. That duration was unknown at approval.'
}
function scenario(n){
 $('form').reset();$('count').value=[12,5,18][n];$('hours').value=2;$('area').value=[0,1,3][n];$('goal').value=5900;outage()
}
let historyRows=[],saved=false,playTimer;
try{const raw=JSON.parse(localStorage.getItem('atlas.history.v3')||'[]');if(Array.isArray(raw))historyRows=raw.filter(r=>typeof r==='string').slice(0,8)}catch{}
function remember(){
 const line=zones[zone]+' · '+failed+' offline · target '+target+' · '+delay+' h planned / '+observed+' h actual · '+describe(approved)+' · $'+approved.cost+' · '+fmt(output(approved,observed))+' accepted';
 historyRows.unshift(line);historyRows.length=Math.min(8,historyRows.length);
 try{localStorage.setItem('atlas.history.v3',JSON.stringify(historyRows));saved=true}catch{saved=false}
}
function frame(step){
 const t=step/4;
 const v=Math.floor(3000+(150-failed+approved.move)*5*t+approved.repair*5*Math.max(0,t-observed));
 $('clock').textContent=(12+Math.floor(t))+':'+String(step%4*15).padStart(2,'0');
 $('progress').value=v;
 $('production').textContent=fmt(v)+' accepted · '+(150-failed+approved.move+(t>=observed?approved.repair:0))+' running';
 $('milestone').textContent=t<observed?'Waiting for maintenance':approved.repair+' expedited repairs complete';
}
function play(){
 if(browser&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){frame(16);return}
 clearInterval(playTimer);let step=0;frame(0);
 playTimer=setInterval(()=>{frame(++step);if(step===16)clearInterval(playTimer)},260)
}
let flipped=false;
function flip(){
 flipped=!flipped;$('floor').hidden=!flipped;$('room').hidden=flipped;
 $('toggle').textContent=flipped?'Show floor view':'Show station grid'
}
function station(n){
 const btn=$('floor').querySelectorAll('button')[n];$('inspect').textContent=btn.title
}
function drawLab(){
 const m=approved||plan(0,0);
 let tiles='';
 for(let i=0;i<5;i++){
 const n=i===zone?failed:0,extra=i===zone?m.move:0;
 const x=55+i*103,y=118+i*33;
 tiles+='<g transform="translate('+x+' '+y+')"><path d="M-36 0l96 -52 84 28 -96 54Z" fill="#112c43" stroke="#43637a"/>';
 for(let r=0;r<6;r++)for(let c=0;c<6;c++){
 const j=r*6+c,k=i*36+j,st=j<n?(j<m.repair?3:2):j>=30+extra?1:0;
 const color=['#4be5be','#8598aa','#ff8058','#799eff'][st];
 const a=57+c*13-r*15,b=-45+c*4+r*8;
 tiles+='<g role="button" tabindex="0" aria-label="'+zones[i]+' station '+(j+1)+' '+['running','standby','offline','queued'][st]+'" onclick="station('+k+')" onkeydown="if(event.key===&quot;Enter&quot;)station('+k+')" transform="translate('+a+' '+b+')"><path fill="#061827" d="M-12 0L0 4 12 -2V4L0 10 -12 6Z"/><path fill="'+color+'" d="M-12 0L0 -6 12 -2 0 4Z"/><path stroke="#e2f4ff" stroke-width="2" fill="none" d="M0 0v-6l4 -3 3 3"/></g>'
 }
 tiles+='<path d="M-18 10v32" stroke="#7092a6"/><text x="-32" y="57" font-size="13" fill="white">'+zones[i]+'</text><text x="-32" y="74" font-size="13" fill="#94cddd">'+(30-n+extra)+' / 36</text></g>'
 }
 $('room').innerHTML='<div class=row><small>'+labNames[lab].toUpperCase()+' &nbsp; / &nbsp; NOON SNAPSHOT</small><small>180 stations</small></div><svg viewBox="0 0 630 345" aria-label="Isometric station layout"><defs><pattern id="mesh" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10L20 0 40 10 20 20Z" fill="none" stroke="#90c4db" opacity=".09"/></pattern></defs><rect width="630" height="345" fill="url(#mesh)"/><path d="M15 125l128 -70 470 152 -127 72Z" stroke="#7096ac" stroke-dasharray="5 5" fill="none"/>'+tiles+'</svg>'
}
function finance(){
 matrix();
 const prob=+$('risk').value/100,unit=+$('loss').value,t=Math.min(4,delay+1);
 const a=best(),b=best(t);
 const miss=(p,h)=>Math.max(0,target-output(p,h));
 const cost=p=>p.cost+unit*((1-prob)*miss(p,delay)+prob*miss(p,t));
 const ca=cost(a),cb=cost(b),diff=ca-cb;
 const threshold=unit*(miss(a,t)-miss(b,t));
 $('odds').textContent=Math.round(prob*100)+'%';$('price').textContent='$'+unit;
 const line=(p,v)=>'<div class=row><small>'+p.repair+' rush repairs · $'+p.cost+' fees</small><b>$'+v.toFixed(2)+'</b></div><div class=track><div style="width:'+100*v/Math.max(1,ca,cb)+'%"></div></div>';
 $('money').innerHTML='<div class=tag>Expected cost · fees + misses</div>'+(a.repair===b.repair?'<h2>Same response in both cases</h2>'+line(a,ca)+'<p>Both estimates call for '+a.move+' transfers and '+a.repair+' repairs. Check feasibility before committing.</p>':'<h2>'+(Math.abs(diff)<.001?'Equal expected cost':(diff>0?b.repair:a.repair)+' repairs save $'+Math.abs(diff).toFixed(2)+' in expectation')+'</h2>'+line(a,ca)+line(b,cb)+'<p>'+(threshold>0&&threshold>=b.cost-a.cost?'Break-even delay probability is '+(100*(b.cost-a.cost)/threshold).toFixed(1)+'%.':'Extra repairs cannot pay for themselves at this value per miss.')+' Both plans move '+a.move+' operators.</p>')
}
function guide(){
 controls();
 drawLab();finance();
 for(let i=0;i<3;i++)$('case'+i).setAttribute('aria-pressed',String(failed===[12,5,18][i]&&zone===[0,1,3][i]&&delay===2&&target===5900));
 clearInterval(playTimer);
 const state=observed!==null?3:approved?2:failed?1:0;
 $('steps').innerHTML=['Assess','Compare','Approve & replay','Review'].map((s,i)=>'<span class="'+(i===state?'active':'')+'">0'+(i+1)+' &nbsp;'+s+'</span>').join('');
 $('promptLine').textContent=[
 'Trigger an outage to start a four-hour recovery exercise.',
 'Compare the cheapest response with the delay test. Select a plan below and approve it.',
 'Change the actual repair time to challenge your forecast, then finish the shift.',
 'Review the shift in 15-minute steps. Try another plan with the same delay to compare results.'
 ][state];
 $('reply').textContent=answer(state===3?5:state===2?2:1);
 $('query').value='';
 $('replay').hidden=state!==3;
 if(state===3){$('result').textContent=summaryText();frame(16)}
 $('records').textContent=historyRows.join('\n')||'Finish a shift to record a comparison.';
 $('persistence').textContent=saved?'Saved in this browser':'Local history · browser storage when available';
}
function setup(){
 $('topics').innerHTML=topics.map(([q],i)=>'<button type=button onclick="askTopic('+i+')">'+q+'</button>').join(' ');
 $('ask').onsubmit=e=>{e.preventDefault();const q=$('query').value;askTopic(/\d/.test(q)?-1:matchTopic(q))}
}

const hosted=false;
let approvalNonce=null,sessionKey='',role='',recordId=null,busy=false,revision=0;
async function callLedger(){throw Error('Offline simulation')}
function controls(){
 const lock=hosted&&(busy||role!=='lead');
 for(const id of ['commit','closeShift'])if($(id))$(id).disabled=lock;
 if(hosted)$('roleLabel').textContent=role==='lead'?'Lead · Ledger':role==='analyst'?'Analyst · read and ask':role==='reviewer'?'Reviewer · read only':'Unlock ledger to approve';
}
async function historyView(){
 try{
 const rows=await callLedger('history',{});
 if(page==='impact'){stopMinutes();refreshMinutes()}
 if(page==='reliability')readHealth();
 $('auth').hidden=true;$('recordsPanel').hidden=false;
 $('ledgerRows').textContent=rows.map(r=>'#'+r.id+'  '+r.created.slice(0,16).replace('T',' ')+' UTC  ·  '+labNames[r.lab]+' / '+r.zone+'  ·  $'+r.dollars+'  ·  '+r.forecast+' forecast / '+r.target+' goal  ·  '+(r.actual===null?'Open':r.accepted+' accepted')).join('\n')||'No approvals recorded yet.';
 const alerts=await callLedger('alerts',{});
 $('alerts').textContent=alerts.map(a=>'['+a.status+'] '+a.body).join('\n\n')||'No missed targets recorded.';
 $('notice').textContent='Showing the latest 30 approvals on this computer.';
 }catch(e){$('notice').textContent=e.message}
 controls()
}
async function transact(close){
 if(!hosted){close?finish():approve();go("command");return}
 if(busy||role!=='lead')return;
 const version=revision;
 busy=true;controls();
 try{
 const values=close?{id:recordId,actual:+$('actual').value}:{lab,zone,failed,eta:delay,moved:chosen.move,repairs:chosen.repair,target};
 if(!close){approvalNonce=approvalNonce||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');values.requestId=approvalNonce}
 const row=await callLedger(close?'finish':'approve',values);
 if(revision===version){
 recordId=row.id;
 if(close){$('actual').value=row.actual;finish()}else approve();
 go("command")
 }
 await historyView()
 }catch(e){$('notice').textContent=e.message;$('ledger').open=true;$('ledger').scrollIntoView()}
 finally{busy=false;controls()}
}
function enableLedger(){
 if(!hosted)return;
 $('ledger').hidden=false;$('ledger').open=true;
 $('auth').onsubmit=e=>{e.preventDefault();sessionKey=$('secret').value.trim();$('secret').value='';historyView()};
 $('signOut').onclick=()=>{stopMinutes();clearThread();sessionKey='';role='';$('ledgerRows').textContent='';$('alerts').textContent='';$('readings').innerHTML='';$('serviceState').textContent='Locked';$('online').checked=false;$('notice').textContent='Session locked.';$('recordsPanel').hidden=true;$('auth').hidden=false;controls()};
}
function matrix(){
 const transfer=Math.min(6,failed),max=Math.min(6,failed-transfer);
 const q=+$('risk').value/100,u=+$('loss').value;
 const rows=Array.from({length:max+1},(_,r)=>{
 const p=plan(transfer,r),late=output(p,Math.min(delay+1,4));
 return {...p,late,expense:p.cost+u*((1-q)*Math.max(0,target-p.total)+q*Math.max(0,target-late))}
 });
 const win=rows.reduce((a,b)=>b.expense<a.expense-0.00001?b:a);
 $('frontier').hidden=!failed;
 $('frontier').innerHTML='<div class=row><h2>Every repair option</h2><small>'+transfer+' free transfers assumed</small></div><p>Lowest expected cost at these inputs: $'+win.expense.toFixed(2)+' with '+win.repair+' rush repairs. Ties favor lower fees.</p><div style="overflow:auto"><table><thead><tr><th>Repairs</th><th>Fee</th><th>On time</th><th>Delayed</th><th>Expected cost</th><th>Action</th></tr></thead><tbody>'+rows.map(p=>'<tr class="'+(p===win?'winner':'')+'"><td>'+p.repair+'</td><td>$'+p.cost+'</td><td>'+fmt(p.total)+'</td><td class="'+(p.late<target?'bad':'good')+'">'+fmt(p.late)+'</td><td>$'+p.expense.toFixed(2)+'</td><td>'+(approved?(approved.repair===p.repair&&approved.move===transfer?'Approved':'—'):'<button onclick="choose('+transfer+','+p.repair+');go(&quot;command&quot;);document.getElementById(&quot;head&quot;).scrollIntoView()">'+(chosen.move===transfer&&chosen.repair===p.repair?'Selected':'Select')+'</button>')+'</td></tr>').join('')+'</tbody></table></div>';
}

const pages=['welcome','liveOps','arena','command','copilot','people','engineering','intelligence','executive','reliability','impact','review'];
const labNames=['Delta','Harbor','Summit'];
let lab=0,page='command',rosterCSV='',equipmentCSV='',archive=[],paused=true,raf,thread=[],threadID=0;
const browser=typeof window!=='undefined';
try{archive=JSON.parse(localStorage.getItem('atlas.v6')||'[]').filter(a=>Array.isArray(a)&&a.length===6&&a.every(Number.isFinite)&&labNames[a[0]]).slice(0,100)}catch{}
function saveText(name,text){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:name.endsWith('csv')?'text/csv':'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function table(cols,rows){
 return '<div class=scroll><table><thead><tr>'+cols.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function csv(cols,rows){return [cols,...rows].map(r=>r.join(',')).join('\n')}
function go(id){
 
 if(page==='arena'&&id!=='arena'){
 if(frameID)cancelAnimationFrame(frameID);playing=false;
 if(demo){demo=false;locked=false;$('demoText').hidden=true;exampleRun=false;pick={m:0,a:0,r:0,fast:false};loadPick(pick);tickQ=0}
 }
 if(page==='review')clearInterval(rvTimer);
 if(page==='impact')stopMinutes();
 page=id;
 if(id==='impact')refreshMinutes();
 pages.forEach(p=>{$(p).hidden=p!==id;$('nav'+p).setAttribute('aria-current',id===p?'page':'false')});
 if(id==='reliability')readHealth();
 if(id==='welcome')homeProgress();
 if(id==='welcome')scene3D($('cover'),{...cases[0],m:0,r:0,a:0,wait:2},0,true);
 if(id==='arena'){if(!locked&&game&&!demo){$('repair').max=Math.min(6,cases[level].fail-pick.m);$('fast').disabled=!pick.r}refreshPlan();animateTwin()}
 if(id==='people')staff();
 if(id==='engineering'){health();animateLab()}else if(raf)cancelAnimationFrame(raf);
 if(id==='intelligence')investigate();
 if(id==='executive'){finance();report()}
 window.scrollTo(0,0)
}
function switchSite(i){
 if(busy){$('facility').value=lab;return}
 const fromTwin=page==='arena'&&!game;
 lab=i;scenario(i);if(fromTwin)arenaMode(false);else if(page==='arena')newGame(i);else go('command')
}
function schedule(site,shift,absences){
 const workers=Array.from({length:166},(_,i)=>({id:'L'+(site+1)+'-'+(shift+1)+'-'+String(i+1).padStart(3,'0'),home:i%5,skills:[i%5,...(i%3===0?[(i+1+site)%5]:[])],away:(i*37+site*29+shift*7)%166<absences}));
 const slots=Array(150).fill(-1);
 // Augmenting paths maximize certified coverage. Available same-zone seats first.
 function assign(i,seen){
 const w=workers[i];
 for(const occupied of [false,true])for(const z of w.skills)for(let k=30*z;k<30*z+30;k++){
 if(seen.has(k)||(slots[k]>=0)!==occupied)continue;
 seen.add(k);if(!occupied||assign(slots[k],seen)){slots[k]=i;return true}
 }
 return false
 }
 workers.forEach((w,i)=>{if(!w.away)assign(i,new Set())});
 return {workers,slots}
}
function staff(){
 const shift=$('rotation').selectedIndex,abs=+$('absent').value,filter=$('filterZone').selectedIndex-1;
 const {workers,slots}=schedule(lab,shift,abs),filled=slots.filter(i=>i>=0).length;
 const rows=workers.map((w,i)=>{const k=slots.indexOf(i);return [w.id,w.skills.map(s=>zones[s]).join(' / '),w.away?'Absent':k<0?'Reserve':zones[Math.floor(k/30)],k<0?'—':k%30+1]});
 const cols=['Operator','Certified zones','Assignment','Seat'];
 const gaps=zones.map((z,j)=>slots.slice(j*30,j*30+30).filter(v=>v<0).length);
 rosterCSV=csv(cols,rows);
 $('staffResult').innerHTML='<div class=note><b>'+filled+' / 150 staffed · '+abs+' absent · '+(166-abs-filled)+' reserves</b><br>'+zones.map((z,i)=>z+' '+gaps[i]+' open').join(' · ')+'<br>'+(filled<150?'Cross-training priority: '+zones[gaps.indexOf(Math.max(...gaps))]+'.':'All seats covered.')+'</div><p>166 fictional operators per rotation. Maximum matching uses only available, certified staff. The filter changes the displayed assignments. Export includes everyone.</p>'+table(cols,rows.filter(r=>filter<0||r[2]===zones[filter]))
}
function snapshot(){
 archive.unshift([lab,target,approved.total,output(approved,observed),approved.cost,observed]);archive=archive.slice(0,100);
 try{localStorage.setItem('atlas.v6',JSON.stringify(archive))}catch{}
}
function memoText(){
 const p=approved||chosen,v=observed===null?p.total:output(p,observed);
 return 'ATLAS | '+labNames[lab]+' | Synthetic shift · '+(observed!==null?'Simulated result':approved?'Approved forecast':'Proposed plan')+'\n'+zones[zone]+' · '+failed+' offline. '+describe(p)+'. Fees $'+p.cost+'. '+fmt(v)+' accepted against '+fmt(target)+' required. '+(v<target?'Gap '+(target-v)+'. Review alternatives or escalate.':'Margin '+(v-target)+'.')+'\n'+answer(3)+'\n'+events.join('\n')
}
function report(){
 $('memo').textContent=memoText().split('\n')[1];
 const rows=labNames.map((n,i)=>{
 const a=archive.filter(x=>x[0]===i),m=a.length;
 return [n,m,m?Math.round(100*a.filter(r=>r[3]>=r[1]).length/m)+'%':'—',m?(a.reduce((v,r)=>v+Math.abs(r[2]-r[3]),0)/m).toFixed(1):'—','$'+a.reduce((v,r)=>v+r[4],0)]
 });
 $('portfolio').innerHTML='<p>Last 100 completed simulations in this browser. Run a case in each facility to compare outcomes. Forecast errors are in accepted demonstrations.</p>'+table(['Facility','Shifts','Hit rate','Mean absolute error','Total fees'],rows)+(archive.length?'<div class=row><h2>Recent finishes</h2><button onclick="exportHistory()">CSV ↓</button></div>'+table(['Facility','Goal','Forecast','Finish','Fees','Hours'],archive.slice(0,10).map(r=>[labNames[r[0]],...r.slice(1)])):'')
}
function exportHistory(){saveText('outcomes.csv',csv(['Facility','Goal','Forecast','Finish','Fees','Hours'],archive.map(r=>[labNames[r[0]],...r.slice(1)])))}
function investigate(){
 const p=approved||chosen;
 $('incident').innerHTML='<h2>'+labNames[lab]+' / '+zones[zone]+'</h2><div class=note>'+failed+' unavailable · '+failed*20+' demonstrations at risk · '+(output(p,observed??delay)-plan(0,0).total)+' recovered by this response at the selected duration.</div><p>'+(failed>1?'The outage is concentrated in one zone at noon. A common dependency is plausible, but the simulator injects clustered failures by design. No causal conclusion follows.':failed?'One station failed. Check its event record before inferring a broader issue.':'No incident is active.')+'</p>'+table(['Signal','Evidence','Next check'],[['Capacity',150-failed+' of 150 initially staffed seats running','Confirm station telemetry'],['Time budget',delay+' h repair estimate','Ask maintenance for ETA'],['Fallback',Math.min(6,failed)+' compatible transfers','Verify availability'],['Escalation',best().total<target?'Target infeasible':'Feasible at planned ETA','Confirm with lead']])
}
function checklist(){
 $('checklist').innerHTML=['Confirm the affected station IDs','Compare timestamps with the last deployment','Check shared services and maintenance tickets','Verify the recovery forecast with the lead'].map(t=>'<label><input type=checkbox onchange="countChecks()">'+t+'</label>').join('');
 $('checkProgress').textContent='0 / 4 verified'
}
function countChecks(){$('checkProgress').textContent=$('checklist').querySelectorAll(':checked').length+' / 4 verified'}
function generator(s){return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
function maintenance(site){
 const rnd=generator(183+site);
 const sample=()=>{const hours=Math.floor(rnd()*600),drift=Math.floor(rnd()*100),bucket=Math.floor(hours/200)*4+Math.floor(drift/25);return {hours,drift,bucket,fault:+(rnd()<.012+.13*(hours/600)**2+.38*(drift/100)**4)}};
 const bins=Array.from({length:12},()=>[1,2]);let sum=0;
 for(let k=0;k<2400;k++){const x=sample();bins[x.bucket][0]+=x.fault;bins[x.bucket][1]++;sum+=x.fault}
 const rate=x=>bins[x.bucket][0]/bins[x.bucket][1];
 let err=0,base=0;
 for(let i=0;i<600;i++){const x=sample();err+=(rate(x)-x.fault)**2;base+=(sum/2400-x.fault)**2}
 const items=Array.from({length:180},(_,i)=>{const x=sample();return {i,...x,rate:rate(x)}}).sort((a,b)=>b.rate-a.rate);
 return {items,err:err/600,base:base/600}
}
function health(){
 const h=maintenance(lab),cols=['Zone','Station','Service hours','Drift index','Next-shift fault estimate'];
 const rows=h.items.map(x=>[zones[Math.floor(x.i/36)],x.i%36+1,x.hours,x.drift,(x.rate*100).toFixed(1)+'%']);
 equipmentCSV=csv(cols,rows);
 $('healthModel').textContent='Separate next-shift exercise. Ranked by smoothed failure rates across 12 service-hour and sensor-drift groups. 2,400 simulated training readings and 600 holdout readings. Brier score '+h.err.toFixed(3)+' vs '+h.base.toFixed(3)+' for a constant forecast (lower is better). No actual equipment data.';
 $('healthList').innerHTML=table(cols,rows.slice(0,10))
}
let phase=0;
function paintOnce(){
 const c=$('scene'),ctx=c.getContext('2d'),a=+$('angle').value*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),z=$('cellZone').selectedIndex;
 const project=(x,y,h=0)=>[500+84*(x*cs-y*sn),275+41*(x*sn+y*cs)-80*h];
 const line=(p,q,color,size)=>{ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineCap='round';ctx.stroke()};
 const dot=(p,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fill()};
 ctx.clearRect(0,0,c.width,c.height);
 for(let j=-3;j<=3;j++){line(project(j,-3),project(j,3),'#29455b',1);line(project(-3,j),project(3,j),'#29455b',1)}
 const f=z===zone?failed:0,m=z===zone&&approved?approved.move:0,rep=z===zone&&approved?approved.repair:0,done=observed!==null?rep:0;
 const arms=Array.from({length:36},(_,i)=>{const x=i%6-2.5,y=Math.floor(i/6)-2.5;return {x,y,i,d:x*sn+y*cs}}).sort((x,y)=>x.d-y.d);
 for(const {x,y,i} of arms){
 const state=i<done?0:i<rep?3:i<f?2:i>=30+m?1:0,col=['#50e8be','#7991ab','#ff795f','#9db3ff'][state];
 const base=project(x,y),t=state?0:phase+i*1.7,rot=t*.76+i;
 ctx.fillStyle='#050f1b';ctx.beginPath();ctx.ellipse(...base,25,11,0,0,Math.PI*2);ctx.fill();
 line(base,project(x,y,.14),col,19);
 const point=(r,h)=>project(x+r*Math.cos(rot),y+r*Math.sin(rot),h);
 const shoulder=point(0,.27),elbow=point(.18,.65+.07*Math.sin(t)),wrist=point(.39,.46+.15*Math.cos(t));
 line(base,shoulder,'#657c90',12);line(shoulder,elbow,'#c8dbe7',9);line(elbow,wrist,'#8aa7be',7);dot(shoulder,6,col);dot(elbow,6,'#354e68');dot(elbow,3,col);dot(wrist,4,col);
 for(const side of [-1,1])line([wrist[0]+side*2,wrist[1]],[wrist[0]+side*4,wrist[1]+8],col,2)
 }
 $('cellLegend').textContent=zones[z]+' · '+(30-f+m+done)+' running (mint) · '+(6-m)+' standby (gray) · '+(f-rep)+' offline (red) · '+(rep-done)+' queued (blue)'
}
function animateLab(){
 if(raf)cancelAnimationFrame(raf);$('motion').textContent=paused?'Start motion':'Pause motion';
 let last=performance.now();
 function tick(now){if(page!=='engineering')return;phase+=Math.min(100,now-last)/600;last=now;paintOnce();if(!paused)raf=requestAnimationFrame(tick)}
 tick(last)
}
let activeChat=null;
function clearThread(){
 activeChat?.abort();activeChat=null;threadID++;thread=[];
 $('transcript').textContent='';$('sendChat').disabled=false;
 $('chatStatus').textContent=$('online').checked?'AI selected · read only':'Offline · calculated answers';
}
function showChat(who,msg){
 const div=document.createElement('div');div.textContent=who+' · '+msg;$('transcript').append(div);$('transcript').scrollTop=$('transcript').scrollHeight
}
async function talk(q){
 if(activeChat||!q.trim())return;
 const stamp=threadID,p=approved||chosen;
 showChat('You',q);
 if($('online').checked){
  const controller=activeChat=new AbortController(),timer=setTimeout(()=>controller.abort(),21000);
  $('sendChat').disabled=true;$('chatStatus').textContent='Checking the shift…';
  try{
   const state={lab,zone,failed,target,eta:delay,moves:p.move,repairs:p.repair,approved:!!approved,actualHours:observed};
   const res=await fetch('/.netlify/functions/copilot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,prior:thread.slice(-4),state}),signal:controller.signal,credentials:'omit',redirect:'error'});
   if(!res.ok){
    const issue=(await res.json().catch(()=>({}))).error;
    throw Error(res.status===429?'limit':/^(setup|quota|connect|empty|provider-\d+|input|origin|format)$/.test(issue)?issue:'offline')
   }
   const data=await res.json();
   if(stamp!==threadID)return;
   if(typeof data.text!=='string'||!data.text.trim())throw Error();
   thread.push({role:'user',content:q},{role:'assistant',content:data.text});thread=thread.slice(-4);
   showChat('Simulator figures · AI interpretation',data.text);
   $('chatStatus').textContent='Live AI · original forecast '+fmt(output(p,delay))+' · target '+fmt(target)+' · fees $'+p.cost;
   return
  }catch(e){
   if(stamp!==threadID)return;
   $('online').checked=false;thread=[];
   $('chatStatus').textContent=(e.message==='limit'?'Usage limit reached.':'AI unavailable ('+(/^[a-z0-9-]{1,16}$/.test(e.message)?e.message:'network')+').')+' Offline answers are on.';
  }finally{
   clearTimeout(timer);if(activeChat===controller){activeChat=null;$('sendChat').disabled=false}
  }
 }
 const t=q.match(/\b([1-4])\s*(?:h|hours?)\b/i);
 let reply;
 if(t){const v=output(p,+t[1]);reply='At '+t[1]+' h the selected response produces '+fmt(v)+' ('+(v-target)+' vs target) for $'+p.cost+'.'}
 else if(/report|brief|summary/i.test(q))reply=memoText();
 else reply=answer(/\d/.test(q)?-1:matchTopic(q));
 showChat('ATLAS · calculated',reply)
}
function selfCheck(){
 const checks=[];
 for(let l=0;l<3;l++){
 let ok=true;
 for(let shift=0;shift<3;shift++)for(let abs=0;abs<=32;abs++){
 const {workers,slots}=schedule(l,shift,abs),filled=slots.filter(i=>i>=0);
 ok=ok&&new Set(filled).size===filled.length&&workers.filter(w=>w.away).length===abs&&slots.every((v,i)=>v<0||(!workers[v].away&&workers[v].skills.includes(Math.floor(i/30))))
 }
 checks.push([labNames[l]+' · 99 staffing scenarios, certification and unique seats',ok]);
 const h=maintenance(l);checks.push([labNames[l]+' · 180 equipment scores in range',h.items.length===180&&h.items.every(x=>x.rate>=0&&x.rate<=1)])
 }
 checks.push(['Repair model beats training-mean baseline on synthetic holdout',mae(predict)<mae(()=>mean(train))]);
 checks.push(['Current plan respects transfer and maintenance capacity',chosen.move+chosen.repair<=failed&&chosen.move<=6&&chosen.repair<=6]);
 $('checkResult').textContent=checks.map(([name,ok])=>(ok?'PASS':'FAIL')+' · '+name).join('\n')
}
async function readHealth(){
 $('auditView')?.remove();
 $('readings').innerHTML='';$('refreshHealth').hidden=!hosted||!role;
 if(!hosted||!role){$('serviceState').textContent=hosted?'Unlock a session above to view service metrics.':'Standalone demo · no backend connected.';return}
 $('serviceState').textContent='Refreshing…';
 try{
 const h=await callLedger('health',{});
 $('serviceState').textContent='Updated '+new Date().toLocaleTimeString()+' · current process · up '+h.seconds+' s · schema '+h.schema;
 const parts=[['Requests',h.requests],['Server errors',h.errors],['Access / rate denials',h.denied],['API p95',h.p95===null?'—':h.p95+' ms']];
 $('readings').innerHTML='<div class=grid>'+parts.map(([k,v])=>'<div class=note>'+k+'<div class=num>'+v+'</div></div>').join('')+'</div><p>Last 1,000 page and API requests. Liveness and readiness probes excluded. '+h.open+' open shift decisions.</p><h2>AI review</h2>'+table(['Calls','Flagged','Unavailable','Reported tokens','Estimated USD'],[[h.ai,h.flagged,h.unavailable,h.tokens,h.cost===null?'Unpriced':h.cost.toFixed(5)]])+'<p>AI p95 '+(h.ai_p95===null?'—':h.ai_p95+' ms')+' · Last 100 calls · '+h.priced+' priced · '+h.prompt+'. Tokens and cost require provider usage data. Estimates use configured rates.</p><h2>Recent audit events</h2><p id=auditView style="white-space:pre-wrap;overflow-wrap:anywhere"></p>';
 $('auditView').textContent=h.events.map(r=>r.created+'   '+r.actor+'   '+r.event+'   '+r.detail).join('\n')||'No events';
 }catch(e){$('serviceState').textContent='Unavailable · '+e.message}
}
// Independent simulation. Each case has distinct failure and absence zones.
const cases=[
 {fail:12,abs:8,z:0,az:1,goal:5900,cap:2000,eta:2,wage:160,fee:80},
 {fail:9,abs:10,z:3,az:2,goal:5880,cap:1080,eta:2,wage:125,fee:90},
 {fail:15,abs:5,z:4,az:0,goal:5870,cap:1200,eta:3,wage:140,fee:90},
 {fail:7,abs:14,z:2,az:3,goal:5940,cap:1430,eta:3,wage:110,fee:95},
 {fail:11,abs:4,z:1,az:4,goal:5970,cap:1320,eta:2,wage:130,fee:75},
 {fail:14,abs:12,z:0,az:2,goal:5800,cap:1510,eta:2,wage:145,fee:80}
];
let game=true,level=0,pick={m:0,a:0,r:0,fast:false},locked=false,tickQ=0,playing=false,demo=false,filmStart=0,frameID=0;
let still=false,heat=false,deckNo=-1,bay=-1,selected=0,yaw=.32,tilt=.69,magnify=1,picks=[],spin=0,prevTime=0,playStart=0;
function assess(c,p){
 const wait=c.eta-Number(p.fast),fee=p.a*c.wage+p.r*(c.fee+(p.fast?55:0));
 const valid=p.m>=0&&p.m<=6&&p.a>=0&&p.a<=c.abs&&p.r>=0&&p.r<=6&&p.m+p.r<=c.fail&&fee<=c.cap&&(!p.fast||p.r>0);
 const floor=150-c.fail-c.abs+p.m+p.a,quantity=3000+20*floor+5*p.r*(4-wait);
 return {...p,wait,fee,valid,floor,quantity,loss:fee+40*Math.max(0,c.goal-quantity)}
}
function champion(c,mandatory=false,penalty=40){
 let top=null,count=0;
 for(let m=0;m<=6;m++)for(let a=0;a<=c.abs;a++)for(let r=0;r<=6;r++)for(const fast of [false,true]){
 const p=assess(c,{m,a,r,fast});p.loss=p.fee+penalty*Math.max(0,c.goal-p.quantity);if(!p.valid||(mandatory&&p.quantity<c.goal))continue;count++;
 if(!top||p.loss<top.loss||p.loss===top.loss&&(p.fee<top.fee||p.fee===top.fee&&p.quantity>top.quantity))top=p
 }
 return {...top,count}
}
function scorePlan(c,p,top){
 const base=assess(c,{m:0,a:0,r:0,fast:false}).loss;
 return p.loss===top.loss?100:Math.max(0,Math.min(99,Math.floor(100*(base-p.loss)/Math.max(1,base-top.loss))))
}
function simState(){
 if(game)return {...scenarioNow(),...assess(scenarioNow(),activeChoice())};
 const p=approved||chosen;
 return {z:zone,az:(zone+1)%5,fail:failed,abs:0,m:p.move,a:0,r:p.repair,fee:p.cost,wait:observed??delay,goal:target,floor:150-failed+p.move,quantity:output(p,observed??delay)}
}
function stateOf(i,c,q){
 const z=Math.floor(i/36),k=i%36;
 if(z===c.z&&k<c.fail){if(k<c.r)return q>=4*c.wait?0:3;return 2}
 if(z===c.az&&k<c.abs&&k>=c.a)return 4;
 if(k>=30)return z===c.z&&k<30+c.m?0:1;
 return 0
}
function progressAt(c,q){
 return {running:c.floor+(q>=4*c.wait?c.r:0),units:Math.floor(3000+c.floor*5*q/4+c.r*5*Math.max(0,q/4-c.wait))}
}
const clockName=q=>(12+Math.floor(q/4))+':'+String(q%4*15).padStart(2,'0');
function camHome(){
 yaw=.32;tilt=.69;magnify=1;deckNo=-1;bay=-1;$('deckPicker').value=-1;$('zoomZone').value=-1;selected=simState().z*36;drawTwin()
}
function turnCam(d){yaw+=d*.3;drawTwin()}
function zoomCam(d){magnify=Math.min(2.6,Math.max(.65,magnify+d*.18));drawTwin()}
function changeDeck(){
 deckNo=+$('deckPicker').value;bay=-1;$('zoomZone').value=-1;magnify=1;selected=deckNo===1?108:0;drawTwin()
}
function focusBay(z){
 bay=z;magnify=1;if(z>=0){selected=z*36;deckNo=z<3?0:1;$('deckPicker').value=deckNo}else changeDeck();
 $('zoomZone').value=z;drawTwin()
}
function inspectSeat(){selected=Math.floor(selected/36)*36+(+$('seat').value);drawTwin()}
function colorAt(i,c,q){
 const st=stateOf(i,c,q);
 if(!heat)return ['#51eac3','#7890ab','#ff7358','#83a4ff','#ffcf68'][st];
 if(st!==0)return st===1?'#46586a':'#ef6850';
 return Math.floor(i/36)===c.z&&i%36<c.r?'#ffce67':'#51eac3'
}

