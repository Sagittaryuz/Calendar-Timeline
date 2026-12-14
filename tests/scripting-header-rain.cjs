const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(day,h)=>new Date(2026,11,day,h);
const sample=(day,h,rainMM,extra={})=>({timestamp:+at(day,h+1),rainStartTimestamp:+at(day,h),
  rainMM,rainChance:0,temperature:23,...extra});
const daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+(13+i),{minimum:19,maximum:31,symbol:'d400'}]));
const hours=[
  sample(13,0,.2),sample(13,4,.3),sample(13,5,1),sample(13,10,3),sample(13,15,10),sample(13,20,100),
  sample(14,4,.3),sample(14,23,10,{rainStartTimestamp:undefined}),
  sample(15,0,.3),sample(16,22,10),sample(17,10,0,{rainChance:100}),sample(18,5,null,{rainChance:100})
];
const drops=h=>h.weather.ops.filter(o=>o.type==='fillPath'&&o.state.fill.hex==='17BAEC');
const x=o=>o.path[0][1],height=o=>o.path[2].at(-1)-o.path[0][2];
(async()=>{
  const {host,options}=await fixture(),render=compile(raw);
  for(const width of [329,364,402]){
    const run=async hours=>(await render(host,options(at(13,16),[],{widgetFamily:'medium',
      displaySize:{width,height:Math.round(width*.467),family:'systemMedium'},hourlyWeather:{daily,hours}})))
      .image.ops.filter(o=>o.type==='header');
    const headers=await run(hours),dry=await run([]);
    const [all,pair,early,late]=headers.map(drops);
    assert.deepEqual(headers.map(h=>drops(h).length),[5,2,1,1,0,0,0]);
    for(let i=1;i<5;i++)assert(Math.abs(x(all[i])-x(all[i-1])-(x(all[1])-x(all[0])))<1e-6);
    assert.deepEqual(pair.map(x),[x(all[0]),x(all[4])]);
    assert.equal(x(early[0]),x(all[0]));assert.equal(x(late[0]),x(all[4]));
    assert.equal(height(all[0]),height(early[0]));
    assert(height(all[0])<height(all[1])&&height(all[1])<height(all[2])&&height(all[2])<height(all[3]));
    assert.equal(height(all[3]),height(all[4]));
    assert.deepEqual(headers[0].shared.icons,dry[0].shared.icons);
    for(let i=0;i<7;i++){
      assert.deepEqual(headers[i].weather.ops.filter(o=>o.type==='text'),dry[i].weather.ops.filter(o=>o.type==='text'));
      if(i>=4)assert.deepEqual(headers[i].weather.ops,dry[i].weather.ops);
    }
    // 02:00 UTC on Monday is 23:00 Sunday in São Paulo.
    const boundary=await run([{timestamp:Date.UTC(2026,11,14,3),temperature:22,rainMM:1}]);
    assert.deepEqual(boundary.map(h=>drops(h).length),[1,0,0,0,0,0,0]);
    assert.equal(x(drops(boundary[0])[0]),x(all[4]));
    const rate=await run([sample(13,5,0,{rainRate:12}),sample(13,9,.2),sample(13,19,.3)]);
    assert.deepEqual(drops(rate[0]).map(x),[x(all[1]),x(all[3])]);
    assert.equal(height(drops(rate[0])[0]),height(all[4]));
  }
  console.log('PASS: fixed local header rain slots, midnight, peaks, cap, rate, probability only, no data and unchanged icon bounds at 329/364/402 pt');
})().catch(e=>{console.error(e);process.exitCode=1});
