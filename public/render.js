function scene3D(canvas,c,q,cover=false){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const angle=cover?-.50:yaw,el=cover?.55:tilt,cs=Math.cos(angle),sn=Math.sin(angle),ce=Math.cos(el),se=Math.sin(el);
 const single=cover||bay>=0,levelKey=cover?-1:deckNo;
 const ids=cover?[0]:bay>=0?[bay]:levelKey===0?[0,1,2]:levelKey===1?[3,4]:[0,1,2,3,4];
 const scale=cover?94:(single?90:levelKey===1?47:levelKey===0?35:34)*magnify;
 function proj(x,y,z=0){
 const d=x*sn+y*cs,u=x*cs-y*sn,t=44/(44-d*ce-z*se);
 return [W/2+scale*t*u,H*.53+scale*t*(d*se-z*ce),d*ce+z*se]
 }
 function path(list,col,fill=false,sw=1){
 g.beginPath();list.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
 if(fill){g.closePath();g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=sw;g.stroke()}
 }
 const line=(a,b,col,w)=>path([a,b],col,false,w);
 function disc(pt,r,col){g.fillStyle=col;g.beginPath();g.arc(pt[0],pt[1],r,0,Math.PI*2);g.fill()}
 function block(x,y,b,w,h,t,col,face='#1e4056'){
 const pts=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>[x+a,y+b]);
 const hi=pts.map(([x,y])=>proj(x,y,b+t)),lo=pts.map(([x,y])=>proj(x,y,b));
 for(let i=0;i<4;i++){const j=(i+1)%4;path([lo[i],lo[j],hi[j],hi[i]],face,true)}
 path(hi,col,true)
 }
 g.clearRect(0,0,W,H);g.lineCap='round';
 const tiles=[];
 for(let v=-14;v<=14;v++){line(proj(-14,v,-.17),proj(14,v,-.17),'#183547',1);line(proj(v,-14,-.17),proj(v,14,-.17),'#183547',1)}
 const positions=ids.map(z=>({z,x:single?0:(z<3?z-1:z-3.5)*7.45,y:single||levelKey!==-1?0:(z<3?-3.87:3.87)}));
 for(const {z,x,y} of positions){
 if(cover||single){
 block(x,y,-.24,3.67,3.67,.06,'#203e51','#0b1727');
 for(const sign of [-1,1]){
 for(let k=-3.35;k<3.35;k+=.32){
 line(proj(x+k,y+3.5*sign,-.17),proj(x+k+.11,y+3.5*sign,-.17),'#f5bf59',3)
 }
 }
 }
 block(x,y,-.17,3.32,3.38,.16,'#163346','#081724');
 for(let k=0;k<36;k++){const X=x+k%6-2.5,Y=y+Math.floor(k/6)-2.5;tiles.push({i:z*36+k,x:X,y:Y,d:proj(X,Y)[2]})}
 }
 tiles.sort((a,b)=>a.d-b.d);if(!cover)picks=[];
 for(const {x,y,i} of tiles){
 const st=stateOf(i,c,q),col=cover?(i<12?'#fc8566':i>=30?'#7890ab':'#55eec9'):colorAt(i,c,q),P=proj(x,y);
 const active=st===0,theta=active?spin+i*1.618:i,rot=i*.82+.68*Math.cos(theta);
 block(x,y,0,.424,.408,.07,(!cover&&selected===i)?'#437390':'#24475a');
 line(proj(x-.38,y+.38,.09),proj(x+.38,y+.38,.09),col,scale*.055);
 const pivot=proj(x,y,.20),shoulder=proj(x,y,.38);
 const tool=(r,h)=>proj(x+r*Math.cos(rot),y+r*Math.sin(rot),h);
 const bend=.72+.36*Math.sin(theta),arm=tool(.37*Math.sin(bend),.38+.37*Math.cos(bend)),reach=.37*Math.sin(bend)+.30*Math.cos(bend*.7),tip=tool(reach,.38+.37*Math.cos(bend)-.30*Math.sin(bend*.7));
 block(x,y,.08,.15,.14,.13,col);
 line(pivot,shoulder,'#718798',scale*.14);line(shoulder,arm,active?'#e4eef4':'#859aab',scale*.106);line(arm,tip,active?'#b9cfde':'#667e92',scale*.082);
 disc(arm,scale*.075,'#0b2534');disc(arm,scale*.043,col);line(tip,[tip[0],tip[1]+scale*.076],col,scale*.046);
 if(active&&scale>26){
 const px=x-.29,py=y+.22,hand=proj(px+.12,py,.32+.04*Math.sin(theta));
 line(proj(px-.04,py,.09),proj(px,py,.25),'#0b2035',scale*.045);line(proj(px+.04,py,.09),proj(px,py,.25),'#0b2035',scale*.045);
 line(proj(px,py,.24),proj(px,py,.38),'#4798c8',scale*.095);
 line(proj(px,py,.36),hand,'#88bad5',scale*.036);disc(proj(px,py,.45),scale*.061,'#ffdb97')
 }
 if(st===2&&!cover){disc(tip,scale*(.077+.018*Math.sin(spin*3)),'#ff6247')}
 if(!cover){picks.push([P[0],P[1]-scale*.2,i,scale*.54]);if(selected===i){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(P[0],P[1]-scale*.25,scale*.55,0,Math.PI*2);g.stroke()}}
 }
 if(cover||single){
 for(let n=0;n<4;n++){
 const sx=n<2?-1:1,sy=n%2?1:-1;
 const u=sx*3.24,v=sy*3.24;
 line(proj(u,v,.01),proj(u,v,.68),'#63849b',5);
 line(proj(u,v,.68),proj(u,v,.82),sy<0?'#ff9362':'#55eeca',6);
 disc(proj(u,v,.82),3,'#edf9ff');
 }
 }
 if(!cover){
 // A floor lead walks the aisle. This visual guide is excluded from staffed seats.
 const x=Math.sin(spin*.42)*3.05,y=single||levelKey===0||levelKey===1?-3.55:0;
 const stride=Math.sin(spin*5)*.11;
 line(proj(x-stride,y,0),proj(x,y,.27),'#90b2d4',scale*.07);
 line(proj(x+stride,y,0),proj(x,y,.27),'#759fbd',scale*.07);
 line(proj(x,y,.22),proj(x,y,.46),'#ffc85a',scale*.14);
 line(proj(x,y,.40),proj(x-stride,y,.25),'#d5e9ef',scale*.05);
 disc(proj(x,y,.57),scale*.09,'#ecf9ff')
 }
 if(!cover)for(const {z,x,y} of positions){
 const [u,v]=proj(x,y+3.17,.05);g.textAlign='center';g.font='bold 16px system-ui';g.fillStyle='#061a29';g.fillRect(u-70,v-12,140,24);g.fillStyle='#d5ecf5';g.fillText((z<3?'L1':'L2')+' · '+zones[z],u,v+5)
 }
}
function drawTwin(){
 const c=simState(),v=progressAt(c,tickQ);
 scene3D($('world'),c,tickQ);updateDelta(c,v);
 if(+$('seat').value!==selected%36)$('seat').value=selected%36;
 const newInfo=zones[Math.floor(selected/36)]+' '+String(selected%36+1).padStart(2,'0')+' · '+['Running · 5 per hour','Standby','Equipment fault','Repair queued until '+clockName(c.wait*4),'Missing operator'][stateOf(selected,c,tickQ)];
 if($('stationInfo').textContent!==newInfo)$('stationInfo').textContent=newInfo;
 $('heatBtn').setAttribute('aria-pressed',String(heat));
 $('keyTwin').textContent=heat?'Output potential · Mint 20 / Amber partial / Red blocked / Gray standby':'Mint running · Coral fault · Blue repair · Gold absent · Gray spare';
 $('siteClock').textContent=labNames[lab]+' · '+clockName(tickQ)+' · '+v.running+' running';
 $('timeLabel').textContent=clockName(tickQ)+' · '+fmt(v.units)+' accepted';
 $('scrub').value=tickQ;
 $('playTwin').textContent=playing?'Ⅱ Pause':'▶ Replay';
 $('freeze').textContent=still?'Motion on':'Motion off';
}
function refreshPlan(){
 $('scrub').disabled=demo;$('hire').max=cases[level].abs;
 const c=simState();
 $('choices').hidden=!game||locked||demo;
 $('modeLabel').textContent=game?'OPERATIONS CHALLENGE   /   CASE 0'+(level+1):'DIGITAL TWIN   /   COMMAND';
 $('arenaTitle').textContent=!game?'Inspect the shift':locked?(lateCase?'Delay test':showSolver?'ATLAS replay':'Shift debrief'):'Can you save the shift?';
 $('mission').textContent=game?c.fail+' failures in '+zones[c.z]+', '+c.abs+' absences in '+zones[c.az]+'. Deliver '+fmt(c.goal)+' by 16:00 within $'+fmt(c.cap)+'.':(approved?'Approved response':'Selected plan preview')+' · '+zones[zone]+' · '+failed+' failures. Change your plan in Command.';
 $('casePick').hidden=!game;$('casePick').value=level;
 $('challengeTab').setAttribute('aria-pressed',String(game));$('twinTab').setAttribute('aria-pressed',String(!game));
 $('valM').textContent=c.m;$('valA').textContent=c.a;$('valR').textContent=c.r;
 $('hud').innerHTML='<div class=pair>'+[['16:00 output',fmt(c.quantity)],['Target margin',(c.quantity>=c.goal?'+':'')+(c.quantity-c.goal)],['Plan fees','$'+fmt(c.fee)],[game?'Remaining':'Repair ETA',game?'$'+fmt(c.cap-c.fee):c.wait+' h']].map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')+'</div>';
 if(game)$('priceNote').textContent='Moves are free. Relief $'+c.wage+' each. Repairs $'+cases[level].fee+' each at '+c.eta+' h. Priority adds $55 per repair.';
 $('mainButtons').innerHTML=demo?'<button class=launch onclick="newGame(0)">Stop and try it yourself</button>':!game?'<p style="margin-top:18px">Drag the view or focus a zone. Move the time slider past the repair time to see stations return to work.</p><button onclick="go(\'command\')">Edit in Command →</button>':locked?'<div class=note style="color:#12334c"><b>'+scorePlan(cases[level],assess(cases[level],pick),champion(cases[level]))+' / 100</b> · See comparison below.</div><button onclick="newGame(level)">Retry</button><button onclick="newGame((level+1)%cases.length)">Next case →</button>':'<button class=launch onclick="submitGame()" '+(c.valid?'':'disabled')+'>'+(c.valid?'Lock plan & score →':'Over budget · adjust plan')+'</button><button onclick="newGame(level)">Reset</button>';
 $('compare').hidden=!game||!locked;
 sidePanel(c);if(game&&locked)debrief();
 drawTwin()
}
function editPlan(undo=false){
 if(locked||!game||demo)return;
 const c=cases[level];$('repair').max=Math.min(6,c.fail-+$('mov').value);
 $('repair').value=Math.min(+$('repair').max,+$('repair').value);
 $('fast').disabled=!+$('repair').value;if($('fast').disabled)$('fast').checked=false;
 if(!undo){undos.push({...pick});if(undos.length>60)undos.shift()}
 pick={m:+$('mov').value,a:+$('hire').value,r:+$('repair').value,fast:$('fast').checked};
 playing=false;tickQ=0;refreshPlan()
}
function debrief(){
 const c=cases[level],me=assess(c,pick),best=champion(c),score=scorePlan(c,me,best);
 const label=p=>p.m+' moves · '+p.a+' relief · '+p.r+' repairs'+(p.fast?' (priority)':'');
 const rows=[['Response',label(me),label(best)],['Accepted',fmt(me.quantity),fmt(best.quantity)],['Goal gap',Math.max(0,c.goal-me.quantity),Math.max(0,c.goal-best.quantity)],['Fees','$'+me.fee,'$'+best.fee],['Fees + shortfall','$'+me.loss,'$'+best.loss],['Score',score,100]];
 const record=personal(level)?.score??score;
 const advice=score===100?'You matched the minimum loss.':me.m<best.m?'Use spare stations first. Every free transfer restores 20 demonstrations.':me.a<best.a?'Relief staff start at noon. Compare their full four hours with the time left after repairs.':'Compare priority fees against the value of each recovered demonstration.';
 $('compare').innerHTML='<div class=tag>Case 0'+(level+1)+(exampleRun?' · Guided example':personal(level)?' · Personal best '+record+'/100':' · Practice run')+'</div><h2>'+score+' / 100 · '+(me.quantity>=c.goal?'Target met':'Short by '+(c.goal-me.quantity))+'</h2><p>'+advice+' ATLAS compared '+best.count+' valid plans. Your modeled loss was $'+(me.loss-best.loss)+' above the minimum.'+(best.quantity<c.goal?' The minimum-loss plan also falls short. Escalate the forecast.':'')+'</p>'+table(['Measure','Your choice','ATLAS'],rows)+'<button onclick="saveText(\'ATLAS-challenge.csv\',csv([\'Case\',\'Measure\',\'You\',\'ATLAS\'],challengeReport))">Export results ↓</button><button onclick="newGame(level)">Play again</button>';
 const required=champion({...c,cap:Infinity},true);
 if(required.count&&required.fee>c.cap){
  $('compare').innerHTML+='<div class=note><b>Escalate · $'+(required.fee-c.cap)+' more required</b><br>No permitted plan hits '+fmt(c.goal)+'. The lowest fee that would meet it is $'+required.fee+' for '+label(required)+'. Ask for approval or revise the target. The simulation never spends beyond your cap.</div>';
  rows.push(['Required budget',c.cap,required.fee])
 }
 challengeReport=rows.map(r=>[level+1,...r]);extraReview(c,me,best)
}
let challengeReport=[];
function submitGame(){
 if(!game||locked||!assess(cases[level],pick).valid)return;
 locked=true;logAttempt();playing=false;tickQ=16;refreshPlan();$('compare').scrollIntoView({block:'nearest'})
}
function newGame(i){
 $('rvReturn').hidden=true;
 exampleRun=false;showSolver=false;lateCase=false;undos=[];level=i;game=true;locked=false;playing=false;demo=false;tickQ=0;pick={m:0,a:0,r:0,fast:false};
 $('hire').max=cases[i].abs;for(const id of ['hire','mov','repair'])$(id).value=0;$('fast').checked=false;
 $('demoText').hidden=true;camHome();editPlan(true);go('arena')
}
function arenaMode(flag){
 $('rvReturn').hidden=true;
 if(flag){newGame(level);return}
 exampleRun=false;showSolver=false;lateCase=false;game=false;playing=false;demo=false;tickQ=observed===null?0:16;$('demoText').hidden=true;camHome();go('arena')
}
function toggleReplay(){
 if(demo){newGame(level);return}
 playing=!playing;if(playing){if(tickQ===16)tickQ=0;playStart=performance.now()-tickQ*500}
 drawTwin();animateTwin()
}
function seek(t){if(demo)return;playing=false;tickQ=t;drawTwin()}
function walkthrough(){
 newGame(0);exampleRun=true;demo=true;filmStart=performance.now();filmPart=-1;$('demoText').hidden=false;refreshPlan();animateTwin()
}
let filmPart=-1;
function playFilm(now){
 const elapsed=(now-filmStart)/1000,k=Math.min(4,Math.floor(elapsed/6));
 if(k!==filmPart){
 filmPart=k;pick={m:k?6:0,a:k>=2?8:0,r:k>=3?2:0,fast:false};
 $('mov').value=pick.m;$('hire').value=pick.a;$('repair').value=pick.r;
 $('demoText').textContent=['01 / At noon, 20 seats stop producing. Without action the shift ends 300 short.','02 / Transfer six operators to spare stations. Recover 120 at no additional cost.','03 / Call eight certified relief operators. At $1,280, the plan is still 20 short.','04 / Expedite two repairs. At 14:00, two stations return to service.','05 / At 16:00, output hits 5,900 for $1,440. Compare against every feasible plan.'][k];
 locked=k===4;tickQ=k===4?16:0;refreshPlan();$('choices').hidden=true
 }
 if(k===3)tickQ=Math.min(16,Math.floor((elapsed-18)*16/6));
 if(elapsed>=30){demo=false;$('demoText').hidden=true;refreshPlan()}
}
function animateTwin(){
 if(frameID)cancelAnimationFrame(frameID);
 if(page!=='arena')return;
 function step(now){
 if(page!=='arena')return;
 if(now-prevTime>(still?100:48)){
 if(!still)spin+=Math.min(100,now-prevTime)/850;
 prevTime=now;
 if(demo)playFilm(now);
 if(playing){tickQ=Math.min(16,Math.max(0,Math.floor((now-playStart)/500)));if(tickQ===16)playing=false}
 drawTwin()
 }
 if(!still||demo||playing)frameID=requestAnimationFrame(step)
 }
 if(still&&!demo&&!playing)drawTwin();else frameID=requestAnimationFrame(step)
}
function narrate(){
 speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('mission').textContent+' '+$('timeLabel').textContent+'. '+$('stationInfo').textContent))
}
function openWorkspace(id){
 if(id==='review')rvStart();else if(id==='arena'&&!game)newGame(level);else go(id)
}
// Keep personal progress separate from the example and alternative replays.
let exampleRun=false,lateCase=false,showSolver=false,undos=[],lastData='',filteredPlan=null
const titles=['Split shift','Tight budget','Slow repair','Late coverage','Priority window','Staffing squeeze'];
function personal(i){
 try{const v=JSON.parse(localStorage.getItem('atlas.v9.record.'+i));return v&&Number.isInteger(v.score)&&v.score>=0&&v.score<=100?v:null}catch{return null}
}
function logAttempt(){
 if(exampleRun||!game||!locked)return;
 const c=cases[level],p=assess(c,pick),score=scorePlan(c,p,champion(c)),prev=personal(level);
 const next={score:Math.max(score,prev?.score??0),runs:1+(prev?.runs||0),last:score};
 try{localStorage.setItem('atlas.v9.record.'+level,JSON.stringify(next))}catch{}
}
function homeProgress(){
 updateSaved12();
 $('caseCards').innerHTML=cases.map((c,i)=>{
 const record=personal(i);
 return '<button class="startCard" onclick="newGame('+i+')"><span class=eyeline>0'+(i+1)+' / '+['RECOVERY','COST CONTROL','ESCALATION','COVERAGE','PRIORITY','TRADEOFF'][i]+'</span><b>'+titles[i]+' ↗</b><span>'+c.fail+' faults · '+c.abs+' absences · $'+fmt(c.cap)+'</span><strong>'+(record?'Best '+record.score+'/100 · '+record.runs+' attempt'+(record.runs===1?'':'s'):'Start case →')+'</strong></button>'
 }).join('')
}
function loadPick(p){
 $('mov').value=p.m;$('hire').value=p.a;$('repair').max=Math.min(6,cases[level].fail-p.m);$('repair').value=p.r;$('fast').checked=p.fast
}
function backOne(){
 if(undos.length&&!locked){loadPick(undos.pop());editPlan(true)}
}
function revise(){
 if(!game||!locked)return;
 const previous={...pick};newGame(level);loadPick(previous);editPlan();$('choices').scrollIntoView({block:'center'})
}
function replayPlan(which){
 showSolver=which==='atlas';lateCase=which==='delay';tickQ=0;playing=false;
 refreshPlan();$('stadium').scrollIntoView({block:'start'});toggleReplay()
}
function scenarioNow(){return {...cases[level],eta:cases[level].eta+Number(lateCase)}}
function activeChoice(){return showSolver?champion(cases[level]):pick}
function pressureTest(c,p){
 const delayed={...c,eta:c.eta+1},me=assess(delayed,p),safe=champion(delayed,true),original=assess(c,p);
 return {me,safe,original,reduction:original.quantity-me.quantity}
}
function drawDelta(c){
 const base=3000,options=[c];
 if(game&&locked&&!demo){const ref=scenarioNow();options.push(assess(ref,showSolver?pick:champion(ref)))}
 const values=options.map(s=>Array.from({length:17},(_,i)=>progressAt(s,i).units-Math.floor(base+(c.goal-base)*i/16)));
 const all=values.flat(),low=Math.min(-10,...all),high=Math.max(10,...all),X=n=>42+17*n,Y=n=>10+83*(high-n)/(high-low);
 const color=['#53f2cd','#ffc46e'];
 const paths=values.map((line,k)=>'<polyline points="'+line.map((v,i)=>X(i)+','+Y(v)).join(' ')+'" fill="none" stroke="'+color[k]+'" stroke-width="'+(k?2:3)+'" '+(k?'stroke-dasharray="5 4"':'')+'/>').join('');
 $('pace').innerHTML='<div class=row><b>Output vs target pace</b><small>'+(showSolver?'ATLAS':game?'Your plan':'Command')+'</small></div><svg viewBox="0 0 330 115" role="img" aria-label="Projection relative to a constant pace. Ends '+values[0][16]+' versus target"><g fill="#b7cadb" font-size="10">'+[0,4,8,12,16].map(i=>'<path d="M'+X(i)+' 10 V94" stroke="#335467"/><text x="'+X(i)+'" y="110" text-anchor="middle">'+clockName(i)+'</text>').join('')+'<text x="3" y="15">+'+high+'</text><text x="3" y="94">'+low+'</text><path d="M42 '+Y(0)+' H314" stroke="#b3ccde" stroke-dasharray="3 3"/>'+paths+'<line id=playhead x1="42" x2="42" y1="8" y2="95" stroke="white" opacity=".65"/></g></svg><p id=deltaReadout></p>'+(values.length>1?'<small>Gold dashes · '+(showSolver?'Your plan':lateCase?'Best with delay known':'ATLAS')+'</small>':'')
}
function updateDelta(c,v){
 if(!$('deltaReadout'))return;
 const stamp=[tickQ,c.quantity,c.wait,c.goal,showSolver,lateCase].join('-');
 if(stamp===lastData)return;
 lastData=stamp;
 const offset=v.units-Math.floor(3000+(c.goal-3000)*tickQ/16);
 const mark=$('playhead');if(mark){mark.setAttribute('x1',42+17*tickQ);mark.setAttribute('x2',42+17*tickQ)}
 $('deltaReadout').textContent=clockName(tickQ)+' · '+(offset===0?'On pace':Math.abs(offset)+(offset<0?' behind pace':' ahead of pace'))
}
function sidePanel(c){
 lastData='';drawDelta(c);
 $('coach').hidden=!game||locked||demo;
 $('returnPlan').hidden=!game||!locked||demo;
 $('casePick').disabled=demo;
 $('rewindChoice').disabled=!undos.length;
 const name=lateCase?'Delay test · your plan':showSolver?'ATLAS response':exampleRun?'Example run':'Your response';
 $('returnLabel').textContent=name+' · '+c.m+' transfers, '+c.a+' relief, '+c.r+' repairs at '+c.wait+' h';
 if(!game||locked||demo)return;
 const original=cases[level],margin=c.quantity-c.goal;
 const gain=c.m*20+c.a*20+c.r*5*(4-c.wait);
 $('spent').style.width=Math.min(100,100*c.fee/c.cap)+'%';
 $('spent').style.background=c.valid?'#68eccb':'#ff885f';
 $('explain').textContent=!c.valid?'Reduce spending by $'+fmt(c.fee-c.cap)+' to submit.':gain+' recovered · '+(margin<0?(-margin)+' still needed':margin+' above goal')+' · $'+fmt(c.fee)+' of $'+fmt(c.cap);
 $('advice').textContent=c.m<Math.min(6,c.fail)?'A free transfer recovers 20 demonstrations. Check spare seats first.':c.quantity>=c.goal?'The goal is covered. Can you reduce fees and still reach it?':c.fee+original.wage<=c.cap&&c.a<c.abs?'One relief operator adds 20 demonstrations. A repair adds '+(4-c.wait)*5+' at this speed.':'Check priority service against standard repairs. If the goal is out of reach, minimize the shortfall and flag it.';
}
function extraReview(c,me,best){
 const {safe,me:delayed,reduction}=pressureTest(c,pick);
 const gap=delayed.quantity-c.goal;
 const insight=gap>=0?'Your plan still meets the target.':safe.count?'To cover that delay, move '+safe.m+', call '+safe.a+' relief and order '+safe.r+(safe.fast?' priority':' standard')+' repairs for $'+fmt(safe.fee)+'.':'No plan meets the target after this delay within the budget. Escalate.';
 $('compare').innerHTML+='<div class=stressBox><div class=eyeline>AFTER ACTION / ONE HOUR LATE</div><h2>'+fmt(delayed.quantity)+' accepted · '+(gap<0?-gap+' short':gap===0?'on target':gap+' above target')+'</h2><p>One extra hour of downtime costs this plan '+reduction+' demonstrations. '+insight+' Your original score stays fixed.</p><button onclick="replayPlan(\'delay\')">Watch delay test</button><button onclick="replayPlan(\'atlas\')">Watch ATLAS</button><button onclick="revise()">Revise my plan</button><button onclick="print()">Print debrief</button></div>';
 challengeReport.push([level+1,'One hour late',delayed.quantity,champion({...c,eta:c.eta+1}).quantity])
}


