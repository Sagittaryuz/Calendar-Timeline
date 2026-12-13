const assert = require('node:assert/strict');
const {fixture,compile,flatten,raw} = require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const probe = compile(raw.replace('return {temporal:', `return { solarTest: {
  colors: [28,29,30,31,32,34,35,37,null].map(solarTemperatureColor),
  moon:timelineAstroPalette(30,true),
  strips:upperAtmosphereStrips(hourlyWeather),
  solarY:solarLineY(), timelineY:CANVAS.timelineTop, plotLeft:CANVAS.plotLeft,
  ticks:hourTicks().filter(t=>t.getHours()>=6&&t.getHours()<=18).map(t=>({
    hour:t.getHours(), x:timeToX(t),
    legend:legendTemperatureColor(t,timelineRainSourceHours(hourlyWeather)).hex,
    sun:timelineAstroPalette(temperatureAtTimestamp(timelineRainSourceHours(hourlyWeather),+t)?.temperature,false).core,
  })),
},temporal:`));
(async()=>{
  const {host,options}=await fixture();
  const now=new Date(2026,11,9,6);
  const temps={8:28,9:28,10:30,11:30,12:30,13:30,14:30,15:35,16:35,17:35,18:35};
  const fixtureWith=(temperatures)=>options(now,[],{hourlyWeather:{hours:Array.from({length:13},(_,i)=>{
    const hour=6+i;
    return { timestamp:+new Date(2026,11,9,hour), temperature:temperatures[hour]??28 };
  }),daily:{}}});
  const m=await probe(host,fixtureWith(temps));
  const {solarTest:s}=m;
  assert.deepEqual(s.colors.map(x=>x.toUpperCase()),['#FFAD24','#FF9412','#FF8008','#FF6907','#FF530D','#FF3D19','#FA2518','#F21B19','#FFD000']);
  assert(!Object.hasOwn(s.moon,'core'));
  for(const tick of s.ticks){
    assert.equal(tick.legend,tick.sun.slice(1),'Labels share the hue of the astro');
  }
  const get=h=>s.ticks.find(t=>t.hour===h);
  assert.equal(get(10).sun,get(12).sun);
  assert.equal(get(12).sun,get(14).sun);
  assert.notEqual(get(12).sun,get(16).sun);
  const composed=flatten(m.image);
  for(const tick of [get(12),get(16)]){
    const strip=s.strips.find(x=>x.x<=tick.x&&x.x+x.width>tick.x);
    assert.equal(strip.color,tick.sun,'Same hues in flat sections of the band and in the Sun');
    const shade=op=>op.type==='fillRect'&&op.state?.fill?.hex===tick.legend&&op.rect.x===s.plotLeft+strip.x&&op.rect.width===strip.width;
    const rows=composed.filter(shade).sort((a,b)=>a.rect.y-b.rect.y);
    assert(rows.some(o=>o.rect.y<s.timelineY+s.solarY)&&rows.some(o=>o.rect.y>s.timelineY+s.solarY),'Hue continues through the astro band');
    assert(rows.every(o=>o.rect.height<=1),'No solid line');
    assert(composed.some(o=>o.type==='text'&&o.text===tick.hour+'h'&&o.state?.text?.hex===tick.legend),'Rendered label matches scale');
  }
  for(let i=1;i<s.strips.length;i++)assert(s.strips[i-1].x+s.strips[i-1].width<=s.strips[i].x+1e-7);
  const fallback=await probe(host,options(now));
  assert(fallback.solarTest.strips.every(o=>o.night||o.color==='#FFD000'));
  assert(fallback.solarTest.ticks.every(o=>o.legend==='FFD000'));
  const prior=require('node:child_process').execFileSync('git',['show','33ffe0f:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
  const instrument=src=>compile(src.replace('return {temporal:', 'return {solar:solarTemperatureColor,mid:timeToX(dateAtHour(startOfDay(windowStart),12))+CANVAS.plotLeft,fadeEnd:CANVAS.timelineTop+upperDaylightGlowTopY()+atmosphereFeatherWidth(),palette:timelineAstroPalette,astro:drawTimelineAstro,temporal:'));
  const published=require('node:child_process').execFileSync('git',['show','8192fbf:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
  const old=instrument(prior),next=instrument(raw),last=instrument(published);
  const {d}=await fixture();
  const cases=[[-3,'BDE7FF'],[0,'BDE7FF'],[5,'C8EBFF'],[10,'D3EFFF'],[17,'E2F4FF'],
    [18,'E7F6FF'],[19,'EFF9FF'],[19.5,'FFFFFF'],[20,'FFFFFF'],[20.5,'FFF9E8'],[21,'FFF9E8'],[22,'FFF1C8'],
    [23,'FFE9A6'],[24,'FFE184'],[25,'FFD962'],[26,'FFD140'],[29.7,'FF8008'],[34,'FF3D19'],[37,'F21B19'],[41,'F21B19'],[null,null]];
  for(const [value,expected] of cases){
    const hours=Array.from({length:49},(_,i)=>({timestamp:+new Date(2026,11,9,i),temperature:value}));
    const daily={'2026-12-09':{minimum:value,maximum:value,symbol:'d0'}};
    const config=options(now,[],{hourlyWeather:{hours,daily},displaySize:{width:364,height:170,family:'systemMedium'},widgetFamily:'medium'});
    const a=await old(host,config),b=await next(host,config);
    const lower=m=>m.image.ops.find(o=>o.image?.outerClip).image;
    const bg=m=>lower(m).ops.filter(o=>o.type==='fillRect');
    assert(bg(a).length>0);
    const previous=bg(a);
    const noon=ops=>ops.filter(o=>o.rect.width<=5&&o.rect.y>=Math.ceil(b.fadeEnd)&&o.rect.x<=b.mid&&o.rect.x+o.rect.width>b.mid);
    const current=noon(bg(b)),oldNoon=noon(previous);
    assert(current.length>0);
    assert.deepEqual(current.map(o=>[o.rect,o.state.fill.alpha]),oldNoon.map(o=>[o.rect,o.state.fill.alpha]));
    if(value!==null&&value<=26){
      const glow=value===19.5?'F7FCFF':value===20.5?'FFFCF4':expected;
      assert(current.every(o=>o.state.fill.hex.toUpperCase()===glow),'glow at '+value);
    }
    if(value===20){
      const previousScale=await instrument(require('node:child_process').execFileSync('git',
        ['show','1ff1138:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}))(host,config);
      for(let i=2000;i<=4100;i++)assert.equal(b.solar(i/100),previousScale.solar(i/100));
      const rgb=t=>b.solar(t).slice(1).match(/../g).map(c=>parseInt(c,16));
      for(let i=1;i<=2000;i++){
        const prev=rgb((i-1)/100),cur=rgb(i/100);
        assert(cur.every((c,j)=>c>=prev[j]&&c-prev[j]<=1));
        if(i%100===0)assert(cur[0]>rgb(i/100-1)[0]);
      }
    }
    if(value===25){
      for(let t=26;t<=40;t+=.25)assert.equal(b.solar(t),a.solar(t));
      const blue=t=>parseInt(b.solar(t).slice(-2),16);
      for(let i=1;i<=600;i++){
        const step=blue(20+(i-1)/100)-blue(20+i/100);
        assert(step>=0&&step<=1);
      }
    }
    assert.deepEqual(a.hourLegend,b.hourLegend);
    assert.deepEqual(a.touchSplit,b.touchSplit);
    const labels=m=>m.image.ops.find(o=>o.image?.weekHoursMask).image.ops.filter(o=>o.type==='text');
    const dates=m=>m.image.ops.filter(o=>o.type==='header')[3].weather.ops.filter(o=>o.type==='text');
    assert.equal(dates(b).length,2);
    const geometry=ops=>ops.map(o=>[o.text,o.rect,o.point,o.state.font]);
    for(const read of [dates,labels])assert.deepEqual(geometry(read(a)),geometry(read(b)));
    const astro=(model,hour,eclipse=null)=>{
      const ctx=new d.DrawContext();
      model.astro(ctx,new Date(2026,11,9,hour),eclipse,{temperature:value});
      return ctx.ops;
    };
    const moon=astro(b,22),original=astro(a,22);
    const body=ops=>ops.filter(o=>o.type!=='astroTemperature');
    assert.deepEqual(body(moon),body(original),'moon matches 0.3.154');
    const eclipse={type:'lunar',position:0.3,magnitude:0.8};
    assert.deepEqual(body(astro(b,22,eclipse)),body(astro(a,22,eclipse)),'lunar eclipse unchanged');
    if(expected===null){
      assert.deepEqual(labels(b),labels(a));assert.deepEqual(dates(b),dates(a));
      assert(!flatten(b.image).some(o=>o.type==='astroTemperature'));
      for(const moon of [true,false])assert.deepEqual(b.palette(null,moon),a.palette(null,moon));
      continue;
    }
    for(const op of dates(b))assert.equal(op.state.text.hex.toUpperCase(),expected);
    const byHour=new Map(labels(b).map(o=>[o.text,o.state.text.hex]));
    assert(byHour.has('0h')&&byHour.has('12h')&&byHour.has('22h'));
    for(const color of byHour.values())assert.equal(color.toUpperCase(),expected);
    assert(astro(b,12).some(o=>o.type.startsWith('fill')&&o.state.fill.hex.toUpperCase()===expected));
    const glyph=moon.find(o=>o.type==='astroTemperature');
    const strokes=[];
    const spy=new Proxy({stroke(){strokes.push(this.strokeStyle.toUpperCase())}},{get:(t,k)=>t[k]??(()=>{})});
    d.replay(spy,[glyph],1092,510,1092,510,()=>null);
    assert.deepEqual(strokes,['#14131B','#'+expected],'dark halo followed by temperature digits');
    if(value===0||value===37){
      const prev=await last(host,config);
      assert.deepEqual(astro(b,12),astro(prev,12));
      assert.deepEqual(labels(b),labels(prev));assert.deepEqual(dates(b),dates(prev));
      for(const phase of ['new','full','waxing-crescent']){
        const forced=source=>instrument(source.replace('function predominantMoonPhaseForNight(date) {',
          "function predominantMoonPhaseForNight(date) {return {phase:'"+phase+"',illumination:"+({new:0,full:1,'waxing-crescent':.03})[phase]+"};"));
        assert.deepEqual(body(astro(await forced(raw)(host,config),22)),body(astro(await forced(prior)(host,config),22)),phase);
      }
    }
  }
  console.log('PASS: '+cases.length+' temperature cases across daily extrema, sun, moon and all hour labels including midnight. Noon intensity and lunar drawing match 0.3.154.');
  console.log('Solar palette verified in the rendered labels and continuous background: equal temperatures at 10h/12h/14h, strong orange at 30°C and red above 34°C.');
})().catch(err=>{console.error(err);process.exitCode=1});

