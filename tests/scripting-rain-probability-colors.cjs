const assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const source='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=compile(cp.execFileSync('git',['show','8ac01a1:'+source],{encoding:'utf8'}));
const after=compile(raw.replace('return {temporal:','return {testWidth:timelineWidth(),temporal:'));
const drop=o=>o.type==='fillPath'&&o.path?.length>0&&o.path.length%6===0&&
 o.path.every((v,i)=>v[0]===['moveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','closePath'][i%6]);
(async()=>{
 const {host,options,d}=await fixture(),now=new Date(2026,11,15,12),H=3600000;
 const chances=[0,19,20,39,40,59,60,79,80,100,null];
 const hours=chances.map((chance,i)=>({timestamp:+now+(i+1)*H,rainStartTimestamp:+now+i*H,temperature:24,
   rainMM:2,rainChance:chance??0,headerRainChance:chance,symbol:'d5',cloudiness:80}));
 const input=options(now,[],{displaySize:{width:715,height:342,family:'systemExtraLarge'},hourlyWeather:{hours,daily:{}}});
 const a=await before(host,input),b=await after(host,input),old=flatten(a.image).filter(drop),current=flatten(b.image).filter(drop);
 assert.equal(old.length,current.length);assert(old.length>=chances.length*4-1);
 const shades=['596575','2B698B','248FBD','48BFEE','8DDFFF'];
 for(let i=0;i<current.length;i++){
   assert.deepEqual(current[i].path,old[i].path,'rain position and shape remain unchanged');
   const x=current[i].path[0][1],time=+now+x/b.testWidth*24*H,idx=Math.max(0,Math.min(chances.length-1,Math.floor((time-+now)/H+1e-6))),chance=chances[idx];
   assert.equal(current[i].state.fill.hex.toUpperCase(),chance===null?'17BAEC':shades[Math.min(4,Math.floor(chance/20))],`hour ${idx}`);
   assert.equal(current[i].state.fill.alpha,chance===null?0.9:1);
 }
 assert.deepEqual(b.temporal,a.temporal);assert.deepEqual(b.touchSplit,a.touchSplit);assert.deepEqual(b.header,a.header);
 const dry=await after(host,options(now,[],{hourlyWeather:{hours:hours.map(x=>({...x,rainMM:0})),daily:{}}}));
 assert.equal(flatten(dry.image).filter(drop).length,0,'probability alone does not produce drops');
 // Radar quarter-hour geometry uses the hour containing each interval; null chance remains unknown.
 const radarHours=hours.slice(0,2).map((x,i)=>({...x,headerRainChance:i?null:60,rainMM:0,rainIntervals:[0,15,30,45].map(m=>({timestamp:x.rainStartTimestamp+m*60000,coveredMinutes:15,rainMM:.5,rainRate:2,hasRain:true}))}));
 const radar=await after(host,options(now,[],{hourlyWeather:{hours:radarHours,daily:{}}}));
 const rd=flatten(radar.image).filter(drop);assert.equal(rd.length,8);
 assert(rd.slice(0,4).every(o=>o.state.fill.hex.toUpperCase()==='48BFEE'&&o.state.fill.alpha===1));
 assert(rd.slice(4).every(o=>o.state.fill.hex.toUpperCase()==='17BAEC'&&o.state.fill.alpha===.9));
 // Execute the real widget.tsx entrypoint with a simulated Scripting host;
 // loadModel returns the real engine model above, not an iPhone rendering.
 const widget=fs.readFileSync('scripting/scripts/Calendar Timeline Scripting/widget.tsx','utf8');
 const js=ts.transpileModule(widget,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'createElement'}}).outputText;
 let shown,requested;
 const medium=await after(host,options(now,[],{displaySize:{width:364,height:170,family:'systemMedium'},hourlyWeather:{hours,daily:{}}}));
 const native={Widget:{family:'systemMedium',displaySize:{width:364,height:170},present:(...v)=>{shown=v}},Text:'Text'};
 const modules={'scripting':native,'./model':{loadModel:async x=>{requested=x;return medium}},'./bridge-auto':{syncOnRefresh:async()=>{}},
  './timeline-view':{TimelineView:'TimelineView'},'./diagnostics':{VERSION:'0.3.187',resetCanvasDiagnostics:()=>{},failureDetails:String}};
 vm.runInNewContext(js,{require:name=>modules[name],exports:{},Storage:{set:()=>true},Date,Promise,createElement:(type,props)=>({type,props})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requested.displaySize.family,'systemMedium');assert.equal(shown[0].type,'TimelineView');assert.equal(shown[0].props.model,medium);
 assert.equal(shown[1].policy,'after');
 if(process.env.RAIN_COLOR_PREVIEW){
  const {createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1092,510),ctx=canvas.getContext('2d');
  ctx.fillStyle='#15171b';ctx.fillRect(0,0,1092,510);
  d.replay(ctx,current,1092,510,1092,510,()=>null);
  fs.writeFileSync(process.env.RAIN_COLOR_PREVIEW,canvas.toBuffer('image/png'));
 }
 console.log('PASS: actual widget engine, probability palette and opacity, radar, missing/zero and unchanged drop geometry');
})().catch(e=>{console.error(e);process.exitCode=1});
