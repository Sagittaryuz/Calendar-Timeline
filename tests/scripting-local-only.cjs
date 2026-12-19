// Actual entry code, synthetic stored records and blocked transports. No live Bridge.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),{transformSync,buildSync}=require('esbuild');
const dir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting');
const legacyDir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Bridge');
function load(text,deps,values,extra={}){const m={exports:{}};vm.runInNewContext(transformSync(text,{loader:'tsx',format:'cjs',jsxFactory:'createElement'}).code,{module:m,exports:m.exports,require:name=>{assert(name in deps,'Unexpected import '+name);return deps[name]},Date,setTimeout,clearTimeout,Storage:{get:k=>values.get(k),set:(k,v)=>{values.set(k,v);return true},remove:k=>values.delete(k)},createElement:(type,props,...children)=>typeof type==='function'?type({...props,children}):{type,props,children},...extra});return m.exports}
const source=name=>fs.readFileSync(path.join(dir,name),'utf8');
(async()=>{
 const protectedState=new Map([['test-scope-consent',true],['ct-reminders-bridge-enabled',true],['ct-bridge-config-v1','synthetic-opaque-marker'],['ct-reminders-bridge-outbox-v1',{pending:true}],['result-outbox',{pending:true}],['journal:pending',{state:'preserve'}],['bridge-local-items',[{id:'synthetic'}]],['weather-model',{savedAt:Date.now()}]]),values=new Map(protectedState),trace=[];let remote=0;
 const forbidden=()=>{remote++;throw Error('Network/remote mutation prohibited in this test')},definitions={};
 const sdk={AppIntentManager:{register:d=>{definitions[d.name]=d;return ()=>({name:d.name})}},AppIntentProtocol:{AppIntent:0},Widget:{reloadAll:()=>trace.push('reload')}};
 const selection={clearTimelineSelection:()=>values.delete('selected-day')};load(source('app_intents.tsx'),{'scripting':sdk,'./selection':selection,'./widget-refresh':load(source('widget-refresh.ts'),{},values)},values,{fetch:forbidden,Keychain:{get:forbidden,set:forbidden,remove:forbidden},CalendarEvent:forbidden,Reminder:forbidden,Safari:{openURL:async url=>{assert.equal(url,'calshow://');trace.push('calendar');return true}}});
 const t=performance.now();for(let i=0;i<20;i++)await definitions.CalendarTimelineRefresh.perform();const refresh20MS=performance.now()-t;assert.equal(trace.length,20);assert.equal(remote,0);
 for(const [k,v]of protectedState)assert.deepEqual(values.get(k),v,k+' preserved');
 for(const project of [dir,legacyDir]){
  let result;
  load(fs.readFileSync(path.join(project,'intent.tsx'),'utf8'),{scripting:{Script:{exit:r=>result=r}}},
   values,{fetch:forbidden,Keychain:{get:forbidden},Reminder:forbidden});
  assert(result.disabled);assert.equal(remote,0);
 }
 // Existing bridge/configure links now reach the normal local screen, never a pairing panel.
 let localReads=0;for(const query of [{bridge:'1'},{configure:'1'},{}]){
  const effects=[];let screen,exits=0;const native={Navigation:{present:async element=>{screen=element}},NavigationStack:'NavigationStack',ScrollView:'ScrollView',VStack:'VStack',Text:'Text',Script:{queryParameters:query,exit:()=>exits++},Widget:sdk.Widget,useState:value=>[value,()=>{}],useEffect:effect=>effects.push(effect)};
  const run=load(source('index.tsx').replace(/main\(\)\s*$/,'module.exports=main'),{'scripting':native,'./widget-refresh':{},'./model':{loadModel:async o=>{assert(o.prepareOnly);localReads++;return {sourceStatus:{schedule:{}}}}},'./diagnostics':{VERSION:'test',failureDetails:String}},values,{fetch:forbidden});await run();assert(screen);assert(!JSON.stringify(screen).includes('Sincronizar Lembretes'));assert.equal(exits,1);effects[0]();await new Promise(r=>setImmediate(r));
 }
 assert.equal(localReads,3);for(const [k,v]of protectedState)assert.deepEqual(values.get(k),v);assert.equal(remote,0);
 const route=source('index.tsx').replace(/main\(\)\s*$/,'module.exports=main');
 const tap=load(source('widget-refresh.ts'),{},values);
 for(const target of ['calendar','weathergraph']){
  const steps=[];
  const run=load(route,{scripting:{Script:{queryParameters:{refresh:'1',target},exit:()=>steps.push('exit')},
   Widget:{reloadAll:()=>steps.push('reload')}},'./widget-refresh':tap,
   './model':{loadModel:async options=>{assert(options.prepareOnly&&options.background);steps.push('local');}},
   './diagnostics':{}},values,{fetch:forbidden,Safari:{openURL:async url=>{
    assert(target==='weathergraph'?url==='weathergraph://':/^calshow:\d+$/.test(url));
    steps.push('open');return true;
   }}});
  await run();assert.deepEqual(steps,['local','reload','open','exit']);
 }
 let rendered;
 const runWidget=load(source('widget.tsx').replace(/main\(\)\s*$/,'module.exports=main'),{
  scripting:{Widget:{family:'systemMedium',displaySize:{width:364,height:170},present:view=>{rendered=view;}}},
  './model':{loadModel:async options=>{assert(options.background);return {};}},
  './diagnostics':{resetCanvasDiagnostics:()=>{}},'./timeline-view':{TimelineView:()=>'widget'},
 },values,{fetch:forbidden});
 await runWidget();assert.equal(rendered,'widget');assert.equal(remote,0);
 const bundles=[];
 for(const [project,names] of [[dir,['app_intents.tsx','index.tsx','intent.tsx','widget.tsx']],
                               [legacyDir,['index.tsx','intent.tsx']]]){
  for(const name of names){
   const result=buildSync({entryPoints:[path.join(project,name)],bundle:true,write:false,platform:'neutral',format:'cjs',
    external:['scripting'],metafile:true,jsxFactory:'createElement'});
   assert(!Object.keys(result.metafile.inputs).some(file=>/\/(?:bridge-|reminder-inventory|client\.|protocol\.)/.test(file)));
   assert(!/calendar-timeline-bridge\.sagittaryuz|\/api\/device|ct-reminders-bridge/.test(result.outputFiles[0].text));
   bundles.push({entry:path.basename(project)+'/'+name,modules:Object.keys(result.metafile.inputs).length});
  }
 }
 // Same injected 3.2-second dependency as the earlier diagnosis; current intent never imports it.
 const oldText=cp.execFileSync('git',['show','481bbce:scripting/scripts/Calendar Timeline Scripting/app_intents.tsx'],{encoding:'utf8'}),oldDefs={};let oldSync=0,oldReload=0;
 const before=performance.now();const oldModule={exports:{}};vm.runInNewContext(transformSync(oldText,{loader:'tsx',format:'cjs'}).code,{module:oldModule,exports:oldModule.exports,require:n=>n==='scripting'?{...sdk,AppIntentManager:{register:d=>oldDefs[d.name]=d},Widget:{reloadAll:()=>oldReload++}}:n==='./selection'?selection:{autoSynchronize:async()=>{oldSync++;await new Promise(r=>setTimeout(r,3200))}},Storage:{set:()=>true},Date});await oldDefs.CalendarTimelineRefresh.perform();const beforeMS=performance.now()-before;assert.equal(oldSync,1);assert.equal(oldReload,1);
 const report={repeatNavigationTaps:20,refresh20MS,injectedBridge3200MS:{beforeMS,afterBridgeCalls:remote},legacyIntents:'disabled in both projects',protectedStorageKeys:protectedState.size,bundles,physicalIOS:'not measured'};
 if(process.env.LOCAL_ONLY_REPORT)fs.writeFileSync(process.env.LOCAL_ONLY_REPORT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
