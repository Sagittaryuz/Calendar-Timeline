const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const old=cp.execFileSync('git',['show','da9827e:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
const inject=s=>compile(s.replace('return {temporal:','return {selected:selectedItems,temporal:'));
const base=inject(old),next=inject(raw);const green='#9BDF58',orange='#F89B3B',blue='#007AFF';
const at=(day,h=0,m=0)=>new Date(2026,11,day,h,m);
const rem=(day,i,color,extra={})=>({kind:'reminder',identifier:`${day}-${i}`,title:`Task ${day}-${i}`,start:at(day),end:at(day+1),sourceIsAllDay:true,color,...extra});
const getWeek=m=>flatten(m.image).find(o=>o.type==='mediumWeather'&&o.weekly);
const counts=marks=>Object.entries(marks.reduce((s,m)=>{let k=m.color+':'+Boolean(m.completed);s[k]=(s[k]??0)+m.count;return s},{})).sort();
const sizes=[[329,155],[364,170],[402,186],[634.5,305.5],[715.5,342],[744,348],[980,400]];
(async()=>{
 const {host,options}=await fixture();let checked=0;
 const basic=[...Array.from({length:5},(_,i)=>rem(31,i,green)),rem(31,8,orange),rem(32,9,orange,{start:at(32,6),sourceIsAllDay:false}),{kind:'event',identifier:'meeting',title:'Meeting',color:blue,start:at(32,11),end:at(32,12)},{kind:'event',identifier:'birthday',title:'Birthday',start:at(32),end:at(33),isBirthday:true,isAllDay:true,color:'#EAA9E0'}];
 const scenarios=[basic,[...basic,rem(31,20,orange,{isCompleted:true}),rem(32,21,orange,{isCompleted:true}),rem(32,22,blue),rem(32,23,green)],basic.filter(i=>i.start<at(32)),[...Array.from({length:8},(_,i)=>rem(26,i,i%2?blue:green)),rem(27,9,blue)], [...basic,rem(31,28,blue,{start:at(31,23),sourceIsAllDay:false})],[...Array.from({length:24},(_,i)=>rem(31,50+i,orange,{start:at(31,i),sourceIsAllDay:false})),...basic.slice(0,5)]];
 for(const [width,height] of sizes){const displaySize={family:width>500?'systemExtraLarge':'systemMedium',width,height};for(let idx=0;idx<scenarios.length;idx++){
   const items=scenarios[idx];const day=idx===3?26:31;
   for(const time of [at(day,8),at(day,12,7),at(day,14,7),at(day,21,7),at(day,23,59),at(day+1,0,1)]){
     const original=JSON.stringify(items),opts=options(time,items,{displaySize});const [a,b]=await Promise.all([base(host,opts),next(host,opts)]);const wa=getWeek(a),wb=getWeek(b),ma=wa.agenda.reminders,mb=wb.agenda.reminders;
     assert.equal(JSON.stringify(items),original,'source data unchanged');assert.deepEqual(counts(mb),counts(ma),`no lost or duplicated count ${width} ${time} case ${idx}`);
     assert.deepEqual(b.selected,a.selected,'lower timeline selection unchanged');assert.deepEqual(b.temporal,a.temporal);assert.deepEqual(b.hourLegend,a.hourLegend);assert.deepEqual(b.touchSplit,a.touchSplit);
     assert.deepEqual(wb.agenda.events,wa.agenda.events);assert.deepEqual(wb.agenda.birthdays,wa.agenda.birthdays);assert.deepEqual(wb.agenda.allDayEvents,wa.agenda.allDayEvents);
     const carried=mb.filter(m=>m.visualWeekCarry);assert(carried.every(m=>!m.completed&&Number.isFinite(m.x)&&m.size>0));
     if(idx===0&&time.getDate()===31&&time.getHours()===8)assert.deepEqual(mb,ma,'no move before compression');
     if(idx===0&&time.getDate()===31&&time.getHours()===21){assert.equal(carried.length,2,'two colors in moved row');assert.equal(carried.find(m=>m.color===green).count,5);assert.equal(carried.find(m=>m.color===orange).count,2);assert.equal(mb.length,2);}
     if(time.getDate()!==at(day).getDate())assert.equal(carried.length,0,'new day starts without prior visual carry');
     checked++;
   }
 }} console.log(`PASS: ${checked} scenarios, all reminder counts/colors/states preserved; no lower timeline changes, rolling year boundary, seven sizes.`);
})().catch(e=>{console.error(e);process.exitCode=1});
