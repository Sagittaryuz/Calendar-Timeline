const assert=require('node:assert/strict'), cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(d,h=0)=>new Date(2026,11,d,h);
const item=(kind,identifier,start,end,extra={})=>({
  kind,identifier,title:identifier,start,end,color:'#4466EE',...extra
});
const probe=s=>compile(s.replace('return {temporal:', 'return {selected:selectedItems,temporal:'));
const safeProbe=s=>compile(s.replace('return {temporal:', `return {metrics:{edge:CANVAS.height-WIDGET_CONTENT_BOTTOM_MARGIN-CANVAS.timelineTop,
  chartTop:timelineChartTop(),chartBottom:timelineChartBottom(),h:bottomHourLegendTextHeight(),cy:dayChangeLegendCenterY(),offset:CANVAS.timelineTop,
  astroY:weatherIconCenterY(),astroSize:weatherIconSize(),cloudScale:timelineCloudScale(),cloudBase:stripCloudBaseY(stripCloudCenterY(timelineCloudScale()),timelineCloudScale()),
  oldCloudBase:stripCloudBaseY(baseStripCloudCenterY(timelineCloudScale()),timelineCloudScale()),rainY:timelineRainOriginY(),
  priorLegend:legacyBottomLegendCenterY()+DAY_CHANGE_CIRCLE_VERTICAL_OFFSET, gap:chartToHoursGap(),thermal:thermalBandBottomY()},temporal:`));
(async()=>{
  const {host,d,options}=await fixture();
  const old=probe(cp.execFileSync('git',['show','0cce691:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
  const priorFrame=probe(cp.execFileSync('git',['show','c443271:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
  const render=probe(raw);
  const roundBaseline=probe(cp.execFileSync('git',['show','becec65:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
  const beforeHeaderFix=probe(cp.execFileSync('git',['show','cca6f32:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
  const agenda=[
    ...Array.from({length:7},(_,i)=>item('event','LONG TODAY CHART '+i,at(9,20),at(9,23))),
    ...Array.from({length:2},(_,i)=>item('reminder','REMINDER '+i,at(9),at(10),{sourceIsAllDay:true})),
    item('event','BIRTHDAY',at(9),at(10),{isAllDay:true,isBirthday:true}),
    item('event','TOMORROW',at(10,0),at(10,1))
  ];
  for(const now of [at(9,16),at(12,23)]){
    const config=options(now,agenda);
    const previous=await old(host,config), current=await render(host,config);
    assert.equal(current.touchSplit.y,previous.touchSplit.y,'Hit band height stays fixed');
    assert.deepEqual(current.selected.map(i=>[i.identifier,i.category,i.count]),previous.selected.map(i=>[i.identifier,i.category,i.count]));
    const clipGroup=current.image.ops.find(op=>op.image?.outerClip);
    assert(clipGroup,'The full lower timeline is masked to the frame');
    const surfaces=flatten(current.image).filter(op=>op.type==='titleGlass');
    const outside=current.image.ops[0];
    assert.equal(outside.type,'fillRect');
    assert.equal(outside.state.fill.hex,'000000');
    assert.equal(outside.rect.width,current.width);
    assert.equal(outside.rect.height,current.height);
    assert.equal(current.windowStart,previous.windowStart);
    assert.equal(current.windowEnd-current.windowStart,24*3600000);
    assert.equal(current.hourLegend.y,previous.hourLegend.y);
    assert.equal(current.hourLegend.height,previous.hourLegend.height);
    assert.equal(surfaces.length,2,'Two separate frames');
    assert.deepEqual(surfaces[0].rect,previous.image.ops.find(op=>op.type==='titleGlass').rect,'Top glass position and size unchanged');
    const [top,lower]=surfaces;
    assert.equal(lower.role,'timeline');
    const baselineGlass=flatten((await roundBaseline(host,config)).image).find(op=>op.role==='timeline');
    assert.deepEqual(lower.path,baselineGlass.path,'Lower frame path is unchanged');
    const prevLower=(await priorFrame(host,config)).image.ops.find(op=>op.role==='timeline');
    assert(lower.rect.x>prevLower.rect.x+5);
    assert.deepEqual(clipGroup.image.outerClip,lower.path);
    assert(current.hourLegend.x>lower.rect.x);
    assert(current.hourLegend.x+current.hourLegend.width<lower.rect.x+lower.rect.width);
    assert(current.hourLegend.width<previous.hourLegend.width);
    for(const r of current.touchSplit.charts)assert(r.x>=current.hourLegend.x&&r.x+r.width<=current.hourLegend.x+current.hourLegend.width+1e-8);
    assert(Math.abs(lower.rect.x*2+lower.rect.width-current.width)<1e-6);
    assert.equal(lower.rect.y,prevLower.rect.y);
    assert.equal(lower.rect.height,prevLower.rect.height);
    assert(lower.rect.y>top.rect.y+top.rect.height&&lower.rect.y-top.rect.y-top.rect.height<8);
    const bottom=lower.rect.y+lower.rect.height;
    assert(bottom>=current.hourLegend.y+current.hourLegend.height/2);
    assert(bottom<current.height);
    assert(lower.rect.width>current.width*.95);
    if(now.getDate()===9){
      const {createCanvas}=require('@napi-rs/canvas');
      const source=createCanvas(current.width,current.height);
      const sourceCtx=source.getContext('2d');
      sourceCtx.fillStyle='#0B48DC';
      sourceCtx.fillRect(0,0,current.width,current.height);
      const paint=backdrop=>{
        const target=createCanvas(current.width,current.height);
        const native=target.getContext('2d');
        native.fillStyle='#B2680A';
        native.fillRect(0,0,current.width,current.height);
        const canvasCtx=new Proxy(native,{get(o,k){
          if(k==='drawImage')return (v,...a)=>o.drawImage(v.image,...a);
          const v=o[k];return typeof v==='function'?v.bind(o):v;
        },set(o,k,v){o[k]=v;return true;}});
        d.replay(canvasCtx,[{...lower,backdrop}],current.width,current.height,current.width,current.height,()=>null);
        return (x,y)=>Array.from(native.getImageData(x,y,1,1).data);
      };
      const plain=paint(undefined),refracted=paint(source);
      const mid=Math.round(lower.rect.y+lower.rect.height/2);
      assert.deepEqual(refracted(Math.round(current.width/2),mid),plain(Math.round(current.width/2),mid),'Solar center is not replaced by the refraction sample');
      const rim=Math.ceil(lower.rect.x+12);
      assert.notDeepEqual(refracted(rim,mid),plain(rim,mid),'Lower glass rim samples the backdrop');
      assert.deepEqual(refracted(0,mid),[178,104,10,255],'Glass stays inside its contour');
    }
    const li=clipGroup.image.ops.indexOf(lower);
    assert(li>=0&&clipGroup.image.ops.slice(li+1).some(op=>op.image?.ops),'Glass is beneath chart and hour composition');
    const ops=flatten(current.image), prior=flatten(previous.image);
    if(now.getDate()!==9)continue;
    const badges=current.selected.filter(i=>i.isOverflow);
    assert.deepEqual(badges.map(i=>i.category),['E','L','A']);
    const chartInk=ops.findLastIndex(o=>o.type==='birthdayTitle'||o.ink?.overflowRight);
    assert(chartInk>=0);
    for(const badge of badges){
      const ix=ops.findIndex(o=>o.type==='text'&&o.text===badge.title);
      assert(ix>chartInk,'Badge text stays above chart titles: '+badge.title);
      assert.deepEqual(ops[ix].ink,prior.find(o=>o.type==='text'&&o.text===badge.title).ink,'Badge text styling preserved');
      const bg=ops.findIndex(o=>(o.type==='rainbowFrame'||o.type==='translucentChart')&&
        o.rect.x===badge.badgeRect.x&&o.rect.y===badge.badgeRect.y);
      assert(bg>=0&&bg<ix,'Badge surface stays under its text');
    }
  }
  for(const [width,height] of [[349.33,163.67],[364,170],[360,169],[310,145]]){
    const model=await render(host,options(at(9,13),[],{displaySize:{width,height,family:'systemMedium'}}));
    const margin=9;
    const lower=flatten(model.image).find(op=>op.role==='timeline');
    const toPoints=x=>x*width/model.width;
    assert(Math.abs(toPoints(lower.rect.x)-margin)<1e-8,'Frame matches the physical margin of compact Ativos');
    assert(Math.abs(3*toPoints(lower.rect.x)-28)<=1,'Within one screenshot pixel of the Ativos divider');
    assert(Math.abs(toPoints(model.header[0].x)-margin)<1e-8,'Sunday starts on the same margin');
    const last=model.header.at(-1);
    assert(Math.abs(width-toPoints(last.x+last.width)-margin)<1e-8,'Saturday ends on the same margin');
    assert(model.hourLegend.x>lower.rect.x,'Timeline draws inside its glass rim');
    const toYPoints=y=>y*height/model.height;
    assert(Math.abs(toYPoints(model.header[0].y)-8)<1e-8,'Weekday block starts at the 8pt Ativos top inset');
    const bottom=lower.rect.y+lower.rect.height;
    assert(Math.abs(height-toYPoints(bottom)-8)<1e-8,'Lower glass ends at the 8pt Ativos bottom inset');
    assert(model.hourLegend.y+model.hourLegend.height<bottom,'Hour touch target fits above the lower rim');
    const layout=await safeProbe(raw)(host,options(at(9,13),[],{displaySize:{width,height,family:'systemMedium'}}));
    const {edge,chartTop,chartBottom,h,cy,astroY,astroSize,cloudScale,cloudBase,oldCloudBase,rainY,priorLegend,gap}=layout.metrics;
    assert(cy>priorLegend,'Hour legend moves down');
    assert(Math.abs((edge-cy-h/2)-(cy-h/2-chartBottom+gap/2))<1e-6,'Equal visible gaps around hour labels');
    assert(chartTop>cloudBase,'First chart row clears the clouds');
    assert(cloudBase<oldCloudBase,'Clouds moved upward');
    assert(cloudBase-32*1.22*cloudScale>astroY+.44*astroSize/2,'Cloud top clears temperature ink');
    assert(rainY>cloudBase,'Precipitation retains space below the clouds');
    const {createCanvas}=require('@napi-rs/canvas');
    const ctx=createCanvas(model.width,model.height).getContext('2d');
    ctx.beginPath();for(const [method,...args] of lower.path)ctx[method](...args);
    assert(ctx.isPointInPath(model.width/2,bottom-1),'Bottom edge is straight across its center');
    assert(!ctx.isPointInPath(lower.rect.x+2,bottom-2),'Lower corners leave their outer curve clear');
    assert(ctx.isPointInPath(lower.rect.x+2,model.height-102),'Glass corner stays tangent at the outer contour shoulder');
    const ops=flatten(model.image),glass=ops.find(op=>op.type==='titleGlass'&&!op.role);
    const radii=op=>{
      const points=op.path;
      const rx=points[0][1]-op.rect.x;
      const ry=points[65][2]-op.rect.y;
      const reflected=points[66];
      assert(Math.abs(reflected[2]-(op.rect.y+op.rect.height-ry))<1e-6,'Top and bottom corners use equal vertical radii');
      assert(Math.abs(points[1][1]-(op.rect.x+op.rect.width-rx))<1e-6,'Left and right corners use equal horizontal radii');
      return {rx,ry};
    };
    const lowerR=radii(lower), upperR=radii(glass);
    assert(Math.abs(lowerR.rx-(102-lower.rect.x))<1e-6,'Preserves the lower horizontal radius at both ends');
    assert(Math.abs(lowerR.ry-(101-8*model.height/height))<1e-6,'Preserves the lower vertical radius at both ends');
    assert(Math.abs(upperR.rx/upperR.ry-lowerR.rx/lowerR.ry)<1e-6,'Header uses the same curve proportions');
    assert(Math.abs(upperR.ry-glass.rect.height*.25)<1e-6,'Upper corners leave the middle half of the side straight');
    const headers=ops.filter(op=>op.type==='header');
    assert.equal(headers.length,7);
    assert(Math.abs(toYPoints(glass.rect.y)-6.5)<1e-8,'Only the moving lens rises 1.5pt from the anchored header');
    const bandBottom=glass.rect.y+glass.rect.height+1.5*model.height/height;
    for(const h of headers){
      assert.equal(h.frame.y,model.header[0].y,'Drawn text stays at the original card inset');
      const plan=d.headerPlan(ctx,h);
      assert(plan.word.bounds.top>=glass.rect.y);
      assert(plan.weather.bounds.top>=plan.word.bounds.bottom);
      assert(plan.weather.bounds.bottom<=bandBottom,'Second line stays inside the weekday band');
    }
    const dividers=d.weekdayDividerRects(ctx,ops.find(op=>op.type==='weekdayDividers'));
    assert.equal(dividers.length,6,'One divider for each day gap including under the moving lens');
    for(const r of dividers) assert(r.y>=model.header[0].y&&r.y+r.height<=bandBottom);
    const prev=await beforeHeaderFix(host,options(at(9,13),[],{displaySize:{width,height,family:'systemMedium'}}));
    const prevOps=flatten(prev.image);
    const prevGlass=prevOps.find(op=>op.type==='titleGlass'&&!op.role);
    for(const key of ['x','height','width'])assert.equal(glass.rect[key],prevGlass.rect[key]);
    assert(Math.abs(toYPoints(prevGlass.rect.y-glass.rect.y)-1.5)<1e-8);
    assert.deepEqual(d.weekdayDividerRects(ctx,prevOps.find(op=>op.type==='weekdayDividers')),dividers);
    assert.deepEqual(prevOps.filter(op=>op.type==='header').map(op=>d.headerPlan(ctx,op)),headers.map(op=>d.headerPlan(ctx,op)));
    const prevLower=prevOps.find(op=>op.role==='timeline');
    for(const key of ['x','y','height','width'])assert(Math.abs(lower.rect[key]-prevLower.rect[key])<1e-7,'Lower glass keeps '+key);
    const cornerYs=lower.path.filter(([m,x,y])=>m==='lineTo'&&x<102-1e-8&&y>model.height-101);
    assert(cornerYs.length>30,'Lower corner is sampled as a continuous curve, not a square or bevel');
    assert.equal(model.windowEnd-model.windowStart,86400000);
  }
  console.log('PASS: two frames, matched continuous corners and preserved hit areas, +N E./L./A. above chart titles');
})().catch(e=>{console.error(e);process.exitCode=1});
