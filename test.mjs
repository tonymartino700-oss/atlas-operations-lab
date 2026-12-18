import {test} from 'node:test'
import assert from 'node:assert/strict'
import {respond,payload,reserve} from './gateway.mjs'
const data={state:{lab:0,zone:0,failed:12,target:5900,eta:2,moves:6,repairs:2,approved:false,actualHours:null},question:'What if repairs take 3 hours?'}
const env={NETLIFY_AI_GATEWAY_KEY:'mock',NETLIFY_AI_GATEWAY_URL:'https://example.netlify.services',OPENAI_BASE_URL:'https://example.netlify.services/v1'}
const store=()=>({v:0,async getWithMetadata(){return this.v?{etag:String(this.v),data:this.data}:null},async set(k,s,o){const modified=this.v?o.onlyIfMatch===String(this.v):!!o.onlyIfNew;if(modified){this.v++;this.data=JSON.parse(s)}return {modified}}})
function call(d,db,send,host='https://atlasopslab.com',config=env){
 return respond(new Request('https://atlasopslab.com/.netlify/functions/copilot',{method:'POST',headers:{Origin:host,'Content-Type':'application/json'},body:JSON.stringify(d)}),{},config,()=>db,send)
}
test('calculation and follow-up',async()=>{
 const db=store();let sent
 const result=await call({...data,prior:[{role:'user',content:'explain'},{role:'assistant',content:'ok'}]},db,async(url,opt)=>{sent=JSON.parse(opt.body);return Response.json({choices:[{message:{content:'5890'}}]})})
 assert.equal(result.status,200);assert.equal(sent.messages.length,4);assert.deepEqual(JSON.parse(sent.messages.at(-1).content).facts.outputs,[5910,5900,5890,5880]);assert.match((await result.json()).text,/5,890 demonstrations, 10 below/)
})
test('reject invalid state, role and origin',async()=>{
 const db=store()
 assert.equal((await call({...data,state:{...data.state,moves:8}},db)).status,400)
 assert.equal((await call({...data,prior:[{role:'system',content:'bad'},{}]},db)).status,400)
 assert.equal((await call(data,db,null,'https://example.com')).status,403)
 assert.equal(db.v,0)
})
test('concurrent, daily and rolling limits',async()=>{
 const db=store(),day=86400000
 assert.equal((await Promise.all(Array.from({length:10},()=>reserve(db,0)))).filter(Boolean).length,1)
 for(let i=1;i<180;i++)assert.equal(await reserve(db,Math.floor(i/25)*day+(i%25)*61000),true)
 assert.equal(await reserve(db,9*day),false)
 assert.equal(await reserve(db,33*day),true)
})
test('fail closed on missing gateway or store',async()=>{
 let calls=0
 for(const r of [await call(data,store(),()=>calls++,undefined,{}),await call(data,null,()=>calls++)])assert.equal(r.status,503)
 assert.equal(calls,0)
})
test('wrong model arithmetic cannot replace simulator figures',async()=>{
 const fake=async()=>Response.json({choices:[{message:{content:JSON.stringify({hours:2,topic:'forecast',advice:'62 demos'})}}]})
 for(const question of ['If repairs take three hours?','How can we close that gap?']){
 const res=await call({...data,question,prior:[{role:'user',content:data.question},{role:'assistant',content:'At 3 hours of repair time'}]},store(),fake)
 const {text}=await res.json()
 assert.match(text,/5,890 demonstrations, 10 below/);assert.match(text,/4 repairs \(\$320 total, \$160 more/);assert.doesNotMatch(text,/62 demos/)
 }
})
test('capacity, fees and output across all valid Command plans',async()=>{
 let checks=0
 for(let failed=1;failed<=30;failed++)for(let moves=0;moves<=Math.min(6,failed);moves++)for(let repairs=0;repairs<=Math.min(6,failed-moves);repairs++)for(let h=1;h<=4;h++){
 const d={...data,question:'Recover at '+h+' hours',state:{...data.state,failed,moves,repairs}}
 const fake=async()=>Response.json({choices:[{message:{content:'{"topic":"recovery","hours":1,"advice":"increase transfers"}'}}]})
 const {text}=await (await call(d,store(),fake)).json()
 const expected=3000+20*(150-failed+moves)+5*repairs*(4-h)
 assert.ok(text.includes('delivers '+expected.toLocaleString('en-US')+' demonstrations'))
 assert.ok(!text.includes('increase transfers'))
 if(moves===6)assert.ok(text.includes('All six'))
 const match=text.match(/plan: (\d+) transfers and (\d+) repairs/)
 const minimum=Array.from({length:7},(_,r)=>r).find(r=>r<=failed&&20*(failed-Math.min(6,failed-r))-5*r*(4-h)<=100)
 if(minimum===undefined)assert.ok(text.includes('No feasible'))
 else {assert.equal(+match[2],minimum);assert.ok(+match[1]+minimum<=failed);assert.ok(+match[1]<=6)}
 checks++
 }
 console.log(checks,'Command combinations checked')
})
test('live shift routing accepts only supported analysis names',async()=>{
 const d={floor:{faults:3,uncovered:7,away:4,minute:2,shift:0,warning:2},question:'Which stations need service?'}
 const model=topic=>async()=>Response.json({choices:[{message:{content:JSON.stringify({topic})}}]})
 const ok=await call(d,store(),model('maintenance'))
 assert.deepEqual(await ok.json(),{text:'maintenance'})
 assert.equal((await call(d,store(),model('fabricated numbers'))).status,503)
 assert.equal((await call({...d,floor:{...d.floor,minute:999}},store(),model('output'))).status,400)
})
