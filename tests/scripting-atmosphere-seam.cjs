const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const file='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=cp.execFileSync('git',['show','ae6a384:'+file],{encoding:'utf8'});
const probe=s=>compile(s.replace('return {temporal:', 'return {seam:{y:CANVAS.timelineTop,solarY:solarLineY(),x:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),12)),nightX:CANVAS.plotLeft+timeToX(dateAtHour(startOfDay(windowStart),20)),fadeStart:CANVAS.timelineTop+upperDaylightGlowTopY(),fadeWidth:typeof atmosphereTopFeatherHeight==="function"?atmosphereTopFeatherHeight():0,weekCardBottom:titleDayCardRect(titleTodayCardIndex()).y+titleDayCardRect(titleTodayCardIndex()).height},temporal:'));
function layer(model){
 const shade=model.image.ops.findIndex(o=>o.type==='weekdayShade');
 assert(shade>=0);
 const clipped=model.image.ops.find(op=>op.image?.outerClip);
 const op=clipped?clipped.image.ops.find(o=>o.image?.pixels&&o.rect.y===Math.floor(model.seam.fadeStart)):model.image.ops[shade+1];
 assert(op.image?.pixels,'Rasterized weekday-to-timeline atmosphere');
 return op;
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
   const b=await old(host,o),a=await next(host,o),top=Math.floor(a.seam.y);
   assert.deepEqual(a.touchSplit.charts,b.touchSplit.charts);
   assert.equal(a.touchSplit.source,b.touchSplit.source);
   assert.equal(a.hourLegend.y,b.hourLegend.y);
   assert(a.hourLegend.width<b.hourLegend.width);
   assert.equal(a.seam.y,b.seam.y);
   const original=layer(b),unified=layer(a);
   assert(original.rect.y+original.rect.height<=Math.ceil(a.seam.y),'Old header glow really ended at the panel top');
   assert.equal(a.seam.fadeStart,Math.ceil(a.seam.weekCardBottom),'Fade starts on the lower edge of todayÃ¢â‚¬â„¢s frame');
   assert.equal(a.image.ops.find(op=>op.type==='weekdayShade').rect.height,a.seam.fadeStart,'Header background ends at the same edge');
   assert.equal(a.image.ops.find(op=>op.type==="weekdayShade").opaque,true);
   const shade=a.image.ops.find(op=>op.type==="weekdayShade");
   const paints=[];
   const spy={save(){},restore(){},translate(){},scale(){},setTransform(){},
     fillRect(x,y,w,h){paints.push([this.fillStyle,x,y,w,h]);}};
   d.replay(spy,[shade],a.image.size.width,a.image.size.height,a.image.size.width,a.image.size.height,()=>null);
   assert.deepEqual(paints,[['#000000',0,0,a.image.size.width,a.seam.fadeStart]],'Actual draw is fully black with no gradient above the cutoff');
   assert(a.seam.fadeWidth>0 && a.seam.fadeWidth<15);
   assert(unified.rect.y<=top&&unified.rect.y+unified.rect.height>top+a.seam.solarY+3,'Single bitmap continues through the astro band');
   for(const x of [a.seam.x,a.seam.nightX]){
     assert.equal(alpha(unified,x,a.seam.fadeStart-1),0,"No atmosphere behind the cards");
     assert(alpha(unified,x,Math.floor(a.seam.fadeStart+a.seam.fadeWidth))>0);
     for(let y=top-4;y<top+5;y++){
       const step=Math.abs(alpha(unified,x,y+1)-alpha(unified,x,y));
       assert(step<=12,JSON.stringify({family,hasBackdrop,x,y,top,step,seam:a.seam}));
     }
   }
   if(!hasBackdrop){
     const beforeTimeline=b.image.ops.find(op=>op.type==='image'&&op.rect.y===a.seam.y&&op.image.ops);
     const afterTimeline=flatten(a.image).find(op=>op.type==='image'&&op.rect.y===a.seam.y&&op.image.ops);
     assert(flatten(beforeTimeline.image).some(o=>o.rect?.y===0&&(o.image?.pixels||o.state?.fill?.alpha===1)),'Old panel brings its own background');
     const opaqueAt=(image,x,y)=>image.ops.some(o=>{
       const r=o.rect;
       if(!r||x<r.x||x>=r.x+r.width||y<r.y||y>=r.y+r.height)return false;
       if(o.image?.pixels)return alpha(o,x,y)===255;
       if(o.image?.ops)return opaqueAt(o.image,x-r.x,y-r.y);
       return o.type==='fillRect'&&o.state?.fill?.alpha===1;
     });
     const x=Math.floor(a.seam.x+9);
     assert(opaqueAt(beforeTimeline.image,x,0),'Old fallback is fully opaque at its top edge');
     assert(!opaqueAt(afterTimeline.image,x,0),'No separate opaque background begins at the seam');
   }
 }
 console.log('PASS: one raster across the header seam and astros, continuous alpha, shared and fallback backgrounds, medium/large.');
})().catch(e=>{console.error(e);process.exitCode=1});

