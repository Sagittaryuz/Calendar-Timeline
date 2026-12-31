const assert=require('node:assert/strict'),canvas=require('@napi-rs/canvas');
const {fixture}=require('./scripting-rolling.cjs');
(async()=>{
 const {d}=await fixture();
 for(const x of [43,46,154,157]){
  const native=canvas.createCanvas(200,120).getContext('2d'),paths=[],texts=[];let path=[];
  const begin=native.beginPath.bind(native),move=native.moveTo.bind(native),line=native.lineTo.bind(native),stroke=native.stroke.bind(native),fillText=native.fillText.bind(native);
  native.beginPath=()=>{path=[];begin();};native.moveTo=(a,b)=>{path.push(['M',a,b]);move(a,b);};
  native.lineTo=(a,b)=>{path.push(['L',a,b]);line(a,b);};
  native.stroke=()=>{paths.push(path.slice());stroke();};
  native.fillText=(text,a,b)=>{texts.push({text,x:a,y:b});fillText(text,a,b);};
  const ctx=new Proxy(native,{set(o,k,v){o[k]=k==='font'&&typeof v==='object'?v.size+'px sans-serif':v;return true;},
   get(o,k){const v=o[k];return typeof v==='function'?v.bind(o):v;}});
  const rect={x:0,y:0,width:200,height:100},lensRect={x:40,y:0,width:120,height:100};
  const weekMask=[['moveTo',40,0],['lineTo',160,0],['lineTo',160,100],['lineTo',40,100],['closePath']];
  const op={type:'mediumWeather',rect,weekly:true,lensRect,lensGraphRect:rect,weekMask,
   bars:[],cloudBands:[],agenda:null,temperatureLabelSize:10,
   uvScaleTop:10,uvBars:[{x,y:50,bottom:95,uv:8}],
   curve:[{x,y:50,move:true},{x:x+1,y:51}],
   lineMarks:[{x,y:50,value:'30°',temperature:30,left:0,right:200}],
   temperatureScale:{low:10,high:30,top:10,bottom:95}};
  d.replay(ctx,[op],200,120,200,120,()=>null);
  // Each clip pass paints the thermal outline and line before UV.
  assert.equal(paths.length,6);
  for(const index of [0,3]){
   const uv=paths[index+2],curve=paths[index+1];
   const uvTop=uv.at(-1),curvePoint=curve[0];
   assert(Math.hypot(uvTop[1]-curvePoint[1],uvTop[2]-curvePoint[2])<1e-7,
    'UV endpoint and thermal point share the same lens distortion');
  }
  assert.equal(texts.length,1,'The refracted extremum has one complete label');
  const [label]=texts,focused=paths[4][0];
  const halfWidth=ctx.measureText(label.text).width/2;
  assert(label.x-halfWidth>lensRect.x&&label.x+halfWidth<lensRect.x+lensRect.width,
   'The lens contains both the digits and the degree sign');
  assert(Math.abs(label.x-focused[1])<30&&label.y<focused[2]&&focused[2]-label.y<25,
   'The complete label stays near the refracted thermal anchor');
 }
 console.log('PASS: UV, curve and temperature anchors follow both lens edges.');
})().catch(e=>{console.error(e);process.exitCode=1});
