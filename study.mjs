import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const flow=vm.runInNewContext(fs.readFileSync('public/flow.js','utf8')+';compareFlow')
let rows=['receiving,packing,delay,limit,baseline_net,planner_net,choice'],gain=0,wins=0,total=0
for(const up of [6,7,8,9])for(const down of [6,7,8,9])for(const delay of [0,15,30,45])for(const cap of [84,96,108,120]){
 const {best,plans}=flow({up,down,delay,cap})
 // Separate minute-by-minute replay checks the closed-form planner.
 for(let j=0;j<3;j++){
 let added=0
 for(let m=0;m<60;m++)added+=Math.min(cap,(up+2*(j===1&&m>=delay))*12,(down+(j===2&&m>=10))*12)-Math.min(cap,up*12,down*12)
 assert.equal(plans[j].net,added/60*4-[0,10,8][j])
 }
 const delta=best.net-plans[1].net
 assert.ok(delta>=0)
 gain+=delta;wins+=Number(delta>0);total++
 rows.push([up,down,delay,cap,plans[1].net,best.net,best.name].join(','))
}
console.log({total,wins,gain,average:gain/total})
fs.writeFileSync('public/benchmark.csv',rows.join('\n')+'\n')
