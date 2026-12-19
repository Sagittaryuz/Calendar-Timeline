const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
(async()=>{
  const {host,options}=await fixture(),render=compile(raw);
  const d=(day,h=0)=>new Date(2026,11,day,h);
  const item=(id,day,title,calendarTitle,color,other={})=>({
    kind:'reminder',identifier:id,title,calendarTitle,color,sourceIsAllDay:true,
    start:d(day),end:d(day+1),...other
  });
  const green='#82CE71',orange='#FF9500';
  const tasks=[
    ...Array.from({length:9},(_,i)=>item('aca'+i,19,'Validar FVS '+i,'Academia Hamoa',green)),
    item('entregar',19,'Entregar PGDAS-D','Lembretes','#007AFF'),
    item('conta',19,'Fatura de telefone','Boletos','#FFF000'),
    ...Array.from({length:3},(_,i)=>item('fin'+i,20,'Pagar conta '+i,'Boletos','#FFF000'))
  ];
  for(const [width,height] of [[329,155],[364,170],[402,186]]){
    const model=await render(host,options(d(19,13),tasks,{displaySize:{width,height,family:'systemMedium'}}));
    const week=flatten(model.image).find(o=>o.type==='mediumWeather'&&o.weekly);
    assert(week);
    const left=week.rect.x,dayWidth=week.rect.width/7;
    const marks=week.agenda.reminders;
    // The rendered weekly strip ends on the following day at this time.
    assert.deepEqual(marks.map(({count,category,color})=>[count,category,color]),[
      [2,'financeiro',orange],[9,'academia',green],[3,'financeiro',orange]
    ]);
    assert(marks[0].x+(marks[0].size??week.agenda.markerSize)/2<marks[1].left);
    assert.equal(marks[0].y,marks[1].y);
    assert.deepEqual(marks.map(m=>Math.floor((m.x-left)/dayWidth)),[5,5,6]);
    assert.deepEqual(model.reminderGroups.filter(g=>g.day==='2026-12-19').map(g=>g.color).sort(),[green,orange].sort());
  }
  const native=tasks.map(item=>({identifier:item.identifier,title:item.title,
    dueDate:item.start,dueDateIncludesTime:false,calendar:{title:item.calendarTitle,color:new (host.Color)(item.color)}}));
  const nativeHost={...host,CalendarEvent:{between:async()=>[],today:async()=>[]},
    Reminder:{incompleteDueBetween:async()=>native,incompleteDueToday:async()=>[],scheduled:async()=>[],
      completed:async()=>[]}};
  const nativeOptions=options(d(19,13),[],{displaySize:{width:364,height:170,family:'systemMedium'}});
  delete nativeOptions.loadResult;
  const oldUuid=globalThis.UUID;
  globalThis.UUID={string:()=>String(Date.now())};
  try{
    const nativeWeek=flatten((await render(nativeHost,nativeOptions)).image).find(o=>o.type==='mediumWeather'&&o.weekly);
    assert.deepEqual(nativeWeek.agenda.reminders.map(m=>[m.count,m.category,m.color]),
      [[2,'financeiro',orange],[9,'academia',green],[3,'financeiro',orange]]);
  } finally { globalThis.UUID=oldUuid; }
  const crowded=Array.from({length:24},(_,i)=>item('p'+i,19,'Pagar guia '+i,'Boletos',orange,
    {start:d(19,i),sourceIsAllDay:false})).concat(tasks.slice(0,9));
  const model=await render(host,options(d(19,13),crowded,{displaySize:{width:329,height:155,family:'systemMedium'}}));
  const week=flatten(model.image).find(o=>o.type==='mediumWeather'&&o.weekly);
  for(const [cat,count] of [['financeiro',24],['academia',9]])
    assert.equal(week.agenda.reminders.filter(m=>m.category===cat).reduce((a,m)=>a+m.count,0),count);
  assert(week.agenda.reminders.every((m,i,a)=>!i||a[i-1].x+(a[i-1].size??week.agenda.markerSize)/2<m.left));
  console.log('Quadros semanais: sábado 2 laranja + 9 verde, domingo 3 laranja, sem sobreposição; totais preservados sob carga.');
})().catch(e=>{console.error(e);process.exitCode=1});
