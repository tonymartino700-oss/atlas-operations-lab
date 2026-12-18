enableLedger();setup();modelPanel();outage();function liveFloor(){
 const analyzeFlow=setupDecision()
 $('watchAT').onclick=()=>{$('filmAT').showModal();$('playAT').play().catch(()=>{})}
 $('filmAT').onclose=()=>$('playAT').pause()
 const el=k=>$('lf'+k),ids=Array.from({length:120},(_,i)=>i),pair=i=>Math.floor(i/2),num=i=>String(i+1).padStart(3,'0'),op=i=>'OP-'+num(i+60*shift),st=i=>'S'+num(i)
 const mix=[['Normal',24],['Collision',19],['Front collision',18],['Obstruction',39]]
 let seed=73
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const history=Array.from({length:270},(_,i)=>[90-Math.floor(i/3),['Day','Swing','Night'][i%3],Math.round(11520*(.913+.08*rand()-.008*(i%3)))])
 const mean=a=>a.reduce((s,r)=>s+r[2],0)/a.length
 const bars=a=>a.map(([k,v])=>'<div class="fx"><small>'+k+'</small><b>'+v+'%</b></div><div class="track"><div style="width:'+v+'%"></div></div>').join('')
 el('Uci').innerHTML=bars(mix)
 el('CSV').onclick=()=>saveText('atlas-synthetic-90days.csv',csv(['days_ago','shift','simulated_units'],history))
 let shift=0,i=0,paused=false,q='why',s
 const fresh=()=>({t:0,f:{3:'Obstruction',24:'Collision',85:'Front collision'},a:{1:0,8:0,23:0,44:0},c:{},lost:0,saved:0,log:['Exercise starts with 3 faults and 4 away operators.']})
 const shifts=[fresh(),fresh(),fresh()]
 const state=j=>s.f[j]?'F':!(pair(j) in s.a)?'✓':pair(j) in s.c?'C':'A'
 const count=k=>ids.filter(j=>state(j)===k).length
 function plan(){
 const avail=Object.keys(s.a).map(Number).filter(p=>!(p in s.c))
 const gain=p=>[2*p,2*p+1].filter(j=>!s.f[j]).length
 const donor=p=>ids.find(j=>j<60&&!(j in s.a)&&!Object.values(s.c).includes(j)&&Math.floor(j/5)===Math.floor(p/5))
 const p=avail.filter(p=>donor(p)!==undefined).sort((a,b)=>gain(b)-gain(a)||s.a[a]-s.a[b])[0]
 const d=donor(p)
 return {p,d,n:d===undefined?0:gain(p)}
 }
 function log(msg){s.log.unshift('+'+s.t+'m · '+msg);s.log.length=Math.min(5,s.log.length)}
 function select(j){i=j;el('Station').value=j;draw()}
 el('Station').innerHTML=ids.map(j=>'<option value="'+j+'">'+st(j)+'</option>').join('')
 el('Station').onchange=e=>select(+e.target.value)
 const tiles=ids.slice(0,12).map(j=>{
 const b=document.createElement('button');b.onclick=()=>select(ids.slice(10*j,10*j+10).find(x=>['F','A'].includes(state(x)))??10*j)
 el('Tiles').appendChild(b);return b})
  const x=k=>$('ex'+k),key='atlas.live.2'
 let db,ready=false,past=[],points=[],report='',signature='',rev=0
 const open=()=>s.tickets.filter(t=>t.end==null)
 function ticket(j){s.tickets.push({id:s.tickets.length+1,j,start:s.t,type:s.f[j],owner:'Unassigned',cause:'Unconfirmed'})}
 function fix(j){let t=open().find(t=>t.j===j);if(t)t.end=s.t;delete s.f[j];s.wear[j]=0;log(st(j)+' repaired')}
 function prepare(){if(!s.tickets){s.tickets=[];s.wear=ids.map(j=>j===7?98:((j*37+shift*13)%86));Object.keys(s.f).forEach(j=>ticket(+j))}}
 function save(){
 if(!db||!ready)return
 try{let tx=db.transaction('runs','readwrite');tx.objectStore('runs').put({shifts,past,seed,rate:el('Rate').value,limit:el('Limit').value},key)
 tx.oncomplete=()=>x('DB').textContent='Saved on this device · IndexedDB'
 tx.onabort=()=>x('DB').textContent='Save failed · session only'}catch{x('DB').textContent='Session only'}
 }
 function restore(){
 x('DB').textContent='Session only'
 if(typeof indexedDB==='undefined')return
 let req
 try{req=indexedDB.open(key,1)}catch{return}
 req.onupgradeneeded=()=>req.result.createObjectStore('runs')
 req.onsuccess=()=>{db=req.result;let read=db.transaction('runs').objectStore('runs').get(key)
 read.onsuccess=()=>{let r=read.result;if(r&&!rev){shifts.splice(0,3,...r.shifts);past=r.past;seed=r.seed;el('Rate').value=r.rate;el('Limit').value=r.limit}
 ready=true;init()}}
 }
 const speed=j=>.05+(j%7)*.016
 function wear(){ids.forEach(j=>{if(['✓','C'].includes(state(j))&&(s.wear[j]+=speed(j))>=100){s.wear[j]=100;s.f[j]='Wear threshold';ticket(j);log(st(j)+' wear limit')}})}
 function map(){
 const c=x('Map').getContext('2d'),r=+x('Angle').value*Math.PI/180
 c.clearRect(0,0,900,470)
 points=ids.map(j=>{let a=(j%10-4.5)*46,b=(Math.floor(j/10)-5.5)*46,d=a*Math.sin(r)+b*Math.cos(r),z=850/(1050-d*.35)
 return {j,d,u:450+(a*Math.cos(r)-b*Math.sin(r))*z,v:230+d*z*.55,w:17*z,h:(10+s.wear[j]*.57)*z}}).sort((a,b)=>a.d-b.d)
 function face(color,...p){c.fillStyle=color;c.beginPath();p.forEach(([a,b])=>c.lineTo(a,b));c.closePath();c.fill()}
 for(let {j,u,v,w,h} of points){
 let y=v-h,color=({F:'#ff6375',A:'#ffbe43',C:'#5d9dff','✓':'#52d7b1'})[state(j)]
 face('#1c415c',[u-w,v],[u,v-w*.45],[u+w,v],[u,v+w*.45])
 face(color,[u-w,v],[u,v+w*.45],[u,y+w*.45],[u-w,y])
 face(color,[u,v+w*.45],[u+w,v],[u+w,y],[u,y+w*.45])
 face('#10283e66',[u,v+w*.45],[u+w,v],[u+w,y],[u,y+w*.45])
 face(j===i?'white':color,[u-w,y],[u,y-w*.45],[u+w,y],[u,y+w*.45])
 if(j===i){c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(u-w-3,y-w*.45-3,w*2+6,h+w+6)}
 }}
 x('Map').onclick=e=>{let b=x('Map').getBoundingClientRect(),a=(e.clientX-b.left)*900/b.width,y=(e.clientY-b.top)*470/b.height
 let p=points.slice().reverse().find(p=>Math.abs(a-p.u)<=p.w&&y>=p.v-p.h-p.w*.45&&y<=p.v+p.w*.45);if(p)select(p.j)}
 x('Angle').oninput=map
 x('Service').onclick=()=>{s.wear[i]=0;log(st(i)+' preventive service');draw()}
 x('Ticket').onchange=()=>select(+x('Ticket').value)
 x('Open').onclick=()=>{if(open().length)select(open()[0].j)}
 const current=()=>open().find(t=>t.j===+x('Ticket').value)
 for(let k of ['Owner','Cause'])x(k).onchange=()=>{let t=current();if(t){t[k.toLowerCase()]=x(k).value;log(st(t.j)+' · '+x(k).value);draw()}}
 x('Close').onclick=()=>{let t=current();if(t){fix(t.j);select(t.j)}}
 x('Report').onclick=()=>saveText('ATLAS-shift-'+(shift+1)+'.txt',report)
 x('Archive').onclick=()=>{past.unshift(report);past.length=Math.min(12,past.length);draw()}
 x('Out').oninput=x('Role').onchange=()=>draw()
 function extra(run,forecast,advice,money){
 rev++;map()
 let list=open(),closed=s.tickets.filter(t=>t.end!=null),target=Math.round(mean(history.filter((_,j)=>j%3===shift))),present=60-Object.keys(s.a).length
 const eta=j=>Math.ceil((100-s.wear[j])/speed(j))
 let risk=ids.filter(j=>!s.f[j]&&s.wear[j]>=85).sort((a,b)=>eta(a)-eta(b))
 x('Risk').textContent=risk.length+' warnings · '+risk.slice(0,4).map(j=>st(j)+' in '+eta(j)+' running min').join(' · ')
 x('Read').textContent=st(i)+' · '+Math.floor(s.wear[i])+'% wear · '+(s.f[i]||eta(i)+' running minutes to limit')
 x('KPI').innerHTML=[[target,'Baseline goal'],[forecast-target,'Forecast gap'],[present?(run*12/present).toFixed(1):'—','Units / staffed hour'],[s.t?money(s.saved*480*30/s.t):'—','Relief value / 30 similar shifts']].map(([v,k])=>'<div><small>'+k+'</small><b style="font-size:23px">'+v+'</b></div>').join('')
 const n=Math.min(present,Math.max(0,Math.floor(+x('Out').value||0))),left=present-n
 x('What').textContent=left+' operators left. At two stations each, the ceiling is '+Math.min(left*2,120-list.length)*12+' units/hour. With full relief coverage, up to '+Math.min(left*4,120-list.length)*12+' before project constraints.'
 const sig=shift+':'+list.map(t=>t.id+'-'+t.j).join()
 if(sig!==signature){signature=sig;x('Ticket').innerHTML=list.map(t=>'<option value="'+t.j+'">#'+t.id+' · '+st(t.j)+'</option>').join('')||'<option>No open incidents</option>'}
 if(s.f[i])x('Ticket').value=i;else if(list.length&&!current())x('Ticket').value=list[0].j
 let t=current()||list[0]
 x('Status').textContent=list.length+' open · '+closed.length+' resolved · mean repair time '+(closed.length?(closed.reduce((v,t)=>v+t.end-t.start,0)/closed.length).toFixed(1)+' min':'—')
 x('Info').textContent=t?t.type+' · open '+(s.t-t.start)+' min':'All clear'
 if(t){x('Owner').value=t.owner;x('Cause').value=t.cause}
 x('Closed').textContent=closed.map(t=>'#'+t.id+' '+st(t.j)+' · '+t.type+' · '+t.owner+' · cause: '+t.cause+' · '+(t.end-t.start)+' min').join(' | ')||'None yet'
 report=['ATLAS · SIMULATED '+['DAY','SWING','NIGHT'][shift]+' SHIFT · '+s.t+'/480 min',Math.floor((120*s.t-s.lost)/5)+' units made · '+forecast+' projected vs '+target+' historical mean',present+'/60 present · '+el('Alerts').textContent,el('Loss').textContent,x('Status').textContent,...list.map(t=>'#'+t.id+' '+st(t.j)+' · '+t.type+' · '+t.owner+' · '+(s.t-t.start)+' min'),x('Risk').textContent,'Next: '+advice,'Resolutions: '+x('Closed').textContent].join('\n')
 x('Brief').textContent=report;x('Past').textContent=past.join('\n\n')||'No snapshots yet'
 const role=x('Role').selectedIndex
 for(let k of ['Away','Break','Cover','Fix','Step','Pause','Rate','Limit','Reset'])el(k).disabled=role===2||role===1&&!['Away','Break'].includes(k)||({Break:!!s.f[i],Fix:!s.f[i],Cover:!plan().n,Step:s.t>=480})[k]===true
 for(let k of ['Owner','Cause','Close','Service','Archive'])x(k).disabled=role!==0||(k==='Service'?!!s.f[i]:k!=='Archive'&&!t)
 if(/risk|wear|maintenance|fail/.test(q))el('Reply').textContent=x('Risk').textContent
 if(/call.?out|absen|out sick/.test(q))el('Reply').textContent=x('What').textContent
 if(s.t===480&&!s.complete){s.complete=true;past.unshift(report);past.length=Math.min(12,past.length);x('Past').textContent=past.join('\n\n')}
 save()
 }

 function init(){request++;x('Answer').textContent='';shift=el('Shift').selectedIndex;s=shifts[shift];prepare();const h=history.filter((_,j)=>j%3===shift)
 el('Avg').textContent=Math.round(mean(h))+' units per shift on average · '+(mean(h)/115.2).toFixed(1)+'% of capacity'
 el('Chart').innerHTML='<div style="display:flex;height:105px;align-items:end;gap:4px">'+ids.slice(0,13).map(j=>{let v=(mean(h.slice(j*7,j*7+7))/115.2).toFixed(1);return '<div style="flex:1;background:#147d73;height:'+v+'%;border-radius:4px 4px 0 0" title="Week '+(j+1)+' · '+v+'%"></div>'}).join('')+'</div><small>Weekly utilization · 0–100%</small>'
 select(0)}
 el('Shift').onchange=init
 el('Reset').onclick=()=>{shifts[shift]=fresh();init()}
 el('Pause').onclick=()=>{paused=!paused;draw()}
 el('Next').onclick=()=>select(ids.map(j=>(i+j+1)%120).find(j=>['F','A'].includes(state(j)))??i)
 el('Break').onclick=()=>{let r=rand()*76;s.f[i]=mix.slice(1).find(x=>(r-=x[1])<=0)[0];ticket(i);log(st(i)+' · '+s.f[i]);draw()}
 el('Fix').onclick=()=>{fix(i);draw()}
 el('Away').onclick=()=>{let p=pair(i)
 if(p in s.a){delete s.a[p];delete s.c[p];log(op(p)+' returned')}
 else{s.a[p]=s.t;for(let k in s.c)if(s.c[k]===p)delete s.c[k];log(op(p)+' away')}draw()}
 el('Cover').onclick=()=>{const {p,d,n}=plan();if(n){s.c[p]=d;log(op(d)+' covers '+op(p));draw()}}
 function tick(){if(s.t>=480)return;s.lost+=count('F')+count('A');s.saved+=count('C');s.t++;wear();draw()}
 el('Step').onclick=tick
 setInterval(()=>{if(page==='liveOps'&&!paused&&!document.hidden)tick()},10000)
 el('Limit').onchange=el('Rate').oninput=()=>draw()
 el('Ask').onsubmit=e=>{e.preventDefault();q=String(el('Q').value).toLowerCase();const n=q.match(/\b(\d{1,2})\b/);if(n&&/call.?out|absen|out sick/.test(q))x('Out').value=Math.min(60,+n[1]);draw();director()}
 let step=0,stop=window.matchMedia('(prefers-reduced-motion: reduce)').matches,phase=0,lastFrame=0
 const film=$('armView'),g=film.getContext('2d')
 function machine(){
 const mode=step?(step===1?'F':step===2?'A':'C'):state(i),running=['✓','C'].includes(mode)
 const accent=({F:'#ff705e',A:'#ffc264',C:'#61c4ff','✓':'#61efbf'})[mode]
 $('armLabel').textContent=(step?'DEMO · S004':st(i))+' / '+({F:'FAULT',A:'AWAITING OPERATOR',C:'RELIEF ACTIVE','✓':'RUNNING'})[mode]
 $('armMotion').textContent=stop?'Play motion':'Pause motion'
 g.save();g.scale(2,2);g.clearRect(0,0,600,325)
 const P=([a,b,h])=>[300+a*.99-b*.51,204+b*.38+a*.14-h*.93]
 function path(col,...v){g.beginPath();v.map(P).forEach(([a,b],n)=>n?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=col;g.fill()}
 function line(a,b,w,col){g.beginPath();g.moveTo(...P(a));g.lineTo(...P(b));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke()}
 function box(a,b,h,w,d,t,top,front='#274359',side='#142c40'){
 const v=[[a,b,h],[a+w,b,h],[a+w,b+d,h],[a,b+d,h]],u=v.map(([x,y,z])=>[x,y,z+t])
 path(side,v[1],v[2],u[2],u[1]);path(front,v[2],v[3],u[3],u[2]);path(top,...u)}
 for(let j=-360;j<=360;j+=30){line([j,-225,0],[j,240,0],.7,'#80d8f21e');line([-300,j,0],[300,j,0],.7,'#80d8f21e')}
 for(let x=-240;x<=240;x+=60){box(x,-153,0,4,4,108,'#94adb8','#416071');line([x,-150,0],[x,-150,108],1,'#83d4de')}
 for(let y of [20,102])line([-238,-150,y],[240,-150,y],3,'#567782')
 for(let side of [-1,1]){
 const a=side*147
 for(let b of [-112,2,116])for(let delta of [-31,25])box(a+delta,b,0,7,8,38,'#566e82')
 box(a-41,-138,36,82,276,10,'#122735','#58758a')
 for(let j=0;j<23;j++){let y=-135+j*12+(running?phase*178%12:0);box(a-37,y,46,74,8,3,'#728b9b','#304759')}
 for(let dx of [-41,37])box(a+dx,-138,46,4,276,6,'#bbcfd8')
 box(a-40,130,42,78,4,3,accent,accent)
 }
 box(-56,-70,0,112,105,10,'#476477')
 box(-39,-56,10,78,74,32,'#8aa3b2','#354e63')
 box(-34,-51,42,68,66,12,'#ffac46','#d46520')
 const t=running?phase%1:.29,lerp=v=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,v)))
 const f=t<.5?lerp((t-.08)/.34):1-lerp((t-.58)/.34)
 const a=147*(2*f-1),z=78+74*Math.sin(Math.PI*f),b=42-45*Math.sin(Math.PI*f)
 const root=[0,-17,63],wrist=[a,b,z+21],d=Math.hypot(a,b+17),l=Math.hypot(d,z-42),k=Math.sqrt(116**2-l*l/4)
 const reach=d/2-(z-42)*k/l,elbow=[a*reach/d,-17+(b+17)*reach/d,63+(z-42)/2+d*k/l]
 function joint(p,r){for(let [radius,col] of [[r,'#102635'],[r-3,'#ffa532'],[r-7,'#394d5b'],[r-10,'#cad8df']]){g.beginPath();g.arc(...P(p),radius,0,7);g.fillStyle=col;g.fill()}}
 function link(p,q,w){line(p,q,w+5,'#152834');line(p,q,w,'#c05c21');line(p,q,w*.77,'#ff9e26');line(p,q,w*.32,'#ffbd51')}
 if(t<.08||t>=.92)box(-164,26,49,34,32,18,'#dcebf0','#7b98a9')
 if(t>.42&&t<.92)box(130,26+(t-.42)*178,49,34,32,18,'#dcebf0','#7b98a9')
 link(root,elbow,31);link(elbow,wrist,22);joint(root,24);joint(elbow,20);joint(wrist,14)
 line(wrist,[a,b,z],10,'#abbfcc');box(a-23,b-8,z-4,46,16,8,'#9bb3c4')
 if(t>=.08&&t<=.42)box(a-17,b-16,z-29,34,32,18,'#dcebf0','#7b98a9')
 for(let dx of (t>=.08&&t<=.42?[-21,17]:[-27,23]))box(a+dx,b-6,z-23,4,12,20,'#ccd8da','#648099')
 box(-46,-61,10,5,5,86,'#778799');box(-49,-64,96,11,11,15,accent,accent)
 if(g.createLinearGradient&&typeof document.visibilityState==='string'){
 const [rx,ry]=P(root),[ex,ey]=P(elbow),[wx,wy]=P(wrist)
 g.beginPath();g.moveTo(rx-12,ry);g.bezierCurveTo(rx-52,ry-60,ex-35,ey-42,ex,ey-22);g.quadraticCurveTo((ex+wx)/2,Math.min(ey,wy)-36,wx,wy-12)
 for(let [w,col] of [[5,'#081c28'],[1,'#8296a8']]){g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 for(let [u,v,r] of [[rx,ry,19],[ex,ey,15],[wx,wy,9]]){
 for(let k=0;k<6;k++){g.fillStyle='#1c3345';g.beginPath();g.arc(u+r*Math.cos(k*Math.PI/3),v+r*Math.sin(k*Math.PI/3),1.4,0,7);g.fill()}}
 g.font='bold 10px monospace';g.fillStyle=accent;g.fillText(running?'AUTO  /  TRANSFER':'HOLD  /  CHECK CELL',20,303);g.fillStyle='#b5deea';g.fillText('AXIS 01   '+Math.round(Math.atan2(a,b+17)*180/Math.PI)+'°',460,303)
 }
 g.restore()
 }
 function frame(t){if(page==='liveOps'&&!document.hidden&&!stop&&t-lastFrame>40){phase+=Math.min(80,t-lastFrame)/5000;lastFrame=t;machine()}requestAnimationFrame(frame)}
 if(typeof document.visibilityState==='string')requestAnimationFrame(frame)
 $('armMotion').onclick=()=>{stop=!stop;machine()}
 const scenes=[
 ['Run the shift.','Inspect a robotic cell, cover a missing operator and measure the recovery. The guided demo uses a separate example.','Start guided demo →'],
 ['One cell, two blockers.','S004 has a fault. Its operator is away, so S003 is idle too. Both stations normally produce 12 units per hour each.','Repair S004 →'],
 ['Repaired, still idle.','The repair cleared the fault. Neither station can run without coverage. Assign a qualified operator from the same project.','Assign relief →'],
 ['24 units/hour restored.','Both stations can run. With 30 minutes remaining, that recovers 12 units and one station-hour of capacity. This example assumes immediate repairs and full relief productivity.','Return to live lab →']]
 function tour(n){if(n===3&&trialStart){reviewed=true;scenes[3][2]='Continue to threshold test →'}if(n===0&&trialStart&&reviewed){$('proofLab').scrollIntoView();scenes[3][2]='Return to live lab →'}step=n;$('storyTag').textContent=n?'GUIDED EXAMPLE / 0'+n+' OF 03':'ROBOTICS OPERATIONS / SIMULATION'
 ;['storyTitle','storyCopy','storyNext'].forEach((k,j)=>$(k).textContent=scenes[n][j]);$('storyExit').textContent=n?'Exit demo':'Industry cases';machine()}
 $('storyNext').onclick=()=>tour((step+1)%4)
 $('storyExit').onclick=()=>step?tour(0):$('field').scrollIntoView({behavior:'smooth'})
 $('caseWear').onclick=()=>{$('wearResult').textContent='Example over two hours · 10 minutes of planned service versus a 45-minute repair saves 35 station-minutes, or 7 units at 12/hour. The break-even service time is 45 minutes. This exercise is separate from instant live repairs.'}
 $('flowBoost').oninput=()=>{let n=+$('flowBoost').value;$('flowResult').textContent='+'+n+'% receiving → '+Math.min(100+n,115)+' units/hour overall. '+(n>15?'Packing limits flow.':n===15?'Both stages are balanced.':'Receiving limits flow.')}
 $('flowBoost').oninput()
 function options(){
 const p=plan(),remaining=480-s.t,actions=[]
 if(p.n)actions.push({n:p.n,label:'Cover '+op(p.p)+' with '+op(p.d),act:()=>el('Cover').onclick()})
 for(let j of ids.filter(j=>s.f[j])){
 let gain=pair(j) in s.a&&!(pair(j) in s.c)?0:1
 actions.push({n:gain,label:'Repair '+st(j),act:()=>{fix(j);select(j)}})}
 return actions.sort((a,b)=>b.n-a.n).map(o=>({...o,text:o.label+' · +'+12*o.n+' units/hour · '+Math.floor(remaining*o.n/5)+' potential units by shift end'+(!o.n?' (coverage also needed)':'')}))
 }
 function recommend(){
 const [best,alt]=options()
 $('strategyText').textContent=s.t===480?'Shift complete. Download your handoff below.':best?best.text:'No repair or relief action available. Review overdue check-ins and wear alerts.'
 $('strategyOther').textContent=(alt?'Alternative · '+alt.text+'. ':'')+'Ranked by immediate output. Assumes constant conditions and no intervention delay.'
 $('strategyApply').disabled=!best||s.t===480||x('Role').selectedIndex!==0
 machine()
 }
 $('strategyApply').onclick=()=>options()[0]?.act()
 let trialStart=0,reviewed=false
 const modelAT=[[642.97305,3.250746],[1593.964208,.256238],[1414.732739,.201326],[552.815191,-1.966351],[47.718495,6.935897],[520.94327,-2.414033],[8.465354,46.055069],[394.117734,1.05669],[38.707734,-9.253939],[23.223354,-15.736027]]
 const samplesAT=[[642.47,1584.2,1403.28,553.53,47.31,521.64,8.4159,394,38.88,23.3556],[642.66,1588.09,1407.57,553.76,47.7,520.73,8.4193,394,38.78,23.3422],[642.71,1593.42,1427.68,552.22,48.01,520.06,8.5044,394,38.63,23.1563],[643.12,1594.45,1426.04,551.06,47.99,519.52,8.5162,395,38.42,23.0603]]
 function judgeAT(){
 const h=+$('cutoffAT').value,[fp,tp]=[[715,595],[380,573],[168,532],[43,452],[3,320]][(h+5)/5],score=samplesAT[$('cycleAT').selectedIndex].reduce((a,n,k)=>a+(n-modelAT[k][0])*modelAT[k][1],0)
 $('statsAT').textContent='Threshold '+h+' · '+tp+' of 600 late-life readings flagged · '+(600-tp)+' missed · '+fp+' false alarms across 3,893 earlier readings. Precision '+(100*tp/(tp+fp)).toFixed(1)+'%.'
 $('barAT').style.width=tp/6+'%'
 $('scoreAT').textContent='Score '+score.toFixed(1)+' · '+(score>h?'Warning':'No warning')+' · actual remaining cycles: '+(200-Number($('cycleAT').value))
 if(trialStart&&reviewed&&h===5){$('trialMsg').textContent='Both tasks complete in '+Math.round((Date.now()-trialStart)/1000)+' seconds. Was it clear why the repair alone failed?';trialStart=0;$('trialAT').textContent='Repeat review'}
 }
 $('cycleAT').onchange=$('cutoffAT').oninput=judgeAT;judgeAT()
 $('trialAT').onclick=()=>{trialStart=Date.now();reviewed=false;$('cutoffAT').value=0;judgeAT();$('trialMsg').textContent='Move the threshold until 532 late-life readings are flagged.';tour(1);$('stage').scrollIntoView()}
 $('jumpAT').onclick=()=>$('proofLab').scrollIntoView()
 let request=0
 async function director(){
 const id=++request,out=x('Answer')
 out.textContent=''
 if(!x('AI').checked)return
 if(location.protocol!=='https:'){out.textContent='Hosted AI needs the HTTPS deployment. Using local analysis.';return}
 const snapshot={faults:count('F'),uncovered:count('A'),away:Object.keys(s.a).length,minute:s.t,shift,warning:s.wear.filter((w,j)=>!s.f[j]&&w>=85).length}
 const answers={flow:analyzeFlow(),recovery:$('strategyText').textContent+' '+$('strategyOther').textContent,maintenance:x('Risk').textContent,cost:el('Loss').textContent,staffing:el('Advice').textContent+' '+el('Alerts').textContent,handoff:report,scenario:x('What').textContent,output:el('Metrics').innerText+' · '+el('Advice').textContent}
 out.textContent='Analyzing snapshot…'
 try{const res=await fetch('/.netlify/functions/copilot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({floor:snapshot,question:q}),signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error()
 const {text}=await res.json()
 if(!Object.hasOwn(answers,text))throw Error()
 if(request===id)out.textContent='AI · '+['Day','Swing','Night'][snapshot.shift]+' +'+snapshot.minute+'m · '+answers[text]
 }catch{if(request===id)out.textContent='Hosted AI unavailable. Using local analysis.'}
 }

 function draw(){
 const f=count('F'),a=count('A'),run=120-f-a,p=pair(i),away=p in s.a,rate=Math.max(0,Math.min(10000,+el('Rate').value||0))
 const money=m=>'$'+(rate*m/60).toFixed(2),forecast=Math.floor((57600-s.lost-(480-s.t)*(f+a))/5)
 const rec=plan(),advice=rec.n?'Assign '+op(rec.d)+' to cover '+op(rec.p)+' in project '+(1+Math.floor(rec.p/5))+' for +'+rec.n*12+' units/hour.':f?'Repair '+st(+Object.keys(s.f)[0])+' first. Check coverage after repair.':a?'No eligible relief in the affected project. Return an operator.':'All stations running.'
 el('Advice').textContent=advice
 el('Step').disabled=s.t>=480
 el('Cover').disabled=!rec.n
 el('Pause').textContent=paused?'Resume':'Pause'
 el('Clock').textContent=(s.t===480?'Shift complete':paused?'Paused':'1 simulated minute every 10 seconds')+' · '+s.t+'/480 min · 60 of 180 operators scheduled · '+Object.keys(s.a).length+' away · '+count('C')+' stations covered'
 el('Metrics').innerHTML=[[run+'/120','Running'],[run*12,'Units / hour'],[Math.floor((s.t*120-s.lost)/5),'Units made'],[forecast,'Projected shift units']].map(([v,k])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 tiles.forEach((b,j)=>{let row=ids.slice(j*10,j*10+10);b.setAttribute('aria-pressed',Math.floor(i/10)===j);b.innerHTML='P'+num(j)+' · '+row.filter(z=>['✓','C'].includes(state(z))).length+'/10<span class="rack">'+row.map(z=>'<i class="'+state(z)+'" title="'+st(z)+'" style="'+(i===z?'outline:2px solid black':'')+'">'+state(z)+'</i>').join('')+'</span>'})
 el('Name').textContent='Project '+num(Math.floor(i/10))
 el('State').textContent=st(i)+' · '+(s.f[i]||({A:'Waiting for operator',C:'Covered by '+op(s.c[p]),'✓':'Running'})[state(i)])+' · '+op(p)+(away?' away '+(s.t-s.a[p])+' min':' present')
 el('Away').textContent=away?'Return operator':'Mark operator away'
 el('Fix').disabled=!s.f[i];el('Break').disabled=!!s.f[i]
 const flags=Object.keys(s.a).filter(k=>s.t-s.a[k]>=+el('Limit').value).map(k=>op(+k)+' ('+(s.t-s.a[k])+'m)')
 el('Alerts').textContent=flags.length?'Check in with '+flags.join(', '):'No overdue check-ins.'
 el('Log').textContent=s.log.join(' · ')
 let loss=money(s.lost)+' lost over '+s.lost+' idle station-minutes. '+money(s.saved)+' avoided through relief.'
 el('Loss').textContent=loss
 el('Reply').textContent=/cost|money|sav|dollar/.test(q)?loss:/staff|cover|away|assign/.test(q)?advice+' '+el('Alerts').textContent:/forecast|project|end/.test(q)?forecast+' units if current conditions hold through minute 480.':/why|output|down|fault|production|issue/.test(q)?f+' faults and '+a+' other stations awaiting coverage reduce capacity by '+(f+a)*12+' units/hour. '+advice:'Ask about output, staffing, cost or the shift forecast.'
 extra(run,forecast,advice,money);recommend()
 if(/packing|dispatch|receiving|bottleneck|decision lab/.test(q)){el('Reply').textContent=analyzeFlow();return}
 if(/recover|priority|best|first|compare|optimi/.test(q))el("Reply").textContent=$("strategyText").textContent+" "+$("strategyOther").textContent
 }
 init();rev=0;restore()
}

if(browser){suite();liveFloor();go("liveOps")}

