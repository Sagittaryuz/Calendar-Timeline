const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
// Flush the fallback base separately to measure only the solar overlay.
const probe=compile(raw.replace('if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower','lower.flushRects(); if (SETTINGS.showSolarGlow) drawWidgetAtmosphere(lower').replace('return {temporal:',`return {edgeTest:{band:CANVAS.timelineTop+solarLineY()+scaleVertical(1),width:atmosphereFeatherWidth(),
 interval:visibleDaylightIntervals()[0],xOffset:CANVAS.plotLeft},temporal:`));
function pixel(layer,x,y){
 if(x<layer.rect.x||x>=layer.rect.x+layer.rect.width)return [0,0,0,0];
 const i=(Math.floor(y)-layer.rect.y)*layer.image.size.width+Math.floor(x)-layer.rect.x;
 return Array.from(layer.image.pixels.subarray(i*4,i*4+4));
}
const solar=rgba=>rgba[3];
(async()=>{
 const {host,d,options}=await fixture();
 host.DrawContext=class extends d.DrawContext{makeRaster=crop=>({native:{},size:{width:crop.width,height:crop.height},pixels:crop.pixels});};
 for(const widgetFamily of ['medium','large'])for(const shared of [true,false]){
   host.loadWidgetBackdrop=()=>shared?{native:{},size:{width:1092,height:610}}:null;
   const o=at=>options(new Date(2026,11,9,at),[],{widgetFamily});
   const m=await probe(host,o(0)),g=m.edgeTest,ops=m.image.ops;
   const layer=ops.find(x=>x.image?.outerClip).image.ops.filter(o=>o.image?.pixels).at(-1);assert(layer.image.pixels);
   for(const [x,dir] of [[g.interval.x0,1],[g.interval.x1,-1]]){
     for(const y of [g.band-12,g.band+5,g.band+90]){
       const sample=n=>solar(pixel(layer,g.xOffset+x+dir*n,y));
       assert(sample(-2)<1&&sample(1)<2,'No abrupt solar edge');
       let previous=0,maxStep=0;
       for(let k=1;k<=Math.floor(g.width);k++){
         const current=sample(k);
         assert(current>=previous-1.5,'Feather gets stronger inward');
         maxStep=Math.max(maxStep,current-previous);previous=current;
       }
       assert(previous>0&&maxStep<12,JSON.stringify({x,dir,y,previous,maxStep,g}));
       const a=pixel(layer,g.xOffset+x-dir*2,y)[3],b=pixel(layer,g.xOffset+x+dir*1,y)[3];
       assert.equal(a,0);assert(Math.abs(a-b)<4,'No night-background seam when the solar tint begins');
     }
   }
   const clipped=await probe(host,o(12)),c=clipped.edgeTest,s=clipped.image.ops;
   const clippedLayer=s.find(x=>x.image?.outerClip).image.ops.filter(o=>o.image?.pixels).at(-1);
   assert(c.interval.x0<0);
   assert(solar(pixel(clippedLayer,c.xOffset+2,c.band+8))>35,'Widget clipping does not fake a sunrise at the left edge');
 }
 console.log('PASS: sunrise and sunset use a smooth lateral alpha on both layouts and backgrounds');
})().catch(e=>{console.error(e);process.exitCode=1});
