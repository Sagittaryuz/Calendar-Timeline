const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const render=compile(raw);
const now=new Date(2026,11,17,12),astronomy={latitude:-16.68,longitude:-49.25};
(async()=>{
 const {d,host,options}=await fixture();
 const fixtureOptions=options(now,[],{displaySize:{width:364,height:170,family:'systemMedium'}});
 let drawings=0;class CountDraw extends d.DrawContext{constructor(){super();drawings++;}}
 const full=await render(host,fixtureOptions);
 const prepared=await render({...host,DrawContext:CountDraw},{...fixtureOptions,prepareOnly:true});
 assert.equal(drawings,0,'Data preparation creates no drawing contexts');
 assert.equal(prepared.image,null,'Data preparation does not render a widget');
 for(const key of ['focusDate','windowStart','windowEnd','sourceStatus','hourLegend','panel'])
  assert.deepEqual(prepared[key],full[key],key+' remains consistent without drawing');
 // Block both requests at a gate: both must begin before either can finish.
 let release;const gate=new Promise(resolve=>release=resolve),calls=[];
 const native={...host,
  CalendarEvent:{between:async()=>{calls.push('agenda');await gate;return [];},today:async()=>[]},
  Reminder:{incompleteDueBetween:async()=>[],incompleteDueToday:async()=>[],scheduled:async()=>[]},
  Location:{setAccuracyToThreeKilometers(){},current:async()=>{calls.push('location');await gate;return astronomy;}}};
 const loading=render(native,{...fixtureOptions,loadResult:undefined,astronomy:undefined,prepareOnly:true});
 try{
  await new Promise(resolve=>setImmediate(resolve));
  assert(calls.includes('agenda')&&calls.includes('location'),'Agenda and location start before either finishes');
 }finally{release();}
 await loading;
 console.log(JSON.stringify({passed:true,prepareOnlyDrawContexts:drawings,parallelSources:calls,
  scope:'current 4x2 layout; no comparison across incompatible layouts',nativeDevicePerformance:'not measured'}));
})().catch(e=>{console.error(e);process.exitCode=1});
