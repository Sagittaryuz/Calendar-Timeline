const assert=require('node:assert/strict'),cp=require('node:child_process'),c=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {host,d,options}=await fixture();
 const before=compile(cp.execFileSync('git',['show','60e4eef:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'})),after=compile(raw.replace('return {temporal:', 'return {chartBounds:[CANVAS.timelineTop+timelineChartTop(),CANVAS.timelineTop+timelineChartBottom()],temporal:'));
 host.DrawContext=class extends d.DrawContext{
   makeRaster=crop=>({native:{},size:{width:crop.width,height:crop.height},pixels:crop.pixels});
 };
 const canvas=c.createCanvas(1092,510),ctx=canvas.getContext('2d');
 const sat='38E7E4',sun='F7114E';
 const lower=model=>model.image.ops.find(o=>o.image?.outerClip).image;
 const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y);
 for(const [width,height] of [[329,155],[364,170],[402,188],[715,332]])for(const shared of [true,false]){
  host.loadWidgetBackdrop=()=>shared?{native:{},size:{width:1092,height:610}}:null;
  for(const [day,hour,minute,colors] of [[9,8,0,[]],[11,19,17,[sat]],[12,19,17,[sat,sun]],[13,19,17,[sun]],[19,0,0,[sat]]]){
   const family=width>500?'extraLarge':'medium';
   const now=new Date(2026,11,day,hour,minute);
   const items=[{kind:'event',identifier:'test',title:'TEST',start:new Date(+now+3600000),end:new Date(+now+7200000),color:'#0A84FF'}];
   const args=options(now,items,{widgetFamily:family,displaySize:{width,height,family:width>500?'systemExtraLarge':'systemMedium'}});
   if(day===19)args.loadResult.holidayDates.add('2026-12-19');
   const a=await before(host,args),b=await after(host,args);
   const ops=b.image.ops,headers=ops.filter(o=>o.type==='header');
   assert(!ops.some(o=>o.type==='fillPath'&&[sat,sun].includes(o.state.fill.hex)));
   assert.deepEqual(headers,a.image.ops.filter(o=>o.type==='header'));
   assert.equal(headers[6].word.state.text.hex,day===19?'FFCC00':sat);
   assert.deepEqual(ops.find(o=>o.type==='titleGlass'),a.image.ops.find(o=>o.type==='titleGlass'));
   assert.deepEqual(b.touchSplit,a.touchSplit);
   assert.deepEqual(b.hourLegend,a.hourLegend);
   const panel=lower(b),layers=panel.ops,chart=layers.at(-2).rect;
   const bands=layers.filter(o=>o.type==='fillRect'&&[sat,sun].includes(o.state.fill.hex));
   assert.deepEqual(bands.map(o=>o.state.fill.hex),colors);
   assert.deepEqual(layers.filter(o=>!bands.includes(o)),lower(a).ops,'only bands added below');
   assert.deepEqual(panel.outerClip,lower(a).outerClip);
   assert(layers.at(-3-bands.length).image.pixels,'solar raster precedes bands');
   assert(layers.slice(-2).some(o=>flatten(o.image).some(p=>p.text==='TEST')),'event title above bands');
   const [top,bottom]=b.chartBounds;
   const midnight=chart.x+chart.width*(1440-hour*60-minute)/1440;
   ctx.clearRect(0,0,1092,510);
   d.replay(ctx,bands,1092,510,1092,510,()=>null);
   const pixel=(x,y)=>ctx.getImageData(x,y,1,1).data;
   for(const [j,band] of bands.entries()){
     assert.equal(layers.at(-2-bands.length+j),band);
     const r=band.rect,left=day===11||j===1?midnight:chart.x;
     const right=day===13||day===12&&j===0?midnight:chart.x+chart.width;
     near(r.x,left);near(r.x+r.width,right);near(r.y,top);near(r.y+r.height,bottom);
     assert.equal(band.state.fill.alpha,.09);
     for(const x of [left+2,right-3]){
       assert.equal(pixel(x,top-2)[3],0);assert.equal(pixel(x,bottom+2)[3],0);
       for(const y of [top+2,bottom-3])assert(Math.abs(pixel(x,y)[3]-23)<=1);
     }
   }
   if(day===11)assert.equal(pixel(midnight-3,top+5)[3],0);
   if(day===13)assert.equal(pixel(midnight+3,top+5)[3],0);
  }
 }
 console.log('PASS: 40 chart-band scenes, local midnight transitions, header and chart preservation, both backgrounds');
})().catch(e=>{console.error(e);process.exitCode=1});
