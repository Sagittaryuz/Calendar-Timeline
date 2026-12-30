const assert = require('node:assert/strict');
const {fixture,compile,raw,flatten} = require('./scripting-rolling.cjs');
const render = compile(raw.replace('return {temporal:',`return {chartBand:{
  top:CANVAS.timelineTop+timelineChartTop(),bottom:CANVAS.timelineTop+timelineChartBottom(),
  cloudBottom:mediumRainMaximumOrigin(timelineGlassGeometry().top,false)-1.1,
  frameBottom:mediumTimelineOutline().rect.y+mediumTimelineOutline().rect.height},temporal:`));
const start = new Date(2026,11,19,10);
const end = new Date(+start + 3*3600000);
const event = {kind:'event',identifier:'work',title:'Vistoria',start:new Date(+start+3600000),end,color:'#C96372',isAllDay:false};
const hours = Array.from({length:25},(_,i)=>({
  timestamp:+start+i*3600000,temperature:23+(i%6),rainMM:i===2?90:i===3?.9:0,
  rainChance:i===2?100:50,headerRainChance:i===4?null:i===2?100:50,symbol:i===2?'thunderstorm':'d0'
}));
async function main(){
  const {host,options}=await fixture();
  for(const [family,width,height] of [['systemMedium',329,155],['systemMedium',364,170],['systemMedium',402,186],['systemExtraLarge',715.5,342]]){
    const scene=async wet=>render(host,options(start,[event],{
      displaySize:{family,width,height},
      hourlyWeather:{hours:wet?hours:hours.map(h=>({...h,rainMM:0})),daily:{}}
    }));
    const wet=await scene(true), dry=await scene(false);
    const wetOps=flatten(wet.image);
    const rain=wetOps.find(op=>op.type==='mediumTimelineRain');
    assert.equal(rain.bars.length,12,'Both rain hours stay on the same six-marks-per-hour grid');
    const card=wet.touchSplit.charts[0];
    assert(card?.height>0);
    assert(wet.chartBand.top>wet.chartBand.cloudBottom&&wet.chartBand.top-wet.chartBand.cloudBottom<4,
      'The rows begin with a small clearance under the clouds');
    assert(wet.chartBand.frameBottom-wet.chartBand.bottom>20,
      'The timeline reserves a bottom strip under the agenda');
    assert(card.y+card.height<wet.hourLegend.y,'Charts stay above the hour legend');
    const graph=wetOps.find(op=>op.type==='mediumWeather'&&!op.weekly);
    assert(rain.bars.every(bar=>Math.abs(bar.y+bar.height-graph.rainBase)<1e-7),
      'Every precipitation bar rises from the same baseline');
    assert(Math.min(...rain.bars.map(bar=>bar.y))>=wet.chartBand.bottom-1,
      'Even saturated rainfall stays below the available agenda rows');
    assert(graph.weatherMarks.some(mark=>mark.rain&&mark.storm&&mark.y>graph.cloudAxisY),
      'The forecast storm and rain keep distinct symbols below the clouds');
    assert(graph.rainProbability.length===2&&
      graph.rainProbability[0].at(-1).end<graph.rainProbability[1][0].start,
      'A missing probability breaks the trace instead of turning into zero');
    const chartLayer=wetOps.find(op=>op.type==='translucentChart');
    assert(chartLayer&&wetOps.indexOf(chartLayer)<wetOps.indexOf(rain),'Rain is painted over the card');
    assert(rain.bars[0].height>rain.bars.at(-1).height,'Heavier rain still draws taller bars');
    assert.deepEqual(wet.touchSplit.charts,dry.touchSplit.charts,'Weather refresh does not move the cards');
    const dryOps=flatten(dry.image);
    assert(!dryOps.some(op=>op.type==='mediumTimelineRain'),'Probability alone cannot produce volume bars');
    const dryGraph=dryOps.find(op=>op.type==='mediumWeather'&&!op.weekly);
    assert.deepEqual(dryGraph.rainProbability,graph.rainProbability,'The independent probability series stays visible');
    assert(dryGraph.weatherMarks.every(mark=>!mark.rain),'Probability alone cannot produce drops');
  }
  console.log('PASS: cloud and bottom clearances and rain layering across 4×2 and iPad sizes.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
