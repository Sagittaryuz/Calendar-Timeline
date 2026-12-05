const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{buildSync,transformSync}=require('esbuild')
const root=path.resolve('scripting/scripts/Calendar Timeline Scripting')
function load(name,deps={},extra={}){
 const code=transformSync(fs.readFileSync(path.join(root,name),'utf8').replace(/main\(\)\s*$/,'module.exports=main'),{loader:name.endsWith('tsx')?'tsx':'ts',format:'cjs',jsxFactory:'createElement'}).code
 const m={exports:{}};vm.runInNewContext(code,{module:m,exports:m.exports,Date,Intl,setTimeout,clearTimeout,require:n=>deps[n],createElement:(type,props,...children)=>({type,props,children}),...extra});return m.exports
}
;(async()=>{
 let calls=0
 for(const mode of ['disabled','ok','offline','hung']){
  const diagnostics=[]
  const {syncOnRefresh}=load('bridge-auto.ts',{'./bridge-client':{isEnabled:()=>mode!=='disabled',synchronize:async (origin,ms)=>{calls++;assert.equal(origin,'widget');assert.equal(ms,20);if(mode==='offline')throw Error('offline');if(mode==='hung')return new Promise(()=>{});return {ok:true,count:3,applied:1}}}},{Storage:{set:(k,v)=>diagnostics.push(v)}})
  await syncOnRefresh('widget',20)
  assert.equal(diagnostics.length,mode==='disabled'?0:1)
  if(diagnostics.length)assert.equal(diagnostics[0].ok,mode==='ok')
 }
 assert.equal(calls,3)
 for(const target of ['weathergraph','calendar']){
  const trace=[]
  const refresh=load('widget-refresh.ts').refreshFromWidget
  const run=load('index.tsx',{'scripting':{Script:{queryParameters:{refresh:'1',target},exit:()=>trace.push('exit')},Widget:{reloadAll:()=>trace.push('reload')}},'./widget-refresh':{refreshFromWidget:refresh},'./bridge-auto':{syncOnRefresh:async origin=>{assert.equal(origin,'widget-touch');trace.push('bridge')}},'./model':{loadModel:async()=>trace.push('load')},'./diagnostics':{},'./reminder-inventory-panel':{},'./bridge-panel':{}},{Safari:{openURL:async url=>{assert(target==='weathergraph'?url==='weathergraph://':/^calshow:\d+$/.test(url));trace.push('open');return true}}})
  await run();assert.deepEqual(trace,['load','bridge','reload','open','exit'])
 }
 const out=buildSync({entryPoints:[path.join(root,'reminder-inventory.ts')],bundle:true,write:false,format:'cjs',platform:'neutral'})
 const m={exports:{}};vm.runInNewContext(out.outputFiles[0].text,{module:m,exports:m.exports,Date,Intl})
 const {inventory,pages}=m.exports
 const sample=await inventory(async()=>[{title:'Atrasado',calendar:{title:'A'},isCompleted:false,dueDateComponents:{year:2019,month:12,day:1},hasRecurrenceRules:true,recurrenceRules:[{frequency:'monthly',interval:2,daysOfTheMonth:[1]}],notes:'private-note'},{title:'Futuro',calendar:{title:'Z'},isCompleted:false,dueDateComponents:{year:2028,month:4,day:1}},{title:'Sem data',calendar:{title:'Z'},isCompleted:false},{title:'Concluído',isCompleted:true}])
 const blob=pages(sample,120).map(JSON.parse)
 const items=blob.flatMap(x=>x.items)
 assert.equal(items.length,3);assert.equal(items[0].due,'2019-12-01');assert.equal(items[0].rules[0].interval,2);assert.equal(items[1].due,'2028-04-01');assert.equal(items[2].due,null);assert(!JSON.stringify(blob).includes('private-note'));assert.equal(blob.length,3)
 console.log('PASS: auto-refresh disabled/online/offline/timeout, one refresh for both destinations, unlimited pending inventory and recurrence fields.')
})().catch(e=>{console.error(e);process.exitCode=1})
