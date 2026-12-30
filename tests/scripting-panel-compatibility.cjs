const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';

const render=compile(raw.replace('return {temporal:','return {selectedItems,temporal:'));
const at=(day,hour=0,minute=0)=>new Date(2026,11,day,hour,minute);
const blue='#007AFF',orange='#FF9500',green='#18A65F';
const reminder=(title,day,hour,color=blue)=>({
  kind:'reminder',identifier:title,title,start:at(day,hour),end:at(day+1),
  color,sourceIsAllDay:hour===undefined
});
const allDay=(title,color)=>({
  kind:'event',identifier:title,title,start:at(21),end:at(22),color,isAllDay:true
});
const panels=model=>{
  const ops=flatten(model.image);
  const [week,timeline]=ops.filter(op=>op.type==='mediumWeather');
  const lens=ops.find(op=>op.type==='titleGlass').rect;
  return {ops,week,timeline,lens};
};
const reminderInk=ops=>ops.filter(op=>op.ink?.markerColor);
const near=(a,b)=>Math.abs(a-b)<1e-7;
const degrees=(graph,point)=>{
  const {low,high,top,bottom}=graph.temperatureScale;
  return high-(point.y-top)*(high-low)/(bottom-top);
};
const relativeHeight=(graph,value)=>{
  const mark=graph.lineMarks.find(point=>point.value===value+'°');
  const {top,bottom}=graph.temperatureScale;
  return (bottom-mark.y)/(bottom-top);
};

async function main(){
  const {host,options}=await fixture();
  const wholeDay=[allDay('Evento inteiro A',green),allDay('Evento inteiro B',blue)];
  const upcoming=Array.from({length:7},(_,i)=>reminder('Sem hora amanhã '+i,21));
  const hours=[[12,20],[13,21],[14,32],[15,42],[16,42],[19,30],[20,29]]
    .map(([h,temperature])=>({timestamp:+at(20,h),temperature}))
    .concat([[12,18],[13,19],[14,27],[15,28]].map(([h,temperature])=>({timestamp:+at(21,h),temperature})));
  for(const displaySize of [
    {family:'systemMedium',width:329,height:155},
    {family:'systemMedium',width:364,height:170},
    {family:'systemMedium',width:402,height:186},
    {family:'systemExtraLarge',width:715.5,height:342},
  ]){
    const run=(now,items,hourly=[],windowHours)=>render(host,options(now,items,{
      displaySize,hours:windowHours,hourlyWeather:{hours:hourly,daily:{}},
    }));
    const boundary=panels(await run(at(20,4),[reminder('Tem horário cedo',21,1),...upcoming]));
    assert.deepEqual(reminderInk(boundary.ops).map(op=>op.text),['Tem horário cedo']);
    assert(!boundary.ops.some(op=>/^\+\d+ L\.$/.test(op.text??'')),
      'Remainders starting at 06:00 do not count when the visible window ends at 04:00');
    const atSix=panels(await run(at(20,6),upcoming));
    assert(!reminderInk(atSix.ops).length&&!atSix.ops.some(op=>/^\+\d+ L\.$/.test(op.text??'')),
      'A reminder starting exactly when the window closes is outside it');

    for(const hour of [8,21]){
      const visible=Array.from({length:5},()=>green);
      const events=[...visible,orange,blue,orange].map((color,i)=>({
        ...allDay('Reunião '+i,color),start:at(20,22),end:at(21),isAllDay:false
      }));
      const reminders=[orange,blue,orange,orange].map((color,i)=>reminder('Pagar conta '+i,20,22,color));
      const overflow=await run(at(20,hour),[...events,...reminders]);
      const badges=overflow.selectedItems.filter(item=>item.isOverflow);
      assert.deepEqual(badges.map(({title,sourceColor})=>[title,sourceColor]),[
        ['+2 E.',orange],['+1 E.',blue],['+3 L.',orange],['+1 L.',blue]
      ],'Nonconsecutive colors combine within each item type');
      assert(badges.every(badge=>badge.gridRow===4&&badge.fontSize>0));
      for(const [i,{badgeRect:a}] of badges.entries()){
        assert(a.x+a.width<overflow.temporal.midnightX);
        assert(badges.slice(i+1).every(({badgeRect:b})=>
          a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y));
      }
      const ops=flatten(overflow.image);
      for(const color of [blue,orange]){
        assert.equal(ops.filter(op=>op.type==='translucentChart'&&op.bands[0].fill.hex===color.slice(1)).length,2,
          'Both the event badge and the reminder badge use their actual opaque color');
      }
    }

    const active=panels(await run(at(20,13,20),[
      reminder('Sem hora hoje',20),{...reminder('Atrasado visível',20,0,orange),isOverdue:true}
    ]));
    assert.deepEqual(reminderInk(active.ops).map(op=>op.ink.markerColor).sort(),[blue,orange].sort());
    assert.deepEqual(active.week.agenda.reminders.map(mark=>mark.color).sort(),[blue,orange].sort());
    for(const mark of active.week.agenda.reminders)
      assert(mark.left>=active.lens.x-1e-7&&mark.x+mark.size/2<active.lens.x+active.lens.width,
        'Pending reminders already visible at the start stay inside the weekly lens');
    const sameTime=panels(await run(at(20,13,20),[
      reminder('Pendente',20,16),
      {...reminder('Concluído A',20,16),isCompleted:true},
      {...reminder('Concluído B',20,16),isCompleted:true}
    ]));
    const byState=sameTime.week.agenda.reminders.map(mark=>[mark.completed,mark.count,mark.color]);
    assert.deepEqual(byState,[[false,1,blue],[true,2,blue]],
      'Completed and pending occurrences with the same color and hour keep separate counts');
    assert.deepEqual(reminderInk(sameTime.ops).map(op=>op.text),['Pendente']);
    const completedCounts=[1,5,12];
    const completedGroups=completedCounts.flatMap((count,index)=>Array.from({length:count},(_,i)=>({
      ...reminder('Concluído '+index+'-'+i,20+index,16),isCompleted:true,
    })));
    const sizes=panels(await run(at(20,13,20),completedGroups)).week.agenda.reminders;
    assert.deepEqual(sizes.map(mark=>mark.count),completedCounts);
    assert.equal(new Set(sizes.map(mark=>mark.size)).size,1,'Completed badge diameter is independent of the count');
    const nine=Array.from({length:9},(_,i)=>reminder('Mesma lista '+i,20,undefined,green));
    const pending=panels(await run(at(20,10),nine));
    assert.deepEqual(pending.week.agenda.reminders.map(mark=>[mark.completed,mark.count]),[[false,9]]);
    const finished=panels(await run(at(20,10),[{...nine[0],isCompleted:true},...nine.slice(1)]));
    assert.deepEqual(finished.week.agenda.reminders.map(mark=>[mark.completed,mark.count,mark.color]),
      [[true,1,green],[false,8,green]],'Completing one of nine replaces it with a separate completed marker');
    assert(!reminderInk(finished.ops).some(op=>op.text===nine[0].title));

    const all=panels(await run(at(20,8),wholeDay));
    assert.equal(all.ops.filter(op=>op.type==='text'&&op.text.startsWith('Evento inteiro')).length,2);
    const marks=all.week.agenda.events;
    assert.deepEqual(marks.map(mark=>mark.color).sort(),[green,blue].sort());
    assert(marks.every(mark=>mark.count===1&&mark.y===all.week.agenda.eventsY));
    const monday=all.week.rect.x+all.week.rect.width/7;
    const mondayEnd=monday+all.week.rect.width/7;
    assert(marks.every(mark=>mark.left>=monday&&mark.x+mark.size/2<=mondayEnd),
      'All-day event counters stay within their day');

    const thermal=panels(await run(at(20,13,20),[],hours));
    const first=thermal.timeline.curve[0];
    const firstInLens=thermal.week.curve.find(point=>near(point.x,thermal.lens.x));
    assert(firstInLens&&near(degrees(thermal.week,firstInLens),degrees(thermal.timeline,first)),
      'The same minute at the lens edge has the same temperature in both charts');
    const current=thermal.ops.find(op=>op.type==='mediumCurrentTemperature');
    assert.equal(current.value,Math.round(degrees(thermal.week,firstInLens))+'°');
    const nextTenMinutes=thermal.timeline.curve.find(p=>near(p.x,thermal.timeline.rect.x+thermal.timeline.rect.width*10/1440));
    const sameWeeklyMinute=thermal.week.curve.find(p=>near(p.x,thermal.lens.x+thermal.week.rect.width*10/(7*1440)));
    assert(nextTenMinutes&&sameWeeklyMinute&&near(degrees(thermal.week,sameWeeklyMinute),degrees(thermal.timeline,nextTenMinutes)));
    const endInLens=thermal.week.curve.find(point=>near(point.x,thermal.lens.x+thermal.lens.width));
    assert(endInLens&&near(degrees(thermal.week,endInLens),degrees(thermal.timeline,thermal.timeline.curve.at(-1))),
      'The panels also agree at a partial-hour boundary on the following day');
    assert(thermal.timeline.curve.slice(1).some(point=>point.move),
      'A data outage still breaks the curve');

    const weeklyReadings=[
      [21,8,20],[21,13,31],[21,14,32],[21,15,31],
      [22,8,21],[22,13,30],[22,14,32],[22,15,31],
      [23,8,20],[23,13,33],[23,14,35],[23,15,34],
      [25,14,30],[27,13,38],[27,14,40],
    ].map(([day,hour,temperature])=>({timestamp:+at(day,hour),temperature}));
    const mondayThermal=panels(await run(at(21,8),[],weeklyReadings));
    assert.deepEqual([mondayThermal.timeline.temperatureScale.low,mondayThermal.timeline.temperatureScale.high],
      [20,35],'The timeline uses the whole week even before 35°C enters its window');
    assert(near(relativeHeight(mondayThermal.week,32),.8));
    assert(near(relativeHeight(mondayThermal.timeline,32),.8));
    const tuesdayThermal=panels(await run(at(22,15),[],weeklyReadings));
    assert(near(relativeHeight(tuesdayThermal.timeline,35),1),
      'As the window rolls forward, 35°C reaches a higher level than 32°C');
    const extendedThermal=panels(await run(at(25,8),[],weeklyReadings,72));
    assert.equal(extendedThermal.week.temperatureScale.high,40);
    assert.equal(extendedThermal.timeline.temperatureScale.high,40);
    assert.equal(relativeHeight(extendedThermal.timeline,40),1,
      'A real reading beyond the week expands the shared range');
    const point38=extendedThermal.timeline.curve.find(point=>near(degrees(extendedThermal.timeline,point),38));
    assert(point38&&point38.y>extendedThermal.timeline.temperatureScale.top,
      'A second reading above the old thermal ceiling keeps its own height');
    assert(near(relativeHeight(extendedThermal.week,35),.75));
  }
  const old=[
    {identifier:'old-time',title:'Vencido com hora',dueDate:at(16,10),dueDateIncludesTime:true},
    {identifier:'old-date',title:'Vencido sem hora',dueDate:new Date('2026-12-16T00:00:00Z'),dueDateIncludesTime:false}
  ].map(item=>({...item,calendar:{title:'Lembretes',color:new host.Color(orange)}}));
  const native={...host,CalendarEvent:{between:async()=>[],today:async()=>[]},
    Reminder:{incompleteDueBetween:async()=>old,incompleteDueToday:async()=>[],scheduled:async()=>old,
      completed:async()=>[]}};
  const nativeOptions=options(at(17,13,20),[],{displaySize:{family:'systemMedium',width:364,height:170}});
  delete nativeOptions.loadResult;
  const recovered=panels(await render(native,nativeOptions));
  assert.equal(reminderInk(recovered.ops).length,2);
  assert.equal(recovered.week.agenda.reminders.reduce((total,mark)=>total+mark.count,0),2,
    'The original overdue date and the timeline copy are not counted twice');
  assert(recovered.week.agenda.reminders.every(mark=>mark.left>=recovered.lens.x-1e-7),
    'Native overdue reminders show in the selected day, including date-only records from UTC');
  console.log('PASS: agenda visibility, active and overdue reminders, all-day bars and temperatures agree in both panels.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
