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
  assert.equal(target.gridRow,event.isBirthday ? target.layoutRows-1 : 0,
    event.title+' must use the appropriate lane of its own day');
  const firstToday=m.items.find(i=>i.identifier===pending[0].identifier);
  assert.equal(+firstToday.end,+at(6),'The prior date ends at midnight');
  assert.equal(+m.items.find(i=>i.identifier===pending[1].identifier).end,+at(6));
  assert.equal(JSON.stringify(input),before);
  assert.equal(m.items.filter(i=>!i.isOverflow).length,5);
 }

 // This matches the reported geometry: four long all-day reminder labels
 // extend past midnight, but no bar from the preceding day does.
 const reminderTitle='A long inspection and operations reminder with a long title that extends well beyond midnight';
 const incident=[
  ...Array.from({length:4},(_,i)=>mk('long remainder '+i,'reminder',8,0,at(9),{sourceIsAllDay:true,title:reminderTitle+' '+i})),
  mk('old birthday','event',8,0,at(9),{isBirthday:true,isAllDay:true}),
  mk('next birthday','event',9,0,at(10),{isBirthday:true,isAllDay:true}),
  mk('training','event',9,10,at(9,11)),
  mk('interview','event',9,11,at(9,11,45)),
  mk('late event','event',9,16,at(9,17))
 ];
 const incidentView=process.env.TIMELINE_TEST_OLD_ENGINE
  ? compile(require('node:child_process').execFileSync('git',['show','HEAD:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}).replace('return {temporal:','return {items:selectedItems,temporal:'))
  : view;
 const incidentModel=await incidentView(host,options(at(8,15,6),incident));
 const incidentItem=id=>incidentModel.items.find(i=>i.identifier===id);
 assert.equal(incidentItem('training')?.gridRow,0,'10h training takes first line, not a line reserved by yesterday’s text');
 assert.equal(incidentItem('interview')?.gridRow,1,'11h interview gets next line');
 assert(!incidentItem('late event'),'16h one lies outside the rolling 24 h window');
 assert(!incidentModel.items.some(i=>i.isOverflow),'Previous labels do not invent overflow for tomorrow');
 assert.equal(+incidentItem('long remainder 0').end,+at(9));
 assert(incidentItem('long remainder 0').titleOverflowRight>incidentModel.temporal.midnightX,
  'Keep the portion of the prior label that fits before the next chart');
 assert.equal(incidentItem('long remainder 3').titleOverflowRight,undefined,
  'A row with no conflicting chart preserves its original label');
 const night=mk('real overnight','event',5,22,at(6,4));
 const after=mk('after midnight','event',6,1,at(6,2));
 const m=await view(host,options(at(5,18),[night,after,...pending.slice(0,2)]));
 assert.equal(+m.items.find(i=>i.identifier===night.identifier).end,+night.end);
 const occupied=m.items.find(i=>i.identifier===night.identifier).gridRow;
 assert.equal(m.items.find(i=>i.identifier===after.identifier).gridRow,occupied===0?1:0,'Only the real overnight event keeps its lane');
 console.log('PASS: next-day ordering resets for timed, all-day, reminder and birthday charts; real overnight occupancy and chart cap preserved.');
})().catch(e=>{console.error(e);process.exitCode=1});
