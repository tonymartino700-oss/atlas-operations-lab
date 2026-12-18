function setupDecision(){
 const get=id=>document.getElementById('dc'+id)
 const cash=n=>(n<0?'−':'')+'$'+Math.abs(n).toFixed(2)
 function update(){
 const up=Number(get('Up').value)||8,down=Number(get('Down').value)||6,delay=+get('Delay').value||0,cap=+get('Cap').value||108
 const {base,plans,best,gap}=compareFlow({up,down,delay,cap})
 const bottleneck=[['receiving',up*12],['packing',down*12],['dispatch',cap]].filter(r=>r[1]===base).map(r=>r[0]).join(' and ')
 get('Label').textContent=delay+' min'
 get('Rates').innerHTML=[['01','Receiving',up*12],['02','Packing',down*12],['03','Dispatch',cap]].map(([k,n,v])=>'<div class="'+(v===base?'pin':'')+'"><small>'+k+' / '+n+'</small><strong>'+v+' <small>units/h</small></strong><div class="meter"><i style="width:'+v/1.32+'%"></i></div><small>'+(v===base?'Limiting flow':(v-base)+' units/h spare')+'</small></div>').join('')
 get('Pick').textContent=best.name+' · '+cash(best.net)+' net'
 get('Why').textContent='At '+base+' units/hour, '+bottleneck+' limits shipments. '+(best.name==='Wait'?'Neither intervention earns back its cost in the next hour.':best.name+' adds '+best.units.toFixed(1)+' units and beats the next option by '+cash(gap)+'.')
 get('Rows').innerHTML=plans.map(o=>'<div class="fx"><span>'+o.name+'</span><span>+'+o.units.toFixed(1)+' units · '+cash(o.net)+'</span></div>').join('')
 const alt=compareFlow({up,down,delay:Math.min(60,delay+15),cap})
 get('Test').textContent='With relief delayed to '+Math.min(60,delay+15)+' minutes, the best choice is '+alt.best.name.toLowerCase()+' ('+cash(alt.best.net)+').'
 return get('Why').textContent+' '+plans.map(o=>o.name+' '+cash(o.net)).join(', ')+'. '+get('Test').textContent
 }
 for(const k of ['Up','Down','Delay','Cap'])get(k).oninput=update
 get('Reset').onclick=()=>{for(const [k,n] of Object.entries({Up:8,Down:6,Delay:0,Cap:108}))get(k).value=n;update()}
 update()
 return update
}
