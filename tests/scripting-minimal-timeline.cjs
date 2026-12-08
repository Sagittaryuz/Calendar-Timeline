// Render the real Scripting pipeline with fictional calendar and weather data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('../tests/scripting-rolling.cjs');
const source='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=cp.execFileSync('git',['show','ec8a92c:'+source],{encoding:'utf8'});
async function main(){
 const {d,host,options}=await fixture();
 const now=new Date(2026,11,7,13,0),day=new Date(2026,11,8),end=new Date(2026,11,9);
 const tasks=['Conferir cobertura da academia','Revisar relatório de inspeção','Validar entregas de campo','Checar documentação da obra','Revisar planejamento semanal','Atualizar anotações'];
 const items=tasks.map((title,i)=>({kind:'reminder',identifier:'r'+i,title,start:day,end,sourceIsAllDay:true,color:i===0?'#A4FC00':'#0A84FF'}));
 items.push({kind:'event',identifier:'call',title:'Reunião de acompanhamento',start:new Date(2026,11,8,11),end:new Date(2026,11,8,11,45),color:'#F7899A'});
 const daily=Object.fromEntries(Array.from({length:16},(_,i)=>{const date=new Date(2026,11,i+1);return [date.toISOString().slice(0,10),{minimum:19+i%4,maximum:26+i%5,symbol:i%2?'d1':'d2'}]}));
 const weather={daily,hours:Array.from({length:49},(_,i)=>{const rain=i>=19&&i<=21;const warm=22+6*Math.sin((i-8)/5);return {timestamp:+now+i*3600000,temperature:warm,cloudiness:rain?92:i%7<3?65:12,symbol:rain?'d5':i%7<3?'d2':'d0',rainChance:rain?90:0,rainMM:rain?2.5:0,rainRate:rain?2.5:0};})};
 const opts=options(now,items,{hourlyWeather:weather,astronomy:{latitude:-17.9,longitude:-51.7}});
 const a=await compile(before)(host,opts),b=await compile(raw)(host,opts);
 const backgroundPath=path.join(path.dirname(source),'shared-background.js');
 const asset=Buffer.from(fs.readFileSync(backgroundPath,'utf8').match(/sharedBackground="([^"]+)"/)[1],'base64');
 assert.equal(require('node:crypto').createHash('sha256').update(asset).digest('hex'),'5d0fc7f05533af6534525cf8f86484028614a01587b717fa7d99836b9c00c094');
 const native=await loadImage(asset);assert.equal(native.width,474);assert.equal(native.height,474);
 const shared=await compile(raw)({...host,loadWidgetBackdrop:()=>({native,size:{width:native.width,height:native.height}})},opts);
 assert.equal(shared.image.ops[0].image.native,native);
 assert.deepEqual({...shared.image.ops[0].rect},{x:0,y:0,width:shared.width,height:shared.height});
 for(const key of ['windowStart','windowEnd','focusDate','touchSplit','header','panel'])assert.deepEqual(shared[key],b[key],key);
 assert(!flatten(shared.image).some(o=>o.type==='fillRect'&&o.state.fill.hex.toUpperCase()==='171B21'),'No opaque day overlay on shared PNG');
 function windowFill(model){
   const direct=model.image.ops, hits=direct.filter(o=>o.type==='fillPath'&&o.state.fill.hex==='A6CDFC');
   assert.equal(hits.length,1,'One borderless highlight');
   assert.equal(hits[0].state.fill.alpha,.20);
   assert(direct.indexOf(hits[0])<direct.findIndex(o=>o.type==='header'),'Highlight behind all labels and icons');
   assert(!flatten(model.image).some(o=>o.type==='strokePath'&&o.state.stroke.hex==='E5E7EB'),'No fixed outline');
   return hits[0];
 }
 windowFill(shared);
 assert(!shared.image.ops.some(o=>o.type==='strokePath'&&['303136','FFFFFF'].includes(o.state.stroke.hex)),'No external or full-day frame');
 assert(flatten(shared.image).some(o=>o.type==='fillRect'&&o.state.fill.hex==='AEB8C5'&&o.rect.width===2),'Midnight guide remains independent');
 const noImage=await compile(raw)({...host,loadWidgetBackdrop:()=>null},opts);
 assert.equal(noImage.image.ops[0].type,b.image.ops[0].type,'Prior background remains as offline decode fallback');

 const geometry=sourceText=>compile(sourceText.replace('return {temporal:', 'return {testBand:{slot:timelineAstroSlotY(),center:weatherIconCenterY(),diameter:weatherIconSize(),top:timelineChartTop(),bottom:timelineChartBottom(),cloudScale:timelineCloudScale(),chartFont:timelineChartTitleFontSize({layoutRows:5})},temporal:'));
 const priorSource=cp.execFileSync('git',['show','0ab5157:'+source],{encoding:'utf8'});
 const prior=await geometry(priorSource)(host,opts),current=await geometry(raw)(host,opts);
 for(const key of ['windowStart','windowEnd','focusDate','header'])assert.deepEqual(prior[key],current[key],key);
 const h=current.testBand, prev=prior.testBand, within=(x,y)=>assert(Math.abs(x-y)<1e-6);
 within(h.slot.top,prev.slot.top);
 assert(h.slot.bottom<prev.slot.bottom&&h.diameter<prev.diameter&&h.cloudScale<prev.cloudScale);
 within(h.center,(h.slot.top+h.slot.bottom)/2);
 assert(h.center-h.diameter/2>=h.slot.top-1&&h.center+h.diameter/2<=h.slot.bottom+1,'Astros clear both edges of the compressed band');
 assert(h.top<prev.top&&h.bottom===prev.bottom&&h.chartFont>prev.chartFont);
 assert(current.touchSplit.y<prior.touchSplit.y&&current.touchSplit.source==='solar-line');
 const horizontal=m=>m.touchSplit.charts.map(({x,width})=>({x,width}));
 assert.deepEqual(horizontal(current),horizontal(prior));
 assert(current.touchSplit.charts.length>=5);
 current.touchSplit.charts.forEach((r,i)=>assert(r.height>prior.touchSplit.charts[i].height&&r.y>=current.touchSplit.y));
 const temperatures=m=>flatten(m.image).filter(o=>o.type==='astroTemperature');
 const compactAstros=temperatures(current), originalAstros=temperatures(prior);
 assert(compactAstros.length>0);
 assert.deepEqual(compactAstros.map(o=>[o.text,o.point.x,o.font.size]),originalAstros.map(o=>[o.text,o.point.x,o.font.size]));
 assert(compactAstros.every(o=>o.radius===h.diameter/2));
 const priorOnShared=await compile(priorSource)({...host,loadWidgetBackdrop:()=>({native,size:{width:native.width,height:native.height}})},opts);

 const ops=flatten(b.image),old=flatten(a.image);
 const expected=['DOM','SEG','TER','QUA','QUI','SEX','SAB'];
 const shape=model=>model.header.map(({x,y,width,height,edgeAlignment,label,date})=>({x,y,width,height,edgeAlignment,label,date}));
 assert.deepEqual(b.header.map(v=>v.label),expected);
 assert.deepEqual(b.header.map(v=>v.edgeAlignment),['right','center','center','center','center','center','left']);
 const b2=await compile(raw)(host,options(new Date(2026,11,7,9,5),items,{hourlyWeather:weather}));
 assert.deepEqual(shape(b),shape(b2),'Calendar week stays in the same coordinates when the clock changes');
 assert.notEqual(b.temporal.midnightX,b2.temporal.midnightX,'Hourly timeline still rolls');
 const saturday=await compile(raw)(host,options(new Date(2026,11,12,23,59)));
 const sunday=await compile(raw)(host,options(new Date(2026,11,13,0,0)));
 assert.equal(saturday.header[0].date,'2026-12-06');
 assert.equal(saturday.header.at(-1).selected,true);
 assert.equal(sunday.header[0].date,'2026-12-13');
 assert.equal(sunday.header[0].selected,true);
 const renderAt=(day,h,m=0,extra={})=>compile(raw)(host,options(new Date(2026,11,day,h,m),items,{hourlyWeather:weather,...extra}));
 const pitch=m=>m.header[1].x-m.header[0].x;
 const approx=(a,b)=>assert(Math.abs(a-b)<1e-6, a+' != '+b);
 for(const [h,m] of [[13,0],[21,54]]){
   const model=await renderAt(7,h,m), d=pitch(model);
   assert.equal(model.windowEnd-model.windowStart,24*60*60*1000);
   approx(model.headerWindow.x,model.header[1].x+d*(60*h+m)/1440);
   approx(model.headerWindow.width,d);
   approx(model.headerWindow.x+model.headerWindow.width,model.header[2].x+d*(60*h+m)/1440);
   assert.deepEqual(shape(model),shape(b),'Fixed labels as highlight moves');
   windowFill(model);
 }
 const sat=await renderAt(12,18), max=windowFill(sat).path;
 approx(sat.headerWindow.x,sat.header[6].x+pitch(sat)*.75);
 assert(sat.headerWindow.x+sat.headerWindow.width>sat.headerWindow.clipRight);
 for(const [method,...args] of max){
   if(method==='moveTo'||method==='lineTo')assert(args[0]>=sat.headerWindow.x-1e-6&&args[0]<=sat.headerWindow.clipRight+1e-6);
 }
 approx(sunday.headerWindow.x,sunday.header[0].x);
 approx(sunday.headerWindow.width,pitch(sunday));
 assert.deepEqual(ops.filter(o=>o.type==='header'&&o.title.state.font.name==='AvenirNextCondensed-Heavy').map(o=>o.slotIndex),[1]);

 const metricCtx=new Proxy(createCanvas(1092,510).getContext('2d'),{
   get(t,k){const v=t[k];return typeof v==='function'?v.bind(t):v},set(t,k,v){t[k]=k==='font'&&typeof v==='object'?(/Heavy/.test(v.name)?'bold ':'')+v.size+'px Segoe UI':v;return true}
 });
 const band=ops.filter(o=>o.type==='header');
 const v91=await compile(cp.execFileSync('git',['show','9e55692:'+source],{encoding:'utf8'}))(host,opts);
 const prevBand=v91.image.ops.filter(o=>o.type==='header');
 for(let i=0;i<band.length;i++){
   assert.equal(band[i].title.state.font.size,prevBand[i].title.state.font.size);
   const current=d.headerPlan(metricCtx,band[i]), before=d.headerPlan(metricCtx,prevBand[i]);
   assert(current.word.y<before.word.y-4,'Date line moves farther up');
   assert(current.weather.y<before.weather.y,'Weather line moves up slightly');
   assert(current.weather.y-current.word.y>before.weather.y-before.word.y,'The two lines breathe more');
   assert(band[i].weather.ops.find(o=>o.type==='text').state.font.size>prevBand[i].weather.ops.find(o=>o.type==='text').state.font.size);
 }
 assert.equal(band.length,7);
 for(const model of [b,saturday,sunday,await renderAt(19,13),await renderAt(20,13),await renderAt(26,13),await renderAt(27,13)]){
   const header=model.image.ops.filter(o=>o.type==='header');
   assert.equal(new Set(header.map(o=>o.title.state.font.size)).size,1,'Every day shares one point size');
   const p=header.map(o=>d.headerPlan(metricCtx,o));
   for(const v of p){
     approx(v.word.bounds.top,p[0].word.bounds.top);
     approx(v.number.bounds.top,p[0].number.bounds.top);
     approx(v.rowTops[1],p[0].rowTops[1]);
     approx((v.block.top+v.block.bottom)/2,header[0].frame.y+header[0].frame.height/2);
   }
   const gaps=p.slice(1).map((v,i)=>v.title.bounds.left-p[i].title.bounds.right);
   assert(gaps.every(g=>g>0),'All titles have positive spacing');
   for(const x of gaps)approx(x,gaps[0]);
   assert(p.every((v,i)=>i===0||v.weather.bounds.left>p[i-1].weather.bounds.right),'Neighboring weather labels do not overlap');
   const path=model.image.outerClip;
   const inkTop=(o,v)=>{
     metricCtx.font=o.word.state.font;metricCtx.textBaseline='top';
     return v.word.bounds.top-Math.max(...[o.word,o.number].map(a=>metricCtx.measureText(a.text).actualBoundingBoxAscent));
   };
   const top=Math.min(inkTop(header[0],p[0]),inkTop(header[6],p[6]));
   const hits=path.flatMap((item,i)=>{
     const last=path[i-1];
     if(!last||item.length!==3||last.length!==3)return [];
     const [,a,b]=last,[,x,y]=item;
     if((b<=top&&y>top)||(y<=top&&b>top))return [a+(x-a)*(top-b)/(y-b)];
     return [];
   });
   assert.equal(hits.length,2);
   assert(p[0].title.bounds.left>=Math.min(...hits)+1,'Sunday ink clears rounded corner: '+JSON.stringify([model.header[0].date,p[0].title.bounds.left,top,Math.min(...hits)]));
   assert(p[6].title.bounds.right<=Math.max(...hits)-1,'Saturday ink clears rounded corner: '+JSON.stringify([model.header[6].date,p[6].title.bounds.right,top,Math.max(...hits)]));
 }
 for(const [index,edge] of [[0,'right'],[6,'left']]){
   const plan=d.headerPlan(metricCtx,band[index]);
   assert(Math.abs(plan.title.bounds[edge]-plan.weather.bounds[edge])<1e-6,'Both rows share the '+edge+' edge');
 }

 const slides=ops.filter(o=>o.type==='text'&&o.ink?.overflowRight&&!o.text.startsWith('+'));
 assert(slides.length>=4&&slides.every(o=>o.state.font.name==='SFProText-Medium'&&!o.ink.outline));
 assert(slides.some(o=>o.text.includes('REUNIÃO DE ACOMPANHAMENTO')));
 assert(ops.some(o=>o.type==='header'&&o.title.state.font.name==='AvenirNextCondensed-Medium'));
 assert(ops.some(o=>o.type==='fillRect'&&o.state.fill.hex.toUpperCase()==='171B21'));
 const {isRainDropStack}=require('./scripting-rain-drops.cjs');
 const layerCount=v=>v.filter(isRainDropStack).length;
 assert.equal(layerCount(flatten(shared.image)),layerCount(ops));
 assert(layerCount(ops)>0&&ops.filter(isRainDropStack).every(o=>o.state.fill.alpha===.58));
 assert.equal(layerCount(ops),layerCount(old));
 if(process.env.CT_PREVIEW){
   function paint(g){
     const cv=createCanvas(Math.ceil(g.size.width),Math.ceil(g.size.height)),c=cv.getContext('2d');
     const bridge=new Proxy(c,{set(o,k,v){if(k==='font'&&typeof v==='object'){const w=/Black|Heavy/.test(v.name)?'800 ':/Bold/.test(v.name)?'600 ':'400 ';o.font=w+v.size+'px '+(/Mono/.test(v.name)?'Consolas':'Segoe UI');}else o[k]=v;return true},get(o,k){if(k==='drawImage')return (src,...args)=>{if(src?.native?.bytes){const img=new Image();img.src=Buffer.from(src.native.bytes);return o.drawImage(img,...args)}return o.drawImage(src?.image??src,...args)};const v=o[k];return typeof v==='function'?v.bind(o):v}});
     for(const part of d.segments(g)){
       if(part.type==='canvas')d.replay(bridge,part.ops,g.size.width,g.size.height,g.size.width,g.size.height,()=>null);
       else c.drawImage(paint(part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
     }
     if(g.outerClip){c.globalCompositeOperation='destination-in';c.beginPath();for(const [k,...args] of g.outerClip)c[k](...args);c.fillStyle='white';c.fill();}return cv;
   }
   const sheet=createCanvas(1160,1190),ctx=sheet.getContext('2d');ctx.fillStyle='#0C1016';ctx.fillRect(0,0,1160,1190);
   ctx.fillStyle='#E8EFF9';ctx.font='600 32px Segoe UI';ctx.fillText('Calendar Timeline',34,49);
   ctx.fillStyle='#A3ACBA';ctx.font='20px Segoe UI';ctx.fillText('SIMULAÇÃO  •  HORÁRIOS E COMPROMISSOS FICTÍCIOS',34,82);
   ctx.fillText('0.3.94 • ANTES',34,124);ctx.fillText('0.3.95 • FAIXA DOS ASTROS MAIS BAIXA',34,668);
   for(const [model,y] of [[priorOnShared,140],[shared,687]]){ctx.save();ctx.beginPath();ctx.roundRect(34,y,1092,480,64);ctx.clip();ctx.drawImage(paint(model.image),34,y,1092,480);ctx.restore();}
   fs.writeFileSync(process.env.CT_PREVIEW,sheet.toBuffer('image/png'));
 }
 console.log('PASS: sliding 24-hour highlight, no wrap on Saturday, Sunday reset, layer order, compact astro band, larger charts and fonts, preserved time and hit layers.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
