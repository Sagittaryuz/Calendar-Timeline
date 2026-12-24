const assert=require('node:assert/strict');
const canvas=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const render=compile(raw.replace('return {temporal:',
  'return {lunarProbe:{altitude:mediumMoonAltitude,appearance:mediumMoonAtInstant,night:mediumMoonForTime},temporal:'));
const H=3600000,lat=-17.88,lon=-51.72;
const rgb=s=>s.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16));
(async()=>{
 const {host,options,d}=await fixture();
 const now=new Date('2026-12-17T15:00:00Z'),first=Date.UTC(2026,11,13);
 const hours=Array.from({length:193},(_,i)=>({timestamp:first+i*H,temperature:25,
  cloudiness:50,rainMM:0,rainChance:0,uvIndex:2}));
 const model=await render(host,options(now,[],{displaySize:{family:'systemMedium',width:364,height:170},
  astronomy:{latitude:lat,longitude:lon},hourlyWeather:{hours,daily:{}}}));
 const {altitude,appearance,night}=model.lunarProbe;
 // Independent reference: SunCalc master (Meeus series, apparent altitude),
 // fetched 2026-12-23. Our truncated geometric series omits atmospheric refraction.
 const cases=[['2026-12-17T03:00:00Z',lat,lon,3.3313],['2026-12-18T03:00:00Z',lat,lon,11.1807],
  ['2026-01-15T03:00:00Z',lat,lon,-32.8241],['2026-06-10T00:00:00Z',51.5,-.1,-6.9606],
  ['2026-09-21T12:00:00Z',0,0,-27.3197]];
 for(const [date,latitude,longitude,expected] of cases){
  const value=altitude(new Date(date),{latitude,longitude});
  assert(Math.abs(value-expected)<1.5,`${date}: ${value} vs ${expected}`);
 }
 for(const bad of [null,{}, {latitude:NaN,longitude:0},{latitude:91,longitude:0},{latitude:0,longitude:181}])
  assert.equal(altitude(now,bad),null,'Invalid location cannot manufacture a position');
 const marks=flatten(model.image).filter(op=>op.type==='mediumMoon');
 assert.equal(marks.length,2);
 const timeline=marks[1].marks[0],upper=marks[0].marks.find(mark=>mark.time===timeline.time);
 assert(upper);assert.deepEqual(upper.moon,timeline.moon,'Both panels agree for the same midnight');
 const fullNight=night(new Date('2026-12-25T00:00:00-03:00'));
 const fullAtMidnight=appearance(new Date('2026-12-25T00:00:00-03:00'));
 assert.equal(fullAtMidnight.litColor,'#F0F3F6','The full Moon is high and white at midnight');
 assert.notEqual(fullNight.litColor,'#F0F3F6','The marker summarizes the warmest part of the surrounding night');
 assert.equal(fullNight.phase,fullAtMidnight.phase,'The phase remains anchored to midnight');
 const darkNight=night(new Date('2026-12-09T00:00:00-03:00'));
 assert.equal(darkNight.litColor,'#F0F3F6',
  'The marker remains neutral when the Moon does not approach the visible horizon at night');
 assert.notEqual(appearance(new Date('2026-12-17T03:00:00Z')).litColor,'#F0F3F6',
  'A visible Moon near the horizon is warm');
 assert.equal(appearance(new Date('2026-01-15T03:00:00Z')).litColor,'#F0F3F6',
  'A marker below the horizon keeps a neutral color');
 let near=null,high=null;
 for(let t=first;t<first+14*86400000;t+=10*60*1000){
  const a=appearance(new Date(t));
  if(a.altitude>=2&&a.altitude<3&&!near)near=a;
  if(a.altitude>=21&&!high)high=a;
 }
 assert(near&&high);const warm=rgb(near.litColor),white=rgb(high.litColor);
 assert(warm[0]>warm[1]&&warm[1]>warm[2]&&white.join(',')==='240,243,246',
  'The Moon transitions from yellow near the horizon to neutral white higher up');
 for(let t=first;t<first+86400000;t+=10*60*1000){
  const a=appearance(new Date(t)),b=appearance(new Date(t+60000));
  const jump=Math.max(...rgb(a.litColor).map((n,i)=>Math.abs(n-rgb(b.litColor)[i])));
  assert(jump<=10,'Color changes smoothly as altitude changes');
 }
 const c=canvas.createCanvas(80,80),native=c.getContext('2d');
 const ctx=new Proxy(native,{get(t,k){const v=t[k];return typeof v==='function'?v.bind(t):v;},
  set(t,k,v){t[k]=v;return true;}});
 d.replay(ctx,[{type:'mediumMoon',marks:[{x:40,y:40,size:30,
  moon:{phase:'full',illumination:1,waxing:true,litColor:near.litColor}}]}],80,80,80,80,()=>null);
 assert.deepEqual([...native.getImageData(40,40,1,1).data].slice(0,3),warm,
  'The computed warm color is actually rendered on the Moon');
 console.log('PASS: lunar altitude references, transition, neutral fallback and both 4x2 panels.');
})().catch(error=>{console.error(error);process.exitCode=1});
