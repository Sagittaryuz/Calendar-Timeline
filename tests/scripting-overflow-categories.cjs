
const assert=require('node:assert/strict'),cp=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const probe=s=>compile(s.replace('return {temporal:', 'return {probeColors:typeof timelineOverflowCategories==="function"?timelineOverflowCategories(options.testItems??[]):[],selected:selectedItems,edges:selectedItems.filter(i=>i.isOverflow).map(i=>({left:timeToX(i.overflowDayStart)+timelineDayBoundaryGap(),right:timeToX(i.overflowDayEnd)-timelineDayBoundaryGap()})),temporal:'));
const at=(d,h=0)=>new Date(2026,11,d,h);
const items=(day,e,l,a)=>[
 ...Array.from({length:e},(_,i)=>({kind:'event',identifier:'e'+day+'-'+i,title:'EVENT '+i,start:at(day,21),end:at(day,23),color:i===5?'#FF8800':'#2277EE'})),
 ...Array.from({length:l},(_,i)=>({kind:'reminder',identifier:'l'+day+'-'+i,title:'REMINDER '+i,start:at(day),end:at(day+1),sourceIsAllDay:true,color:'#8844EE'})),
 ...Array.from({length:a},(_,i)=>({kind:'event',identifier:'a'+day+'-'+i,title:'BIRTHDAY '+i,start:at(day),end:at(day+1),isAllDay:true,isBirthday:true,color:'#FF00FF'})),
];
const lum=hex=>hex.match(/[a-f0-9]{2}/gi).map(c=>parseInt(c,16)/255)
 .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
(async()=>{
 const {d,host,options}=await fixture(),render=probe(raw);
 const before=probe(cp.execFileSync('git',['show','609922f:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 let scenes=0;
 for(const now of [at(8),at(8,6),at(8,12),at(8,20),at(9)]){
   for(const counts of [[7,4,3],[8,0,1],[2,0,0],[6,17,12],[5,0,5]]){
     const rows=items(8,...counts),snapshot=JSON.stringify(rows);
     const model=await render(host,options(now,rows)),old=await before(host,options(now,rows));
     assert.equal(JSON.stringify(rows),snapshot);
     assert.deepEqual(model.touchSplit,old.touchSplit);
     assert.deepEqual(model.selected.filter(i=>!i.isOverflow),old.selected.filter(i=>!i.isOverflow));
     const badges=model.selected.filter(i=>i.isOverflow);
     if(+now===+at(9)||counts[0]<5){assert.equal(badges.length,0);continue;}
     const expected=[counts[0]>5?['E',counts[0]-5]:null,counts[1]?['L',counts[1]]:null,counts[2]?['A',counts[2]]:null].filter(Boolean);
     assert.deepEqual(badges.map(i=>[i.category,i.count]),expected, JSON.stringify({hour:now.getHours(),counts,midnight:model.temporal.midnightX,old:old.selected.filter(i=>i.isOverflow).map(i=>i.badgeRect)}));
     const previous=old.selected.filter(i=>i.isOverflow);
     if(previous.length)assert.deepEqual(badges.map(b=>b.badgeRect),previous.map(b=>b.badgeRect));
     const ops=model.image.ops.at(-1).image.ops;
     assert.equal(ops.filter(o=>o.type==='fillRect').length,badges.length);
     assert(!ops.some(o=>o.type==='translucentChart'));
     assert.deepEqual(ops.slice(-badges.length).map(o=>o.text),badges.map(b=>b.title));
     badges.forEach((b,i)=>{
       const r=b.badgeRect,p=badges[i-1]?.badgeRect;
       assert.equal(b.title,'+'+b.count+' '+b.category+'.');
       assert.equal(b.gridRow,4);
       assert(r.x>=Math.max(0,model.edges[i].left)-1e-6);
       assert(r.x+r.width<=model.edges[i].right+1e-6);
       if(p){near(r.width,p.width);near(r.height,p.height);assert(r.x>p.x+p.width||r.y>p.y+p.height);}
       const ink=ops.find(o=>o.type==='text'&&o.text===b.title);
       assert(ink?.ink.singleLine);assert.equal(ink.state.align, "center");near(ink.point.x,r.x+r.width/2);
       if(b.category==='A'){
         assert.equal(ink.ink.color,'#334155');
         assert(ops.some(o=>o.type==='rainbowFrame'&&o.role==='birthday-overflow'&&o.radius===0&&o.rect.x===r.x&&o.rect.y===r.y));
       }else{
         const fill=ops.find(o=>o.type==='fillRect'&&o.rect.x===r.x&&o.rect.y===r.y);
         assert.deepEqual(fill.rect,r);
         assert.equal(fill.state.fill.hex,b.category==='L'?'20B7A5':'FF8989');
         assert.equal(fill.state.fill.alpha,1);
         assert.equal(ink.ink.color,'#11151C');
         assert((lum(fill.state.fill.hex)+.05)/(lum(ink.ink.color)+.05)>7);
         assert.deepEqual(b.colorRuns,b.category==="E"?[{color:"#FF8800",count:1},...(b.count>1?[{color:"#2277EE",count:b.count-1}]:[])]:[{color:"#8844EE",count:b.count}]);
       }
     });
     scenes++;
   }
 }
 // Replay the last layer at native canvas coordinates over contrasting chart ink.
 for(const [width,height] of [[329,155],[364,170],[402,186]])for(const hour of [12,21,22]){
   const rows=items(8,7,4,3);
   const args=options(at(8,hour),rows,{displaySize:{width,height,family:'systemMedium'},widgetFamily:'medium'});
   const model=await render(host,args),old=await before(host,args);
   assert.deepEqual(model.touchSplit,old.touchSplit);
   const badges=model.selected.filter(i=>i.isOverflow);
   assert.deepEqual(badges.map(b=>b.title),['+2 E.','+4 L.','+3 A.']);
   const layer=model.image.ops.at(-1),ops=layer.image.ops;
   assert.deepEqual(layer.rect,model.image.ops.at(-2).rect);
   assert.equal(flatten(model.image).filter(o=>o.ink?.singleLine).length,3);
   const w=Math.ceil(layer.rect.width),h=Math.ceil(layer.rect.height);
   function replay(backdrop){
     const ctx=createCanvas(w,h).getContext('2d'),labels=[];
     ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
     const proxy=new Proxy(ctx,{
       set(t,k,v){t[k]=k==='font'?(v.size??v)+'px Arial':v;return true;},
       get(t,k){
         if(k==='fillText')return (text,x,y)=>{
           const r=badges[labels.length].badgeRect,m=t.measureText(text),tr=t.getTransform();
           assert(tr.e+tr.a*(x-m.actualBoundingBoxLeft)>=r.x);
           assert(tr.e+tr.a*(x+m.actualBoundingBoxRight)<=r.x+r.width);
           assert(tr.f+tr.d*(y-m.actualBoundingBoxAscent)>=r.y);
           assert(tr.f+tr.d*(y+m.actualBoundingBoxDescent)<=r.y+r.height);
           labels.push(text);t.fillText(text,x,y);
         };
         return typeof t[k]==='function'?t[k].bind(t):t[k];
       }
     });
     d.replay(proxy,ops,w,h,w,h,()=>null);
     assert.deepEqual(labels,badges.map(b=>b.title));
     return badges.map(({badgeRect:r})=>{
       assert(r.x>=0&&r.y>=0&&r.x+r.width<=layer.rect.width&&r.y+r.height<=layer.rect.height);
       return ctx.getImageData(Math.ceil(r.x)+1,Math.ceil(r.y)+1,Math.floor(r.width)-3,Math.floor(r.height)-3).data;
     });
   }
   assert.deepEqual(replay('#FFFFFF'),replay('#000000'));
 }
 console.log('Contrast L/E:', ['20B7A5','FF8989'].map(c=>((lum(c)+.05)/(lum('11151C')+.05)).toFixed(2)));
 // A rolling window shows separate counts for each date, never across midnight.
 const both=await render(host,options(at(8,12),[...items(8,7,4,3),...items(9,0,8,2)]));
 const today=both.selected.filter(i=>i.isOverflow&&+i.overflowDayStart===+at(8));
 const tomorrow=both.selected.filter(i=>i.isOverflow&&+i.overflowDayStart===+at(9));
 assert.deepEqual(today.map(i=>i.category),['E','L','A']);
 assert(tomorrow.length>0&&tomorrow.every(i=>i.category!=='E'));
 assert(today.every(i=>i.badgeRect.x+i.badgeRect.width<=both.temporal.midnightX));
 assert(tomorrow.every(i=>i.badgeRect.x>=both.temporal.midnightX));
 const entry=(kind,h,color,extra={})=>({kind,color,start:at(8,h),end:at(8,h+1),...extra});
 const typed=(await render(host,options(at(8),[],{testItems:[
   entry("event",18,"#0000FF"),entry("event",8,"#FF8800"),entry("event",10,"#ff8800"),
   entry("reminder",18,"#00FF00"),entry("reminder",15,"#1111FF"),
   entry("reminder",15,"#FF8800",{overflowScheduledAt:+at(8,9)}),
   entry("reminder",22,"#1111FF"),entry("event",12,"#FF33DD",{isBirthday:true}),
 ]}))).probeColors;
 assert.deepEqual(typed.map(t=>[t.category,t.colorRuns]),[
   ["E",[{color:"#FF8800",count:2},{color:"#0000FF",count:1}]],
   ["L",[{color:"#FF8800",count:1},{color:"#1111FF",count:1},{color:"#00FF00",count:1},{color:"#1111FF",count:1}]],
   ["A",undefined],
 ],"Chronological color order, including original due for overdue and nonconsecutive repeats");
 const paint=new d.DrawContext();paint.drawTranslucentChart(new d.Rect(6,6,90,20),5,[
   {count:2,fill:new d.Color("#FF8800",0.88)},{count:1,fill:new d.Color("#0000FF",0.88)}
 ]);
 const canvas=createCanvas(110,40),ctx=canvas.getContext("2d");
 d.replay(ctx,paint.ops,110,40,110,40,()=>null);
 const px=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
 assert(px(65,16)[0]>200&&px(65,16)[2]<20&&px(66,16)[2]>200&&px(66,16)[0]<20,
   "Same colors occupy proportional space with a hard edge at two thirds");
 assert(px(30,16)[3]>210&&px(30,16)[3]<245&&px(80,16)[3]>210&&px(80,16)[3]<245);
 assert.equal(px(6,6)[3],0,"Color bands stay inside rounded corners");
 console.log('PASS: '+scenes+' scenes; count, chronology, rgba stripes, midnight and chart widths');
})().catch(e=>{console.error(e);process.exitCode=1});
