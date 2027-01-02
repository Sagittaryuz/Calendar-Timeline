const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const canvas = require('@napi-rs/canvas');
const {fixture,compile,raw,flatten} = require('./scripting-rolling.cjs');

process.env.TZ = 'America/Sao_Paulo';
const render = compile(raw);
const previousRender = compile(require('node:child_process').execFileSync('git',
  ['show','dbaaf62:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
// Isolate the earlier weather-bottom regression from the intentionally new
// agenda redistribution; the remaining tests exercise the production renderer.
const weatherBottomAfter=compile(raw.replace('const MEDIUM_RAIN_SLOT_FILL = .60;','const MEDIUM_RAIN_SLOT_FILL = .68;').replace("const color='#15BEF3';","const color='#25C9F4';").replace('if(isToday&&rollingToday&&lens&&shrinks&&nextBounds)','if(false&&isToday&&rollingToday&&lens&&shrinks&&nextBounds)').replace('function timelineTodayCompressionBoundary(item) {','function timelineTodayCompressionBoundary(item) { return Infinity;'));
const weatherBottomBefore=compile(require('node:child_process').execFileSync('git',[
  'show','4f72842:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
const carryoverBefore=compile(require('node:child_process').execFileSync('git',[
  'show','e281c54:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
const centerX = op => op.rect.x + op.rect.width / 2;
const lens = model => flatten(model.image).find(op=>op.type==='titleGlass');
const midnightAt = model => model.hourLegend.x+model.temporal.midnightX;
const number = (ops,hour) => ops.find(op=>op.type==='hourRulerNumber'&&op.text===String(hour));

function assertTimelineOutline(model, timeline) {
  const {ops}=model.image;
  const layers=flatten(model.image);
  const outline=layers.find(op=>op.type==='timelineGlass');
  const weekly=layers.find(op=>op.type==='mediumWeather'&&op.weekly);
  const upper=lens(model).rect, upperBottom=upper.y+upper.height;
  const graphBottom=weekly.rect.y+weekly.rect.height;
  const weekRule=ops.find(op=>op.type==='fillRect'&&op.state.fill.hex==='FFFFFF'&&op.state.fill.alpha===.46);
  assert.equal(weekRule.rect.x,weekly.rect.x);
  assert.equal(weekRule.rect.width,weekly.rect.width);
  assert(!weekRule.weekEdgeFade,'The weekly baseline remains visible to both edges');
  assert(weekRule.rect.height>0&&weekRule.rect.height<1.5);
  assert(Math.abs(weekRule.rect.y+weekRule.rect.height-graphBottom)<1e-7,'The thin rule ends at the weekly graph bottom');
  const topRule=ops.find(op=>op.weeklyBaseline&&op.rect.y===weekly.rect.y);
  assert(topRule,'A matching line starts at the weekly graph top');
  assert.equal(topRule.rect.x,weekRule.rect.x);
  assert.equal(topRule.rect.width,weekRule.rect.width);
  assert.equal(topRule.rect.height,weekRule.rect.height);
  assert.equal(topRule.state.fill.css(),weekRule.state.fill.css());
  assert.equal(topRule.weekMask,lens(model).path,'The top line follows the moving lens');
  assert.equal(topRule.lensGraphRect,weekly.rect);
  assert(Math.abs(upper.y-(weekly.rect.y-5))<1e-7,'The weekly lens keeps its original top');
  assert(Math.abs(upperBottom-graphBottom-5)<1e-7,'The weekly lens extends equally above and below the graph');
  assert(!lens(model).weekEdgeFade,'The weekly frame must not be clipped to the graph fade');
  const capsule=ops.find(op=>op.type==='weekdayCapsule');
  const upperGap=upper.y-(capsule.rect.y+capsule.rect.height);
  assert(Math.abs(outline.rect.y-upperBottom-upperGap)<1e-7,
    'The two frame gaps match the distance beneath the weekday capsule');
  const timelineContent=layers.filter(op=>op===timeline||['mediumTimelineRain','mediumTimelineWind'].includes(op.type)||
    op.type==='translucentChart'||op.role==='birthday-chart'||op.ink?.markerColor||
    /^\+\d+ [ELA]\.$/.test(op.text??''));
  const rulerMarks=ops.filter(op=>op.type==='fillRect'&&
    ['AFBBCD','F7F9FD'].includes(op.state.fill.hex));
  const rulerTop=Math.min(...rulerMarks.map(op=>op.rect.y));
  assert.equal(outline.path.at(-1)[0],'closePath');
  assert(outline.lightRim&&lens(model).lightRim);
  const weatherLayer=ops.find(op=>op.image?.ops?.includes(timeline));
  assert.deepEqual(weatherLayer?.image.outerClip,outline.path,'The weather and agenda share the frame contour');
  const badgeLayer=ops.find(op=>op.image?.ops&&flatten(op.image).some(child=>/^\+\d+ [ELA]\.$/.test(child.text??'')));
  if(badgeLayer)assert.deepEqual(badgeLayer.image.outerClip,outline.path,'Overflow badges share the frame contour');
  const dayRules=ops.find(op=>op.image?.dayBoundaryOverlay);
  if(dayRules)assert.deepEqual(dayRules.image.outerClip,outline.path,'Day dividers share the frame contour');
  for(const band of ops.filter(op=>op.type==='weekendBand'&&op.rect.y>=timeline.rect.y))
    assert.deepEqual(band.path,outline.path,'Weekend colors stay inside the frame contour');
  assert(timelineContent.every(op=>layers.indexOf(op)<layers.indexOf(outline)),
    'The frame stays above weather, cards, birthdays, reminders and overflow badges');
  assert.equal(outline.frameBand.top,timeline.rect.y);
  assert.equal(rulerTop-outline.frameBand.bottom,5,'The ruler stays five canvas pixels below the existing frame band');
  const tickBottom=Math.max(...rulerMarks.map(op=>op.rect.y+op.rect.height));
  const labelTop=Math.min(...ops.filter(op=>op.type==='hourRulerNumber').map(op=>op.rect.y));
  assert(labelTop>tickBottom,'Hour numbers stay clear of the lowered ticks');
  const bottom=outline.rect.y+outline.rect.height;
  assert(outline.rect.y>=outline.frameBand.top&&Math.abs(bottom-timeline.rect.y-timeline.rect.height)<1e-7&&bottom<rulerTop,
    'Weather reaches the rounded lower border while the frame remains above the hour ticks');
  assert.equal(timeline.rainBase,bottom,'Rain reaches the lower border of the weather plot');
  assert(timeline.uvBars.every(bar=>bar.bottom===bottom),'UV also extends to the same lower boundary');
  const cornerWidth=frame=>frame.path[0][1]-frame.rect.x;
  assert(Math.abs(cornerWidth(outline)-cornerWidth(lens(model)))<1e-7,
    'The two frames have the same curvature with an unclipped weekly lens');
  const midnight=ops.find(op=>op.image?.dayBoundaryOverlay);
  assert(ops.indexOf(midnight)<ops.indexOf(outline));
  const midnightStroke=flatten(midnight.image).find(op=>op.type==='fillRect');
  const dividerImage=midnight.image.ops.find(op=>op.image?.ops?.includes(midnightStroke));
  const timelineMoon=ops.find(op=>op.type==='mediumMoon'&&op.marks.length===1);
  assert(dividerImage&&timelineMoon,'The timeline contains the divider and moon');
  assert(Math.abs(dividerImage.rect.y+midnightStroke.rect.y-timelineMoon.marks[0].y)<1e-6,
    'The midnight line begins at the moon center');
  assert(ops.indexOf(midnight)<ops.indexOf(timelineMoon),'The moon covers the divider');
  const weekDividers=ops.find(op=>op.type==='mediumWeekDividers');
  assert.equal(weekDividers.color.css(),midnightStroke.state.fill.css());
  assert(weekDividers.width<1.4&&weekDividers.focusWidth<5.2&&weekDividers.focusWidth>weekDividers.width);
}

async function main() {
  const {d,host,options}=await fixture();
  const {sharedBackground}=await import('../scripting/scripts/Calendar%20Timeline%20Scripting/shared-background.js');
  const background=await canvas.loadImage(Buffer.from(sharedBackground,'base64'));
  host.loadWidgetBackdrop=()=>({native:background,size:{width:background.width,height:background.height}});
  host.DrawContext=class extends d.DrawContext{
    makeRaster(crop){
      const native=canvas.createCanvas(crop.width,crop.height);
      native.getContext('2d').putImageData(new canvas.ImageData(
        new Uint8ClampedArray(crop.pixels),crop.width,crop.height),0,0);
      return {native,size:{width:crop.width,height:crop.height}};
    }
  };

  function paint(image) {
    const {width,height}=image.size;
    const output=canvas.createCanvas(Math.ceil(width),Math.ceil(height)), ctx=output.getContext('2d');
    const bridge=new Proxy(ctx,{
      set(o,k,v){
        o[k]=k==='font'&&typeof v!=='string'?(typeof v==='number'?v+'px sans-serif':
          (/Bold|Heavy/.test(v.name)?'bold ':'')+v.size+'px '+(/Menlo/.test(v.name)?'monospace':'sans-serif')):v;
        return true;
      },
      get(o,k){
        if(k==='drawImage')return (source,...args)=>o.drawImage(source.image??source,...args);
        return typeof o[k]==='function'?o[k].bind(o):o[k];
      },
    });
    for(const part of d.segments(image)){
      if(part.type==='canvas'){
        if(part.weekBlurRadius){
          const map=pass=>part.ops.map(op=>({...op,weekBlurRadius:undefined,weekPass:pass}));
          const base=paint({size:image.size,ops:map('outsideBase')});
          const blurred=canvas.createCanvas(output.width,output.height),b=blurred.getContext('2d');
          b.filter='blur('+part.weekBlurRadius+'px)';b.drawImage(base,0,0);b.filter='none';
          const mask=canvas.createCanvas(output.width,output.height),m=mask.getContext('2d');
          const graph=part.ops[0].lensGraphRect;
          if(graph){m.beginPath();m.rect(graph.x,graph.y,graph.width,graph.height);m.clip();}
          m.beginPath();m.moveTo(0,0);m.lineTo(0,height);m.lineTo(width,height);m.lineTo(width,0);m.closePath();
          for(const [method,...args] of part.weekMask??[])m[method](...args);
          m.fillStyle='white';m.fill();b.globalCompositeOperation='destination-in';b.drawImage(mask,0,0);ctx.drawImage(blurred,0,0);
          ctx.drawImage(paint({size:image.size,ops:map('focused')}),0,0);
        }else if(part.edgeFade){
          const layer=paint({size:image.size,ops:part.ops.map(op=>({...op,weekEdgeFade:undefined}))});
          const mask=canvas.createCanvas(output.width,output.height),maskCtx=mask.getContext('2d');
          d.drawWeeklyEdgeMask(maskCtx,part.edgeFade);
          const layerCtx=layer.getContext('2d');
          layerCtx.globalCompositeOperation='destination-in';layerCtx.drawImage(mask,0,0);
          ctx.drawImage(layer,0,0);
        }else d.replay(bridge,part.ops.filter(o=>o.type!=='weekdayDividers'),width,height,width,height,()=>null);
      }else ctx.drawImage(paint(part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
    }
    if(image.outerClip){
      ctx.globalCompositeOperation='destination-in';
      ctx.beginPath();
      for(const [method,...args] of image.outerClip)ctx[method](...args);
      ctx.fillStyle='#FFFFFE';ctx.fill();
    }
    if(image.blurRadius){
      const blur=canvas.createCanvas(output.width,output.height),target=blur.getContext('2d');
      target.filter='blur('+image.blurRadius+'px)';target.drawImage(output,0,0);
      return blur;
    }
    return output;
  }

  const at=(day,h=0,m=0)=>new Date(2026,11,day,h,m);
  const event=(id,title,start,end,color,other={})=>({kind:'event',identifier:id,title,start,end,color,isAllDay:false,...other});
  const items=[
    event('projeto','Jornada de projeto',at(17,22),at(18,9),'#D46C64'),
    event('reuniao','Reunião de amanhã',at(18,14),at(18,19),'#5DB392'),
    event('cobertura','Conferir a cobertura',at(17,18),at(18),'#FDA857',{kind:'reminder'}),
  ];
  const dayTemps=[[20,31],[22,31],[20,30],[21,28],[20,29],[21,30],[22,30]];
  const daily=Object.fromEntries(dayTemps.map(([minimum,maximum],i)=>[
    '2026-12-'+(13+i),{minimum,maximum,symbol:'d0',dailyRainChance:i>1?80:0},
  ]));
  const hours=Array.from({length:169},(_,i)=>{
    const h=i%24,day=Math.floor(i/24),wet=day>=2&&(h>=19&&h<=22||day===4&&h>=14&&h<=15);
    return {timestamp:+at(13)+i*3600000,temperature:24+5*Math.sin((h-8)*Math.PI/12),
      rainMM:wet?1.3+(h%3)*.6:0,rainChance:wet?80+(h%3)*8:0,headerRainChance:wet?80+(h%3)*8:0,
      isDay:h>=6&&h<19,symbol:wet?'d22':'d0'};
  });

  const out=process.env.CALENDAR_FORECAST_PREVIEW;
  if (out) fs.mkdirSync(out,{recursive:true});
  const hourMs=3600000;
  const workColors=['#72A6E3','#A99CE1','#79C4A5','#E5A665'];
  const dateAt=(day,h)=>new Date(+at(day)+h*hourMs);
  const piled=Array.from({length:9},(_,i)=>event('dense-reminder-'+i,'Lembrete de hoje '+(i+1),
    at(17,7),at(18),'#89C971',{kind:'reminder'}));
  const crowdedItems=[
    ...piled,
    event('hidden','Evento de dia inteiro',at(17),at(18),'#FB7777',{isAllDay:true}),
    event('birthday-today','Bruno (31)',at(17),at(18),'#CF9BE2',{isBirthday:true,isAllDay:true}),
    event('dense-next-a','Jornada de amanhã',at(18),at(18,12),'#D46C64'),
    event('dense-next-b','Vistoria de amanhã',at(18),at(18,10),'#D46C64'),
    event('next-reminder','Revisar retorno da vistoria',dateAt(18,8.5),at(19),'#89C971',{kind:'reminder'}),
    event('untimed','Conferir pendências do dia',at(18),at(19),'#89C971',{kind:'reminder',sourceIsAllDay:true}),
    event('birthday-next','Alice (30)',at(18),at(19),'#CF9BE2',{isBirthday:true,isAllDay:true}),
    ...[13,14,15,16,17,19].flatMap((day,i)=>[
      event('week-'+day,'Compromisso '+day,dateAt(day,8+i%2),dateAt(day,11.5),workColors[i%4]),
      event('week-late-'+day,'Reunião '+day,dateAt(day,13),dateAt(day,17),workColors[(i+2)%4]),
      event('week-reminder-'+day,'Preparar documentos',dateAt(day,10+i%3),at(day+1),'#89C971',{kind:'reminder'}),
    ]),
  ];
  const chanceClusters={
    13:[[5,[10,24,45,61,67,51,28,12]]],
    14:[[15,[12,24,47,59,72,54,36,19,7]]],
    15:[[2,[13,28,42,37,16]],[16,[10,25,45,66,86,94,69,44]]],
    16:[[9,[12,23,38,54,41,26,12]],[20,[16,37,50,29]]],
    17:[[11,[10,24,46,65,89,84,77,65,57,43,31,19,8]]],
    18:[[1,[8,16,25,16,9]],[12,[10,18,30,43,63,74,86,73,58,32,19]]],
    19:[[5,[11,23,35,50,67,43,26,12]],[16,[9,17,27,39,31,18,10]]],
  };
  const forecast=hours.map(hour=>{
    const start=hour.timestamp-hourMs,date=new Date(start);
    const group=(chanceClusters[date.getDate()]??[]).find(([first,chances])=>date.getHours()-first>=0&&date.getHours()-first<chances.length);
    const chance=group?.[1][date.getHours()-group[0]]??0;
    const t=new Date(hour.timestamp),limits=daily['2026-12-'+t.getDate()];
    const phase=(1+Math.sin((t.getHours()-8)*Math.PI/12))/2;
    const temperature=limits ? limits.minimum+(limits.maximum-limits.minimum)*phase : hour.temperature;
    const dryClouds=t.getHours()>=7&&t.getHours()<=12 ? 35*Math.sin((t.getHours()-6)*Math.PI/8) : 0;
    const cloudiness=Math.max(dryClouds,chance>10?Math.min(100,chance+16):0);
    return {...hour,temperature,rainStartTimestamp:start,rainChance:chance,headerRainChance:chance,rainMM:chance*.02,cloudiness,
      uvIndex:Math.max(0,11*Math.sin(Math.PI*(t.getHours()-6)/12))};
  });
  const atSize = (width,height,family='systemMedium')=>({width,height,family});
  const weather = (ops,weekly)=>ops.find(op=>op.type==='mediumWeather'&&op.weekly===weekly);
  const timelineLabels = ops=>ops.find(op=>op.type==='mediumTimelineTemperatures');
  function paintLabels(ops,nativeMetrics=false,initialOpacity=1,unreadableAlpha=false,keepWeekMask=false,noSolarGlow=false) {
    const ctx=canvas.createCanvas(1092,510).getContext('2d');
    ctx.globalAlpha=initialOpacity;
    const texts=[],shadows=[],scales=[],arcs=[];
    const arc=ctx.arc.bind(ctx);ctx.arc=(...args)=>{arcs.push(args);arc(...args);};
    const scale=ctx.scale.bind(ctx);
    ctx.scale=(x,y)=>{scales.push([x,y]);scale(x,y);};
    let pathStrokes=0;const strokeColors=[],strokeDetails=[];
    const stroke=ctx.stroke.bind(ctx);
    ctx.stroke=(...args)=>{pathStrokes++;strokeColors.push(ctx.strokeStyle);strokeDetails.push({color:ctx.strokeStyle,alpha:ctx.globalAlpha,cap:ctx.lineCap,join:ctx.lineJoin,width:ctx.lineWidth});stroke(...args);};
    const strokeText=ctx.strokeText.bind(ctx);
    ctx.strokeText=(text,x,y)=>{
      shadows.push({text,x,y,color:ctx.strokeStyle,width:ctx.lineWidth,blur:ctx.shadowBlur,shadowColor:ctx.shadowColor});
      strokeText(text,x,y);
    };
    const measureText=ctx.measureText.bind(ctx);
    const fillText=ctx.fillText.bind(ctx);
    ctx.fillText=(text,x,y)=>{
      const ink=measureText(text);
      texts.push({text,font:ctx.font,color:ctx.fillStyle,opacity:ctx.globalAlpha,left:x-ink.width/2,right:x+ink.width/2,
        top:y-ink.actualBoundingBoxAscent,bottom:y+ink.actualBoundingBoxDescent});
      fillText(text,x,y);
    };
    const bridge=new Proxy(ctx,{
      set(o,k,v){
        if(k==='globalAlpha'&&unreadableAlpha)assert(Number.isFinite(v),'Canvas opacity must stay finite');
        if(noSolarGlow&&k==='shadowBlur')v=0;
        o[k]=k==='font'&&typeof v!=='string'
          ? (typeof v==='number'?v+'px sans-serif':'bold '+v.size+'px sans-serif') : v;
        return true;
      },
      get(o,k){
        if(k==='globalAlpha'&&unreadableAlpha)return undefined;
        if(k==='measureText'&&nativeMetrics)return text=>{
          const m=measureText(text);
          return {...m,actualBoundingBoxAscent:0,actualBoundingBoxDescent:parseFloat(o.font.replace(/^bold /,''))*.72};
        };
        return typeof o[k]==='function'?o[k].bind(o):o[k];
      },
    });
    d.replay(bridge,keepWeekMask?ops:ops.map(op=>({...op,weekMask:undefined})),1092,510,1092,510,()=>null);
    return {texts,ctx,shadows,pathStrokes,scales,strokeColors,strokeDetails,arcs};
  }
  function assertThermalLabelSide(marks,texts) {
    const labels=texts.filter(({text})=>text.endsWith('°'));
    assert.equal(labels.length,marks.length);
    for (const [i,mark] of marks.entries()) {
      const {text,left,right,top,bottom}=labels[i];
      assert.equal(text,mark.value);
      const gap=mark.y-bottom;
      assert(gap>=6 && gap<=33,text+' stays near the correct side of its curve point');
      const inset=(right-left)/2+4;
      const anchor=Math.max(mark.left+inset,Math.min(mark.right-inset,mark.x));
      assert(Math.abs((left+right)/2-anchor)<=22,text+' stays by the correct time on the curve');
    }
  }
  function assertProportionalWeather(weekly,timeline){
    const fractions=graph=>{
      const {top,bottom}=graph.temperatureScale;
      return [(top-graph.rect.y)/graph.rect.height,(bottom-graph.rect.y)/graph.rect.height,
        (graph.rect.y+graph.rect.height-graph.uvScaleTop)/graph.rect.height];
    };
    const upper=fractions(weekly),lower=fractions(timeline);
    upper.forEach((fraction,i)=>assert(Math.abs(fraction-lower[i])<1e-7,
      'The same temperature and UV use the same panel-relative height'));
    assert.equal(weekly.temperatureScale.low,timeline.temperatureScale.low);
    assert.equal(weekly.temperatureScale.high,timeline.temperatureScale.high);
    assert.equal(weekly.temperatureScale.uvScaleMaximum,timeline.temperatureScale.uvScaleMaximum);
    assert(timeline.weatherMarks.every(mark=>timeline.obstacles.every(obstacle=>mark.y+10*mark.scale<obstacle.y)),
      'The solar, cloud and precipitation lanes stay above agenda content');
  }
  function assertCloudContour(weekly,timeline){
    for(const graph of [weekly,timeline]){
      const axis=graph.cloudAxisY;
      const spans=[
        {left:260,right:360,startHeight:2,endHeight:2},
        {left:360,right:460,startHeight:2,endHeight:7},
        {left:460,right:560,startHeight:7,endHeight:3},
        {left:560,right:660,startHeight:3,endHeight:3},
      ];
      const bands=spans.map(span=>({...span,y:axis-10,alpha:.7,
        height:Math.max(span.startHeight,span.endHeight)}));
      const layer=graph.weekly?{...graph,curve:[],bars:[],uvBars:[],wind:null,
        rainProbability:[],weatherMarks:[],lineMarks:[],agenda:null,cloudBands:bands}:
        {type:'mediumTimelineClouds',rect:graph.rect,bands};
      const ink=paintLabels([layer]).ctx;
      const thickness=x=>{
        const pixels=ink.getImageData(x,Math.floor(axis)-8,1,17).data;
        return pixels.filter((value,index)=>index%4===3&&value>70).length;
      };
      assert(thickness(260)<thickness(312)&&thickness(659)<thickness(610),
        'Each cloud narrows to a point at both ends');
      assert(thickness(365)<thickness(405)&&thickness(405)<thickness(459)&&
        thickness(459)>thickness(520)&&thickness(520)>=thickness(555),
        'The cloud grows and thins continuously with coverage');
      for(const x of [365,405,459,520,555]){
        assert(Math.abs(thickness(x+1)-thickness(x))<=2,'There is no step or seam in the contour');
      }
    }
  }
  function assertAmoledPanels(model,bitmap) {
    const bases=model.image.ops.filter(op=>op.type==='mediumPanelBase');
    assert.equal(bases.length,2,'Both graph interiors have a black base');
    const frame=flatten(model.image).find(op=>op.type==='timelineGlass');
    assert.equal(bases[1].clip,frame.path,'The lower black base respects the rounded outline');
    const pixel=(ctx,x,y)=>[...ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data];
    const black=[0,0,0,255];
    for(const {rect,clip} of bases){
      const op=bases.find(base=>base.rect===rect);
      const isolated=paint({...model.image,ops:[op]}).getContext('2d');
      const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
      assert.deepEqual(pixel(isolated,cx,cy),black,'The fill is exactly HEX #000000');
      assert.equal(pixel(isolated,rect.x-2,cy)[3],0,'The fill stays inside the panel bounds');
      if(clip)assert.equal(pixel(isolated,rect.x+1,rect.y+1)[3],0,'The rounded corner reveals the outer backdrop');
    }
    const composite=bitmap.getContext('2d');
    const external=paint({...model.image,ops:model.image.ops.slice(0,2)}).getContext('2d');
    for(const x of [1,bitmap.width-2])for(const y of [20,bitmap.height/2,bitmap.height-5]){
      assert.deepEqual(pixel(composite,x,y),pixel(external,x,y),'The exterior keeps the shared widget background');
    }
    for(const {rect} of [...bases,lens(model)]){
      const left=Math.ceil(rect.x+10),top=Math.ceil(rect.y+15);
      const ink=composite.getImageData(left,top,Math.floor(rect.width)-20,Math.floor(rect.height)-30).data;
      assert(ink.some((value,i)=>i%4===0&&value===0&&ink[i+1]===0&&ink[i+2]===0&&ink[i+3]===255),
        'Uncovered pixels stay pure black after all of the weather and glass layers render');
    }
  }
  function assertFocusedPeak(weekly,frame){
    const {x,y,width,height}=frame.rect,zoom=height/weekly.rect.height;
    const center=x+width/2;
    // Probe both sides of the moving lens in the upper curved part of its rim.
    for(const side of [-1,1]){
      const anchor=center+side*(width/2-13)/zoom;
      const peak={x:anchor,y:weekly.temperatureScale.top,value:'38°',temperature:38,
        maximum:true,left:center-width/2,right:center+width/2};
      const op={...weekly,weekPass:'focused',agenda:null,curve:[],bars:[],uvBars:[],
        wind:null,cloudBands:[],rainProbability:[],weatherMarks:[],lineMarks:[peak]};
      const result=paintLabels([op],false,1,false,true);
      assert.equal(result.texts.length,1,'The peak is drawn once at either lens edge');
      assert.equal(paintLabels([{...op,weekPass:'outsideBase'}],false,1,false,true).texts.length,0,
        'A focused peak never leaves a duplicate outside the lens');
      const ink=result.texts[0];
      const scaleX=unscaled=>center+(unscaled-center)*zoom;
      const scaleY=unscaled=>y+(unscaled-weekly.rect.y)*zoom;
      const path=result.ctx;
      path.beginPath();
      for(const [method,...args] of frame.path)path[method](...args);
      for(const textX of [ink.left-2,ink.right+2])for(const textY of [ink.top-2,ink.bottom+2]){
        assert(path.isPointInPath(scaleX(textX),scaleY(textY)),
          'All digits, the degree sign and outline fit inside the rounded lens');
      }
    }
  }
  function assertWeekdayAndDateInk(op,ctx,expected){
    const {rect,title,filled}=op;
    const date=filled?[255,255,255]:[228,233,240];
    const pixels=ctx.getImageData(Math.floor(rect.x),Math.floor(rect.y),
      Math.ceil(rect.width),Math.ceil(rect.height)).data;
    const contains=rgb=>{
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]>=250&&rgb.every((channel,j)=>Math.abs(pixels[i+j]-channel)<=2))return true;
      }
      return false;
    };
    assert(contains(expected),title+' paints its weekday name in the expected color');
    assert(contains(date),title+' keeps the date light');
  }
  const assertWeekendLabelColor=(op,ctx)=>assertWeekdayAndDateInk(op,ctx,
    op.title.startsWith('DOM ')?[255,105,115]:[113,186,255]);
  for (const [width,height] of [[329,155],[364,170],[402,186]]) {
    const run = (date,readings=forecast,entries=crowdedItems,holidayDates=new Set())=>render(host,options(date,entries,{
      displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},hourlyWeather:{hours:readings,daily},holidayDates,
    }));
    const model=await run(at(17,15,6));
    const previous=await previousRender(host,options(at(17,15,6),crowdedItems,{
      displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},
      hourlyWeather:{hours:forecast,daily},holidayDates:new Set(),
    }));
    const beforeOps=flatten(previous.image),afterOps=flatten(model.image);
    const beforeBottom=await weatherBottomBefore(host,options(at(17,15,6),crowdedItems,{
      displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},
      hourlyWeather:{hours:forecast,daily},holidayDates:new Set(),
    }));
    const isolatedWeatherAfter=await weatherBottomAfter(host,options(at(17,15,6),crowdedItems,{
      displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},
      hourlyWeather:{hours:forecast,daily},holidayDates:new Set(),
    }));
    const beforeBottomOps=flatten(beforeBottom.image),weatherAfterOps=flatten(isolatedWeatherAfter.image);
    const oldWeather=weather(beforeBottomOps,false),newWeather=weather(weatherAfterOps,false);
    const unchanged=ops=>ops.filter(op=>op.ink||op.type==='translucentChart'||op.type==='weekdayCapsule'||
      op.type==='titleGlass'||op.type==='timelineGlass'||op.type==='hourRulerNumber'||(op.type==='mediumWeather'&&op.weekly));
    assert.deepEqual(unchanged(beforeBottomOps),unchanged(weatherAfterOps),'Agenda, birthdays, week lens, ring, and hour labels keep all geometry and styling');
    assert.equal(oldWeather.cloudAxisY,newWeather.cloudAxisY,'Cloud and moon levels are unchanged');
    assert.deepEqual(oldWeather.cloudBands,newWeather.cloudBands,'Cloud widths and profiles stay fixed');
    assert.deepEqual(oldWeather.weatherMarks,newWeather.weatherMarks,'Upper precipitation symbols remain clear of the agenda');
    assert(newWeather.rainBase>oldWeather.rainBase,'Rain baseline moves down to the lower border');
    assert.equal(newWeather.rect.y,oldWeather.rect.y,'Only the weather lower extent changes');
    assert.deepEqual(beforeBottom.touchSplit,isolatedWeatherAfter.touchSplit,'All touch regions remain unchanged');
    const weekBefore=weather(beforeOps,true),weekAfter=weather(afterOps,true);
    const lowerBefore=beforeOps.find(op=>op.type==='timelineGlass');
    const lowerAfter=afterOps.find(op=>op.type==='timelineGlass');
    assert.equal(weekAfter.rect.y,weekBefore.rect.y,'The weekly chart keeps its upper edge');
    assert(Math.abs(weekAfter.rect.height-(weekBefore.rect.height-3))<1e-8,'The weekly chart shrinks by 3 canvas pixels');
    assert.equal(lens(model).rect.y,lens(previous).rect.y,'The moving lens keeps its upper edge');
    assert(Math.abs(lens(model).rect.height-(lens(previous).rect.height-3))<1e-8,'The moving lens shrinks with the chart');
    const capsuleAfter=afterOps.find(op=>op.type==='weekdayCapsule');
    const capsuleGap=lens(model).rect.y-(capsuleAfter.rect.y+capsuleAfter.rect.height);
    assert(Math.abs(lowerAfter.rect.y-lens(model).rect.y-lens(model).rect.height-capsuleGap)<1e-8,
      'The timeline frame starts one capsule gap below the weekly lens');
    assert(lowerAfter.rect.y<lowerBefore.rect.y-3,'The timeline expands upward to match the capsule gap');
    assert(lowerAfter.rect.y+lowerAfter.rect.height>lowerBefore.rect.y+lowerBefore.rect.height,
      'The timeline expands into the space recovered from the hour legend');
    const labels=afterOps.filter(op=>op.type==='hourRulerNumber');
    const marks=afterOps.filter(op=>op.type==='fillRect'&&['AFBBCD','F7F9FD'].includes(op.state.fill.hex));
    assert(Math.abs(Math.max(...labels.map(op=>op.rect.y+op.rect.height))-
      Math.min(...marks.map(op=>op.rect.y))-capsuleAfter.rect.height)<1e-7,
      'The hour ruler and labels occupy the same height as the weekday capsule');
    assert(labels.every(op=>op.font.name==='SFProText-Medium'&&op.font.size===27),
      'Hours and regular weekdays use the same system font');
    assert(Math.abs(capsuleAfter.rect.y-(510-Math.max(...labels.map(op=>op.rect.y+op.rect.height))))<1e-7,
      'Top and bottom legend margins are equal');
    assert(model.touchSplit.charts.every(rect=>rect.y>=lowerAfter.rect.y&&rect.y+rect.height<=lowerAfter.rect.y+lowerAfter.rect.height),
      'Agenda rows remain inside the frame with a small clearance');
    if(width===364){
      const readings=forecast.map(hour=>{
        const time=new Date(hour.timestamp-hourMs/2);
        const localHour=time.getHours()+time.getMinutes()/60;
        const clear=time.getDate()===17&&localHour<14;
        const strength=Math.max(0,Math.sin(Math.PI*(localHour-6)/13));
        return {...hour,rainMM:0,rainChance:0,headerRainChance:0,cloudiness:clear?0:100,
          solarRadiation:strength*(clear?1000:125)};
      });
      const solarModel=await run(at(17,9),readings);
      const [upper,lower]=flatten(solarModel.image).filter(op=>op.type==='mediumDaylight');
      const wetLayers=flatten(solarModel.image);
      for(const weekly of [true,false]){
        const graph=weather(wetLayers,weekly);
        const deepest=Math.max(...graph.cloudBands.map(band=>band.height));
        assert(deepest>(weekly?7:12),'Full cloud cover produces a visibly wider silhouette');
      }
      const [clear,cloudy]=lower.bands;
      assert(clear.solarTop-clear.top>upper.bands[4].solarTop-upper.bands[4].top,
        'The timeline has a larger solar inset than the weekly cards');
      const peak=band=>Math.max(...band.solar.map(stop=>stop.strength));
      assert(peak(clear)>.9&&peak(cloudy)<.14,'Predicted irradiance controls both bright and muted daylight');
      for(const [index,band] of lower.bands.entries()){
        assert.deepEqual(band.solar,upper.bands[4+index].solar,
          'A clipped timeline shares the full solar profile of its weekday');
        assert.equal(band.solar[0].strength,0);
        assert.equal(band.solar.at(-1).strength,0);
      }
      const solarInk=paintLabels([upper]).ctx, timelineInk=paintLabels([lower]).ctx;
      const alpha=(ctx,band,y)=>{
        const strongest=band.solar.reduce((a,b)=>a.strength>b.strength?a:b);
        const x=Math.floor(band.dawn+strongest.position*(band.dusk-band.dawn));
        return ctx.getImageData(x,y,1,1).data[3];
      };
      const top=(ctx,band)=>alpha(ctx,band,Math.round(band.solarTop)+16);
      const bottom=(ctx,band)=>alpha(ctx,band,Math.round(band.bottom)-1);
      const sunnyTop=top(solarInk,upper.bands[4]), cloudyTop=top(solarInk,upper.bands[5]);
      const withoutGlow=paintLabels([upper],false,1,false,false,true).ctx;
      const glowY=Math.ceil(upper.bands[4].solarTop)+8;
      assert(alpha(solarInk,upper.bands[4],glowY)>alpha(withoutGlow,upper.bands[4],glowY),
        'The solar bar casts a visible glow around the strip');
      const sunnyBar=alpha(solarInk,upper.bands[4],Math.ceil(upper.bands[4].solarTop)+1);
      const cloudyBar=alpha(solarInk,upper.bands[5],Math.ceil(upper.bands[5].solarTop)+1);
      assert(sunnyBar>sunnyTop&&sunnyBar>cloudyBar*3,
        'The solar bar follows hourly radiation and stands above the daylight tint');
      assert(sunnyTop>45&&cloudyTop>=7,'Daylight starts with visible color at the top edge');
      assert(sunnyTop>cloudyTop*3,'The stronger forecast yields a brighter tint on the canvas');
      assert(bottom(solarInk,upper.bands[4])>sunnyTop*.75,'Strong sunlight reaches the bottom with a bright tint');
      const cloudyBottom=bottom(solarInk,upper.bands[5]);
      assert(cloudyBottom>0&&cloudyBottom<cloudyTop*.5,'Weaker sunlight reaches the bottom with a faint tint');
      const outline=solarModel.image.ops.find(op=>op.type==='timelineGlass');
      const timelineTop=alpha(timelineInk,clear,Math.ceil(clear.solarTop)+16), timelineBottom=bottom(timelineInk,clear);
      assert(timelineTop>45&&timelineBottom>timelineTop*.75,'Strong sunlight fills the timeline from top to bottom');
      const rim=outline.rect;
      assert(Math.abs(clear.bottom-rim.y-rim.height)<1e-7,'The solar background stops at the lower rim');
      assert.equal(lower.clip,outline.path,'The sunlight respects the rounded corners of the timeline frame');
      const legacy=await run(at(17,9),readings.map(({solarRadiation,...hour})=>hour));
      const [,fallback]=flatten(legacy.image).filter(op=>op.type==='mediumDaylight');
      assert(peak(fallback.bands[0])>peak(fallback.bands[1])*2,'Older weather records still use cloud-adjusted daylight');
      if(out)fs.writeFileSync(path.join(out,'Calendar-Timeline-intensidade-solar-3x.png'),paint(solarModel.image).toBuffer('image/png'));
    }
    const holiday=await run(at(17,15,6),forecast,crowdedItems,new Set(['2026-12-17','2026-12-19']));
    const holidayOps=holiday.image.ops;
    const holidayLabels=holidayOps.filter(op=>op.type==='weekdayCapsule'&&op.weekdayColor==='#FFDA55');
    assert.deepEqual(holidayLabels.map(op=>op.title),['QUI 17','SAB 19']);
    const {ctx:holidayInk}=paintLabels(holidayLabels.map(op=>({...op,focusLeft:undefined,focusRight:undefined})),true);
    for(const label of holidayLabels)assertWeekdayAndDateInk(label,holidayInk,[255,218,85]);
    const {x,y,width:labelWidth}=holidayLabels[0].rect;
    assert.deepEqual([...holidayInk.getImageData(Math.floor(x+labelWidth/2),Math.floor(y+4),1,1).data],
      [218,52,69,255],'A holiday changes the lettering without changing today’s capsule');
    assert.deepEqual(holidayOps.filter(op=>op.type==='weekendBand'),
      model.image.ops.filter(op=>op.type==='weekendBand'),
      'A holiday keeps the regular day background and the normal weekend bands');
    assert.equal(holiday.timelineBackground,model.timelineBackground);
    if(out&&width===364){
      const completedExamples=[[16,9,1],[17,16,5],[18,8,12]].flatMap(([day,hour,count])=>
        Array.from({length:count},(_,index)=>event('preview-complete-'+day+'-'+index,'Concluído',
          at(day,hour),at(day+1),'#E5A665',{kind:'reminder',isCompleted:true})));
      const preview=await run(at(17,15,6),forecast,[...crowdedItems,...completedExamples],
        new Set(['2026-12-17','2026-12-19']));
      fs.writeFileSync(path.join(out,'Calendar-Timeline-feriado-3x.png'),paint(preview.image).toBuffer('image/png'));
    }
    const extended=forecast.concat(forecast.slice(-24).map(h=>({...h,
      timestamp:h.timestamp+24*hourMs,rainStartTimestamp:h.rainStartTimestamp+24*hourMs})));
    const nextWeek=forecast.map(h=>({...h,
      timestamp:h.timestamp+168*hourMs,rainStartTimestamp:h.rainStartTimestamp+168*hourMs}));
    const upcomingItems=[
      ...['Pagar fatura','Pagar mensalidade'].map((title,i)=>
        event('monday-date-only-'+i,title,at(21),at(22),'#FF9500',{kind:'reminder',sourceIsAllDay:true})),
      event('crossing-edge','Vistoria de segunda',at(21,11,45),at(21,14),'#72A6E3'),
      event('afternoon-event','Reunião de segunda',at(21,15),at(21,16),'#A99CE1')
    ];
    const upcoming=await run(at(20,13,11),nextWeek,upcomingItems);
    const upcomingWeek=weather(flatten(upcoming.image),true);
    const upcomingLens=lens(upcoming).rect, lensRight=upcomingLens.x+upcomingLens.width;
    const mondayWidth=upcomingWeek.rect.width/7, monday=upcomingWeek.rect.x+mondayWidth;
    const mondayHour=(hour,minute=0)=>monday+mondayWidth*(hour+minute/60)/24;
    const [dateOnly]=upcomingWeek.agenda.reminders;
    assert.equal(dateOnly.count,2);
    assert(dateOnly.untimed&&Math.abs(dateOnly.x-mondayHour(6))<1e-6,
      'Monday date-only reminders share the visual 06:00 used by the timeline');
    assert(dateOnly.left>upcomingLens.x&&dateOnly.x+dateOnly.size/2<lensRight);
    const nearBoundary=await run(at(20,13,11),nextWeek,[
      event('edge-reminder','Conferir material',at(21,13,10),at(22),'#82CE71',{kind:'reminder'}),
      event('afternoon-reminder','Confirmar entrega',at(21,13,12),at(22),'#82CE71',{kind:'reminder'})
    ]);
    const markers=weather(flatten(nearBoundary.image),true).agenda;
    const [edge,afternoon]=markers.reminders;
    assert(edge.x+edge.size/2<=lensRight+1e-6,
      'A reminder inside the window stays inside the lens even near its edge');
    assert(afternoon.left>=lensRight-1e-6,'The 13:12 reminder stays outside a window that ends at 13:11');
    const [edgeEvent,lateEvent]=upcomingWeek.agenda.events;
    assert(edgeEvent.count===1&&edgeEvent.left>=monday&&edgeEvent.x+edgeEvent.size/2<=lensRight+1e-6,
      'The earlier event remains within the focused portion of Monday');
    assert(lateEvent.count===1&&lateEvent.left>=lensRight&&lateEvent.x<=mondayHour(15)+lateEvent.size,
      'The later event follows its scheduled time outside the lens');
    if(out&&width===364)fs.writeFileSync(path.join(out,'Calendar-Timeline-moldura-segunda-3x.png'),paint(upcoming.image).toBuffer('image/png'));
    for(const [day,hour,minute] of [[19,0,0],[19,12,0],[19,19,49],[19,23,50],[20,0,0]]){
      const weekend=await run(at(day,hour,minute),extended,[...crowdedItems,
        event('sun','Visita de domingo',at(20,8),at(20,12),'#72A6E3')]);
      const weekendOps=flatten(weekend.image);
      const panel=weather(weekendOps,true);
      if(hour===0){
        const today=weekendOps.find(op=>op.type==='weekdayCapsule'&&op.filled);
        assert.equal(today.title,day===19?'SAB 19':'DOM 20');
        const {ctx}=paintLabels([today],true);
        assertWeekendLabelColor(today,ctx);
        if(day===19){
          const {x,y,width}=today.rect;
          const [red,green,blue,alpha]=ctx.getImageData(Math.floor(x+width/2),Math.floor(y+4),1,1).data;
          assert([red,green,blue].every((channel,i)=>Math.abs(channel-[30,69,118][i])<=2));
          assert(alpha>220&&alpha<255,'The selected Saturday capsule has a translucent blue fill');
        }
      }
      if(day===19){
        assert.equal(panel.curve.length,10081);
        if(hour===19){
          const bands=weekend.image.ops.filter(op=>op.type==='weekendBand'&&op.rect.y>panel.rect.y);
          const [saturday,sunday]=bands;
          assert.equal(bands.length,2);
          const saturdayTile=weekend.image.ops.find(op=>op.type==='weekendBand'&&
            op.rect.y===panel.rect.y&&op.color.hex==='1E4576');
          assert(saturdayTile,'The Saturday tile uses the blue of the Saturday capsule');
          assert.deepEqual(saturday.color,saturdayTile.color,'Saturday has the same tint in both panels');
          assert.equal(sunday.color.hex,'F7114E');
          assert.equal(sunday.color.alpha,.09);
          assert.equal(saturday.rect.x,panel.rect.x);
          assert(Math.abs(sunday.rect.x+sunday.rect.width-panel.rect.x-panel.rect.width)<1e-6);
          const rulerMarks=weekend.image.ops.filter(op=>op.type==='fillRect'&&
            ['AFBBCD','F7F9FD'].includes(op.state.fill.hex));
          assert(rulerMarks.length>0);
          const rulerTop=Math.min(...rulerMarks.map(op=>op.rect.y));
          const bandBottom=rulerTop-5;
          assert(bands.every(({rect})=>Math.abs(rect.y+rect.height-bandBottom)<1e-6),
            'Both weekend bands retain their edge above the lowered ruler');
          assert(Math.abs(saturday.rect.x+saturday.rect.width-midnightAt(weekend))<1e-6);
          assert.equal(saturday.rect.x+saturday.rect.width,sunday.rect.x);
          const ctx=paint({...weekend.image,ops:bands}).getContext('2d');
          const {width:w,height:h}=weekend.image.size;
          assert.equal(ctx.getImageData(8,h-8,1,1).data[3],0);
          assert.equal(ctx.getImageData(w-9,h-8,1,1).data[3],0);
          const insideBottom=Math.floor(bandBottom)-5;
          const label=number(flatten(weekend.image),0);
          assert(label.rect.y>rulerTop);
          for(const x of [180,w-181]){
            assert(ctx.getImageData(x,insideBottom,1,1).data[3]>0);
            assert.equal(ctx.getImageData(x,Math.ceil(bandBottom),1,1).data[3],0);
            assert.equal(ctx.getImageData(x,Math.floor(label.rect.y),1,1).data[3],0);
          }
        }
        if(out&&width===364&&hour===19)fs.writeFileSync(path.join(out,'Calendar-Timeline-sabado-3x.png'),paint(weekend.image).toBuffer('image/png'));
      }
      assert(Math.abs(lens(weekend).rect.width*7-panel.rect.width)<1e-6,'Full 24-hour lens through Saturday');
      assert.equal(weekend.header.find(card=>card.selected).date,'2026-12-'+day);
      assert(weekend.header.some(card=>card.date==='2026-12-20'));
    }
    const ops=flatten(model.image), weekly=weather(ops,true), timeline=weather(ops,false);
    assertProportionalWeather(weekly,timeline);
    assertCloudContour(weekly,timeline);
    assertFocusedPeak(weekly,lens(model));
    const moons=ops.filter(op=>op.type==='mediumMoon');
    assert.equal(moons.length,2,'Weekly and timeline moon markers are drawn');
    assert.equal(moons[0].marks.length,6,'One moon marks each internal midnight');
    assert.equal(moons[0].weekMask,lens(model).path,'Weekly moon follows the moving lens mask');
    assert(moons[0].marks.every(mark=>Math.abs(mark.y-weekly.cloudAxisY)<1e-7),
      'Every weekly moon is centered on the cloud axis before magnification');
    assert.equal(moons[1].marks.length,1,'The timeline has exactly one visible midnight moon');
    assert(Math.abs(moons[1].marks[0].x-midnightAt(model))<1e-6,'Moon aligns with midnight');
    assert(Math.abs(moons[1].marks[0].y-timeline.cloudAxisY)<1e-7,
      'The timeline moon is centered on the cloud axis');
    assert(timeline.cloudBands.every(cloud=>Math.abs(cloud.y+10-timeline.cloudAxisY)<1e-7),
      'Cloud axis matches the rendered cloud baseline');
    const sameDate=moons[0].marks.find(mark=>mark.time===moons[1].marks[0].time);
    assert(sameDate&&JSON.stringify(sameDate.moon)===JSON.stringify(moons[1].marks[0].moon),
      'Weekly and timeline use the same phase for the same local midnight');
    assert.equal(moons[0].marks[0].size,Math.ceil(Math.hypot(19*.62,19*.75)+4)-2,
      'Weekly moons leave a small upper clearance while remaining on the cloud axis');
    const colorGraph={...weekly,weekMask:undefined,curve:[],bars:[],cloudBands:[],agenda:null,lineMarks:[],uvScaleTop:100,
      uvBars:[1,3,6,8,11].map((uv,i)=>({x:120+i*15,y:140-40*uv/11,bottom:140,uv}))};
    const uvInk=paintLabels([colorGraph]).ctx;
    const rgba=(x,y)=>[...uvInk.getImageData(x,y,1,1).data];
    const base=rgba(180,139), upper=rgba(180,101);
    assert(base[1]>base[0]&&upper[0]>upper[1]&&upper[2]>upper[1],
      'A high UV line changes from green at its base to purple near its top');
    const yellow=rgba(180,129),orange=rgba(180,118),red=rgba(180,111);
    assert(yellow[0]>yellow[2]&&yellow[1]>yellow[2]&&orange[0]>orange[1]&&
      red[0]>red[1]*1.4,'The vertical UV gradient progresses through yellow, orange and red');
    const lowerInk=paintLabels([{...colorGraph,weekly:false}]).ctx;
    for(const y of [101,111,118,129,139]){const a=rgba(180,y),b=[...lowerInk.getImageData(180,y,1,1).data];assert(a[3]>=200&&b[3]>=250);assert(a.slice(0,3).every((v,j)=>Math.abs(v-b[j])<=2),'Weekly and timeline UV share the same RGB despite different antialias coverage');}
    assert.equal(rgba(120,110)[3],0,'A low UV line stops before high UV levels');
    assert.equal(weekly.temperatureScale.uvScaleMaximum,timeline.temperatureScale.uvScaleMaximum,
      'The weekly cards and timeline use the same proportional UV scale');
    for(const graph of [weekly,timeline]){
      assert(graph.uvBars.length>0,'Hourly UV readings produce bars');
      assert(graph.uvBars.every(bar=>bar.uv>0&&bar.y<bar.bottom),'UV bars stay above the chart baseline');
      assert(graph.uvBars.every(bar=>bar.y>=graph.temperatureScale.top-1e-6),'UV bars stay below the thermal scale top');
      assert(graph.uvBars.every(bar=>Math.abs((bar.bottom-bar.y)/(bar.bottom-graph.uvScaleTop)-Math.min(1,bar.uv/graph.temperatureScale.uvScaleMaximum))<1e-7),
        'All UV line heights use a common proportional scale');
      assert(graph.uvBars.every(bar=>Math.abs((bar.bottom-bar.y)/(bar.bottom-graph.temperatureScale.top)-
        Math.min(1,bar.uv/graph.temperatureScale.uvScaleMaximum))<1e-7),
        'UV height retains the same proportion of the thermal plotting area in both panels');
    }

    for(const graph of [weekly,timeline]){
      assert(graph.cloudBands.length>0);
      assert(graph.cloudBands.every(band=>band.y>graph.rect.y&&band.height>0));
    }
    const focusedFrame=lens(model).rect;
    const zoom=focusedFrame.height/weekly.rect.height;
    const {scales}=paintLabels([weekly],false,1,false,true);
    const actualZoom=scales.find(([x])=>x>1.001)?.[0];
    assert(Math.abs(actualZoom-zoom)<1e-9,'The lens zoom is derived from the available height');
    const graphCenter=weekly.rect.y+weekly.rect.height/2;
    const lensCenter=focusedFrame.y+focusedFrame.height/2;
    const moonArcs=paintLabels([moons[0]],false,1,false,true).arcs;
    const mark=moons[0].marks.find(mark=>mark.x>focusedFrame.x+mark.size&&mark.x<focusedFrame.x+focusedFrame.width-mark.size);
    const focusedMoonY=lensCenter+(weekly.cloudAxisY-graphCenter)*zoom;
    if(mark)assert(moonArcs.some(([x,y,r])=>Math.abs(x-mark.x)<1e-7&&Math.abs(y-focusedMoonY)<1e-7&&
      Math.abs(r-mark.size*zoom/2)<1e-7),'The focused moon follows the cloud zoom while retaining its midnight x');
    for(const moon of moons[0].marks){
      const radii=moonArcs.filter(([x])=>Math.abs(x-moon.x)<1e-7).map(([,y,r])=>`${y.toFixed(5)}:${r.toFixed(5)}`);
      assert.equal(new Set(radii).size,1,'A moon remains a single continuous disc at a lens edge');
    }
    for(const edge of [focusedFrame.x,focusedFrame.x+focusedFrame.width]){
      let previous;
      for(let dx=-12;dx<=12;dx++){
        const probe={...moons[0],marks:[{...moons[0].marks[0],x:edge+dx}]};
        const arcs=paintLabels([probe],false,1,false,true).arcs;
        const dimensions=new Set(arcs.map(([,y,r])=>`${y.toFixed(6)}:${r.toFixed(6)}`));
        assert.equal(dimensions.size,1,'Lens boundary never slices the moon');
        const [,y,r]=arcs[0];
        if(previous)assert(Math.abs(y-previous.y)<2&&Math.abs(r-previous.r)<2,
          'The moon changes size and height smoothly across the lens edge');
        previous={y,r};
      }
    }
    const zoomedTop=lensCenter+(weekly.rect.y-graphCenter)*zoom;
    const zoomedBottom=lensCenter+(weekly.rect.y+weekly.rect.height-graphCenter)*zoom;
    assert(Math.abs(zoomedTop-focusedFrame.y)<1e-7&&
      Math.abs(zoomedBottom-focusedFrame.y-focusedFrame.height)<1e-7,
      'Centered magnification aligns both graph edges with the lens');
    const cloudOnly={...weekly,bars:[],curve:[],agenda:null,lineMarks:[],
      cloudBands:[{left:focusedFrame.x,right:focusedFrame.x+focusedFrame.width,
        y:weekly.rect.y,height:5,alpha:.7}]};
    const focusedCloud=paint({size:model.image.size,ops:[cloudOnly]}).getContext('2d');
    const cloudX=Math.floor(focusedFrame.x+focusedFrame.width/2);
    const cloudY=Math.ceil(focusedFrame.y)+1;
    assert(focusedCloud.getImageData(cloudX-3,cloudY,7,12).data.some((v,i)=>i%4===3&&v>100),
      'A forecast cloud remains visible beneath the top of the magnifying lens');
    const clouds=ops.find(op=>op.type==='mediumTimelineClouds');
    const cloudFrame=ops.find(op=>op.type==='timelineGlass');
    const weatherContainer=model.image.ops.find(op=>op.image?.ops?.includes(timeline));
    const solidLayer={...weatherContainer,image:{...weatherContainer.image,ops:[model.image.ops[0]]}};
    const clipped=paint({...model.image,outerClip:undefined,ops:[solidLayer]}).getContext('2d');
    const clipFrame=cloudFrame.rect;
    for(const x of [Math.ceil(clipFrame.x)+1,Math.floor(clipFrame.x+clipFrame.width)-2]){
      for(const y of [Math.ceil(clipFrame.y)+1,Math.floor(clipFrame.y+clipFrame.height)-2])
        assert.equal(clipped.getImageData(x,y,1,1).data[3],0,'Timeline content clears all rounded corners');
    }
    assert.equal(clipped.getImageData(Math.floor(clipFrame.x+clipFrame.width/2),Math.floor(clipFrame.y+clipFrame.height/2),1,1).data[3],255,
      'Timeline content stays visible in the interior');
    assert.equal(clouds.clip,cloudFrame.path);
    assert(clouds.bands.every((band,index)=>band.y===timeline.cloudBands[index].y&&band.height===timeline.cloudBands[index].height),
      'Cloud marks share the solar origin and keep their full thickness');
    const {x:cloudLeft,y:cloudTop,width:cloudWidth}=cloudFrame.rect;
    const overcast={...clouds,bands:[{left:cloudLeft,right:cloudLeft+cloudWidth,y:cloudTop,height:7,alpha:.7}]};
    const cloudInk=paintLabels([overcast]).ctx, scanY=Math.ceil(cloudTop)+1;
    assert.equal(cloudInk.getImageData(Math.ceil(cloudLeft)+2,scanY,1,1).data[3],0);
    const cloudMiddle=Math.floor(cloudLeft+cloudWidth/2), cloudSampleY=Math.ceil(cloudTop+10);
    const lightCloud={...overcast,bands:[{...overcast.bands[0],alpha:.2}]};
    const lightAlpha=paintLabels([lightCloud]).ctx.getImageData(cloudMiddle,cloudSampleY,1,1).data[3];
    const denseAlpha=cloudInk.getImageData(cloudMiddle,cloudSampleY,1,1).data[3];
    assert(lightAlpha>0&&denseAlpha>lightAlpha,'Cloud opacity increases with forecast density');
    assert.equal(cloudInk.getImageData(Math.floor(cloudLeft+cloudWidth)-3,scanY,1,1).data[3],0);
    assert(cloudInk.getImageData(Math.floor(cloudLeft+cloudWidth/2)-3,scanY,7,12).data.some((v,i)=>i%4===3&&v>100),
      'The outlined cloud clears rounded corners and stays visible in the middle');
    const firstRain=ops.find(op=>op.type==='mediumTimelineRain');
    assert(ops.indexOf(clouds)<ops.indexOf(firstRain),'White clouds stay behind the blue rain bars');
    const borderSample={x:Math.floor(cloudLeft+cloudWidth/2),y:cloudTop+15,width:8,height:16,color:'#248FBD'};
    const weeklySample={...borderSample,y:weekly.rect.y+20};
    const rainOnly={...firstRain,bars:[borderSample]};
    const rainOutlined=paintLabels([rainOnly]);
    const weeklyOutlined=paintLabels([{...weekly,weekMask:undefined,curve:[],uvBars:[],cloudBands:[],lineMarks:[],agenda:null,wind:null,rainProbability:[],weatherMarks:[],bars:[weeklySample]}]);
    for(const [result,sample] of [[rainOutlined,borderSample],[weeklyOutlined,weeklySample]]){
      assert.equal(result.pathStrokes,1,'Every rain bar receives one border');
      assert.equal(result.strokeColors[0].toUpperCase(),'#15BEF3','Rain border uses the approved blue');
      assert.deepEqual([...result.ctx.getImageData(sample.x+4,Math.floor(sample.y+8),1,1).data],[36,143,189,255],
        'Rain fill retains the forecast color inside the border');
    }
    const rainColumns=[Math.ceil(cloudLeft)+2,Math.floor(cloudLeft+cloudWidth/2),Math.floor(cloudLeft+cloudWidth)-3];
    const cornerRain={...firstRain,bars:rainColumns.map(x=>({
      x:x-1,y:cloudTop,width:3,height:7,color:'#89E9FF',
    }))};
    const rainInk=paintLabels([cornerRain]).ctx;
    const rainAt=x=>[...rainInk.getImageData(x,scanY,1,1).data];
    assert.equal(rainAt(rainColumns[0])[3],0,'Rain clears the rounded top-left corner');
    assert.equal(rainAt(rainColumns[2])[3],0,'Rain clears the rounded top-right corner');
    assert.deepEqual(rainAt(rainColumns[1]),[137,233,255,255],'Rain stays fully visible along the straight edge');
    const controlled=forecast.map(hour=>{
      const time=hour.timestamp;
      const cloudiness=time===+at(17,16)?0:time===+at(17,17)?20:time===+at(17,18)?80:null;
      return {...hour,cloudiness,rainMM:0};
    });
    const dry=flatten((await run(at(17,16),controlled,[])).image);
    for(const isWeekly of [true,false]){
      const graph=weather(dry,isWeekly),step=graph.rect.width/(isWeekly?7*144:144);
      const xOf=n=>graph.rect.x+step*(isWeekly?4*144+16*6+n:n);
      const atTick=n=>graph.cloudBands.find(band=>band.left<=xOf(n+.5)&&band.right>xOf(n+.5));
      assert(Math.abs(atTick(0).left-xOf(0))<1e-6&&atTick(0).startHeight===0,
        'Known clear sky begins with a zero-depth tip at the 16:00 reading');
      assert(atTick(1)&&atTick(6)&&atTick(12),'Cloud coverage is represented between hourly readings without rain');
      assert(atTick(12).startHeight>atTick(6).startHeight&&atTick(12).startAlpha>atTick(6).startAlpha);
      assert.equal(atTick(6).endHeight,atTick(12).startHeight,'Adjacent cloud intervals meet at the same thickness');
      assert(!atTick(18)&&graph.bars.length===0,'Missing coverage does not add a cloud mark');
      assert(graph.cloudBands.every(band=>band.right<=xOf(18)+1e-6));
      assert(graph.cloudBands.every(band=>[band.left,band.right].every(x=>{
        const grid=(x-graph.rect.x)/step;
        return Math.abs(grid-Math.round(grid))<1e-6;
      })));
    }
    if(width===364){
      const extension=Array.from({length:24},(_,i)=>({timestamp:+at(20,i+1),temperature:5,
        uvIndex:i%2?15:13,rainMM:0,rainChance:0,cloudiness:0}));
      const crossing=flatten((await run(at(19,23),[...forecast,...extension],[])).image);
      const upperCross=weather(crossing,true),lowerCross=weather(crossing,false);
      assert.equal(upperCross.temperatureScale.uvScaleMaximum,lowerCross.temperatureScale.uvScaleMaximum,
        'Shared UV scale includes timeline samples beyond the end of the weekly cards');
      assert(lowerCross.temperatureScale.uvScaleMaximum>=15,'Values above 11 remain distinguishable');
      assert(lowerCross.uvBars.some(bar=>{const point=lowerCross.curve.find(point=>Math.abs(point.x-bar.x)<1e-7);return point&&bar.y<point.y;}),
        'High UV can exceed the thermal curve when the air is cooler');
    }
    const absentUv=forecast.map(({uvIndex,...hour})=>hour);
    const noUvOps=flatten((await run(at(17,16),absentUv,[])).image);
    for(const isWeekly of [true,false])assert.equal(weather(noUvOps,isWeekly).uvBars.length,0,
      'Missing UV must not be represented as a measured index');
    const absentClouds=forecast.map(hour=>({...hour,cloudiness:null}));
    const rainWithoutCloudData=flatten((await run(at(17,16),absentClouds,[])).image);
    for(const isWeekly of [true,false]){
      const graph=weather(rainWithoutCloudData,isWeekly);
      assert.equal(graph.cloudBands.length,0,'Missing cloud data must not invent clouds');
      assert(graph.bars.length>0&&graph.bars.every(bar=>bar.y>graph.rect.y),
        'Predicted rain remains visible when cloud data is missing');
    }
    const current=ops.find(op=>op.type==='mediumCurrentTemperature');
    assert.equal(current.value,'29°');
    assert.equal(current.y,timeline.curve[0].y);
    assert(current.showValue);
    const varied=forecast.map(h=>{
      const i=(h.rainStartTimestamp-at(17,16))/hourMs;
      const chance=i===0?45:90;
      return {...h,rainMM:[.5,.5,5][i]??0,headerRainChance:chance,rainChance:chance};
    });
    const sample=flatten((await run(at(17,15),varied,[])).image);
    for(const [isWeek,n] of [[true,1],[false,6]]){
      const bars=weather(sample,isWeek).bars;
      assert.equal(bars.length,3*n);
      assert.equal(bars[0].height,bars[n].height);
      assert(bars[2*n].height>bars[n].height);
      assert(bars.every(bar=>bar.color==='#15BEF3'),'Amount uses a consistent color regardless of probability');
    }
    assert(weekly && timeline,'Weather is drawn in both panels');
    assert.equal(weekly.curve.length,10081);
    for(let i=0;i<weekly.curve.length-60;i+=60){
      const a=weekly.curve[i],b=weekly.curve[i+60];
      for(const point of weekly.curve.slice(i,i+61)){
        assert(point.y>=Math.min(a.y,b.y)-1e-6&&point.y<=Math.max(a.y,b.y)+1e-6,
          'Minute interpolation must stay within hourly readings');
      }
    }
    assert.equal(weekly.curve.filter(point=>point.move).length,1,'A complete week crosses its six boundaries continuously');
    assert.equal(weekly.lineMarks.filter(point=>point.maximum).length,7);
    assert.equal(weekly.lineMarks.filter(point=>!point.maximum).length,7);
    assert(timeline.curve.length>=24);
    assert.deepEqual(timeline.lineMarks.map(({value,maximum})=>[value,maximum]),[['21°',false],['30°',true]]);
    for (const mark of timeline.lineMarks) {
      assert(timeline.curve.some(({x,y})=>x===mark.x&&y===mark.y),'Each label marks a point on the visible curve');
    }
    const labelOp=timelineLabels(ops);
    assert.equal(labelOp.lineMarks,timeline.lineMarks);
    assert.equal(ops.filter(op=>op.type==='mediumTimelineTemperatures').length,1);
    const sampleMark={x:500,y:200,value:'30°',temperature:30,maximum:true,left:0,right:1092};
    const freeLabel=paintLabels([{...labelOp,lineMarks:[sampleMark],obstacles:[],minLabelTop:0}]).texts[0];
    const marker={x:freeLabel.left,y:freeLabel.top,width:freeLabel.right-freeLabel.left,height:freeLabel.bottom-freeLabel.top};
    const shiftedLabel=paintLabels([{...labelOp,lineMarks:[sampleMark],obstacles:[marker],minLabelTop:0}]).texts[0];
    const labelOverlap=(label,rect)=>Math.max(0,Math.min(label.right,rect.x+rect.width)-Math.max(label.left,rect.x))*
      Math.max(0,Math.min(label.bottom,rect.y+rect.height)-Math.max(label.top,rect.y));
    assert(labelOverlap(shiftedLabel,marker)<labelOverlap(freeLabel,marker),'Temperature moves away from an overlapping marker');
    assert(Math.abs((shiftedLabel.left+shiftedLabel.right)/2-sampleMark.x)<=22,'Temperature stays near its curve point');
    for(const [kind,titleOp] of [
      ['reminder',ops.find(op=>op.ink?.titleShadow&&op.ink?.markerColor)],
      ['event',ops.find(op=>op.ink?.titleShadow&&!op.ink?.markerColor)],
    ]){
      assert(titleOp,'The fixture includes an '+kind+' title');
      const titleInk=paintLabels([titleOp]);
      assert(titleInk.shadows.some(edge=>edge.color==='rgba(0,0,0,0.78)'&&Math.abs(edge.width-1.2)<1e-5),
        kind+' text gets a thin local shadow for contrast');
    }
    if(width===364){
      const peak=labelOp.lineMarks.find(mark=>mark.maximum);
      const obstacle={x:peak.x-38,y:peak.y,width:76,height:85};
      const movedLabels=paintLabels([{...labelOp,obstacles:[obstacle]}],false,.24);
      const moved=movedLabels.texts.find(ink=>ink.text===peak.value);
      assert(Math.abs((moved.left+moved.right)/2-peak.x)<=22,'A crowded peak keeps its label close');
      assert.equal(movedLabels.pathStrokes,0,'Temperature markers never draw connectors');
      assert.equal(moved.opacity,1,'A dimmed background leaves the label fully opaque');
      assert.equal(moved.color.toUpperCase(),'#FFFFFF');
    }
    assert(!ops.some(op=>op.role==='birthday-chart'||op.role==='birthday-cake'||op.type==='mediumBirthdaySurface'),
      'No filled birthday chart, frame or separate cake badge in the lower timeline');
    const birthdays=ops.filter(op=>op.ink?.birthdayLabel);
    assert.equal(birthdays.length,2);
    assert(birthdays.every(op=>op.type==='text'&&op.ink.markerColor==='#EAA9E0'&&op.ink.color==='#FFFFFF'),
      'Birthday names use the same bare marker/title renderer as reminders');
    const {texts:allPaintedLabels,ctx:labelCanvas,shadows}=paintLabels([labelOp]);
    assert.equal(allPaintedLabels.filter(label=>label.text==='24h').length,0,
      'Timeline extrema do not display the 24h suffix');
    const paintedLabels=allPaintedLabels.filter(label=>label.text.endsWith('°'));
    assert.deepEqual(paintedLabels.map(label=>label.text),['21°','30°']);
    assert.deepEqual(paintedLabels.map(label=>label.color.toUpperCase()),['#AEB8C2','#FFFFFF'],
      'Minimum and maximum labels use distinct neutral tones');
    const coldMarks=[0,8,13,13.9,14].map((temperature,i)=>({x:200+i*90,y:200,
      value:temperature+'°',temperature,maximum:true,left:0,right:1092}));
    const coldInk=paintLabels([{...labelOp,lineMarks:coldMarks,obstacles:[]}]).texts;
    assert(coldInk.every(mark=>mark.color.toUpperCase()==='#FFFFFF'),
      'Maximum labels stay white across cold temperatures');
    const heatMarks=[26,30,35,40].map((temperature,i)=>({x:200+i*90,y:200,
      value:temperature+'°',temperature,maximum:true,left:0,right:1092}));
    const hotPaint=paintLabels([{...labelOp,lineMarks:heatMarks,obstacles:[]}]);
    assert(hotPaint.texts.every(ink=>ink.color.toUpperCase()==='#FFFFFF'),
      'Maximum labels stay white at high temperatures');
    for(const layer of [weekly,current]){
      const painted=paintLabels([layer]);
      const values=painted.texts.filter(ink=>ink.text.endsWith('°'));
      assert(values.length>0,'Thermal layer paints temperature values');
      for(const ink of values){
        const edges=painted.shadows.filter(edge=>edge.text===ink.text);
        assert(edges.some(edge=>edge.color==='rgba(0,0,0,0.82)'&&Math.abs(edge.width-3.4)<1e-5),JSON.stringify({ink,edges}));
      }
    }
    assert(paintLabels([current]).texts.some(ink=>ink.text===current.value&&ink.color.toUpperCase()==='#D8DEE6'),
      'Current temperature is a light gray between maximum and minimum');
    for (const nativeMode of [false,true]) {
      assertThermalLabelSide(weekly.lineMarks,paintLabels([weekly],nativeMode).texts);
      assertThermalLabelSide(timeline.lineMarks,paintLabels([labelOp],nativeMode).texts);
    }
    for(const ink of paintedLabels){
      assert(ink.left>=labelOp.left&&ink.right<=labelOp.right);
      assert(shadows.some(stroke=>stroke.text===ink.text&&Math.abs(stroke.x-(ink.left+ink.right)/2)<1e-6));
      const borders=shadows.filter(stroke=>stroke.text===ink.text);
      assert(borders.some(stroke=>stroke.color==='rgba(0,0,0,0.82)'&&Math.abs(stroke.width-3.4)<1e-5),
        'Every temperature has a dark outer edge');
      const belowDegree=labelCanvas.getImageData(Math.floor(ink.right-2),Math.floor(ink.bottom-1),1,1);
      assert.equal(belowDegree.data[3],0,'The space below the degree sign stays transparent');
    }
    const tenMinutes=model.hourLegend.width/144;
    const rainCenters=timeline.bars.map(bar=>bar.x+bar.width/2);
    assert(rainCenters.length>50);
    const weeklyCurrentX=weekly.rect.x+weekly.rect.width*(4+15.5/24)/7;
    const weeklyCurrentBar=weekly.bars.find(({x,width})=>x<=weeklyCurrentX&&x+width>=weeklyCurrentX);
    assert.equal(weeklyCurrentBar.color,'#15BEF3');
    assert(timeline.bars.slice(0,5).every(bar=>bar.color===weeklyCurrentBar.color),
      'The five visible ten-minute bars of the partial hour inherit the weekly color');
    assert(timeline.bars.every(bar=>bar.width<=tenMinutes*.60+1e-7)&&
      timeline.bars.some(bar=>Math.abs(bar.width-tenMinutes*.60)<1e-7),
      'Full timeline bars occupy the same 60% of their slot as weekly bars');
    const rainSteps=rainCenters.slice(1).map((x,i)=>(x-rainCenters[i])/tenMinutes);
    assert(rainSteps.slice(1,-1).every(step=>Math.abs(step-Math.round(step))<1e-7),'Whole bars follow the ten-minute grid');
    assert(rainSteps.filter(step=>Math.abs(step-1)<1e-7).length>40);
    assert(timeline.bars.every((bar,i)=>bar.width<tenMinutes*.60-1e-7||
      Math.abs((rainCenters[i]-midnightAt(model))/tenMinutes-.5-
        Math.round((rainCenters[i]-midnightAt(model))/tenMinutes-.5))<1e-7),
    'Full bars are centered within their slots');
    for(const graph of [weekly,timeline]){
      assert(graph.bars.every(({y,height})=>Math.abs(y+height-graph.rainBase)<1e-7),
        'Rain rises from the bottom of both graphs');
      assert(graph.weatherMarks.every(mark=>mark.y>graph.cloudAxisY&&mark.y<graph.rainBase),
        'Weather symbols occupy the lane immediately below the cloud axis');
    }
    assert(timeline.bars.every(bar=>bar.height>0 && bar.y>=timeline.rect.y && bar.y+bar.height<=timeline.rect.y+timeline.rect.height+1e-7));
    const allSun=ops.filter(op=>op.type==='mediumDaylight');
    assert.equal(allSun.length,2);
    assert.equal(allSun[0].bands.length,7);
    assert.equal(allSun[1].bands.length,2);
    assert(allSun.every(op=>op.bands.every(band=>band.dusk>band.dawn&&band.right>band.left&&band.bottom>band.top)));
    assert(allSun[0].bands.every(band=>band.top===weekly.rect.y));
    const midnight=midnightAt(model);
    assert(!allSun[1].bands.some(band=>band.left<midnight&&band.right>midnight));
    assert(ops.indexOf(allSun[1])<ops.indexOf(timeline));
    const lowerLayers=model.image.ops.find(op=>op.image?.ops?.includes(allSun[1])).image.ops;
    const inkLayer=lowerLayers.find(op=>op.image?.ops?.includes(labelOp));
    assert(inkLayer&&lowerLayers.indexOf(inkLayer)>lowerLayers.indexOf(timeline),
      'The timeline temperature ink is composited on its own canvas above the daylight and curve');
    assert(ops.indexOf(timeline)<ops.findIndex(op=>op.type==='translucentChart'),'Weather is behind the event cards');
    const firstChart=ops.findIndex(op=>op.type==='translucentChart');
    const rainLayer=ops.find(op=>op.type==='mediumTimelineRain');
    assert.equal(rainLayer.clip,cloudFrame.path);
    assert.deepEqual(rainLayer.bars,timeline.bars,
      'Timeline rain shares the same forecast geometry and uses the bottom baseline');
    assert(ops.indexOf(timeline)<ops.indexOf(labelOp)&&ops.indexOf(labelOp)<firstChart,
      'Temperature labels sit above their curve and behind the agenda');
    const rainIndex=ops.indexOf(rainLayer);
    assert(rainIndex<firstChart&&birthdays.every(op=>ops.indexOf(op)>rainIndex),
      'Timeline rain is painted behind events and birthdays to keep text clear');
    const capsules=ops.filter(op=>op.type==='weekdayCapsule');
    assert.equal(capsules.length,7);
    const capsule=capsules.find(op=>op.filled), glass=lens(model);
    assert(capsules.every(({rect})=>rect.y+rect.height<=glass.rect.y),
      'The weekday and date fit in one row above the moving lens');
    const dividers=model.image.ops.find(op=>op.type==='mediumWeekDividers');
    const bottom=allSun[0].bands[0].bottom;
    const weekendFills=model.image.ops.filter(op=>op.type==='weekendBand'&&op.rect.y<bottom);
    assert.deepEqual(weekendFills.map(op=>op.color.hex),['F7114E','1E4576']);
    for(const [index,op] of weekendFills.entries()){
      assert.equal(op.color.alpha,index===0?.09:.28);
      assert.equal(op.rect.y,weekly.rect.y,'Weekend color starts at the weather graph');
      assert(Math.abs(op.rect.y+op.rect.height-bottom)<1e-7);
      const innerEdge=index===0?op.rect.x+op.rect.width:op.rect.x;
      assert(Math.abs(innerEdge-weekly.rect.x-(index===0?1:6)*weekly.rect.width/7)<1e-7);
    }
    assert.equal(weekendFills[0].rect.x,weekly.rect.x);
    assert(Math.abs(weekendFills[1].rect.x+weekendFills[1].rect.width-weekly.rect.x-weekly.rect.width)<1e-7);
    const tintedCorners=paint({...model.image,ops:weekendFills}).getContext('2d');
    const w=model.image.size.width;
    assert.equal(tintedCorners.getImageData(8,8,1,1).data[3],0);
    assert.equal(tintedCorners.getImageData(w-9,8,1,1).data[3],0);
    const insideTop=Math.ceil(weekly.rect.y)+3;
    const headerY=Math.floor(capsules[0].rect.y+capsules[0].rect.height/2);
    for(const x of [120,w-121]){
      assert.equal(tintedCorners.getImageData(x,headerY,1,1).data[3],0);
      assert.equal(tintedCorners.getImageData(x,Math.floor(weekly.rect.y)-1,1,1).data[3],0);
      assert(tintedCorners.getImageData(x,insideTop,1,1).data[3]>0);
    }
    const blankWeek=paintLabels([{...weekly,agenda:undefined,curve:[],bars:[],uvBars:[],cloudBands:[],lineMarks:[],rainProbability:[],weatherMarks:[]}]).ctx;
    for(const y of [weekly.rect.y,bottom]){
      const pixels=blankWeek.getImageData(0,Math.floor(y)-1,1092,3).data;
      assert(pixels.every(channel=>channel===0),'The weather panel does not draw horizontal guides');
    }
    assert.equal(dividers.centers.length,6);
    assert.equal(dividers.rect.y,weekly.rect.y,'Day dividers still start at the weekly graph top');
    assert(weekly.bars.length>0&&weekly.bars.every(({y})=>y>dividers.rect.y));
    assert(Math.abs(dividers.rect.y+dividers.rect.height-bottom)<1e-7);
    assert(dividers.centers.every((x,index)=>Math.abs(x-weekly.rect.x-(index+1)*weekly.rect.width/7)<1e-7));
    assert.equal(dividers.weekMask,glass.path);
    const dividerCanvas=paint({...model.image,ops:[dividers]}).getContext('2d');
    const focusX=dividers.centers.find(x=>x>glass.rect.x+8&&x<glass.rect.x+glass.rect.width-8);
    assert(Number.isFinite(focusX),'Fixture crosses a day divider within the lens');
    const alphaAcross=(x,y)=>dividerCanvas.getImageData(Math.floor(x)-4,Math.floor(y),9,1).data
      .filter((_,i)=>i%4===3);
    const totalAlpha=pixels=>pixels.reduce((sum,value)=>sum+value,0);
    const lensCenterY=glass.rect.y+glass.rect.height/2;
    for(const x of dividers.centers.filter(x=>x<glass.rect.x||x>glass.rect.x+glass.rect.width))
      assert.equal(totalAlpha(alphaAcross(x,weekly.rect.y-2)),0,'Outside dividers start at the graph');
    assert(totalAlpha(alphaAcross(focusX,weekly.rect.y-2))>0&&
      totalAlpha(alphaAcross(focusX,bottom+2))>0,
      'The focused divider extends above and below the graph to the lens edges');
    const focused=alphaAcross(focusX,lensCenterY);
    const thin=alphaAcross(dividers.centers[0],lensCenterY);
    const focusedAlpha=totalAlpha(focused);
    assert(Math.abs(focusedAlpha-dividers.focusWidth*dividers.color.alpha*255)<10&&
      focusedAlpha>totalAlpha(thin)*3,
      'The focused divider retains a wider core at either subpixel alignment');
    assert(totalAlpha(thin)>0&&Math.max(...thin)<=Math.ceil(dividers.color.alpha*255),
      'The other day dividers stay thin');
    const midnightRule=ops.find(op=>op.type==='fillRect'&&op.state.fill.hex==='FFFFFF'&&op.state.fill.alpha===.66);
    assert(midnightRule&&midnightRule.rect.width>dividers.width);
    assert(Math.abs(midnightRule.rect.x+midnightRule.rect.width/2+model.hourLegend.x-midnight)<1e-7);
    assert(Math.abs(centerX(number(ops,0))-midnight)<1e-7,'The 0 shares the midnight divider axis');
    if(width===364){
      const edgeModel=await run(at(17,23,35));
      const edgeOps=flatten(edgeModel.image);
      const moon=edgeOps.filter(op=>op.type==='mediumMoon')[1].marks[0];
      const rulerZero=number(edgeOps,0);
      const divider=edgeOps.find(op=>op.type==='fillRect'&&op.state.fill.hex==='FFFFFF'&&op.state.fill.alpha===.66);
      assert(Math.abs(moon.x-centerX(rulerZero))<1e-7,'Moon and zero stay aligned near the left edge');
      assert(Math.abs(moon.x-(edgeModel.hourLegend.x+centerX(divider)))<1e-7,'The divider shares the same edge alignment');
    }
    assert(!model.image.ops.some(op=>op.type==='fillRect'&&op.state.fill.hex==='A7B5C3'&&op.rect.y>bottom));
    for(const nativeMode of [false,true]){
      const {texts,ctx}=paintLabels(capsules.map(op=>({...op,focusLeft:undefined,focusRight:undefined})),nativeMode);
      assert.equal(texts.length,7);
      for (const [{text,color,left,right,top,bottom},{title,rect,filled,weekdayColor}] of texts.map((ink,i)=>[ink,capsules[i]])) {
        assert.equal(text,title);
        if(!weekdayColor)assert.equal(color.toUpperCase(),filled?'#FFFFFF':'#E4E9F0');
        assert(left>rect.x && right<rect.x+rect.width);
        assert(top>=rect.y+1 && bottom<=rect.y+rect.height-1,
          title+' fits inside its capsule with '+(nativeMode?'Scripting-like':'Canvas')+' metrics');
        assert(Math.abs((top+bottom)/2-(rect.y+rect.height/2))<6,title+' is vertically centered');
      }
      if(nativeMode){
        for (const op of capsules) {
          const {title,rect}=op;
          if(/^(?:DOM|SAB) /u.test(title))assertWeekendLabelColor(op,ctx);
          const fill=ctx.getImageData(Math.floor(rect.x+rect.width/2),Math.floor(rect.y+4),1,1).data;
          assert.deepEqual([...fill],title==='QUI 17'?[218,52,69,255]:[0,0,0,0]);
        }
      }
    }
    assert(capsules.every(op=>!op.weekMask),'Weekday titles use the horizontal focus projection');
    const wednesday=capsules.find(op=>op.title.startsWith('QUA '));
    const splitQ=wednesday.rect.x+wednesday.rect.width*.32;
    const partialQ=paintLabels([{...wednesday,focusLeft:splitQ-120,focusRight:splitQ}],true);
    assert(partialQ.texts.length>=2&&partialQ.texts.every(ink=>ink.font===partialQ.texts[0].font),
      'The focused and unfocused parts use the same glyph positions');
    assert(partialQ.shadows.some(ink=>ink.text===wednesday.title),
      'A subtle outline adds weight without changing the font geometry');
    const nextTitle=capsules.find(op=>op.title==='SEG 14');
    const splitAt=Math.floor(nextTitle.rect.x+nextTitle.rect.width/2);
    const nativeAlpha=paintLabels([{...nextTitle,focusLeft:-10,focusRight:-5}],true,1,true).ctx;
    assert(nativeAlpha.getImageData(Math.floor(nextTitle.rect.x),Math.floor(nextTitle.rect.y),
      Math.ceil(nextTitle.rect.width),Math.ceil(nextTitle.rect.height)).data.some((v,i)=>i%4===3&&v>=160),
      'Unfocused weekdays remain legible when native opacity cannot be read');
    const titleOpacity=(left,right)=>paintLabels([{...nextTitle,focusLeft:left,focusRight:right}],true).ctx;
    const fullTitle=titleOpacity(0,1092),dimTitle=titleOpacity(-10,-5),splitTitle=titleOpacity(0,splitAt);
    const regularTitle=paintLabels([{...nextTitle,focusLeft:undefined,focusRight:undefined}],true).ctx;
    const bounds=nextTitle.rect;
    const focusedInk=fullTitle.getImageData(Math.floor(bounds.x),Math.floor(bounds.y),Math.ceil(bounds.width),Math.ceil(bounds.height)).data;
    const regularInk=regularTitle.getImageData(Math.floor(bounds.x),Math.floor(bounds.y),Math.ceil(bounds.width),Math.ceil(bounds.height)).data;
    assert(focusedInk.some((value,index)=>index%4===3&&value>regularInk[index]+20),
      'The focused part uses a heavier font');
    let focusedPixels=0,dimmedPixels=0;
    const titleRect=nextTitle.rect;
    for(let y=Math.ceil(titleRect.y);y<Math.floor(titleRect.y+titleRect.height);y++){
      for(let x=Math.ceil(titleRect.x);x<Math.floor(titleRect.x+titleRect.width);x++){
        const full=fullTitle.getImageData(x,y,1,1).data[3];
        if(full<200||Math.abs(x-splitAt)<2)continue;
        const actual=splitTitle.getImageData(x,y,1,1).data[3];
        const expected=(x<splitAt?fullTitle:dimTitle).getImageData(x,y,1,1).data[3];
        assert(Math.abs(actual-expected)<=1,'The title is clipped at the moving focus boundary');
        if(x<splitAt)focusedPixels++;else dimmedPixels++;
      }
    }
    assert(focusedPixels>0&&dimmedPixels>0,'The advancing frame can highlight part of a weekday title');
    const frameSegment=d.segments(model.image).find(part=>part.ops?.includes(glass));
    assert(frameSegment&&!frameSegment.edgeFade,'The weekly lens stays on a canvas outside the graph mask');
    assert(!frameSegment.weekBlurRadius,'The lens frame is never blurred');
    const blurSegments=d.segments(model.image).filter(part=>part.weekBlurRadius);
    assert(blurSegments.length>0&&blurSegments.every(part=>part.weekBlurRadius===.9&&part.weekMask===glass.path),
      'Weekly graphical layers use the same lens mask and a subtle blur');
    const bandProbe={type:'fillRect',rect:new d.Rect(weekly.rect.x,weekly.rect.y,weekly.rect.width,weekly.rect.height),
      state:{fill:new d.Color('#FF0000')},weekMask:glass.path,weekBlurRadius:.9,lensRect:glass.rect,lensGraphRect:weekly.rect};
    const maskProbe=paint({size:model.image.size,ops:[bandProbe]}).getContext('2d');
    const blurSampleY=Math.floor(weekly.rect.y+weekly.rect.height/2);
    const outX=Math.floor(weekly.rect.x+15),inX=Math.floor(glass.rect.x+glass.rect.width/2);
    const outsideAlpha=maskProbe.getImageData(outX,blurSampleY,1,1).data[3],insideAlpha=maskProbe.getImageData(inX,blurSampleY,1,1).data[3];
    assert(outsideAlpha>180&&outsideAlpha<230&&insideAlpha>250,'Only content outside the lens is translucent');
    const lineProbe={...bandProbe,rect:new d.Rect(outX,blurSampleY-10,1,20)};
    const blurredLine=paint({size:model.image.size,ops:[lineProbe]}).getContext('2d');
    assert(blurredLine.getImageData(outX+1,blurSampleY,1,1).data[3]>0,'Outside content is still blurred');
    const oldBlurredLine=paint({size:model.image.size,ops:[{...lineProbe,weekBlurRadius:1.2}]}).getContext('2d');
    assert(blurredLine.getImageData(outX,blurSampleY,1,1).data[3]>oldBlurredLine.getImageData(outX,blurSampleY,1,1).data[3],
      'A 25% lower blur keeps more contrast at the source line');
    const frameInk=paint({...model.image,outerClip:undefined,ops:[glass]}).getContext('2d');
    const frameX=Math.floor(glass.rect.x+glass.rect.width/2);
    const frameTop=Math.ceil(glass.rect.y),frameBottom=Math.floor(glass.rect.y+glass.rect.height)-1;
    assert(frameTop<weekly.rect.y&&frameBottom>weekly.rect.y+weekly.rect.height);
    assert(frameInk.getImageData(frameX,frameTop,1,1).data[3]>0&&
      frameInk.getImageData(frameX,frameBottom,1,1).data[3]>0,
      'Both horizontal frame edges remain visible beyond the weekly graph');
    const rule=model.image.ops.find(op=>op.type==='fillRect'&&op.state.fill.hex==='FFFFFF'&&op.state.fill.alpha===.46);
    const ruleInk=paint({...model.image,outerClip:undefined,ops:[rule]}).getContext('2d');
    const lensBottomY=Math.floor(glass.rect.y+glass.rect.height)-1;
    const lensCenterX=Math.floor(glass.rect.x+glass.rect.width/2);
    assert(ruleInk.getImageData(lensCenterX,lensBottomY,1,1).data[3]>0,
      'The magnified baseline reaches the bottom of the lens');
    const lineY=Math.floor(rule.rect.y+rule.rect.height/2);
    const lineAlpha=x=>ruleInk.getImageData(Math.floor(x),lineY,1,1).data[3];
    const lineLeft=lineAlpha(rule.rect.x+1),lineMiddle=lineAlpha(rule.rect.x+rule.rect.width/2);
    const lineRight=lineAlpha(rule.rect.x+rule.rect.width-2);
    assert(lineLeft>0&&lineRight>0&&lineMiddle>0,
      'The weekly baseline remains visible outside and inside the lens');
    assert.equal(weekly.weekBlurRadius,.9,'A subtle blur is applied only to weekly graphics');
    assert(capsules.every(op=>!op.weekBlurRadius),'Weekday names remain sharp');
    assert(!weekly.weekEdgeFade,'The weekly graph has no side fade');
    assert(capsules.every(op=>!op.weekEdgeFade),'Weekday titles do not receive the side fade');
    assert.deepEqual(capsules.filter(op=>op.filled).map(op=>op.title),['QUI 17']);
    const firstBand=model.image.ops.findIndex(op=>op.type==='weekendBand');
    assert.deepEqual(model.image.ops.slice(0,firstBand).map(op=>op.type),['fillRect','image','mediumPanelBase'],
      'The black panel base is drawn over the shared widget background');
    for(const graph of [weekly,timeline]){
      const sun=graph.daylight[0];
      assert(sun.solarTop>sun.top,'The solar strip is inset from the frame');
      assert(graph.cloudAxisY-sun.solarTop>=graph.rect.height*.065,
        'The solar strip and cloud axis have room to read as distinct layers');
      const cloudBottom=Math.max(...graph.cloudBands.map(band=>band.y+10+band.height*.6+1.1));
      const maxLabelHeight=(graph.weekly?graph.temperatureLabelSize:22)+1;
      const minimumClearance=graph.weekly?3:7;
      assert(graph.temperatureScale.top-minimumClearance-maxLabelHeight>=cloudBottom,
        'The maximum label clears the ' + (graph.weekly?'weekly':'timeline') + ' clouds and solar strip: ' +
        (graph.temperatureScale.top-minimumClearance-maxLabelHeight-cloudBottom).toFixed(2) + ' px');
      assert(graph.cloudBands.every(band=>band.y+10-band.height*.6-1.1>=sun.solarTop+3),
        'Clouds stay below the solar strip');
      const maxima=graph.lineMarks.filter(mark=>mark.maximum);
      for(const mark of maxima)assert(mark.y>=graph.temperatureScale.top-1e-7,
        'Daily maxima remain below the shared weekly peak');
    }
    const eventSurface=ops.find(op=>op.type==='translucentChart'&&op.satin&&op.bands[0].fill.alpha<1);
    assert(eventSurface,'Regular event charts remain unchanged');
    assert.equal(birthdays[0].rect.y,birthdays[1].rect.y,'Both days reserve the same fifth row for birthdays');
    const minimumBirthdayPoints = height < 160 ? 10 : 11;
    assert(birthdays.every(({rect})=>rect.height*height/model.height>=minimumBirthdayPoints),
      'The fifth row text retains readable height with the reserved rain strip');
    assert(Math.abs(weekly.agenda.eventsY+weekly.agenda.birthdaysY-2*weekly.agenda.center)<1e-8);
    assert(weekly.agenda.events.every(item=>item.y===weekly.agenda.eventsY));
    assert(weekly.agenda.reminders.every(item=>item.y===weekly.agenda.remindersY));
    assert(weekly.agenda.events.some(item=>item.untimed),'All-day events share the events row');
    assert(weekly.agenda.birthdays.length>0 && weekly.agenda.birthdays.every(item=>item.y===weekly.agenda.birthdaysY&&item.shape==='cake'),
      'Birthdays appear on their own third row');
    assert(weekly.agenda.eventsY<weekly.agenda.remindersY&&weekly.agenda.remindersY<weekly.agenda.birthdaysY);
    assert(Math.abs((weekly.agenda.remindersY-weekly.agenda.eventsY)-(weekly.agenda.birthdaysY-weekly.agenda.remindersY))<1e-8,
      'Three rows have equal spacing');
    assert([...weekly.agenda.events,...weekly.agenda.reminders,...weekly.agenda.birthdays].every(item=>item.count>=1),
      'Every indicator carries a positive count');
    assert(number(ops,8).glow && number(ops,8).color.hex!=='E5EBF3','Daytime hours use thermal color');
    assert(!number(ops,0).glow,'Midnight keeps its standard style');
    assert(weekly.agenda.reminders.some(item=>item.count===9||(item.visualWeekCarry&&item.count>=9)),
      "The nine reminders remain represented if compressed counters have been merged");
    assert(weekly.agenda.reminders.some(item=>item.untimed||item.visualWeekCarry));
    assert(weekly.agenda.events.every(item=>typeof item.color==='string'));
    const extraReminders=Array.from({length:3},(_,i)=>event('three-'+i,'Lembrete em outro horário',
      at(17,16),at(18),'#89C971',{kind:'reminder'}));
    const late=event('short-event','Evento de cinco minutos',at(17,0),at(17,0,5),'#2969E3');
    const later=event('same-time','Evento simultâneo',at(17,14),at(17,16),'#DC5691');
    const concurrent=event('same-time-2','Outro simultâneo',at(17,14),at(17,15),'#72A6E3');
    const showcase=await run(at(17,15,6),forecast,[...crowdedItems,...extraReminders,late,later,concurrent]);
    if(width===364){
      const windyForecast=forecast.map((hour,i)=>({...hour,
        ...(hour.rainStartTimestamp===+at(18,12)?{symbol:'thunderstorm'}:{}),windSpeed:i%24===17?null:8+i%16,
        windGust:i%24===18?null:i%24===1?82:i%24===0||i%24===2?29:35+i%22,windDirection:90,rainChance:i%24<=3?95:hour.rainChance,headerRainChance:i%24<=3?95:hour.headerRainChance}));
      const windy=await run(at(17,15,6),windyForecast,[...crowdedItems,...extraReminders,late,later]);
      const sample=[{x:0,y:100,gustY:90},{x:40,y:100,gustY:10},{x:80,y:100,gustY:90}];
      const trace=d.windGustTrace(sample),peak=trace.findIndex(p=>p.x===40);
      assert(peak>0&&trace[peak].y===10,'Exact observed gust peak retained');
      assert(trace.every(p=>p.y>=10&&p.y<=90),'No invented gust overshoot');
      assert(Math.abs(trace[peak-1].y-10)<1&&Math.abs(trace[peak+1].y-10)<1,'Both sides of sharp peak approach with horizontal tangent');
      const upperWind=weather(flatten(windy.image),true).wind;
      const lowerWind=weather(flatten(windy.image),false).wind;
      assert.equal(upperWind.maximum,lowerWind.maximum,'Wind uses the same scale in both panels');
      for(const wind of [upperWind,lowerWind]){
        assert(wind.runs.length>1,'A missing speed breaks the wind trace');
        const points=wind.runs.flat();
        assert(points.some(point=>point.direction===90),'Direction arrows use the forecast bearing');
        assert(points.some(point=>point.gustY===null),'A missing gust stays missing');
        assert(points.some(point=>point.gustY!==null&&point.gustY<point.y),'Stronger gusts extend above sustained wind');
      }
      const arrowWidth=weekly=>{
        const graph=weather(flatten(windy.image),weekly);
        const point={x:500,y:graph.rect.y+graph.rect.height/2,direction:90,gustY:null,marker:true};
        const isolated={...graph,weekMask:undefined,agenda:null,curve:[],bars:[],uvBars:[],cloudBands:[],lineMarks:[],obstacles:[],wind:{runs:[[point]]}};
        const windLayer=weekly?isolated:{...isolated,type:'mediumTimelineWind'};
        const pixels=paintLabels([windLayer]).ctx.getImageData(480,Math.floor(point.y)-18,40,36).data;
        // The notched, centroid-aligned arrow can have empty space at its
        // mathematical center. Test the nearest opaque red pixel of the icon.
        const redPixels=[];
        for(let x=0;x<40;x++)for(let y=0;y<36;y++){
          const i=(y*40+x)*4;
          if(pixels[i]>=250&&pixels[i+1]<=3&&pixels[i+2]<=3&&pixels[i+3]>=250)
            redPixels.push({x:480+x,y:Math.floor(point.y)-18+y});
        }
        assert(redPixels.length,'opaque red arrow exists');
        redPixels.sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y));
        const {x:sampleX,y:sampleY}=redPixels[0];
        const bars=[{x:sampleX-4,y:sampleY-6,width:8,height:12,color:'#15BEF3'}];
        const crossings=weekly?[{...isolated,bars}]:[{type:'mediumTimelineRain',rect:graph.rect,bars},windLayer];
        const crossing=paintLabels(crossings).ctx.getImageData(sampleX,sampleY,1,1).data;
        assert(crossing[0]>=250&&crossing[1]<=3&&crossing[2]<=3,'The red arrow remains in front of the cyan rain bar');
        const columns=[];
        for(let x=0;x<40;x++)for(let y=0;y<36;y++)if(pixels[(y*40+x)*4+3]>60){columns.push(x);break;}
        assert(columns.length,'The directional arrow is visible');
        return Math.max(...columns)-Math.min(...columns)+1;
      };
      // Approved 0.3.353: only the solid gust edge changes color and opacity.
      for(const weekly of [true,false]){
        const graph=weather(flatten(windy.image),weekly);
        const strokes=paintLabels([graph]).strokeDetails;
        const solid=strokes.filter(s=>String(s.color).toUpperCase()==='#5C0000');
        assert(solid.length>0,'A solid gust trace is rendered in each panel');
        assert(solid.every(s=>Math.abs(s.alpha-.80)<.01&&s.cap==='round'&&s.join==='round'&&s.width===(weekly?1.25:1.75)),
          'The gust edge has the exact approved opacity, round caps and original width');
        const foreground=weekly?graph:flatten(windy.image).find(op=>op.type==='mediumTimelineWind');
        assert(paintLabels([foreground]).strokeDetails.some(s=>String(s.color).toUpperCase()==='#FF0000'&&s.alpha===1),
          'The dashed foreground wind remains pure red and opaque');
      }
      const upperArrow=arrowWidth(true),lowerArrow=arrowWidth(false);
      assert(upperArrow>=6&&upperArrow<=10,'The weekly arrow has a readable footprint');
      assert(lowerArrow>=22&&lowerArrow<=29&&lowerArrow>upperArrow*1.8,'The timeline arrow is visibly larger');
      // Force the probability line and dashed sustained wind to cross.
      // Same y=204, at the midpoint of a dash; the blue outline must be painted last.
      for(const weekly of [true,false]){
        const rect={x:100,y:100,width:150,height:150};
        const crossing={type:'mediumWeather',rect,weekly,bars:[],uvBars:[],curve:[],cloudBands:[],weatherMarks:[],lineMarks:[],agenda:null,
          temperatureLabelSize:18,temperatureScale:{top:100,bottom:250},wind:{runs:[[{x:100,y:204,gustY:160,direction:null},{x:250,y:204,gustY:180,direction:null}]]},
          rainBase:250,rainProbability:[[{x:100,left:100,right:100,chance:95.8333333333},{x:250,left:250,right:250,chance:95.8333333333}]]};
        const lower={...crossing,type:'mediumTimelineWind'};
        const actual=paintLabels(weekly?[crossing]:[crossing,lower]);
        const strokes=actual.strokeDetails.map(s=>String(s.color));
        const red=strokes.findLastIndex(c=>c.toUpperCase()==='#FF0000');
        const probability=strokes.findLastIndex(c=>c.includes('145,181,245')||c.includes('145, 181, 245'));
        assert(red>=0&&probability>red,'The probability outline paints after the red wind at crossings');
        const pixel=actual.ctx.getImageData(105,204,1,1).data;
        assert(pixel[2]>0&&pixel[1]>0,'Blue probability pigment visibly overlays red wind at the crossing');
      }
      const windOps=flatten(windy.image);
      const rain=windOps.find(op=>op.type==='mediumTimelineRain');
      const wind=windOps.find(op=>op.type==='mediumTimelineWind');
      assert.deepEqual(wind.rainProbability,weather(windOps,false).rainProbability,'Live foreground gets the original precipitation data');
      assert.equal(wind.rainBase,weather(windOps,false).rainBase);
      assert.equal(wind.clip,rain.clip,'Rain and foreground wind follow the same frame contour');
      assert(windOps.indexOf(rain)<windOps.indexOf(wind),'The timeline wind passes in front of the rain');
      assert(windOps.indexOf(wind)<windOps.findIndex(op=>op.type==='translucentChart'),
        'The foreground wind remains behind agenda text');
      const bitmap=paint(windy.image);
      if(out)fs.writeFileSync(path.join(out,'Calendar-Timeline-vento-4x2.png'),bitmap.toBuffer('image/png'));
    }
    const showcaseWeek=weather(flatten(showcase.image),true);
    const agenda=showcaseWeek.agenda;
    const dayWidth=showcaseWeek.rect.width/7;
    const dayLeft=showcaseWeek.rect.x+dayWidth*4, dayRight=dayLeft+dayWidth;
    const inDay=agenda.reminders.filter(item=>item.x>=dayLeft&&item.x<dayRight);
    const carried=agenda.reminders.filter(item=>item.visualWeekCarry);
    if(carried.length){
      const prior=await compile(require('node:child_process').execFileSync('git',['show','da9827e:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}))(host,options(at(17,15,6),[...crowdedItems,...extraReminders,late,later,concurrent],{displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},hourlyWeather:{hours:forecast,daily}}));
      assert.equal(agenda.reminders.reduce((n,m)=>n+m.count,0),weather(flatten(prior.image),true).agenda.reminders.reduce((n,m)=>n+m.count,0));
      assert(carried.every(m=>m.left>=dayRight-2&&m.x+m.size/2<=dayRight+dayWidth+2));
    }else assert.deepEqual(inDay.map(item=>item.count),[9,4],'The narrow visible interval consolidates the same color without losing reminders');
    assert(inDay.every((item,i)=>item.left>=dayLeft&&item.x+item.size/2<dayRight&&
      (!i||inDay[i-1].x+inDay[i-1].size/2<item.left)));
    assert(agenda.events.some(item=>item.left>=dayLeft&&item.x<dayRight&&item.color==='#2969E3'),
      'Short events at midnight stay in their own day');
    const simultaneous=agenda.events.filter(item=>['#DC5691','#72A6E3'].includes(item.color)&&item.x>=dayLeft&&item.x<dayRight);
    assert.equal(simultaneous.length,2,'Concurrent event colors keep distinct square counters');
    assert(simultaneous.every(item=>item.y===agenda.eventsY&&item.count>=1));
    const overlap=simultaneous.find(item=>item.color==='#DC5691');
    const overlapLayer={...showcaseWeek,weekMask:undefined,curve:[],cloudBands:[],bars:[],lineMarks:[],
      agenda:{...agenda,events:[overlap],reminders:[],allDayEvents:[],birthdays:[]}};
    const overlapCanvas=paint({...showcase.image,ops:[overlapLayer]}).getContext('2d');
    const squarePixel=overlapCanvas.getImageData(Math.floor(overlap.x-overlap.size*.4),
      Math.floor(overlap.y-overlap.size*.4),1,1).data;
    assert(squarePixel[3]>200&&squarePixel[0]>squarePixel[1], 'Event indicator is a filled colored square');
    const {texts:showcaseLabels}=paintLabels([showcaseWeek]);
    const maximum=showcaseLabels.find(label=>label.text==='29°');
    assert(maximum&&inDay.every(mark=>maximum.right<=mark.left||maximum.left>=mark.x+mark.size/2||
      maximum.bottom<=mark.y-mark.size/2||maximum.top>=mark.y+mark.size/2),
      'The weekly temperature label clears the reminder groups');
    if(width===364&&out){
      const enlarged=paint(showcase.image), native=canvas.createCanvas(width,height);
      native.getContext('2d').drawImage(enlarged,0,0,width,height);
      fs.writeFileSync(path.join(out,'Calendar-Timeline-quatro-linhas-3x.png'),enlarged.toBuffer('image/png'));
      const crossingQ=await run(at(15,6,15));
      fs.writeFileSync(path.join(out,'Calendar-Timeline-transicao-QUA-3x.png'),paint(crossingQ.image).toBuffer('image/png'));
      fs.writeFileSync(path.join(out,'Calendar-Timeline-quatro-linhas-364x170.png'),native.toBuffer('image/png'));
    }
    assert.equal(model.image.ops[1].image.native,background);
    const ruler=ops.filter(op=>op.type==='hourRulerNumber');
    assert.deepEqual(ruler.map(op=>Number(op.text)),[16,18,20,22,0,2,4,6,8,10,12,14]);
    assert(ruler.every(({rect})=>Math.abs((model.height-rect.y-rect.height)*height/model.height-(8-5*height/model.height))<1e-9));
    const rulerMarks=model.image.ops.filter(op=>op.type==='fillRect'&&
      ['AFBBCD','F7F9FD'].includes(op.state.fill.hex));
    assert(rulerMarks.length>20&&rulerMarks.every(op=>op.rect.y>400),'Only the bottom ruler is drawn');
    assertTimelineOutline(model,timeline);
    const next=await run(at(17,15,7));
    assert(lens(next).rect.x>lens(model).rect.x);
    assert(centerX(number(flatten(next.image),18))<centerX(number(ops,18)));
    assert(timelineLabels(flatten(next.image)).lineMarks.every((mark,i)=>mark.x<timeline.lineMarks[i].x));
    const fullDayEvents=['Jornada de projeto','Taliscamento com o nível'].map((title,i)=>
      event('evening-'+i,title,at(18),at(19),'#D46C64',{isAllDay:true}));
    const eveningAgenda=[...crowdedItems.filter(item=>!item.identifier.startsWith('dense-next-')),...fullDayEvents];
    const evening=await run(at(17,19,49),forecast,eveningAgenda);
    const eveningOps=flatten(evening.image);
    const eveningLabels=timelineLabels(eveningOps);
    const {texts:eveningTemperatures}=paintLabels([eveningLabels],true);
    assertThermalLabelSide(eveningLabels.lineMarks,eveningTemperatures);
    const eveningMinimum=eveningLabels.lineMarks.find(point=>!point.maximum);
    const minimumInk=eveningTemperatures.find(label=>label.text===eveningMinimum.value);
    assert(eveningMinimum.y-minimumInk.bottom<20,'The minimum stays near its point even behind a full agenda');
    assert(weather(eveningOps,false).bars.every(({y})=>y>weather(eveningOps,false).rect.y));
    const missing=await run(at(17,15,6),forecast.filter(hour=>hour.timestamp<+at(16,12)||hour.timestamp>+at(16,18)));
    assert(weather(flatten(missing.image),true).curve.filter(point=>point.move).length>=2);
    const noWeather=await run(at(17,15,6),[]);
    assert.equal(weather(flatten(noWeather.image),true).curve.length,0);
    assert.equal(weather(flatten(noWeather.image),true).bars.length,0);
    assert.equal(flatten(noWeather.image).filter(op=>op.type==='weekdayCapsule').length,7);
    assert(!timelineLabels(flatten(noWeather.image)));
    assert(!flatten(noWeather.image).some(op=>op.type==='mediumCurrentTemperature'));
    const bitmap=paint(model.image);
    assertAmoledPanels(model,bitmap);
    assert(!model.image.outerClip,'The 4×2 backdrop has no artificial rounded outer clip');
    for(const [x,y] of [[0,0],[bitmap.width-1,0],[0,bitmap.height-1],[bitmap.width-1,bitmap.height-1]])
      assert.equal(bitmap.getContext('2d').getImageData(x,y,1,1).data[3],255,'The background fills each canvas corner');
    const outline=cloudFrame;
    const [,rimLeft]=outline.path[0], [,rimRight]=outline.path[1];
    const sampleX=bar=>Math.floor(bar.x+bar.width/2);
    const sampleY=bar=>Math.floor(bar.y+bar.height*.62);
    const lowerBar=rainLayer.bars.find(bar=>bar.color==='#15BEF3'&&bar.x>rimLeft&&
      bar.x+bar.width<rimRight);
    assert(lowerBar,'An unclipped rain bar remains available for color validation');
    const rainX=sampleX(lowerBar), rainY=sampleY(lowerBar);
    const frame=lens(model);
    assert.equal(weekly.weekMask,frame.path);
    const splitX=Math.round(frame.rect.x),splitY=Math.round(weekly.agenda.eventsY);
    const crossing={...weekly,curve:[],bars:[],lineMarks:[],
      agenda:{...weekly.agenda,events:[
        {x:splitX-20,y:splitY,size:24,fontSize:19,count:1,color:'#FF3344'},
        {x:splitX+30,y:splitY,size:24,fontSize:19,count:1,color:'#FF3344'}],
        reminders:[],allDayEvents:[],birthdays:[]}};
    const split=paint({size:model.image.size,ops:[crossing]}).getContext('2d');
    const grayPixel=split.getImageData(splitX-28,splitY-8,1,1).data;
    assert(grayPixel[3]>20&&grayPixel[3]<255&&grayPixel[0]>grayPixel[1], 'Outside the lens event colors remain visible with transparency');
    const inLens=split.getImageData(Math.max(0,splitX),Math.floor(weekly.rect.y),
      Math.ceil(frame.rect.width),Math.ceil(weekly.rect.height)).data;
    assert(inLens.some((v,i)=>i%4===0&&v===255&&inLens[i+1]===51&&inLens[i+2]===68&&inLens[i+3]===255),
      'Event colors remain opaque inside the magnifying lens');
    const unmasked=paintLabels([{...weekly,cloudBands:[],curve:[],lineMarks:[],agenda:null}]).ctx;
    const upperColor=[...unmasked.getImageData(Math.floor(weeklyCurrentX),Math.floor(weeklyCurrentBar.y+weeklyCurrentBar.height*.62),1,1).data];
    assert.deepEqual(upperColor,[21,190,243,255]);
    const rainPixels=paintLabels([rainLayer]).ctx.getImageData(rainX,rainY,1,1).data;
    const borderColor=[21,190,243];
    assert(rainPixels[3]>=250 && upperColor.slice(0,3).every((channel,i)=>
      rainPixels[i]>=channel-2 && rainPixels[i]<=borderColor[i]+2),
      'The narrow timeline bars use the same fill and border as the weekly bars');
    assert(rainLayer.bars.every(bar=>bar.y+bar.height<=outline.rect.y+outline.rect.height),
      'The rain base remains inside the frame');
    assert.equal(weekly.lensRect,frame.rect);
    const renderWeather=op=>paint({size:model.image.size,ops:[op]}).getContext('2d')
      .getImageData(0,0,bitmap.width,bitmap.height).data;
    // Temperature labels have their own seam-aware placement assertions.
    // Compare only the geometry affected by refraction here.
    const weatherGeometry={...weekly,lineMarks:[]};
    const bent=renderWeather(weatherGeometry),straight=renderWeather({...weatherGeometry,lensRect:null});
    let changed=0;
    for(let i=0;i<bent.length;i+=4){
      if(bent[i]===straight[i]&&bent[i+1]===straight[i+1]&&bent[i+2]===straight[i+2]&&bent[i+3]===straight[i+3])continue;
      const x=i/4%bitmap.width,y=Math.floor(i/4/bitmap.width);
      assert(x>=frame.rect.x-1&&x<=frame.rect.x+frame.rect.width+1&&y>=frame.rect.y-1&&y<=frame.rect.y+frame.rect.height+1);
      changed++;
    }
    assert(changed>10,'Refraction changes the weather inside the lens');
    const occupied=renderWeather({...timeline,uvBars:[]}),free=renderWeather({...timeline,uvBars:[],obstacles:[]});
    assert.deepEqual(occupied,free,'The curve stays solid near agenda entries');
    const uvBar=timeline.uvBars.find(bar=>bar.bottom-bar.y>30);
    assert(uvBar,'The fixture includes a visible UV bar');
    const uvObstacle={x:uvBar.x-4,y:(uvBar.y+uvBar.bottom)/2-5,width:8,height:10};
    const uvOnly={...timeline,curve:[],bars:[],wind:null,uvBars:[uvBar],obstacles:[uvObstacle]};
    const uvOccupied=renderWeather(uvOnly),uvFree=renderWeather({...uvOnly,obstacles:[]});
    assert.deepEqual(uvOccupied,uvFree,'UV remains unchanged behind agenda titles');
    const daylight=allSun[1], renderDaylight=op=>paint({size:model.image.size,ops:[op]}).getContext('2d')
      .getImageData(0,0,bitmap.width,bitmap.height).data;
    assert.deepEqual(renderDaylight(daylight),renderDaylight({...daylight,obstacles:[]}),
      'Solar background stays uniform near agenda entries');
    if(out){
      const native=canvas.createCanvas(width,height);
      native.getContext('2d').drawImage(bitmap,0,0,width,height);
      fs.writeFileSync(path.join(out,'Calendar-Timeline-'+width+'x'+height+'.png'),native.toBuffer('image/png'));
      if(width===364)fs.writeFileSync(path.join(out,'Calendar-Timeline-agenda-cheia-4x2-3x.png'),bitmap.toBuffer('image/png'));
       if(width===364){
         const todayNames=['Conferir calhas','Revisar orçamento','Pagar boletos','Conferir o andamento das obras','Medir serviços','Verificar documentos','Comprar materiais','Revisar relatório'];
         const tomorrowNames=['Ligar para fornecedor','Agendar reunião','Conferir entrega'];
         const entries=[...todayNames.map((title,i)=>event('carryover-preview-'+i,title,at(17),at(18),i%2?'#F59E0B':'#89C971',{kind:'reminder',sourceIsAllDay:true,calendarTitle:i%2?'Financeiro':'Academia'})),
           ...tomorrowNames.map((title,i)=>event('next-preview-'+i,title,at(18),at(19),'#72A6E3',{kind:'reminder',sourceIsAllDay:true}))];
         const previewOptions=()=>options(at(17,22),entries,{displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},hourlyWeather:{hours:forecast,daily},holidayDates:new Set()});
         const [old,newModel]=await Promise.all([carryoverBefore(host,previewOptions()),render(host,previewOptions())]);
         const oldImage=paint(old.image),newImage=paint(newModel.image);
         const splitY=Math.floor(flatten(newModel.image).find(op=>op.type==='timelineGlass').rect.y)-2;
         const a=oldImage.getContext('2d').getImageData(0,0,oldImage.width,splitY).data;
         const b=newImage.getContext('2d').getImageData(0,0,newImage.width,splitY).data;
         assert.deepEqual(a,b,'Upper frame pixels are identical to 0.3.355');

         const comparison=canvas.createCanvas(newImage.width,newImage.height*2+88),c=comparison.getContext('2d');
         c.fillStyle='#171717';c.fillRect(0,0,comparison.width,comparison.height);c.font='bold 24px sans-serif';c.fillStyle='#FFFFFF';
         c.fillText('Antes - 22h - 0.3.355',20,30);c.drawImage(oldImage,0,44);
         c.fillText('Depois - 22h - 0.3.356',20,newImage.height+74);c.drawImage(newImage,0,newImage.height+88);
         fs.writeFileSync(path.join(out,'Calendar-Timeline-comparativo-moldura2-0356.png'),comparison.toBuffer('image/png'));
         fs.writeFileSync(path.join(out,'Calendar-Timeline-moldura2-0356.png'),newImage.toBuffer('image/png'));
       }
       if(width===364){
         const oldWeatherImage=paint(beforeBottom.image),beforePixels=oldWeatherImage.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
         const weatherAfterImage=paint(isolatedWeatherAfter.image);
         const afterPixels=weatherAfterImage.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
         const outline=ops.find(op=>op.type==='timelineGlass').rect;
         let changeCount=0;
         for(let i=0;i<beforePixels.length;i+=4){
           if(beforePixels[i]===afterPixels[i]&&beforePixels[i+1]===afterPixels[i+1]&&beforePixels[i+2]===afterPixels[i+2]&&beforePixels[i+3]===afterPixels[i+3])continue;
           const y=Math.floor(i/4/bitmap.width);
           assert(y>=outline.y-2&&y<=outline.y+outline.height+2,'Weather never leaks onto the week or hour ruler');changeCount++;
         }
         assert(changeCount>100,'The extended weather has a visible difference');
         const comparison=canvas.createCanvas(bitmap.width,bitmap.height*2+88),c=comparison.getContext('2d');
         c.fillStyle='#171717';c.fillRect(0,0,comparison.width,comparison.height);c.font='bold 24px sans-serif';c.fillStyle='#FFFFFF';
         c.fillText('Antes · 0.3.345',20,30);c.drawImage(oldWeatherImage,0,44);
         c.fillText('Depois · 0.3.346 · clima até a borda',20,bitmap.height+74);c.drawImage(weatherAfterImage,0,bitmap.height+88);
         fs.writeFileSync(path.join(out,'Calendar-Timeline-comparativo-clima-borda-0346.png'),comparison.toBuffer('image/png'));
       }
       if(width===364){
         const beforeBlur=paint({...model.image,ops:model.image.ops.map(op=>op.weekBlurRadius?{...op,weekBlurRadius:1.2}:op)});
         const previous=beforeBlur.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
         const current=bitmap.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
         let changed=0;
         for(let i=0;i<previous.length;i+=4){
           if(previous[i]===current[i]&&previous[i+1]===current[i+1]&&previous[i+2]===current[i+2]&&previous[i+3]===current[i+3])continue;
           const x=(i/4)%bitmap.width,y=Math.floor(i/4/bitmap.width);
           assert(y>=Math.floor(weekly.rect.y)-1&&y<=Math.ceil(weekly.rect.y+weekly.rect.height)+1,'Only weekly graph pixels may change');
           const focused=y>glass.rect.y+20&&y<glass.rect.y+glass.rect.height-20&&x>glass.rect.x+20&&x<glass.rect.x+glass.rect.width-20;
           assert(!focused,'Today lens center remains sharp and pixel-identical');changed++;
         }
         assert(changed>100,'The other days become visibly sharper');
         const comparison=canvas.createCanvas(bitmap.width,bitmap.height*2+88),c=comparison.getContext('2d');
         c.fillStyle='#171717';c.fillRect(0,0,comparison.width,comparison.height);c.font='bold 24px sans-serif';c.fillStyle='#FFFFFF';
         c.fillText('Antes · 0.3.344',20,30);c.drawImage(beforeBlur,0,44);
         c.fillText('Depois · 0.3.345 · desfoque 25% menor',20,bitmap.height+74);c.drawImage(bitmap,0,bitmap.height+88);
         fs.writeFileSync(path.join(out,'Calendar-Timeline-comparativo-desfoque-0345.png'),comparison.toBuffer('image/png'));
       }
       if(width===364){
         const multiple=await render(host,options(at(17,8),[
           event('birthday-ana','Ana (29)',at(17),at(18),'#CF9BE2',{isBirthday:true,isAllDay:true}),
           event('birthday-bruno','Bruno (31)',at(17),at(18),'#CF9BE2',{isBirthday:true,isAllDay:true}),
           event('birthday-alice','Alice (30)',at(18),at(19),'#CF9BE2',{isBirthday:true,isAllDay:true}),
           event('reminder-compare','Conferir documentos',at(17,13),at(18),'#89C971',{kind:'reminder'}),
           event('event-compare','Reunião',at(17,10),at(17,11),'#5DB392')],{
             displaySize:atSize(width,height),astronomy:{latitude:-17.88,longitude:-51.72},
             hourlyWeather:{hours:forecast,daily},holidayDates:new Set(),
           }));
         fs.writeFileSync(path.join(out,'Calendar-Timeline-aniversariantes-4x2-3x.png'),paint(multiple.image).toBuffer('image/png'));
       }
      if(width===364)fs.writeFileSync(path.join(out,'Calendar-Timeline-19h49-agenda-cheia-3x.png'),paint(evening.image).toBuffer('image/png'));
      if(width===364){
        const blue='#007AFF',orange='#FF9500';
        const eventColors=[...Array(5).fill('#A85365'),orange,blue,orange];
        const agenda=[
          ...['Planejamento','Vistoria','Reunião de obra','Controle de qualidade','Revisar cronograma','Pauta extra','Retorno','Visita'].map((title,i)=>
            event('badges-event-'+i,title,at(17,22),at(18),eventColors[i])),
          ...[orange,blue,orange,orange].map((color,i)=>
            event('badges-reminder-'+i,'Lembrete '+(i+1),at(17,22),at(18),color,{kind:'reminder'}))
        ];
        const overflow=await run(at(17,20),forecast,agenda);
        fs.writeFileSync(path.join(out,'Calendar-Timeline-contadores-por-cor-3x.png'),paint(overflow.image).toBuffer('image/png'));
        const completed=await run(at(17,15,6),forecast,[
          {...crowdedItems[0],isCompleted:true},...crowdedItems.slice(1)
        ]);
        fs.writeFileSync(path.join(out,'Calendar-Timeline-lembrete-concluido-3x.png'),paint(completed.image).toBuffer('image/png'));
      }
    }
    console.log('PASS '+width+'×'+height+' pt: layered climate, week agenda, rolling hours, partial and missing data.');
  }

  const originalBackdrop=host.loadWidgetBackdrop;
  host.loadWidgetBackdrop=()=>null;
  let fallback;
  try{
    fallback=await render(host,options(at(17,15,6),crowdedItems,{
      displaySize:atSize(364,170),hourlyWeather:{hours:forecast,daily},
    }));
  }finally{host.loadWidgetBackdrop=originalBackdrop;}
  const fallbackBitmap=paint(fallback.image);
  assert(!fallback.image.outerClip,'The fallback background is also edge-to-edge');
  for(const [x,y] of [[0,0],[fallbackBitmap.width-1,0],[0,fallbackBitmap.height-1],[fallbackBitmap.width-1,fallbackBitmap.height-1]])
    assert.equal(fallbackBitmap.getContext('2d').getImageData(x,y,1,1).data[3],255,'Fallback backdrop fills each corner');

  for(const [width,height] of [[634.5,305.5],[715.5,342],[744,348],[980,400]]){
    const ipadForecast=forecast.map((hour,index)=>({...hour,
      ...(hour.rainStartTimestamp===+at(18,12)?{symbol:'thunderstorm'}:{}),windSpeed:8+index%16,
      windGust:index%24===18?null:16+index%18,windDirection:90*(Math.floor(index/6)%4)}));
    const large=await render(host,options(at(17,15,6),crowdedItems,{
      displaySize:atSize(width,height,'systemExtraLarge'),hourlyWeather:{hours:ipadForecast,daily},
    }));
    const ops=flatten(large.image), weekly=weather(ops,true), timeline=weather(ops,false);
    const capsule=ops.find(op=>op.type==='weekdayCapsule'&&op.filled);
    assert.equal(capsule?.title,'QUI 17','The extra-large iPad uses the 4×2 weekly header');
    assert(Math.abs(width/large.width-height/large.height)<1e-12,'The drawing fills the iPad aspect ratio uniformly');
    assert(Math.abs(capsule.rect.y-(8*large.height/170-5))<1e-8,'Capsules preserve the top clearance of the 4×2 design');
    assert(Math.abs(weekly.rect.x-9*large.height/170)<1e-8,'The weekly chart preserves the same proportional side margin');
    assert.equal(large.windowEnd-large.windowStart,24*hourMs);
    assert.equal(ops.filter(op=>op.type==='weekdayCapsule').length,7);
    assert(ops.some(op=>op.type==='mediumWeekDividers'&&op.rect.y===weekly.rect.y));
    assert(ops.some(op=>op.type==='titleGlass'&&op.lightRim));
    const ipadLens=ops.find(op=>op.type==='titleGlass'&&op.lightRim);
    assertProportionalWeather(weekly,timeline);
    assertCloudContour(weekly,timeline);
    assertFocusedPeak(weekly,ipadLens);
    for(const graph of [weekly,timeline]){
      const points=graph.wind.runs.flat();
      assert.deepEqual([...new Set(points.flatMap(point=>point.direction===null?[]:[point.direction]))].sort((a,b)=>a-b),
        [0,90,180,270],'The iPad represents all four wind directions');
      assert(points.some(point=>point.gustY===null)&&points.some(point=>point.gustY!==null&&point.gustY<point.y),
        'The iPad preserves both the gust band and missing gust information');
    }
    assert.equal(weekly.weekBlurRadius,.9,'The iPad uses the same subtle outside-lens blur');
    assert.equal(weekly.weekMask,ipadLens.path,'The iPad blur follows the moving lens');
    assert(ops.filter(op=>op.type==='weekdayCapsule').every(op=>!op.weekBlurRadius),
      'The iPad weekday titles stay sharp');
    for(const layer of [weekly,timelineLabels(ops)]){
      const marks=layer.lineMarks;
      const inks=paintLabels([layer]).texts.filter(ink=>ink.text.endsWith('°'));
      assert.equal(inks.length,marks.length,'The iPad shows each forecast extreme');
      for(const [index,mark] of marks.entries())assert.equal(inks[index].color.toUpperCase(),mark.maximum?'#FFFFFF':'#AEB8C2',
        'iPad temperature colors match the 4×2 widget');
    }
    const ipadCurrent=ops.find(op=>op.type==='mediumCurrentTemperature');
    assert(ipadCurrent?.showValue,'The iPad fixture shows the current temperature');
    assert(paintLabels([ipadCurrent]).texts.some(ink=>ink.text===ipadCurrent.value&&ink.color.toUpperCase()==='#D8DEE6'),
      'The iPad current temperature uses the intermediate light gray');
    assertTimelineOutline(large,timeline);
    assert(weekly.curve.length>10000&&timeline.curve.length>1000);
    assert(weekly.agenda.reminders.length>0&&ops.some(op=>op.ink?.markerColor));
    assert(ops.some(op=>op.ink?.birthdayLabel)&&ops.some(op=>/^\+\d+ [ELA]\.$/.test(op.text??'')));
    assert(ops.indexOf(timeline)<ops.findIndex(op=>op.type==='translucentChart'));
    assert(ops.findIndex(op=>op.type==='mediumTimelineRain')<ops.findIndex(op=>op.type==='translucentChart'));
    assert.equal(number(ops,0).text,'0');
    const bottom=large.hourLegend.y+large.hourLegend.height;
    assert(large.touchSplit.charts.every(rect=>rect.y+rect.height<=large.hourLegend.y));
    assert(bottom<=large.height);
    const bitmap=paint(large.image);
    assertAmoledPanels(large,bitmap);
    assert(!large.image.outerClip,'The iPad backdrop has no artificial rounded outer clip');
    const lastX=Math.floor(large.image.size.width)-1,lastY=Math.floor(large.image.size.height)-1;
    for(const [x,y] of [[0,0],[lastX,0],[0,lastY],[lastX,lastY]])
      assert.equal(bitmap.getContext('2d').getImageData(x,y,1,1).data[3],255,'The iPad background fills each canvas corner');
    if(out&&width===715.5){
      const preview=canvas.createCanvas(width*2,height*2);
      preview.getContext('2d').drawImage(bitmap,0,0,preview.width,preview.height);
      fs.writeFileSync(path.join(out,'Calendar-Timeline-iPad-715p5x342-2x.png'),preview.toBuffer('image/png'));
    }
    console.log('PASS iPad '+width+'×'+height+' pt: weekly weather, crowded schedule and full-width drawing.');
  }

  const calendar={identifier:'agenda-test',title:'Agenda de teste',color:{hex:'#72A6E3'}};
  const olderEvent={identifier:'before-window',title:'Evento de terça',startDate:at(15,9),endDate:at(15,11),calendar};
  const allDayEvent={identifier:'all-day-live',title:'Evento de dia inteiro',startDate:at(15),endDate:at(17),
    isAllDay:true,calendar};
  const allDayWithoutEnd={identifier:'all-day-without-end',title:'Outro evento de dia inteiro',
    startDate:at(16),endDate:at(16),isAllDay:true,calendar};
  const birthday={identifier:'birthday-live',title:'Aniversário Maria',startDate:at(16),endDate:at(17),isAllDay:true,
    calendar:{...calendar,title:'Aniversários'}};
  const earlierReminder={identifier:'before-window-reminder',title:'Lembrete de terça',
    dueDate:at(15,16),dueDateIncludesTime:true,calendar};
  const completedSameHour={...earlierReminder,identifier:'completed-at-hour',isCompleted:true,completionDate:at(12,12)};
  const completedUndated={identifier:'completed-undated',calendar,isCompleted:true,completionDate:at(16,9)};
  const completedDateOnly={identifier:'completed-date-only',calendar,isCompleted:true,
    dueDate:new Date('2026-12-16T00:00:00Z'),dueDateIncludesTime:false,completionDate:at(17,12)};
  const completedToday={identifier:'completed-today',calendar,isCompleted:true,dueDate:at(17,19),dueDateIncludesTime:true,
    completionDate:at(17,12)};
  let history=[completedSameHour,completedSameHour,{...earlierReminder,isCompleted:true,completionDate:at(15,17)},
    completedUndated,completedDateOnly,completedToday,
    {...completedSameHour,identifier:'before-week',dueDate:at(12,18),completionDate:at(15,18)},
    {identifier:'undated-without-completion',calendar,isCompleted:true}];
  let historyFails=false, localID=0;
  const localFiles=new Map();
  const localFS={documentsDirectory:()=>'/cache',joinPath:(dir,name)=>dir+'/'+name,
    fileExists:file=>localFiles.has(file),readString:file=>localFiles.get(file),
    writeString:(file,value)=>localFiles.set(file,value),remove:file=>localFiles.delete(file),
    move:(from,to)=>{localFiles.set(to,localFiles.get(from));localFiles.delete(from);}};
  const nativeHost={...host,CalendarEvent:{between:async()=>[olderEvent,birthday,allDayEvent,allDayEvent,allDayWithoutEnd],today:async()=>[]},
    FileManager:{local:()=>localFS},
    Reminder:{incompleteDueBetween:async()=>[earlierReminder],incompleteDueToday:async()=>[],scheduled:async()=>[],
      completed:async()=>{if(historyFails)throw Error('Histórico temporariamente indisponível');return history;}}};
  const liveOptions=options(at(17,15,6),[],{
    displaySize:atSize(364,170),hourlyWeather:{hours:forecast,daily},
  });
  delete liveOptions.loadResult;
  const readLive=async()=>{
    const prior=globalThis.UUID;
    globalThis.UUID={string:()=>String(++localID)};
    try{return await render(nativeHost,liveOptions);}
    finally{globalThis.UUID=prior;}
  };
  const live=await readLive();
  const liveWeek=weather(flatten(live.image),true);
  assert.equal(live.panel.rows.length,0,'Historical reminders stay out of the lower timeline even when their due time is ahead');
  assert.equal(liveWeek.agenda.events.reduce((sum,mark)=>sum+mark.count,0),4,
    'Past events and each visible day of all-day events are counted without duplicates');
  assert(liveWeek.agenda.events.every(mark=>mark.color==='#72A6E3'&&mark.y===liveWeek.agenda.eventsY));
  assert.deepEqual(liveWeek.agenda.reminders.map(item=>[item.count,item.untimed]),[[2,false],[1,true],[1,false],[1,false]],
    'Past completions appear on their scheduled day or completion day, and duplicate occurrences count once');
  assert(liveWeek.agenda.reminders.every(mark=>mark.completed),'History marks carry completion status to the renderer');
  assert.equal(new Set(liveWeek.agenda.reminders.map(mark=>mark.size)).size,1,
    'Completed groups and single reminders have the same diameter');
  const historyMarkers={...liveWeek,curve:[],bars:[],cloudBands:[],lineMarks:[],
    agenda:{...liveWeek.agenda,events:[],allDayEvents:[],birthdays:[]}};
  const past=paintLabels([historyMarkers]);
  assert.deepEqual(past.texts.map(op=>op.text),['2','1','1','1'],'Completed reminders show a count and a check');
  const single=liveWeek.agenda.reminders.find(mark=>mark.count===1);
  const checkPixels=past.ctx.getImageData(Math.floor(single.x-5),Math.floor(single.y-5),10,10).data;
  assert(Array.from({length:checkPixels.length/4},(_,i)=>i*4).some(i=>
    checkPixels[i]>220&&checkPixels[i+1]>220&&checkPixels[i+2]>220&&checkPixels[i+3]>240),
    'A completed circle shows a high-contrast check');
  const dayWidth=liveWeek.rect.width/7;
  assert.deepEqual(liveWeek.agenda.reminders.map(item=>Math.floor((item.x-liveWeek.rect.x)/dayWidth)),[2,3,3,4]);
  assert.equal(liveWeek.agenda.allDayEvents.length,0,'All-day events are no longer drawn on a separate row');
  assert.equal(liveWeek.agenda.birthdays.length,1,'All-day birthdays appear in the third row');
  assert.equal(liveWeek.agenda.birthdays[0].count,1);
  assert(liveWeek.agenda.events[0].x<liveWeek.agenda.reminders[0].x);
  if(out)fs.writeFileSync(path.join(out,'Calendar-Timeline-historico-semanal-3x.png'),paint(live.image).toBuffer('image/png'));
  historyFails=true;
  const cachedHistory=weather(flatten((await readLive()).image),true).agenda.reminders;
  assert.deepEqual(cachedHistory,liveWeek.agenda.reminders,'A failed history read keeps the previous local copy');
  historyFails=false;
  history=[];
  const clearedHistory=weather(flatten((await readLive()).image),true).agenda.reminders;
  assert.deepEqual(clearedHistory.map(item=>item.count),[1],'A successful empty read replaces the cached completed history');
  assert(!clearedHistory[0].completed,'The pending reminder keeps its original style');

  const overflow=Array.from({length:24},(_,i)=>event('overflow-'+i,'Lembrete',at(16,i),at(17),'#89C971',
    {kind:'reminder'}));
  const packed=await render(host,options(at(17,15,6),overflow,{
    displaySize:atSize(329,155),hourlyWeather:{hours:forecast,daily},
  }));
  const packedWeek=weather(flatten(packed.image),true);
  const packedMarks=packedWeek.agenda.reminders;
  const packedDay=packedWeek.rect.x+3*packedWeek.rect.width/7;
  assert(packedMarks.length>1&&packedMarks.length<overflow.length);
  assert.equal(packedMarks.reduce((sum,mark)=>sum+mark.count,0),overflow.length,'Packing preserves every reminder in the count');
  assert(packedMarks.every((mark,i)=>mark.left>=packedDay&&
    mark.x+mark.size/2<=packedDay+packedWeek.rect.width/7&&
    (!i||packedMarks[i-1].x+packedMarks[i-1].size/2<mark.left)));

  const edges=await render(host,options(at(17,15,6),[],{
    displaySize:atSize(364,170),hourlyWeather:{daily:{},hours:[
      [at(17,15),10],[at(17,16),20],[at(18,15),30],[at(18,16),100],
    ].map(([timestamp,temperature])=>({timestamp:+timestamp,temperature}))},
  }));
  const edgeWeather=weather(flatten(edges.image),false);
  assert.deepEqual(edgeWeather.lineMarks.map(mark=>mark.value),['11°','37°']);
  assert.equal(edgeWeather.lineMarks[0].x,edgeWeather.curve[0].x);
  assert.equal(edgeWeather.lineMarks[1].x,edgeWeather.curve.at(-1).x);

  process.env.TZ = 'America/New_York';
  const spring=new Date(2026,2,8,0,30);
  const acrossClockJump=await render(host,options(spring,[],{
    displaySize:atSize(364,170),hourlyWeather:{daily:{},hours:Array.from({length:25},(_,i)=>({
      timestamp:+spring-30*60000+i*hourMs,temperature:20,rainMM:0,
    }))},
  }));
  const springOps=flatten(acrossClockJump.image);
  const upper=weather(springOps,true);
  assert(upper.curve.every(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)));
  assert.deepEqual(timelineLabels(springOps).lineMarks.map(mark=>mark.value),['20°']);
  assert(!number(springOps,2));
  assert(!number(springOps,3));
  assert(number(springOps,4));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
