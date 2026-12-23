const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const render=compile(raw);
(async()=>{
 const {host,options}=await fixture();
 const at=new Date(2026,11,17,12),origin=new Date(2026,11,12,0);
 const dates=Array.from({length:12*24},(_,i)=>new Date(+origin+i*3600000));
 const hourly={time:dates.map(d=>d.toISOString()),temperature_2m:dates.map(d=>24+5*Math.sin(Math.PI*(d.getHours()-6)/12)),
  uv_index:dates.map(d=>Math.max(0,10*Math.sin(Math.PI*(d.getHours()-6)/12))),
  precipitation_probability:dates.map(()=>0),precipitation:dates.map(()=>0),cloud_cover:dates.map(()=>10),weather_code:dates.map(()=>0),is_day:dates.map(()=>1),shortwave_radiation:dates.map(()=>500)};
 let requests=0;
 host.Request=class{constructor(url){this.url=url;}async loadJSON(){if(this.url.includes('api.open-meteo.com/v1/forecast')){requests++;return {hourly,daily:{}};} throw Error('provider unavailable');}};
 const settings=options(at,[],{displaySize:{family:'systemMedium',width:364,height:170}});
 delete settings.hourlyWeather;
 const result=await render(host,settings);
 assert.equal(requests,1,'The real forecast provider was requested');
 assert(result.weatherSnapshot.hours.some(h=>h.uvIndex>0),'UV survives source parsing, fusion and cache normalization');
 const graphs=flatten(result.image).filter(op=>op.type==='mediumWeather');
 assert.equal(graphs.length,2);assert(graphs.every(graph=>graph.uvBars.length>0),'UV reaches both graph render operations');
 console.log('PASS: forecast provider to fusion, normalization and both UV panels.');
})().catch(error=>{console.error(error);process.exitCode=1;});
