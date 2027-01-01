const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(day,h=0)=>new Date(2026,11,day,h);
const event=(identifier,start,end,color,extra={})=>({kind:'event',identifier,title:identifier,start,end,color,...extra});
const reminder=(identifier,completed=false)=>({kind:'reminder',identifier,title:identifier,start:at(17),end:at(18),
  color:'#82CE71',sourceIsAllDay:true,isCompleted:completed});

(async()=>{
  const {d,host,options}=await fixture(),render=compile(raw);
  const items=[
    event('integral',at(17),at(18),'#FF453A',{isAllDay:true}),
    event('hora-1',at(17,14),at(17,16),'#007AFF'),
    event('hora-2',at(17,14),at(17,15),'#007AFF'),
    event('outro',at(17,14),at(17,15),'#FF9500'),
    reminder('pendente-1'),reminder('pendente-2'),reminder('concluido',true),
    ...Array.from({length:3},(_,i)=>event('aniversario-'+i,at(17),at(18),'#EAA9E0',{isBirthday:true,isAllDay:true})),
  ];
  for(const displaySize of [
    {family:'systemMedium',width:329,height:155},
    {family:'systemMedium',width:364,height:170},
    {family:'systemMedium',width:402,height:186},
    {family:'systemExtraLarge',width:715.5,height:342},
  ]){
    const run=hour=>render(host,options(at(17,hour),items,{displaySize}));
    const model=await run(12),week=flatten(model.image).find(op=>op.type==='mediumWeather'&&op.weekly);
    const {events,reminders,birthdays,eventsY,remindersY,birthdaysY}=week.agenda;
    assert.equal(events.reduce((total,m)=>total+m.count,0),4,'Timed and all-day events are all counted');
    assert.deepEqual(events.map(m=>m.color).sort(),['#007AFF','#FF453A','#FF9500'].sort());
    assert.equal(events.find(m=>m.color==='#007AFF').count,2,'Simultaneous events of the same color are grouped');
    assert.equal(reminders.reduce((total,m)=>total+m.count,0),3);
    assert(reminders.some(m=>m.completed&&m.count===1)&&reminders.some(m=>!m.completed&&m.count===2));
    assert.equal(birthdays.length,1);assert.equal(birthdays[0].count,3);
    assert(events.every(m=>m.y===eventsY)&&reminders.every(m=>m.y===remindersY)&&birthdays.every(m=>m.y===birthdaysY));
    assert(Math.abs((remindersY-eventsY)-(birthdaysY-remindersY))<1e-8,'All three rows have equal spacing');
    const laneHeight=(week.rect.y+week.rect.height-week.cloudAxisY)/3;
    for(const [index,y] of [eventsY,remindersY,birthdaysY].entries())
      assert(Math.abs(y-(week.cloudAxisY+(index+.5)*laneHeight))<1e-8,
        'Three equally sized rows start at the cloud axis and end at the panel bottom');
    const ctx=createCanvas(Math.ceil(model.width),Math.ceil(model.height)).getContext('2d');
    const texts=[],textColors=[],rects=[],circles=[],paths=[],textPositions=[];
    const bridge=new Proxy(ctx,{
      set(target,key,value){target[key]=key==='font'&&typeof value!=='string'?(typeof value==='number'?value+'px sans-serif':'bold '+value.size+'px sans-serif'):value;return true},
      get(target,key){
        if(key==='fillText')return (text,...args)=>{texts.push(text);textColors.push(target.fillStyle);textPositions.push(args);target.fillText(text,...args)};
        if(key==='fillRect')return (...args)=>{rects.push(args);target.fillRect(...args)};
        if(key==='bezierCurveTo')return (...args)=>{paths.push(args);target.bezierCurveTo(...args)};
        if(key==='arc')return (...args)=>{circles.push(args);target.arc(...args)};
        const value=target[key];return typeof value==='function'?value.bind(target):value;
      }
    });
    d.replay(bridge,[{...week,weekMask:undefined,curve:[],bars:[],uvBars:[],wind:null,cloudBands:[],lineMarks:[]}],
      model.width,model.height,model.width,model.height,()=>null);
    assert.equal(rects.length,events.length,'Events are rendered as squares');
    assert.equal(circles.length,reminders.length,'Only reminders are rendered as circles');
    assert(birthdays.every(mark=>mark.shape==='cake'),'Birthdays carry the cake shape');
    assert(paths.length>=birthdays.length*6,'Birthday cake is drawn with vector geometry');
    const birthdayPos=textPositions.at(-1),cake=birthdays[0];
    assert(Math.abs(birthdayPos[0]-cake.x)<cake.size/2&&Math.abs(birthdayPos[1]-cake.y)<cake.size/2,
      'The actual count is painted inside the cake shape');
    assert.deepEqual(texts.map(String).sort(),[...events,...reminders,...birthdays].map(mark=>String(mark.count)).sort(),
      'Every indicator, including completed reminders, contains its count');
    const markers=[...events,...reminders,...birthdays];
    for(const [index,mark] of markers.entries()){
      const channels=[1,3,5].map(i=>parseInt(mark.color.slice(i,i+2),16))
        .map(v=>mark.completed?Math.round(v*.54+7):v)
        .map(v=>{const c=v/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
      const brightness=.2126*channels[0]+.7152*channels[1]+.0722*channels[2];
      const expected=brightness>.179?'#000000':'#ffffff';
      assert.equal(textColors[index].toLowerCase(),expected,
        `Number must use the higher-contrast black or white on ${mark.color}`);
    }
    assert.equal(textColors[events.length+reminders.findIndex(mark=>!mark.completed)].toLowerCase(),'#000000',
      'Academy green uses black digits');
    const dayWidth=week.rect.width/7,dayLeft=week.rect.x+dayWidth*4,dayRight=dayLeft+dayWidth;
    for(const hour of [0,6,12,18,23]){
      const frame=flatten((await run(hour)).image).find(op=>op.type==='mediumWeather'&&op.weekly).agenda;
      for(const marker of [...frame.events,...frame.reminders,...frame.birthdays])
        assert(marker.visualWeekCarry ? (!marker.completed&&marker.left>=dayRight-2&&marker.x+marker.size/2<=dayRight+dayWidth+2) : (marker.left>=dayLeft-1e-6&&marker.x+marker.size/2<=dayRight+1e-6),
          `Non-carried markers stay in their day; visually carried pending reminders stay in the next panel: ${JSON.stringify({hour,marker,dayLeft,dayRight})}`);
      assert.equal(frame.events.reduce((sum,m)=>sum+m.count,0),4);
      assert.equal(frame.reminders.reduce((sum,m)=>sum+m.count,0),3);
      assert.equal(frame.birthdays.reduce((sum,m)=>sum+m.count,0),3);
    }
  }
  console.log('PASS: three equally spaced rows, counted squares, reminder circles and birthday cakes, day boundaries and moving lens on iPhone and iPad.');
})().catch(error=>{console.error(error);process.exitCode=1});
