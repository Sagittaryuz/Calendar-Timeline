const assert=require('node:assert/strict'),cp=require('node:child_process'),c=require('@napi-rs/canvas');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {host,d,options}=await fixture();
 const before=compile(cp.execFileSync('git',['show','ceae2b7:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'})),after=compile(raw);
 const canvas=c.createCanvas(1092,510),ctx=canvas.getContext('2d');
 for(const [width,height] of [[329,155],[364,170],[402,188],[715,332]])for(const day of [6,9,12,19]){
   const family=width>500?'extraLarge':'medium';
   const args=options(new Date(2026,11,day,8),[],{widgetFamily:family,displaySize:{width,height,family:width>500?'systemExtraLarge':'systemMedium'}});
   if(day===19)args.loadResult.holidayDates.add('2026-12-19');
   const a=await before(host,args),b=await after(host,args);
   const ops=b.image.ops,headers=ops.filter(o=>o.type==='header'),old=a.image.ops.filter(o=>o.type==='header');
   const glass=ops.findIndex(o=>o.type==='titleGlass'),rules=ops.findIndex(o=>o.type==='weekdayDividers');
   const tints=ops.slice(0,glass).filter(o=>o.type==='fillPath');
   assert.equal(tints.length,2);assert(glass<rules&&rules<ops.indexOf(headers[0]));
   assert.deepEqual(ops[glass],a.image.ops.find(o=>o.type==='titleGlass'));
   assert.deepEqual(b.touchSplit,a.touchSplit);
   assert.deepEqual(b.hourLegend,a.hourLegend);
   for(const [i,h] of headers.entries()){
     assert.deepEqual(h.frame,old[i].frame);assert.deepEqual(h.weather,old[i].weather);
     assert.equal(h.isToday,old[i].isToday);
     for(const key of ['title','word','number']){
       assert.equal(h[key].state.text.hex,i===6&&day!==19?'38E7E4':old[i][key].state.text.hex);
       if(i===6&&day===19)assert.equal(h[key].state.text.hex,'FFCC00');
     }
   }
   ctx.clearRect(0,0,1092,510);
   d.replay(ctx,tints,1092,510,1092,510,()=>null);
   const shared=headers[0].shared,step=(shared.weekFrameRight-shared.weekFrameLeft)/7;
   for(const [j,index] of [0,6].entries()){
     const op=tints[j],r=headers[index].frame;
     assert.equal(op.state.fill.hex,j?'38E7E4':'F7114E');
     assert.equal(op.state.fill.alpha,.09);
     const l=Math.max(r.x,shared.weekFrameLeft+index*step+(j?ops[rules].width/2:0));
     const end=Math.min(r.x+r.width,shared.weekFrameLeft+(index+1)*step-(j?0:ops[rules].width/2));
     for(const [,x,y] of op.path)if(x!==undefined){
       assert(x>=l-1e-6&&x<=end+1e-6&&y>=r.y-1e-6&&y<=r.y+r.height+1e-6);
     }
     for(const t of [.3,.7])assert(Math.abs(ctx.getImageData((l+end)/2,r.y+r.height*t,1,1).data[3]-23)<=1);
   }
 }
 console.log('PASS: both weekend tints, Saturday holiday, glass, dividers, titles, weather and touch geometry in 16 scenes');
})().catch(e=>{console.error(e);process.exitCode=1});
