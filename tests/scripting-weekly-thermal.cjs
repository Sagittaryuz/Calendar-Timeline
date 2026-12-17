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
const rainColors = ['85A8DA','6ABFEF','63D0FB','82E3FF','BCEFFF','86CFF8'];
const isRain = o=>o.type==='strokePath'&&rainColors.includes(o.state.stroke.hex)&&o.state.width===2.7;
const colors = ['DC525C', '4AC4B0', '4FAE70', 'C29443', '788BDF'];

function paint(drawing, image, width, height, printed = [], omitEventSurfaces = false) {
  const output = canvas.createCanvas(width, height), ctx = output.getContext('2d');
  const bridge = new Proxy(ctx, {
    set(o,k,v) {
      o[k] = k === 'font' && typeof v !== 'string' ? (typeof v === 'number' ?
        v + 'px sans-serif' : (v.name.includes('DemiBold') ? 'bold ' : '') + v.size + 'px sans-serif') : v;
      return true;
    },
    get(o,k) {
      if (k === 'drawImage') return (source, ...args) => o.drawImage(source.image ?? source, ...args);
      if (k === 'fillText') return (value,x,y) => {
        printed.push({value,x,y,width:o.measureText(value).width});
        return o.fillText(value,x,y);
      };
      return typeof o[k] === 'function' ? o[k].bind(o) : o[k];
    },
  });
  for (const part of drawing.segments(image)) {
    if (part.type === 'canvas') {
      // Native Text in TimelineView is bold. Use the desktop equivalent only for this preview.
      const ops=part.ops.filter(o=>!omitEventSurfaces||o.type!=='translucentChart')
        .map(o=>o.nativeWeekday&&o.today?
        {...o,state:{...o.state,font:{...o.state.font,name:'AvenirNext-DemiBold'}}}:o);
      drawing.replay(bridge,ops,image.size.width,image.size.height,width,height,()=>null);
    }
    else {
      const {x,y,width:w,height:h} = part.rect, sx=width/image.size.width, sy=height/image.size.height;
      ctx.drawImage(paint(drawing,part.image,Math.ceil(w*sx),Math.ceil(h*sy),printed,omitEventSurfaces),x*sx,y*sy,w*sx,h*sy);
    }
  }
  return output;
}

async function main() {
  const thermal = await local('weekly-thermal.js');
  const {sharedBackground} = await local('shared-background.js');
  const png = await canvas.loadImage(Buffer.from(sharedBackground, 'base64'));
  const {d, host, options} = await fixture();
  const render = compile(raw), captures = new WeakMap();
  const run = async (h,o) => {
    const charts=[], badges=[];
    let chartClearance;
    const m = await render(h,{...o,weeklyThermal:{...thermal,
      renderThermalWeek(ctx,host,plan,layout,styles){
        chartClearance = layout.chartGap - layout.dividerWidth / 2;
        return thermal.renderThermalWeek(ctx,host,plan,layout,{...styles,
          event(rect,item){charts.push({rect,item});styles.event(rect,item);},
          badge(item){badges.push(item);styles.badge(item);},
        });
      },
    }});
    captures.set(m,{charts,badges,chartClearance});
    return m;
  };
  const paintedSurface = (ops,bar) => ops.find(o=>o.type==='translucentChart'&&
    o.rect.x===bar.rect.x&&o.rect.y===bar.rect.y&&
    o.rect.height===bar.rect.height&&o.rect.width===bar.rect.width);
  function assertSurfaceBlend(image, width, height, x, y, surface) {
    const pixel = omitSurface => paint(d,image,width,height,[],omitSurface)
      .getContext('2d').getImageData(x,y,1,1).data;
    const [r,g,b,a] = pixel(false), background = pixel(true);
    const {hex,alpha} = surface.bands[0].fill;
    const channels = hex.match(/../g).map(value=>parseInt(value,16));
    const actual = [r,g,b];
    for (const [i,channel] of channels.entries())
      assert(Math.abs(actual[i]-(channel * alpha + background[i] * (1-alpha)))<=2,
        'The calendar fill lets the background show at its intended opacity');
    assert.equal(a,255);
  }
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
  for (const [h, mm, chance] of [[4,.48,25],[5,3,25],[6,3,85]]) {
    Object.assign(weather.find(p=>p.timestamp===+at(17,h)),
      {rainMM:mm,rainChance:chance,headerRainChance:chance});
  }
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
  assert.equal(plan.day.charts[0].title,overnight.title,'Timed events precede reminders');
  assert(plan.day.hiddenItems.some(i=>i.title===overdue.title),'Five timed events fill the day before reminders');
  assert.equal(plan.day.charts.find(i=>i.title===overnight.title).start,+at(17));
  assert.equal(plan.week[3].charts.find(i=>i.title===overnight.title).end,+at(17));
  assert.equal(plan.day.showers[0].timestamp,+at(17,6));
  const missing = thermal.planThermalWeek(days,[weather[2],weather[4],weather[24+13]],[],[],0,hour);
  assert.equal(missing.day.curves.length,0,'Weather gaps must not be extended by interpolation');
  assert.equal(thermal.planThermalWeek(days,[],[],[],0,hour).center,null);
  const same = thermal.planThermalWeek(days,weather.map(p=>({...p,temperature:26})),[],[],0,hour);
  assert.deepEqual([same.minimum,same.maximum,same.center],[26,26,26]);

  const close = (a,b,message) => assert(Math.abs(a-b)<1e-6, message + ': ' + a + ' vs ' + b);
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
    assert.equal(texts.filter(o=>o.text==='0').length,2);
    assert.deepEqual(texts.filter(o=>/^\d+$/.test(o.text)).map(o=>Number(o.text)),[...Array.from({length:24},(_,i)=>i),0]);
    assert(!texts.some(o=>/%|\d\d:\d\d/.test(o.text)));
    assert(!ops.some(o=>o.type==='astroTemperature'||o.type==='symbol'));
    const fills = ops.filter(o=>o.type==='fillRect'&&colors.includes(o.state.fill.hex));
    assert(fills.length>=items.length);
    assert(fills.every(o=>o.state.fill.alpha===.88),'Weekly event cards use slight translucency');
    assert(m.header.every(d=>d.edgeAlignment==='center'),'Every date, including the weekend, is centered');
    const headers=texts.filter(o=>/^(DOM|SEG|TER|QUA|QUI|SEX|S[BÁA]{1,2}B?)\s\d{2}/.test(o.text));
    assert.equal(headers.length,7);
    assert.deepEqual(m.thermalLayout.weekdayHeadings.filter(o=>o.today).map(o=>o.text),['QUI 17']);
    assert(headers.every(o=>o.nativeWeekday));
    assert(headers.every(o=>typeof d.canvasFont(o.state.font)==='number'),'Apple system font on iOS');
    const legend=m.thermalLayout.legend, dailyBars=captures.get(m).charts;
    const bar=dailyBars.find(o=>o.rect.x===legend.x+legend.width*7/24);
    const surface=paintedSurface(ops,bar);
    assert(bar&&surface,'Lower chart begins at the exact hour and uses a rounded surface');
    assert.equal(surface.bands[0].fill.alpha,.88);
    assert.notEqual(surface.bands[0].fill.hex,bar.item.color.slice(1),'The original muted event fill differs from its accent');
    const micro = fills.find(o=>o.state.fill.hex===bar.item.color.slice(1)&&
      Math.abs(o.rect.x - (m.headerWindow.x+m.headerWindow.width*7/24))<.01);
    assert(micro,'Upper chart uses the same start and calendar color');
    assert(Math.abs(micro.rect.width/m.headerWindow.width - bar.rect.width/legend.width)<1e-6);
    assert.equal(dailyBars.length,3);
    close(dailyBars[0].rect.y,m.thermalLayout.split+.55+captures.get(m).chartClearance,
      'Sparse agendas also start in the first fixed chart row');
    assert(Math.abs(legend.x*width/m.width-9)<1e-6,'Original 9-pt margins of Ativos');
    const rain = ops.filter(isRain);
    const lowerRain = rain.filter(o=>o.path[0][2]>m.touchSplit.y);
    assert(lowerRain.length>0);
    const rainStroke=x=>lowerRain.find(o=>Math.abs(o.path[0][1]-(legend.x+legend.width*x/24))<1e-7);
    const light=rainStroke(3), heavy=rainStroke(4), probable=rainStroke(5);
    const extent=o=>o.path[1][2]-o.path[0][2];
    assert(light&&heavy&&probable);
    assert.equal(light.state.stroke.hex,heavy.state.stroke.hex,'Same probability keeps the same color');
    assert.equal(heavy.state.stroke.hex,'6ABFEF');
    assert.equal(probable.state.stroke.hex,'BCEFFF');
    assert(rain.every(o=>o.state.stroke.alpha===1),'Rain is painted at full opacity');
    assert(extent(heavy)>extent(light),'More millimeters extend the trace');
    assert(Math.abs(extent(heavy)-extent(probable))<1e-6,'Probability does not change the length');
    assert(rain.every(o=>o.path[0][1]===o.path[1][1]),'Rain always descends perpendicular to the time axis');
    assert(lowerRain.every(o=>o.path[0][2]===m.thermalLayout.split+1),'Lower rain starts at the divider');
    const heading=m.thermalLayout.weekdayHeadings[4].rect;
    const upperX=m.headerWindow.x+m.headerWindow.width*5/24;
    const upperRain=rain.find(o=>Math.abs(o.path[0][1]-upperX)<1e-7&&o.path[0][2]<m.thermalLayout.split);
    assert(upperRain&&Math.abs(upperRain.path[0][2]-(heading.y+heading.height+2))<1e-7,
      'Upper rain starts immediately below the date');
    assert.equal(upperRain.state.width,probable.state.width);
    assert.equal(upperRain.state.stroke.hex,probable.state.stroke.hex);
    assert(Math.abs(extent(upperRain)-extent(probable))<1e-7,'Both panels draw the same rain sample with the same glyph');
    const thermalStrokes=ops.filter(o=>o.type==='strokePath'&&[2.35,3.5].includes(o.state.width));
    assert(thermalStrokes.length>0&&thermalStrokes.every(o=>o.state.stroke.alpha===1));
    const thermalDots=ops.filter(o=>o.type==='fillEllipse'&&o.rect.width===4.2);
    assert(thermalDots.some(o=>o.state.fill.hex==='A9E4FF'&&o.state.fill.alpha===1));
    assert(thermalDots.some(o=>o.state.fill.hex.toUpperCase()==='FF543E'&&o.state.fill.alpha===1),
      'The actual extrema use opaque light blue and red-orange');

    assert(lowerRain.every(o=>o.path[0][1]>legend.x+legend.width*2/24 && o.path[0][1]<legend.x+legend.width*8/24));
    assert(!rain.some(o=>o.path[0][2]<m.touchSplit.y && o.path[0][1]<m.headerWindow.x - 2*m.headerWindow.width),'Probability by itself does not draw precipitation');
    const solar = ops.filter(o=>o.type==='fillRect'&&o.state.fill.hex==='BD813D'&&o.rect.y>m.touchSplit.y);
    assert(solar.length>0);
    const upperSolar=ops.filter(o=>o.type==='fillRect'&&o.state.fill.hex==='BD813D'&&o.rect.y<m.touchSplit.y);
    assert(upperSolar.length>0);
    for(const [columns,base] of [[upperSolar,m.touchSplit.y],[solar,legend.y+legend.height]]){
      assert.equal(new Set(columns.map(o=>o.rect.x)).size,columns.length,'One solid rectangle per solar column');
      assert(columns.every(o=>Math.abs(o.rect.y+o.rect.height-base)<1e-7),
        'Each solar column reaches the same panel base');
    }
    const peak=Math.max(...solar.map(o=>o.state.fill.alpha));
    assert(peak>0.55&&solar[0].state.fill.alpha<peak/10&&solar.at(-1).state.fill.alpha<peak/10,
      'The lateral transitions remain at sunrise and sunset');

    const firstSolar = (Math.min(...solar.map(o=>o.rect.x))-legend.x)/legend.width*24;
    const finalSolar = (Math.max(...solar.map(o=>o.rect.x+o.rect.width))-legend.x)/legend.width*24;
    assert(firstSolar>5&&firstSolar<5.9&&finalSolar>18.5&&finalSolar<19.5,
      'The clipped solar fill follows local sunrise and sunset, not fixed 06h/18h');
    const picture=paint(d,m.image,width,height);
    assert.equal(picture.width,width);
    assert.equal(picture.height,height);
    const sampleX=Math.floor((bar.rect.x+bar.rect.width*.8)*width/m.width);
    const sampleY=Math.floor((bar.rect.y+bar.rect.height/2)*height/m.height);
    assertSurfaceBlend(m.image,width,height,sampleX,sampleY,surface);
    if(out)fs.writeFileSync(path.join(out,'Calendar-Timeline-'+width+'x'+height+'.png'),picture.toBuffer('image/png'));
  }
  const nativeCanvas = {...host, DrawContext:class extends d.DrawContext {
    makeRaster = crop => {
      // Napi Image.src decodes asynchronously. Use the production raster
      // pixels synchronously so the preview actually paints the solar layer.
      const native = canvas.createCanvas(crop.width,crop.height);
      native.getContext('2d').putImageData(new canvas.ImageData(
        new Uint8ClampedArray(crop.pixels),crop.width,crop.height),0,0);
      return {native,size:{width:crop.width,height:crop.height}};
    };
  }};
  const sized = await run(nativeCanvas,options(at(17,18),items,{
    weeklyThermal:thermal,rolling:false,hourlyWeather:{hours:weather,daily:{}},
    displaySize:{width:364,height:170,family:'systemMedium'},
  }));
  assert(sized.image.ops.some(o=>o.type==='image'&&o.image.native!==png),'Native solar strips must rasterize');
  const rect = sized.hourLegend, firstChartRect = captures.get(sized).charts[0].rect;
  const firstSurface = paintedSurface(flatten(sized.image),captures.get(sized).charts[0]);
  assertSurfaceBlend(sized.image,364,170,Math.floor((rect.x+rect.width*16.5/24)*364/sized.width),
    Math.floor((firstChartRect.y+firstChartRect.height/2)*170/sized.height),firstSurface);

  const displaySize={width:364,height:170,family:'systemMedium'};
  const rolling = (date,events=items,size=displaySize) => run(nativeCanvas,options(date,events,{
    weeklyThermal:thermal,displaySize:size,hourlyWeather:{hours:weather,daily:{}},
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
  const findChart=m=>captures.get(m).charts.find(o=>o.item.title==='Conferir medição'&&
    o.rect.x>m.thermalLayout.dayBoundaries[0]);
  const firstChart=findChart(one), secondChart=findChart(two);
  assert(firstChart&&secondChart,'Tomorrow afternoon event is present in the rolling range');
  close(firstChart.rect.x,one.hourLegend.x+(+at(18,13)-one.windowStart)/(24*hour)*dayW,'Lower event starts at its actual time');
  close(firstChart.rect.x-secondChart.rect.x,dayW/(24*60),'Identical event moves left');
  const lowerRainOps=m=>lowerOps(m).filter(isRain);
  const rainAtOne=lowerRainOps(one),rainAtTwo=lowerRainOps(two);
  assert(rainAtOne.length>0&&rainAtTwo.length>0);
  close(rainAtOne[0].path[0][1]-rainAtTwo[0].path[0][1],dayW/(24*60),'The same rain sample moves left with the agenda');
  const firstWeatherPoint=m=>lowerOps(m).find(o=>o.type==='strokePath'&&o.state.width===3.5);
  close(firstWeatherPoint(one).path[0][1],one.hourLegend.x,'Temperature curve is clipped to now at the left edge');
  close(firstWeatherPoint(two).path[0][1],two.hourLegend.x,'Temperature curve remains clipped as now advances');

  const labels=lowerOps(one).filter(o=>o.type==='text');
  assert(labels.some(o=>o.text==='0'));
  assert(!labels.some(o=>o.text==='18:08'||o.text.includes('%')));
  const lateSaturday=await rolling(at(19,20),[entry(20,8,11,'Evento de domingo')]);
  close(lateSaturday.headerWindow.x+lateSaturday.headerWindow.width,lateSaturday.headerWindow.clipRight,'Lens clips at the end of the displayed week');
  assert(lowerOps(lateSaturday).some(o=>o.type==='text'&&o.text.startsWith('EVENTO DE')),
    'Sunday event still renders below when the next Sunday is beyond the header range');
  const long='SERVIÇO NOTURNO — VERIFICAR O QUADRO ELÉTRICO 👩🏽‍🔧 E O ALMOXARIFADO';
  const crossing={...entry(17,21,23,long),end:at(18,3)};
  const reminder=entry(17,20,23,'Conferir caixa de ferramentas',{kind:'reminder'});
  const birthday=entry(18,0,23,'Alice (30)',{isAllDay:true,isBirthday:true});
  const extras=Array.from({length:4},(_,i)=>entry(18,10+i,11+i,'Evento extra '+i));
  const styled=[...items,crossing,reminder,birthday,...extras,entry(18,16,17,'Lembrete extra',{kind:'reminder'})];
  const finish=await rolling(at(17,18,8),styled);
  const finishedOps=flatten(finish.image);
  const mid=finish.thermalLayout.dayBoundaries[0];
  const across=captures.get(finish).charts.filter(o=>o.item.title===long);
  const middle=finishedOps.find(o=>o.type==='strokePath'&&o.state.stroke.hex==='C8D7ED');
  assert.equal(across.length,2);
  assert(across[0].rect.x+across[0].rect.width <= mid-middle.state.width/2-4.99);
  assert(across[1].rect.x >= mid+middle.state.width/2+4.99);
  assert(finishedOps.some(o=>o.ink?.markerColor&&o.text.startsWith('CONFERIR CAIXA')));
  assert(!finishedOps.some(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart'),
    'Birthday cannot evict a chart when the rolling view has no room');
  const withBirthday=await rolling(at(17,18,8),[crossing,reminder,birthday,items[6]]);
  const birthdayOps=flatten(withBirthday.image);
  const birthdayFrame=birthdayOps.find(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart');
  assert(birthdayFrame&&birthdayOps.some(o=>o.type==='birthdayIcon'));
  assert.equal(birthdayFrame.fillOpacity,.88,'Birthday tint shares the slight event translucency');
  const birthdayGap = captures.get(withBirthday).chartClearance;
  close(birthdayFrame.rect.y+birthdayFrame.rect.height,withBirthday.thermalLayout.legend.y-birthdayGap,
    'Birthday is always in slot five, even with a gap in the agenda');
  assert(finishedOps.some(o=>o.text?.startsWith('SERVIÇO NOTURNO')&&o.text.endsWith('…')));
  assert(finishedOps.filter(o=>o.ink?.overflowRight).every(o=>
    Array.from(new Intl.Segmenter('pt-BR',{granularity:'grapheme'}).segment(o.text)).length<=30));
  const counted=captures.get(finish).badges;
  assert.deepEqual(counted.map(o=>o.title),['+2 E.','+1 L.','+1 A.']);
  assert.equal(new Set(captures.get(finish).charts.map(o=>o.item.identity)).size,5,
    'The next day uses five timed charts of its own, including the continuation');
  assert(counted.every(o=>o.badgeRect.y>finish.thermalLayout.split));
  assert(!finishedOps.some(o=>o.type==='text'&&o.rect?.y<finish.thermalLayout.split&&o.text.startsWith('+')));
  const allDay=Array.from({length:7},(_,i)=>entry(17,0,23,'Revisão geral '+i,{end:at(18),isAllDay:true}));
  const atEdge=await rolling(at(17,23,50),allDay);
  const fallback=captures.get(atEdge).badges.find(b=>b.category==='T');
  assert(fallback?.title==='+2'&&fallback.badgeRect.y>atEdge.thermalLayout.split,
    'Even a very narrow day fragment keeps its hidden count in the detailed timeline');
  close(atEdge.hourLegend.x+atEdge.hourLegend.width-fallback.badgeRect.x-fallback.badgeRect.width,
    captures.get(atEdge).chartClearance,'The narrow-day fallback still clears the right edge');
  const narrowSurfaces = captures.get(atEdge).charts;
  const lastNarrowSurface = narrowSurfaces.at(-1).rect;
  close(fallback.badgeRect.y+fallback.badgeRect.height/2,lastNarrowSurface.y+lastNarrowSurface.height/2,
    'The narrow-day fallback still uses the fifth row');

  const todayTitle='PAGAR FATURA DO CARTÃO DE HOJE';
  assert.equal(Array.from(todayTitle).length,30);
  const today=entry(16,9,23,todayTitle,{kind:'reminder',end:at(17)});
  const neighbor=entry(17,0,12,'REUNIÃO DE AMANHÃ');
  const clipped=await rolling(at(16,22,29),[today,neighbor]);
  const ink=lowerOps(clipped).find(o=>o.ink?.markerColor&&o.text===todayTitle);
  assert(ink&&ink.ink.collisionLimitX>clipped.thermalLayout.dayBoundaries[0],
    'A today reminder can extend beyond midnight into the available row');
  const printed=[];
  paint(d,clipped.image,364,170,printed);
  const todayPaint=printed.find(x=>x.value===todayTitle);
  assert(todayPaint&&todayPaint.x+todayPaint.width>clipped.thermalLayout.dayBoundaries[0],'All 30 characters render at 22:29');
  const tomorrowPaint=printed.find(x=>x.value==='REUNIÃO DE AMANHÃ');
  assert(tomorrowPaint&&tomorrowPaint.x>=todayPaint.x+todayPaint.width,'Next-day label yields to the actual ink already on this row');
  const timelineTicks=lowerOps(clipped).filter(o=>o.type==='text'&&/^\d+$/.test(o.text));
  assert.deepEqual(timelineTicks.map(o=>Number(o.text)),[23,...Array.from({length:23},(_,i)=>i)]);
  assert(timelineTicks.every((o,i)=>i===0||o.rect.x>=timelineTicks[i-1].rect.x+timelineTicks[i-1].rect.width-1e-6),
    'Hourly labels have non-overlapping boxes');
  const orderFixture=[
    entry(17,0,23,'Feriado local',{isAllDay:true,isHoliday:true}),
    entry(17,0,23,'Aniversário',{isAllDay:true,isBirthday:true}),
    entry(17,12,23,'Lembrete comum',{kind:'reminder'}),
    entry(17,14,23,'Fatura de energia',{kind:'reminder',financial:true}),
    entry(17,15,23,'Lembrete atrasado',{kind:'reminder',isOverdue:true}),
    entry(17,13,14,'Reunião'),
    entry(17,0,23,'Evento integral',{isAllDay:true}),
  ];
  const todayFive=Array.from({length:5},(_,i)=>entry(17,18,23,'Hoje '+i));
  const tomorrowSix=Array.from({length:6},(_,i)=>entry(18,7+i,8+i,'Amanhã '+i));
  const dividerGap = across[1].rect.x - mid - middle.state.width/2;
  close(dividerGap,captures.get(finish).chartClearance,'The edge clearance comes from the visible midnight gap');
  const withNarrowCount = await rolling(at(17,23,50),[...allDay,...tomorrowSix]);
  const [regularCount,compactCount] = captures.get(withNarrowCount).badges;
  assert.deepEqual([regularCount.title,compactCount.title],['+1 E.','+2']);
  close(compactCount.badgeRect.y,regularCount.badgeRect.y,'Both counts stay on the fifth row');
  assert(compactCount.badgeRect.x+compactCount.badgeRect.width<regularCount.badgeRect.x,
    'The narrow-day fallback fits alongside the next day count');
  const todayExtra = entry(17,19,23,'Hoje extra');
  for (const [width,height] of sizes) {
    const dailyLimits = await rolling(at(17,18,8),[...todayFive,todayExtra,...tomorrowSix],
      {width,height,family:'systemMedium'});
    const {charts,badges,chartClearance} = captures.get(dailyLimits);
    const {split,dayBoundaries:[midnightX],legend} = dailyLimits.thermalLayout;
    assert.deepEqual(badges.map(b=>b.title),['+1 E.','+1 E.'],'Each day counts only its sixth chart');
    const todayRows = charts.filter(c=>c.item.title.startsWith('Hoje')).map(c=>c.rect);
    const tomorrowRows = charts.filter(c=>c.item.title.startsWith('Amanhã')).map(c=>c.rect);
    assert.equal(todayRows.length,5);
    assert.equal(tomorrowRows.length,5);
    close(todayRows[0].y-split-.55,chartClearance,'The first row clears the top divider');
    close(legend.y-todayRows[4].y-todayRows[4].height,chartClearance,'The fifth row clears the hourly scale');
    for (const [i,row] of todayRows.entries()) {
      close(row.y,tomorrowRows[i].y,'Two dates align on the same five rows');
      close(row.height,todayRows[0].height,'Charts share the available height equally');
      assert(row.height>30,'Charts are taller than the previous fixed height');
      if (i) close(row.y-todayRows[i-1].y-todayRows[i-1].height,chartClearance/2,
        'The gap between rows is half the outer clearance');
    }
    const operations = flatten(dailyLimits.image);
    const header = dailyLimits.thermalLayout.weekdayHeadings.find(o=>o.today).rect;
    const miniatureTop = header.y + header.height + 2;
    const scale = (split-.55-miniatureTop)/(legend.y-split-.55);
    const miniatureRows = operations.filter(o=>o.type==='fillRect'&&o.state.fill.hex===colors[0]&&
      o.rect.y<split&&Math.abs(o.rect.x-(header.x+header.width*18/24))<1e-6).map(o=>o.rect);
    assert.equal(miniatureRows.length,5,'All five slots are mirrored in the weekly date');
    for (const [i,row] of miniatureRows.entries()) {
      close(row.y,miniatureTop+(todayRows[i].y-split-.55)*scale,'Miniature mirrors the timeline slot');
      close(row.height,todayRows[i].height*scale,'Miniature preserves the relative chart height');
      close(row.width,header.width*5/24,'Miniature keeps the event duration');
    }
    assert(!operations.some(o=>o.type==='text'&&o.rect?.y<split&&o.text.startsWith('+')));
    const [todayBadge,tomorrowBadge] = badges.map(b=>b.badgeRect);
    for (const badge of [todayBadge,tomorrowBadge])
      close(badge.y+badge.height/2,todayRows[4].y+todayRows[4].height/2,'Overflow sits on the fifth row');
    const divider = lowerOps(dailyLimits).find(o=>o.type==='strokePath'&&o.state.stroke.hex==='C8D7ED');
    close(midnightX-divider.state.width/2-todayBadge.x-todayBadge.width,chartClearance,
      'Overflow stays at the end of the visible first day');
    close(legend.x+legend.width-tomorrowBadge.x-tomorrowBadge.width,chartClearance,
      'Overflow stays clear of the right edge of the timeline');
    if (out) fs.writeFileSync(path.join(out,`Calendar-Timeline-cinco-charts-${width}x${height}.png`),
      paint(d,dailyLimits.image,width,height).toBuffer('image/png'));
  }
  const allDayEvent=entry(17,0,23,'Conferência de dia inteiro',{isAllDay:true,end:at(18)});
  const birthdayEvent=entry(17,0,23,'Aniversário de teste',{isAllDay:true,isBirthday:true,end:at(18)});
  const three=[entry(17,8,9,'Um'),entry(17,9,10,'Dois'),entry(17,10,11,'Três')];
  const viewport={start:+at(17,7),end:+at(18,7)};
  const dailyPlan=extra=>thermal.planThermalWeek(days,weather,[],[...three,allDayEvent,birthdayEvent,...extra],4,2*hour,viewport);
  const withRoom=dailyPlan([]);
  assert.strictEqual(withRoom.week[4],withRoom.visible[0],'Both scales render the same day layout');
  assert.equal(withRoom.week[4].charts.find(c=>c.isBirthday).slot,4);
  assert.equal(withRoom.week[4].charts.find(c=>c.title===allDayEvent.title).slot,3);
  const fullDay=dailyPlan([entry(17,11,12,'Quatro')]);
  assert.equal(fullDay.week[4].charts.find(c=>c.title===allDayEvent.title).slot,4);
  assert(fullDay.visible[0].hiddenItems.some(c=>c.isBirthday),'Birthday overflows if the fifth slot is occupied');
  const shownBoth=await rolling(at(17,7),[...three,allDayEvent,birthdayEvent]);
  const shownWithOverflow=await rolling(at(17,7),[...three,allDayEvent,birthdayEvent,entry(17,11,12,'Quatro')]);
  assert(lowerOps(shownBoth).some(o=>o.type==='rainbowFrame'&&o.role==='birthday-chart'));
  assert(captures.get(shownWithOverflow).badges.some(o=>o.title==='+1 A.'));
  const rainyAgenda = await rolling(at(17),[entry(17,0,9,'Vistoria com chuva')]);
  const rainyOps = flatten(rainyAgenda.image);
  const rainyChart = captures.get(rainyAgenda).charts[0];
  const rainSurface = rainyOps.indexOf(paintedSurface(rainyOps,rainyChart));
  const {x:rx,y:ry,width:rw} = rainyChart.rect;
  assert(rainSurface>=0&&rainyOps.findIndex(o=>isRain(o)&&o.path[0][1]>rx&&o.path[0][1]<rx+rw&&
    o.path[0][2]<ry&&o.path[1][2]>ry)>rainSurface,'Rain stays visible over the taller event surface');
  if (out) fs.writeFileSync(path.join(out,'Calendar-Timeline-chuva-364x170.png'),
    paint(d,rainyAgenda.image,364,170).toBuffer('image/png'));
  const noTemp=thermal.planThermalWeek(days,[],[{timestamp:+at(17,7),amount:2,
    fraction:.2,color:'#48BFEE'}],[],4,2*hour);
  assert.equal(noTemp.day.showers.length,1,'A rain sample does not depend on a temperature reading');
  const hierarchy=thermal.planThermalWeek(days,weather,[],orderFixture,4,2*hour).visible[0];
  assert.deepEqual(hierarchy.charts.map(o=>o.title),['Reunião','Lembrete atrasado','Fatura de energia','Lembrete comum','Feriado local']);
  assert.deepEqual(hierarchy.hiddenItems.map(o=>o.title),['Evento integral','Aniversário']);
  if(out){
    fs.writeFileSync(path.join(out,'Calendar-Timeline-dia-inteiro-e-aniversario-364x170.png'),
      paint(d,shownBoth.image,364,170).toBuffer('image/png'));
    for(const [width,height] of sizes){
      const model=await run(nativeCanvas,options(at(16,22,29),[today,neighbor,{...birthday,start:at(17),end:at(18)}],{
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
  assert(flatten(thu.image).some(o=>o.type==='fillRect'&&o.rect.y<thu.thermalLayout.split&&o.state.fill.hex==='4AC4B0'));
  assert(flatten(fri.image).some(o=>o.type==='text'&&o.text.startsWith('COMPRO')));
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
  assert(lowerOps(saturday).some(o=>o.type==='text'&&o.text.startsWith('EVENTO DE')));
  const sunday=await rolling(at(20,0));
  assert(sunday.headerWindow.x<lateSaturday.headerWindow.x,'Reset lens at the first day of the new civil week');

  // Midnight to midnight is a civil day, including the short Sunday of a DST shift.
  process.env.TZ='America/New_York';
  const dst=new Date(2026,2,8,12);
  const spring=await run(host,options(dst,[],{weeklyThermal:thermal,rolling:false}));
  assert.equal(spring.windowEnd-spring.windowStart,23*hour);
  assert.equal(flatten(spring.image).filter(o=>o.type==='text'&&o.text==='0').length,2);
  const beforeDST = new Date(2026,2,7,23,45);
  const acrossDST = await run(host,options(beforeDST,[],{weeklyThermal:thermal}));
  assert.equal(acrossDST.windowEnd-acrossDST.windowStart,24*hour);
  assert.equal(acrossDST.thermalLayout.dayBoundaries.length,2,'A 24-hour window may cross two midnights near a 23-hour civil day');
  assert(acrossDST.thermalLayout.dayBoundaries[1]>acrossDST.thermalLayout.dayBoundaries[0]);

  console.log('PASS: Ativos PNG, lightly translucent charts, matching hour and duration, shared weekly scale, localized rain and daylight, 5 full-height rows per day mirrored in the week, trailing overflow, local schedule, motion, midnight gap, native bold weekday headings, hourly ticks, 30-character titles, historical hierarchy and +N categories, distinct mm/chance, solid solar columns and lateral fade, week end and DST; 329×155, 364×170 and 402×186 pt.');
}
main().catch(error => {console.error(error);process.exitCode=1;});
