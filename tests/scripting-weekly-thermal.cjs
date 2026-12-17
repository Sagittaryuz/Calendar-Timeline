// Real widget dimensions, production drawing operations and original Ativos PNG.
// Calendar and forecast values are synthetic; this does not run iOS WidgetKit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const canvas = require('@napi-rs/canvas');
const {fixture, compile, raw, flatten} = require('./scripting-rolling.cjs');
const root = path.resolve(__dirname, '../scripting/scripts/Calendar Timeline Scripting');
const local = file => import(pathToFileURL(path.join(root, file)).href);
const hour = 3600000;
const at = (day, h = 0, m = 0) => new Date(2026, 11, day, h, m);
process.env.TZ = 'America/Sao_Paulo';
const colors = ['DC525C', '4AC4B0', '4FAE70', 'C29443', '788BDF'];

function paint(drawing, image, width, height) {
  const output = canvas.createCanvas(width, height), ctx = output.getContext('2d');
  const bridge = new Proxy(ctx, {
    set(o,k,v) {
      o[k] = k === 'font' && typeof v !== 'string' ? (typeof v === 'number' ?
        v + 'px sans-serif' : (v.name.includes('DemiBold') ? 'bold ' : '') + v.size + 'px sans-serif') : v;
      return true;
    },
    get(o,k) {
      if (k === 'drawImage') return (source, ...args) => o.drawImage(source.image ?? source, ...args);
      return typeof o[k] === 'function' ? o[k].bind(o) : o[k];
    },
  });
  for (const part of drawing.segments(image)) {
    if (part.type === 'canvas') drawing.replay(bridge, part.ops, image.size.width, image.size.height, width, height, () => null);
    else {
      const {x,y,width:w,height:h} = part.rect, sx=width/image.size.width, sy=height/image.size.height;
      ctx.drawImage(paint(drawing,part.image,Math.ceil(w*sx),Math.ceil(h*sy)),x*sx,y*sy,w*sx,h*sy);
    }
  }
  return output;
}

async function main() {
  const thermal = await local('weekly-thermal.js');
  const {sharedBackground} = await local('shared-background.js');
  const png = await canvas.loadImage(Buffer.from(sharedBackground, 'base64'));
  const {d, host, options} = await fixture();
  const run = compile(raw);
  host.loadWidgetBackdrop = () => ({native:png,size:{width:png.width,height:png.height}});
  const days = Array.from({length:7}, (_,i) => ({start:+at(13+i),end:+at(14+i),sunrise:+at(13+i,6,8),sunset:+at(13+i,18,51)}));
  const lows = [20,22,20,21,20,20,21], highs = [31,31,30,28,28,29,29];
  const weather = Array.from({length:169}, (_,i) => {
    const day = Math.min(6, Math.floor(i/24)), h = i - day*24;
    const knots = [[0,23],[4,lows[day]],[15,highs[day]],[24,23]];
    const j = knots.findIndex(([t]) => t >= h);
    const temperature = j === 0 ? 23 : knots[j-1][1] + (knots[j][1]-knots[j-1][1]) *
      (.5-.5*Math.cos(Math.PI*(h-knots[j-1][0])/(knots[j][0]-knots[j-1][0])));
    const wet = [2,3,4,5,6].includes(day) && h >= (day % 2 ? 15 : 4) && h <= (day % 2 ? 19 : 7);
    return {timestamp:+at(13)+i*hour,temperature,rainMM:wet?1.2:0,rainChance:wet?90:100,
      isDay:h>=6&&h<=18,symbol:wet?'d22':'d0'};
  });
  const entry = (i,start,end,title,extra={}) => ({kind:'event',title,identifier:title,
    start:at(i,start),end:at(i,end),color:'#'+colors[(start+i)%5],isAllDay:false,...extra});
  const items = [entry(14,9,12,'Reunião de projeto'),entry(15,14,19,'Conferência da obra'),
    entry(16,8,11,'Vistoria de campo'),entry(17,7,17,'Jornada Pedagógica'),
    entry(17,9,13,'Vistoria da cobertura'),entry(17,13,18,'Revisar projeto'),
    entry(18,9,10,'Visita técnica'),entry(18,13,15,'Conferir medição'),entry(19,13,18,'Acompanhamento')];
  const overflow = Array.from({length:4},(_,i)=>entry(17,11+i,14+i,'Evento extra '+i));
  const overnight = {...entry(16,22,23,'Vistoria noturna'),end:at(17,3)};
  const overdue = entry(17,0,23,'Pendência anterior',{kind:'reminder',isOverdue:true});
  const plan = thermal.planThermalWeek(days,weather,[{timestamp:+at(17,6),amount:1}],
    [...items,...overflow,overnight,overdue],4,2*hour);
  assert.deepEqual([plan.minimum,plan.maximum,plan.center],[20,31,25.5]);
  assert.equal(plan.day.minimum.temperature,20);
  assert.equal(plan.day.maximum.temperature,28);
  assert.equal(plan.day.charts.length,5);
  assert.equal(plan.day.hidden,4);
  assert.equal(plan.day.charts[0].title,overdue.title);
  assert.equal(plan.day.charts.find(i=>i.title===overnight.title).start,+at(17));
  assert.equal(plan.week[3].charts.find(i=>i.title===overnight.title).end,+at(17));
  assert.equal(plan.day.showers[0].timestamp,+at(17,6));
  const missing = thermal.planThermalWeek(days,[weather[2],weather[4],weather[24+13]],[],[],0,hour);
  assert.equal(missing.day.curves.length,0,'Weather gaps must not be extended by interpolation');
  assert.equal(thermal.planThermalWeek(days,[],[],[],0,hour).center,null);
  const same = thermal.planThermalWeek(days,weather.map(p=>({...p,temperature:26})),[],[],0,hour);
  assert.deepEqual([same.minimum,same.maximum,same.center],[26,26,26]);

  const sizes = [[329,155],[364,170],[402,186]];
  const out = process.env.CALENDAR_THERMAL_PREVIEW;
  if (out) fs.mkdirSync(out, {recursive:true});
  for (const [width,height] of sizes) {
    const displaySize = {width,height,family:'systemMedium'};
    const now = at(17,18,8);
    const fixtureOptions = options(now,items,{weeklyThermal:thermal,rolling:false,displaySize,astronomy:{latitude:-17.88,longitude:-51.72},hourlyWeather:{hours:weather,daily:{}}});
    const m = await run(host,fixtureOptions);
    const ops = flatten(m.image);
    assert.equal(m.windowStart,+at(17));
    assert.equal(m.windowEnd,+at(18));
    assert.equal(m.temporal.rolling,false);
    assert.equal(m.touchSplit.source,'weekly-split');
    assert.deepEqual([m.thermalLayout.minimum,m.thermalLayout.maximum,m.thermalLayout.center],[20,31,25.5]);
    assert.equal(m.headerWindow.x, m.image.ops.find(o=>o.type==='titleGlass').rect.x);
    assert.equal(m.image.ops[1].image.native,png,'Keep the original, full Ativos background');
    const texts = ops.filter(o=>o.type==='text');
    assert.equal(texts.filter(o=>o.text==='0h').length,2);
    assert(!texts.some(o=>/%|\d\d:\d\d/.test(o.text)));
    assert(!ops.some(o=>o.type==='astroTemperature'||o.type==='symbol'));
    const fills = ops.filter(o=>o.type==='fillRect'&&colors.includes(o.state.fill.hex));
    assert(fills.length>=items.length+3);
    assert(fills.every(o=>o.state.fill.alpha===1),'Every chart uses opaque surfaces');
    const legend = m.thermalLayout.legend, bar = fills.find(o=>o.rect.height===29&&o.rect.x===legend.x+legend.width*7/24);
    assert(bar,'Lower chart begins at the exact hour');
    const micro = fills.find(o=>o.rect.height===2.6&&o.state.fill.hex===bar.state.fill.hex&&
      Math.abs(o.rect.x - (m.headerWindow.x+m.headerWindow.width*7/24))<.01);
    assert(micro,'Upper chart uses the same start and color');
    assert(Math.abs(micro.rect.width/m.headerWindow.width - bar.rect.width/legend.width)<1e-6);
    const dailyBars = fills.filter(o=>o.rect.height===29);
    assert.equal(dailyBars.length,3);
    assert.equal((dailyBars[0].rect.y+dailyBars.at(-1).rect.y+29)/2,m.thermalLayout.dayCenterY);
    const rain = ops.filter(o=>o.type==='strokePath'&&o.state.stroke.hex==='57C9F5');
    const lowerRain = rain.filter(o=>o.path[0][2]>m.touchSplit.y);
    assert(lowerRain.length>0);
    assert(lowerRain.every(o=>o.path[0][1]>legend.x+legend.width*2/24 && o.path[0][1]<legend.x+legend.width*8/24));
    assert(!rain.some(o=>o.path[0][2]<m.touchSplit.y && o.path[0][1]<m.headerWindow.x - 2*m.headerWindow.width),'Probability by itself does not draw precipitation');
    const solar = ops.filter(o=>o.type==='fillRect'&&o.state.fill.hex==='BD813D'&&o.rect.y>m.touchSplit.y);
    assert(solar.length>0);
    const firstSolar = (Math.min(...solar.map(o=>o.rect.x))-legend.x)/legend.width*24;
    const finalSolar = (Math.max(...solar.map(o=>o.rect.x+o.rect.width))-legend.x)/legend.width*24;
    assert(firstSolar>5&&firstSolar<5.9&&finalSolar>18.5&&finalSolar<19.5,
      'The clipped solar fill follows local sunrise and sunset, not fixed 06h/18h');
    const picture=paint(d,m.image,width,height);
    assert.equal(picture.width,width);
    assert.equal(picture.height,height);
    const sampleX=Math.floor((bar.rect.x+bar.rect.width*.8)*width/m.width);
    const sampleY=Math.floor((bar.rect.y+bar.rect.height/2)*height/m.height);
    const [r,g,b,a]=picture.getContext('2d').getImageData(sampleX,sampleY,1,1).data;
    assert.equal([r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase(),bar.state.fill.hex);
    assert.equal(a,255);
    if(out)fs.writeFileSync(path.join(out,'Calendar-Timeline-'+width+'x'+height+'.png'),picture.toBuffer('image/png'));
  }
  const {encodePNG} = await local('rect-raster.js');
  const nativeCanvas = {...host, DrawContext:class extends d.DrawContext {
    makeRaster = crop => {
      const native = new canvas.Image();
      native.src = Buffer.from(encodePNG(crop));
      return {native,size:{width:crop.width,height:crop.height}};
    };
  }};
  const sized = await run(nativeCanvas,options(at(17,18),items,{
    weeklyThermal:thermal,rolling:false,hourlyWeather:{hours:weather,daily:{}},
    displaySize:{width:364,height:170,family:'systemMedium'},
  }));
  assert(sized.image.ops.some(o=>o.type==='image'&&o.image.native!==png),'Native solar strips must rasterize');
  const rasterImage = paint(d,sized.image,364,170);
  const rect = sized.hourLegend;
  const signal = rasterImage.getContext('2d').getImageData(
    Math.floor((rect.x+rect.width*16.5/24)*364/sized.width),
    Math.floor((sized.thermalLayout.dayCenterY-32)*170/sized.height),1,1).data;
  assert.equal(signal[3],255);
  assert.deepEqual([...signal.slice(0,3)], [0x78,0x8B,0xDF],
    'Production raster path must leave the fully opaque stylized event color untouched');

  const close = (a,b,message) => assert(Math.abs(a-b)<1e-6, message + ': ' + a + ' vs ' + b);
  const displaySize={width:364,height:170,family:'systemMedium'};
  const rolling = (date,events=items) => run(nativeCanvas,options(date,events,{
    weeklyThermal:thermal,displaySize,hourlyWeather:{hours:weather,daily:{}},
    astronomy:{latitude:-17.88,longitude:-51.72},
  }));
  const one = await rolling(at(17,18,8)), two = await rolling(at(17,18,9));
  const third = await rolling(at(17,19,8)), midnight = await rolling(at(18));
  const dayW=one.thermalLayout.legend.width, cardW=one.headerWindow.width;
  assert(one.temporal.rolling,'The normal medium render must be rolling');
  assert.equal(one.windowStart,+at(17,18,8));
  assert.equal(one.windowEnd-one.windowStart,24*hour);
  assert.equal(one.thermalLayout.dayBoundaries.length,1);
  const expectedBoundary = one.hourLegend.x+(+at(18)-one.windowStart)/(24*hour)*dayW;
  close(one.thermalLayout.dayBoundaries[0],expectedBoundary,'True midnight position');
  close(two.headerWindow.x-one.headerWindow.x,cardW/(24*60),'One minute shifts the lens right');
  close(third.headerWindow.x-one.headerWindow.x,cardW/24,'An hour shifts the lens right');
  close(one.thermalLayout.dayBoundaries[0]-two.thermalLayout.dayBoundaries[0],dayW/(24*60),'Midnight shifts left each minute');
  close(one.thermalLayout.dayBoundaries[0]-third.thermalLayout.dayBoundaries[0],dayW/24,'An hour shifts the same midnight left');
  assert.equal(midnight.windowStart,+at(18));
  assert.equal(midnight.thermalLayout.dayBoundaries.length,0,'Midnight at the viewport edge is not a second internal divider');
  close(midnight.headerWindow.x,one.headerWindow.x+(+at(18)-one.windowStart)/(24*hour)*cardW,'Lens enters next tile without jumping at midnight');

  const lowerOps=m=>flatten(m.image).filter(o=>(o.rect?.y??o.path?.[0]?.[2]??0)>m.thermalLayout.split);
  const divider=lowerOps(one).find(o=>o.type==='strokePath'&&o.state.stroke.hex==='C8D7ED');
  assert(divider,'A visible divider marks the day transition');
  close(divider.path[0][1],expectedBoundary,'Drawn divider uses the time coordinate');
  const findChart=m=>lowerOps(m).find(o=>o.type==='fillRect'&&o.rect.height===29&&
    o.state.fill.hex===colors[(13+18)%5]&&o.rect.x>m.thermalLayout.dayBoundaries[0]);
  const firstChart=findChart(one), secondChart=findChart(two);
  assert(firstChart&&secondChart,'Tomorrow afternoon event is present in the rolling range');
  close(firstChart.rect.x,one.hourLegend.x+(+at(18,13)-one.windowStart)/(24*hour)*dayW,'Lower event starts at its actual time');
  close(firstChart.rect.x-secondChart.rect.x,dayW/(24*60),'Identical event moves left');
  assert.equal(firstChart.state.fill.alpha,1);
  const lowerRainOps=m=>lowerOps(m).filter(o=>o.type==='strokePath'&&o.state.stroke.hex==='57C9F5');
  const rainAtOne=lowerRainOps(one),rainAtTwo=lowerRainOps(two);
  assert(rainAtOne.length>0&&rainAtTwo.length>0);
  close(rainAtOne[0].path[0][1]-rainAtTwo[0].path[0][1],dayW/(24*60),'The same rain sample moves left with the agenda');
  const firstWeatherPoint=m=>lowerOps(m).find(o=>o.type==='strokePath'&&o.state.width===3.1);
  close(firstWeatherPoint(one).path[0][1],one.hourLegend.x,'Temperature curve is clipped to now at the left edge');
  close(firstWeatherPoint(two).path[0][1],two.hourLegend.x,'Temperature curve remains clipped as now advances');

  const labels=lowerOps(one).filter(o=>o.type==='text');
  assert(labels.some(o=>o.text==='0h'));
  assert(!labels.some(o=>o.text==='18:08'||o.text.includes('%')));
  const lateSaturday=await rolling(at(19,20),[entry(20,8,11,'Evento de domingo')]);
  close(lateSaturday.headerWindow.x+lateSaturday.headerWindow.width,lateSaturday.headerWindow.clipRight,'Lens clips at the end of the displayed week');
  assert(lowerOps(lateSaturday).some(o=>o.type==='text'&&o.text.startsWith('Evento de')),
    'Sunday event still renders below when the next Sunday is beyond the header range');
  if(out){
    for(const [width,height] of sizes){
      const model=await run(nativeCanvas,options(at(17,18,8),items,{
        weeklyThermal:thermal,displaySize:{width,height,family:'systemMedium'},
        hourlyWeather:{hours:weather,daily:{}},astronomy:{latitude:-17.88,longitude:-51.72},
      }));
      fs.writeFileSync(path.join(out,'Calendar-Timeline-movel-'+width+'x'+height+'.png'),
        paint(d,model.image,width,height).toBuffer('image/png'));
    }
    fs.writeFileSync(path.join(out,'Calendar-Timeline-uma-hora-depois-364x170.png'),
      paint(d,third.image,364,170).toBuffer('image/png'));
  }

  // Native adapters return all requested weekly occurrences but only the active day
  // enters the detailed calendar. Test midnight refresh via production entry point.
  const nativeHost = {...host, CalendarEvent:{between:()=>Promise.resolve([{
    startDate:at(18,13),endDate:at(18,15),identifier:'native-test',title:'Compromisso da sexta',
    calendar:{title:'Obra',color:{hex:'#4AC4B0'}},
  }]),today:()=>Promise.resolve([])},Reminder:{incompleteDueBetween:()=>Promise.resolve([]),
    incompleteDueToday:()=>Promise.resolve([]),scheduled:()=>Promise.resolve([])}};
  const live = now => run(nativeHost,{...options(now,[],{weeklyThermal:thermal,rolling:false,hourlyWeather:{hours:weather,daily:{}}}),loadResult:undefined});
  const thu = await live(at(17,23,59)), fri = await live(at(18,0));
  assert.equal(thu.windowEnd,fri.windowStart);
  assert(fri.headerWindow.x>thu.headerWindow.x);
  assert(flatten(thu.image).some(o=>o.type==='fillRect'&&o.rect.height===2.6&&o.state.fill.hex==='4AC4B0'));
  assert(flatten(fri.image).some(o=>o.type==='text'&&o.text.startsWith('Compro')));
  let queriedThrough;
  const weekendHost={...nativeHost,CalendarEvent:{...nativeHost.CalendarEvent,
    between:(_start,end)=>{
      queriedThrough=end;
      return Promise.resolve([{startDate:at(20,8),endDate:at(20,11),title:'Evento de domingo',
        identifier:'native-sunday',calendar:{title:'Obra',color:{hex:'#4AC4B0'}}}]);
    },
  }};
  const saturday=await run(weekendHost,{...options(at(19,20),[],{weeklyThermal:thermal,
    hourlyWeather:{hours:weather,daily:{}}}),loadResult:undefined});
  assert.equal(+queriedThrough,+at(21));
  assert(lowerOps(saturday).some(o=>o.type==='text'&&o.text.startsWith('Evento de')));
  const sunday=await rolling(at(20,0));
  assert(sunday.headerWindow.x<lateSaturday.headerWindow.x,'Reset lens at the first day of the new civil week');

  // Midnight to midnight is a civil day, including the short Sunday of a DST shift.
  process.env.TZ='America/New_York';
  const dst=new Date(2026,2,8,12);
  const spring=await run(host,options(dst,[],{weeklyThermal:thermal,rolling:false}));
  assert.equal(spring.windowEnd-spring.windowStart,23*hour);
  assert.equal(flatten(spring.image).filter(o=>o.type==='text'&&o.text==='0h').length,2);
  const beforeDST = new Date(2026,2,7,23,45);
  const acrossDST = await run(host,options(beforeDST,[],{weeklyThermal:thermal}));
  assert.equal(acrossDST.windowEnd-acrossDST.windowStart,24*hour);
  assert.equal(acrossDST.thermalLayout.dayBoundaries.length,2,'A 24-hour window may cross two midnights near a 23-hour civil day');
  assert(acrossDST.thermalLayout.dayBoundaries[1]>acrossDST.thermalLayout.dayBoundaries[0]);

  console.log('PASS: Ativos PNG, opaque chart pixels, matching hour and duration, shared weekly scale, localized rain and daylight, 5 charts, local schedule, minute and hour motion, midnight divider, week end and DST; 329×155, 364×170 and 402×186 pt.');
}
main().catch(error => {console.error(error);process.exitCode=1;});
