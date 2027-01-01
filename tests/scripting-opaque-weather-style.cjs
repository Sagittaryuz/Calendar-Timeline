const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const canvas=require('@napi-rs/canvas');
process.env.TZ='America/Sao_Paulo';
const before=compile(cp.execFileSync('git',['show','18a185222935ab4c0cddb52ce2be4450511ade2a:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
const after=compile(raw);const close=(a,b)=>Math.abs(a-b)<1e-7;
const guides=(m,alpha)=>flatten(m.image).filter(o=>o.type==='fillRect'&&o.rect.width===5.4&&o.state.fill?.alpha===alpha).map(o=>({rect:o.rect,hex:o.state.fill.hex}));
(async()=>{
 const {host,d,options}=await fixture(),date=new Date(2027,0,1,1),origin=new Date(2026,11,27),H=3600000,end=new Date(2027,0,2),at=(h,m=0)=>new Date(2027,0,1,h,m);
 const items=[{kind:'reminder',identifier:'R',title:'Lembrete',start:at(6),end,color:'#F89B3B'},{kind:'event',identifier:'E',title:'Evento',start:at(11,30),end:at(13),color:'#CF3157'},{kind:'event',identifier:'b',title:'Aniversario',isAllDay:true,isBirthday:true,start:at(0),end,color:'#E9A9DE'}];
 const hours=Array.from({length:192},(_,i)=>({timestamp:+origin+i*H,temperature:24+7*Math.sin(i/7),uvIndex:Math.max(0,12*Math.sin((i%24-6)*Math.PI/12)),rainMM:i%24>=15&&i%24<=19?1.7:0,rainChance:i%24>=15&&i%24<=19?80:0,windSpeed:7+5*Math.sin(i/14),windGust:14+6*Math.sin(i/15),windDirection:45+i*13%360,cloudiness:50+35*Math.sin(i/5),symbol:i%24===17?'thunderstorm':'d2'}));
 let count=0;for(const [family,width,height] of [['systemMedium',329,155],['systemMedium',364,170],['systemMedium',402,186],['systemExtraLarge',720,338]]){
  for(const now of [date,at(15),at(23,55)]){
   const input=options(now,items,{displaySize:{family,width,height},hourlyWeather:{hours,daily:{}}});
   const a=await before(host,input),b=await after(host,input);
   for(const k of ['header','temporal','hourLegend','touchSplit','windowStart','windowEnd'])assert.deepEqual(a[k],b[k],k);
   assert.deepEqual(guides(a,.24),guides(b,1),'same time, height and color of each guide');
   const get=m=>flatten(m.image).filter(o=>o.type==='mediumWeather');const x=get(a),y=get(b);assert.equal(x.length,y.length);
   for(let i=0;i<x.length;i++){
    for(const k of ['curve','uvBars','cloudBands','weatherMarks','wind','agenda','rainProbability','rainBase','temperatureScale','rect','lineMarks'])assert.deepEqual(x[i][k],y[i][k],k);
    const prior=x[i].bars,next=y[i].bars;assert.equal(prior.length,next.length);
    for(let j=0;j<prior.length;j++){const p=prior[j],q=next[j];assert.equal(q.color,'#15BEF3');assert(close(q.width,p.width*.60/.68));assert(close(q.x+q.width/2,p.x+p.width/2));for(const k of ['height','y','amountMM','fromTimestamp','toTimestamp'])assert.equal(p[k],q[k]);}
   }count++;
  }
 }
 // Verify real drawing passes (opaque, widths and palette), not just text settings.
 const m=await after(host,options(date,items,{displaySize:{family:'systemMedium',width:364,height:170},hourlyWeather:{hours,daily:{}}}));
 const ops=flatten(m.image).filter(o=>o.type==='mediumWeather'||o.type==='mediumTimelineClouds'||o.type==='mediumTimelineWind'||o.type==='mediumTimelineRain');
 const ctx=canvas.createCanvas(1092,510).getContext('2d'),strokes=[],fills=[],scales=[];
 const getColor=v=>typeof v==='string'?v.toUpperCase():null;
 const proxy=new Proxy(ctx,{set(o,k,v){o[k]=k==='font'&&typeof v==='object'?v.size+'px sans-serif':v;return true},get(o,k){if(k==='stroke')return (...a)=>{strokes.push({color:getColor(o.strokeStyle),width:o.lineWidth,alpha:o.globalAlpha});return o.stroke(...a)};if(k==='fill')return (...a)=>{fills.push({color:getColor(o.fillStyle),alpha:o.globalAlpha});return o.fill(...a)};if(k==='scale')return (x,y)=>{scales.push([x,y]);return o.scale(x,y)};const v=o[k];return typeof v==='function'?v.bind(o):v}});
 d.replay(proxy,ops,1092,510,1092,510,()=>null);
 for(const color of ['#FF0000','#F5F5F5','#15BEF3'])assert(strokes.some(s=>s.color===color&&s.alpha===1),'opaque stroke '+color);
 assert(fills.some(f=>f.color==='#FF0000'&&f.alpha===1),'opaque wind arrows');assert(fills.some(f=>f.color==='#15BEF3'&&f.alpha===1),'opaque rain fill');
 assert(strokes.some(s=>close(s.width,5.6)&&s.alpha===1),'thicker thermal curve');assert(strokes.some(s=>close(s.width,2)&&s.alpha===1),'thicker UV');assert(strokes.some(s=>s.color==='#F5F5F5'&&close(s.width,3)),'thicker clouds');
 console.log('PASS: '+count+' scenes, exact hourly positions, weather data/scales and agenda; opaque approved colors and stroke widths.');
})().catch(e=>{console.error(e);process.exitCode=1});
