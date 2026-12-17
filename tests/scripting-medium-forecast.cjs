const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const canvas = require('@napi-rs/canvas');
const {fixture,compile,raw,flatten} = require('./scripting-rolling.cjs');

process.env.TZ = 'America/Sao_Paulo';
const render = compile(raw);
const centerX = op => op.rect.x + op.rect.width / 2;
const isReading = op => op.type === 'forecastTemperature';
const rainInForecast = op => op.type === 'fillEllipse' && op.rect.width === 2.45 &&
  ['484E57','618593','609CA8','63B4C1','69CBD6','76DFE9'].includes(op.state.fill.hex);
const lens = model => flatten(model.image).find(op => op.type === 'titleGlass');
const number = (ops,hour) => ops.find(op=>op.type==='hourRulerNumber'&&op.text===String(hour));
const readAt = (ops, position, tolerance = 1e-6) =>
  ops.filter(isReading).find(op => Math.abs(centerX(op)-position)<tolerance);

function rulerGlyphRows(d, op, useUIKitBounds) {
  const img = canvas.createCanvas(80, 44), ctx = img.getContext('2d');
  ctx.translate(-op.rect.x, -op.rect.y + 2);
  const bridge = new Proxy(ctx, {
    set(target, key, value) {
      target[key] = key === 'font' && typeof value !== 'string' ? value.size+'px monospace' : value;
      return true;
    },
    get(target, key) {
      if (useUIKitBounds && key === 'measureText') return text => ({
        width:target.measureText(text).width,actualBoundingBoxAscent:0,actualBoundingBoxDescent:1,
      });
      if (useUIKitBounds && key === 'fillText') return (text,x,y)=>target.fillText(text,x,y+9);
      return typeof target[key] === 'function' ? target[key].bind(target) : target[key];
    },
  });
  d.replay(bridge,[op],img.width,img.height,img.width,img.height,()=>null);
  const {data} = ctx.getImageData(0,0,img.width,img.height);
  return Array.from({length:img.height},(_,y)=>y).filter(y=>{
    for(let x=0;x<img.width;x++)if(data[(y*img.width+x)*4+3]>100)return true;
    return false;
  });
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
      if(part.type==='canvas')
        d.replay(bridge,part.ops.filter(o=>o.type!=='weekdayDividers'),width,height,width,height,()=>null);
      else ctx.drawImage(paint(part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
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
  const out = process.env.CALENDAR_FORECAST_PREVIEW;
  if (out) fs.mkdirSync(out,{recursive:true});
  for (const [width,height] of [[329,155],[364,170],[402,186]]) {
    const size = {width,height,family:'systemMedium'};
    const run = (date, readings=hours, entries=items) => render(host,options(date,entries,{
      displaySize:size,astronomy:{latitude:-17.88,longitude:-51.72},hourlyWeather:{hours:readings,daily},
    }));

    const model = await run(at(17,22,29));
    const crowdedItems = [
      ...Array.from({length:9},(_,i)=>event('dense-reminder-'+i,'Lembrete de hoje '+(i+1),at(17,7),at(18),
        '#89C971',{kind:'reminder'})),
      event('dense-earlier','Evento de dia inteiro',at(17),at(18),'#FB7777',{isAllDay:true}),
      event('birthday-today','Bruno (31)',at(17),at(18),'#CF9BE2',{isBirthday:true,isAllDay:true}),
      event('dense-next-a','Jornada de amanhã',at(18),at(18,12),'#D46C64'),
      event('dense-next-b','Vistoria de amanhã',at(18),at(18,10),'#D46C64'),
      event('shown-birthday','Alice (30)',at(18),at(19),'#CF9BE2',{isBirthday:true,isAllDay:true}),
    ];
    const crowded = await run(at(17,8,16),hours,crowdedItems);
    const crowdedOps = flatten(crowded.image);
    const birthdays = crowdedOps.filter(op=>op.role==='birthday-chart').sort((a,b)=>a.rect.x-b.rect.x);
    assert.equal(birthdays.length,2,'Each date keeps its own birthday chart, including the date with overflow');
    const crowdedHours = crowded.image.ops.filter(op=>op.type==='hourRulerNumber');
    assert.deepEqual(crowdedHours.map(op=>Number(op.text)),
      [10,12,14,16,18,20,22,0,2,4,6,8],'The full agenda shows only the even hour labels');
    assert(crowdedHours.every(({rect},i)=>i===0||rect.x>=crowdedHours[i-1].rect.x+crowdedHours[i-1].rect.width),
      'Adjacent hours never overlap');
    for(const [h,m] of [[0,1],[8,59],[12,0],[23,0]]){
      const scene = await run(at(17,h,m),hours,crowdedItems);
      const labels = scene.image.ops.filter(op=>op.type==='hourRulerNumber');
      assert.deepEqual(labels.map(op=>Number(op.text)),
        Array.from({length:24},(_,i)=>(h+(m>0?1:0)+i)%24).filter(hour=>hour%2===0),
        'Even hours at the rounded ends stay visible while rolling');
      assert(labels.every(({rect},i)=>i===0||rect.x>=labels[i-1].rect.x+labels[i-1].rect.width-1e-7),
        'Tight labels at the rolling edges keep their order and do not overlap');
    }
    assert(lens(crowded).lightRim,'The moving weekly frame uses the approved light rim');
    const hourTicks = crowded.image.ops.filter(op=>op.type==='fillRect'&&
      (op.state.fill.hex==='AFBBCD'||op.state.fill.hex==='F7F9FD'));
    const midnightTick = hourTicks.find(op=>op.state.fill.hex==='F7F9FD');
    assert.equal(centerX(midnightTick),centerX(number(crowdedHours,0)));
    const tickAt = hour => hourTicks.find(op=>Math.abs(centerX(op)-centerX(number(crowdedHours,hour)))<1e-7);
    const oddHourX=(centerX(tickAt(12))+centerX(tickAt(14)))/2;
    const oddHourTick=hourTicks.find(op=>Math.abs(centerX(op)-oddHourX)<1e-7);
    assert(oddHourTick,'Odd hours keep their ruler marks');
    assert(midnightTick.rect.height>tickAt(12).rect.height && tickAt(12).rect.height>oddHourTick.rect.height,
      'Midnight and three-hour marks are taller than regular marks');
    const badgesLayer = crowded.image.ops.find(op=>op.image?.ops?.some(o=>o.text==='+5 L.'));
    const badgeSurfaces = badgesLayer.image.ops.filter(op=>op.type==='fillRect'&&['FF8989','20B7A5'].includes(op.state.fill.hex));
    assert.equal(badgeSurfaces.length,2);
    assert(!crowdedOps.some(op=>op.role==='birthday-overflow'),'The birthday has its own card instead of a +N label');
    const chartSurfaces = crowdedOps.filter(op=>op.type==='translucentChart'||op.role==='birthday-chart'||
      op.role==='birthday-overflow'||(op.type==='fillRect'&&['FF8989','20B7A5'].includes(op.state.fill.hex)));
    const reminders = crowdedOps.filter(op=>op.ink?.markerColor).sort((a,b)=>a.rect.y-b.rect.y);
    assert.equal(reminders.length,4,'The birthday reserves one of the five chart slots');
    const fifthRowCenter = reminders[0].point.y + 4 * (reminders[1].point.y - reminders[0].point.y);
    assert(birthdays.every(({rect})=>Math.abs(rect.y + rect.height/2 - fifthRowCenter)<1e-7));
    assert(badgeSurfaces.every(({rect})=>rect.x>birthdays[0].rect.x+birthdays[0].rect.width),
      'The birthday surface and its +N badges stay side by side');
    const [firstBadge,secondBadge]=badgeSurfaces.map(op=>op.rect).sort((a,b)=>a.x-b.x);
    const badgeGap=secondBadge.x-firstBadge.x-firstBadge.width;
    assert(badgeGap>=5 && Math.abs(firstBadge.x-birthdays[0].rect.x-birthdays[0].rect.width-badgeGap)<1e-7,
      'The birthday and counters have the same clearance as adjacent counters');
    assert([firstBadge,secondBadge].every(rect=>Math.abs(rect.y-birthdays[0].rect.y)<1e-7 &&
      Math.abs(rect.height-birthdays[0].rect.height)<1e-7),
      'The counters and birthday share their vertical center');
    const regularEvents = chartSurfaces.filter(op=>op.type==='translucentChart');
    assert(regularEvents.length>0 && regularEvents.every(op=>op.satin),'Regular events keep a colored satin fill');
    const crowdedBitmap = paint(crowded.image);
    const firstEvent = regularEvents[0].rect;
    const testX = Math.round(crowded.image.size.width-45);
    const cardY = badgesLayer.rect.y + firstEvent.y;
    const cardCanvas = crowdedBitmap.getContext('2d');
    const highlight = cardCanvas.getImageData(testX,Math.ceil(cardY)+4,1,1).data;
    const base = cardCanvas.getImageData(testX,Math.floor(cardY+firstEvent.height)-5,1,1).data;
    assert(base[0]>base[1]+20 && highlight[0]>base[0] && highlight[0]>highlight[1]+20,
      'The shaded red event stays red with a lighter top');
    const overnightEvents = Array.from({length:5},(_,i)=>event('overnight-'+i,'Noturno '+i,at(17,22),at(18,6),'#D46C64'));
    const overnight = await run(at(17,22,29),hours,[...overnightEvents,crowdedItems.at(-1)]);
    const overnightOps = flatten(overnight.image);
    const nextBirthday = overnightOps.find(op=>op.role==='birthday-chart');
    assert(nextBirthday && Math.abs(nextBirthday.rect.y-birthdays[1].rect.y)<1e-7);
    assert(overnightOps.filter(op=>op.type==='translucentChart').every(op=>op.rect.y+op.rect.height<=nextBirthday.rect.y),
      'A real overnight chart cannot occupy the following birthday slot');
    const ticksTop = Math.min(...hourTicks.map(op=>op.rect.y));
    const chartsBottom = badgesLayer.rect.y + Math.max(...chartSurfaces.map(op=>op.rect.y+op.rect.height));
    assert(chartsBottom+3<=ticksTop,`Charts and overflow end before the hour ruler (${chartsBottom} vs ${ticksTop})`);
    const minute = await run(at(17,22,30));
    const advanced = await run(at(17,23,29));
    const nextDate = await run(at(18));
    const ops = flatten(model.image), minuteOps = flatten(minute.image), laterOps = flatten(advanced.image);
    const plotLeft = model.hourLegend.x;
    const readingsX = op => centerX(op) - plotLeft;
    const ruler = model.image.ops.filter(op=>op.type==='hourRulerNumber');
    assert.equal(ruler.length,ops.filter(op=>op.type==='hourRulerNumber').length,'All hour numbers are painted on the root canvas');
    assert(ruler.every(({rect})=>Math.abs((model.height-rect.y-rect.height)*height/model.height-8)<1e-9),
      'All hour numbers share the same 8 pt lower margin');
    for(const op of ruler){
      const glyph = rulerGlyphRows(d,op,false);
      assert(glyph.length>=12 && glyph[0]>=1 && glyph.at(-1)<=Math.ceil(op.rect.height)+2,
        'The whole numeral is visible within the ruler box');
      assert.deepEqual(rulerGlyphRows(d,op,true),glyph,'A shifted native text baseline cannot crop the vector ruler');
    }
    assert.equal(model.image.ops[1].image.native,background,'Uses the original Ativos image');
    assert.equal(model.header.length,7);
    const weekdayDividers = ops.filter(op=>op.type==='fillRect'&&op.state.fill.hex==='C2C8D1');
    assert.equal(weekdayDividers.length,6);
    assert(weekdayDividers.every(({rect})=>Math.abs(rect.y*height/model.image.size.height-8)<1e-9),
      'Weekday dividers begin at the 8 pt Ativos margin');
    const rainMarks = ops.filter(op=>op.type==='fillEllipse'&&op.rect.height===4.3);
    const separator = ops.find(op=>op.type==='fillRect'&&op.state.fill.hex==='A7B5C3');
    assert(rainMarks.length>0 && separator);
    const rainMarksBottom = Math.max(...rainMarks.map(({rect})=>rect.y+rect.height));
    const separatorGap = (separator.rect.y-rainMarksBottom)*height/model.image.size.height;
    assert(Math.abs(separatorGap-8)<1e-9,'The divider has the same 8 pt clearance as the outer margins');
    assert.equal(model.windowStart,+at(17,22,29));
    assert.equal(model.windowEnd-model.windowStart,24*3600000);
    assert.equal(nextDate.windowStart,+at(18));
    assert(lens(minute).rect.x>lens(model).rect.x && lens(advanced).rect.x>lens(minute).rect.x);
    assert(number(ops,0) && number(laterOps,0),'The midnight label remains on the ruler');
    assert(!ops.some(op=>op.type==='astroTemperature'||op.type==='header'),'Medium canvas has the compact forecast instead of repeating icons');
    assert(ops.some(op=>op.type==='text'&&op.text==='QUI 17'&&op.state.font.name==='AvenirNext-DemiBold'));
    assert(ops.some(op=>op.type==='text'&&op.text==='SEX 18'&&op.state.font.name!=='AvenirNext-DemiBold'));
    const weekdayInk=text=>ops.find(op=>op.type==='text'&&op.text===text).state.text;
    assert(weekdayInk('QUA 16').alpha<weekdayInk('SEX 18').alpha);
    assert.equal(weekdayInk('QUI 17').alpha,1);
    assert.equal(weekdayInk('SEX 18').alpha,1);
    assert(flatten(nextDate.image).some(op=>op.type==='text'&&op.text==='SEX 18'&&op.state.font.name==='AvenirNext-DemiBold'));

    for (const [h,t] of [[0,20],[8,24],[14,29],[22,22]]) {
      const axis=h===22?2*readingsX(number(ops,20))-readingsX(number(ops,18)):readingsX(number(ops,h));
      assert.equal(readAt(ops,axis)?.text,t+'°','The displayed reading is directly above '+h+'h');
    }
    const hourNow=number(ops,14), hourLater=number(laterOps,14), hourMinute=number(minuteOps,14);
    const shift=centerX(hourNow)-centerX(hourLater);
    assert(shift>0 && Math.abs((centerX(hourNow)-centerX(hourMinute))*60-shift)<1e-6);
    assert.equal(readAt(laterOps,readingsX(hourLater))?.text,'29°');
    assert.equal(readAt(minuteOps,readingsX(hourMinute))?.text,'29°');

    const sessionTitle=ops.find(op=>op.text==='Jornada de projeto'&&op.ink?.overflowRight);
    const reminder=ops.find(op=>op.text==='Conferir a cobertura'&&op.ink?.markerColor);
    assert(sessionTitle && reminder,'Both kinds of chart keep readable, sentence-case titles');
    const reading=readAt(ops,readingsX(hourNow));
    const tempGlyph = rulerGlyphRows(d,reading,false);
    assert(tempGlyph.length>=12);
    assert.deepEqual(rulerGlyphRows(d,reading,true),tempGlyph);
    const rainTop = Math.min(...ops.filter(rainInForecast).map(op=>op.rect.y));
    const tempTop = reading.rect.y + badgesLayer.rect.y;
    const halfMargin = 4 * model.height / height;
    const equal = (actual, expected, description) => assert(Math.abs(actual-expected)<1e-7,description);
    equal(tempTop-separator.rect.y-separator.rect.height,halfMargin,'4 pt between the horizontal divider and temperature');
    equal(rainTop-reading.rect.y-reading.rect.height,halfMargin,'4 pt between temperature and the start of rain');
    assert(hourTicks.every(op=>Math.abs(ruler[0].rect.y-(op.rect.y+op.rect.height)-halfMargin)<1e-7),
      'All marks share the same lower edge, 4 pt above the numbers');
    const midnightLayer = model.image.ops.find(op=>op.image?.dayBoundaryOverlay);
    const midnightMark = flatten(midnightLayer.image).find(op=>op.type==='fillRect');
    equal(midnightMark.rect.y,rainTop,'The midnight line starts below the same 4 pt gap');
    equal(ticksTop-(badgesLayer.rect.y+midnightMark.rect.y+midnightMark.rect.height),halfMargin,
      'The midnight line stops 4 pt before the ruler');

    const rainVolumes = new Map([[+at(18,16),.7],[+at(18,17),4],[+at(18,18),10],[+at(18,19),4]]);
    const chances = new Map([[+at(18,16),25],[+at(18,17),45],[+at(18,18),85],[+at(18,19),65]]);
    const stormHours = hours.map(hour=>({...hour,rainMM:rainVolumes.get(hour.timestamp)??0,
      rainChance:chances.get(hour.timestamp)??0,headerRainChance:chances.get(hour.timestamp)??0,
      ...(hour.timestamp===+at(18,19)?{rainIntervals:[{
        timestamp:+at(18,18),coveredMinutes:15,rainMM:2,rainRate:8,hasRain:true,
      }]}:{})}));
    const rainModel = await run(at(17,22,29),stormHours);
    const stormOps = flatten(rainModel.image);
    const rainOps = stormOps.filter(rainInForecast);
    const meetingTitle = stormOps.find(op=>op.text==='Reunião de amanhã'&&op.ink?.overflowRight);
    const meetingSurface = stormOps.find(op=>op.type==='translucentChart'&&
      op.rect.x<meetingTitle.rect.x&&op.rect.x+op.rect.width>meetingTitle.rect.x&&
      op.rect.y<meetingTitle.rect.y&&op.rect.y+op.rect.height>meetingTitle.rect.y);
    const stroke = rainOps.find(op=>op.state.fill.hex==='76DFE9');
    const sampleX = Math.floor(rainModel.hourLegend.x + centerX(stroke));
    const sampleY = Math.floor(badgesLayer.rect.y + meetingSurface.rect.y + meetingSurface.rect.height - 5);
    const rgb = paint(rainModel.image).getContext('2d').getImageData(sampleX,sampleY,1,1).data;
    assert.deepEqual(Array.from(rgb.slice(0,3)),[0x76,0xDF,0xE9],'A rain stroke keeps its palette color across a chart');
    assert(stormOps.indexOf(meetingSurface)<stormOps.indexOf(stroke)&&stormOps.indexOf(stroke)<stormOps.indexOf(meetingTitle),
      'The chart title is painted over the visible rain stroke');
    const rainPositions = new Set(rainOps.map(op=>centerX(op).toFixed(6)));
    assert.equal(rainPositions.size,24,'Four consecutive wet hours draw 24 ten-minute intervals');
    const step = (readingsX(number(ops,16))-readingsX(hourNow))/2;
    const availableRain = ticksTop-badgesLayer.rect.y-rainTop;
    const rates = [
      ...Array(6).fill(.7), ...Array(6).fill(4), ...Array(6).fill(10), 8, 6, 4, 4, 4, 4,
    ];
    const palette = ['609CA8','63B4C1','76DFE9','69CBD6'];
    let radarHourVolume = 0;
    for (const [i,rate] of rates.entries()) {
      const pointX = readingsX(hourNow)+(1+(i+.5)/6)*step;
      const drops = rainOps.filter(op=>Math.abs(centerX(op)-pointX)<1e-7);
      assert(drops.length>0,'Each stroke is centered in its ten-minute bin');
      assert(drops.every(op=>op.state.fill.hex===palette[Math.floor(i/6)]),
        'Color changes at the forecast probability boundary');
      const height = Math.max(...drops.map(op=>op.rect.y+op.rect.height))-rainTop;
      equal(height,availableRain*rate/10,'Accumulated precipitation maps to the bin rain height');
      if (i>=18) radarHourVolume += height*10/availableRain/6;
    }
    const stormMinute = flatten((await run(at(17,22,30),stormHours)).image).filter(rainInForecast);
    equal(Math.min(...rainOps.map(centerX))-Math.min(...stormMinute.map(centerX)),step/60,
      'Ten-minute rain strokes move with the hourly ruler');
    equal(radarHourVolume,5,'Repartitioning radar and forecast preserves the hour total');

    const periodStarts = [0,6,12,18];
    for (const periodChances of [[25,45,65,85],[0,15,null,65]]) {
      const slots = new Map(periodStarts.map((hour,i)=>[+at(18,hour+1),periodChances[i]]));
      const periodHours = hours.map(hour=>({...hour,rainMM:slots.has(hour.timestamp)?2:0,
        headerRainChance:slots.has(hour.timestamp)?slots.get(hour.timestamp):0}));
      const paletteModel = await run(at(17,22,29),periodHours,[]);
      const paletteOps = flatten(paletteModel.image);
      if (out && width===364 && periodChances[0]===25) {
        fs.writeFileSync(path.join(out,'Calendar-Timeline-paleta-da-chuva-4x2-3x.png'),
          paint(paletteModel.image).toBuffer('image/png'));
      }
      const friday = paletteOps.find(op=>op.type==='text'&&op.text==='SEX 18').rect;
      const periodColors = paletteOps.filter(op=>op.type==='fillRect'&&op.rect.height===4.3&&
        op.rect.x>friday.x&&op.rect.x+op.rect.width<friday.x+friday.width)
        .sort((a,b)=>a.rect.x-b.rect.x).map(op=>op.state.fill.hex);
      const intervalColors = [...new Set(paletteOps.filter(rainInForecast).map(op=>op.state.fill.hex))];
      assert.equal(periodColors.length,4,'Four weekly periods');
      assert.deepEqual(periodColors,intervalColors,'Equal probabilities have the same color above and below');
      if (periodChances[0]===0) assert.equal(periodColors[0],'484E57','A known zero chance is neutral');
    }
    const eventBars=ops.filter(op=>op.type==='translucentChart'&&op.rect.y<reminder.rect.y);
    const dividerAxis=centerX(midnightMark);
    const beforeMidnight=eventBars.find(op=>op.rect.x+op.rect.width<dividerAxis);
    const afterMidnight=eventBars.find(op=>op.rect.x>dividerAxis&&op.rect.x<dividerAxis+20);
    assert(beforeMidnight&&afterMidnight,'The crossing event keeps a break on both sides of midnight');
    equal(afterMidnight.rect.x - dividerAxis - midnightMark.rect.width / 2,halfMargin,
      'The following event starts 4 pt from the divider edge');
    equal(dividerAxis - midnightMark.rect.width / 2 - (beforeMidnight.rect.x+beforeMidnight.rect.width),halfMargin,
      'The previous event ends 4 pt from the divider edge');

    const modified=hours.map(hour=>hour.timestamp===+at(18,14)?{...hour,temperature:0}:hour)
      .filter(hour=>hour.timestamp!==+at(18,8));
    const missing=flatten((await run(at(17,22,29),modified)).image);
    assert.equal(readAt(missing,readingsX(number(missing,14)))?.text,'0°');
    assert.equal(readAt(missing,readingsX(number(missing,8))),undefined,
      'An hour without a forecast does not take the value from another hour');
    const dry=flatten((await run(at(17,22,29),hours.map(hour=>({...hour,rainChance:99,headerRainChance:99,rainMM:0})))).image);
    assert(!dry.some(rainInForecast),'A probability alone does not draw a rain stroke');

    const bitmap = paint(model.image);
    const margin = weekdayDividers[0].rect.y;
    const {data} = bitmap.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height);
    for (const [left,right] of [[72,113],[410,466],[940,980]]) {
      let lastGlyphRow = -1;
      for (let y = Math.floor(bitmap.height - margin - 40); y < bitmap.height; y++) {
        for (let x = left; x < right; x++) {
          const i = (y * bitmap.width + x) * 4;
          if (data[i]>100 && data[i+1]>100 && data[i+2]>100 && data[i+3]>127) lastGlyphRow = y;
        }
      }
      const gap = bitmap.height - lastGlyphRow - 1;
      assert(lastGlyphRow>=0 && gap>=Math.floor(margin) && gap<=Math.ceil(margin)+1,
        `Visible hour glyphs meet the same lower safety margin as the top dividers (${width} pt, x=${left}, margin=${margin}, last row=${lastGlyphRow}, height=${bitmap.height})`);
    }
    if (out) {
      const preview=canvas.createCanvas(width,height);
      preview.getContext('2d').drawImage(bitmap,0,0,width,height);
      fs.writeFileSync(path.join(out,'Calendar-Timeline-'+width+'x'+height+'.png'),preview.toBuffer('image/png'));
      if (width===364) {
        fs.writeFileSync(path.join(out,'Calendar-Timeline-4x2-3x.png'),bitmap.toBuffer('image/png'));
        fs.writeFileSync(path.join(out,'Calendar-Timeline-agenda-cheia-4x2-3x.png'),crowdedBitmap.toBuffer('image/png'));
        fs.writeFileSync(path.join(out,'Calendar-Timeline-chuva-intensa-4x2-3x.png'),paint(rainModel.image).toBuffer('image/png'));
        fs.writeFileSync(path.join(out,'Calendar-Timeline-hora-seguinte-4x2-3x.png'),paint(advanced.image).toBuffer('image/png'));
      }
    }
    console.log('PASS '+width+'×'+height+' pt: shared forecast and ruler axis, minute/hour motion, midnight gap, original background, rain and missing/zero weather.');
  }

  const large=await render(host,options(at(17,22,29),items,{
    displaySize:{width:715,height:342,family:'systemExtraLarge'},hourlyWeather:{hours,daily},
  }));
  assert(flatten(large.image).some(op=>op.type==='header'));
  assert(!flatten(large.image).some(isReading),'The extra-large widget keeps its forecast layout');

  process.env.TZ = 'America/New_York';
  const spring = new Date(2026,2,8,0,30);
  const acrossClockJump = await render(host,options(spring,[],{
    displaySize:{width:364,height:170,family:'systemMedium'},
    hourlyWeather:{daily:{},hours:Array.from({length:25},(_,i)=>({
      timestamp:+spring-30*60000+i*3600000,temperature:20,rainMM:0,
    }))},
  }));
  const springOps = flatten(acrossClockJump.image);
  assert(!number(springOps,3),'The clock jump does not shift the labels to odd hours');
  assert(!number(springOps,2),'The ruler skips the nonexistent local hour');
  assert.equal(readAt(springOps,centerX(number(springOps,4))-acrossClockJump.hourLegend.x)?.text,'20°');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
