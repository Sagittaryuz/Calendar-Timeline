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
    legend:daylightHourColor(t,timelineRainSourceHours(hourlyWeather)).hex,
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
    const shade=op=>op.type==='fillRect'&&op.state?.fill?.hex===tick.legend&&op.rect.x===strip.x&&op.rect.width===strip.width;
    const rows=composed.filter(shade).sort((a,b)=>a.rect.y-b.rect.y);
    assert(rows.some(o=>o.rect.y<s.timelineY)&&rows.some(o=>o.rect.y>s.timelineY+s.solarY),'Hue continues through the astro band');
    assert(rows.every(o=>o.rect.height<=1),'No solid line');
    assert(composed.some(o=>o.type==='text'&&o.text===tick.hour+'h'&&o.state?.text?.hex===tick.legend),'Rendered label matches scale');
  }
  for(let i=1;i<s.strips.length;i++)assert(s.strips[i-1].x+s.strips[i-1].width<=s.strips[i].x+1e-7);
  const fallback=await probe(host,options(now));
  assert(fallback.solarTest.strips.every(o=>o.night||o.color==='#FFD000'));
  assert(fallback.solarTest.ticks.every(o=>o.legend==='FFD000'));
  console.log('Solar palette verified in the rendered labels and continuous background: equal temperatures at 10h/12h/14h, strong orange at 30°C and red above 34°C.');
})().catch(err=>{console.error(err);process.exitCode=1});

