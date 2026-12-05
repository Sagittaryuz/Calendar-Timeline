const assert=require('node:assert/strict');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const probe=compile(raw.replace('return {temporal:',
  'return {selected:selectedItems,blur:shouldBlurFutureTimeline(),temporal:'));
const h=3600000;
const at=(day,hour=0)=>new Date(2026,10,day,hour);
const t=(id,start,end,extra={})=>({kind:'event',identifier:id,title:id,start,end,color:'#FF9500',isAllDay:false,...extra});
const temp=o=>o.type==='astroTemperature';
const equal=(a,b)=>Math.abs(a-b)<1e-6;

(async()=>{
 const {host,options}=await fixture(),now=at(24,12);
 const weather={daily:{},hours:Array.from({length:28},(_,i)=>({
   timestamp:+now+i*h,temperature:23,rainRate:2,rainMM:2,rainChance:100,cloudiness:20,symbol:'d5'
 }))};
 const ongoing=t('overnight',at(24,22),at(25,5));
 const clear=await probe(host,options(now,[],{hourlyWeather:weather}));
 assert(!clear.blur);
 assert(flatten(clear.image).some(o=>temp(o)&&equal(o.point.x,clear.temporal.midnightX)));
 assert(!clear.image.ops.some(o=>o.image?.blurRadius&&flatten(o.image).some(temp)));

 const active=await probe(host,options(now,[ongoing],{hourlyWeather:weather}));
 assert(!active.blur);
 assert(!flatten(active.image).some(o=>o.image?.blurRadius), 'No blurred layers with an ongoing event');
 assert(!flatten(active.image).some(o=>o.type==='fillRect'&&o.state?.fill?.hex==='111216'&&o.state.fill.alpha===0.2), 'No dimming veil');
 const sharpTemps=active.image.ops.flatMap(o=>o.image?.ops?flatten(o.image):[o]).filter(temp);
 assert(sharpTemps.some(o=>equal(o.point.x,active.temporal.midnightX)));
 assert(sharpTemps.some(o=>o.point.x>active.temporal.midnightX+1e-6));
 assert.deepEqual(sharpTemps.map(o=>[o.text,o.point]),clear.image.ops.flatMap(o=>o.image?.ops?flatten(o.image):[o]).filter(temp).map(o=>[o.text,o.point]));
 const future=await probe(host,options(now,[ongoing],{hourlyWeather:weather,focusDate:+at(25)}));
 assert(!future.blur,'No extra blur when navigating explicitly to that day');
 assert(!future.image.ops.some(o=>o.image?.blurRadius&&flatten(o.image).some(temp)));

 const cross=t('ongoing all day',at(23),at(26),{isAllDay:true});
 const holiday=t('holiday',at(25),at(26),{isAllDay:true,isHoliday:true});
 const allDay=t('single all day',at(24),at(25),{isAllDay:true});
 const todayTimed=[t('timed 1',at(24,14),at(24,18)),t('timed 2',at(24,14),at(24,19))];
 const tomorrowTimed=[t('timed 3',at(25,1),at(25,5)),t('timed 4',at(25,3),at(25,7))];
 const items=[holiday,allDay,cross,...todayTimed,...tomorrowTimed,ongoing];
 const saved=JSON.stringify(items);
 const geometryProbe=compile(raw.replace('maxCharts: 5','maxCharts: Infinity').replace('return {temporal:', 'return {selected:selectedItems,temporal:'));
 const view=await geometryProbe(host,options(now,items)); // Ordering in both days independently of the total cap.
 assert.equal(JSON.stringify(items),saved,'Source agenda dates are untouched');
 for(const day of [24,25]){
   const start=at(day),end=at(day+1);
   const rows=view.selected.filter(i=>i.kind==='event'&& i.start<end&&i.end>start);
   const timed=rows.filter(i=>!i.isAllDay);
   const whole=rows.filter(i=>i.isAllDay);
   assert.equal(whole.length,2);
   assert(timed.length>1);
   assert(Math.max(...timed.map(i=>i.gridRow))<Math.min(...whole.map(i=>i.gridRow)));
   assert(whole.every(i=>+i.start===+start&&+i.end===+end));
 }
 console.log('PASS: astro temperatures stay sharp across midnight even with an ongoing event; timed/overnight/all-day/holiday and multi-day order; source and astro geometry preserved.');
})().catch(e=>{console.error(e);process.exit(1)});
