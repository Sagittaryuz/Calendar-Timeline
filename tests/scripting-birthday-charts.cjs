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
 const ops=flatten(model.image),frames=ops.filter(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart');
 assert.equal(frames.length,2);
 assert.equal(+groups[0].end,+at(6),'Today birthday ends at civil midnight');
 assert.equal(+groups[1].start,+at(6),'Tomorrow birthday begins at civil midnight');
 assert.equal(groups[1].visualStart,undefined);
 assert(frames[0].rect.x+frames[0].rect.width<=frames[1].rect.x+1e-6,'Adjacent birthday charts do not overlap across midnight');
 assert.equal(ops.filter(o=>o.type==='birthdayIcon').length,2);
 const titles=ops.filter(o=>o.type==='birthdayTitle');
 const eventTitle=ops.find(o=>o.type==='text'&&o.ink?.overflowRight&&o.text==='E 1');
 assert(eventTitle,'Ordinary event title available for comparison');
 assert(titles.every(o=>o.font.name===eventTitle.state.font.name),'Same family and weight as ordinary titles');
 assert.equal(titles[0].font.size,eventTitle.state.font.size,'Same title scale for the same row layout');
 assert(titles.every(o=>o.ink.color==='#334155'&&o.ink.outsideColor===eventTitle.ink.color),'Slate inside white, same light event ink outside');
 for(let i=0;i<titles.length;i++)assert(titles[i].ink.surfaceRightX<frames[i].rect.x+frames[i].rect.width,'Ink changes at the inside edge of the rainbow');
 assert.deepEqual(titles.map(o=>o.text),['ANA (29)  •  BETO (37)','CARLA (42)']);
 for(let i=0;i<titles.length;i++)assert(Math.abs(titles[i].point.y-(frames[i].rect.y+frames[i].rect.height/2))<1e-6);
 // Raster checks use the production renderer, including both independent clips.
 const {createCanvas}=require('@napi-rs/canvas');
 const canvas=createCanvas(420,80), native=canvas.getContext('2d');
 const draws=[];
 const raster=new Proxy(native,{
  get(t,k){if(k==='fillText')return (label,...args)=>{draws.push([label,t.fillStyle]);t.fillText(label,...args);};const v=t[k];return typeof v==='function'?v.bind(t):v;},
  set(t,k,v){t[k]=k==='font'&&v&&typeof v==='object'?`${v.size}px Segoe UI`:v;return true;},
 });
 native.fillStyle='#151B24';native.fillRect(0,0,420,80);
 const paint=new d.DrawContext();
 paint.drawRainbowFrame(new d.Rect(20,14,114,44),7,3,'birthday-chart');
 paint.drawBirthdayTitle('ANIVERSARIO DE ANA E BRUNO',new d.Rect(28,16,98,40),d.Font.mediumSystemFont(24),131);
 d.replay(raster,paint.ops,420,80,420,80,()=>null);
 assert.deepEqual(draws.map(row=>row[1].toUpperCase()),['#334155','#11151C','#F1F4F8']);
 const img=native.getImageData(0,0,420,80).data;
 const count=(left,right,hex)=>{const rgb=hex.match(/../g).map(s=>parseInt(s,16));let n=0;for(let y=20;y<52;y++)for(let x=left;x<right;x++){const i=(y*420+x)*4;if(rgb.every((v,j)=>img[i+j]===v))n++;}return n;};
 assert(count(28,131,'334155')>10&&count(135,410,'F1F4F8')>10,'Both ink colors are actually visible');
 assert.equal(count(28,131,'F1F4F8'),0,'Light ink never bleeds on white');
 assert.equal(count(135,410,'334155'),0,'Dark ink never bleeds outside');
 assert(count(28,131,'D0D1D3')>40,'A white tint lets the dark chart background show through');
 const pixel=(x,y)=>Array.from(img.slice((y*420+x)*4,(y*420+x)*4+4));
 const stroke=pixel(56,15);assert(Math.max(...stroke.slice(0,3))-Math.min(...stroke.slice(0,3))>70,'Rainbow stays visible on the edge only');
 const transparent=createCanvas(160,100),sample=transparent.getContext('2d'),framesOnly=new d.DrawContext();
 framesOnly.drawRainbowFrame(new d.Rect(10,10,100,40),7,3,'birthday-chart');
 framesOnly.drawRainbowFrame(new d.Rect(10,60,30,30),15,2.5,'birthday-cake');
 d.replay(sample,framesOnly.ops,160,100,160,100,()=>null);
 assert.equal(sample.getImageData(66,31,1,1).data[3],204,'Birthday card uses an actual 80% fill');
 assert.equal(sample.getImageData(25,75,1,1).data[3],255,'Cake badge remains white and opaque');
 const dense=[...Array.from({length:5},(_,i)=>event(i,5,13+i)),...names];
 const full=await engine(host,options(at(5,12),dense));
 assert.equal(full.items.filter(i=>!i.isOverflow&&i.start.getDate()===5).length,5);
 assert(!full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===5),'Birthday does not evict five current-day commitments');
 assert(full.items.some(i=>i.isBirthdayGroup&&i.start.getDate()===6),'Tomorrow has its own birthday slot');
 assert.equal(full.items.find(i=>i.isOverflow&&i.overflowDayStart.getDate()===5)?.title,'+1 A.');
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
 console.log('PASS: one rainbow birthday chart per civil day, cake ring and left-aligned labels centered vertically, civil midnight, no same-day eviction and independent daily cap.');
})().catch(e=>{console.error(e);process.exitCode=1});
