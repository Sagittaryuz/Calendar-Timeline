const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const src='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const probe=s=>compile(s.replace('return {temporal:', 'return {solar:solarLineY(),temporal:'));
(async()=>{
 const {host,options}=await fixture();
 const before=probe(cp.execFileSync('git',['show','b049a31:'+src],{encoding:'utf8'})),after=probe(raw.replace("      drawUpperDaylightGlow(ctx, slice, lineY);\n", ""));
 let guides=0;
 for(const tz of ['America/Sao_Paulo','America/New_York']){
  process.env.TZ=tz;
  for(const date of [new Date(2026,2,8,6),new Date(2026,9,31,23,58),new Date(2026,10,1,18),new Date(2026,11,31,13),new Date(2026,11,8,22)]){
   const o=options(date);
   const a=await after(host,o),b=await before(host,o);
   const guide=o=>o.type==='fillRect'&&o.state.fill.hex==='AEB8C5'&&o.rect.width===2;
   const newOps=flatten(a.image).filter(guide),oldOps=flatten(b.image).filter(guide);
   assert.deepEqual(newOps.map(o=>o.rect),oldOps.map(o=>o.rect));
   for(const op of newOps){
    assert.equal(op.rect.y,a.solar);assert(Number.isInteger(op.rect.x));
    assert.equal(op.state.fill.alpha,.51);
    assert(Math.abs(op.rect.x+1-a.temporal.midnightX)<=.5+1e-8);
    guides++;
   }
   assert(oldOps.every(o=>o.state.fill.alpha===.38));
   const norm=i=>JSON.stringify(i,(_,v)=>v?.hex==='AEB8C5'&&v.alpha===.51?{...v,alpha:.38}:v);
   assert.equal(norm(a.image),norm(b.image),'Only the guide opacity changes');
   assert.deepEqual(a.touchSplit,b.touchSplit);
  }
 }
 assert(guides>=8);
 console.log(JSON.stringify({scenes:10,guides,width:2,opacity:[.38,.51],alignment:'within 0.5 canvas pixel',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
