const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {compile,fixture,flatten,raw}=require('./scripting-rolling.cjs');
const {isRainDropStack}=require('./scripting-rain-drops.cjs');
const render=compile(raw.replace('return {temporal:', 'return {geo:{center:weatherIconCenterY(),strip:timelineAstroSlotY(),size:weatherIconSize(),divider:solarLineY(),lineHeight:solarLineThickness(),chartTop:timelineChartTop(),panelY:CANVAS.timelineTop,frameTop:dayBoundaryMoonBorderTopY(),frameBottom:currentDayFrameMetrics().bottomLineCenterY,fontSize:hourLegendFontSize(),selected:selectedItems,palette:[-8,39].map(t=>[timelineAstroPalette(t,false),timelineAstroPalette(t,true)]),ticks:weatherConditionTicks(hourlyWeather).map(({tick})=>({x:timeToX(tick),hour:tick.getHours(),font:hourLegendFontForTick(tick).name}))},temporal:'));
const H=3600000,near=(a,b)=>Math.abs(a-b)<1e-6;
const label=o=>o.type==='astroTemperature';
const bolt=o=>o.type==='fillPath'&&o.state.fill.hex.toUpperCase()==='FFD778';
const cloud=o=>o.type==='fillEllipse'&&['D7DCE3','EEF1F5'].includes(o.state.fill.hex.toUpperCase());
const bridge=ctx=>new Proxy(ctx,{
 set(o,k,v){o[k]=k==='font'&&typeof v==='object'?(v.name.endsWith('Regular')?'':'bold ')+v.size+'px '+(v.name.includes('Menlo')?'monospace':'sans-serif'):v;return true;},
 get(o,k){if(k==='drawImage')return (src,...a)=>o.drawImage(src.image??src,...a);const v=o[k];return typeof v==='function'?v.bind(o):v;}
});
function paint(d,image){
 const c=createCanvas(Math.ceil(image.size.width),Math.ceil(image.size.height)),x=c.getContext('2d');
 for(const part of d.segments(image)){
   if(part.type==='canvas')d.replay(bridge(x),part.ops,image.size.width,image.size.height,image.size.width,image.size.height,()=>null);
   else x.drawImage(paint(d,part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
 }
 if(image.outerClip){x.globalCompositeOperation='destination-in';x.beginPath();for(const [method,...a] of image.outerClip)x[method](...a);x.fillStyle='white';x.fill();}
 return c;
}
(async()=>{
 const {d,host,options}=await fixture(),now=new Date(2026,11,4,4);
 const readings={4:17,6:19,8:21,10:28,12:38,14:40,16:33,18:26,20:20,22:15,0:-9,2:8};
 const build=mixed=>Array.from({length:28},(_,i)=>{
   const timestamp=+now+i*H,h=new Date(timestamp).getHours(),rain=mixed&&[14,16,22].includes(h);
   return {timestamp,temperature:readings[h]??18,cloudiness:rain?95:0,rainRate:rain?5:0,
     rainMM:rain?5:0,rainChance:rain?100:0,symbol:mixed?({8:'d3',10:'d2',14:'d5',16:'d6',20:'rain',22:'n6',0:'n2'}[h]??'d0'):'d0'};
 });
 const config=hours=>options(now,[],{hourlyWeather:{hours,daily:{}}});
 const [dry,mixed,missing]=await Promise.all([build(false),build(true),[]].map(h=>render(host,config(h))));
 const ops=flatten(mixed.image),labels=ops.filter(label),g=mixed.geo;
 assert(near(g.size,44*510/484),'Exactly the previous lunar diameter for every disc');
 assert(near(g.center,(g.strip.top+g.strip.bottom)/2),'Astros are centered between the inner frame and the actual cloud edge');
 assert(g.center-g.size/2*1.15>g.strip.top&&g.center+g.size/2*1.15<g.strip.bottom,'Even the solar corona remains clear of both edges');
 assert(!ops.some(p=>p.type==='strokePath'&&['9ED8ED','E69178'].includes(p.state.stroke.hex.toUpperCase())),'No dawn or dusk horizon strokes');
 assert.equal(labels.length,13,'Each visible astro gets one reading, including midnight');
 for(const o of labels){
   assert(near(o.point.y,g.center));
   assert(near(o.radius,g.size/2));
   assert.equal(labels.filter(x=>near(x.point.x,o.point.x)).length,1);
   const tick=g.ticks.find(t=>near(t.x,o.point.x));
   assert(tick);
   const step=g.ticks[1].x-g.ticks[0].x;
   assert(near(o.point.x,((tick.x-step/2)+(tick.x+step/2))/2),'The icon center matches its civil-time cell');
   assert.equal(o.font.name,'SFMono-Bold','Every astro uses bold numerals, independent of the hour legend');
   assert.equal(o.font.size,g.fontSize,'Registered the corresponding hour scale and font weight');
   assert.equal(o.text,(readings[tick.hour]??18)+'°');
   assert(ops.some(p=>p.type==='fillEllipse'&&near(p.rect.x+p.rect.width/2,o.point.x)&&
      near(p.rect.y+p.rect.height/2,o.point.y)&&near(p.rect.width,2*o.radius)),'Each label is inside a disk');
   if([6,18].includes(tick.hour))assert(!o.outline,'Transition hours use a solar disc');
   if(tick.hour===0)assert(o.outline&&near(o.radius,g.size/2));
 }
 assert(!ops.some(o=>o.type==='text'&&/^-?\d+°$/.test(o.text)),'Old standalone temperature labels are gone');
 assert.deepEqual(labels.map(o=>[o.point,o.text]),flatten(dry.image).filter(label).map(o=>[o.point,o.text]));
 assert(!flatten(missing.image).some(label),'No invented measurements');
 assert(!flatten(dry.image).some(cloud)&&!flatten(dry.image).some(bolt));
 const grid=ops.filter(o=>o.type==="strokeRect"&&o.state.stroke.hex==="3A3A3C");
 assert(grid.length>0&&grid.some(o=>o.state.width===2));
 assert(grid.every(o=>near(o.rect.y-o.state.width/2,g.divider)),"Every ordinary hour starts at the solar stripe, never above it");
 const clouds=ops.filter(cloud);
 assert(clouds.length>=12);
 for(let i=0;i<clouds.length;i+=3){
   const group=clouds.slice(i,i+3),top=Math.min(...group.map(o=>o.rect.y)),bottom=Math.max(...group.map(o=>o.rect.y+o.rect.height));
   assert(top<g.center+g.size/2 && top>g.center,'Cloud and astro partially overlap without changing the astro center');
   assert(bottom>g.divider+g.lineHeight,'Clouds still project below the solar stripe');
   assert((top+bottom)/2<g.divider+g.lineHeight/2,'The cloud is lifted slightly');
   const middle=group[1],x=middle.rect.x+middle.rect.width*0.7258064516;
   const astro=labels.find(o=>Math.abs(o.point.x-x)<3);
   if(astro)assert(ops.indexOf(astro)>ops.indexOf(group[2]),'The astro is drawn over the cloud');
 }
 const bolts=ops.filter(bolt);
 assert.equal(bolts.length,2,'Lightning for explicitly stormy weather only');
 for(const o of bolts){
   const x=o.path[0][1]-510/484,y=o.path[0][2],tick=g.ticks.find(t=>near(t.x,x));
   assert([16,22].includes(tick.hour));
   assert(y>g.divider+g.lineHeight/2&&Math.max(...o.path.slice(0,-1).map(p=>p[2]))<g.chartTop);
 }
 const drops=ops.filter(isRainDropStack);
 assert(drops.length>0);
 const stripes=ops.filter(o=>o.type==="fillRect"&&o.state.fill.hex.toUpperCase()==="FFD000"&&near(o.rect.y,g.divider)&&near(o.rect.height,g.lineHeight));
 assert(stripes.length>0);
 const candidates=drops.filter(o=>stripes.some(p=>o.path[0][1]>=p.rect.x&&o.path[0][1]<=p.rect.x+p.rect.width));
 assert(candidates.length>0,"Rain occurs during the daylight stripe");
 const rainyCloudBottom=Math.max(...clouds.filter(o=>o.state.fill.hex.toUpperCase()==='D7DCE3').map(o=>o.rect.y+o.rect.height));
 assert(Number.isFinite(rainyCloudBottom));
 assert(drops.every(o=>near(o.path[0][2],rainyCloudBottom)),"Every first drop starts at the rain-cloud base, not the solar line");
 for(const o of candidates)for(const p of stripes.filter(p=>o.path[0][1]>=p.rect.x&&o.path[0][1]<=p.rect.x+p.rect.width))
   assert(ops.indexOf(o)<ops.indexOf(p),"Paint the solar stripe in front of the drop");
 assert(Math.min(...bolts.map(o=>ops.indexOf(o)))>Math.max(...stripes.map(o=>ops.indexOf(o))),"Lightning stays in the independent front cloud layer");
 const stable=compile(execFileSync('git',['show','1463dbf:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 const previous=await stable(host,config(build(true)));
 const dropGeometry=arr=>arr.map(o=>{const origin=o.path[0][2];return o.path.map(([op,...args])=>[op,...args.map((v,i)=>i%2?Math.round((v-origin)*1e7)/1e7:v)]);});
 assert.deepEqual(dropGeometry(drops),dropGeometry(flatten(previous.image).filter(isRainDropStack)),'Rain keeps volume/height and time basis after the vertical strip grows');
 assert.deepEqual(mixed.hourLegend,previous.hourLegend,'Hour legend geometry remains stable');
 assert(!ops.some(o=>o.type==='text'&&/^(DOM|SEG|TER|QUA|QUI|SEX|SAB)$/.test(o.text)),'No circular weekday badge');
 assert(!ops.some(o=>o.type==='strokeEllipse'&&o.state.stroke.hex==='FFFFFF'&&o.rect.width>=g.size),'No white midnight moon ring');
 const midnight=mixed.temporal.midnightX;
 const hour0=mixed.image.ops.find(o=>o.type==="text"&&o.text==="0h"&&o.state.text.hex==="A9A9B0");
 for(const entry of [labels.find(o=>o.text==='38°'),labels.find(o=>o.text==='-9°')]){
   assert(entry);
   const raster=font=>{const c=createCanvas(64,64),x=c.getContext('2d');
     d.replay(bridge(x),[{...entry,font:{...entry.font,name:font},point:{x:32,y:32}}],64,64,64,64,()=>null);
     const rgba=x.getImageData(0,0,64,64).data,pts=[];
     for(let i=0;i<64*64;i++)if(rgba[4*i+3]>128)pts.push([i%64,Math.floor(i/64)]);
     return pts;
   };
   const bold=raster('SFMono-Bold'),regular=raster('SFMono-Regular');
   assert(bold.length>regular.length*1.15,'Bold uses measurably thicker centered glyph strokes');
   assert(bold.every(([x,y])=>Math.hypot(x+.5-32,y+.5-32)<entry.radius),'Bold and its outline fit the disc');
   for(const axis of [0,1]){
     const v=bold.map(p=>p[axis]);assert(Math.abs((Math.min(...v)+Math.max(...v)+1)/2-32)<1.5);
   }
 }
 const night=ops.find(o=>o.type==="text"&&o.text==="22h");
 assert(hour0&&night);
 assert.deepEqual(hour0.state.font,night.state.font);assert.deepEqual(hour0.state.text,night.state.text);
 assert(near(hour0.rect.y,night.rect.y+g.panelY),"0h shares the regular lower hour baseline");
 const isDivider=o=>o.type==='fillRect'&&o.state.fill.hex==='FFFFFF'&&Math.abs(o.rect.x+o.rect.width/2-midnight)<1&&o.rect.height>200;
 const owningPanel=mixed.image.ops.find(o=>o.image?.ops.some(isDivider));
 const vertical=owningPanel?.image.ops.find(isDivider);
 assert(vertical&&near(hour0.rect.x+hour0.rect.width/2,vertical.rect.x+vertical.rect.width/2),"0h is centered on the drawn divider");
 assert(mixed.image.ops.indexOf(hour0)>mixed.image.ops.indexOf(owningPanel),"Paint the label in front of the continuous white line");
 assert(near(vertical.rect.y+g.panelY,g.frameTop)&&near(vertical.rect.y+vertical.rect.height+g.panelY,g.frameBottom),"One divider connects both edges of the frame");
 const foreground=mixed.image.ops.find(o=>o.image?.ops.some(p=>p.type==="astroTemperature"&&near(p.point.x,midnight)));
 assert(foreground&&mixed.image.ops.indexOf(foreground)>mixed.image.ops.indexOf(owningPanel),"The moon and its temperature stay in front of the divider");
 // Force rain at both the left contour and the midnight divider.
 const wetHours=build(false);
 for(const h of wetHours.filter(h=>[0,1,4,5,14,16].includes(new Date(h.timestamp).getHours()))){
   Object.assign(h,{symbol:'n5',cloudiness:100,rainMM:9,rainRate:9,rainChance:100});
 }
 const wet=await render(host,config(wetHours));
 const wetBase=wet.image.ops.find(o=>o.image?.ops.some(isDivider));
 const wetFront=wet.image.ops.find(o=>o.image?.ops.some(isRainDropStack));
 assert(wetBase&&wetFront&&wetBase!==wetFront,'Weather and divider are separate layers');
 const wetDivider=wetBase.image.ops.find(isDivider),wx=wetDivider.rect.x+wetDivider.rect.width/2;
 const frameOps=['303136','FFFFFF'].map(hex=>wet.image.ops.find(o=>o.type==='strokePath'&&o.state.stroke.hex===hex));
 for(const frame of frameOps){
   assert(frame&&frame.state.stroke.alpha===1);
   assert(wet.image.ops.indexOf(frame)>wet.image.ops.indexOf(wetBase),'Frame stays above plot background');
   assert(wet.image.ops.indexOf(frame)<wet.image.ops.indexOf(wetFront),'Weather paints above each frame contour');
 }
 const wetCloud=wetFront.image.ops.find(o=>o.type==='fillRect'&&o.state.fill.hex==='D7DCE3'&&o.rect.x<wx&&o.rect.x+o.rect.width>wx);
 const wetDrops=wetFront.image.ops.find(o=>isRainDropStack(o)&&Math.abs(o.path[0][1]-wx)<1);
 assert(wetCloud&&wetDrops,'Both kinds of weather genuinely intersect the divider');
 const pixel=(ctx,x,y)=>Array.from(ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data);
 const result=paint(d,wet.image).getContext('2d');
 const behind=paint(d,{...wet.image,ops:wet.image.ops.filter(o=>o!==wetFront)}).getContext('2d');
 const px=wetFront.rect.x+wx,dy=wetFront.rect.y;
 for(const [y,drop] of [[wetCloud.rect.y+wetCloud.rect.height-3,false],[wetDrops.path[2].at(-1)-2,true]]){
   assert.deepEqual(pixel(behind,px,dy+y),[255,255,255,255],'The dry frame passes through this point');
   const actual=pixel(result,px,dy+y);
   if(drop)assert.deepEqual(actual,[23,186,236,255],'A blue drop visibly covers the divider');
   else assert(actual[0]<240&&actual[0]<actual[2]&&actual[3]===255,'Cloud gray visibly covers the divider');
 }
 const isolated=paint(d,{...wet.image,ops:frameOps}).getContext('2d');
 let outlineOverlap=0;
 for(let x=0;x<40;x++)for(let y=Math.floor(dy+wetCloud.rect.y);y<dy+wetCloud.rect.y+wetCloud.rect.height;y++){
   if(pixel(isolated,x,y)[3]>200&&pixel(result,x,y).join()!==pixel(behind,x,y).join())outlineOverlap++;
 }
 assert(outlineOverlap>0,'Foreground clouds cover real pixels of the outer frame near the left edge');
 const base69=compile(execFileSync('git',['show','ee6aa2b:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 const previous68=await base69(host,config(build(true)));
 const clouds68=flatten(previous68.image).filter(cloud);
 const anchor=o=>o.rect.x+39.5*(o.rect.width/38);
 assert(clouds68.length>0);
 for(let i=0;i<clouds68.length;i+=3){
   const old=clouds68[i],cur=clouds.filter((_,j)=>j%3===0).find(o=>near(anchor(o),anchor(old)));
   assert(cur&&near(cur.rect.width,1.24*old.rect.width),"Existing clouds grow exactly 24% from the original reference, without moving their horizontal center");
   assert(cur.state.fill.alpha>old.state.fill.alpha,"Existing clouds gain opacity");
 }
 const atTime=(day,h,minute=0)=>+new Date(2026,11,day,h,minute);
 const cases=[
   {timestamp:atTime(4,18),temperature:25,symbol:"d0",rainChance:100,cloudiness:null},
   {timestamp:atTime(4,20),temperature:25,symbol:"nublado"},
   {timestamp:atTime(4,22),temperature:25,symbol:"rain",rainMM:0,rainChance:0},
   {timestamp:atTime(4,23),temperature:25,symbol:"n6",rainIntervals:[{storm:true,timestamp:atTime(4,23,45)}]},
   {timestamp:atTime(5,2),temperature:25,symbol:"n0",cloudiness:0}
 ];
 const conditions=await render(host,config(cases));
 const cc=flatten(conditions.image).filter(cloud);
 assert.equal(cc.length,6,"Nublado and chuva show clouds; clear/high chance, missing midnight, and dry hours do not");
 assert(!flatten(conditions.image).some(bolt),"A radar interval before midnight cannot move tomorrow's storm icon");

 const at=(offset,h)=>new Date(2026,11,4+offset,h);
 const birthdays=['🎂 Ana (28)','🎂 Bruno (31)'].map((title,i)=>({title,identifier:'birth-'+i,kind:'event',isAllDay:true,isBirthday:true,color:'#101010',start:at(0,0),end:at(1,0)}));
 const agenda=Array.from({length:5},(_,i)=>({title:i===0?'REUNIÃO DE EQUIPE E PLANEJAMENTO':'COMPROMISSO COM A EQUIPE DO PROJETO '+(i+1),identifier:'e'+i,kind:'event',color:['#276BEA','#EF5089','#725FE3','#258C60','#DE713E'][i],isAllDay:false,start:at(0,8+3*i),end:at(0,11+3*i)}));
 const withItems=async items=>render(host,options(now,items,{hourlyWeather:{hours:build(true),daily:{}}}));
 const demo=await withItems([...agenda.slice(0,2),...birthdays]);
 const demoOps=flatten(demo.image);
 const firstChartText=demoOps.findIndex(o=>o.type==="text"&&o.ink);
 const lastDrop=demoOps.findLastIndex(isRainDropStack);
 assert(lastDrop>=0&&firstChartText>lastDrop,"Draw complete chart titles over the rain, not underneath it");
 const frames=demoOps.filter(o=>o.type==='rainbowFrame');
 assert.deepEqual(frames.map(o=>o.role),['birthday-chart','birthday-cake']);
 const [chart,cake]=frames;
 const birthdayTitle=demoOps.find(o=>o.type==='birthdayTitle');
 assert.equal(birthdayTitle.point.x,birthdayTitle.rect.x);
 assert(near(birthdayTitle.point.y,chart.rect.y+chart.rect.height/2));
 for(const o of demoOps.filter(o=>o.ink)){
  assert.equal(o.point.x,o.rect.x+(o.ink.overflowRight?0:o.rect.width/2));assert.equal(o.point.y,o.rect.y+o.rect.height/2);
 }
 assert(near(chart.rect.y+chart.rect.height/2,cake.rect.y+cake.rect.height/2));
 assert(chart.rect.y>g.chartTop&&chart.rect.x+chart.rect.width<=midnight);
 assert(demoOps.some(o=>o.type==='birthdayIcon'&&near(o.point.x,cake.rect.x+cake.rect.width/2)));
 assert(demoOps.some(o=>o.type==='birthdayTitle'&&o.text.includes('ANA (28)')&&o.text.includes('BRUNO (31)')));
 assert.equal(demo.geo.selected.filter(i=>i.isBirthdayGroup).length,1);
 const dense=await withItems([...agenda,...birthdays]);
 assert.equal(dense.geo.selected.filter(i=>i.kind==='event').length,5,'The established chart cap is unchanged');
 for(const type of ['solar','lunar']){
   const hook=compile(raw.replace('return {temporal:', 'return {example:(()=>{const ctx=new DrawContext(),tick=new Date(windowStart);tick.setHours(TEST,0,0,0);drawTimelineAstro(ctx,tick,{type:TYPE,coverage:.8},{temperature:22});return ctx.ops;})(),temporal:'.replace('TEST',type==='solar'?'12':'22').replace('TYPE',JSON.stringify(type))));
   const {example}=await hook(host,config(build(false)));
   assert.equal(example.filter(label).length,1);
   assert(example.find(label).outline,'Eclipse contrast uses a type outline');
   assert(near(example.find(label).radius,g.size/2),'Eclipse uses the same disk size');
 }
 const radar=build(false);radar[7].rainIntervals=[{timestamp:+now+7*H,coveredMinutes:15,storm:true,rainMM:0,rainRate:0}];
 assert.equal(flatten((await render(host,config(radar))).image).filter(bolt).length,1,'Radar storm between printed hours is visible once');
 const forecast=build(false);forecast[10].symbol='lightning';
 assert.equal(flatten((await render(host,config(forecast))).image).filter(bolt).length,1);
 // Exercise the actual dated lunar icon at widget scale, not just its phase label.
 const lunarProbe=compile(raw.replace('return {temporal:', `return {lunar:[7,8,9,10,24].map(day=>{
   const tick=new Date(Date.UTC(2026,11,day,3));
   const moon=moonPhaseForDate(tick);
   const ctx=new DrawContext(),size=weatherIconSize(),palette=timelineAstroPalette(21,true);
   drawMoonPhase(ctx,moon,20,20,size,null,palette);
   return {moon,size,palette,ops:ctx.ops};
 }),temporal:`));
 const {lunar}=await lunarProbe(host,config(build(false)));
 assert.deepEqual(lunar.map(i=>i.moon.phase),['waning-crescent','waning-crescent','new','waxing-crescent','full']);
 for(const [index,expectedSide] of [[0,'left'],[1,'left'],[3,'right']]){
   const item=lunar[index],center=20+item.size/2;
   const light=item.ops.filter(op=>op.type==='fillRect'&&op.state.fill.hex.toUpperCase()===item.palette.light.slice(1).toUpperCase());
   const equator=light.sort((a,b)=>Math.abs(a.rect.y-center)-Math.abs(b.rect.y-center))[0];
   assert(equator&&equator.rect.width>=3.49,'Near-new crescent remains visibly lit in the actual drawing');
   assert(expectedSide==='left'?equator.rect.x+equator.rect.width<center:equator.rect.x>center,'Lighting remains on the phase side');
 }
 assert(!lunar[2].ops.some(op=>op.type==='fillRect'&&op.state.fill.hex.toUpperCase()===lunar[2].palette.light.slice(1).toUpperCase()),'New Moon is not given a false arc');
 const [cool,hot]=g.palette;
 assert.equal(hot[0].core.toUpperCase(),'#FF5C34');
 assert.notEqual(cool[0].core,hot[0].core);assert.notEqual(cool[1].light,hot[1].light);
 for(const txt of ['0°','1°','2°','3°','4°','5°','6°','7°','8°','9°','38°','-15°','-9°','104°'])for(const [radius,outline] of [[17.6,false],[23.2,true]]){
   const c=createCanvas(100,100),x=c.getContext('2d'),ctx=new d.DrawContext();
   ctx.drawAstroTemperature(txt,new d.Point(50,50),radius,outline,d.Font.blackMonospacedSystemFont(g.fontSize));
   d.replay(bridge(x),ctx.ops,100,100,100,100,()=>null);
   const {data}=x.getImageData(0,0,100,100);
   let l=100,r=0,t=100,b=0;
   for(let i=0;i<10000;i++)if(data[i*4+3]>96){l=Math.min(l,i%100);r=Math.max(r,i%100);t=Math.min(t,Math.floor(i/100));b=Math.max(b,Math.floor(i/100));}
   assert(r>l&&b>t,'Measured glyphs were effectively painted');
   assert(Math.abs((l+r+1)/2-50)<0.85&&Math.abs((t+b+1)/2-50)<0.85,JSON.stringify({txt,l,r,t,b}));
   assert(Math.hypot(Math.max(50-l,r+1-50),Math.max(50-t,b+1-50))<radius);
 }
 // Compare actual marked pixels and individual draws with the chart boundary.
 for(const [str,w,mode,spill] of [
   ["REUNIÃO",160,"event",false],["Agência • Lembrete",58,"reminder",true],
   ["ANA (28)",160,"birthday",false],["+3",48,"overflow",false],
   ["TÍTULO MUITO LONGO",78,"event",true],["PlanejamentoExtraordinário e reunião final",100,"event",true],
   ["ANA E BRUNO E CARLOS E DÉBORA E ÉRICA (35)",65,"birthday",true],["gQ, São Luís",180,"metadata",false],
 ]){
   const c=createCanvas(1200,106),x=c.getContext("2d"),ctx=new d.DrawContext();
   const rect=new d.Rect(90,34,w,38),font=d.Font.blackRoundedSystemFont(26),color="#e22ac7";
   if(mode==="birthday")ctx.drawBirthdayTitle(str,rect,font);
   else ctx.drawChartText(str,rect,font,{color,overflowRight:mode==="event"||mode==="reminder",outline:mode==="event"?"#121212":undefined});
   const traced=bridge(x),drawn=[];
   const instrumented=new Proxy(traced,{get(o,k){
     if(k==="fillText")return (text,...args)=>{
       if(x.fillStyle.toLowerCase()===(mode==="birthday"?"#334155":color))drawn.push({text,font:x.font});
       o.fillText(text,...args);
     };
     return o[k];
   }});
   d.replay(instrumented,ctx.ops,1200,106,1200,106,()=>null);
   assert.deepEqual(drawn.map(o=>o.text),[str],"The full text is drawn once on one line");
   if(spill)assert(drawn[0].font.includes("26px"),"A narrow chart never reduces title font size");
   const {data}=x.getImageData(0,0,1200,106);let l=1200,r=-1,t=106,b=-1;
   for(let i=0;i<1200*106;i++)if(data[i*4+3]>100){l=Math.min(l,i%1200);r=Math.max(r,i%1200);t=Math.min(t,Math.floor(i/1200));b=Math.max(b,Math.floor(i/1200));}
   assert(r>l&&b>=t,JSON.stringify({str,l,r,t,b}));
   assert(l>=rect.x&&t>=rect.y&&b<rect.y+rect.height,"Titles never leave their own row or start left of the chart");
   if(spill)assert(r>=rect.x+rect.width+4,"Visible glyphs flow beyond the right edge of the chart");
   else if(["event","reminder","birthday"].includes(mode))assert(r<rect.x+rect.width&&l-rect.x<4,"Fitting titles use the same left inset");
   else assert(r<rect.x+rect.width&&Math.abs((l+r+1)/2-(rect.x+rect.width/2))<1.8,"Badges and metadata retain their separate alignment");
   assert(Math.abs((t+b+1)/2-53)<1.8,JSON.stringify({str,l,r,t,b}));
 }
 if(process.env.ASTRO_PREVIEW){
   const out=createCanvas(1140,635),cx=out.getContext('2d');
   cx.fillStyle='#0E1117';cx.fillRect(0,0,out.width,out.height);
   cx.fillStyle='#F4F6FB';cx.font='bold 25px sans-serif';cx.fillText('Calendar Timeline 0.3.77',24,39);
   cx.font='17px sans-serif';cx.fillStyle='#B7C5D9';cx.fillText('Prévia simulada: nuvens e gotas na frente da moldura.',24,66);
   cx.drawImage(paint(d,wet.image),24,88);
   cx.fillStyle='#C8D6E5';cx.fillText('Na virada do dia, a linha branca aparece entre as gotas.',24,621);
   fs.writeFileSync(process.env.ASTRO_PREVIEW,out.toBuffer('image/png'));
 }
 console.log('PASS: centered temperatures including transitions, natural tint, detached clouds, forecast and radar thunder, and measured glyph fit.');
})().catch(e=>{console.error(e);process.exitCode=1;});
