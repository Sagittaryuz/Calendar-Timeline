const assert=require('node:assert/strict');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const engine=compile(raw.replace('return {temporal:', 'return {items:selectedItems,temporal:'));
const at=(d,h=0,m=0)=>new Date(2026,11,d,h,m);
const birthday=(name,d)=>({kind:'event',identifier:name,title:'🎂 '+name,color:'#010101',isBirthday:true,isAllDay:true,start:at(d),end:at(d+1)});
const event=(i,d,h)=>({kind:'event',identifier:'e'+i,title:'E '+i,color:'#334455',start:at(d,h),end:at(d,h+1)});
(async()=>{
 const {host,options}=await fixture();
 const names=[birthday('ANA (29)',5),birthday('BETO (37)',5),birthday('CARLA (42)',6)];
 const selected=[event(1,5,15),event(2,6,3),...names];
 const input=JSON.stringify(selected);
 const model=await engine(host,options(at(5,12),selected));
 assert.equal(JSON.stringify(selected),input);
 const groups=model.items.filter(i=>i.isBirthdayGroup);
 assert.equal(groups.length,2);
 assert.deepEqual(groups.map(i=>i.birthdayItems.length),[2,1]);
 assert(groups.every(i=>i.color==='#FFFFFF'&&i.isAllDay&&Number.isInteger(i.gridRow)));
 const ops=flatten(model.image),frames=ops.filter(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart');
 assert.equal(frames.length,2);
 assert.equal(+groups[0].end,+at(6,6),'Today birthday extends visually to 06:00');
 assert.equal(+groups[1].visualStart,+at(6,6),'Tomorrow birthday begins at 06:00');
 assert(Math.abs(frames[0].rect.x+frames[0].rect.width-frames[1].rect.x)<3,'Adjacent birthday chart edges meet at 06:00');
 assert.equal(ops.filter(o=>o.type==='birthdayIcon').length,2);
 const titles=ops.filter(o=>o.type==='birthdayTitle');
 assert.deepEqual(titles.map(o=>o.text),['ANA (29)  •  BETO (37)','CARLA (42)']);
 for(let i=0;i<titles.length;i++)assert(Math.abs(titles[i].point.y-(frames[i].rect.y+frames[i].rect.height/2))<1e-6);
 const dense=[...Array.from({length:5},(_,i)=>event(i,5,13+i)),...names];
 const full=await engine(host,options(at(5,12),dense));
 assert.equal(full.items.filter(i=>!i.isOverflow&&i.start.getDate()===5).length,5);
 assert(!full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===5),'Birthday does not evict five current-day commitments');
 assert(full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===6),'Tomorrow has its own birthday slot');
 assert.equal(full.items.find(i=>i.isOverflow&&i.overflowDayStart.getDate()===5)?.title,'+1');
 // Regression: today has a birthday and an ongoing event; tomorrow has
 // four visible charts in its own day.
 const ongoing={...event(90,5,13),end:at(5,18)};
 const tomorrow=Array.from({length:4},(_,i)=>event(91+i,6,7+i));
 const inputLate=[ongoing,...tomorrow,birthday('PESSOA TESTE (33)',5)];
 const observed=await engine(host,options(at(5,17,34),inputLate));
 assert.equal(observed.items.filter(i=>!i.isOverflow).length,6);
 const todayBirthday=observed.items.find(i=>i.isBirthdayGroup);
 assert(todayBirthday,'The visible part of today keeps its birthday ahead of tomorrow');
 assert(observed.items.some(i=>i.identifier===ongoing.identifier),'The current event is not evicted');
 assert.equal(observed.items.filter(i=>tomorrow.some(t=>t.identifier===i.identifier)).length,4);
 assert(flatten(observed.image).some(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart'));
 // Same scenario entering through CalendarEvent.today(), not pre-tagged.
 const nativeOptions=options(at(5,17,34));
 delete nativeOptions.loadResult;
 const nativeEvent=(v)=>({...v,startDate:v.start,endDate:v.end,
   calendar:{title:'Calendario',identifier:'default',color:{hex:'334455'}}});
 const nativeBirthday={...nativeEvent(inputLate.at(-1)),
   title:'Pessoa Teste faz 33 anos',isBirthday:undefined,
   calendar:{title:'Aniversarios',identifier:'birthdays',color:{hex:'777777'}}};
 const readThrough=await engine({...host,
   CalendarEvent:{between:async()=>[ongoing,...tomorrow].map(nativeEvent),
     today:async()=>[nativeEvent(ongoing),nativeBirthday]},
   Reminder:{incompleteDueBetween:async()=>[],incompleteDueToday:async()=>[],scheduled:async()=>[]}
 },nativeOptions);
 assert.equal(readThrough.items.filter(i=>!i.isOverflow).length,6);
 assert.equal(readThrough.items.find(i=>i.isBirthdayGroup)?.birthdayItems.length,1);
 assert(flatten(readThrough.image).some(o=>o.type==='birthdayTitle'&&o.text.includes('(33)')));
 console.log('PASS: one rainbow birthday chart per civil day, cake ring and left-aligned labels centered vertically, 06:00 carryover, no same-day eviction and independent daily cap.');
})().catch(e=>{console.error(e);process.exitCode=1});
