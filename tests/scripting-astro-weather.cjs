
const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {compile,fixture,flatten,raw}=require('./scripting-rolling.cjs');
const {isRainDropStack}=require('./scripting-rain-drops.cjs');
const render=compile(raw.replace('return {temporal:', 'return {geo:{center:weatherIconCenterY(),size:weatherIconSize(),divider:solarLineY(),lineHeight:solarLineThickness(),chartTop:timelineChartTop(),panelY:CANVAS.timelineTop,palette:[-8,39].map(t=>[timelineAstroPalette(t,false),timelineAstroPalette(t,true)]),ticks:weatherConditionTicks(hourlyWeather).map(({tick})=>({x:timeToX(tick),hour:tick.getHours()}))},temporal:'));
const H=3600000,near=(a,b)=>Math.abs(a-b)<1e-6;
const label=o=>o.type==='astroTemperature';
const bolt=o=>o.type==='fillPath'&&o.state.fill.hex.toUpperCase()==='FFD778';
const cloud=o=>o.type==='fillEllipse'&&['D7DCE3','EEF1F5'].includes(o.state.fill.hex.toUpperCase());
const bridge=ctx=>new Proxy(ctx,{
 set(o,k,v){o[k]=k==='font'&&typeof v==='object'?'bold '+v.size+'px monospace':v;return true;},
 get(o,k){if(k==='drawImage')return (src,...a)=>o.drawImage(src.image??src,...a);const v=o[k];return typeof v==='function'?v.bind(o):v;}
});
function paint(d,image){
 const c=createCanvas(Math.ceil(image.size.width),Math.ceil(image.size.height)),x=c.getContext('2d');
 for(const part of d.segments(image)){
   if(part.type==='canvas')d.replay(bridge(x),part.ops,image.size.width,image.size.height,image.size.width,image.size.height,()=>null);
   else x.drawImage(paint(d,part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
 }
 if(image.outerClip){x.globalCompositeOperation='destination-in';x.beginPath();for(const [method,...a] of image.outerClip)x[method](...a);x.fillStyle='white';x.fill();}
 return c;
}
(async()=>{
 const {d,host,options}=await fixture(),now=new Date(2026,11,4,4);
 const readings={4:17,6:19,8:21,10:28,12:38,14:40,16:33,18:26,20:20,22:15,0:-9,2:8};
 const build=mixed=>Array.from({length:28},(_,i)=>{
   const timestamp=+now+i*H,h=new Date(timestamp).getHours(),rain=mixed&&[14,16,22].includes(h);
   return {timestamp,temperature:readings[h]??18,cloudiness:rain?95:0,rainRate:rain?5:0,
     rainMM:rain?5:0,rainChance:rain?100:0,symbol:mixed?({8:'d3',10:'d2',14:'d5',16:'d6',20:'rain',22:'n6',0:'n2'}[h]??'d0'):'d0'};
 });
 const config=hours=>options(now,[],{hourlyWeather:{hours,daily:{}}});
 const [dry,mixed,missing]=await Promise.all([build(false),build(true),[]].map(h=>render(host,config(h))));
 const ops=flatten(mixed.image),labels=ops.filter(label),g=mixed.geo;
 assert.equal(labels.length,13,'Each visible astro gets one reading, including midnight');
 for(const o of labels){
   assert(near(o.point.y,g.center));
   assert.equal(labels.filter(x=>near(x.point.x,o.point.x)).length,1);
   const tick=g.ticks.find(t=>near(t.x,o.point.x));
   assert(tick);
   assert.equal(o.text,(readings[tick.hour]??18)+'°');
   assert(ops.some(p=>p.type==='fillEllipse'&&near(p.rect.x+p.rect.width/2,o.point.x)&&
      near(p.rect.y+p.rect.height/2,o.point.y)&&near(p.rect.width,2*o.radius)),'Each label is inside a disk');
   if([6,18].includes(tick.hour))assert(!o.outline,'Transition hours use a solar disc');
   if(tick.hour===0)assert(o.outline&&near(o.radius,g.size/2));
 }
 assert(!ops.some(o=>o.type==='text'&&/^-?\d+°$/.test(o.text)),'Old standalone temperature labels are gone');
 assert.deepEqual(labels.map(o=>[o.point,o.text]),flatten(dry.image).filter(label).map(o=>[o.point,o.text]));
 assert(!flatten(missing.image).some(label),'No invented measurements');
 assert(!flatten(dry.image).some(cloud)&&!flatten(dry.image).some(bolt));
 const clouds=ops.filter(cloud);
 assert(clouds.length>=12);
 for(let i=0;i<clouds.length;i+=3){
   const group=clouds.slice(i,i+3),top=Math.min(...group.map(o=>o.rect.y)),bottom=Math.max(...group.map(o=>o.rect.y+o.rect.height));
   assert(top>g.center+g.size/2,'Clouds stay separate from the actual astro');
   assert(near((top+bottom)/2,g.divider+g.lineHeight/2),'Visible cloud center equals the painted solar centerline');
 }
 const bolts=ops.filter(bolt);
 assert.equal(bolts.length,2,'Lightning for explicitly stormy weather only');
 for(const o of bolts){
   const x=o.path[0][1]-g.size/44,y=o.path[0][2],tick=g.ticks.find(t=>near(t.x,x));
   assert([16,22].includes(tick.hour));
   assert(y>g.divider+g.lineHeight/2&&Math.max(...o.path.slice(0,-1).map(p=>p[2]))<g.chartTop);
 }
 const drops=ops.filter(isRainDropStack);
 assert(drops.length>0);
 const stable=compile(execFileSync('git',['show','1463dbf:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 const previous=await stable(host,config(build(true)));
 assert.deepEqual(drops.map(o=>o.path),flatten(previous.image).filter(isRainDropStack).map(o=>o.path),'All drop timing and geometry remain byte-for-byte identical');
 for(const key of ['header','hourLegend','thermalBand','temporal','touchSplit'])assert.deepEqual(mixed[key],previous[key],key+' stays the same');
 for(const type of ['solar','lunar']){
   const hook=compile(raw.replace('return {temporal:', 'return {example:(()=>{const ctx=new DrawContext(),tick=new Date(windowStart);tick.setHours(TEST,0,0,0);drawTimelineAstro(ctx,tick,{type:TYPE,coverage:.8},{temperature:22});return ctx.ops;})(),temporal:'.replace('TEST',type==='solar'?'12':'22').replace('TYPE',JSON.stringify(type))));
   const {example}=await hook(host,config(build(false)));
   assert.equal(example.filter(label).length,1);
   assert(example.find(label).outline,'Eclipse contrast uses a type outline');
 }
 const radar=build(false);radar[7].rainIntervals=[{timestamp:+now+7*H,coveredMinutes:15,storm:true,rainMM:0,rainRate:0}];
 assert.equal(flatten((await render(host,config(radar))).image).filter(bolt).length,1,'Radar storm between printed hours is visible once');
 const forecast=build(false);forecast[10].symbol='lightning';
 assert.equal(flatten((await render(host,config(forecast))).image).filter(bolt).length,1);
 const [cool,hot]=g.palette;
 assert.equal(hot[0].core.toUpperCase(),'#FF5C34');
 assert.notEqual(cool[0].core,hot[0].core);assert.notEqual(cool[1].light,hot[1].light);
 for(const txt of ['0°','1°','2°','3°','4°','5°','6°','7°','8°','9°','38°','-15°','-9°','104°'])for(const [radius,outline] of [[17.6,false],[23,true]]){
   const c=createCanvas(100,100),x=c.getContext('2d'),ctx=new d.DrawContext();
   ctx.drawAstroTemperature(txt,new d.Point(50,50),radius,outline);
   x.measureText=()=>{throw Error('Astro numerals must not depend on any host font metrics');};
   x.fillText=()=>{throw Error('Astro numerals must not depend on a host text baseline');};
   d.replay(bridge(x),ctx.ops,100,100,100,100,()=>null);
   const {data}=x.getImageData(0,0,100,100);
   let l=100,r=0,t=100,b=0;
   for(let i=0;i<10000;i++)if(data[i*4+3]>96){l=Math.min(l,i%100);r=Math.max(r,i%100);t=Math.min(t,Math.floor(i/100));b=Math.max(b,Math.floor(i/100));}
   assert(r>l&&b>t,'Measured glyphs were effectively painted');
   assert(Math.abs((l+r+1)/2-50)<0.75&&Math.abs((t+b+1)/2-50)<0.75,JSON.stringify({txt,l,r,t,b}));
   assert(Math.hypot(Math.max(50-l,r+1-50),Math.max(50-t,b+1-50))<radius);
 }
 if(process.env.ASTRO_PREVIEW){
   const out=createCanvas(1140,428),cx=out.getContext('2d');
   cx.fillStyle='#0E1117';cx.fillRect(0,0,out.width,out.height);
   cx.fillStyle='#F4F6FB';cx.font='bold 25px sans-serif';cx.fillText('Calendar Timeline 0.3.62',24,39);
   cx.font='17px sans-serif';cx.fillStyle='#B7C5D9';cx.fillText('Prévia simulada • números no centro geométrico • nuvens alinhadas à linha solar',24,66);
   for(const [i,m] of [dry,mixed].entries()){
     const y=89+i*164;
     cx.fillStyle='#F3F5FB';cx.fillText(i?'Céu nublado, chuva e trovoadas':'Céu aberto: do sol quente à lua fria',24,y+16);
     cx.drawImage(paint(d,m.image),0,g.panelY-3,1092,122,24,y+28,1092,122);
   }
   fs.writeFileSync(process.env.ASTRO_PREVIEW,out.toBuffer('image/png'));
 }
 console.log('PASS: centered temperatures including transitions, natural tint, detached clouds, forecast and radar thunder, and measured glyph fit.');
})().catch(e=>{console.error(e);process.exitCode=1;});
