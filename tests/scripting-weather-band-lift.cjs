
const assert=require('node:assert/strict'),cp=require('node:child_process');
const {compile,fixture,flatten,raw}=require('./scripting-rolling.cjs');
const {isRainDropStack}=require('./scripting-rain-drops.cjs');
const p='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const probe=s=>compile(s.replace('return {temporal:','return {g:{center:weatherIconCenterY(),base:timelineAstroSlotY().top,astroSize:weatherIconSize(),stripTop:CANVAS.timelineTop,chartTop:timelineChartTop(),chartBottom:timelineChartBottom(),dividerInset:scaleVertical(13),font:timelineChartTitleFontSize({layoutRows:5})},temporal:'));
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y);
(async()=>{
 const {host,options}=await fixture();
 const now=new Date(2026,11,9,6),events=Array.from({length:5},(_,i)=>({kind:'event',identifier:'e'+i,title:'TEST '+i,start:new Date(2026,11,9,12),end:new Date(2026,11,9,13),color:'#0A84FF'}));
 const hours=Array.from({length:30},(_,i)=>({timestamp:+now+i*3600000,temperature:21,cloudiness:100,rainRate:8,rainMM:8,rainChance:100,symbol:i%2===0?'d6':'d5'}));
 const old=probe(cp.execFileSync('git',['show','86e6a67:'+p],{encoding:'utf8'})),current=probe(raw);
 for(const widgetFamily of ['systemMedium','systemLarge']){
   const h={...host,config:{runsInWidget:true,widgetFamily}};
   const o=options(now,events,{hourlyWeather:{hours,daily:{}}});
   const a=await old(h,o),b=await current(h,o),lift=a.g.chartTop-b.g.chartTop;
   assert(lift>0&&lift<10);near(a.g.center-b.g.center,lift);near(b.g.chartBottom,a.g.chartBottom);
   assert(b.g.center-b.g.astroSize*0.575>0,JSON.stringify({a:a.g,b:b.g}));
   assert(b.g.font>a.g.font);assert.deepEqual(a.header,b.header);assert.deepEqual(a.hourLegend,b.hourLegend);near(a.touchSplit.y-b.touchSplit.y,lift);
   assert.equal(b.touchSplit.charts.length,5);
   b.touchSplit.charts.forEach((r,i)=>assert(r.height>a.touchSplit.charts[i].height));
   const before=flatten(a.image),after=flatten(b.image);
   const header=b.image.ops.find(o=>o.type==="weekdayDividers");assert(header);
   const dividers=after.filter(o=>o.type==="fillRect"&&o.state.fill.css()===header.color.css()&&o.rect.width===header.width);
   assert.equal(dividers.length,1,"Only one lower divider in the visible rolling window");
   near(dividers[0].rect.x+header.width/2,b.temporal.midnightX);
   near(dividers[0].rect.y,b.g.chartTop+b.g.dividerInset);
   near(dividers[0].rect.y+dividers[0].rect.height,b.g.chartBottom-b.g.dividerInset);
   assert(!after.some(o=>o.type==="strokeRect"&&o.state.stroke.hex==="3A3A3C"),"No hourly grid");
   assert(!after.some(o=>o.type==="fillRect"&&o.state.fill.hex.toUpperCase()==="0A84FF"&&o.rect.height>2&&o.rect.width<=5),"No event-start vertical lines");
   for(const [type,pick,y] of [
      ['astro',o=>o.type==='astroTemperature',o=>o.point.y],
      ['cloud',o=>o.type==='fillEllipse'&&['D7DCE3','EEF1F5'].includes(o.state.fill.hex.toUpperCase()),o=>o.rect.y],
      ['rain',isRainDropStack,o=>o.path[0][2]],
      ['lightning',o=>o.type==='fillPath'&&o.state.fill.hex.toUpperCase()==='FFD778',o=>o.path[0][2]],
   ]){
     const aa=before.filter(pick),bb=after.filter(pick);
     assert(aa.length>0,type);assert.equal(bb.length,aa.length);
     bb.forEach((o,i)=>near(y(aa[i])-y(o),lift));
   }
 }
 console.log('PASS: sun/moon, cloud, rain and lightning lift together; larger lanes and titles, header and footer unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});
