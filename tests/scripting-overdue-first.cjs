const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(d,h=0)=>new Date(2026,11,d,h);
const probe=s=>compile(s.replace('options.loadResult??loadWindow()', 'loadLiveWindow()')
 .replace('return {temporal:', 'return {prepared:preparedItems,chosen:selectedItems,loadError:loadResult.error,temporal:'));
const task=(id,d,h)=>({identifier:id,title:id,dueDate:d?at(d,h):null,dueDateIncludesTime:h!==undefined,
 calendar:{title:'TEST',color:{hex:'20B7A5'}}});
(async()=>{
 const {host,options}=await fixture(),now=at(13,9);
 const old=probe(cp.execFileSync('git',['show','851070c:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'})),next=probe(raw);
 async function run(render,tasks,n=0,nowDate=now){
   const events=Array.from({length:n},(_,i)=>({title:'EVENT'+i,identifier:'event'+i,startDate:at(13,10),endDate:at(13,21),calendar:{title:'TEST'}}));
   const pending=tasks.filter(t=>!t.isCompleted);
   const day=nowDate.getDate();
   const today=pending.filter(t=>t.dueDate>=at(day)&&t.dueDate<at(day+1));
   const stub={...host,CalendarEvent:{between:async()=>events,today:async()=>events},
     Reminder:{incompleteDueBetween:async()=>pending.filter(t=>t.dueDate>=at(day)),incompleteDueToday:async()=>today,scheduled:async()=>pending}};
   const snapshot=JSON.stringify(tasks);
   const model=await render(stub,options(nowDate,[],{widgetFamily:'medium',displaySize:{width:364,height:170,family:'systemMedium'}}));
   assert(!model.loadError,model.loadError);
   assert.equal(JSON.stringify(tasks),snapshot);
   return model;
 }
 const ids=m=>m.chosen.filter(t=>t.kind==='reminder').map(t=>t.identifier);
 const badges=m=>m.chosen.filter(t=>t.isOverflow).map(t=>t.title);
 const work=[task('REVIEW',13),task('CALL',13),task('CHECK',13),task('VERIFY',12),task('FINAL',12)];
 const bill={...task('BILL',13),title:'Fatura mensal'};
 const sunday=[bill,...work];
 const before=await run(old,sunday,1),after=await run(next,sunday,1);
 assert.deepEqual(ids(before),['VERIFY','FINAL','BILL','REVIEW']);
 assert.deepEqual(ids(after),['BILL','REVIEW','CALL','CHECK']);
 assert.deepEqual(badges(after),['+2 L.']);
 const events=m=>m.chosen.filter(t=>t.kind==='event');
 assert.deepEqual(events(after),events(before));
 assert.deepEqual(after.prepared,before.prepared);
 const ink=flatten(after.image).filter(o=>o.type==='text');
 const y=title=>ink.find(o=>o.text===title).rect.y;
 assert(y('FATURA MENSAL')<y('REVIEW')&&y('REVIEW')<y('CALL')&&y('CALL')<y('CHECK'));
 const expanded=probe(raw.replace('maxItems: 5','maxItems: 7').replace('maxCharts: 5','maxCharts: 7'));
 assert.deepEqual(ids(await run(expanded,sunday,1)),['BILL','REVIEW','CALL','CHECK','VERIFY','FINAL']);
 const list={...task('LIST',13),calendar:{...bill.calendar,title:'Boletos'}};
 const payment={...task('PAY',13,17),title:'Pagar mensalidade'};
 const tasks=[task('A',13),task('B',13,10),list,payment,task('LATE',12),task('UNDATED'),{...bill,isCompleted:true}];
 const ordered=await run(next,tasks);
 assert.deepEqual(ids(ordered),['LIST','PAY','A','B','LATE']);
 assert.deepEqual(ordered.chosen.map(t=>t.gridRow),[0,1,2,3,4]);
 assert.equal(+ordered.chosen[1].start,+at(13,17));
 assert(ordered.chosen[4].isOverdue);
 for(const n of [3,4,5]){
   const limited=await run(next,tasks,n);
   assert.deepEqual(ids(limited),['LIST','PAY'].slice(0,5-n));
   assert.deepEqual(badges(limited),['+'+n+' L.']);
 }
 const tuesday=[task('OTHER',15),{...task('TAX',15),title:'Pagar imposto'}, {...task('COURSE',15),title:'Pagamento do curso'}];
 assert.deepEqual(ids(await run(next,tuesday,0,at(15,9))),['TAX','COURSE','OTHER']);
 const both=await run(next,[task('A',13),task('B',14),{...task('C',14),title:'Boleto'},bill],0,at(13,18));
 assert.deepEqual(ids(both),['BILL','A','C','B']);
 const lateBill={...task('PAST',12),title:'Boleto vencido'};
 assert.deepEqual(ids(await run(next,[task('Z',13),task('A',13),lateBill])),['PAST','Z','A']);
 console.log('PASS: daily financial priority, stable source order, caps, +n, events, times, overdue, undated and completed');
})().catch(e=>{console.error(e);process.exitCode=1});
