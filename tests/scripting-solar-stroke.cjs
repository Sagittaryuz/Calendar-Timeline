const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const source='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
// Keep the historical geometry test independent of the newer color scale.
const oldColors=cp.execFileSync('git',['show','665ce91:' + source],{encoding:'utf8'});
function withHistoricalSolarColors(source){
  for(const name of ['timelineAstroPalette','daylightHourColor']){
    const start='function '+name+'(';
    const block=s=>s.slice(s.indexOf(start),s.indexOf('\n}',s.indexOf(start))+2);
    source=source.replace(block(source),block(oldColors));
  }
  return source;
}
const probe=s=>compile(s.replace('return {temporal:', 'return {solarY:solarLineY(),solarWidth:solarLineThickness(),temporal:'));
function visual({state,...op}){
 if(!state)return op;
 if(op.type==='text')return {...op,state:{text:state.text,font:state.font,align:state.align}};
 if(op.type.startsWith('fill'))return {...op,state:{fill:state.fill}};
 if(op.type.startsWith('stroke'))return {...op,state:{stroke:state.stroke,width:state.width}};
 return {...op,state};
}
(async()=>{
 const {host,options}=await fixture();
 const before=probe(cp.execFileSync('git',['show','180a9ef:'+source],{encoding:'utf8'})),after=probe(withHistoricalSolarColors(raw));
 let scenes=0,removed=0;
 for(const day of [6,8,12])for(const hour of [0,6,13,23]){
   const now=new Date(2026,11,day,hour),o=options(now,[],{astronomy:{latitude:-17.85,longitude:-51.74}});
   const [a,b]=await Promise.all([after(host,o),before(host,o)]);
   assert.equal(a.solarY,b.solarY);assert.equal(a.solarWidth,b.solarWidth);
   assert.deepEqual(a.touchSplit,b.touchSplit);
   assert.deepEqual(a.hourLegend,b.hourLegend);
   const layers=m=>m.image.ops.filter(o=>o.type==='image'&&o.image.ops);
   const [base,front]=layers(a),[previousBase,previousFront]=layers(b);
   const stableBase=layer=>flatten(layer.image).filter(o=>o.type!=='image'&&
     !(o.type==='fillRect'&&['FFD000','030406'].includes(o.state?.fill?.hex)))
     .map(visual).map(o=>o.state?.fill?.hex==='AEB8C5'?{...o,rect:{...o.rect,x:0,width:0},state:{fill:{hex:'AEB8C5',alpha:0}}}:o);
   assert.deepEqual(stableBase(base),stableBase(previousBase),'Preserve grid, charts and future blur independently of the background fade and midnight');
   const stripe=o=>o.type==='fillRect'&&o.state.fill.hex.toUpperCase()==='FFD000'&&o.rect.y===a.solarY&&o.rect.height===a.solarWidth;
   assert.equal(flatten(front.image).filter(stripe).length,0);
   const old=flatten(previousFront.image);
   assert(old.some(stripe),'Previous version paints daylight line');
   removed+=old.filter(stripe).length;
   assert.deepEqual(flatten(front.image).filter(o=>o.type!=='image').map(visual),old.filter(o=>o.type!=='image'&&!stripe(o)).map(visual),'Only solar strokes are removed on foreground');
   scenes++;
 }
 console.log(JSON.stringify({scenes,removed,backgroundFade:'independent test',touch:'unchanged',physicalIOS:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
