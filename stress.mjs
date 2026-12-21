import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const plan=vm.runInNewContext(fs.readFileSync('public/flow.js','utf8')+';compareFlow')
const results=[], stats=Array.from({length:4},()=>({wins:0,ties:0,losses:0,sum:0}))
const rows=['receiving,packing,expected_delay,expected_dispatch,actual_delay,actual_dispatch,repair_minutes,choice,chosen_net,wait_net,cover_net,repair_net,rule_net']
for(const up of [6,7,8,9]) for(const down of [6,7,8,9]) for(const delay of [0,15,30,45]) for(const cap of [84,96,108,120]){
 const {plans,best}=plan({up,down,delay,cap})
 const pick=plans.indexOf(best)
 const rule=up<down?1:down<up?2:0
 for(const actual of [delay,delay+15]) for(const limit of [cap-24,cap,cap+24]) for(const repair of [10,55]){
 const net=[0,-10,-8]
 for(let minute=0;minute<60;minute++){
 const rate=(a,b)=>Math.min(a*12,b*12,limit)
 const base=rate(up,down)
 net[1]+=rate(up+2*(minute>=actual),down)-base
 net[2]+=rate(up,down+(minute>=repair))-base
 }
 net[1]=(net[1]+10)/15-10;net[2]=(net[2]+8)/15-8
 if(limit===cap&&actual===delay&&repair===10)plans.forEach((p,i)=>assert.equal(p.net,net[i]))
 ;[...net,net[rule]].forEach((v,i)=>{let d=net[pick]-v;stats[i][d>0?'wins':d<0?'losses':'ties']++;stats[i].sum+=d})
 rows.push([up,down,delay,cap,actual,limit,repair,best.name,net[pick],...net,net[rule]].join(','))
 results.push(net[pick])
 }}
assert.equal(results.length,3072)
for(const s of stats){assert.equal(s.wins+s.ties+s.losses,3072);assert.ok(s.losses&&s.wins);s.mean=s.sum/3072}
console.log(stats,results.filter(v=>v<0).length)
fs.writeFileSync('stress.csv',rows.join('\n')+'\n')
