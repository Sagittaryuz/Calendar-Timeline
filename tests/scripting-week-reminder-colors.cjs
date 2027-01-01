const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';

function assertCenteredCounts({replay},week){
  const {reminders}=week.agenda;
  for(const nativeMetrics of [false,true]){
    const canvas=createCanvas(1092,510),ctx=canvas.getContext('2d');
    const fonts=[];
    const bridge=new Proxy(ctx,{
      get(target,key){
        if(key==='fillText')return (...args)=>{
          fonts.push(Number.parseFloat(target.font.replace(/^bold /,'')));
          target.fillText(...args);
        };
        if(key==='measureText'&&nativeMetrics)return text=>{
          const m=target.measureText(text);
          return {...m,actualBoundingBoxAscent:0,
            actualBoundingBoxDescent:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent};
        };
        const value=target[key];
        return typeof value==='function'?value.bind(target):value;
      },
      set(target,key,value){
        target[key]=key==='font'&&typeof value==='object'?`bold ${value.size}px sans-serif`:value;
        return true;
      }
    });
    const agenda={...week.agenda,events:[],allDayEvents:[],birthdays:[]};
    const op={...week,agenda,weekMask:undefined,curve:[],bars:[],lineMarks:[]};
    replay(bridge,[op],canvas.width,canvas.height,canvas.width,canvas.height,()=>null);
    assert(fonts.length===reminders.length&&fonts.every((font,i)=>Math.abs(font-reminders[i].fontSize)<.01));
    assert(reminders.some(marker=>marker.fontSize===week.temperatureLabelSize),
      'Where there is room, the counters use the temperature font size');
    for(const {x,y,left,size,count,color} of reminders){
      const startX=Math.floor(left),startY=Math.floor(y-size/2);
      const width=Math.ceil(x+size/2)-startX,height=Math.ceil(size)+1;
      const {data}=ctx.getImageData(startX,startY,width,height);
      let top=Infinity,bottom=-Infinity,inkLeft=Infinity,inkRight=-Infinity;
      for(let i=0;i<data.length;i+=4){
        if(data[i+3]<230||data[i]+data[i+1]+data[i+2]>125)continue;
        const row=startY+Math.floor(i/4/width);
        const column=startX+i/4%width;
        top=Math.min(top,row);
        bottom=Math.max(bottom,row);
        inkLeft=Math.min(inkLeft,column);
        inkRight=Math.max(inkRight,column);
      }
      assert(Math.abs((top+bottom+1)/2-y)<1.75,
        `Count ${count} aligns with its circle (${nativeMetrics?'UIKit':'Canvas'} metrics)`);
      assert(Math.abs((inkLeft+inkRight+1)/2-x)<2,'Count is centered horizontally inside the circle');
      assert(top>startY&&bottom<startY+height-1&&inkLeft>startX&&inkRight<startX+width-1,
        'The rendered glyph has room inside the solid marker');
      const fill=ctx.getImageData(Math.floor(x+size*.4),Math.floor(y),1,1).data;
      const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      assert.deepEqual([...fill],[...rgb,255],'The area between the count and ring is solid calendar color');
    }
  }
}

(async()=>{
  const {d:drawing,host,options}=await fixture(),render=compile(raw);
  const d=(day,h=0)=>new Date(2026,11,day,h);
  const item=(id,day,title,calendarTitle,color,other={})=>({
    kind:'reminder',identifier:id,title,calendarTitle,color,sourceIsAllDay:true,
    start:d(day),end:d(day+1),...other
  });
  const green='#82CE71',orange='#FF9500',blue='#007AFF';
  const tasks=[
    ...Array.from({length:9},(_,i)=>item('aca'+i,19,'Validar FVS '+i,'Academia Hamoa',green)),
    item('entregar',19,'Entregar PGDAS-D','Financeiro',blue),
    item('conta',19,'Fatura de telefone','Boletos',orange),
    item('mercado',19,'Passar no mercado','Pessoal',orange.toLowerCase()),
    item('obra',19,'Ligar para a obra','Engenharia',orange),
    ...Array.from({length:3},(_,i)=>item('fin'+i,20,'Pagar conta '+i,'Boletos',orange))
  ];
  const expected=[[1,blue],[9,green],[6,orange]];
  const combinedCounts=marks=>Object.entries(marks.reduce((tot,m)=>{tot[m.color]=(tot[m.color]??0)+m.count;return tot;},{})).map(([color,count])=>[count,color]).sort((a,b)=>a[1].localeCompare(b[1]));
  const countsByColor=week=>week.agenda.reminders.map(({count,color})=>[count,color]);
  for(const [width,height] of [[329,155],[364,170],[402,186]]){
    const model=await render(host,options(d(19,13),tasks,{displaySize:{width,height,family:'systemMedium'}}));
    const week=flatten(model.image).find(o=>o.type==='mediumWeather'&&o.weekly);
    assert(week);
    const left=week.rect.x,dayWidth=week.rect.width/7;
    const marks=week.agenda.reminders;
    const frame=flatten(model.image).find(op=>op.type==='titleGlass').rect;
    const zoom=frame.height/week.rect.height,cx=frame.x+frame.width/2;
    for(const mark of marks.filter(mark=>mark.x>=frame.x&&mark.x<=frame.x+frame.width)){
      const projected=cx+(mark.x-cx)*zoom, radius=mark.size*zoom/2;
      assert(projected-radius>=frame.x+2&&projected+radius<=frame.x+frame.width-2,
        'A focused reminder clears the magnifying lens edges');
    }
    // The rendered weekly strip ends on the following day at this time.
    assert.deepEqual(combinedCounts(marks),expected);
    assert(marks.slice(1).every((m,i)=>marks[i].x+marks[i].size/2<m.left));
    assert.equal(marks[0].y,marks[1].y);
    assert(marks.every(m=>[5,6].includes(Math.floor((m.x-left)/dayWidth))));
    assert(marks.filter(m=>m.visualWeekCarry).every(m=>Math.floor((m.x-left)/dayWidth)===6));
    assertCenteredCounts(drawing,week);
  }
  for(const hour of Array.from({length:24},(_,i)=>i)){
    const model=await render(host,options(d(19,hour),tasks,{displaySize:{width:364,height:170,family:'systemMedium'}}));
    const ops=flatten(model.image),week=ops.find(op=>op.type==='mediumWeather'&&op.weekly);
    const frame=ops.find(op=>op.type==='titleGlass').rect;
    const zoom=frame.height/week.rect.height,cx=frame.x+frame.width/2;
    for(const mark of week.agenda.reminders.filter(mark=>mark.x>=frame.x&&mark.x<=frame.x+frame.width)){
      const x=cx+(mark.x-cx)*zoom,radius=mark.size*zoom/2;
      // A marker belonging to the sliver of a neighboring day may be fully
      // outside the magnified clip; it must not be moved into another day.
      if(x+radius<=frame.x||x-radius>=frame.x+frame.width)continue;
      const dayWidth=week.rect.width/7;
      const dayLeft=week.rect.x+Math.floor((mark.x-week.rect.x)/dayWidth)*dayWidth;
      const safeLeft=cx+(frame.x+4-cx)/zoom;
      const safeRight=cx+(frame.x+frame.width-4-cx)/zoom;
      if(dayLeft+dayWidth<=safeLeft||dayLeft>=safeRight)continue;
      // A very narrow time segment can only be represented as a clipped
      // sliver; keep it in its own day instead of moving it across midnight.
      if(mark.size<4){
        assert(mark.x-mark.size/2>=dayLeft-1e-6&&mark.x+mark.size/2<=dayLeft+dayWidth+1e-6);
        continue;
      }
      assert(x-radius>=frame.x+2&&x+radius<=frame.x+frame.width-2,
        JSON.stringify({hour,mark,frame,zoom,x,radius}));
    }
    const focused=week.agenda.reminders.filter(mark=>mark.x>=frame.x&&mark.x<=frame.x+frame.width).sort((a,b)=>a.x-b.x);
    for(let i=1;i<focused.length;i++)
      assert(focused[i-1].x+focused[i-1].size/2<=focused[i].x-focused[i].size/2+1e-7,
        'Focused markers do not overlap while the lens moves');
    assert.equal(week.agenda.reminders.reduce((sum,mark)=>sum+mark.count,0),tasks.length,
      'Moving the lens preserves the number of reminders');
  }
  const native=tasks.map(item=>({identifier:item.identifier,title:item.title,
    dueDate:item.start,dueDateIncludesTime:false,calendar:{title:item.calendarTitle,color:new (host.Color)(item.color)}}));
  const files=new Map();
  let offline=false;
  const reminderRead=async items=>{
    if(offline)throw Error('Lembretes indisponíveis');
    return items;
  };
  const local={
    documentsDirectory:()=>'/cache',joinPath:(dir,file)=>dir+'/'+file,
    fileExists:file=>files.has(file),readString:file=>files.get(file),
    writeString:(file,data)=>files.set(file,data),remove:file=>files.delete(file),
    move:(from,to)=>{files.set(to,files.get(from));files.delete(from);}
  };
  const nativeHost={...host,CalendarEvent:{between:async()=>[],today:async()=>[]},
    FileManager:{local:()=>local},
    Reminder:{incompleteDueBetween:()=>reminderRead(native),incompleteDueToday:()=>reminderRead([]),scheduled:()=>reminderRead([]),
      completed:async()=>[]}};
  const nativeOptions=options(d(19,13),[],{displaySize:{width:364,height:170,family:'systemMedium'}});
  delete nativeOptions.loadResult;
  const oldUuid=globalThis.UUID;
  globalThis.UUID={string:()=>String(Date.now())};
  try{
    const nativeModel=await render(nativeHost,nativeOptions);
    const nativeWeek=flatten(nativeModel.image).find(o=>o.type==='mediumWeather'&&o.weekly);
    assert.deepEqual(combinedCounts(nativeWeek.agenda.reminders),expected);
    assert(flatten(nativeModel.image).some(op=>op.text==='Entregar PGDAS-D'&&op.ink?.markerColor===blue));
    const path='/cache/Calendar-Timeline-reminder-snapshot-v1.json';
    const prior=JSON.parse(files.get(path));
    prior.weekAgenda=prior.weekAgenda.map(mark=>({...mark,category:'financeiro',color:orange}));
    files.set(path,JSON.stringify(prior));
    offline=true;
    const cached=await render(nativeHost,nativeOptions);
    assert.equal(cached.panel.freshness.reminder.source,'cache');
    assert.deepEqual(countsByColor(flatten(cached.image).find(o=>o.type==='mediumWeather'&&o.weekly)),countsByColor(nativeWeek));
  } finally { globalThis.UUID=oldUuid; }
  const crowded=Array.from({length:24},(_,i)=>item('p'+i,19,'Pagar guia '+i,'Boletos',orange,
    {start:d(19,i),sourceIsAllDay:false})).concat(tasks.slice(0,9));
  const model=await render(host,options(d(19,13),crowded,{displaySize:{width:329,height:155,family:'systemMedium'}}));
  const week=flatten(model.image).find(o=>o.type==='mediumWeather'&&o.weekly);
  for(const [color,count] of [[orange,24],[green,9]])
    assert.equal(week.agenda.reminders.filter(m=>m.color===color).reduce((a,m)=>a+m.count,0),count);
  assert(week.agenda.reminders.every((m,i,a)=>!i||a[i-1].x+(a[i-1].size??week.agenda.markerSize)/2<m.left));
  assertCenteredCounts(drawing,week);
  console.log('Quadros semanais: sábado 3 laranja + 1 azul + 9 verde, domingo 3 laranja; totais preservados sob carga.');
})().catch(e=>{console.error(e);process.exitCode=1});
