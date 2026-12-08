// Badge glass changes only the material: same rows, geometry, counts and ink.
const assert=require('node:assert/strict'), cp=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const source='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const probe=s=>compile(s.replace('return {temporal:', 'return {markers:selectedItems.filter(x=>x.isOverflow),temporal:'));
(async()=>{
  const {d,host,options}=await fixture();
  const before=probe(cp.execFileSync('git',['show','3924c8a:'+source],{encoding:'utf8'})),after=probe(raw);
  const rows=(n,day)=>Array.from({length:n},(_,i)=>({kind:'reminder',identifier:day+'-'+i,title:'SYNTHETIC TASK '+i,start:new Date(2026,11,8+day),end:new Date(2026,11,9+day),sourceIsAllDay:true,color:'#0088FF'}));
  let badge,scenes=0;
  for(const h of [0,9,13,20,23])for(const n of [2,5,6,8,20]){
    const o=options(new Date(2026,11,8,h),[...rows(n,0),...rows(n===8?11:0,1)]);
    const a=await after(host,o),b=await before(host,o),ops=flatten(a.image),old=flatten(b.image);
    assert.deepEqual(a.markers,b.markers);
    assert.deepEqual(a.touchSplit,b.touchSplit);
    assert.deepEqual(a.temporal,b.temporal);
    const mats=ops.filter(o=>o.type==='titleGlass'&&o.contrastScrim);
    assert.equal(mats.length,a.markers.length);
    const ink=o=>o.type==='text'&&o.ink?.overflowRight&&/^\+\d+$/.test(o.text);
    assert.deepEqual(ops.filter(ink),old.filter(ink));
    for(const [i,mat] of mats.entries()){
      assert.equal(mat.backdrop,undefined,'Do not replace chart pixels with the header bitmap');
      assert.deepEqual(mat.rect,a.markers[i].badgeRect);
      assert.equal(a.markers[i].gridRow,4);
      assert(ops.indexOf(mat)<ops.indexOf(ops.filter(ink)[i]),'Ink appears in front of the glass');
      badge=mat;
    }
    scenes++;
  }
  function pixel(fill,gradient=true) {
    const {x,y,width,height}=badge.rect;
    const surface=createCanvas(200,80), c=surface.getContext('2d');
    c.fillStyle=fill;c.fillRect(0,0,200,80);
    c.translate(4-x,4-y);
    const ctx=gradient?c:new Proxy(c,{get(o,k){if(k==='createLinearGradient')return undefined;const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=v;return true;}});
    d.replay(ctx,[badge],200,80,200,80,()=>null);
    return {inside:[...c.getImageData(Math.round(width/2)+4,Math.round(height/2)+4,1,1).data],outside:[...c.getImageData(1,1,1,1).data]};
  }
  const red=pixel('#dd2243'),blue=pixel('#2255bb'),fallback=pixel('#dd2243',false);
  assert.deepEqual(red.outside,[221,34,67,255]);assert.deepEqual(blue.outside,[34,85,187,255]);
  assert.notDeepEqual(red.inside,blue.inside,'Different chart colors remain visibly different through glass');
  assert(red.inside[0]<221&&blue.inside[2]<187,'Scrim moderates bright background');
  assert.notDeepEqual(fallback.inside,fallback.outside,'Older Canvas keeps glass material without gradient');
  console.log('PASS 0.3.99: '+scenes+' scenes; last-row badge geometry/ink unchanged, translucent pixel test, fallback, no device claim');
})().catch(e=>{console.error(e);process.exitCode=1;});
