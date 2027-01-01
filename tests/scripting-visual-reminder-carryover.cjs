const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const source=ref=>cp.execFileSync('git',['show',ref+':scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
const inject=s=>compile(s.replace('return {temporal:','return {items:selectedItems,temporal:'));
const render=inject(raw),oldLower=inject(source('dae3d45')),currentUpper=inject(source('e281c54'));
const at=(d,h=0,m=0)=>new Date(2026,11,d,h,m);
const rem=(d,i,extra={})=>({kind:'reminder',identifier:d+'-'+i,title:'Lembrete '+i+' com descricao longa',calendarTitle:i%2?'Financeiro':'Academia',sourceIsAllDay:true,start:at(d),end:at(d+1),color:i%2?'#F59E0B':'#35A563',...extra});
const event=(d,i,h,end,extra={})=>({kind:'event',identifier:'event-'+d+'-'+i,title:'Compromisso '+i,start:at(d,h),end:at(d,end),color:'#4466AA',...extra});
const week=model=>flatten(model.image).filter(op=>op.weekly||op.type==='titleGlass'||op.type==='mediumWeekDividers'||op.weeklyBaseline||op.type==='weekdayCapsule');
const sizes=[[329,155],[364,170],[402,186],[634.5,305.5],[715.5,342],[744,348],[980,400]];
(async()=>{
 const {host,options}=await fixture();let checked=0,compressed=0;
 const base=[...Array.from({length:8},(_,i)=>rem(17,i)),...Array.from({length:3},(_,i)=>rem(18,i)),rem(17,100,{isCompleted:true}),rem(17,101,{start:at(17,23,45),sourceIsAllDay:false})];
 const scenarios=[base,[...base,event(17,1,20,24),event(18,2,0,12),event(18,3,0,24,{isBirthday:true,isAllDay:true})],
  [...base,...Array.from({length:10},(_,i)=>rem(18,i+10)),event(18,1,0,13),event(18,2,0,20),event(18,3,0,24)]];
 for(const [width,height] of sizes){
  const displaySize={family:width>500?'systemExtraLarge':'systemMedium',width,height};
  for(const items of scenarios)for(const hour of [8,12,16,19,22,23.9,24.1]){
   const now=new Date(+at(17)+hour*3600000),original=JSON.stringify(items);
   const opts=()=>options(now,items,{displaySize});
   const [model,old,previous]=await Promise.all([render(host,opts()),oldLower(host,opts()),currentUpper(host,opts())]);
   assert.equal(JSON.stringify(items),original,'No change to source records');
   assert.deepEqual(model.items,old.items,'Lower timeline must match the original compression geometry and counters');
   assert.deepEqual(model.header,previous.header,'Upper panels must retain current layout');
   assert.deepEqual(week(model),week(previous),'Upper weekly weather, priority and counters must remain identical');
   assert.deepEqual(model.temporal,previous.temporal);assert.deepEqual(model.hourLegend,previous.hourLegend);assert.equal(model.touchSplit.charts.length<=old.touchSplit.charts.length,true,"Compressed labels cannot add extra chart hit targets");
   assert(!model.items.some(i=>i.visualReminderCarryover||i.visualReminderOverflow),'No borrowing tomorrow space in the lower timeline');
   const visible=model.items.filter(i=>!i.isOverflow&&i.identifier);
   assert.equal(new Set(visible.map(i=>i.identifier)).size,visible.length,'No duplicate occurrences');
   if(hour>=19&&hour<24&&model.items.some(i=>i.isOverflow)){
    compressed++;
    const midnight=model.temporal.midnightX;
    const labels=flatten(model.image).filter(op=>op.type==='text'&&op.ink?.markerColor&&!op.ink?.birthdayLabel);
    for(const label of labels.filter(op=>op.rect.x<midnight&&op.text.startsWith('Lembrete')))assert(label.ink.overflowLimitX<=midnight,'Today labels compress within the remaining day');
   }
   checked++;
  }
 }
 assert(compressed>0,'Regression exercises actual lower overflow');
 console.log('PASS: '+checked+' scenes across seven sizes, '+compressed+' compressed scenes; lower layout matches 0.3.346 and upper matches 0.3.355.');
})().catch(e=>{console.error(e);process.exitCode=1});
