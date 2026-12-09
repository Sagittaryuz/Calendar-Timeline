const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const src='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const baseline='d26f71a';
// Keep the historical geometry test independent of the newer color scale.
const oldColors=cp.execFileSync('git',['show','665ce91:' + src],{encoding:'utf8'});
function withHistoricalSolarColors(source){
  for(const name of ['timelineAstroPalette','daylightHourColor']){
    const start='function '+name+'(';
    const block=s=>s.slice(s.indexOf(start),s.indexOf('\n}',s.indexOf(start))+2);
    source=source.replace(block(source),block(oldColors));
  }
  return source;
}
const probe=s=>compile(s.replace('return {temporal:', 'return {solar:solarLineY(),riseTop:0,visualTop:typeof upperDaylightGlowTopY==="function"?CANVAS.timelineTop+upperDaylightGlowTopY():CANVAS.timelineTop,step:scaleVertical(1),glowEnd:thermalBandBottomY(),temporal:'));
(async()=>{
 const {host,options}=await fixture();
 const before=probe(cp.execFileSync('git',['show',baseline+':'+src],{encoding:'utf8'})),after=probe(withHistoricalSolarColors(raw));
 process.env.TZ='America/Sao_Paulo';
 let overlays=0;
 for(const [h,family] of [[0,'medium'],[6,'medium'],[13,'medium'],[20,'large']]){
   const now=new Date(2026,11,8,h),o=options(now,[],{astronomy:{latitude:-17.85,longitude:-51.74},widgetFamily:family});
   const a=await after(host,o),b=await before(host,o);
   const rise=o=>o.type==='fillRect'&&o.state?.fill?.hex==='FFD000'&&o.rect.y>=a.riseTop-1e-7&&o.rect.y<a.solar+a.step-1e-7;
   const [base1,front1]=a.image.ops.filter(o=>o.type==='image'&&o.image.ops);
   const [base0,front0]=b.image.ops.filter(o=>o.type==='image'&&o.image.ops);
   assert.deepEqual(front1,front0,'No sun, weather, text or stroke is changed in the foreground');
   const paint=layer=>flatten(layer.image).filter(o=>!o.image?.ops);
   const newOps=paint(base1),oldOps=paint(base0);
   const full=o=>o.type==='fillRect'&&o.state?.fill?.hex==='FFD000';
   const extra=newOps.filter(full);
   if(h===13){
     const previous=probe(cp.execFileSync('git',['show','d69841d:'+src],{encoding:'utf8'}));
     const old=await previous(host,o);
     const [oldBase]=old.image.ops.filter(o=>o.type==='image'&&o.image.ops);
     const oldPaint=paint(oldBase).filter(full);
     const y=oldPaint.find(o=>o.rect.y>old.solar+old.step+2).rect.y;
     const oldRow=oldPaint.filter(o=>o.rect.y===y);
     assert(oldRow.some((o,i)=>i>0&&oldRow[i-1].rect.x+oldRow[i-1].rect.width>o.rect.x+.5),
       '0.3.114 reproduces the extra stacked width below the astros');
   }
   const sample=extra.find(o=>o.rect.y===0&&o.rect.x>a.image.size.width*.15&&o.rect.x<a.image.size.width*.75);
   assert(sample);
   const rows=extra.filter(o=>o.rect.x===sample.rect.x&&o.rect.width===sample.rect.width);
   assert(rows.length>2);
   assert(Math.abs(rows.at(-1).rect.y+rows.at(-1).rect.height-a.glowEnd)<1e-7);
   for(let i=1;i<rows.length;i++){
     const [prev,next]=[rows[i-1],rows[i]];
     assert(Math.abs(prev.rect.y+prev.rect.height-next.rect.y)<1e-7,'No horizontal hole or double-painted row');
     assert(Math.abs(prev.state.fill.alpha-next.state.fill.alpha)<.025,'Adjacent opacity is continuous across the astros');
   }
   const byRow=Map.groupBy(extra,o=>o.rect.y);
   for(const row of byRow.values())for(let i=1;i<row.length;i++)
     assert(row[i-1].rect.x+row[i-1].rect.width<=row[i].rect.x+1e-7,'Adjacent strips cannot double-paint');
   assert(extra.length>0);assert(oldOps.every(o=>!rise(o)));overlays+=extra.length;
   assert(Math.abs(Math.min(...extra.map(o=>o.rect.y))-a.riseTop)<1e-7);
   assert(extra.every(o=>o.rect.height<=1&&o.state.fill.alpha<.15),'No thick opaque stroke introduced');
   const shade=a.image.ops.find(o=>o.type==='weekdayShade');
   const extension=a.image.ops.filter(o=>o.type==='fillRect'&&o.state.fill.hex==='FFD000');
   assert(extension.length>0);
   assert(Math.abs(Math.min(...extension.map(o=>o.rect.y))-a.visualTop)<1e-7);
   assert(Math.abs(a.visualTop-shade.rect.height)<1e-7);
   const dark=o=>o.type==='fillRect'&&o.state?.fill?.hex==='030406';
   const night=a.image.ops.filter(dark);
   assert(night.length>0&&Math.abs(Math.min(...night.map(o=>o.rect.y))-a.visualTop)<1e-7);
   for(const [light,black] of [[extension,night],[extra,newOps.filter(dark)]]){
     const darkByRow=new Map();
     for(const o of black){const row=darkByRow.get(o.rect.y)??[];row.push(o.rect);darkByRow.set(o.rect.y,row);}
     for(const {rect:r} of light)for(const b of darkByRow.get(r.y)??[])
       assert(r.x+r.width<=b.x+1e-7||b.x+b.width<=r.x+1e-7,'Day and night colors must not overlap in the fade');
   }
   assert(Math.abs(Math.max(...extension.map(o=>o.rect.y+o.rect.height))-base1.rect.y)<1e-7);
   assert(extension.every(o=>o.rect.x>=0&&o.rect.x+o.rect.width<=a.image.size.width+1e-7));
   const stable=newOps.filter(o=>!full(o)&&!(o.type==='fillRect'&&o.state?.fill?.hex==='030406'));
   const oldStable=oldOps.filter(o=>!full(o));
   assert.equal(stable.length,oldStable.length);
   // Midnight has an independent style regression against the current release.
   const stripGuideStyle=o=>o.type==='fillRect'&&o.state?.fill?.hex==='AEB8C5'
     ? {...o,rect:{...o.rect,x:0,width:0},state:{...o.state,fill:{...o.state.fill,alpha:0}}}:o;
   for(let i=0;i<stable.length;i++)assert.equal(JSON.stringify(stripGuideStyle(stable[i])),
     JSON.stringify(stripGuideStyle(oldStable[i])),'Stable painted operation '+i);
   assert.deepEqual(a.touchSplit,b.touchSplit);
 }
 console.log(JSON.stringify({scenes:4,overlays,gradient:'continuous across all rows',weather:'unchanged',touch:'unchanged',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
