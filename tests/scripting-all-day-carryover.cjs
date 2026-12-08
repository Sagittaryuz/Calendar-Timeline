// Regression: no synthetic 06:00 extension; preserve real overnight events.
const assert=require('node:assert/strict'),{fixture,compile,raw}=require('./scripting-rolling.cjs');
const probe=compile(raw.replace('return {temporal:', 'return {selected:selectedItems,bars:selectedItems.filter(i=>!i.isOverflow).map(i=>({id:i.identifier,row:i.gridRow,start:+timelineItemDisplayStart(i),segments:timelineItemBarSegmentsForDisplay(i)})),temporal:'));
(async()=>{
 const {host,options}=await fixture();
 let scenes=0;
 for(const tz of ['America/Sao_Paulo','America/New_York']){
  process.env.TZ=tz;
  for(const [month,day] of [[2,7],[9,31],[11,8]]) for(const h of [1,6,12,18,23]){
   const at=(offset,hour=0)=>new Date(2026,month,day+offset,hour);
   const event=(identifier,start,end,extra={})=>({kind:'event',identifier,title:'Test '+identifier,start,end,color:'#FF0000',...extra});
   const items=[
    event('today',at(0),at(1),{isAllDay:true}),
    event('tomorrow',at(1),at(2),{isAllDay:true}),
    event('birthday',at(0),at(1),{isAllDay:true,isBirthday:true}),
    {kind:'reminder',identifier:'date',title:'All day reminder',start:at(0),end:at(1),sourceIsAllDay:true,color:'#0088FF'},
    {kind:'reminder',identifier:'timed',title:'Timed reminder',start:at(0,15),end:at(1),sourceIsAllDay:false,color:'#0088FF'},
    event('overnight',at(0,23),at(1,4))
   ];
   const copy=JSON.stringify(items),m=await probe(host,options(at(0,h),items));
   assert.equal(JSON.stringify(items),copy);
   for(const id of ['today','date','timed','overnight','tomorrow','birthday-group']){
    const item=m.selected.find(i=>i.identifier?.startsWith(id));
    assert(item,tz+' '+at(0,h)+' '+id);
    const bar=m.bars.find(b=>b.id===item.identifier);
    assert(!item.isPendingDayCarryover&&!item.visualStart);
    if(id==='overnight')assert.equal(+item.end,+at(1,4));
    else if(id==='tomorrow'){assert.equal(bar.start,+at(1));assert.equal(+item.end,+at(2));}
    else{
      assert.equal(+item.end,+at(1));
      assert(bar.segments.every(s=>s.x+s.width<=m.temporal.midnightX+1e-7));
    }
   }
   scenes++;
  }
 }
 console.log('PASS: '+scenes+' civil-day, midnight, birthday, reminder and genuine overnight scenes, including DST.');
})().catch(e=>{console.error(e);process.exitCode=1;});
