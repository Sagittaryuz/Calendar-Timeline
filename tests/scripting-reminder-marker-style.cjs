const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const sha='095ee75955a2bf427bbb97733e43cd250794e7a4';
const name='scripting/scripts/Calendar Timeline Scripting/';
const prior=file=>cp.execFileSync('git',['show',sha+':'+name+file],{encoding:'utf8'});
const probe=source=>compile(source.replace('return {temporal:',`
const samples=preparedItems.filter(i=>i.identifier==='unit-r'||i.identifier==='unit-e').map(item=>{
 const ink=new DrawContext();
 drawTimelineItem(ink,item,45,46);
 return [item.kind,ink.getImage().ops];
});
return {samples:Object.fromEntries(samples),temporal:`));
const at=(hour)=>new Date(2026,11,14,hour);
const items=[
 {kind:'event',identifier:'unit-e',title:'REUNIÃO DA OBRA',start:at(13),end:at(15),color:'#F18C55'},
 {kind:'reminder',identifier:'unit-r',title:'CONFERIR CALHA',start:at(10),end:new Date(2026,11,15),color:'#79DC9A',priority:1,sourceIsAllDay:false}
];
const hue=(op)=>op.state?.fill?.hex;
(async()=>{
 let source=prior('drawing.js');
 for(const file of ['diagonal-canvas.js','rect-raster.js','contour-refraction.js'])
   source=source.replace('./'+file,pathToFileURL(path.resolve(name,file)).href);
 const oldDrawing=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const {host,options,d}=await fixture(), before=probe(prior('original-engine.js')), after=probe(raw);
 for(const w of [329,364,402,715]){
  const o=options(at(11),items,{displaySize:{width:w,height:Math.round(w*.467),family:w===715?'systemExtraLarge':'systemMedium'},widgetFamily:w===715?'extraLarge':'medium'});
  const a=await before(host,o),b=await after(host,o);
  const rem=b.samples.reminder; assert.equal(rem.length,1,'a reminder only emits one composite text operation, not a background');
  const [title]=rem;assert.equal(title.state.textColor?.alpha??title.state.text?.alpha??1,1);
  assert.equal(title.ink.color,'#FFFFFF');assert.equal(title.ink.markerColor,'#79DC9A');assert(title.text.startsWith('!! '));
  assert.equal(a.samples.event.length,b.samples.event.length);
  const oldbar=a.samples.event.find(x=>x.type==='fillRect'),newbar=b.samples.event.find(x=>x.type==='fillRect');
  assert(oldbar&&newbar); assert.deepEqual(oldbar.rect,newbar.rect);
  const channel=(hex,i)=>parseInt(hex.slice(i*2,i*2+2),16);
  for(let i=0;i<3;i++)assert(channel(hue(newbar),i)>channel(hue(oldbar),i),'event background strengthened toward its calendar color');
  assert(b.samples.event.every(x=>!x.ink?.markerColor));
  const {rect}=title,native=createCanvas(1100,180).getContext('2d'),circles=[],texts=[];
  let metrics;
  const ctx=new Proxy(native,{get(t,k){
     if(k==='ellipse')return(...q)=>{circles.push({q,alpha:t.globalAlpha,fill:t.fillStyle});t.ellipse(...q)};
     if(k==='fillText')return(...q)=>{texts.push({q,alpha:t.globalAlpha,fill:t.fillStyle});t.fillText(...q)};
     if(k==='measureText')return txt=>{const a=t.measureText(txt);if(t.textBaseline==='alphabetic')metrics=a;return a};
     const v=t[k];return typeof v==='function'?v.bind(t):v;
   },set(t,k,v){t[k]=k==='font'&&typeof v==='object'?v.size+'px Arial':v;return true}});
  d.replay(ctx,[title],1100,180,1100,180,()=>null);
  assert.equal(circles.length,1);const {q,alpha,fill}=circles[0];
  assert.equal(alpha,1);assert.equal(fill.toUpperCase(),'#79DC9A');
  assert.equal(q[2],q[3]);assert.equal(q[1],title.point.y);
  assert.equal(q[2]*2,Math.min(rect.height,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent));
  assert(texts.length&&texts.every(v=>v.fill.toUpperCase()==='#FFFFFF'&&v.alpha===1));
  const div=x=>x.image.ops.find(o=>o.type==='weekdayDividers');
  const ad=div(a),bd=div(b);
  const oldLines=oldDrawing.weekdayDividerRects(ctx,ad),newLines=d.weekdayDividerRects(ctx,bd);
  assert.deepEqual(newLines,oldLines);
  const last=b.image.ops.at(-1);
  assert(last.image?.dayBoundaryOverlay,'Final image layer must be the lower day boundary');
  const painted=last.image.ops.flatMap(o=>o.image?.ops??[o]);
  assert(painted.length&&painted.every(o=>o.type==='fillRect'));
  for(const mark of painted)assert(mark.rect.height>0&&mark.rect.width>0);
  assert(!a.image.ops.at(-1).image?.dayBoundaryOverlay);

  ad.headers.forEach((h,i)=>{
   const u=oldDrawing.headerPlan(ctx,h),v=d.headerPlan(ctx,bd.headers[i]);
   assert((w===715||v.word.y<u.word.y) && v.weather.y<u.weather.y,JSON.stringify({w,i,word:[u.word.y,v.word.y],weather:[u.weather.y,v.weather.y]}));
  });
 }
 console.log('PASS: no reminder card, circle matched to measured glyph height, opaque list/text colors, stronger event fills, and upper rows lift on compact and temperatures lift on all four sizes.');
})().catch(e=>{console.error(e);process.exitCode=1});
