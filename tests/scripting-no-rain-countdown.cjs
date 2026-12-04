const assert=require('node:assert/strict');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');

const {isRainDropStack}=require('./scripting-rain-drops.cjs');
const render=compile(raw);
// A render probe replaces the old overlay call with a marker. It detects
// accidental reintroduction even if this fixture cannot place the overlay.
const probe=compile(raw.replace(
  'drawRainCountdown(ctx, rainCountdown);',
  'ctx.drawText("Chuva em REGRESSION", new Point(0, 0));'
));

(async()=>{
  const {host,options}=await fixture();
  const now=new Date(2026,10,29,9,0);
  const hours=Array.from({length:25},(_,i)=>({
    timestamp:+now+i*3600000,temperature:23,cloudiness:80,
    rainRate:i===3?6:0,rainMM:i===3?6:0,rainChance:i===3?100:0,
    symbol:i===3?'d5':'d2'
  }));
  const input=options(now,[],{hourlyWeather:{hours,daily:{}}});
  const ops=flatten((await render(host,input)).image);
  assert(ops.some(isRainDropStack),'Forecast rain drops remain visible');
  for(const op of flatten((await probe(host,input)).image)){
    assert(!/^chuva em\b/i.test(op.text??''),'The countdown is not drawn');
  }
  console.log('PASS: rain drops remain visible without a countdown overlay');
})().catch(e=>{console.error(e);process.exitCode=1});
