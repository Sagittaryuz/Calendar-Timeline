// Synthetic records only. Exercise the production selection and drawing engine.
const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
// Isolate carryover geometry from the diagonal overlay and the per-day display cap.
// The cap is covered in scripting-chart-limit.cjs.
const baseline=cp.execFileSync('git',['show','d0f2da1:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'})
 .replace('    await drawDiagonalWeekdayLabels(ctx);\n','');
const probe=s=>compile(s.replace('return {temporal:',
 'return {selected:selectedItems,bars:selectedItems.filter(i=>!i.isOverflow).map(i=>({id:i.identifier,row:i.gridRow,start:+timelineItemDisplayStart(i),segments:timelineItemBarSegmentsForDisplay(i)})),temporal:'));
const at=(day,h=0,m=0)=>new Date(2026,10,day,h,m);
const reminders=n=>Array.from({length:n},(_,i)=>({kind:'reminder',identifier:'r'+i,title:'SYNTHETIC PENDING TASK '+i,start:at(18),end:at(19),sourceIsAllDay:true,color:'#0088FF'}));
const event=(i=0)=>({kind:'event',identifier:'event'+i,title:'SYNTHETIC ALL DAY '+i,start:at(19),end:at(20),isAllDay:true,color:'#FF0000'});
(async()=>{
 const {host,options}=await fixture(),before=probe(baseline),after=probe(raw);
 const bad=await before(host,options(at(18,21,23),[...reminders(8),event()]));
 assert(!bad.selected.some(i=>i.identifier==='event0'),'Reproduce all-day event hidden by carryover');
 assert(bad.selected.some(i=>i.isOverflow&&i.title==='+1'));
 let scenes=0;
 for(const hour of [0,6,12,18,21.3833,23.9])for(const n of [0,3,6,8,12]){
  const now=new Date(+at(18)+hour*3600000),items=[...reminders(n),event()],saved=JSON.stringify(items);
  const m=await after(host,options(now,items));
  const e=m.selected.find(i=>i.identifier==='event0');
  if(hour>6){
   assert(e,'Upcoming all-day event retained once 06:00 is visible');
   assert.equal(+e.start,+at(19));assert.equal(+e.end,+at(20));
   const eventBar=m.bars.find(i=>i.id==='event0');
   assert.equal(eventBar.start,+at(19,6));
   assert(flatten(m.image).some(o=>o.type==='text'&&o.text==='SYNTHETIC ALL DAY 0'),'Event title painted');
   for(const r of m.selected.filter(i=>i.kind==='reminder'&&i.isPendingDayCarryover)){
    assert.equal(+r.end,+at(19,6),'No pending reminder is clipped by a next-day all-day chart');
    const bar=m.bars.find(i=>i.id===r.identifier);
    if(r.gridRow===e.gridRow)
     assert(bar.segments.at(-1).x+bar.segments.at(-1).width<=eventBar.segments[0].x+1e-7,
       'Bars occupying the same lane do not intersect at 06:00');
   }
  } else {
   assert(!e,'An all-day chart outside the display window does not consume a lane');
  }
  assert.equal(JSON.stringify(items),saved,'No source event/reminder mutation');
  const visible=m.selected.filter(i=>!i.isOverflow);
  assert(visible.filter(i=>i.start.getDate()===18).length<=5,'Carryover does not create a sixth chart for its source day');
  scenes++;
 }
 for(const count of [2,3]){
  const m=await after(host,options(at(18,21),[...reminders(5-count),...Array.from({length:count},(_,i)=>event(i))]));
  assert.equal(m.selected.filter(i=>i.identifier?.startsWith('event')).length,count);
 }
 // Main screenshot regression, with a long title in the occupied shared lane.
 const longReminders=reminders(5).map(r=>({...r,title:r.title+' LONG TITLE'.repeat(15)}));
 const birthday={...event(),identifier:'cake',title:'TEST BIRTHDAY',isBirthday:true};
 const timed={...event(),identifier:'meeting',title:'TEST MEETING',start:at(19,11),end:at(19,12),isAllDay:false};
 const screenshot=await after(host,options(at(18,15,1),[...longReminders,birthday,timed]));
 const cake=screenshot.bars.find(i=>i.id.startsWith('birthday-group'));
 const meeting=screenshot.bars.find(i=>i.id==='meeting');
 assert.equal(cake.start,+at(19,6),'Birthday starts at 06:00');
 assert.equal(meeting.start,+at(19,11),'Timed chart keeps its actual time');
 for(const r of screenshot.selected.filter(i=>i.kind==='reminder'))
  assert.equal(+r.end,+at(19,6),'All five pending reminders reach 06:00');
 const shared=screenshot.selected.find(i=>i.kind==='reminder'&&i.gridRow===cake.row);
 const sharedCake=screenshot.selected.find(i=>i.identifier===cake.id);
 assert(shared&&sharedCake);
 assert.equal(sharedCake.birthdayContentStartX,undefined);
 assert.equal(shared.titleOverflowRight,undefined,"Birthday must not clip the preceding label");
 const ops=flatten(screenshot.image);
 const frame=ops.find(o=>o.type==="rainbowFrame"&&o.role==="birthday-chart");
 const icon=ops.find(o=>o.type==="rainbowFrame"&&o.role==="birthday-cake");
 const sharedLabel=ops.find(o=>o.type==="text"&&o.text===shared.title);
 const birthdayLabel=ops.find(o=>o.type==="birthdayTitle");
 assert(frame&&icon&&sharedLabel&&birthdayLabel);
 assert(icon.rect.x-frame.rect.x<10,"Cake and title start at the normal inset");
 assert(ops.indexOf(frame)<ops.indexOf(sharedLabel)&&ops.indexOf(sharedLabel)<ops.indexOf(birthdayLabel),
   "Frame below both labels; birthday label drawn over reminder overflow");
 // The visual end of ordinary all-day events (and birthdays) reaches
 // next-day 06:00 without modifying the saved civil dates or timed events.
 for(const hour of [8,12,18,23]) {
  const today={...event(1),start:at(18),end:at(19)};
  const todayCake={...birthday,start:at(18),end:at(19)};
  const now=at(18,hour);
  const current=await after(host,options(now,[today,todayCake,event(2),timed]));
  const ends=current.selected.filter(i=>i.identifier==='event1'||i.identifier.startsWith('birthday-group'));
  assert.equal(ends.length,2);
  for(const i of ends) {
   assert.equal(+i.end,+at(19,6),'Today all-day chart reaches 06:00');
   assert.equal(i.pendingDayCarryoverOriginalEnd,+at(19));
   const bar=current.bars.find(b=>b.id===i.identifier);
   assert.equal(bar.segments.length,1,'All-day carryover does not break at midnight');
  }
  assert.equal(+today.end,+at(19));assert.equal(+todayCake.end,+at(19));
 }
 const staticModel=await after(host,options(at(18,15),[event()],{focusDate:+at(19),rolling:false}));
 assert.equal(staticModel.bars.find(i=>i.id==='event0').start,+at(19),'A selected civil day keeps its all-day start');
 // Never reclaim a real overnight event to display another record.
 const real=Array.from({length:4},(_,i)=>({kind:'event',identifier:'night'+i,title:'SYNTHETIC OVERNIGHT '+i,start:at(18,20),end:at(19,8),color:'#00AAFF'}));
 const m=await after(host,options(at(18,21),[...real,event()]));
 for(const i of m.selected.filter(i=>i.identifier?.startsWith('night')))assert.equal(+i.end,+at(19,8));
 console.log('PASS: '+scenes+' all-day/carryover scenes, multiple events, source immutability, real overnight protection and the five-chart cap. Native iOS not tested.');
})().catch(e=>{console.error(e);process.exit(1)});
