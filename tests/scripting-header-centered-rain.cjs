const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const {createCanvas}=require('@napi-rs/canvas');
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {host,options,d}=await fixture(),render=compile(raw);
 for(const width of [329,364,402,715])for(const chance of [0,19,20,40,60,80,100,null]){
  const height=Math.round(width*.467),daily={};
  for(let n=13;n<=19;n++)daily['2026-12-'+n]={minimum:-12,maximum:38,dailyRainChance:chance};
  const model=await render(host,options(new Date(2026,11,15,9),[],{displaySize:{width,height,family:width===715?'systemExtraLarge':'systemMedium'},hourlyWeather:{daily,hours:[]}}));
  const headers=model.image.ops.filter(o=>o.type==='header');assert.equal(headers.length,7);
  const ctx=createCanvas(1092,510).getContext('2d');
  const proxy=new Proxy(ctx,{get(t,k){return typeof t[k]==='function'?t[k].bind(t):t[k]},set(t,k,v){t[k]=k==='font'?v.size+'px Arial':v;return true}});
  const rules=model.image.ops.find(o=>o.type==='weekdayDividers');d.weekdayDividerRects(proxy,rules);
  for(const header of headers){
   const texts=header.weather.ops.filter(o=>o.type==='text'),label=texts.find(o=>o.text.endsWith('%')||o.text==='—');
   assert(label);assert.equal(label.text,chance===null?'—':chance+'%');
   assert.equal(label.state.text.hex,chance===null?'969EA9':['596575','2B698B','248FBD','48BFEE','8DDFFF'][Math.min(4,Math.floor(chance/20))]);
   assert.equal(header.weather.ops.filter(o=>o.type==='fillPath').length,1,'one drop');
   const temps=texts.filter(o=>o!==label);assert.equal(temps.length,2);
   assert.equal(temps.find(o=>o.text==='-12º').state.text.hex.toLowerCase(),'bde7ff');
   assert.equal(header.rain.ops.filter(o=>o.type==='fillRect').length,4);
   assert(!header.rain.ops.some(o=>o.type==='text'));
   const plan=d.headerPlan(proxy,header);assert(plan.weather.fit.scale>0.65);
   const bounds=texts.map(o=>d.headerInkBounds(proxy,o));
   const [min,max]=[bounds[2],bounds[0]],middle=bounds[1];
   assert(min.right<middle.left&&middle.right<max.left,'percent does not overlap temperatures');
  }
 }
 console.log('PASS: centered rain, 0-100%, missing values, temperature colors and four sizes');
})().catch(e=>{console.error(e);process.exitCode=1});
