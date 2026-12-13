const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const file='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=cp.execFileSync('git',['show','6620a9e:'+file],{encoding:'utf8'});
// Flush the fallback base separately to measure only the solar overlay.
const probe=s=>compile(s.replace('if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower', 'lower.flushRects(); if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower').replace('return {temporal:', 'return {seam:{strips:upperAtmosphereStrips(hourlyWeather),intervals:visibleDaylightIntervals(),y:CANVAS.timelineTop,solarY:solarLineY(),x:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),12)),nightX:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),20)),fadeStart:CANVAS.timelineTop+upperDaylightGlowTopY(),fade:atmosphereFeatherWidth(),paint:drawWidgetAtmosphere,width:timelineWidth(),weekCardBottom:titleDayCardRect(titleTodayCardIndex()).y+titleDayCardRect(titleTodayCardIndex()).height},temporal:'));
function layer(model,host){
 const ctx=new host.DrawContext();
 ctx.size=model.image.size;
 model.seam.paint(ctx,[{x:0,width:model.seam.width,night:true}]);
 return ctx.getImage().ops;
}
function alpha(rect,x,y){
 const py=y-rect.rect.y,px=Math.floor(x)-rect.rect.x;
 return px>=0&&py>=0&&px<rect.rect.width&&py<rect.rect.height?
   rect.image.pixels[(py*rect.image.size.width+px)*4+3]:0;
}
(async()=>{
 const {host,d,options}=await fixture();
 host.DrawContext=class extends d.DrawContext{
   makeRaster=crop=>({native:{},size:{width:crop.width,height:crop.height},pixels:crop.pixels});
 };
 const old=probe(before),next=probe(raw);
 for(const [width,height,family] of [[329,155,'medium'],[364,170,'medium'],[402,188,'medium'],[715,332,'extraLarge']])for(const hasBackdrop of [true,false]){
   host.loadWidgetBackdrop=()=>hasBackdrop?{native:{},size:{width:1092,height:610}}:null;
   const now=new Date(2026,11,9,9,14);
   const o=options(now,[],{widgetFamily:family,displaySize:{width,height,family:family==="medium"?"systemMedium":"systemExtraLarge"}});
   const b=await old(host,o),a=await next(host,o);
   assert.deepEqual(a.touchSplit.charts,b.touchSplit.charts);
   assert.equal(a.touchSplit.source,b.touchSplit.source);

   assert.deepEqual(a.hourLegend,b.hourLegend);
   assert.equal(layer(b,host).length,0);
   assert.equal(layer(a,host).length,0,'no draw on a fully nocturnal strip');
   const lower=m=>m.image.ops.find(o=>o.image?.outerClip).image;
   assert.deepEqual(lower(a).outerClip,lower(b).outerClip);
   assert.deepEqual(a.image.ops.filter(o=>o.type==='titleGlass'),b.image.ops.filter(o=>o.type==='titleGlass'));
   const raster=m=>lower(m).ops.find(o=>o.image?.pixels&&o.rect.y>=Math.floor(m.seam.fadeStart));
   const original=raster(b),current=raster(a);
   assert(current&&original);
   const {nightX,x,fadeStart}=a.seam;
   const end=fadeStart+Math.ceil(a.seam.fade);
   assert(Math.abs(a.seam.fade-b.seam.fade*10/22)<1e-6);
   const full=alpha(original,x,fadeStart+Math.ceil(b.seam.fade));
   for(const strip of a.seam.strips.filter(s=>!s.night)){
     const mid=strip.x+strip.width/2;
     const span=a.seam.intervals.find(i=>mid>=i.x0&&mid<=i.x1);
     const t=Math.min(1,Math.min(mid-span.x0,span.x1-mid)/Math.min(a.seam.fade,(span.x1-span.x0)/2));
     assert(Math.abs(strip.edge-t*t*(3-2*t))<1e-6);
   }
   assert(full>0);
   assert.equal(alpha(current,x,fadeStart),0,'first solar row is transparent');
   let last=0;
   for(let y=fadeStart;y<=end;y++){
     const value=alpha(current,x,y);
     assert(value>=last&&value-last<=Math.ceil(1.5*full/a.seam.fade)+1,'smooth rise');
     assert.equal(alpha(current,nightX,y),0);
     last=value;
   }
   assert.equal(last,full);
   for(let y=fadeStart+Math.ceil(b.seam.fade);y<original.rect.y+original.rect.height;y++){
     assert.equal(alpha(current,x,y),alpha(original,x,y));
     assert.equal(alpha(current,nightX,y),0);
   }
   assert(!lower(a).ops.some(o=>o.type==='titleGlass'));
   if(hasBackdrop)console.log({width,rows:end-fadeStart,alpha:[0,.5,1].map(t=>alpha(current,x,fadeStart+Math.round(t*a.seam.fade)))});
 }
 console.log('PASS: transparent night, unchanged noon and frame, four widths with and without shared image');
})().catch(e=>{console.error(e);process.exitCode=1});
