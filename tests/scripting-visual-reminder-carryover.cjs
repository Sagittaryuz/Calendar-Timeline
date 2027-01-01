const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const instrument=source=>compile(source.replace('return {temporal:','return {items:selectedItems,temporal:'));
const render=instrument(raw);
const oldRender=instrument(cp.execFileSync('git',['show','dae3d45:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
const at=(d,h=0,m=0)=>new Date(2026,11,d,h,m);
const r=(d,i,title,extra={})=>({kind:'reminder',identifier:`${d}-${i}`,title,calendarTitle:i%2?'Financeiro':'Academia',sourceIsAllDay:true,start:at(d),end:at(d+1),color:i%2?'#F59E0B':'#35A563',...extra});
const event=(d,i,h,end,title,extra={})=>({kind:'event',identifier:`event-${d}-${i}`,title,start:at(d,h),end:at(d,end),color:'#4466AA',...extra});
const todayNames=['Conferir calhas','Revisar orçamento','Pagar boletos','Conferir o andamento das obras','Medir serviços','Verificar documentos','Comprar materiais','Revisar relatório'];
const tomorrowNames=['Ligar para fornecedor','Agendar reunião','Conferir entrega'];
const normal=model=>model.items.filter(i=>!i.isOverflow);
const paintLabel=(d,op)=>{
 const ctx=createCanvas(1200,600).getContext('2d'),texts=[],markers=[];
 const bridge=new Proxy(ctx,{
  get(t,k){if(k==='fillText')return(text,x,y)=>{const m=t.measureText(text);texts.push({text,x0:x-(m.actualBoundingBoxLeft||0),x1:x+(m.actualBoundingBoxRight||m.width),y,color:t.fillStyle});t.fillText(text,x,y)};
   if(k==='ellipse')return(x,y,rx,ry,...args)=>{markers.push({x0:x-rx,x1:x+rx,y});t.ellipse(x,y,rx,ry,...args)};
   const v=t[k];return typeof v==='function'?v.bind(t):v;},
  set(t,k,v){t[k]=k==='font'?(typeof v==='number'?v+'px Segoe UI':typeof v==='object'?v.size+'px Segoe UI':v):v;return true;}
 });
 d.replay(bridge,[op],1200,600,1200,600,()=>null);
 return {text:texts.at(-1),markers,top:op.rect.y,bottom:op.rect.y+op.rect.height};
};
(async()=>{
 const {host,options,d}=await fixture();let scenes=0;
 for(const displaySize of [{family:'systemMedium',width:329,height:155},{family:'systemMedium',width:364,height:170},{family:'systemMedium',width:402,height:186},
  {family:'systemExtraLarge',width:634.5,height:305.5},{family:'systemExtraLarge',width:715.5,height:342},{family:'systemExtraLarge',width:744,height:348},{family:'systemExtraLarge',width:980,height:400}]){
  const items=[...todayNames.map((name,i)=>r(17,i,name)),...tomorrowNames.map((name,i)=>r(18,i,name)),
   r(17,100,'Concluído',{isCompleted:true}),r(17,101,'Amanhã ainda não é hoje',{start:at(17,23,45),sourceIsAllDay:false})];
  const original=JSON.stringify(items);
  for(const hour of [10,16,19,22,23.9]){
   const now=new Date(+at(17)+hour*3600000),opts=options(now,items,{displaySize});
   const [model,baseline]=await Promise.all([render(host,opts),oldRender(host,options(now,items,{displaySize}))]);
   assert.equal(JSON.stringify(items),original,'No changes to source reminder data');
   const selected=normal(model),prior=normal(baseline),carried=selected.filter(i=>i.visualReminderCarryover);
   assert.equal(new Set(selected.map(i=>i.identifier)).size,selected.length,'Never display an occurrence twice');
   assert.deepEqual(selected.filter(i=>i.start.getDate()===18).map(i=>[i.identifier,+i.start,+i.end,i.gridRow,i.color]),
     prior.filter(i=>i.start.getDate()===18).map(i=>[i.identifier,+i.start,+i.end,i.gridRow,i.color]),'Genuine tomorrow items and geometry retain priority');
   assert(!selected.some(i=>i.identifier==='17-100'),'Completed reminders remain absent');
   if(hour===10){assert.equal(carried.length,0);assert.deepEqual(selected.map(i=>[i.identifier,i.gridRow]),prior.map(i=>[i.identifier,i.gridRow]));}
   if(hour>=19){assert(carried.length>0,'Today reminders borrow free slots when the current day compresses');assert(selected.filter(i=>i.start.getDate()===17).every(i=>i.visualReminderCarryover),'No pending today reminder stays squeezed on the left');}
   for(const item of carried){const source=items.find(i=>i.identifier===item.identifier);assert(source&&source.start.getDate()===17);
     assert.equal(+item.start,+source.start);assert.equal(+item.end,+source.end);assert.equal(item.title,source.title);assert.equal(item.color,source.color);assert.equal(item.calendarTitle,source.calendarTitle);
     assert(item.start.getDate()===17,'Only today reminders move; source dates stay unchanged');
     assert(item.visualReminderCarryover.left>=model.temporal.midnightX&&item.visualReminderCarryover.right>item.visualReminderCarryover.left);}
   for(let a=0;a<carried.length;a++)for(let b=a+1;b<carried.length;b++){
    const first=carried[a],second=carried[b];if(first.gridRow!==second.gridRow)continue;
    assert(first.visualReminderCarryover.right<second.visualReminderCarryover.left||second.visualReminderCarryover.right<first.visualReminderCarryover.left,'Carryover slots are disjoint');}
   const ops=flatten(model.image).filter(op=>op.type==='text'&&op.ink?.markerColor&&!op.ink?.birthdayLabel);
   assert.equal(ops.filter(op=>op.ink.visualCarryover).length,carried.length,'Every borrowed slot renders exactly one label');
   const painted=ops.map(op=>({op,...paintLabel(d,op)}));
   for(const item of painted.filter(p=>p.op.ink.visualCarryover)){
    assert(item.op.text.startsWith('Hoje · ')&&item.text?.text.startsWith('Hoje · '),'Borrowed labels explicitly retain today');
    assert(!('markerCenterX' in item.op.ink),'No misleading scheduled-time marker/guide on the borrowed visual location');
    assert(item.text.x1<=item.op.ink.overflowLimitX+1,'No painted name escapes its assigned space');
    for(const other of painted){if(other===item||other.top>=item.bottom||other.bottom<=item.top||!other.text)continue;
      const bounds=p=>({left:Math.min(p.text.x0,...p.markers.map(m=>m.x0)),right:Math.max(p.text.x1,...p.markers.map(m=>m.x1))});
      const a=bounds(item),b=bounds(other);assert(a.right<=b.left+1||b.right<=a.left+1,`No collision between ${item.op.text} and ${other.op.text}`);}
   }
   // The displayed native names may be clipped by viewport but must never be
   // shortened by a borrowed label compared to their unmodified layout.
   const futureOps=flatten(baseline.image).filter(op=>op.type==='text'&&op.ink?.markerColor&&tomorrowNames.includes(op.text));
   for(const old of futureOps){const next=ops.find(op=>op.text===old.text);assert(next,'Future label is still painted');assert.deepEqual(paintLabel(d,next).text?.text,paintLabel(d,old).text?.text,'No truncation of a genuine tomorrow title');}
   const dayBadges=model.items.filter(i=>i.isOverflow&&i.category==='L'&&i.overflowDayStart.getDate()===17);
   const totalToday=items.filter(i=>i.start.getDate()===17&&!i.isCompleted).length;
   assert.equal(selected.filter(i=>i.start.getDate()===17).length+dayBadges.reduce((sum,i)=>sum+i.count,0),totalToday,'Every hidden today reminder has a counter');
   scenes++;
  }
  // Six realistically sized reminders at 21:07, with real next-day items.
  const actualToday=['Academia','Academia cardio','Treino de pernas','Pagar fatura Santander','Conferir calhas','Verificar documentos'];
  const realistic=[...actualToday.map((name,i)=>r(17,i,name)),r(18,1,'Acompanhar obra'),r(18,2,'Comprar material'),
    event(18,1,11,12,'Reunião'),event(18,2,0,24,'Aniversário',{isBirthday:true,isAllDay:true})];
  const evening=at(17,21,7),eveningModel=await render(host,options(evening,realistic,{displaySize}));
  const eveningSelected=normal(eveningModel).filter(i=>i.start.getDate()===17);
  assert(eveningSelected.every(i=>i.visualReminderCarryover),'21:07: all represented today reminders are on tomorrow');
  assert.equal(eveningSelected.length,6,'21:07: six realistic reminders fit even with next-day event, two reminders and birthday');
  const eveningOps=flatten(eveningModel.image),eveningLabels=eveningOps.filter(op=>op.type==='text'&&op.ink?.markerColor);
  const eveningBorrowed=eveningLabels.filter(op=>op.ink.visualCarryover);
  assert.equal(eveningBorrowed.length,6,'All six allocated reminders actually paint');
  const eveningBefore=await oldRender(host,options(evening,realistic,{displaySize}));
  const futureLabels=flatten(eveningBefore.image).filter(op=>op.type==='text'&&op.ink?.markerColor&&['Acompanhar obra','Comprar material','Aniversário'].includes(op.text));
  for(const priorLabel of futureLabels){
    const next=eveningLabels.find(op=>op.text===priorLabel.text);
    assert(next,'Future labels and birthday survive');
    assert.equal(paintLabel(d,next).text?.text,paintLabel(d,priorLabel).text?.text,'Future or birthday ink not clipped by today');
  }
  for(const op of eveningBorrowed){
    const actual=paintLabel(d,op);
    assert(actual.text?.text.startsWith('Hoje · '),'Actual paint retains source day');
    assert(actual.text.text.length>9,'The label shows meaningful title ink beyond its origin');
    const left=Math.min(actual.text.x0,...actual.markers.map(m=>m.x0)),right=Math.max(actual.text.x1,...actual.markers.map(m=>m.x1));
    for(const other of eveningLabels.filter(other=>other!==op)){
      const b=paintLabel(d,other);if(!b.text||b.top>=actual.bottom||b.bottom<=actual.top)continue;
      const bl=Math.min(b.text.x0,...b.markers.map(m=>m.x0)),br=Math.max(b.text.x1,...b.markers.map(m=>m.x1));
      assert(right<=bl+1||left>=br-1,'No collision with actual next-day or carried labels');
    }
  }
  assert.equal(eveningSelected.length+eveningModel.items.filter(i=>i.isOverflow&&i.category==='L'&&i.overflowDayStart.getDate()===17).reduce((a,b)=>a+b.count,0),actualToday.length);
  // Saturated next day with real timed events, full-day birthday, and reminders.
  const packed=[...todayNames.map((name,i)=>r(17,i,name)),...Array.from({length:8},(_,i)=>r(18,i,`Compromisso de amanhã ${i}`)),
    event(18,1,0,13,'Evento longo 1'),event(18,2,0,20,'Evento longo 2'),event(18,3,0,24,'Evento longo 3'),
    event(18,4,0,24,'Aniversário',{isBirthday:true,isAllDay:true})];
  const now=at(17,23,55),[full,fullBefore]=await Promise.all([render(host,options(now,packed,{displaySize})),oldRender(host,options(now,packed,{displaySize}))]);
  assert.deepEqual(normal(full).filter(i=>i.start.getDate()===18).map(i=>[i.identifier,i.gridRow]),normal(fullBefore).filter(i=>i.start.getDate()===18).map(i=>[i.identifier,i.gridRow]),'Even a full tomorrow keeps all its chosen items');
  assert.equal(new Set(normal(full).map(i=>i.identifier)).size,normal(full).length);
  const fullOps=flatten(full.image),fullLabels=fullOps.filter(op=>op.type==='text'&&op.ink?.visualCarryover),cards=fullOps.filter(op=>op.type==='translucentChart');
  const badges=full.items.filter(i=>i.isOverflow&&i.overflowDayStart.getDate()===17&&i.category==='L');
  assert.equal(normal(full).filter(i=>i.start.getDate()===17).length+badges.reduce((sum,b)=>sum+b.count,0),todayNames.length,'Saturated tomorrow still displays a today overflow without displacing events');
  for(const label of fullLabels){const actual=paintLabel(d,label);const left=Math.min(actual.text.x0,...actual.markers.map(m=>m.x0)),right=Math.max(actual.text.x1,...actual.markers.map(m=>m.x1));
    assert(cards.every(card=>card.rect.y>=actual.bottom||card.rect.y+card.rect.height<=actual.top||card.rect.x>=right||card.rect.x+card.rect.width<=left),'Borrowed labels never cover genuine event charts');}

  const weekly=flatten(full.image).find(op=>op.type==='mediumWeather'&&op.weekly);
  assert(weekly.agenda.reminders.some(mark=>mark.count>=4),'Week still exposes the total pending count even if all slots are exhausted');
 }
 console.log(`PASS: ${scenes} scenes across 3 iPhone and 4 iPad sizes; carryover retains source dates/colors, future labels, counters and no Canvas ink collisions.`);
})().catch(error=>{console.error(error);process.exitCode=1});
