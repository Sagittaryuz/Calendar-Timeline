// Current 4x2 astronomy/weather contracts, using deterministic synthetic data.
// Rendered geometry is tested; this does not assert native iOS appearance.
const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const render=compile(raw),H=3600000,near=(a,b)=>Math.abs(a-b)<1e-6;
const at=(day,h=0)=>new Date(2026,11,day,h);
const phaseRender=compile(raw.replace('return {temporal:',`return {phases:(()=>{
 const epoch=Date.UTC(2000,0,6,18,14),month=29.530588853*86400000;
 return [0,.015,.1875,.3125,.4375,.5,.5625,.6875,.8125,.985].map(fraction=>({
  before:moonPhaseForDate(new Date(epoch+(fraction-1e-5)*month)),
  at:moonPhaseForDate(new Date(epoch+fraction*month)),
  after:moonPhaseForDate(new Date(epoch+(fraction+1e-5)*month))
 }));})(),temporal:`));
(async()=>{
 const {host,options}=await fixture(),start=+at(13);
 const hours=Array.from({length:193},(_,i)=>({timestamp:start+i*H,
  temperature:25+5*Math.sin((i%24-8)*Math.PI/12),cloudiness:80,
  rainMM:1,rainChance:80,headerRainChance:80,
  uvIndex:Math.max(0,10*Math.sin((i%24-6)*Math.PI/12))}));
 const run=(date,weather=hours)=>render(host,options(date,[],{
  displaySize:{width:364,height:170,family:'systemMedium'},
  hourlyWeather:{hours:weather,daily:{}},astronomy:{latitude:-17.88,longitude:-51.72}
 }));
 const model=await run(at(17,12)),ops=flatten(model.image);
 const weekly=ops.find(op=>op.type==='mediumWeather'&&op.weekly);
 const timeline=ops.find(op=>op.type==='mediumWeather'&&!op.weekly);
 const clouds=ops.find(op=>op.type==='mediumTimelineClouds');
 const rain=ops.find(op=>op.type==='mediumTimelineRain');
 const frame=ops.find(op=>op.type==='timelineGlass');
 const lens=ops.find(op=>op.type==='titleGlass');
 const moons=ops.filter(op=>op.type==='mediumMoon');
 const daylight=ops.filter(op=>op.type==='mediumDaylight');
 assert(weekly&&timeline&&clouds&&rain&&frame&&lens&&moons.length===2);
 assert(daylight.length>=2&&daylight.every(op=>op.bands.length>0),'Solar bands are generated for both panels');
 assert(weekly.cloudBands.length&&clouds.bands.length&&rain.bars.length,'Clouds and rain are drawn when forecast');
 assert.deepEqual(clouds.clip,frame.path);assert.deepEqual(rain.clip,frame.path);
 assert(ops.indexOf(clouds)<ops.indexOf(rain)&&ops.indexOf(rain)<ops.indexOf(frame),
  'Clouds precede the rain and both remain behind the timeline frame');
 assert(weekly.bars.every(bar=>bar.y>weekly.cloudAxisY),'Rain starts below the weekly cloud axis');
 assert(rain.bars.every(bar=>bar.y>timeline.cloudAxisY),'Rain starts below the timeline cloud axis');
 assert(weekly.bars.some(bar=>bar.color===rain.bars[0].color),'Both panels use the same rain palette');
 assert(moons[0].marks.every(mark=>near(mark.y,weekly.cloudAxisY)),'Weekly moons share the cloud axis');
 assert(moons[1].marks.every(mark=>near(mark.y,timeline.cloudAxisY)),'Timeline moons share the cloud axis');
 assert.equal(moons[0].weekMask,lens.path,'Weekly moons follow the lens');
 const midnight=moons[1].marks[0];
 assert(midnight&&near(midnight.x,model.hourLegend.x+model.temporal.midnightX),'Timeline moon is anchored at midnight');
 assert(weekly.uvBars.length&&timeline.uvBars.length,'UV forecast is present in both panels');
 assert.equal(weekly.temperatureScale.uvScaleMaximum,timeline.temperatureScale.uvScaleMaximum);
 const phases=(await phaseRender(host,options(at(17,12),[],{displaySize:{width:364,height:170,family:'systemMedium'}}))).phases;
 for(const sample of phases){
  assert([sample.before,sample.at,sample.after].every(phase=>phase.illumination>=0&&phase.illumination<=1));
  assert(Math.abs(sample.before.illumination-sample.after.illumination)<.001,
   'Illumination remains continuous across phase-label boundaries');
 }
 assert(phases[0].at.illumination<.0001&&phases[5].at.illumination>.9999);
 const noCloudHours=hours.map(hour=>({...hour,cloudiness:null}));
 const noCloudOps=flatten((await run(at(17,12),noCloudHours)).image);
 assert.equal(noCloudOps.find(op=>op.type==='mediumTimelineClouds')?.bands.length??0,0,
  'Missing cloud data must not fabricate cloud coverage');
 assert(noCloudOps.find(op=>op.type==='mediumTimelineRain').bars.length,
  'Rain forecast survives when cloud data is missing');
 console.log('PASS: 4x2 solar, lunar, cloud, rain and UV alignment, phase continuity and missing cloud data.');
})().catch(error=>{console.error(error);process.exitCode=1;});
