const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const file='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=cp.execFileSync('git',['show','143d035:'+file],{encoding:'utf8'});
// Flush the fallback base separately to measure only the solar overlay.
const probe=s=>compile(s.replace('if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower', 'lower.flushRects(); if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower').replace('return {temporal:', 'return {seam:{y:CANVAS.timelineTop,solarY:solarLineY(),x:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),12)),nightX:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),20)),fadeStart:CANVAS.timelineTop+upperDaylightGlowTopY(),paint:drawWidgetAtmosphere,width:timelineWidth(),weekCardBottom:titleDayCardRect(titleTodayCardIndex()).y+titleDayCardRect(titleTodayCardIndex()).height},temporal:'));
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
 for(const family of ['medium','large'])for(const hasBackdrop of [true,false]){
   host.loadWidgetBackdrop=()=>hasBackdrop?{native:{},size:{width:1092,height:610}}:null;
   const now=new Date(2026,11,9,9,14);
   const o=options(now,[],{widgetFamily:family});
   const b=await old(host,o),a=await next(host,o);
   assert.deepEqual(a.touchSplit.charts,b.touchSplit.charts);
   assert.equal(a.touchSplit.source,b.touchSplit.source);

   assert.deepEqual(a.hourLegend,b.hourLegend);
   assert(layer(b,host).length>0,'0.3.153 shaded a fully nocturnal strip');
   assert.equal(layer(a,host).length,0,'no draw on a fully nocturnal strip');
   const lower=m=>m.image.ops.find(o=>o.image?.outerClip).image;
   assert.deepEqual(lower(a).outerClip,lower(b).outerClip);
   assert.deepEqual(a.image.ops.filter(o=>o.type==='titleGlass'),b.image.ops.filter(o=>o.type==='titleGlass'));
   const raster=m=>lower(m).ops.find(o=>o.image?.pixels&&o.rect.y===Math.floor(m.seam.fadeStart));
   const original=raster(b),current=raster(a);
   assert(current&&original);
   const {nightX,x,fadeStart}=a.seam;
   assert(alpha(original,nightX,fadeStart+15)>0);
   assert(alpha(current,x,fadeStart)>0);
   for(let y=fadeStart;y<original.rect.y+original.rect.height;y++){
     assert.equal(alpha(current,nightX,y),0);
     assert.equal(alpha(current,x,y),alpha(original,x,y),'daytime gradient preserved');
   }
 }
 console.log('PASS: transparent night, unchanged noon and frame, medium/large with and without shared image');
})().catch(e=>{console.error(e);process.exitCode=1});
