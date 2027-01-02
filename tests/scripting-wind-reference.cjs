const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),c=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {d,host,options}=await fixture(),{encodePNG}=await import('../scripting/scripts/Calendar%20Timeline%20Scripting/rect-raster.js');
 const readings=[{x:0,y:100},{x:15,y:65},{x:30,y:40},{x:45,y:80},{x:60,y:100},{x:75,y:100},{x:90,y:20}];
 const curves=d.rainProbabilityCurve(readings);
 assert.equal(curves.length,readings.length-1);
 for(const [i,seg] of curves.entries()){
   const a=readings[i],b=readings[i+1];assert.deepEqual([seg.x,seg.y],[b.x,b.y]);
   assert(seg.x1>a.x&&seg.x2<b.x);
   const lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y);
   for(let j=0;j<=100;j++){
     const t=j/100,u=1-t,y=u*u*u*a.y+3*u*u*t*seg.y1+3*u*t*t*seg.y2+t*t*t*b.y;
     assert(y>=lo-1e-7&&y<=hi+1e-7,'probability never overshoots adjacent real values');
   }
 }
 assert.equal(curves[1].y2,readings[2].y,'peak tangent flat');
 assert.equal(curves[2].y1,readings[2].y,'peak tangent continuous');
 assert.equal(curves[4].y1,curves[4].y2,'plateau flat');
 const sequence=Array.from({length:13},(_,i)=>({x:50+i*39,y:280+Math.sin(i*.9)*13,marker:i%2===0,direction:i%4===0?90:null}));
 for(const weekly of [false,true]){
  const g=d.windForegroundGeometry(sequence,weekly);
  assert.deepEqual(g.markers.map(m=>m.marker),['arrow','dot','arrow','dot','arrow','dot','arrow']);
  assert.equal(g.segments.length,12);
  for(const [i,seg] of g.segments.entries()){
   const a=sequence[i],b=sequence[i+1];
   assert(Math.abs((seg.x2-seg.x1)*(b.y-a.y)-(seg.y2-seg.y1)*(b.x-a.x))<1e-7,'straight hourly segments');
   if(a.marker)assert(seg.x1>a.x);else assert.equal(seg.x1,a.x);
   if(b.marker)assert(seg.x2<b.x);else assert.equal(seg.x2,b.x);
  }
  const peak=d.windForegroundGeometry([{x:0,y:80,direction:90,marker:true},{x:100,y:20,direction:null,marker:false},{x:200,y:80,direction:90,marker:true}],weekly);
  assert.equal(peak.markers.length,2);assert.equal(peak.segments[0].y2,20);assert.equal(peak.segments[1].y1,20);
  assert(g.radius>(weekly?1.8:5),'dot enlarged');
  assert(g.size>(weekly?3.7:11.5),'arrow enlarged');
  for(const dir of [0,30,90,135,180,270,322]){
    const x=400,y=200,parts=d.windArrowPolygons(x,y,dir,g.size);
    // Calculate the filled-area centroid independently after rotation.
    let sumA=0,sumX=0,sumY=0;
    for(const polygon of parts){
      let a=0,cx=0,cy=0;
      for(let i=0;i<polygon.length;i++){const p=polygon[i],q=polygon[(i+1)%polygon.length],cross=p[0]*q[1]-q[0]*p[1];a+=cross;cx+=(p[0]+q[0])*cross;cy+=(p[1]+q[1])*cross;}
      sumA+=Math.abs(a);sumX+=Math.abs(a)*cx/(3*a);sumY+=Math.abs(a)*cy/(3*a);
    }
    assert(Math.abs(sumX/sumA-x)<1e-7&&Math.abs(sumY/sumA-y)<1e-7,'arrow centroid exactly on speed line');
  }
  const missing=d.windForegroundGeometry(sequence.map(s=>({...s,direction:null})),weekly);
  assert(missing.markers.every(m=>m.marker==='dot'),'missing direction never invents an arrow');
 }
 host.DrawContext=class extends d.DrawContext{makeRaster=crop=>{const native=new c.Image();native.src=Buffer.from(encodePNG(crop));return {native,size:{width:crop.width,height:crop.height}}}};
 function paint(image){
  const canvas=c.createCanvas(Math.ceil(image.size.width),Math.ceil(image.size.height)),ctx=canvas.getContext('2d');
  const bridge=new Proxy(ctx,{set(o,k,v){o[k]=k==='font'&&typeof v==='object'?(`${v.name.endsWith('Regular')?'':'bold '}${v.size}px sans-serif`):v;return true},get(o,k){if(k==='drawImage')return (src,...args)=>o.drawImage(src.image??src.native??src,...args);const v=o[k];return typeof v==='function'?v.bind(o):v}});
  for(const part of d.segments(image)){if(part.type==='canvas')d.replay(bridge,part.ops,image.size.width,image.size.height,image.size.width,image.size.height,()=>null);else ctx.drawImage(paint(part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height)}
  if(image.outerClip){ctx.save();ctx.globalCompositeOperation='destination-in';ctx.beginPath();for(const [method,...args]of image.outerClip)ctx[method](...args);ctx.fillStyle='white';ctx.fill();ctx.restore()}
  if(image.blurRadius){const dest=c.createCanvas(canvas.width,canvas.height),b=dest.getContext('2d');b.filter=`blur(${image.blurRadius}px)`;b.drawImage(canvas,0,0);return dest}return canvas
 }
 const now=new Date(2027,0,1,20,30),origin=new Date(2026,11,27),H=3600000,end=new Date(2027,0,2);
 const at=(h,m=0)=>new Date(2027,0,1,h,m);
 const items=[{kind:'reminder',identifier:'r',title:'Pagar aluguel',start:at(6),end,color:'#F89B3B'},{kind:'event',identifier:'e',title:'Reuniao de planejamento',start:at(21),end:at(22),color:'#CF3157'}];
 const hours=Array.from({length:200},(_,i)=>({timestamp:+origin+i*H,temperature:24+6*Math.sin((i%24-6)*Math.PI/12),uvIndex:Math.max(0,11*Math.sin((i%24-6)*Math.PI/12)),rainMM:[1,2,4,7,16,17,18].includes(i%24)?1.7:0,rainChance:[1,2,4,7,16,17,18].includes(i%24)?65:10,windSpeed:7+3*Math.sin(i/2.5),windGust:14+4*Math.sin(i/5),windDirection:i%6===2?null:[30,90,270,315,180][Math.floor(i/6)%5],cloudiness:60+20*Math.sin(i/5),symbol:[2,17].includes(i%24)?'thunderstorm':'d2'}));
 const sizes=[[329,155],[364,170],[402,186],[634.5,305.5],[715.5,342],[744,348],[980,400]];
 const run=compile(raw),out=process.env.WIND_REFERENCE_PREVIEW; if(out)fs.mkdirSync(out,{recursive:true});
 for(const [width,height] of sizes){
  const model=await run(host,options(now,items,{displaySize:{family:width>500?'systemExtraLarge':'systemMedium',width,height},hourlyWeather:{hours,daily:{}}}));
  const graphs=flatten(model.image).filter(o=>o.type==='mediumWeather');
  assert(graphs.some(o=>o.weekly)&&graphs.some(o=>!o.weekly),'both panels');
  for(const graph of graphs){
   assert(graph.weatherMarks.some(m=>m.rain));
   assert(graph.weatherMarks.some(m=>m.storm));
   const g=graph.wind.runs.flatMap(r=>d.windForegroundGeometry(r,graph.weekly).markers);
   assert(g.some(m=>m.marker==='arrow')&&g.some(m=>m.marker==='dot'));
   for(const run of graph.wind.runs){
     // Marker cadence is two real hours; it is not shifted by the viewport.
     const marks=run.map((p,i)=>p.marker?i:-1).filter(i=>i>=0);
     for(let i=1;i<marks.length;i++)assert.equal(marks[i]-marks[i-1],2);
   }
  }
  const image=paint(model.image);
  if(out&&(width===364||width===715.5))fs.writeFileSync(path.join(out,`Calendar-Timeline-${width}-vento.png`),image.toBuffer('image/png'));
 }
 console.log('PASS: arrow/dot cadence, straight segments, real direction only, 7 runtime widget sizes; rounded probability validated.');
})().catch(e=>{console.error(e);process.exitCode=1});
