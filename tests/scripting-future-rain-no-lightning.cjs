const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const {isRainDropStack,stackHeight}=require('./scripting-rain-drops.cjs');
const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const prior=compile(cp.execFileSync('git',['show','966ec21:'+engine],{encoding:'utf8'}));
// Historical release before cloud-only lightning.
const render=compile(cp.execFileSync('git',['show','1463dbf:'+engine],{encoding:'utf8'}));
const rain=o=>o.type==='fillRect'&&o.state?.fill?.hex?.toUpperCase()==='17BAEC';
const lightning=o=>o.type==='fillPath'&&['17BAEC','FFD60A'].includes(o.state?.fill?.hex?.toUpperCase())&&!isRainDropStack(o);
const bars=image=>flatten(image).filter(o=>rain(o)||isRainDropStack(o)).map(o=>rain(o)
 ? {x:o.rect.x+o.rect.width/2,y:o.rect.y,height:o.rect.height}
 : {x:o.path[0][1],y:o.path[0][2],height:stackHeight(o)});
const stable=b=>[b.x,b.y,b.height].map(x=>Math.round(x*1e6));
const find=(image,p)=>flatten(image).filter(p);
const stamp=(day,hour)=>new Date(2026,10,day,hour);
(async()=>{
 const {host,options}=await fixture(),now=stamp(24,12),dayStart=stamp(25,0);
 const hours=Array.from({length:28},(_,i)=>({timestamp:+now+i*3600000,
  temperature:23,rainRate:5,rainMM:5,rainChance:100,cloudiness:95,symbol:'d6'}));
 const event={kind:'event',identifier:'pending',title:'Test',start:stamp(24,20),end:stamp(25,4),color:'#FF9500'};
 const weather={hourlyWeather:{hours,daily:{}}};
 const input=options(now,[event],weather);
 const old=await prior(host,input),next=await render(host,input);
 assert(find(old.image,o=>o.type==='diagonal').length>0,'Fixture reproduces the old diagonal weekday and date');
 assert.equal(find(next.image,o=>o.type==='diagonal').length,0);
 assert(find(old.image,lightning).length>0,'Fixture reproduces the old lightning');
 assert.equal(find(next.image,lightning).length,0);
 assert.deepEqual(bars(next.image).sort((a,b)=>a.x-b.x).map(stable),bars(old.image).sort((a,b)=>a.x-b.x).map(stable),'Weather geometry and amounts preserved');
 assert.equal(find(next.image,o=>o.image?.blurRadius).length,0);
 const boundary=next.temporal.midnightX;
 assert(bars(next.image).some(b=>b.x>=boundary-1e-6),'Future rain is still painted');
 assert(bars(next.image).some(b=>b.x<boundary-1),'Today rain is still painted');
 const clear=await render(host,options(now,[],weather));
 assert.equal(find(clear.image,o=>o.image?.blurRadius&&bars(o.image).length>0).length,0);
 const selected=await render(host,options(now,[event],{...weather,focusDate:+dayStart}));
 assert.equal(find(selected.image,o=>o.image?.blurRadius&&bars(o.image).length>0).length,0);
 console.log('PASS: no lightning or diagonal dates; identical rain geometry, rain stays sharp on both sides of midnight.');
})().catch(e=>{console.error(e);process.exit(1)});
