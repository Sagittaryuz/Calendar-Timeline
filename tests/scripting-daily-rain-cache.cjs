const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{transformSync}=require('esbuild');
const src=fs.readFileSync(require('node:path').join(__dirname,'../scripting/scripts/Calendar Timeline Scripting/model.ts'),'utf8');
const mod={exports:{}}, at=Date.now()-60000, savedAt=at, calls=[];
const old={savedAt,uvSchema:1,weather:{hours:[{timestamp:at}]},location:{latitude:-17.88,longitude:-51.72}};
const values=new Map([['weather-model',old]]);
let successful=true;
const deps={
 './host':{createHost:()=>({renderWarnings:()=>null})},
 './selection':{resolveFocus:(_,now)=>now,localDay:()=>'2026-12-14'},
 './diagnostics':{markPhase:()=>{}},
 './original-engine':{renderOriginal:async(host,o)=>{
   calls.push(o); const source=o.hourlyWeather??old.weather;
   const weather=o.refreshDailyRain?{...source,dailyRainAttemptAt:Date.now(),dailyRainChances:successful?{'2026-12-14':0}:{}}:source;
   return {weatherSnapshot:weather,locationSnapshot:o.astronomy??old.location};
 }}
};
vm.runInNewContext(transformSync(src,{loader:'ts',format:'cjs'}).code,{module:mod,exports:mod.exports,require:k=>deps[k],Storage:{get:k=>values.get(k),set:(k,v)=>values.set(k,v)}});
(async()=>{
 await mod.exports.loadModel({background:true});
 assert.equal(calls.at(-1).refreshDailyRain,true);
 assert.equal(calls.at(-1).hourlyWeather,old.weather);
 assert.equal(values.get('weather-model').savedAt,savedAt);
 assert.equal(values.get('weather-model').weather.dailyRainChances['2026-12-14'],0);
 await mod.exports.loadModel({background:true});
 assert.equal(calls.at(-1).refreshDailyRain,false,'A real 0% is not a missing forecast');
 values.set('weather-model',old); successful=false;
 await mod.exports.loadModel({});
 await mod.exports.loadModel({});
 assert.equal(calls.at(-1).refreshDailyRain,false,'Missing data throttles failed retries');
 values.get('weather-model').weather.dailyRainAttemptAt-=181000;
 await mod.exports.loadModel({});
 assert.equal(calls.at(-1).refreshDailyRain,true);
 console.log('PASS: backfill old hourly cache, genuine zero, failed-retry throttle, keep original savedAt');
})().catch(e=>{console.error(e);process.exitCode=1});
