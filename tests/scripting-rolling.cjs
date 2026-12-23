// Production engine geometry and source rules. No physical iOS scheduler/font claim.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
const dir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting');
const raw=fs.readFileSync(path.join(dir,'original-engine.js'),'utf8');
const compile=s=>new(Object.getPrototypeOf(async function(){}).constructor)('host','options',s.replace('export async function renderOriginal(host, options = {}) {','').replace(/}\s*$/,''));
// Narrow historical feature comparisons to their original header typography.
const withHistoricalTitle=s=>s.replace(/titleSize:\d+,titleLayoutSize:\d+,titleOffsetY:-?\d+,temperatureSize/, 'titleSize:38,temperatureSize');
// Isolate old layout comparisons from the new fixed astro-label clearance.
const withHistoricalWeatherSpace=s=>s.replace(/const weatherChartInset = \d+;/, 'const weatherChartInset = 0;')
  .replace('return temperatureCapsuleTopY() + temperatureCapsuleHeight() / 2;', 'return timelineChartTop();');
const probe=s=>compile(s.replace('return {temporal:',`return {test:{bridgeY:dayBoundaryMoonBorderTopY(),blur:shouldBlurFutureTimeline(),prepared:preparedItems,chosen:selectedItems,segments:preparedItems.map(i=>timelineBarSegments(i,Math.max(0,timeToX(i.start)),Math.min(timelineWidth(),timeToX(i.end))))},temporal:`));
const flatten=image=>image.ops.flatMap(o=>o.image?.ops?[o,...flatten(o.image)]:[o]);
function assertHeaderCoversEdges(header){
 const gap=header[1].x-header[0].x-header[0].width;
 for(const edge of [4,1088]){
  const distance=header.some(card=>card.x<=edge&&card.x+card.width>=edge)?0:
   Math.min(...header.flatMap(card=>[Math.abs(edge-card.x),Math.abs(edge-card.x-card.width)]));
  assert(distance<=gap+1e-7,`Moving header reaches canvas edge ${edge} with at most its normal card gap`);
 }
 const visible=header.filter(card=>card.x+card.width>4&&card.x<1088);
 assert(visible.length>0);assert.equal(visible[0].edgeAlignment,'right','First visible card aligns its paired lines at the right');
 assert.equal(visible.at(-1).edgeAlignment,'left','Last visible card aligns its paired lines at the left');
 for(const card of visible.slice(1,-1))assert.equal(card.edgeAlignment,'center','Interior visible cards stay centered');
}
async function fixture(){
 const d=await import(pathToFileURL(path.join(dir,'drawing.js')).href);
 const host={...d,DateFormatter:class{string(date){return String(date.getDate())}},Keychain:{contains:()=>false},FileManager:{local:()=>({documentsDirectory:()=>'/cache',joinPath:(a,b)=>a+'/'+b,fileExists:()=>false})},SFSymbol:{named:symbol=>({image:{symbol,size:{width:30,height:30}},applyFont(){}})}};
 const options=(now,items=[],extra={})=>({now:+now,focusDate:+now,loadResult:{items,holidayDates:new Set(),error:null},astronomy:{latitude:0,longitude:0},hourlyWeather:{hours:[],daily:{}},holidayDates:new Set(),...extra});
 return {d,host,options};
}
async function main(){
 // The 4×2 widget has seven stationary day panels; the lens and the 24-hour
 // timeline move through those panels. Older releases used a 16-card ribbon.
 const {host,options}=await fixture(),render=probe(raw);
 const sizes=[[329,155],[364,170],[402,186]],hour=3600000;
 const at=(day,h=0,m=0)=>new Date(2026,11,day,h,m);
 const run=(date,size,extra={})=>render(host,options(date,[],{
   displaySize:{width:size[0],height:size[1],family:'systemMedium'},...extra,
 }));
 const lens=model=>flatten(model.image).find(op=>op.type==='titleGlass').rect;
 const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 let scenes=0;
 for(const size of sizes){
  for(const day of [13,14,15,16,17,18,19]){
   const models=await Promise.all([0,6,12,18,23].map(h=>run(at(day,h),size)));
   const headers=models[0].header;
   assert.equal(headers.length,7,'Seven daily panels are shown');
   const firstDay=day===19?14:13;
   const weekday=['DOM','SEG','TER','QUA','QUI','SEX','SAB'];
   assert.deepEqual(headers.map(h=>h.label),Array.from({length:7},(_,i)=>weekday[at(firstDay+i).getDay()]));
   assert.deepEqual(headers.map(h=>h.date),Array.from({length:7},(_,i)=>dateKey(at(firstDay+i))));
   for(const model of models){
    assert.equal(model.temporal.rolling,true);
    assert.equal(model.windowEnd-model.windowStart,24*hour);
    assert.equal(model.header.filter(h=>h.selected).length,1);
    assert.equal(model.header.find(h=>h.selected).date,dateKey(at(day)));
    assert.deepEqual(model.header.map(h=>[h.date,h.x,h.width]),headers.map(h=>[h.date,h.x,h.width]),
      'Week panels stay fixed as the day progresses');
    assert(flatten(model.image).some(op=>op.type==='timelineGlass'),'Timeline remains framed');
    const numbers=flatten(model.image).filter(op=>op.type==='hourRulerNumber').map(op=>Number(op.text));
    assert(numbers.length>=11&&numbers.every(n=>n%2===0),'The hour legend labels even hours');
    scenes++;
   }
   for(let i=1;i<models.length;i++){
    assert(lens(models[i]).x>lens(models[i-1]).x,'The lens advances during the day');
    const expected=(models[i].windowStart-models[i-1].windowStart)/hour*models[i].hourLegend.width/24;
    assert(Math.abs(models[i-1].temporal.midnightX-models[i].temporal.midnightX-expected)<1e-6,
      'The midnight divider follows elapsed time');
   }
   const before=await run(at(day,10),size),after=await run(at(day,10,1),size);
   assert(lens(after).x>lens(before).x,'The lens advances at minute resolution');
   assert(Math.abs(before.temporal.midnightX-after.temporal.midnightX-before.hourLegend.width/(24*60))<1e-6,
     'The timeline advances by the matching one-minute distance');
  }
  const before=await run(at(17,23,59),size),after=await run(at(18),size);
  assert.equal(after.windowStart-before.windowStart,60000);
  assert(Math.abs(lens(after).x-lens(before).x)<lens(after).width/60,
    'The weekly lens crosses midnight continuously');
  assert.equal(after.header.find(h=>h.selected).date,dateKey(at(18)));
  const other=await run(at(17,11),size,{focusDate:+at(18)});
  assert.equal(other.temporal.rolling,false,'An explicitly selected other day remains a fixed day');
  assert.equal(other.windowStart,+at(18));assert.equal(other.windowEnd,+at(19));
 }
 console.log(JSON.stringify({passed:true,scenes,sizes,behavior:'seven fixed panels, moving lens and rolling 24-hour timeline',physicalIOS:'not tested'}));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={fixture,compile,probe,flatten,raw,withHistoricalTitle,withHistoricalWeatherSpace};
