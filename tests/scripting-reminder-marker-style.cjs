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
  const oldbar=a.samples.event.find(x=>x.type==='fillRect');
  const newbar=b.samples.event.find(x=>x.type===(w===715?'fillRect':'translucentChart'));
  assert(oldbar&&newbar);
  const channel=(hex,i)=>parseInt(hex.slice(i*2,i*2+2),16);
  if(w===715){
    assert.deepEqual(oldbar.rect,newbar.rect);
    for(let i=0;i<3;i++)assert(channel(hue(newbar),i)>channel(hue(oldbar),i),'event background retains its calendar color');
  }else{
    const {hex,alpha}=newbar.bands[0].fill;
    const accent=b.samples.event.find(op=>op.type==='fillRect'&&op.rect.width<newbar.rect.width/4);
    assert.equal(alpha,.96);
    assert(accent,'The tinted card retains the thin calendar accent');
    assert(channel(hex,0)>channel(hex,2),'Calendar warmth remains in the graphite card');
    assert(channel(hue(accent),0)>channel(hex,0),'The accent is brighter than the card');
  }
  assert(b.samples.event.every(x=>!x.ink?.markerColor));
  const {rect}=title,native=createCanvas(1100,180).getContext('2d'),circles=[],texts=[],strokes=[],scales=[];
  let metrics;
  const ctx=new Proxy(native,{get(t,k){
     if(k==='ellipse')return(...q)=>{circles.push({q,alpha:t.globalAlpha,fill:t.strokeStyle});t.ellipse(...q)};
     if(k==='stroke')return(...q)=>{strokes.push(t.lineWidth);t.stroke(...q)};
     if(k==='scale')return(...q)=>{scales.push(q);t.scale(...q)};
     if(k==='fillText')return(...q)=>{texts.push({q,alpha:t.globalAlpha,fill:t.fillStyle});t.fillText(...q)};
     if(k==='measureText')return txt=>{const a=t.measureText(txt);if(t.textBaseline==='alphabetic'&&txt==='H')metrics=a;return a};
     const v=t[k];return typeof v==='function'?v.bind(t):v;
   },set(t,k,v){t[k]=k==='font'&&typeof v==='object'?v.size+'px Arial':v;return true}});
  d.replay(ctx,[title],1100,180,1100,180,()=>null);
  assert.equal(circles.length,1);const {q,alpha,fill}=circles[0];
  assert.equal(alpha,1);assert.equal(fill.toUpperCase(),'#79DC9A');
  assert.equal(q[2],q[3]);assert.equal(q[1],title.point.y);
  assert.equal(strokes.length,1);
  assert(Math.abs(q[2]*2+strokes[0]-Math.min(rect.height,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent))<1e-6);
  const narrow={...title,ink:{...title.ink,overflowLimitX:rect.x+52}};
  const oldCount=texts.length;
  d.replay(ctx,[narrow],1100,180,1100,180,()=>null);
  assert.equal(texts.length,oldCount+1);
  assert(texts.at(-1).q[0].endsWith('…'));
  assert(scales.every(x=>x[0]===1&&x[1]===1),'Never squeeze reminder glyphs');
  assert(texts.length&&texts.every(v=>v.fill.toUpperCase()==='#FFFFFF'&&v.alpha===1));
  if(w===715){
   const div=x=>x.image.ops.find(o=>o.type==='weekdayDividers');
   const ad=div(a),bd=div(b);
   const oldLines=oldDrawing.weekdayDividerRects(ctx,ad),newLines=d.weekdayDividerRects(ctx,bd);
   const horizontal=ls=>ls.map(({x,width})=>({x,width}));
   assert.deepEqual(horizontal(newLines),horizontal(oldLines));
   assert(bd.headers.every(h=>d.headerPlan(ctx,h).rowTops.length===3));
  }
  const last=b.image.ops.at(-1);
  assert(last.image?.dayBoundaryOverlay,'Final image layer must be the lower day boundary');
  const painted=last.image.ops.flatMap(o=>o.image?.ops??[o]);
  assert(painted.length&&painted.every(o=>o.type==='fillRect'));
  for(const mark of painted)assert(mark.rect.height>0&&mark.rect.width>0);
  assert(!a.image.ops.at(-1).image?.dayBoundaryOverlay);

 }
 console.log('PASS: no reminder card, circle matched to measured glyph height, opaque reminder text, event tints and medium translucency, unsqueezed truncated labels, extra-large header divisions and the midnight foreground on four sizes.');
})().catch(e=>{console.error(e);process.exitCode=1});
