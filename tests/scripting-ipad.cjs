const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const {buildSync}=require('esbuild');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');

const root=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting');
const sdk={Rectangle:'Rectangle',ZStack:'ZStack',Link:'Link',Button:'Button',Canvas:'Canvas'};
const createElement=(type,props,...children)=>({type,props,children});
const loadModule=(code,require)=>{
  const module={exports:{}};
  vm.runInNewContext(code,{module,exports:module.exports,require,createElement,Storage:{set:()=>true},Date});
  return module.exports;
};
const {timelineLayout,TimelineView}=loadModule(buildSync({
  entryPoints:[path.join(root,'timeline-view.tsx')],bundle:true,write:false,
  platform:'node',format:'cjs',external:['scripting'],jsxFactory:'createElement'
}).outputFiles[0].text,()=>sdk);
const {GraphView}=loadModule(buildSync({
  entryPoints:[path.join(root,'graph-view.tsx')],bundle:true,write:false,
  platform:'node',format:'cjs',external:['scripting'],jsxFactory:'createElement'
}).outputFiles[0].text,()=>sdk);
const treeNodes=node=>Array.isArray(node)?node.flatMap(treeNodes):
  !node||typeof node!=='object'?[]:[node,...treeNodes(node.children??[])];
const entry=fs.readFileSync(path.join(root,'widget.tsx'),'utf8').replace(/main\(\)\s*$/,'module.exports=main');
const widgetCode=ts.transpileModule(entry,{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'createElement'}
}).outputText;
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} ≈ ${b}`);

async function main(){
  const {host,options}=await fixture();
  const render=compile(raw);
  const now=new Date(2026,11,20,13,11);
  const upcoming={
    kind:'reminder',identifier:'monday',title:'Revisar encomenda',color:'#FF9500',
    start:new Date(2026,11,21,7,15),end:new Date(2026,11,22),sourceIsAllDay:false
  };
  const sizes=[
    ['systemMedium',364,170],
    ['systemExtraLarge',634.5,305.5],['systemExtraLarge',715.5,342],
    ['systemExtraLarge',744,348],['systemExtraLarge',980,400],
    ['systemSmall',169,169],['systemLarge',364,382],
  ];
  for(const [family,width,height] of sizes){
    let calls=0,presented;
    const dependencies={
      scripting:{Text:'Text',Widget:{family,displaySize:{width,height},present:element=>{presented=element}}},
      './model':{loadModel:async({displaySize,background})=>{
        assert(background);
        assert.equal(displaySize.family,family);
        assert.equal(displaySize.width,width);
        assert.equal(displaySize.height,height);
        calls++;
        return render(host,options(now,[upcoming],{displaySize}));
      }},
      './timeline-view':{TimelineView},
      './diagnostics':{VERSION:'test',failureDetails:String,resetCanvasDiagnostics:()=>{}}
    };
    await loadModule(widgetCode,id=>dependencies[id])();
    if(family==='systemSmall'||family==='systemLarge'){
      assert.equal(calls,0);
      assert.equal(presented.type,'Text');
      continue;
    }
    assert.equal(calls,1);
    assert.equal(presented.type,TimelineView);
    const {model,extraLarge}=presented.props;
    const ops=flatten(model.image);
    assert.equal(extraLarge,family==='systemExtraLarge');
    assert.equal(ops.filter(op=>op.type==='weekdayCapsule').length,7);
    assert(ops.some(op=>op.type==='mediumWeather'&&op.weekly));
    const weekly=ops.find(op=>op.type==='mediumWeather'&&op.weekly);
    const lens=ops.find(op=>op.type==='titleGlass');
    assert.equal(weekly.weekBlurRadius,.9,'Both widget families share the lens blur');
    assert.equal(weekly.weekMask,lens.path,'The blur is cut around the moving lens');
    const graphTree=GraphView({image:model.image,width,height});
    const nativeBlur=treeNodes(graphTree).filter(node=>typeof node.props?.blur==='number');
    assert(nativeBlur.length>0,'The native view receives the outside-lens blur');
    assert(nativeBlur.every(node=>Math.abs(node.props.blur-weekly.weekBlurRadius*height/model.height)<1e-8),
      'The blur scales uniformly with the widget height');
    assert(ops.some(op=>op.ink?.markerColor&&op.text===upcoming.title));
    const layout=timelineLayout(model.width,model.height,width,height,extraLarge);
    close(layout.width,width);
    close(layout.height,height);
    close(layout.left,0);
    close(layout.top,0);
    if(extraLarge)close(layout.sx,layout.sy);
    const view=TimelineView(presented.props);
    const [graphic,[weather,calendar]]=view.children;
    close(graphic.props.frame.width,width);
    close(graphic.props.frame.height,height);
    close(graphic.props.position.x,width/2);
    close(graphic.props.position.y,height/2);
    close(weather.props.frame.width,width);
    close(calendar.props.frame.width,width);
    const split=layout.top+model.touchSplit.y*layout.sy;
    close(weather.props.position.y+weather.props.frame.height/2,split);
    close(calendar.props.position.y-calendar.props.frame.height/2,split);
    close(weather.props.frame.height+calendar.props.frame.height,height);
    assert(weather.props.url.endsWith('?refresh=1&target=weathergraph'));
    assert(calendar.props.url.endsWith('?refresh=1'));
    // Configured native actions occupy exactly the old two touch regions.
    // The script cannot inspect action values; the configured list order is authoritative.
    for(const count of [0,1,2,5,NaN,-1]){
      const controls=TimelineView({...presented.props,shortcutCount:count}).children[1];
      for(let i=0;i<2;i++){
        const control=controls[i],old=[weather,calendar][i],native=Number.isSafeInteger(count)&&i<count;
        assert.equal(control.type,native?'Button':'Link');
        assert.deepEqual(control.props.frame,old.props.frame);
        assert.deepEqual(control.props.position,old.props.position);
        if(native){
          assert.equal(control.props.shortcutIndex,i);assert.equal(control.props.buttonStyle,'plain');
          assert.equal(control.props.url,undefined);assert.equal(control.props.action,undefined);assert.equal(control.props.intent,undefined);
        }else assert.equal(control.props.url,old.props.url);
      }
    }
    dependencies.scripting.Widget.shortcutCount=2;
    await loadModule(widgetCode,id=>dependencies[id])();
    assert.equal(presented.props.shortcutCount,2,'Native count is read from real Widget context');

  }
  for(const size of [0,-1,NaN,Infinity])assert.throws(()=>timelineLayout(1092,510,size,348,true));
  console.log('PASS: widget entry renders the current week and timeline at medium and four iPad sizes, with aligned touch routes.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
