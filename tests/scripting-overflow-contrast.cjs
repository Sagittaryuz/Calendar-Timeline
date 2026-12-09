const assert=require('node:assert/strict');
const {fixture,compile,flatten}=require('./scripting-rolling.cjs');
// Historical comparison for the solid, untyped badge before typed capsules.
const raw=require('node:child_process').execFileSync('git',['show','86e6a67:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
process.env.TZ='America/Sao_Paulo';
const probe=s=>compile(s.replace('return {temporal:', 'return {markers:selectedItems.filter(x=>x.isOverflow),temporal:'));
const luma=hex=>hex.match(/.{2}/g).reduce((sum,x,i)=>{
  const s=parseInt(x,16)/255;return sum+(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
},0);
(async()=>{
  const {host,options}=await fixture();
  // Isolate the retained badge style from later changes to timeline duration.
  const before=probe(raw.replace('Color("#3D4858")','Color("#313A47")').replace(
    '{color:"#FFFFFF", overflowOutline:"#11151C"','{color:"#F1F4F8", overflowOutline:"#11151C"'));
  const after=probe(raw);
  const rows=(n,day)=>Array.from({length:n},(_,i)=>({kind:'reminder',identifier:day+'-'+i,title:'SYNTHETIC TASK '+i,start:new Date(2026,11,8+day),end:new Date(2026,11,9+day),sourceIsAllDay:true,color:'#0088FF'}));
  const ink=o=>o.type==='text'&&o.ink?.overflowRight&&/^\+\d+$/.test(o.text);
  const badgeFill=(o,fill)=>['fillEllipse','fillRect'].includes(o.type)&&o.state.fill?.hex===fill;
  const fillGeometry=o=>({type:o.type,rect:o.rect,alpha:o.state.fill.alpha});
  let scenes=0,badges=0;
  for(const h of [0,9,13,20,23])for(const n of [5,6,8,20]){
    const o=options(new Date(2026,11,8,h),[...rows(n,0),...rows(n===8?11:0,1)]);
    const a=await after(host,o),b=await before(host,o),ops=flatten(a.image),old=flatten(b.image);
    assert.deepEqual(a.markers,b.markers);
    assert.deepEqual(a.touchSplit,b.touchSplit);
    assert.deepEqual(a.temporal,b.temporal);
    assert.deepEqual(ops.filter(o=>o.type==='titleGlass'),old.filter(o=>o.type==='titleGlass'),'Badge styling does not affect the 24h lens');
    const fills=ops.filter(o=>badgeFill(o,'3D4858'));
    assert.deepEqual(fills.map(fillGeometry),old.filter(o=>badgeFill(o,'313A47')).map(fillGeometry),'Solid badge footprint and opacity unchanged');
    assert.equal(fills.length,a.markers.length*6);
    const inks=ops.filter(ink),oldInks=old.filter(ink);
    assert.equal(inks.length,a.markers.length);
    for(const [i,o] of inks.entries()){
      const prev=oldInks[i];assert.equal(o.text,prev.text);assert.deepEqual(o.rect,prev.rect);
      assert.deepEqual(o.state.font,prev.state.font);
      assert.equal(o.ink.color,'#FFFFFF');assert(a.markers[i].gridRow===4);
      assert(ops.indexOf(fills[i*6+5])<ops.indexOf(o));
      badges++;
    }
    scenes++;
  }
  const ratio=1.05/(luma('3D4858')+.05);
  assert(ratio>=9&&luma('3D4858')>luma('313A47'));
  console.log(JSON.stringify({scenes,badges,inkContrast:ratio.toFixed(2)+':1',window:'unchanged',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
