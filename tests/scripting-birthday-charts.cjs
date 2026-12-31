const assert=require('node:assert/strict');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const engine=compile(raw.replace('return {temporal:', 'return {items:selectedItems,temporal:'));
const at=(d,h=0,m=0)=>new Date(2026,11,d,h,m);
const birthday=(name,d)=>({kind:'event',identifier:name,title:'🎂 '+name,color:'#010101',isBirthday:true,isAllDay:true,start:at(d),end:at(d+1)});
const event=(i,d,h)=>({kind:'event',identifier:'e'+i,title:'E '+i,color:'#334455',start:at(d,h),end:at(d,h+1)});
(async()=>{
 const {d,host,options}=await fixture();
 const names=[birthday('ANA (29)',5),birthday('BETO (37)',5),birthday('CARLA (42)',6)];
 const selected=[event(1,5,15),event(2,6,3),...names];
 const input=JSON.stringify(selected);
 const model=await engine(host,options(at(5,12),selected));
 assert.equal(JSON.stringify(selected),input);
 const groups=model.items.filter(i=>i.isBirthdayGroup);
 assert.equal(groups.length,2);
 assert.deepEqual(groups.map(i=>i.birthdayItems.length),[2,1]);
 assert(groups.every(i=>i.color==='#FFFFFF'&&i.isAllDay&&i.gridRow===i.layoutRows-1),
   'Birthday group always stays in the last physical lane on both dates');
 for(let count=0;count<=6;count++){
   const regular=Array.from({length:count},(_,i)=>event(i,5,13+i));
   const scene=await engine(host,options(at(5,12),[...regular,names[0]]));
   const shown=scene.items.filter(i=>!i.isOverflow);
   assert.equal(shown.filter(i=>!i.isBirthdayGroup).length,Math.min(count,5));
   const bday=shown.find(i=>i.isBirthdayGroup);
   if(count<5) assert.equal(bday?.gridRow,4,'Use row 5 even if earlier rows are free');
   else assert(!bday,'At capacity or beyond, do not draw the birthday');
 }
 // When the bottom lane is already occupied by a genuine carryover, the
 // birthday still must not move up, even with unused capacity for that day.
 const prior=[0,1,2,3,4].map(i=>({...event(30+i,5,14),end:i===4?at(6,3):at(5,19)}));
 const carry=await engine(host,options(at(5,13),[...prior,names[2]]));
 assert.equal(carry.items.find(i=>i.identifier==='e34')?.gridRow,4);
 assert(!carry.items.some(i=>i.isBirthdayGroup),'Never move a birthday into a higher vacant lane');
 const ops=flatten(model.image);
 assert(!ops.some(o=>o.role==='birthday-chart'||o.role==='birthday-cake'||o.type==='mediumBirthdaySurface'),
   'Birthdays never paint a chart or a framed background');
 assert.equal(+groups[0].end,+at(6),'Today birthday ends at civil midnight');
 assert.equal(+groups[1].start,+at(6),'Tomorrow birthday begins at civil midnight');
 assert.equal(groups[1].visualStart,undefined);
 const titles=ops.filter(o=>o.ink?.birthdayLabel).sort((a,b)=>a.rect.x-b.rect.x);
 assert.equal(titles.length,2);
 assert(titles.every(o=>o.type==='text'&&o.ink.markerColor==='#EAA9E0'&&o.ink.color==='#FFFFFF'&&o.ink.overflowRight),
   'Birthdays preserve the plain reminder-style white title');
 assert.deepEqual(titles.map(o=>o.text),['ANA (29)  •  BETO (37)','CARLA (42)']);
 assert(titles[0].ink.overflowLimitX<=titles[1].rect.x,'Adjacent birthday text stops at civil midnight');
 // Actual canvas replay must paint text and a marker, but leave the rest of
 // the row transparent. This is the same renderer used by reminders.
 const {createCanvas}=require('@napi-rs/canvas');
 const canvas=createCanvas(620,100),native=canvas.getContext('2d'),draws=[],cakeBodies=[],cakeCenters=[];
 const raster=new Proxy(native,{
  get(t,k){if(k==='fillText')return(label,...args)=>{draws.push([label,t.fillStyle]);t.fillText(label,...args);};
   if(k==='fillRect')return(...args)=>{if(String(t.fillStyle).toUpperCase()==='#DD5B87')cakeBodies.push(args);t.fillRect(...args);};
   if(k==='translate')return(...args)=>{cakeCenters.push(args);t.translate(...args);};
   const v=t[k];return typeof v==='function'?v.bind(t):v;},
  set(t,k,v){t[k]=k==='font'&&typeof v==='number'?v+'px Segoe UI':k==='font'&&typeof v==='object'?v.size+'px Segoe UI':v;return true;},
 });
 const sample={...titles[0],rect:new d.Rect(20,15,550,50),point:new d.Point(20,40),
   ink:{...titles[0].ink,overflowLimitX:580,collisionLimitX:undefined}};
 d.replay(raster,[sample],620,100,620,100,()=>null);
 assert.deepEqual(draws.map(row=>row[0]),['ANA (29)','BETO (37)'],'Both names receive separate visible ink');
 assert.equal(cakeBodies.length,2,'One actual cake body per visible birthday name');
 assert.equal(cakeCenters.length,2,'Each cake is rendered once');
 assert(cakeCenters[0][0]<cakeCenters[1][0],'Cakes are positioned before their respective names');
 assert.equal(native.getImageData(540,40,1,1).data[3],0,'Unoccupied part of birthday row has no fill');
 const dense=[...Array.from({length:5},(_,i)=>event(i,5,13+i)),...names];
 const full=await engine(host,options(at(5,12),dense));
 assert.equal(full.items.filter(i=>!i.isOverflow&&i.start.getDate()===5).length,5);
 assert(!full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===5),'Birthday does not evict five current-day commitments');
 assert(full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===6),'Tomorrow has its own birthday slot');
 assert.equal(full.items.find(i=>i.isOverflow&&i.overflowDayStart.getDate()===5)?.title,'+2 A.');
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
 assert(flatten(observed.image).some(o=>o.ink?.birthdayLabel));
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
 assert(flatten(readThrough.image).some(o=>o.ink?.birthdayLabel&&o.text.includes('(33)')));
 console.log('PASS: one plain birthday reminder-style label per civil day, civil midnight, no same-day eviction and independent daily cap.');
})().catch(e=>{console.error(e);process.exitCode=1});
