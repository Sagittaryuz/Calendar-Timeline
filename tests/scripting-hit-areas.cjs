const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path'),{buildSync}=require('esbuild');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
(async()=>{
 const {d,host,options}=await fixture(),{encodePNG}=await import('../scripting/scripts/Calendar%20Timeline%20Scripting/rect-raster.js');host.DrawContext=class extends d.DrawContext{makeRaster=crop=>({native:{sha256:require('node:crypto').createHash('sha256').update(encodePNG(crop)).digest('hex')},size:{width:crop.width,height:crop.height}})};
 const sdk={ZStack:'ZStack',Rectangle:'Rectangle',Link:'Link',Canvas:'Canvas'},m={exports:{}};const code=buildSync({entryPoints:['scripting/scripts/Calendar Timeline Scripting/timeline-view.tsx'],bundle:true,write:false,platform:'node',format:'cjs',external:['scripting'],jsxFactory:'createElement'}).outputFiles[0].text;vm.runInNewContext(code,{module:m,exports:m.exports,require:()=>sdk,createElement:(type,props,...children)=>({type,props,children})});const {timelineLayout,timelineTouchRegions,TimelineView}=m.exports;
 const run=compile(raw.replace('return {temporal:', 'return {solarCenter:CANVAS.timelineTop+solarLineY()+solarLineThickness()/2,temporal:').replace('function drawTimelineBar(ctx, rect, color, item) {','function drawTimelineBar(ctx, rect, color, item) {host.observeBar?.({rect,top:CANVAS.timelineTop,height:timelineHeight()});').replace('  drawRoundedRectOutline(\n    ctx,\n    borderRect,','  host.observeBar?.({rect:new Rect(borderRect.x-borderWidth/2,borderRect.y-borderWidth/2,borderRect.width+borderWidth,borderRect.height+borderWidth),top:CANVAS.timelineTop,height:timelineHeight()});\n  drawRoundedRectOutline(\n    ctx,\n    borderRect,')),before=compile(cp.execFileSync('git',['show','a42d582:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 const sizes=[[338,158,false],[364,170,false],[402,186,false],[715,342,true],[744,348,true],[1064,510,true],[980,400,true]];let scenes=0,points=0,fallback=null,layoutComparisons=0;const examples=[];
 for(const day of [25,27,31])for(const minute of [0,720,1439])for(const kind of ['empty','one','six','cross-day','overflow','birthday','outside','soon']){
  const start=new Date(2026,9,day),now=new Date(+start+minute*60000),item=(i,extra={})=>({kind:i%2?'reminder':'event',identifier:'synthetic-'+i,title:'SYNTHETIC '+i,start:new Date(+start+(minute/60+1)*3600000),end:new Date(+start+(minute/60+4)*3600000),color:'#0A84FF',isAllDay:false,...extra});
  let items=kind==='empty'?[]:kind==='one'?[item(0)]:kind==='soon'?[item(0,{start:new Date(+now+600000),end:new Date(+now+10800000)})]:kind==='six'||kind==='overflow'?Array.from({length:kind==='six'?6:15},(_,i)=>item(i)):kind==='cross-day'?[item(0,{start:new Date(+start+23*3600000),end:new Date(+start+28*3600000)}),item(1,{start:new Date(+start-3600000),end:new Date(+start+27*3600000)})]:kind==='birthday'?[item(0,{isBirthday:true,isAllDay:true,start,end:new Date(+start+86400000)})]:[item(0,{start:new Date(+start+3*86400000),end:new Date(+start+4*86400000)})];
  const bars=[];host.observeBar=b=>bars.push(b);const o=options(now,items),model=await run(host,o);const split=model.touchSplit.y,charts=model.touchSplit.charts;
  const visible=bars.filter(b=>b.rect.x+b.rect.width>4&&b.rect.x<1088&&b.rect.y+b.rect.height>0&&b.rect.y<b.height);
  assert.equal(model.touchSplit.source,'solar-line');
  assert(Math.abs(split-model.solarCenter)<1e-7,'Touch boundary is the center of the actual solar stripe');
  fallback??=split;assert.equal(split,fallback,'Events and blank days must have identical touch regions');
  if(charts.length)assert(Math.abs(Math.max(...visible.map(b=>b.top+Math.min(b.height,b.rect.y+b.rect.height)))-Math.max(...charts.map(r=>r.y+r.height)))<1e-7,'Drawing metadata still accounts for the visible chart bounds');
  if(minute===720){const old=await before(host,o);for(const key of ['hourLegend','thermalBand','windowStart','windowEnd'])assert.deepEqual(model[key],old[key],key+' geometry remains unchanged');assert.equal(model.temporal.midnightX,old.temporal.midnightX);layoutComparisons++}
  for(const [width,height,extra]of sizes){
   const regions=timelineTouchRegions(model),layout=timelineLayout(1092,510,width,height,extra);
   const urls=['scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1&target=weathergraph','scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1'];
   assert.deepEqual(Array.from(regions,r=>r.url),urls);
   assert.equal(regions[0].y,0);assert.equal(regions[0].height,regions[1].y);
   assert.equal(regions[1].y+regions[1].height,510);
   for(const y of [0,split-1e-6,split,split+1e-6,509.999]){
    const active=regions.filter(r=>y>=r.y&&y<r.y+r.height);
    assert.equal(active.length,1);assert.equal(active[0].target,y<split?'weathergraph':'calendar');points++;
   }
   const view=TimelineView({model,width,height,extraLarge:extra}),links=view.children[1].filter(Boolean),splitY=layout.top+split*layout.sy;
   assert.deepEqual(Array.from(links,link=>link.props.url),urls);
   assert(Math.abs(links[0].props.frame.height-splitY)<1e-7);
   assert(Math.abs(links[0].props.position.y-splitY/2)<1e-7);
   assert(Math.abs(links[1].props.frame.height-(height-splitY))<1e-7);
   assert(Math.abs(links[1].props.position.y-(splitY+height)/2)<1e-7);
   assert(links.every(link=>link.props.frame.width===width),'Padding does not create dead tap zones');
   assert(!JSON.stringify(view).includes('intent'));
  }
  if(minute===720)examples.push({day,kind,split,charts:charts.length});scenes++;
 }
 const report={version:'0.3.72',scenes,points,layoutComparisons,sizes,solarCenter:fallback,examples,weathergraph:'weathergraph:// confirmed by user; upper region opens the app when installed',physicalIOS:'not executed; actual engine rectangles and JSX links checked with synthetic data'};if(process.env.HIT_REPORT)fs.writeFileSync(process.env.HIT_REPORT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,examples:undefined}));
})().catch(e=>{console.error(e);process.exitCode=1});
