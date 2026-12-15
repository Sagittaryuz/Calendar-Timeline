const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const {createCanvas}=require('@napi-rs/canvas');
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {host,options,d}=await fixture(),render=compile(raw);
 for(const width of [329,364,402,715])for(const chance of [0,13,50,94,100,null]){
  const height=Math.round(width*.467),daily={};
  for(let n=13;n<=19;n++)daily['2026-12-'+n]={minimum:-12,maximum:38,dailyRainChance:chance};
  const model=await render(host,options(new Date(2026,11,15,9),[],{displaySize:{width,height,family:width===715?'systemExtraLarge':'systemMedium'},hourlyWeather:{daily,hours:[]}}));
  const headers=model.image.ops.filter(o=>o.type==='header');assert.equal(headers.length,7);
  const c=createCanvas(1092,510).getContext('2d');
  const ctx=new Proxy(c,{get(t,k){return typeof t[k]==='function'?t[k].bind(t):t[k]},set(t,k,v){t[k]=k==='font'?v.size+'px Arial':v;return true}});
  const dividers=d.weekdayDividerRects(ctx,model.image.ops.find(o=>o.type==='weekdayDividers'));
  for(const [i,h] of headers.entries()){
   const items=d.headerRainRowOps(ctx,h.rain),[a,b,c,digit4,label,track,fill]=items;
   assert.equal(label.text,chance===null?'—':chance+'%');
   assert(b.rect.x+b.rect.width<label.rect.x&&label.rect.x+label.rect.width<c.rect.x);
   assert(Math.abs((track.rect.x+track.rect.width/2)-h.rain.centerX)<1e-6);
   assert(Math.abs(track.rect.x-a.rect.x)<1e-6);
   assert(Math.abs(track.rect.x+track.rect.width-digit4.rect.x-digit4.rect.width)<1e-6);
   assert(track.rect.y>a.rect.y+a.rect.height);
   if(chance>0)assert(Math.abs(fill.rect.width/track.rect.width-chance/100)<1e-9);
   else assert.equal(fill,undefined,'0 or missing never imply rain');
   if(i>0)assert(track.rect.x>dividers[i-1].x+dividers[i-1].width);
   if(i<6)assert(track.rect.x+track.rect.width<dividers[i].x);
   const min=h.weather.ops.find(o=>o.type==='text'&&o.text==='-12º');assert.equal(min.state.text.hex.toLowerCase(),'bde7ff');
   assert(!h.weather.ops.some(o=>o.type==='text'&&o.text.includes('%')));
   const plan=d.headerPlan(ctx,h);assert(plan.weather.fit.scale>0);
  }
 }
 console.log('PASS: two blocks each side, centered daily value, proportional line, 0-100%, missing and four sizes');
})().catch(e=>{console.error(e);process.exitCode=1});
