// Every stage is required. No intermediate inventory or catch-up.
function compareFlow({up,down,delay,cap,minutes=60,value=4}) {
 const rate=(a,b)=>Math.min(a*12,b*12,cap)
 const base=rate(up,down)
 const moves=[['Wait',0,0,base],['Cover receiving',10,delay,rate(up+2,down)],['Repair packing',8,10,rate(up,down+1)]]
 const plans=moves.map(([name,cost,lag,speed])=>{
 const units=(speed-base)*Math.max(0,minutes-lag)/60
 return {name,cost,lag,speed,units,net:units*value-cost}
 })
 const ranked=[...plans].sort((a,b)=>b.net-a.net||a.cost-b.cost)
 return {base,plans,best:ranked[0],gap:ranked[0].net-ranked[1].net}
}
