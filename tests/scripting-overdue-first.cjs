const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(d,h=0)=>new Date(2026,11,d,h);
const probe=s=>compile(s.replace('options.loadResult??loadWindow()', 'loadLiveWindow()')
 .replace('return {temporal:', 'return {prepared:preparedItems,chosen:selectedItems,loadError:loadResult.error,temporal:'));
const task=(id,d,h)=>({identifier:id,title:id,dueDate:d?at(d,h):null,dueDateIncludesTime:h!==undefined,
 calendar:{title:'TEST',color:{hex:'20B7A5'}}});
(async()=>{
 const {host,options}=await fixture(),now=at(9,9);
 const old=probe(cp.execFileSync('git',['show','350ebc5:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'})),next=probe(raw);
 async function run(render,tasks,n=0){
   const events=Array.from({length:n},(_,i)=>({title:'EVENT'+i,identifier:'event'+i,startDate:at(9,10),endDate:at(9,21),calendar:{title:'TEST'}}));
   const pending=tasks.filter(t=>!t.isCompleted);
   const today=pending.filter(t=>t.dueDate>=at(9)&&t.dueDate<at(10));
   const stub={...host,CalendarEvent:{between:async()=>events,today:async()=>events},
     Reminder:{incompleteDueBetween:async()=>today,incompleteDueToday:async()=>today,scheduled:async()=>pending}};
   const snapshot=JSON.stringify(tasks);
   const model=await render(stub,options(now,[],{widgetFamily:'medium',displaySize:{width:364,height:170,family:'systemMedium'}}));
   assert(!model.loadError,model.loadError);
   assert.equal(JSON.stringify(tasks),snapshot);
   return model;
 }
 const ids=m=>m.chosen.filter(t=>t.kind==='reminder').map(t=>t.identifier);
 const badges=m=>m.chosen.filter(t=>t.isOverflow).map(t=>t.title);
 const pair=[task('FUTURE',9,15),task('LATE',8)];
 const baseline=await run(old,pair,4),limited=await run(next,pair,4);
 assert.deepEqual(ids(baseline),['FUTURE']);
 assert.deepEqual(ids(limited),['LATE']);
 assert.deepEqual(badges(limited),['+1 L.']);
 const events=m=>m.chosen.filter(t=>t.kind==='event');
 assert.deepEqual(events(limited),events(baseline));
 const ink=m=>flatten(m.image).filter(o=>o.type==='text');
 assert(ink(limited).some(o=>o.text==='!! LATE'));
 assert(!ink(limited).some(o=>o.text==='FUTURE'));
 const mix=[task('TODAY',9),...pair,task('PAST',8,13),task('EARLY',9,10),
   task('UNDATED'),{...task('DONE',7),isCompleted:true}];
 const before=await run(old,mix),after=await run(next,mix);
 assert.deepEqual(after.prepared,before.prepared);
 assert.deepEqual(ids(after),['PAST','LATE','EARLY','FUTURE','TODAY']);
 assert.deepEqual(after.chosen.map(t=>t.gridRow),[0,1,2,3,4]);
 assert.deepEqual(after.chosen.map(t=>t.isOverdue),[true,true,false,false,false]);
 assert.deepEqual(badges(after),[]);
 const row=(m,id)=>ink(m).find(o=>o.text.endsWith(id)).rect;
 for(const id of ids(after)){
   assert.equal(row(after,id).x,row(before,id).x,'horizontal time anchor '+id);
   assert.equal(+after.chosen.find(t=>t.identifier===id).start,+before.chosen.find(t=>t.identifier===id).start);
 }
 assert(row(after,'LATE').y<row(after,'EARLY').y);
 assert.equal(+after.chosen[3].start,+at(9,15));
 const tied=[task('B',8),task('A',8),task('D',9,14),task('C',9,14)];
 assert.deepEqual(ids(await run(next,tied)),['B','A','D','C']);
 const tieLimit=await run(next,tied,4);
 assert.deepEqual(ids(tieLimit),['B']);
 assert.deepEqual(badges(tieLimit),['+3 L.']);
 const regular=[task('DAY',9),task('D',9,14),task('C',9,14),task('MORNING',9,8)];
 assert.deepEqual((await run(next,regular)).chosen,(await run(old,regular)).chosen);
 const full=await run(next,pair,5);
 assert.deepEqual(ids(full),[]);
 assert.deepEqual(badges(full),['+2 L.']);
 console.log('PASS: overdue first in visible rows and final slot, stable ties, timed positions, incomplete-only source, undated, events and +n');
})().catch(e=>{console.error(e);process.exitCode=1});
