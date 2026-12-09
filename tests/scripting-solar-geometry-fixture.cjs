const cp=require('node:child_process');
// Keep the historical geometry test independent of the newer color scale.
const oldColors=cp.execFileSync('git',['show','665ce91:' + 'scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'});
function withHistoricalSolarColors(source){
  for(const name of ['timelineAstroPalette','daylightHourColor']){
    const start='function '+name+'(';
    const block=s=>s.slice(s.indexOf(start),s.indexOf('\n}',s.indexOf(start))+2);
    source=source.replace(block(source),block(oldColors));
  }
  return source;
}
module.exports={withHistoricalSolarColors};
