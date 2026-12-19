const assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild'), {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
(async()=>{
 const {host,options}=await fixture(), render=compile(raw);
 const d=(day,h=0)=>new Date(2026,11,day,h);
 const item=(title,id,extra={})=>({kind:'reminder',title,identifier:id,calendarTitle:'Lembretes',start:d(19),end:d(20),sourceIsAllDay:true,color:'#35A563',...extra});
 const original=[
  item('Academia | Validar calhas (FVS 14.0)','calhas',{calendarTitle:'Academia Hamoa'}),
  item('FVS 68884 | Conferir a cura do concreto da Academia','cura'),
  item('Academia • Conferir soleiras (PPC)','soleiras',{calendarTitle:'Academia Hamoa'}),
  item('Pagar DAS da Piresco','das'),
  item('Pagar fatura Santander','fatura',{calendarTitle:'Boletos'}),
  item('Piresco | Entregar PGDAS-D de novembro','pgdas'),
  item('Pagar água','agua',{start:d(20),end:d(21),calendarTitle:'Boletos'}),
  item('Pagar aluguel às 15h','hora',{start:d(19,15),sourceIsAllDay:false}),
  item('Buscar Sara','pessoal'),
  item('Pagar imposto já feito','feita',{isCompleted:true}),
  item('Conferir pintura das paredes','pintura',{calendarTitle:'Reformas'}),
  item('Rever medidas das esquadrias','esquadrias',{calendarTitle:'Reformas'}),
  {kind:'event',title:'Reunião Academia',start:d(19,11),end:d(19,12),identifier:'reuniao',color:'#FA5D44'},
 ];
 const model=await render(host,options(d(19,10),original,{displaySize:{width:364,height:170,family:'systemMedium'}}));
 const group=(category,day='2026-12-19')=>model.reminderGroups.find(g=>g.category===category&&g.day===day);
 const academic=group('academia'),finance=group('financeiro');
 assert.equal(academic.title,'Academia · FVS e PPC');
 assert.deepEqual(academic.items.map(x=>x.title),original.slice(0,3).map(x=>x.title));
 assert.equal(finance.color,'#FF9500');
 assert.deepEqual(finance.items.map(x=>x.title),original.slice(3,6).map(x=>x.title));
 assert(!group('financeiro','2026-12-20'),'Single item is not grouped');
 assert(model.touchSplit.charts.some(x=>x.reminderGroup==='academia:2026-12-19'));
 assert(model.touchSplit.charts.every(x=>!x.reminderGroup||x.height>0&&x.width>0));
 const rows=flatten(model.image).filter(x=>x.type==='text'&&x.ink?.markerColor).map(x=>x.text);
 assert(rows.some(x=>x.toLowerCase()==='academia · 3'));
 assert(rows.some(x=>x.toLowerCase()==='financeiro · 3'));
 assert(!original.some(x=>x.reminderGroup),'Does not mutate source reminders');
 const screen=await render(host,options(d(19,10),original,{prepareOnly:true}));
 assert.equal(screen.reminderGroups.length,3);
 assert.deepEqual(screen.reminderGroups.find(x=>x.title==='Reformas').items.map(x=>x.title),original.slice(10,12).map(x=>x.title));
 assert(!finance.items.some(x=>x.title.includes('paredes')));
 const m={exports:{}};
 const code=buildSync({entryPoints:['scripting/scripts/Calendar Timeline Scripting/timeline-view.tsx'],bundle:true,write:false,format:'cjs',external:['scripting'],jsxFactory:'createElement'}).outputFiles[0].text;
 vm.runInNewContext(code,{module:m,exports:m.exports,require:()=>({ZStack:'ZStack',Rectangle:'Rectangle',Link:'Link',Canvas:'Canvas'}),createElement:(type,props,...children)=>({type,props,children})});
 const {timelineTouchRegions,TimelineView}=m.exports;
 const regions=timelineTouchRegions(model);
 assert.equal(regions[0].target,'weathergraph');assert.equal(regions[1].target,'calendar');
 const hit=regions.find(x=>x.target.startsWith('reminder-group:academia:'));
 assert(hit&&hit.y>=model.touchSplit.y&&hit.width<model.width);
 assert(hit.url.endsWith('academia%3A2026-12-19'));
 assert(!hit.url.includes('calhas'));
 for(const [width,height,extraLarge] of [[338,158,false],[364,170,false],[402,186,false],[980,400,true]]){
   const view=TimelineView({model,width,height,extraLarge}),links=view.children[1].filter(Boolean);
   const target=links.find(l=>l.props.url===hit.url);
   assert(target&&target.props.frame.width<width&&target.props.frame.height>0);
   assert(target.props.position.y>=links[0].props.frame.height);
 }

 assert(!screen.reminderGroups.some(x=>x.items.some(y=>y.title==='Pagar aluguel às 15h')));
 console.log('Lembretes agrupados por dia; datas, horários, registros e toque preservados.');
})().catch(e=>{console.error(e);process.exitCode=1});
