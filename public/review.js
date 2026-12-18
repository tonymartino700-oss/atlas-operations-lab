function rvStart(){
 odds12=35;
 rvPlan={...rvBase};rvDelay=false;rvPrice=40;rvQ=16;rvFrame=0;
 go('review');rvStep(0)
}
function rvModel(){
 const c={...cases[0],eta:2+Number(rvStage>=4&&rvDelay)};
 const priced=p=>({...p,loss:p.fee+rvPrice*Math.max(0,c.goal-p.quantity)});
 const me=priced(assess(c,rvPlan)),base=priced(assess(c,rvBase));
 const best=champion(c,false,rvPrice),count=best.count;
 return {c,me,best,base,count}
}
function rvRange(id,label,max,val,handler){
 return '<label>'+label+'<output id="'+id+'Out">'+val+'</output><input aria-label="'+label+'" type=range min=0 max='+max+' id="'+id+'" value='+val+' oninput="'+handler+'"></label>'
}
function rvStep(n){
 if(n===6){go('welcome');return}
 if(n===-1){go('welcome');return}
 if(n===3&&!assess(cases[0],rvPlan).valid)return;
 clearInterval(rvTimer);rvStage=n;rvQ=16;
 if(n<4){rvDelay=false;rvPrice=40}
 $('rvRail').innerHTML=rvNames.map((s,i)=>'<span '+(i===n?'aria-current=step':i<n?'class=past':'')+'>0'+(i+1)+' &nbsp; '+s+'</span>').join('');
 $('rvKicker').textContent=['15 SECOND BRIEF','DELTA LAB / NOON','YOUR CALL / $2,000 CAP','SAME CONSTRAINTS','SENSITIVITY TEST','UNDER THE HOOD'][n];
 $('rvTitle').textContent=['Can you save the shift?','Twenty stations stop producing.','Choose a response.','How did your plan hold up?','What does a delay cost?','How ATLAS decides.'][n];
 $('rvBack').textContent=n?'Back':'Overview';
 $('rvNext').disabled=false;
 $('rvNext').textContent=['Watch the incident →','Make a decision →','Lock and compare →','Test the cost →','Explore the build →','Finish review'][n];
 $('rvTools').innerHTML='';$('risk12').hidden=true;
 const body=$('rvBody');
 if(n===0)body.innerHTML='<p>I’m Antonio Martino, a robotics lab operations lead. I built ATLAS with AI assistance to practice staffing and repair decisions before they affect a real shift.</p><p><b>Your assignment</b> &nbsp; Deliver 5,900 accepted demonstrations by 4 pm. You have four hours and $2,000.</p><p>About two minutes · fictional facilities and costs · no signup</p>';
 if(n===1){
 body.innerHTML='<p id=rvStory aria-live=polite></p><p>3,000 demonstrations are complete. Each staffed station adds five per hour. Only six spare stations are available in the affected zone.</p><button onclick="rvPlay()">Replay incident</button>';
 rvPlay()
 }
 if(n===2){
 body.innerHTML='<p>Recover 300 units. Transfers are free. Relief costs $160 each. An $80 repair restores a station at 2 pm.</p>'+rvRange('rvM','Transfer to spares',6,rvPlan.m,'rvEdit()')+rvRange('rvA','Call relief staff',8,rvPlan.a,'rvEdit()')+rvRange('rvR','Repair stations',6,rvPlan.r,'rvEdit()')+'<label><input type=checkbox id=rvFast onchange="rvEdit()"> Priority · one hour faster (+$55 each)</label><p role=status id=rvBudget></p>';
 $('rvFast').checked=rvPlan.fast;rvEdit()
 }
 if(n===3||n===4){
 body.innerHTML=(n===4?rvRange('rvP','Cost per missed unit ($)',100,40,'rvReprice()')+'<label><input type=checkbox id=rvLate onchange="rvReprice()"> Repairs arrive one hour late</label>':'')+'<div id=rvResult></div>';
 $('rvTools').innerHTML=rvRange('rvTime','Quarter hours after noon',16,16,'rvSeek()')+'<button onclick="rvOpenTwin()">Inspect your plan in 3D</button><p>3D replay uses the original challenge score at $40 per missed unit. Return here to change costs.</p>';
 if(n===4){$('rvResult').insertAdjacentHTML?.('afterend','<button onclick="document.getElementById(\'risk12\').scrollIntoView({block:\'start\'})">Compare delay probabilities ↓</button>');startRisk12();$('rvP').value=rvPrice;$('rvLate').checked=rvDelay;rvReprice()}else rvCompare()
 }
 if(n===5){
 body.innerHTML='<p><b>01 · Decision engine</b><br>Enumerate transfers, staffing and repair options. Reject impossible plans, then minimize fees plus missed units × penalty. Ties favor lower fees, then more output.</p><p><b>02 · Simulation</b><br>Track 180 station states in 15-minute steps. The challenge runs in this browser. Its recommendation is deterministic.</p><p><b>03 · Separate service edition</b><br>Python checks expiring keys and roles. SQLite or PostgreSQL stores decisions, samples and audit records. Missing minutes pause impact estimates.</p><p><b>04 · Validation</b><br>Across six scenarios, local tests checked 62,747 station snapshots against the forecast. The recovery drill restores an isolated backup and invalidates old keys.</p><button onclick="rvExport()">Save decision brief ↓</button> <button onclick="storeReview12()">Save latest review on this device</button><p role=status id=saveMessage12></p><details><summary>Reviewer checklist</summary><p>Check what you could do independently. Only the downloaded file stores these responses.</p><label><input id=task120 type=checkbox> Identify the target</label><label><input id=task121 type=checkbox> Submit a plan</label><label><input id=task122 type=checkbox> Explain an alternative</label><label><input id=task123 type=checkbox> Predict the delay impact</label><label><input id=task124 type=checkbox> Distinguish simulation from measured data</label><button onclick="feedback12()">Export responses ↓</button></details> <button onclick="go(\'reliability\')">System health</button>'
 }
 rvDraw();$('rvTitle').focus({preventScroll:true});window.scrollTo(0,0)
}
function rvPlay(){
 clearInterval(rvTimer);rvFrame=window.matchMedia('(prefers-reduced-motion: reduce)').matches?2:0;
 const advance=()=>{
 $('rvStory').textContent=['11:59 · All 150 staffed stations are running. The shift is on track for 6,000.','12:00 · Twelve stations fail in Grasp. Projected output drops to 5,760.','12:00 · Eight Assembly operators are also absent. Without action you finish at 5,600, missing the target by 300.'][rvFrame];
 rvDraw();if(rvFrame===2)clearInterval(rvTimer)
 };
 advance();if(rvFrame<2)rvTimer=setInterval(()=>{rvFrame++;advance()},2000)
}
function rvEdit(){
 rvPlan={m:+$('rvM').value,a:+$('rvA').value,r:+$('rvR').value,fast:$('rvFast').checked};
 if(!rvPlan.r)rvPlan.fast=$('rvFast').checked=false;
 $('rvFast').disabled=!rvPlan.r;
 for(const id of ['rvM','rvA','rvR'])$(id+'Out').textContent=$(id).value;
 const p=assess(cases[0],rvPlan);$('rvNext').disabled=!p.valid;
 $('rvBudget').textContent=rvMoney(p.fee)+' spent · '+(p.valid?rvMoney(2000-p.fee)+' remaining':'over budget by '+rvMoney(p.fee-2000))+' · '+fmt(p.quantity)+' projected';
 rvDraw()
}
function rvCompare(){
 const {me,best,base,count}=rvModel();
 const response=p=>p.m+' / '+p.a+' / '+p.r+(p.fast?' fast':'');
 $('rvResult').innerHTML=table(['Decision','You','ATLAS'],[['Move / relief / fix',response(me),response(best)],['Accepted',fmt(me.quantity),fmt(best.quantity)],['Fees',rvMoney(me.fee),rvMoney(best.fee)],['Shortfall cost',rvMoney(me.loss-me.fee),rvMoney(best.loss-best.fee)],['Total loss',rvMoney(me.loss),rvMoney(best.loss)]])+'<p><b>'+rvMoney(me.loss-best.loss)+' above the minimum</b> across '+count+' affordable plans. '+(me.loss===best.loss?'You matched the best modeled cost.':me.m<6?'Use the free spares first. Each restores 20 units.':'Compare four hours of relief with the remaining hours after a repair.')+'</p><p>Doing nothing costs '+rvMoney(base.loss)+' at '+rvMoney(rvPrice)+' per missed unit. '+(base.loss>=me.loss?'Your plan avoids '+rvMoney(base.loss-me.loss):'Your plan costs '+rvMoney(me.loss-base.loss)+' more')+'. Simulated figures only.</p>';
}
function rvReprice(){
 rvPrice=+$('rvP').value;$('rvPOut').textContent=rvPrice;rvDelay=$('rvLate').checked;rvCompare();renderRisk12();rvDraw()
}
function rvSeek(){rvQ=+$('rvTime').value;$('rvTimeOut').textContent=rvQ;rvDraw()}
function rvDraw(){
 const incident=rvStage===1,phase=incident?rvFrame:rvStage===0?0:2;
 const c={...cases[0],fail:phase?12:0,abs:phase===2?8:0,eta:2+Number(rvDelay)};
 const sim={...c,...assess(c,rvStage<2?rvBase:rvPlan)},q=rvStage<3?0:rvQ;
 const stats=progressAt(sim,q);
 $('rvClock').textContent=rvStage<2?['11:59','12:00','12:00'][phase]:clockName(q);
 $('rvStatus').textContent=rvStage===0?'BASELINE':rvStage===1?'INCIDENT REPLAY':'YOUR PLAN';
 $('rvMap').innerHTML=zones.map((z,k)=>'<div>'+z+'<span>'+Array.from({length:36},(_,j)=>'<i style="background:'+['#51eac3','#50657d','#ff8064','#83a4ff','#ffcf68'][stateOf(36*k+j,sim,q)]+'"></i>').join('')+'</span></div>').join('');
 $('rvStats').innerHTML='<div>Running<b>'+stats.running+'/150</b></div><div>Accepted<b>'+fmt(stats.units)+'</b></div><div>16:00 forecast<b>'+fmt(sim.quantity)+'</b></div>'
}
function rvOpenTwin(){
 newGame(0);$('rvReturn').hidden=false;loadPick(rvPlan);editPlan();locked=true;exampleRun=true;lateCase=rvDelay;tickQ=rvQ;refreshPlan()
}
function rvExport(){
 const risk=riskData12();
 const {me,best,base,count}=rvModel();
 const line=p=>[p.m,p.a,p.r,p.fast?'priority':'standard',p.quantity,p.fee,p.loss].join(' | ');
 saveText('ATLAS-decision.txt',['ATLAS / Antonio Martino / synthetic noon scenario','Scenario: $'+rvPrice+' per missed unit, '+(2+Number(rvDelay))+'h standard repair, $2,000 cap, 5,900 goal',count+' feasible plans','Transfers | relief | repairs | priority | accepted | fees | loss','You: '+line(me),'ATLAS: '+line(best),'No intervention: '+line(base),'Decision before repair timing is known: '+odds12+'% chance of one extra hour. Expected loss '+dollars12(risk.me.cents)+'. Minimum '+dollars12(risk.best.cents)+' with '+riskLabel12(risk.best)+'.','Illustration only. No verified savings.'].join('\n'))
}

let minuteFeed=null,feedTimer,feedVersion=0;
function stopMinutes(){
 feedVersion++;if(feedTimer)clearTimeout(feedTimer);
 minuteFeed=null;
 if(browser){paintMinutes();$('feedState').textContent=''}
}
function exampleMinutes(){
 const now=60;
 return {now,rows:Array.from({length:60},(_,i)=>({minute:i,lab,offline:i<30?12:4,accepted:11+lab+(i%3)+(i<30?0:2)}))}
}
async function refreshMinutes(){
 const v=++feedVersion;
 $('sourceName').textContent=labNames[lab]+(hosted?' · Connected service':' · Synthetic example');
 if(!hosted){minuteFeed=exampleMinutes();paintMinutes();$('feedState').textContent='Fixed demonstration · fictional counts and costs. No live connection.';return}
 if(!sessionKey){$('feedState').textContent='Unlock a session above to read telemetry.';return}
 try{
 const data=await callLedger('feed',{lab});
 if(v!==feedVersion)return;
 minuteFeed=data;paintMinutes();
 const last=data.rows.at(-1);
 $('feedState').textContent=(last?(data.now-last.minute>2?'Stale feed':'Recent sample')+' · '+last.offline+' stations offline at last reading':'No samples received')+' · '+data.rows.length+'/60 minutes · checked '+new Date().toLocaleTimeString()+' · refresh every 15 s';
 }catch(e){
 if(v!==feedVersion)return;
 minuteFeed=null;paintMinutes();$('feedState').textContent='Feed unavailable. Check session and service health.'
 }
 if(v===feedVersion)feedTimer=setTimeout(refreshMinutes,15000)
}
function paintMinutes(){
 const rows=minuteFeed?.rows||[],full=rows.length===60;
 $('downloadFeed').disabled=!rows.length;
 for(const id of ['beforeQty','afterQty','diffQty','netQty'])$(id).textContent='—';
 $('offDelta').textContent='';
 $('assumption').textContent='Comparison paused until all 60 minutes are present.';
 const peak=Math.max(1,...rows.map(r=>r.accepted));
 $('minuteBars').innerHTML=rows.map(r=>{
 const n=r.minute-minuteFeed.now+61;
 return '<i style="grid-column:'+n+';height:'+100*r.accepted/peak+'%;background:'+(n<=30?'#637c98':'#098271')+'" title="Minute '+n+' · '+r.accepted+' accepted"></i>'
 }).join('');
 if(!full)return;
 const sum=(start,key)=>rows.slice(start,start+30).reduce((n,r)=>n+r[key],0);
 const a=sum(0,'accepted'),b=sum(30,'accepted');
 $('beforeQty').textContent=a;$('afterQty').textContent=b;$('diffQty').textContent=(b>a?'+':'')+(b-a);
 $('offDelta').textContent='Average stations offline · '+(sum(0,'offline')/30).toFixed(1)+' → '+(sum(30,'offline')/30).toFixed(1);
 if(['marginValue','costValue'].some(id=>!$(id).value||!$(id).checkValidity())){$('assumption').textContent='Enter valid nonnegative dollar amounts.';return}
 const value=(b-a)*Number($('marginValue').value)-Number($('costValue').value);
 $('netQty').textContent=value.toLocaleString('en-US',{style:'currency',currency:'USD'});
 $('assumption').textContent=(hosted?'Submitted counts · ':'Synthetic counts · ')+'Estimated contribution only. No verified savings or causal attribution.'
}
function downloadMinutes(){
 if(minuteFeed)saveText('atlas-minutes.csv',csv(['source','lab',hosted?'utc_epoch_minute':'example_minute','offline','accepted'],minuteFeed.rows.map(r=>[hosted?'submitted':'synthetic',labNames[r.lab],r.minute,r.offline,r.accepted])))
}


