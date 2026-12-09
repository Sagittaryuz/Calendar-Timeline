// Real selection/drawing engine with synthetic agenda, never personal records.
const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
// Isolate agenda painting from the intentionally removed diagonal date overlay.
const baseline=cp.execFileSync('git',['show',`100531a:${engine}`],{encoding:'utf8'})
 .replace('    await drawDiagonalWeekdayLabels(ctx);\n','');
const probe=s=>compile(s.replace('return {temporal:','return {selected:selectedItems,badgeRightLimit:selectedItems.filter(i=>i.isOverflow&&i.badgeRect).map(i=>timelineVisibleContentBounds(i.badgeRect.y,i.badgeRect.height).right),endGap:timelineDayBoundaryGap(),segments:selectedItems.filter(i=>!i.isOverflow&&!isBirthdayItem(i)).map(timelineItemBarSegmentsForDisplay),temporal:'));
const at=(day,h=0,m=0)=>new Date(2026,10,day,h,m);
const reminders=(count,day=12)=>Array.from({length:count},(_,i)=>({kind:'reminder',identifier:`r${day}-${i}`,title:'SYNTHETIC TASK '+i,start:at(day),end:at(day+1),sourceIsAllDay:true,color:'#0088FF'}));
async function main(){
 const {host,options}=await fixture(),before=probe(baseline),after=probe(raw);
 const previous=probe(cp.execFileSync('git',['show',`7eaecc0:${engine}`],{encoding:'utf8'}));
 const bad=await before(host,options(at(12,12,55),reminders(8)));
 assert.equal(bad.selected.filter(i=>i.isOverflow).length,0,'Baseline reproduces missing +2 after noon');
 let count=0;
 for(const hour of [0,6,11.99,12,12.9167,18,21,22,23.9])for(const n of [0,1,5,6,7,8,9,10,20]){
  const now=new Date(+at(12)+hour*3600000),items=reminders(n),original=JSON.stringify(items);
  const [old,m]=await Promise.all([previous(host,options(now,items)),after(host,options(now,items))]);
  assert.equal(JSON.stringify(items),original,'Source agenda unchanged');
  const normal=m.selected.filter(i=>!i.isOverflow),oldNormal=old.selected.filter(i=>!i.isOverflow);
  assert.deepEqual(normal.map(i=>[i.identifier,+i.start,+i.end,i.gridRow]),oldNormal.slice(0,5).map(i=>[i.identifier,+i.start,+at(13),i.gridRow]),'Bar selection, start and row unchanged; ends are capped at midnight');
  const badges=m.selected.filter(i=>i.isOverflow);
  const room=m.temporal.midnightX>35;
  assert.equal(badges.length,n>5&&room?1:0,`One daily badge only when there are hidden records and enough width (hour=${hour}, n=${n}, midnight=${m.temporal.midnightX})`);
  if(badges.length){
   assert.equal(badges[0].title,'+'+(n-5)+' L.');
   assert.equal(badges[0].gridRow,4,'Overlay uses the last reminder row');
   assert(badges[0].markerX>=0&&badges[0].markerX+badges[0].badgeRect.width<=m.temporal.midnightX,'Badge stays inside its civil day');
   assert(Math.abs(badges[0].markerX+badges[0].badgeRect.width-Math.min(m.temporal.midnightX-m.endGap,m.badgeRightLimit[0]))<1e-6,'Carryover badge uses the exact chart margin at midnight');
   assert(flatten(m.image).some(o=>o.type==='text'&&o.text===badges[0].title),'Badge is painted, not only selected');
  }
  if(n<=5){
   assert(m.segments.flat().every(s=>s.x+s.width<=m.temporal.midnightX+1e-7),'The original civil-day reminders do not leak past midnight');
   if(!oldNormal.some(i=>i.isPendingDayCarryover)) {
    assert(m.touchSplit.charts.every((r,i)=>r.height>old.touchSplit.charts[i].height),'Undecorated charts grow vertically');
   }
  }
  count++;
 }
 // Calendar may also list an ended morning event and a birthday. The hidden birthday is a separate count; the ended event is outside the window.
 const mixed=[...reminders(8),
  {kind:'event',identifier:'past',title:'PAST SYNTHETIC EVENT',start:at(12,9),end:at(12,10),color:'#FF0000'},
  {kind:'event',identifier:'birthday',title:'SYNTHETIC BIRTHDAY',start:at(12),end:at(13),isBirthday:true,isAllDay:true,color:'#FF00FF'}];
 const mixedModel=await after(host,options(at(12,12,55),mixed));
 assert.deepEqual(mixedModel.selected.filter(i=>i.isOverflow).map(i=>i.title),['+3 L.','+1 A.']);
 assert(!mixedModel.selected.some(i=>i.identifier==='past'));
 // Both day counts remain separate when today extends into tomorrow.
 for(const n of [7,8,10]){
  const items=[...reminders(8),...reminders(n,13)];
  const m=await after(host,options(at(12,12,55),items));
  const badges=m.selected.filter(i=>i.isOverflow);
  assert.equal(badges.filter(i=>+i.overflowDayStart===+at(12)).length,1);
  assert.equal(badges.find(i=>+i.overflowDayStart===+at(12)).title,'+3 L.');
  assert.equal(badges.find(i=>+i.overflowDayStart===+at(13)).title,'+'+(n-5)+' L.');
 }
 console.log(`PASS: ${count} carryover/overflow scenes plus multi-day checks; native iPhone not tested`);
}
main().catch(e=>{console.error(e);process.exit(1)});
