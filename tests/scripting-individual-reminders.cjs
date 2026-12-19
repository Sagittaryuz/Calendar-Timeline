const assert=require('node:assert/strict');
const vm=require('node:vm');
const {buildSync}=require('esbuild');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');

const day=(date,hour=0,minute=0)=>new Date(2026,11,date,hour,minute);
const reminder=(identifier,title,calendarTitle,date=19,extra={})=>({
  kind:'reminder',identifier,title,calendarTitle,start:day(date),end:day(date+1),
  sourceIsAllDay:true,color:'#35A563',...extra
});
const visible=model=>model.selected.filter(item=>!item.isOverflow);
const drawReminderTitles=model=>flatten(model.image)
  .filter(op=>op.type==='text'&&op.ink?.markerColor).map(op=>op.text);

async function main(){
  const {host,options}=await fixture();
  const render=compile(raw.replace('return {temporal:','return {selected:selectedItems,temporal:'));
  const reminders=[
    reminder('calhas','Validar calhas','Academia Hamoa'),
    reminder('cura','Conferir cura','Academia Hamoa'),
    reminder('das','Pagar DAS','Boletos'),
    reminder('fatura','Pagar fatura','Boletos'),
    reminder('entrega','Buscar material','Compras',19,{start:day(19,15,20),sourceIsAllDay:false}),
    reminder('pintura','Conferir pintura','Reformas',20),
    reminder('medidas','Rever medidas','Reformas',20)
  ];
  const modelOptions=items=>options(day(19,10),items,{
    displaySize:{width:364,height:170,family:'systemMedium'}
  });
  const snapshot=JSON.stringify(reminders);
  const sparse=await render(host,modelOptions(reminders));
  assert.equal(JSON.stringify(reminders),snapshot);
  assert.deepEqual(visible(sparse).map(item=>item.identifier).sort(),reminders.map(item=>item.identifier).sort());
  assert.deepEqual(drawReminderTitles(sparse).sort(),reminders.map(item=>item.title).sort());
  const timed=visible(sparse).find(item=>item.identifier==='entrega');
  assert.equal(+timed.start,+day(19,15,20));
  assert(!sparse.selected.some(item=>item.isOverflow));

  const extras=[reminder('ppc','Conferir PPC','Academia Hamoa'),
    reminder('guia','Pagar guia','Boletos')];
  const crowded=await render(host,modelOptions(reminders.concat(extras)));
  assert.equal(visible(crowded).filter(item=>item.start.getDate()===19).length,5);
  assert.equal(visible(crowded).filter(item=>item.start.getDate()===20).length,2);
  assert.deepEqual(crowded.selected.filter(item=>item.isOverflow).map(item=>item.title),['+2 L.']);
  assert.equal(new Set(drawReminderTitles(crowded)).size,7);

  const mod={exports:{}};
  const code=buildSync({
    entryPoints:['scripting/scripts/Calendar Timeline Scripting/timeline-view.tsx'],bundle:true,
    write:false,format:'cjs',external:['scripting'],jsxFactory:'createElement'
  }).outputFiles[0].text;
  vm.runInNewContext(code,{module:mod,exports:mod.exports,
    require:()=>({ZStack:'ZStack',Rectangle:'Rectangle',Link:'Link',Canvas:'Canvas'}),
    createElement:(type,props,...children)=>({type,props,children})});
  const {timelineTouchRegions,TimelineView}=mod.exports;
  const oldKey='academia:2026-12-19';
  const oldModel={...sparse,reminderGroups:[{key:oldKey,title:'Academia',items:[{},{}]}],
    touchSplit:{...sparse.touchSplit,charts:[{x:0,y:sparse.touchSplit.y,width:80,height:20,reminderGroup:oldKey}]}};
  for(const model of [sparse,oldModel]){
    const regions=timelineTouchRegions(model);
    assert.deepEqual(Array.from(regions,region=>region.target),['weathergraph','calendar']);
    const view=TimelineView({model,width:364,height:170});
    const links=view.children[1].filter(Boolean);
    assert.equal(links.length,2);
    assert(links.every(link=>link.props.frame.width===364));
    assert(links.every(link=>!link.props.url.includes('reminderGroup=')));
  }
  console.log('PASS: individual reminders keep their titles and times, overflow counts items, and taps use the normal widget regions.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
