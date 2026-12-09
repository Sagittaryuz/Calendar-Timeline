
const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const probe=s=>compile(s.replace('return {temporal:', 'return {selected:selectedItems,edges:selectedItems.filter(i=>i.isOverflow).map(i=>({left:timeToX(i.overflowDayStart)+timelineDayBoundaryGap(),right:timeToX(i.overflowDayEnd)-timelineDayBoundaryGap()})),temporal:'));
const at=(d,h=0)=>new Date(2026,11,d,h);
const items=(day,e,l,a)=>[
 ...Array.from({length:e},(_,i)=>({kind:'event',identifier:'e'+day+'-'+i,title:'EVENT '+i,start:at(day,21),end:at(day,23),color:'#2277EE'})),
 ...Array.from({length:l},(_,i)=>({kind:'reminder',identifier:'l'+day+'-'+i,title:'REMINDER '+i,start:at(day),end:at(day+1),sourceIsAllDay:true,color:'#8844EE'})),
 ...Array.from({length:a},(_,i)=>({kind:'event',identifier:'a'+day+'-'+i,title:'BIRTHDAY '+i,start:at(day),end:at(day+1),isAllDay:true,isBirthday:true,color:'#FF00FF'})),
];
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
(async()=>{
 const {host,options}=await fixture(),render=probe(raw);
 const before=probe(cp.execFileSync('git',['show','86e6a67:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 let scenes=0;
 for(const now of [at(8),at(8,6),at(8,12),at(8,20),at(9)]){
   for(const counts of [[7,4,3],[8,0,1],[2,0,0],[6,17,12],[5,0,5]]){
     const rows=items(8,...counts),snapshot=JSON.stringify(rows);
     const model=await render(host,options(now,rows)),old=await before(host,options(now,rows));
     assert.equal(JSON.stringify(rows),snapshot);
     assert.deepEqual(model.touchSplit.charts.map(r=>[r.x,r.width]),old.touchSplit.charts.map(r=>[r.x,r.width]));
     assert.deepEqual(model.selected.filter(i=>!i.isOverflow),old.selected.filter(i=>!i.isOverflow));
     const badges=model.selected.filter(i=>i.isOverflow);
     if(+now===+at(9)||counts[0]<5){assert.equal(badges.length,0);continue;}
     const expected=[counts[0]>5?['E',counts[0]-5]:null,counts[1]?['L',counts[1]]:null,counts[2]?['A',counts[2]]:null].filter(Boolean);
     assert.deepEqual(badges.map(i=>[i.category,i.count]),expected, JSON.stringify({hour:now.getHours(),counts,midnight:model.temporal.midnightX,old:old.selected.filter(i=>i.isOverflow).map(i=>i.badgeRect)}));
     const ops=flatten(model.image);
     badges.forEach((b,i)=>{
       const r=b.badgeRect,p=badges[i-1]?.badgeRect;
       assert.equal(b.title,'+'+b.count+' '+b.category+'.');
       assert.equal(b.gridRow,4);
       assert(r.x>=Math.max(0,model.edges[i].left)-1e-6);
       assert(r.x+r.width<=model.edges[i].right+1e-6);
       if(p){near(r.width,p.width);near(r.height,p.height);near(r.y,p.y);assert(r.x>p.x+p.width);}
       const ink=ops.find(o=>o.type==='text'&&o.text===b.title);
       assert(ink?.ink.singleLine);assert.equal(ink.state.align, "center");near(ink.point.x,r.x+r.width/2);
       if(b.category==='A'){
         assert.equal(ink.ink.color,'#334155');
         assert(ops.some(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart'&&o.rect.x===r.x&&o.rect.y===r.y));
       }else{
         const fill=ops.find(o=>o.type==="translucentChart"&&o.rect.x===r.x&&o.rect.y===r.y);
         assert(fill&&fill.fill.alpha<1);
         const line=ops.find(o=>o.type==="fillRect"&&o.rect.x>r.x&&o.rect.x<r.x+5&&o.rect.y>r.y&&o.rect.y<r.y+9&&o.rect.height>r.height/2&&o.rect.width<5&&(b.category==="E"?parseInt(o.state.fill.hex.slice(0,2),16)>210:parseInt(o.state.fill.hex.slice(4,6),16)>210));
         assert(line, "The corresponding left red/blue chart accent is visible");
       }
     });
     scenes++;
   }
 }
 // A rolling window shows separate counts for each date, never across midnight.
 const both=await render(host,options(at(8,12),[...items(8,7,4,3),...items(9,0,8,2)]));
 const today=both.selected.filter(i=>i.isOverflow&&+i.overflowDayStart===+at(8));
 const tomorrow=both.selected.filter(i=>i.isOverflow&&+i.overflowDayStart===+at(9));
 assert.deepEqual(today.map(i=>i.category),['E','L','A']);
 assert(tomorrow.length>0&&tomorrow.every(i=>i.category!=='E'));
 assert(today.every(i=>i.badgeRect.x+i.badgeRect.width<=both.temporal.midnightX));
 assert(tomorrow.every(i=>i.badgeRect.x>=both.temporal.midnightX));
 console.log('PASS: '+scenes+' scenes; typed counts, matching sizes, birthday style, midnight and unchanged chart geometry');
})().catch(e=>{console.error(e);process.exitCode=1});
