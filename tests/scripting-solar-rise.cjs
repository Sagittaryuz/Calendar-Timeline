const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const src='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const baseline='d26f71a';
const probe=s=>compile(s.replace('return {temporal:', 'return {solar:solarLineY(),riseTop:0,visualTop:typeof upperDaylightGlowTopY==="function"?CANVAS.timelineTop+upperDaylightGlowTopY():CANVAS.timelineTop,step:scaleVertical(1),temporal:'));
(async()=>{
 const {host,options}=await fixture();
 const before=probe(cp.execFileSync('git',['show',baseline+':'+src],{encoding:'utf8'})),after=probe(raw);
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
   const extra=newOps.filter(rise);
   assert(extra.length>0);assert(oldOps.every(o=>!rise(o)));overlays+=extra.length;
   assert(Math.abs(Math.min(...extra.map(o=>o.rect.y))-a.riseTop)<1e-7);
   assert(Math.abs(Math.max(...extra.map(o=>o.rect.y+o.rect.height))-(a.solar+a.step))<1e-7);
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
   const stable=newOps.filter(o=>!rise(o)&&!(o.type==='fillRect'&&o.state?.fill?.hex==='030406'));
   assert.equal(stable.length,oldOps.length);
   // Midnight has an independent style regression against the current release.
   const stripGuideStyle=o=>o.type==='fillRect'&&o.state?.fill?.hex==='AEB8C5'
     ? {...o,rect:{...o.rect,x:0,width:0},state:{...o.state,fill:{...o.state.fill,alpha:0}}}:o;
   for(let i=0;i<stable.length;i++)assert.equal(JSON.stringify(stripGuideStyle(stable[i])),
     JSON.stringify(stripGuideStyle(oldOps[i])),'Stable painted operation '+i);
   assert.deepEqual(a.touchSplit,b.touchSplit);
 }
 console.log(JSON.stringify({scenes:4,overlays,lowerGradient:'exact',weather:'unchanged',touch:'unchanged',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
