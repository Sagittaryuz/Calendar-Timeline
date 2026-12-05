const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const assert=require('node:assert/strict');
const view=compile(raw.replace('return {temporal:','return {items:selectedItems,temporal:'));
const at=(d,h=0,m=0)=>new Date(2026,11,d,h,m);
const mk=(id,kind,day,h,end,extra={})=>({identifier:id,title:id,kind,start:at(day,h),end,color:'#2255CC',...extra});
const pending=Array.from({length:4},(_,i)=>mk('pending '+i,'reminder',5,0,at(6),{sourceIsAllDay:true}));
(async()=>{
 const {host,options}=await fixture();
 for(const event of [mk('early','event',6,1,at(6,2)),mk('later','event',6,10,at(6,11)),mk('whole','event',6,0,at(7),{isAllDay:true}),mk('rem','reminder',6,1,at(6,2)),mk('birthday','event',6,0,at(7),{isBirthday:true,isAllDay:true})]){
  const input=[...pending,event],before=JSON.stringify(input);
  const m=await view(host,options(at(5,18),input));
  const target=m.items.find(i=>i.identifier===event.identifier||i.isBirthdayGroup);
  assert(target,event.title+' must be visible');
  assert.equal(target.gridRow,0,event.title+' must start at the first available row of its own day');
  const firstToday=m.items.find(i=>i.identifier===pending[0].identifier);
  if(event.identifier==='later') assert(+firstToday.end>+at(6),'A later chart does not truncate a nonconflicting carryover');
  else assert.equal(+firstToday.end,+at(6),'Only the overlapping artificial continuation releases its lane at midnight');
  assert(+m.items.find(i=>i.identifier===pending[1].identifier).end>+at(6),'Unoccupied continuation lanes are preserved');
  assert.equal(JSON.stringify(input),before);
  assert.equal(m.items.filter(i=>!i.isOverflow).length,5);
 }
 const night=mk('real overnight','event',5,22,at(6,4));
 const after=mk('after midnight','event',6,1,at(6,2));
 const m=await view(host,options(at(5,18),[night,after,...pending.slice(0,2)]));
 assert.equal(+m.items.find(i=>i.identifier===night.identifier).end,+night.end);
 assert.equal(m.items.find(i=>i.identifier===after.identifier).gridRow,1,'Active overnight chart occupies its physical lane');
 console.log('PASS: next-day ordering resets for timed, all-day, reminder and birthday charts; real overnight occupancy and chart cap preserved.');
})().catch(e=>{console.error(e);process.exitCode=1});
