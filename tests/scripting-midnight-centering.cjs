const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const render=compile(raw.replace('return {temporal:',`return {lineProbe:{band:timelineDayBoundaryBand(),
  cloud:stripCloudBaseY(stripCloudCenterY(timelineCloudScale()),timelineCloudScale()),
  label:dayChangeLegendCenterY()-bottomHourLegendTextHeight()/2,stroke:weekdayDividerWidth(),globalX:CANVAS.plotLeft},temporal:`));
(async()=>{
  const {host,options}=await fixture();
  for(const [width,height] of [[349.33,163.67],[364,170],[310,145]]){
    for(const now of [new Date(2026,11,9,8,12),new Date(2026,11,9,13,23),new Date(2026,11,9,22,37)]){
      const m=await render(host,options(now,[],{displaySize:{width,height,family:'systemMedium'}}));
      const {band,cloud,label,stroke,globalX}=m.lineProbe;
      assert(band.top>cloud&&band.bottom<label,'Short divider clears the weather and hour');
      assert(Math.abs((band.top-cloud)-(label-band.bottom))<1e-8,'Equal free space above and below');
      const ops=flatten(m.image), guides=ops.filter(op=>op.type==='fillRect'&&op.state.fill?.hex==='FFFFFF'&&op.state.fill.alpha===.26&&op.rect.height===band.length);
      assert.equal(guides.length,1,'One short guide, no other grid');
      assert.equal(guides[0].rect.width,stroke);
      assert.equal(guides[0].rect.y,band.top);
      assert(Math.abs(guides[0].rect.x+stroke/2-m.temporal.midnightX)<1e-8);
      const midnight=ops.findLast(o=>o.type==='text'&&o.text==='0h');
      assert(midnight,'Midnight hour is visible');
      assert(Math.abs(midnight.rect.x+midnight.rect.width/2-globalX-m.temporal.midnightX)<=.5+1e-8);
    }
  }
  console.log('PASS: midnight divider is centered between cloud and hour; width and true midnight retained');
})().catch(e=>{console.error(e);process.exitCode=1});
