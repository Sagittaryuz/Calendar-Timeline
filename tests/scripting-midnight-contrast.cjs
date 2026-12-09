const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const src='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const {withHistoricalSolarColors}=require('./scripting-solar-geometry-fixture.cjs');
const probe=s=>compile(s.replace('return {temporal:', 'return {solar:solarLineY(),eventWidth:typeof timelineEventStartLineWidth === "function"?timelineEventStartLineWidth():scaleVertical(4),temporal:'));
(async()=>{
 const {host,options}=await fixture();
 // Keep this comparison scoped to the midnight guide, not the upper solar glow.
 const omitUpperGlow=s=>s.replace(/function drawUpper(?:DaylightGlow|Atmosphere)\([^\n]*\) \{/, '$& return;');
 const before=probe(omitUpperGlow(cp.execFileSync('git',['show','473f1d0:'+src],{encoding:'utf8'})));
 const after=probe(omitUpperGlow(withHistoricalSolarColors(cp.execFileSync('git',['show','ae6a384:'+src],{encoding:'utf8'}))));
 let guides=0;
 for(const tz of ['America/Sao_Paulo','America/New_York']){
  process.env.TZ=tz;
  for(const date of [new Date(2026,2,8,6),new Date(2026,9,31,23,58),new Date(2026,10,1,18),new Date(2026,11,31,13),new Date(2026,11,8,22)]){
   const start=new Date(+date+40*60*1000),end=new Date(+start+60*60*1000);
   const o=options(date,[{kind:'event',identifier:'contrast-demo',title:'Demo event',color:'#C52B83',start,end}]);
   const a=await after(host,o),b=await before(host,o);
   const guide=o=>o.type==='fillRect'&&o.state.fill.hex==='AEB8C5';
   const newOps=flatten(a.image).filter(guide),oldOps=flatten(b.image).filter(guide);
   assert.deepEqual(newOps.map(o=>[o.rect.y,o.rect.height]),oldOps.map(o=>[o.rect.y,o.rect.height]));
   assert(flatten(a.image).some(o=>o.type==='fillRect'&&o.state.fill.hex==='C52B83'&&o.state.fill.alpha===1&&o.rect.width===a.eventWidth),'Probe draws a visible event line at the shared width');
   for(const op of newOps){
    assert.equal(op.rect.y,a.solar);assert(Number.isInteger(op.rect.x));
    assert.equal(op.state.fill.alpha,.64);assert.equal(op.rect.width,a.eventWidth);
    assert(Math.abs(op.rect.x+op.rect.width/2-a.temporal.midnightX)<=.5+1e-8);
    guides++;
   }
   assert(oldOps.every(o=>o.state.fill.alpha===.51&&o.rect.width===2));
   const norm=i=>JSON.stringify({...i,ops:i.ops.filter(op=>op.type!=='weekdayShade' && op.type!=='weekdayDividers')},(k,v)=>k==='ops'&&Array.isArray(v)?v.filter(o=>!(o.type==='fillRect'&&o.state?.fill?.hex==='FFD000')):v?.type==='fillRect'&&v.state.fill.hex==='AEB8C5'?{...v,rect:{...v.rect,x:0,width:0},state:{...v.state,fill:{...v.state.fill,alpha:0}}}:v);
   assert.equal(norm(a.image),norm(b.image),'Only midnight guide width, snapping and opacity change');
   assert.deepEqual(a.touchSplit,b.touchSplit);
  }
 }
 assert(guides>=8);
 console.log(JSON.stringify({scenes:10,guides,width:'same as event',opacity:[.51,.64],alignment:'within 0.5 canvas pixel',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
